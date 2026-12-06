import * as THREE from 'three';
import { GlbAssetRegistry } from './assets';
import { SoundEngine } from './audio';
import { EnemyKind, EnemySpawnConfig, LEVELS, LevelConfig, PickupConfig } from './levels';
import {
  EnemyAnimState,
  EnemyModelHandles,
  WeaponViewModel,
  buildBunkerCeilingArchitecture,
  buildExitPortal,
  buildHeavyEnforcer,
  buildHoverDrone,
  buildKeycardObjective,
  buildOverrideTerminal,
  buildRelayCore,
  buildRusherTrooper,
  buildSentinelGuard,
  buildSniperTurret,
  buildSupplyPickup,
  buildWardenBoss,
  buildWeaponViewModel,
  buildWorldSceneryProp,
} from './models';
import { BunkerTextureSet, createBunkerTextures } from './textures';
import {
  CHAPTER_METADATA,
  ChapterId,
  DamagePopup,
  GamePhase,
  HudSnapshot,
  TOTAL_CHAPTERS,
  WEAPON_LEVELS,
  WeaponLevelId,
} from './types';

interface ActiveEnemy {
  config: EnemySpawnConfig;
  model: EnemyModelHandles;
  hp: number;
  maxHp: number;
  alive: boolean;
  dying: boolean;
  deathTimer: number;
  x: number;
  z: number;
  patrolDir: 1 | -1;
  cooldown: number;
  windupRemaining: number;
  hitFlashTimer: number;
  flinchTimer: number;
  walkPhase: number;
  isMoving: boolean;
}

interface ActiveProjectile {
  mesh: THREE.Mesh;
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  life: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  active: boolean;
  vel: THREE.Vector3;
  life: number;
}

interface InternalPopup extends DamagePopup {
  life: number;
}

interface ActivePickup {
  config: PickupConfig;
  handle: ReturnType<typeof buildSupplyPickup>;
  collected: boolean;
}

interface ActiveRelayNode {
  handle: ReturnType<typeof buildRelayCore>;
  x: number;
  z: number;
  hp: number;
  destroyed: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onChapterComplete: (nextChapter: ChapterId, totalKills: number) => void;
  onKillRecorded: (totalKills: number) => void;
  onPlayerDeath: (chapter: ChapterId, totalKills: number, reason: string) => void;
  onPlayerEscaped: (totalKills: number) => void;
  onPauseRequested: () => void;
}

// Reusable scratch math objects (zero GC in render loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _screenCenter = new THREE.Vector2(0, 0);

const PLAYER_RADIUS = 0.45;
const PLAYER_EYE_HEIGHT = 1.65;
const PLAYER_MOVE_SPEED = 7.4;
const RELOAD_DURATION = 1.15;
const DEATH_ANIM_DURATION = 0.48;

/**
 * Generates a moody tactical bunker environment map via PMREMGenerator
 * so metallic weapons, steel grates, pipes, and armor reflect realistic lights.
 */
function buildBunkerEnvironmentMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x93c5fd);

  const disposables: { dispose: () => void }[] = [];
  const addLightPanel = (
    w: number,
    h: number,
    color: number,
    pos: [number, number, number],
    rotX = 0,
    rotY = 0,
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rotX, rotY, 0);
    envScene.add(mesh);
    disposables.push(geo, mat);
  };

  // Bright daylight sky dome + warm sunlight reflection + concrete ground bounce
  addLightPanel(14, 14, 0xe0f2fe, [0, 6, 0], Math.PI / 2, 0);
  addLightPanel(10, 4, 0xfef3c7, [7, 4, 4], 0, -Math.PI / 2);
  addLightPanel(10, 4, 0xbae6fd, [-7, 3, 0], 0, Math.PI / 2);
  addLightPanel(10, 4, 0xdbeafe, [0, 3, -7], 0, 0);
  addLightPanel(14, 14, 0x64748b, [0, -4, 0], -Math.PI / 2, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTex = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
  for (const d of disposables) d.dispose();
  return envTex;
}

export class SectorFpsEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public sound: SoundEngine;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private envMap: THREE.Texture;
  private textures: BunkerTextureSet;
  private glbRegistry = new GlbAssetRegistry();
  private weapon: WeaponViewModel;
  private flashlight: THREE.SpotLight;

  private levelGroup = new THREE.Group();
  private levelDisposables: { dispose: () => void }[] = [];
  private sharedLevelMaterials: THREE.Material[] = [];

  private currentChapter: ChapterId = 1;
  private currentLevel: LevelConfig = LEVELS[1];
  private phase: GamePhase = 'TITLE';
  private godMode = false;

  // Player state
  private playerX = 0;
  private playerZ = 14;
  private yaw = 0;
  private pitch = 0;
  private strafeTilt = 0;
  private hp = 150;
  private maxHp = 150;
  private hitGraceTimer = 0;
  private weaponLevel: WeaponLevelId = 1;
  private unlockedWeaponLevel: WeaponLevelId = 1;
  private ammo = WEAPON_LEVELS[1].magSize;
  private reserveAmmo = WEAPON_LEVELS[1].reserveAmmo;
  private isReloading = false;
  private reloadTimer = 0;
  private fireCooldown = 0;
  private kills = 0;

  // Juice / Animation state
  private recoilAmount = 0;
  private recoilRoll = 0;
  private lookSwayX = 0;
  private lookSwayY = 0;
  private equipAnimTimer = 0;
  private muzzleFlashTimer = 0;
  private hitMarkerTimer = 0;
  private damageFlash = 0;
  private cameraShake = 0;
  private hitstopTimer = 0;
  private walkBobPhase = 0;
  private breathePhase = 0;
  private footstepAccum = 0;
  private wasMovingLastFrame = false;
  private isAimingAtEnemy = false;
  private lookSensitivity = 1.65;
  private lastHudEmit = 0;
  private popupSeq = 1;
  private damagePopups: InternalPopup[] = [];

  // Objective state
  private keycardCollected = false;
  private keycardHandle: ReturnType<typeof buildKeycardObjective> | null = null;
  private terminalHandle: ReturnType<typeof buildOverrideTerminal> | null = null;
  private hackProgress = 0;
  private hackTickAccum = 0;
  private hackComplete = false;
  private relayNodes: ActiveRelayNode[] = [];
  private relayHitMeshes: THREE.Object3D[] = [];
  private exitUnlocked = false;
  private exitHandle: ReturnType<typeof buildExitPortal> | null = null;
  private pickups: ActivePickup[] = [];
  private eventNotice: string | null = null;
  private eventNoticeTimer = 0;

  // Entities & Pooled FX
  private enemies: ActiveEnemy[] = [];
  private enemyHitMeshes: THREE.Object3D[] = [];
  private projectiles: ActiveProjectile[] = [];
  private sparks: SparkParticle[] = [];
  private raycaster = new THREE.Raycaster();
  private shootRaycaster = new THREE.Raycaster();

  // Input state
  private keys: Record<string, boolean> = {};
  private joyVecX = 0;
  private joyVecY = 0;
  private isFiringHeld = false;
  private isPointerLocked = false;

  // Loop management
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private titlePanTime = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.sound = new SoundEngine();

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    // Mobile Performance Guardrail: cap pixel ratio at 1.25 (or 1 on software GL)
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.25),
    );
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7dd3fc);
    // Crisp outdoor & orbital atmospheric depth preserving full bridge & skyline visibility
    this.scene.fog = new THREE.FogExp2(0xc8f0dc, 0.0045);

    // Baked daylight PMREM environment map for metallic & glossy PBR reflections
    this.envMap = buildBunkerEnvironmentMap(this.renderer);
    this.scene.environment = this.envMap;

    const aspect =
      (container.clientWidth || window.innerWidth) /
      (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(72, aspect, 0.1, 260);
    this.scene.add(this.camera);

    // Bright daylight sky hemisphere + crisp sunlight key + cool sky bounce fill
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x64748b, 1.55);
    this.scene.add(hemi);

    const sunDir = new THREE.DirectionalLight(0xfffbeb, 2.25);
    sunDir.position.set(14, 24, 12);
    this.scene.add(sunDir);

    const skyFill = new THREE.DirectionalLight(0xbae6fd, 0.85);
    skyFill.position.set(-12, 14, -10);
    this.scene.add(skyFill);

    // Subtle weapon-mounted tactical optic light (right-side rifle alignment)
    this.flashlight = new THREE.SpotLight(0xffffff, 2.2, 22, Math.PI / 4, 0.7, 1.4);
    this.flashlight.position.set(0.18, -0.08, -0.2);
    this.flashlight.target.position.set(0, 0, -12);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlight.target);

    this.textures = createBunkerTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.initSharedLevelMaterials();

    this.weapon = buildWeaponViewModel(this.glbRegistry);
    this.camera.add(this.weapon.root);

    this.scene.add(this.levelGroup);
    this.initPools();
    this.loadChapter(1, { resetHealth: true, resetKills: true });

    // Non-blocking preload of optional external .glb weapon & enemy rigs
    void this.glbRegistry.preloadAll().then(() => {
      if (this.disposed) return;
      if (this.glbRegistry.getCached('weapon')) {
        this.camera.remove(this.weapon.root);
        this.weapon = buildWeaponViewModel(this.glbRegistry);
        this.weapon.root.visible = this.phase === 'PLAYING' || this.phase === 'PAUSED';
        this.camera.add(this.weapon.root);
      }
    });

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.tick();
  }

  private initSharedLevelMaterials(): void {
    const wallMat = new THREE.MeshStandardMaterial({
      map: this.textures.concreteWall,
      bumpMap: this.textures.concreteBump,
      bumpScale: 0.045,
      roughnessMap: this.textures.concreteRoughness,
      roughness: 0.9,
      metalness: 0.08,
      envMapIntensity: 0.9,
    });
    const pillarMat = new THREE.MeshStandardMaterial({
      map: this.textures.metalPillar,
      bumpMap: this.textures.metalBump,
      bumpScale: 0.032,
      roughnessMap: this.textures.metalRoughness,
      roughness: 0.55,
      metalness: 0.78,
      envMapIntensity: 1.25,
    });
    const reactorMat = new THREE.MeshStandardMaterial({
      color: 0x2c090e,
      emissive: 0xdc2626,
      emissiveIntensity: 0.95,
      roughness: 0.3,
      metalness: 0.75,
      envMapIntensity: 1.3,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.textures.floorGrate,
      bumpMap: this.textures.floorBump,
      bumpScale: 0.036,
      roughnessMap: this.textures.floorRoughness,
      metalnessMap: this.textures.floorMetalness,
      roughness: 0.72,
      metalness: 0.85,
      envMapIntensity: 1.2,
    });
    const bridgeMat = new THREE.MeshStandardMaterial({
      map: this.textures.floorGrate,
      bumpMap: this.textures.floorBump,
      bumpScale: 0.04,
      roughness: 0.65,
      metalness: 0.45,
      envMapIntensity: 1.1,
    });
    const pathMat = new THREE.MeshStandardMaterial({
      map: this.textures.concreteWall,
      roughness: 0.85,
      metalness: 0.15,
      envMapIntensity: 0.85,
    });
    this.sharedLevelMaterials = [wallMat, pillarMat, reactorMat, floorMat, bridgeMat, pathMat];
  }

  private initPools(): void {
    const boltGeo = new THREE.SphereGeometry(0.08, 6, 6);
    const boltMat = new THREE.MeshBasicMaterial({ color: 0xff2a3a });
    for (let i = 0; i < 24; i++) {
      const mesh = new THREE.Mesh(boltGeo, boltMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        mesh,
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        damage: 14,
        life: 0,
      });
    }

    const sparkGeo = new THREE.BoxGeometry(0.055, 0.055, 0.055);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xff7b3a });
    for (let i = 0; i < 36; i++) {
      const mesh = new THREE.Mesh(sparkGeo, sparkMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.sparks.push({
        mesh,
        active: false,
        vel: new THREE.Vector3(),
        life: 0,
      });
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.visualViewport?.addEventListener('resize', this.onResize);
    document.addEventListener('fullscreenchange', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mouseup', this.onWindowMouseUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.addEventListener('mousedown', this.onCanvasMouseDown);
    this.renderer.domElement.addEventListener('contextmenu', this.onCanvasContextMenu);
  }

  private onCanvasContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.25),
    );
  };

  private onWindowBlur = (): void => {
    this.keys = {};
    this.joyVecX = 0;
    this.joyVecY = 0;
    this.isFiringHeld = false;
  };

  private onWindowMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.isFiringHeld = false;
    }
  };

  private onPointerLockChange = (): void => {
    this.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (!this.isPointerLocked) {
      this.isFiringHeld = false;
    }
    this.emitHud(true);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.phase !== 'PLAYING' || !this.isPointerLocked) return;
    this.applyLookDelta(e.movementX * 0.0022, e.movementY * 0.0022);
  };

  private onCanvasMouseDown = (e: MouseEvent): void => {
    if (this.phase !== 'PLAYING') return;
    this.sound.unlock();
    const isTouchDevice = 'ontouchstart' in window && navigator.maxTouchPoints > 0;
    if (!isTouchDevice && !this.isPointerLocked && e.button === 0) {
      this.renderer.domElement.requestPointerLock?.();
      return;
    }
    if (this.isPointerLocked && e.button === 0) {
      this.isFiringHeld = true;
      this.fire();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys[e.code] = true;
    if (this.phase !== 'PLAYING') return;
    this.sound.unlock();
    if (e.code === 'KeyR') this.reload();
    if (e.code === 'Space' || e.code === 'KeyF') this.fire();
    if (e.code === 'Digit1') this.selectWeaponLevel(1);
    if (e.code === 'Digit2') this.selectWeaponLevel(2);
    if (e.code === 'Digit3') this.selectWeaponLevel(3);
    if (e.code === 'Digit4') this.selectWeaponLevel(4);
    if (e.code === 'Escape') {
      if (this.isPointerLocked) document.exitPointerLock?.();
      this.callbacks.onPauseRequested();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    this.weapon.root.visible = phase === 'PLAYING' || phase === 'PAUSED';
    if (phase !== 'PLAYING') {
      this.joyVecX = 0;
      this.joyVecY = 0;
      this.isFiringHeld = false;
      this.keys = {};
      if (this.isPointerLocked) {
        document.exitPointerLock?.();
      }
    }
    if (phase === 'PLAYING') {
      this.sound.unlock();
      this.keys = {};
    }
    this.emitHud(true);
  }

  public setLookSensitivity(value: number): void {
    this.lookSensitivity = THREE.MathUtils.clamp(value, 0.4, 3.8);
  }

  public setFiring(active: boolean): void {
    if (active) {
      this.sound.unlock();
    }
    this.isFiringHeld = active;
    if (active && this.phase === 'PLAYING') {
      this.fire();
    }
  }

  public setGodMode(enabled: boolean): void {
    this.godMode = enabled;
  }

  public setTotalKills(kills: number): void {
    this.kills = Math.max(0, kills);
    this.syncWeaponUnlocks(false);
    this.emitHud(true);
  }

  public selectWeaponLevel(level: WeaponLevelId): void {
    if (level > this.unlockedWeaponLevel || level === this.weaponLevel) return;
    this.weaponLevel = level;
    const spec = WEAPON_LEVELS[level];
    this.ammo = Math.min(this.ammo, spec.magSize);
    if (this.ammo === 0 && this.reserveAmmo > 0) {
      const take = Math.min(spec.magSize, this.reserveAmmo);
      this.ammo = take;
      this.reserveAmmo -= take;
    }
    this.isReloading = false;
    this.reloadTimer = 0;
    this.equipAnimTimer = 0.32;
    this.weapon.applyWeaponTier(level);
    this.sound.playReload();
    this.pushNotice(`EQUIPPED LVL ${level}: ${spec.name}`);
  }

  public cycleWeaponLevel(): void {
    if (this.unlockedWeaponLevel <= 1) return;
    const next = ((this.weaponLevel % this.unlockedWeaponLevel) + 1) as WeaponLevelId;
    this.selectWeaponLevel(next);
  }

  private computeUnlockedTier(): WeaponLevelId {
    let best: WeaponLevelId = 1;
    ([2, 3, 4] as WeaponLevelId[]).forEach((lvl) => {
      const spec = WEAPON_LEVELS[lvl];
      if (this.kills >= spec.unlockKills || this.currentChapter >= spec.unlockChapter) {
        best = lvl;
      }
    });
    return best;
  }

  private syncWeaponUnlocks(notifyUpgrade: boolean): void {
    const nextUnlocked = this.computeUnlockedTier();
    if (nextUnlocked > this.unlockedWeaponLevel) {
      this.unlockedWeaponLevel = nextUnlocked;
      this.weaponLevel = nextUnlocked;
      const spec = WEAPON_LEVELS[nextUnlocked];
      this.ammo = spec.magSize;
      this.reserveAmmo = Math.max(this.reserveAmmo, spec.reserveAmmo);
      this.isReloading = false;
      this.reloadTimer = 0;
      this.equipAnimTimer = 0.32;
      this.weapon.applyWeaponTier(nextUnlocked);
      if (notifyUpgrade) {
        this.sound.playObjectiveComplete();
        this.pushNotice(`WEAPON LEVEL UP // LVL ${nextUnlocked}: ${spec.name}`);
      }
    }
  }

  public setJoystickVector(nx: number, ny: number): void {
    this.joyVecX = THREE.MathUtils.clamp(nx, -1, 1);
    this.joyVecY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  public applyLookDelta(dxRadians: number, dyRadians: number): void {
    const mult = this.lookSensitivity;
    const sx = dxRadians * mult;
    const sy = dyRadians * mult;
    this.yaw -= sx;
    this.pitch = THREE.MathUtils.clamp(this.pitch - sy, -1.25, 1.25);
    this.lookSwayX = THREE.MathUtils.clamp(this.lookSwayX - sx * 0.35, -0.045, 0.045);
    this.lookSwayY = THREE.MathUtils.clamp(this.lookSwayY + sy * 0.35, -0.035, 0.035);
  }

  private clearCurrentLevel(): void {
    for (const enemy of this.enemies) {
      if (enemy.model.mixer) {
        enemy.model.mixer.stopAllAction();
        enemy.model.mixer.uncacheRoot(enemy.model.visualRoot);
      }
    }
    while (this.levelGroup.children.length > 0) {
      this.levelGroup.remove(this.levelGroup.children[0]);
    }
    for (const d of this.levelDisposables) d.dispose();
    this.levelDisposables = [];

    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    this.pickups = [];
    this.relayNodes = [];
    this.relayHitMeshes = [];
    this.damagePopups = [];
  }

  public loadChapter(
    chapterId: ChapterId,
    opts: { resetHealth?: boolean; resetKills?: boolean; healBonus?: number } = {},
  ): void {
    this.currentChapter = chapterId;
    this.currentLevel = LEVELS[chapterId];

    this.clearCurrentLevel();

    const biome = this.currentLevel.biome;
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(biome.skyColor);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(biome.fogColor);
      this.scene.fog.density = Math.min(this.currentLevel.fogDensity ?? 0.01, 0.013);
    }

    const [wallMat, pillarMat, reactorMat, floorMat, bridgeMat, pathMat] = this
      .sharedLevelMaterials as THREE.MeshStandardMaterial[];
    wallMat.color.setHex(biome.wallColor);
    pillarMat.color.setHex(biome.pillarColor);
    floorMat.color.setHex(biome.floorColor);
    bridgeMat.color.setHex(biome.bridgeColor);
    pathMat.color.setHex(biome.pathColor);
    reactorMat.emissive.setHex(biome.accentColor);

    this.playerX = this.currentLevel.playerSpawn[0];
    this.playerZ = this.currentLevel.playerSpawn[1];
    this.yaw = 0;
    this.pitch = 0;
    this.strafeTilt = 0;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.equipAnimTimer = 0.32;
    this.fireCooldown = 0;
    this.hitGraceTimer = 0;
    this.eventNotice = null;
    this.eventNoticeTimer = 0;

    if (opts.resetHealth) {
      this.hp = this.maxHp;
    } else if (opts.healBonus) {
      this.hp = Math.min(this.maxHp, this.hp + opts.healBonus);
    }
    if (opts.resetKills) {
      this.kills = 0;
      this.unlockedWeaponLevel = 1;
      this.weaponLevel = 1;
    }

    this.syncWeaponUnlocks(false);
    const activeSpec = WEAPON_LEVELS[this.weaponLevel];
    this.weapon.applyWeaponTier(this.weaponLevel);
    this.ammo = activeSpec.magSize;
    this.reserveAmmo = Math.max(this.reserveAmmo, activeSpec.reserveAmmo);

    this.keycardCollected = false;
    this.keycardHandle = null;
    this.terminalHandle = null;
    this.hackProgress = 0;
    this.hackComplete = false;
    this.exitUnlocked = false;
    this.exitHandle = null;

    this.buildLevelGeometry();
    this.spawnEnemies();
    this.emitHud(true);
  }

  private buildLevelGeometry(): void {
    const lvl = this.currentLevel;
    const [wallMat, pillarMat, reactorMat, floorMat, bridgeMat, pathMat] =
      this.sharedLevelMaterials;

    // Vast surrounding world base pushed well below platform bottoms (-2.6) to prevent Z-fighting
    const underGeo = new THREE.PlaneGeometry(280, 300);
    const underMat = new THREE.MeshStandardMaterial({
      color: lvl.biome.underfloorColor,
      roughness: lvl.worldTheme === 'CARGO_SHIP' ? 0.22 : 0.88,
      metalness: lvl.worldTheme === 'CARGO_SHIP' ? 0.55 : 0.1,
    });
    const underfloor = new THREE.Mesh(underGeo, underMat);
    underfloor.rotation.x = -Math.PI / 2;
    underfloor.position.set(0, -3.1, -4);
    this.levelGroup.add(underfloor);
    this.levelDisposables.push(underGeo, underMat);

    // Multi-zone walkable platforms (staggered micro-elevations eliminate seam Z-fighting/flickering)
    const railMat = new THREE.MeshStandardMaterial({
      color: lvl.biome.accentColor,
      emissive: lvl.biome.accentColor,
      emissiveIntensity: lvl.worldTheme === 'SPACESHIP' ? 1.4 : 0.35,
      roughness: 0.4,
      metalness: 0.7,
    });
    this.levelDisposables.push(railMat);

    const isCoveredOutside = (x: number, z: number) =>
      lvl.platforms.some(
        (other) =>
          x >= other.minX + 0.02 &&
          x <= other.maxX - 0.02 &&
          z >= other.minZ + 0.02 &&
          z <= other.maxZ - 0.02,
      );

    const addExposedRailAlongZ = (edgeX: number, outSign: -1 | 1, minZ: number, maxZ: number) => {
      let runStart: number | null = null;
      const step = 1.0;
      for (let z = minZ; z < maxZ - 0.05; z += step) {
        const nextZ = Math.min(maxZ, z + step);
        const midZ = (z + nextZ) * 0.5;
        const exposed = !isCoveredOutside(edgeX + outSign * 0.45, midZ);
        if (exposed && runStart === null) {
          runStart = z;
        } else if (!exposed && runStart !== null) {
          const len = z - runStart;
          if (len >= 0.8) {
            const railGeo = new THREE.BoxGeometry(0.16, 0.72, len);
            const rail = new THREE.Mesh(railGeo, railMat);
            rail.position.set(edgeX - outSign * 0.12, 0.36, (runStart + z) * 0.5);
            this.levelGroup.add(rail);
            this.levelDisposables.push(railGeo);
          }
          runStart = null;
        }
      }
      if (runStart !== null) {
        const len = maxZ - runStart;
        if (len >= 0.8) {
          const railGeo = new THREE.BoxGeometry(0.16, 0.72, len);
          const rail = new THREE.Mesh(railGeo, railMat);
          rail.position.set(edgeX - outSign * 0.12, 0.36, (runStart + maxZ) * 0.5);
          this.levelGroup.add(rail);
          this.levelDisposables.push(railGeo);
        }
      }
    };

    const addExposedRailAlongX = (edgeZ: number, outSign: -1 | 1, minX: number, maxX: number) => {
      let runStart: number | null = null;
      const step = 1.0;
      for (let x = minX; x < maxX - 0.05; x += step) {
        const nextX = Math.min(maxX, x + step);
        const midX = (x + nextX) * 0.5;
        const exposed = !isCoveredOutside(midX, edgeZ + outSign * 0.45);
        if (exposed && runStart === null) {
          runStart = x;
        } else if (!exposed && runStart !== null) {
          const len = x - runStart;
          if (len >= 0.8) {
            const railGeo = new THREE.BoxGeometry(len, 0.72, 0.16);
            const rail = new THREE.Mesh(railGeo, railMat);
            rail.position.set((runStart + x) * 0.5, 0.36, edgeZ - outSign * 0.12);
            this.levelGroup.add(rail);
            this.levelDisposables.push(railGeo);
          }
          runStart = null;
        }
      }
      if (runStart !== null) {
        const len = maxX - runStart;
        if (len >= 0.8) {
          const railGeo = new THREE.BoxGeometry(len, 0.72, 0.16);
          const rail = new THREE.Mesh(railGeo, railMat);
          rail.position.set((runStart + maxX) * 0.5, 0.36, edgeZ - outSign * 0.12);
          this.levelGroup.add(rail);
          this.levelDisposables.push(railGeo);
        }
      }
    };

    lvl.platforms.forEach((p) => {
      const sx = p.maxX - p.minX;
      const sz = p.maxZ - p.minZ;
      const cx = (p.minX + p.maxX) * 0.5;
      const cz = (p.minZ + p.maxZ) * 0.5;
      const thickness = p.surface === 'BRIDGE' ? 0.55 : 2.6;
      const geo = new THREE.BoxGeometry(sx, thickness, sz);
      const mat =
        p.surface === 'BRIDGE'
          ? bridgeMat
          : p.surface === 'PATH' || p.surface === 'ROAD'
            ? pathMat
            : floorMat;
      const deck = new THREE.Mesh(geo, mat);
      deck.position.set(cx, -thickness * 0.5, cz);
      deck.receiveShadow = true;
      this.levelGroup.add(deck);
      this.levelDisposables.push(geo);

      // Build bridge safety rails ONLY along edges facing empty drop-offs (never blocking junctions!)
      if (p.hasRails) {
        addExposedRailAlongZ(p.minX, -1, p.minZ, p.maxZ);
        addExposedRailAlongZ(p.maxX, 1, p.minZ, p.maxZ);
        addExposedRailAlongX(p.minZ, -1, p.minX, p.maxX);
        addExposedRailAlongX(p.maxZ, 1, p.minX, p.maxX);
      }
    });

    // Overhead titanium hull arches only inside Orbital Spaceship hangars
    if (lvl.worldTheme === 'SPACESHIP') {
      const ceilingArch = buildBunkerCeilingArchitecture(
        lvl.floorWidth,
        lvl.floorDepth,
        lvl.ceilingHeight,
        -4,
      );
      this.levelGroup.add(ceilingArch.group);
      this.levelDisposables.push(...ceilingArch.disposables);
    }

    // 3D Theme Scenery Landmarks (Jungle trees, Cargo containers/cranes, City skyscrapers, etc.)
    for (const prop of lvl.scenery) {
      const built = buildWorldSceneryProp(prop);
      this.levelGroup.add(built.group);
      this.levelDisposables.push(...built.disposables);
    }

    for (const w of lvl.walls) {
      const sx = w.maxX - w.minX;
      const sz = w.maxZ - w.minZ;
      const geo = new THREE.BoxGeometry(sx, w.height, sz);
      const mat = w.emissiveCrimson ? reactorMat : w.isPillar ? pillarMat : wallMat;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((w.minX + w.maxX) * 0.5, w.height * 0.5, (w.minZ + w.maxZ) * 0.5);
      mesh.castShadow = !this.isSoftwareGl && Boolean(w.isPillar);
      mesh.receiveShadow = true;
      this.levelGroup.add(mesh);
      this.levelDisposables.push(geo);
    }

    for (const lc of lvl.lights) {
      const pl = new THREE.PointLight(lc.color, lc.intensity * 0.75, lc.distance, 1.4);
      pl.position.set(lc.x, lc.y, lc.z);
      this.levelGroup.add(pl);
    }

    if (lvl.keycardPos) {
      this.keycardHandle = buildKeycardObjective();
      this.keycardHandle.root.position.set(lvl.keycardPos[0], 0, lvl.keycardPos[1]);
      this.levelGroup.add(this.keycardHandle.root);
    }

    if (lvl.terminalPos) {
      this.terminalHandle = buildOverrideTerminal(this.textures.terminalScreen);
      this.terminalHandle.root.position.set(lvl.terminalPos[0], 0, lvl.terminalPos[1]);
      this.levelGroup.add(this.terminalHandle.root);
    }

    if (lvl.relayNodes) {
      for (const [rx, rz] of lvl.relayNodes) {
        const handle = buildRelayCore();
        handle.root.position.set(rx, 0, rz);
        this.levelGroup.add(handle.root);
        const node: ActiveRelayNode = {
          handle,
          x: rx,
          z: rz,
          hp: 60 + Math.floor(lvl.id * 1.5),
          destroyed: false,
        };
        handle.hitMesh.userData.relay = node;
        this.relayNodes.push(node);
        this.relayHitMeshes.push(handle.hitMesh);
      }
    }

    if (lvl.pickups) {
      for (const pk of lvl.pickups) {
        const handle = buildSupplyPickup(pk.kind);
        handle.root.position.set(pk.x, 0, pk.z);
        this.levelGroup.add(handle.root);
        this.pickups.push({ config: pk, handle, collected: false });
      }
    }

    this.exitHandle = buildExitPortal(lvl.id === TOTAL_CHAPTERS);
    this.exitHandle.root.position.set(lvl.exitPos[0], 0, lvl.exitPos[1]);
    this.levelGroup.add(this.exitHandle.root);
  }

  private getEnemyRadius(kind: EnemyKind): number {
    if (kind === 'WARDEN') return 0.95;
    if (kind === 'ENFORCER') return 0.72;
    if (kind === 'DRONE') return 0.65;
    return 0.58;
  }

  private spawnEnemies(): void {
    this.enemies = [];
    this.enemyHitMeshes = [];

    for (const cfg of this.currentLevel.enemies) {
      const model =
        cfg.kind === 'WARDEN'
          ? buildWardenBoss(this.glbRegistry, this.currentChapter)
          : cfg.kind === 'ENFORCER'
            ? buildHeavyEnforcer(this.glbRegistry)
            : cfg.kind === 'RUSHER'
              ? buildRusherTrooper(this.glbRegistry)
              : cfg.kind === 'DRONE'
                ? buildHoverDrone(this.glbRegistry)
                : cfg.kind === 'SNIPER'
                  ? buildSniperTurret(this.glbRegistry)
                  : buildSentinelGuard(this.glbRegistry);

      const radius = this.getEnemyRadius(cfg.kind);
      let [spawnX, spawnZ] = this.resolveEntityPosition(cfg.x, cfg.z, radius);
      if (this.pointInsideObstacle(spawnX, spawnZ, radius * 0.9)) {
        // Spiral fallback search to guarantee spawn is never inside a pillar, crate, or terminal
        outer: for (let ring = 1; ring <= 4; ring++) {
          const dist = ring * 1.1;
          for (let a = 0; a < 8; a++) {
            const ang = (a / 8) * Math.PI * 2;
            const tx = cfg.x + Math.cos(ang) * dist;
            const tz = cfg.z + Math.sin(ang) * dist;
            const [cx, cz] = this.resolveEntityPosition(tx, tz, radius);
            if (!this.pointInsideObstacle(cx, cz, radius * 0.85) && this.isPointOnPlatform(cx, cz, radius * 0.6)) {
              spawnX = cx;
              spawnZ = cz;
              break outer;
            }
          }
        }
      }

      model.root.position.set(spawnX, 0, spawnZ);
      this.levelGroup.add(model.root);

      const enemy: ActiveEnemy = {
        config: cfg,
        model,
        hp: cfg.maxHp,
        maxHp: cfg.maxHp,
        alive: true,
        dying: false,
        deathTimer: 0,
        x: spawnX,
        z: spawnZ,
        patrolDir: 1,
        cooldown: 0.9 + Math.random() * 0.8,
        windupRemaining: 0,
        hitFlashTimer: 0,
        flinchTimer: 0,
        walkPhase: Math.random() * Math.PI * 2,
        isMoving: false,
      };

      for (const hm of model.hitMeshes) {
        hm.userData.enemy = enemy;
        this.enemyHitMeshes.push(hm);
      }

      this.enemies.push(enemy);
    }
  }

  private pushDamagePopup(worldPoint: THREE.Vector3, amount: number, isKill: boolean): void {
    _projVec.copy(worldPoint).project(this.camera);
    if (_projVec.z > 1) return;
    const xPct = THREE.MathUtils.clamp(((_projVec.x + 1) * 0.5) * 100, 12, 88);
    const yPct = THREE.MathUtils.clamp(((-_projVec.y + 1) * 0.5) * 100, 14, 82);
    this.damagePopups.push({
      id: this.popupSeq++,
      x: xPct + (Math.random() - 0.5) * 3,
      y: yPct - 2,
      amount,
      isKill,
      life: 0.65,
    });
    if (this.damagePopups.length > 6) {
      this.damagePopups.shift();
    }
  }

  public fire(): void {
    if (this.phase !== 'PLAYING') return;
    if (this.isReloading || this.fireCooldown > 0) return;

    if (this.ammo <= 0) {
      this.sound.playEmptyClick();
      this.fireCooldown = 0.25;
      if (this.reserveAmmo > 0) this.reload();
      return;
    }

    const spec = WEAPON_LEVELS[this.weaponLevel];
    this.ammo -= 1;
    this.fireCooldown = spec.fireInterval;
    this.recoilAmount = 1.0;
    this.recoilRoll = (Math.random() - 0.5) * 0.085;
    this.muzzleFlashTimer = 0.055;
    this.cameraShake = Math.max(this.cameraShake, 0.032);
    this.sound.playGunshot(this.weaponLevel);

    this.shootRaycaster.setFromCamera(_screenCenter, this.camera);
    const hitTargets =
      this.relayHitMeshes.length > 0
        ? [...this.enemyHitMeshes, ...this.relayHitMeshes]
        : this.enemyHitMeshes;
    const hits = this.shootRaycaster.intersectObjects(hitTargets, false);

    if (hits.length > 0) {
      const hit = hits[0];
      const enemy = hit.object.userData.enemy as ActiveEnemy | undefined;
      const relay = hit.object.userData.relay as ActiveRelayNode | undefined;

      if (
        relay &&
        !relay.destroyed &&
        this.hasLineOfSight(this.playerX, this.playerZ, relay.x, relay.z)
      ) {
        const damage = spec.damage;
        relay.hp -= damage;
        this.hitMarkerTimer = 0.16;
        this.spawnSparks(hit.point, 10);
        const broken = relay.hp <= 0;
        this.pushDamagePopup(hit.point, damage, broken);
        if (broken) {
          relay.destroyed = true;
          relay.handle.root.visible = false;
          this.sound.playEnemyHit(true);
          const done = this.relayNodes.filter((n) => n.destroyed).length;
          const total = this.relayNodes.length;
          if (done >= total) {
            this.pushNotice('ALL RELAY CORES DESTROYED — LIFT UNSEALED');
            this.unlockExit();
          } else {
            this.pushNotice(`RELAY CORE DESTROYED (${done}/${total})`);
          }
        } else {
          this.sound.playEnemyHit(false);
        }
      } else if (
        enemy &&
        enemy.alive &&
        this.hasLineOfSight(this.playerX, this.playerZ, enemy.x, enemy.z)
      ) {
        // Upper torso / head elevation deals bonus precision damage
        const isPrecision = hit.point.y >= 1.42;
        const damage = isPrecision ? spec.critDamage : spec.damage;
        enemy.hp -= damage;
        enemy.hitFlashTimer = 0.14;
        enemy.flinchTimer = 0.16;
        this.hitMarkerTimer = 0.18;
        this.spawnSparks(hit.point, 8);

        const killed = enemy.hp <= 0;
        this.pushDamagePopup(hit.point, damage, killed);

        if (killed) {
          enemy.alive = false;
          enemy.dying = true;
          enemy.deathTimer = DEATH_ANIM_DURATION;
          enemy.model.telegraphBeam.visible = false;
          this.hitstopTimer = 0.04;
          this.kills += 1;
          this.hp = Math.min(this.maxHp, this.hp + 8);
          this.sound.playEnemyHit(true);
          this.syncWeaponUnlocks(true);
          this.callbacks.onKillRecorded(this.kills);
          this.checkKillBasedUnlock();
        } else {
          this.sound.playEnemyHit(false);
        }
      }
    }

    if (this.ammo === 0 && this.reserveAmmo > 0) {
      this.reload();
    }

    this.emitHud(true);
  }

  public reload(): void {
    if (this.phase !== 'PLAYING') return;
    const maxMag = WEAPON_LEVELS[this.weaponLevel].magSize;
    if (this.isReloading || this.ammo >= maxMag || this.reserveAmmo <= 0) return;
    this.isReloading = true;
    this.reloadTimer = RELOAD_DURATION;
    this.sound.playReload();
    this.emitHud(true);
  }

  private checkKillBasedUnlock(): void {
    if (this.exitUnlocked) return;
    const warden = this.enemies.find((e) => e.config.kind === 'WARDEN');
    if (warden && !warden.alive) {
      const bossLabel =
        warden.config.bossTitle ||
        CHAPTER_METADATA[this.currentChapter].bossName?.split(' // ')[0] ||
        'SECTOR BOSS';
      this.pushNotice(`${bossLabel} ELIMINATED — EXIT PORTAL UNSEALED`);
      this.unlockExit();
      return;
    }

    if (this.currentLevel.missionType === 'HOSTILE_SWEEP') {
      const remaining = this.enemies.filter((e) => e.alive).length;
      if (remaining === 0) {
        this.pushNotice('SECTOR PURGED — EXTRACTION PORTAL UNSEALED');
        this.unlockExit();
      } else {
        this.pushNotice(`HOSTILE DOWN — ${remaining} REMAINING`);
      }
    }
  }

  private pushNotice(msg: string): void {
    this.eventNotice = msg;
    this.eventNoticeTimer = 3.2;
    this.emitHud(true);
  }

  private unlockExit(): void {
    if (this.exitUnlocked) return;
    this.exitUnlocked = true;
    this.sound.playObjectiveComplete();
    if (this.exitHandle) {
      const isFinal = this.currentChapter === TOTAL_CHAPTERS;
      this.exitHandle.portalGlowMat.color.setHex(isFinal ? 0xfef08a : 0x22c55e);
      this.exitHandle.portalGlowMat.opacity = isFinal ? 0.58 : 0.45;
      this.exitHandle.beaconMat.color.setHex(0x22c55e);
      this.exitHandle.beaconMat.emissive.setHex(0x22c55e);
      this.exitHandle.light.color.setHex(isFinal ? 0xfbbf24 : 0x22c55e);
      this.exitHandle.light.intensity = 7.0;
    }
    this.emitHud(true);
  }

  private spawnSparks(origin: THREE.Vector3, count: number): void {
    let spawned = 0;
    for (const s of this.sparks) {
      if (s.active) continue;
      s.active = true;
      s.life = 0.25 + Math.random() * 0.16;
      s.mesh.position.copy(origin);
      s.mesh.visible = true;
      s.vel.set(
        (Math.random() - 0.5) * 6.5,
        1.6 + Math.random() * 4.2,
        (Math.random() - 0.5) * 6.5,
      );
      spawned++;
      if (spawned >= count) break;
    }
  }

  private spawnEnemyProjectile(enemy: ActiveEnemy): void {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;

    enemy.model.muzzlePoint.getWorldPosition(_vecA);
    _vecB.set(this.playerX, PLAYER_EYE_HEIGHT - 0.18, this.playerZ);
    _vecC.subVectors(_vecB, _vecA).normalize();

    _vecC.x += (Math.random() - 0.5) * 0.068;
    _vecC.y += (Math.random() - 0.5) * 0.045;
    _vecC.normalize();

    const speed =
      enemy.config.kind === 'SNIPER'
        ? 22
        : enemy.config.kind === 'DRONE'
          ? 16
          : enemy.config.kind === 'WARDEN'
            ? 15
            : enemy.config.kind === 'ENFORCER'
              ? 14
              : 13;
    slot.active = true;
    slot.pos.copy(_vecA);
    slot.vel.copy(_vecC).multiplyScalar(speed);
    slot.damage = enemy.config.damage;
    slot.life = 2.6;
    slot.mesh.position.copy(_vecA);
    slot.mesh.visible = true;

    this.sound.playEnemyShot(enemy.config.kind !== 'GUARD');
  }

  private hasLineOfSight(ax: number, az: number, bx: number, bz: number): boolean {
    const steps = 14;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      for (const w of this.currentLevel.walls) {
        if (px >= w.minX && px <= w.maxX && pz >= w.minZ && pz <= w.maxZ) {
          return false;
        }
      }
    }
    return true;
  }

  private getObstacleAABBs(): { minX: number; maxX: number; minZ: number; maxZ: number }[] {
    const list: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [
      ...this.currentLevel.walls,
    ];
    if (this.currentLevel.terminalPos) {
      const [tx, tz] = this.currentLevel.terminalPos;
      list.push({ minX: tx - 0.68, maxX: tx + 0.68, minZ: tz - 0.68, maxZ: tz + 0.68 });
    }
    for (const r of this.relayNodes) {
      if (!r.destroyed) {
        list.push({ minX: r.x - 0.72, maxX: r.x + 0.72, minZ: r.z - 0.72, maxZ: r.z + 0.72 });
      }
    }
    return list;
  }

  private pointInAnyRawPlatform(x: number, z: number): boolean {
    for (const p of this.currentLevel.platforms) {
      if (
        x >= p.minX - 0.02 &&
        x <= p.maxX + 0.02 &&
        z >= p.minZ - 0.02 &&
        z <= p.maxZ + 0.02
      ) {
        return true;
      }
    }
    return false;
  }

  private isPointOnPlatform(x: number, z: number, pad: number): boolean {
    if (!this.pointInAnyRawPlatform(x, z)) return false;
    if (pad <= 0) return true;
    const d = pad * 0.72;
    return (
      this.pointInAnyRawPlatform(x + pad, z) &&
      this.pointInAnyRawPlatform(x - pad, z) &&
      this.pointInAnyRawPlatform(x, z + pad) &&
      this.pointInAnyRawPlatform(x, z - pad) &&
      this.pointInAnyRawPlatform(x + d, z + d) &&
      this.pointInAnyRawPlatform(x - d, z + d) &&
      this.pointInAnyRawPlatform(x + d, z - d) &&
      this.pointInAnyRawPlatform(x - d, z - d)
    );
  }

  private pushOutOfObstacles(rx: number, rz: number, radius: number): [number, number] {
    let x = rx;
    let z = rz;
    const obstacles = this.getObstacleAABBs();
    for (let pass = 0; pass < 2; pass++) {
      for (const w of obstacles) {
        const closestX = Math.max(w.minX, Math.min(x, w.maxX));
        const closestZ = Math.max(w.minZ, Math.min(z, w.maxZ));
        const dx = x - closestX;
        const dz = z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const overlap = radius - dist;
            x += (dx / dist) * overlap;
            z += (dz / dist) * overlap;
          } else {
            const penLeft = Math.abs(x - w.minX);
            const penRight = Math.abs(w.maxX - x);
            const penTop = Math.abs(z - w.minZ);
            const penBot = Math.abs(w.maxZ - z);
            const minPen = Math.min(penLeft, penRight, penTop, penBot);
            if (minPen === penLeft) x = w.minX - radius;
            else if (minPen === penRight) x = w.maxX + radius;
            else if (minPen === penTop) z = w.minZ - radius;
            else z = w.maxZ + radius;
          }
        }
      }
    }
    return [x, z];
  }

  private resolveEntityPosition(nx: number, nz: number, radius: number): [number, number] {
    let [rx, rz] = this.pushOutOfObstacles(nx, nz, radius);

    // Clamp cleanly to the union of walkable platforms & bridges so entities cannot walk off ledges
    const edgePad = Math.min(0.6, Math.max(0.34, radius * 0.72));
    if (!this.isPointOnPlatform(rx, rz, edgePad)) {
      let bestX = rx;
      let bestZ = rz;
      let bestDistSq = Infinity;
      for (const p of this.currentLevel.platforms) {
        const minX = p.minX + edgePad;
        const maxX = p.maxX - edgePad;
        const minZ = p.minZ + edgePad;
        const maxZ = p.maxZ - edgePad;
        if (minX > maxX || minZ > maxZ) continue;
        const cx = Math.max(minX, Math.min(rx, maxX));
        const cz = Math.max(minZ, Math.min(rz, maxZ));
        const dSq = (rx - cx) * (rx - cx) + (rz - cz) * (rz - cz);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestX = cx;
          bestZ = cz;
        }
      }
      rx = bestX;
      rz = bestZ;
      [rx, rz] = this.pushOutOfObstacles(rx, rz, radius);
    }

    return [rx, rz];
  }

  private resolveCollision(nx: number, nz: number): [number, number] {
    return this.resolveEntityPosition(nx, nz, PLAYER_RADIUS);
  }

  private applyPlayerDamage(amount: number, sourceName: string): void {
    if (this.godMode || this.phase !== 'PLAYING' || this.hitGraceTimer > 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.hitGraceTimer = 0.35;
    this.damageFlash = 1.0;
    this.cameraShake = 0.12;
    this.sound.playPlayerHit();
    this.emitHud(true);

    if (this.hp <= 0) {
      this.sound.playDeathFlatline();
      this.setPhase('DEAD');
      const sector = CHAPTER_METADATA[this.currentChapter].sectorName;
      this.callbacks.onPlayerDeath(
        this.currentChapter,
        this.kills,
        `Eliminated by ${sourceName} in Ch. ${this.currentChapter} (${sector})`,
      );
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.renderFrame();
      this.scheduleNextTick();
      return;
    }

    if (this.phase === 'TITLE') {
      this.titlePanTime += dt;
      const spawn = this.currentLevel.playerSpawn;
      this.camera.position.set(
        spawn[0] + Math.sin(this.titlePanTime * 0.22) * 3.8,
        3.4 + Math.sin(this.titlePanTime * 0.4) * 0.2,
        spawn[1] - 4.0 - Math.cos(this.titlePanTime * 0.18) * 2.2,
      );
      this.camera.lookAt(0, 1.8, -6);
      this.weapon.root.visible = false;
      this.animateProps(dt);
    } else if (this.phase === 'PLAYING') {
      this.updatePlayer(dt);
      this.updateObjectives(dt);
      this.updateEnemies(dt);
      this.updateProjectiles(dt);
      this.updateSparks(dt);
      this.updatePopups(dt);
      this.updateWeaponAndCamera(dt);
      this.animateProps(dt);
      this.updateCrosshairHover();

      const now = performance.now();
      if (now - this.lastHudEmit > 55) {
        this.emitHud(false);
        this.lastHudEmit = now;
      }
    }

    this.renderFrame();
    this.scheduleNextTick();
  };

  private renderFrame(): void {
    this.renderer.render(this.scene, this.camera);
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updatePopups(dt: number): void {
    for (let i = this.damagePopups.length - 1; i >= 0; i--) {
      const p = this.damagePopups[i];
      p.life -= dt;
      p.y -= dt * 7;
      if (p.life <= 0) {
        this.damagePopups.splice(i, 1);
      }
    }
  }

  private updatePlayer(dt: number): void {
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.hitGraceTimer = Math.max(0, this.hitGraceTimer - dt);
    this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
    this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 14, dt);
    this.breathePhase += dt * 1.45;

    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const maxMag = WEAPON_LEVELS[this.weaponLevel].magSize;
        const needed = maxMag - this.ammo;
        const take = Math.min(needed, this.reserveAmmo);
        this.ammo += take;
        this.reserveAmmo -= take;
        this.isReloading = false;
        this.emitHud(true);
      }
    }

    let moveRight = this.joyVecX;
    let moveForward = -this.joyVecY;

    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveForward += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveForward -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveRight += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveRight -= 1;

    const mag = Math.hypot(moveRight, moveForward);
    if (mag > 1) {
      moveRight /= mag;
      moveForward /= mag;
    }

    // Subtle strafe banking roll for realistic FPS camera inertia
    this.strafeTilt = THREE.MathUtils.damp(this.strafeTilt, -moveRight * 0.025, 10, dt);

    if (mag > 0.08) {
      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);
      const vx = (-sinY * moveForward + cosY * moveRight) * PLAYER_MOVE_SPEED * dt;
      const vz = (-cosY * moveForward - sinY * moveRight) * PLAYER_MOVE_SPEED * dt;

      const [nextX, nextZ] = this.resolveCollision(this.playerX + vx, this.playerZ + vz);
      this.playerX = nextX;
      this.playerZ = nextZ;

      const moveAlpha = Math.min(1, mag);
      this.walkBobPhase += dt * 11.0 * moveAlpha;
      if (!this.wasMovingLastFrame) {
        this.footstepAccum = 0.28;
        this.wasMovingLastFrame = true;
      }
      this.footstepAccum += dt * moveAlpha;
      if (this.footstepAccum >= 0.36) {
        this.footstepAccum = 0;
        this.sound.playFootstep();
      }
    } else {
      this.wasMovingLastFrame = false;
      this.walkBobPhase = THREE.MathUtils.damp(this.walkBobPhase, 0, 8, dt);
    }

    // Continuous hold-to-fire support (mobile FIRE button hold, mouse hold, or Space/F hold)
    if (
      (this.isFiringHeld || this.keys['Space'] || this.keys['KeyF']) &&
      !this.isReloading &&
      this.fireCooldown <= 0
    ) {
      this.fire();
    }
  }

  private updateObjectives(dt: number): void {
    const lvl = this.currentLevel;

    if (this.eventNoticeTimer > 0) {
      this.eventNoticeTimer -= dt;
      if (this.eventNoticeTimer <= 0) {
        this.eventNotice = null;
        this.emitHud(true);
      }
    }

    // Supply Pickups (Medkit / Ammo Crate)
    for (const pk of this.pickups) {
      if (pk.collected) continue;
      const d = Math.hypot(this.playerX - pk.config.x, this.playerZ - pk.config.z);
      if (d < 1.85) {
        if (pk.config.kind === 'MEDKIT') {
          if (this.hp >= this.maxHp) continue;
          pk.collected = true;
          pk.handle.root.visible = false;
          const healed = Math.min(this.maxHp - this.hp, pk.config.amount);
          this.hp = Math.min(this.maxHp, this.hp + pk.config.amount);
          this.sound.playObjectiveComplete();
          this.pushNotice(`+${Math.round(healed)} HP // FIELD MEDKIT APPLIED`);
        } else {
          pk.collected = true;
          pk.handle.root.visible = false;
          this.reserveAmmo += pk.config.amount;
          this.sound.playReload();
          this.pushNotice(`+${pk.config.amount} ROUNDS // 9MM AP AMMO RESUPPLY`);
        }
      }
    }

    if (lvl.keycardPos && !this.keycardCollected) {
      const dist = Math.hypot(this.playerX - lvl.keycardPos[0], this.playerZ - lvl.keycardPos[1]);
      if (dist < 2.1) {
        this.keycardCollected = true;
        if (this.keycardHandle) this.keycardHandle.root.visible = false;
        this.pushNotice('SECURITY KEYCARD ACQUIRED — ELEVATOR UNLOCKED');
        this.unlockExit();
      }
    }

    if (lvl.terminalPos && !this.hackComplete) {
      const hackDuration = lvl.hackDuration ?? 3.0;
      const dist = Math.hypot(this.playerX - lvl.terminalPos[0], this.playerZ - lvl.terminalPos[1]);
      if (dist <= 3.3) {
        this.hackProgress = Math.min(hackDuration, this.hackProgress + dt);
        this.hackTickAccum += dt;
        if (this.hackTickAccum >= 0.38) {
          this.hackTickAccum = 0;
          this.sound.playHackTick(this.hackProgress / hackDuration);
        }
        if (this.terminalHandle) {
          (this.terminalHandle.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(0x22c55e);
        }
        if (this.hackProgress >= hackDuration) {
          this.hackComplete = true;
          if (this.terminalHandle) {
            this.terminalHandle.light.color.setHex(0x22c55e);
            this.terminalHandle.screenMat.emissive.setHex(0x22c55e);
          }
          this.pushNotice('OVERRIDE COMPLETE — BLAST DOORS UNLOCKED');
          this.unlockExit();
        }
      } else if (this.terminalHandle) {
        (this.terminalHandle.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(0xef4444);
      }
    }

    if (this.exitUnlocked) {
      const distExit = Math.hypot(this.playerX - lvl.exitPos[0], this.playerZ - lvl.exitPos[1]);
      if (distExit < 2.25) {
        if (this.currentChapter < TOTAL_CHAPTERS) {
          const nextChapter = (this.currentChapter + 1) as ChapterId;
          this.loadChapter(nextChapter, { healBonus: 45 });
          this.callbacks.onChapterComplete(nextChapter, this.kills);
        } else {
          this.sound.playVictoryChord();
          this.setPhase('ESCAPED');
          this.callbacks.onPlayerEscaped(this.kills);
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    for (const enemy of this.enemies) {
      if (enemy.dying) {
        enemy.deathTimer -= dt;
        const deathAlpha = THREE.MathUtils.clamp(
          1 - enemy.deathTimer / DEATH_ANIM_DURATION,
          0,
          1,
        );
        enemy.model.setAnimState('DEATH', dt, enemy.walkPhase, 0, deathAlpha);
        if (enemy.deathTimer <= 0) {
          enemy.dying = false;
          enemy.model.root.visible = false;
        }
        continue;
      }

      if (!enemy.alive) continue;

      if (enemy.hitFlashTimer > 0) {
        enemy.hitFlashTimer -= dt;
        for (const vm of enemy.model.visorMeshes) {
          (vm.material as THREE.MeshStandardMaterial).emissiveIntensity =
            enemy.hitFlashTimer > 0 ? 7.0 : 2.6;
        }
      }
      if (enemy.flinchTimer > 0) {
        enemy.flinchTimer = Math.max(0, enemy.flinchTimer - dt);
      }

      const dx = this.playerX - enemy.x;
      const dz = this.playerZ - enemy.z;
      const dist = Math.hypot(dx, dz);
      const canSee =
        dist <= enemy.config.range &&
        this.hasLineOfSight(enemy.x, enemy.z, this.playerX, this.playerZ);

      let animState: EnemyAnimState = 'IDLE';
      enemy.isMoving = false;

      if (canSee) {
        const targetAngle = Math.atan2(dx, dz);
        enemy.model.root.rotation.y = targetAngle;

        const minEngageDist =
          enemy.config.kind === 'RUSHER'
            ? 2.2
            : enemy.config.kind === 'WARDEN'
              ? 5.5
              : enemy.config.kind === 'DRONE'
                ? 5.0
                : 4.2;

        if (enemy.config.speed > 0 && dist > minEngageDist) {
          const radius = this.getEnemyRadius(enemy.config.kind);
          const step = enemy.config.speed * 0.72 * dt;
          let mx = (dx / dist) * step;
          let mz = (dz / dist) * step;
          if (enemy.config.kind === 'DRONE') {
            const strafe = Math.sin(enemy.walkPhase * 0.6) * step * 0.7;
            mx += (-dz / dist) * strafe;
            mz += (dx / dist) * strafe;
          }
          const prevX = enemy.x;
          const prevZ = enemy.z;
          let [rx, rz] = this.resolveEntityPosition(prevX + mx, prevZ + mz, radius);
          // Axis-slide fallback if diagonal path was blocked by a pillar/wall/bridge edge
          if (Math.hypot(rx - prevX, rz - prevZ) < step * 0.22) {
            const [sx, sz] = this.resolveEntityPosition(prevX + mx, prevZ, radius);
            const [zx, zz] = this.resolveEntityPosition(prevX, prevZ + mz, radius);
            if (Math.hypot(sx - prevX, sz - prevZ) >= Math.hypot(zx - prevX, zz - prevZ)) {
              rx = sx;
              rz = sz;
            } else {
              rx = zx;
              rz = zz;
            }
          }
          if (Math.hypot(rx - prevX, rz - prevZ) > 0.002) {
            enemy.x = rx;
            enemy.z = rz;
            enemy.model.root.position.set(enemy.x, 0, enemy.z);
            enemy.walkPhase += dt * (enemy.config.kind === 'RUSHER' ? 10.5 : 7.5);
            enemy.isMoving = true;
            animState = 'WALK';
          }
        }

        if (enemy.windupRemaining > 0) {
          animState = 'ATTACK';
          enemy.windupRemaining -= dt;
          enemy.model.muzzlePoint.getWorldPosition(_vecA);
          _vecB.set(this.playerX, PLAYER_EYE_HEIGHT - 0.15, this.playerZ);
          const beamLen = _vecA.distanceTo(_vecB);
          enemy.model.telegraphBeam.visible = true;
          enemy.model.telegraphBeam.scale.set(1, 1, beamLen);
          enemy.model.muzzlePoint.lookAt(_vecB);

          if (enemy.windupRemaining <= 0) {
            enemy.model.telegraphBeam.visible = false;
            this.spawnEnemyProjectile(enemy);
            enemy.cooldown = enemy.config.fireInterval;
          }
        } else {
          enemy.cooldown -= dt;
          if (enemy.cooldown <= 0) {
            enemy.windupRemaining = enemy.config.windupTime;
          }
        }
      } else {
        enemy.model.telegraphBeam.visible = false;
        enemy.windupRemaining = 0;

        if (
          enemy.config.patrolX !== undefined &&
          enemy.config.patrolZ !== undefined &&
          enemy.config.speed > 0
        ) {
          const radius = this.getEnemyRadius(enemy.config.kind);
          const tx = enemy.patrolDir === 1 ? enemy.config.patrolX : enemy.config.x;
          const tz = enemy.patrolDir === 1 ? enemy.config.patrolZ : enemy.config.z;
          const pdx = tx - enemy.x;
          const pdz = tz - enemy.z;
          const pDist = Math.hypot(pdx, pdz);
          if (pDist < 0.35) {
            enemy.patrolDir = enemy.patrolDir === 1 ? -1 : 1;
          } else {
            const step = enemy.config.speed * dt;
            const prevX = enemy.x;
            const prevZ = enemy.z;
            const [rx, rz] = this.resolveEntityPosition(
              prevX + (pdx / pDist) * step,
              prevZ + (pdz / pDist) * step,
              radius,
            );
            const moved = Math.hypot(rx - prevX, rz - prevZ);
            if (moved < step * 0.25) {
              enemy.patrolDir = enemy.patrolDir === 1 ? -1 : 1;
            }
            enemy.x = rx;
            enemy.z = rz;
            enemy.model.root.position.set(enemy.x, 0, enemy.z);
            enemy.model.root.rotation.y = Math.atan2(pdx, pdz);
            enemy.walkPhase += dt * 7.5;
            enemy.isMoving = moved > 0.002;
            if (enemy.isMoving) animState = 'WALK';
          }
        }
      }

      if (enemy.flinchTimer > 0) {
        animState = 'HIT';
      }

      const flinchAlpha = enemy.flinchTimer > 0 ? enemy.flinchTimer / 0.16 : 0;
      enemy.model.setAnimState(animState, dt, enemy.walkPhase, flinchAlpha, 0);
    }

    // Soft enemy-to-enemy separation so enemies never stack inside each other or inside boxes
    for (let i = 0; i < this.enemies.length; i++) {
      const a = this.enemies[i];
      if (!a.alive) continue;
      const radA = this.getEnemyRadius(a.config.kind);
      for (let j = i + 1; j < this.enemies.length; j++) {
        const b = this.enemies[j];
        if (!b.alive) continue;
        const radB = this.getEnemyRadius(b.config.kind);
        const minSep = radA + radB;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d < minSep && d > 0.001) {
          const push = (minSep - d) * 0.5;
          const nx = dx / d;
          const nz = dz / d;
          if (a.config.speed > 0) {
            const [ax, az] = this.resolveEntityPosition(a.x - nx * push, a.z - nz * push, radA);
            a.x = ax;
            a.z = az;
            a.model.root.position.set(a.x, 0, a.z);
          }
          if (b.config.speed > 0) {
            const [bx, bz] = this.resolveEntityPosition(b.x + nx * push, b.z + nz * push, radB);
            b.x = bx;
            b.z = bz;
            b.model.root.position.set(b.x, 0, b.z);
          }
        }
      }
    }
  }

  private pointInsideObstacle(x: number, z: number, pad: number): boolean {
    for (const w of this.getObstacleAABBs()) {
      if (
        x >= w.minX - pad &&
        x <= w.maxX + pad &&
        z >= w.minZ - pad &&
        z <= w.maxZ + pad
      ) {
        return true;
      }
    }
    return false;
  }

  private pointInsideWall(x: number, z: number, pad: number): boolean {
    for (const w of this.currentLevel.walls) {
      if (
        x >= w.minX - pad &&
        x <= w.maxX + pad &&
        z >= w.minZ - pad &&
        z <= w.maxZ + pad
      ) {
        return true;
      }
    }
    return false;
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      if (this.pointInsideWall(p.pos.x, p.pos.z, 0.05) || p.pos.y < 0.05) {
        this.spawnSparks(p.pos, 4);
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      const dx = p.pos.x - this.playerX;
      const dz = p.pos.z - this.playerZ;
      const dy = p.pos.y - (PLAYER_EYE_HEIGHT - 0.25);
      if (dx * dx + dz * dz < 0.32 && Math.abs(dy) < 0.95) {
        p.active = false;
        p.mesh.visible = false;
        const killer =
          this.currentChapter >= 41
            ? 'OMEGA Citadel Guard'
            : this.currentChapter >= 21
              ? 'OMEGA Heavy Squad'
              : 'Sentinel Fire';
        this.applyPlayerDamage(p.damage, killer);
      }
    }
  }

  private updateSparks(dt: number): void {
    for (const s of this.sparks) {
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      s.vel.y -= 14 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
    }
  }

  private updateWeaponAndCamera(dt: number): void {
    const shakeX = (Math.random() - 0.5) * this.cameraShake;
    const shakeY = (Math.random() - 0.5) * this.cameraShake;
    const bobY = Math.sin(this.walkBobPhase) * 0.032;

    this.camera.position.set(
      this.playerX + shakeX,
      PLAYER_EYE_HEIGHT + bobY + shakeY,
      this.playerZ,
    );
    _euler.set(this.pitch, this.yaw, this.strafeTilt, 'YXZ');
    this.camera.quaternion.setFromEuler(_euler);

    // Authentic FPS viewmodel kinetics: look inertia, figure-8 bob, recoil blowback, reload & equip
    this.recoilAmount = THREE.MathUtils.damp(this.recoilAmount, 0, 18, dt);
    this.recoilRoll = THREE.MathUtils.damp(this.recoilRoll, 0, 14, dt);
    this.lookSwayX = THREE.MathUtils.damp(this.lookSwayX, 0, 11, dt);
    this.lookSwayY = THREE.MathUtils.damp(this.lookSwayY, 0, 11, dt);
    this.equipAnimTimer = Math.max(0, this.equipAnimTimer - dt);

    const equipAlpha = this.equipAnimTimer / 0.32;
    const equipDip = equipAlpha * equipAlpha * 0.14;
    const equipPitch = -equipAlpha * 0.38;

    const reloadProgress = this.isReloading
      ? THREE.MathUtils.clamp(1 - this.reloadTimer / RELOAD_DURATION, 0, 1)
      : 0;
    const reloadWave = this.isReloading ? Math.sin(reloadProgress * Math.PI) : 0;

    // Magazine drop-and-insert + charging handle bolt blowback (preserving each gun's base coords)
    if (this.weapon.magMesh) {
      if (this.weapon.magMesh.userData.baseY === undefined) {
        this.weapon.magMesh.userData.baseY = this.weapon.magMesh.position.y;
      }
      const baseMagY = this.weapon.magMesh.userData.baseY as number;
      let magOffsetY = 0;
      if (this.isReloading) {
        if (reloadProgress < 0.42) {
          magOffsetY = -(reloadProgress / 0.42) * 0.16;
        } else if (reloadProgress < 0.72) {
          magOffsetY = -(1 - (reloadProgress - 0.42) / 0.3) * 0.16;
        }
      }
      this.weapon.magMesh.position.y = baseMagY + magOffsetY;
    }

    if (this.weapon.boltMesh) {
      if (this.weapon.boltMesh.userData.baseZ === undefined) {
        this.weapon.boltMesh.userData.baseZ = this.weapon.boltMesh.position.z;
      }
      const baseBoltZ = this.weapon.boltMesh.userData.baseZ as number;
      let boltPull = 0;
      if (this.isReloading && reloadProgress >= 0.74 && reloadProgress <= 0.94) {
        boltPull = Math.sin(((reloadProgress - 0.74) / 0.2) * Math.PI) * 0.065;
      }
      this.weapon.boltMesh.position.z = baseBoltZ + this.recoilAmount * 0.055 + boltPull;
    }

    const swayX =
      Math.sin(this.breathePhase * 0.8) * 0.0035 +
      Math.cos(this.walkBobPhase * 0.5) * 0.013 +
      this.lookSwayX;
    const swayY =
      Math.cos(this.breathePhase * 1.4) * 0.0035 +
      Math.abs(Math.sin(this.walkBobPhase)) * 0.014 +
      this.lookSwayY;

    this.weapon.root.position.set(
      0.24 + swayX - reloadWave * 0.04,
      -0.21 + swayY - reloadWave * 0.12 - equipDip,
      -0.43 + this.recoilAmount * 0.088,
    );
    this.weapon.gunPivot.rotation.set(
      this.recoilAmount * 0.15 - reloadWave * 0.32 + equipPitch,
      0.055 + reloadWave * 0.28 + this.lookSwayX * 1.4,
      reloadWave * 0.46 + this.strafeTilt * 1.6 + this.recoilRoll,
    );

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      this.weapon.muzzleFlash.visible = true;
      this.weapon.muzzleFlash.rotation.z += 0.8;
      this.weapon.muzzleLight.intensity = 7.5;
    } else {
      this.weapon.muzzleFlash.visible = false;
      this.weapon.muzzleLight.intensity = 0;
    }
  }

  private animateProps(dt: number): void {
    const t = performance.now() * 0.004;
    if (this.keycardHandle && !this.keycardCollected) {
      this.keycardHandle.cardMesh.rotation.y += dt * 1.8;
      this.keycardHandle.cardMesh.position.y = 1.25 + Math.sin(t) * 0.08;
    }
    for (const r of this.relayNodes) {
      if (!r.destroyed) {
        r.handle.coreMesh.rotation.y += dt * 2.2;
        r.handle.ringMesh.rotation.x += dt * 1.6;
        r.handle.ringMesh.rotation.y -= dt * 1.1;
      }
    }
    for (const pk of this.pickups) {
      if (!pk.collected) {
        pk.handle.crateGroup.rotation.y += dt * 1.4;
        pk.handle.crateGroup.position.y = 0.65 + Math.sin(t + pk.config.x) * 0.06;
      }
    }
  }

  private updateCrosshairHover(): void {
    this.raycaster.setFromCamera(_screenCenter, this.camera);
    const targets =
      this.relayHitMeshes.length > 0
        ? [...this.enemyHitMeshes, ...this.relayHitMeshes]
        : this.enemyHitMeshes;
    const hits = this.raycaster.intersectObjects(targets, false);
    let aiming = false;
    if (hits.length > 0) {
      const enemy = hits[0].object.userData.enemy as ActiveEnemy | undefined;
      const relay = hits[0].object.userData.relay as ActiveRelayNode | undefined;
      if (
        enemy &&
        enemy.alive &&
        this.hasLineOfSight(this.playerX, this.playerZ, enemy.x, enemy.z)
      ) {
        aiming = true;
      } else if (
        relay &&
        !relay.destroyed &&
        this.hasLineOfSight(this.playerX, this.playerZ, relay.x, relay.z)
      ) {
        aiming = true;
      }
    }
    this.isAimingAtEnemy = aiming;
  }

  private getObjectiveString(): { text: string; progress: number } {
    const lvl = this.currentLevel;

    if (lvl.missionType === 'KEYCARD' && lvl.keycardPos) {
      if (this.keycardCollected) {
        return { text: 'AIRLOCK POWERED — REACH EXTRACTION LIFT', progress: 1 };
      }
      return { text: 'LOCATE SECURITY KEYCARD TO POWER LIFT', progress: 0 };
    }

    if (lvl.missionType === 'TERMINAL_HACK' && lvl.terminalPos) {
      const hackDuration = lvl.hackDuration ?? 3.0;
      if (this.hackComplete) {
        return { text: 'AIRLOCK UNLOCKED — ADVANCE TO EXTRACTION', progress: 1 };
      }
      if (this.hackProgress > 0) {
        const pct = Math.min(100, Math.round((this.hackProgress / hackDuration) * 100));
        return {
          text: `OVERRIDING TERMINAL... ${pct}%`,
          progress: this.hackProgress / hackDuration,
        };
      }
      return {
        text: `HACK OVERRIDE TERMINAL (STAND NEAR ${hackDuration.toFixed(1)}s)`,
        progress: 0,
      };
    }

    if (lvl.missionType === 'POWER_NODES' && this.relayNodes.length > 0) {
      const total = this.relayNodes.length;
      const destroyed = this.relayNodes.filter((n) => n.destroyed).length;
      if (destroyed >= total) {
        return { text: 'RELAYS DESTROYED — STEP INTO LIFT PORTAL', progress: 1 };
      }
      return {
        text: `SHOOT RED LOCKDOWN RELAYS (${destroyed}/${total})`,
        progress: destroyed / total,
      };
    }

    if (lvl.missionType === 'HOSTILE_SWEEP') {
      const total = this.enemies.length;
      const dead = this.enemies.filter((e) => !e.alive).length;
      const remaining = total - dead;
      if (remaining <= 0) {
        return { text: 'SECTOR PURGED — ADVANCE TO EXIT PORTAL', progress: 1 };
      }
      return {
        text: `ELIMINATE ALL HOSTILES (${remaining} LEFT)`,
        progress: total > 0 ? dead / total : 0,
      };
    }

    const warden = this.enemies.find((e) => e.config.kind === 'WARDEN');
    const bossLabel =
      warden?.config.bossTitle?.split(' // ')[0] ||
      CHAPTER_METADATA[this.currentChapter].bossName?.split(' // ')[0] ||
      'SECTOR BOSS';

    if (this.exitUnlocked) {
      return lvl.id === TOTAL_CHAPTERS
        ? { text: `${bossLabel} ELIMINATED — STEP INTO SURFACE FREEDOM`, progress: 1 }
        : { text: `${bossLabel} ELIMINATED — ADVANCE TO NEXT SECTOR`, progress: 1 };
    }
    return { text: `ELIMINATE ${bossLabel} TO UNSEAL EXIT`, progress: 0 };
  }

  public emitHud(force: boolean): void {
    if (!force && this.phase !== 'PLAYING') return;
    const meta = CHAPTER_METADATA[this.currentChapter];
    const obj = this.getObjectiveString();
    const warden = this.enemies.find((e) => e.config.kind === 'WARDEN') ?? null;
    const spec = WEAPON_LEVELS[this.weaponLevel];
    const nextTier =
      this.unlockedWeaponLevel < 4
        ? WEAPON_LEVELS[(this.unlockedWeaponLevel + 1) as WeaponLevelId].unlockKills
        : null;

    this.callbacks.onHudUpdate({
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      ammo: this.ammo,
      reserveAmmo: this.reserveAmmo,
      maxMag: spec.magSize,
      isReloading: this.isReloading,
      reloadProgress: this.isReloading ? 1 - this.reloadTimer / RELOAD_DURATION : 0,
      weaponLevel: this.weaponLevel,
      unlockedWeaponLevel: this.unlockedWeaponLevel,
      weaponName: spec.name,
      weaponCaliber: spec.caliber,
      nextWeaponKills: nextTier,
      chapter: this.currentChapter,
      chapterTitle: `CH.${this.currentChapter}/${TOTAL_CHAPTERS}: ${meta.title}`,
      chapterSubtitle: meta.subtitle,
      objectiveText: obj.text,
      objectiveProgress: obj.progress,
      isAimingAtEnemy: this.isAimingAtEnemy,
      hitMarkerTimer: this.hitMarkerTimer,
      damageFlash: this.damageFlash,
      kills: this.kills,
      bossHp: warden && warden.alive ? Math.max(0, Math.ceil(warden.hp)) : null,
      bossMaxHp: warden ? warden.maxHp : null,
      bossName:
        warden && warden.alive
          ? warden.config.bossTitle || meta.bossName || 'SECTOR COMMANDER'
          : null,
      isDesktopLocked: this.isPointerLocked,
      damagePopups: this.damagePopups.map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
        amount: p.amount,
        isKill: p.isKill,
      })),
      eventNotice: this.eventNotice,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.visualViewport?.removeEventListener('resize', this.onResize);
    document.removeEventListener('fullscreenchange', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mouseup', this.onWindowMouseUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.removeEventListener('mousedown', this.onCanvasMouseDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.onCanvasContextMenu);

    this.clearCurrentLevel();
    for (const m of this.sharedLevelMaterials) m.dispose();
    this.envMap.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

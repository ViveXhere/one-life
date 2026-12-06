import * as THREE from 'three';
import { GlbAssetKey, GlbAssetRegistry, findAnimationClip } from './assets';
import { SceneryProp } from './levels';
import { WeaponLevelId } from './types';

export type EnemyAnimState = 'IDLE' | 'WALK' | 'ATTACK' | 'HIT' | 'DEATH';

export interface EnemyModelHandles {
  root: THREE.Group;
  visualRoot: THREE.Object3D;
  headOrTurret: THREE.Object3D;
  visorMeshes: THREE.Mesh[];
  armorMeshes: THREE.Mesh[];
  muzzlePoint: THREE.Object3D;
  telegraphBeam: THREE.Mesh;
  hitMeshes: THREE.Object3D[];
  mixer: THREE.AnimationMixer | null;
  setAnimState: (
    state: EnemyAnimState,
    dt: number,
    walkPhase: number,
    flinchAlpha: number,
    deathAlpha: number,
  ) => void;
}

export interface WeaponViewModel {
  root: THREE.Group;
  gunPivot: THREE.Group;
  muzzleFlash: THREE.Group;
  muzzleLight: THREE.PointLight;
  magMesh?: THREE.Object3D;
  boltMesh?: THREE.Object3D;
  applyWeaponTier: (level: WeaponLevelId) => void;
}

// Shared contact shadow texture (created once, reused across all characters)
let sharedShadowTex: THREE.CanvasTexture | null = null;
function getContactShadowTexture(): THREE.CanvasTexture {
  if (sharedShadowTex) return sharedShadowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0,0,0,0.82)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  sharedShadowTex = new THREE.CanvasTexture(canvas);
  return sharedShadowTex;
}

function createContactShadow(radius: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  return mesh;
}

function createTelegraphBeam(colorHex: number, radius: number): THREE.Mesh {
  const beamGeo = new THREE.CylinderGeometry(radius, radius, 1, 6);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 0.5);
  const beamMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.72,
  });
  const mesh = new THREE.Mesh(beamGeo, beamMat);
  mesh.visible = false;
  return mesh;
}

function bindGlbEnemy(
  key: GlbAssetKey,
  registry: GlbAssetRegistry | undefined,
  targetHeight: number,
  muzzleY: number,
  hitRadius: number,
  hitHeight: number,
  shadowRadius: number,
): EnemyModelHandles | null {
  if (!registry) return null;
  const inst = registry.instantiate(key);
  if (!inst) return null;

  const root = new THREE.Group();
  root.add(createContactShadow(shadowRadius));

  const visualRoot = inst.object;
  const box = new THREE.Box3().setFromObject(visualRoot);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (size.y > 0.001) {
    visualRoot.scale.multiplyScalar(targetHeight / size.y);
  }
  const scaledBox = new THREE.Box3().setFromObject(visualRoot);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  visualRoot.position.x -= center.x;
  visualRoot.position.z -= center.z;
  visualRoot.position.y -= scaledBox.min.y;
  root.add(visualRoot);

  const armorMeshes: THREE.Mesh[] = [];
  visualRoot.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      armorMeshes.push(child as THREE.Mesh);
    }
  });

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, muzzleY, 0.55);
  root.add(muzzlePoint);

  const telegraphBeam = createTelegraphBeam(0xff2233, 0.018);
  muzzlePoint.add(telegraphBeam);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(hitRadius, hitRadius, hitHeight, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = hitHeight * 0.5;
  root.add(hitProxy);

  const mixer = new THREE.AnimationMixer(visualRoot);
  const clips = inst.animations;
  const actions: Partial<Record<EnemyAnimState, THREE.AnimationAction>> = {};
  const idleClip = findAnimationClip(clips, ['idle', 'stand', 'breath']);
  const walkClip = findAnimationClip(clips, ['walk', 'run', 'patrol', 'move']);
  const attackClip = findAnimationClip(clips, ['attack', 'shoot', 'fire', 'aim']);
  const hitClip = findAnimationClip(clips, ['hit', 'flinch', 'damage']);
  const deathClip = findAnimationClip(clips, ['death', 'die', 'fall']);

  if (idleClip) actions.IDLE = mixer.clipAction(idleClip);
  if (walkClip) actions.WALK = mixer.clipAction(walkClip);
  if (attackClip) actions.ATTACK = mixer.clipAction(attackClip);
  if (hitClip) {
    actions.HIT = mixer.clipAction(hitClip);
    actions.HIT.loop = THREE.LoopOnce;
  }
  if (deathClip) {
    actions.DEATH = mixer.clipAction(deathClip);
    actions.DEATH.loop = THREE.LoopOnce;
    actions.DEATH.clampWhenFinished = true;
  }

  let currentAction: THREE.AnimationAction | null = null;
  let currentState: EnemyAnimState | null = null;
  if (actions.IDLE) {
    currentAction = actions.IDLE;
    currentState = 'IDLE';
    currentAction.play();
  }

  return {
    root,
    visualRoot,
    headOrTurret: visualRoot,
    visorMeshes: [],
    armorMeshes,
    muzzlePoint,
    telegraphBeam,
    hitMeshes: [hitProxy],
    mixer,
    setAnimState: (state, dt, _walkPhase, flinchAlpha, deathAlpha) => {
      if (state !== currentState) {
        const next = actions[state] ?? actions.IDLE ?? null;
        if (next && next !== currentAction) {
          next.reset().fadeIn(0.15).play();
          currentAction?.fadeOut(0.15);
          currentAction = next;
        }
        currentState = state;
      }
      mixer.update(dt);
      if (!actions.HIT && flinchAlpha > 0) {
        visualRoot.rotation.x = -flinchAlpha * 0.25;
      } else if (state !== 'DEATH') {
        visualRoot.rotation.x = THREE.MathUtils.damp(visualRoot.rotation.x, 0, 12, dt);
      }
      if (!actions.DEATH && deathAlpha > 0) {
        visualRoot.rotation.x = -deathAlpha * 1.45;
        visualRoot.position.y = -deathAlpha * 0.5;
      }
    },
  };
}

/**
 * Realistic Anatomical Human Tactical Operative Rig (used for Guards & Heavy Warden)
 * Built with organic CapsuleGeometry limbs, contoured LatheGeometry torso/helm,
 * two-handed rifle grip, articulated hips/knees/shoulders, and NVG optics.
 */
function buildHumanSoldierRig(opts: {
  scale: number;
  fabricColor: number;
  armorColor: number;
  skinColor: number;
  opticColor?: number;
  isBoss: boolean;
}): EnemyModelHandles {
  const { scale, fabricColor, armorColor, skinColor, opticColor = 0xff1e2d, isBoss } = opts;
  const root = new THREE.Group();
  root.add(createContactShadow(0.72 * scale));

  const fabricMat = new THREE.MeshStandardMaterial({
    color: fabricColor,
    roughness: 0.86,
    metalness: 0.08,
  });
  const plateMat = new THREE.MeshPhysicalMaterial({
    color: armorColor,
    roughness: 0.42,
    metalness: 0.65,
    clearcoat: 0.15,
    envMapIntensity: 1.2,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x0e0f13,
    roughness: 0.62,
    metalness: 0.18,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.68,
    metalness: 0.04,
  });
  const gunMetalMat = new THREE.MeshStandardMaterial({
    color: 0x20242e,
    roughness: 0.26,
    metalness: 0.9,
    envMapIntensity: 1.35,
  });
  const opticMat = new THREE.MeshStandardMaterial({
    color: opticColor,
    emissive: opticColor,
    emissiveIntensity: 2.8,
    roughness: 0.15,
  });

  const rig = new THREE.Group();
  rig.scale.setScalar(scale);
  root.add(rig);

  // Pelvis / Hip base at y = 0.92
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.08, 6, 12), fabricMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.position.y = 0.92;
  rig.add(pelvis);

  // Tactical utility belt + side holsters
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.18, 0.09, 14), leatherMat);
  belt.position.y = 0.96;
  belt.scale.set(1.05, 1, 0.78);
  rig.add(belt);

  // Articulated Human Legs (hip -> thigh -> knee -> shin -> contoured boot)
  const makeHumanLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.12, 0.9, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.3, 6, 10), fabricMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;

    // Thigh holster / ammo pouch
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.1), leatherMat);
    pouch.position.set(side * 0.075, -0.22, 0);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.y = -0.43;

    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), leatherMat);
    kneePad.position.set(0, 0, 0.032);
    kneePad.scale.set(1, 1.15, 0.65);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.3, 6, 10), fabricMat);
    shin.position.y = -0.21;
    shin.castShadow = true;

    const bootAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.14, 10), leatherMat);
    bootAnkle.position.y = -0.38;
    const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.12, 6, 10), leatherMat);
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.position.set(0, -0.435, 0.055);

    kneeGroup.add(kneePad, shin, bootAnkle, bootFoot);
    hip.add(thigh, pouch, kneeGroup);
    return { hip, kneeGroup };
  };

  const leftLeg = makeHumanLeg(-1);
  const rightLeg = makeHumanLeg(1);
  rig.add(leftLeg.hip, rightLeg.hip);

  // Articulated Human Upper Body (Spine / Waist -> Ribcage -> Chest Plate Carrier)
  const spineGroup = new THREE.Group();
  spineGroup.position.y = 0.98;
  rig.add(spineGroup);

  // Organic tapered human torso via LatheGeometry
  const torsoPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.155, 0.02),
    new THREE.Vector2(0.148, 0.14), // natural waist indent
    new THREE.Vector2(0.195, 0.34), // broad chest / lats
    new THREE.Vector2(0.185, 0.48), // collar / traps
    new THREE.Vector2(0.075, 0.54), // neck base
    new THREE.Vector2(0.0, 0.54),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 14);
  const torsoMesh = new THREE.Mesh(torsoGeo, fabricMat);
  torsoMesh.scale.set(1.12, 1, 0.72); // anatomical wider-than-deep chest profile
  torsoMesh.castShadow = true;
  spineGroup.add(torsoMesh);

  // Tactical Plate Carrier Vest (front + back ballistic plates + mag pouches)
  const chestRig = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.27), plateMat);
  chestRig.position.set(0, 0.32, 0.01);
  const chestMag1 = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.12, 0.05), leatherMat);
  chestMag1.position.set(-0.08, 0.22, 0.16);
  const chestMag2 = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.12, 0.05), leatherMat);
  chestMag2.position.set(0, 0.22, 0.16);
  const chestMag3 = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.12, 0.05), leatherMat);
  chestMag3.position.set(0.08, 0.22, 0.16);
  spineGroup.add(chestRig, chestMag1, chestMag2, chestMag3);

  // Boss reactor / heavy collar armor
  const bossCoreMeshes: THREE.Mesh[] = [];
  if (isBoss) {
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 12), opticMat);
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 0.38, 0.155);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 16), plateMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.5, 0);
    spineGroup.add(core, collar);
    bossCoreMeshes.push(core);
  }

  // Human Neck + Contoured Head + Balaclava + Ballistic Helmet + Dual NVG Optics
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.54, 0.01);
  spineGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.074, 0.11, 10), skinMat);
  neck.position.y = 0.04;

  // Cranium + sculpted jaw/mask
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 12), fabricMat);
  cranium.position.y = 0.17;
  cranium.scale.set(0.92, 1.08, 1.02);

  // Exposed bridge around eyes (subtle human face band)
  const eyeBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.055, 12, 1, false, -0.7, 1.4), skinMat);
  eyeBridge.position.set(0, 0.185, 0.018);

  // Ballistic Ops-Core style combat helmet shell
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    plateMat,
  );
  helmet.position.set(0, 0.19, -0.008);
  helmet.rotation.x = -0.12;

  // Dual NVG / Tactical Crimson Optic Tubes
  const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), leatherMat);
  nvgMount.position.set(0, 0.22, 0.128);
  const leftOptic = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.065, 10), opticMat);
  leftOptic.rotation.x = Math.PI / 2;
  leftOptic.position.set(-0.036, 0.2, 0.14);
  const rightOptic = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.065, 10), opticMat);
  rightOptic.rotation.x = Math.PI / 2;
  rightOptic.position.set(0.036, 0.2, 0.14);

  headGroup.add(neck, cranium, eyeBridge, helmet, nvgMount, leftOptic, rightOptic);

  // Articulated Upper Arms + Forearms + Gloved Hands gripping Tactical Rifle
  const armsGroup = new THREE.Group();
  armsGroup.position.set(0, 0.44, 0.02);
  spineGroup.add(armsGroup);

  const lShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), plateMat);
  lShoulder.position.set(-0.22, 0, 0);
  const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), plateMat);
  rShoulder.position.set(0.22, 0, 0);
  armsGroup.add(lShoulder, rShoulder);

  // Right arm (trigger arm)
  const rUpperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.22, 6, 8), fabricMat);
  rUpperArm.position.set(0.22, -0.11, 0.06);
  rUpperArm.rotation.x = -0.55;
  rUpperArm.rotation.z = 0.18;
  const rForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.2, 6, 8), fabricMat);
  rForearm.position.set(0.15, -0.17, 0.22);
  rForearm.rotation.x = 1.25;
  rForearm.rotation.z = 0.35;
  const rGlove = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), leatherMat);
  rGlove.position.set(0.08, -0.15, 0.33);

  // Left arm (support arm reaching across to rifle handguard)
  const lUpperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.22, 6, 8), fabricMat);
  lUpperArm.position.set(-0.22, -0.12, 0.09);
  lUpperArm.rotation.x = -0.68;
  lUpperArm.rotation.z = -0.24;
  const lForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.22, 6, 8), fabricMat);
  lForearm.position.set(-0.08, -0.16, 0.31);
  lForearm.rotation.x = 1.15;
  lForearm.rotation.z = -0.58;
  const lGlove = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), leatherMat);
  lGlove.position.set(0.04, -0.13, 0.49);

  armsGroup.add(rUpperArm, rForearm, rGlove, lUpperArm, lForearm, lGlove);

  // Soldier's Two-Handed Rifle / Heavy Weapon
  const rifleGroup = new THREE.Group();
  rifleGroup.position.set(0.06, -0.13, 0.4);
  const receiver = new THREE.Mesh(
    new THREE.BoxGeometry(isBoss ? 0.1 : 0.055, isBoss ? 0.13 : 0.08, 0.44),
    gunMetalMat,
  );
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(isBoss ? 0.028 : 0.016, isBoss ? 0.032 : 0.018, isBoss ? 0.56 : 0.4, 8),
    gunMetalMat,
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.015, 0.38);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.15, 0.065), leatherMat);
  mag.position.set(0, -0.09, 0.06);
  mag.rotation.x = 0.18;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.095, 0.2), leatherMat);
  stock.position.set(0, -0.01, -0.26);
  const laserEmit = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), opticMat);
  laserEmit.position.set(0, 0.015, isBoss ? 0.66 : 0.58);
  rifleGroup.add(receiver, barrel, mag, stock, laserEmit);
  armsGroup.add(rifleGroup);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.015, isBoss ? 0.68 : 0.6);
  rifleGroup.add(muzzlePoint);

  const telegraphBeam = createTelegraphBeam(0xff1e2d, isBoss ? 0.024 : 0.015);
  muzzlePoint.add(telegraphBeam);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48 * scale, 0.48 * scale, 1.92 * scale, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.96 * scale;
  root.add(hitProxy);

  return {
    root,
    visualRoot: rig,
    headOrTurret: headGroup,
    visorMeshes: [leftOptic, rightOptic, laserEmit, ...bossCoreMeshes],
    armorMeshes: [chestRig, helmet, lShoulder, rShoulder],
    muzzlePoint,
    telegraphBeam,
    hitMeshes: [hitProxy],
    mixer: null,
    setAnimState: (state, dt, walkPhase, flinchAlpha, deathAlpha) => {
      if (state === 'DEATH') {
        rig.rotation.x = -deathAlpha * 1.48;
        rig.position.y = -deathAlpha * 0.42 * scale;
        leftLeg.kneeGroup.rotation.x = deathAlpha * 0.9;
        rightLeg.kneeGroup.rotation.x = deathAlpha * 0.65;
        return;
      }

      const stride = state === 'WALK' ? Math.sin(walkPhase) * 0.56 : 0;
      const lKneeBend = state === 'WALK' ? Math.max(0, -Math.sin(walkPhase)) * 0.65 : 0.06;
      const rKneeBend = state === 'WALK' ? Math.max(0, Math.sin(walkPhase)) * 0.65 : 0.06;

      leftLeg.hip.rotation.x = THREE.MathUtils.damp(leftLeg.hip.rotation.x, stride, 14, dt);
      rightLeg.hip.rotation.x = THREE.MathUtils.damp(rightLeg.hip.rotation.x, -stride, 14, dt);
      leftLeg.kneeGroup.rotation.x = THREE.MathUtils.damp(
        leftLeg.kneeGroup.rotation.x,
        lKneeBend,
        14,
        dt,
      );
      rightLeg.kneeGroup.rotation.x = THREE.MathUtils.damp(
        rightLeg.kneeGroup.rotation.x,
        rKneeBend,
        14,
        dt,
      );

      // Rifle raise & shoulder aim when attacking
      const targetArmPitch = state === 'ATTACK' ? -0.18 : 0.04;
      armsGroup.rotation.x = THREE.MathUtils.damp(armsGroup.rotation.x, targetArmPitch, 14, dt);

      // Subtle breathing + upper body hit flinch
      const breathe = Math.sin(performance.now() * 0.0032) * 0.022;
      spineGroup.rotation.x = THREE.MathUtils.damp(
        spineGroup.rotation.x,
        breathe - flinchAlpha * 0.38,
        16,
        dt,
      );
      spineGroup.rotation.y = THREE.MathUtils.damp(
        spineGroup.rotation.y,
        (state === 'WALK' ? Math.sin(walkPhase) * 0.06 : 0) + flinchAlpha * 0.2,
        14,
        dt,
      );
    },
  };
}

export function buildSentinelGuard(registry?: GlbAssetRegistry): EnemyModelHandles {
  const glbHandle = bindGlbEnemy('guard', registry, 1.85, 1.34, 0.48, 1.92, 0.72);
  if (glbHandle) return glbHandle;

  return buildHumanSoldierRig({
    scale: 1.0,
    fabricColor: 0x22262e,
    armorColor: 0x323946,
    skinColor: 0x8d6e5a,
    isBoss: false,
  });
}

export function buildRusherTrooper(registry?: GlbAssetRegistry): EnemyModelHandles {
  const glbHandle = bindGlbEnemy('guard', registry, 1.78, 1.28, 0.46, 1.82, 0.65);
  if (glbHandle) return glbHandle;

  return buildHumanSoldierRig({
    scale: 0.95,
    fabricColor: 0x2b1218,
    armorColor: 0x991b1b,
    skinColor: 0x8d6e5a,
    opticColor: 0xfbbf24,
    isBoss: false,
  });
}

export function buildHeavyEnforcer(registry?: GlbAssetRegistry): EnemyModelHandles {
  const glbHandle = bindGlbEnemy('guard', registry, 2.02, 1.44, 0.54, 2.08, 0.82);
  if (glbHandle) return glbHandle;

  return buildHumanSoldierRig({
    scale: 1.1,
    fabricColor: 0x161920,
    armorColor: 0x3a2e22,
    skinColor: 0x7b5f4e,
    opticColor: 0xff7b1c,
    isBoss: false,
  });
}

const BOSS_VARIANTS = [
  { fabric: 0x16181f, armor: 0x451a24, optic: 0xff1e2d },
  { fabric: 0x1e293b, armor: 0x0284c7, optic: 0x38bdf8 },
  { fabric: 0x271912, armor: 0xb45309, optic: 0xfbbf24 },
  { fabric: 0x132a24, armor: 0x0f766e, optic: 0x2dd4bf },
  { fabric: 0x1e1b2e, armor: 0x6d28d9, optic: 0xc084fc },
];

export function buildWardenBoss(
  registry?: GlbAssetRegistry,
  chapterId = 50,
): EnemyModelHandles {
  const glbHandle = bindGlbEnemy('warden', registry, 2.42, 1.68, 0.75, 2.45, 1.1);
  if (glbHandle) return glbHandle;

  const variant = BOSS_VARIANTS[(Math.max(0, Math.floor(chapterId / 5) - 1)) % BOSS_VARIANTS.length];
  return buildHumanSoldierRig({
    scale: 1.32,
    fabricColor: variant.fabric,
    armorColor: variant.armor,
    skinColor: 0x735848,
    opticColor: variant.optic,
    isBoss: true,
  });
}

/**
 * Hovering Armed Quad-Rotor Security Drone
 */
export function buildHoverDrone(registry?: GlbAssetRegistry): EnemyModelHandles {
  const glbHandle = bindGlbEnemy('sniper', registry, 1.4, 1.65, 0.55, 1.5, 0.7);
  if (glbHandle) return glbHandle;

  const root = new THREE.Group();
  root.add(createContactShadow(0.75));

  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.85,
    envMapIntensity: 1.4,
  });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.25,
    metalness: 0.9,
  });
  const opticMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 3.0,
    roughness: 0.15,
  });

  const rig = new THREE.Group();
  rig.position.y = 1.65;
  root.add(rig);

  const hull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), shellMat);
  hull.scale.set(1.15, 0.75, 1.25);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 24), rotorMat);
  halo.rotation.x = Math.PI / 2;

  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), opticMat);
  eye.position.set(0, -0.02, 0.34);

  const gunL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.42, 8), rotorMat);
  gunL.rotation.x = Math.PI / 2;
  gunL.position.set(-0.28, -0.1, 0.22);

  const gunR = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.42, 8), rotorMat);
  gunR.rotation.x = Math.PI / 2;
  gunR.position.set(0.28, -0.1, 0.22);

  rig.add(hull, halo, eye, gunL, gunR);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, -0.06, 0.45);
  rig.add(muzzlePoint);

  const telegraphBeam = createTelegraphBeam(0x38bdf8, 0.015);
  muzzlePoint.add(telegraphBeam);

  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 1.65;
  root.add(hitProxy);

  return {
    root,
    visualRoot: rig,
    headOrTurret: rig,
    visorMeshes: [eye],
    armorMeshes: [hull, halo],
    muzzlePoint,
    telegraphBeam,
    hitMeshes: [hitProxy],
    mixer: null,
    setAnimState: (state, dt, walkPhase, flinchAlpha, deathAlpha) => {
      if (state === 'DEATH') {
        rig.position.y = Math.max(0.25, 1.65 - deathAlpha * 1.4);
        rig.rotation.z = deathAlpha * 1.2;
        rig.rotation.x = deathAlpha * 0.8;
        return;
      }
      const hover = Math.sin(performance.now() * 0.005 + walkPhase) * 0.14;
      rig.position.y = 1.65 + hover;
      halo.rotation.z += dt * 7.5;
      rig.rotation.x = THREE.MathUtils.damp(
        rig.rotation.x,
        (state === 'WALK' ? 0.14 : 0.04) - flinchAlpha * 0.35,
        12,
        dt,
      );
      rig.rotation.z = THREE.MathUtils.damp(
        rig.rotation.z,
        Math.sin(walkPhase) * 0.12 + flinchAlpha * 0.25,
        12,
        dt,
      );
    },
  };
}

/**
 * Heavy Automated Sniper Turret (Chapter 2)
 */
export function buildSniperTurret(registry?: GlbAssetRegistry): EnemyModelHandles {
  const glbHandle = bindGlbEnemy('sniper', registry, 1.85, 1.42, 0.55, 1.85, 0.85);
  if (glbHandle) return glbHandle;

  const root = new THREE.Group();
  root.add(createContactShadow(0.85));

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x20242d,
    roughness: 0.6,
    metalness: 0.55,
    envMapIntensity: 1.15,
  });
  const barrelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.45,
  });
  const opticMat = new THREE.MeshStandardMaterial({
    color: 0xff1e2d,
    emissive: 0xff001a,
    emissiveIntensity: 2.8,
    roughness: 0.15,
  });

  const rig = new THREE.Group();
  root.add(rig);

  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.18, 0.18), baseMat);
    leg.position.set(Math.sin(angle) * 0.36, 0.52, Math.cos(angle) * 0.36);
    leg.rotation.z = Math.sin(angle) * 0.28;
    leg.rotation.x = -Math.cos(angle) * 0.28;
    rig.add(leg);
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.36, 12), baseMat);
  hub.position.y = 1.1;
  rig.add(hub);

  const turretHead = new THREE.Group();
  turretHead.position.y = 1.42;

  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.68), baseMat);
  const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.5), barrelMat);
  shroud.position.set(0, 0.04, 0.45);
  const longBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 1.2, 10), barrelMat);
  longBarrel.rotation.x = Math.PI / 2;
  longBarrel.position.set(0, 0, 0.78);
  const optic = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), opticMat);
  optic.position.set(0, 0.18, 0.34);

  turretHead.add(housing, shroud, longBarrel, optic);
  rig.add(turretHead);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0, 1.38);
  turretHead.add(muzzlePoint);

  const telegraphBeam = createTelegraphBeam(0xff2233, 0.018);
  muzzlePoint.add(telegraphBeam);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 1.85, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.92;
  root.add(hitProxy);

  return {
    root,
    visualRoot: rig,
    headOrTurret: turretHead,
    visorMeshes: [optic],
    armorMeshes: [housing, shroud],
    muzzlePoint,
    telegraphBeam,
    hitMeshes: [hitProxy],
    mixer: null,
    setAnimState: (state, dt, _walkPhase, flinchAlpha, deathAlpha) => {
      if (state === 'DEATH') {
        turretHead.rotation.x = deathAlpha * 0.95;
        rig.scale.y = Math.max(0.25, 1 - deathAlpha * 0.7);
        return;
      }
      turretHead.rotation.x = THREE.MathUtils.damp(
        turretHead.rotation.x,
        -flinchAlpha * 0.22,
        14,
        dt,
      );
    },
  };
}

/**
 * Chapter 1 Security Keycard Pedestal
 */
export function buildKeycardObjective(): {
  root: THREE.Group;
  cardMesh: THREE.Group;
  light: THREE.PointLight;
} {
  const root = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1d212b,
    roughness: 0.45,
    metalness: 0.75,
    envMapIntensity: 1.2,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.8,
    roughness: 0.25,
    metalness: 0.2,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.9, 10), baseMat);
  plinth.position.y = 0.45;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 8, 28), trimMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.92;
  root.add(plinth, ring);

  const cardMesh = new THREE.Group();
  cardMesh.position.y = 1.25;
  const cardBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.24, 0.03),
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.9,
      roughness: 0.2,
      metalness: 0.5,
    }),
  );
  const cardStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.05, 0.035),
    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  );
  cardStripe.position.y = -0.05;
  cardMesh.add(cardBody, cardStripe);
  root.add(cardMesh);

  const light = new THREE.PointLight(0x38bdf8, 4.2, 9);
  light.position.y = 1.45;
  root.add(light);

  return { root, cardMesh, light };
}

/**
 * Shootable OMEGA Lockdown Relay Core (for POWER_NODES missions)
 */
export function buildRelayCore(): {
  root: THREE.Group;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  light: THREE.PointLight;
} {
  const root = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e232d,
    roughness: 0.45,
    metalness: 0.8,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xef4444,
    emissiveIntensity: 2.6,
    roughness: 0.2,
  });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 0.85, 10), baseMat);
  pedestal.position.y = 0.425;

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 10), baseMat);
  cap.position.y = 2.05;

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), coreMat);
  coreMesh.position.y = 1.42;

  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.035, 8, 24), coreMat);
  ringMesh.position.y = 1.42;

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 2.2, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.1;

  const light = new THREE.PointLight(0xef4444, 4.5, 10);
  light.position.y = 1.5;

  root.add(pedestal, cap, coreMesh, ringMesh, hitMesh, light);
  return { root, coreMesh, ringMesh, hitMesh, light };
}

/**
 * Tactical Field Supply Pickup (Medkit Stim or 9MM AP Ammo Crate)
 */
export function buildSupplyPickup(kind: 'MEDKIT' | 'AMMO'): {
  root: THREE.Group;
  crateGroup: THREE.Group;
  light: THREE.PointLight;
} {
  const root = new THREE.Group();
  const isMed = kind === 'MEDKIT';
  const accentHex = isMed ? 0x22c55e : 0xf59e0b;

  const caseMat = new THREE.MeshStandardMaterial({
    color: isMed ? 0x1b2b22 : 0x2a2318,
    roughness: 0.48,
    metalness: 0.62,
    envMapIntensity: 1.1,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  const crateGroup = new THREE.Group();
  crateGroup.position.y = 0.65;

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.34), caseMat);
  crateGroup.add(box);

  if (isMed) {
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.36), glowMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.2, 0.36), glowMat);
    crateGroup.add(crossH, crossV);
  } else {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.065, 0.36), glowMat);
    band.position.y = 0.04;
    crateGroup.add(band);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.48, 24),
    new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.075;

  const light = new THREE.PointLight(accentHex, 2.8, 6.5);
  light.position.y = 1.0;

  root.add(crateGroup, ring, light);
  return { root, crateGroup, light };
}

/**
 * Chapter 2 Blast Door Override Terminal
 */
export function buildOverrideTerminal(screenTexture: THREE.CanvasTexture): {
  root: THREE.Group;
  ringMesh: THREE.Mesh;
  screenMat: THREE.MeshStandardMaterial;
  light: THREE.PointLight;
} {
  const root = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x222631,
    roughness: 0.4,
    metalness: 0.82,
    envMapIntensity: 1.2,
  });

  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.1, 0.72), metalMat);
  desk.position.y = 0.55;
  const monitorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.7, 0.14), metalMat);
  monitorFrame.position.set(0, 1.42, -0.1);
  monitorFrame.rotation.x = -0.2;

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTexture,
    emissive: 0xef4444,
    emissiveMap: screenTexture,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.58), screenMat);
  screen.position.set(0, 1.42, -0.02);
  screen.rotation.x = -0.2;

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(2.7, 2.96, 36), ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.075;

  const light = new THREE.PointLight(0xef4444, 4.2, 10);
  light.position.set(0, 1.8, 0.4);

  root.add(desk, monitorFrame, screen, ringMesh, light);
  return { root, ringMesh, screenMat, light };
}

/**
 * Extraction Door / Surface Exit Portal
 */
export function buildExitPortal(isFinalSurfaceExit: boolean): {
  root: THREE.Group;
  portalGlowMat: THREE.MeshBasicMaterial;
  beaconMat: THREE.MeshStandardMaterial;
  light: THREE.PointLight;
} {
  const root = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x222630,
    roughness: 0.38,
    metalness: 0.85,
    envMapIntensity: 1.3,
  });

  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.6), frameMat);
  leftPost.position.set(-1.55, 1.9, 0);
  const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.6), frameMat);
  rightPost.position.set(1.55, 1.9, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, 0.7), frameMat);
  lintel.position.set(0, 3.7, 0);

  const portalGlowMat = new THREE.MeshBasicMaterial({
    color: isFinalSurfaceExit ? 0xfbbf24 : 0x22c55e,
    transparent: true,
    opacity: 0.14,
  });
  const doorSheet = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 3.4), portalGlowMat);
  doorSheet.position.set(0, 1.7, 0);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.2), beaconMat);
  beacon.position.set(0, 3.72, 0.36);

  const light = new THREE.PointLight(0xef4444, 3.2, 11);
  light.position.set(0, 3.2, 0.8);

  root.add(leftPost, rightPost, lintel, doorSheet, beacon, light);
  return { root, portalGlowMat, beaconMat, light };
}

/**
 * Realistic Right-Side First-Person Weapons — 4 Distinct 3D Weapon Models
 * Tier 1: MK-18 Tactical Carbine
 * Tier 2: VX-9 Compact PDW / SMG
 * Tier 3: APEX-47 Heavy Assault Battle Rifle (ACOG Scope + Curved 7.62 Mag)
 * Tier 4: HELIOS Electromagnetic Twin-Rail Rifle (Plasma Coils + Holographic Prism)
 */
export function buildWeaponViewModel(registry?: GlbAssetRegistry): WeaponViewModel {
  const root = new THREE.Group();
  root.position.set(0.24, -0.21, -0.43);

  const gunPivot = new THREE.Group();
  gunPivot.rotation.y = 0.055;
  root.add(gunPivot);

  const tierGroups: Partial<Record<WeaponLevelId, THREE.Group>> = {};
  const tierMags: Partial<Record<WeaponLevelId, THREE.Object3D>> = {};
  const tierBolts: Partial<Record<WeaponLevelId, THREE.Object3D>> = {};

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0x1e222b,
    roughness: 0.9,
    metalness: 0.05,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x14161b,
    roughness: 0.65,
    metalness: 0.15,
  });
  const polymerMat = new THREE.MeshStandardMaterial({
    color: 0x101218,
    roughness: 0.85,
    metalness: 0.12,
  });
  const opticGlassMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.25,
  });

  const glbInst = registry?.instantiate('weapon');
  if (glbInst) {
    const model = glbInst.object;
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    model.scale.multiplyScalar(0.58 / maxDim);
    gunPivot.add(model);
  } else {
    // Shared First-Person Gloved Hands & Forearms
    const rightForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.24, 6, 10), sleeveMat);
    rightForearm.position.set(0.075, -0.17, 0.22);
    rightForearm.rotation.set(1.12, -0.15, 0.32);
    const rightHand = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.06, 6, 8), gloveMat);
    rightHand.position.set(0.008, -0.095, 0.09);
    rightHand.rotation.x = 0.35;

    const leftSupportArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.28, 6, 10), sleeveMat);
    leftSupportArm.position.set(-0.14, -0.17, -0.1);
    leftSupportArm.rotation.set(1.25, 0.32, -0.56);
    const leftSupportHand = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), gloveMat);
    leftSupportHand.position.set(-0.01, -0.075, -0.25);

    gunPivot.add(rightForearm, rightHand, leftSupportArm, leftSupportHand);

    // ========================================================
    // TIER 1: MK-18 CARBINE (Classic Suppressed AR Carbine)
    // ========================================================
    {
      const g1 = new THREE.Group();
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: 0x262b36,
        roughness: 0.28,
        metalness: 0.88,
        clearcoat: 0.25,
      });
      const steelMat = new THREE.MeshStandardMaterial({
        color: 0x525d6e,
        roughness: 0.2,
        metalness: 0.94,
      });
      const dotMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });

      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.068, 0.34), bodyMat);
      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.044, 0.22), polymerMat);
      lower.position.set(0, -0.045, 0.02);
      const handguard = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.033, 0.25, 8), bodyMat);
      handguard.rotation.x = Math.PI / 2;
      handguard.position.set(0, 0.005, -0.28);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.14, 10), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.006, -0.44);
      const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.18, 12), bodyMat);
      sup.rotation.x = Math.PI / 2;
      sup.position.set(0, 0.006, -0.57);

      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.042, 0.072), bodyMat);
      hood.position.set(0, 0.065, -0.02);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.034, 0.026), opticGlassMat);
      glass.position.set(0, 0.065, -0.057);
      const redRing = new THREE.Mesh(new THREE.RingGeometry(0.0055, 0.0072, 16), dotMat);
      redRing.position.set(0, 0.065, -0.03);

      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.15, 0.064), polymerMat);
      mag.position.set(0, -0.118, -0.055);
      mag.rotation.x = -0.15;
      const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.012, 0.022), steelMat);
      bolt.position.set(-0.01, 0.03, 0.16);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.09, 8), polymerMat);
      grip.position.set(0, -0.065, -0.26);
      grip.rotation.x = 0.2;

      g1.add(rec, lower, handguard, barrel, sup, hood, glass, redRing, mag, bolt, grip);
      gunPivot.add(g1);
      tierGroups[1] = g1;
      tierMags[1] = mag;
      tierBolts[1] = bolt;
    }

    // ========================================================
    // TIER 2: VX-9 TACTICAL SMG (Compact PDW + Extended Stick Mag)
    // ========================================================
    {
      const g2 = new THREE.Group();
      g2.visible = false;
      const smgBodyMat = new THREE.MeshPhysicalMaterial({
        color: 0x1e2d42,
        roughness: 0.3,
        metalness: 0.85,
        clearcoat: 0.35,
      });
      const chromeMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.2,
        metalness: 0.95,
      });
      const cyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

      // Tall compact PDW upper + squared vented shroud
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.078, 0.32), smgBodyMat);
      upper.position.set(0, 0.01, -0.06);
      const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.064, 0.16), polymerMat);
      shroud.position.set(0, 0.008, -0.28);
      const shortBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.14, 10), chromeMat);
      shortBarrel.rotation.x = Math.PI / 2;
      shortBarrel.position.set(0, 0.008, -0.41);
      const comp = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.044, 0.065), chromeMat);
      comp.position.set(0, 0.008, -0.49);

      // Side laser pods
      const sidePodL = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.12), cyanMat);
      sidePodL.position.set(-0.036, 0.015, -0.25);
      const sidePodR = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.12), polymerMat);
      sidePodR.position.set(0.036, 0.015, -0.25);

      // Sleek tubular micro-dot optic
      const opticTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.07, 12), smgBodyMat);
      opticTube.rotation.x = Math.PI / 2;
      opticTube.position.set(0, 0.072, -0.04);
      const reticle = new THREE.Mesh(new THREE.RingGeometry(0.005, 0.007, 16), cyanMat);
      reticle.position.set(0, 0.072, -0.04);

      // Slanted Extended 9MM Stick Mag
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.21, 0.042), chromeMat);
      mag.position.set(0, -0.118, -0.11);
      mag.rotation.x = -0.26;

      // Side charging knob
      const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.014, 0.022), chromeMat);
      bolt.position.set(-0.015, 0.032, 0.04);

      g2.add(upper, shroud, shortBarrel, comp, sidePodL, sidePodR, opticTube, reticle, mag, bolt);
      gunPivot.add(g2);
      tierGroups[2] = g2;
      tierMags[2] = mag;
      tierBolts[2] = bolt;
    }

    // ========================================================
    // TIER 3: APEX-47 HEAVY RIFLE (Battle Rifle + ACOG + Banana Mag)
    // ========================================================
    {
      const g3 = new THREE.Group();
      g3.visible = false;
      const bronzeMat = new THREE.MeshPhysicalMaterial({
        color: 0x3b2f24,
        roughness: 0.34,
        metalness: 0.84,
        clearcoat: 0.2,
      });
      const tanGripMat = new THREE.MeshStandardMaterial({
        color: 0x926239,
        roughness: 0.72,
        metalness: 0.18,
      });
      const heavySteelMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.25,
        metalness: 0.92,
      });
      const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.076, 0.38), bronzeMat);
      rec.position.set(0, 0.005, -0.02);
      const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.056, 0.28), tanGripMat);
      handguard.position.set(0, 0.004, -0.32);
      const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8), heavySteelMat);
      gasTube.rotation.x = Math.PI / 2;
      gasTube.position.set(0, 0.036, -0.31);
      const longBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.28, 10), heavySteelMat);
      longBarrel.rotation.x = Math.PI / 2;
      longBarrel.position.set(0, 0.006, -0.55);
      const brake = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.038, 0.085), heavySteelMat);
      brake.position.set(0, 0.006, -0.71);

      // Magnified ACOG Scope
      const acogBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.15, 12), bronzeMat);
      acogBody.rotation.x = Math.PI / 2;
      acogBody.position.set(0, 0.074, -0.02);
      const fiberTube = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 8), amberMat);
      fiberTube.rotation.x = Math.PI / 2;
      fiberTube.position.set(0, 0.105, -0.02);
      const crosshairDot = new THREE.Mesh(new THREE.RingGeometry(0.0055, 0.0075, 16), amberMat);
      crosshairDot.position.set(0, 0.074, -0.02);

      // Curved 7.62 Banana Mag (two angled segments)
      const mag = new THREE.Group();
      mag.position.set(0, -0.118, -0.08);
      const magTop = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.1, 0.068), polymerMat);
      magTop.rotation.x = -0.12;
      const magBot = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.1, 0.066), polymerMat);
      magBot.position.set(0, -0.085, -0.028);
      magBot.rotation.x = -0.36;
      mag.add(magTop, magBot);

      const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.016, 0.028), heavySteelMat);
      bolt.position.set(0.018, 0.022, 0.06);

      g3.add(rec, handguard, gasTube, longBarrel, brake, acogBody, fiberTube, crosshairDot, mag, bolt);
      gunPivot.add(g3);
      tierGroups[3] = g3;
      tierMags[3] = mag;
      tierBolts[3] = bolt;
    }

    // ========================================================
    // TIER 4: HELIOS RAIL-RIFLE (Twin-Rail Electromagnetic Accelerator)
    // ========================================================
    {
      const g4 = new THREE.Group();
      g4.visible = false;
      const railBodyMat = new THREE.MeshPhysicalMaterial({
        color: 0x131b29,
        roughness: 0.22,
        metalness: 0.92,
        clearcoat: 0.45,
      });
      const titaniumMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.18,
        metalness: 0.96,
      });
      const arcGlowMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.084, 0.36), railBodyMat);
      chassis.position.set(0, 0.002, -0.04);

      // Twin Parallel Magnetic Rail Prongs + Exposed Plasma Core
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.022, 0.48), titaniumMat);
      topRail.position.set(0, 0.034, -0.44);
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.022, 0.48), titaniumMat);
      botRail.position.set(0, -0.022, -0.44);
      const plasmaCore = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.46, 10), arcGlowMat);
      plasmaCore.rotation.x = Math.PI / 2;
      plasmaCore.position.set(0, 0.006, -0.43);

      // Glowing Capacitor Ribs
      for (let i = 0; i < 4; i++) {
        const coilL = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.042, 0.036), arcGlowMat);
        coilL.position.set(-0.03, 0.006, -0.28 - i * 0.09);
        const coilR = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.042, 0.036), arcGlowMat);
        coilR.position.set(0.03, 0.006, -0.28 - i * 0.09);
        g4.add(coilL, coilR);
      }

      // Wide Holo-Prism Scope
      const prismFrame = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.052, 0.11), railBodyMat);
      prismFrame.position.set(0, 0.072, -0.04);
      const prismGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.034), opticGlassMat);
      prismGlass.position.set(0, 0.072, -0.096);
      const holoReticle = new THREE.Mesh(new THREE.RingGeometry(0.006, 0.0085, 6), arcGlowMat);
      holoReticle.position.set(0, 0.072, -0.05);

      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.14, 0.078), titaniumMat);
      mag.position.set(0, -0.118, -0.06);
      const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.016, 0.032), arcGlowMat);
      bolt.position.set(0, 0.046, 0.1);

      g4.add(chassis, topRail, botRail, plasmaCore, prismFrame, prismGlass, holoReticle, mag, bolt);
      gunPivot.add(g4);
      tierGroups[4] = g4;
      tierMags[4] = mag;
      tierBolts[4] = bolt;
    }
  }

  // Additive Muzzle Flash Star + Dynamic PointLight
  const muzzleFlash = new THREE.Group();
  muzzleFlash.position.set(0, 0.008, -0.72);
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffbe66,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.052), flashMat);
  const f2 = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.24), flashMat);
  const f3 = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.038), flashMat);
  f3.rotation.z = Math.PI / 4;
  muzzleFlash.add(f1, f2, f3);
  muzzleFlash.visible = false;
  gunPivot.add(muzzleFlash);

  const muzzleLight = new THREE.PointLight(0xff9442, 0, 8);
  muzzleLight.position.set(0, 0.02, -0.74);
  gunPivot.add(muzzleLight);

  const viewModel: WeaponViewModel = {
    root,
    gunPivot,
    muzzleFlash,
    muzzleLight,
    magMesh: tierMags[1],
    boltMesh: tierBolts[1],
    applyWeaponTier: (level: WeaponLevelId) => {
      ([1, 2, 3, 4] as WeaponLevelId[]).forEach((lvl) => {
        const g = tierGroups[lvl];
        if (g) g.visible = lvl === level;
      });
      viewModel.magMesh = tierMags[level];
      viewModel.boltMesh = tierBolts[level];

      if (level === 1) {
        muzzleFlash.position.set(0, 0.006, -0.68);
        flashMat.color.setHex(0xffbe66);
        muzzleLight.color.setHex(0xff9442);
      } else if (level === 2) {
        muzzleFlash.position.set(0, 0.008, -0.56);
        flashMat.color.setHex(0xbae6fd);
        muzzleLight.color.setHex(0x38bdf8);
      } else if (level === 3) {
        muzzleFlash.position.set(0, 0.006, -0.78);
        flashMat.color.setHex(0xfde047);
        muzzleLight.color.setHex(0xf59e0b);
      } else {
        muzzleFlash.position.set(0, 0.006, -0.72);
        flashMat.color.setHex(0x22d3ee);
        muzzleLight.color.setHex(0x06b6d4);
      }
    },
  };

  return viewModel;
}

/**
 * Instanced Industrial Overhead Structural Beams & Wall Conduits
 */
export function buildBunkerCeilingArchitecture(
  width: number,
  depth: number,
  ceilingHeight: number,
  centerZ: number,
): { group: THREE.Group; disposables: { dispose: () => void }[] } {
  const group = new THREE.Group();
  const beamMat = new THREE.MeshStandardMaterial({
    color: 0x7a8596,
    roughness: 0.42,
    metalness: 0.72,
    envMapIntensity: 1.2,
  });
  const pipeMat = new THREE.MeshStandardMaterial({
    color: 0x9aa6b8,
    roughness: 0.28,
    metalness: 0.82,
    envMapIntensity: 1.35,
  });

  const beamCount = Math.max(4, Math.floor(depth / 6));
  const beamGeo = new THREE.BoxGeometry(width * 0.95, 0.28, 0.34);
  const beamInst = new THREE.InstancedMesh(beamGeo, beamMat, beamCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < beamCount; i++) {
    const z = centerZ - depth * 0.44 + (i / Math.max(1, beamCount - 1)) * (depth * 0.88);
    dummy.position.set(0, ceilingHeight - 0.18, z);
    dummy.updateMatrix();
    beamInst.setMatrixAt(i, dummy.matrix);
  }
  beamInst.instanceMatrix.needsUpdate = true;
  beamInst.computeBoundingSphere();
  group.add(beamInst);

  const pipeGeo = new THREE.CylinderGeometry(0.11, 0.11, depth * 0.92, 10);
  pipeGeo.rotateX(Math.PI / 2);
  const pipeInst = new THREE.InstancedMesh(pipeGeo, pipeMat, 2);
  [-1.9, 1.9].forEach((px, idx) => {
    dummy.position.set(px, ceilingHeight - 0.38, centerZ);
    dummy.updateMatrix();
    pipeInst.setMatrixAt(idx, dummy.matrix);
  });
  pipeInst.instanceMatrix.needsUpdate = true;
  pipeInst.computeBoundingSphere();
  group.add(pipeInst);

  return {
    group,
    disposables: [beamGeo, beamMat, pipeGeo, pipeMat],
  };
}

/**
 * 3D Scenery Landmarks for the 5 World Themes:
 * Jungle (Tree, Rock), Cargo Ship (Container, Crane), City (Skyscraper, Streetlamp),
 * Spaceship (Rib Arch, Shuttle Pod), and Main Centre (Command Monument).
 */
export function buildWorldSceneryProp(prop: SceneryProp): {
  group: THREE.Group;
  disposables: { dispose: () => void }[];
} {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  group.position.set(prop.x, -2.5, prop.z);
  if (prop.rotY) group.rotation.y = prop.rotY;

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  if (prop.kind === 'TREE') {
    const h = prop.h ?? 10;
    const trunkMat = track(
      new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92, metalness: 0.04 }),
    );
    const leafMat = track(
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78, metalness: 0.05 }),
    );
    const leafLightMat = track(
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75, metalness: 0.05 }),
    );

    const trunkGeo = track(new THREE.CylinderGeometry(0.45, 0.75, h * 0.65, 8));
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = h * 0.325;
    group.add(trunk);

    const tier1Geo = track(new THREE.ConeGeometry(3.2, h * 0.42, 8));
    const tier1 = new THREE.Mesh(tier1Geo, leafMat);
    tier1.position.y = h * 0.62;

    const tier2Geo = track(new THREE.ConeGeometry(2.5, h * 0.36, 8));
    const tier2 = new THREE.Mesh(tier2Geo, leafLightMat);
    tier2.position.y = h * 0.84;

    const tier3Geo = track(new THREE.ConeGeometry(1.7, h * 0.28, 8));
    const tier3 = new THREE.Mesh(tier3Geo, leafLightMat);
    tier3.position.y = h * 1.02;

    group.add(tier1, tier2, tier3);
  } else if (prop.kind === 'ROCK') {
    const w = prop.w ?? 3.2;
    const h = prop.h ?? 2.4;
    const rockMat = track(
      new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.94, metalness: 0.08 }),
    );
    const rockGeo = track(new THREE.DodecahedronGeometry(w * 0.55, 0));
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.scale.set(1.2, h / (w * 0.9), 1.0);
    rock.position.y = h * 0.45;
    group.add(rock);
  } else if (prop.kind === 'CONTAINER') {
    const w = prop.w ?? 4.2;
    const h = prop.h ?? 3.6;
    const d = prop.d ?? 8.5;
    const baseColor = prop.color ?? 0xb91c1c;
    const boxMat = track(
      new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.52, metalness: 0.58 }),
    );
    const ribMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.78 }),
    );
    const boxGeo = track(new THREE.BoxGeometry(w, h, d));
    const box = new THREE.Mesh(boxGeo, boxMat);
    box.position.y = h * 0.5 + 1.8;

    const ribGeo = track(new THREE.BoxGeometry(w + 0.14, 0.18, d + 0.14));
    const midRib = new THREE.Mesh(ribGeo, ribMat);
    midRib.position.y = h * 0.5 + 1.8;

    group.add(box, midRib);
  } else if (prop.kind === 'CRANE') {
    const h = prop.h ?? 18;
    const craneMat = track(
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.48, metalness: 0.68 }),
    );
    const steelMat = track(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.82 }),
    );
    const towerGeo = track(new THREE.BoxGeometry(1.6, h, 1.6));
    const tower = new THREE.Mesh(towerGeo, craneMat);
    tower.position.y = h * 0.5;

    const boomGeo = track(new THREE.BoxGeometry(14, 1.1, 1.4));
    const boom = new THREE.Mesh(boomGeo, craneMat);
    boom.position.set(4.5, h - 0.6, 0);
    boom.rotation.z = 0.14;

    const cabGeo = track(new THREE.BoxGeometry(2.6, 2.2, 2.4));
    const cab = new THREE.Mesh(cabGeo, steelMat);
    cab.position.set(-0.4, h - 2.2, 0);

    group.add(tower, boom, cab);
  } else if (prop.kind === 'SKYSCRAPER') {
    const w = prop.w ?? 9.5;
    const h = prop.h ?? 28;
    const d = prop.d ?? 10;
    const towerMat = track(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.55 }),
    );
    const windowMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.75,
        roughness: 0.2,
        metalness: 0.85,
      }),
    );

    const towerGeo = track(new THREE.BoxGeometry(w, h, d));
    const tower = new THREE.Mesh(towerGeo, towerMat);
    tower.position.y = h * 0.5;
    group.add(tower);

    const bandGeo = track(new THREE.BoxGeometry(w + 0.12, 0.85, d + 0.12));
    const floors = Math.floor(h / 4.2);
    for (let i = 1; i < floors; i++) {
      const band = new THREE.Mesh(bandGeo, windowMat);
      band.position.y = i * 4.0;
      group.add(band);
    }
  } else if (prop.kind === 'STREETLAMP') {
    const poleMat = track(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.8 }),
    );
    const bulbMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfbbf24,
        emissiveIntensity: 2.2,
      }),
    );
    const poleGeo = track(new THREE.CylinderGeometry(0.1, 0.14, 7.2, 8));
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 3.6;

    const armGeo = track(new THREE.BoxGeometry(1.4, 0.12, 0.16));
    const arm = new THREE.Mesh(armGeo, poleMat);
    arm.position.set(0.6, 7.1, 0);

    const lampGeo = track(new THREE.BoxGeometry(0.65, 0.16, 0.32));
    const lamp = new THREE.Mesh(lampGeo, bulbMat);
    lamp.position.set(1.1, 6.95, 0);

    group.add(pole, arm, lamp);
  } else if (prop.kind === 'SPACESHIP_RIB') {
    const h = prop.h ?? 12;
    const hullMat = track(
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.85 }),
    );
    const neonMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 2.2,
      }),
    );
    const colGeo = track(new THREE.BoxGeometry(1.8, h, 2.2));
    const col = new THREE.Mesh(colGeo, hullMat);
    col.position.y = h * 0.5;
    col.rotation.z = prop.x < 0 ? -0.18 : 0.18;

    const stripGeo = track(new THREE.BoxGeometry(0.24, h * 0.8, 0.35));
    const strip = new THREE.Mesh(stripGeo, neonMat);
    strip.position.set(prop.x < 0 ? 0.9 : -0.9, h * 0.5, 0);
    strip.rotation.z = prop.x < 0 ? -0.18 : 0.18;

    group.add(col, strip);
  } else if (prop.kind === 'SHUTTLE_POD') {
    const hullMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.78 }),
    );
    const wingMat = track(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.82 }),
    );
    const engineMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x22d3ee,
        emissiveIntensity: 2.8,
      }),
    );

    const bodyGeo = track(new THREE.BoxGeometry(4.2, 2.6, 8.8));
    const body = new THREE.Mesh(bodyGeo, hullMat);
    body.position.y = 4.2;

    const wingGeo = track(new THREE.BoxGeometry(10.5, 0.35, 3.6));
    const wings = new THREE.Mesh(wingGeo, wingMat);
    wings.position.set(0, 3.6, 0.5);

    const thrusterGeo = track(new THREE.CylinderGeometry(0.75, 0.9, 0.8, 12));
    thrusterGeo.rotateX(Math.PI / 2);
    const tL = new THREE.Mesh(thrusterGeo, engineMat);
    tL.position.set(-1.1, 4.1, 4.6);
    const tR = new THREE.Mesh(thrusterGeo, engineMat);
    tR.position.set(1.1, 4.1, 4.6);

    group.add(body, wings, tL, tR);
  } else {
    // MONUMENT (Main Centre Grand Towers & Obelisks)
    const h = prop.h ?? 16;
    const stoneMat = track(
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45, metalness: 0.35 }),
    );
    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.85,
      }),
    );
    const baseGeo = track(new THREE.BoxGeometry(5.5, 2.5, 5.5));
    const base = new THREE.Mesh(baseGeo, stoneMat);
    base.position.y = 1.25;

    const spireGeo = track(new THREE.CylinderGeometry(1.1, 2.2, h, 8));
    const spire = new THREE.Mesh(spireGeo, stoneMat);
    spire.position.y = 2.5 + h * 0.5;

    const crownGeo = track(new THREE.OctahedronGeometry(1.4, 0));
    const crown = new THREE.Mesh(crownGeo, goldMat);
    crown.position.y = 3.6 + h;

    group.add(base, spire, crown);
  }

  return { group, disposables };
}

import { CHAPTER_METADATA, ChapterId, TOTAL_CHAPTERS } from './types';

export interface WallAABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  isPillar?: boolean;
  emissiveCrimson?: boolean;
}

export interface EnemySpawnConfig {
  id: string;
  kind: 'GUARD' | 'ENFORCER' | 'SNIPER' | 'WARDEN';
  bossTitle?: string;
  x: number;
  z: number;
  patrolX?: number;
  patrolZ?: number;
  maxHp: number;
  damage: number;
  fireInterval: number;
  windupTime: number;
  speed: number;
  range: number;
}

export interface PickupConfig {
  id: string;
  kind: 'MEDKIT' | 'AMMO';
  x: number;
  z: number;
  amount: number;
}

export interface LightConfig {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
}

export interface LevelConfig {
  id: ChapterId;
  floorWidth: number;
  floorDepth: number;
  ceilingHeight: number;
  fogDensity?: number;
  playerSpawn: [number, number];
  walls: WallAABB[];
  enemies: EnemySpawnConfig[];
  pickups?: PickupConfig[];
  lights: LightConfig[];
  keycardPos?: [number, number];
  terminalPos?: [number, number];
  hackDuration?: number;
  exitPos: [number, number];
}

type Archetype = 'ALCOVE_KEY' | 'LAB_HACK' | 'REACTOR_RING' | 'TUNNEL_KEY' | 'NEXUS_HACK';

const ACT_ACCENT_COLORS: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: 0x38bdf8,
  2: 0xf59e0b,
  3: 0x22d3ee,
  4: 0xef4444,
  5: 0xfef08a,
};

function buildArenaGeometry(
  id: ChapterId,
  archetype: Archetype,
  isBoss: boolean,
): {
  floorWidth: number;
  floorDepth: number;
  ceilingHeight: number;
  playerSpawn: [number, number];
  walls: WallAABB[];
  keycardPos?: [number, number];
  terminalPos?: [number, number];
  hackDuration?: number;
  exitPos: [number, number];
  enemySlots: { x: number; z: number; px?: number; pz?: number; role: 'FRONT' | 'FLANK' | 'SNIPER' | 'BOSS' }[];
  pickupSlots: { x: number; z: number }[];
} {
  if (isBoss) {
    return {
      floorWidth: 36,
      floorDepth: 52,
      ceilingHeight: 6.0,
      playerSpawn: [0, 17.5],
      walls: [
        { minX: -14.5, maxX: -13.5, minZ: -26, maxZ: 21, height: 6.0 },
        { minX: 13.5, maxX: 14.5, minZ: -26, maxZ: 21, height: 6.0 },
        { minX: -14.5, maxX: 14.5, minZ: 20.5, maxZ: 21.5, height: 6.0 },
        { minX: -14.5, maxX: 14.5, minZ: -26.5, maxZ: -25.5, height: 6.0 },
        // Symmetrical tactical cover ring around boss floor
        { minX: -6.8, maxX: -5.2, minZ: 7.5, maxZ: 9.1, height: 4.5, isPillar: true },
        { minX: 5.2, maxX: 6.8, minZ: 7.5, maxZ: 9.1, height: 4.5, isPillar: true },
        { minX: -8.6, maxX: -7.0, minZ: -4.5, maxZ: -2.9, height: 4.5, isPillar: true },
        { minX: 7.0, maxX: 8.6, minZ: -4.5, maxZ: -2.9, height: 4.5, isPillar: true },
        { minX: -2.2, maxX: 2.2, minZ: 2.2, maxZ: 3.4, height: 1.5, isPillar: true },
        { minX: -1.8, maxX: 1.8, minZ: -13.5, maxZ: -12.1, height: 2.6, emissiveCrimson: true },
      ],
      exitPos: [0, -23.5],
      enemySlots: [
        { x: 0, z: -15.5, px: 0, pz: -9.0, role: 'BOSS' },
        { x: -9.5, z: -8.5, px: -9.5, pz: 2.5, role: 'FLANK' },
        { x: 9.5, z: -8.5, px: 9.5, pz: 2.5, role: 'FLANK' },
        { x: -10.8, z: -19.5, role: 'SNIPER' },
        { x: 10.8, z: -19.5, role: 'SNIPER' },
      ],
      pickupSlots: [
        { x: -10.5, z: 12.0 },
        { x: 10.5, z: 12.0 },
        { x: 0, z: -2.5 },
      ],
    };
  }

  switch (archetype) {
    case 'ALCOVE_KEY':
      return {
        floorWidth: 28,
        floorDepth: 48,
        ceilingHeight: 4.6,
        playerSpawn: [0, 14.5],
        walls: [
          { minX: -7.5, maxX: -6.5, minZ: -24, maxZ: 18, height: 4.6 },
          { minX: 6.5, maxX: 7.5, minZ: 0, maxZ: 18, height: 4.6 },
          { minX: 6.5, maxX: 7.5, minZ: -24, maxZ: -10, height: 4.6 },
          { minX: 6.5, maxX: 12.5, minZ: -0.6, maxZ: 0.4, height: 4.6 },
          { minX: 6.5, maxX: 12.5, minZ: -10.4, maxZ: -9.4, height: 4.6 },
          { minX: 11.8, maxX: 12.8, minZ: -10.4, maxZ: 0.4, height: 4.6 },
          { minX: -7.5, maxX: 7.5, minZ: 17.5, maxZ: 18.5, height: 4.6 },
          { minX: -7.5, maxX: 7.5, minZ: -24.5, maxZ: -23.5, height: 4.6 },
          { minX: -3.4, maxX: -2.0, minZ: 6.0, maxZ: 7.4, height: 4.6, isPillar: true },
          { minX: 2.0, maxX: 3.4, minZ: 0.5, maxZ: 1.9, height: 4.6, isPillar: true },
          { minX: -3.4, maxX: -2.0, minZ: -6.8, maxZ: -5.4, height: 4.6, isPillar: true },
          { minX: 1.8, maxX: 3.2, minZ: -13.8, maxZ: -12.4, height: 4.6, isPillar: true },
        ],
        keycardPos: [9.8, -5.0],
        exitPos: [0, -22.2],
        enemySlots: [
          { x: -1.2, z: 0.5, px: 3.0, pz: -3.5, role: 'FRONT' },
          { x: 1.5, z: -12.0, px: -3.5, pz: -16.5, role: 'FLANK' },
          { x: 8.8, z: -7.5, px: 8.8, pz: -2.5, role: 'FLANK' },
          { x: -4.8, z: -18.5, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: -4.8, z: 4.5 },
          { x: 4.8, z: -14.5 },
        ],
      };

    case 'LAB_HACK':
      return {
        floorWidth: 32,
        floorDepth: 48,
        ceilingHeight: 5.0,
        playerSpawn: [0, 16.0],
        walls: [
          { minX: -12.5, maxX: -11.5, minZ: -24, maxZ: 19, height: 5.0 },
          { minX: 11.5, maxX: 12.5, minZ: -24, maxZ: 19, height: 5.0 },
          { minX: -12.5, maxX: 12.5, minZ: 18.5, maxZ: 19.5, height: 5.0 },
          { minX: -12.5, maxX: 12.5, minZ: -24.5, maxZ: -23.5, height: 5.0 },
          { minX: -5.2, maxX: -4.2, minZ: -11.0, maxZ: 5.5, height: 5.0 },
          { minX: 4.2, maxX: 5.2, minZ: -11.0, maxZ: 5.5, height: 5.0 },
          { minX: -1.8, maxX: 1.8, minZ: 7.5, maxZ: 8.7, height: 2.2, isPillar: true },
          { minX: -8.6, maxX: -7.4, minZ: -1.5, maxZ: -0.3, height: 5.0, isPillar: true },
          { minX: 7.4, maxX: 8.6, minZ: -1.5, maxZ: -0.3, height: 5.0, isPillar: true },
        ],
        terminalPos: [0, -3.5],
        hackDuration: Math.min(4.0, 2.8 + Math.floor(id / 18) * 0.4),
        exitPos: [0, -21.8],
        enemySlots: [
          { x: -8.2, z: 2.5, px: -8.2, pz: -14.0, role: 'FLANK' },
          { x: 8.2, z: 2.5, px: 8.2, pz: -14.0, role: 'FLANK' },
          { x: 0, z: -12.5, px: 0, pz: -6.5, role: 'FRONT' },
          { x: -9.5, z: -19.0, role: 'SNIPER' },
          { x: 9.5, z: -19.0, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: -9.0, z: 12.5 },
          { x: 9.0, z: 12.5 },
        ],
      };

    case 'REACTOR_RING':
      return {
        floorWidth: 34,
        floorDepth: 52,
        ceilingHeight: 5.4,
        playerSpawn: [0, 17.5],
        walls: [
          { minX: -13.5, maxX: -12.5, minZ: -26, maxZ: 21, height: 5.4 },
          { minX: 12.5, maxX: 13.5, minZ: -26, maxZ: 21, height: 5.4 },
          { minX: -13.5, maxX: 13.5, minZ: 20.5, maxZ: 21.5, height: 5.4 },
          { minX: -13.5, maxX: 13.5, minZ: -26.5, maxZ: -25.5, height: 5.4 },
          { minX: -2.0, maxX: 2.0, minZ: -7.0, maxZ: -3.0, height: 4.5, emissiveCrimson: true },
          { minX: -7.4, maxX: -5.8, minZ: 6.5, maxZ: 8.1, height: 5.4, isPillar: true },
          { minX: 5.8, maxX: 7.4, minZ: 6.5, maxZ: 8.1, height: 5.4, isPillar: true },
          { minX: -7.4, maxX: -5.8, minZ: -12.5, maxZ: -10.9, height: 5.4, isPillar: true },
          { minX: 5.8, maxX: 7.4, minZ: -12.5, maxZ: -10.9, height: 5.4, isPillar: true },
        ],
        terminalPos: [0, 1.0],
        hackDuration: Math.min(4.0, 2.8 + Math.floor(id / 16) * 0.4),
        exitPos: [0, -23.5],
        enemySlots: [
          { x: -10.2, z: -18.5, role: 'SNIPER' },
          { x: 10.2, z: -18.5, role: 'SNIPER' },
          { x: -8.5, z: -1.5, px: -4.0, pz: 4.5, role: 'FLANK' },
          { x: 8.5, z: -1.5, px: 4.0, pz: 4.5, role: 'FLANK' },
          { x: 0, z: -14.5, px: 0, pz: -9.5, role: 'FRONT' },
        ],
        pickupSlots: [
          { x: 9.8, z: 13.5 },
          { x: -9.8, z: 13.5 },
        ],
      };

    case 'TUNNEL_KEY':
      return {
        floorWidth: 34,
        floorDepth: 52,
        ceilingHeight: 4.8,
        playerSpawn: [0, 17.5],
        walls: [
          { minX: -13.5, maxX: -12.5, minZ: -26, maxZ: 21, height: 4.8 },
          { minX: 12.5, maxX: 13.5, minZ: -26, maxZ: 21, height: 4.8 },
          { minX: -13.5, maxX: 13.5, minZ: 20.5, maxZ: 21.5, height: 4.8 },
          { minX: -13.5, maxX: 13.5, minZ: -26.5, maxZ: -25.5, height: 4.8 },
          { minX: -12.5, maxX: -2.6, minZ: 2.0, maxZ: 3.2, height: 4.8 },
          { minX: 2.6, maxX: 12.5, minZ: 2.0, maxZ: 3.2, height: 4.8 },
          { minX: -12.5, maxX: -2.6, minZ: -11.5, maxZ: -10.3, height: 4.8 },
          { minX: 2.6, maxX: 12.5, minZ: -11.5, maxZ: -10.3, height: 4.8 },
          { minX: -5.4, maxX: -4.0, minZ: -5.2, maxZ: -3.8, height: 4.8, isPillar: true },
          { minX: 4.0, maxX: 5.4, minZ: -5.2, maxZ: -3.8, height: 4.8, isPillar: true },
        ],
        keycardPos: [-9.8, -4.5],
        exitPos: [0, -23.2],
        enemySlots: [
          { x: -6.5, z: -2.0, px: -2.5, pz: -7.5, role: 'FLANK' },
          { x: 6.5, z: -2.0, px: 2.5, pz: -7.5, role: 'FLANK' },
          { x: 0, z: -16.5, px: 0, pz: -12.5, role: 'FRONT' },
          { x: -9.5, z: -18.5, role: 'SNIPER' },
          { x: 9.5, z: -18.5, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: 9.8, z: 12.5 },
          { x: 9.8, z: -4.5 },
        ],
      };

    case 'NEXUS_HACK':
    default:
      return {
        floorWidth: 36,
        floorDepth: 52,
        ceilingHeight: 5.6,
        playerSpawn: [0, 17.5],
        walls: [
          { minX: -14.5, maxX: -13.5, minZ: -26, maxZ: 21, height: 5.6 },
          { minX: 13.5, maxX: 14.5, minZ: -26, maxZ: 21, height: 5.6 },
          { minX: -14.5, maxX: 14.5, minZ: 20.5, maxZ: 21.5, height: 5.6 },
          { minX: -14.5, maxX: 14.5, minZ: -26.5, maxZ: -25.5, height: 5.6 },
          { minX: -8.0, maxX: -6.4, minZ: -13.0, maxZ: -11.4, height: 5.6, isPillar: true },
          { minX: 6.4, maxX: 8.0, minZ: -13.0, maxZ: -11.4, height: 5.6, isPillar: true },
          { minX: -8.0, maxX: -6.4, minZ: 5.0, maxZ: 6.6, height: 5.6, isPillar: true },
          { minX: 6.4, maxX: 8.0, minZ: 5.0, maxZ: 6.6, height: 5.6, isPillar: true },
          { minX: -2.2, maxX: 2.2, minZ: 2.2, maxZ: 3.4, height: 1.8, isPillar: true },
        ],
        terminalPos: [0, -4.5],
        hackDuration: Math.min(4.2, 3.0 + Math.floor(id / 20) * 0.4),
        exitPos: [0, -23.5],
        enemySlots: [
          { x: -10.0, z: -2.5, px: -4.5, pz: 1.5, role: 'FLANK' },
          { x: 10.0, z: -2.5, px: 4.5, pz: 1.5, role: 'FLANK' },
          { x: 0, z: -15.5, px: 0, pz: -9.5, role: 'FRONT' },
          { x: -10.5, z: -19.5, role: 'SNIPER' },
          { x: 10.5, z: -19.5, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: -10.5, z: 12.0 },
          { x: 10.5, z: 12.0 },
        ],
      };
  }
}

const ARCHETYPES: Archetype[] = [
  'ALCOVE_KEY',
  'LAB_HACK',
  'REACTOR_RING',
  'TUNNEL_KEY',
  'NEXUS_HACK',
];

function generateLevel(id: ChapterId): LevelConfig {
  const act = (Math.floor((id - 1) / 10) + 1) as 1 | 2 | 3 | 4 | 5;
  const isBoss = id % 5 === 0;
  const archetype = ARCHETYPES[(id - 1) % ARCHETYPES.length];
  const arena = buildArenaGeometry(id, archetype, isBoss);

  // Smooth progression scaling across 50 chapters (fair early, escalating later)
  const progress = (id - 1) / (TOTAL_CHAPTERS - 1); // 0 .. 1
  const hpMult = 1 + progress * 1.45;
  const dmgBoost = Math.floor(progress * 6);
  const fireTighten = Math.min(0.85, progress * 0.85);
  const meta = CHAPTER_METADATA[id];

  // Number of enemies per stage scales smoothly from 2 (Ch.1) up to 5 (late acts / boss rooms)
  const targetCount = isBoss
    ? Math.min(arena.enemySlots.length, id >= 30 ? 5 : id >= 15 ? 4 : 3)
    : id === 1
      ? 2
      : id <= 4
        ? 3
        : id <= 18
          ? 4
          : arena.enemySlots.length;

  const enemies: EnemySpawnConfig[] = arena.enemySlots
    .slice(0, targetCount)
    .map((slot, idx) => {
      if (slot.role === 'BOSS') {
        const bossHp = Math.round(160 + id * 7.5);
        return {
          id: `ch${id}_boss`,
          kind: 'WARDEN',
          bossTitle: meta.bossName ?? `SECTOR-${id} WARDEN`,
          x: slot.x,
          z: slot.z,
          patrolX: slot.px,
          patrolZ: slot.pz,
          maxHp: bossHp,
          damage: 12 + Math.floor(id / 8),
          fireInterval: Math.max(1.75, 2.5 - progress * 0.65),
          windupTime: Math.max(0.72, 1.0 - progress * 0.25),
          speed: 1.8 + progress * 0.7,
          range: 34,
        };
      }
      if (slot.role === 'SNIPER') {
        return {
          id: `ch${id}_sniper_${idx}`,
          kind: 'SNIPER',
          x: slot.x,
          z: slot.z,
          maxHp: Math.round(46 * hpMult),
          damage: 11 + dmgBoost,
          fireInterval: Math.max(2.3, 3.6 - fireTighten),
          windupTime: Math.max(0.95, 1.35 - progress * 0.35),
          speed: 0,
          range: 32,
        };
      }
      const isEnforcer =
        (id >= 4 && slot.role === 'FRONT') || (id >= 12 && idx % 2 === 1);
      if (isEnforcer) {
        return {
          id: `ch${id}_enforcer_${idx}`,
          kind: 'ENFORCER',
          x: slot.x,
          z: slot.z,
          patrolX: slot.px,
          patrolZ: slot.pz,
          maxHp: Math.round(78 * hpMult),
          damage: 10 + dmgBoost,
          fireInterval: Math.max(1.9, 2.8 - fireTighten * 0.8),
          windupTime: Math.max(0.75, 1.0 - progress * 0.2),
          speed: 2.2 + progress * 0.75,
          range: 25,
        };
      }
      return {
        id: `ch${id}_guard_${idx}`,
        kind: 'GUARD',
        x: slot.x,
        z: slot.z,
        patrolX: slot.px,
        patrolZ: slot.pz,
        maxHp: Math.round(50 * hpMult),
        damage: 8 + Math.floor(dmgBoost * 0.8),
        fireInterval: Math.max(1.85, 2.75 - fireTighten * 0.8),
        windupTime: Math.max(0.72, 0.95 - progress * 0.2),
        speed: 2.1 + progress * 0.8,
        range: 22,
      };
    });

  const pickups: PickupConfig[] = arena.pickupSlots.map((slot, idx) => ({
    id: `ch${id}_pk_${idx}`,
    kind: idx % 2 === 0 ? 'MEDKIT' : 'AMMO',
    x: slot.x,
    z: slot.z,
    amount: idx % 2 === 0 ? 50 + Math.floor(id / 3) : 32 + Math.floor(id / 2),
  }));

  const accent = ACT_ACCENT_COLORS[act];
  const lights: LightConfig[] = [
    { x: 0, y: arena.ceilingHeight - 0.8, z: 12, color: 0xf8fafc, intensity: 3.5, distance: 18 },
    { x: 0, y: arena.ceilingHeight - 0.8, z: -2, color: accent, intensity: 4.0, distance: 18 },
    { x: 0, y: arena.ceilingHeight - 0.8, z: -16, color: 0xef4444, intensity: 3.8, distance: 18 },
  ];

  return {
    id,
    floorWidth: arena.floorWidth,
    floorDepth: arena.floorDepth,
    ceilingHeight: arena.ceilingHeight,
    fogDensity: 0.011,
    playerSpawn: arena.playerSpawn,
    walls: arena.walls,
    enemies,
    pickups,
    lights,
    keycardPos: arena.keycardPos,
    terminalPos: arena.terminalPos,
    hackDuration: arena.hackDuration,
    exitPos: arena.exitPos,
  };
}

export const LEVELS: Record<ChapterId, LevelConfig> = Object.fromEntries(
  Array.from({ length: TOTAL_CHAPTERS }, (_, i) => {
    const id = i + 1;
    return [id, generateLevel(id)];
  }),
);

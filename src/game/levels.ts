import { CHAPTER_METADATA, ChapterId, TOTAL_CHAPTERS } from './types';

export type BiomeId =
  | 'CRYO_LAB'
  | 'SOLAR_REACTOR'
  | 'COOLANT_TRENCH'
  | 'CYBER_MAINFRAME'
  | 'SKY_CITADEL';

export type MissionType =
  | 'KEYCARD'
  | 'TERMINAL_HACK'
  | 'POWER_NODES'
  | 'HOSTILE_SWEEP'
  | 'BOSS_HUNT';

export type EnemyKind = 'GUARD' | 'RUSHER' | 'DRONE' | 'ENFORCER' | 'SNIPER' | 'WARDEN';

export interface BiomePalette {
  id: BiomeId;
  name: string;
  skyColor: number;
  fogColor: number;
  wallColor: number;
  floorColor: number;
  pillarColor: number;
  accentColor: number;
}

export const BIOME_PALETTES: Record<BiomeId, BiomePalette> = {
  CRYO_LAB: {
    id: 'CRYO_LAB',
    name: 'CRYO WING',
    skyColor: 0x9bd7ff,
    fogColor: 0xcbeaff,
    wallColor: 0xdbe7f3,
    floorColor: 0x9aa8b8,
    pillarColor: 0xa9bdd1,
    accentColor: 0x0ea5e9,
  },
  SOLAR_REACTOR: {
    id: 'SOLAR_REACTOR',
    name: 'SOLAR REACTOR',
    skyColor: 0xfcd38d,
    fogColor: 0xfde8c8,
    wallColor: 0xe6d2b5,
    floorColor: 0x9e8c78,
    pillarColor: 0xc99c6b,
    accentColor: 0xf59e0b,
  },
  COOLANT_TRENCH: {
    id: 'COOLANT_TRENCH',
    name: 'COOLANT VAULT',
    skyColor: 0x8be9dc,
    fogColor: 0xc4f5ed,
    wallColor: 0xc2deda,
    floorColor: 0x769895,
    pillarColor: 0x8dbcb6,
    accentColor: 0x14b8a6,
  },
  CYBER_MAINFRAME: {
    id: 'CYBER_MAINFRAME',
    name: 'OMEGA MAINFRAME',
    skyColor: 0xb4b8f8,
    fogColor: 0xd4d7ff,
    wallColor: 0xaab0cc,
    floorColor: 0x6f7796,
    pillarColor: 0x8d95bd,
    accentColor: 0x8b5cf6,
  },
  SKY_CITADEL: {
    id: 'SKY_CITADEL',
    name: 'SURFACE CITADEL',
    skyColor: 0x7dd3fc,
    fogColor: 0xd0eeff,
    wallColor: 0xf1f5f9,
    floorColor: 0xadb8c6,
    pillarColor: 0xcbd5e1,
    accentColor: 0xfbbf24,
  },
};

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
  kind: EnemyKind;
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
  biome: BiomePalette;
  missionType: MissionType;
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
  relayNodes?: [number, number][];
  exitPos: [number, number];
}

type MapLayoutId =
  | 'L_WING_CRYO'
  | 'SPLIT_LAB'
  | 'CARGO_WAREHOUSE'
  | 'TWIN_BRIDGES'
  | 'SERVER_AISLES'
  | 'ZIGZAG_TRENCH'
  | 'CROSSROADS_HUB'
  | 'REACTOR_CHAMBER'
  | 'COURTYARD_PLAZA';

interface ArenaBlueprint {
  floorWidth: number;
  floorDepth: number;
  ceilingHeight: number;
  playerSpawn: [number, number];
  walls: WallAABB[];
  keycardSpot: [number, number];
  terminalSpot: [number, number];
  relaySpots: [number, number][];
  exitPos: [number, number];
  enemySlots: {
    x: number;
    z: number;
    px?: number;
    pz?: number;
    role: 'FRONT' | 'FLANK' | 'RUSHER' | 'DRONE' | 'ENFORCER' | 'SNIPER' | 'BOSS';
  }[];
  pickupSlots: { x: number; z: number }[];
}

function buildArenaBlueprint(layout: MapLayoutId, isBoss: boolean, bossVariant: number): ArenaBlueprint {
  if (isBoss) {
    // 3 distinct Boss Arena geometries so every boss fight feels fresh
    if (bossVariant % 3 === 1) {
      // Colosseum Arena with angled bunker wings + core monument
      return {
        floorWidth: 40,
        floorDepth: 54,
        ceilingHeight: 6.4,
        playerSpawn: [0, 19.5],
        walls: [
          { minX: -16.5, maxX: -15.5, minZ: -27, maxZ: 23, height: 6.4 },
          { minX: 15.5, maxX: 16.5, minZ: -27, maxZ: 23, height: 6.4 },
          { minX: -16.5, maxX: 16.5, minZ: 22.5, maxZ: 23.5, height: 6.4 },
          { minX: -16.5, maxX: 16.5, minZ: -27.5, maxZ: -26.5, height: 6.4 },
          { minX: -10.5, maxX: -4.5, minZ: 8.5, maxZ: 10.0, height: 2.2, isPillar: true },
          { minX: 4.5, maxX: 10.5, minZ: 8.5, maxZ: 10.0, height: 2.2, isPillar: true },
          { minX: -9.0, maxX: -7.2, minZ: -3.5, maxZ: -1.7, height: 5.4, isPillar: true },
          { minX: 7.2, maxX: 9.0, minZ: -3.5, maxZ: -1.7, height: 5.4, isPillar: true },
          { minX: -2.4, maxX: 2.4, minZ: -12.5, maxZ: -10.5, height: 3.2, emissiveCrimson: true },
        ],
        keycardSpot: [0, 0],
        terminalSpot: [0, 0],
        relaySpots: [],
        exitPos: [0, -24.5],
        enemySlots: [
          { x: 0, z: -17.5, px: 0, pz: -7.5, role: 'BOSS' },
          { x: -11.5, z: -4.0, px: -6.5, pz: 4.0, role: 'RUSHER' },
          { x: 11.5, z: -4.0, px: 6.5, pz: 4.0, role: 'DRONE' },
          { x: -12.5, z: -20.5, role: 'SNIPER' },
          { x: 12.5, z: -20.5, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: -12.5, z: 14.0 },
          { x: 12.5, z: 14.0 },
          { x: 0, z: 2.5 },
        ],
      };
    }
    if (bossVariant % 3 === 2) {
      // Twin-Bridge Reactor Boss Hall
      return {
        floorWidth: 38,
        floorDepth: 56,
        ceilingHeight: 6.2,
        playerSpawn: [0, 20.5],
        walls: [
          { minX: -15.5, maxX: -14.5, minZ: -28, maxZ: 24, height: 6.2 },
          { minX: 14.5, maxX: 15.5, minZ: -28, maxZ: 24, height: 6.2 },
          { minX: -15.5, maxX: 15.5, minZ: 23.5, maxZ: 24.5, height: 6.2 },
          { minX: -15.5, maxX: 15.5, minZ: -28.5, maxZ: -27.5, height: 6.2 },
          // Center dividing reactor chasm wall forcing left/right flanking
          { minX: -3.2, maxX: 3.2, minZ: 1.5, maxZ: 6.5, height: 4.5, emissiveCrimson: true },
          { minX: -10.0, maxX: -8.2, minZ: -9.0, maxZ: -7.2, height: 5.0, isPillar: true },
          { minX: 8.2, maxX: 10.0, minZ: -9.0, maxZ: -7.2, height: 5.0, isPillar: true },
          { minX: -10.0, maxX: -8.2, minZ: 11.0, maxZ: 12.8, height: 5.0, isPillar: true },
          { minX: 8.2, maxX: 10.0, minZ: 11.0, maxZ: 12.8, height: 5.0, isPillar: true },
        ],
        keycardSpot: [0, 0],
        terminalSpot: [0, 0],
        relaySpots: [],
        exitPos: [0, -25.5],
        enemySlots: [
          { x: 0, z: -16.5, px: 0, pz: -10.5, role: 'BOSS' },
          { x: -9.5, z: -2.0, px: -9.5, pz: 7.5, role: 'DRONE' },
          { x: 9.5, z: -2.0, px: 9.5, pz: 7.5, role: 'RUSHER' },
          { x: -11.5, z: -21.5, role: 'SNIPER' },
          { x: 11.5, z: -21.5, role: 'ENFORCER' },
        ],
        pickupSlots: [
          { x: -11.5, z: 16.5 },
          { x: 11.5, z: 16.5 },
          { x: 0, z: -2.0 },
        ],
      };
    }
    // Citadel Crown Boss Room
    return {
      floorWidth: 38,
      floorDepth: 54,
      ceilingHeight: 6.5,
      playerSpawn: [0, 19.0],
      walls: [
        { minX: -15.5, maxX: -14.5, minZ: -27, maxZ: 22, height: 6.5 },
        { minX: 14.5, maxX: 15.5, minZ: -27, maxZ: 22, height: 6.5 },
        { minX: -15.5, maxX: 15.5, minZ: 21.5, maxZ: 22.5, height: 6.5 },
        { minX: -15.5, maxX: 15.5, minZ: -27.5, maxZ: -26.5, height: 6.5 },
        { minX: -7.5, maxX: -5.8, minZ: 7.5, maxZ: 9.2, height: 5.0, isPillar: true },
        { minX: 5.8, maxX: 7.5, minZ: 7.5, maxZ: 9.2, height: 5.0, isPillar: true },
        { minX: -7.5, maxX: -5.8, minZ: -6.5, maxZ: -4.8, height: 5.0, isPillar: true },
        { minX: 5.8, maxX: 7.5, minZ: -6.5, maxZ: -4.8, height: 5.0, isPillar: true },
        { minX: -2.5, maxX: 2.5, minZ: 1.0, maxZ: 2.3, height: 1.6, isPillar: true },
        { minX: -2.0, maxX: 2.0, minZ: -13.5, maxZ: -12.0, height: 2.8, emissiveCrimson: true },
      ],
      keycardSpot: [0, 0],
      terminalSpot: [0, 0],
      relaySpots: [],
      exitPos: [0, -24.5],
      enemySlots: [
        { x: 0, z: -17.0, px: 0, pz: -9.0, role: 'BOSS' },
        { x: -10.5, z: -7.0, px: -10.5, pz: 3.5, role: 'DRONE' },
        { x: 10.5, z: -7.0, px: 10.5, pz: 3.5, role: 'RUSHER' },
        { x: -11.5, z: -20.5, role: 'SNIPER' },
        { x: 11.5, z: -20.5, role: 'SNIPER' },
      ],
      pickupSlots: [
        { x: -11.5, z: 14.5 },
        { x: 11.5, z: 14.5 },
        { x: 0, z: -3.0 },
      ],
    };
  }

  switch (layout) {
    case 'L_WING_CRYO':
      // Classic asymmetric L-wing corridor + East Alcove Chamber
      return {
        floorWidth: 30,
        floorDepth: 48,
        ceilingHeight: 4.8,
        playerSpawn: [0, 15.5],
        walls: [
          { minX: -8.0, maxX: -7.0, minZ: -24, maxZ: 19, height: 4.8 },
          { minX: 7.0, maxX: 8.0, minZ: 1, maxZ: 19, height: 4.8 },
          { minX: 7.0, maxX: 8.0, minZ: -24, maxZ: -10, height: 4.8 },
          { minX: 7.0, maxX: 13.5, minZ: 0.4, maxZ: 1.4, height: 4.8 },
          { minX: 7.0, maxX: 13.5, minZ: -10.6, maxZ: -9.6, height: 4.8 },
          { minX: 13.0, maxX: 14.0, minZ: -10.6, maxZ: 1.4, height: 4.8 },
          { minX: -8.0, maxX: 8.0, minZ: 18.5, maxZ: 19.5, height: 4.8 },
          { minX: -8.0, maxX: 8.0, minZ: -24.5, maxZ: -23.5, height: 4.8 },
          { minX: -3.5, maxX: -2.0, minZ: 7.0, maxZ: 8.5, height: 4.8, isPillar: true },
          { minX: 2.0, maxX: 3.5, minZ: 0.5, maxZ: 2.0, height: 4.8, isPillar: true },
          { minX: -3.5, maxX: -2.0, minZ: -7.5, maxZ: -6.0, height: 4.8, isPillar: true },
          { minX: 1.5, maxX: 3.5, minZ: -14.5, maxZ: -13.0, height: 1.6, isPillar: true },
        ],
        keycardSpot: [10.8, -4.8],
        terminalSpot: [10.5, -4.8],
        relaySpots: [
          [11.0, -5.0],
          [-5.2, -11.0],
        ],
        exitPos: [0, -22.2],
        enemySlots: [
          { x: -1.5, z: 2.5, px: 3.5, pz: -2.5, role: 'FRONT' },
          { x: 10.0, z: -7.2, px: 9.5, pz: -1.5, role: 'RUSHER' },
          { x: -2.0, z: -11.5, px: 3.5, pz: -14.0, role: 'DRONE' },
          { x: -4.8, z: -18.5, role: 'SNIPER' },
          { x: 4.2, z: -19.5, px: -2.5, pz: -17.5, role: 'FLANK' },
        ],
        pickupSlots: [
          { x: -5.2, z: 5.5 },
          { x: 5.0, z: -16.5 },
        ],
      };

    case 'SPLIT_LAB':
      // Three-lane Bio-Lab with central glass/steel chamber & dual side flanks
      return {
        floorWidth: 34,
        floorDepth: 50,
        ceilingHeight: 5.2,
        playerSpawn: [0, 17.5],
        walls: [
          { minX: -13.5, maxX: -12.5, minZ: -25, maxZ: 20, height: 5.2 },
          { minX: 12.5, maxX: 13.5, minZ: -25, maxZ: 20, height: 5.2 },
          { minX: -13.5, maxX: 13.5, minZ: 19.5, maxZ: 20.5, height: 5.2 },
          { minX: -13.5, maxX: 13.5, minZ: -25.5, maxZ: -24.5, height: 5.2 },
          { minX: -5.5, maxX: -4.5, minZ: -11.5, maxZ: 6.0, height: 5.2 },
          { minX: 4.5, maxX: 5.5, minZ: -11.5, maxZ: 6.0, height: 5.2 },
          { minX: -2.2, maxX: 2.2, minZ: 7.5, maxZ: 8.8, height: 1.8, isPillar: true },
          { minX: -9.5, maxX: -8.0, minZ: -2.5, maxZ: -1.0, height: 5.2, isPillar: true },
          { minX: 8.0, maxX: 9.5, minZ: -2.5, maxZ: -1.0, height: 5.2, isPillar: true },
        ],
        keycardSpot: [-9.5, -6.5],
        terminalSpot: [0, -3.5],
        relaySpots: [
          [-9.5, -4.0],
          [9.5, -4.0],
          [0, -14.5],
        ],
        exitPos: [0, -22.8],
        enemySlots: [
          { x: -8.8, z: 3.0, px: -8.8, pz: -13.5, role: 'RUSHER' },
          { x: 8.8, z: 3.0, px: 8.8, pz: -13.5, role: 'FLANK' },
          { x: 0, z: -12.5, px: 0, pz: -6.5, role: 'DRONE' },
          { x: -10.2, z: -20.0, role: 'SNIPER' },
          { x: 10.2, z: -20.0, role: 'ENFORCER' },
        ],
        pickupSlots: [
          { x: -9.5, z: 13.5 },
          { x: 9.5, z: 13.5 },
        ],
      };

    case 'CARGO_WAREHOUSE':
      // Wide Cargo Warehouse packed with staggered shipping containers & sightlines
      return {
        floorWidth: 38,
        floorDepth: 52,
        ceilingHeight: 5.8,
        playerSpawn: [-10.0, 18.0],
        walls: [
          { minX: -15.5, maxX: -14.5, minZ: -26, maxZ: 21, height: 5.8 },
          { minX: 14.5, maxX: 15.5, minZ: -26, maxZ: 21, height: 5.8 },
          { minX: -15.5, maxX: 15.5, minZ: 20.5, maxZ: 21.5, height: 5.8 },
          { minX: -15.5, maxX: 15.5, minZ: -26.5, maxZ: -25.5, height: 5.8 },
          // Large shipping containers
          { minX: -10.5, maxX: -4.5, minZ: 4.5, maxZ: 9.5, height: 3.0, isPillar: true },
          { minX: 3.0, maxX: 10.5, minZ: 2.0, maxZ: 6.5, height: 3.0, isPillar: true },
          { minX: -4.5, maxX: 2.5, minZ: -9.5, maxZ: -4.5, height: 3.0, isPillar: true },
          { minX: -12.0, maxX: -7.0, minZ: -17.5, maxZ: -12.5, height: 3.0, isPillar: true },
          { minX: 7.5, maxX: 12.5, minZ: -16.0, maxZ: -11.0, height: 3.0, isPillar: true },
        ],
        keycardSpot: [11.5, 11.5],
        terminalSpot: [0, -1.0],
        relaySpots: [
          [-11.5, -2.5],
          [11.5, -2.5],
          [0, -16.5],
        ],
        exitPos: [10.0, -23.5],
        enemySlots: [
          { x: -1.5, z: 7.5, px: 4.5, pz: 10.5, role: 'RUSHER' },
          { x: 9.5, z: -4.0, px: 4.5, pz: -1.0, role: 'FLANK' },
          { x: -8.5, z: -6.5, px: -3.5, pz: -14.5, role: 'DRONE' },
          { x: 0, z: -20.5, px: 6.0, pz: -18.5, role: 'ENFORCER' },
          { x: -12.5, z: -22.5, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: 11.5, z: 15.5 },
          { x: -12.0, z: -8.0 },
        ],
      };

    case 'TWIN_BRIDGES':
      // Parallel dual bridges separated by a long central bulkhead spine
      return {
        floorWidth: 34,
        floorDepth: 54,
        ceilingHeight: 5.4,
        playerSpawn: [-7.5, 19.5],
        walls: [
          { minX: -13.5, maxX: -12.5, minZ: -27, maxZ: 22, height: 5.4 },
          { minX: 12.5, maxX: 13.5, minZ: -27, maxZ: 22, height: 5.4 },
          { minX: -13.5, maxX: 13.5, minZ: 21.5, maxZ: 22.5, height: 5.4 },
          { minX: -13.5, maxX: 13.5, minZ: -27.5, maxZ: -26.5, height: 5.4 },
          // Central divider spine with mid-crosswalk gap
          { minX: -1.6, maxX: 1.6, minZ: 3.5, maxZ: 15.5, height: 4.4 },
          { minX: -1.6, maxX: 1.6, minZ: -17.5, maxZ: -4.5, height: 4.4 },
          // Waist-high firing cover on both bridges
          { minX: -9.5, maxX: -5.5, minZ: -1.0, maxZ: 0.4, height: 1.6, isPillar: true },
          { minX: 5.5, maxX: 9.5, minZ: -1.0, maxZ: 0.4, height: 1.6, isPillar: true },
          { minX: -9.0, maxX: -7.5, minZ: -12.0, maxZ: -10.5, height: 5.4, isPillar: true },
          { minX: 7.5, maxX: 9.0, minZ: -12.0, maxZ: -10.5, height: 5.4, isPillar: true },
        ],
        keycardSpot: [8.5, 14.5],
        terminalSpot: [0, -0.5],
        relaySpots: [
          [-8.5, -5.5],
          [8.5, -5.5],
          [8.5, 13.5],
        ],
        exitPos: [7.5, -24.5],
        enemySlots: [
          { x: -7.5, z: 3.0, px: -7.5, pz: -7.5, role: 'FRONT' },
          { x: 7.5, z: 7.5, px: 7.5, pz: -3.5, role: 'RUSHER' },
          { x: 0, z: -1.5, px: 6.5, pz: -1.5, role: 'DRONE' },
          { x: -8.5, z: -21.0, role: 'SNIPER' },
          { x: 8.5, z: -17.5, px: 4.5, pz: -21.5, role: 'ENFORCER' },
        ],
        pickupSlots: [
          { x: -8.5, z: 11.5 },
          { x: 9.5, z: -9.5 },
        ],
      };

    case 'SERVER_AISLES':
      // High-density server monolith rows creating tight CQB flank lanes
      return {
        floorWidth: 36,
        floorDepth: 52,
        ceilingHeight: 5.6,
        playerSpawn: [0, 18.5],
        walls: [
          { minX: -14.5, maxX: -13.5, minZ: -26, maxZ: 21, height: 5.6 },
          { minX: 13.5, maxX: 14.5, minZ: -26, maxZ: 21, height: 5.6 },
          { minX: -14.5, maxX: 14.5, minZ: 20.5, maxZ: 21.5, height: 5.6 },
          { minX: -14.5, maxX: 14.5, minZ: -26.5, maxZ: -25.5, height: 5.6 },
          // Server rack monolith rows
          { minX: -9.5, maxX: -7.5, minZ: -12.0, maxZ: -3.0, height: 4.6, isPillar: true },
          { minX: -3.0, maxX: -1.0, minZ: -12.0, maxZ: -3.0, height: 4.6, isPillar: true },
          { minX: 1.0, maxX: 3.0, minZ: -12.0, maxZ: -3.0, height: 4.6, isPillar: true },
          { minX: 7.5, maxX: 9.5, minZ: -12.0, maxZ: -3.0, height: 4.6, isPillar: true },
          { minX: -6.5, maxX: -4.5, minZ: 3.5, maxZ: 10.5, height: 4.6, isPillar: true },
          { minX: 4.5, maxX: 6.5, minZ: 3.5, maxZ: 10.5, height: 4.6, isPillar: true },
        ],
        keycardSpot: [-11.5, -7.5],
        terminalSpot: [0, 2.0],
        relaySpots: [
          [-11.5, -7.5],
          [11.5, -7.5],
          [0, -17.5],
        ],
        exitPos: [0, -23.5],
        enemySlots: [
          { x: -5.2, z: -1.0, px: -5.2, pz: -14.5, role: 'RUSHER' },
          { x: 5.2, z: -1.0, px: 5.2, pz: -14.5, role: 'RUSHER' },
          { x: 0, z: -15.5, px: 0, pz: 1.5, role: 'DRONE' },
          { x: -11.5, z: -19.5, role: 'SNIPER' },
          { x: 11.5, z: -19.5, px: 5.5, pz: -18.5, role: 'ENFORCER' },
        ],
        pickupSlots: [
          { x: -10.5, z: 14.0 },
          { x: 10.5, z: 14.0 },
        ],
      };

    case 'ZIGZAG_TRENCH':
      // S-curve fortified trench forcing tactical corner sweeps
      return {
        floorWidth: 34,
        floorDepth: 54,
        ceilingHeight: 4.9,
        playerSpawn: [-9.5, 19.0],
        walls: [
          { minX: -13.5, maxX: -12.5, minZ: -27, maxZ: 22, height: 4.9 },
          { minX: 12.5, maxX: 13.5, minZ: -27, maxZ: 22, height: 4.9 },
          { minX: -13.5, maxX: 13.5, minZ: 21.5, maxZ: 22.5, height: 4.9 },
          { minX: -13.5, maxX: 13.5, minZ: -27.5, maxZ: -26.5, height: 4.9 },
          // Alternating S-baffles
          { minX: -12.5, maxX: 4.5, minZ: 8.5, maxZ: 9.8, height: 4.9 },
          { minX: -4.5, maxX: 12.5, minZ: -2.5, maxZ: -1.2, height: 4.9 },
          { minX: -12.5, maxX: 4.5, minZ: -13.5, maxZ: -12.2, height: 4.9 },
          { minX: -6.5, maxX: -5.0, minZ: 2.5, maxZ: 4.0, height: 1.8, isPillar: true },
          { minX: 5.0, maxX: 6.5, minZ: -8.5, maxZ: -7.0, height: 1.8, isPillar: true },
        ],
        keycardSpot: [-9.5, -7.5],
        terminalSpot: [8.5, 4.0],
        relaySpots: [
          [9.0, 14.5],
          [-9.5, -7.5],
          [8.5, -19.0],
        ],
        exitPos: [-9.0, -24.5],
        enemySlots: [
          { x: 6.5, z: 14.0, px: 8.5, pz: 3.5, role: 'FRONT' },
          { x: -2.5, z: 3.5, px: -8.5, pz: 3.5, role: 'RUSHER' },
          { x: -6.5, z: -7.5, px: 6.5, pz: -7.5, role: 'DRONE' },
          { x: 8.5, z: -18.5, px: -4.5, pz: -18.5, role: 'ENFORCER' },
          { x: 9.5, z: -23.5, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: 9.5, z: 16.5 },
          { x: -9.5, z: -4.5 },
        ],
      };

    case 'CROSSROADS_HUB':
      // Four-quadrant atrium with central red-glow hub and corner bunkers
      return {
        floorWidth: 38,
        floorDepth: 52,
        ceilingHeight: 5.8,
        playerSpawn: [0, 18.5],
        walls: [
          { minX: -15.5, maxX: -14.5, minZ: -26, maxZ: 21, height: 5.8 },
          { minX: 14.5, maxX: 15.5, minZ: -26, maxZ: 21, height: 5.8 },
          { minX: -15.5, maxX: 15.5, minZ: 20.5, maxZ: 21.5, height: 5.8 },
          { minX: -15.5, maxX: 15.5, minZ: -26.5, maxZ: -25.5, height: 5.8 },
          // Quadrant L-bunkers
          { minX: -10.5, maxX: -4.5, minZ: 5.5, maxZ: 6.7, height: 4.2 },
          { minX: -5.7, maxX: -4.5, minZ: 5.5, maxZ: 11.5, height: 4.2 },
          { minX: 4.5, maxX: 10.5, minZ: 5.5, maxZ: 6.7, height: 4.2 },
          { minX: 4.5, maxX: 5.7, minZ: 5.5, maxZ: 11.5, height: 4.2 },
          { minX: -10.5, maxX: -4.5, minZ: -11.5, maxZ: -10.3, height: 4.2 },
          { minX: -5.7, maxX: -4.5, minZ: -16.5, maxZ: -10.3, height: 4.2 },
          { minX: 4.5, maxX: 10.5, minZ: -11.5, maxZ: -10.3, height: 4.2 },
          { minX: 4.5, maxX: 5.7, minZ: -16.5, maxZ: -10.3, height: 4.2 },
          { minX: -1.8, maxX: 1.8, minZ: -4.2, maxZ: -0.6, height: 3.4, emissiveCrimson: true },
        ],
        keycardSpot: [-11.5, -15.0],
        terminalSpot: [0, 3.0],
        relaySpots: [
          [-11.0, 9.5],
          [11.0, 9.5],
          [11.0, -15.0],
        ],
        exitPos: [0, -23.5],
        enemySlots: [
          { x: -10.0, z: 0, px: -4.0, pz: 0, role: 'RUSHER' },
          { x: 10.0, z: 0, px: 4.0, pz: 0, role: 'DRONE' },
          { x: 0, z: -14.5, px: 0, pz: -8.5, role: 'ENFORCER' },
          { x: -11.5, z: -20.5, role: 'SNIPER' },
          { x: 11.5, z: -20.5, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: -11.5, z: 15.0 },
          { x: 11.5, z: 15.0 },
        ],
      };

    case 'REACTOR_CHAMBER':
      // Radial power ring around glowing crimson core + perimeter catwalks
      return {
        floorWidth: 36,
        floorDepth: 52,
        ceilingHeight: 5.8,
        playerSpawn: [0, 18.5],
        walls: [
          { minX: -14.5, maxX: -13.5, minZ: -26, maxZ: 21, height: 5.8 },
          { minX: 13.5, maxX: 14.5, minZ: -26, maxZ: 21, height: 5.8 },
          { minX: -14.5, maxX: 14.5, minZ: 20.5, maxZ: 21.5, height: 5.8 },
          { minX: -14.5, maxX: 14.5, minZ: -26.5, maxZ: -25.5, height: 5.8 },
          { minX: -2.4, maxX: 2.4, minZ: -6.8, maxZ: -2.0, height: 5.0, emissiveCrimson: true },
          { minX: -8.0, maxX: -6.2, minZ: 6.5, maxZ: 8.3, height: 5.8, isPillar: true },
          { minX: 6.2, maxX: 8.0, minZ: 6.5, maxZ: 8.3, height: 5.8, isPillar: true },
          { minX: -8.0, maxX: -6.2, minZ: -12.5, maxZ: -10.7, height: 5.8, isPillar: true },
          { minX: 6.2, maxX: 8.0, minZ: -12.5, maxZ: -10.7, height: 5.8, isPillar: true },
        ],
        keycardSpot: [10.5, -4.5],
        terminalSpot: [0, 1.5],
        relaySpots: [
          [-10.5, -4.5],
          [10.5, -4.5],
          [0, -15.0],
        ],
        exitPos: [0, -23.5],
        enemySlots: [
          { x: -10.5, z: -18.5, role: 'SNIPER' },
          { x: 10.5, z: -18.5, role: 'SNIPER' },
          { x: -9.0, z: -1.5, px: -4.5, pz: 4.5, role: 'DRONE' },
          { x: 9.0, z: -1.5, px: 4.5, pz: 4.5, role: 'RUSHER' },
          { x: 0, z: -14.5, px: 0, pz: -9.5, role: 'ENFORCER' },
        ],
        pickupSlots: [
          { x: 10.5, z: 13.5 },
          { x: -10.5, z: 13.5 },
        ],
      };

    case 'COURTYARD_PLAZA':
    default:
      // Wide sunlit plaza with diagonal cover planters & perimeter security alcoves
      return {
        floorWidth: 40,
        floorDepth: 54,
        ceilingHeight: 6.2,
        playerSpawn: [0, 19.5],
        walls: [
          { minX: -16.5, maxX: -15.5, minZ: -27, maxZ: 22, height: 6.2 },
          { minX: 15.5, maxX: 16.5, minZ: -27, maxZ: 22, height: 6.2 },
          { minX: -16.5, maxX: 16.5, minZ: 21.5, maxZ: 22.5, height: 6.2 },
          { minX: -16.5, maxX: 16.5, minZ: -27.5, maxZ: -26.5, height: 6.2 },
          { minX: -3.5, maxX: 3.5, minZ: 8.5, maxZ: 10.0, height: 1.5, isPillar: true },
          { minX: -11.5, maxX: -7.5, minZ: 0.5, maxZ: 2.2, height: 1.8, isPillar: true },
          { minX: 7.5, maxX: 11.5, minZ: 0.5, maxZ: 2.2, height: 1.8, isPillar: true },
          { minX: -9.5, maxX: -7.5, minZ: -11.0, maxZ: -9.0, height: 5.5, isPillar: true },
          { minX: 7.5, maxX: 9.5, minZ: -11.0, maxZ: -9.0, height: 5.5, isPillar: true },
          { minX: -2.2, maxX: 2.2, minZ: -12.5, maxZ: -10.5, height: 2.6, emissiveCrimson: true },
        ],
        keycardSpot: [12.0, -5.0],
        terminalSpot: [0, -3.5],
        relaySpots: [
          [-12.5, -5.0],
          [12.5, -5.0],
          [0, -16.5],
        ],
        exitPos: [0, -24.5],
        enemySlots: [
          { x: -10.5, z: 5.0, px: -3.5, pz: -2.5, role: 'RUSHER' },
          { x: 10.5, z: 5.0, px: 3.5, pz: -2.5, role: 'DRONE' },
          { x: 0, z: -15.5, px: 0, pz: -6.5, role: 'ENFORCER' },
          { x: -12.5, z: -20.5, role: 'SNIPER' },
          { x: 12.5, z: -20.5, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: -12.5, z: 14.5 },
          { x: 12.5, z: 14.5 },
        ],
      };
  }
}

const LAYOUT_ROTATION: MapLayoutId[] = [
  'L_WING_CRYO',
  'SPLIT_LAB',
  'CARGO_WAREHOUSE',
  'TWIN_BRIDGES',
  'SERVER_AISLES',
  'ZIGZAG_TRENCH',
  'CROSSROADS_HUB',
  'REACTOR_CHAMBER',
  'COURTYARD_PLAZA',
];

const MISSION_ROTATION: MissionType[] = [
  'KEYCARD',
  'TERMINAL_HACK',
  'POWER_NODES',
  'HOSTILE_SWEEP',
];

const ACT_BIOMES: Record<1 | 2 | 3 | 4 | 5, BiomeId> = {
  1: 'CRYO_LAB',
  2: 'SOLAR_REACTOR',
  3: 'COOLANT_TRENCH',
  4: 'CYBER_MAINFRAME',
  5: 'SKY_CITADEL',
};

function generateLevel(id: ChapterId): LevelConfig {
  const act = (Math.floor((id - 1) / 10) + 1) as 1 | 2 | 3 | 4 | 5;
  const biome = BIOME_PALETTES[ACT_BIOMES[act]];
  const isBoss = id % 5 === 0;
  const missionType: MissionType = isBoss
    ? 'BOSS_HUNT'
    : MISSION_ROTATION[(id - 1) % MISSION_ROTATION.length];

  const nonBossIndex = id - 1 - Math.floor((id - 1) / 5);
  const layout = LAYOUT_ROTATION[nonBossIndex % LAYOUT_ROTATION.length];
  const arena = buildArenaBlueprint(layout, isBoss, Math.floor(id / 5));

  const progress = (id - 1) / (TOTAL_CHAPTERS - 1);
  const hpMult = 1 + progress * 1.45;
  const dmgBoost = Math.floor(progress * 6);
  const fireTighten = Math.min(0.85, progress * 0.85);
  const meta = CHAPTER_METADATA[id];

  const targetCount = isBoss
    ? Math.min(arena.enemySlots.length, id >= 25 ? 5 : id >= 15 ? 4 : 3)
    : id === 1
      ? 2
      : id <= 3
        ? 3
        : id <= 14
          ? 4
          : arena.enemySlots.length;

  const enemies: EnemySpawnConfig[] = arena.enemySlots
    .slice(0, targetCount)
    .map((slot, idx) => {
      if (slot.role === 'BOSS') {
        const bossHp = Math.round(165 + id * 7.5);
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
          fireInterval: Math.max(1.7, 2.45 - progress * 0.65),
          windupTime: Math.max(0.7, 0.98 - progress * 0.25),
          speed: 1.9 + progress * 0.7,
          range: 34,
        };
      }
      if (slot.role === 'RUSHER' && id >= 2) {
        return {
          id: `ch${id}_rusher_${idx}`,
          kind: 'RUSHER',
          x: slot.x,
          z: slot.z,
          patrolX: slot.px,
          patrolZ: slot.pz,
          maxHp: Math.round(42 * hpMult),
          damage: 9 + Math.floor(dmgBoost * 0.8),
          fireInterval: Math.max(1.35, 2.0 - fireTighten * 0.55),
          windupTime: Math.max(0.55, 0.78 - progress * 0.2),
          speed: 3.4 + progress * 0.9,
          range: 22,
        };
      }
      if (slot.role === 'DRONE' && id >= 3) {
        return {
          id: `ch${id}_drone_${idx}`,
          kind: 'DRONE',
          x: slot.x,
          z: slot.z,
          patrolX: slot.px,
          patrolZ: slot.pz,
          maxHp: Math.round(44 * hpMult),
          damage: 8 + Math.floor(dmgBoost * 0.7),
          fireInterval: Math.max(1.45, 2.2 - fireTighten * 0.65),
          windupTime: Math.max(0.62, 0.88 - progress * 0.2),
          speed: 2.8 + progress * 0.85,
          range: 28,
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
        (id >= 4 && slot.role === 'ENFORCER') || (id >= 10 && slot.role === 'FRONT');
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
    amount: idx % 2 === 0 ? 50 + Math.floor(id / 3) : 34 + Math.floor(id / 2),
  }));

  const lights: LightConfig[] = [
    { x: 0, y: arena.ceilingHeight - 0.8, z: 12, color: 0xf8fafc, intensity: 3.4, distance: 20 },
    { x: 0, y: arena.ceilingHeight - 0.8, z: -2, color: biome.accentColor, intensity: 3.8, distance: 20 },
    { x: 0, y: arena.ceilingHeight - 0.8, z: -16, color: 0xef4444, intensity: 3.4, distance: 20 },
  ];

  const relayCount = id >= 18 ? 3 : 2;
  return {
    id,
    biome,
    missionType,
    floorWidth: arena.floorWidth,
    floorDepth: arena.floorDepth,
    ceilingHeight: arena.ceilingHeight,
    fogDensity: 0.01,
    playerSpawn: arena.playerSpawn,
    walls: arena.walls,
    enemies,
    pickups,
    lights,
    keycardPos: missionType === 'KEYCARD' ? arena.keycardSpot : undefined,
    terminalPos: missionType === 'TERMINAL_HACK' ? arena.terminalSpot : undefined,
    hackDuration:
      missionType === 'TERMINAL_HACK'
        ? Math.min(4.2, 2.8 + Math.floor(id / 18) * 0.4)
        : undefined,
    relayNodes:
      missionType === 'POWER_NODES' ? arena.relaySpots.slice(0, relayCount) : undefined,
    exitPos: arena.exitPos,
  };
}

export const LEVELS: Record<ChapterId, LevelConfig> = Object.fromEntries(
  Array.from({ length: TOTAL_CHAPTERS }, (_, i) => {
    const id = i + 1;
    return [id, generateLevel(id)];
  }),
);

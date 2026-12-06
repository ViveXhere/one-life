import { CHAPTER_METADATA, ChapterId, TOTAL_CHAPTERS } from './types';

export type WorldTheme =
  | 'JUNGLE'
  | 'CARGO_SHIP'
  | 'CITY'
  | 'SPACESHIP'
  | 'MAIN_CENTRE';

export type BiomeId = WorldTheme;

export type MissionType =
  | 'KEYCARD'
  | 'TERMINAL_HACK'
  | 'POWER_NODES'
  | 'HOSTILE_SWEEP'
  | 'BOSS_HUNT';

export type EnemyKind = 'GUARD' | 'RUSHER' | 'DRONE' | 'ENFORCER' | 'SNIPER' | 'WARDEN';

export type PlatformSurface = 'GROUND' | 'BRIDGE' | 'PATH' | 'DECK' | 'ROAD';

export interface WalkablePlatform {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  surface: PlatformSurface;
  hasRails?: boolean;
}

export type SceneryPropKind =
  | 'TREE'
  | 'ROCK'
  | 'CONTAINER'
  | 'CRANE'
  | 'SKYSCRAPER'
  | 'STREETLAMP'
  | 'SPACESHIP_RIB'
  | 'SHUTTLE_POD'
  | 'MONUMENT';

export interface SceneryProp {
  kind: SceneryPropKind;
  x: number;
  z: number;
  w?: number;
  h?: number;
  d?: number;
  color?: number;
  rotY?: number;
}

export interface BiomePalette {
  id: BiomeId;
  name: string;
  skyColor: number;
  fogColor: number;
  underfloorColor: number;
  wallColor: number;
  floorColor: number;
  bridgeColor: number;
  pathColor: number;
  pillarColor: number;
  accentColor: number;
}

export const BIOME_PALETTES: Record<BiomeId, BiomePalette> = {
  JUNGLE: {
    id: 'JUNGLE',
    name: 'JUNGLE OUTPOST',
    skyColor: 0x7dd3fc,
    fogColor: 0xc8f0dc,
    underfloorColor: 0x1e4d2b,
    wallColor: 0x78716c,
    floorColor: 0x4d7c3f,
    bridgeColor: 0x8b5a2b,
    pathColor: 0x6b705c,
    pillarColor: 0x57534e,
    accentColor: 0x22c55e,
  },
  CARGO_SHIP: {
    id: 'CARGO_SHIP',
    name: 'CARGO SHIP',
    skyColor: 0x7ec8f2,
    fogColor: 0xcbe8f8,
    underfloorColor: 0x0c4a6e,
    wallColor: 0x94a3b8,
    floorColor: 0x475569,
    bridgeColor: 0xc2410c,
    pathColor: 0x64748b,
    pillarColor: 0x334155,
    accentColor: 0xf97316,
  },
  CITY: {
    id: 'CITY',
    name: 'METRO CITY',
    skyColor: 0x93c5fd,
    fogColor: 0xdbeafe,
    underfloorColor: 0x1e293b,
    wallColor: 0xcbd5e1,
    floorColor: 0x4b5563,
    bridgeColor: 0x64748b,
    pathColor: 0x9ca3af,
    pillarColor: 0x475569,
    accentColor: 0x38bdf8,
  },
  SPACESHIP: {
    id: 'SPACESHIP',
    name: 'ORBITAL SPACESHIP',
    skyColor: 0x1d3b66,
    fogColor: 0x2a4f82,
    underfloorColor: 0x0b162c,
    wallColor: 0xc4d3e6,
    floorColor: 0x61708a,
    bridgeColor: 0x1e6091,
    pathColor: 0x7a8ca6,
    pillarColor: 0x475973,
    accentColor: 0x22d3ee,
  },
  MAIN_CENTRE: {
    id: 'MAIN_CENTRE',
    name: 'MAIN CENTRE',
    skyColor: 0xfde68a,
    fogColor: 0xfef3c7,
    underfloorColor: 0x334155,
    wallColor: 0xe2e8f0,
    floorColor: 0x94a3b8,
    bridgeColor: 0xb45309,
    pathColor: 0xcbd5e1,
    pillarColor: 0x64748b,
    accentColor: 0xf59e0b,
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
  worldTheme: WorldTheme;
  biome: BiomePalette;
  missionType: MissionType;
  floorWidth: number;
  floorDepth: number;
  ceilingHeight: number;
  fogDensity?: number;
  playerSpawn: [number, number];
  platforms: WalkablePlatform[];
  walls: WallAABB[];
  scenery: SceneryProp[];
  enemies: EnemySpawnConfig[];
  pickups?: PickupConfig[];
  lights: LightConfig[];
  keycardPos?: [number, number];
  terminalPos?: [number, number];
  hackDuration?: number;
  relayNodes?: [number, number][];
  exitPos: [number, number];
}

interface ArenaBlueprint {
  floorWidth: number;
  floorDepth: number;
  ceilingHeight: number;
  playerSpawn: [number, number];
  platforms: WalkablePlatform[];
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

/**
 * 10 Completely Distinct Multi-Zone Layouts (Slot 0..9)
 * Every 10-level Act uses all 10 unique maps without any repetition.
 */
function buildUniqueActBlueprint(slotInAct: number): ArenaBlueprint {
  switch (slotInAct) {
    case 0:
      // Map 1: Twin Canopy Bridges -> Central Island -> North Skybridge -> Extraction Yard
      return {
        floorWidth: 48,
        floorDepth: 106,
        ceilingHeight: 8.2,
        playerSpawn: [0, 44],
        platforms: [
          { minX: -16, maxX: 16, minZ: 31, maxZ: 49, surface: 'GROUND' },
          { minX: -12.5, maxX: -6.5, minZ: 7, maxZ: 32.5, surface: 'BRIDGE', hasRails: true },
          { minX: 6.5, maxX: 12.5, minZ: 7, maxZ: 32.5, surface: 'BRIDGE', hasRails: true },
          { minX: -17, maxX: 17, minZ: -13, maxZ: 8.5, surface: 'DECK' },
          { minX: -4.2, maxX: 4.2, minZ: -33, maxZ: -11.5, surface: 'BRIDGE', hasRails: true },
          { minX: -17, maxX: 17, minZ: -54, maxZ: -31.5, surface: 'PATH' },
        ],
        walls: [
          { minX: -9.5, maxX: -4.5, minZ: 36, maxZ: 38.5, height: 2.0, isPillar: true },
          { minX: 4.5, maxX: 9.5, minZ: 36, maxZ: 38.5, height: 2.0, isPillar: true },
          { minX: -6.5, maxX: -3.5, minZ: -4, maxZ: -1.5, height: 3.4, isPillar: true },
          { minX: 3.5, maxX: 6.5, minZ: -4, maxZ: -1.5, height: 3.4, isPillar: true },
          { minX: -12, maxX: -8, minZ: -43, maxZ: -40.5, height: 2.5, isPillar: true },
          { minX: 8, maxX: 12, minZ: -43, maxZ: -40.5, height: 2.5, isPillar: true },
        ],
        keycardSpot: [-13, -3],
        terminalSpot: [0, -3],
        relaySpots: [
          [-13, -3],
          [13, -3],
          [0, -40],
        ],
        exitPos: [0, -49],
        enemySlots: [
          { x: -9.5, z: 20, px: -9.5, pz: 11, role: 'FRONT' },
          { x: 9.5, z: 20, px: 9.5, pz: 11, role: 'RUSHER' },
          { x: 0, z: -2, px: 9, pz: -2, role: 'DRONE' },
          { x: 0, z: -22, px: 0, pz: -30, role: 'ENFORCER' },
          { x: -12, z: -47, role: 'SNIPER' },
          { x: 12, z: -45, px: 5, pz: -38, role: 'FLANK' },
        ],
        pickupSlots: [
          { x: -12, z: 38 },
          { x: 12, z: -8 },
          { x: -12, z: -38 },
        ],
      };

    case 1:
      // Map 2: Winding S-Curve Viaduct across Gorge/Ocean/Freeway
      return {
        floorWidth: 58,
        floorDepth: 108,
        ceilingHeight: 8.4,
        playerSpawn: [-16, 44],
        platforms: [
          { minX: -24, maxX: -8, minZ: 32, maxZ: 50, surface: 'GROUND' },
          { minX: -9.5, maxX: 18, minZ: 34, maxZ: 42, surface: 'BRIDGE', hasRails: true },
          { minX: 11, maxX: 26, minZ: -2, maxZ: 43, surface: 'PATH' },
          { minX: -18, maxX: 12.5, minZ: -5, maxZ: 3.5, surface: 'BRIDGE', hasRails: true },
          { minX: -26, maxX: -10, minZ: -38, maxZ: 5, surface: 'DECK' },
          { minX: -11.5, maxX: 15, minZ: -39, maxZ: -31, surface: 'BRIDGE', hasRails: true },
          { minX: 4, maxX: 24, minZ: -54, maxZ: -29, surface: 'GROUND' },
        ],
        walls: [
          { minX: 16.5, maxX: 20.5, minZ: 18, maxZ: 21, height: 2.6, isPillar: true },
          { minX: 16.5, maxX: 20.5, minZ: 6, maxZ: 9, height: 2.6, isPillar: true },
          { minX: -21, maxX: -16, minZ: -16, maxZ: -13, height: 2.8, isPillar: true },
          { minX: -21, maxX: -16, minZ: -27, maxZ: -24, height: 2.8, isPillar: true },
          { minX: 11, maxX: 15, minZ: -44, maxZ: -41, height: 2.2, isPillar: true },
        ],
        keycardSpot: [-18, -20],
        terminalSpot: [18.5, 14],
        relaySpots: [
          [18.5, 28],
          [-18, -10],
          [14, -36],
        ],
        exitPos: [14, -49],
        enemySlots: [
          { x: 8, z: 38, px: 18, pz: 38, role: 'FRONT' },
          { x: 18.5, z: 12, px: 18.5, pz: 1, role: 'RUSHER' },
          { x: -4, z: -1, px: -14, pz: -1, role: 'DRONE' },
          { x: -18, z: -22, px: -18, pz: -33, role: 'ENFORCER' },
          { x: 8, z: -46, role: 'SNIPER' },
          { x: 19, z: -42, px: 10, pz: -35, role: 'FLANK' },
        ],
        pickupSlots: [
          { x: 20, z: 38 },
          { x: -18, z: -2 },
          { x: 19, z: -34 },
        ],
      };

    case 2:
      // Map 3: Three Parallel Bridges with Central Crosswalk Hub
      return {
        floorWidth: 54,
        floorDepth: 106,
        ceilingHeight: 8.6,
        playerSpawn: [0, 44],
        platforms: [
          { minX: -22, maxX: 22, minZ: 31, maxZ: 50, surface: 'ROAD' },
          { minX: -21, maxX: -14.5, minZ: -21, maxZ: 32.5, surface: 'PATH', hasRails: true },
          { minX: -5, maxX: 5, minZ: -21, maxZ: 32.5, surface: 'BRIDGE', hasRails: true },
          { minX: 14.5, maxX: 21, minZ: -21, maxZ: 32.5, surface: 'PATH', hasRails: true },
          { minX: -21, maxX: 21, minZ: 1, maxZ: 9.5, surface: 'DECK' },
          { minX: -22, maxX: 22, minZ: -54, maxZ: -19.5, surface: 'ROAD' },
        ],
        walls: [
          { minX: -3.2, maxX: 3.2, minZ: 18, maxZ: 20, height: 1.8, isPillar: true },
          { minX: -12, maxX: -8, minZ: 4, maxZ: 6.5, height: 2.2, isPillar: true },
          { minX: 8, maxX: 12, minZ: 4, maxZ: 6.5, height: 2.2, isPillar: true },
          { minX: -3.2, maxX: 3.2, minZ: -10, maxZ: -8, height: 1.8, isPillar: true },
          { minX: -14, maxX: -9, minZ: -36, maxZ: -33, height: 3.2, isPillar: true },
          { minX: 9, maxX: 14, minZ: -36, maxZ: -33, height: 3.2, isPillar: true },
          { minX: -2.5, maxX: 2.5, minZ: -32, maxZ: -29, height: 3.0, emissiveCrimson: true },
        ],
        keycardSpot: [-17.5, 5],
        terminalSpot: [0, 5],
        relaySpots: [
          [-17.5, 5],
          [17.5, 5],
          [0, -28],
        ],
        exitPos: [0, -49],
        enemySlots: [
          { x: 0, z: 14, px: 0, pz: 24, role: 'FRONT' },
          { x: -17.5, z: 14, px: -17.5, pz: -8, role: 'RUSHER' },
          { x: 17.5, z: 14, px: 17.5, pz: -8, role: 'DRONE' },
          { x: 0, z: -24, px: 8, pz: -24, role: 'ENFORCER' },
          { x: -15, z: -45, role: 'SNIPER' },
          { x: 15, z: -45, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: -17, z: 38 },
          { x: 17, z: 5 },
          { x: 0, z: -40 },
        ],
      };

    case 3:
      // Map 4: Dual Port & Starboard Gangways -> Mid Yard -> Fore Bridge
      return {
        floorWidth: 52,
        floorDepth: 110,
        ceilingHeight: 9.0,
        playerSpawn: [0, 45],
        platforms: [
          { minX: -16, maxX: 16, minZ: 33, maxZ: 51, surface: 'DECK' },
          { minX: -14.5, maxX: -8, minZ: 9, maxZ: 34.5, surface: 'BRIDGE', hasRails: true },
          { minX: 8, maxX: 14.5, minZ: 9, maxZ: 34.5, surface: 'BRIDGE', hasRails: true },
          { minX: -20, maxX: 20, minZ: -20, maxZ: 10.5, surface: 'DECK' },
          { minX: -4.5, maxX: 4.5, minZ: -38, maxZ: -18.5, surface: 'BRIDGE', hasRails: true },
          { minX: -15, maxX: 15, minZ: -55, maxZ: -36.5, surface: 'PATH' },
        ],
        walls: [
          { minX: -13, maxX: -5, minZ: -4, maxZ: 2.5, height: 3.1, isPillar: true },
          { minX: 5, maxX: 13, minZ: -4, maxZ: 2.5, height: 3.1, isPillar: true },
          { minX: -6, maxX: 6, minZ: -14, maxZ: -9.5, height: 3.1, isPillar: true },
          { minX: -10, maxX: -6.5, minZ: -44, maxZ: -41, height: 2.4, isPillar: true },
          { minX: 6.5, maxX: 10, minZ: -44, maxZ: -41, height: 2.4, isPillar: true },
        ],
        keycardSpot: [15.5, -9],
        terminalSpot: [0, -5],
        relaySpots: [
          [-15.5, -5],
          [15.5, -5],
          [0, -40],
        ],
        exitPos: [0, -50],
        enemySlots: [
          { x: -11, z: 22, px: -11, pz: 12, role: 'FRONT' },
          { x: 11, z: 22, px: 11, pz: 12, role: 'RUSHER' },
          { x: 0, z: -1, px: 0, pz: 6, role: 'DRONE' },
          { x: 0, z: -27, px: 0, pz: -35, role: 'ENFORCER' },
          { x: -11, z: -48, role: 'SNIPER' },
          { x: 11, z: -48, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: 10, z: 39 },
          { x: -16, z: -12 },
          { x: 10, z: -39 },
        ],
      };

    case 4:
      // Map 5 (Mid-Act Boss): South Gate Bridge -> Grand Boss Colosseum + West/East Balconies
      return {
        floorWidth: 64,
        floorDepth: 104,
        ceilingHeight: 9.0,
        playerSpawn: [0, 44],
        platforms: [
          { minX: -12, maxX: 12, minZ: 32, maxZ: 48, surface: 'GROUND' },
          { minX: -4.2, maxX: 4.2, minZ: 13, maxZ: 33.5, surface: 'BRIDGE', hasRails: true },
          { minX: -20, maxX: 20, minZ: -26, maxZ: 14.5, surface: 'DECK' },
          { minX: -29, maxX: -18.5, minZ: -16, maxZ: 6, surface: 'BRIDGE', hasRails: true },
          { minX: 18.5, maxX: 29, minZ: -16, maxZ: 6, surface: 'BRIDGE', hasRails: true },
          { minX: -4.5, maxX: 4.5, minZ: -41, maxZ: -24.5, surface: 'BRIDGE', hasRails: true },
          { minX: -11, maxX: 11, minZ: -52, maxZ: -39.5, surface: 'PATH' },
        ],
        walls: [
          { minX: -12, maxX: -7, minZ: 4.5, maxZ: 6.2, height: 2.0, isPillar: true },
          { minX: 7, maxX: 12, minZ: 4.5, maxZ: 6.2, height: 2.0, isPillar: true },
          { minX: -13, maxX: -10.5, minZ: -10, maxZ: -7.5, height: 4.8, isPillar: true },
          { minX: 10.5, maxX: 13, minZ: -10, maxZ: -7.5, height: 4.8, isPillar: true },
          { minX: -2.6, maxX: 2.6, minZ: -8.5, maxZ: -5.5, height: 3.4, emissiveCrimson: true },
        ],
        keycardSpot: [0, -10],
        terminalSpot: [0, -10],
        relaySpots: [],
        exitPos: [0, -47],
        enemySlots: [
          { x: 0, z: -19, px: 0, pz: -12, role: 'BOSS' },
          { x: -15, z: -2, px: -24, pz: -2, role: 'RUSHER' },
          { x: 15, z: -2, px: 24, pz: -2, role: 'DRONE' },
          { x: -15, z: -21, role: 'SNIPER' },
          { x: 15, z: -21, role: 'ENFORCER' },
          { x: 0, z: 22, px: 0, pz: 15, role: 'FRONT' },
        ],
        pickupSlots: [
          { x: -8.5, z: 36 },
          { x: -24, z: -5 },
          { x: 24, z: -5 },
          { x: 0, z: -30 },
        ],
      };

    case 5:
      // Map 6: Grand Cross-Valley Hub with East & West Outpost Wings
      return {
        floorWidth: 68,
        floorDepth: 108,
        ceilingHeight: 8.8,
        playerSpawn: [0, 46],
        platforms: [
          { minX: -13, maxX: 13, minZ: 34, maxZ: 50, surface: 'GROUND' },
          { minX: -4.2, maxX: 4.2, minZ: 12, maxZ: 35.5, surface: 'BRIDGE', hasRails: true },
          { minX: -17, maxX: 17, minZ: -12, maxZ: 13.5, surface: 'DECK' },
          { minX: -32, maxX: -15.5, minZ: -4.5, maxZ: 4.5, surface: 'BRIDGE', hasRails: true },
          { minX: -34, maxX: -24, minZ: -14, maxZ: 12, surface: 'PATH' },
          { minX: 15.5, maxX: 32, minZ: -4.5, maxZ: 4.5, surface: 'BRIDGE', hasRails: true },
          { minX: 24, maxX: 34, minZ: -14, maxZ: 12, surface: 'PATH' },
          { minX: -4.2, maxX: 4.2, minZ: -35, maxZ: -10.5, surface: 'BRIDGE', hasRails: true },
          { minX: -14, maxX: 14, minZ: -54, maxZ: -33.5, surface: 'GROUND' },
        ],
        walls: [
          { minX: -2.2, maxX: 2.2, minZ: -2.2, maxZ: 2.2, height: 3.8, emissiveCrimson: true },
          { minX: -11, maxX: -8, minZ: 4, maxZ: 6.5, height: 2.0, isPillar: true },
          { minX: 8, maxX: 11, minZ: 4, maxZ: 6.5, height: 2.0, isPillar: true },
          { minX: -11, maxX: -8, minZ: -7.5, maxZ: -5, height: 2.0, isPillar: true },
          { minX: 8, maxX: 11, minZ: -7.5, maxZ: -5, height: 2.0, isPillar: true },
          { minX: -8, maxX: -5, minZ: -43, maxZ: -41, height: 2.2, isPillar: true },
          { minX: 5, maxX: 8, minZ: -43, maxZ: -41, height: 2.2, isPillar: true },
        ],
        keycardSpot: [29, 0],
        terminalSpot: [0, 5.5],
        relaySpots: [
          [-29, 0],
          [29, 0],
          [0, -40],
        ],
        exitPos: [0, -49],
        enemySlots: [
          { x: 0, z: 22, px: 0, pz: 15, role: 'FRONT' },
          { x: -12, z: 0, px: -27, pz: 0, role: 'RUSHER' },
          { x: 12, z: 0, px: 27, pz: 0, role: 'DRONE' },
          { x: 0, z: -22, px: 0, pz: -31, role: 'ENFORCER' },
          { x: -10, z: -47, role: 'SNIPER' },
          { x: 10, z: -47, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: -8, z: 39 },
          { x: -29, z: 7 },
          { x: 29, z: -7 },
        ],
      };

    case 6:
      // Map 7: Diamond Split Gorge — Wide Left/Right Loop Bridges Around Central Void
      return {
        floorWidth: 62,
        floorDepth: 108,
        ceilingHeight: 8.6,
        playerSpawn: [0, 45],
        platforms: [
          { minX: -14, maxX: 14, minZ: 33, maxZ: 50, surface: 'GROUND' },
          // Split East & West Entry Spans
          { minX: -28, maxX: -12, minZ: 22, maxZ: 35, surface: 'BRIDGE', hasRails: true },
          { minX: 12, maxX: 28, minZ: 22, maxZ: 35, surface: 'BRIDGE', hasRails: true },
          // Long Outer Wing Islands
          { minX: -30, maxX: -18, minZ: -20, maxZ: 24, surface: 'DECK' },
          { minX: 18, maxX: 30, minZ: -20, maxZ: 24, surface: 'DECK' },
          // Mid Diamond Cross-Bridge
          { minX: -20, maxX: 20, minZ: -4, maxZ: 4, surface: 'BRIDGE', hasRails: true },
          // Converging North Spans
          { minX: -28, maxX: -12, minZ: -34, maxZ: -18, surface: 'BRIDGE', hasRails: true },
          { minX: 12, maxX: 28, minZ: -34, maxZ: -18, surface: 'BRIDGE', hasRails: true },
          // North Citadel Gate
          { minX: -16, maxX: 16, minZ: -54, maxZ: -32, surface: 'PATH' },
        ],
        walls: [
          { minX: -26, maxX: -22, minZ: 8, maxZ: 11, height: 2.6, isPillar: true },
          { minX: 22, maxX: 26, minZ: 8, maxZ: 11, height: 2.6, isPillar: true },
          { minX: -26, maxX: -22, minZ: -11, maxZ: -8, height: 2.6, isPillar: true },
          { minX: 22, maxX: 26, minZ: -11, maxZ: -8, height: 2.6, isPillar: true },
          { minX: -3, maxX: 3, minZ: -41, maxZ: -38, height: 3.0, emissiveCrimson: true },
        ],
        keycardSpot: [-24, 0],
        terminalSpot: [0, 0],
        relaySpots: [
          [-24, 0],
          [24, 0],
          [0, -35],
        ],
        exitPos: [0, -49],
        enemySlots: [
          { x: -24, z: 16, px: -24, pz: 2, role: 'FRONT' },
          { x: 24, z: 16, px: 24, pz: 2, role: 'RUSHER' },
          { x: 0, z: 0, px: -12, pz: 0, role: 'DRONE' },
          { x: -24, z: -15, px: -14, pz: -28, role: 'ENFORCER' },
          { x: -11, z: -46, role: 'SNIPER' },
          { x: 11, z: -46, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: -9, z: 39 },
          { x: 24, z: 0 },
          { x: 9, z: -38 },
        ],
      };

    case 7:
      // Map 8: Double-Cross Overpass (South-East -> Center -> North-West -> North-East)
      return {
        floorWidth: 60,
        floorDepth: 110,
        ceilingHeight: 8.5,
        playerSpawn: [16, 44],
        platforms: [
          { minX: 6, maxX: 24, minZ: 32, maxZ: 50, surface: 'ROAD' },
          { minX: -14, maxX: 8, minZ: 28, maxZ: 36, surface: 'BRIDGE', hasRails: true },
          { minX: -24, maxX: -4, minZ: 6, maxZ: 32, surface: 'DECK' },
          { minX: -6, maxX: 20, minZ: 2, maxZ: 10, surface: 'BRIDGE', hasRails: true },
          { minX: 8, maxX: 26, minZ: -26, maxZ: 8, surface: 'PATH' },
          { minX: -18, maxX: 10, minZ: -30, maxZ: -22, surface: 'BRIDGE', hasRails: true },
          { minX: -24, maxX: 8, minZ: -55, maxZ: -28, surface: 'GROUND' },
        ],
        walls: [
          { minX: -17, maxX: -12, minZ: 17, maxZ: 20, height: 2.8, isPillar: true },
          { minX: 15, maxX: 19, minZ: -12, maxZ: -9, height: 2.8, isPillar: true },
          { minX: -14, maxX: -9, minZ: -42, maxZ: -39, height: 2.6, isPillar: true },
          { minX: -2, maxX: 2, minZ: -39, maxZ: -36, height: 3.2, emissiveCrimson: true },
        ],
        keycardSpot: [17, -4],
        terminalSpot: [-14, 14],
        relaySpots: [
          [-14, 14],
          [17, -16],
          [-6, -34],
        ],
        exitPos: [-8, -50],
        enemySlots: [
          { x: -4, z: 32, px: -12, pz: 32, role: 'FRONT' },
          { x: -14, z: 22, px: -14, pz: 10, role: 'RUSHER' },
          { x: 17, z: -2, px: 17, pz: -18, role: 'DRONE' },
          { x: -4, z: -26, px: -14, pz: -26, role: 'ENFORCER' },
          { x: -18, z: -48, role: 'SNIPER' },
          { x: 3, z: -46, px: -5, pz: -41, role: 'FLANK' },
        ],
        pickupSlots: [
          { x: 10, z: 38 },
          { x: -14, z: 24 },
          { x: 17, z: -20 },
        ],
      };

    case 8:
      // Map 9: Fortified Causeway & Twin Outer Choke Catwalks
      return {
        floorWidth: 56,
        floorDepth: 112,
        ceilingHeight: 8.8,
        playerSpawn: [0, 47],
        platforms: [
          { minX: -18, maxX: 18, minZ: 34, maxZ: 52, surface: 'GROUND' },
          // Central Broad Fortified Causeway
          { minX: -7, maxX: 7, minZ: -20, maxZ: 36, surface: 'ROAD', hasRails: true },
          // Outer Flanking Catwalks joined mid-way
          { minX: -24, maxX: -17, minZ: -12, maxZ: 28, surface: 'BRIDGE', hasRails: true },
          { minX: 17, maxX: 24, minZ: -12, maxZ: 28, surface: 'BRIDGE', hasRails: true },
          { minX: -24, maxX: 24, minZ: 18, maxZ: 25, surface: 'BRIDGE' },
          { minX: -24, maxX: 24, minZ: -6, maxZ: 1, surface: 'BRIDGE' },
          // North Citadel Yard
          { minX: -18, maxX: 18, minZ: -56, maxZ: -18, surface: 'DECK' },
        ],
        walls: [
          { minX: -3.5, maxX: 3.5, minZ: 10, maxZ: 12.5, height: 2.1, isPillar: true },
          { minX: -3.5, maxX: 3.5, minZ: -14, maxZ: -11.5, height: 2.1, isPillar: true },
          { minX: -13, maxX: -8, minZ: -35, maxZ: -32, height: 3.2, isPillar: true },
          { minX: 8, maxX: 13, minZ: -35, maxZ: -32, height: 3.2, isPillar: true },
          { minX: -2.4, maxX: 2.4, minZ: -31, maxZ: -28, height: 3.4, emissiveCrimson: true },
        ],
        keycardSpot: [-20.5, 8],
        terminalSpot: [0, -2.5],
        relaySpots: [
          [-20.5, 8],
          [20.5, 8],
          [0, -24],
        ],
        exitPos: [0, -51],
        enemySlots: [
          { x: 0, z: 22, px: 0, pz: 15, role: 'FRONT' },
          { x: -20.5, z: 14, px: -20.5, pz: -2, role: 'RUSHER' },
          { x: 20.5, z: 14, px: 20.5, pz: -2, role: 'DRONE' },
          { x: 0, z: -22, px: 8, pz: -22, role: 'ENFORCER' },
          { x: -14, z: -48, role: 'SNIPER' },
          { x: 14, z: -48, role: 'SNIPER' },
        ],
        pickupSlots: [
          { x: -12, z: 40 },
          { x: 20.5, z: 21 },
          { x: 0, z: -42 },
        ],
      };

    case 9:
    default:
      // Map 10 (Act Finale Boss Citadel): Twin Entry Bridges -> Huge Dual-Tier Boss Plaza -> Twin North Spans -> Summit Exit
      return {
        floorWidth: 68,
        floorDepth: 112,
        ceilingHeight: 9.4,
        playerSpawn: [0, 47],
        platforms: [
          { minX: -16, maxX: 16, minZ: 34, maxZ: 52, surface: 'GROUND' },
          { minX: -12, maxX: -5, minZ: 14, maxZ: 35.5, surface: 'BRIDGE', hasRails: true },
          { minX: 5, maxX: 12, minZ: 14, maxZ: 35.5, surface: 'BRIDGE', hasRails: true },
          { minX: -24, maxX: 24, minZ: -26, maxZ: 15.5, surface: 'DECK' },
          { minX: -33, maxX: -22.5, minZ: -14, maxZ: 6, surface: 'BRIDGE', hasRails: true },
          { minX: 22.5, maxX: 33, minZ: -14, maxZ: 6, surface: 'BRIDGE', hasRails: true },
          { minX: -12, maxX: -5, minZ: -41, maxZ: -24.5, surface: 'BRIDGE', hasRails: true },
          { minX: 5, maxX: 12, minZ: -41, maxZ: -24.5, surface: 'BRIDGE', hasRails: true },
          { minX: -16, maxX: 16, minZ: -56, maxZ: -39.5, surface: 'PATH' },
        ],
        walls: [
          { minX: -14, maxX: -10, minZ: 4, maxZ: 7.5, height: 4.5, isPillar: true },
          { minX: 10, maxX: 14, minZ: 4, maxZ: 7.5, height: 4.5, isPillar: true },
          { minX: -14, maxX: -10, minZ: -17, maxZ: -13.5, height: 4.5, isPillar: true },
          { minX: 10, maxX: 14, minZ: -17, maxZ: -13.5, height: 4.5, isPillar: true },
          { minX: -3, maxX: 3, minZ: -7.5, maxZ: -4.5, height: 3.2, emissiveCrimson: true },
        ],
        keycardSpot: [0, -11],
        terminalSpot: [0, -11],
        relaySpots: [],
        exitPos: [0, -51],
        enemySlots: [
          { x: 0, z: -18, px: 0, pz: -11, role: 'BOSS' },
          { x: -17, z: -3, px: -28, pz: -3, role: 'RUSHER' },
          { x: 17, z: -3, px: 28, pz: -3, role: 'DRONE' },
          { x: -18, z: -21, role: 'SNIPER' },
          { x: 18, z: -21, role: 'ENFORCER' },
          { x: 0, z: 9, px: 8, pz: 9, role: 'FRONT' },
        ],
        pickupSlots: [
          { x: -9, z: 40 },
          { x: -28, z: -4 },
          { x: 28, z: -4 },
          { x: 0, z: -45 },
        ],
      };
  }
}

function buildWorldScenery(
  theme: WorldTheme,
  platforms: WalkablePlatform[],
  isBoss: boolean,
): SceneryProp[] {
  const props: SceneryProp[] = [];

  const isOnWalkable = (x: number, z: number, pad = 2.8) =>
    platforms.some(
      (p) =>
        x >= p.minX - pad &&
        x <= p.maxX + pad &&
        z >= p.minZ - pad &&
        z <= p.maxZ + pad,
    );

  const zBands = [46, 36, 26, 16, 6, -4, -14, -24, -34, -44, -54];
  const xOffsets = [-40, -30, -21, -14, 14, 21, 30, 40];

  for (let zi = 0; zi < zBands.length; zi++) {
    const z = zBands[zi];
    for (let xi = 0; xi < xOffsets.length; xi++) {
      const x = xOffsets[xi] + ((zi % 2 === 0 ? 1 : -1) * 1.4);
      if (isOnWalkable(x, z, 3.4)) continue;

      if (theme === 'JUNGLE') {
        if ((zi + xi) % 3 === 0) {
          props.push({ kind: 'ROCK', x, z, w: 3.4, h: 2.6 });
        } else {
          props.push({
            kind: 'TREE',
            x,
            z,
            h: 8 + ((zi * 3 + xi) % 5) * 1.8,
            rotY: (zi + xi) * 0.7,
          });
        }
      } else if (theme === 'CARGO_SHIP') {
        if ((zi + xi) % 4 === 0) {
          props.push({ kind: 'CRANE', x, z, h: 18, rotY: x < 0 ? 0 : Math.PI });
        } else if (Math.abs(x) <= 32) {
          const colors = [0xb91c1c, 0x1d4ed8, 0xd97706, 0x0f766e];
          props.push({
            kind: 'CONTAINER',
            x,
            z,
            w: 4.2,
            h: 3.6 + ((zi + xi) % 2) * 3.2,
            d: 8.5,
            color: colors[(zi + xi) % colors.length],
          });
        }
      } else if (theme === 'CITY') {
        if (Math.abs(x) >= 24) {
          props.push({
            kind: 'SKYSCRAPER',
            x: x + (x < 0 ? -6 : 6),
            z,
            w: 9.5,
            h: 24 + ((zi * 5 + xi * 3) % 22),
            d: 10,
          });
        } else {
          props.push({ kind: 'STREETLAMP', x, z, rotY: x < 0 ? Math.PI / 2 : -Math.PI / 2 });
        }
      } else if (theme === 'SPACESHIP') {
        if ((zi + xi) % 3 === 0 && Math.abs(x) >= 22) {
          props.push({
            kind: 'SHUTTLE_POD',
            x,
            z,
            rotY: x < 0 ? Math.PI / 2 : -Math.PI / 2,
          });
        } else if (Math.abs(x) >= 20 && zi % 2 === 0) {
          props.push({ kind: 'SPACESHIP_RIB', x, z, h: 12 });
        }
      } else {
        if ((zi + xi) % 2 === 0 && Math.abs(x) >= 22) {
          props.push({
            kind: 'MONUMENT',
            x,
            z,
            h: 14 + ((zi + xi) % 3) * 4,
          });
        } else {
          props.push({ kind: 'STREETLAMP', x, z, rotY: x < 0 ? Math.PI / 2 : -Math.PI / 2 });
        }
      }
    }
  }

  if (theme === 'CITY' || theme === 'MAIN_CENTRE' || isBoss) {
    props.push({
      kind: theme === 'CITY' ? 'SKYSCRAPER' : 'MONUMENT',
      x: 0,
      z: -68,
      w: 14,
      h: 34,
      d: 14,
    });
  } else if (theme === 'CARGO_SHIP') {
    props.push({ kind: 'CRANE', x: -16, z: -63, h: 22, rotY: 0.4 });
    props.push({ kind: 'CRANE', x: 16, z: -63, h: 22, rotY: -0.4 });
  } else if (theme === 'SPACESHIP') {
    props.push({ kind: 'SHUTTLE_POD', x: 0, z: -64, rotY: 0 });
  } else if (theme === 'JUNGLE') {
    props.push({ kind: 'TREE', x: -12, z: -63, h: 14 });
    props.push({ kind: 'TREE', x: 12, z: -63, h: 15 });
  }

  return props;
}

const ACT_WORLD_THEMES: Record<1 | 2 | 3 | 4 | 5, WorldTheme> = {
  1: 'JUNGLE',
  2: 'CARGO_SHIP',
  3: 'CITY',
  4: 'SPACESHIP',
  5: 'MAIN_CENTRE',
};

const MISSION_ROTATION: MissionType[] = [
  'KEYCARD',
  'TERMINAL_HACK',
  'POWER_NODES',
  'HOSTILE_SWEEP',
];

function generateLevel(id: ChapterId): LevelConfig {
  const act = (Math.floor((id - 1) / 10) + 1) as 1 | 2 | 3 | 4 | 5;
  const slotInAct = (id - 1) % 10;
  const worldTheme = ACT_WORLD_THEMES[act];
  const biome = BIOME_PALETTES[worldTheme];
  const isBoss = id % 5 === 0;
  const missionType: MissionType = isBoss
    ? 'BOSS_HUNT'
    : MISSION_ROTATION[slotInAct % MISSION_ROTATION.length];

  const arena = buildUniqueActBlueprint(slotInAct);
  const scenery = buildWorldScenery(worldTheme, arena.platforms, isBoss);

  const progress = (id - 1) / (TOTAL_CHAPTERS - 1);
  const hpMult = 1 + progress * 1.45;
  const dmgBoost = Math.floor(progress * 6);
  const fireTighten = Math.min(0.85, progress * 0.85);
  const meta = CHAPTER_METADATA[id];

  const targetCount = isBoss
    ? Math.min(arena.enemySlots.length, id >= 25 ? 6 : id >= 15 ? 5 : 4)
    : id === 1
      ? 4
      : id <= 4
        ? 5
        : arena.enemySlots.length;

  const enemies: EnemySpawnConfig[] = arena.enemySlots
    .slice(0, targetCount)
    .map((slot, idx) => {
      if (slot.role === 'BOSS') {
        const bossHp = Math.round(180 + id * 7.5);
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
          speed: 2.1 + progress * 0.7,
          range: 42,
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
          range: 28,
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
          range: 38,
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
          range: 30,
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
        range: 28,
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
    { x: 0, y: 7.5, z: 32, color: 0xf8fafc, intensity: 3.5, distance: 34 },
    { x: 0, y: 7.5, z: 0, color: biome.accentColor, intensity: 4.0, distance: 38 },
    { x: 0, y: 7.5, z: -36, color: 0xef4444, intensity: 3.5, distance: 34 },
  ];

  const relayCount = id >= 18 ? 3 : 2;
  return {
    id,
    worldTheme,
    biome,
    missionType,
    floorWidth: arena.floorWidth,
    floorDepth: arena.floorDepth,
    ceilingHeight: arena.ceilingHeight,
    fogDensity: worldTheme === 'SPACESHIP' ? 0.0052 : 0.0042,
    playerSpawn: arena.playerSpawn,
    platforms: arena.platforms,
    walls: arena.walls,
    scenery,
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

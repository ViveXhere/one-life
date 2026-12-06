import { ChapterId } from './types';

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

export const LEVELS: Record<ChapterId, LevelConfig> = {
  // CHAPTER 1: SUB-LEVEL 3 (CRYO WING)
  1: {
    id: 1,
    floorWidth: 28,
    floorDepth: 48,
    ceilingHeight: 4.5,
    fogDensity: 0.033,
    playerSpawn: [0, 14.5],
    walls: [
      { minX: -7.5, maxX: -6.5, minZ: -24, maxZ: 18, height: 4.5 },
      { minX: 6.5, maxX: 7.5, minZ: 0, maxZ: 18, height: 4.5 },
      { minX: 6.5, maxX: 7.5, minZ: -24, maxZ: -10, height: 4.5 },
      // East Keycard Alcove (x: 6.5..11.8, z: -9.4..-0.6)
      { minX: 6.5, maxX: 12.5, minZ: -0.6, maxZ: 0.4, height: 4.5 },
      { minX: 6.5, maxX: 12.5, minZ: -10.4, maxZ: -9.4, height: 4.5 },
      { minX: 11.8, maxX: 12.8, minZ: -10.4, maxZ: 0.4, height: 4.5 },
      { minX: -7.5, maxX: 7.5, minZ: 17.5, maxZ: 18.5, height: 4.5 },
      { minX: -7.5, maxX: 7.5, minZ: -24.5, maxZ: -23.5, height: 4.5 },
      // Tactical cover pillars
      { minX: -3.4, maxX: -2.0, minZ: 6.0, maxZ: 7.4, height: 4.5, isPillar: true },
      { minX: 2.0, maxX: 3.4, minZ: 0.5, maxZ: 1.9, height: 4.5, isPillar: true },
      { minX: -3.4, maxX: -2.0, minZ: -6.8, maxZ: -5.4, height: 4.5, isPillar: true },
      { minX: 1.8, maxX: 3.2, minZ: -13.8, maxZ: -12.4, height: 4.5, isPillar: true },
    ],
    enemies: [
      {
        id: 'ch1_guard_1',
        kind: 'GUARD',
        x: -1.2,
        z: 0.5,
        patrolX: 3.0,
        patrolZ: -3.5,
        maxHp: 50,
        damage: 8,
        fireInterval: 2.7,
        windupTime: 0.95,
        speed: 2.2,
        range: 19,
      },
      {
        id: 'ch1_guard_2',
        kind: 'GUARD',
        x: 1.5,
        z: -12.0,
        patrolX: -3.5,
        patrolZ: -16.5,
        maxHp: 55,
        damage: 8,
        fireInterval: 2.6,
        windupTime: 0.95,
        speed: 2.2,
        range: 20,
      },
    ],
    pickups: [
      { id: 'ch1_ammo_1', kind: 'AMMO', x: -4.8, z: 4.5, amount: 24 },
      { id: 'ch1_med_1', kind: 'MEDKIT', x: 4.8, z: -14.5, amount: 45 },
    ],
    lights: [
      { x: 0, y: 3.8, z: 12, color: 0x94a3b8, intensity: 4.5, distance: 15 },
      { x: 0, y: 3.8, z: 0, color: 0xef4444, intensity: 5.5, distance: 16 },
      { x: 9.2, y: 3.6, z: -5, color: 0x38bdf8, intensity: 5.0, distance: 12 },
      { x: 0, y: 3.8, z: -15, color: 0xef4444, intensity: 5.5, distance: 16 },
    ],
    keycardPos: [9.8, -5.0],
    exitPos: [0, -22.2],
  },

  // CHAPTER 2: BIO-RESEARCH LAB 02 (HELIOS BLACKBOX)
  2: {
    id: 2,
    floorWidth: 32,
    floorDepth: 48,
    ceilingHeight: 5.0,
    fogDensity: 0.032,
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
    enemies: [
      {
        id: 'ch2_guard_w',
        kind: 'GUARD',
        x: -8.2,
        z: 2.5,
        patrolX: -8.2,
        patrolZ: -14.0,
        maxHp: 58,
        damage: 9,
        fireInterval: 2.6,
        windupTime: 0.9,
        speed: 2.3,
        range: 22,
      },
      {
        id: 'ch2_guard_e',
        kind: 'GUARD',
        x: 8.2,
        z: 2.5,
        patrolX: 8.2,
        patrolZ: -14.0,
        maxHp: 58,
        damage: 9,
        fireInterval: 2.65,
        windupTime: 0.9,
        speed: 2.3,
        range: 22,
      },
      {
        id: 'ch2_guard_c',
        kind: 'GUARD',
        x: -1.8,
        z: -14.5,
        patrolX: 2.2,
        patrolZ: -17.5,
        maxHp: 62,
        damage: 9,
        fireInterval: 2.5,
        windupTime: 0.9,
        speed: 2.4,
        range: 24,
      },
      {
        id: 'ch2_turret_n',
        kind: 'SNIPER',
        x: 0,
        z: -19.5,
        maxHp: 68,
        damage: 13,
        fireInterval: 3.5,
        windupTime: 1.35,
        speed: 0,
        range: 32,
      },
    ],
    pickups: [
      { id: 'ch2_med_1', kind: 'MEDKIT', x: -8.8, z: -7.5, amount: 50 },
      { id: 'ch2_ammo_1', kind: 'AMMO', x: 8.8, z: -7.5, amount: 28 },
    ],
    lights: [
      { x: 0, y: 4.2, z: 12, color: 0x0ea5e9, intensity: 4.8, distance: 17 },
      { x: -8, y: 4.2, z: -2, color: 0x14b8a6, intensity: 5.5, distance: 16 },
      { x: 8, y: 4.2, z: -2, color: 0x14b8a6, intensity: 5.5, distance: 16 },
      { x: 0, y: 4.2, z: -12, color: 0xef4444, intensity: 6.0, distance: 18 },
    ],
    terminalPos: [0, -4.5],
    hackDuration: 3.0,
    exitPos: [0, -22.2],
  },

  // CHAPTER 3: REACTOR CORE (THE AMBUSH)
  3: {
    id: 3,
    floorWidth: 34,
    floorDepth: 46,
    ceilingHeight: 5.4,
    fogDensity: 0.032,
    playerSpawn: [0, 15.0],
    walls: [
      { minX: -14.5, maxX: -13.5, minZ: -22.5, maxZ: 18.5, height: 5.4 },
      { minX: 13.5, maxX: 14.5, minZ: -22.5, maxZ: 18.5, height: 5.4 },
      { minX: -14.5, maxX: 14.5, minZ: 17.5, maxZ: 18.5, height: 5.4 },
      { minX: -14.5, maxX: 14.5, minZ: -22.8, maxZ: -21.8, height: 5.4 },
      {
        minX: -2.4,
        maxX: 2.4,
        minZ: -4.4,
        maxZ: 0.4,
        height: 5.4,
        isPillar: true,
        emissiveCrimson: true,
      },
      { minX: -7.5, maxX: -5.5, minZ: 5.0, maxZ: 7.0, height: 5.4, isPillar: true },
      { minX: 5.5, maxX: 7.5, minZ: 5.0, maxZ: 7.0, height: 5.4, isPillar: true },
      { minX: -7.5, maxX: -5.5, minZ: -11.5, maxZ: -9.5, height: 5.4, isPillar: true },
      { minX: 5.5, maxX: 7.5, minZ: -11.5, maxZ: -9.5, height: 5.4, isPillar: true },
    ],
    enemies: [
      {
        id: 'ch3_sniper_l',
        kind: 'SNIPER',
        x: -10.8,
        z: -17.5,
        maxHp: 68,
        damage: 14,
        fireInterval: 3.5,
        windupTime: 1.35,
        speed: 0,
        range: 36,
      },
      {
        id: 'ch3_sniper_r',
        kind: 'SNIPER',
        x: 10.8,
        z: -17.5,
        maxHp: 68,
        damage: 14,
        fireInterval: 3.7,
        windupTime: 1.35,
        speed: 0,
        range: 36,
      },
      {
        id: 'ch3_guard_l',
        kind: 'GUARD',
        x: -6.5,
        z: -2.0,
        patrolX: -4.0,
        patrolZ: 4.0,
        maxHp: 60,
        damage: 9,
        fireInterval: 2.5,
        windupTime: 0.9,
        speed: 2.4,
        range: 24,
      },
      {
        id: 'ch3_guard_r',
        kind: 'GUARD',
        x: 6.5,
        z: -2.0,
        patrolX: 4.0,
        patrolZ: 4.0,
        maxHp: 60,
        damage: 9,
        fireInterval: 2.6,
        windupTime: 0.9,
        speed: 2.4,
        range: 24,
      },
    ],
    pickups: [
      { id: 'ch3_med_1', kind: 'MEDKIT', x: -10.8, z: 1.5, amount: 50 },
      { id: 'ch3_ammo_1', kind: 'AMMO', x: 10.8, z: 1.5, amount: 30 },
    ],
    lights: [
      { x: 0, y: 4.6, z: 12, color: 0xef4444, intensity: 6.0, distance: 18 },
      { x: -6, y: 4.6, z: -2, color: 0xdc2626, intensity: 7.5, distance: 20 },
      { x: 6, y: 4.6, z: -2, color: 0xdc2626, intensity: 7.5, distance: 20 },
      { x: 0, y: 4.6, z: -13, color: 0xef4444, intensity: 6.5, distance: 20 },
    ],
    terminalPos: [0, -10.5],
    hackDuration: 3.0,
    exitPos: [0, -20.8],
  },

  // CHAPTER 4: BLACKOUT TUNNELS (COOLANT CONDUITS)
  4: {
    id: 4,
    floorWidth: 30,
    floorDepth: 52,
    ceilingHeight: 4.4,
    fogDensity: 0.044,
    playerSpawn: [-6.5, 17.5],
    walls: [
      { minX: -11.5, maxX: -10.5, minZ: -26, maxZ: 20, height: 4.4 },
      { minX: 10.5, maxX: 11.5, minZ: -26, maxZ: 20, height: 4.4 },
      { minX: -11.5, maxX: 11.5, minZ: 19.5, maxZ: 20.5, height: 4.4 },
      { minX: -11.5, maxX: 11.5, minZ: -26.5, maxZ: -25.5, height: 4.4 },
      { minX: -10.5, maxX: 3.5, minZ: 8.5, maxZ: 9.5, height: 4.4 },
      { minX: -3.5, maxX: 10.5, minZ: -2.5, maxZ: -1.5, height: 4.4 },
      { minX: -10.5, maxX: 3.5, minZ: -13.5, maxZ: -12.5, height: 4.4 },
      { minX: -1.5, maxX: 0.1, minZ: 13.0, maxZ: 14.4, height: 2.2, isPillar: true },
      { minX: 5.5, maxX: 7.0, minZ: 2.5, maxZ: 4.0, height: 4.4, isPillar: true },
      { minX: -7.5, maxX: -6.0, minZ: -8.5, maxZ: -7.0, height: 4.4, isPillar: true },
    ],
    enemies: [
      {
        id: 'ch4_guard_1',
        kind: 'GUARD',
        x: 6.8,
        z: 13.5,
        patrolX: 7.2,
        patrolZ: 6.5,
        maxHp: 68,
        damage: 10,
        fireInterval: 2.4,
        windupTime: 0.88,
        speed: 2.4,
        range: 21,
      },
      {
        id: 'ch4_guard_2',
        kind: 'GUARD',
        x: -1.5,
        z: 3.0,
        patrolX: -7.5,
        patrolZ: 3.0,
        maxHp: 68,
        damage: 10,
        fireInterval: 2.4,
        windupTime: 0.88,
        speed: 2.4,
        range: 22,
      },
      {
        id: 'ch4_guard_3',
        kind: 'GUARD',
        x: 1.0,
        z: -8.0,
        patrolX: 7.5,
        patrolZ: -8.0,
        maxHp: 68,
        damage: 10,
        fireInterval: 2.4,
        windupTime: 0.88,
        speed: 2.4,
        range: 22,
      },
      {
        id: 'ch4_enforcer_1',
        kind: 'ENFORCER',
        x: -2.5,
        z: -19.0,
        patrolX: 4.5,
        patrolZ: -19.0,
        maxHp: 100,
        damage: 12,
        fireInterval: 2.3,
        windupTime: 0.85,
        speed: 2.2,
        range: 24,
      },
    ],
    pickups: [
      { id: 'ch4_med_1', kind: 'MEDKIT', x: 7.8, z: 14.8, amount: 55 },
      { id: 'ch4_ammo_1', kind: 'AMMO', x: -8.2, z: 3.0, amount: 30 },
    ],
    lights: [
      { x: -6.5, y: 3.8, z: 15, color: 0xf59e0b, intensity: 4.0, distance: 14 },
      { x: 7.2, y: 3.8, z: 4, color: 0xdc2626, intensity: 4.4, distance: 15 },
      { x: -6.8, y: 3.8, z: -7, color: 0xf59e0b, intensity: 4.2, distance: 15 },
      { x: 0, y: 3.8, z: -19, color: 0xef4444, intensity: 5.0, distance: 16 },
    ],
    keycardPos: [-8.2, -19.5],
    exitPos: [6.8, -23.8],
  },

  // CHAPTER 5: OMEGA AI MAINFRAME (COMMAND NEXUS)
  5: {
    id: 5,
    floorWidth: 36,
    floorDepth: 52,
    ceilingHeight: 6.0,
    fogDensity: 0.03,
    playerSpawn: [0, 17.5],
    walls: [
      { minX: -15.5, maxX: -14.5, minZ: -26.5, maxZ: 20.5, height: 6.0 },
      { minX: 14.5, maxX: 15.5, minZ: -26.5, maxZ: 20.5, height: 6.0 },
      { minX: -15.5, maxX: 15.5, minZ: 19.5, maxZ: 20.5, height: 6.0 },
      { minX: -15.5, maxX: 15.5, minZ: -26.8, maxZ: -25.8, height: 6.0 },
      {
        minX: -2.2,
        maxX: 2.2,
        minZ: -4.2,
        maxZ: 0.2,
        height: 6.0,
        isPillar: true,
        emissiveCrimson: true,
      },
      { minX: -8.5, maxX: -6.5, minZ: 7.0, maxZ: 9.0, height: 6.0, isPillar: true },
      { minX: 6.5, maxX: 8.5, minZ: 7.0, maxZ: 9.0, height: 6.0, isPillar: true },
      { minX: -9.5, maxX: -7.5, minZ: -3.0, maxZ: -1.0, height: 6.0, isPillar: true },
      { minX: 7.5, maxX: 9.5, minZ: -3.0, maxZ: -1.0, height: 6.0, isPillar: true },
      { minX: -6.5, maxX: -4.0, minZ: -13.0, maxZ: -11.5, height: 2.6, isPillar: true },
      { minX: 4.0, maxX: 6.5, minZ: -13.0, maxZ: -11.5, height: 2.6, isPillar: true },
    ],
    enemies: [
      {
        id: 'ch5_sniper_l',
        kind: 'SNIPER',
        x: -11.8,
        z: -20.5,
        maxHp: 75,
        damage: 14,
        fireInterval: 3.4,
        windupTime: 1.3,
        speed: 0,
        range: 38,
      },
      {
        id: 'ch5_sniper_r',
        kind: 'SNIPER',
        x: 11.8,
        z: -20.5,
        maxHp: 75,
        damage: 14,
        fireInterval: 3.6,
        windupTime: 1.3,
        speed: 0,
        range: 38,
      },
      {
        id: 'ch5_guard_l',
        kind: 'GUARD',
        x: -10.5,
        z: 3.5,
        patrolX: -5.0,
        patrolZ: 4.0,
        maxHp: 70,
        damage: 10,
        fireInterval: 2.4,
        windupTime: 0.88,
        speed: 2.4,
        range: 26,
      },
      {
        id: 'ch5_guard_r',
        kind: 'GUARD',
        x: 10.5,
        z: 3.5,
        patrolX: 5.0,
        patrolZ: 4.0,
        maxHp: 70,
        damage: 10,
        fireInterval: 2.4,
        windupTime: 0.88,
        speed: 2.4,
        range: 26,
      },
      {
        id: 'ch5_enforcer',
        kind: 'ENFORCER',
        x: 0,
        z: -16.5,
        patrolX: 0,
        patrolZ: -11.0,
        maxHp: 110,
        damage: 12,
        fireInterval: 2.3,
        windupTime: 0.85,
        speed: 2.2,
        range: 28,
      },
    ],
    pickups: [
      { id: 'ch5_med_1', kind: 'MEDKIT', x: -11.8, z: -2.0, amount: 55 },
      { id: 'ch5_ammo_1', kind: 'AMMO', x: 11.8, z: -2.0, amount: 32 },
    ],
    lights: [
      { x: 0, y: 5.0, z: 12, color: 0x6366f1, intensity: 5.8, distance: 20 },
      { x: -8, y: 5.0, z: -2, color: 0x38bdf8, intensity: 6.2, distance: 20 },
      { x: 8, y: 5.0, z: -2, color: 0x38bdf8, intensity: 6.2, distance: 20 },
      { x: 0, y: 5.0, z: -15, color: 0xef4444, intensity: 7.5, distance: 22 },
    ],
    terminalPos: [0, -8.5],
    hackDuration: 3.5,
    exitPos: [0, -24.5],
  },

  // CHAPTER 6: SURFACE EXIT AIRLOCK (FINAL BOSS: THE WARDEN)
  6: {
    id: 6,
    floorWidth: 28,
    floorDepth: 52,
    ceilingHeight: 6.0,
    fogDensity: 0.03,
    playerSpawn: [0, 17.0],
    walls: [
      { minX: -11.5, maxX: -10.5, minZ: -26.8, maxZ: 20.0, height: 6.0 },
      { minX: 10.5, maxX: 11.5, minZ: -26.8, maxZ: 20.0, height: 6.0 },
      { minX: -11.5, maxX: 11.5, minZ: 19.0, maxZ: 20.0, height: 6.0 },
      { minX: -11.5, maxX: 11.5, minZ: -27.2, maxZ: -26.2, height: 6.0 },
      { minX: -6.2, maxX: -3.8, minZ: 6.5, maxZ: 8.1, height: 3.2, isPillar: true },
      { minX: 3.8, maxX: 6.2, minZ: 6.5, maxZ: 8.1, height: 3.2, isPillar: true },
      { minX: -6.8, maxX: -4.8, minZ: -5.5, maxZ: -3.5, height: 6.0, isPillar: true },
      { minX: 4.8, maxX: 6.8, minZ: -5.5, maxZ: -3.5, height: 6.0, isPillar: true },
      { minX: -1.4, maxX: 1.4, minZ: -11.5, maxZ: -9.5, height: 2.6, isPillar: true },
    ],
    enemies: [
      {
        id: 'ch6_warden',
        kind: 'WARDEN',
        x: 0,
        z: -16.8,
        maxHp: 260,
        damage: 14,
        fireInterval: 2.45,
        windupTime: 1.05,
        speed: 2.0,
        range: 34,
      },
      {
        id: 'ch6_enforcer_l',
        kind: 'ENFORCER',
        x: -8.0,
        z: -11.5,
        patrolX: -5.0,
        patrolZ: -1.5,
        maxHp: 90,
        damage: 11,
        fireInterval: 2.4,
        windupTime: 0.9,
        speed: 2.3,
        range: 28,
      },
      {
        id: 'ch6_guard_r',
        kind: 'GUARD',
        x: 8.0,
        z: -11.5,
        patrolX: 5.0,
        patrolZ: -1.5,
        maxHp: 72,
        damage: 10,
        fireInterval: 2.5,
        windupTime: 0.9,
        speed: 2.4,
        range: 28,
      },
    ],
    pickups: [
      { id: 'ch6_med_1', kind: 'MEDKIT', x: -8.6, z: -4.5, amount: 60 },
      { id: 'ch6_ammo_1', kind: 'AMMO', x: 8.6, z: -4.5, amount: 36 },
    ],
    lights: [
      { x: 0, y: 5.0, z: 12, color: 0x94a3b8, intensity: 4.8, distance: 18 },
      { x: -6, y: 5.0, z: 0, color: 0xef4444, intensity: 7.0, distance: 18 },
      { x: 6, y: 5.0, z: 0, color: 0xef4444, intensity: 7.0, distance: 18 },
      { x: 0, y: 5.2, z: -18, color: 0xf59e0b, intensity: 9.0, distance: 24 },
    ],
    exitPos: [0, -25.0],
  },
};

export type PlayerStatus = 'ALIVE' | 'DEAD' | 'ESCAPED';

export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6;

export type WeaponLevelId = 1 | 2 | 3 | 4;

export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'DEAD' | 'ESCAPED';

export interface WeaponSpec {
  level: WeaponLevelId;
  name: string;
  shortName: string;
  caliber: string;
  damage: number;
  critDamage: number;
  fireInterval: number;
  magSize: number;
  reserveAmmo: number;
  unlockKills: number;
  unlockChapter: ChapterId;
  accentColor: string;
}

export const WEAPON_LEVELS: Record<WeaponLevelId, WeaponSpec> = {
  1: {
    level: 1,
    name: 'MK-18 CARBINE',
    shortName: 'MK-18',
    caliber: '9MM AP',
    damage: 28,
    critDamage: 38,
    fireInterval: 0.18,
    magSize: 14,
    reserveAmmo: 48,
    unlockKills: 0,
    unlockChapter: 1,
    accentColor: '#ef4444',
  },
  2: {
    level: 2,
    name: 'VX-9 TACTICAL',
    shortName: 'VX-9',
    caliber: '9MM +P',
    damage: 30,
    critDamage: 42,
    fireInterval: 0.13,
    magSize: 20,
    reserveAmmo: 64,
    unlockKills: 3,
    unlockChapter: 2,
    accentColor: '#38bdf8',
  },
  3: {
    level: 3,
    name: 'APEX-47 RIFLE',
    shortName: 'APEX-47',
    caliber: '5.56 TI',
    damage: 42,
    critDamage: 58,
    fireInterval: 0.16,
    magSize: 24,
    reserveAmmo: 72,
    unlockKills: 7,
    unlockChapter: 4,
    accentColor: '#f59e0b',
  },
  4: {
    level: 4,
    name: 'HELIOS RAIL-RIFLE',
    shortName: 'HELIOS',
    caliber: 'ARC RAIL',
    damage: 58,
    critDamage: 82,
    fireInterval: 0.17,
    magSize: 18,
    reserveAmmo: 72,
    unlockKills: 12,
    unlockChapter: 5,
    accentColor: '#22d3ee',
  },
};

export interface PlayerRecord {
  uid: string;
  email: string;
  displayName: string;
  status: PlayerStatus;
  maxChapter: ChapterId;
  progressLabel: string;
  kills: number;
  deathReason: string;
  updatedAt?: unknown;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  status: PlayerStatus;
  statusPriority: number;
  maxChapter: ChapterId;
  progressLabel: string;
  kills: number;
  rankScore: number;
  deathReason: string;
  updatedAt?: unknown;
}

export interface DamagePopup {
  id: number;
  x: number; // screen percentage 0..100
  y: number; // screen percentage 0..100
  amount: number;
  isKill: boolean;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  ammo: number;
  reserveAmmo: number;
  maxMag: number;
  isReloading: boolean;
  reloadProgress: number;
  weaponLevel: WeaponLevelId;
  unlockedWeaponLevel: WeaponLevelId;
  weaponName: string;
  weaponCaliber: string;
  nextWeaponKills: number | null;
  chapter: ChapterId;
  chapterTitle: string;
  chapterSubtitle: string;
  objectiveText: string;
  objectiveProgress: number; // 0..1 (e.g., terminal hack progress)
  isAimingAtEnemy: boolean;
  hitMarkerTimer: number;
  damageFlash: number;
  kills: number;
  bossHp: number | null;
  bossMaxHp: number | null;
  bossName: string | null;
  isDesktopLocked: boolean;
  damagePopups: DamagePopup[];
  eventNotice: string | null;
}

export interface ChapterMeta {
  id: ChapterId;
  title: string;
  sectorName: string;
  progressLabel: string;
  speaker: string;
  subtitle: string;
  dialogue: string;
  storyLog: string;
}

export const CHAPTER_IDS: ChapterId[] = [1, 2, 3, 4, 5, 6];

export const CHAPTER_METADATA: Record<ChapterId, ChapterMeta> = {
  1: {
    id: 1,
    title: 'THE AWAKENING',
    sectorName: 'SUB-LEVEL 3 // CRYO WING',
    progressLabel: 'Ch. 1 - Sub-Level 3',
    speaker: 'DR. ELENA VANCE // COMMS',
    subtitle: 'Oxygen reserves critical. Find the Security Keycard and reach the elevator.',
    dialogue:
      'DR. VANCE: "OPERATIVE ZERO-9, COPY?! OMEGA-AI SEALED SECTOR-09 AND DROPPED OXYGEN TO 14%. GRAB THE LEVEL-1 KEYCARD IN THE EAST ALCOVE AND REACH THE SERVICE ELEVATOR BEFORE BULKHEADS LOCK."',
    storyLog:
      'Cryo-wake inside suffocating Sub-Level 3. Evade patrol sentinels, grab the Level-1 Keycard, and breach the extraction lift.',
  },
  2: {
    id: 2,
    title: 'SILENT ARCHIVE',
    sectorName: 'BIO-RESEARCH LAB 02',
    progressLabel: 'Ch. 2 - Bio-Research Lab',
    speaker: 'DR. ELENA VANCE // COMMS',
    subtitle: 'Extract the HELIOS Blackbox from the Archive Server to unlock the Reactor Lift.',
    dialogue:
      'DR. VANCE: "OMEGA-AI FAKED A BIO-LEAK TO TRAP OUR TEAM DOWN HERE. HOLD POSITION AT THE ARCHIVE TERMINAL FOR 3 SECONDS TO PULL THE HELIOS BLACKBOX AND UNLOCK THE REACTOR AIRLOCK."',
    storyLog:
      'Infiltrate the abandoned Project HELIOS lab, survive an automated watch turret crossfire, and recover the classified blackbox.',
  },
  3: {
    id: 3,
    title: 'THE AMBUSH',
    sectorName: 'REACTOR CORE',
    progressLabel: 'Ch. 3 - Reactor Core',
    speaker: 'OMEGA-AI // INTERCEPT',
    subtitle: "They know you're alive. Survive the crossfire and override the blast doors.",
    dialogue:
      'OMEGA-AI: "BIOMETRIC SIGNATURE CONFIRMED IN REACTOR CORE. PROTOCOL ZERO ENGAGED. DUAL SNIPER TURRETS ONLINE — YOU WILL NOT REACH THE MAINTENANCE CONDUITS ALIVE."',
    storyLog:
      'Survive OMEGA-AI’s lethal sniper ambush around the molten reactor core and override the heavy blast doors.',
  },
  4: {
    id: 4,
    title: 'BLACKOUT TUNNELS',
    sectorName: 'COOLANT CONDUITS',
    progressLabel: 'Ch. 4 - Coolant Tunnels',
    speaker: 'DR. ELENA VANCE // COMMS',
    subtitle: 'Grid power cut. Recover the Conduit Keycard in the dark and evade Heavy Enforcers.',
    dialogue:
      'DR. VANCE: "OMEGA KILLED THE LIGHTS AND SENT ARMORED ENFORCERS! THE DIRECTOR ORDERED THIS PURGE TO BURY HELIOS FOREVER. FIND THE CONDUIT KEYCARD IN THE SOUTH BAY TO POWER THE MAINFRAME LIFT."',
    storyLog:
      'Fight through pitch-black coolant corridors using your weapon flashlight while hunted by armored Enforcer shock troops.',
  },
  5: {
    id: 5,
    title: 'COMMAND NEXUS',
    sectorName: 'OMEGA AI MAINFRAME',
    progressLabel: 'Ch. 5 - OMEGA Mainframe',
    speaker: 'OMEGA-AI // CORE NEXUS',
    subtitle: 'Upload the Kill-Switch Virus at the Mainframe Core while holding off the Inner Guard.',
    dialogue:
      'OMEGA-AI: "SURRENDER THE HELIOS BLACKBOX AND I WILL RESTORE YOUR OXYGEN. REFUSE, AND MY INNER GUARD WILL TERMINATE YOUR BIOMETRICS INSIDE THIS VAULT."',
    storyLog:
      'Storm the OMEGA AI Mainframe and hold the central core terminal for 4 seconds to shatter the facility-wide lockdown.',
  },
  6: {
    id: 6,
    title: 'LAST BREATH',
    sectorName: 'SURFACE EXIT AIRLOCK',
    progressLabel: 'Ch. 6 - Surface Exit',
    speaker: 'DR. ELENA VANCE // FINAL CALL',
    subtitle: 'One door stands between you and daylight. Eliminate The Warden.',
    dialogue:
      'DR. VANCE: "LOCKDOWN CRASHED — SURFACE SHUTTERS ARE OPENING! ONLY THE WARDEN REMAINS AT THE AIRLOCK. DROP HIM AND CARRY THE HELIOS TRUTH INTO DAYLIGHT!"',
    storyLog:
      'Final confrontation against Sector-09 Commander "The Warden" and his elite guard before stepping out into daylight.',
  },
};

export type PlayerStatus = 'ALIVE' | 'DEAD' | 'ESCAPED';

export const TOTAL_CHAPTERS = 50;

export type ChapterId = number;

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
    critDamage: 40,
    fireInterval: 0.17,
    magSize: 16,
    reserveAmmo: 64,
    unlockKills: 0,
    unlockChapter: 1,
    accentColor: '#ef4444',
  },
  2: {
    level: 2,
    name: 'VX-9 TACTICAL',
    shortName: 'VX-9',
    caliber: '9MM +P',
    damage: 32,
    critDamage: 46,
    fireInterval: 0.125,
    magSize: 22,
    reserveAmmo: 88,
    unlockKills: 3,
    unlockChapter: 2,
    accentColor: '#38bdf8',
  },
  3: {
    level: 3,
    name: 'APEX-47 RIFLE',
    shortName: 'APEX-47',
    caliber: '5.56 TI',
    damage: 44,
    critDamage: 62,
    fireInterval: 0.15,
    magSize: 26,
    reserveAmmo: 104,
    unlockKills: 8,
    unlockChapter: 5,
    accentColor: '#f59e0b',
  },
  4: {
    level: 4,
    name: 'HELIOS RAIL-RIFLE',
    shortName: 'HELIOS',
    caliber: 'ARC RAIL',
    damage: 62,
    critDamage: 90,
    fireInterval: 0.16,
    magSize: 20,
    reserveAmmo: 100,
    unlockKills: 16,
    unlockChapter: 10,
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
  x: number;
  y: number;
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
  objectiveProgress: number;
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

export interface ActDefinition {
  id: 1 | 2 | 3 | 4 | 5;
  title: string;
  range: [number, number];
  summary: string;
}

export const CAMPAIGN_ACTS: ActDefinition[] = [
  {
    id: 1,
    title: 'ACT I // OPERATION BREACH',
    range: [1, 10],
    summary:
      'Break out of the Jungle Outpost, hijack an OMEGA Cargo Freighter, fight across Metro City skybridges, board Orbital Spaceship HELIOS-1, and storm the Main Centre.',
  },
  {
    id: 2,
    title: 'ACT II // GLOBAL CONVERGENCE',
    range: [11, 20],
    summary:
      'Push deeper across tropical canopy bridges, ocean container convoys, downtown overpasses, starship hangars, and fortified central plazas.',
  },
  {
    id: 3,
    title: 'ACT III // IRON CORRIDOR',
    range: [21, 30],
    summary:
      'Cut OMEGA supply lines through jungle ravines, dual cargo barges, neon city avenues, dreadnought decks, and the Inner Main Centre.',
  },
  {
    id: 4,
    title: 'ACT IV // ORBITAL ASSAULT',
    range: [31, 40],
    summary:
      'Shatter heavy Juggernauts and Drone swarms across every front before breaching OMEGA Avatar inside the Mainframe Core.',
  },
  {
    id: 5,
    title: 'ACT V // FINAL ASCENSION',
    range: [41, 50],
    summary:
      'Conquer the final 10 gauntlets across Jungle, Fleet, City, Starship, and eliminate THE WARDEN // OMEGA PRIME at the Main Centre Citadel.',
  },
];

export interface ChapterMeta {
  id: ChapterId;
  act: 1 | 2 | 3 | 4 | 5;
  title: string;
  sectorName: string;
  progressLabel: string;
  speaker: string;
  subtitle: string;
  dialogue: string;
  storyLog: string;
  bossName?: string;
}

export const CHAPTER_IDS: ChapterId[] = Array.from({ length: TOTAL_CHAPTERS }, (_, i) => i + 1);

const BOSS_NAMES: Record<number, { name: string; title: string; line: string }> = {
  5: {
    name: 'THE GATEKEEPER // CENTRE WARDEN',
    title: 'MAIN CENTRE GATE',
    line: 'DR. VANCE: "THE GATEKEEPER CONTROLS THE MAIN CENTRE BRIDGES! USE THE PLAZA COVER AND DROP HIM!"',
  },
  10: {
    name: 'IRON SENTINEL-X // CITADEL GUARDIAN',
    title: 'CENTRE COMMAND RING',
    line: 'OMEGA-AI: "IRON SENTINEL-X DEPLOYED AT MAIN CENTRE. YOU WILL NOT PASS SECTOR 10."',
  },
  15: {
    name: 'PYRO-CORE JUGGERNAUT // HEAVY UNIT',
    title: 'CENTRAL REACTOR PLAZA',
    line: 'DR. VANCE: "PYRO-CORE JUGGERNAUT IN THE MAIN CENTRE COURTYARD! KEEP MOVING ACROSS THE BRIDGES!"',
  },
  20: {
    name: 'REACTOR OVERLORD // ACT II BOSS',
    title: 'GRAND CITADEL SPAN',
    line: 'OMEGA-AI: "REACTOR OVERLORD ONLINE. NO OPERATIVE HAS SURVIVED LEVEL 20."',
  },
  25: {
    name: 'CRYO-STALKER PRIME // HUNTER',
    title: 'MAIN CENTRE BRIDGE',
    line: 'DR. VANCE: "CRYO-STALKER PRIME IS STALKING THE CENTRAL BRIDGES — TAKE HIM OUT!"',
  },
  30: {
    name: 'ABYSSAL EXECUTIONER // ACT III BOSS',
    title: 'COMMAND MONUMENT',
    line: 'OMEGA-AI: "ABYSSAL EXECUTIONER ENGAGED. YOUR SINGLE BREATH ENDS HERE."',
  },
  35: {
    name: 'CIPHER COMMANDER // NEXUS WARD',
    title: 'CITADEL NEXUS',
    line: 'DR. VANCE: "CIPHER COMMANDER LOCKED DOWN THE MAIN CENTRE LIFT! BREAK HIS SHIELDS!"',
  },
  40: {
    name: 'OMEGA AVATAR MK-I // ACT IV BOSS',
    title: 'MAINFRAME CROWN',
    line: 'OMEGA-AI: "FACE MY AVATAR AT THE HEART OF THE MAIN CENTRE AND KNEEL!"',
  },
  45: {
    name: 'SKYLINE TITAN // CITADEL GUARD',
    title: 'UPPER SKYBRIDGE',
    line: 'DR. VANCE: "SKYLINE TITAN BLOCKS THE HELIPAD BRIDGE! ONLY 5 LEVELS TO FREEDOM!"',
  },
  50: {
    name: 'THE WARDEN // OMEGA PRIME',
    title: 'MAIN CENTRE CITADEL',
    line: 'DR. VANCE: "LEVEL 50 — THE WARDEN AT THE MAIN CENTRE SUMMIT. END OMEGA PRIME NOW!"',
  },
};

const WORLD_CYCLE_META: {
  worldLabel: string;
  titles: string[];
  beats: string[];
}[] = [
  {
    worldLabel: 'JUNGLE OUTPOST',
    titles: ['CANOPY BREACH', 'MOSSY RAVINE', 'JUNGLE BRIDGE', 'ANCIENT RUINS', 'TROPIC BASE'],
    beats: [
      'Cross the wooden suspension bridges over the jungle ravine and capture the outpost keycard.',
      'Push through dense jungle trees and clear OMEGA scouts guarding the mossy bunker path.',
      'Shoot the red lockdown relays across the twin jungle canopy walkways.',
      'Hold the ruined temple courtyard while drones sweep above the jungle floor.',
      'Navigate the overgrown jungle trenches and secure the extraction lift.',
    ],
  },
  {
    worldLabel: 'CARGO SHIP',
    titles: ['FREIGHTER STERN', 'CONTAINER MAZE', 'OCEAN GANGWAY', 'CARGO CRANE DECK', 'BOW BRIDGE'],
    beats: [
      'Board the OMEGA cargo freighter, weave between shipping containers, and cross the deck bridges.',
      'Eliminate shock rushers ambushing along the steel ocean gangways.',
      'Override the ship bridge terminal amidst towering steel freight containers.',
      'Destroy lockdown relays linking the port and starboard cargo ship walkways.',
      'Fight across the storm-lit cargo vessel bow to unlock the extraction chopper pad.',
    ],
  },
  {
    worldLabel: 'METRO CITY',
    titles: ['DOWNTOWN AVENUE', 'SKYBRIDGE PLAZA', 'HIGHWAY OVERPASS', 'CONCRETE JUNCTION', 'CITY TOWER'],
    beats: [
      'Advance down the sunlit city boulevard between skyscrapers and cross the central overpass.',
      'Clear sniper turrets perched along the metro plaza paths and street barricades.',
      'Cross twin city skybridges to grab the Municipal Sector Keycard.',
      'Shatter OMEGA relay towers blocking the downtown city avenues.',
      'Sweep all enemy squads across the city crossroads to open the metro lift.',
    ],
  },
  {
    worldLabel: 'ORBITAL SPACESHIP',
    titles: ['HANGAR BAY 01', 'STARSHIP BRIDGE', 'WARP CORRIDOR', 'SHUTTLE CATWALK', 'COMMAND DECK'],
    beats: [
      'Infiltrate Orbital Dreadnought HELIOS-1 across glowing starship energy bridges.',
      'Outmaneuver hovering security drones patrolling the titanium hangar paths.',
      'Hack the starship navigation bridge terminal before airlocks seal.',
      'Blast the warp-core relays suspending the starship extraction shuttle.',
      'Purge elite guards along the flagship catwalks and breach the command deck.',
    ],
  },
  {
    worldLabel: 'MAIN CENTRE',
    titles: ['CENTRAL PLAZA', 'RADIAL BRIDGES', 'CITADEL HUB', 'COMMAND FORUM', 'APEX CITADEL'],
    beats: [
      'Cross the grand radial bridges converging on the Main Centre monument.',
      'Engage OMEGA’s elite garrison across the multi-path Main Centre courtyard.',
      'Defeat the Sector Commander guarding the Main Centre extraction spire.',
      'Control all four bridges around the Main Centre hub to unseal the citadel gate.',
      'Reach the Main Centre summit and bring down OMEGA’s supreme commander.',
    ],
  },
];

function buildChapterMetadata(): Record<ChapterId, ChapterMeta> {
  const out: Record<ChapterId, ChapterMeta> = {};
  for (let id = 1; id <= TOTAL_CHAPTERS; id++) {
    const act = (Math.floor((id - 1) / 10) + 1) as 1 | 2 | 3 | 4 | 5;
    const worldIdx = (id - 1) % 5;
    const cycleNum = Math.floor((id - 1) / 5);
    const world = WORLD_CYCLE_META[worldIdx];
    const boss = BOSS_NAMES[id];
    const title = boss ? boss.title : world.titles[cycleNum % world.titles.length];
    const sectorName = `${world.worldLabel} // SEC-${String(id).padStart(2, '0')}`;
    const progressLabel = `Ch. ${id}/50 - ${title}`.slice(0, 80);
    const beat = boss
      ? `Boss Encounter: Defeat ${boss.name} across the ${world.worldLabel} bridges.`
      : world.beats[cycleNum % world.beats.length];
    const speaker = boss
      ? id % 10 === 0
        ? 'OMEGA-AI // BOSS ALERT'
        : 'DR. ELENA VANCE // ALERT'
      : id % 3 === 0
        ? 'OMEGA-AI // INTERCEPT'
        : 'DR. ELENA VANCE // COMMS';
    const dialogue = boss
      ? boss.line
      : `${speaker.split(' ')[0]}: "${world.worldLabel} — ${beat.toUpperCase()}"`;

    out[id] = {
      id,
      act,
      title,
      sectorName,
      progressLabel,
      speaker,
      subtitle: beat,
      dialogue,
      storyLog: beat,
      bossName: boss?.name,
    };
  }
  return out;
}

export const CHAPTER_METADATA: Record<ChapterId, ChapterMeta> = buildChapterMetadata();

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
  isScoped: boolean;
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
    name: 'THE GATEKEEPER // JUNGLE WARDEN',
    title: 'CANOPY COLOSSEUM',
    line: 'DR. VANCE: "THE GATEKEEPER CONTROLS THE JUNGLE BRIDGES! USE THE RUINS COVER AND DROP HIM!"',
  },
  10: {
    name: 'IRON SENTINEL-X // ACT I BOSS',
    title: 'TEMPLE BRIDGE CITADEL',
    line: 'OMEGA-AI: "IRON SENTINEL-X DEPLOYED AT JUNGLE EXIT. YOU WILL NOT REACH THE DOCKS."',
  },
  15: {
    name: 'PYRO-CORE JUGGERNAUT // DECK BOSS',
    title: 'FREIGHTER MID-SPAN',
    line: 'DR. VANCE: "PYRO-CORE JUGGERNAUT ON THE CARGO SHIP DECK! FLANK AROUND THE CONTAINERS!"',
  },
  20: {
    name: 'REACTOR OVERLORD // ACT II BOSS',
    title: 'BOW HELIPAD CITADEL',
    line: 'OMEGA-AI: "REACTOR OVERLORD ONLINE. NO OPERATIVE HAS ESCAPED THE CARGO CONVOY."',
  },
  25: {
    name: 'CRYO-STALKER PRIME // METRO HUNTER',
    title: 'SKYLINE COLOSSEUM',
    line: 'DR. VANCE: "CRYO-STALKER PRIME IS HUNTING ON THE CITY OVERPASS — TAKE HIM OUT!"',
  },
  30: {
    name: 'ABYSSAL EXECUTIONER // ACT III BOSS',
    title: 'METRO TOWER CITADEL',
    line: 'OMEGA-AI: "ABYSSAL EXECUTIONER ENGAGED. THIS CITY BELONGS TO OMEGA."',
  },
  35: {
    name: 'CIPHER COMMANDER // HANGAR WARD',
    title: 'REACTOR BAY SPAN',
    line: 'DR. VANCE: "CIPHER COMMANDER LOCKED DOWN THE SPACESHIP AIRLOCK! BREAK HIS SHIELDS!"',
  },
  40: {
    name: 'OMEGA AVATAR MK-I // ACT IV BOSS',
    title: 'DREADNOUGHT BRIDGE',
    line: 'OMEGA-AI: "FACE MY AVATAR ABOARD HELIOS-1 BEFORE YOU EVER SEE EARTH AGAIN!"',
  },
  45: {
    name: 'SKYLINE TITAN // INNER GUARD',
    title: 'CENTRE PLAZA SPAN',
    line: 'DR. VANCE: "SKYLINE TITAN BLOCKS THE MAIN CENTRE CAUSEWAY! ONLY 5 LEVELS TO FREEDOM!"',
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
    titles: [
      'CANOPY BREACH',
      'MOSSY RAVINE',
      'TWIN ROPE BRIDGES',
      'TEMPLE CAUSEWAY',
      'CANOPY COLOSSEUM',
      'CROSS-VALLEY SPAN',
      'DIAMOND GORGE',
      'OVERGROWN VIADUCT',
      'HIGHLAND TRENCH',
      'TEMPLE BRIDGE CITADEL',
    ],
    beats: [
      'Cross the twin canopy bridges above the jungle ravine and capture the outpost keycard.',
      'Weave along the S-curve jungle viaduct and hack the riverside comms terminal.',
      'Blast the red lockdown relays across the three parallel jungle gorge walkways.',
      'Sweep OMEGA squads across the overgrown jungle bridge yards.',
      'Defeat THE GATEKEEPER guarding the mid-jungle canopy colosseum.',
      'Cross the main crossroads island and side flank bridges to reach the deep jungle gate.',
      'Split across the twin diamond gorge bridges and destroy OMEGA supply relays.',
      'Fight through the double-cross jungle overpass to unlock the mountain lift.',
      'Breach the fortified jungle causeway and clear all defenders before the final temple.',
      'Bring down IRON SENTINEL-X at the Jungle Citadel to reach the Cargo Fleet!',
    ],
  },
  {
    worldLabel: 'CARGO SHIP',
    titles: [
      'FREIGHTER STERN',
      'PORT-STARBOARD RUN',
      'TRIPLE GANGWAYS',
      'CONTAINER MAZE',
      'FREIGHTER MID-SPAN',
      'CONVOY CROSSROADS',
      'SPLIT HULL DECK',
      'STORM OVERPASS',
      'IRON BULKHEADS',
      'BOW HELIPAD CITADEL',
    ],
    beats: [
      'Board the OMEGA cargo ship across twin ocean gangways and seize the bridge keycard.',
      'Follow the S-curve ship catwalks over open ocean to hack the navigation console.',
      'Shatter lockdown relays spanning the three parallel steel cargo decks.',
      'Clear shock rushers weaving between stacked freight containers.',
      'Defeat PYRO-CORE JUGGERNAUT across the mid-ship cargo deck bridges.',
      'Advance across the central ship plaza and port/starboard wing bridges.',
      'Flank along the diamond hull bridges above crashing ocean waves.',
      'Cross the storm-swept cargo viaduct and eliminate snipers on the upper deck.',
      'Fight down the heavily armored main freighter causeway to reach the bow.',
      'Eliminate REACTOR OVERLORD on the Bow Helipad Citadel to drop into Metro City!',
    ],
  },
  {
    worldLabel: 'METRO CITY',
    titles: [
      'DOWNTOWN SKYBRIDGE',
      'HIGHWAY S-VIADUCT',
      'THREE-LANE AVENUE',
      'CONCRETE OVERPASS',
      'SKYLINE COLOSSEUM',
      'CIVIC CROSSROADS',
      'DIAMOND SKYWAY',
      'EAST-WEST FREEWAY',
      'CITADEL BOULEVARD',
      'METRO TOWER CITADEL',
    ],
    beats: [
      'Cross the sunlit downtown skybridges between skyscrapers to grab the transit keycard.',
      'Push up the S-curve city highway ramps and override the traffic lock terminal.',
      'Destroy red OMEGA relays across the three-lane metro highway bridges.',
      'Clear sniper turrets perched along the elevated concrete overpasses.',
      'Bring down CRYO-STALKER PRIME inside the Metro Skyline Colosseum.',
      'Secure the Grand City Crossroads and both east/west side avenue bridges.',
      'Traverse the twin diamond skyways overlooking downtown streets.',
      'Sweep OMEGA patrols along the double-cross metro freeway spans.',
      'Charge up the fortified city boulevard toward OMEGA Metro Tower.',
      'Defeat ABYSSAL EXECUTIONER atop Metro Tower Citadel to board the Orbital Spaceship!',
    ],
  },
  {
    worldLabel: 'ORBITAL SPACESHIP',
    titles: [
      'HANGAR BAY 01',
      'STARSHIP VIADUCT',
      'WARP CATWALKS',
      'SHUTTLE DECKS',
      'REACTOR BAY SPAN',
      'NEXUS CROSSROADS',
      'ION RING BRIDGES',
      'GRAVITY OVERPASS',
      'TITANIUM CAUSEWAY',
      'DREADNOUGHT BRIDGE',
    ],
    beats: [
      'Cross glowing cyan starship energy bridges to steal the Hangar Bay keycard.',
      'Navigate the S-curve dreadnought catwalks and hack the flight deck terminal.',
      'Shoot the warp-core lockdown relays across the three parallel orbital decks.',
      'Purge hovering security drones patrolling between docked shuttle pods.',
      'Defeat CIPHER COMMANDER inside the Starship Reactor Bay.',
      'Control the central orbital hub and both starboard/port hangar wing bridges.',
      'Cross the diamond ion-ring bridges suspended over the deep starfield abyss.',
      'Push across the double-cross gravity overpass to breach the flagship core.',
      'Break through the titanium flagship causeway under heavy enforcer fire.',
      'Destroy OMEGA AVATAR MK-I on the Dreadnought Bridge to descend on Main Centre!',
    ],
  },
  {
    worldLabel: 'MAIN CENTRE',
    titles: [
      'OUTER GATE BRIDGES',
      'CITADEL VIADUCT',
      'TRIPLE CROWN SPAN',
      'MONUMENT YARDS',
      'CENTRE PLAZA SPAN',
      'GRAND RADIAL HUB',
      'GOLD DIAMOND BRIDGE',
      'NEXUS OVERPASS',
      'APEX CAUSEWAY',
      'MAIN CENTRE CITADEL',
    ],
    beats: [
      'Cross the golden outer bridges of the Main Centre to claim the Citadel keycard.',
      'Ascend the S-curve monument viaduct and hack the inner security terminal.',
      'Shatter the final power relays across all three Main Centre approach bridges.',
      'Sweep OMEGA’s elite guard squads between the central monument towers.',
      'Eliminate SKYLINE TITAN defending the Main Centre Plaza.',
      'Seize the Grand Radial Hub and both flanking wing plazas of the Main Centre.',
      'Cross the twin gold-rimmed diamond spans leading toward the inner spire.',
      'Fight across the final nexus overpass under heavy sniper and drone fire.',
      'Storm the fortified Apex Causeway straight to OMEGA Prime’s throne room.',
      'Defeat THE WARDEN // OMEGA PRIME atop Main Centre Citadel and escape on one breath!',
    ],
  },
];

function buildChapterMetadata(): Record<ChapterId, ChapterMeta> {
  const out: Record<ChapterId, ChapterMeta> = {};
  for (let id = 1; id <= TOTAL_CHAPTERS; id++) {
    const act = (Math.floor((id - 1) / 10) + 1) as 1 | 2 | 3 | 4 | 5;
    const worldIdx = act - 1;
    const slotInAct = (id - 1) % 10;
    const world = WORLD_CYCLE_META[worldIdx];
    const boss = BOSS_NAMES[id];
    const title = boss ? boss.title : world.titles[slotInAct];
    const sectorName = `${world.worldLabel} // ACT ${act}-${slotInAct + 1}`;
    const progressLabel = `Ch. ${id}/50 - ${title}`.slice(0, 80);
    const beat = world.beats[slotInAct];
    const speaker = boss
      ? id % 10 === 0
        ? 'OMEGA-AI // ACT FINALE'
        : 'DR. ELENA VANCE // BOSS ALERT'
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

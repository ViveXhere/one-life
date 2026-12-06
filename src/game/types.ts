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
    title: 'ACT I // QUARANTINE BREACH',
    range: [1, 10],
    summary:
      'Wake in Cryo Wing Sub-Level 3, link up with Dr. Elena Vance, recover Project HELIOS patient logs, and break past Iron Sentinel-X.',
  },
  {
    id: 2,
    title: 'ACT II // REACTOR SIEGE',
    range: [11, 20],
    summary:
      'Cross the turbine walkways and solar reactor bays as OMEGA-AI deploys sniper towers and Pyro-Core Juggernauts.',
  },
  {
    id: 3,
    title: 'ACT III // COOLANT ABYSS',
    range: [21, 30],
    summary:
      'Infiltrate the high-security coolant trenches, recover the 3 cipher keys, and bring down the Abyssal Executioner.',
  },
  {
    id: 4,
    title: 'ACT IV // MAINFRAME WAR',
    range: [31, 40],
    summary:
      'Storm OMEGA-AI’s neural sanctum, inject the kill-switch worm into core nodes, and shatter OMEGA Avatar MK-I.',
  },
  {
    id: 5,
    title: 'ACT V // DAYLIGHT CITADEL',
    range: [41, 50],
    summary:
      'Ascend the sunlit surface towers against elite black-ops squads and eliminate THE WARDEN // OMEGA PRIME to escape.',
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
    name: 'THE GATEKEEPER // RIOT CAPTAIN',
    title: 'CRYO GATEHOUSE',
    line: 'DR. VANCE: "ARMORED GATEKEEPER BLOCKING THE CARGO LIFT! USE THE PILLARS AND BREAK HIS VISOR!"',
  },
  10: {
    name: 'IRON SENTINEL-X // ACT I GUARDIAN',
    title: 'QUARANTINE BULKHEAD',
    line: 'OMEGA-AI: "IRON SENTINEL-X DEPLOYED. SECTOR-09 QUARANTINE ENDS WITH YOUR PULSE."',
  },
  15: {
    name: 'PYRO-CORE JUGGERNAUT // HEAVY UNIT',
    title: 'THERMAL CONDUIT',
    line: 'DR. VANCE: "WATCH OUT — PYRO-CORE JUGGERNAUT ON THE CATWALK! KEEP MOVING BETWEEN SHOTS!"',
  },
  20: {
    name: 'REACTOR OVERLORD // ACT II GUARDIAN',
    title: 'REACTOR CROWN',
    line: 'OMEGA-AI: "REACTOR OVERLORD ENGAGED. NO OPERATIVE HAS SURVIVED LEVEL 20."',
  },
  25: {
    name: 'CRYO-STALKER PRIME // HUNTER',
    title: 'COOLANT LOCK-25',
    line: 'DR. VANCE: "CRYO-STALKER PRIME IS TRACKING YOUR HEAT! DROP HIM TO OPEN THE VAULT!"',
  },
  30: {
    name: 'ABYSSAL EXECUTIONER // ACT III GUARDIAN',
    title: 'DEEP VAULT GATE',
    line: 'OMEGA-AI: "ABYSSAL EXECUTIONER ACTIVE. THE HELIOS BLACKBOX WILL DIE WITH YOU."',
  },
  35: {
    name: 'CIPHER COMMANDER // NEXUS WARD',
    title: 'NEURAL BRIDGE',
    line: 'DR. VANCE: "CIPHER COMMANDER HOLDS THE FIREWALL KEY! TAKE HIM DOWN NOW!"',
  },
  40: {
    name: 'OMEGA AVATAR MK-I // ACT IV GUARDIAN',
    title: 'MAINFRAME HEART',
    line: 'OMEGA-AI: "I AM IN THE MACHINE. FACE OMEGA AVATAR MK-I AND KNEEL!"',
  },
  45: {
    name: 'SKYLINE TITAN // CITADEL GUARD',
    title: 'SURFACE HELIPAD',
    line: 'DR. VANCE: "WE CAN SEE THE SKY! ONLY SKYLINE TITAN STANDS BEFORE THE FINAL TOWER!"',
  },
  50: {
    name: 'THE WARDEN // OMEGA PRIME',
    title: 'LAST BREATH',
    line: 'DR. VANCE: "LEVEL 50 — THE WARDEN IS ALL THAT REMAINS. END OMEGA PRIME AND STEP INTO FREEDOM!"',
  },
};

const ACT_SECTOR_TEMPLATES: Record<
  1 | 2 | 3 | 4 | 5,
  { sectorPrefix: string; zoneTitles: string[]; storyBeats: string[] }
> = {
  1: {
    sectorPrefix: 'CRYO WING',
    zoneTitles: [
      'THE AWAKENING',
      'SILENT ARCHIVE',
      'COLD STORAGE',
      'MEDICAL BAY 04',
      'GATEKEEPER BRIDGE',
      'STASIS HALL',
      'DECON CHAMBER',
      'CARGO SPINE',
      'AIRLOCK DECK',
      'IRON BULKHEAD',
    ],
    storyBeats: [
      'Oxygen critical at 14%. Grab the Cryo Keycard and reach the service elevator.',
      'Pull the HELIOS patient manifest from the Bio-Lab terminal before lockdown seals.',
      'Patrol squads sweeping Cold Storage. Flank the pillars and clear the corridor.',
      'Dr. Vance traced Director Vane’s purge order inside Medical Bay 04.',
      'Boss Encounter: Defeat THE GATEKEEPER to unseal the Cryo Cargo Lift.',
      'Stasis pods shattered from the inside — survivors fought here hours ago.',
      'Override the decontamination vents to flush toxic coolant gas.',
      'Escort the encrypted blackbox signal down the Cargo Spine.',
      'OMEGA locked the blast shutters ahead; capture the Level-2 Override Keycard.',
      'Act I Finale: Eliminate IRON SENTINEL-X to breach the Reactor Sector.',
    ],
  },
  2: {
    sectorPrefix: 'REACTOR SECTOR',
    zoneTitles: [
      'TURBINE ENTRY',
      'SOLAR CONDUIT',
      'SNIPER GALLERY',
      'COOLING TOWER',
      'JUGGERNAUT SPAN',
      'PLASMA DUCT',
      'TRANSFORMER HALL',
      'OBSERVATION DECK',
      'CORE APPROACH',
      'REACTOR OVERLORD',
    ],
    storyBeats: [
      'Daylight skylights reveal the massive Reactor Sector. Watch high ground snipers.',
      'Hack the Solar Conduit node to divert power toward the upper lifts.',
      'Dual sniper sentinels guard the catwalk. Use steel pillars for cover.',
      'Recover the Cooling Tower bypass keycard before turbines spin up.',
      'Boss Encounter: Neutralize PYRO-CORE JUGGERNAUT on the central span.',
      'Heavy Enforcers patrolling the Plasma Duct. Keep moving to dodge bolts.',
      'Upload Vance’s routing patch at the Transformer Hall console.',
      'Director Vane’s encrypted logs confirm Project HELIOS weaponized human neural links.',
      'Clear the final core bridge and claim the Override Keycard.',
      'Act II Finale: Destroy REACTOR OVERLORD and ascend toward the Coolant Vaults.',
    ],
  },
  3: {
    sectorPrefix: 'COOLANT VAULT',
    zoneTitles: [
      'TRENCH ENTRY',
      'PUMP STATION',
      'CIPHER BAY',
      'FLOODGATE 04',
      'CRYO-STALKER LAIR',
      'PRESSURE LOCK',
      'SUB-ARCHIVE',
      'HYDRAULIC RING',
      'VAULT ANTECHAMBER',
      'ABYSSAL GATE',
    ],
    storyBeats: [
      'Enter the Coolant Vaults. Collect ammo crates and push past guard patrols.',
      'Hack the Pump Station console to drain the lower access shaft.',
      'First of three HELIOS Cipher Keys located in the east alcove.',
      'Sniper teams watching Floodgate 04 — stay low behind reinforced bulkheads.',
      'Boss Encounter: Defeat CRYO-STALKER PRIME before he locks the vault.',
      'Second Cipher Key detected. Enforcer shock troops closing from both flanks.',
      'Decrypt the blackbox voice log inside Sub-Archive terminal.',
      'Dr. Vance confirms extraction chopper standing by at Surface Citadel.',
      'Breach the Hydraulic Vault Antechamber and secure the master keycard.',
      'Act III Finale: Eliminate ABYSSAL EXECUTIONER to reach the OMEGA Mainframe.',
    ],
  },
  4: {
    sectorPrefix: 'OMEGA MAINFRAME',
    zoneTitles: [
      'FIREWALL GATE',
      'MEMORY STACKS',
      'LOGIC MATRIX',
      'SURVEILLANCE HUB',
      'CIPHER BRIDGE',
      'NEURAL CORE',
      'KILL-SWITCH NODE',
      'SENTINEL FOUNDRY',
      'INNER SANCTUM',
      'OMEGA AVATAR',
    ],
    storyBeats: [
      'Inside OMEGA-AI’s outer firewall. Heavy automated defenses everywhere.',
      'Inject Phase-1 of the HELIOS virus at the Memory Stacks terminal.',
      'Snipers and Enforcers coordinate crossfire across the Logic Matrix.',
      'Grab the Neural Bypass Keycard while OMEGA reroutes power.',
      'Boss Encounter: Defeat CIPHER COMMANDER guarding the Neural Bridge.',
      'OMEGA offers full immunity if you destroy the Blackbox. Reject and push forward.',
      'Hold the Kill-Switch Node console to cripple OMEGA’s regional drones.',
      'Cut through the Sentinel Foundry before fresh shock units activate.',
      'Last sub-level security keycard ahead — surface elevator shaft in sight.',
      'Act IV Finale: Shatter OMEGA AVATAR MK-I to break into the Surface Citadel.',
    ],
  },
  5: {
    sectorPrefix: 'SURFACE CITADEL',
    zoneTitles: [
      'ASCENT SHAFT',
      'SUNLIT ATRIUM',
      'HELIOS PLAZA',
      'WATCHTOWER WALK',
      'SKYLINE TITAN',
      'HELIPAD DECK',
      'COMMAND TOWER',
      'AIRLOCK PROMENADE',
      'FINAL GAUNTLET',
      'LAST BREATH',
    ],
    storyBeats: [
      'Break out into the upper Ascent Shaft — fresh air and sunlight overhead.',
      'Clear the Sunlit Atrium as remaining garrison squads rally to stop you.',
      'Hack the Helios Plaza comms beacon to transmit the blackbox to global press.',
      'Sniper Overwatch covering Watchtower Walk. Pick targets carefully.',
      'Boss Encounter: Topple SKYLINE TITAN on the exposed upper walkway.',
      'Helipad Deck reached — evacuation chopper is inbound on your mark.',
      'Override the Citadel Command Tower blast doors before reinforcements land.',
      'Snatch the Presidential Airlock Keycard inside the east security wing.',
      'One final corridor between you and Sector-09’s supreme commander.',
      'Campaign Finale: Eliminate THE WARDEN // OMEGA PRIME and escape into freedom!',
    ],
  },
};

function buildChapterMetadata(): Record<ChapterId, ChapterMeta> {
  const out: Record<ChapterId, ChapterMeta> = {};
  for (let id = 1; id <= TOTAL_CHAPTERS; id++) {
    const act = (Math.floor((id - 1) / 10) + 1) as 1 | 2 | 3 | 4 | 5;
    const idxInAct = (id - 1) % 10;
    const tpl = ACT_SECTOR_TEMPLATES[act];
    const boss = BOSS_NAMES[id];
    const title = boss ? boss.title : tpl.zoneTitles[idxInAct];
    const sectorName = `${tpl.sectorPrefix} // SEC-${String(id).padStart(2, '0')}`;
    const progressLabel = `Ch. ${id}/50 - ${title}`.slice(0, 80);
    const beat = tpl.storyBeats[idxInAct];
    const speaker = boss
      ? id % 10 === 0
        ? 'OMEGA-AI // BOSS ALERT'
        : 'DR. ELENA VANCE // ALERT'
      : id % 3 === 0
        ? 'OMEGA-AI // INTERCEPT'
        : 'DR. ELENA VANCE // COMMS';
    const dialogue = boss
      ? boss.line
      : `${speaker.split(' ')[0]}: "SECTOR ${String(id).padStart(2, '0')} — ${beat.toUpperCase()}"`;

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

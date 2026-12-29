export type FactionId = 'FER' | 'RAU' | 'AETH';

export type GameMode = 'hunting' | 'monolith';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type SkillRole = 'auto' | 'tactical' | 'signature' | 'ultimate';

export type CraftGradeId = 'Standard' | 'Fine' | 'Masterwork' | 'Relic' | 'Apex';

export interface JobDef {
  id: string;
  name: string;
  clan?: string;
  role: string;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  specs: string[];
  keySkills: [string, string, string, string];
  skillNotes: [string, string, string, string];
  attackRange: number;
  moveSpeed: number;
}

export interface FactionPalette {
  bg: string;
  groundBase: string;
  groundAlt: string;
  wall: string;
  wallTop: string;
  rim: string;
  lane: string;
  stair: string;
  coreFloor: string;
  primary: string;
  primaryStrong: string;
  secondary: string;
  accentSoft: string;
  accentText: string;
  panelBg: string;
  panelBorder: string;
  textMain: string;
  textMuted: string;
  playerFill: string;
  playerTrim: string;
  isLightArena: boolean;
}

export interface FactionDef {
  id: FactionId;
  name: string;
  shortName: string;
  hubCity: string;
  huntingMap: string;
  raceLabel: string;
  mobility: {
    name: string;
    type: 'straight_burst_hover' | 'instant_ground_sprint' | 'low_glide_hover';
    maxHeightM: number;
    weakness: string;
    shortDesc: string;
  };
  gauge: {
    name: string;
    max: number;
    shortDesc: string;
  };
  npcs: {
    crafting: string;
    overTemper: string;
    quartermaster: string;
    broker: string;
    warehouse: string;
    relay: string;
  };
  defaultJobId: string;
  jobs: JobDef[];
  palette: FactionPalette;
}

export interface MonsterDef {
  id: string;
  faction: FactionId;
  name: string;
  lv: number;
  hp: number;
  atk: number;
  tier: 1 | 2 | 3;
  archetype: 'swarmer' | 'kiter' | 'charger';
  drop: string[];
  radius: number;
  speed: number;
  attackRange: number;
  attackCd: number;
  coinMin: number;
  coinMax: number;
  t1Drop: number;
  t2Drop: number;
}

export interface ApexVanguardDef {
  id: string;
  faction: FactionId;
  titan: string;
  escorts: string;
  escortCount: number;
  hp: number;
  shield: number;
  energyCost: number;
  weakPoint: string;
  weakPointZone: 'rear' | 'legs' | 'core';
  damageCapPctPerHit: number;
  antiLastHitPct: number;
}

export interface OverTemperTier {
  target: 1 | 2 | 3 | 4 | 5;
  success: number;
  stay: number;
  downgrade: number;
  break: number;
  oreT1: number;
  oreT2: number;
  plates: number;
  coinCost: number;
}

export interface CraftGradeDef {
  grade: CraftGradeId;
  chance: number;
  statMult: number;
  color: string;
}

export const CANONICAL_RULES = {
  maxHoverMeters: 2.0,
  ccDrWindowSec: 8,
  pityDustPerFail: 1,
  dustPerCatalyst: 10,
  plateRecipeT1: 10,
  plateRecipeCoin: 500,
  weaponCraftT1: 20,
  weaponCraftT2: 5,
  weaponCraftCoin: 1000,
  oreSellValue: { ore_t1: 25, ore_t2: 95 },
  oreEnergyValue: { ore_t1: 1, ore_t2: 4 },
  antiLastHitThresholdPct: 40,
  damageCapPctPerHit: 2.5,
  overTemperBonusPerLevel: 0.14,
  heatBonusThreshold: 70,
  heatOverheatMax: 100,
  heatOverheatStunSec: 3.0,
  momentumMax: 5,
  momentumCritPerStack: 0.07,
  momentumEvasionPerStack: 0.06,
  resonanceMax: 3,
} as const;

/**
 * Revised launch Over-Temper table (+1 to +5) applying the final anti rage-quit override:
 * - +1 to +4: break = 0%
 * - +4: success 25%, stay 45%, downgrade 30%, break 0%
 * - +5: success 10%, stay 35%, downgrade 30%, break 25%
 * Compressed Ore Plate sink is applied from +3 to +5 (per items_and_economy.json).
 */
export const OVER_TEMPER_LEVELS: OverTemperTier[] = [
  { target: 1, success: 1.0, stay: 0.0, downgrade: 0.0, break: 0.0, oreT1: 40, oreT2: 0, plates: 0, coinCost: 1500 },
  { target: 2, success: 0.85, stay: 0.15, downgrade: 0.0, break: 0.0, oreT1: 80, oreT2: 10, plates: 0, coinCost: 3000 },
  { target: 3, success: 0.65, stay: 0.25, downgrade: 0.1, break: 0.0, oreT1: 140, oreT2: 25, plates: 2, coinCost: 6000 },
  { target: 4, success: 0.25, stay: 0.45, downgrade: 0.3, break: 0.0, oreT1: 240, oreT2: 55, plates: 4, coinCost: 14000 },
  { target: 5, success: 0.1, stay: 0.35, downgrade: 0.3, break: 0.25, oreT1: 400, oreT2: 100, plates: 6, coinCost: 30000 },
];

export const CRAFTING_GRADES: CraftGradeDef[] = [
  { grade: 'Standard', chance: 0.5, statMult: 1.0, color: '#9ca3af' },
  { grade: 'Fine', chance: 0.28, statMult: 1.08, color: '#38bdf8' },
  { grade: 'Masterwork', chance: 0.16, statMult: 1.18, color: '#a78bfa' },
  { grade: 'Relic', chance: 0.05, statMult: 1.3, color: '#f59e0b' },
  { grade: 'Apex', chance: 0.01, statMult: 1.45, color: '#fb7185' },
];

export const FACTIONS: Record<FactionId, FactionDef> = {
  FER: {
    id: 'FER',
    name: 'Ferrum Directorate',
    shortName: 'Ferrum',
    hubCity: 'Foundry Citadel',
    huntingMap: 'Rustworks Sector-04',
    raceLabel: 'Industrial Exosuit',
    mobility: {
      name: 'Jet Thruster',
      type: 'straight_burst_hover',
      maxHeightM: 2.0,
      weakness: 'wide_turn_overheat',
      shortDesc: 'Burst hover lurus 2,0m (+28 Heat)',
    },
    gauge: {
      name: 'Heat Gauge',
      max: 100,
      shortDesc: '70+ bonus ATK +25%; 100 overheat 3s',
    },
    npcs: {
      crafting: 'Foreman Kael-09',
      overTemper: 'Annealer Vex-4',
      quartermaster: 'Commissar Drek',
      broker: 'Ledger Unit M2',
      warehouse: 'Vault Servitor',
      relay: 'Gate Ops R-12',
    },
    defaultJobId: 'fer_assault',
    jobs: [
      {
        id: 'fer_assault',
        name: 'Slag Reaver',
        role: 'Assault / Tactical',
        baseHp: 10400,
        baseAtk: 710,
        baseDef: 410,
        specs: ['Furnace Duelist', 'Breach Vanguard'],
        keySkills: ['Cleave Arc', 'Micro-Missile Volley', 'Thruster Lunge', 'Meltdown Flurry'],
        skillNotes: ['Auto · Serang cepat', 'AoE misil · +Heat', 'Terjang + kuras Heat', 'Burst berat · +Heat'],
        attackRange: 170,
        moveSpeed: 235,
      },
      {
        id: 'fer_ranged',
        name: 'Ordnance Marksman',
        role: 'Ranged / Sniper',
        baseHp: 8200,
        baseAtk: 860,
        baseDef: 290,
        specs: ['Rail Sniper', 'Barrage Gunner'],
        keySkills: ['Molten Slug', 'Frag Flare', 'Rail Overcharge', 'Orbital Sightline'],
        skillNotes: ['Auto · Tembak jauh', 'Ledakan area · +Heat', 'Charge tinggi', 'Rail penetrasi berat'],
        attackRange: 300,
        moveSpeed: 225,
      },
      {
        id: 'fer_tank',
        name: 'Iron Bulwark',
        role: 'Frontliner / Tank',
        baseHp: 14500,
        baseAtk: 420,
        baseDef: 680,
        specs: ['Bastion Guard', 'Siege Breaker'],
        keySkills: ['Hydraulic Slam', 'Blast Bulwark', 'Vent Purge', 'Fortress Anchor'],
        skillNotes: ['Auto · Hantam baja', 'Perisai + kejut', 'Buang 45 Heat', 'Hantam area berat'],
        attackRange: 140,
        moveSpeed: 205,
      },
      {
        id: 'fer_support',
        name: 'Circuit Warden',
        role: 'Support / Scout',
        baseHp: 9600,
        baseAtk: 380,
        baseDef: 390,
        specs: ['Field Machinist', 'Signal Stalker'],
        keySkills: ['Repair Pulse', 'Aegis Mini-Turret', 'Arc Disruption Mine', 'Overclock Protocol'],
        skillNotes: ['Auto · Pulsa plasma', 'Tembak cepat + heal', 'Slow + turun Heat', 'Buff serangan + heal'],
        attackRange: 255,
        moveSpeed: 240,
      },
    ],
    palette: {
      bg: '#12151a',
      groundBase: '#1b2027',
      groundAlt: '#212730',
      wall: '#101318',
      wallTop: '#2c333e',
      rim: '#4a5565',
      lane: '#2a313b',
      stair: '#3b4452',
      coreFloor: '#14171c',
      primary: '#f97316',
      primaryStrong: '#fb923c',
      secondary: '#94a3b8',
      accentSoft: 'rgba(249, 115, 22, 0.18)',
      accentText: '#111419',
      panelBg: 'rgba(18, 22, 29, 0.94)',
      panelBorder: 'rgba(249, 115, 22, 0.34)',
      textMain: '#f1f5f9',
      textMuted: '#94a3b8',
      playerFill: '#2c333e',
      playerTrim: '#f97316',
      isLightArena: false,
    },
  },
  RAU: {
    id: 'RAU',
    name: 'Rauven Pact',
    shortName: 'Rauven',
    hubCity: 'Timberhold Sanctuary',
    huntingMap: 'Mossroot Frontier',
    raceLabel: 'Beastkin Vanguard',
    mobility: {
      name: 'Feral Stride',
      type: 'instant_ground_sprint',
      maxHeightM: 0.0,
      weakness: 'ground_traps_no_glide',
      shortDesc: 'Sprint darat instan (+1 Momentum)',
    },
    gauge: {
      name: 'Momentum Stack',
      max: 5,
      shortDesc: '+7% Crit & +6% Evasion/stack; reset kena stun',
    },
    npcs: {
      crafting: 'Smith Raka (Saber)',
      overTemper: 'Tinkerer Sora (Lynx)',
      quartermaster: 'Captain Varn',
      broker: 'Trader Mira (Jackrabbit)',
      warehouse: 'Keeper Torin (Hound)',
      relay: 'Rootwalker Daro',
    },
    defaultJobId: 'rau_assault',
    jobs: [
      {
        id: 'rau_assault',
        name: 'Howl Lancer',
        clan: 'Hound (Serigala)',
        role: 'Assault / Tactical',
        baseHp: 9900,
        baseAtk: 740,
        baseDef: 370,
        specs: ['Pack Stalker', 'Vanguard Captain'],
        keySkills: ['Kinetic Burst', 'Flanking Dash', 'Suppressing Tag', 'Pack Hunt'],
        skillNotes: ['Auto · Tusuk kinetik', 'Terjang + +Momentum', 'Tanda titik lemah', 'Serbuan kritis'],
        attackRange: 175,
        moveSpeed: 255,
      },
      {
        id: 'rau_ranged',
        name: 'Dune Longshot',
        clan: 'Jackrabbit (Kelinci Gurun)',
        role: 'Ranged / Sniper',
        baseHp: 7900,
        baseAtk: 840,
        baseDef: 270,
        specs: ['Mirage Marksman', 'Dune Skirmisher'],
        keySkills: ['Ricochet Bolt', 'Sand Veil Smoke', 'Vault Kick', 'Piercing Horizon'],
        skillNotes: ['Auto · Panah cepat', 'Lompat kabut + evasif', 'Tendang + Momentum', 'Tembak tembus emas'],
        attackRange: 305,
        moveSpeed: 250,
      },
      {
        id: 'rau_tank',
        name: 'Saber Bastion',
        clan: 'Saber (Harimau)',
        role: 'Frontliner / Tank',
        baseHp: 13800,
        baseAtk: 470,
        baseDef: 620,
        specs: ['Ironfang Juggernaut', 'Feral Crusher'],
        keySkills: ['Kinetic Cleave', 'Snare Hook', 'Roar of the Quarry', 'Cataclysm Chop'],
        skillNotes: ['Auto · Tebas kinetik', 'Kait + Momentum', 'Pulih HP + buff', 'Hantam tanah berat'],
        attackRange: 145,
        moveSpeed: 220,
      },
      {
        id: 'rau_support',
        name: 'Lynx Pathfinder',
        clan: 'Lynx (Kucing Hutan)',
        role: 'Support / Scout',
        baseHp: 9200,
        baseAtk: 410,
        baseDef: 360,
        specs: ['Field Medic', 'Trail Trapper'],
        keySkills: ['Stim Inject', 'Sonar Pulse', 'Steel Jaw Trap', 'Kinetic Mend Field'],
        skillNotes: ['Auto · Dart kinetik', 'Scan titik lemah', 'Jebak + Momentum', 'Heal + aura emas'],
        attackRange: 250,
        moveSpeed: 255,
      },
    ],
    palette: {
      bg: '#131912',
      groundBase: '#1d261a',
      groundAlt: '#243020',
      wall: '#121810',
      wallTop: '#33422b',
      rim: '#5c7049',
      lane: '#2f3c29',
      stair: '#495a3c',
      coreFloor: '#161d14',
      primary: '#d4a017',
      primaryStrong: '#facc15',
      secondary: '#a3b888',
      accentSoft: 'rgba(212, 160, 23, 0.2)',
      accentText: '#141911',
      panelBg: 'rgba(20, 27, 18, 0.94)',
      panelBorder: 'rgba(212, 160, 23, 0.36)',
      textMain: '#f2f5ed',
      textMuted: '#a8b59c',
      playerFill: '#33422b',
      playerTrim: '#eab308',
      isLightArena: false,
    },
  },
  AETH: {
    id: 'AETH',
    name: 'Holy Synod Aethern',
    shortName: 'Aethern',
    hubCity: 'Astral Sanctum',
    huntingMap: 'Pale Spire Gardens',
    raceLabel: 'Angelic Elf',
    mobility: {
      name: 'Astral Wings',
      type: 'low_glide_hover',
      maxHeightM: 2.0,
      weakness: 'crash_stagger_on_antiair',
      shortDesc: 'Gliding hover 2,0m (+sayap astral)',
    },
    gauge: {
      name: 'Resonance Echo',
      max: 3,
      shortDesc: 'Silih Light (heal/crit) & Curse (shred)',
    },
    npcs: {
      crafting: 'Artificer Vaelis',
      overTemper: 'Scribe Lyraen',
      quartermaster: 'Prelate Elara',
      broker: 'Steward Orin',
      warehouse: 'Archivist Nera',
      relay: 'Cantor Solis',
    },
    defaultJobId: 'aeth_assault',
    jobs: [
      {
        id: 'aeth_assault',
        name: 'Rite Executioner',
        role: 'Assault / Tactical',
        baseHp: 9500,
        baseAtk: 760,
        baseDef: 350,
        specs: ['Vesper Blade', 'Zealot Reaver'],
        keySkills: ['Crescent Slash', 'Phase Step', 'Silence Sigil', 'Litany of Ash'],
        skillNotes: ['Auto · Sayatan sabit', 'Blink + Echo baru', 'Segel kutuk/cahaya', 'Burst astral berat'],
        attackRange: 185,
        moveSpeed: 245,
      },
      {
        id: 'aeth_ranged',
        name: 'Choir Arcanist',
        role: 'Ranged / Sniper',
        baseHp: 7600,
        baseAtk: 890,
        baseDef: 250,
        specs: ['Eclipse Magus', 'Choir Weaver'],
        keySkills: ['Starlance', 'Prism Refraction', 'Gravity Bind', 'Zenith Judgment'],
        skillNotes: ['Auto · Tombak bintang', 'Prisma area', 'Ikat gravitasi', 'Hukuman puncak'],
        attackRange: 315,
        moveSpeed: 230,
      },
      {
        id: 'aeth_tank',
        name: 'Porcelain Aegis',
        role: 'Frontliner / Tank',
        baseHp: 13400,
        baseAtk: 440,
        baseDef: 640,
        specs: ['Seal Guardian', 'Relic Templar'],
        keySkills: ['Halo Thrust', 'Choir Wall', 'Martyr\'s Tether', 'Bastion of Orison'],
        skillNotes: ['Auto · Tusuk halo', 'Dinding porselen', 'Echo heal + serap', 'Gelombang orison'],
        attackRange: 150,
        moveSpeed: 215,
      },
      {
        id: 'aeth_support',
        name: 'Astral Cantor',
        role: 'Support / Scout',
        baseHp: 8900,
        baseAtk: 390,
        baseDef: 340,
        specs: ['High Chorister', 'Rite Inquisitor'],
        keySkills: ['Choir Mend', 'Hex of Rust', 'Unveiling Bell', 'Hymn of Sanctuary'],
        skillNotes: ['Auto · Nada ungu', 'Debuff karat armor', 'Pulih + Resonance', 'Heal besar + burst'],
        attackRange: 270,
        moveSpeed: 238,
      },
    ],
    palette: {
      bg: '#231e30',
      groundBase: '#e8e4f0',
      groundAlt: '#ddd7e8',
      wall: '#3a314c',
      wallTop: '#f5f3f9',
      rim: '#7c3aed',
      lane: '#ece8f4',
      stair: '#c9bfdc',
      coreFloor: '#2a223b',
      primary: '#7c3aed',
      primaryStrong: '#6d28d9',
      secondary: '#4c3f68',
      accentSoft: 'rgba(124, 58, 237, 0.16)',
      accentText: '#f8fafc',
      panelBg: 'rgba(24, 19, 36, 0.94)',
      panelBorder: 'rgba(167, 139, 250, 0.42)',
      textMain: '#f5f3ff',
      textMuted: '#c4b5fd',
      playerFill: '#f8f7fc',
      playerTrim: '#7c3aed',
      isLightArena: true,
    },
  },
};

export const MONSTERS_BY_FACTION: Record<FactionId, MonsterDef[]> = {
  FER: [
    {
      id: 'm_fer_1',
      faction: 'FER',
      name: 'Rusted Drill Drone',
      lv: 8,
      hp: 1200,
      atk: 65,
      tier: 1,
      archetype: 'swarmer',
      drop: ['ore_t1', 'scrap_wire'],
      radius: 17,
      speed: 126,
      attackRange: 44,
      attackCd: 1.5,
      coinMin: 180,
      coinMax: 290,
      t1Drop: 6,
      t2Drop: 0,
    },
    {
      id: 'm_fer_2',
      faction: 'FER',
      name: 'Slag Crawler MK-II',
      lv: 22,
      hp: 4200,
      atk: 180,
      tier: 2,
      archetype: 'kiter',
      drop: ['ore_t1', 'ore_t2', 'repair_cell'],
      radius: 22,
      speed: 96,
      attackRange: 230,
      attackCd: 2.3,
      coinMin: 420,
      coinMax: 650,
      t1Drop: 10,
      t2Drop: 4,
    },
    {
      id: 'm_fer_3',
      faction: 'FER',
      name: 'Rogue Welder Brute',
      lv: 36,
      hp: 12500,
      atk: 410,
      tier: 3,
      archetype: 'charger',
      drop: ['ore_t2', 'bp_frag_t1', 'stim_base'],
      radius: 28,
      speed: 92,
      attackRange: 175,
      attackCd: 3.1,
      coinMin: 980,
      coinMax: 1450,
      t1Drop: 14,
      t2Drop: 10,
    },
  ],
  RAU: [
    {
      id: 'm_rau_1',
      faction: 'RAU',
      name: 'Moss Fang Beetle',
      lv: 8,
      hp: 1150,
      atk: 70,
      tier: 1,
      archetype: 'swarmer',
      drop: ['ore_t1', 'chitin_shard'],
      radius: 17,
      speed: 132,
      attackRange: 44,
      attackCd: 1.45,
      coinMin: 180,
      coinMax: 290,
      t1Drop: 6,
      t2Drop: 0,
    },
    {
      id: 'm_rau_2',
      faction: 'RAU',
      name: 'O2-Spore Stalker',
      lv: 22,
      hp: 3950,
      atk: 195,
      tier: 2,
      archetype: 'kiter',
      drop: ['ore_t1', 'ore_t2', 'herb_extract'],
      radius: 21,
      speed: 104,
      attackRange: 235,
      attackCd: 2.25,
      coinMin: 420,
      coinMax: 650,
      t1Drop: 10,
      t2Drop: 4,
    },
    {
      id: 'm_rau_3',
      faction: 'RAU',
      name: 'Timberback Alpha Wolf',
      lv: 36,
      hp: 11800,
      atk: 430,
      tier: 3,
      archetype: 'charger',
      drop: ['ore_t2', 'bp_frag_t1', 'stim_base'],
      radius: 27,
      speed: 108,
      attackRange: 180,
      attackCd: 3.0,
      coinMin: 980,
      coinMax: 1450,
      t1Drop: 14,
      t2Drop: 10,
    },
  ],
  AETH: [
    {
      id: 'm_aeth_1',
      faction: 'AETH',
      name: 'Cracked Choir Construct',
      lv: 8,
      hp: 1100,
      atk: 72,
      tier: 1,
      archetype: 'swarmer',
      drop: ['ore_t1', 'porcelain_dust'],
      radius: 17,
      speed: 124,
      attackRange: 44,
      attackCd: 1.5,
      coinMin: 180,
      coinMax: 290,
      t1Drop: 6,
      t2Drop: 0,
    },
    {
      id: 'm_aeth_2',
      faction: 'AETH',
      name: 'Corrupted Halo Wisp',
      lv: 22,
      hp: 3800,
      atk: 205,
      tier: 2,
      archetype: 'kiter',
      drop: ['ore_t1', 'ore_t2', 'astral_residue'],
      radius: 20,
      speed: 102,
      attackRange: 245,
      attackCd: 2.2,
      coinMin: 420,
      coinMax: 650,
      t1Drop: 10,
      t2Drop: 4,
    },
    {
      id: 'm_aeth_3',
      faction: 'AETH',
      name: 'Shattered Sentinel',
      lv: 36,
      hp: 12000,
      atk: 420,
      tier: 3,
      archetype: 'charger',
      drop: ['ore_t2', 'bp_frag_t1', 'stim_base'],
      radius: 28,
      speed: 94,
      attackRange: 175,
      attackCd: 3.1,
      coinMin: 980,
      coinMax: 1450,
      t1Drop: 14,
      t2Drop: 10,
    },
  ],
};

export const APEX_VANGUARDS: Record<FactionId, ApexVanguardDef> = {
  FER: {
    id: 'titan_fer',
    faction: 'FER',
    titan: 'Ironclad Dreadnought',
    escorts: '4x Bastion Drones',
    escortCount: 2,
    hp: 4500000,
    shield: 1200000,
    energyCost: 12000,
    weakPoint: 'Rear Reactor Vent',
    weakPointZone: 'rear',
    damageCapPctPerHit: 2.5,
    antiLastHitPct: 40,
  },
  RAU: {
    id: 'titan_rau',
    faction: 'RAU',
    titan: 'Primal Pack Leader',
    escorts: '3x Alpha Behemoths',
    escortCount: 2,
    hp: 3600000,
    shield: 0,
    energyCost: 12000,
    weakPoint: 'Harness Seal & Knee Joints',
    weakPointZone: 'legs',
    damageCapPctPerHit: 2.5,
    antiLastHitPct: 40,
  },
  AETH: {
    id: 'titan_aeth',
    faction: 'AETH',
    titan: 'Seraphic Avatar',
    escorts: '2x Choir Sentinels',
    escortCount: 2,
    hp: 3200000,
    shield: 1600000,
    energyCost: 12000,
    weakPoint: 'Chest Crystal Core & Halo',
    weakPointZone: 'core',
    damageCapPctPerHit: 2.5,
    antiLastHitPct: 40,
  },
};

export const RIVAL_TITAN_ORDER: Record<FactionId, FactionId> = {
  FER: 'AETH',
  RAU: 'FER',
  AETH: 'RAU',
};

export const FACTION_LIST: FactionId[] = ['FER', 'RAU', 'AETH'];

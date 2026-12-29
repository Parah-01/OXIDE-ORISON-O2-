import {
  APEX_VANGUARDS,
  CANONICAL_RULES,
  FACTIONS,
  MONSTERS_BY_FACTION,
  RIVAL_TITAN_ORDER,
  type ApexVanguardDef,
  type FactionId,
  type GameMode,
  type GamePhase,
  type JobDef,
  type MonsterDef,
} from './data';
import {
  applyTitanDamageCap,
  computeEffectiveAtk,
  isAntiLastHitZone,
  isWeakPointAngle,
  stepHeatGauge,
  stepMomentumStack,
  stepResonanceEcho,
  type InventoryState,
} from './rules';
import { SoundFX } from './audio';

export interface TargetHudSnapshot {
  id: string;
  name: string;
  levelLabel: string;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  isTitan: boolean;
  weakPointLabel?: string;
  inWeakPointAngle?: boolean;
  antiLastHitActive?: boolean;
  distance: number;
  kind: 'monster' | 'escort' | 'titan' | 'ore';
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  faction: FactionId;
  job: JobDef;
  hp: number;
  maxHp: number;
  ghostHp: number;
  atk: number;
  hoverMeters: number;
  gaugeValue: number;
  gaugeMax: number;
  gaugeLabel: string;
  gaugeState: string;
  overheated: boolean;
  overheatTimer: number;
  resonancePolarity: 'light' | 'curse';
  autoAttackActive: boolean;
  skillCooldowns: [number, number, number, number];
  skillMaxCooldowns: [number, number, number, number];
  mobilityCooldown: number;
  mobilityMaxCooldown: number;
  target: TargetHudSnapshot | null;
  inventory: InventoryState;
  zoneLabel: string;
  warElapsedSec: number;
  warDamageDealt: number;
  warWeakHits: number;
  warCappedHits: number;
  warDamageTaken: number;
  titanRemainingPct: number;
  titanName: string;
  toastText: string | null;
  inHubRange: boolean;
  muted: boolean;
}

interface Vec2 {
  x: number;
  y: number;
}

interface WallRect {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'pillar' | 'ridge' | 'gate' | 'boundary';
  blocksProjectiles: boolean;
}

interface StairZone {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  angle: number;
}

interface LanePoly {
  points: Vec2[];
  kind: 'main' | 'flank';
}

interface EnemyEntity {
  id: string;
  kind: 'monster' | 'escort' | 'titan';
  def?: MonsterDef;
  titanDef?: ApexVanguardDef;
  name: string;
  lv: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  radius: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  atk: number;
  speed: number;
  homeX: number;
  homeY: number;
  state: 'idle' | 'chase' | 'windup' | 'recover' | 'ko';
  stateTimer: number;
  attackCd: number;
  hitFlash: number;
  koTimer: number;
  attackTelegraph?: {
    type: 'circle' | 'line' | 'cone' | 'ring';
    x: number;
    y: number;
    tx: number;
    ty: number;
    radius: number;
    width: number;
    progress: number;
    duration: number;
    dmg: number;
    causesStun: boolean;
  };
  respawnAt?: number;
  patrolAngle: number;
  bobDist: number;
  hasToken: boolean;
}

interface OreNode {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  tier: 1 | 2;
  radius: number;
  hitFlash: number;
  respawnAt: number;
}

interface AllyEntity {
  id: string;
  x: number;
  y: number;
  facing: number;
  fireCd: number;
  homeX: number;
  homeY: number;
  isRanged: boolean;
}

interface Projectile {
  active: boolean;
  fromPlayer: boolean;
  fromAlly: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  dmg: number;
  life: number;
  targetId: string | null;
  splashRadius: number;
  isSkill: boolean;
  isWeakBonus: boolean;
  causesStun: boolean;
  isAntiAir: boolean;
}

interface LootDrop {
  id: string;
  kind: 'coin' | 'ore_t1' | 'ore_t2';
  amount: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  bob: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  ring: boolean;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  radius: number;
  hp: number;
  maxHp: number;
  ghostHp: number;
  hitFlash: number;
  invuln: number;
  stunTimer: number;
  hoverMeters: number;
  mobilityTimer: number;
  mobilityDirX: number;
  mobilityDirY: number;
  mobilityCooldown: number;
  mobilityMaxCooldown: number;
  heat: number;
  overheated: boolean;
  overheatTimer: number;
  momentum: number;
  resonance: number;
  resonancePolarity: 'light' | 'curse';
  skillCooldowns: [number, number, number, number];
  skillMaxCooldowns: [number, number, number, number];
  scaleX: number;
  scaleY: number;
  bobDist: number;
  attackSwingTimer: number;
  targetId: string | null;
  autoAttackActive: boolean;
  autoAttackTimer: number;
  drWindowTimer: number;
  shieldBuffTimer: number;
}

const HUNT_W = 1600;
const HUNT_H = 1040;
const WAR_W = 1600;
const WAR_H = 1260;
const CORE_CX = 800;
const CORE_CY = 630;
const CORE_RADIUS = 248;

const MAX_PARTICLES = 180;
const MAX_PROJECTILES = 96;
const MAX_ATTACK_TOKENS = 3;

export class O2GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private minimapCtx: CanvasRenderingContext2D | null = null;
  private groundCache: HTMLCanvasElement | null = null;
  private groundCacheKey = '';
  private minimapAccum = 0;
  private lastDrawNeedsStatic = true;
  private sound = new SoundFX();

  private onSnapshot: (snap: HudSnapshot) => void;
  private onInventoryChange: (inv: InventoryState) => void;
  private onOpenHubRequested: () => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private snapshotAccum = 0;
  private resizeObserver: ResizeObserver | null = null;
  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;

  public phase: GamePhase = 'title';
  public mode: GameMode = 'hunting';
  public faction: FactionId = 'FER';
  public job: JobDef = FACTIONS.FER.jobs[0];
  public rivalFaction: FactionId = RIVAL_TITAN_ORDER.FER;
  public inventory: InventoryState;

  private hubOpen = false;
  private hitstop = 0;
  private trauma = 0;
  private camX = CORE_CX;
  private camY = CORE_CY;

  private keys = new Set<string>();
  private virtualX = 0;
  private virtualY = 0;

  private player!: PlayerState;
  private walls: WallRect[] = [];
  private stairs: StairZone[] = [];
  private lanes: LanePoly[] = [];
  private ridgeLines: { x1: number; y1: number; x2: number; y2: number; label: string }[] = [];
  private enemies: EnemyEntity[] = [];
  private deadRespawns: { def: MonsterDef; homeX: number; homeY: number; at: number }[] = [];
  private oreNodes: OreNode[] = [];
  private allies: AllyEntity[] = [];
  private loot: LootDrop[] = [];
  private texts: FloatingText[] = [];
  private particles: Particle[] = [];
  private particleCursor = 0;
  private projectiles: Projectile[] = [];
  private projectileCursor = 0;

  private relayGatePos: Vec2 = { x: 185, y: 520 };
  private warElapsedSec = 0;
  private warDamageDealt = 0;
  private warWeakHits = 0;
  private warCappedHits = 0;
  private warDamageTaken = 0;
  private toastText: string | null = null;
  private toastTimer = 0;
  private defeatDelay = 0;
  private uidCounter = 1;

  constructor(
    canvas: HTMLCanvasElement,
    initialFaction: FactionId,
    initialJobId: string,
    initialInventory: InventoryState,
    muted: boolean,
    callbacks: {
      onSnapshot: (snap: HudSnapshot) => void;
      onInventoryChange: (inv: InventoryState) => void;
      onOpenHubRequested: () => void;
    }
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;

    this.onSnapshot = callbacks.onSnapshot;
    this.onInventoryChange = callbacks.onInventoryChange;
    this.onOpenHubRequested = callbacks.onOpenHubRequested;

    this.inventory = { ...initialInventory };
    this.sound.muted = muted;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, size: 3, color: '#fff', life: 0, maxLife: 0.4, ring: false });
    }
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      this.projectiles.push({
        active: false, fromPlayer: true, fromAlly: false, x: 0, y: 0, vx: 0, vy: 0, radius: 5,
        color: '#fff', dmg: 0, life: 0, targetId: null, splashRadius: 0, isSkill: false,
        isWeakBonus: false, causesStun: false, isAntiAir: false,
      });
    }

    this.initPlayerState();
    this.setSelection(initialFaction, initialJobId);
    this.bindEvents();
    this.handleResize();
    this.pushSnapshot(true);
    this.startLoop();
  }

  public setMinimapCanvas(el: HTMLCanvasElement | null): void {
    this.minimapCanvas = el;
    this.minimapCtx = el ? el.getContext('2d') : null;
  }

  public setSelection(faction: FactionId, jobId: string): void {
    this.faction = faction;
    const fDef = FACTIONS[faction];
    this.job = fDef.jobs.find((j) => j.id === jobId) ?? fDef.jobs.find((j) => j.id === fDef.defaultJobId) ?? fDef.jobs[0];
    this.rivalFaction = RIVAL_TITAN_ORDER[faction];
    if (this.player) {
      this.player.maxHp = this.job.baseHp;
      this.player.hp = Math.min(this.player.hp, this.player.maxHp);
      if (this.phase === 'title') {
        this.player.hp = this.player.maxHp;
        this.player.ghostHp = this.player.maxHp;
      }
    }
    if (this.phase === 'title') {
      this.buildMonolithWorld();
    } else if (this.mode === 'hunting') {
      this.buildHuntingWorld();
    } else {
      this.buildMonolithWorld();
    }
    this.pushSnapshot(true);
  }

  public setInventory(inv: InventoryState): void {
    this.inventory = { ...inv };
    this.pushSnapshot(true);
  }

  public setHubOpen(open: boolean): void {
    this.hubOpen = open;
    this.lastDrawNeedsStatic = true;
    if (open) {
      this.keys.clear();
      this.virtualX = 0;
      this.virtualY = 0;
      this.player.autoAttackActive = false;
    }
  }

  public setMuted(muted: boolean): void {
    this.sound.muted = muted;
    this.pushSnapshot(true);
  }

  public setRivalTitan(titanFaction: FactionId): void {
    this.rivalFaction = titanFaction;
    if (this.mode === 'monolith' && this.phase === 'playing') {
      this.buildMonolithWorld();
      this.pushSnapshot(true);
    }
  }

  public setVirtualMove(dx: number, dy: number): void {
    this.virtualX = Math.max(-1, Math.min(1, dx));
    this.virtualY = Math.max(-1, Math.min(1, dy));
  }

  public startGame(mode: GameMode = 'hunting'): void {
    this.sound.unlock();
    this.keys.clear();
    this.virtualX = 0;
    this.virtualY = 0;
    this.hubOpen = false;
    this.mode = mode;
    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.initPlayerState();
    this.resetWarMetrics();
    if (mode === 'hunting') this.buildHuntingWorld();
    else this.buildMonolithWorld();
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.showToast(
      mode === 'hunting'
        ? `Masuk ${FACTIONS[this.faction].huntingMap} · Tekan Tab untuk target lock`
        : `Mini Monolith War · Lewati tangga kiri/kanan ke Flank Corridor!`
    );
    this.pushSnapshot(true);
  }

  public switchMode(mode: GameMode): void {
    if (this.phase === 'title') {
      this.startGame(mode);
      return;
    }
    this.sound.unlock();
    this.keys.clear();
    this.virtualX = 0;
    this.virtualY = 0;
    this.hubOpen = false;
    this.mode = mode;
    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.player.hp = this.player.maxHp;
    this.player.ghostHp = this.player.maxHp;
    this.player.stunTimer = 0;
    this.player.overheated = false;
    this.player.overheatTimer = 0;
    this.player.heat = 0;
    this.player.targetId = null;
    this.player.autoAttackActive = false;
    this.defeatDelay = 0;
    this.resetWarMetrics();
    if (mode === 'hunting') this.buildHuntingWorld();
    else this.buildMonolithWorld();
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.showToast(
      mode === 'hunting'
        ? `Berburu di ${FACTIONS[this.faction].huntingMap}`
        : `Monolith War: Hadapi ${APEX_VANGUARDS[this.rivalFaction].titan}`
    );
    this.pushSnapshot(true);
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.keys.clear();
      document.body.dataset.state = 'paused';
      this.pushSnapshot(true);
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      document.body.dataset.state = 'playing';
      this.pushSnapshot(true);
    }
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.hubOpen = false;
    this.keys.clear();
    document.body.dataset.state = 'title';
    this.buildMonolithWorld();
    this.pushSnapshot(true);
  }

  public restartCurrentMode(): void {
    this.switchMode(this.mode);
  }

  public playSoundCraft(ok: boolean): void {
    this.sound.craft(ok);
  }

  public playSoundTemper(outcome: 'success' | 'stay' | 'downgrade' | 'break' | 'protected'): void {
    this.sound.temper(outcome);
  }

  public triggerToast(msg: string): void {
    this.showToast(msg);
    this.pushSnapshot(true);
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
  }

  private resetWarMetrics(): void {
    this.warElapsedSec = 0;
    this.warDamageDealt = 0;
    this.warWeakHits = 0;
    this.warCappedHits = 0;
    this.warDamageTaken = 0;
    this.defeatDelay = 0;
  }

  private initPlayerState(): void {
    this.player = {
      x: 240,
      y: 520,
      vx: 0,
      vy: 0,
      facing: 0,
      radius: 17,
      hp: this.job.baseHp,
      maxHp: this.job.baseHp,
      ghostHp: this.job.baseHp,
      hitFlash: 0,
      invuln: 0,
      stunTimer: 0,
      hoverMeters: 0,
      mobilityTimer: 0,
      mobilityDirX: 1,
      mobilityDirY: 0,
      mobilityCooldown: 0,
      mobilityMaxCooldown: this.faction === 'RAU' ? 2.2 : 2.8,
      heat: 0,
      overheated: false,
      overheatTimer: 0,
      momentum: 0,
      resonance: 0,
      resonancePolarity: 'light',
      skillCooldowns: [0, 0, 0, 0],
      skillMaxCooldowns: [0.55, 3.6, 6.2, 11.5],
      scaleX: 1,
      scaleY: 1,
      bobDist: 0,
      attackSwingTimer: 0,
      targetId: null,
      autoAttackActive: false,
      autoAttackTimer: 0,
      drWindowTimer: 0,
      shieldBuffTimer: 0,
    };
  }

  private buildHuntingWorld(): void {
    this.walls = [
      { x: 0, y: 0, w: HUNT_W, h: 32, kind: 'boundary', blocksProjectiles: true },
      { x: 0, y: HUNT_H - 32, w: HUNT_W, h: 32, kind: 'boundary', blocksProjectiles: true },
      { x: 0, y: 0, w: 32, h: HUNT_H, kind: 'boundary', blocksProjectiles: true },
      { x: HUNT_W - 32, y: 0, w: 32, h: HUNT_H, kind: 'boundary', blocksProjectiles: true },
      // Tactical cover pillars (generous open sightlines >= 120px)
      { x: 520, y: 240, w: 80, h: 80, kind: 'pillar', blocksProjectiles: true },
      { x: 520, y: 720, w: 80, h: 80, kind: 'pillar', blocksProjectiles: true },
      { x: 960, y: 460, w: 76, h: 120, kind: 'pillar', blocksProjectiles: true },
      { x: 1210, y: 220, w: 90, h: 72, kind: 'pillar', blocksProjectiles: true },
      { x: 1210, y: 760, w: 90, h: 72, kind: 'pillar', blocksProjectiles: true },
    ];
    this.stairs = [];
    this.lanes = [];
    this.ridgeLines = [];
    this.allies = [];
    this.enemies = [];
    this.deadRespawns = [];
    this.loot = [];
    this.texts = [];
    this.clearProjectiles();

    this.relayGatePos = { x: 165, y: 520 };
    this.player.x = 300;
    this.player.y = 520;
    this.player.facing = 0;

    // 3 Ore Nodes for quick gathering showcase
    this.oreNodes = [
      { id: 'node_1', x: 420, y: 390, hp: 900, maxHp: 900, tier: 1, radius: 22, hitFlash: 0, respawnAt: 0 },
      { id: 'node_2', x: 760, y: 820, hp: 1400, maxHp: 1400, tier: 2, radius: 24, hitFlash: 0, respawnAt: 0 },
      { id: 'node_3', x: 1380, y: 520, hp: 1400, maxHp: 1400, tier: 2, radius: 24, hitFlash: 0, respawnAt: 0 },
    ];

    const defs = MONSTERS_BY_FACTION[this.faction];
    // Safe/Inner Lv 1-29 zone mobs
    this.spawnMonster(defs[0], 610, 440);
    this.spawnMonster(defs[0], 680, 590);
    this.spawnMonster(defs[0], 770, 320);
    this.spawnMonster(defs[1], 880, 720);
    this.spawnMonster(defs[1], 920, 290);
    // Deep Lv 30+ outer zone mobs
    this.spawnMonster(defs[1], 1160, 470);
    this.spawnMonster(defs[2], 1290, 560);
    this.spawnMonster(defs[2], 1360, 330);
  }

  private buildMonolithWorld(): void {
    this.walls = [
      { x: 0, y: 0, w: WAR_W, h: 32, kind: 'boundary', blocksProjectiles: true },
      { x: 0, y: WAR_H - 32, w: WAR_W, h: 32, kind: 'boundary', blocksProjectiles: true },
      { x: 0, y: 0, w: 32, h: WAR_H, kind: 'boundary', blocksProjectiles: true },
      { x: WAR_W - 32, y: 0, w: 32, h: WAR_H, kind: 'boundary', blocksProjectiles: true },

      // 3 Sealed Overlook Firing Ridge walls blocking direct straight lane entry into O2 Core!
      // Projectiles PASS OVER (blocksProjectiles: false) so players can fire from the ridge,
      // then take LEFT/RIGHT stairs down to Flank Corridors to descend into the Core!
      { x: CORE_CX - 110, y: CORE_CY + 240, w: 220, h: 28, kind: 'ridge', blocksProjectiles: false }, // South Lane Ridge
      { x: CORE_CX - 335, y: CORE_CY - 210, w: 28, h: 220, kind: 'ridge', blocksProjectiles: false }, // West Lane Ridge
      { x: CORE_CX + 307, y: CORE_CY - 210, w: 28, h: 220, kind: 'ridge', blocksProjectiles: false }, // East Lane Ridge

      // Choke gates (2 bastion pillars per lane) framing Main Lanes
      { x: 640, y: 1030, w: 48, h: 52, kind: 'gate', blocksProjectiles: true },
      { x: 912, y: 1030, w: 48, h: 52, kind: 'gate', blocksProjectiles: true },

      { x: 255, y: 380, w: 52, h: 48, kind: 'gate', blocksProjectiles: true },
      { x: 255, y: 635, w: 52, h: 48, kind: 'gate', blocksProjectiles: true },

      { x: 1293, y: 380, w: 52, h: 48, kind: 'gate', blocksProjectiles: true },
      { x: 1293, y: 635, w: 52, h: 48, kind: 'gate', blocksProjectiles: true },

      // Side cliff spurs enforcing left/right Flank Corridor bends around the ridges
      { x: 520, y: 840, w: 60, h: 32, kind: 'ridge', blocksProjectiles: false },
      { x: 1020, y: 840, w: 60, h: 32, kind: 'ridge', blocksProjectiles: false },
    ];

    this.ridgeLines = [
      { x1: CORE_CX - 110, y1: CORE_CY + 240, x2: CORE_CX + 110, y2: CORE_CY + 240, label: 'OVERLOOK FIRING RIDGE (TERSEGEL)' },
      { x1: CORE_CX - 307, y1: CORE_CY - 210, x2: CORE_CX - 307, y2: CORE_CY + 10, label: 'OVERLOOK BARAT' },
      { x1: CORE_CX + 307, y1: CORE_CY - 210, x2: CORE_CX + 307, y2: CORE_CY + 10, label: 'OVERLOOK TIMUR' },
    ];

    // 3 Main Lanes stopping at Overlook Firing Ridges + Left/Right Flank Corridors curving into O2 Core
    this.lanes = [
      // South Main Lane
      { points: [{ x: 690, y: 1228 }, { x: 910, y: 1228 }, { x: 910, y: 890 }, { x: 690, y: 890 }], kind: 'main' },
      // West Main Lane
      { points: [{ x: 32, y: 420 }, { x: 465, y: 420 }, { x: 465, y: 640 }, { x: 32, y: 640 }], kind: 'main' },
      // East Main Lane
      { points: [{ x: 1135, y: 420 }, { x: 1568, y: 420 }, { x: 1568, y: 640 }, { x: 1135, y: 640 }], kind: 'main' },
      // South-West & South-East Flank Corridors
      { points: [{ x: 580, y: 890 }, { x: 690, y: 890 }, { x: 690, y: 740 }, { x: 580, y: 740 }], kind: 'flank' },
      { points: [{ x: 910, y: 890 }, { x: 1020, y: 890 }, { x: 1020, y: 740 }, { x: 910, y: 740 }], kind: 'flank' },
      // West North & South Flank Corridors
      { points: [{ x: 465, y: 310 }, { x: 600, y: 310 }, { x: 600, y: 420 }, { x: 465, y: 420 }], kind: 'flank' },
      { points: [{ x: 465, y: 640 }, { x: 600, y: 640 }, { x: 600, y: 750 }, { x: 465, y: 750 }], kind: 'flank' },
      // East North & South Flank Corridors
      { points: [{ x: 1000, y: 310 }, { x: 1135, y: 310 }, { x: 1135, y: 420 }, { x: 1000, y: 420 }], kind: 'flank' },
      { points: [{ x: 1000, y: 640 }, { x: 1135, y: 640 }, { x: 1135, y: 750 }, { x: 1000, y: 750 }], kind: 'flank' },
      // North connector rim
      { points: [{ x: 600, y: 270 }, { x: 1000, y: 270 }, { x: 1000, y: 390 }, { x: 600, y: 390 }], kind: 'flank' },
    ];

    // Left-Right Stairs connecting Overlook ridges down into Flank Corridors
    this.stairs = [
      { x: 585, y: 810, w: 92, h: 72, label: 'Tangga Kiri', angle: -Math.PI / 2 },
      { x: 923, y: 810, w: 92, h: 72, label: 'Tangga Kanan', angle: -Math.PI / 2 },
      { x: 472, y: 326, w: 72, h: 82, label: 'Tangga Atas', angle: 0 },
      { x: 472, y: 650, w: 72, h: 82, label: 'Tangga Bawah', angle: 0 },
      { x: 1056, y: 326, w: 72, h: 82, label: 'Tangga Atas', angle: Math.PI },
      { x: 1056, y: 650, w: 72, h: 82, label: 'Tangga Bawah', angle: Math.PI },
    ];

    this.oreNodes = [];
    this.deadRespawns = [];
    this.enemies = [];
    this.loot = [];
    this.texts = [];
    this.clearProjectiles();

    // Player starts on the South Main Lane facing the Overlook Firing Ridge and O2 Core
    this.relayGatePos = { x: CORE_CX, y: 1150 };
    this.player.x = CORE_CX;
    this.player.y = 975;
    this.player.facing = -Math.PI / 2;

    // Allied NPC squad (2 firing from the Overlook Firing Ridge + 2 flanking)
    this.allies = [
      { id: 'ally_1', x: CORE_CX - 65, y: CORE_CY + 292, facing: -Math.PI / 2, fireCd: 0.7, homeX: CORE_CX - 65, homeY: CORE_CY + 292, isRanged: true },
      { id: 'ally_2', x: CORE_CX + 65, y: CORE_CY + 292, facing: -Math.PI / 2, fireCd: 1.0, homeX: CORE_CX + 65, homeY: CORE_CY + 292, isRanged: true },
      { id: 'ally_3', x: CORE_CX - 185, y: CORE_CY + 140, facing: -0.5, fireCd: 0.9, homeX: CORE_CX - 185, homeY: CORE_CY + 140, isRanged: false },
      { id: 'ally_4', x: CORE_CX + 185, y: CORE_CY - 125, facing: 2.3, fireCd: 1.2, homeX: CORE_CX + 185, homeY: CORE_CY - 125, isRanged: false },
    ];

    // Spawn the rival Apex Vanguard Titan inside the sunken O2 Core
    const titanDef = APEX_VANGUARDS[this.rivalFaction];
    const titanId = `titan_${titanDef.id}`;
    this.enemies.push({
      id: titanId,
      kind: 'titan',
      titanDef,
      name: titanDef.titan,
      lv: 50,
      x: CORE_CX,
      y: CORE_CY,
      vx: 0,
      vy: 0,
      facing: Math.PI / 2, // Facing South initially so Rear Vent is North, player sees telegraph clearly!
      radius: 52,
      hp: titanDef.hp,
      maxHp: titanDef.hp,
      shield: titanDef.shield,
      maxShield: titanDef.shield,
      atk: 460,
      speed: 38,
      homeX: CORE_CX,
      homeY: CORE_CY,
      state: 'idle',
      stateTimer: 1.4,
      attackCd: 2.8,
      hitFlash: 0,
      koTimer: 0,
      patrolAngle: 0,
      bobDist: 0,
      hasToken: false,
    });

    // Spawn 2 escort units guarding the Titan
    const escortName =
      titanDef.faction === 'FER' ? 'Bastion Drone' : titanDef.faction === 'RAU' ? 'Alpha Behemoth' : 'Choir Sentinel';
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      this.enemies.push({
        id: `escort_${i}`,
        kind: 'escort',
        name: escortName,
        lv: 48,
        x: CORE_CX + side * 135,
        y: CORE_CY + 30,
        vx: 0,
        vy: 0,
        facing: Math.PI / 2,
        radius: 22,
        hp: 42000,
        maxHp: 42000,
        shield: titanDef.faction === 'AETH' ? 12000 : 0,
        maxShield: titanDef.faction === 'AETH' ? 12000 : 0,
        atk: 210,
        speed: 98,
        homeX: CORE_CX + side * 135,
        homeY: CORE_CY + 30,
        state: 'idle',
        stateTimer: 0,
        attackCd: 1.9 + i * 0.5,
        hitFlash: 0,
        koTimer: 0,
        patrolAngle: i * Math.PI,
        bobDist: 0,
        hasToken: false,
      });
    }

    if (this.phase === 'playing') {
      // Pre-lock nothing until player hits Tab or clicks, or gently show Titan info
      this.player.targetId = null;
    }
  }

  private spawnMonster(def: MonsterDef, x: number, y: number): void {
    this.enemies.push({
      id: `mob_${this.uidCounter++}`,
      kind: 'monster',
      def,
      name: def.name,
      lv: def.lv,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: Math.PI,
      radius: def.radius,
      hp: def.hp,
      maxHp: def.hp,
      shield: 0,
      maxShield: 0,
      atk: def.atk,
      speed: def.speed,
      homeX: x,
      homeY: y,
      state: 'idle',
      stateTimer: Math.random() * 1.2,
      attackCd: 0.9 + Math.random() * 0.8,
      hitFlash: 0,
      koTimer: 0,
      patrolAngle: Math.random() * Math.PI * 2,
      bobDist: 0,
      hasToken: false,
    });
  }

  private clearProjectiles(): void {
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      this.projectiles[i].active = false;
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.canvas.parentElement ?? this.canvas);
  }

  private handleResize(): void {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(240, h);
    this.dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.lastDrawNeedsStatic = true;
  }

  private handleBlur = (): void => {
    this.keys.clear();
    this.virtualX = 0;
    this.virtualY = 0;
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.keys.clear();
      this.virtualX = 0;
      this.virtualY = 0;
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) {
      return;
    }
    const key = e.key.toLowerCase();

    if (this.phase === 'title') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.startGame('hunting');
      }
      return;
    }

    if (key === 'escape' || key === 'p') {
      if (this.hubOpen) {
        this.hubOpen = false;
        this.onOpenHubRequested();
        return;
      }
      e.preventDefault();
      this.togglePause();
      return;
    }

    if (key === 'm') {
      this.setMuted(!this.sound.muted);
      return;
    }

    if (this.phase !== 'playing' || this.hubOpen) return;

    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(key)) {
      e.preventDefault();
    }

    if (key === 'tab' && !e.repeat) {
      this.cycleTarget();
      return;
    }
    if (key === 'h' && !e.repeat) {
      this.onOpenHubRequested();
      return;
    }
    if (key === ' ' && !e.repeat) {
      this.triggerMobility();
      return;
    }
    if (key === '1' && !e.repeat) {
      this.triggerSkill(0);
      return;
    }
    if (key === '2' && !e.repeat) {
      this.triggerSkill(1);
      return;
    }
    if (key === '3' && !e.repeat) {
      this.triggerSkill(2);
      return;
    }
    if (key === '4' && !e.repeat) {
      this.triggerSkill(3);
      return;
    }

    this.keys.add(key);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  private screenToWorld(clientX: number, clientY: number): Vec2 {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: sx - this.viewW / 2 + this.camX,
      y: sy - this.viewH / 2 + this.camY,
    };
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.sound.unlock();
    if (this.phase !== 'playing' || this.hubOpen) return;
    const wp = this.screenToWorld(e.clientX, e.clientY);

    // Check enemies (closest click within generous radius)
    let picked: string | null = null;
    let bestDist = Infinity;
    for (const en of this.enemies) {
      if (en.state === 'ko') continue;
      const d = Math.hypot(wp.x - en.x, wp.y - en.y);
      if (d <= en.radius + 26 && d < bestDist) {
        bestDist = d;
        picked = en.id;
      }
    }

    // Check ore nodes
    if (!picked) {
      for (const node of this.oreNodes) {
        if (node.respawnAt > 0) continue;
        const d = Math.hypot(wp.x - node.x, wp.y - node.y);
        if (d <= node.radius + 24 && d < bestDist) {
          bestDist = d;
          picked = node.id;
        }
      }
    }

    // Check Relay Gate shortcut click
    if (!picked && this.mode === 'hunting' && Math.hypot(wp.x - this.relayGatePos.x, wp.y - this.relayGatePos.y) <= 52) {
      this.onOpenHubRequested();
      return;
    }

    if (picked) {
      this.player.targetId = picked;
      this.player.autoAttackActive = true;
      this.sound.targetLock();
      this.pushSnapshot(true);
    }
  };

  public cycleTarget(): void {
    const candidates: { id: string; dist: number }[] = [];
    for (const en of this.enemies) {
      if (en.state === 'ko') continue;
      candidates.push({ id: en.id, dist: Math.hypot(en.x - this.player.x, en.y - this.player.y) });
    }
    for (const node of this.oreNodes) {
      if (node.respawnAt > 0) continue;
      candidates.push({ id: node.id, dist: Math.hypot(node.x - this.player.x, node.y - this.player.y) });
    }
    if (candidates.length === 0) {
      this.player.targetId = null;
      return;
    }
    candidates.sort((a, b) => a.dist - b.dist);
    const currentIdx = candidates.findIndex((c) => c.id === this.player.targetId);
    const nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % candidates.length;
    this.player.targetId = candidates[nextIdx].id;
    this.sound.targetLock();
    this.pushSnapshot(true);
  }

  private getTargetEntity(): { x: number; y: number; radius: number; id: string; enemy?: EnemyEntity; ore?: OreNode } | null {
    if (!this.player.targetId) return null;
    const en = this.enemies.find((e) => e.id === this.player.targetId && e.state !== 'ko');
    if (en) return { x: en.x, y: en.y, radius: en.radius, id: en.id, enemy: en };
    const ore = this.oreNodes.find((n) => n.id === this.player.targetId && n.respawnAt === 0);
    if (ore) return { x: ore.x, y: ore.y, radius: ore.radius, id: ore.id, ore };
    return null;
  }

  public triggerMobility(): void {
    if (this.phase !== 'playing' || this.hubOpen) return;
    if (this.player.mobilityCooldown > 0 || this.player.stunTimer > 0 || this.player.overheated) {
      if (this.player.overheated) this.showToast('Overheat! Tunggu pendinginan Jet Thruster.');
      return;
    }

    let dx = this.virtualX;
    let dy = this.virtualY;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

    if (Math.hypot(dx, dy) < 0.1) {
      dx = Math.cos(this.player.facing);
      dy = Math.sin(this.player.facing);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    this.player.mobilityDirX = dx;
    this.player.mobilityDirY = dy;
    this.player.facing = Math.atan2(dy, dx);
    this.player.mobilityCooldown = this.player.mobilityMaxCooldown;
    this.player.scaleX = 1.24;
    this.player.scaleY = 0.8;

    const pal = FACTIONS[this.faction].palette;

    if (this.faction === 'FER') {
      // Jet Thruster: straight burst hover 2.0m + Heat Gauge (+28)
      this.player.mobilityTimer = 0.34;
      this.player.hoverMeters = CANONICAL_RULES.maxHoverMeters;
      const next = stepHeatGauge(this.player.heat, 28);
      this.player.heat = next.heat;
      if (next.overheated) {
        this.player.overheated = true;
        this.player.overheatTimer = CANONICAL_RULES.heatOverheatStunSec;
        this.sound.overheat();
        this.spawnText(this.player.x, this.player.y - 36, 'OVERHEAT! 3s', '#f97316', 16);
      } else if (next.bonusActive) {
        this.spawnText(this.player.x, this.player.y - 34, 'HOT ZONE +25% ATK', '#fbbf24', 13);
      }
      this.sound.mobility('jet');
      this.spawnBurst(this.player.x, this.player.y, pal.primary, 10, 140);
    } else if (this.faction === 'RAU') {
      // Feral Stride: instant ground sprint +1 Momentum stack
      this.player.mobilityTimer = 0.28;
      this.player.hoverMeters = 0;
      this.player.momentum = stepMomentumStack(this.player.momentum, 1, false);
      this.sound.mobility('stride');
      this.spawnBurst(this.player.x, this.player.y, '#facc15', 9, 120);
      this.spawnText(this.player.x, this.player.y - 34, `MOMENTUM ${this.player.momentum}/5`, '#facc15', 13);
    } else {
      // Astral Wings: low glide hover 2.0m
      this.player.mobilityTimer = 0.42;
      this.player.hoverMeters = CANONICAL_RULES.maxHoverMeters;
      this.sound.mobility('wings');
      this.spawnBurst(this.player.x, this.player.y, '#a78bfa', 12, 110);
    }

    this.pushSnapshot(true);
  }

  public triggerSkill(slot: 0 | 1 | 2 | 3): void {
    if (this.phase !== 'playing' || this.hubOpen) return;
    if (this.player.stunTimer > 0) return;

    if (slot === 0) {
      this.player.autoAttackActive = true;
    }

    if (this.player.skillCooldowns[slot] > 0) return;

    let target = this.getTargetEntity();
    if (!target) {
      this.cycleTarget();
      target = this.getTargetEntity();
    }
    if (!target) {
      this.showToast('Tidak ada target dalam area.');
      return;
    }

    const dist = Math.hypot(target.x - this.player.x, target.y - this.player.y);
    const effectiveRange = this.mode === 'monolith' && slot > 0 ? Math.max(this.job.attackRange, 360) : this.job.attackRange + (slot === 0 ? 15 : 85);

    if (dist > effectiveRange + target.radius + 45) {
      this.showToast('Target terlalu jauh — mendekat dulu!');
      return;
    }

    this.player.facing = Math.atan2(target.y - this.player.y, target.x - this.player.x);
    this.player.skillCooldowns[slot] = this.player.skillMaxCooldowns[slot];
    this.player.attackSwingTimer = 0.16;
    this.player.scaleX = 1.15;
    this.player.scaleY = 0.88;

    const baseAtk = computeEffectiveAtk(this.job, this.inventory);
    // Heat bonus, Momentum crit, Resonance light/curse
    let dmgMult = slot === 0 ? 1.0 : slot === 1 ? 1.85 : slot === 2 ? 1.5 : 3.2;
    let isCrit = Math.random() < 0.14;

    if (this.faction === 'FER') {
      if (slot === 2) {
        // Vent Purge / heat release synergy
        this.player.heat = Math.max(0, this.player.heat - 42);
        this.player.overheated = false;
        this.player.overheatTimer = 0;
        this.spawnText(this.player.x, this.player.y - 38, 'VENT -42 HEAT', '#fb923c', 13);
      } else {
        const next = stepHeatGauge(this.player.heat, slot === 0 ? 4 : slot === 1 ? 12 : 18);
        this.player.heat = next.heat;
        if (next.overheated) {
          this.player.overheated = true;
          this.player.overheatTimer = CANONICAL_RULES.heatOverheatStunSec;
          this.sound.overheat();
          this.spawnText(this.player.x, this.player.y - 38, 'OVERHEAT! 3s', '#f97316', 16);
        }
      }
      if (this.player.heat >= CANONICAL_RULES.heatBonusThreshold) dmgMult *= 1.25;
    } else if (this.faction === 'RAU') {
      const critChance = 0.14 + this.player.momentum * CANONICAL_RULES.momentumCritPerStack;
      isCrit = Math.random() < critChance;
      if (slot === 1 || slot === 2) {
        this.player.momentum = stepMomentumStack(this.player.momentum, 1, false);
      }
    } else {
      const echo = stepResonanceEcho(this.player.resonance, this.player.resonancePolarity);
      this.player.resonance = echo.echo;
      if (echo.triggered) {
        if (this.player.resonancePolarity === 'light') {
          const heal = Math.round(this.player.maxHp * 0.12);
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
          this.spawnText(this.player.x, this.player.y - 38, `LIGHT +${heal} HP`, '#e9d5ff', 13);
          isCrit = true;
        } else {
          dmgMult *= 1.45;
          this.spawnText(this.player.x, this.player.y - 38, 'CURSE ECHO ×1.45', '#c084fc', 13);
        }
        this.player.resonance = 0;
      }
      this.player.resonancePolarity = echo.nextPolarity;
    }

    // Slot 2 defensive/heal perk
    if (slot === 2) {
      this.player.shieldBuffTimer = 3.0;
      const smallHeal = Math.round(this.player.maxHp * 0.08);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + smallHeal);
    }

    // In Monolith War, apply allied siege battalion multiplier so the 3.2M-4.5M Titan feels crisp & tests the 2.5% damage cap!
    const siegeFactor = this.mode === 'monolith' && target.enemy?.kind === 'titan' ? 38 : this.mode === 'monolith' ? 6.5 : 1.0;
    const critMult = isCrit ? 1.5 : 1.0;
    const finalRaw = Math.round(baseAtk * dmgMult * critMult * siegeFactor);

    const pal = FACTIONS[this.faction].palette;
    if (slot === 0) this.sound.attack();
    else this.sound.skill((slot + 1) as 2 | 3 | 4);

    if (target.ore) {
      this.damageOreNode(target.ore, Math.round(baseAtk * (slot === 0 ? 0.55 : 1.0)));
      return;
    }

    this.fireProjectile(
      this.player.x,
      this.player.y,
      target.x,
      target.y,
      target.id,
      finalRaw,
      true,
      false,
      slot === 3 ? pal.primaryStrong : pal.primary,
      slot === 3 ? 11 : slot === 0 ? 5 : 8,
      slot === 1 ? 85 : slot === 3 ? 110 : 0,
      slot > 0,
      isCrit,
      false,
      false
    );

    // Extra micro-pulse visual on Ultimate
    if (slot === 3) {
      this.spawnRing(this.player.x, this.player.y, pal.primary, 42);
      this.trauma = Math.min(1, this.trauma + 0.25);
    }

    this.pushSnapshot(true);
  }

  private fireProjectile(
    sx: number,
    sy: number,
    tx: number,
    ty: number,
    targetId: string | null,
    dmg: number,
    fromPlayer: boolean,
    fromAlly: boolean,
    color: string,
    radius: number,
    splashRadius: number,
    isSkill: boolean,
    isWeakBonus: boolean,
    causesStun: boolean,
    isAntiAir: boolean
  ): void {
    const p = this.projectiles[this.projectileCursor];
    this.projectileCursor = (this.projectileCursor + 1) % MAX_PROJECTILES;
    const angle = Math.atan2(ty - sy, tx - sx);
    const speed = fromPlayer ? 640 : fromAlly ? 580 : 340;
    p.active = true;
    p.fromPlayer = fromPlayer;
    p.fromAlly = fromAlly;
    p.x = sx;
    p.y = sy;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    p.radius = radius;
    p.color = color;
    p.dmg = dmg;
    p.life = fromPlayer || fromAlly ? 1.1 : 1.7;
    p.targetId = targetId;
    p.splashRadius = splashRadius;
    p.isSkill = isSkill;
    p.isWeakBonus = isWeakBonus;
    p.causesStun = causesStun;
    p.isAntiAir = isAntiAir;
  }

  private damageOreNode(node: OreNode, dmg: number): void {
    node.hp -= Math.max(120, dmg);
    node.hitFlash = 0.08;
    this.sound.hit(false, false);
    this.spawnBurst(node.x, node.y, node.tier === 2 ? '#38bdf8' : '#f59e0b', 6, 95);
    this.spawnText(node.x, node.y - 24, `-${Math.max(120, dmg)}`, '#fde68a', 13);
    if (node.hp <= 0) {
      node.respawnAt = 16;
      const t1 = node.tier === 1 ? 14 : 8;
      const t2 = node.tier === 2 ? 6 : 0;
      this.spawnLoot(node.x, node.y, 'ore_t1', t1);
      if (t2 > 0) this.spawnLoot(node.x, node.y, 'ore_t2', t2);
      this.spawnLoot(node.x, node.y, 'coin', node.tier === 2 ? 420 : 180);
      if (this.player.targetId === node.id) this.player.targetId = null;
      this.spawnRing(node.x, node.y, node.tier === 2 ? '#38bdf8' : '#f59e0b', 46);
      this.sound.kill();
    }
  }

  private applyDamageToEnemy(en: EnemyEntity, rawDmg: number, fromPlayer: boolean, isCrit: boolean, splash = false): void {
    if (en.state === 'ko') return;

    let dmg = rawDmg;
    let weakHit = false;
    let capped = false;

    if (en.kind === 'titan' && en.titanDef) {
      const attackerX = fromPlayer ? this.player.x : en.x - 10;
      const attackerY = fromPlayer ? this.player.y : en.y + 100;
      weakHit = fromPlayer
        ? isWeakPointAngle(attackerX, attackerY, en.x, en.y, en.facing, en.titanDef.weakPointZone)
        : false;
      const capRes = applyTitanDamageCap(rawDmg, en.maxHp, weakHit, en.titanDef.damageCapPctPerHit);
      dmg = capRes.finalDamage;
      capped = capRes.capped;
      if (fromPlayer) {
        this.warDamageDealt += dmg;
        if (weakHit) this.warWeakHits += 1;
        if (capped) this.warCappedHits += 1;
      }
    } else if (isCrit) {
      dmg = Math.round(rawDmg);
    }

    // Shield absorbs first
    if (en.shield > 0) {
      const absorbed = Math.min(en.shield, dmg);
      en.shield -= absorbed;
      const spill = dmg - absorbed;
      if (spill > 0) en.hp = Math.max(0, en.hp - spill);
    } else {
      en.hp = Math.max(0, en.hp - dmg);
    }

    en.hitFlash = 0.08;
    if (fromPlayer && !splash) {
      this.sound.hit(isCrit || weakHit, capped);
      if (capped || weakHit) {
        this.hitstop = capped ? 0.045 : 0.025;
        this.trauma = Math.min(1, this.trauma + (capped ? 0.35 : 0.16));
      }
    }

    // Floating combat numbers
    if (fromPlayer || en.kind === 'titan') {
      const label = capped
        ? `-${dmg.toLocaleString('id-ID')} CAP 2.5%`
        : weakHit
          ? `-${dmg.toLocaleString('id-ID')} LEMAH!`
          : isCrit
            ? `-${dmg.toLocaleString('id-ID')}!`
            : `-${dmg.toLocaleString('id-ID')}`;
      const col = capped ? '#fbbf24' : weakHit ? '#fde047' : en.shield > 0 ? '#93c5fd' : fromPlayer ? '#f8fafc' : '#94a3b8';
      const sz = capped ? 17 : weakHit ? 15 : fromPlayer ? 13 : 10;
      if (fromPlayer || Math.random() < 0.35) {
        this.spawnText(en.x + (Math.random() - 0.5) * en.radius, en.y - en.radius - 6, label, col, sz);
      }
    }

    this.spawnBurst(en.x, en.y, capped ? '#fbbf24' : weakHit ? '#fde047' : FACTIONS[this.faction].palette.primary, capped ? 14 : 6, capped ? 170 : 100);

    if (en.hp <= 0) {
      en.state = 'ko';
      en.koTimer = en.kind === 'titan' ? 0.8 : 0.35;
      en.hasToken = false;
      this.hitstop = en.kind === 'titan' ? 0.09 : 0.045;
      this.trauma = Math.min(1, this.trauma + (en.kind === 'titan' ? 0.8 : 0.25));
      this.spawnRing(en.x, en.y, en.kind === 'titan' ? '#fbbf24' : '#f97316', en.radius * 2.2);
      this.spawnBurst(en.x, en.y, '#fbbf24', en.kind === 'titan' ? 36 : 16, 200);

      if (this.player.targetId === en.id) {
        this.player.targetId = null;
      }

      if (en.kind === 'monster' && en.def) {
        this.sound.kill();
        const coin = Math.round(en.def.coinMin + Math.random() * (en.def.coinMax - en.def.coinMin));
        this.spawnLoot(en.x - 10, en.y, 'coin', coin);
        if (en.def.t1Drop > 0) this.spawnLoot(en.x + 12, en.y - 6, 'ore_t1', en.def.t1Drop);
        if (en.def.t2Drop > 0) this.spawnLoot(en.x + 4, en.y + 12, 'ore_t2', en.def.t2Drop);
        this.inventory.kills += 1;
        this.onInventoryChange({ ...this.inventory });
        this.deadRespawns.push({ def: en.def, homeX: en.homeX, homeY: en.homeY, at: 6.5 });
      } else if (en.kind === 'escort') {
        this.sound.kill();
        this.spawnLoot(en.x, en.y, 'coin', 950);
        this.spawnLoot(en.x + 14, en.y, 'ore_t2', 8);
      } else if (en.kind === 'titan') {
        this.sound.victory();
        this.inventory.o2Coin += 12000;
        this.inventory.oreT1 += 80;
        this.inventory.oreT2 += 24;
        this.inventory.compressedPlates += 2;
        this.inventory.titansDefeated += 1;
        this.inventory.o2Energy += 500;
        if (this.inventory.bestWarTimeSec === null || this.warElapsedSec < this.inventory.bestWarTimeSec) {
          this.inventory.bestWarTimeSec = Math.round(this.warElapsedSec * 10) / 10;
        }
        this.onInventoryChange({ ...this.inventory });
        this.phase = 'victory';
        document.body.dataset.state = 'gameover';
        this.pushSnapshot(true);
      }
    }
  }

  private damagePlayer(dmg: number, causesStun: boolean, isAntiAir: boolean): void {
    if (this.phase !== 'playing' || this.player.invuln > 0) return;

    // RAU Momentum evasion check
    if (this.faction === 'RAU' && this.player.momentum > 0) {
      const evadeChance = this.player.momentum * CANONICAL_RULES.momentumEvasionPerStack;
      if (Math.random() < evadeChance) {
        this.spawnText(this.player.x, this.player.y - 30, 'HINDAR!', '#facc15', 14);
        return;
      }
    }

    const defMitigation = Math.max(0.35, 1 - this.job.baseDef / 1500);
    const buffMit = this.player.shieldBuffTimer > 0 ? 0.55 : 1.0;
    const finalDmg = Math.max(12, Math.round(dmg * defMitigation * buffMit));

    this.player.hp = Math.max(0, this.player.hp - finalDmg);
    this.player.hitFlash = 0.14;
    this.player.invuln = 0.25;
    this.warDamageTaken += finalDmg;
    this.sound.playerHurt();
    this.trauma = Math.min(1, this.trauma + 0.22);
    this.spawnText(this.player.x, this.player.y - 26, `-${finalDmg}`, '#f87171', 14);

    if (causesStun && this.player.drWindowTimer <= 0) {
      this.player.stunTimer = 0.7;
      this.player.drWindowTimer = CANONICAL_RULES.ccDrWindowSec;
      if (this.faction === 'RAU') {
        this.player.momentum = stepMomentumStack(this.player.momentum, 0, true);
        this.spawnText(this.player.x, this.player.y - 46, 'MOMENTUM RESET!', '#fb923c', 13);
      }
    }

    if (isAntiAir && this.faction === 'AETH' && this.player.hoverMeters > 0.2) {
      this.player.hoverMeters = 0;
      this.player.stunTimer = Math.max(this.player.stunTimer, 0.65);
      this.spawnText(this.player.x, this.player.y - 46, 'CRASH STAGGER!', '#c084fc', 13);
    }

    if (this.player.hp <= 0 && this.defeatDelay <= 0) {
      this.defeatDelay = 0.45;
      this.hitstop = 0.06;
    }
  }

  private spawnLoot(x: number, y: number, kind: 'coin' | 'ore_t1' | 'ore_t2', amount: number): void {
    const angle = Math.random() * Math.PI * 2;
    this.loot.push({
      id: `loot_${this.uidCounter++}`,
      kind,
      amount,
      x,
      y,
      vx: Math.cos(angle) * 65,
      vy: Math.sin(angle) * 65,
      life: 24,
      bob: Math.random() * 6.28,
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const pt = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(ang) * spd;
      pt.vy = Math.sin(ang) * spd;
      pt.size = 2.5 + Math.random() * 3.5;
      pt.color = color;
      pt.life = 0.22 + Math.random() * 0.25;
      pt.maxLife = pt.life;
      pt.ring = false;
    }
  }

  private spawnRing(x: number, y: number, color: string, radius: number): void {
    const pt = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
    pt.active = true;
    pt.x = x;
    pt.y = y;
    pt.vx = 0;
    pt.vy = 0;
    pt.size = radius;
    pt.color = color;
    pt.life = 0.3;
    pt.maxLife = 0.3;
    pt.ring = true;
  }

  private spawnText(x: number, y: number, text: string, color: string, size: number): void {
    if (this.texts.length > 26) this.texts.shift();
    this.texts.push({ x, y, vy: -46, text, color, size, life: 0.75, maxLife: 0.75 });
  }

  private showToast(msg: string): void {
    this.toastText = msg;
    this.toastTimer = 2.8;
  }

  private resolveCircleWalls(x: number, y: number, radius: number): Vec2 {
    let nx = x;
    let ny = y;
    for (const w of this.walls) {
      const cx = Math.max(w.x, Math.min(nx, w.x + w.w));
      const cy = Math.max(w.y, Math.min(ny, w.y + w.h));
      const dx = nx - cx;
      const dy = ny - cy;
      const d = Math.hypot(dx, dy);
      if (d < radius) {
        if (d > 0.0001) {
          const push = radius - d;
          nx += (dx / d) * push;
          ny += (dy / d) * push;
        } else {
          // Inside rect: push out along nearest axis
          const left = Math.abs(nx - w.x);
          const right = Math.abs(w.x + w.w - nx);
          const top = Math.abs(ny - w.y);
          const bottom = Math.abs(w.y + w.h - ny);
          const minSide = Math.min(left, right, top, bottom);
          if (minSide === left) nx = w.x - radius;
          else if (minSide === right) nx = w.x + w.w + radius;
          else if (minSide === top) ny = w.y - radius;
          else ny = w.y + w.h + radius;
        }
      }
    }
    return { x: nx, y: ny };
  }

  private startLoop(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      this.update(dt);

      const frozenModal = this.hubOpen || this.phase === 'paused';
      if (!frozenModal || this.lastDrawNeedsStatic) {
        this.render();
        this.lastDrawNeedsStatic = false;
      }

      this.minimapAccum += dt;
      if (!frozenModal && this.minimapAccum >= 0.1) {
        this.minimapAccum = 0;
        this.renderMinimap();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    this.elapsed += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = null;
    }

    // Update particles & floating texts even during hitstop for crisp juice
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= 0.94;
      if (t.life <= 0) this.texts.splice(i, 1);
    }

    if (this.phase === 'title') {
      // Gentle cinematic camera tour keeping Titan & O2 Core cleanly visible between emblem and faction cards
      this.camX = CORE_CX + Math.cos(this.elapsed * 0.22) * 110;
      this.camY = CORE_CY + 130 + Math.sin(this.elapsed * 0.16) * 45;
      const titan = this.enemies.find((e) => e.kind === 'titan');
      if (titan) titan.facing = Math.PI / 2 + Math.sin(this.elapsed * 0.45) * 0.55;
      return;
    }

    if (this.phase === 'paused' || this.phase === 'victory' || this.phase === 'defeat') {
      return;
    }

    if (this.hubOpen) {
      return;
    }

    if (this.defeatDelay > 0) {
      this.defeatDelay -= dt;
      if (this.defeatDelay <= 0) {
        this.phase = 'defeat';
        document.body.dataset.state = 'gameover';
        this.pushSnapshot(true);
      }
      return;
    }

    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }

    if (this.mode === 'monolith') {
      this.warElapsedSec += dt;
    }

    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updateAllies(dt);
    this.updateProjectiles(dt);
    this.updateLootAndNodes(dt);

    // Respawn hunting mobs
    for (let i = this.deadRespawns.length - 1; i >= 0; i--) {
      this.deadRespawns[i].at -= dt;
      if (this.deadRespawns[i].at <= 0) {
        const entry = this.deadRespawns.splice(i, 1)[0];
        this.spawnMonster(entry.def, entry.homeX, entry.homeY);
      }
    }

    // Smooth camera tracking
    const lookTarget = this.getTargetEntity();
    let desiredX = this.player.x;
    let desiredY = this.player.y;
    if (lookTarget && this.mode === 'monolith' && lookTarget.enemy?.kind === 'titan') {
      desiredX = this.player.x * 0.72 + lookTarget.x * 0.28;
      desiredY = this.player.y * 0.72 + lookTarget.y * 0.28;
    }
    const worldW = this.mode === 'hunting' ? HUNT_W : WAR_W;
    const worldH = this.mode === 'hunting' ? HUNT_H : WAR_H;
    const halfW = this.viewW / 2;
    const halfH = this.viewH / 2;
    if (worldW > this.viewW) desiredX = Math.max(halfW, Math.min(worldW - halfW, desiredX));
    else desiredX = worldW / 2;
    if (worldH > this.viewH) desiredY = Math.max(halfH, Math.min(worldH - halfH, desiredY));
    else desiredY = worldH / 2;

    const damp = 1 - Math.exp(-8.5 * dt);
    this.camX += (desiredX - this.camX) * damp;
    this.camY += (desiredY - this.camY) * damp;

    this.snapshotAccum += dt;
    if (this.snapshotAccum >= 0.085) {
      this.snapshotAccum = 0;
      this.pushSnapshot(false);
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.stunTimer = Math.max(0, p.stunTimer - dt);
    p.drWindowTimer = Math.max(0, p.drWindowTimer - dt);
    p.shieldBuffTimer = Math.max(0, p.shieldBuffTimer - dt);
    p.attackSwingTimer = Math.max(0, p.attackSwingTimer - dt);
    p.mobilityCooldown = Math.max(0, p.mobilityCooldown - dt);
    p.ghostHp += (p.hp - p.ghostHp) * Math.min(1, dt * 4.5);

    for (let i = 0; i < 4; i++) {
      p.skillCooldowns[i] = Math.max(0, p.skillCooldowns[i] - dt);
    }

    // Gentle HP regen inside Hunting Safe Zone near Relay Gate
    if (this.mode === 'hunting' && Math.hypot(p.x - this.relayGatePos.x, p.y - this.relayGatePos.y) < 150) {
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.14 * dt);
    }

    // Heat cooling & overheat recovery (FER)
    if (this.faction === 'FER') {
      if (p.overheated) {
        p.overheatTimer -= dt;
        p.heat = Math.max(0, p.heat - 34 * dt);
        if (p.overheatTimer <= 0) {
          p.overheated = false;
          p.heat = 0;
          this.spawnText(p.x, p.y - 34, 'REAKTOR DINGIN', '#93c5fd', 12);
        }
      } else {
        p.heat = Math.max(0, p.heat - 11 * dt);
      }
    }

    // Squash/stretch spring settle
    p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 12);
    p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 12);

    // Movement
    let ix = this.virtualX;
    let iy = this.virtualY;
    if (this.keys.has('w') || this.keys.has('arrowup')) iy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) iy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) ix -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) ix += 1;

    if (p.mobilityTimer > 0) {
      p.mobilityTimer -= dt;
      const dashSpd = this.faction === 'FER' ? 540 : this.faction === 'RAU' ? 580 : 470;
      p.vx = p.mobilityDirX * dashSpd;
      p.vy = p.mobilityDirY * dashSpd;
      if (Math.random() < 0.65) {
        const col = FACTIONS[this.faction].palette.primary;
        this.spawnBurst(p.x - p.mobilityDirX * 14, p.y - p.mobilityDirY * 14, col, 1, 35);
      }
    } else if (p.stunTimer > 0 || p.overheated) {
      p.vx *= 0.8;
      p.vy *= 0.8;
      p.hoverMeters = Math.max(0, p.hoverMeters - dt * 5);
    } else {
      const len = Math.hypot(ix, iy);
      if (len > 0.08) {
        const nx = ix / Math.max(1, len);
        const ny = iy / Math.max(1, len);
        p.vx = nx * this.job.moveSpeed;
        p.vy = ny * this.job.moveSpeed;
        p.facing = Math.atan2(ny, nx);
      } else {
        p.vx *= 0.72;
        p.vy *= 0.72;
      }
      p.hoverMeters = Math.max(0, p.hoverMeters - dt * 4.5);
    }

    const resolved = this.resolveCircleWalls(p.x + p.vx * dt, p.y + p.vy * dt, p.radius);
    p.bobDist += Math.hypot(resolved.x - p.x, resolved.y - p.y);
    p.x = resolved.x;
    p.y = resolved.y;

    // Auto-attack cadence while target locked
    if (p.autoAttackActive && p.targetId && p.skillCooldowns[0] <= 0 && p.stunTimer <= 0) {
      const target = this.getTargetEntity();
      if (target) {
        const d = Math.hypot(target.x - p.x, target.y - p.y);
        if (d <= this.job.attackRange + target.radius + 32) {
          this.triggerSkill(0);
        }
      } else {
        p.autoAttackActive = false;
      }
    }
  }

  private updateEnemies(dt: number): void {
    let activeTokens = 0;
    for (const en of this.enemies) {
      if (en.hasToken && en.state !== 'ko') activeTokens++;
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      en.hitFlash = Math.max(0, en.hitFlash - dt);

      if (en.state === 'ko') {
        en.koTimer -= dt;
        if (en.koTimer <= 0) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      const dx = this.player.x - en.x;
      const dy = this.player.y - en.y;
      const dist = Math.hypot(dx, dy);

      // Update telegraph if active
      if (en.attackTelegraph) {
        en.attackTelegraph.progress += dt;
        if (en.attackTelegraph.progress >= en.attackTelegraph.duration) {
          const tg = en.attackTelegraph;
          en.attackTelegraph = undefined;
          en.state = 'recover';
          en.stateTimer = 0.5;
          en.hasToken = false;
          activeTokens = Math.max(0, activeTokens - 1);

          if (tg.type === 'circle' || tg.type === 'ring') {
            this.spawnRing(tg.x, tg.y, '#ef4444', tg.radius);
            this.spawnBurst(tg.x, tg.y, '#f97316', 10, 120);
            if (Math.hypot(this.player.x - tg.x, this.player.y - tg.y) <= tg.radius + this.player.radius * 0.5) {
              this.damagePlayer(tg.dmg, tg.causesStun, en.kind === 'titan');
            }
          } else if (tg.type === 'line') {
            const ang = Math.atan2(tg.ty - tg.y, tg.tx - tg.x);
            this.fireProjectile(en.x, en.y, en.x + Math.cos(ang) * 320, en.y + Math.sin(ang) * 320, null, tg.dmg, false, false, '#fb7185', 8, 0, false, false, tg.causesStun, true);
          }
        }
        continue;
      }

      en.attackCd = Math.max(0, en.attackCd - dt);
      if (en.state === 'recover') {
        en.stateTimer -= dt;
        if (en.stateTimer <= 0) en.state = 'idle';
        continue;
      }

      // Titan behavior: slow rotation inside O2 Core so weak-point positioning is engaging & fair!
      if (en.kind === 'titan') {
        const targetAng = Math.atan2(dy, dx);
        let diff = targetAng - en.facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        en.facing += Math.max(-0.55 * dt, Math.min(0.55 * dt, diff)); // slow turn lets player flank to rear!

        // Gentle orbit inside O2 Core
        en.patrolAngle += dt * 0.25;
        const goalX = CORE_CX + Math.cos(en.patrolAngle) * 44;
        const goalY = CORE_CY + Math.sin(en.patrolAngle) * 34;
        en.x += (goalX - en.x) * Math.min(1, dt * 1.4);
        en.y += (goalY - en.y) * Math.min(1, dt * 1.4);

        if (en.attackCd <= 0 && dist < 440) {
          en.attackCd = isAntiLastHitZone(en.hp, en.maxHp, 40) ? 2.6 : 3.4;
          en.state = 'windup';
          const useShockwave = dist < 210 || Math.random() < 0.5;
          if (useShockwave) {
            en.attackTelegraph = {
              type: 'ring',
              x: en.x,
              y: en.y,
              tx: en.x,
              ty: en.y,
              radius: 175,
              width: 0,
              progress: 0,
              duration: 0.95,
              dmg: en.atk * 1.35,
              causesStun: true,
            };
          } else {
            en.attackTelegraph = {
              type: 'line',
              x: en.x,
              y: en.y,
              tx: this.player.x,
              ty: this.player.y,
              radius: 0,
              width: 14,
              progress: 0,
              duration: 0.72,
              dmg: en.atk * 0.95,
              causesStun: false,
            };
          }
        }
        continue;
      }

      // Hunting Monsters & Escorts — 3 genuine movement archetypes!
      const aggroDist = en.kind === 'escort' ? 280 : en.def?.tier === 3 ? 250 : 225;
      const inSafeZone = this.mode === 'hunting' && this.player.x < 425;
      if (dist > aggroDist || inSafeZone) {
        // Gentle idle patrol around home
        en.patrolAngle += dt * 0.65;
        const px = en.homeX + Math.cos(en.patrolAngle) * 32;
        const py = en.homeY + Math.sin(en.patrolAngle) * 24;
        en.x += (px - en.x) * dt * 0.8;
        en.y += (py - en.y) * dt * 0.8;
        en.hasToken = false;
        continue;
      }

      en.facing = Math.atan2(dy, dx);
      const archetype = en.def?.archetype ?? (en.kind === 'escort' ? 'kiter' : 'swarmer');

      let moveX = 0;
      let moveY = 0;
      const nx = dist > 1 ? dx / dist : 1;
      const ny = dist > 1 ? dy / dist : 0;

      if (archetype === 'swarmer') {
        // Chaser with subtle side weave
        const weave = Math.sin(this.elapsed * 3.5 + en.patrolAngle) * 0.35;
        moveX = (nx - ny * weave) * en.speed;
        moveY = (ny + nx * weave) * en.speed;
      } else if (archetype === 'kiter') {
        // Keeps optimal mid-range band
        if (dist < 135) {
          moveX = -nx * en.speed * 0.85;
          moveY = -ny * en.speed * 0.85;
        } else if (dist > 220) {
          moveX = nx * en.speed * 0.85;
          moveY = ny * en.speed * 0.85;
        } else {
          moveX = -ny * en.speed * 0.65;
          moveY = nx * en.speed * 0.65;
        }
      } else {
        // Brute Charger closes steadily until telegraph ring/lunge
        if (dist > 110) {
          moveX = nx * en.speed * 0.92;
          moveY = ny * en.speed * 0.92;
        }
      }

      const moved = this.resolveCircleWalls(en.x + moveX * dt, en.y + moveY * dt, en.radius);
      en.bobDist += Math.hypot(moved.x - en.x, moved.y - en.y);
      en.x = moved.x;
      en.y = moved.y;

      // Acquire attack token for fair crowd combat
      if (en.attackCd <= 0 && !en.hasToken && activeTokens < MAX_ATTACK_TOKENS) {
        const range = en.def?.attackRange ?? 210;
        if (dist <= range + 12) {
          en.hasToken = true;
          activeTokens++;
          en.attackCd = en.def?.attackCd ?? 2.2;
          en.state = 'windup';

          if (archetype === 'kiter') {
            en.attackTelegraph = {
              type: 'line',
              x: en.x,
              y: en.y,
              tx: this.player.x,
              ty: this.player.y,
              radius: 0,
              width: 8,
              progress: 0,
              duration: 0.48,
              dmg: en.atk,
              causesStun: false,
            };
          } else if (archetype === 'charger') {
            en.attackTelegraph = {
              type: 'circle',
              x: this.player.x,
              y: this.player.y,
              tx: this.player.x,
              ty: this.player.y,
              radius: 68,
              width: 0,
              progress: 0,
              duration: 0.68,
              dmg: en.atk * 1.2,
              causesStun: true,
            };
          } else {
            en.attackTelegraph = {
              type: 'circle',
              x: this.player.x,
              y: this.player.y,
              tx: this.player.x,
              ty: this.player.y,
              radius: 36,
              width: 0,
              progress: 0,
              duration: 0.34,
              dmg: en.atk,
              causesStun: false,
            };
          }
        }
      }
    }
  }

  private updateAllies(dt: number): void {
    if (this.mode !== 'monolith') return;
    const titan = this.enemies.find((e) => e.kind === 'titan' && e.state !== 'ko');
    if (!titan) return;

    for (const ally of this.allies) {
      ally.facing = Math.atan2(titan.y - ally.y, titan.x - ally.x);
      ally.fireCd -= dt;
      if (ally.fireCd <= 0) {
        ally.fireCd = ally.isRanged ? 1.1 : 1.35;
        this.fireProjectile(
          ally.x,
          ally.y,
          titan.x,
          titan.y,
          titan.id,
          ally.isRanged ? 9500 : 12500,
          false,
          true,
          FACTIONS[this.faction].palette.primaryStrong,
          4.5,
          0,
          false,
          false,
          false,
          false
        );
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const p = this.projectiles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      // Soft homing for player tab-targeted shots
      if ((p.fromPlayer || p.fromAlly) && p.targetId) {
        const t = this.enemies.find((e) => e.id === p.targetId && e.state !== 'ko');
        if (t) {
          const spd = Math.hypot(p.vx, p.vy);
          const ang = Math.atan2(t.y - p.y, t.x - p.x);
          p.vx = Math.cos(ang) * spd;
          p.vy = Math.sin(ang) * spd;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Wall collision (Overlook Firing Ridges allow firing over!)
      let hitWall = false;
      for (const w of this.walls) {
        if (!w.blocksProjectiles) continue;
        if (p.x >= w.x && p.x <= w.x + w.w && p.y >= w.y && p.y <= w.y + w.h) {
          hitWall = true;
          break;
        }
      }
      if (hitWall) {
        this.spawnBurst(p.x, p.y, p.color, 4, 65);
        p.active = false;
        continue;
      }

      if (p.fromPlayer || p.fromAlly) {
        for (const en of this.enemies) {
          if (en.state === 'ko') continue;
          if (Math.hypot(p.x - en.x, p.y - en.y) <= en.radius + p.radius + 4) {
            this.applyDamageToEnemy(en, p.dmg, p.fromPlayer, p.isWeakBonus, false);
            if (p.splashRadius > 0) {
              this.spawnRing(p.x, p.y, p.color, p.splashRadius);
              for (const other of this.enemies) {
                if (other.id === en.id || other.state === 'ko') continue;
                if (Math.hypot(other.x - p.x, other.y - p.y) <= p.splashRadius + other.radius) {
                  this.applyDamageToEnemy(other, Math.round(p.dmg * 0.55), p.fromPlayer, false, true);
                }
              }
            }
            p.active = false;
            break;
          }
        }
      } else {
        if (Math.hypot(p.x - this.player.x, p.y - this.player.y) <= this.player.radius + p.radius) {
          this.damagePlayer(p.dmg, p.causesStun, p.isAntiAir);
          p.active = false;
        }
      }
    }
  }

  private updateLootAndNodes(dt: number): void {
    for (const node of this.oreNodes) {
      node.hitFlash = Math.max(0, node.hitFlash - dt);
      if (node.respawnAt > 0) {
        node.respawnAt -= dt;
        if (node.respawnAt <= 0) {
          node.respawnAt = 0;
          node.hp = node.maxHp;
        }
      }
    }

    let changed = false;
    for (let i = this.loot.length - 1; i >= 0; i--) {
      const l = this.loot[i];
      l.life -= dt;
      l.bob += dt * 4;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.vx *= 0.88;
      l.vy *= 0.88;

      const d = Math.hypot(this.player.x - l.x, this.player.y - l.y);
      if (d < 135) {
        const pull = (1 - d / 135) * 320 + 110;
        l.x += ((this.player.x - l.x) / Math.max(1, d)) * pull * dt;
        l.y += ((this.player.y - l.y) / Math.max(1, d)) * pull * dt;
      }

      if (d < 26) {
        if (l.kind === 'coin') {
          this.inventory.o2Coin += l.amount;
          this.spawnText(l.x, l.y - 12, `+${l.amount} O2`, '#fde047', 12);
        } else if (l.kind === 'ore_t1') {
          this.inventory.oreT1 += l.amount;
          this.spawnText(l.x, l.y - 12, `+${l.amount} T1`, '#fdba74', 12);
        } else {
          this.inventory.oreT2 += l.amount;
          this.spawnText(l.x, l.y - 12, `+${l.amount} T2`, '#7dd3fc', 12);
        }
        this.sound.pickup();
        changed = true;
        this.loot.splice(i, 1);
      } else if (l.life <= 0) {
        this.loot.splice(i, 1);
      }
    }

    if (changed) {
      this.onInventoryChange({ ...this.inventory });
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const pal = FACTIONS[this.faction].palette;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Base background
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Camera shake
    const shake = this.trauma * this.trauma * 9;
    const sx = (Math.random() - 0.5) * shake;
    const sy = (Math.random() - 0.5) * shake;

    ctx.translate(Math.round(this.viewW / 2 - this.camX + sx), Math.round(this.viewH / 2 - this.camY + sy));

    const useHunting = this.mode === 'hunting' && this.phase !== 'title';
    this.ensureGroundCache(useHunting ? 'hunting' : 'monolith', pal);
    if (this.groundCache) {
      ctx.drawImage(this.groundCache, 0, 0);
    }

    // Animated Relay Gate portal ring on Hunting Map
    if (useHunting) {
      const rg = this.relayGatePos;
      ctx.save();
      ctx.translate(rg.x, rg.y);
      ctx.fillStyle = pal.accentSoft;
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.rotate(this.elapsed * 0.6);
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.font = '700 12px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.primary;
      ctx.fillText('RELAY GATE · MARKAS [H]', rg.x, rg.y + 66);
      ctx.textAlign = 'left';
    }

    // Ore nodes
    for (const node of this.oreNodes) {
      if (node.respawnAt > 0) continue;
      this.renderOreNode(ctx, node, pal);
    }

    // Ground loot drops
    for (const l of this.loot) {
      const bobY = Math.sin(l.bob) * 3;
      ctx.save();
      ctx.translate(l.x, l.y + bobY);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 8 - bobY, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      if (l.kind === 'coin') {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#713f12';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = l.kind === 'ore_t2' ? '#38bdf8' : '#fb923c';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(7, -2);
        ctx.lineTo(4, 7);
        ctx.lineTo(-5, 6);
        ctx.lineTo(-7, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Enemy telegraphs (drawn on ground below units)
    for (const en of this.enemies) {
      if (en.state === 'ko' || !en.attackTelegraph) continue;
      const tg = en.attackTelegraph;
      const pct = Math.min(1, tg.progress / tg.duration);
      ctx.save();
      if (tg.type === 'circle' || tg.type === 'ring') {
        ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + pct * 0.22})`;
        ctx.strokeStyle = `rgba(248, 113, 113, ${0.55 + pct * 0.4})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(254, 202, 202, 0.9)';
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius * pct, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const ang = Math.atan2(tg.ty - tg.y, tg.tx - tg.x);
        ctx.strokeStyle = `rgba(251, 113, 133, ${0.45 + pct * 0.5})`;
        ctx.lineWidth = tg.width * (0.4 + 0.6 * pct);
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(en.x, en.y);
        ctx.lineTo(en.x + Math.cos(ang) * 320, en.y + Math.sin(ang) * 320);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // Target lock ring on ground
    const lock = this.getTargetEntity();
    if (lock && this.phase === 'playing') {
      ctx.save();
      ctx.translate(lock.x, lock.y);
      ctx.rotate(this.elapsed * 1.4);
      ctx.strokeStyle = lock.enemy?.kind === 'titan' ? '#fbbf24' : '#f87171';
      ctx.lineWidth = 3;
      const r = lock.radius + 11;
      for (let s = 0; s < 4; s++) {
        const a0 = (s * Math.PI) / 2 + 0.18;
        ctx.beginPath();
        ctx.arc(0, 0, r, a0, a0 + Math.PI / 2 - 0.36);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Allies
    for (const ally of this.allies) {
      this.renderAlly(ctx, ally, pal);
    }

    // Enemies
    for (const en of this.enemies) {
      this.renderEnemy(ctx, en);
    }

    // Player (hidden during title camera tour)
    if (this.phase !== 'title') {
      this.renderPlayer(ctx, pal);
    }

    // Projectiles
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const p = this.projectiles[i];
      if (!p.active) continue;
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Pooled particles
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.ring) {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3.5 * alpha;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.2 - alpha * 0.7), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating combat numbers
    for (const t of this.texts) {
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${t.size}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(10, 12, 16, 0.9)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    ctx.restore();

    // Critical low-HP subtle red vignette
    if (this.phase === 'playing' && this.player.hp / this.player.maxHp < 0.3) {
      const grad = ctx.createRadialGradient(
        this.viewW / 2, this.viewH / 2, this.viewH * 0.25,
        this.viewW / 2, this.viewH / 2, this.viewW * 0.65
      );
      grad.addColorStop(0, 'rgba(220,38,38,0)');
      grad.addColorStop(1, 'rgba(220,38,38,0.28)');
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.restore();
    }
  }

  private ensureGroundCache(kind: 'hunting' | 'monolith', pal: typeof FACTIONS.FER.palette): void {
    const key = `${kind}_${this.faction}`;
    if (this.groundCache && this.groundCacheKey === key) return;
    const w = kind === 'hunting' ? HUNT_W : WAR_W;
    const h = kind === 'hunting' ? HUNT_H : WAR_H;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (!octx) return;
    if (kind === 'hunting') {
      this.renderHuntingGround(octx, pal);
    } else {
      this.renderMonolithGround(octx, pal);
    }
    this.renderWalls(octx, pal);
    this.groundCache = off;
    this.groundCacheKey = key;
  }

  private renderHuntingGround(ctx: CanvasRenderingContext2D, pal: typeof FACTIONS.FER.palette): void {
    ctx.fillStyle = pal.groundBase;
    ctx.fillRect(0, 0, HUNT_W, HUNT_H);

    // Subtle procedural tile grid baked once into offscreen cache
    const step = 80;
    ctx.fillStyle = pal.groundAlt;
    for (let x = 0; x < HUNT_W; x += step) {
      for (let y = 0; y < HUNT_H; y += step) {
        if (((x / step) + (y / step)) % 2 === 0) {
          ctx.fillRect(x, y, step, step);
        }
      }
    }

    ctx.strokeStyle = pal.isLightArena ? 'rgba(76,63,104,0.12)' : 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= HUNT_W; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HUNT_H);
    }
    for (let y = 0; y <= HUNT_H; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(HUNT_W, y);
    }
    ctx.stroke();

    // Safe Zone Lv 1-29 divider
    ctx.save();
    ctx.strokeStyle = pal.primary;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(430, 36);
    ctx.lineTo(430, HUNT_H - 36);
    ctx.moveTo(1060, 36);
    ctx.lineTo(1060, HUNT_H - 36);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.8;
    ctx.font = '700 13px "Barlow Condensed", sans-serif';
    ctx.fillStyle = pal.isLightArena ? '#3a314c' : pal.textMuted;
    ctx.fillText('ZONA AMAN · LV 1–29', 70, 74);
    ctx.fillText('ZONA PERBURUAN · LV 1–29', 460, 74);
    ctx.fillText('ZONA LUAR · LV 30+ (RISIKO TINGGI)', 1088, 74);
    ctx.restore();
  }

  private renderMonolithGround(ctx: CanvasRenderingContext2D, pal: typeof FACTIONS.FER.palette): void {
    // Upper cliff plateau base
    ctx.fillStyle = pal.groundBase;
    ctx.fillRect(0, 0, WAR_W, WAR_H);

    // Subtle elevation grid
    ctx.strokeStyle = pal.isLightArena ? 'rgba(76,63,104,0.12)' : 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= WAR_W; x += 80) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WAR_H);
    }
    for (let y = 0; y <= WAR_H; y += 80) {
      ctx.moveTo(0, y);
      ctx.lineTo(WAR_W, y);
    }
    ctx.stroke();

    // Lanes (Main & Flank Corridors)
    for (const lane of this.lanes) {
      ctx.fillStyle = lane.kind === 'main' ? pal.lane : pal.groundAlt;
      ctx.beginPath();
      lane.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.isLightArena ? 'rgba(76,63,104,0.22)' : 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Central Sunken O2 Core Basin
    ctx.save();
    ctx.fillStyle = pal.coreFloor;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const rx = CORE_CX + Math.cos(a) * CORE_RADIUS;
      const ry = CORE_CY + Math.sin(a) * CORE_RADIUS;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Inner O2 Core floor emblem ring
    ctx.strokeStyle = pal.isLightArena ? 'rgba(167,139,250,0.45)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CORE_CX, CORE_CY, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText('O2 CORE · AREA TITAN', CORE_CX, CORE_CY + 160);
    ctx.restore();

    // Stairs connecting Overlook ridges to Flank Corridors
    for (const s of this.stairs) {
      ctx.save();
      ctx.fillStyle = pal.stair;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      const horiz = s.w >= s.h;
      const count = 5;
      for (let k = 1; k < count; k++) {
        ctx.beginPath();
        if (horiz) {
          const yy = s.y + (s.h / count) * k;
          ctx.moveTo(s.x + 4, yy);
          ctx.lineTo(s.x + s.w - 4, yy);
        } else {
          const xx = s.x + (s.w / count) * k;
          ctx.moveTo(xx, s.y + 4);
          ctx.lineTo(xx, s.y + s.h - 4);
        }
        ctx.stroke();
      }
      ctx.font = '700 10px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.isLightArena ? '#231e30' : '#f1f5f9';
      ctx.fillText(s.label, s.x + s.w / 2, s.y + s.h / 2 + 4);
      ctx.restore();
    }

    // Diegetic lane callouts (rotated cleanly for vertical ridge barricades)
    ctx.save();
    ctx.font = '700 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.isLightArena ? '#4c3f68' : pal.textMuted;
    ctx.fillText('MAIN LANE SELATAN', CORE_CX, 1008);
    ctx.fillText('FLANK KIRI', 628, 765);
    ctx.fillText('FLANK KANAN', 972, 765);
    ctx.fillText('MAIN LANE BARAT (FER)', 185, 535);
    ctx.fillText('MAIN LANE TIMUR (AETH)', 1415, 535);
    ctx.fillStyle = pal.primary;
    ctx.fillText(this.ridgeLines[0].label, CORE_CX, CORE_CY + 286);

    ctx.save();
    ctx.translate(CORE_CX - 352, CORE_CY - 100);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(this.ridgeLines[1].label, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(CORE_CX + 352, CORE_CY - 100);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(this.ridgeLines[2].label, 0, 0);
    ctx.restore();
    ctx.restore();
  }

  private renderWalls(ctx: CanvasRenderingContext2D, pal: typeof FACTIONS.FER.palette): void {
    for (const w of this.walls) {
      if (w.kind === 'ridge') {
        // Sealed Overlook Firing Ridge barricade with amber/accent hazard stripes
        ctx.fillStyle = pal.wall;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(w.x, w.y, w.w, w.h);
        ctx.save();
        ctx.beginPath();
        ctx.rect(w.x + 2, w.y + 2, w.w - 4, w.h - 4);
        ctx.clip();
        ctx.strokeStyle = pal.primary;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 6;
        for (let sx = -w.h; sx < w.w + w.h; sx += 24) {
          ctx.beginPath();
          ctx.moveTo(w.x + sx, w.y + w.h);
          ctx.lineTo(w.x + sx + w.h, w.y);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        ctx.fillStyle = pal.wall;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        if (w.kind !== 'boundary') {
          ctx.fillStyle = pal.wallTop;
          ctx.fillRect(w.x + 3, w.y + 3, w.w - 6, w.h - 10);
          ctx.strokeStyle = pal.rim;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(w.x, w.y, w.w, w.h);
        }
      }
    }
  }

  private renderOreNode(ctx: CanvasRenderingContext2D, node: OreNode, pal: typeof FACTIONS.FER.palette): void {
    ctx.save();
    ctx.translate(node.x, node.y);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 12, node.radius, node.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = node.hitFlash > 0 ? '#ffffff' : node.tier === 2 ? '#0284c7' : '#d97706';
    ctx.strokeStyle = node.tier === 2 ? '#bae6fd' : '#fed7aa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const r = node.radius * (i % 2 === 0 ? 1.0 : 0.78);
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.isLightArena ? '#1e1b2e' : '#f8fafc';
    ctx.fillText(node.tier === 2 ? 'ORE T2' : 'ORE T1', 0, -node.radius - 8);
    ctx.restore();
  }

  private renderAlly(ctx: CanvasRenderingContext2D, ally: AllyEntity, pal: typeof FACTIONS.FER.palette): void {
    ctx.save();
    ctx.translate(ally.x, ally.y);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(ally.facing);
    ctx.fillStyle = pal.playerFill;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(6, -5);
    ctx.lineTo(6, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private renderEnemy(ctx: CanvasRenderingContext2D, en: EnemyEntity): void {
    const koAlpha = en.state === 'ko' ? Math.max(0, en.koTimer / (en.kind === 'titan' ? 0.8 : 0.35)) : 1;
    const koScale = en.state === 'ko' ? 0.75 + 0.25 * koAlpha : 1;

    ctx.save();
    ctx.globalAlpha = koAlpha;
    ctx.translate(en.x, en.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, en.radius * 0.6, en.radius * 0.95, en.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Titan Weak-Point Glowing Arc Indicator!
    if (en.kind === 'titan' && en.titanDef && en.state !== 'ko') {
      const zone = en.titanDef.weakPointZone;
      const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * 5.2);
      ctx.save();
      ctx.rotate(en.facing);
      ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
      ctx.lineWidth = 7;
      const r = en.radius + 7;
      if (zone === 'rear') {
        ctx.beginPath();
        ctx.arc(0, 0, r, Math.PI * 0.62, Math.PI * 1.38);
        ctx.stroke();
      } else if (zone === 'legs') {
        ctx.beginPath();
        ctx.arc(0, 0, r, Math.PI * 0.28, Math.PI * 0.72);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI * 0.72, -Math.PI * 0.28);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI * 0.36, Math.PI * 0.36);
        ctx.stroke();
      }
      ctx.restore();
    }

    const bob = Math.sin(en.bobDist * 0.08) * 2.2;
    ctx.translate(0, bob);
    ctx.scale(koScale, koScale);
    ctx.rotate(en.facing);

    const enemyFaction = en.titanDef?.faction ?? en.def?.faction ?? this.rivalFaction;
    const baseFill = en.hitFlash > 0 ? '#ffffff' : enemyFaction === 'FER' ? '#333b47' : enemyFaction === 'RAU' ? '#3d4f32' : '#f1eef7';
    const trimCol = enemyFaction === 'FER' ? '#f97316' : enemyFaction === 'RAU' ? '#eab308' : '#7c3aed';

    ctx.fillStyle = baseFill;
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = en.kind === 'titan' ? 4 : 2.5;

    if (en.kind === 'titan') {
      // Iconic octagonal dreadnought / beast / seraph silhouette
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rr = i % 2 === 0 ? en.radius : en.radius * 0.84;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Forward visor / core signifier
      ctx.fillStyle = trimCol;
      ctx.beginPath();
      ctx.moveTo(en.radius * 0.65, 0);
      ctx.lineTo(en.radius * 0.15, -16);
      ctx.lineTo(en.radius * 0.15, 16);
      ctx.closePath();
      ctx.fill();
      // Weak-point dot marker
      ctx.fillStyle = '#fde047';
      const wz = en.titanDef?.weakPointZone;
      if (wz === 'rear') ctx.fillRect(-en.radius * 0.72, -11, 14, 22);
      else if (wz === 'legs') {
        ctx.fillRect(-10, -en.radius * 0.78, 20, 10);
        ctx.fillRect(-10, en.radius * 0.78 - 10, 20, 10);
      } else {
        ctx.beginPath();
        ctx.arc(en.radius * 0.35, 0, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (en.def?.archetype === 'charger') {
      // Heavy diamond brute
      ctx.beginPath();
      ctx.moveTo(en.radius, 0);
      ctx.lineTo(4, -en.radius * 0.92);
      ctx.lineTo(-en.radius * 0.9, -en.radius * 0.62);
      ctx.lineTo(-en.radius * 0.9, en.radius * 0.62);
      ctx.lineTo(4, en.radius * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (en.def?.archetype === 'kiter' || en.kind === 'escort') {
      // Tri-chevron ranged drone/wisp
      ctx.beginPath();
      ctx.moveTo(en.radius * 1.05, 0);
      ctx.lineTo(-en.radius * 0.8, -en.radius * 0.8);
      ctx.lineTo(-en.radius * 0.3, 0);
      ctx.lineTo(-en.radius * 0.8, en.radius * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Swarmer compact hex
      ctx.beginPath();
      ctx.arc(0, 0, en.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trimCol;
      ctx.fillRect(en.radius * 0.35, -4, 9, 8);
    }

    ctx.restore();

    // Overhead mini HP bar & label (non-KO)
    if (en.state !== 'ko') {
      const bw = en.kind === 'titan' ? 124 : en.radius * 2.1;
      const by = en.y - en.radius - (en.kind === 'titan' ? 22 : 16);
      const pct = Math.max(0, en.hp / en.maxHp);
      ctx.fillStyle = 'rgba(10,12,16,0.85)';
      ctx.fillRect(en.x - bw / 2 - 1, by - 1, bw + 2, 7);
      ctx.fillStyle = en.kind === 'titan' ? '#ef4444' : '#f87171';
      ctx.fillRect(en.x - bw / 2, by, bw * pct, 5);
      if (en.maxShield > 0 && en.shield > 0) {
        const spct = Math.max(0, en.shield / en.maxShield);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(en.x - bw / 2, by - 4, bw * spct, 3);
      }
      if (en.kind === 'titan') {
        // 40% anti-last-hit notch
        const notchX = en.x - bw / 2 + bw * 0.4;
        ctx.fillStyle = '#fde047';
        ctx.fillRect(notchX - 1, by - 2, 2, 9);
        ctx.font = '700 11px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(`TITIK LEMAH: ${en.titanDef?.weakPoint ?? ''}`, en.x, by - 9);
      } else {
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = FACTIONS[this.faction].palette.isLightArena ? '#1e1b2e' : '#e2e8f0';
        ctx.fillText(`Lv.${en.lv}`, en.x, by - 4);
      }
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D, pal: typeof FACTIONS.FER.palette): void {
    const p = this.player;
    const hoverLift = p.hoverMeters * 8; // visual max 16px separation for 2.0m hover rule!

    ctx.save();
    ctx.translate(p.x, p.y);

    // Ground shadow stays on floor when hovering (Jet Thruster / Astral Wings)
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 12, p.radius * (hoverLift > 2 ? 0.78 : 0.96), p.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shield buff ring
    if (p.shieldBuffTimer > 0) {
      ctx.strokeStyle = pal.primary;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -hoverLift, p.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    const walkBob = Math.sin(p.bobDist * 0.1) * 1.8;
    ctx.translate(0, -hoverLift + walkBob);
    ctx.scale(p.scaleX, p.scaleY);
    ctx.rotate(p.facing);

    // Wings / Thruster flare during hover
    if (p.hoverMeters > 0.25) {
      if (this.faction === 'AETH') {
        ctx.fillStyle = 'rgba(167, 139, 250, 0.78)';
        ctx.beginPath();
        ctx.moveTo(-4, -6);
        ctx.lineTo(-22, -24);
        ctx.lineTo(-10, -2);
        ctx.closePath();
        ctx.moveTo(-4, 6);
        ctx.lineTo(-22, 24);
        ctx.lineTo(-10, 2);
        ctx.closePath();
        ctx.fill();
      } else if (this.faction === 'FER') {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.moveTo(-14, -7);
        ctx.lineTo(-28 - Math.random() * 8, 0);
        ctx.lineTo(-14, 7);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Body
    ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : p.overheated ? '#9a3412' : pal.playerFill;
    ctx.strokeStyle = pal.playerTrim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Directional visor & weapon silhouette
    ctx.fillStyle = pal.playerTrim;
    ctx.beginPath();
    ctx.moveTo(p.radius + 9, 0);
    ctx.lineTo(p.radius - 7, -8);
    ctx.lineTo(p.radius - 7, 8);
    ctx.closePath();
    ctx.fill();

    // Swing arc indicator
    if (p.attackSwingTimer > 0) {
      ctx.strokeStyle = pal.primaryStrong;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(8, 0, 26, -0.9, 0.9);
      ctx.stroke();
    }

    ctx.restore();
  }

  private renderMinimap(): void {
    const ctx = this.minimapCtx;
    const canvas = this.minimapCanvas;
    if (!ctx || !canvas) return;
    const mw = canvas.width;
    const mh = canvas.height;
    const pal = FACTIONS[this.faction].palette;

    const worldW = this.mode === 'hunting' && this.phase !== 'title' ? HUNT_W : WAR_W;
    const worldH = this.mode === 'hunting' && this.phase !== 'title' ? HUNT_H : WAR_H;
    const sx = mw / worldW;
    const sy = mh / worldH;

    ctx.clearRect(0, 0, mw, mh);
    ctx.fillStyle = pal.coreFloor;
    ctx.fillRect(0, 0, mw, mh);

    if (this.mode === 'monolith' || this.phase === 'title') {
      // Draw lanes
      ctx.fillStyle = pal.lane;
      for (const lane of this.lanes) {
        ctx.beginPath();
        lane.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x * sx, pt.y * sy) : ctx.lineTo(pt.x * sx, pt.y * sy)));
        ctx.closePath();
        ctx.fill();
      }
      // O2 Core circle
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(CORE_CX * sx, CORE_CY * sy, CORE_RADIUS * sx, 0, Math.PI * 2);
      ctx.stroke();
      // Stairs dots
      ctx.fillStyle = '#fde047';
      for (const st of this.stairs) {
        ctx.fillRect(st.x * sx, st.y * sy, Math.max(3, st.w * sx), Math.max(3, st.h * sy));
      }
    } else {
      // Relay gate
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.relayGatePos.x * sx, this.relayGatePos.y * sy, 7, 0, Math.PI * 2);
      ctx.stroke();
      // Ore nodes
      for (const n of this.oreNodes) {
        if (n.respawnAt > 0) continue;
        ctx.fillStyle = n.tier === 2 ? '#38bdf8' : '#fb923c';
        ctx.fillRect(n.x * sx - 2, n.y * sy - 2, 4, 4);
      }
    }

    // Walls
    ctx.fillStyle = pal.rim;
    for (const w of this.walls) {
      if (w.kind === 'boundary') continue;
      ctx.fillStyle = w.kind === 'ridge' ? pal.primary : pal.rim;
      ctx.fillRect(w.x * sx, w.y * sy, Math.max(2, w.w * sx), Math.max(2, w.h * sy));
    }

    // Enemies
    for (const en of this.enemies) {
      if (en.state === 'ko') continue;
      ctx.fillStyle = en.kind === 'titan' ? '#fbbf24' : '#ef4444';
      const r = en.kind === 'titan' ? 4.5 : 2.5;
      ctx.beginPath();
      ctx.arc(en.x * sx, en.y * sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player
    if (this.phase !== 'title') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(this.player.x * sx, this.player.y * sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private pushSnapshot(force: boolean): void {
    const t = this.getTargetEntity();
    let targetSnap: TargetHudSnapshot | null = null;
    if (t?.enemy) {
      const en = t.enemy;
      const inWeak =
        en.kind === 'titan' && en.titanDef
          ? isWeakPointAngle(this.player.x, this.player.y, en.x, en.y, en.facing, en.titanDef.weakPointZone)
          : false;
      targetSnap = {
        id: en.id,
        name: en.name,
        levelLabel: en.kind === 'titan' ? 'APEX TITAN' : `Lv.${en.lv}`,
        hp: Math.round(en.hp),
        maxHp: en.maxHp,
        shield: Math.round(en.shield),
        maxShield: en.maxShield,
        isTitan: en.kind === 'titan',
        weakPointLabel: en.titanDef?.weakPoint,
        inWeakPointAngle: inWeak,
        antiLastHitActive: en.kind === 'titan' && isAntiLastHitZone(en.hp, en.maxHp, 40),
        distance: Math.round(Math.hypot(en.x - this.player.x, en.y - this.player.y)),
        kind: en.kind,
      };
    } else if (t?.ore) {
      targetSnap = {
        id: t.ore.id,
        name: t.ore.tier === 2 ? 'Node Bijih Murni (T2)' : 'Node Debu Oxide/Orison (T1)',
        levelLabel: `ORE T${t.ore.tier}`,
        hp: Math.round(t.ore.hp),
        maxHp: t.ore.maxHp,
        shield: 0,
        maxShield: 0,
        isTitan: false,
        distance: Math.round(Math.hypot(t.ore.x - this.player.x, t.ore.y - this.player.y)),
        kind: 'ore',
      };
    }

    const titan = this.enemies.find((e) => e.kind === 'titan');
    const titanRemainingPct = titan ? Math.max(0, Math.round((titan.hp / titan.maxHp) * 1000) / 10) : 0;

    const gaugeLabel = FACTIONS[this.faction].gauge.name;
    const gaugeMax = FACTIONS[this.faction].gauge.max;
    let gaugeValue = 0;
    let gaugeState = '';
    if (this.faction === 'FER') {
      gaugeValue = Math.round(this.player.heat);
      gaugeState = this.player.overheated ? 'OVERHEAT' : gaugeValue >= 70 ? 'HOT +25%' : 'NORMAL';
    } else if (this.faction === 'RAU') {
      gaugeValue = this.player.momentum;
      gaugeState = `+${gaugeValue * 7}% Crit · +${gaugeValue * 6}% Hindar`;
    } else {
      gaugeValue = this.player.resonance;
      gaugeState = this.player.resonancePolarity === 'light' ? 'Next: Light' : 'Next: Curse';
    }

    let zoneLabel = FACTIONS[this.faction].huntingMap;
    if (this.mode === 'monolith') {
      const distCore = Math.hypot(this.player.x - CORE_CX, this.player.y - CORE_CY);
      zoneLabel = distCore < CORE_RADIUS ? 'O2 Core Basin' : this.player.y > 880 ? 'Overlook Firing Ridge' : 'Flank Corridor';
    } else if (this.player.x < 430) {
      zoneLabel = 'Zona Aman (Lv 1–29)';
    } else if (this.player.x > 1060) {
      zoneLabel = 'Zona Luar (Lv 30+)';
    }

    if (!force && this.phase === 'title') return;

    this.onSnapshot({
      phase: this.phase,
      mode: this.mode,
      faction: this.faction,
      job: this.job,
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      ghostHp: Math.round(this.player.ghostHp),
      atk: computeEffectiveAtk(this.job, this.inventory),
      hoverMeters: Math.round(this.player.hoverMeters * 10) / 10,
      gaugeValue,
      gaugeMax,
      gaugeLabel,
      gaugeState,
      overheated: this.player.overheated,
      overheatTimer: Math.max(0, Math.round(this.player.overheatTimer * 10) / 10),
      resonancePolarity: this.player.resonancePolarity,
      autoAttackActive: this.player.autoAttackActive,
      skillCooldowns: [
        Math.max(0, Math.round(this.player.skillCooldowns[0] * 10) / 10),
        Math.max(0, Math.round(this.player.skillCooldowns[1] * 10) / 10),
        Math.max(0, Math.round(this.player.skillCooldowns[2] * 10) / 10),
        Math.max(0, Math.round(this.player.skillCooldowns[3] * 10) / 10),
      ],
      skillMaxCooldowns: [...this.player.skillMaxCooldowns] as [number, number, number, number],
      mobilityCooldown: Math.max(0, Math.round(this.player.mobilityCooldown * 10) / 10),
      mobilityMaxCooldown: this.player.mobilityMaxCooldown,
      target: targetSnap,
      inventory: { ...this.inventory },
      zoneLabel,
      warElapsedSec: Math.round(this.warElapsedSec * 10) / 10,
      warDamageDealt: this.warDamageDealt,
      warWeakHits: this.warWeakHits,
      warCappedHits: this.warCappedHits,
      warDamageTaken: this.warDamageTaken,
      titanRemainingPct,
      titanName: APEX_VANGUARDS[this.rivalFaction].titan,
      toastText: this.toastText,
      inHubRange: this.mode === 'hunting' && Math.hypot(this.player.x - this.relayGatePos.x, this.player.y - this.relayGatePos.y) < 120,
      muted: this.sound.muted,
    });
  }
}

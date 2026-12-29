import {
  CANONICAL_RULES,
  CRAFTING_GRADES,
  OVER_TEMPER_LEVELS,
  type CraftGradeDef,
  type CraftGradeId,
  type FactionId,
  type JobDef,
  type OverTemperTier,
} from './data';

export interface InventoryState {
  o2Coin: number;
  o2Energy: number;
  oreT1: number;
  oreT2: number;
  compressedPlates: number;
  temperDust: number;
  protectorCatalysts: number;
  weaponGrade: CraftGradeId;
  weaponLevel: number; // 0..5
  kills: number;
  titansDefeated: number;
  bestWarTimeSec: number | null;
}

export interface SaveState {
  faction: FactionId;
  jobId: string;
  inventory: InventoryState;
  muted: boolean;
}

export type OverTemperOutcome = 'success' | 'stay' | 'downgrade' | 'break' | 'protected';

export interface OverTemperResult {
  ok: boolean;
  reason?: string;
  outcome?: OverTemperOutcome;
  prevLevel: number;
  nextLevel: number;
  dustGained: number;
  catalystUsed: boolean;
  inventory: InventoryState;
}

export interface CraftResult {
  ok: boolean;
  reason?: string;
  inventory: InventoryState;
  grade?: CraftGradeDef;
}

export const SAVE_STORAGE_KEY = 'oxide_orison_o2_save_v1';

export function createInitialInventory(): InventoryState {
  return {
    o2Coin: 4500,
    o2Energy: 240,
    oreT1: 60,
    oreT2: 12,
    compressedPlates: 1,
    temperDust: 4,
    protectorCatalysts: 0,
    weaponGrade: 'Standard',
    weaponLevel: 0,
    kills: 0,
    titansDefeated: 0,
    bestWarTimeSec: null,
  };
}

export function getGradeDef(grade: CraftGradeId): CraftGradeDef {
  return CRAFTING_GRADES.find((g) => g.grade === grade) ?? CRAFTING_GRADES[0];
}

export function getGradeRank(grade: CraftGradeId): number {
  return CRAFTING_GRADES.findIndex((g) => g.grade === grade);
}

export function getNextOverTemperTier(currentLevel: number): OverTemperTier | null {
  if (currentLevel >= 5) return null;
  const target = Math.max(1, currentLevel + 1);
  return OVER_TEMPER_LEVELS.find((t) => t.target === target) ?? null;
}

export function canAffordOverTemper(inv: InventoryState, tier: OverTemperTier): boolean {
  return (
    inv.oreT1 >= tier.oreT1 &&
    inv.oreT2 >= tier.oreT2 &&
    inv.compressedPlates >= tier.plates &&
    inv.o2Coin >= tier.coinCost
  );
}

export function resolveOverTemper(
  inv: InventoryState,
  useCatalyst: boolean,
  roll: number = Math.random()
): OverTemperResult {
  const tier = getNextOverTemperTier(inv.weaponLevel);
  if (!tier) {
    return {
      ok: false,
      reason: 'Senjata sudah mencapai batas launch +5.',
      prevLevel: inv.weaponLevel,
      nextLevel: inv.weaponLevel,
      dustGained: 0,
      catalystUsed: false,
      inventory: inv,
    };
  }
  if (!canAffordOverTemper(inv, tier)) {
    return {
      ok: false,
      reason: 'Material atau O2-Coin tidak cukup.',
      prevLevel: inv.weaponLevel,
      nextLevel: inv.weaponLevel,
      dustGained: 0,
      catalystUsed: false,
      inventory: inv,
    };
  }

  const next: InventoryState = {
    ...inv,
    oreT1: inv.oreT1 - tier.oreT1,
    oreT2: inv.oreT2 - tier.oreT2,
    compressedPlates: inv.compressedPlates - tier.plates,
    o2Coin: inv.o2Coin - tier.coinCost,
  };

  const prevLevel = inv.weaponLevel;
  const r = Math.max(0, Math.min(0.999999, roll));

  let outcome: OverTemperOutcome = 'stay';
  let dustGained = 0;
  let catalystUsed = false;

  if (r < tier.success) {
    outcome = 'success';
    next.weaponLevel = tier.target;
  } else if (r < tier.success + tier.stay) {
    outcome = 'stay';
    dustGained = CANONICAL_RULES.pityDustPerFail;
    next.temperDust += dustGained;
  } else if (r < tier.success + tier.stay + tier.downgrade) {
    outcome = 'downgrade';
    next.weaponLevel = Math.max(0, prevLevel - 1);
    dustGained = CANONICAL_RULES.pityDustPerFail;
    next.temperDust += dustGained;
  } else {
    // Break zone (+5 only after anti rage-quit override)
    if (useCatalyst && next.protectorCatalysts > 0) {
      outcome = 'protected';
      catalystUsed = true;
      next.protectorCatalysts -= 1;
      dustGained = CANONICAL_RULES.pityDustPerFail;
      next.temperDust += dustGained;
    } else {
      outcome = 'break';
      next.weaponLevel = 0;
      dustGained = CANONICAL_RULES.pityDustPerFail;
      next.temperDust += dustGained;
    }
  }

  return {
    ok: true,
    outcome,
    prevLevel,
    nextLevel: next.weaponLevel,
    dustGained,
    catalystUsed,
    inventory: next,
  };
}

export function exchangeDustForCatalyst(inv: InventoryState): CraftResult {
  if (inv.temperDust < CANONICAL_RULES.dustPerCatalyst) {
    return {
      ok: false,
      reason: `Butuh ${CANONICAL_RULES.dustPerCatalyst} Temper Dust.`,
      inventory: inv,
    };
  }
  return {
    ok: true,
    inventory: {
      ...inv,
      temperDust: inv.temperDust - CANONICAL_RULES.dustPerCatalyst,
      protectorCatalysts: inv.protectorCatalysts + 1,
    },
  };
}

export function craftCompressedPlate(inv: InventoryState, count = 1): CraftResult {
  const safeCount = Math.max(1, Math.floor(count));
  const reqT1 = CANONICAL_RULES.plateRecipeT1 * safeCount;
  const reqCoin = CANONICAL_RULES.plateRecipeCoin * safeCount;
  if (inv.oreT1 < reqT1 || inv.o2Coin < reqCoin) {
    return {
      ok: false,
      reason: `Butuh ${reqT1} ore_t1 dan ${reqCoin.toLocaleString('id-ID')} O2-Coin.`,
      inventory: inv,
    };
  }
  return {
    ok: true,
    inventory: {
      ...inv,
      oreT1: inv.oreT1 - reqT1,
      o2Coin: inv.o2Coin - reqCoin,
      compressedPlates: inv.compressedPlates + safeCount,
    },
  };
}

export function rollCraftGrade(roll: number = Math.random()): CraftGradeDef {
  const r = Math.max(0, Math.min(0.999999, roll));
  let acc = 0;
  for (const grade of CRAFTING_GRADES) {
    acc += grade.chance;
    if (r < acc) return grade;
  }
  return CRAFTING_GRADES[0];
}

export function craftTier1Weapon(inv: InventoryState, roll: number = Math.random()): CraftResult {
  if (
    inv.oreT1 < CANONICAL_RULES.weaponCraftT1 ||
    inv.oreT2 < CANONICAL_RULES.weaponCraftT2 ||
    inv.o2Coin < CANONICAL_RULES.weaponCraftCoin
  ) {
    return {
      ok: false,
      reason: `Butuh ${CANONICAL_RULES.weaponCraftT1} ore_t1, ${CANONICAL_RULES.weaponCraftT2} ore_t2, dan ${CANONICAL_RULES.weaponCraftCoin.toLocaleString('id-ID')} O2-Coin.`,
      inventory: inv,
    };
  }
  const rolled = rollCraftGrade(roll);
  const upgraded = getGradeRank(rolled.grade) > getGradeRank(inv.weaponGrade);
  return {
    ok: true,
    grade: rolled,
    inventory: {
      ...inv,
      oreT1: inv.oreT1 - CANONICAL_RULES.weaponCraftT1,
      oreT2: inv.oreT2 - CANONICAL_RULES.weaponCraftT2,
      o2Coin: inv.o2Coin - CANONICAL_RULES.weaponCraftCoin,
      weaponGrade: upgraded ? rolled.grade : inv.weaponGrade,
    },
  };
}

export function sellOre(inv: InventoryState, oreType: 'ore_t1' | 'ore_t2', amount: number): CraftResult {
  const safeAmt = Math.max(1, Math.floor(amount));
  if (oreType === 'ore_t1') {
    if (inv.oreT1 < safeAmt) return { ok: false, reason: 'ore_t1 tidak cukup.', inventory: inv };
    return {
      ok: true,
      inventory: {
        ...inv,
        oreT1: inv.oreT1 - safeAmt,
        o2Coin: inv.o2Coin + safeAmt * CANONICAL_RULES.oreSellValue.ore_t1,
      },
    };
  }
  if (inv.oreT2 < safeAmt) return { ok: false, reason: 'ore_t2 tidak cukup.', inventory: inv };
  return {
    ok: true,
    inventory: {
      ...inv,
      oreT2: inv.oreT2 - safeAmt,
      o2Coin: inv.o2Coin + safeAmt * CANONICAL_RULES.oreSellValue.ore_t2,
    },
  };
}

export function donateOreForEnergy(inv: InventoryState, oreType: 'ore_t1' | 'ore_t2', amount: number): CraftResult {
  const safeAmt = Math.max(1, Math.floor(amount));
  if (oreType === 'ore_t1') {
    if (inv.oreT1 < safeAmt) return { ok: false, reason: 'ore_t1 tidak cukup.', inventory: inv };
    return {
      ok: true,
      inventory: {
        ...inv,
        oreT1: inv.oreT1 - safeAmt,
        o2Energy: inv.o2Energy + safeAmt * CANONICAL_RULES.oreEnergyValue.ore_t1,
      },
    };
  }
  if (inv.oreT2 < safeAmt) return { ok: false, reason: 'ore_t2 tidak cukup.', inventory: inv };
  return {
    ok: true,
    inventory: {
      ...inv,
      oreT2: inv.oreT2 - safeAmt,
      o2Energy: inv.o2Energy + safeAmt * CANONICAL_RULES.oreEnergyValue.ore_t2,
    },
  };
}

export function computeEffectiveAtk(job: JobDef, inv: InventoryState): number {
  const gradeMult = getGradeDef(inv.weaponGrade).statMult;
  const temperMult = 1 + inv.weaponLevel * CANONICAL_RULES.overTemperBonusPerLevel;
  return Math.round(job.baseAtk * gradeMult * temperMult);
}

/**
 * Normalizes signed angular difference into [-PI, PI].
 */
export function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Checks whether an attacker at (attackerX, attackerY) is striking the Titan's weak-point arc.
 * - 'rear' (Ironclad Dreadnought): behind the Titan (opposite its facing angle)
 * - 'legs' (Primal Pack Leader): either flank (left/right side joints)
 * - 'core' (Seraphic Avatar): front crystal arc (with wider halo window)
 */
export function isWeakPointAngle(
  attackerX: number,
  attackerY: number,
  titanX: number,
  titanY: number,
  titanFacing: number,
  zone: 'rear' | 'legs' | 'core'
): boolean {
  const attackAngle = Math.atan2(attackerY - titanY, attackerX - titanX);
  const diff = Math.abs(angleDiff(attackAngle, titanFacing));
  if (zone === 'rear') {
    return diff >= Math.PI * 0.62; // rear ~137° cone
  }
  if (zone === 'legs') {
    return diff >= Math.PI * 0.28 && diff <= Math.PI * 0.72; // left/right flank arcs
  }
  // 'core': front crystal core arc
  return diff <= Math.PI * 0.36;
}

export interface TitanHitResult {
  finalDamage: number;
  rawDamage: number;
  capped: boolean;
  capAmount: number;
  weakPointHit: boolean;
}

export function applyTitanDamageCap(
  rawDamage: number,
  titanMaxHp: number,
  weakPointHit: boolean,
  capPct: number = CANONICAL_RULES.damageCapPctPerHit
): TitanHitResult {
  const capAmount = Math.floor((titanMaxHp * capPct) / 100);
  const scaled = Math.round(rawDamage * (weakPointHit ? 3.2 : 1.0));
  const capped = scaled > capAmount;
  return {
    finalDamage: Math.min(scaled, capAmount),
    rawDamage: scaled,
    capped,
    capAmount,
    weakPointHit,
  };
}

export function isAntiLastHitZone(titanHp: number, titanMaxHp: number, thresholdPct = 40): boolean {
  if (titanMaxHp <= 0) return false;
  return (titanHp / titanMaxHp) * 100 <= thresholdPct;
}

export function stepHeatGauge(current: number, delta: number): { heat: number; overheated: boolean; bonusActive: boolean } {
  const clamped = Math.max(0, Math.min(CANONICAL_RULES.heatOverheatMax, current + delta));
  return {
    heat: clamped,
    overheated: clamped >= CANONICAL_RULES.heatOverheatMax,
    bonusActive: clamped >= CANONICAL_RULES.heatBonusThreshold && clamped < CANONICAL_RULES.heatOverheatMax,
  };
}

export function stepMomentumStack(current: number, gain: number, stunned: boolean): number {
  if (stunned) return 0;
  return Math.max(0, Math.min(CANONICAL_RULES.momentumMax, current + gain));
}

export function stepResonanceEcho(
  current: number,
  polarity: 'light' | 'curse'
): { echo: number; nextPolarity: 'light' | 'curse'; triggered: boolean } {
  const nextVal = current + 1;
  const nextPolarity: 'light' | 'curse' = polarity === 'light' ? 'curse' : 'light';
  if (nextVal >= CANONICAL_RULES.resonanceMax) {
    return { echo: CANONICAL_RULES.resonanceMax, nextPolarity, triggered: true };
  }
  return { echo: nextVal, nextPolarity, triggered: false };
}

export function loadSaveState(): SaveState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    if (!parsed.faction || !parsed.inventory) return null;
    const inv = parsed.inventory;
    return {
      faction: parsed.faction === 'RAU' || parsed.faction === 'AETH' ? parsed.faction : 'FER',
      jobId: typeof parsed.jobId === 'string' ? parsed.jobId : 'fer_assault',
      muted: Boolean(parsed.muted),
      inventory: {
        o2Coin: Number.isFinite(inv.o2Coin) ? Math.max(0, Math.floor(inv.o2Coin)) : 4500,
        o2Energy: Number.isFinite(inv.o2Energy) ? Math.max(0, Math.floor(inv.o2Energy)) : 240,
        oreT1: Number.isFinite(inv.oreT1) ? Math.max(0, Math.floor(inv.oreT1)) : 60,
        oreT2: Number.isFinite(inv.oreT2) ? Math.max(0, Math.floor(inv.oreT2)) : 12,
        compressedPlates: Number.isFinite(inv.compressedPlates) ? Math.max(0, Math.floor(inv.compressedPlates)) : 0,
        temperDust: Number.isFinite(inv.temperDust) ? Math.max(0, Math.floor(inv.temperDust)) : 0,
        protectorCatalysts: Number.isFinite(inv.protectorCatalysts) ? Math.max(0, Math.floor(inv.protectorCatalysts)) : 0,
        weaponGrade: inv.weaponGrade ?? 'Standard',
        weaponLevel: Number.isFinite(inv.weaponLevel) ? Math.max(0, Math.min(5, Math.floor(inv.weaponLevel))) : 0,
        kills: Number.isFinite(inv.kills) ? Math.max(0, Math.floor(inv.kills)) : 0,
        titansDefeated: Number.isFinite(inv.titansDefeated) ? Math.max(0, Math.floor(inv.titansDefeated)) : 0,
        bestWarTimeSec: typeof inv.bestWarTimeSec === 'number' && Number.isFinite(inv.bestWarTimeSec) ? inv.bestWarTimeSec : null,
      },
    };
  } catch {
    return null;
  }
}

export function persistSaveState(state: SaveState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode failures gracefully.
  }
}

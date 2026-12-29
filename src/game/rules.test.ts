import test from 'node:test';
import assert from 'node:assert/strict';
import { OVER_TEMPER_LEVELS, CRAFTING_GRADES, APEX_VANGUARDS } from './data';
import {
  createInitialInventory,
  resolveOverTemper,
  exchangeDustForCatalyst,
  craftCompressedPlate,
  rollCraftGrade,
  craftTier1Weapon,
  applyTitanDamageCap,
  isWeakPointAngle,
  isAntiLastHitZone,
  stepHeatGauge,
  stepMomentumStack,
  stepResonanceEcho,
  computeEffectiveAtk,
} from './rules';
import { FACTIONS } from './data';

test('Over-Temper launch table obeys anti rage-quit override and sums to 1.0', () => {
  assert.equal(OVER_TEMPER_LEVELS.length, 5);
  for (const tier of OVER_TEMPER_LEVELS) {
    const sum = tier.success + tier.stay + tier.downgrade + tier.break;
    assert.ok(Math.abs(sum - 1.0) < 1e-9, `tier +${tier.target} sum was ${sum}`);
  }

  // +1 to +4 must have break = 0
  for (let i = 0; i < 4; i++) {
    assert.equal(OVER_TEMPER_LEVELS[i].break, 0, `+${i + 1} must not break`);
  }

  // Exact +4 override: 25% success, 45% stay, 30% downgrade, 0% break
  const t4 = OVER_TEMPER_LEVELS[3];
  assert.equal(t4.success, 0.25);
  assert.equal(t4.stay, 0.45);
  assert.equal(t4.downgrade, 0.3);
  assert.equal(t4.break, 0.0);

  // Exact +5 override: 10% success, 25% break
  const t5 = OVER_TEMPER_LEVELS[4];
  assert.equal(t5.success, 0.1);
  assert.equal(t5.break, 0.25);
});

test('Over-Temper pity dust & Minor Protector Catalyst protect +5 from break', () => {
  const rich = {
    ...createInitialInventory(),
    oreT1: 1000,
    oreT2: 500,
    compressedPlates: 20,
    o2Coin: 100000,
    temperDust: 10,
    protectorCatalysts: 0,
    weaponLevel: 4,
  };

  // Exchange 10 dust -> 1 catalyst
  const exchanged = exchangeDustForCatalyst(rich);
  assert.equal(exchanged.ok, true);
  assert.equal(exchanged.inventory.temperDust, 0);
  assert.equal(exchanged.inventory.protectorCatalysts, 1);

  // Roll 0.99 hits break band on +5, catalyst converts break into protected +1 dust
  const resProtected = resolveOverTemper(exchanged.inventory, true, 0.99);
  assert.equal(resProtected.ok, true);
  assert.equal(resProtected.outcome, 'protected');
  assert.equal(resProtected.nextLevel, 4);
  assert.equal(resProtected.catalystUsed, true);
  assert.equal(resProtected.inventory.protectorCatalysts, 0);
  assert.equal(resProtected.inventory.temperDust, 1);

  // Without catalyst, roll 0.99 breaks back to +0 and still awards 1 Temper Dust
  const resBreak = resolveOverTemper(resProtected.inventory, false, 0.99);
  assert.equal(resBreak.ok, true);
  assert.equal(resBreak.outcome, 'break');
  assert.equal(resBreak.nextLevel, 0);
  assert.equal(resBreak.inventory.temperDust, 2);
});

test('Over-Temper +4 never breaks even on roll 0.9999', () => {
  const inv = {
    ...createInitialInventory(),
    oreT1: 500,
    oreT2: 100,
    compressedPlates: 10,
    o2Coin: 50000,
    weaponLevel: 3,
  };
  const down = resolveOverTemper(inv, false, 0.9999);
  assert.equal(down.ok, true);
  assert.equal(down.outcome, 'downgrade');
  assert.equal(down.nextLevel, 2);
  assert.equal(down.inventory.temperDust, inv.temperDust + 1);

  const stay = resolveOverTemper(inv, false, 0.5);
  assert.equal(stay.outcome, 'stay');
  assert.equal(stay.nextLevel, 3);

  const ok = resolveOverTemper(inv, false, 0.1);
  assert.equal(ok.outcome, 'success');
  assert.equal(ok.nextLevel, 4);
});

test('Compressed Ore Plate compaction deducts exact recipe and rejects insufficient mats', () => {
  const inv = createInitialInventory();
  const res = craftCompressedPlate(inv, 2);
  assert.equal(res.ok, true);
  assert.equal(res.inventory.oreT1, inv.oreT1 - 20);
  assert.equal(res.inventory.o2Coin, inv.o2Coin - 1000);
  assert.equal(res.inventory.compressedPlates, inv.compressedPlates + 2);

  const poor = { ...inv, oreT1: 5 };
  assert.equal(craftCompressedPlate(poor, 1).ok, false);
});

test('Crafting grades sum to 1.0 and Apex rolls on top 1%', () => {
  const total = CRAFTING_GRADES.reduce((acc, g) => acc + g.chance, 0);
  assert.ok(Math.abs(total - 1.0) < 1e-9);
  assert.equal(rollCraftGrade(0.0).grade, 'Standard');
  assert.equal(rollCraftGrade(0.6).grade, 'Fine');
  assert.equal(rollCraftGrade(0.85).grade, 'Masterwork');
  assert.equal(rollCraftGrade(0.96).grade, 'Relic');
  assert.equal(rollCraftGrade(0.995).grade, 'Apex');

  const inv = createInitialInventory();
  const crafted = craftTier1Weapon(inv, 0.995);
  assert.equal(crafted.ok, true);
  assert.equal(crafted.inventory.weaponGrade, 'Apex');
});

test('Titan damage cap enforces 2.5% per hit and weak-point geometry matches spec', () => {
  const dreadnought = APEX_VANGUARDS.FER;
  const hit = applyTitanDamageCap(80000, dreadnought.hp, true, dreadnought.damageCapPctPerHit);
  assert.equal(hit.capped, true);
  assert.equal(hit.capAmount, Math.floor(dreadnought.hp * 0.025));
  assert.equal(hit.finalDamage, 112500);

  const normalHit = applyTitanDamageCap(15000, dreadnought.hp, false, dreadnought.damageCapPctPerHit);
  assert.equal(normalHit.capped, false);
  assert.equal(normalHit.finalDamage, 15000);

  // Rear weak point for Ironclad Dreadnought facing right (0 rad)
  assert.equal(isWeakPointAngle(-100, 0, 0, 0, 0, 'rear'), true);
  assert.equal(isWeakPointAngle(100, 0, 0, 0, 0, 'rear'), false);

  // Flank leg weak point for Primal Pack Leader facing right (0 rad)
  assert.equal(isWeakPointAngle(0, 100, 0, 0, 0, 'legs'), true);
  assert.equal(isWeakPointAngle(100, 0, 0, 0, 0, 'legs'), false);

  // Front core weak point for Seraphic Avatar facing right (0 rad)
  assert.equal(isWeakPointAngle(100, 0, 0, 0, 0, 'core'), true);
  assert.equal(isWeakPointAngle(-100, 0, 0, 0, 0, 'core'), false);

  // Anti-last-hit threshold at 40% HP
  assert.equal(isAntiLastHitZone(1800000, 4500000, 40), true);
  assert.equal(isAntiLastHitZone(2000000, 4500000, 40), false);
});

test('Faction unique gauges enforce overheat, momentum reset on stun, and resonance alternation', () => {
  const h1 = stepHeatGauge(50, 28);
  assert.equal(h1.heat, 78);
  assert.equal(h1.bonusActive, true);
  assert.equal(h1.overheated, false);

  const h2 = stepHeatGauge(80, 30);
  assert.equal(h2.heat, 100);
  assert.equal(h2.overheated, true);

  assert.equal(stepMomentumStack(4, 2, false), 5);
  assert.equal(stepMomentumStack(5, 0, true), 0);

  const r1 = stepResonanceEcho(0, 'light');
  assert.equal(r1.echo, 1);
  assert.equal(r1.nextPolarity, 'curse');
  assert.equal(r1.triggered, false);

  const r3 = stepResonanceEcho(2, 'light');
  assert.equal(r3.echo, 3);
  assert.equal(r3.triggered, true);

  const job = FACTIONS.FER.jobs[0];
  const baseAtk = computeEffectiveAtk(job, { ...createInitialInventory(), weaponGrade: 'Standard', weaponLevel: 0 });
  const boostedAtk = computeEffectiveAtk(job, { ...createInitialInventory(), weaponGrade: 'Apex', weaponLevel: 5 });
  assert.equal(baseAtk, job.baseAtk);
  assert.ok(boostedAtk > baseAtk * 2);
});

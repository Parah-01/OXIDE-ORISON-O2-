import { useState } from 'react';
import { X } from 'lucide-react';
import {
  APEX_VANGUARDS,
  CANONICAL_RULES,
  CRAFTING_GRADES,
  FACTIONS,
  OVER_TEMPER_LEVELS,
  type FactionId,
} from '../game/data';
import {
  canAffordOverTemper,
  getGradeDef,
  getNextOverTemperTier,
  type InventoryState,
  type OverTemperOutcome,
} from '../game/rules';

type HubTab = 'crafting' | 'temper' | 'quartermaster';

interface HubPanelProps {
  faction: FactionId;
  rivalFaction: FactionId;
  inventory: InventoryState;
  lastLog: string[];
  onClose: () => void;
  onCraftPlate: (count: number) => void;
  onCraftWeapon: () => void;
  onSellOre: (kind: 'ore_t1' | 'ore_t2', amount: number) => void;
  onDonateOre: (kind: 'ore_t1' | 'ore_t2', amount: number) => void;
  onAttemptOverTemper: (useCatalyst: boolean) => OverTemperOutcome | null;
  onExchangeDust: () => void;
  onSelectRivalTitan: (f: FactionId) => void;
  onDeployMonolith: () => void;
}

export function HubPanel({
  faction,
  rivalFaction,
  inventory,
  lastLog,
  onClose,
  onCraftPlate,
  onCraftWeapon,
  onSellOre,
  onDonateOre,
  onAttemptOverTemper,
  onExchangeDust,
  onSelectRivalTitan,
  onDeployMonolith,
}: HubPanelProps) {
  const [tab, setTab] = useState<HubTab>('temper');
  const [useCatalyst, setUseCatalyst] = useState(true);

  const fDef = FACTIONS[faction];
  const pal = fDef.palette;
  const nextTier = getNextOverTemperTier(inventory.weaponLevel);
  const gradeDef = getGradeDef(inventory.weaponGrade);
  const dustPct = Math.min(100, (inventory.temperDust / CANONICAL_RULES.dustPerCatalyst) * 100);
  const canSwapDust = inventory.temperDust >= CANONICAL_RULES.dustPerCatalyst;
  const titan = APEX_VANGUARDS[rivalFaction];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-black/70">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Markas NPC ${fDef.hubCity}`}
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-lg border overflow-hidden"
        style={{ backgroundColor: pal.panelBg, borderColor: pal.panelBorder }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-4 sm:px-5 py-3 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-slate-100">
              Markas NPC · {fDef.hubCity}
            </h2>
            <p className="text-xs text-slate-300">
              Zona Aman · Crafting &amp; Over-Temper eksklusif NPC (anti monopoli)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Markas NPC"
            className="w-9 h-9 rounded border border-white/20 flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Resource Strip */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 px-4 sm:px-5 py-2.5 bg-black/35 border-b border-white/10 text-xs font-mono-num">
          <div>
            <span className="text-slate-400 block text-[10px]">O2-Coin</span>
            <span className="text-amber-300 font-bold">{inventory.o2Coin.toLocaleString('id-ID')}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">ore_t1</span>
            <span className="text-orange-200 font-bold">{inventory.oreT1}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">ore_t2</span>
            <span className="text-sky-300 font-bold">{inventory.oreT2}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Plate</span>
            <span className="text-slate-100 font-bold">{inventory.compressedPlates}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Temper Dust</span>
            <span className="text-purple-300 font-bold">{inventory.temperDust}/10</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Catalyst</span>
            <span className="text-emerald-300 font-bold">{inventory.protectorCatalysts}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-4 sm:px-5 py-2 border-b border-white/10" role="tablist">
          {(
            [
              { id: 'crafting', label: 'Crafting' },
              { id: 'temper', label: 'Over-Temper +1..+5' },
              { id: 'quartermaster', label: 'War Quartermaster' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className="px-3 py-1.5 rounded text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor: tab === item.id ? pal.primary : 'rgba(255,255,255,0.06)',
                color: tab === item.id ? pal.accentText : '#cbd5e1',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto o2-scroll space-y-4">
          {tab === 'crafting' && (
            <div className="space-y-4">
              <div className="text-xs text-slate-300">
                NPC Crafting Forge Master: <strong className="text-slate-100">{fDef.npcs.crafting}</strong>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Compressed Ore Plate */}
                <div className="rounded-md border border-white/15 bg-black/30 p-3.5 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-100">Compressed Ore Plate</h3>
                    <p className="text-xs text-slate-300 mt-1">
                      Resep: <span className="font-mono-num text-orange-200">10× ore_t1</span> +{' '}
                      <span className="font-mono-num text-amber-300">500 O2-Coin</span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Ore Compaction Sink wajib untuk Over-Temper +3 s.d. +5.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onCraftPlate(1)}
                      className="flex-1 min-h-[38px] rounded text-xs font-bold cursor-pointer"
                      style={{ backgroundColor: pal.primary, color: pal.accentText }}
                    >
                      Craft 1×
                    </button>
                    <button
                      type="button"
                      onClick={() => onCraftPlate(5)}
                      className="min-h-[38px] px-3 rounded border border-white/25 text-xs font-semibold text-slate-100 hover:bg-white/10 cursor-pointer"
                    >
                      5×
                    </button>
                  </div>
                </div>

                {/* Forge T1 Weapon */}
                <div className="rounded-md border border-white/15 bg-black/30 p-3.5 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-100">Tempa Senjata Tier 1</h3>
                    <p className="text-xs text-slate-300 mt-1">
                      Resep: <span className="font-mono-num text-orange-200">20× ore_t1</span> +{' '}
                      <span className="font-mono-num text-sky-300">5× ore_t2</span> +{' '}
                      <span className="font-mono-num text-amber-300">1.000 O2</span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Grade aktif:{' '}
                      <strong style={{ color: gradeDef.color }}>
                        {inventory.weaponGrade} ({Math.round(gradeDef.statMult * 100)}%)
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCraftWeapon}
                    className="min-h-[38px] rounded text-xs font-bold cursor-pointer border"
                    style={{ borderColor: pal.primary, backgroundColor: pal.accentSoft, color: '#f8fafc' }}
                  >
                    Craft Senjata Baru
                  </button>
                </div>
              </div>

              {/* Grade Odds Table */}
              <div className="rounded-md border border-white/10 bg-black/25 p-3">
                <div className="text-[11px] text-slate-400 mb-2">Peluang Grade Crafting</div>
                <div className="grid grid-cols-5 gap-2 text-center text-[11px] font-mono-num">
                  {CRAFTING_GRADES.map((g) => (
                    <div key={g.grade}>
                      <div style={{ color: g.color }} className="font-bold truncate">{g.grade}</div>
                      <div className="text-slate-200">{Math.round(g.chance * 100)}%</div>
                      <div className="text-slate-400">×{g.statMult.toFixed(2)}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Ore Trade */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs text-slate-400">Jual Bijih ke NPC:</span>
                <button
                  type="button"
                  onClick={() => onSellOre('ore_t1', 10)}
                  className="px-3 py-1.5 rounded border border-white/20 text-xs text-slate-100 hover:bg-white/10 cursor-pointer"
                >
                  10 T1 → +250 O2
                </button>
                <button
                  type="button"
                  onClick={() => onSellOre('ore_t2', 5)}
                  className="px-3 py-1.5 rounded border border-white/20 text-xs text-slate-100 hover:bg-white/10 cursor-pointer"
                >
                  5 T2 → +475 O2
                </button>
              </div>
            </div>
          )}

          {tab === 'temper' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span>
                  NPC Over-Temper: <strong className="text-slate-100">{fDef.npcs.overTemper}</strong>
                </span>
                <span className="font-mono-num font-bold text-slate-100">
                  Senjata: <span style={{ color: gradeDef.color }}>{inventory.weaponGrade}</span> +{inventory.weaponLevel} / +5
                </span>
              </div>

              {/* Temper Dust Pity Bar */}
              <div className="rounded-md border border-white/15 bg-black/30 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-200 font-semibold">Temper Dust Pity (1 gagal = +1 Dust)</span>
                  <span className="font-mono-num text-purple-300 font-bold">
                    {inventory.temperDust} / {CANONICAL_RULES.dustPerCatalyst} Dust · {inventory.protectorCatalysts} Catalyst
                  </span>
                </div>
                <div className="mt-2 h-2.5 rounded-sm bg-black/60 overflow-hidden border border-white/10">
                  <div className="h-full bg-purple-400 transition-[width] duration-150" style={{ width: `${dustPct}%` }} />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={!canSwapDust}
                    onClick={onExchangeDust}
                    className="px-3 py-1.5 rounded text-xs font-semibold border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ borderColor: '#c084fc', color: '#f3e8ff', backgroundColor: 'rgba(168,85,247,0.18)' }}
                  >
                    Tukar 10 Dust → 1 Minor Protector Catalyst
                  </button>
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useCatalyst}
                      onChange={(e) => setUseCatalyst(e.target.checked)}
                      className="accent-purple-400"
                    />
                    Pakai Catalyst cegah pecah (+5)
                  </label>
                </div>
              </div>

              {/* Next Upgrade Action Box */}
              {nextTier ? (
                <div className="rounded-md border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={{ borderColor: pal.primary, backgroundColor: pal.accentSoft }}>
                  <div className="space-y-1 text-xs">
                    <div className="font-display text-xl font-bold text-slate-100">
                      Over-Temper +{inventory.weaponLevel} → +{nextTier.target}
                    </div>
                    <div className="font-mono-num text-slate-200">
                      Biaya: {nextTier.oreT1} T1 · {nextTier.oreT2} T2 · {nextTier.plates} Plate ·{' '}
                      {nextTier.coinCost.toLocaleString('id-ID')} O2
                    </div>
                    <div className="font-mono-num text-slate-100">
                      Sukses <strong className="text-emerald-300">{Math.round(nextTier.success * 100)}%</strong> · Gagal Tetap{' '}
                      <strong>{Math.round(nextTier.stay * 100)}%</strong> · Turun{' '}
                      <strong className="text-amber-300">{Math.round(nextTier.downgrade * 100)}%</strong> · Pecah{' '}
                      <strong className={nextTier.break > 0 ? 'text-red-400' : 'text-emerald-300'}>
                        {Math.round(nextTier.break * 100)}%
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canAffordOverTemper(inventory, nextTier)}
                    onClick={() => onAttemptOverTemper(useCatalyst)}
                    className="min-h-[44px] px-6 rounded font-display text-lg font-bold tracking-wide uppercase cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                    style={{ backgroundColor: pal.primary, color: pal.accentText }}
                  >
                    Tempa +{nextTier.target}
                  </button>
                </div>
              ) : (
                <div className="rounded-md border border-emerald-400/40 bg-emerald-950/35 p-3.5 text-sm text-emerald-200 font-semibold">
                  Senjata mencapai batas Launch Over-Temper +5!
                </div>
              )}

              {/* Anti Rage-Quit Revised Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono-num text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/15 text-slate-400">
                      <th className="py-1.5 pr-2">Target</th>
                      <th className="py-1.5 px-2">Sukses</th>
                      <th className="py-1.5 px-2">Gagal</th>
                      <th className="py-1.5 px-2">Turun</th>
                      <th className="py-1.5 px-2">Pecah</th>
                      <th className="py-1.5 pl-2">Biaya (T1/T2/Plate/O2)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {OVER_TEMPER_LEVELS.map((t) => {
                      const active = nextTier?.target === t.target;
                      return (
                        <tr
                          key={t.target}
                          className="border-b border-white/10"
                          style={{ backgroundColor: active ? 'rgba(255,255,255,0.06)' : 'transparent' }}
                        >
                          <td className="py-1.5 pr-2 font-bold text-slate-100">+{t.target}</td>
                          <td className="py-1.5 px-2 text-emerald-300">{Math.round(t.success * 100)}%</td>
                          <td className="py-1.5 px-2 text-slate-200">{Math.round(t.stay * 100)}%</td>
                          <td className="py-1.5 px-2 text-amber-300">{Math.round(t.downgrade * 100)}%</td>
                          <td className={`py-1.5 px-2 font-bold ${t.break === 0 ? 'text-emerald-300' : 'text-red-400'}`}>
                            {Math.round(t.break * 100)}%
                          </td>
                          <td className="py-1.5 pl-2 text-slate-300 whitespace-nowrap">
                            {t.oreT1}/{t.oreT2}/{t.plates}/{t.coinCost.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {lastLog.length > 0 && (
                <div className="rounded bg-black/40 border border-white/10 p-2.5 space-y-1 text-xs font-mono-num text-slate-200">
                  {lastLog.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'quartermaster' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span>
                  NPC War-Forge Quartermaster: <strong className="text-slate-100">{fDef.npcs.quartermaster}</strong>
                </span>
                <span className="font-mono-num text-amber-300 font-bold">
                  O2-Energy: {inventory.o2Energy.toLocaleString('id-ID')} / 12.000
                </span>
              </div>

              <div className="rounded-md border border-white/15 bg-black/30 p-3.5 flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-300 mr-1">Donasi Bijih untuk O2-Energy:</span>
                <button
                  type="button"
                  onClick={() => onDonateOre('ore_t1', 10)}
                  className="px-3 py-1.5 rounded border border-white/20 text-xs text-slate-100 hover:bg-white/10 cursor-pointer"
                >
                  10 T1 → +10 Energy
                </button>
                <button
                  type="button"
                  onClick={() => onDonateOre('ore_t2', 5)}
                  className="px-3 py-1.5 rounded border border-white/20 text-xs text-slate-100 hover:bg-white/10 cursor-pointer"
                >
                  5 T2 → +20 Energy
                </button>
              </div>

              {/* Select Target Apex Vanguard Titan */}
              <div className="rounded-md border border-white/15 bg-black/30 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-slate-100">
                    Briefing Mini Monolith War
                  </h3>
                  <select
                    aria-label="Pilih Titan lawan"
                    value={rivalFaction}
                    onChange={(e) => onSelectRivalTitan(e.target.value as FactionId)}
                    className="rounded bg-black/55 border border-white/25 px-2.5 py-1 text-xs text-slate-100"
                  >
                    <option value="FER" className="bg-slate-900">Ironclad Dreadnought (FER)</option>
                    <option value="RAU" className="bg-slate-900">Primal Pack Leader (RAU)</option>
                    <option value="AETH" className="bg-slate-900">Seraphic Avatar (AETH)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-num">
                  <div>
                    <span className="text-slate-400 block text-[10px]">HP Titan</span>
                    <span className="text-red-300 font-bold">{titan.hp.toLocaleString('id-ID')}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Shield</span>
                    <span className="text-sky-300 font-bold">{titan.shield.toLocaleString('id-ID')}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Damage Cap</span>
                    <span className="text-amber-300 font-bold">{titan.damageCapPctPerHit}% / hit</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Anti-Last-Hit</span>
                    <span className="text-slate-100 font-bold">{titan.antiLastHitPct}% HP</span>
                  </div>
                </div>
                <p className="text-xs text-slate-300">
                  Titik lemah: <strong className="text-amber-300">{titan.weakPoint}</strong>. Ketiga{' '}
                  <strong>Main Lane</strong> berhenti di <strong>Overlook Firing Ridge</strong> — turun ke{' '}
                  <strong>O2 Core</strong> melalui tangga kiri/kanan menuju <strong>Flank Corridor</strong>.
                </p>

                <button
                  type="button"
                  onClick={onDeployMonolith}
                  className="min-h-[42px] px-5 rounded font-display text-lg font-bold tracking-wide uppercase cursor-pointer"
                  style={{ backgroundColor: pal.primary, color: pal.accentText }}
                >
                  Masuk Mini Monolith War
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

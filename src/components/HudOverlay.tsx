import { useEffect, useRef } from 'react';
import { Volume2, VolumeX, Pause, Crosshair, Shield, Swords, Hammer } from 'lucide-react';
import { FACTIONS, type GameMode } from '../game/data';
import type { HudSnapshot } from '../game/engine';

interface HudOverlayProps {
  snap: HudSnapshot;
  hubOpen: boolean;
  onSwitchMode: (mode: GameMode) => void;
  onToggleHub: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onTriggerSkill: (slot: 0 | 1 | 2 | 3) => void;
  onTriggerMobility: () => void;
  onCycleTarget: () => void;
  onVirtualMove: (dx: number, dy: number) => void;
  registerMinimap: (el: HTMLCanvasElement | null) => void;
}

export function HudOverlay({
  snap,
  hubOpen,
  onSwitchMode,
  onToggleHub,
  onToggleMute,
  onTogglePause,
  onTriggerSkill,
  onTriggerMobility,
  onCycleTarget,
  onVirtualMove,
  registerMinimap,
}: HudOverlayProps) {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const pal = FACTIONS[snap.faction].palette;
  const hpPct = Math.max(0, Math.min(100, (snap.hp / Math.max(1, snap.maxHp)) * 100));
  const ghostPct = Math.max(hpPct, Math.min(100, (snap.ghostHp / Math.max(1, snap.maxHp)) * 100));
  const gaugePct = Math.max(0, Math.min(100, (snap.gaugeValue / Math.max(1, snap.gaugeMax)) * 100));

  useEffect(() => {
    registerMinimap(minimapRef.current);
    return () => registerMinimap(null);
  }, [registerMinimap]);

  const handlePad = (dx: number, dy: number) => (e: React.PointerEvent) => {
    e.preventDefault();
    onVirtualMove(dx, dy);
  };
  const stopPad = () => onVirtualMove(0, 0);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-3.5">
      {/* TOP BAR CLUSTERS */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-start justify-between gap-1.5 sm:gap-2">
        {/* Top-Left: Player Status, Unique Gauge, Compact Inventory */}
        <div
          className="pointer-events-auto rounded-md border px-2.5 sm:px-3 py-1.5 sm:py-2 sm:min-w-[248px] sm:max-w-[46vw]"
          style={{
            backgroundColor: pal.panelBg,
            borderColor: pal.panelBorder,
          }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-sm sm:text-lg font-bold tracking-wide text-slate-100 truncate">
              {snap.job.name}
            </span>
            <span className="font-mono-num text-[11px] font-semibold shrink-0" style={{ color: pal.primaryStrong }}>
              {snap.faction} · +{snap.inventory.weaponLevel}
            </span>
          </div>

          {/* HP Bar with delayed ghost bar */}
          <div className="mt-1 relative h-3.5 rounded-sm bg-black/60 overflow-hidden border border-white/10">
            <div
              className="absolute inset-y-0 left-0 bg-amber-300/60"
              style={{ width: `${ghostPct}%` }}
            />
            <div
              className="absolute inset-y-0 left-0"
              style={{
                width: `${hpPct}%`,
                backgroundColor: hpPct < 30 ? '#ef4444' : '#22c55e',
              }}
            />
            <div className="relative z-10 flex items-center justify-between px-1.5 text-[10px] leading-[12px] font-mono-num font-bold text-white drop-shadow">
              <span>HP</span>
              <span>
                {snap.hp.toLocaleString('id-ID')} / {snap.maxHp.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          {/* Unique Faction Gauge (Heat / Momentum / Resonance) */}
          <div className="mt-1">
            <div className="flex items-center justify-between text-[10px] text-slate-300">
              <span>{snap.gaugeLabel}</span>
              <span className="font-mono-num font-semibold" style={{ color: snap.overheated ? '#fb923c' : pal.primaryStrong }}>
                {snap.gaugeValue}/{snap.gaugeMax} · {snap.gaugeState}
              </span>
            </div>
            <div className="mt-0.5 h-2 rounded-sm bg-black/60 overflow-hidden border border-white/10">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${gaugePct}%`,
                  backgroundColor: snap.overheated ? '#ef4444' : pal.primary,
                }}
              />
            </div>
          </div>

          {/* Compact Resource Row (unboxed typographic separators) */}
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] font-mono-num text-slate-200">
            <span className="text-amber-300 font-bold">{snap.inventory.o2Coin.toLocaleString('id-ID')} O2</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>T1 {snap.inventory.oreT1}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-sky-300">T2 {snap.inventory.oreT2}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>Plate {snap.inventory.compressedPlates}</span>
          </div>
          {snap.hoverMeters > 0 && (
            <div className="mt-0.5 text-[10px] font-mono-num text-sky-200">
              Hover: {snap.hoverMeters.toFixed(1)}m / 2.0m
            </div>
          )}
        </div>

        {/* Top-Center: Target Lock Frame (desktop prominent, responsive compact) */}
        <div className="hidden md:flex flex-col items-center flex-1 max-w-md px-2">
          {snap.target ? (
            <div
              className="w-full rounded-md border px-3 py-2"
              style={{
                backgroundColor: pal.panelBg,
                borderColor: snap.target.isTitan ? '#fbbf24' : 'rgba(248,113,113,0.5)',
              }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-base font-bold text-slate-100 truncate">
                  {snap.target.name}
                </span>
                <span className="font-mono-num text-[11px] text-amber-300 shrink-0">
                  {snap.target.levelLabel} · {snap.target.distance}m
                </span>
              </div>
              {snap.target.maxShield > 0 && (
                <div className="mt-1 h-1.5 rounded-sm bg-black/60 overflow-hidden">
                  <div
                    className="h-full bg-sky-400"
                    style={{ width: `${Math.max(0, (snap.target.shield / snap.target.maxShield) * 100)}%` }}
                  />
                </div>
              )}
              <div className="mt-1 relative h-3.5 rounded-sm bg-black/65 overflow-hidden border border-white/10">
                <div
                  className="absolute inset-y-0 left-0 bg-red-500"
                  style={{ width: `${Math.max(0, (snap.target.hp / Math.max(1, snap.target.maxHp)) * 100)}%` }}
                />
                {snap.target.isTitan && (
                  <div
                    className="absolute inset-y-0 w-[2px] bg-amber-300 z-10"
                    style={{ left: '40%' }}
                    title="Ambang Anti-Last-Hit 40% HP"
                  />
                )}
                <div className="relative z-20 flex items-center justify-between px-1.5 text-[10px] leading-[12px] font-mono-num font-bold text-white">
                  <span>{snap.target.hp.toLocaleString('id-ID')}</span>
                  <span>{Math.round((snap.target.hp / Math.max(1, snap.target.maxHp)) * 100)}%</span>
                </div>
              </div>
              {snap.target.isTitan && (
                <div className="mt-1 flex items-center justify-between text-[10px] gap-2">
                  <span className={snap.target.inWeakPointAngle ? 'text-amber-300 font-bold' : 'text-slate-300'}>
                    Titik Lemah: {snap.target.weakPointLabel}
                    {snap.target.inWeakPointAngle ? ' · SUDUT OPTIMAL!' : ''}
                  </span>
                  <span className="font-mono-num text-amber-200 shrink-0">
                    Cap 2,5%/hit{snap.target.antiLastHitActive ? ' · <40%' : ''}
                  </span>
                </div>
              )}
            </div>
          ) : snap.mode === 'monolith' ? (
            <div
              className="w-full rounded-md border px-3 py-1.5"
              style={{ backgroundColor: pal.panelBg, borderColor: 'rgba(251,191,36,0.5)' }}
            >
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-display font-bold text-amber-300 truncate">{snap.titanName}</span>
                <span className="font-mono-num text-[11px] text-slate-200 shrink-0">
                  {snap.titanRemainingPct}% · Cap 2,5%/hit
                </span>
              </div>
              <div className="mt-1 relative h-2.5 rounded-sm bg-black/65 overflow-hidden border border-white/10">
                <div className="absolute inset-y-0 left-0 bg-red-500" style={{ width: `${snap.titanRemainingPct}%` }} />
                <div className="absolute inset-y-0 w-[2px] bg-amber-300 z-10" style={{ left: '40%' }} />
              </div>
            </div>
          ) : (
            <div className="text-[11px] font-medium text-slate-200/85 bg-black/55 px-3 py-1 rounded">
              {snap.zoneLabel} · Tekan Tab / klik musuh untuk target lock
            </div>
          )}
        </div>

        {/* Top-Right: Mode Switcher & Utility Controls */}
        <div className="pointer-events-auto flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1.5 shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSwitchMode('hunting')}
              className="min-h-[34px] px-2 sm:px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-2"
              style={{
                backgroundColor: snap.mode === 'hunting' && !hubOpen ? pal.primary : pal.panelBg,
                color: snap.mode === 'hunting' && !hubOpen ? pal.accentText : '#e2e8f0',
                borderColor: snap.mode === 'hunting' && !hubOpen ? pal.primary : 'rgba(255,255,255,0.18)',
              }}
            >
              <Swords className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hunting</span>
            </button>
            <button
              type="button"
              onClick={onToggleHub}
              className="min-h-[34px] px-2 sm:px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-2"
              style={{
                backgroundColor: hubOpen ? pal.primary : pal.panelBg,
                color: hubOpen ? pal.accentText : '#e2e8f0',
                borderColor: hubOpen ? pal.primary : 'rgba(255,255,255,0.18)',
              }}
            >
              <Hammer className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="sm:hidden">NPC</span>
              <span className="hidden sm:inline">Markas NPC</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('monolith')}
              className="min-h-[34px] px-2 sm:px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-2"
              style={{
                backgroundColor: snap.mode === 'monolith' && !hubOpen ? pal.primary : pal.panelBg,
                color: snap.mode === 'monolith' && !hubOpen ? pal.accentText : '#e2e8f0',
                borderColor: snap.mode === 'monolith' && !hubOpen ? pal.primary : 'rgba(255,255,255,0.18)',
              }}
            >
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Monolith</span>
            </button>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              tabIndex={-1}
              aria-label={snap.muted ? 'Nyalakan suara' : 'Bisukan suara'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-8 h-8 rounded border border-white/20 flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer"
              style={{ backgroundColor: pal.panelBg }}
            >
              {snap.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Jeda game"
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              className="w-8 h-8 rounded border border-white/20 flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer"
              style={{ backgroundColor: pal.panelBg }}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Transient center-top toast */}
      {snap.toastText && !hubOpen && (
        <div className="self-center -mt-auto mb-auto pt-3 pointer-events-none">
          <div className="bg-black/75 border border-white/15 px-3.5 py-1.5 rounded text-xs font-medium text-slate-100 text-center max-w-[92vw]">
            {snap.toastText}
          </div>
        </div>
      )}

      {/* Compact mobile target bar */}
      {snap.target && (
        <div
          className="md:hidden self-center w-full max-w-xs mb-1 rounded border px-2.5 py-1"
          style={{ backgroundColor: pal.panelBg, borderColor: snap.target.isTitan ? '#fbbf24' : 'rgba(248,113,113,0.45)' }}
        >
          <div className="flex justify-between text-[11px] font-semibold text-slate-100 gap-2">
            <span className="truncate">{snap.target.name}</span>
            <span className="font-mono-num shrink-0">{Math.round((snap.target.hp / Math.max(1, snap.target.maxHp)) * 100)}%</span>
          </div>
          <div className="h-2 rounded-sm bg-black/60 overflow-hidden mt-0.5">
            <div className="h-full bg-red-500" style={{ width: `${Math.max(0, (snap.target.hp / Math.max(1, snap.target.maxHp)) * 100)}%` }} />
          </div>
        </div>
      )}

      {/* BOTTOM CLUSTERS */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        {/* Bottom-Left: Lightweight Virtual D-Pad (shown on narrow/touch screens) */}
        <div className="pointer-events-auto lg:hidden grid grid-cols-3 gap-1 w-[112px] shrink-0 self-start">
          <div />
          <button
            type="button"
            aria-label="Gerak atas"
            onPointerDown={handlePad(0, -1)}
            onPointerUp={stopPad}
            onPointerLeave={stopPad}
            onPointerCancel={stopPad}
            className="h-9 rounded border border-white/25 bg-black/55 text-white text-xs font-bold active:bg-white/25"
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            aria-label="Gerak kiri"
            onPointerDown={handlePad(-1, 0)}
            onPointerUp={stopPad}
            onPointerLeave={stopPad}
            onPointerCancel={stopPad}
            className="h-9 rounded border border-white/25 bg-black/55 text-white text-xs font-bold active:bg-white/25"
          >
            ◀
          </button>
          <button
            type="button"
            aria-label="Gerak bawah"
            onPointerDown={handlePad(0, 1)}
            onPointerUp={stopPad}
            onPointerLeave={stopPad}
            onPointerCancel={stopPad}
            className="h-9 rounded border border-white/25 bg-black/55 text-white text-xs font-bold active:bg-white/25"
          >
            ▼
          </button>
          <button
            type="button"
            aria-label="Gerak kanan"
            onPointerDown={handlePad(1, 0)}
            onPointerUp={stopPad}
            onPointerLeave={stopPad}
            onPointerCancel={stopPad}
            className="h-9 rounded border border-white/25 bg-black/55 text-white text-xs font-bold active:bg-white/25"
          >
            ▶
          </button>
        </div>

        {/* Spacer on desktop to keep skill bar centered */}
        <div className="hidden lg:block w-[144px]" />

        {/* Bottom-Center: Tab-Target Skill Bar (1-4 + Mobility + Tab) */}
        <div
          className="pointer-events-auto grid grid-cols-6 sm:flex items-center gap-1 sm:gap-1.5 rounded-md border p-1 sm:p-1.5 w-full sm:w-auto sm:mx-auto"
          style={{ backgroundColor: pal.panelBg, borderColor: pal.panelBorder }}
        >
          <button
            type="button"
            aria-label="Kunci target berikutnya (Tab)"
            onClick={onCycleTarget}
            className="h-12 sm:h-13 min-w-0 px-1 sm:px-2.5 rounded border border-white/20 bg-black/45 hover:bg-white/10 text-slate-100 flex flex-col items-center justify-center cursor-pointer sm:shrink-0"
          >
            <Crosshair className="w-4 h-4" />
            <span className="text-[10px] font-mono-num mt-0.5">Tab</span>
          </button>

          {([0, 1, 2, 3] as const).map((slot) => {
            const cd = snap.skillCooldowns[slot];
            const maxCd = snap.skillMaxCooldowns[slot];
            const cdPct = maxCd > 0 ? Math.min(100, (cd / maxCd) * 100) : 0;
            const isAuto = slot === 0 && snap.autoAttackActive;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => onTriggerSkill(slot)}
                aria-label={`${slot + 1} ${snap.job.keySkills[slot]}`}
                className="relative overflow-hidden h-12 sm:h-13 min-w-0 sm:min-w-[92px] sm:max-w-[116px] rounded border px-1 sm:px-2 flex flex-col items-start justify-between py-1 cursor-pointer transition-colors hover:brightness-110"
                style={{
                  backgroundColor: isAuto ? pal.accentSoft : 'rgba(10,13,18,0.78)',
                  borderColor: isAuto ? pal.primary : cd > 0 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.28)',
                }}
              >
                {cd > 0 && (
                  <div
                    className="absolute inset-x-0 bottom-0 bg-black/70 pointer-events-none"
                    style={{ height: `${cdPct}%` }}
                  />
                )}
                <div className="relative z-10 w-full flex items-center justify-between text-[10px] font-mono-num">
                  <span style={{ color: pal.primaryStrong }} className="font-bold">
                    {slot + 1}
                  </span>
                  {cd > 0 && <span className="text-amber-300 font-bold">{cd.toFixed(1)}</span>}
                </div>
                <span className="relative z-10 text-[9px] sm:text-[11px] font-semibold text-slate-100 leading-tight truncate w-full text-left">
                  {snap.job.keySkills[slot]}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onTriggerMobility}
            aria-label={`Mobilitas Space ${FACTIONS[snap.faction].mobility.name}`}
            className="relative overflow-hidden h-12 sm:h-13 min-w-0 sm:min-w-[96px] rounded border px-1 sm:px-2 flex flex-col items-start justify-between py-1 cursor-pointer"
            style={{
              backgroundColor: snap.mobilityCooldown > 0 ? 'rgba(10,13,18,0.85)' : pal.accentSoft,
              borderColor: pal.primary,
            }}
          >
            {snap.mobilityCooldown > 0 && (
              <div
                className="absolute inset-x-0 bottom-0 bg-black/70 pointer-events-none"
                style={{ height: `${Math.min(100, (snap.mobilityCooldown / snap.mobilityMaxCooldown) * 100)}%` }}
              />
            )}
            <div className="relative z-10 w-full flex items-center justify-between text-[10px] font-mono-num">
              <span className="text-slate-100 font-bold">
                <span className="sm:hidden">Spc</span>
                <span className="hidden sm:inline">Space</span>
              </span>
              {snap.mobilityCooldown > 0 && (
                <span className="text-amber-300 font-bold">{snap.mobilityCooldown.toFixed(1)}</span>
              )}
            </div>
            <span className="relative z-10 text-[9px] sm:text-[11px] font-semibold text-slate-100 leading-tight truncate w-full text-left">
              {FACTIONS[snap.faction].mobility.name}
            </span>
          </button>
        </div>

        {/* Bottom-Right: Live Minimap */}
        <div
          className="hidden sm:flex flex-col rounded-md border p-1 shrink-0"
          style={{ backgroundColor: pal.panelBg, borderColor: pal.panelBorder }}
        >
          <canvas
            ref={minimapRef}
            width={136}
            height={102}
            className="rounded-sm block"
            aria-label="Minimap arena"
          />
          <div className="flex justify-between items-center px-1 pt-0.5 text-[10px] font-mono-num text-slate-300">
            <span className="truncate">{snap.mode === 'hunting' ? 'Hunting' : 'O2 Core'}</span>
            {snap.mode === 'monolith' && (
              <span className="text-amber-300 shrink-0">{snap.titanRemainingPct}%</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

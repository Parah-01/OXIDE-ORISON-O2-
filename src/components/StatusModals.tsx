import { FACTIONS } from '../game/data';
import type { HudSnapshot } from '../game/engine';

interface StatusModalsProps {
  snap: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onOpenHub: () => void;
  onResetSave: () => void;
}

export function StatusModals({
  snap,
  onResume,
  onRestart,
  onReturnTitle,
  onOpenHub,
  onResetSave,
}: StatusModalsProps) {
  const pal = FACTIONS[snap.faction].palette;

  if (snap.phase === 'paused') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game dijeda"
          className="w-full max-w-sm rounded-lg border p-6 text-center space-y-4"
          style={{ backgroundColor: pal.panelBg, borderColor: pal.panelBorder }}
        >
          <h2 className="font-display text-3xl font-bold text-slate-100">Game Dijeda</h2>
          <p className="text-xs text-slate-300">
            {snap.faction} · {snap.job.name} · +{snap.inventory.weaponLevel}
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onResume}
              className="min-h-[42px] rounded font-display text-lg font-bold uppercase cursor-pointer"
              style={{ backgroundColor: pal.primary, color: pal.accentText }}
            >
              Lanjut Main
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="min-h-[40px] rounded border border-white/25 text-sm font-semibold text-slate-100 hover:bg-white/10 cursor-pointer"
            >
              Ulang Mode Ini
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="min-h-[40px] rounded border border-white/15 text-sm text-slate-300 hover:bg-white/10 cursor-pointer"
            >
              Kembali ke Pilih Faksi
            </button>
            <button
              type="button"
              onClick={onResetSave}
              className="pt-2 text-xs text-red-300 hover:text-red-200 underline cursor-pointer"
            >
              Reset Progres Lokal
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (snap.phase === 'victory') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kemenangan Monolith War"
          className="w-full max-w-md rounded-lg border p-6 text-center space-y-4"
          style={{ backgroundColor: pal.panelBg, borderColor: '#fbbf24' }}
        >
          <h2 className="font-display text-4xl font-bold text-amber-300">Titan Tumbang!</h2>
          <p className="text-sm text-slate-200">
            {snap.titanName} berhasil ditaklukkan di O2 Core. Hadiah masuk ke inventori:
            <br />
            <span className="font-mono-num text-amber-300 font-bold">+12.000 O2 · +80 T1 · +24 T2 · +2 Plate</span>
          </p>
          <div className="grid grid-cols-3 gap-2 py-2 border-y border-white/15 text-xs font-mono-num">
            <div>
              <span className="text-slate-400 block text-[10px]">Waktu</span>
              <span className="text-slate-100 font-bold">{snap.warElapsedSec.toFixed(1)}s</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Hit Titik Lemah</span>
              <span className="text-amber-300 font-bold">{snap.warWeakHits}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Cap 2,5%</span>
              <span className="text-sky-300 font-bold">{snap.warCappedHits}</span>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="flex-1 min-h-[42px] rounded font-display text-lg font-bold uppercase cursor-pointer"
              style={{ backgroundColor: pal.primary, color: pal.accentText }}
            >
              Main Lagi
            </button>
            <button
              type="button"
              onClick={onOpenHub}
              className="flex-1 min-h-[42px] rounded border border-white/25 text-sm font-semibold text-slate-100 hover:bg-white/10 cursor-pointer"
            >
              Ke Markas NPC
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (snap.phase === 'defeat') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kalah"
          className="w-full max-w-md rounded-lg border p-6 text-center space-y-4"
          style={{ backgroundColor: pal.panelBg, borderColor: 'rgba(248,113,113,0.6)' }}
        >
          <h2 className="font-display text-4xl font-bold text-red-400">Tumbang di Medan Tempur</h2>
          <p className="text-sm text-slate-200">
            Inventori, O2-Coin, dan level Over-Temper tetap aman tersimpan.
          </p>
          <div className="grid grid-cols-2 gap-2 py-2 border-y border-white/15 text-xs font-mono-num">
            <div>
              <span className="text-slate-400 block text-[10px]">
                {snap.mode === 'monolith' ? 'Sisa HP Titan' : 'Total Kill'}
              </span>
              <span className="text-slate-100 font-bold">
                {snap.mode === 'monolith' ? `${snap.titanRemainingPct}%` : snap.inventory.kills}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Damage Masuk</span>
              <span className="text-red-300 font-bold">{snap.warDamageTaken.toLocaleString('id-ID')}</span>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="flex-1 min-h-[42px] rounded font-display text-lg font-bold uppercase cursor-pointer"
              style={{ backgroundColor: pal.primary, color: pal.accentText }}
            >
              Coba Lagi
            </button>
            <button
              type="button"
              onClick={onOpenHub}
              className="flex-1 min-h-[42px] rounded border border-white/25 text-sm font-semibold text-slate-100 hover:bg-white/10 cursor-pointer"
            >
              Upgrade di Markas
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

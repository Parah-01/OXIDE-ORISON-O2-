import { FACTION_LIST, FACTIONS, type FactionId, type GameMode } from '../game/data';

interface TitleScreenProps {
  selectedFaction: FactionId;
  selectedJobId: string;
  onSelectFaction: (faction: FactionId) => void;
  onSelectJob: (jobId: string) => void;
  onStart: (mode: GameMode) => void;
}

export function TitleScreen({
  selectedFaction,
  selectedJobId,
  onSelectFaction,
  onSelectJob,
  onStart,
}: TitleScreenProps) {
  const activeFaction = FACTIONS[selectedFaction];
  const pal = activeFaction.palette;

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 lg:p-10 pointer-events-none">
      {/* Subtle scrim so title & faction cards stay crisp over the live Monolith tour */}
      <div
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background: pal.isLightArena
            ? 'radial-gradient(circle at 50% 44%, rgba(35,30,48,0.22), rgba(20,16,32,0.72))'
            : 'radial-gradient(circle at 50% 44%, rgba(12,15,20,0.2), rgba(10,12,16,0.72))',
        }}
      />

      {/* Top Emblem Lockup */}
      <div className="flex flex-col items-center text-center pt-1 sm:pt-3 pointer-events-auto">
        <svg
          viewBox="0 0 480 86"
          className="w-full max-w-[380px] sm:max-w-[460px] h-auto drop-shadow-[0_6px_22px_rgba(0,0,0,0.65)]"
          role="img"
          aria-label="OXIDE and ORISON O2"
        >
          {/* Industrial O2 crest emblem */}
          <g transform="translate(240, 22)">
            <polygon points="-22,0 -11,-17 11,-17 22,0 11,17 -11,17" fill="#111419" stroke={pal.primary} strokeWidth="2.5" />
            <text
              x="0"
              y="5"
              textAnchor="middle"
              fill={pal.primary}
              fontFamily="Barlow Condensed, sans-serif"
              fontWeight="700"
              fontSize="16"
              letterSpacing="1"
            >
              O₂
            </text>
          </g>
          <text
            x="240"
            y="72"
            textAnchor="middle"
            fill="#f8fafc"
            stroke="#090c10"
            strokeWidth="5"
            paintOrder="stroke fill"
            fontFamily="Barlow Condensed, sans-serif"
            fontWeight="700"
            fontSize="44"
            letterSpacing="4"
          >
            OXIDE &amp; ORISON
          </text>
        </svg>
        <p className="text-xs sm:text-sm text-slate-300 mt-1 tracking-wide">
          Vertical Slice · Hunting Map · Markas NPC · Mini Monolith War
        </p>
      </div>

      {/* Center-Lower 3-Faction Selector leaving central O2 Core visible */}
      <div className="w-full max-w-4xl mx-auto mt-auto mb-3 py-2 pointer-events-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4" role="radiogroup" aria-label="Pilih Faksi">
          {FACTION_LIST.map((fId) => {
            const f = FACTIONS[fId];
            const isSelected = fId === selectedFaction;
            const repJob =
              f.jobs.find((j) => j.id === (isSelected ? selectedJobId : f.defaultJobId)) ??
              f.jobs[0];

            return (
              <div
                key={fId}
                className="flex flex-col rounded-lg border transition-colors p-4"
                style={{
                  backgroundColor: isSelected ? f.palette.panelBg : 'rgba(15, 19, 25, 0.92)',
                  borderColor: isSelected ? f.palette.primary : 'rgba(255,255,255,0.16)',
                  boxShadow: isSelected ? `0 0 0 1px ${f.palette.primary}` : 'none',
                }}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`Pilih faksi ${f.id} ${f.shortName}`}
                  onClick={() => onSelectFaction(fId)}
                  className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 rounded-sm cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-display text-2xl font-bold tracking-wide"
                      style={{ color: isSelected ? f.palette.primaryStrong : '#f1f5f9' }}
                    >
                      {f.id} · {f.shortName}
                    </span>
                    <span
                      className="w-4 h-4 rounded-sm border shrink-0"
                      style={{
                        backgroundColor: f.palette.primary,
                        borderColor: f.palette.isLightArena ? '#f8f7fc' : 'rgba(255,255,255,0.35)',
                      }}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    {f.hubCity} · {f.raceLabel}
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-white/10 space-y-1 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Job</span>
                      <span className="text-slate-100 font-semibold truncate">{repJob.name}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Mobilitas</span>
                      <span className="text-slate-200 truncate">{f.mobility.name}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Gauge</span>
                      <span className="text-slate-200 truncate">{f.gauge.name}</span>
                    </div>
                  </div>
                </button>

                {isSelected && (
                  <label className="mt-3 block">
                    <span className="text-[11px] text-slate-400 block mb-1">Ganti Job Perwakilan</span>
                    <select
                      value={selectedJobId}
                      onChange={(e) => onSelectJob(e.target.value)}
                      className="w-full rounded bg-black/50 border border-white/20 px-2.5 py-1.5 text-xs text-slate-100 focus-visible:outline-2"
                    >
                      {f.jobs.map((job) => (
                        <option key={job.id} value={job.id} className="bg-slate-900 text-slate-100">
                          {job.name} — {job.role}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            );
          })}
        </div>

        {/* Primary CTA Cluster */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={() => onStart('hunting')}
            className="min-h-[44px] px-8 py-2.5 rounded-md font-display text-xl font-bold tracking-wider uppercase cursor-pointer transition-transform active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: pal.primary,
              color: pal.accentText,
            }}
          >
            Mulai Main
          </button>
          <button
            type="button"
            onClick={() => onStart('monolith')}
            className="min-h-[44px] px-6 py-2.5 rounded-md font-display text-lg font-bold tracking-wide uppercase cursor-pointer border transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              borderColor: pal.primary,
              color: '#f8fafc',
              backgroundColor: 'rgba(15,19,25,0.72)',
            }}
          >
            Langsung Monolith War
          </button>
        </div>
      </div>

      {/* Flat Borderless Bottom Control Hint */}
      <footer className="text-center text-xs text-slate-300/90 tracking-wide pb-1">
        WASD / Panah Gerak · Tab Kunci Target · 1–4 Serang &amp; Skill · Space Mobilitas · H Markas NPC · Esc Jeda
      </footer>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { FACTIONS, RIVAL_TITAN_ORDER, type FactionId, type GameMode } from './game/data';
import {
  craftCompressedPlate,
  craftTier1Weapon,
  createInitialInventory,
  donateOreForEnergy,
  exchangeDustForCatalyst,
  loadSaveState,
  persistSaveState,
  resolveOverTemper,
  sellOre,
  type InventoryState,
  type OverTemperOutcome,
} from './game/rules';
import { O2GameEngine, type HudSnapshot } from './game/engine';
import { TitleScreen } from './components/TitleScreen';
import { HudOverlay } from './components/HudOverlay';
import { HubPanel } from './components/HubPanel';
import { StatusModals } from './components/StatusModals';

export default function App() {
  const saved = useRef(loadSaveState());
  const initValuesRef = useRef({
    faction: (saved.current?.faction ?? 'FER') as FactionId,
    jobId: saved.current?.jobId ?? FACTIONS[(saved.current?.faction ?? 'FER') as FactionId].defaultJobId,
    inventory: saved.current?.inventory ?? createInitialInventory(),
    muted: saved.current?.muted ?? false,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<O2GameEngine | null>(null);
  const hubOpenRef = useRef(false);

  const [faction, setFaction] = useState<FactionId>(initValuesRef.current.faction);
  const [jobId, setJobId] = useState<string>(initValuesRef.current.jobId);
  const [rivalFaction, setRivalFaction] = useState<FactionId>(RIVAL_TITAN_ORDER[initValuesRef.current.faction]);
  const [muted, setMuted] = useState<boolean>(initValuesRef.current.muted);
  const [hubOpen, setHubOpen] = useState<boolean>(false);
  const [hubLog, setHubLog] = useState<string[]>([]);
  const [snap, setSnap] = useState<HudSnapshot | null>(null);

  const saveCurrent = useCallback((f: FactionId, j: string, inv: InventoryState, m: boolean) => {
    persistSaveState({ faction: f, jobId: j, inventory: inv, muted: m });
  }, []);

  const factionRef = useRef(faction);
  const jobIdRef = useRef(jobId);
  const mutedRef = useRef(muted);
  const saveRef = useRef(saveCurrent);
  factionRef.current = faction;
  jobIdRef.current = jobId;
  mutedRef.current = muted;
  hubOpenRef.current = hubOpen;
  saveRef.current = saveCurrent;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const init = initValuesRef.current;

    const engine = new O2GameEngine(canvas, init.faction, init.jobId, init.inventory, init.muted, {
      onSnapshot: (nextSnap) => setSnap(nextSnap),
      onInventoryChange: (inv) => {
        saveRef.current(factionRef.current, jobIdRef.current, inv, mutedRef.current);
      },
      onOpenHubRequested: () => {
        setHubOpen((prev) => {
          const next = !prev;
          engine.setHubOpen(next);
          return next;
        });
      },
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const modeParam = params.get('mode') === 'monolith' ? 'monolith' : 'hunting';
      engine.startGame(modeParam);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const appendLog = useCallback((msg: string) => {
    setHubLog((prev) => [msg, ...prev].slice(0, 5));
  }, []);

  const handleSelectFaction = useCallback(
    (nextFaction: FactionId) => {
      const nextJob = FACTIONS[nextFaction].defaultJobId;
      setFaction(nextFaction);
      setJobId(nextJob);
      setRivalFaction(RIVAL_TITAN_ORDER[nextFaction]);
      engineRef.current?.setSelection(nextFaction, nextJob);
      if (engineRef.current) {
        saveCurrent(nextFaction, nextJob, engineRef.current.inventory, mutedRef.current);
      }
    },
    [saveCurrent]
  );

  const handleSelectJob = useCallback(
    (nextJobId: string) => {
      setJobId(nextJobId);
      engineRef.current?.setSelection(factionRef.current, nextJobId);
      if (engineRef.current) {
        saveCurrent(factionRef.current, nextJobId, engineRef.current.inventory, mutedRef.current);
      }
    },
    [saveCurrent]
  );

  const handleStart = useCallback((mode: GameMode) => {
    (document.activeElement as HTMLElement | null)?.blur();
    setHubOpen(false);
    engineRef.current?.startGame(mode);
  }, []);

  const handleSwitchMode = useCallback((mode: GameMode) => {
    (document.activeElement as HTMLElement | null)?.blur();
    setHubOpen(false);
    engineRef.current?.switchMode(mode);
  }, []);

  const handleToggleHub = useCallback(() => {
    setHubOpen((prev) => {
      const next = !prev;
      engineRef.current?.setHubOpen(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      if (engineRef.current) {
        saveCurrent(factionRef.current, jobIdRef.current, engineRef.current.inventory, next);
      }
      return next;
    });
  }, [saveCurrent]);

  const handleTogglePause = useCallback(() => {
    setHubOpen(false);
    engineRef.current?.setHubOpen(false);
    engineRef.current?.togglePause();
  }, []);

  const applyInventoryUpdate = useCallback(
    (inv: InventoryState) => {
      engineRef.current?.setInventory(inv);
      saveCurrent(factionRef.current, jobIdRef.current, inv, mutedRef.current);
    },
    [saveCurrent]
  );

  const handleCraftPlate = useCallback(
    (count: number) => {
      const engine = engineRef.current;
      if (!engine) return;
      const res = craftCompressedPlate(engine.inventory, count);
      engine.playSoundCraft(res.ok);
      if (res.ok) {
        applyInventoryUpdate(res.inventory);
        appendLog(`Craft berhasil: +${count} Compressed Ore Plate`);
      } else {
        appendLog(`Gagal: ${res.reason}`);
      }
    },
    [appendLog, applyInventoryUpdate]
  );

  const handleCraftWeapon = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const res = craftTier1Weapon(engine.inventory);
    engine.playSoundCraft(res.ok);
    if (res.ok && res.grade) {
      applyInventoryUpdate(res.inventory);
      const upgraded = res.inventory.weaponGrade === res.grade.grade;
      appendLog(
        `Tempa Senjata T1 → ${res.grade.grade} (×${res.grade.statMult.toFixed(2)})${upgraded ? ' [dipasang!]' : ''}`
      );
    } else {
      appendLog(`Gagal: ${res.reason}`);
    }
  }, [appendLog, applyInventoryUpdate]);

  const handleSellOre = useCallback(
    (kind: 'ore_t1' | 'ore_t2', amount: number) => {
      const engine = engineRef.current;
      if (!engine) return;
      const res = sellOre(engine.inventory, kind, amount);
      engine.playSoundCraft(res.ok);
      if (res.ok) {
        const gained = res.inventory.o2Coin - engine.inventory.o2Coin;
        applyInventoryUpdate(res.inventory);
        appendLog(`Jual ${amount} ${kind} → +${gained.toLocaleString('id-ID')} O2-Coin`);
      } else {
        appendLog(`Gagal: ${res.reason}`);
      }
    },
    [appendLog, applyInventoryUpdate]
  );

  const handleDonateOre = useCallback(
    (kind: 'ore_t1' | 'ore_t2', amount: number) => {
      const engine = engineRef.current;
      if (!engine) return;
      const res = donateOreForEnergy(engine.inventory, kind, amount);
      engine.playSoundCraft(res.ok);
      if (res.ok) {
        const gained = res.inventory.o2Energy - engine.inventory.o2Energy;
        applyInventoryUpdate(res.inventory);
        appendLog(`Donasi ${amount} ${kind} → +${gained} O2-Energy`);
      } else {
        appendLog(`Gagal: ${res.reason}`);
      }
    },
    [appendLog, applyInventoryUpdate]
  );

  const handleExchangeDust = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const res = exchangeDustForCatalyst(engine.inventory);
    engine.playSoundCraft(res.ok);
    if (res.ok) {
      applyInventoryUpdate(res.inventory);
      appendLog('Tukar 10 Temper Dust → +1 Minor Protector Catalyst!');
    } else {
      appendLog(`Gagal: ${res.reason}`);
    }
  }, [appendLog, applyInventoryUpdate]);

  const handleAttemptOverTemper = useCallback(
    (useCatalyst: boolean): OverTemperOutcome | null => {
      const engine = engineRef.current;
      if (!engine) return null;
      const res = resolveOverTemper(engine.inventory, useCatalyst);
      if (!res.ok || !res.outcome) {
        appendLog(`Gagal: ${res.reason}`);
        return null;
      }
      engine.playSoundTemper(res.outcome);
      applyInventoryUpdate(res.inventory);

      if (res.outcome === 'success') {
        appendLog(`SUKSES! Senjata naik +${res.prevLevel} → +${res.nextLevel}`);
      } else if (res.outcome === 'stay') {
        appendLog(`Gagal (Tetap +${res.nextLevel}) · +1 Temper Dust`);
      } else if (res.outcome === 'downgrade') {
        appendLog(`Turun +${res.prevLevel} → +${res.nextLevel} · +1 Temper Dust`);
      } else if (res.outcome === 'protected') {
        appendLog(`TERLINDUNGI Catalyst! Pecah dicegah (+${res.nextLevel}) · +1 Dust`);
      } else {
        appendLog(`PECAH! Senjata retak ke +0 · +1 Temper Dust`);
      }
      return res.outcome;
    },
    [appendLog, applyInventoryUpdate]
  );

  const handleSelectRivalTitan = useCallback((f: FactionId) => {
    setRivalFaction(f);
    engineRef.current?.setRivalTitan(f);
  }, []);

  const handleResetSave = useCallback(() => {
    const fresh = createInitialInventory();
    applyInventoryUpdate(fresh);
    setHubLog(['Progres lokal di-reset ke starter kit.']);
    engineRef.current?.restartCurrentMode();
  }, [applyInventoryUpdate]);

  const registerMinimap = useCallback((el: HTMLCanvasElement | null) => {
    engineRef.current?.setMinimapCanvas(el);
  }, []);

  const handleVirtualMove = useCallback((dx: number, dy: number) => {
    engineRef.current?.setVirtualMove(dx, dy);
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden">
      {/* Isolated Full-Bleed Canvas2D Viewport */}
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="block w-full h-full cursor-crosshair"
        aria-label="Arena game OXIDE & ORISON"
      />

      {snap?.phase === 'title' && (
        <TitleScreen
          selectedFaction={faction}
          selectedJobId={jobId}
          onSelectFaction={handleSelectFaction}
          onSelectJob={handleSelectJob}
          onStart={handleStart}
        />
      )}

      {snap && snap.phase !== 'title' && (
        <HudOverlay
          snap={snap}
          hubOpen={hubOpen}
          onSwitchMode={handleSwitchMode}
          onToggleHub={handleToggleHub}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
          onTriggerSkill={(slot) => engineRef.current?.triggerSkill(slot)}
          onTriggerMobility={() => engineRef.current?.triggerMobility()}
          onCycleTarget={() => engineRef.current?.cycleTarget()}
          onVirtualMove={handleVirtualMove}
          registerMinimap={registerMinimap}
        />
      )}

      {snap && hubOpen && snap.phase === 'playing' && (
        <HubPanel
          faction={snap.faction}
          rivalFaction={rivalFaction}
          inventory={snap.inventory}
          lastLog={hubLog}
          onClose={handleToggleHub}
          onCraftPlate={handleCraftPlate}
          onCraftWeapon={handleCraftWeapon}
          onSellOre={handleSellOre}
          onDonateOre={handleDonateOre}
          onAttemptOverTemper={handleAttemptOverTemper}
          onExchangeDust={handleExchangeDust}
          onSelectRivalTitan={handleSelectRivalTitan}
          onDeployMonolith={() => handleSwitchMode('monolith')}
        />
      )}

      {snap && (snap.phase === 'paused' || snap.phase === 'victory' || snap.phase === 'defeat') && (
        <StatusModals
          snap={snap}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.restartCurrentMode()}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
          onOpenHub={() => {
            engineRef.current?.switchMode('hunting');
            setHubOpen(true);
            engineRef.current?.setHubOpen(true);
          }}
          onResetSave={handleResetSave}
        />
      )}
    </main>
  );
}

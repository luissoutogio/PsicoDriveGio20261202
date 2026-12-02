import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eye, Radio, RotateCcw } from 'lucide-react';
import { computeReactionStats, type DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  evaluateConcentrationIndex,
  evaluateMonotonyVigilance,
  generateCscConcentratedGrid,
  type CscGridCell,
} from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  initialMode?: VigilMode;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

type VigilMode = 'monotony' | 'd2_concentrated';
const MONOTONY_STEPS = 24;
const MONOTONY_TARGETS = new Set([3, 8, 11, 15, 19, 22]); // 3 in 1st half (<=12), 3 in 2nd half (>12)

export function VigilanceMonotonyTest({
  soundEnabled,
  initialMode = 'monotony',
  onComplete,
  onAbort,
}: Props) {
  const [mode, setMode] = useState<VigilMode>(initialMode);

  // --- MONOTONY STATE ---
  const [stepNum, setStepNum] = useState(0);
  const [isRarePulse, setIsRarePulse] = useState(false);
  const [monotonyMsg, setMonotonyMsg] = useState(
    'Observe o pulso contínuo. Prima ESPAÇO apenas quando ocorrer um SALTO AMBAR DUPLO.'
  );
  const stepRef = useRef(0);
  const rareActiveRef = useRef(false);
  const rareSpawnTsRef = useRef(0);
  const hitThisPulseRef = useRef(false);
  const vigilMetricsRef = useRef({
    h1Hits: 0,
    h2Hits: 0,
    falseAlarms: 0,
    rts: [] as number[],
  });

  // --- CSC CONCENTRATION STATE ---
  const [d2Grid, setD2Grid] = useState<CscGridCell[]>(() => generateCscConcentratedGrid(36));
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [d2RemainingSec, setD2RemainingSec] = useState(40);
  const d2StartRef = useRef(performance.now());
  const d2SubmittedRef = useRef(false);

  const d2TargetsCount = useMemo(
    () => d2Grid.filter((c) => c.isTarget).length,
    [d2Grid]
  );

  // Monotony timer loop
  useEffect(() => {
    if (mode !== 'monotony') return;
    stepRef.current = 0;
    vigilMetricsRef.current = { h1Hits: 0, h2Hits: 0, falseAlarms: 0, rts: [] };

    const intervalId = window.setInterval(() => {
      const nextStep = stepRef.current + 1;
      if (nextStep > MONOTONY_STEPS) {
        window.clearInterval(intervalId);
        const m = vigilMetricsRef.current;
        const evalV = evaluateMonotonyVigilance(m.h1Hits, 3, m.h2Hits, 3, m.falseAlarms);
        const stats = computeReactionStats(m.rts);
        onComplete({
          id: `vigil-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'vigilance_monotony',
          testName: 'Resistência à Monotonia / Vigilância (Sinal Raro)',
          primaryMetricLabel: 'Vigilância Global',
          primaryMetricValue: `${evalV.overallPct.toFixed(1)}%`,
          secondaryMetricLabel: 'Queda Fadiga (1.ª→2.ª)',
          secondaryMetricValue: `${evalV.fatigueDropPct > 0 ? '-' : ''}${Math.abs(evalV.fatigueDropPct)}% · ${m.falseAlarms} FA`,
          accuracyPct: evalV.overallPct,
          meanReactionMs: stats.meanMs || null,
          errors: 6 - (m.h1Hits + m.h2Hits) + m.falseAlarms,
          trialsCompleted: MONOTONY_STEPS,
          inputSource: 'Espaço / Vigilância Contínua',
          rawSamplesMs: [...m.rts],
        });
        return;
      }

      stepRef.current = nextStep;
      setStepNum(nextStep);
      const rare = MONOTONY_TARGETS.has(nextStep);
      rareActiveRef.current = rare;
      hitThisPulseRef.current = false;
      setIsRarePulse(rare);
      if (rare) {
        rareSpawnTsRef.current = performance.now();
        playBuzzerTone(soundEnabled, 'cue');
      }
    }, 1150);

    return () => window.clearInterval(intervalId);
  }, [mode, onComplete, soundEnabled]);

  const handleMonotonyPress = useCallback(() => {
    if (mode !== 'monotony') return;
    if (rareActiveRef.current && !hitThisPulseRef.current) {
      hitThisPulseRef.current = true;
      const rt = Math.round(performance.now() - rareSpawnTsRef.current);
      vigilMetricsRef.current.rts.push(rt);
      if (stepRef.current <= MONOTONY_STEPS / 2) {
        vigilMetricsRef.current.h1Hits += 1;
      } else {
        vigilMetricsRef.current.h2Hits += 1;
      }
      playBuzzerTone(soundEnabled, 'hit');
      setMonotonyMsg(`Anomalia detetada em ${rt} ms!`);
    } else if (!rareActiveRef.current) {
      vigilMetricsRef.current.falseAlarms += 1;
      playBuzzerTone(soundEnabled, 'error');
      setMonotonyMsg('Falso Alarme (+1 erro comissão): sinal era rotineiro.');
    }
  }, [mode, soundEnabled]);

  const submitD2 = useCallback(() => {
    if (d2SubmittedRef.current) return;
    d2SubmittedRef.current = true;
    let hits = 0;
    let falseAlarms = 0;
    for (const id of selectedIds) {
      const cell = d2Grid.find((c) => c.id === id);
      if (cell?.isTarget) hits += 1;
      else falseAlarms += 1;
    }
    const elapsedMs = Math.round(performance.now() - d2StartRef.current);
    const res = evaluateConcentrationIndex(d2TargetsCount, hits, falseAlarms);
    onComplete({
      id: `csc-${Date.now()}`,
      timestampIso: new Date().toISOString(),
      testId: 'vigilance_monotony',
      testName: 'Atenção Concentrada Seletiva (CSC)',
      primaryMetricLabel: 'Índice Concentração (IC)',
      primaryMetricValue: `${res.concentrationIndexPct.toFixed(1)}%`,
      secondaryMetricLabel: 'Acertos / Omissões / FA',
      secondaryMetricValue: `${hits}/${d2TargetsCount} · ${res.omissions} om · ${falseAlarms} FA`,
      accuracyPct: res.concentrationIndexPct,
      meanReactionMs: Math.round(elapsedMs / Math.max(1, hits)),
      errors: res.omissions + falseAlarms,
      trialsCompleted: d2Grid.length,
      inputSource: 'Cancelamento Seletivo CSC (Ecrã / Rato)',
    });
  }, [d2Grid, d2TargetsCount, onComplete, selectedIds]);

  // D2 countdown timer
  useEffect(() => {
    if (mode !== 'd2_concentrated') return;
    d2StartRef.current = performance.now();
    d2SubmittedRef.current = false;
    const id = window.setInterval(() => {
      setD2RemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          submitD2();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, submitD2]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      if (mode === 'monotony' && e.key === ' ') {
        e.preventDefault();
        handleMonotonyPress();
      } else if (mode === 'd2_concentrated' && e.key === 'Enter') {
        e.preventDefault();
        submitD2();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleMonotonyPress, mode, onAbort, submitD2]);

  const switchMode = (next: VigilMode) => {
    if (next === mode) return;
    setMode(next);
    if (next === 'd2_concentrated') {
      setD2Grid(generateCscConcentratedGrid(36));
      setSelectedIds([]);
      setD2RemainingSec(40);
    }
  };

  const toggleD2Cell = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const renderMarks = (count: number) => (
    <span className="h-3 flex items-center justify-center gap-1">
      {Array.from({ length: count }).map((_, i) => (
        <span key={i} className="w-1.5 h-1.5 rounded-full bg-amber-300" />
      ))}
    </span>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-5">
          <div className="inline-flex rounded-lg border border-slate-700 bg-[#070E1A] p-0.5">
            <button
              type="button"
              onClick={() => switchMode('monotony')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                mode === 'monotony'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              Resistência à Monotonia (Vigilância)
            </button>
            <button
              type="button"
              onClick={() => switchMode('d2_concentrated')}
              data-testid="vigilance-mode-d2"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                mode === 'd2_concentrated'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Atenção Concentrada (CSC)
            </button>
          </div>

          {mode === 'monotony' ? (
            <>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Pulso</div>
                <div className="text-xl font-mono font-semibold text-white tabular-nums">
                  {stepNum} / {MONOTONY_STEPS}
                </div>
              </div>
              <div className="h-8 w-px bg-slate-800" />
              <div className="text-sm text-slate-300">{monotonyMsg}</div>
            </>
          ) : (
            <>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Tempo CSC</div>
                <div className="text-xl font-mono font-semibold text-white tabular-nums">
                  {d2RemainingSec}s
                </div>
              </div>
              <div className="h-8 w-px bg-slate-800" />
              <div className="text-sm text-slate-300">
                Assinale apenas os <strong className="text-[#00B4FF]">Quadrados (□)</strong> com exatamente{' '}
                <strong className="text-amber-300">2 marcas no total</strong>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onAbort}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/70 rounded-lg whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Abortar (Esc)
        </button>
      </div>

      {mode === 'monotony' ? (
        <div className="flex flex-col items-center justify-center min-h-[340px] bg-gradient-to-b from-[#0F1928] to-[#050A14] border border-slate-800 rounded-xl p-6 gap-6">
          <div className="relative w-56 h-56 rounded-full border-2 border-slate-700 flex items-center justify-center">
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i * 30 - 90) * (Math.PI / 180);
              const x = 110 + Math.cos(angle) * 86;
              const y = 110 + Math.sin(angle) * 86;
              const isCurrent = stepNum % 12 === i;
              return (
                <div
                  key={i}
                  className={`absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border transition-all ${
                    isCurrent
                      ? isRarePulse
                        ? 'bg-amber-400 border-white scale-150 shadow-[0_0_24px_rgba(245,158,11,0.8)]'
                        : 'bg-cyan-500/80 border-cyan-200 scale-110'
                      : 'bg-slate-800 border-slate-700'
                  }`}
                  style={{ left: `${x}px`, top: `${y}px` }}
                />
              );
            })}
            <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">
              VIGILÂNCIA
            </span>
          </div>

          <button
            type="button"
            onClick={handleMonotonyPress}
            className="px-8 py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors"
          >
            DETETEI SALTO ÂMBAR (ESPAÇO)
          </button>
        </div>
      ) : (
        <div className="p-6 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono text-slate-400">
              Regra CSC: Quadrado (□) + 2 marcas (2 acima, 2 abaixo ou 1+1). Ignore losangos (◇) e quadrados com 1, 3 ou 4 marcas.
            </span>
            <button
              type="button"
              onClick={submitD2}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4" />
              Finalizar Grelha CSC (Enter)
            </button>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-9 gap-2.5">
            {d2Grid.map((cell) => {
              const selected = selectedIds.includes(cell.id);
              return (
                <button
                  key={cell.id}
                  type="button"
                  onClick={() => toggleD2Cell(cell.id)}
                  className={`py-2.5 px-2 rounded-lg border flex flex-col items-center justify-center gap-1 transition-colors ${
                    selected
                      ? 'bg-[#00B4FF]/20 border-[#00B4FF] text-white'
                      : 'bg-[#0C1524] hover:bg-[#13223A] border-slate-800 text-slate-200'
                  }`}
                >
                  {renderMarks(cell.topMarks)}
                  <div className="h-6 flex items-center justify-center">
                    <span
                      className={`inline-block border-2 ${
                        cell.shape === 'square'
                          ? 'w-4 h-4 border-current rounded-[2px]'
                          : 'w-3.5 h-3.5 border-current rotate-45'
                      }`}
                    />
                  </div>
                  {renderMarks(cell.bottomMarks)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Radar, RotateCcw } from 'lucide-react';
import type { DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  createMotArenaBalls,
  evaluateMotRecall,
  stepMotBalls,
  type MotBall,
} from '../../utils/clinicalTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  initialMode?: MotUfovMode;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

type MotUfovMode = 'mot' | 'ufov';
type MotPhase = 'cue' | 'track' | 'select';
const MOT_ROUNDS = 4;
const UFOV_ROUNDS = 8;

const SECTORS = [
  { id: 0, label: 'Norte (0°)', angleDeg: -90 },
  { id: 1, label: 'Nordeste (45°)', angleDeg: -45 },
  { id: 2, label: 'Este (90°)', angleDeg: 0 },
  { id: 3, label: 'Sudeste (135°)', angleDeg: 45 },
  { id: 4, label: 'Sul (180°)', angleDeg: 90 },
  { id: 5, label: 'Sudoeste (225°)', angleDeg: 135 },
  { id: 6, label: 'Oeste (270°)', angleDeg: 180 },
  { id: 7, label: 'Noroeste (315°)', angleDeg: -135 },
];

export function MotUfovTest({
  soundEnabled,
  initialMode = 'mot',
  onComplete,
  onAbort,
}: Props) {
  const [mode, setMode] = useState<MotUfovMode>(initialMode);

  // --- MOT STATE ---
  const [motRound, setMotRound] = useState(1);
  const [motPhase, setMotPhase] = useState<MotPhase>('cue');
  const [balls, setBalls] = useState<MotBall[]>(() => createMotArenaBalls(8, 3, 640, 340, 125));
  const [selectedBallIds, setSelectedBallIds] = useState<number[]>([]);
  const motAccsRef = useRef<number[]>([]);
  const motErrsRef = useRef(0);
  const motArenaRef = useRef<MotBall[]>(balls);

  // --- UFOV STATE ---
  const [ufovRound, setUfovRound] = useState(1);
  const [ufovFlashing, setUfovFlashing] = useState(true);
  const [centerStim, setCenterStim] = useState<'CARRO' | 'CAMIÃO'>('CARRO');
  const [periphSector, setPeriphSector] = useState(0);
  const [chosenCenter, setChosenCenter] = useState<'CARRO' | 'CAMIÃO' | null>(null);
  const ufovHitsRef = useRef(0);
  const ufovErrorsRef = useRef(0);
  const ufovRtsRef = useRef<number[]>([]);
  const ufovStartTsRef = useRef(performance.now());

  const startMotRound = useCallback((roundNum: number) => {
    const targetCount = roundNum >= 3 ? 4 : 3;
    const speed = 115 + roundNum * 25;
    const initial = createMotArenaBalls(8, targetCount, 640, 340, speed);
    motArenaRef.current = initial;
    setBalls(initial);
    setSelectedBallIds([]);
    setMotRound(roundNum);
    setMotPhase('cue');
  }, []);

  const startUfovRound = useCallback((roundNum: number) => {
    const cStim: 'CARRO' | 'CAMIÃO' = Math.random() < 0.5 ? 'CARRO' : 'CAMIÃO';
    const sector = Math.floor(Math.random() * 8);
    setCenterStim(cStim);
    setPeriphSector(sector);
    setChosenCenter(null);
    setUfovRound(roundNum);
    setUfovFlashing(true);
    ufovStartTsRef.current = performance.now();
  }, []);

  // MOT Cue -> Track -> Select timer + smooth rAF motion
  useEffect(() => {
    if (mode !== 'mot') return;

    if (motPhase === 'cue') {
      const id = window.setTimeout(() => setMotPhase('track'), 2000);
      return () => window.clearTimeout(id);
    }

    if (motPhase === 'track') {
      let lastTs = performance.now();
      let rafId = 0;
      const tick = (now: number) => {
        const dt = (now - lastTs) / 1000;
        lastTs = now;
        const nextBalls = stepMotBalls(motArenaRef.current, dt, 640, 340, 20);
        motArenaRef.current = nextBalls;
        setBalls(nextBalls);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      const stopId = window.setTimeout(() => {
        cancelAnimationFrame(rafId);
        setMotPhase('select');
        playBuzzerTone(soundEnabled, 'cue');
      }, 4200);
      return () => {
        cancelAnimationFrame(rafId);
        window.clearTimeout(stopId);
      };
    }
  }, [mode, motPhase, soundEnabled]);

  // UFOV flash duration timer (decreases gently with rounds for metrological sensitivity)
  useEffect(() => {
    if (mode !== 'ufov' || !ufovFlashing) return;
    const exposureMs = Math.max(180, 420 - ufovRound * 25);
    const id = window.setTimeout(() => setUfovFlashing(false), exposureMs);
    return () => window.clearTimeout(id);
  }, [mode, ufovFlashing, ufovRound]);

  const targetCount = motRound >= 3 ? 4 : 3;

  const toggleBallSelect = (id: number) => {
    if (motPhase !== 'select') return;
    setSelectedBallIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= targetCount) return prev;
      return [...prev, id];
    });
  };

  const confirmMotSelection = () => {
    const res = evaluateMotRecall(balls, selectedBallIds);
    motAccsRef.current.push(res.accuracyPct);
    motErrsRef.current += res.falseAlarms + (res.totalTargets - res.hits);
    playBuzzerTone(soundEnabled, res.falseAlarms === 0 ? 'hit' : 'error');

    if (motRound >= MOT_ROUNDS) {
      const meanAcc = Number(
        (motAccsRef.current.reduce((a, b) => a + b, 0) / motAccsRef.current.length).toFixed(1)
      );
      const estCapacity = Number(((meanAcc / 100) * 3.5).toFixed(1));
      onComplete({
        id: `mot-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        testId: 'mot_ufov',
        testName: 'Rastreio Dinâmico Múltiplo (MOT)',
        primaryMetricLabel: 'Precisão Rastreio 8 Alvos',
        primaryMetricValue: `${meanAcc.toFixed(1)}%`,
        secondaryMetricLabel: 'Capacidade Dividida / Erros',
        secondaryMetricValue: `${estCapacity} alvos · ${motErrsRef.current} err`,
        accuracyPct: meanAcc,
        meanReactionMs: null,
        errors: motErrsRef.current,
        trialsCompleted: MOT_ROUNDS,
        inputSource: 'Rastreio Dinâmico MOT (3–4 Alvos / 8 Esferas)',
      });
    } else {
      startMotRound(motRound + 1);
    }
  };

  const handleUfovSectorPick = (sectorId: number) => {
    if (!chosenCenter || ufovFlashing) return;
    const rt = Math.round(performance.now() - ufovStartTsRef.current);
    ufovRtsRef.current.push(rt);
    const ok = chosenCenter === centerStim && sectorId === periphSector;
    if (ok) ufovHitsRef.current += 1;
    else ufovErrorsRef.current += 1;
    playBuzzerTone(soundEnabled, ok ? 'hit' : 'error');

    if (ufovRound >= UFOV_ROUNDS) {
      const pct = Number(((ufovHitsRef.current / UFOV_ROUNDS) * 100).toFixed(1));
      const meanRt = Math.round(
        ufovRtsRef.current.reduce((a, b) => a + b, 0) / Math.max(1, ufovRtsRef.current.length)
      );
      onComplete({
        id: `ufov-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        testId: 'mot_ufov',
        testName: 'Campo Visual Funcional (CVF · Central + Periférica)',
        primaryMetricLabel: 'Cobertura Campo Útil',
        primaryMetricValue: `${pct.toFixed(1)}%`,
        secondaryMetricLabel: 'Acertos / Velocidade Dividida',
        secondaryMetricValue: `${ufovHitsRef.current}/${UFOV_ROUNDS} · ${meanRt} ms`,
        accuracyPct: pct,
        meanReactionMs: meanRt,
        errors: ufovErrorsRef.current,
        trialsCompleted: UFOV_ROUNDS,
        inputSource: 'Dupla Tarefa CVF (8 Setores Radiais)',
        rawSamplesMs: [...ufovRtsRef.current],
      });
    } else {
      startUfovRound(ufovRound + 1);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAbort();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onAbort]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex rounded-lg border border-slate-700 bg-[#070E1A] p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => {
                setMode('mot');
                motAccsRef.current = [];
                motErrsRef.current = 0;
                startMotRound(1);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                mode === 'mot'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Radar className="w-3.5 h-3.5" />
              MOT (Rastreio Múltiplo)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('ufov');
                ufovHitsRef.current = 0;
                ufovErrorsRef.current = 0;
                ufovRtsRef.current = [];
                startUfovRound(1);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                mode === 'ufov'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              CVF (Campo Visual Funcional)
            </button>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Ensaio</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {mode === 'mot' ? `${motRound} / ${MOT_ROUNDS}` : `${ufovRound} / ${UFOV_ROUNDS}`}
            </div>
          </div>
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

      {mode === 'mot' ? (
        <div className="p-6 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col items-center gap-4">
          <div className="w-full max-w-[640px] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="text-[#00B4FF]">
              {motPhase === 'cue' && `MEMORIZE os ${targetCount} alvos iluminados a Âmbar...`}
              {motPhase === 'track' && 'ACOMPANHE os mesmos alvos em movimento!'}
              {motPhase === 'select' &&
                `CLIQUE nos ${targetCount} alvos que seguiu (${selectedBallIds.length}/${targetCount})`}
            </span>
            {motPhase === 'select' && (
              <button
                type="button"
                disabled={selectedBallIds.length !== targetCount}
                onClick={confirmMotSelection}
                className="px-4 py-1.5 rounded-lg bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold"
              >
                Confirmar Alvos
              </button>
            )}
          </div>

          <div
            className="relative rounded-xl border border-slate-700 bg-[#0B1422] overflow-hidden"
            style={{ width: 640, height: 340, maxWidth: '100%' }}
          >
            {balls.map((b) => {
              const showAsCue = motPhase === 'cue' && b.isTarget;
              const isPicked = selectedBallIds.includes(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={motPhase !== 'select'}
                  onClick={() => toggleBallSelect(b.id)}
                  className={`absolute w-10 h-10 -ml-5 -mt-5 rounded-full border-2 font-mono text-xs font-bold transition-colors ${
                    showAsCue
                      ? 'bg-amber-400 border-white text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.7)]'
                      : isPicked
                      ? 'bg-[#00B4FF] border-white text-slate-950'
                      : 'bg-cyan-900/70 border-cyan-500/60 text-cyan-200 hover:border-white'
                  }`}
                  style={{ left: b.x, top: b.y }}
                  aria-label={`Esfera ${b.id + 1}`}
                >
                  {isPicked ? '✓' : ''}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col items-center gap-5 max-w-3xl mx-auto w-full">
          <div className="text-xs font-mono text-slate-300">
            {ufovFlashing
              ? 'OBSERVE O CENTRO E O FLANCO PERIFÉRICO...'
              : !chosenCenter
              ? '1. Qual foi o veículo no centro?'
              : '2. Em que direção radial surgiu o flash periférico?'}
          </div>

          <div className="relative w-72 h-72 rounded-full border border-slate-700 bg-[#0B1422] flex items-center justify-center">
            {SECTORS.map((s) => {
              const rad = (s.angleDeg * Math.PI) / 180;
              const x = 144 + Math.cos(rad) * 114;
              const y = 144 + Math.sin(rad) * 114;
              const isFlash = ufovFlashing && s.id === periphSector;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={ufovFlashing || !chosenCenter}
                  onClick={() => handleUfovSectorPick(s.id)}
                  className={`absolute w-8 h-8 -ml-4 -mt-4 rounded-full border text-[10px] font-mono font-bold transition-all ${
                    isFlash
                      ? 'bg-amber-400 border-white text-slate-950 scale-125 shadow-[0_0_20px_rgba(251,191,36,0.9)]'
                      : !ufovFlashing && chosenCenter
                      ? 'bg-slate-800 hover:bg-[#00B4FF] hover:text-slate-950 border-slate-600 text-slate-300'
                      : 'bg-slate-900 border-slate-800 text-slate-600'
                  }`}
                  style={{ left: x, top: y }}
                  title={s.label}
                >
                  {s.id + 1}
                </button>
              );
            })}

            <div className="px-4 py-2 rounded-lg bg-[#070E1A] border border-slate-700 font-mono text-sm font-bold text-white">
              {ufovFlashing ? centerStim : chosenCenter ?? '?'}
            </div>
          </div>

          {!ufovFlashing && !chosenCenter && (
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setChosenCenter('CARRO')}
                className="px-6 py-3 rounded-lg bg-[#0C1524] hover:bg-[#142540] border border-slate-700 text-white font-semibold text-sm"
              >
                Centro: CARRO
              </button>
              <button
                type="button"
                onClick={() => setChosenCenter('CAMIÃO')}
                className="px-6 py-3 rounded-lg bg-[#0C1524] hover:bg-[#142540] border border-slate-700 text-white font-semibold text-sm"
              >
                Centro: CAMIÃO
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

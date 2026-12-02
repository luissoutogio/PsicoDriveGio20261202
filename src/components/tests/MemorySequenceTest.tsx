import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Check,
  Construction,
  Eye,
  Flame,
  Flashlight,
  Gauge,
  Hammer,
  HardHat,
  HeartPulse,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  ShieldCheck,
  TrafficCone,
  Wrench,
} from 'lucide-react';
import {
  ARCADE_BUTTONS,
  computeReactionStats,
  DESK_22MM_ALL_COLORS,
  generateMemorySequence,
  type ArcadeButtonSpec,
  type DiagnosticSessionRecord,
} from '../../utils/diagnostics';
import { MEMORY_OBJECT_CATALOG, MEMORY_OBJECT_SCENES } from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface MemorySequenceTestProps {
  soundEnabled: boolean;
  initialMode?: MemoryMode;
  initialUseAllTenColors?: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

type MemoryMode = 'colors' | 'objects';
const MAX_LEVEL = 5; // Color sequence lengths 3, 4, 5, 6, 7

function renderObjectGlyph(id: string, sizeClass = 'w-8 h-8') {
  switch (id) {
    case 'semaforo':
      return <TrafficCone className={`${sizeClass} text-amber-400`} />;
    case 'cone':
      return <Construction className={`${sizeClass} text-orange-400`} />;
    case 'extintor':
      return <Flame className={`${sizeClass} text-rose-400`} />;
    case 'chave':
      return <Wrench className={`${sizeClass} text-cyan-400`} />;
    case 'bateria':
      return <BatteryCharging className={`${sizeClass} text-emerald-400`} />;
    case 'capacete':
      return <HardHat className={`${sizeClass} text-yellow-300`} />;
    case 'triangulo':
      return <AlertTriangle className={`${sizeClass} text-red-400`} />;
    case 'kit_medico':
      return <HeartPulse className={`${sizeClass} text-rose-300`} />;
    case 'velocimetro':
      return <Gauge className={`${sizeClass} text-sky-400`} />;
    case 'colete':
      return <ShieldCheck className={`${sizeClass} text-lime-400`} />;
    case 'lanterna':
      return <Flashlight className={`${sizeClass} text-amber-200`} />;
    case 'martelo':
    default:
      return <Hammer className={`${sizeClass} text-slate-200`} />;
  }
}

export function MemorySequenceTest({
  soundEnabled,
  initialMode = 'colors',
  initialUseAllTenColors = false,
  onComplete,
  onAbort,
}: MemorySequenceTestProps) {
  const [mode, setMode] = useState<MemoryMode>(initialMode);

  // --- COLOR SEQUENCE STATE ---
  const [useAllTenColors, setUseAllTenColors] = useState(initialUseAllTenColors);
  const [level, setLevel] = useState(1);
  const [phase, setPhase] = useState<'showing' | 'input'>('showing');
  const [activeColor, setActiveColor] = useState<ArcadeButtonSpec | null>(null);
  const [sequence, setSequence] = useState<number[]>(() => generateMemorySequence(3));
  const [stepIndex, setStepIndex] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Observe a sequência inicial de 3 cores...');

  // --- OBJECTS IN IMAGE STATE ---
  const [sceneIdx, setSceneIdx] = useState(0);
  const [objPhase, setObjPhase] = useState<'study' | 'recall'>('study');
  const [studyRemaining, setStudyRemaining] = useState(MEMORY_OBJECT_SCENES[0].studySeconds);
  const [selectedObjIds, setSelectedObjIds] = useState<string[]>([]);
  const objScoreRef = useRef({ hits: 0, totalTargets: 0, falseAlarms: 0, recallMs: [] as number[] });
  const recallStartTsRef = useRef(0);

  const pool = useAllTenColors ? DESK_22MM_ALL_COLORS : ARCADE_BUTTONS;
  const poolRef = useRef<ArcadeButtonSpec[]>(pool);
  poolRef.current = pool;

  const modeRef = useRef<MemoryMode>(mode);
  modeRef.current = mode;

  const phaseRef = useRef<'showing' | 'input'>('showing');
  const seqRef = useRef<number[]>(sequence);
  const stepRef = useRef(0);
  const levelRef = useRef(1);
  const recallTimesRef = useRef<number[]>([]);
  const lastInputTsRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const playSequence = useCallback((seq: number[], lvl: number) => {
    clearTimers();
    phaseRef.current = 'showing';
    setPhase('showing');
    stepRef.current = 0;
    setStepIndex(0);
    setStatusMsg(`Nível ${lvl}/${MAX_LEVEL} — Memorize ${seq.length} cores...`);

    seq.forEach((btnId, idx) => {
      const startAt = 350 + idx * 820;
      const t1 = window.setTimeout(() => {
        const spec = DESK_22MM_ALL_COLORS.find((b) => b.id === btnId) || null;
        setActiveColor(spec);
        playBuzzerTone(soundEnabled, 'cue');
      }, startAt);

      const t2 = window.setTimeout(() => {
        setActiveColor(null);
      }, startAt + 560);

      timersRef.current.push(t1, t2);
    });

    const endAt = 350 + seq.length * 820 + 120;
    const tDone = window.setTimeout(() => {
      phaseRef.current = 'input';
      setPhase('input');
      lastInputTsRef.current = performance.now();
      setStatusMsg(`Sua vez: repita as ${seq.length} cores nos botões 22mm`);
    }, endAt);
    timersRef.current.push(tDone);
  }, [soundEnabled]);

  useEffect(() => {
    if (mode === 'colors') {
      playSequence(seqRef.current, 1);
    } else {
      clearTimers();
    }
    return () => clearTimers();
  }, [mode, playSequence]);

  // Countdown for object study phase
  useEffect(() => {
    if (mode !== 'objects' || objPhase !== 'study') return;
    if (studyRemaining <= 0) {
      setObjPhase('recall');
      recallStartTsRef.current = performance.now();
      playBuzzerTone(soundEnabled, 'cue');
      return;
    }
    const id = window.setTimeout(() => {
      setStudyRemaining((s) => s - 1);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [mode, objPhase, studyRemaining, soundEnabled]);

  const finishColorTest = useCallback((completedLevels: number, maxSpan: number, errorCount: number) => {
    clearTimers();
    const stats = computeReactionStats(recallTimesRef.current);
    const activeCount = poolRef.current.length;
    onComplete({
      id: `mem-${Date.now()}`,
      timestampIso: new Date().toISOString(),
      testId: 'memory',
      testName: `Memória Visual (${activeCount} cores 22mm)`,
      primaryMetricLabel: 'Sequência Máxima',
      primaryMetricValue: `${maxSpan} cores`,
      secondaryMetricLabel: 'Níveis Concluídos',
      secondaryMetricValue: `${completedLevels}/${MAX_LEVEL}`,
      accuracyPct: Number(((completedLevels / MAX_LEVEL) * 100).toFixed(1)),
      meanReactionMs: stats.meanMs || null,
      errors: errorCount,
      trialsCompleted: completedLevels,
      inputSource: `XIAO ESP32-C3 · ${activeCount}× Botões 22mm (PCF8574)`,
      rawSamplesMs: [...recallTimesRef.current],
    });
  }, [onComplete]);

  const handlePress = useCallback((buttonId: number) => {
    if (modeRef.current !== 'colors' || phaseRef.current !== 'input') return;

    const now = performance.now();
    const intervalMs = Math.round(now - lastInputTsRef.current);
    lastInputTsRef.current = now;
    recallTimesRef.current.push(intervalMs);

    const expected = seqRef.current[stepRef.current];
    const spec = DESK_22MM_ALL_COLORS.find((b) => b.id === buttonId) || null;
    setActiveColor(spec);
    window.setTimeout(() => setActiveColor(null), 180);

    if (buttonId === expected) {
      playBuzzerTone(soundEnabled, 'hit');
      const nextStep = stepRef.current + 1;
      if (nextStep >= seqRef.current.length) {
        const currentLvl = levelRef.current;
        if (currentLvl >= MAX_LEVEL) {
          finishColorTest(MAX_LEVEL, seqRef.current.length, 0);
          return;
        }
        const nextLvl = currentLvl + 1;
        const activePool = poolRef.current;
        const nextSeq = [...seqRef.current, activePool[Math.floor(Math.random() * activePool.length)].id];
        levelRef.current = nextLvl;
        seqRef.current = nextSeq;
        setLevel(nextLvl);
        setSequence(nextSeq);
        playSequence(nextSeq, nextLvl);
      } else {
        stepRef.current = nextStep;
        setStepIndex(nextStep);
        setStatusMsg(`Correto (${nextStep}/${seqRef.current.length}) — continue`);
      }
    } else {
      playBuzzerTone(soundEnabled, 'error');
      const completed = levelRef.current - 1;
      const reachedSpan = completed > 0 ? seqRef.current.length - 1 : 0;
      finishColorTest(completed, reachedSpan, 1);
    }
  }, [finishColorTest, playSequence, soundEnabled]);

  const activeScene = MEMORY_OBJECT_SCENES[sceneIdx];

  const handleConfirmObjects = useCallback(() => {
    if (modeRef.current !== 'objects' || objPhase !== 'recall') return;
    const elapsedMs = Math.round(performance.now() - recallStartTsRef.current);
    objScoreRef.current.recallMs.push(elapsedMs);

    const targetSet = new Set(activeScene.presentIds);
    let hits = 0;
    let falseAlarms = 0;
    for (const id of selectedObjIds) {
      if (targetSet.has(id)) hits += 1;
      else falseAlarms += 1;
    }
    const misses = activeScene.presentIds.length - hits;
    objScoreRef.current.hits += hits;
    objScoreRef.current.totalTargets += activeScene.presentIds.length;
    objScoreRef.current.falseAlarms += falseAlarms;

    playBuzzerTone(soundEnabled, misses === 0 && falseAlarms === 0 ? 'hit' : 'cue');

    if (sceneIdx + 1 >= MEMORY_OBJECT_SCENES.length) {
      const { hits: totHits, totalTargets, falseAlarms: totFA, recallMs } = objScoreRef.current;
      const stats = computeReactionStats(recallMs);
      const netCorrect = Math.max(0, totHits - totFA * 0.5);
      const precisionPct = Number(
        Math.max(0, Math.min(100, (netCorrect / Math.max(1, totalTargets)) * 100)).toFixed(1)
      );
      onComplete({
        id: `mem-obj-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        testId: 'memory',
        testName: 'Memória Visual (Objetos em Imagem)',
        primaryMetricLabel: 'Objetos Evocados',
        primaryMetricValue: `${totHits} / ${totalTargets}`,
        secondaryMetricLabel: 'Falsos Positivos',
        secondaryMetricValue: `${totFA} intrusões`,
        accuracyPct: precisionPct,
        meanReactionMs: stats.meanMs || null,
        errors: totFA + (totalTargets - totHits),
        trialsCompleted: MEMORY_OBJECT_SCENES.length,
        inputSource: 'Ecrã Tátil / Rato / Teclado',
        rawSamplesMs: [...recallMs],
      });
      return;
    }

    const nextIdx = sceneIdx + 1;
    setSceneIdx(nextIdx);
    setObjPhase('study');
    setStudyRemaining(MEMORY_OBJECT_SCENES[nextIdx].studySeconds);
    setSelectedObjIds([]);
  }, [activeScene, objPhase, onComplete, sceneIdx, selectedObjIds, soundEnabled]);

  const toggleObjectChoice = (id: string) => {
    setSelectedObjIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const switchMode = (nextMode: MemoryMode) => {
    if (nextMode === mode) return;
    clearTimers();
    setMode(nextMode);
    if (nextMode === 'colors') {
      const freshSeq = generateMemorySequence(3, Math.random, poolRef.current);
      levelRef.current = 1;
      seqRef.current = freshSeq;
      recallTimesRef.current = [];
      setLevel(1);
      setSequence(freshSeq);
      playSequence(freshSeq, 1);
    } else {
      setSceneIdx(0);
      setObjPhase('study');
      setStudyRemaining(MEMORY_OBJECT_SCENES[0].studySeconds);
      setSelectedObjIds([]);
      objScoreRef.current = { hits: 0, totalTargets: 0, falseAlarms: 0, recallMs: [] };
    }
  };

  const toggleTenColors = () => {
    const nextTen = !useAllTenColors;
    const nextPool = nextTen ? DESK_22MM_ALL_COLORS : ARCADE_BUTTONS;
    poolRef.current = nextPool;
    setUseAllTenColors(nextTen);
    const freshSeq = generateMemorySequence(3, Math.random, nextPool);
    levelRef.current = 1;
    seqRef.current = freshSeq;
    recallTimesRef.current = [];
    setLevel(1);
    setSequence(freshSeq);
    playSequence(freshSeq, 1);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      if (modeRef.current === 'colors') {
        const keyMap: Record<string, number> = {
          '1': 0, '2': 1, '3': 2, '4': 4, '5': 5,
          '6': 6, '7': 7, '8': 8, '9': 9, '0': 10,
        };
        const mapped = keyMap[e.key];
        if (mapped !== undefined && poolRef.current.some((b) => b.id === mapped)) {
          handlePress(mapped);
        }
      } else if (e.key === 'Enter' && objPhase === 'recall') {
        e.preventDefault();
        handleConfirmObjects();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleConfirmObjects, handlePress, objPhase, onAbort]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-5">
          <div className="inline-flex rounded-lg border border-slate-700 bg-[#070E1A] p-0.5">
            <button
              type="button"
              onClick={() => switchMode('colors')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'colors'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Sequência de Cores (22mm)
            </button>
            <button
              type="button"
              onClick={() => switchMode('objects')}
              data-testid="memory-mode-objects"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'objects'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Objetos numa Imagem
            </button>
          </div>

          {mode === 'colors' ? (
            <>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Nível</div>
                <div className="text-xl font-mono font-semibold text-white tabular-nums">
                  {level} / {MAX_LEVEL}
                </div>
              </div>
              <div className="h-8 w-px bg-slate-800" />
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Progresso</div>
                <div className="text-xl font-mono font-semibold text-[#00B4FF] tabular-nums">
                  {phase === 'showing' ? `Exibindo (${sequence.length})` : `${stepIndex} / ${sequence.length}`}
                </div>
              </div>
              <div className="h-8 w-px bg-slate-800" />
              <div className="text-sm text-slate-300">{statusMsg}</div>
            </>
          ) : (
            <>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Imagem</div>
                <div className="text-xl font-mono font-semibold text-white tabular-nums">
                  {sceneIdx + 1} / {MEMORY_OBJECT_SCENES.length}
                </div>
              </div>
              <div className="h-8 w-px bg-slate-800" />
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  {objPhase === 'study' ? 'Tempo Observação' : 'Selecionados'}
                </div>
                <div className="text-xl font-mono font-semibold text-[#00B4FF] tabular-nums">
                  {objPhase === 'study'
                    ? `${studyRemaining} s`
                    : `${selectedObjIds.length} / ${activeScene.presentIds.length}`}
                </div>
              </div>
              <div className="h-8 w-px bg-slate-800" />
              <div className="text-sm text-slate-300">{activeScene.title}</div>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          {mode === 'colors' && (
            <button
              type="button"
              onClick={toggleTenColors}
              className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors duration-75 whitespace-nowrap shrink-0 ${
                useAllTenColors
                  ? 'bg-[#00B4FF]/15 text-[#00B4FF] border-[#00B4FF]/50'
                  : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
            >
              Botões 22mm: {useAllTenColors ? '10 Cores' : '6 Cores Base'}
            </button>
          )}
          <button
            type="button"
            onClick={onAbort}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/70 rounded-lg transition-colors duration-75 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Voltar ao Menu (Esc)
          </button>
        </div>
      </div>

      {mode === 'colors' ? (
        <>
          <div className="flex flex-col items-center justify-center min-h-[320px] bg-gradient-to-b from-[#0F1928] to-[#050A14] border border-slate-800 rounded-xl p-6">
            <div
              className="w-[240px] h-[240px] rounded-full border-4 transition-all duration-100 flex items-center justify-center"
              style={{
                backgroundColor: activeColor ? activeColor.hex : '#0B1422',
                borderColor: activeColor ? '#FFFFFF' : '#1E2E47',
              }}
              data-testid="memory-display-circle"
            >
              {activeColor ? (
                <span
                  className={`text-sm font-mono font-bold px-2.5 py-1 rounded ${
                    activeColor.id === 1 || activeColor.id === 5 || activeColor.id === 4 || activeColor.id === 8
                      ? 'text-slate-950 bg-white/40'
                      : 'text-white bg-black/40'
                  }`}
                >
                  {activeColor.name}
                </span>
              ) : (
                <span className="text-xs font-mono uppercase tracking-wider text-slate-500">
                  {phase === 'showing' ? 'Observe' : 'Responda'}
                </span>
              )}
            </div>
          </div>

          <div className={`grid grid-cols-2 sm:grid-cols-3 ${useAllTenColors ? 'lg:grid-cols-5' : 'lg:grid-cols-6'} gap-3`}>
            {pool.map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={phase === 'showing'}
                onClick={() => handlePress(btn.id)}
                className="flex flex-col items-center justify-center gap-1.5 py-3 px-3 rounded-lg bg-[#0C1524] hover:bg-[#132138] disabled:opacity-50 border border-slate-800 hover:border-[#00B4FF] transition-colors"
              >
                <span
                  className="w-8 h-8 rounded-full border-2 border-white/80"
                  style={{ backgroundColor: btn.hex }}
                />
                <span className="text-xs font-semibold text-slate-100">{btn.name}</span>
                <span className="text-[11px] font-mono text-slate-400">
                  22mm ID {btn.id} · Tecla {btn.keyHint}
                </span>
              </button>
            ))}
          </div>
        </>
      ) : objPhase === 'study' ? (
        <div className="flex flex-col gap-4 bg-[#070E1A] border border-slate-800 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">{activeScene.title}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{activeScene.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setObjPhase('recall');
                recallStartTsRef.current = performance.now();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#00B4FF] hover:bg-[#33C4FF] text-slate-950 rounded-lg whitespace-nowrap shrink-0"
            >
              <Eye className="w-3.5 h-3.5" />
              Responder Já
            </button>
          </div>

          {/* Framed Visual Inspection Scene */}
          <div className="relative rounded-xl border border-slate-700 bg-gradient-to-b from-[#0E1A2D] to-[#08101C] p-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {activeScene.presentIds.map((objId) => {
                const item = MEMORY_OBJECT_CATALOG.find((x) => x.id === objId)!;
                return (
                  <div
                    key={objId}
                    className="flex flex-col items-center justify-center gap-2.5 p-5 rounded-xl bg-[#0C1728] border border-cyan-500/30"
                  >
                    {renderObjectGlyph(objId, 'w-11 h-11')}
                    <span className="text-xs font-semibold text-slate-100 text-center">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4 bg-[#070E1A] border border-slate-800 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Identifique os {activeScene.presentIds.length} objetos que estavam na imagem
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Evite selecionar objetos intrusos que não faziam parte do cenário.
              </p>
            </div>
            <button
              type="button"
              onClick={handleConfirmObjects}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4" />
              Confirmar Seleção (Enter)
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {MEMORY_OBJECT_CATALOG.map((item) => {
              const chosen = selectedObjIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleObjectChoice(item.id)}
                  className={`flex items-center gap-3 p-3.5 rounded-lg border text-left transition-colors ${
                    chosen
                      ? 'bg-[#00B4FF]/15 border-[#00B4FF] text-white'
                      : 'bg-[#0C1524] border-slate-800 hover:border-slate-600 text-slate-200'
                  }`}
                >
                  <div className="shrink-0">{renderObjectGlyph(item.id, 'w-7 h-7')}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">{item.label}</div>
                    <div className="text-[10px] font-mono uppercase text-slate-400">{item.category}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, RotateCcw, ShieldAlert } from 'lucide-react';
import type { DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  ADDICTION_CUE_DOMAIN_SPECS,
  computeSsrtMetrics,
  computeStroopClinicalMetrics,
  generateClinicalStroopDeck,
  STROOP_COLORS,
  type AddictionCueCategory,
  type AddictionCueDomain,
  type StroopColorId,
  type StroopTrialItem,
  type StroopTrialResult,
} from '../../utils/clinicalTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  initialMode?: ClinicalInhibitionMode;
  initialCueDomain?: AddictionCueDomain;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

type ClinicalInhibitionMode = 'stroop' | 'ssrt';
const STROOP_TRIALS_COUNT = 16;
const SST_TRIALS_COUNT = 16;

const CUE_CATEGORIES: AddictionCueCategory[] = [
  'Substâncias Lícitas',
  'Substâncias Ilícitas',
  'Comportamentais & Ecrãs',
  'Controlo',
];

export function ClinicalStroopSstTest({
  soundEnabled,
  initialMode = 'stroop',
  initialCueDomain = 'screens_social',
  onComplete,
  onAbort,
}: Props) {
  const [mode, setMode] = useState<ClinicalInhibitionMode>(initialMode);
  const [cueCategory, setCueCategory] = useState<AddictionCueCategory>(
    () =>
      ADDICTION_CUE_DOMAIN_SPECS.find((d) => d.id === initialCueDomain)?.category ??
      'Comportamentais & Ecrãs'
  );
  const [cueDomain, setCueDomain] = useState<AddictionCueDomain>(initialCueDomain);

  // --- STROOP STATE ---
  const [stroopDeck, setStroopDeck] = useState<StroopTrialItem[]>(() =>
    generateClinicalStroopDeck(initialCueDomain, STROOP_TRIALS_COUNT)
  );
  const [stroopIdx, setStroopIdx] = useState(0);
  const stroopResultsRef = useRef<StroopTrialResult[]>([]);
  const stroopSpawnTsRef = useRef<number>(performance.now());

  // --- SST (STOP-SIGNAL) STATE ---
  const [sstIdx, setSstIdx] = useState(0);
  const [sstDir, setSstDir] = useState<'left' | 'right'>('left');
  const [sstIsStop, setSstIsStop] = useState(false);
  const [stopSignalVisible, setStopSignalVisible] = useState(false);
  const [ssdMs, setSsdMs] = useState(200);
  const sstSpawnTsRef = useRef(performance.now());
  const sstRespondedRef = useRef(false);
  const ssdRef = useRef(200);
  const goRtsRef = useRef<number[]>([]);
  const stopOutcomesRef = useRef<Array<{ inhibited: boolean; ssdMs: number }>>([]);
  const sstTimersRef = useRef<number[]>([]);

  const clearSstTimers = useCallback(() => {
    for (const id of sstTimersRef.current) {
      window.clearTimeout(id);
    }
    sstTimersRef.current = [];
  }, []);

  const resetStroop = useCallback(
    (domain: AddictionCueDomain) => {
      setCueDomain(domain);
      setStroopDeck(generateClinicalStroopDeck(domain, STROOP_TRIALS_COUNT));
      setStroopIdx(0);
      stroopResultsRef.current = [];
      stroopSpawnTsRef.current = performance.now();
    },
    []
  );

  const finishSst = useCallback(() => {
    clearSstTimers();
    const m = computeSsrtMetrics(goRtsRef.current, stopOutcomesRef.current);
    const totalErrors = stopOutcomesRef.current.filter((o) => !o.inhibited).length;
    onComplete({
      id: `ssrt-${Date.now()}`,
      timestampIso: new Date().toISOString(),
      testId: 'clinical_stroop_sst',
      testName: 'Stop-Signal Task Adaptativa (SSRT Clínico)',
      primaryMetricLabel: 'SSRT (Paragem Impulso)',
      primaryMetricValue: `${m.ssrtMs} ms`,
      secondaryMetricLabel: 'Go RT / Inibição Stop',
      secondaryMetricValue: `${m.meanGoRtMs} ms · ${m.stopAccuracyPct}% stop`,
      accuracyPct: m.stopAccuracyPct,
      meanReactionMs: m.meanGoRtMs,
      errors: totalErrors,
      trialsCompleted: SST_TRIALS_COUNT,
      inputSource: 'Setas ← / → + Escada Adaptativa SSD',
      rawSamplesMs: [...goRtsRef.current],
    });
  }, [clearSstTimers, onComplete]);

  const startSstTrial = useCallback(
    (nextIdx: number) => {
      clearSstTimers();
      if (nextIdx >= SST_TRIALS_COUNT) {
        finishSst();
        return;
      }

      const dir: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';
      const isStop = nextIdx % 3 === 2; // ~33% Stop trials
      setSstIdx(nextIdx);
      setSstDir(dir);
      setSstIsStop(isStop);
      setStopSignalVisible(false);
      sstRespondedRef.current = false;
      sstSpawnTsRef.current = performance.now();

      if (isStop) {
        const stopTimer = window.setTimeout(() => {
          setStopSignalVisible(true);
          playBuzzerTone(soundEnabled, 'error');
        }, ssdRef.current);
        sstTimersRef.current.push(stopTimer);
      }

      const endTimer = window.setTimeout(() => {
        if (!sstRespondedRef.current) {
          if (isStop) {
            // Successful inhibition! Increase difficulty (+50ms SSD, max 500ms)
            stopOutcomesRef.current.push({ inhibited: true, ssdMs: ssdRef.current });
            ssdRef.current = Math.min(500, ssdRef.current + 50);
            setSsdMs(ssdRef.current);
            playBuzzerTone(soundEnabled, 'hit');
          }
        }
        startSstTrial(nextIdx + 1);
      }, 1350);
      sstTimersRef.current.push(endTimer);
    },
    [clearSstTimers, finishSst, soundEnabled]
  );

  useEffect(() => {
    if (mode === 'ssrt') {
      goRtsRef.current = [];
      stopOutcomesRef.current = [];
      ssdRef.current = 200;
      setSsdMs(200);
      startSstTrial(0);
    } else {
      clearSstTimers();
    }
    return () => clearSstTimers();
  }, [clearSstTimers, mode, startSstTrial]);

  const handleStroopAnswer = useCallback(
    (colorId: StroopColorId) => {
      if (mode !== 'stroop') return;
      const cur = stroopDeck[stroopIdx];
      if (!cur) return;
      const rtMs = Math.round(performance.now() - stroopSpawnTsRef.current);
      const correct = cur.inkColor.id === colorId;
      stroopResultsRef.current.push({ kind: cur.kind, correct, rtMs });
      playBuzzerTone(soundEnabled, correct ? 'hit' : 'error');

      if (stroopIdx + 1 >= stroopDeck.length) {
        const metrics = computeStroopClinicalMetrics(stroopResultsRef.current);
        const errors = stroopResultsRef.current.filter((r) => !r.correct).length;
        const domainSpec = ADDICTION_CUE_DOMAIN_SPECS.find((d) => d.id === cueDomain);
        const domainName = domainSpec ? `${domainSpec.category}: ${domainSpec.label}` : cueDomain;
        onComplete({
          id: `stroop-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'clinical_stroop_sst',
          testName: `Conflito Cor-Palavra & Viés de Craving (${domainName})`,
          primaryMetricLabel: 'Interferência / Viés Craving',
          primaryMetricValue: `${metrics.interferenceMs >= 0 ? '+' : ''}${metrics.interferenceMs} ms · Viés ${metrics.cravingBiasMs >= 0 ? '+' : ''}${metrics.cravingBiasMs} ms`,
          secondaryMetricLabel: 'Latência Média / Erros',
          secondaryMetricValue: `${metrics.meanRtMs} ms · ${errors} err`,
          accuracyPct: metrics.accuracyPct,
          meanReactionMs: metrics.meanRtMs,
          errors,
          trialsCompleted: stroopDeck.length,
          inputSource: `Cor da Tinta (Teclas 1–4 · ${domainName})`,
          rawSamplesMs: stroopResultsRef.current.filter((r) => r.correct).map((r) => r.rtMs),
        });
      } else {
        setStroopIdx((i) => i + 1);
        stroopSpawnTsRef.current = performance.now();
      }
    },
    [cueDomain, mode, onComplete, soundEnabled, stroopDeck, stroopIdx]
  );

  const handleSstResponse = useCallback(
    (dir: 'left' | 'right') => {
      if (mode !== 'ssrt' || sstRespondedRef.current) return;
      sstRespondedRef.current = true;
      const rt = Math.round(performance.now() - sstSpawnTsRef.current);

      if (sstIsStop) {
        // Failed to stop -> decrease SSD by 50ms (easier next time)
        stopOutcomesRef.current.push({ inhibited: false, ssdMs: ssdRef.current });
        ssdRef.current = Math.max(50, ssdRef.current - 50);
        setSsdMs(ssdRef.current);
        playBuzzerTone(soundEnabled, 'error');
      } else if (dir === sstDir) {
        goRtsRef.current.push(rt);
        playBuzzerTone(soundEnabled, 'hit');
      } else {
        playBuzzerTone(soundEnabled, 'error');
      }

      startSstTrial(sstIdx + 1);
    },
    [mode, soundEnabled, sstDir, sstIdx, sstIsStop, startSstTrial]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      if (mode === 'stroop') {
        const matched = STROOP_COLORS.find((c) => c.keyHint === e.key);
        if (matched) handleStroopAnswer(matched.id);
      } else {
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') handleSstResponse('left');
        else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') handleSstResponse('right');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSstResponse, handleStroopAnswer, mode, onAbort]);

  const curStroop = stroopDeck[Math.min(stroopIdx, stroopDeck.length - 1)];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex rounded-lg border border-slate-700 bg-[#070E1A] p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => {
                setMode('stroop');
                resetStroop(cueDomain);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                mode === 'stroop'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Conflito Cromático / Pistas
            </button>
            <button
              type="button"
              onClick={() => setMode('ssrt')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                mode === 'ssrt'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Stop-Signal (SSRT)
            </button>
          </div>

          {mode === 'stroop' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap rounded-lg border border-slate-700 bg-[#070E1A] p-0.5 gap-0.5">
                {CUE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCueCategory(cat);
                      const first = ADDICTION_CUE_DOMAIN_SPECS.find((d) => d.category === cat);
                      if (first) resetStroop(first.id);
                    }}
                    className={`px-2.5 py-1 text-xs rounded-md whitespace-nowrap ${
                      cueCategory === cat
                        ? 'bg-[#00B4FF]/20 text-[#00B4FF] font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="inline-flex flex-wrap rounded-lg border border-slate-700 bg-[#070E1A] p-0.5 gap-0.5">
                {ADDICTION_CUE_DOMAIN_SPECS.filter((d) => d.category === cueCategory).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => resetStroop(opt.id)}
                    className={`px-2.5 py-1 text-xs rounded-md whitespace-nowrap ${
                      cueDomain === opt.id
                        ? 'bg-slate-700 text-white font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Ensaio</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {mode === 'stroop'
                ? `${stroopIdx + 1} / ${STROOP_TRIALS_COUNT}`
                : `${sstIdx + 1} / ${SST_TRIALS_COUNT}`}
            </div>
          </div>
          {mode === 'ssrt' && (
            <>
              <div className="h-8 w-px bg-slate-800" />
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">SSD Adaptativo</div>
                <div className="text-xl font-mono font-semibold text-amber-300 tabular-nums">
                  {ssdMs} ms
                </div>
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

      {mode === 'stroop' ? (
        <div className="p-8 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col items-center gap-7 max-w-3xl mx-auto w-full">
          <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Responda à COR DA TINTA (ignore o significado da palavra) · Teclas 1–4 ou Botões 22mm
          </div>

          <div className="w-full py-12 rounded-xl bg-[#0C1524] border border-slate-800 flex items-center justify-center">
            <span
              className="text-5xl font-bold tracking-wider select-none"
              style={{ color: curStroop.inkColor.hex }}
            >
              {curStroop.displayText}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
            {STROOP_COLORS.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => handleStroopAnswer(col.id)}
                className="py-4 px-3 rounded-xl bg-[#0C1524] hover:bg-[#152540] border border-slate-700 hover:border-white flex items-center justify-center gap-2.5 transition-colors"
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/40 shrink-0"
                  style={{ backgroundColor: col.hex }}
                />
                <span className="text-xs font-mono font-bold text-white">
                  [{col.keyHint}] {col.word}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-8 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col items-center gap-7 max-w-3xl mx-auto w-full">
          <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Prima ← ou → consoante a seta. Se aparecer sinal STOP VERMELHO, NÃO PRIMA NADA!
          </div>

          <div
            className={`w-56 h-56 rounded-full border-4 flex flex-col items-center justify-center transition-colors ${
              stopSignalVisible
                ? 'bg-rose-950/60 border-rose-500 text-rose-300'
                : 'bg-[#0C1524] border-[#00B4FF] text-white'
            }`}
          >
            <span className="text-6xl font-bold">{sstDir === 'left' ? '←' : '→'}</span>
            {stopSignalVisible && (
              <span className="mt-2 text-xs font-mono font-bold uppercase tracking-widest text-rose-300">
                STOP — INIBIR
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 w-full max-w-md">
            <button
              type="button"
              onClick={() => handleSstResponse('left')}
              className="py-4 rounded-xl bg-[#0C1524] hover:bg-[#142540] border border-slate-700 text-white font-mono font-bold text-lg"
            >
              ← Esquerda (A)
            </button>
            <button
              type="button"
              onClick={() => handleSstResponse('right')}
              className="py-4 rounded-xl bg-[#0C1524] hover:bg-[#142540] border border-slate-700 text-white font-mono font-bold text-lg"
            >
              Direita → (D)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

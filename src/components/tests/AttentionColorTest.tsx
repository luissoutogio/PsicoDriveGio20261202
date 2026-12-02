import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Volume2 } from 'lucide-react';
import {
  ARCADE_BUTTONS,
  BTN_VERMELHO,
  computeReactionStats,
  DESK_22MM_ALL_COLORS,
  type ArcadeButtonSpec,
  type DiagnosticSessionRecord,
} from '../../utils/diagnostics';
import { playBuzzerTone } from '../AudioFeedback';

interface AttentionColorTestProps {
  soundEnabled: boolean;
  initialMode?: DiscriminationMode;
  initialUseAllTenColors?: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

type DiscriminationMode = 'colors' | 'multiple_dt';

interface MultiStimulus {
  kind: 'color' | 'audio_high_accel' | 'audio_low_brake';
  color?: ArcadeButtonSpec;
  expectedActionId: number; // buttonId or 90 (pedal accel) / 91 (pedal brake)
  label: string;
}

const TOTAL_TRIALS_COLORS = 10;
const TOTAL_TRIALS_DT = 14;
const RESPONSE_WINDOW_MS = 2000;

export function AttentionColorTest({
  soundEnabled,
  initialMode = 'colors',
  initialUseAllTenColors = false,
  onComplete,
  onAbort,
}: AttentionColorTestProps) {
  const [mode, setMode] = useState<DiscriminationMode>(initialMode);
  const [useAllTenColors, setUseAllTenColors] = useState(initialUseAllTenColors);
  const [trial, setTrial] = useState(1);
  const [phase, setPhase] = useState<'waiting' | 'stimulus'>('waiting');
  const [activeStimulus, setActiveStimulus] = useState<MultiStimulus>({
    kind: 'color',
    color: ARCADE_BUTTONS[0],
    expectedActionId: ARCADE_BUTTONS[0].id,
    label: ARCADE_BUTTONS[0].name,
  });
  const [hits, setHits] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<string>('Aguarde o estímulo discriminativo...');

  const pool = useAllTenColors ? DESK_22MM_ALL_COLORS : ARCADE_BUTTONS;
  const poolRef = useRef<ArcadeButtonSpec[]>(pool);
  poolRef.current = pool;

  const modeRef = useRef<DiscriminationMode>(mode);
  modeRef.current = mode;

  const hitsRef = useRef(0);
  const timesRef = useRef<number[]>([]);
  const stimulusStartRef = useRef(0);
  const stimRef = useRef<MultiStimulus>(activeStimulus);
  const phaseRef = useRef<'waiting' | 'stimulus'>('waiting');
  const trialRef = useRef(1);
  const timerRef = useRef<number | null>(null);

  const scheduleNextTrial = useCallback(
    (nextTrialNum: number) => {
      if (timerRef.current) window.clearTimeout(timerRef.current);

      const isMulti = modeRef.current === 'multiple_dt';
      const maxTrials = isMulti ? TOTAL_TRIALS_DT : TOTAL_TRIALS_COLORS;

      if (nextTrialNum > maxTrials) {
        const stats = computeReactionStats(timesRef.current);
        const finalHits = hitsRef.current;
        const activeCount = poolRef.current.length;
        onComplete({
          id: `attn-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'attention',
          testName: isMulti
            ? 'Reações Múltiplas Discriminativas (Visuo-Auditivo)'
            : `Atenção / Reação às Cores (${activeCount} cores 22mm)`,
          primaryMetricLabel: 'Tempo Médio Reação',
          primaryMetricValue: `${stats.meanMs} ms`,
          secondaryMetricLabel: 'Discriminações Corretas',
          secondaryMetricValue: `${finalHits}/${maxTrials}`,
          accuracyPct: Number(((finalHits / maxTrials) * 100).toFixed(1)),
          meanReactionMs: stats.meanMs,
          errors: maxTrials - finalHits,
          trialsCompleted: maxTrials,
          inputSource: isMulti
            ? 'Estímulos Visuais 22mm + Acústicos + Pedais (Z/C)'
            : `XIAO ESP32-C3 · ${activeCount}× Botões 22mm`,
          rawSamplesMs: [...timesRef.current],
        });
        return;
      }

      trialRef.current = nextTrialNum;
      setTrial(nextTrialNum);
      phaseRef.current = 'waiting';
      setPhase('waiting');
      setLastFeedback(`Tentativa ${nextTrialNum}/${maxTrials} — Aguarde...`);

      const activePool = poolRef.current;
      let chosen: MultiStimulus;
      if (isMulti && nextTrialNum % 3 === 0) {
        chosen =
          nextTrialNum % 6 === 0
            ? {
                kind: 'audio_low_brake',
                expectedActionId: 91,
                label: 'SOM GRAVE (420Hz) → PEDAL TRAVÃO [Z]',
              }
            : {
                kind: 'audio_high_accel',
                expectedActionId: 90,
                label: 'SOM AGUDO (2.3kHz) → PEDAL ACEL. [C]',
              };
      } else {
        const col = activePool[Math.floor(Math.random() * activePool.length)];
        chosen = {
          kind: 'color',
          color: col,
          expectedActionId: col.id,
          label: `Prima botão 22mm ${col.name}`,
        };
      }

      stimRef.current = chosen;
      setActiveStimulus(chosen);

      const waitMs = isMulti ? 700 + Math.floor(Math.random() * 800) : 1300 + Math.floor(Math.random() * 1200);
      timerRef.current = window.setTimeout(() => {
        phaseRef.current = 'stimulus';
        setPhase('stimulus');
        stimulusStartRef.current = performance.now();
        setLastFeedback(chosen.label);
        if (chosen.kind === 'audio_high_accel') playBuzzerTone(soundEnabled, 'hit');
        else if (chosen.kind === 'audio_low_brake') playBuzzerTone(soundEnabled, 'error');

        timerRef.current = window.setTimeout(() => {
          if (phaseRef.current === 'stimulus') {
            playBuzzerTone(soundEnabled, 'error');
            setLastFeedback('Omissão (2000 ms)');
            scheduleNextTrial(trialRef.current + 1);
          }
        }, RESPONSE_WINDOW_MS);
      }, waitMs);
    },
    [onComplete, soundEnabled]
  );

  useEffect(() => {
    scheduleNextTrial(1);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [mode, scheduleNextTrial]);

  const switchMode = (next: DiscriminationMode) => {
    if (next === mode) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    hitsRef.current = 0;
    timesRef.current = [];
    setHits(0);
    setMode(next);
  };

  const handleActionPress = useCallback(
    (actionId: number) => {
      if (phaseRef.current !== 'stimulus') return;
      const rt = Math.round(performance.now() - stimulusStartRef.current);
      if (timerRef.current) window.clearTimeout(timerRef.current);

      if (actionId === stimRef.current.expectedActionId) {
        hitsRef.current += 1;
        setHits(hitsRef.current);
        timesRef.current.push(rt);
        playBuzzerTone(soundEnabled, 'hit');
        setLastFeedback(`Correto (${rt} ms)`);
      } else {
        playBuzzerTone(soundEnabled, 'error');
        setLastFeedback(`Erro discriminativo (esperado: ${stimRef.current.label})`);
      }
      scheduleNextTrial(trialRef.current + 1);
    },
    [scheduleNextTrial, soundEnabled]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      if (e.key === 'z' || e.key === 'Z') {
        handleActionPress(91);
        return;
      }
      if (e.key === 'c' || e.key === 'C') {
        handleActionPress(90);
        return;
      }
      const keyMap: Record<string, number> = {
        '1': 0,
        '2': 1,
        '3': BTN_VERMELHO,
        '4': 4,
        '5': 5,
        '6': 6,
        '7': 7,
        '8': 8,
        '9': 9,
        '0': 10,
      };
      const mapped = keyMap[e.key];
      if (mapped !== undefined && poolRef.current.some((b) => b.id === mapped)) {
        handleActionPress(mapped);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleActionPress, onAbort]);

  const maxTrials = mode === 'multiple_dt' ? TOTAL_TRIALS_DT : TOTAL_TRIALS_COLORS;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-5">
          <div className="inline-flex rounded-lg border border-slate-700 bg-[#070E1A] p-0.5">
            <button
              type="button"
              onClick={() => switchMode('colors')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'colors'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Cores 22mm
            </button>
            <button
              type="button"
              onClick={() => switchMode('multiple_dt')}
              data-testid="attention-mode-dt"
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'multiple_dt'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Reações Múltiplas (Visuo-Auditivo)
            </button>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Tentativa</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {trial} / {maxTrials}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Acertos</div>
            <div className="text-xl font-mono font-semibold text-[#00B4FF] tabular-nums">{hits}</div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div className="text-sm text-slate-300">{lastFeedback}</div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setUseAllTenColors((v) => !v)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              useAllTenColors
                ? 'bg-[#00B4FF]/15 text-[#00B4FF] border-[#00B4FF]/50'
                : 'bg-slate-900 text-slate-300 border-slate-700'
            }`}
          >
            Botões 22mm: {useAllTenColors ? '10 Cores' : '6 Cores Base'}
          </button>
          <button
            type="button"
            onClick={onAbort}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/70 rounded-lg whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Voltar (Esc)
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center min-h-[300px] bg-gradient-to-b from-[#0F1928] to-[#050A14] border border-slate-800 rounded-xl p-6">
        {phase === 'waiting' ? (
          <div className="w-[240px] h-[240px] rounded-full border-4 border-dashed border-slate-700 flex flex-col items-center justify-center text-center px-6">
            <span className="text-xs font-mono uppercase tracking-widest text-slate-500">Intervalo</span>
            <span className="mt-2 text-xs text-slate-400">Prepare botões 22mm {mode === 'multiple_dt' && '+ pedais Z/C'}</span>
          </div>
        ) : activeStimulus.kind === 'color' && activeStimulus.color ? (
          <div
            data-testid="attention-stimulus-circle"
            className="w-[240px] h-[240px] rounded-full border-4 border-white flex items-center justify-center"
            style={{ backgroundColor: activeStimulus.color.hex }}
          >
            <span className="text-sm font-mono font-bold px-2.5 py-1 rounded bg-black/45 text-white">
              {activeStimulus.color.name}
            </span>
          </div>
        ) : (
          <div className="w-[340px] py-10 px-6 rounded-2xl border-2 border-amber-400 bg-amber-950/30 flex flex-col items-center gap-3 text-center">
            <Volume2 className="w-12 h-12 text-amber-300" />
            <span className="text-base font-mono font-bold text-amber-200">
              {activeStimulus.kind === 'audio_high_accel' ? 'TOM AGUDO (ACELERAR)' : 'TOM GRAVE (TRAVAR)'}
            </span>
            <span className="text-xs text-slate-300">{activeStimulus.label}</span>
          </div>
        )}
      </div>

      <div className={`grid grid-cols-2 sm:grid-cols-3 ${useAllTenColors ? 'lg:grid-cols-5' : 'lg:grid-cols-6'} gap-3`}>
        {pool.map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => handleActionPress(btn.id)}
            className="flex flex-col items-center justify-center gap-1.5 py-3 px-3 rounded-lg bg-[#0C1524] hover:bg-[#132138] border border-slate-800 hover:border-[#00B4FF] transition-colors"
          >
            <span
              className="w-8 h-8 rounded-full border-2 border-white/80"
              style={{ backgroundColor: btn.hex }}
            />
            <span className="text-xs font-semibold text-slate-100">{btn.name}</span>
            <span className="text-[11px] font-mono text-slate-400">22mm ID {btn.id} · Tecla {btn.keyHint}</span>
          </button>
        ))}
      </div>

      {mode === 'multiple_dt' && (
        <div className="grid grid-cols-2 gap-3 max-w-xl mx-auto w-full">
          <button
            type="button"
            onClick={() => handleActionPress(91)}
            className="py-3.5 px-4 rounded-xl bg-orange-950/40 hover:bg-orange-900/50 border border-orange-600/60 text-orange-200 font-semibold text-xs font-mono"
          >
            PEDAL TRAVÃO [Z] · Estímulo Som Grave
          </button>
          <button
            type="button"
            onClick={() => handleActionPress(90)}
            className="py-3.5 px-4 rounded-xl bg-cyan-950/40 hover:bg-cyan-900/50 border border-cyan-500/60 text-cyan-200 font-semibold text-xs font-mono"
          >
            PEDAL ACEL. [C] · Estímulo Som Agudo
          </button>
        </div>
      )}
    </div>
  );
}

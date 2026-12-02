import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  BTN_VERMELHO,
  computeReactionStats,
  evaluateDecisionTrial,
  generateDecisionDeck,
  type DiagnosticSessionRecord,
  type RoadSignSpec,
} from '../../utils/diagnostics';
import type { CountryLegalProfile } from '../../data/euCompliance';
import { playBuzzerTone } from '../AudioFeedback';
import { RoadSignSvg } from '../RoadSignSvg';

interface DecisionGoNoGoTestProps {
  soundEnabled: boolean;
  countryProfile: CountryLegalProfile;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

const TOTAL_TRIALS = 10;
const RESPONSE_WINDOW_MS = 1500;

export function DecisionGoNoGoTest({
  soundEnabled,
  countryProfile,
  onComplete,
  onAbort,
}: DecisionGoNoGoTestProps) {
  const deck = useMemo(() => generateDecisionDeck(TOTAL_TRIALS), []);
  const [trialIndex, setTrialIndex] = useState(0);
  const [phase, setPhase] = useState<'waiting' | 'stimulus'>('waiting');
  const [errors, setErrors] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Prepare-se para os sinais rodoviários...');

  const errorsRef = useRef(0);
  const goTimesRef = useRef<number[]>([]);
  const phaseRef = useRef<'waiting' | 'stimulus'>('waiting');
  const indexRef = useRef(0);
  const stimStartRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const activeSign: RoadSignSpec = deck[Math.min(trialIndex, deck.length - 1)];
  const localizedLabel =
    countryProfile.localizedSigns[activeSign.id as keyof CountryLegalProfile['localizedSigns']] ||
    activeSign.label;

  const advanceTrial = useCallback((nextIdx: number) => {
    if (timerRef.current) window.clearTimeout(timerRef.current);

    if (nextIdx >= TOTAL_TRIALS) {
      const stats = computeReactionStats(goTimesRef.current);
      const totalErrors = errorsRef.current;
      onComplete({
        id: `dec-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        testId: 'decision',
        testName: 'Decisão (Sinais GO / NO-GO)',
        primaryMetricLabel: 'Tempo Médio GO',
        primaryMetricValue: `${stats.meanMs} ms`,
        secondaryMetricLabel: 'Erros',
        secondaryMetricValue: `${totalErrors}/${TOTAL_TRIALS}`,
        accuracyPct: Number((((TOTAL_TRIALS - totalErrors) / TOTAL_TRIALS) * 100).toFixed(1)),
        meanReactionMs: stats.meanMs,
        errors: totalErrors,
        trialsCompleted: TOTAL_TRIALS,
        inputSource: 'BTN_VERMELHO (2) / Pedal Travão',
        rawSamplesMs: [...goTimesRef.current],
      });
      return;
    }

    indexRef.current = nextIdx;
    setTrialIndex(nextIdx);
    phaseRef.current = 'waiting';
    setPhase('waiting');
    setStatusMsg(`Sinal ${nextIdx + 1}/${TOTAL_TRIALS} — Aguarde...`);

    const waitMs = 1000 + Math.floor(Math.random() * 1001); // 1000-2000ms spec
    timerRef.current = window.setTimeout(() => {
      phaseRef.current = 'stimulus';
      setPhase('stimulus');
      stimStartRef.current = performance.now();
      const sign = deck[nextIdx];
      setStatusMsg(sign.label);

      timerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'stimulus') {
          const evalRes = evaluateDecisionTrial(sign.category, null, null);
          if (!evalRes.correct) {
            errorsRef.current += 1;
            setErrors(errorsRef.current);
            playBuzzerTone(soundEnabled, 'error');
            setStatusMsg('Omissão em sinal GO (+1 erro)');
          } else {
            playBuzzerTone(soundEnabled, 'cue');
            setStatusMsg('Inibição NO-GO correta');
          }
          advanceTrial(nextIdx + 1);
        }
      }, RESPONSE_WINDOW_MS);
    }, waitMs);
  }, [deck, onComplete, soundEnabled]);

  useEffect(() => {
    advanceTrial(0);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [advanceTrial]);

  const handleResponse = useCallback((buttonId: number) => {
    if (phaseRef.current !== 'stimulus') return;
    if (timerRef.current) window.clearTimeout(timerRef.current);

    const rt = Math.round(performance.now() - stimStartRef.current);
    const sign = deck[indexRef.current];
    const evalRes = evaluateDecisionTrial(sign.category, buttonId, rt);

    if (evalRes.correct) {
      goTimesRef.current.push(rt);
      playBuzzerTone(soundEnabled, 'hit');
      setStatusMsg(`Resposta GO correta (${rt} ms)`);
    } else {
      errorsRef.current += 1;
      setErrors(errorsRef.current);
      playBuzzerTone(soundEnabled, 'error');
      setStatusMsg(
        evalRes.errorType === 'commission'
          ? 'Erro: Premiu em sinal NO-GO!'
          : 'Erro: Botão errado (use BTN_VERMELHO)'
      );
    }
    advanceTrial(indexRef.current + 1);
  }, [advanceTrial, deck, soundEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      if (e.key === 'r' || e.key === 'R' || e.key === '3' || e.key === ' ') {
        e.preventDefault();
        handleResponse(BTN_VERMELHO);
      } else if (e.key === '1') handleResponse(0);
      else if (e.key === '2') handleResponse(1);
      else if (e.key === '4') handleResponse(4);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResponse, onAbort]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Tentativa</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {trialIndex + 1} / {TOTAL_TRIALS}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Erros</div>
            <div className="text-xl font-mono font-semibold text-rose-400 tabular-nums">
              {errors}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div className="text-sm text-slate-300">{statusMsg}</div>
        </div>

        <button
          type="button"
          onClick={onAbort}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/70 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Abortar (Esc)
        </button>
      </div>

      <div className="flex flex-col items-center justify-center min-h-[360px] bg-gradient-to-b from-[#0F1928] to-[#050A14] border border-slate-800 rounded-xl p-6">
        {phase === 'waiting' ? (
          <div className="w-[280px] h-[280px] rounded-xl border-2 border-dashed border-slate-700 flex flex-col items-center justify-center text-center px-6">
            <span className="text-xs font-mono uppercase tracking-widest text-slate-500">Aguarde</span>
            <span className="mt-2 text-sm text-slate-400">
              GO (Stop / Proibido / Perigo / Vermelho) → Prima Vermelho
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3" data-testid="gonogo-sign">
            <RoadSignSvg sign={activeSign} size={270} warningBg={countryProfile.warningBg} />
            <span className="text-sm font-medium text-slate-200">{localizedLabel}</span>
            <span className="text-xs font-mono text-slate-400">
              {countryProfile.highwayCodeRef}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <span className="text-xs text-slate-400">
          70% GO / 30% NO-GO · Janela 1500 ms · Prima BTN_VERMELHO (Espaço / R / 3) apenas nos sinais de perigo ou proibição
        </span>
        <button
          type="button"
          onClick={() => handleResponse(BTN_VERMELHO)}
          className="px-6 py-3 text-sm font-semibold text-white bg-red-600 hover:bg-red-500 active:scale-[0.98] border-2 border-white/80 rounded-lg transition-all whitespace-nowrap shrink-0"
        >
          BTN_VERMELHO (Travagem GO)
        </button>
      </div>
    </div>
  );
}

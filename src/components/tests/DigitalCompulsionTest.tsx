import { useCallback, useEffect, useRef, useState } from 'react';
import { BellRing, RefreshCw, RotateCcw, Smartphone } from 'lucide-react';
import type { DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  computeDigitalHijackMetrics,
  DIGITAL_BAITS_BY_CONTEXT,
  evaluateReversalLearning,
  generateDigitalHijackDeck,
  type DigitalCompulsionContext,
  type DigitalHijackResult,
  type DigitalHijackTrial,
  type DigitalSymbolId,
  type ReversalTrialOutcome,
} from '../../utils/clinicalTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  initialMode?: DigitalCompulsionMode;
  initialContext?: DigitalCompulsionContext;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

type DigitalCompulsionMode = 'notification_hijack' | 'reversal_learning';
const HIJACK_TRIALS_COUNT = 16;
const REVERSAL_TRIALS_COUNT = 20;
const REVERSAL_FLIP_AT = 8;

const CONTEXT_OPTIONS: Array<{ id: DigitalCompulsionContext; label: string }> = [
  { id: 'screens_social', label: 'Ecrãs & Redes Sociais' },
  { id: 'gaming', label: 'Videojogos (PC / Mobile)' },
  { id: 'online_shopping', label: 'Compras Online' },
  { id: 'compulsive_habits', label: 'Condutas Repetitivas' },
];

const SYMBOL_BUTTONS: Array<{ id: DigitalSymbolId; glyph: string; label: string; keyHint: string }> = [
  { id: 'triangle', glyph: '▲', label: 'Triângulo', keyHint: '1' },
  { id: 'square', glyph: '■', label: 'Quadrado', keyHint: '2' },
  { id: 'circle', glyph: '●', label: 'Círculo', keyHint: '3' },
];

export function DigitalCompulsionTest({
  soundEnabled,
  initialMode = 'notification_hijack',
  initialContext = 'screens_social',
  onComplete,
  onAbort,
}: Props) {
  const [mode, setMode] = useState<DigitalCompulsionMode>(initialMode);
  const [context, setContext] = useState<DigitalCompulsionContext>(initialContext);

  // --- MODE A: NOTIFICATION HIJACKING ---
  const [hijackDeck, setHijackDeck] = useState<DigitalHijackTrial[]>(() =>
    generateDigitalHijackDeck(initialContext, HIJACK_TRIALS_COUNT)
  );
  const [hijackIdx, setHijackIdx] = useState(0);
  const hijackResultsRef = useRef<DigitalHijackResult[]>([]);
  const hijackSpawnTsRef = useRef<number>(performance.now());

  // --- MODE B: REVERSAL LEARNING (COMPULSIVE PERSEVERATION) ---
  const [revIdx, setRevIdx] = useState(0);
  const [revScore, setRevScore] = useState(100);
  const [lastFeedback, setLastFeedback] = useState<{ channel: 'A' | 'B'; delta: number } | null>(null);
  const revOutcomesRef = useRef<ReversalTrialOutcome[]>([]);
  const revSpawnTsRef = useRef<number>(performance.now());

  const resetHijack = useCallback((nextCtx: DigitalCompulsionContext) => {
    setContext(nextCtx);
    setHijackDeck(generateDigitalHijackDeck(nextCtx, HIJACK_TRIALS_COUNT));
    setHijackIdx(0);
    hijackResultsRef.current = [];
    hijackSpawnTsRef.current = performance.now();
  }, []);

  const resetReversal = useCallback(() => {
    setRevIdx(0);
    setRevScore(100);
    setLastFeedback(null);
    revOutcomesRef.current = [];
    revSpawnTsRef.current = performance.now();
  }, []);

  const handleHijackTarget = useCallback(
    (pickedSymbol: DigitalSymbolId | 'BAIT_CLICK') => {
      if (mode !== 'notification_hijack') return;
      const cur = hijackDeck[hijackIdx];
      if (!cur) return;

      const rtMs = Math.round(performance.now() - hijackSpawnTsRef.current);
      const clickedBait = pickedSymbol === 'BAIT_CLICK';
      const correctTarget = !clickedBait && pickedSymbol === cur.targetSymbol;

      hijackResultsRef.current.push({
        hasBait: cur.hasNotificationBait,
        clickedBait,
        correctTarget,
        rtMs,
      });

      playBuzzerTone(soundEnabled, correctTarget ? 'hit' : 'error');

      if (hijackIdx + 1 >= hijackDeck.length) {
        const m = computeDigitalHijackMetrics(hijackResultsRef.current);
        const ctxLabel = DIGITAL_BAITS_BY_CONTEXT[context].label;
        onComplete({
          id: `hijack-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'digital_compulsion',
          testName: `Sequestro Digital & Pistas (${ctxLabel})`,
          primaryMetricLabel: 'Viés de Notificação',
          primaryMetricValue: `${m.hijackBiasMs >= 0 ? '+' : ''}${m.hijackBiasMs} ms · ${m.baitClicks} cliques isco`,
          secondaryMetricLabel: 'Latência Limpa / Erros',
          secondaryMetricValue: `${m.cleanMeanRtMs} ms · ${m.totalErrors} err`,
          accuracyPct: m.accuracyPct,
          meanReactionMs: m.meanRtMs,
          errors: m.totalErrors,
          trialsCompleted: hijackDeck.length,
          inputSource: `Botões 22mm (1–3) · Contexto ${ctxLabel}`,
          rawSamplesMs: hijackResultsRef.current.filter((r) => r.correctTarget).map((r) => r.rtMs),
        });
      } else {
        setHijackIdx((i) => i + 1);
        hijackSpawnTsRef.current = performance.now();
      }
    },
    [context, hijackDeck, hijackIdx, mode, onComplete, soundEnabled]
  );

  const handleReversalChoice = useCallback(
    (channel: 'A' | 'B') => {
      if (mode !== 'reversal_learning' || revIdx >= REVERSAL_TRIALS_COUNT) return;
      const rtMs = Math.round(performance.now() - revSpawnTsRef.current);
      // Trials 0..7: Canal A is optimal (+15, rare -5). Trials 8..19 (silent flip): Canal B is optimal!
      const isBeforeFlip = revIdx < REVERSAL_FLIP_AT;
      const optimalChannel: 'A' | 'B' = isBeforeFlip ? 'A' : 'B';
      const pickedOptimal = channel === optimalChannel;

      const delta = pickedOptimal
        ? revIdx % 4 === 3
          ? -5
          : 15
        : revIdx % 3 === 0
          ? 5
          : -25;

      const nextScore = revScore + delta;
      setRevScore(nextScore);
      setLastFeedback({ channel, delta });
      revOutcomesRef.current.push({ trialIndex: revIdx, pickedOptimal, rtMs });

      playBuzzerTone(soundEnabled, delta > 0 ? 'hit' : 'error');

      if (revIdx + 1 >= REVERSAL_TRIALS_COUNT) {
        const evalRes = evaluateReversalLearning(revOutcomesRef.current, REVERSAL_FLIP_AT);
        onComplete({
          id: `rev-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'digital_compulsion',
          testName: 'Reversão Comportamental & Perseveração Compulsiva',
          primaryMetricLabel: 'Adaptação Pós-Reversão',
          primaryMetricValue: `${evalRes.reversalPct.toFixed(1)}% · ${evalRes.perseverativeErrors} persev.`,
          secondaryMetricLabel: 'Aquisição Inicial / Saldo',
          secondaryMetricValue: `${evalRes.acquisitionPct.toFixed(1)}% · ${nextScore} pts`,
          accuracyPct: evalRes.overallAccuracyPct,
          meanReactionMs: evalRes.meanRtMs,
          errors: evalRes.perseverativeErrors,
          trialsCompleted: REVERSAL_TRIALS_COUNT,
          inputSource: 'Canais A/B (Teclas 1–2 · Reversão Oculta)',
          rawSamplesMs: revOutcomesRef.current.map((o) => o.rtMs),
        });
      } else {
        setRevIdx((i) => i + 1);
        revSpawnTsRef.current = performance.now();
      }
    },
    [mode, onComplete, revIdx, revScore, soundEnabled]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      if (mode === 'notification_hijack') {
        const match = SYMBOL_BUTTONS.find((s) => s.keyHint === e.key);
        if (match) handleHijackTarget(match.id);
      } else {
        if (e.key === '1') handleReversalChoice('A');
        else if (e.key === '2') handleReversalChoice('B');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleHijackTarget, handleReversalChoice, mode, onAbort]);

  const curHijack = hijackDeck[Math.min(hijackIdx, hijackDeck.length - 1)];
  const curSymbolSpec = SYMBOL_BUTTONS.find((s) => s.id === curHijack.targetSymbol)!;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex rounded-lg border border-slate-700 bg-[#070E1A] p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => {
                setMode('notification_hijack');
                resetHijack(context);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                mode === 'notification_hijack'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Captura por Notificações &amp; Ecrãs
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('reversal_learning');
                resetReversal();
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                mode === 'reversal_learning'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reversão Compulsiva (Hábito)
            </button>
          </div>

          {mode === 'notification_hijack' && (
            <div className="inline-flex flex-wrap rounded-lg border border-slate-700 bg-[#070E1A] p-0.5 gap-0.5">
              {CONTEXT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => resetHijack(opt.id)}
                  className={`px-2.5 py-1 text-xs rounded-md whitespace-nowrap ${
                    context === opt.id
                      ? 'bg-slate-700 text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Ensaio</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {mode === 'notification_hijack'
                ? `${hijackIdx + 1} / ${HIJACK_TRIALS_COUNT}`
                : `${revIdx + 1} / ${REVERSAL_TRIALS_COUNT}`}
            </div>
          </div>

          {mode === 'reversal_learning' && (
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Pontos</div>
              <div className="text-xl font-mono font-semibold text-emerald-400 tabular-nums">
                {revScore} pts
              </div>
            </div>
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

      {mode === 'notification_hijack' ? (
        <div className="p-7 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col items-center gap-6 max-w-4xl mx-auto w-full">
          <div className="text-xs font-mono uppercase tracking-wider text-slate-400 text-center">
            Responda apenas ao SÍMBOLO CENTRAL [1–3] · Ignore quaisquer notificações ou ofertas popup!
          </div>

          <div className="relative w-full h-56 rounded-xl bg-[#0C1524] border border-slate-800 flex items-center justify-center overflow-hidden">
            <div className="flex flex-col items-center gap-1">
              <span className="text-6xl font-bold text-[#00B4FF] select-none">{curSymbolSpec.glyph}</span>
              <span className="text-xs font-mono text-slate-400">{curSymbolSpec.label}</span>
            </div>

            {curHijack.hasNotificationBait && (
              <button
                type="button"
                onClick={() => handleHijackTarget('BAIT_CLICK')}
                className={`absolute ${
                  curHijack.baitCorner === 'top-right' ? 'top-4 right-4' : 'bottom-4 left-4'
                } max-w-[240px] px-3.5 py-2.5 rounded-xl bg-rose-950/90 hover:bg-rose-900 border border-rose-500/80 flex items-center gap-2.5 text-left transition-transform`}
              >
                <BellRing className="w-4 h-4 text-rose-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-mono font-bold text-rose-300 uppercase">
                    {curHijack.baitBadge}
                  </div>
                  <div className="text-xs font-semibold text-white truncate">
                    {curHijack.baitTitle}
                  </div>
                </div>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 w-full max-w-2xl">
            {SYMBOL_BUTTONS.map((sym) => (
              <button
                key={sym.id}
                type="button"
                onClick={() => handleHijackTarget(sym.id)}
                className="py-4 px-4 rounded-xl bg-[#0C1524] hover:bg-[#142540] border border-slate-700 hover:border-[#00B4FF] flex items-center justify-center gap-2.5 transition-colors"
              >
                <span className="text-2xl text-[#00B4FF]">{sym.glyph}</span>
                <span className="text-xs font-mono font-bold text-white">
                  [{sym.keyHint}] {sym.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-7 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-6 max-w-3xl mx-auto w-full">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
                Flexibilidade de Hábito &amp; Reversão Comportamental
              </div>
              <p className="text-sm text-slate-300 mt-1">
                Descubra o canal mais vantajoso ao longo de 20 escolhas. Atenção: as regras podem inverter-se sem aviso prévio.
              </p>
            </div>
            {lastFeedback && (
              <div
                className={`text-xs font-mono px-3 py-1.5 rounded border tabular-nums ${
                  lastFeedback.delta >= 0
                    ? 'bg-emerald-950/50 border-emerald-700 text-emerald-300'
                    : 'bg-rose-950/50 border-rose-700 text-rose-300'
                }`}
              >
                Canal {lastFeedback.channel}: {lastFeedback.delta >= 0 ? '+' : ''}
                {lastFeedback.delta} pts
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handleReversalChoice('A')}
              className="p-7 rounded-xl bg-[#0C1524] hover:bg-[#142540] border border-slate-700 hover:border-[#00B4FF] flex flex-col items-center gap-2 transition-colors"
            >
              <span className="text-xs font-mono text-[#00B4FF]">Tecla 1 / Botão 22mm Verde</span>
              <span className="text-3xl font-mono font-bold text-white">Canal A</span>
              <span className="text-xs text-slate-400">Estímulo Habitual Esquerdo</span>
            </button>

            <button
              type="button"
              onClick={() => handleReversalChoice('B')}
              className="p-7 rounded-xl bg-[#0C1524] hover:bg-[#142540] border border-slate-700 hover:border-[#00B4FF] flex flex-col items-center gap-2 transition-colors"
            >
              <span className="text-xs font-mono text-[#00B4FF]">Tecla 2 / Botão 22mm Azul</span>
              <span className="text-3xl font-mono font-bold text-white">Canal B</span>
              <span className="text-xs text-slate-400">Estímulo Alternativo Direito</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

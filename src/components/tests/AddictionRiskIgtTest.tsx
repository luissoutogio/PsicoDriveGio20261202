import { useCallback, useEffect, useRef, useState } from 'react';
import { Coins, Clock, RotateCcw } from 'lucide-react';
import type { DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  computeIgtMetrics,
  DELAY_DISCOUNT_ITEMS,
  evaluateDelayDiscounting,
  IGT_DECKS,
  type IgtDeckId,
} from '../../utils/clinicalTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  initialMode?: AddictionMode;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

type AddictionMode = 'igt' | 'delay_discounting';
const IGT_TOTAL_DRAWS = 20;
const DECK_ORDER: IgtDeckId[] = ['A', 'B', 'C', 'D'];

export function AddictionRiskIgtTest({
  soundEnabled,
  initialMode = 'igt',
  onComplete,
  onAbort,
}: Props) {
  const [mode, setMode] = useState<AddictionMode>(initialMode);

  // IGT state
  const [choices, setChoices] = useState<IgtDeckId[]>([]);
  const [balanceEur, setBalanceEur] = useState<number>(2000);
  const [deckCounts, setDeckCounts] = useState<Record<IgtDeckId, number>>({
    A: 0,
    B: 0,
    C: 0,
    D: 0,
  });
  const [lastOutcome, setLastOutcome] = useState<{
    deck: IgtDeckId;
    reward: number;
    penalty: number;
  } | null>(null);
  const igtRtsRef = useRef<number[]>([]);
  const igtLastTsRef = useRef<number>(performance.now());

  // Delay Discounting state
  const [ddIdx, setDdIdx] = useState(0);
  const [ddChoices, setDdChoices] = useState<
    Array<{ item: (typeof DELAY_DISCOUNT_ITEMS)[number]; pickedDelayed: boolean }>
  >([]);
  const ddRtsRef = useRef<number[]>([]);
  const ddLastTsRef = useRef<number>(performance.now());

  const resetAll = useCallback((nextMode: AddictionMode) => {
    setMode(nextMode);
    setChoices([]);
    setBalanceEur(2000);
    setDeckCounts({ A: 0, B: 0, C: 0, D: 0 });
    setLastOutcome(null);
    igtRtsRef.current = [];
    igtLastTsRef.current = performance.now();

    setDdIdx(0);
    setDdChoices([]);
    ddRtsRef.current = [];
    ddLastTsRef.current = performance.now();
  }, []);

  const handleDrawDeck = useCallback(
    (deckId: IgtDeckId) => {
      if (mode !== 'igt' || choices.length >= IGT_TOTAL_DRAWS) return;
      const now = performance.now();
      igtRtsRef.current.push(Math.round(now - igtLastTsRef.current));
      igtLastTsRef.current = now;

      const spec = IGT_DECKS[deckId];
      const curCount = deckCounts[deckId];
      const penalty = spec.penaltyCycle[curCount % spec.penaltyCycle.length];
      const nextBalance = balanceEur + spec.rewardPerDraw + penalty;
      const nextChoices = [...choices, deckId];

      setDeckCounts((prev) => ({ ...prev, [deckId]: prev[deckId] + 1 }));
      setBalanceEur(nextBalance);
      setChoices(nextChoices);
      setLastOutcome({ deck: deckId, reward: spec.rewardPerDraw, penalty });

      playBuzzerTone(soundEnabled, penalty < -100 ? 'error' : 'hit');

      if (nextChoices.length >= IGT_TOTAL_DRAWS) {
        const evalRes = computeIgtMetrics(nextChoices, 2000);
        const meanRt = Math.round(
          igtRtsRef.current.reduce((a, b) => a + b, 0) / Math.max(1, igtRtsRef.current.length)
        );
        onComplete({
          id: `igt-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'addiction_risk_igt',
          testName: 'Tomada de Risco Probabilístico (Adições / Jogo)',
          primaryMetricLabel: 'Net Score (C+D)-(A+B)',
          primaryMetricValue: `${evalRes.netScore >= 0 ? '+' : ''}${evalRes.netScore}`,
          secondaryMetricLabel: 'Pontuação Final / Escolhas Seguras',
          secondaryMetricValue: `${evalRes.finalBalanceEur} pts · ${evalRes.advantageousCount}/${IGT_TOTAL_DRAWS}`,
          accuracyPct: evalRes.advantageousPct,
          meanReactionMs: meanRt,
          errors: evalRes.disadvantageousCount,
          trialsCompleted: IGT_TOTAL_DRAWS,
          inputSource: 'Conjuntos A/B/C/D (Teclas 1–4)',
          rawSamplesMs: [...igtRtsRef.current],
        });
      }
    },
    [balanceEur, choices, deckCounts, mode, onComplete, soundEnabled]
  );

  const handleDelayChoice = useCallback(
    (pickedDelayed: boolean) => {
      if (mode !== 'delay_discounting' || ddIdx >= DELAY_DISCOUNT_ITEMS.length) return;
      const now = performance.now();
      ddRtsRef.current.push(Math.round(now - ddLastTsRef.current));
      ddLastTsRef.current = now;

      const curItem = DELAY_DISCOUNT_ITEMS[ddIdx];
      const nextChoices = [...ddChoices, { item: curItem, pickedDelayed }];
      setDdChoices(nextChoices);
      playBuzzerTone(soundEnabled, pickedDelayed ? 'hit' : 'cue');

      if (ddIdx + 1 >= DELAY_DISCOUNT_ITEMS.length) {
        const evalRes = evaluateDelayDiscounting(nextChoices);
        const meanRt = Math.round(
          ddRtsRef.current.reduce((a, b) => a + b, 0) / Math.max(1, ddRtsRef.current.length)
        );
        onComplete({
          id: `dd-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'addiction_risk_igt',
          testName: 'Desconto Temporal (Impulsividade de Recompensa)',
          primaryMetricLabel: 'Autocontrolo Temporal',
          primaryMetricValue: `${evalRes.selfControlPct.toFixed(1)}%`,
          secondaryMetricLabel: 'Parâmetro k / Impulsivas',
          secondaryMetricValue: `k=${evalRes.estimatedHyperbolicK} · ${evalRes.impulsiveChoices} imed.`,
          accuracyPct: evalRes.selfControlPct,
          meanReactionMs: meanRt,
          errors: evalRes.impulsiveChoices,
          trialsCompleted: DELAY_DISCOUNT_ITEMS.length,
          inputSource: 'Escolha Temporal (Teclas 1–2)',
          rawSamplesMs: [...ddRtsRef.current],
        });
      } else {
        setDdIdx((i) => i + 1);
      }
    },
    [ddChoices, ddIdx, mode, onComplete, soundEnabled]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      if (mode === 'igt') {
        if (e.key === '1') handleDrawDeck('A');
        else if (e.key === '2') handleDrawDeck('B');
        else if (e.key === '3') handleDrawDeck('C');
        else if (e.key === '4') handleDrawDeck('D');
      } else {
        if (e.key === '1') handleDelayChoice(false);
        else if (e.key === '2') handleDelayChoice(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDelayChoice, handleDrawDeck, mode, onAbort]);

  const currentDdItem = DELAY_DISCOUNT_ITEMS[Math.min(ddIdx, DELAY_DISCOUNT_ITEMS.length - 1)];

  return (
    <div className="flex flex-col gap-4">
      {/* Calibration & Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex rounded-lg border border-slate-700 bg-[#070E1A] p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => resetAll('igt')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                mode === 'igt'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              Conjuntos Probabilísticos (Risco)
            </button>
            <button
              type="button"
              onClick={() => resetAll('delay_discounting')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                mode === 'delay_discounting'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Desconto Temporal (k)
            </button>
          </div>

          {mode === 'igt' ? (
            <>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Jogada</div>
                <div className="text-xl font-mono font-semibold text-white tabular-nums">
                  {choices.length} / {IGT_TOTAL_DRAWS}
                </div>
              </div>
              <div className="h-8 w-px bg-slate-800" />
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Pontuação</div>
                <div
                  className={`text-xl font-mono font-semibold tabular-nums ${
                    balanceEur >= 2000 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {balanceEur} pts
                </div>
              </div>
            </>
          ) : (
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Decisão</div>
              <div className="text-xl font-mono font-semibold text-white tabular-nums">
                {ddIdx + 1} / {DELAY_DISCOUNT_ITEMS.length}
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

      {mode === 'igt' ? (
        <div className="p-6 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-6 max-w-4xl mx-auto w-full">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-300">
              Objetivo: maximizar a pontuação ao longo de 20 escolhas. Alguns conjuntos oferecem ganhos imediatos maiores, mas penalizações severas a prazo.
            </p>
            {lastOutcome && (
              <div className="text-xs font-mono px-3 py-1.5 rounded border border-slate-700 bg-[#0C1524] tabular-nums">
                {IGT_DECKS[lastOutcome.deck].label}: +{lastOutcome.reward} pts
                {lastOutcome.penalty < 0 && (
                  <span className="text-rose-400 ml-2">Penalização {lastOutcome.penalty} pts</span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {DECK_ORDER.map((deckId, idx) => (
              <button
                key={deckId}
                type="button"
                onClick={() => handleDrawDeck(deckId)}
                className="p-6 rounded-xl bg-[#0C1524] hover:bg-[#13233C] border border-slate-700 hover:border-[#00B4FF] flex flex-col items-center justify-center gap-2 transition-colors"
              >
                <span className="text-xs font-mono text-slate-400">Tecla {idx + 1}</span>
                <span className="text-3xl font-mono font-bold text-[#00B4FF]">{deckId}</span>
                <span className="text-sm font-semibold text-white">{IGT_DECKS[deckId].label}</span>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  Retiradas: {deckCounts[deckId]}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-7 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-6 max-w-3xl mx-auto w-full">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
              Avaliação de Impulsividade Temporal (Desconto Hiperbólico)
            </div>
            <h2 className="text-lg font-semibold text-white mt-1">
              Qual das duas recompensas prefere receber?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handleDelayChoice(false)}
              className="p-6 rounded-xl bg-[#0C1524] hover:bg-[#142540] border border-slate-700 hover:border-amber-400 text-left flex flex-col gap-2 transition-colors"
            >
              <span className="text-xs font-mono text-amber-300">Opção 1 · Imediata (Tecla 1)</span>
              <span className="text-3xl font-mono font-bold text-white tabular-nums">
                {currentDdItem.immediateEur} pts
              </span>
              <span className="text-xs text-slate-400">Recebidos hoje mesmo</span>
            </button>

            <button
              type="button"
              onClick={() => handleDelayChoice(true)}
              className="p-6 rounded-xl bg-[#0C1524] hover:bg-[#142540] border border-slate-700 hover:border-emerald-400 text-left flex flex-col gap-2 transition-colors"
            >
              <span className="text-xs font-mono text-emerald-400">Opção 2 · Diferida (Tecla 2)</span>
              <span className="text-3xl font-mono font-bold text-white tabular-nums">
                {currentDdItem.delayedEur} pts
              </span>
              <span className="text-xs text-slate-400">Garantidos em {currentDdItem.delayLabel}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

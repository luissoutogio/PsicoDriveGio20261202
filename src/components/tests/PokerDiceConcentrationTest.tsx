import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { computeReactionStats, type DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  CHOUMA_BINARY_ROUNDS,
  POKER_DICE_ROUNDS,
  type ChoumaBinarySymbol,
  type PokerDieFace,
  type PokerSuit,
} from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  initialMode?: ConcMode;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

type ConcMode = 'logical_dice' | 'chouma_binary';

const SYMBOL_CHAR: Record<PokerSuit, string> = {
  triangle: '▲',
  circle: '●',
  square: '■',
  diamond: '◆',
};

function LogicalDieTile({ die }: { die: PokerDieFace }) {
  const isAmber = die.suit === 'square' || die.suit === 'diamond';
  return (
    <div className="w-24 h-24 rounded-2xl bg-[#0C1524] border-2 border-slate-700 shadow-inner flex flex-col items-center justify-center select-none">
      <span className={`text-2xl font-mono font-bold leading-none ${isAmber ? 'text-amber-300' : 'text-cyan-300'}`}>
        {die.rank}
      </span>
      <span className={`text-2xl leading-none mt-1.5 ${isAmber ? 'text-amber-400' : 'text-cyan-400'}`}>
        {SYMBOL_CHAR[die.suit]}
      </span>
    </div>
  );
}

function ChoumaBinaryTile({ item }: { item: ChoumaBinarySymbol }) {
  if (item.kind === 'chouma') {
    const hasFiveBar = item.value >= 5;
    const ones = item.value % 5;
    return (
      <div
        className="w-24 h-24 rounded-2xl bg-[#0C1524] border-2 border-slate-700 shadow-inner flex flex-col items-center justify-center gap-2.5 select-none"
        aria-label={`Chouma ${item.value}`}
      >
        {hasFiveBar && <span className="w-12 h-2.5 rounded-sm bg-amber-400" />}
        {ones > 0 && (
          <div className="flex items-center justify-center gap-1.5">
            {Array.from({ length: ones }).map((_, k) => (
              <span key={k} className="w-2 h-8 rounded-sm bg-cyan-400" />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="w-24 h-24 rounded-2xl bg-[#0C1524] border-2 border-slate-700 shadow-inner flex flex-col items-center justify-center gap-3 px-4 select-none"
      aria-label={`Binário ${item.bits.join('')}`}
    >
      {item.bits.map((bit, idx) =>
        bit === 1 ? (
          <span key={idx} className="w-14 h-2.5 rounded-sm bg-cyan-400" />
        ) : (
          <div key={idx} className="w-14 flex items-center justify-between gap-2">
            <span className="flex-1 h-2.5 rounded-sm bg-amber-400/90" />
            <span className="flex-1 h-2.5 rounded-sm bg-amber-400/90" />
          </div>
        )
      )}
    </div>
  );
}

export function PokerDiceConcentrationTest({
  soundEnabled,
  initialMode = 'logical_dice',
  onComplete,
  onAbort,
}: Props) {
  const [mode, setMode] = useState<ConcMode>(initialMode);
  const [idx, setIdx] = useState(0);
  const [errors, setErrors] = useState(0);
  const [statusMsg, setStatusMsg] = useState(
    initialMode === 'logical_dice'
      ? 'Aplique a regra lógica ou seletiva ao conjunto de dados geométricos.'
      : 'Subitize as hastes Chouma (topo=5, haste=1) e padrões binários de 3 bits (contínua=1, partida=0).'
  );

  const startTsRef = useRef(performance.now());
  const rtsRef = useRef<number[]>([]);
  const errRef = useRef(0);

  const totalRounds =
    mode === 'logical_dice' ? POKER_DICE_ROUNDS.length : CHOUMA_BINARY_ROUNDS.length;
  const diceRound = POKER_DICE_ROUNDS[idx];
  const choumaRound = CHOUMA_BINARY_ROUNDS[idx];

  const switchMode = (nextMode: ConcMode) => {
    setMode(nextMode);
    setIdx(0);
    setErrors(0);
    rtsRef.current = [];
    errRef.current = 0;
    startTsRef.current = performance.now();
    setStatusMsg(
      nextMode === 'logical_dice'
        ? 'Aplique a regra lógica ou seletiva ao conjunto de dados geométricos.'
        : 'Subitize as hastes Chouma (topo=5, haste=1) e padrões binários de 3 bits (contínua=1, partida=0).'
    );
  };

  useEffect(() => {
    startTsRef.current = performance.now();
  }, [idx, mode]);

  const handleChoose = useCallback(
    (optIdx: number) => {
      const rt = Math.round(performance.now() - startTsRef.current);
      rtsRef.current.push(rt);
      const expectedIndex =
        mode === 'logical_dice' ? diceRound.correctIndex : choumaRound.correctIndex;

      if (optIdx === expectedIndex) {
        playBuzzerTone(soundEnabled, 'hit');
        setStatusMsg(`Correto (${rt} ms)`);
      } else {
        errRef.current += 1;
        setErrors(errRef.current);
        playBuzzerTone(soundEnabled, 'error');
        setStatusMsg(
          mode === 'logical_dice'
            ? 'Erro na seleção do dado lógico'
            : 'Erro na seleção do bloco Chouma / Binário'
        );
      }

      if (idx + 1 >= totalRounds) {
        const e = errRef.current;
        const stats = computeReactionStats(rtsRef.current);
        onComplete({
          id: `ldice-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'poker_dice',
          testName:
            mode === 'logical_dice'
              ? 'Concentração & Sequência (Dados Lógicos)'
              : 'Concentração & Lógica (Contagem Chouma / Binário)',
          primaryMetricLabel: 'Tempo Médio',
          primaryMetricValue: `${stats.meanMs} ms`,
          secondaryMetricLabel: 'Desafios Corretos',
          secondaryMetricValue: `${totalRounds - e}/${totalRounds}`,
          accuracyPct: Number((((totalRounds - e) / totalRounds) * 100).toFixed(1)),
          meanReactionMs: stats.meanMs,
          errors: e,
          trialsCompleted: totalRounds,
          inputSource:
            mode === 'logical_dice'
              ? 'Dados Lógicos SVG · Teclas 1–4'
              : 'Chouma & Binário 3-Bits · Teclas 1–4',
          rawSamplesMs: [...rtsRef.current],
        });
      } else {
        setIdx((i) => i + 1);
      }
    },
    [choumaRound.correctIndex, diceRound.correctIndex, idx, mode, onComplete, soundEnabled, totalRounds]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAbort();
      const k = ['1', '2', '3', '4'].indexOf(e.key);
      if (k >= 0) handleChoose(k);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleChoose, onAbort]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-1.5 p-1 bg-[#070E1A] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => switchMode('logical_dice')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                mode === 'logical_dice'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Dados Lógicos (▲●■◆)
            </button>
            <button
              type="button"
              onClick={() => switchMode('chouma_binary')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                mode === 'chouma_binary'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Chouma & Binário 3-Bits
            </button>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Desafio</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {idx + 1} / {totalRounds}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Erros</div>
            <div className="text-xl font-mono font-semibold text-rose-400 tabular-nums">{errors}</div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div className="text-sm text-slate-300">{statusMsg}</div>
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

      {mode === 'logical_dice' ? (
        <div className="p-6 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-6">
          <div className="p-4 rounded-lg bg-[#0C1524] border border-cyan-500/30">
            <div className="text-[11px] font-mono uppercase text-[#00B4FF] mb-1">
              {diceRound.kind === 'sequence' ? 'SEQUÊNCIA LÓGICA DE DADOS' : 'CONCENTRAÇÃO SELETIVA'}
            </div>
            <div className="text-base font-medium text-white">{diceRound.prompt}</div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 py-2">
            {diceRound.dice.map((die, i) => (
              <LogicalDieTile key={i} die={die} />
            ))}
            {diceRound.kind === 'sequence' && (
              <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-[#00B4FF] bg-[#0C1524] flex items-center justify-center text-3xl font-mono font-bold text-[#00B4FF]">
                ?
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {diceRound.options.map((opt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleChoose(i)}
                className="p-4 rounded-xl bg-[#0C1524] hover:bg-[#142540] border border-slate-700 hover:border-[#00B4FF] flex flex-col items-center gap-2.5 transition-colors"
              >
                <LogicalDieTile die={opt} />
                <span className="text-xs font-mono font-semibold text-[#00B4FF]">Dado [{i + 1}]</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-6">
          <div className="p-4 rounded-lg bg-[#0C1524] border border-amber-500/30 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase text-amber-400">
                {choumaRound.category === 'chouma'
                  ? 'SUBITIZAÇÃO CHOUMA (BASE-5)'
                  : choumaRound.category === 'binary3'
                  ? 'LÓGICA POSICIONAL 3-BITS'
                  : 'CODIFICAÇÃO CRUZADA CHOUMA ↔ 3-BITS'}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Chouma: Barra âmbar = 5 · Haste ciano = 1 | Binário: Contínua = 1 · Partida = 0
              </span>
            </div>
            <div className="text-base font-medium text-white">{choumaRound.prompt}</div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 py-2">
            {choumaRound.stimulus.map((item, i) => (
              <ChoumaBinaryTile key={i} item={item} />
            ))}
            {choumaRound.showQuestionSlot && (
              <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-amber-400 bg-[#0C1524] flex items-center justify-center text-3xl font-mono font-bold text-amber-400">
                ?
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {choumaRound.options.map((opt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleChoose(i)}
                className="p-4 rounded-xl bg-[#0C1524] hover:bg-[#142540] border border-slate-700 hover:border-amber-400 flex flex-col items-center gap-2.5 transition-colors"
              >
                <ChoumaBinaryTile item={opt} />
                <span className="text-xs font-mono font-semibold text-amber-300">Bloco [{i + 1}]</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


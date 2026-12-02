import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { computeReactionStats, type DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  applyCogbatTowerMove,
  clonePegs,
  COGBAT_TOWER_PUZZLES,
  isCogbatGoalReached,
} from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

const DISK_META: Record<number, { label: string; bg: string; border: string }> = {
  1: { label: 'Ciano', bg: '#06B6D4', border: '#A5F3FC' },
  2: { label: 'Âmbar', bg: '#F59E0B', border: '#FDE68A' },
  3: { label: 'Vermelho', bg: '#EF4444', border: '#FCA5A5' },
};

export function CogbatPlanningTest({ soundEnabled, onComplete, onAbort }: Props) {
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [pegs, setPegs] = useState<[number[], number[], number[]]>(() =>
    clonePegs(COGBAT_TOWER_PUZZLES[0].initialPegs)
  );
  const [selectedPeg, setSelectedPeg] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [statusMsg, setStatusMsg] = useState(
    'Planeie a sequência de movimentos antes de levantar o 1.º disco.'
  );

  const puzzleShownTsRef = useRef(performance.now());
  const firstMovePlannedRef = useRef(false);
  const planningLatenciesRef = useRef<number[]>([]);
  const excessMovesRef = useRef(0);
  const movesRef = useRef(0);

  const puzzle = COGBAT_TOWER_PUZZLES[puzzleIdx];

  useEffect(() => {
    puzzleShownTsRef.current = performance.now();
    firstMovePlannedRef.current = false;
  }, [puzzleIdx]);

  const resetCurrentPuzzle = useCallback(() => {
    setPegs(clonePegs(puzzle.initialPegs));
    setSelectedPeg(null);
    movesRef.current = 0;
    setMoves(0);
    setStatusMsg('Posição inicial reposta para replaneamento.');
  }, [puzzle.initialPegs]);

  const handlePegClick = useCallback(
    (pegIdx: number) => {
      if (selectedPeg === null) {
        if (pegs[pegIdx].length === 0) {
          setStatusMsg(`Haste ${pegIdx + 1} vazia — escolha uma haste com disco.`);
          return;
        }
        setSelectedPeg(pegIdx);
        playBuzzerTone(soundEnabled, 'cue');
        setStatusMsg(`Disco selecionado na Haste ${pegIdx + 1}. Escolha a haste de destino [1–3].`);
        return;
      }

      if (selectedPeg === pegIdx) {
        setSelectedPeg(null);
        setStatusMsg('Seleção cancelada.');
        return;
      }

      const res = applyCogbatTowerMove(pegs, selectedPeg, pegIdx, puzzle.capacities);
      if (!res.valid) {
        playBuzzerTone(soundEnabled, 'error');
        setStatusMsg(res.reason || 'Movimento inválido.');
        setSelectedPeg(null);
        return;
      }

      if (!firstMovePlannedRef.current) {
        firstMovePlannedRef.current = true;
        planningLatenciesRef.current.push(
          Math.round(performance.now() - puzzleShownTsRef.current)
        );
      }

      const nextMoves = movesRef.current + 1;
      movesRef.current = nextMoves;
      setMoves(nextMoves);
      setPegs(res.nextPegs);
      setSelectedPeg(null);
      playBuzzerTone(soundEnabled, 'hit');

      if (isCogbatGoalReached(res.nextPegs, puzzle.goalPegs)) {
        const excess = Math.max(0, nextMoves - puzzle.optimalMoves);
        excessMovesRef.current += excess;

        if (puzzleIdx + 1 >= COGBAT_TOWER_PUZZLES.length) {
          const stats = computeReactionStats(planningLatenciesRef.current);
          const totalOpt = COGBAT_TOWER_PUZZLES.reduce((a, p) => a + p.optimalMoves, 0);
          const efficiency = Number(
            Math.max(25, (totalOpt / (totalOpt + excessMovesRef.current)) * 100).toFixed(1)
          );
          onComplete({
            id: `cogbat-${Date.now()}`,
            timestampIso: new Date().toISOString(),
            testId: 'cogbat_planning',
            testName: 'Planeamento & Decisão Executiva (Torre 3 Hastes)',
            primaryMetricLabel: 'Tempo Planeamento Inicial',
            primaryMetricValue: `${stats.meanMs} ms`,
            secondaryMetricLabel: 'Excesso Movimentos',
            secondaryMetricValue: `+${excessMovesRef.current} mov. (ót. ${totalOpt})`,
            accuracyPct: efficiency,
            meanReactionMs: null,
            errors: excessMovesRef.current,
            trialsCompleted: COGBAT_TOWER_PUZZLES.length,
            inputSource: 'Torre 3 Hastes · Hastes 1–3 / Rato',
            rawSamplesMs: [...planningLatenciesRef.current],
          });
        } else {
          const nextIdx = puzzleIdx + 1;
          setPuzzleIdx(nextIdx);
          setPegs(clonePegs(COGBAT_TOWER_PUZZLES[nextIdx].initialPegs));
          movesRef.current = 0;
          setMoves(0);
          setSelectedPeg(null);
          setStatusMsg(
            `Meta atingida em ${nextMoves} mov. (ótimo ${puzzle.optimalMoves}). Próximo nível!`
          );
        }
      } else {
        setStatusMsg(`Movimento #${nextMoves} executado.`);
      }
    },
    [onComplete, pegs, puzzle, puzzleIdx, selectedPeg, soundEnabled]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAbort();
      else if (e.key === '1') handlePegClick(0);
      else if (e.key === '2') handlePegClick(1);
      else if (e.key === '3') handlePegClick(2);
      else if (e.key === 'r' || e.key === 'R') resetCurrentPuzzle();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePegClick, onAbort, resetCurrentPuzzle]);

  const renderTowerBoard = (
    boardPegs: [number[], number[], number[]],
    interactive: boolean
  ) => (
    <div className="grid grid-cols-3 gap-4 items-end pt-4 px-4 pb-3 rounded-xl bg-[#070E1A] border border-slate-800">
      {boardPegs.map((stack, pIdx) => {
        const cap = puzzle.capacities[pIdx];
        const isSelected = interactive && selectedPeg === pIdx;
        return (
          <button
            key={pIdx}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && handlePegClick(pIdx)}
            className={`flex flex-col items-center justify-end h-44 p-2 rounded-lg border transition-colors ${
              !interactive
                ? 'border-transparent cursor-default'
                : isSelected
                ? 'bg-[#00B4FF]/15 border-[#00B4FF]'
                : 'bg-[#0B1422] hover:bg-[#112036] border-slate-800 hover:border-slate-600'
            }`}
          >
            <div className="flex flex-col-reverse items-center gap-1.5 w-full mb-2">
              {Array.from({ length: cap }).map((_, slotIdx) => {
                const diskId = stack[slotIdx];
                if (!diskId) {
                  return (
                    <div
                      key={slotIdx}
                      className="w-3 h-7 rounded-sm bg-slate-700/60"
                    />
                  );
                }
                const meta = DISK_META[diskId];
                return (
                  <div
                    key={slotIdx}
                    className="w-16 h-7 rounded-full border-2 flex items-center justify-center text-[10px] font-mono font-bold text-slate-950"
                    style={{ backgroundColor: meta.bg, borderColor: meta.border }}
                  >
                    {meta.label}
                  </div>
                );
              })}
            </div>
            <div className="w-full h-2 rounded bg-slate-600" />
            <div className="text-[10px] font-mono text-slate-400 mt-1.5">
              {interactive ? `[${pIdx + 1}] Cap.${cap}` : `Meta H${pIdx + 1}`}
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Planeamento 3 Hastes</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {puzzleIdx + 1} / {COGBAT_TOWER_PUZZLES.length}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Movimentos (Ótimo)</div>
            <div className="text-xl font-mono font-semibold text-[#00B4FF] tabular-nums">
              {moves} <span className="text-sm text-slate-400">/ {puzzle.optimalMoves}</span>
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div className="text-sm text-slate-300">{statusMsg}</div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetCurrentPuzzle}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Repor [R]
          </button>
          <button
            type="button"
            onClick={onAbort}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/70 rounded-lg whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Abortar (Esc)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl bg-[#0B1422] border border-slate-800 flex flex-col gap-3">
          <div className="text-xs font-mono uppercase tracking-wider text-emerald-400">
            Objetivo (Configuração Meta · {puzzle.title})
          </div>
          {renderTowerBoard(puzzle.goalPegs, false)}
        </div>

        <div className="p-5 rounded-xl bg-[#0B1422] border border-[#00B4FF]/40 flex flex-col gap-3">
          <div className="text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
            Tabuleiro Ativo (Clique ou prima 1, 2, 3 para mover)
          </div>
          {renderTowerBoard(pegs, true)}
        </div>
      </div>
    </div>
  );
}

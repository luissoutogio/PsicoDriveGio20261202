import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import { computeReactionStats, type DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  computeMazeShortestPath,
  LABYRINTH_LEVELS,
} from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

export function LabyrinthTest({ soundEnabled, onComplete, onAbort }: Props) {
  const [levelIdx, setLevelIdx] = useState(0);
  const [pos, setPos] = useState(LABYRINTH_LEVELS[0].start);
  const [steps, setSteps] = useState(0);
  const [wallBumps, setWallBumps] = useState(0);
  const [visitedKeys, setVisitedKeys] = useState<string[]>([
    `${LABYRINTH_LEVELS[0].start.r},${LABYRINTH_LEVELS[0].start.c}`,
  ]);

  const startTsRef = useRef(performance.now());
  const stageTimesRef = useRef<number[]>([]);
  const totalBumpsRef = useRef(0);
  const totalStepsRef = useRef(0);
  const optimalSumRef = useRef(0);

  const maze = LABYRINTH_LEVELS[levelIdx];

  useEffect(() => {
    startTsRef.current = performance.now();
  }, [levelIdx]);

  const attemptMove = useCallback(
    (dr: number, dc: number) => {
      const nr = pos.r + dr;
      const nc = pos.c + dc;
      if (nr < 0 || nr >= maze.size || nc < 0 || nc >= maze.size || maze.grid[nr][nc] === 1) {
        totalBumpsRef.current += 1;
        setWallBumps((w) => w + 1);
        playBuzzerTone(soundEnabled, 'error');
        return;
      }

      const nextPos = { r: nr, c: nc };
      setPos(nextPos);
      setSteps((s) => s + 1);
      totalStepsRef.current += 1;
      setVisitedKeys((prev) =>
        prev.includes(`${nr},${nc}`) ? prev : [...prev, `${nr},${nc}`]
      );

      if (nr === maze.exit.r && nc === maze.exit.c) {
        const elapsed = Math.round(performance.now() - startTsRef.current);
        stageTimesRef.current.push(elapsed);
        const optimal = computeMazeShortestPath(maze.grid, maze.start, maze.exit);
        optimalSumRef.current += Math.max(1, optimal);
        playBuzzerTone(soundEnabled, 'hit');

        if (levelIdx + 1 >= LABYRINTH_LEVELS.length) {
          const stats = computeReactionStats(stageTimesRef.current);
          const ratio =
            optimalSumRef.current / Math.max(1, totalStepsRef.current);
          const bumpPenalty = Math.min(35, totalBumpsRef.current * 4);
          const accuracyPct = Number(
            Math.max(10, Math.min(100, ratio * 100 - bumpPenalty)).toFixed(1)
          );
          onComplete({
            id: `maze-${Date.now()}`,
            timestampIso: new Date().toISOString(),
            testId: 'labyrinth',
            testName: 'Teste de Labirinto (Entrada / Saída)',
            primaryMetricLabel: 'Eficiência Percurso',
            primaryMetricValue: `${accuracyPct.toFixed(1)}%`,
            secondaryMetricLabel: 'Passos / Colisões',
            secondaryMetricValue: `${totalStepsRef.current} (ót. ${optimalSumRef.current}) · ${totalBumpsRef.current} emb.`,
            accuracyPct,
            meanReactionMs: stats.meanMs,
            errors: totalBumpsRef.current,
            trialsCompleted: LABYRINTH_LEVELS.length,
            inputSource: 'Setas / WASD / Células Adjacentes',
            rawSamplesMs: [...stageTimesRef.current],
          });
        } else {
          const nextLvl = levelIdx + 1;
          const nextMaze = LABYRINTH_LEVELS[nextLvl];
          setLevelIdx(nextLvl);
          setPos(nextMaze.start);
          setSteps(0);
          setVisitedKeys([`${nextMaze.start.r},${nextMaze.start.c}`]);
        }
      }
    },
    [levelIdx, maze, onComplete, pos.c, pos.r, soundEnabled]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAbort();
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        attemptMove(-1, 0);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        attemptMove(1, 0);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        attemptMove(0, -1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        attemptMove(0, 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [attemptMove, onAbort]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Nível</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {levelIdx + 1} / {LABYRINTH_LEVELS.length}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Passos</div>
            <div className="text-xl font-mono font-semibold text-[#00B4FF] tabular-nums">{steps}</div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Colisões Parede</div>
            <div className="text-xl font-mono font-semibold text-rose-400 tabular-nums">{wallBumps}</div>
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

      <div className="p-6 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col lg:flex-row items-center justify-center gap-8">
        <div className="flex flex-col items-center gap-3">
          <div className="text-xs font-mono uppercase tracking-wider text-slate-300">{maze.title}</div>
          <div
            className="grid gap-1 p-3 bg-[#0B1422] rounded-xl border border-slate-700"
            style={{ gridTemplateColumns: `repeat(${maze.size}, minmax(0, 1fr))` }}
          >
            {maze.grid.map((row, r) =>
              row.map((cell, c) => {
                const isPlayer = pos.r === r && pos.c === c;
                const isStart = maze.start.r === r && maze.start.c === c;
                const isExit = maze.exit.r === r && maze.exit.c === c;
                const isVisited = visitedKeys.includes(`${r},${c}`);
                const isAdj = Math.abs(pos.r - r) + Math.abs(pos.c - c) === 1;
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    disabled={cell === 1 || !isAdj}
                    onClick={() => isAdj && attemptMove(r - pos.r, c - pos.c)}
                    aria-label={`Célula ${r},${c}`}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded flex items-center justify-center text-[10px] font-mono font-bold transition-colors ${
                      cell === 1
                        ? 'bg-slate-800 border border-slate-700/80 cursor-default'
                        : isPlayer
                        ? 'bg-[#00B4FF] text-slate-950 border-2 border-white'
                        : isExit
                        ? 'bg-emerald-500 text-slate-950 border border-emerald-200'
                        : isStart
                        ? 'bg-amber-500/30 text-amber-300 border border-amber-500/60'
                        : isVisited
                        ? 'bg-cyan-950/60 border border-cyan-800/50 text-cyan-400'
                        : 'bg-[#0F1B2E] border border-slate-800 hover:border-cyan-500/60'
                    }`}
                  >
                    {isPlayer ? '●' : isExit ? 'S' : isStart ? 'E' : ''}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Directional Pad for Touch / Non-Keyboard stations */}
        <div className="flex flex-col items-center gap-2">
          <div className="text-xs font-mono text-slate-400 mb-1">Controlo Direcional</div>
          <button
            type="button"
            onClick={() => attemptMove(-1, 0)}
            className="p-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
            aria-label="Cima"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => attemptMove(0, -1)}
              className="p-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
              aria-label="Esquerda"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => attemptMove(1, 0)}
              className="p-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
              aria-label="Baixo"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => attemptMove(0, 1)}
              className="p-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
              aria-label="Direita"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

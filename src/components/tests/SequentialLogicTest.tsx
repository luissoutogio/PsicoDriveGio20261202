import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { computeReactionStats, type DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  SEQUENTIAL_LOGIC_PUZZLES,
  type SeqLogicStep,
} from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

function renderSeqPieceSvg(step: SeqLogicStep, size = 86) {
  const fill =
    step.fillMode === 'solid'
      ? '#00B4FF'
      : step.fillMode === 'split'
      ? 'url(#halfSplitGrad)'
      : 'transparent';

  const notchPos: Record<SeqLogicStep['notchSide'], { cx: number; cy: number }> = {
    top: { cx: 50, cy: 12 },
    right: { cx: 88, cy: 50 },
    bottom: { cx: 50, cy: 88 },
    left: { cx: 12, cy: 50 },
  };
  const notch = notchPos[step.notchSide];

  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <linearGradient id="halfSplitGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="50%" stopColor="#00B4FF" />
          <stop offset="50%" stopColor="transparent" />
        </linearGradient>
      </defs>

      {step.shape === 'square' && (
        <rect
          x="18"
          y="18"
          width="64"
          height="64"
          rx="6"
          fill={fill}
          stroke="#38BDF8"
          strokeWidth="4"
        />
      )}
      {step.shape === 'circle' && (
        <circle cx="50" cy="50" r="32" fill={fill} stroke="#38BDF8" strokeWidth="4" />
      )}
      {step.shape === 'diamond' && (
        <polygon
          points="50,14 86,50 50,86 14,50"
          fill={fill}
          stroke="#38BDF8"
          strokeWidth="4"
        />
      )}
      {step.shape === 'hex' && (
        <polygon
          points="50,14 82,32 82,68 50,86 18,68 18,32"
          fill={fill}
          stroke="#38BDF8"
          strokeWidth="4"
        />
      )}

      {/* Interlocking Notch */}
      <circle cx={notch.cx} cy={notch.cy} r="7" fill="#F59E0B" stroke="#070E1A" strokeWidth="2.5" />

      {/* Center Pips */}
      <g>
        {Array.from({ length: step.dots }).map((_, i) => {
          const offsetX = 50 + (i - (step.dots - 1) / 2) * 12;
          return <circle key={i} cx={offsetX} cy="50" r="4" fill="#FFFFFF" />;
        })}
      </g>
    </svg>
  );
}

export function SequentialLogicTest({ soundEnabled, onComplete, onAbort }: Props) {
  const [idx, setIdx] = useState(0);
  const [errors, setErrors] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Selecione a peça [1–4] que completa exatamente a sequência lógica.');

  const startTsRef = useRef(performance.now());
  const rtsRef = useRef<number[]>([]);
  const errRef = useRef(0);
  const puzzle = SEQUENTIAL_LOGIC_PUZZLES[idx];

  useEffect(() => {
    startTsRef.current = performance.now();
  }, [idx]);

  const handleSelect = useCallback(
    (optIdx: number) => {
      const rt = Math.round(performance.now() - startTsRef.current);
      rtsRef.current.push(rt);
      if (optIdx === puzzle.correctIndex) {
        playBuzzerTone(soundEnabled, 'hit');
        setStatusMsg(`Encaixe lógico correto (${rt} ms)`);
      } else {
        errRef.current += 1;
        setErrors(errRef.current);
        playBuzzerTone(soundEnabled, 'error');
        setStatusMsg(`Incorreto · Regra: ${puzzle.ruleHint}`);
      }

      if (idx + 1 >= SEQUENTIAL_LOGIC_PUZZLES.length) {
        const total = SEQUENTIAL_LOGIC_PUZZLES.length;
        const e = errRef.current;
        const stats = computeReactionStats(rtsRef.current);
        onComplete({
          id: `seqlog-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'sequential_logic',
          testName: 'Encaixe de Figura "Lógica Sequencial"',
          primaryMetricLabel: 'Acertos Lógicos',
          primaryMetricValue: `${total - e}/${total}`,
          secondaryMetricLabel: 'Latência Média',
          secondaryMetricValue: `${stats.meanMs} ms`,
          accuracyPct: Number((((total - e) / total) * 100).toFixed(1)),
          meanReactionMs: stats.meanMs,
          errors: e,
          trialsCompleted: total,
          inputSource: 'Teclas 1–4 / Seleção Encaixe',
          rawSamplesMs: [...rtsRef.current],
        });
      } else {
        setIdx((i) => i + 1);
      }
    },
    [idx, onComplete, puzzle, soundEnabled]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAbort();
      const k = ['1', '2', '3', '4'].indexOf(e.key);
      if (k >= 0) handleSelect(k);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelect, onAbort]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Matriz</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {idx + 1} / {SEQUENTIAL_LOGIC_PUZZLES.length}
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

      <div className="p-6 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-6">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-3">
            Sequência Progressiva (1 → 2 → 3 → ?)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {puzzle.sequence.map((step, i) => (
              <div
                key={i}
                className="p-4 rounded-xl bg-[#0C1524] border border-slate-700 flex flex-col items-center justify-center gap-2"
              >
                <span className="text-[10px] font-mono text-slate-400">Etapa {i + 1}</span>
                {renderSeqPieceSvg(step)}
              </div>
            ))}
            <div className="p-4 rounded-xl bg-[#0B192E] border-2 border-dashed border-[#00B4FF]/70 flex flex-col items-center justify-center">
              <span className="text-3xl font-mono font-bold text-[#00B4FF]">?</span>
              <span className="text-[11px] font-mono text-slate-400 mt-1">Encaixe 4.ª Peça</span>
            </div>
          </div>
        </div>

        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-3">
            Opções de Encaixe (Teclas 1 a 4)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {puzzle.options.map((opt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSelect(i)}
                className="p-4 rounded-xl bg-[#0C1524] hover:bg-[#13223A] border border-slate-700 hover:border-[#00B4FF] flex flex-col items-center justify-center gap-2 transition-colors"
              >
                {renderSeqPieceSvg(opt)}
                <span className="text-xs font-mono font-semibold text-[#00B4FF]">Opção [{i + 1}]</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Briefcase, CheckCircle2, Compass, RotateCcw } from 'lucide-react';
import type { DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  computeRiasecProfile,
  RIASEC_DIM_LABELS,
  RIASEC_ITEMS,
  YOUTH_APTITUDE_QUESTIONS,
  type RiasecDim,
} from '../../utils/clinicalTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  initialMode?: VocMode;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

type VocMode = 'riasec' | 'aptitude_reasoning';
const DIMS_ORDER: RiasecDim[] = ['R', 'I', 'A', 'S', 'E', 'C'];
const LIKERT_OPTIONS = [
  { val: 1, label: 'Nada a ver comigo' },
  { val: 2, label: 'Pouco interesse' },
  { val: 3, label: 'Neutro / Indiferente' },
  { val: 4, label: 'Interesse relevante' },
  { val: 5, label: 'Forte identificação' },
];

function RiasecRadarSvg({ scores }: { scores: Record<RiasecDim, number> }) {
  const cx = 120;
  const cy = 120;
  const maxR = 82;
  const angleFor = (idx: number) => -Math.PI / 2 + (idx * 2 * Math.PI) / DIMS_ORDER.length;

  const polygonPoints = DIMS_ORDER.map((d, i) => {
    const r = (scores[d] / 100) * maxR;
    const a = angleFor(i);
    return `${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`;
  }).join(' ');

  return (
    <svg width="240" height="240" viewBox="0 0 240 240" className="mx-auto">
      {[0.25, 0.5, 0.75, 1].map((scale) => (
        <polygon
          key={scale}
          points={DIMS_ORDER.map((_, i) => {
            const a = angleFor(i);
            return `${cx + Math.cos(a) * maxR * scale},${cy + Math.sin(a) * maxR * scale}`;
          }).join(' ')}
          fill="none"
          stroke="#1E293B"
          strokeWidth="1"
        />
      ))}
      {DIMS_ORDER.map((d, i) => {
        const a = angleFor(i);
        const lx = cx + Math.cos(a) * (maxR + 18);
        const ly = cy + Math.sin(a) * (maxR + 18);
        return (
          <g key={d}>
            <line
              x1={cx}
              y1={cy}
              x2={cx + Math.cos(a) * maxR}
              y2={cy + Math.sin(a) * maxR}
              stroke="#334155"
              strokeWidth="1"
            />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#CBD5E1"
              fontSize="11"
              fontFamily="monospace"
              fontWeight="bold"
            >
              {d} ({scores[d]})
            </text>
          </g>
        );
      })}
      <polygon
        points={polygonPoints}
        fill="rgba(0,180,255,0.22)"
        stroke="#00B4FF"
        strokeWidth="2"
      />
    </svg>
  );
}

export function VocationalAptitudeTest({
  soundEnabled,
  initialMode = 'riasec',
  onComplete,
  onAbort,
}: Props) {
  const [mode, setMode] = useState<VocMode>(initialMode);

  // RIASEC state
  const [riasecIdx, setRiasecIdx] = useState(0);
  const [riasecResponses, setRiasecResponses] = useState<Record<number, number>>({});
  const [riasecSummary, setRiasecSummary] = useState(false);

  // Youth Multidimensional Reasoning state
  const [aptIdx, setAptIdx] = useState(0);
  const aptCorrectRef = useRef(0);
  const aptErrorsRef = useRef(0);
  const aptRtsRef = useRef<number[]>([]);
  const aptSpawnTsRef = useRef(performance.now());

  const switchMode = (next: VocMode) => {
    setMode(next);
    setRiasecIdx(0);
    setRiasecResponses({});
    setRiasecSummary(false);
    setAptIdx(0);
    aptCorrectRef.current = 0;
    aptErrorsRef.current = 0;
    aptRtsRef.current = [];
    aptSpawnTsRef.current = performance.now();
  };

  const curItem = RIASEC_ITEMS[Math.min(riasecIdx, RIASEC_ITEMS.length - 1)];
  const curApt = YOUTH_APTITUDE_QUESTIONS[Math.min(aptIdx, YOUTH_APTITUDE_QUESTIONS.length - 1)];

  const handleRateRiasec = useCallback(
    (val: number) => {
      if (mode !== 'riasec' || riasecSummary) return;
      playBuzzerTone(soundEnabled, 'cue');
      const next = { ...riasecResponses, [curItem.id]: val };
      setRiasecResponses(next);
      if (riasecIdx + 1 >= RIASEC_ITEMS.length) {
        setRiasecSummary(true);
        playBuzzerTone(soundEnabled, 'hit');
      } else {
        setRiasecIdx((i) => i + 1);
      }
    },
    [curItem.id, mode, riasecIdx, riasecResponses, riasecSummary, soundEnabled]
  );

  const handleAnswerApt = useCallback(
    (optIdx: number) => {
      if (mode !== 'aptitude_reasoning') return;
      const rt = Math.round(performance.now() - aptSpawnTsRef.current);
      aptRtsRef.current.push(rt);
      const ok = optIdx === curApt.correctIdx;
      if (ok) aptCorrectRef.current += 1;
      else aptErrorsRef.current += 1;
      playBuzzerTone(soundEnabled, ok ? 'hit' : 'error');

      if (aptIdx + 1 >= YOUTH_APTITUDE_QUESTIONS.length) {
        const total = YOUTH_APTITUDE_QUESTIONS.length;
        const pct = Number(((aptCorrectRef.current / total) * 100).toFixed(1));
        const meanRt = Math.round(
          aptRtsRef.current.reduce((a, b) => a + b, 0) / Math.max(1, aptRtsRef.current.length)
        );
        onComplete({
          id: `apt-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'vocational_aptitude',
          testName: 'Aptidão Pré-Universitária & Raciocínio Multifatorial',
          primaryMetricLabel: 'Índice Aptidão Analítica',
          primaryMetricValue: `${pct.toFixed(1)}%`,
          secondaryMetricLabel: 'Acertos / Latência Média',
          secondaryMetricValue: `${aptCorrectRef.current}/${total} · ${meanRt} ms`,
          accuracyPct: pct,
          meanReactionMs: meanRt,
          errors: aptErrorsRef.current,
          trialsCompleted: total,
          inputSource: 'Raciocínio Numérico, Verbal & Espacial',
          rawSamplesMs: [...aptRtsRef.current],
        });
      } else {
        setAptIdx((i) => i + 1);
        aptSpawnTsRef.current = performance.now();
      }
    },
    [aptIdx, curApt.correctIdx, mode, onComplete, soundEnabled]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      if (mode === 'riasec' && !riasecSummary && ['1', '2', '3', '4', '5'].includes(e.key)) {
        handleRateRiasec(Number(e.key));
      } else if (mode === 'aptitude_reasoning' && ['1', '2', '3', '4'].includes(e.key)) {
        handleAnswerApt(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAnswerApt, handleRateRiasec, mode, onAbort, riasecSummary]);

  const riasecProfile = riasecSummary ? computeRiasecProfile(riasecResponses) : null;

  const finalizeRiasec = () => {
    if (!riasecProfile) return;
    const topScore = riasecProfile.scores[riasecProfile.topDimension];
    onComplete({
      id: `riasec-${Date.now()}`,
      timestampIso: new Date().toISOString(),
      testId: 'vocational_aptitude',
      testName: `Orientação Vocacional 6 Eixos (${riasecProfile.hollandCode})`,
      primaryMetricLabel: 'Perfil Top 3',
      primaryMetricValue: riasecProfile.hollandCode,
      secondaryMetricLabel: 'Afinidade Dominante',
      secondaryMetricValue: `${RIASEC_DIM_LABELS[riasecProfile.topDimension].name} (${topScore}%)`,
      accuracyPct: Math.max(70, topScore),
      meanReactionMs: null,
      errors: 0,
      trialsCompleted: RIASEC_ITEMS.length,
      inputSource: 'Inventário Vocacional 6 Eixos (Jovens / Carreira)',
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex rounded-lg border border-slate-700 bg-[#070E1A] p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => switchMode('riasec')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                mode === 'riasec'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              Perfil Vocacional (6 Eixos)
            </button>
            <button
              type="button"
              onClick={() => switchMode('aptitude_reasoning')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                mode === 'aptitude_reasoning'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              Aptidão Analítica (Jovens)
            </button>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Progresso</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {mode === 'riasec'
                ? riasecSummary
                  ? `${RIASEC_ITEMS.length}/${RIASEC_ITEMS.length}`
                  : `${riasecIdx + 1} / ${RIASEC_ITEMS.length}`
                : `${aptIdx + 1} / ${YOUTH_APTITUDE_QUESTIONS.length}`}
            </div>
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

      {mode === 'riasec' ? (
        !riasecSummary ? (
          <div className="p-7 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-6 max-w-4xl mx-auto w-full">
            <div className="text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
              Dimensão Vocacional: {RIASEC_DIM_LABELS[curItem.dim].name}
            </div>
            <p className="text-lg font-medium text-white leading-relaxed">{curItem.statement}</p>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {LIKERT_OPTIONS.map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => handleRateRiasec(opt.val)}
                  className="p-4 rounded-lg bg-[#0C1524] hover:bg-[#142540] border border-slate-700 hover:border-[#00B4FF] text-left flex flex-col gap-1 transition-colors"
                >
                  <span className="text-lg font-mono font-bold text-[#00B4FF]">{opt.val}</span>
                  <span className="text-xs text-slate-200">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          riasecProfile && (
            <div className="p-6 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-5 max-w-4xl mx-auto w-full">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="text-xs font-mono uppercase text-[#00B4FF]">
                    Diagnóstico Vocacional Multidimensional (Pré-Universitário / Profissional)
                  </div>
                  <h2 className="text-2xl font-bold text-white mt-1">
                    Código Dominante: {riasecProfile.hollandCode}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={finalizeRiasec}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Registar Perfil Vocacional
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-5 bg-[#0C1524] border border-slate-800 rounded-xl p-3">
                  <RiasecRadarSvg scores={riasecProfile.scores} />
                </div>
                <div className="md:col-span-7 flex flex-col gap-3">
                  <div className="text-xs font-mono uppercase text-emerald-400">
                    Saídas Universitárias &amp; Áreas Recomendadas (Top 3)
                  </div>
                  {riasecProfile.recommendedPaths.map((path, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-lg bg-[#0C1524] border border-slate-800 text-sm text-slate-200"
                    >
                      <span className="font-mono font-bold text-[#00B4FF] mr-2">#{i + 1}</span>
                      {path}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        )
      ) : (
        <div className="p-7 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-6 max-w-3xl mx-auto w-full">
          <div className="text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
            Domínio: {curApt.domain}
          </div>
          <p className="text-lg font-medium text-white leading-relaxed">{curApt.prompt}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {curApt.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleAnswerApt(idx)}
                className="p-4 rounded-xl bg-[#0C1524] hover:bg-[#142540] border border-slate-700 hover:border-[#00B4FF] text-left flex items-center gap-3 transition-colors"
              >
                <span className="text-sm font-mono font-bold text-[#00B4FF] shrink-0">
                  [{idx + 1}]
                </span>
                <span className="text-sm text-white">{opt}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

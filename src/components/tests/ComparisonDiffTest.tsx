import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { computeReactionStats, type DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  GEOMETRIC_MOSAIC_PAIRS,
  type MosaicSectorColor,
  type MosaicSpec,
} from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  initialMode?: CompMode;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

type CompMode = 'telemetry' | 'geometric_mosaic';

interface ComparisonPair {
  id: number;
  label: string;
  identical: boolean;
  diffDetail: string;
  left: { code: string; speedKmh: number; rpm: number; warningOn: boolean; dots: number[] };
  right: { code: string; speedKmh: number; rpm: number; warningOn: boolean; dots: number[] };
}

const COMPARISON_PAIRS: ComparisonPair[] = [
  {
    id: 1,
    label: 'Painel Telemetria #01',
    identical: true,
    diffDetail: 'Sem alterações.',
    left: { code: 'PT-4829-XJ', speedKmh: 84, rpm: 2400, warningOn: false, dots: [1, 1, 0, 1, 0, 1] },
    right: { code: 'PT-4829-XJ', speedKmh: 84, rpm: 2400, warningOn: false, dots: [1, 1, 0, 1, 0, 1] },
  },
  {
    id: 2,
    label: 'Painel Telemetria #02',
    identical: false,
    diffDetail: 'Velocidade alterada (90 vs 96 km/h).',
    left: { code: 'EU-9104-KM', speedKmh: 90, rpm: 2800, warningOn: true, dots: [1, 0, 1, 1, 0, 0] },
    right: { code: 'EU-9104-KM', speedKmh: 96, rpm: 2800, warningOn: true, dots: [1, 0, 1, 1, 0, 0] },
  },
  {
    id: 3,
    label: 'Matriz Inspeção #03',
    identical: false,
    diffDetail: 'Ponto luminoso inferior alterado na grelha.',
    left: { code: 'DE-7731-BZ', speedKmh: 62, rpm: 1900, warningOn: false, dots: [1, 1, 1, 0, 1, 0] },
    right: { code: 'DE-7731-BZ', speedKmh: 62, rpm: 1900, warningOn: false, dots: [1, 1, 1, 0, 0, 1] },
  },
  {
    id: 4,
    label: 'Registo Veículo #04',
    identical: true,
    diffDetail: 'Exatamente idênticos.',
    left: { code: 'ES-5520-CR', speedKmh: 112, rpm: 3100, warningOn: false, dots: [0, 1, 1, 1, 1, 0] },
    right: { code: 'ES-5520-CR', speedKmh: 112, rpm: 3100, warningOn: false, dots: [0, 1, 1, 1, 1, 0] },
  },
  {
    id: 5,
    label: 'Código Chapa #05',
    identical: false,
    diffDetail: 'Dígito distinto no código (FR-8392 vs FR-8892).',
    left: { code: 'FR-8392-LN', speedKmh: 50, rpm: 1650, warningOn: true, dots: [1, 0, 0, 1, 1, 1] },
    right: { code: 'FR-8892-LN', speedKmh: 50, rpm: 1650, warningOn: true, dots: [1, 0, 0, 1, 1, 1] },
  },
  {
    id: 6,
    label: 'Indicador Alerta #06',
    identical: false,
    diffDetail: 'Estado de aviso luminoso distinto.',
    left: { code: 'NL-2041-VP', speedKmh: 78, rpm: 2200, warningOn: false, dots: [0, 1, 0, 1, 1, 1] },
    right: { code: 'NL-2041-VP', speedKmh: 78, rpm: 2200, warningOn: true, dots: [0, 1, 0, 1, 1, 1] },
  },
  {
    id: 7,
    label: 'Consola Padrão #07',
    identical: true,
    diffDetail: 'Exatamente idênticos.',
    left: { code: 'AT-6410-ST', speedKmh: 100, rpm: 2950, warningOn: true, dots: [1, 1, 0, 0, 1, 1] },
    right: { code: 'AT-6410-ST', speedKmh: 100, rpm: 2950, warningOn: true, dots: [1, 1, 0, 0, 1, 1] },
  },
  {
    id: 8,
    label: 'Telemetria RPM #08',
    identical: false,
    diffDetail: 'Rotação RPM diferente (2150 vs 2450).',
    left: { code: 'PL-3905-WA', speedKmh: 68, rpm: 2150, warningOn: false, dots: [1, 0, 1, 0, 1, 1] },
    right: { code: 'PL-3905-WA', speedKmh: 68, rpm: 2450, warningOn: false, dots: [1, 0, 1, 0, 1, 1] },
  },
];

const SECTOR_STYLE: Record<MosaicSectorColor, { fill: string; stroke: string }> = {
  cyan: { fill: 'rgba(0, 180, 255, 0.28)', stroke: '#38BDF8' },
  amber: { fill: 'rgba(245, 158, 11, 0.30)', stroke: '#FBBF24' },
  slate: { fill: 'rgba(30, 41, 59, 0.85)', stroke: '#475569' },
};

function polar(cx: number, cy: number, r: number, deg: number): string {
  const rad = (deg * Math.PI) / 180;
  return `${(cx + r * Math.cos(rad)).toFixed(2)},${(cy + r * Math.sin(rad)).toFixed(2)}`;
}

function MosaicSvg({ spec }: { spec: MosaicSpec }) {
  const cx = 90;
  const cy = 90;

  const starPoints = Array.from({ length: 16 }, (_, k) => {
    const r = k % 2 === 0 ? 32 : 19;
    const deg = -90 + k * 22.5 + spec.innerStarOffsetDeg;
    return polar(cx, cy, r, deg);
  }).join(' ');

  const outerOctagon = Array.from({ length: 8 }, (_, k) =>
    polar(cx, cy, 82, -90 + k * 45 + 22.5)
  ).join(' ');

  const centerPolygon =
    spec.centerShape === 'octagon'
      ? Array.from({ length: 8 }, (_, k) => polar(cx, cy, 12, -90 + k * 45 + 22.5)).join(' ')
      : Array.from({ length: 4 }, (_, k) => polar(cx, cy, 13, -90 + k * 90)).join(' ');

  return (
    <svg viewBox="0 0 180 180" className="w-44 h-44 select-none" aria-hidden="true">
      <polygon points={outerOctagon} fill="#050A14" stroke="#334155" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r={73} fill="none" stroke="#1E293B" strokeWidth="1" />

      {spec.sectors.map((color, i) => {
        const baseDeg = -90 + i * 45;
        const pts = [
          polar(cx, cy, 34, baseDeg - 15),
          polar(cx, cy, 62, baseDeg - 17),
          polar(cx, cy, 69, baseDeg),
          polar(cx, cy, 62, baseDeg + 17),
          polar(cx, cy, 34, baseDeg + 15),
        ].join(' ');
        const style = SECTOR_STYLE[color];
        return (
          <polygon
            key={i}
            points={pts}
            fill={style.fill}
            stroke={style.stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        );
      })}

      <polygon
        points={starPoints}
        fill="#0C1524"
        fillOpacity={0.92}
        stroke="#94A3B8"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {spec.outerNodes.map((active, i) => {
        const deg = (-90 + i * 45) * (Math.PI / 180);
        const nx = cx + 76 * Math.cos(deg);
        const ny = cy + 76 * Math.sin(deg);
        return (
          <circle
            key={i}
            cx={nx}
            cy={ny}
            r={active ? 4.2 : 3}
            fill={active ? '#FBBF24' : '#0F172A'}
            stroke={active ? '#FEF3C7' : '#334155'}
            strokeWidth="1.2"
          />
        );
      })}

      <polygon
        points={centerPolygon}
        fill="#070E1A"
        stroke="#00B4FF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {spec.centerShape === 'octagon' ? (
        <circle cx={cx} cy={cy} r={3.2} fill="#00B4FF" />
      ) : (
        <g stroke="#00B4FF" strokeWidth="1.2">
          <line x1={cx - 5} y1={cy} x2={cx + 5} y2={cy} />
          <line x1={cx} y1={cy - 5} x2={cx} y2={cy + 5} />
        </g>
      )}
    </svg>
  );
}

export function ComparisonDiffTest({
  soundEnabled,
  initialMode = 'telemetry',
  onComplete,
  onAbort,
}: Props) {
  const [mode, setMode] = useState<CompMode>(initialMode);
  const [idx, setIdx] = useState(0);
  const [errors, setErrors] = useState(0);
  const [statusMsg, setStatusMsg] = useState(
    initialMode === 'telemetry'
      ? 'Compare os dois painéis e indique se são Idênticos ou Diferentes.'
      : 'Inspecione os 8 eixos radiais, anel central e nós exteriores dos dois mosaicos.'
  );

  const startTsRef = useRef(performance.now());
  const rtsRef = useRef<number[]>([]);
  const errRef = useRef(0);

  const totalPairs =
    mode === 'telemetry' ? COMPARISON_PAIRS.length : GEOMETRIC_MOSAIC_PAIRS.length;
  const activePair =
    mode === 'telemetry' ? COMPARISON_PAIRS[idx] : GEOMETRIC_MOSAIC_PAIRS[idx];

  const switchMode = (nextMode: CompMode) => {
    setMode(nextMode);
    setIdx(0);
    setErrors(0);
    rtsRef.current = [];
    errRef.current = 0;
    startTsRef.current = performance.now();
    setStatusMsg(
      nextMode === 'telemetry'
        ? 'Compare os dois painéis e indique se são Idênticos ou Diferentes.'
        : 'Inspecione os 8 eixos radiais, anel central e nós exteriores dos dois mosaicos.'
    );
  };

  useEffect(() => {
    startTsRef.current = performance.now();
  }, [idx, mode]);

  const handleDecision = useCallback(
    (userSaysIdentical: boolean) => {
      const rt = Math.round(performance.now() - startTsRef.current);
      rtsRef.current.push(rt);
      const ok = userSaysIdentical === activePair.identical;

      if (ok) {
        playBuzzerTone(soundEnabled, 'hit');
        setStatusMsg(
          `Correto (${rt} ms) — ${activePair.identical ? 'Idênticos' : activePair.diffDetail}`
        );
      } else {
        errRef.current += 1;
        setErrors(errRef.current);
        playBuzzerTone(soundEnabled, 'error');
        setStatusMsg(`Erro — ${activePair.diffDetail}`);
      }

      if (idx + 1 >= totalPairs) {
        const stats = computeReactionStats(rtsRef.current);
        const e = errRef.current;
        onComplete({
          id: `comp-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'comparison_diff',
          testName:
            mode === 'telemetry'
              ? 'Comparação Visual / Diferenças'
              : 'Comparação Visual (Simetria Geométrica 8 Eixos)',
          primaryMetricLabel: 'Tempo Médio',
          primaryMetricValue: `${stats.meanMs} ms`,
          secondaryMetricLabel: 'Acertos',
          secondaryMetricValue: `${totalPairs - e}/${totalPairs}`,
          accuracyPct: Number((((totalPairs - e) / totalPairs) * 100).toFixed(1)),
          meanReactionMs: stats.meanMs,
          errors: e,
          trialsCompleted: totalPairs,
          inputSource:
            mode === 'telemetry'
              ? 'Painéis Telemetria · Teclas 1 / 2'
              : 'Mosaicos Simetria 8 Eixos · Teclas 1 / 2',
          rawSamplesMs: [...rtsRef.current],
        });
      } else {
        setIdx((i) => i + 1);
      }
    },
    [activePair, idx, mode, onComplete, soundEnabled, totalPairs]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAbort();
      else if (e.key === '1') handleDecision(true);
      else if (e.key === '2') handleDecision(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDecision, onAbort]);

  const renderTelemetryPanel = (title: string, data: ComparisonPair['left']) => (
    <div className="p-5 rounded-xl bg-[#070E1A] border border-slate-700 flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <span className="text-xs font-mono uppercase tracking-wider text-slate-400">{title}</span>
        <span className="font-mono text-sm font-bold text-[#00B4FF] tracking-widest">{data.code}</span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-lg bg-[#0C1524] border border-slate-800 text-center">
          <div className="text-[10px] font-mono uppercase text-slate-400">Velocidade</div>
          <div className="text-xl font-mono font-bold text-white tabular-nums mt-1">
            {data.speedKmh} <span className="text-xs text-slate-400">km/h</span>
          </div>
        </div>
        <div className="p-3 rounded-lg bg-[#0C1524] border border-slate-800 text-center">
          <div className="text-[10px] font-mono uppercase text-slate-400">Rotação</div>
          <div className="text-xl font-mono font-bold text-white tabular-nums mt-1">{data.rpm}</div>
        </div>
        <div className="p-3 rounded-lg bg-[#0C1524] border border-slate-800 text-center flex flex-col items-center justify-center">
          <div className="text-[10px] font-mono uppercase text-slate-400">Aviso</div>
          <div
            className={`mt-1.5 w-5 h-5 rounded-full border ${
              data.warningOn ? 'bg-amber-400 border-amber-200' : 'bg-slate-800 border-slate-600'
            }`}
          />
        </div>
      </div>

      <div className="p-3 rounded-lg bg-[#0C1524] border border-slate-800 flex items-center justify-center gap-4">
        {data.dots.map((active, i) => (
          <span
            key={i}
            className={`w-6 h-6 rounded border ${
              active ? 'bg-cyan-400 border-cyan-200' : 'bg-slate-900 border-slate-700'
            }`}
          />
        ))}
      </div>
    </div>
  );

  const renderMosaicPanel = (title: string, spec: MosaicSpec) => (
    <div className="p-5 rounded-xl bg-[#070E1A] border border-slate-700 flex flex-col items-center gap-3">
      <div className="w-full flex items-center justify-between border-b border-slate-800 pb-2">
        <span className="text-xs font-mono uppercase tracking-wider text-slate-400">{title}</span>
        <span className="text-[10px] font-mono uppercase text-cyan-400">8 Eixos Radiais</span>
      </div>
      <MosaicSvg spec={spec} />
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-1.5 p-1 bg-[#070E1A] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => switchMode('telemetry')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                mode === 'telemetry'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Painéis Telemetria
            </button>
            <button
              type="button"
              onClick={() => switchMode('geometric_mosaic')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                mode === 'geometric_mosaic'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Simetria Geométrica (8 Eixos)
            </button>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Comparação</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {idx + 1} / {totalPairs}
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

      {mode === 'telemetry' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderTelemetryPanel(
            `${COMPARISON_PAIRS[idx].label} · Referência (Esq)`,
            COMPARISON_PAIRS[idx].left
          )}
          {renderTelemetryPanel(
            `${COMPARISON_PAIRS[idx].label} · Comparação (Dir)`,
            COMPARISON_PAIRS[idx].right
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderMosaicPanel(
            `${GEOMETRIC_MOSAIC_PAIRS[idx].label} · Referência (Esq)`,
            GEOMETRIC_MOSAIC_PAIRS[idx].left
          )}
          {renderMosaicPanel(
            `${GEOMETRIC_MOSAIC_PAIRS[idx].label} · Comparação (Dir)`,
            GEOMETRIC_MOSAIC_PAIRS[idx].right
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => handleDecision(true)}
          className="py-4 px-6 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/60 text-emerald-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <Check className="w-5 h-5" />
          [1] Exatamente Idênticos
        </button>
        <button
          type="button"
          onClick={() => handleDecision(false)}
          className="py-4 px-6 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/60 text-rose-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <X className="w-5 h-5" />
          [2] Têm Diferenças
        </button>
      </div>
    </div>
  );
}


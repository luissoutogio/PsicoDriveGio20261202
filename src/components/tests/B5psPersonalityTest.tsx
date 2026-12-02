import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, GraduationCap, RotateCcw, Shield, ShieldCheck, Truck } from 'lucide-react';
import type { DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  B5PS_FACTOR_LABELS,
  B5PS_FIREFIGHTER_ITEMS,
  B5PS_ITEMS,
  B5PS_WEAPONS_ITEMS,
  B5PS_YOUTH_ELITE_ITEMS,
  computeSectorPersonalityScores,
  type BigFiveFactor,
  type PersonalitySectorProfile,
} from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  initialMode?: PersonalitySectorProfile;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

const LIKERT_OPTIONS = [
  { val: 1, label: '1 · Discordo Totalmente' },
  { val: 2, label: '2 · Discordo Parcialmente' },
  { val: 3, label: '3 · Neutro / Depende' },
  { val: 4, label: '4 · Concordo Parcialmente' },
  { val: 5, label: '5 · Concordo Totalmente' },
];

const FACTORS_ORDER: BigFiveFactor[] = [
  'conscientiousness',
  'emotional_stability',
  'agreeableness',
  'extraversion',
  'openness',
];

function PersonalityRadarSvg({ factors }: { factors: Record<BigFiveFactor, number> }) {
  const cx = 120;
  const cy = 120;
  const maxR = 84;
  const angleFor = (idx: number) => -Math.PI / 2 + (idx * 2 * Math.PI) / FACTORS_ORDER.length;

  const polygonPoints = FACTORS_ORDER.map((f, i) => {
    const r = (factors[f] / 100) * maxR;
    const a = angleFor(i);
    return `${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`;
  }).join(' ');

  return (
    <svg width="240" height="240" viewBox="0 0 240 240" className="mx-auto">
      {[0.25, 0.5, 0.75, 1].map((scale) => (
        <polygon
          key={scale}
          points={FACTORS_ORDER.map((_, i) => {
            const a = angleFor(i);
            return `${cx + Math.cos(a) * maxR * scale},${cy + Math.sin(a) * maxR * scale}`;
          }).join(' ')}
          fill="none"
          stroke="#1E293B"
          strokeWidth="1"
        />
      ))}
      {FACTORS_ORDER.map((f, i) => {
        const a = angleFor(i);
        const lx = cx + Math.cos(a) * (maxR + 18);
        const ly = cy + Math.sin(a) * (maxR + 18);
        return (
          <g key={f}>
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
              fill="#94A3B8"
              fontSize="9"
              fontFamily="monospace"
            >
              {B5PS_FACTOR_LABELS[f].short}
            </text>
          </g>
        );
      })}
      <polygon
        points={polygonPoints}
        fill="rgba(6,182,212,0.22)"
        stroke="#06B6D4"
        strokeWidth="2"
      />
    </svg>
  );
}

export function B5psPersonalityTest({
  soundEnabled,
  initialMode = 'drivers',
  onComplete,
  onAbort,
}: Props) {
  const [profile, setProfile] = useState<PersonalitySectorProfile>(initialMode);
  const [itemIdx, setItemIdx] = useState(0);
  const [responses, setResponses] = useState<Record<number, number>>({});
  const [summaryMode, setSummaryMode] = useState(false);
  const startTsRef = useRef(performance.now());

  const items =
    profile === 'weapons_security'
      ? B5PS_WEAPONS_ITEMS
      : profile === 'firefighters_emergency'
      ? B5PS_FIREFIGHTER_ITEMS
      : profile === 'youth_elite'
      ? B5PS_YOUTH_ELITE_ITEMS
      : B5PS_ITEMS;

  const item = items[Math.min(itemIdx, items.length - 1)];

  useEffect(() => {
    startTsRef.current = performance.now();
  }, [itemIdx, profile]);

  const switchProfile = (next: PersonalitySectorProfile) => {
    if (next === profile) return;
    setProfile(next);
    setItemIdx(0);
    setResponses({});
    setSummaryMode(false);
  };

  const handleRate = useCallback(
    (rating: number) => {
      if (summaryMode) return;
      playBuzzerTone(soundEnabled, 'cue');
      const updated = { ...responses, [item.id]: rating };
      setResponses(updated);

      if (itemIdx + 1 >= items.length) {
        setSummaryMode(true);
        playBuzzerTone(soundEnabled, 'hit');
      } else {
        setItemIdx((i) => i + 1);
      }
    },
    [item.id, itemIdx, items.length, responses, soundEnabled, summaryMode]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      if (!summaryMode && ['1', '2', '3', '4', '5'].includes(e.key)) {
        handleRate(Number(e.key));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRate, onAbort, summaryMode]);

  const computed = summaryMode ? computeSectorPersonalityScores(profile, responses) : null;

  const finalizeReport = () => {
    if (!computed) return;
    const profileLabel =
      profile === 'weapons_security'
        ? 'Armas, Segurança & Polícia'
        : profile === 'firefighters_emergency'
        ? 'Bombeiros & Proteção Civil'
        : profile === 'youth_elite'
        ? 'Pré-Universitários & Alta Competição'
        : 'Condutores Profissionais (5 Fatores)';
    onComplete({
      id: `b5ps-${Date.now()}`,
      timestampIso: new Date().toISOString(),
      testId: 'b5ps_personality',
      testName: `Personalidade Ocupacional (${profileLabel})`,
      primaryMetricLabel: 'Índice Segurança / Rigor',
      primaryMetricValue: `${computed.compositeSafetyPct.toFixed(1)}%`,
      secondaryMetricLabel: 'Sinceridade / Estab.',
      secondaryMetricValue: `Val. ${computed.validitySincerityPct}% · C ${computed.factors.conscientiousness}% · E ${computed.factors.emotional_stability}%`,
      accuracyPct: computed.compositeSafetyPct,
      meanReactionMs: null,
      errors: computed.validitySincerityPct < 60 ? 1 : 0,
      trialsCompleted: items.length,
      inputSource: `Escala 5 Fatores (${profileLabel})`,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex flex-wrap rounded-lg border border-slate-700 bg-[#070E1A] p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => switchProfile('drivers')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                profile === 'drivers'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              Condutores (5 Fatores)
            </button>
            <button
              type="button"
              onClick={() => switchProfile('weapons_security')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                profile === 'weapons_security'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Armas, Polícia &amp; Segurança
            </button>
            <button
              type="button"
              onClick={() => switchProfile('firefighters_emergency')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                profile === 'firefighters_emergency'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Bombeiros &amp; Emergência
            </button>
            <button
              type="button"
              onClick={() => switchProfile('youth_elite')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                profile === 'youth_elite'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Pré-Univ &amp; Elite
            </button>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Situação</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {summaryMode ? `${items.length}/${items.length}` : `${itemIdx + 1} / ${items.length}`}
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

      {!summaryMode ? (
        <div className="p-7 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-6 max-w-4xl mx-auto w-full">
          <div className="text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
            Dimensão: {B5PS_FACTOR_LABELS[item.factor].name}
          </div>
          <p className="text-lg font-medium text-white leading-relaxed">{item.situation}</p>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {LIKERT_OPTIONS.map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => handleRate(opt.val)}
                className="p-4 rounded-lg bg-[#0C1524] hover:bg-[#142540] border border-slate-700 hover:border-[#00B4FF] text-left flex flex-col gap-1 transition-colors"
              >
                <span className="text-lg font-mono font-bold text-[#00B4FF]">{opt.val}</span>
                <span className="text-xs text-slate-200">{opt.label.slice(4)}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        computed && (
          <div className="p-6 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-5 max-w-4xl mx-auto w-full">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs font-mono uppercase text-[#00B4FF]">
                  Perfil Psicométrico · Validade / Sinceridade: {computed.validitySincerityPct}%
                </div>
                <h2 className="text-xl font-bold text-white mt-1">{computed.profileSummary}</h2>
              </div>
              <button
                type="button"
                onClick={finalizeReport}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" />
                Registar Perfil no Histórico
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-5 bg-[#0C1524] border border-slate-800 rounded-xl p-3">
                <PersonalityRadarSvg factors={computed.factors} />
              </div>
              <div className="md:col-span-7 flex flex-col gap-3">
                {FACTORS_ORDER.map((factor) => {
                  const score = computed.factors[factor];
                  return (
                    <div key={factor} className="p-3 rounded-lg bg-[#0C1524] border border-slate-800">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-white">{B5PS_FACTOR_LABELS[factor].name}</span>
                        <span className="font-mono font-bold text-[#00B4FF] tabular-nums">{score}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                        <div className="h-full bg-[#00B4FF]" style={{ width: `${score}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}

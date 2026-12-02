import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, Play, RotateCcw, ShieldAlert } from 'lucide-react';
import { computeReactionStats, type DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  evaluateObstacleCheckTrial,
  OBSTACLE_SCENARIOS,
  type ObstacleSector,
} from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

const SECTOR_META: Record<ObstacleSector, { label: string; keyHint: string }> = {
  left: { label: 'Origem Esquerda (Espelho/Cruz.)', keyHint: '1' },
  front: { label: 'Origem Frontal (Faixa/Peões)', keyHint: '2' },
  right: { label: 'Origem Direita (Espelho/Ciclo.)', keyHint: '3' },
};

export function ObstacleCheckTest({ soundEnabled, onComplete, onAbort }: Props) {
  const [idx, setIdx] = useState(0);
  const [checkedSectors, setCheckedSectors] = useState<ObstacleSector[]>([]);
  const [errors, setErrors] = useState(0);
  const [feedback, setFeedback] = useState(
    'Inspecione TODAS as origens de possíveis obstáculos [1, 2, 3] antes de prosseguir!'
  );

  const startTsRef = useRef(performance.now());
  const rtsRef = useRef<number[]>([]);
  const errRef = useRef(0);
  const blindRef = useRef(0);

  const scenario = OBSTACLE_SCENARIOS[idx];

  useEffect(() => {
    startTsRef.current = performance.now();
  }, [idx]);

  const inspectSector = useCallback(
    (sector: ObstacleSector) => {
      setCheckedSectors((prev) => (prev.includes(sector) ? prev : [...prev, sector]));
      playBuzzerTone(soundEnabled, 'cue');
    },
    [soundEnabled]
  );

  const submitAction = useCallback(
    (action: 'proceed' | 'brake') => {
      const rt = Math.round(performance.now() - startTsRef.current);
      rtsRef.current.push(rt);
      const hasHazard = scenario.expectedAction === 'brake';
      const evalRes = evaluateObstacleCheckTrial(
        scenario.requiredSectors,
        checkedSectors,
        hasHazard,
        action
      );

      if (evalRes.correct) {
        playBuzzerTone(soundEnabled, 'hit');
        setFeedback(`Decisão segura (${rt} ms) — Origens verificadas corretamente.`);
      } else {
        errRef.current += 1;
        setErrors(errRef.current);
        if (evalRes.blindProceed) blindRef.current += 1;
        playBuzzerTone(soundEnabled, 'error');
        if (evalRes.blindProceed) {
          setFeedback('ERRO CRÍTICO: Avanço cego sem verificar todas as origens dos obstáculos!');
        } else if (evalRes.missedHazard) {
          setFeedback('ERRO: Avançou perante um obstáculo em aproximação!');
        } else {
          setFeedback('Travagem desnecessária: todas as origens estavam desimpedidas.');
        }
      }

      if (idx + 1 >= OBSTACLE_SCENARIOS.length) {
        const total = OBSTACLE_SCENARIOS.length;
        const e = errRef.current;
        const stats = computeReactionStats(rtsRef.current);
        onComplete({
          id: `obs-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'obstacle_check',
          testName: 'Verificação de Situação Desempedida',
          primaryMetricLabel: 'Segurança / Acertos',
          primaryMetricValue: `${total - e}/${total}`,
          secondaryMetricLabel: 'Avanços Cegos',
          secondaryMetricValue: `${blindRef.current} infrações`,
          accuracyPct: Number((((total - e) / total) * 100).toFixed(1)),
          meanReactionMs: stats.meanMs,
          errors: e,
          trialsCompleted: total,
          inputSource: 'Inspeção 1/2/3 + Enter (Prosseguir) / Espaço (Travar)',
          rawSamplesMs: [...rtsRef.current],
        });
      } else {
        setIdx((i) => i + 1);
        setCheckedSectors([]);
      }
    },
    [checkedSectors, idx, onComplete, scenario, soundEnabled]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAbort();
      else if (e.key === '1') inspectSector('left');
      else if (e.key === '2') inspectSector('front');
      else if (e.key === '3') inspectSector('right');
      else if (e.key === 'Enter') {
        e.preventDefault();
        submitAction('proceed');
      } else if (e.key === ' ') {
        e.preventDefault();
        submitAction('brake');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectSector, onAbort, submitAction]);

  const allChecked = scenario.requiredSectors.every((s) => checkedSectors.includes(s));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Cenário</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {idx + 1} / {OBSTACLE_SCENARIOS.length}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Origens Vistas</div>
            <div className="text-xl font-mono font-semibold text-[#00B4FF] tabular-nums">
              {checkedSectors.length} / 3
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Erros</div>
            <div className="text-xl font-mono font-semibold text-rose-400 tabular-nums">{errors}</div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div className="text-sm text-slate-300">{feedback}</div>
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

      <div className="p-5 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-5">
        <div>
          <h2 className="text-lg font-bold text-white">{scenario.title}</h2>
          <p className="text-xs text-slate-400 mt-1">{scenario.context}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['left', 'front', 'right'] as ObstacleSector[]).map((sector) => {
            const inspected = checkedSectors.includes(sector);
            const info = scenario.sectorContent[sector];
            const meta = SECTOR_META[sector];
            return (
              <button
                key={sector}
                type="button"
                onClick={() => inspectSector(sector)}
                className={`min-h-[150px] p-4 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                  !inspected
                    ? 'bg-[#0C1524] hover:bg-[#13223A] border-slate-700 hover:border-[#00B4FF]'
                    : info.status === 'hazard'
                    ? 'bg-rose-950/40 border-rose-500'
                    : 'bg-emerald-950/30 border-emerald-500/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase text-slate-300">{meta.label}</span>
                  <span className="text-xs font-mono font-bold text-[#00B4FF]">
                    [{meta.keyHint}]
                  </span>
                </div>

                {!inspected ? (
                  <div className="flex flex-col items-center justify-center py-4 text-center gap-2 text-slate-400">
                    <Eye className="w-6 h-6 text-[#00B4FF]" />
                    <span className="text-xs font-medium">Clique ou prima [{meta.keyHint}] para olhar origem</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 py-3">
                    {info.status === 'hazard' ? (
                      <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                    )}
                    <div>
                      <div
                        className={`text-xs font-mono font-bold uppercase ${
                          info.status === 'hazard' ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        {info.status === 'hazard' ? 'PERIGO DETETADO' : 'ORIGEM DESIMPEDIDA'}
                      </div>
                      <div className="text-sm text-white font-medium mt-0.5">{info.entityLabel}</div>
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={() => submitAction('proceed')}
            className={`py-4 px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 border transition-colors ${
              allChecked
                ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
            }`}
          >
            <Play className="w-4 h-4" />
            Prosseguir (Enter) {!allChecked && '· Falta olhar origens!'}
          </button>
          <button
            type="button"
            onClick={() => submitAction('brake')}
            className="py-4 px-5 rounded-xl bg-red-600 hover:bg-red-500 border border-red-400 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <ShieldAlert className="w-4 h-4" />
            Travar / Aguardar Obstáculo (Espaço)
          </button>
        </div>
      </div>
    </div>
  );
}

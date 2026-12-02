import { useCallback, useEffect, useRef, useState } from 'react';
import { Briefcase, Check, Forward, RotateCcw, ShieldBan } from 'lucide-react';
import { computeReactionStats, type DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  WORK_COGNITIVE_TRIALS,
  type WorkCognitiveTrial,
} from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

export function WorkCognitiveTest({ soundEnabled, onComplete, onAbort }: Props) {
  const [idx, setIdx] = useState(0);
  const [errors, setErrors] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Aplique a regra operacional ativa a cada guia de despacho.');

  const startTsRef = useRef(performance.now());
  const rtsRef = useRef<number[]>([]);
  const errRef = useRef(0);

  const trial = WORK_COGNITIVE_TRIALS[idx];

  useEffect(() => {
    startTsRef.current = performance.now();
  }, [idx]);

  const submitDecision = useCallback(
    (dec: WorkCognitiveTrial['expectedDecision']) => {
      const rt = Math.round(performance.now() - startTsRef.current);
      rtsRef.current.push(rt);
      if (dec === trial.expectedDecision) {
        playBuzzerTone(soundEnabled, 'hit');
        setStatusMsg(`Classificação correta (${rt} ms)`);
      } else {
        errRef.current += 1;
        setErrors(errRef.current);
        playBuzzerTone(soundEnabled, 'error');
        setStatusMsg(`Erro de critério! A regra exigia: ${trial.expectedDecision.toUpperCase()}`);
      }

      if (idx + 1 >= WORK_COGNITIVE_TRIALS.length) {
        const total = WORK_COGNITIVE_TRIALS.length;
        const e = errRef.current;
        const stats = computeReactionStats(rtsRef.current);
        onComplete({
          id: `workcog-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'work_cognitive',
          testName: 'Competência Cognitiva Operacional (Regras Dinâmicas)',
          primaryMetricLabel: 'Tempo Médio Decisão',
          primaryMetricValue: `${stats.meanMs} ms`,
          secondaryMetricLabel: 'Ordens Corretas',
          secondaryMetricValue: `${total - e}/${total}`,
          accuracyPct: Number((((total - e) / total) * 100).toFixed(1)),
          meanReactionMs: stats.meanMs,
          errors: e,
          trialsCompleted: total,
          inputSource: 'Classificação Operacional [1/2/3]',
          rawSamplesMs: [...rtsRef.current],
        });
      } else {
        setIdx((i) => i + 1);
      }
    },
    [idx, onComplete, soundEnabled, trial.expectedDecision]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAbort();
      else if (e.key === '1') submitDecision('aprovar');
      else if (e.key === '2') submitDecision('reencaminhar');
      else if (e.key === '3') submitDecision('bloquear');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onAbort, submitDecision]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Ordem</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {idx + 1} / {WORK_COGNITIVE_TRIALS.length}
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

      <div className="p-6 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col gap-5 max-w-4xl mx-auto w-full">
        <div className="p-4 rounded-lg bg-[#0F1E36] border border-[#00B4FF]/50">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase text-[#00B4FF] mb-1">
            <Briefcase className="w-4 h-4" />
            Regra Ativa: {trial.activeRule.replace('_', ' ')}
          </div>
          <p className="text-sm font-semibold text-white">{trial.ruleDescription}</p>
        </div>

        <div className="p-5 rounded-xl bg-[#0C1524] border border-slate-700 grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div>
            <div className="text-[10px] font-mono uppercase text-slate-400">Guia</div>
            <div className="text-base font-mono font-bold text-white mt-1">{trial.ticketCode}</div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase text-slate-400">Peso Bruto</div>
            <div className="text-base font-mono font-bold text-cyan-300 mt-1 tabular-nums">
              {(trial.weightKg / 1000).toFixed(1)} t
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase text-slate-400">Carga ADR</div>
            <div
              className={`text-base font-mono font-bold mt-1 ${
                trial.adrHazardous ? 'text-amber-400' : 'text-slate-300'
              }`}
            >
              {trial.adrHazardous ? 'SIM (ADR)' : 'NÃO'}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase text-slate-400">Documentação</div>
            <div
              className={`text-base font-mono font-bold mt-1 ${
                trial.docComplete ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {trial.docComplete ? 'COMPLETA' : 'INCOMPLETA'}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase text-slate-400">Turno</div>
            <div className="text-base font-mono font-bold text-white mt-1">{trial.shiftWindow}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => submitDecision('aprovar')}
            className="py-4 px-4 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/60 text-emerald-200 font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            [1] Aprovar Direto
          </button>
          <button
            type="button"
            onClick={() => submitDecision('reencaminhar')}
            className="py-4 px-4 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/60 text-amber-200 font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Forward className="w-4 h-4" />
            [2] Reencaminhar Cais
          </button>
          <button
            type="button"
            onClick={() => submitDecision('bloquear')}
            className="py-4 px-4 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/60 text-rose-200 font-semibold text-sm flex items-center justify-center gap-2"
          >
            <ShieldBan className="w-4 h-4" />
            [3] Bloquear Saída
          </button>
        </div>
      </div>
    </div>
  );
}

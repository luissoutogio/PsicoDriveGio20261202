import { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, MapPin, RotateCcw } from 'lucide-react';
import { computeReactionStats, type DiagnosticSessionRecord } from '../../utils/diagnostics';
import { DESTINATION_NODES, DESTINATION_TRIALS } from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

export function DestinationLocationTest({ soundEnabled, onComplete, onAbort }: Props) {
  const [trialIdx, setTrialIdx] = useState(0);
  const [errors, setErrors] = useState(0);
  const [feedback, setFeedback] = useState('Localize o destino final seguindo os vetores da bússola.');
  const startTsRef = useRef(performance.now());
  const rtListRef = useRef<number[]>([]);
  const errorsRef = useRef(0);

  const trial = DESTINATION_TRIALS[trialIdx];
  const startNode = DESTINATION_NODES.find((n) => n.id === trial.startNodeId)!;

  useEffect(() => {
    startTsRef.current = performance.now();
  }, [trialIdx]);

  const submitAnswer = useCallback(
    (chosenNodeId: string) => {
      const rt = Math.round(performance.now() - startTsRef.current);
      rtListRef.current.push(rt);
      const isCorrect = chosenNodeId === trial.targetNodeId;
      if (isCorrect) {
        playBuzzerTone(soundEnabled, 'hit');
        setFeedback(`Correto (${rt} ms) — Destino localizado!`);
      } else {
        errorsRef.current += 1;
        setErrors(errorsRef.current);
        playBuzzerTone(soundEnabled, 'error');
        const target = DESTINATION_NODES.find((n) => n.id === trial.targetNodeId)!;
        setFeedback(`Erro! O destino correto era ${target.label} (${target.shortCode}).`);
      }

      if (trialIdx + 1 >= DESTINATION_TRIALS.length) {
        const total = DESTINATION_TRIALS.length;
        const err = errorsRef.current;
        const stats = computeReactionStats(rtListRef.current);
        onComplete({
          id: `dest-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'destination_loc',
          testName: 'Localização de Destinos (Orientação Espacial)',
          primaryMetricLabel: 'Tempo Médio',
          primaryMetricValue: `${stats.meanMs} ms`,
          secondaryMetricLabel: 'Rotas Corretas',
          secondaryMetricValue: `${total - err}/${total}`,
          accuracyPct: Number((((total - err) / total) * 100).toFixed(1)),
          meanReactionMs: stats.meanMs,
          errors: err,
          trialsCompleted: total,
          inputSource: 'Mapa Interativo / Teclas 1–4',
          rawSamplesMs: [...rtListRef.current],
        });
      } else {
        setTrialIdx((i) => i + 1);
      }
    },
    [onComplete, soundEnabled, trial.targetNodeId, trialIdx]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx >= 0 && trial.optionsIds[idx]) {
        submitAnswer(trial.optionsIds[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onAbort, submitAnswer, trial.optionsIds]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Rota</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {trialIdx + 1} / {DESTINATION_TRIALS.length}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Interactive 4x4 City Grid */}
        <div className="lg:col-span-7 bg-[#070E1A] border border-slate-800 rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
              Planta de Quarteirões (Clique no destino final)
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-300">
              <Compass className="w-4 h-4" />
              N ↑ · S ↓ · E → · O ←
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2.5 bg-[#0A1322] p-4 rounded-lg border border-slate-800">
            {Array.from({ length: 16 }).map((_, idx) => {
              const r = Math.floor(idx / 4);
              const c = idx % 4;
              const node = DESTINATION_NODES.find((n) => n.row === r && n.col === c);
              const isStart = node?.id === startNode.id;
              if (!node) {
                return (
                  <div
                    key={idx}
                    className="h-20 rounded-lg border border-dashed border-slate-800/80 bg-[#070D18] flex items-center justify-center text-[10px] font-mono text-slate-600"
                  >
                    L{r + 1}·C{c + 1}
                  </div>
                );
              }
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => submitAnswer(node.id)}
                  className={`h-20 rounded-lg border p-2 flex flex-col items-center justify-center gap-1 transition-colors ${
                    isStart
                      ? 'bg-emerald-950/40 border-emerald-500 text-emerald-200'
                      : 'bg-[#101C30] hover:bg-[#172844] border-slate-700 hover:border-[#00B4FF] text-slate-100'
                  }`}
                >
                  <span className="text-sm font-mono font-bold">{node.shortCode}</span>
                  <span className="text-[11px] leading-tight text-center truncate w-full">
                    {node.label}
                  </span>
                  {isStart && (
                    <span className="text-[9px] font-mono uppercase text-emerald-400">PARTIDA</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Route Directive & Quick Answer Panel */}
        <div className="lg:col-span-5 bg-[#0B1422] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Instrução de Orientação
            </div>
            <div className="mt-3 p-4 rounded-lg bg-[#070E1A] border border-cyan-500/30">
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 mb-2">
                <MapPin className="w-4 h-4" />
                Origem: {startNode.label} ({startNode.shortCode})
              </div>
              <p className="text-sm font-medium text-white leading-relaxed">{trial.stepsText}</p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Seleção Rápida (Teclas 1–4)
            </div>
            {trial.optionsIds.map((optId, idx) => {
              const node = DESTINATION_NODES.find((n) => n.id === optId)!;
              return (
                <button
                  key={optId}
                  type="button"
                  onClick={() => submitAnswer(optId)}
                  className="flex items-center justify-between px-4 py-3 rounded-lg bg-[#0C1524] hover:bg-[#14233C] border border-slate-800 hover:border-[#00B4FF] text-left transition-colors"
                >
                  <span className="text-sm font-medium text-white">
                    [{idx + 1}] {node.label}
                  </span>
                  <span className="text-xs font-mono text-[#00B4FF]">{node.shortCode}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

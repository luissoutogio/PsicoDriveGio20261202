import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Bell, RotateCcw, TrainFront } from 'lucide-react';
import { computeReactionStats, type DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  TRAIN_DRIVER_SCENARIOS,
  type RailDriverAction,
} from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

const CAB_ACTIONS: Array<{ id: RailDriverAction; key: string; label: string; tone: string }> = [
  { id: 'accelerate_maintain', key: '1', label: 'Manter / Acelerar', tone: 'emerald' },
  { id: 'reduce_40', key: '2', label: 'Reduzir p/ 40 km/h', tone: 'amber' },
  { id: 'emergency_brake', key: '3', label: 'Travagem Emergência', tone: 'rose' },
  { id: 'horn_caution', key: '4', label: 'Buzina & Atenção', tone: 'cyan' },
];

export function TrainDriverPerceptionTest({ soundEnabled, onComplete, onAbort }: Props) {
  const [idx, setIdx] = useState(0);
  const [errors, setErrors] = useState(0);
  const [sifaDue, setSifaDue] = useState(false);
  const [sifaMisses, setSifaMisses] = useState(0);
  const [statusMsg, setStatusMsg] = useState(
    'Identifique o aspeto ferroviário e mantenha o pedal SIFA (Homem-Morto) reconhecido.'
  );

  const startTsRef = useRef(performance.now());
  const rtsRef = useRef<number[]>([]);
  const errRef = useRef(0);
  const sifaDueRef = useRef(false);
  const sifaMissRef = useRef(0);

  const scenario = TRAIN_DRIVER_SCENARIOS[idx];

  useEffect(() => {
    startTsRef.current = performance.now();
  }, [idx]);

  // Periodic SIFA dead-man vigilance check every 4.5s
  useEffect(() => {
    const id = window.setInterval(() => {
      if (sifaDueRef.current) {
        sifaMissRef.current += 1;
        setSifaMisses(sifaMissRef.current);
        playBuzzerTone(soundEnabled, 'error');
      }
      sifaDueRef.current = true;
      setSifaDue(true);
      playBuzzerTone(soundEnabled, 'cue');
    }, 4500);
    return () => window.clearInterval(id);
  }, [soundEnabled]);

  const ackSifa = useCallback(() => {
    if (!sifaDueRef.current) return;
    sifaDueRef.current = false;
    setSifaDue(false);
    playBuzzerTone(soundEnabled, 'hit');
  }, [soundEnabled]);

  const handleAction = useCallback(
    (act: RailDriverAction) => {
      const rt = Math.round(performance.now() - startTsRef.current);
      rtsRef.current.push(rt);

      if (act === scenario.expectedAction) {
        playBuzzerTone(soundEnabled, 'hit');
        setStatusMsg(`Comando correto (${rt} ms) — ${scenario.etcsCode}`);
      } else {
        errRef.current += 1;
        setErrors(errRef.current);
        playBuzzerTone(soundEnabled, 'error');
        setStatusMsg(`Erro de sinalização ferroviária! Esperado: ${scenario.expectedAction}`);
      }

      if (idx + 1 >= TRAIN_DRIVER_SCENARIOS.length) {
        const total = TRAIN_DRIVER_SCENARIOS.length;
        const totalErrors = errRef.current + sifaMissRef.current;
        const stats = computeReactionStats(rtsRef.current);
        const acc = Number(
          Math.max(0, ((total - Math.min(total, totalErrors)) / total) * 100).toFixed(1)
        );
        onComplete({
          id: `rail-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'train_driver',
          testName: 'Perceção & Reconhecimento Maquinistas',
          primaryMetricLabel: 'Tempo Médio Cabine',
          primaryMetricValue: `${stats.meanMs} ms`,
          secondaryMetricLabel: 'Sinais / SIFA Falhos',
          secondaryMetricValue: `${total - errRef.current}/${total} · ${sifaMissRef.current} SIFA`,
          accuracyPct: acc,
          meanReactionMs: stats.meanMs,
          errors: totalErrors,
          trialsCompleted: total,
          inputSource: 'Comandos Cabine [1–4] + SIFA [S/Espaço]',
          rawSamplesMs: [...rtsRef.current],
        });
      } else {
        setIdx((i) => i + 1);
      }
    },
    [idx, onComplete, scenario, soundEnabled]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAbort();
      else if (e.key === 's' || e.key === 'S' || e.key === ' ') {
        e.preventDefault();
        ackSifa();
      } else {
        const match = CAB_ACTIONS.find((a) => a.key === e.key);
        if (match) handleAction(match.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ackSifa, handleAction, onAbort]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Cantão</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {idx + 1} / {TRAIN_DRIVER_SCENARIOS.length}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Erros / SIFA</div>
            <div className="text-xl font-mono font-semibold text-rose-400 tabular-nums">
              {errors} / {sifaMisses}
            </div>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Railway Signal Mast & Track Corridor */}
        <div className="lg:col-span-7 p-6 rounded-xl bg-[#070E1A] border border-slate-800 flex flex-col sm:flex-row items-center gap-6 justify-around">
          <div className="w-28 py-5 px-4 rounded-2xl bg-slate-950 border-2 border-slate-700 flex flex-col items-center gap-4">
            <div
              className={`w-12 h-12 rounded-full border-2 ${
                scenario.aspect === 'red_stop' || scenario.aspect === 'obstacle_track'
                  ? 'bg-red-500 border-red-200'
                  : 'bg-slate-900 border-slate-700'
              }`}
            />
            <div
              className={`w-12 h-12 rounded-full border-2 ${
                scenario.aspect === 'yellow_caution' || scenario.aspect === 'double_yellow_40'
                  ? 'bg-amber-400 border-amber-100'
                  : 'bg-slate-900 border-slate-700'
              }`}
            />
            <div
              className={`w-12 h-12 rounded-full border-2 ${
                scenario.aspect === 'green_clear'
                  ? 'bg-emerald-500 border-emerald-200'
                  : scenario.aspect === 'double_yellow_40'
                  ? 'bg-amber-400 border-amber-100'
                  : 'bg-slate-900 border-slate-700'
              }`}
            />
          </div>

          <div className="flex-1 flex flex-col gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#00B4FF]">
              <TrainFront className="w-4 h-4" />
              {scenario.etcsCode}
            </div>
            <h2 className="text-xl font-bold text-white">{scenario.signalLabel}</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{scenario.hazardNote}</p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 rounded-lg bg-[#0C1524] border border-slate-800">
                <div className="text-[10px] font-mono uppercase text-slate-400">Velocidade Atual</div>
                <div className="text-xl font-mono font-bold text-white tabular-nums">
                  {scenario.currentSpeedKmh} km/h
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#0C1524] border border-slate-800">
                <div className="text-[10px] font-mono uppercase text-slate-400">Limite Sinalizado</div>
                <div className="text-xl font-mono font-bold text-amber-400 tabular-nums">
                  {scenario.trackSpeedLimitKmh} km/h
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Cab Action Desk + SIFA */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <button
            type="button"
            onClick={ackSifa}
            className={`p-4 rounded-xl border-2 flex items-center justify-between transition-colors ${
              sifaDue
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-[#0C1524] border-slate-800 text-slate-400'
            }`}
          >
            <span className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase">
              {sifaDue ? <AlertTriangle className="w-4 h-4 text-amber-300" /> : <Bell className="w-4 h-4" />}
              {sifaDue ? 'VIGILÂNCIA SIFA ATIVA — RECONHECER!' : 'SIFA / Homem-Morto Nominal'}
            </span>
            <span className="text-xs font-mono">[S / Espaço]</span>
          </button>

          <div className="grid grid-cols-1 gap-2.5">
            {CAB_ACTIONS.map((action) => (
              <button
                key={action.id}
                type="button"
                onClick={() => handleAction(action.id)}
                className="px-4 py-3.5 rounded-lg bg-[#0C1524] hover:bg-[#14233C] border border-slate-700 hover:border-[#00B4FF] flex items-center justify-between text-left transition-colors"
              >
                <span className="text-sm font-semibold text-white">{action.label}</span>
                <span className="text-xs font-mono text-[#00B4FF]">[{action.key}]</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, RotateCcw } from 'lucide-react';
import { computeReactionStats, type DiagnosticSessionRecord } from '../../utils/diagnostics';
import {
  computeDualZbaIntersectionMs,
  computeZbaArrivalTimeMs,
  DUAL_ZBA_TRIALS,
  evaluateZbaTrial,
  ZBA_TRIALS,
} from '../../utils/extendedTestsLogic';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  initialMode?: ZbaMode;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

type ZbaMode = 'single_vts' | 'dual_dgt';
const START_X = 70;
const TRACK_WIDTH = 900;

export function ZbaAnticipationTest({
  soundEnabled,
  initialMode = 'single_vts',
  onComplete,
  onAbort,
}: Props) {
  const [mode, setMode] = useState<ZbaMode>(initialMode);
  const [trialIdx, setTrialIdx] = useState(0);
  const [phase, setPhase] = useState<'moving' | 'feedback'>('moving');
  const [lastFeedback, setLastFeedback] = useState(
    initialMode === 'single_vts'
      ? 'Estime o instante exato de chegada após entrada na zona oculta.'
      : 'Estime o instante de colisão simultânea dos dois móveis na zona oculta.'
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const trialStartRef = useRef(0);
  const expectedArrivalRef = useRef(0);
  const answeredRef = useRef(false);
  const absErrorsRef = useRef<number[]>([]);
  const accuraciesRef = useRef<number[]>([]);
  const exactHitsRef = useRef(0);

  const trialsList = mode === 'single_vts' ? ZBA_TRIALS : DUAL_ZBA_TRIALS;
  const currentSingle = ZBA_TRIALS[Math.min(trialIdx, ZBA_TRIALS.length - 1)];
  const currentDual = DUAL_ZBA_TRIALS[Math.min(trialIdx, DUAL_ZBA_TRIALS.length - 1)];

  const finishTest = useCallback(() => {
    const stats = computeReactionStats(absErrorsRef.current);
    const meanAcc =
      accuraciesRef.current.length > 0
        ? Number(
            (
              accuraciesRef.current.reduce((a, b) => a + b, 0) / accuraciesRef.current.length
            ).toFixed(1)
          )
        : 0;
    const total = mode === 'single_vts' ? ZBA_TRIALS.length : DUAL_ZBA_TRIALS.length;
    onComplete({
      id: `zba-${Date.now()}`,
      timestampIso: new Date().toISOString(),
      testId: 'zba_anticipation',
      testName:
        mode === 'single_vts'
          ? 'Antecipação Tempo-Movimento (Oclusão 1 Objeto)'
          : 'Velocidade Antecipada Duplo Cruzamento (Colisão)',
      primaryMetricLabel: 'Erro Médio Absoluto',
      primaryMetricValue: `${stats.meanMs} ms`,
      secondaryMetricLabel: 'Estimativas Exatas (≤140ms)',
      secondaryMetricValue: `${exactHitsRef.current}/${total}`,
      accuracyPct: meanAcc,
      meanReactionMs: stats.meanMs,
      errors: total - exactHitsRef.current,
      trialsCompleted: total,
      inputSource: 'Espaço / Botão Antecipação Temporal',
      rawSamplesMs: [...absErrorsRef.current],
    });
  }, [mode, onComplete]);

  const handlePress = useCallback(() => {
    if (answeredRef.current || phase !== 'moving') return;
    answeredRef.current = true;
    const pressedAtMs = performance.now() - trialStartRef.current;
    const res = evaluateZbaTrial(expectedArrivalRef.current, pressedAtMs);

    absErrorsRef.current.push(res.absErrorMs);
    accuraciesRef.current.push(res.accuracyPct);
    if (res.absErrorMs <= 140) {
      exactHitsRef.current += 1;
      playBuzzerTone(soundEnabled, 'hit');
    } else {
      playBuzzerTone(soundEnabled, 'cue');
    }

    const sign = res.signedErrorMs >= 0 ? `+${res.signedErrorMs}` : `${res.signedErrorMs}`;
    setLastFeedback(`Desvio: ${sign} ms (${res.verdict.toUpperCase()}) · Precisão ${res.accuracyPct}%`);
    setPhase('feedback');

    window.setTimeout(() => {
      if (trialIdx + 1 >= trialsList.length) {
        finishTest();
      } else {
        setTrialIdx((i) => i + 1);
        setPhase('moving');
      }
    }, 900);
  }, [finishTest, phase, soundEnabled, trialIdx, trialsList.length]);

  const switchMode = (next: ZbaMode) => {
    if (next === mode) return;
    absErrorsRef.current = [];
    accuraciesRef.current = [];
    exactHitsRef.current = 0;
    setTrialIdx(0);
    setPhase('moving');
    setMode(next);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handlePress();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePress, onAbort]);

  useEffect(() => {
    if (phase !== 'moving') return;
    answeredRef.current = false;
    trialStartRef.current = performance.now();

    if (mode === 'single_vts') {
      expectedArrivalRef.current = computeZbaArrivalTimeMs(
        currentSingle.visibleDistPx,
        currentSingle.occludedDistPx,
        currentSingle.speedPxPerSec
      );
    } else {
      expectedArrivalRef.current = computeDualZbaIntersectionMs(currentDual);
    }

    let rafId = 0;
    const renderFrame = (now: number) => {
      const elapsedMs = now - trialStartRef.current;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#070E1A';
          ctx.fillRect(0, 0, TRACK_WIDTH, 260);
          ctx.fillStyle = '#0F1B2E';
          ctx.fillRect(40, 100, TRACK_WIDTH - 80, 64);

          if (mode === 'single_vts') {
            const occluderStartX = START_X + currentSingle.visibleDistPx;
            const targetX = occluderStartX + currentSingle.occludedDistPx;
            const curX = START_X + (elapsedMs / 1000) * currentSingle.speedPxPerSec;

            if (curX < occluderStartX) {
              ctx.fillStyle = '#00B4FF';
              ctx.fillRect(curX - 24, 114, 48, 36);
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(curX + 12, 120, 8, 24);
            }

            ctx.fillStyle = '#1E293B';
            ctx.fillRect(occluderStartX, 78, currentSingle.occludedDistPx, 108);
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 2;
            ctx.strokeRect(occluderStartX, 78, currentSingle.occludedDistPx, 108);
            ctx.fillStyle = '#94A3B8';
            ctx.font = 'bold 13px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('ZONA OCULTA', occluderStartX + currentSingle.occludedDistPx / 2, 136);

            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(targetX, 60);
            ctx.lineTo(targetX, 200);
            ctx.stroke();
            ctx.fillStyle = '#FBBF24';
            ctx.font = 'bold 12px monospace';
            ctx.fillText('META', targetX, 50);
          } else {
            const centerX = TRACK_WIDTH / 2;
            const startAX = centerX - currentDual.distFromCenterPx;
            const startBX = centerX + currentDual.distFromCenterPx;
            const curAX = startAX + (elapsedMs / 1000) * currentDual.speedAPxPerSec;
            const curBX = startBX - (elapsedMs / 1000) * currentDual.speedBPxPerSec;

            const occLeft = centerX - currentDual.occludeRadiusPx;
            const occWidth = currentDual.occludeRadiusPx * 2;

            if (curAX < occLeft) {
              ctx.fillStyle = '#00B4FF';
              ctx.fillRect(curAX - 20, 108, 40, 22);
            }
            if (curBX > occLeft + occWidth) {
              ctx.fillStyle = '#F43F5E';
              ctx.fillRect(curBX - 20, 136, 40, 22);
            }

            ctx.fillStyle = '#1E293B';
            ctx.fillRect(occLeft, 76, occWidth, 110);
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 2;
            ctx.strokeRect(occLeft, 76, occWidth, 110);
            ctx.fillStyle = '#94A3B8';
            ctx.font = 'bold 12px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('ZONA CEGA CRUZAMENTO', centerX, 136);

            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(centerX, 60);
            ctx.lineTo(centerX, 200);
            ctx.stroke();
          }
        }
      }

      if (!answeredRef.current && elapsedMs > expectedArrivalRef.current + 2200) {
        answeredRef.current = true;
        absErrorsRef.current.push(1800);
        accuraciesRef.current.push(0);
        playBuzzerTone(soundEnabled, 'error');
        setLastFeedback('Tempo excedido (+1800 ms atraso)');
        setPhase('feedback');
        window.setTimeout(() => {
          if (trialIdx + 1 >= trialsList.length) finishTest();
          else {
            setTrialIdx((i) => i + 1);
            setPhase('moving');
          }
        }, 850);
        return;
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [currentDual, currentSingle, finishTest, mode, phase, soundEnabled, trialIdx, trialsList.length]);

  const activeLabel = mode === 'single_vts' ? currentSingle.label : currentDual.label;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-5">
          <div className="inline-flex rounded-lg border border-slate-700 bg-[#070E1A] p-0.5">
            <button
              type="button"
              onClick={() => switchMode('single_vts')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'single_vts'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Alvo Único (Oclusão)
            </button>
            <button
              type="button"
              onClick={() => switchMode('dual_dgt')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'dual_dgt'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Cruzamento Duplo (Colisão)
            </button>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Ensaio</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {trialIdx + 1} / {trialsList.length}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div className="text-sm text-slate-300">{lastFeedback}</div>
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

      <div className="bg-[#070E1A] border border-slate-800 rounded-xl p-5 flex flex-col items-center gap-4">
        <div className="w-full flex items-center justify-between text-xs font-mono text-slate-400">
          <span>{activeLabel}</span>
          <span>Prima ESPAÇO quando cruzar a linha amarela</span>
        </div>
        <canvas
          ref={canvasRef}
          width={TRACK_WIDTH}
          height={260}
          className="w-full max-w-[900px] h-[240px] rounded-lg border border-slate-800"
        />
        <button
          type="button"
          onClick={handlePress}
          disabled={phase !== 'moving'}
          className="px-8 py-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center gap-2 transition-colors"
        >
          <Clock className="w-4 h-4" />
          {mode === 'single_vts' ? 'CRUZOU A META AGORA (ESPAÇO)' : 'ALINHAMENTO NO CENTRO AGORA (ESPAÇO)'}
        </button>
      </div>
    </div>
  );
}

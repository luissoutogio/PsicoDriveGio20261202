import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  computeBalanceEfficiencyPct,
  isBallInBalanceZone,
  stepBalanceBall,
  type BalanceBallState,
  type DiagnosticSessionRecord,
} from '../../utils/diagnostics';
import { playBuzzerTone } from '../AudioFeedback';

interface BalanceBarTestProps {
  soundEnabled: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

export function BalanceBarTest({ soundEnabled, onComplete, onAbort }: BalanceBarTestProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tiltInputRef = useRef(0); // -1..+1
  const keysHeldRef = useRef({ left: false, right: false });
  const barAngleRef = useRef(0);
  const soundRef = useRef(soundEnabled);
  const onCompleteRef = useRef(onComplete);
  const finishRef = useRef<(() => void) | null>(null);

  const [telemetry, setTelemetry] = useState({
    totalSec: 0,
    balancedSec: 0,
    efficiencyPct: 100,
    inZone: true,
  });

  soundRef.current = soundEnabled;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysHeldRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysHeldRef.current.right = true;
      if (e.key === 'r' || e.key === 'R' || e.key === 'Escape') {
        finishRef.current?.();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysHeldRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysHeldRef.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let ball: BalanceBallState = { posNorm: 0.08, velNorm: 0 };
    const startTime = performance.now();
    let lastTime = startTime;
    let balancedSec = 0;
    let wasInZone = true;
    let lastHud = 0;
    let rafId = 0;
    let finished = false;

    const finalize = () => {
      if (finished) return;
      finished = true;
      const totalSec = Math.max(0.1, (performance.now() - startTime) / 1000);
      const eff = computeBalanceEfficiencyPct(totalSec, balancedSec);
      onCompleteRef.current({
        id: `bal-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        testId: 'balance',
        testName: 'Teste de Equilíbrio (Barra e Esfera)',
        primaryMetricLabel: 'Eficiência',
        primaryMetricValue: `${eff.toFixed(1)}%`,
        secondaryMetricLabel: 'Bola em Equilíbrio / Total',
        secondaryMetricValue: `${balancedSec.toFixed(1)}s / ${totalSec.toFixed(1)}s`,
        accuracyPct: eff,
        meanReactionMs: null,
        errors: eff < 75 ? 1 : 0,
        trialsCompleted: 1,
        inputSource: 'Barra Sem Fios (XIAO ESP32-C3 Wi-Fi/BLE)',
      });
    };

    finishRef.current = finalize;

    const tick = (now: number) => {
      if (finished) return;
      const dtSec = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let targetTilt = tiltInputRef.current * 0.28;
      if (keysHeldRef.current.left && !keysHeldRef.current.right) targetTilt = -0.26;
      else if (keysHeldRef.current.right && !keysHeldRef.current.left) targetTilt = 0.26;

      // Subtle natural micro-perturbation to simulate real steel sphere instability
      const microNoise = Math.sin(now / 700) * 0.03;
      barAngleRef.current += (targetTilt - barAngleRef.current) * Math.min(1, dtSec * 8);

      ball = stepBalanceBall(ball, barAngleRef.current + microNoise, dtSec);
      const inZone = isBallInBalanceZone(ball.posNorm);
      if (inZone) {
        balancedSec += dtSec;
      } else if (wasInZone) {
        playBuzzerTone(soundRef.current, 'error');
      }
      wasInZone = inZone;

      const totalSec = (now - startTime) / 1000;
      const eff = computeBalanceEfficiencyPct(totalSec, balancedSec);

      // Render twin arched aluminum rails + steel ball matching the user's photos & video
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      bgGrad.addColorStop(0, '#0F1928');
      bgGrad.addColorStop(1, '#050A14');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      const cx = CANVAS_WIDTH / 2;
      const cy = CANVAS_HEIGHT / 2 + 30;
      const railHalfLen = 330;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(barAngleRef.current);

      // Balance center zone band on rail
      ctx.fillStyle = inZone ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.12)';
      ctx.fillRect(-railHalfLen * 0.45, -75, railHalfLen * 0.9, 130);

      // Left & right angled black handgrips matching Photo 2
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-railHalfLen + 40, 12);
      ctx.lineTo(-railHalfLen + 115, 135);
      ctx.moveTo(railHalfLen - 40, 12);
      ctx.lineTo(railHalfLen - 115, 135);
      ctx.stroke();

      // Twin parallel arched aluminum tubes
      [-8, 6].forEach((yOff) => {
        ctx.strokeStyle = yOff < 0 ? '#E2E8F0' : '#94A3B8';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(-railHalfLen, 24 + yOff);
        ctx.quadraticCurveTo(0, -34 + yOff, railHalfLen, 24 + yOff);
        ctx.stroke();
      });

      // Calculate ball position on arched curve
      const u = ball.posNorm; // -1..+1
      const bx = u * (railHalfLen - 26);
      const tNorm = (u + 1) / 2;
      // Quadratic bezier Y evaluation for P0=(24), P1=(-34), P2=(24)
      const byArch =
        Math.pow(1 - tNorm, 2) * 24 + 2 * (1 - tNorm) * tNorm * -34 + Math.pow(tNorm, 2) * 24;

      // Chrome steel ball matching Photo 3 & Video
      const ballGrad = ctx.createRadialGradient(bx - 7, byArch - 24, 3, bx, byArch - 18, 22);
      ballGrad.addColorStop(0, '#FFFFFF');
      ballGrad.addColorStop(0.4, '#CBD5E1');
      ballGrad.addColorStop(1, '#334155');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(bx, byArch - 18, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = inZone ? '#10B981' : '#EF4444';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.restore();

      if (now - lastHud > 90) {
        lastHud = now;
        setTelemetry({ totalSec, balancedSec, efficiencyPct: eff, inZone });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex flex-col gap-4">
      {/* Live telemetry matching exact video layout: Tempo Total, Bola em Equilíbrio, Eficiência */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Tempo Total</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {telemetry.totalSec.toFixed(1)} s
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Bola em Equilíbrio</div>
            <div className="text-xl font-mono font-semibold text-[#00B4FF] tabular-nums">
              {telemetry.balancedSec.toFixed(1)} s
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Eficiência</div>
            <div className={`text-xl font-mono font-semibold tabular-nums ${telemetry.inZone ? 'text-emerald-400' : 'text-amber-400'}`}>
              {telemetry.efficiencyPct.toFixed(1)}%
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => finishRef.current?.()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Finalizar Teste (BTN_VERMELHO)
          </button>
          <button
            type="button"
            onClick={onAbort}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Cancelar
          </button>
        </div>
      </div>

      <div className="relative bg-gradient-to-b from-[#0F1928] to-[#050A14] border border-slate-800 rounded-xl overflow-hidden flex items-center justify-center py-2">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          data-testid="balance-canvas"
          className="w-full max-w-[700px] aspect-[4/3] h-auto block"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <span className="text-xs text-slate-400">
          Incline a barra arqueada (← / → ou botões) para manter a esfera de aço dentro da zona central · 100% Sem Fios XIAO ESP32-C3 Wi-Fi/BLE
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onPointerDown={() => { tiltInputRef.current = -1; }}
            onPointerUp={() => { tiltInputRef.current = 0; }}
            onPointerLeave={() => { tiltInputRef.current = 0; }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-slate-800 hover:bg-slate-700 active:bg-[#00B4FF] active:text-slate-950 text-slate-100 rounded-lg border border-slate-700 select-none"
          >
            <ArrowLeft className="w-4 h-4" />
            Inclinar Esq.
          </button>
          <button
            type="button"
            onPointerDown={() => { tiltInputRef.current = 1; }}
            onPointerUp={() => { tiltInputRef.current = 0; }}
            onPointerLeave={() => { tiltInputRef.current = 0; }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-slate-800 hover:bg-slate-700 active:bg-[#00B4FF] active:text-slate-950 text-slate-100 rounded-lg border border-slate-700 select-none"
          >
            Inclinar Dir.
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

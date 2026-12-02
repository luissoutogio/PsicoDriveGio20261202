import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COORDINATION_DURATION_MS,
  computeCoordinationPrecision,
  computeTrackCenterX,
  isVehicleOffTrack,
  JOY_DIR_IDX,
  JOY_ESQ_IDX,
  stepVehiclePosition,
  type DiagnosticSessionRecord,
} from '../../utils/diagnostics';
import { playBuzzerTone } from '../AudioFeedback';

interface CoordinationTestProps {
  soundEnabled: boolean;
  initialMode?: CoordMode;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

type CoordMode = 'single' | 'dual_bimanual';

export function CoordinationTest({
  soundEnabled,
  initialMode = 'dual_bimanual',
  onComplete,
  onAbort,
}: CoordinationTestProps) {
  const [mode, setMode] = useState<CoordMode>(initialMode);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const steerLeftRef = useRef<number>(0);
  const steerRightRef = useRef<number>(0);
  const keysHeldRef = useRef({
    a: false,
    d: false,
    arrowLeft: false,
    arrowRight: false,
  });

  const soundRef = useRef(soundEnabled);
  const modeRef = useRef(mode);
  const onCompleteRef = useRef(onComplete);
  const onAbortRef = useRef(onAbort);

  const [hudState, setHudState] = useState({
    remainingSec: 20.0,
    errorsLeft: 0,
    errorsRight: 0,
    precision: 100,
    offTrack: false,
  });

  soundRef.current = soundEnabled;
  modeRef.current = mode;
  onCompleteRef.current = onComplete;
  onAbortRef.current = onAbort;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'a' || e.key === 'A') keysHeldRef.current.a = true;
      else if (e.key === 'd' || e.key === 'D') keysHeldRef.current.d = true;
      else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        keysHeldRef.current.arrowLeft = true;
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        keysHeldRef.current.arrowRight = true;
      } else if (e.key === 'Escape' || e.key === 'r' || e.key === 'R') {
        onAbortRef.current();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'a' || e.key === 'A') keysHeldRef.current.a = false;
      else if (e.key === 'd' || e.key === 'D') keysHeldRef.current.d = false;
      else if (e.key === 'ArrowLeft') keysHeldRef.current.arrowLeft = false;
      else if (e.key === 'ArrowRight') keysHeldRef.current.arrowRight = false;
    };
    const clearKeys = () => {
      keysHeldRef.current = { a: false, d: false, arrowLeft: false, arrowRight: false };
      steerLeftRef.current = 0;
      steerRightRef.current = 0;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearKeys);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let curX = CANVAS_WIDTH / 2;
    let curLeftX = CANVAS_WIDTH * 0.25;
    let curRightX = CANVAS_WIDTH * 0.75;
    let totalSamples = 0;
    let errLeft = 0;
    let errRight = 0;
    let lastOffTrack = false;
    let lastHudUpdate = 0;
    let lastFrameTime = performance.now();
    const startTime = performance.now();
    let frameAcc = 0;
    const fixedStepMs = 1000 / 60;
    let dashOffset = 0;
    let finished = false;

    const readAxes = (): { leftAxis: number; rightAxis: number } => {
      let leftAxis = steerLeftRef.current;
      let rightAxis = steerRightRef.current;

      if (modeRef.current === 'single') {
        if (keysHeldRef.current.a || keysHeldRef.current.arrowLeft) leftAxis = -1;
        else if (keysHeldRef.current.d || keysHeldRef.current.arrowRight) leftAxis = 1;
      } else {
        if (keysHeldRef.current.a && !keysHeldRef.current.d) leftAxis = -1;
        else if (keysHeldRef.current.d && !keysHeldRef.current.a) leftAxis = 1;

        if (keysHeldRef.current.arrowLeft && !keysHeldRef.current.arrowRight) rightAxis = -1;
        else if (keysHeldRef.current.arrowRight && !keysHeldRef.current.arrowLeft) rightAxis = 1;
      }

      if (typeof navigator !== 'undefined' && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        const padL = pads[JOY_ESQ_IDX] || pads[0];
        const padR = pads[JOY_DIR_IDX] || pads[1];
        if (leftAxis === 0 && padL?.axes?.[0] !== undefined) leftAxis = padL.axes[0];
        if (rightAxis === 0 && padR?.axes?.[0] !== undefined) rightAxis = padR.axes[0];
      }
      return { leftAxis, rightAxis };
    };

    const drawRoad = (px: number, offset: number, roadW = 142) => {
      const roadX = px - roadW / 2;
      const roadY = 250;
      const roadH = 260;

      ctx.save();
      ctx.fillStyle = '#2B3544';
      ctx.beginPath();
      ctx.roundRect(roadX, roadY, roadW, roadH, 10);
      ctx.fill();

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(roadX + 8, roadY + 6);
      ctx.lineTo(roadX + 8, roadY + roadH - 6);
      ctx.moveTo(roadX + roadW - 8, roadY + 6);
      ctx.lineTo(roadX + roadW - 8, roadY + roadH - 6);
      ctx.stroke();

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 4;
      ctx.setLineDash([22, 18]);
      ctx.lineDashOffset = -offset;
      ctx.beginPath();
      ctx.moveTo(px, roadY + 10);
      ctx.lineTo(px, roadY + roadH - 10);
      ctx.stroke();
      ctx.restore();
    };

    const drawVehicle = (x: number, axis: number, offTrack: boolean, accentHex: string, label: string) => {
      const drawY = 380;
      const tilt = axis < -0.5 ? -0.14 : axis > 0.5 ? 0.14 : 0;

      ctx.save();
      ctx.globalAlpha = offTrack ? 0.55 : 1.0;
      ctx.translate(x, drawY);
      ctx.rotate(tilt);

      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.roundRect(-24, -40, 48, 80, 11);
      ctx.fill();
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-17, -23, 34, 20, 4);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, 0, 22);
      ctx.restore();
    };

    const tick = (now: number) => {
      const rawDt = Math.min(50, now - lastFrameTime);
      lastFrameTime = now;
      const elapsed = now - startTime;

      if (elapsed >= COORDINATION_DURATION_MS && !finished) {
        finished = true;
        const isDual = modeRef.current === 'dual_bimanual';
        const totalChecked = isDual ? totalSamples * 2 : totalSamples;
        const totalErr = errLeft + errRight;
        const finalPrecision = computeCoordinationPrecision(totalChecked, totalErr);

        onCompleteRef.current({
          id: `coord-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          testId: 'coordination',
          testName: isDual
            ? 'Coordenação Bimanual Dupla (Protocolo IMT/DGT)'
            : 'Coordenação Simples (Carrinha)',
          primaryMetricLabel: 'Precisão Bimanual',
          primaryMetricValue: `${finalPrecision.toFixed(1)}%`,
          secondaryMetricLabel: isDual ? 'Erros Esq / Dir' : 'Erros Detetados',
          secondaryMetricValue: isDual ? `${errLeft} E · ${errRight} D` : `${totalErr}`,
          accuracyPct: finalPrecision,
          meanReactionMs: null,
          errors: totalErr,
          trialsCompleted: totalChecked,
          inputSource: isDual
            ? '2× Joysticks ESP32-C3 (A/D + Setas ←/→)'
            : 'Joystick Esq / Teclado',
        });
        return;
      }

      frameAcc += rawDt;
      let latestL = 0;
      let latestR = 0;

      while (frameAcc >= fixedStepMs) {
        const axes = readAxes();
        latestL = axes.leftAxis;
        latestR = axes.rightAxis;
        const tSec = elapsed / 1000;

        if (modeRef.current === 'single') {
          curX = stepVehiclePosition(curX, latestL, CANVAS_WIDTH);
          const trackX = computeTrackCenterX(tSec, CANVAS_WIDTH);
          const off = isVehicleOffTrack(curX, trackX);
          totalSamples += 1;
          if (off) {
            errLeft += 1;
            if (!lastOffTrack) playBuzzerTone(soundRef.current, 'error');
          }
          lastOffTrack = off;
        } else {
          const nextL =
            curLeftX + (Math.abs(latestL) > 0.5 ? Math.sign(latestL) * 7 : 0);
          curLeftX = Math.max(84, Math.min(CANVAS_WIDTH * 0.45, nextL));

          const nextR =
            curRightX + (Math.abs(latestR) > 0.5 ? Math.sign(latestR) * 7 : 0);
          curRightX = Math.max(CANVAS_WIDTH * 0.55, Math.min(CANVAS_WIDTH - 84, nextR));

          const trackLX = CANVAS_WIDTH * 0.25 + Math.sin(tSec * 1.45) * 140;
          const trackRX = CANVAS_WIDTH * 0.75 + Math.cos(tSec * 1.85) * 140;

          const offL = Math.abs(curLeftX - trackLX) >= 56;
          const offR = Math.abs(curRightX - trackRX) >= 56;
          totalSamples += 1;
          if (offL) errLeft += 1;
          if (offR) errRight += 1;
          if ((offL || offR) && !lastOffTrack) {
            playBuzzerTone(soundRef.current, 'error');
          }
          lastOffTrack = offL || offR;
        }
        dashOffset = (dashOffset + 4) % 40;
        frameAcc -= fixedStepMs;
      }

      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      bgGrad.addColorStop(0, '#0F1928');
      bgGrad.addColorStop(1, '#050A14');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      const tSec = elapsed / 1000;
      if (modeRef.current === 'single') {
        const px = computeTrackCenterX(tSec, CANVAS_WIDTH);
        const isOff = isVehicleOffTrack(curX, px);
        drawRoad(px, dashOffset, 142);
        drawVehicle(curX, latestL, isOff, '#00B4FF', 'VAN');
      } else {
        // Center divider
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(CANVAS_WIDTH / 2, 160);
        ctx.lineTo(CANVAS_WIDTH / 2, 600);
        ctx.stroke();
        ctx.setLineDash([]);

        const trackLX = CANVAS_WIDTH * 0.25 + Math.sin(tSec * 1.45) * 140;
        const trackRX = CANVAS_WIDTH * 0.75 + Math.cos(tSec * 1.85) * 140;
        const offL = Math.abs(curLeftX - trackLX) >= 56;
        const offR = Math.abs(curRightX - trackRX) >= 56;

        drawRoad(trackLX, dashOffset, 128);
        drawRoad(trackRX, dashOffset, 128);
        drawVehicle(curLeftX, latestL, offL, '#00B4FF', 'ESQ');
        drawVehicle(curRightX, latestR, offR, '#F59E0B', 'DIR');
      }

      if (now - lastHudUpdate > 90) {
        lastHudUpdate = now;
        const totalChecked = modeRef.current === 'dual_bimanual' ? totalSamples * 2 : totalSamples;
        setHudState({
          remainingSec: Math.max(0, (COORDINATION_DURATION_MS - elapsed) / 1000),
          errorsLeft: errLeft,
          errorsRight: errRight,
          precision: computeCoordinationPrecision(totalChecked, errLeft + errRight),
          offTrack: lastOffTrack,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-5">
          <div className="inline-flex rounded-lg border border-slate-700 bg-[#070E1A] p-0.5">
            <button
              type="button"
              onClick={() => setMode('dual_bimanual')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'dual_bimanual'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Bimanual Duplo (2 Mãos · IMT/DGT)
            </button>
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'single'
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Pista Simples (1 Mão)
            </button>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Restante</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {hudState.remainingSec.toFixed(1)} s
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Precisão</div>
            <div className="text-xl font-mono font-semibold text-[#00B4FF] tabular-nums">
              {hudState.precision.toFixed(1)}%
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              {mode === 'dual_bimanual' ? 'Erros (E / D)' : 'Erros'}
            </div>
            <div className={`text-xl font-mono font-semibold tabular-nums ${hudState.offTrack ? 'text-rose-400' : 'text-slate-200'}`}>
              {mode === 'dual_bimanual'
                ? `${hudState.errorsLeft} / ${hudState.errorsRight}`
                : hudState.errorsLeft}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onAbort}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/70 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Abortar (Esc)
        </button>
      </div>

      <div className="relative bg-gradient-to-b from-[#0F1928] to-[#050A14] border border-slate-800 rounded-xl overflow-hidden flex items-center justify-center py-2">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          data-testid="coordination-canvas"
          className="w-full max-w-[700px] aspect-[4/3] h-auto block"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-cyan-400 mr-1">Mão Esq (A/D):</span>
          <button
            type="button"
            onPointerDown={() => { steerLeftRef.current = -1; }}
            onPointerUp={() => { steerLeftRef.current = 0; }}
            onPointerLeave={() => { steerLeftRef.current = 0; }}
            className="inline-flex items-center gap-1 px-4 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> A
          </button>
          <button
            type="button"
            onPointerDown={() => { steerLeftRef.current = 1; }}
            onPointerUp={() => { steerLeftRef.current = 0; }}
            onPointerLeave={() => { steerLeftRef.current = 0; }}
            className="inline-flex items-center gap-1 px-4 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700"
          >
            D <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {mode === 'dual_bimanual' && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-amber-400 mr-1">Mão Dir (←/→):</span>
            <button
              type="button"
              onPointerDown={() => { steerRightRef.current = -1; }}
              onPointerUp={() => { steerRightRef.current = 0; }}
              onPointerLeave={() => { steerRightRef.current = 0; }}
              className="inline-flex items-center gap-1 px-4 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> ←
            </button>
            <button
              type="button"
              onPointerDown={() => { steerRightRef.current = 1; }}
              onPointerUp={() => { steerRightRef.current = 0; }}
              onPointerLeave={() => { steerRightRef.current = 0; }}
              className="inline-flex items-center gap-1 px-4 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700"
            >
              → <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import {
  buildNervesWirePath,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  computeNervesStabilityPct,
  minDistanceToNervesWire,
  type DiagnosticSessionRecord,
  type Point2D,
} from '../../utils/diagnostics';
import { playBuzzerTone } from '../AudioFeedback';

interface NervesLoopTestProps {
  soundEnabled: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

const WIRE_WIDTH = 900;
const WIRE_HEIGHT = 460;
const RING_TOLERANCE_PX = 16;

export function NervesLoopTest({ soundEnabled, onComplete, onAbort }: NervesLoopTestProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ringPosRef = useRef<Point2D>({ x: 112, y: CANVAS_HEIGHT / 2 });
  const pointerActiveRef = useRef(false);
  const keysHeldRef = useRef({ up: false, down: false, left: false, right: false });
  const soundRef = useRef(soundEnabled);
  const onCompleteRef = useRef(onComplete);
  const onAbortRef = useRef(onAbort);
  const finishTriggerRef = useRef<(() => void) | null>(null);

  const [hud, setHud] = useState({
    elapsedSec: 0,
    touches: 0,
    contactMs: 0,
    progressPct: 0,
    touchingNow: false,
  });

  soundRef.current = soundEnabled;
  onCompleteRef.current = onComplete;
  onAbortRef.current = onAbort;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAbortRef.current();
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysHeldRef.current.up = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysHeldRef.current.down = true;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysHeldRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysHeldRef.current.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysHeldRef.current.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysHeldRef.current.down = false;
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

    const rawPath = buildNervesWirePath(WIRE_WIDTH, WIRE_HEIGHT);
    const offsetX = (CANVAS_WIDTH - WIRE_WIDTH) / 2;
    const offsetY = (CANVAS_HEIGHT - WIRE_HEIGHT) / 2;
    const wire = rawPath.map((p) => ({ x: p.x + offsetX, y: p.y + offsetY }));
    ringPosRef.current = { x: wire[0].x, y: wire[0].y };

    const startTime = performance.now();
    let lastTime = startTime;
    let touches = 0;
    let contactMs = 0;
    let wasTouching = false;
    let lastHud = 0;
    let rafId = 0;
    let done = false;

    const finalize = () => {
      if (done) return;
      done = true;
      const totalMs = Math.max(1, Math.round(performance.now() - startTime));
      const stability = computeNervesStabilityPct(totalMs, contactMs, touches);
      onCompleteRef.current({
        id: `nerv-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        testId: 'nerves',
        testName: 'Teste de Nervos (Aro e Argola)',
        primaryMetricLabel: 'Estabilidade',
        primaryMetricValue: `${stability.toFixed(1)}%`,
        secondaryMetricLabel: 'Toques / Contacto',
        secondaryMetricValue: `${touches} toques · ${(contactMs / 1000).toFixed(2)} s`,
        accuracyPct: stability,
        meanReactionMs: null,
        errors: touches,
        trialsCompleted: 1,
        inputSource: 'Aro Sem Fios (XIAO ESP32-C3 Wi-Fi/BLE)',
      });
    };

    finishTriggerRef.current = finalize;

    const tick = (now: number) => {
      if (done) return;
      const dt = Math.min(50, now - lastTime);
      lastTime = now;

      const speed = 0.24 * dt;
      if (keysHeldRef.current.left) ringPosRef.current.x -= speed;
      if (keysHeldRef.current.right) ringPosRef.current.x += speed;
      if (keysHeldRef.current.up) ringPosRef.current.y -= speed;
      if (keysHeldRef.current.down) ringPosRef.current.y += speed;

      ringPosRef.current.x = Math.max(40, Math.min(CANVAS_WIDTH - 40, ringPosRef.current.x));
      ringPosRef.current.y = Math.max(60, Math.min(CANVAS_HEIGHT - 60, ringPosRef.current.y));

      const dist = minDistanceToNervesWire(ringPosRef.current, wire);
      const touching = dist >= RING_TOLERANCE_PX - 4 && dist <= RING_TOLERANCE_PX + 8;

      if (touching) {
        contactMs += dt;
        if (!wasTouching) {
          touches += 1;
          playBuzzerTone(soundRef.current, 'error');
        }
      }
      wasTouching = touching;

      const endPt = wire[wire.length - 1];
      const startPt = wire[0];
      const progressPct = Math.max(
        0,
        Math.min(100, Math.round(((ringPosRef.current.x - startPt.x) / (endPt.x - startPt.x)) * 100))
      );

      if (Math.hypot(ringPosRef.current.x - endPt.x, ringPosRef.current.y - endPt.y) < 26 && progressPct >= 95) {
        finalize();
        return;
      }

      // Render Canvas2D matching aluminum wire loop + wand ring
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      bgGrad.addColorStop(0, '#0F1928');
      bgGrad.addColorStop(1, '#050A14');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Aluminum wire loop shadow & highlight
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = touching ? '#EF4444' : '#94A3B8';
      ctx.lineWidth = 10;
      ctx.beginPath();
      wire.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      ctx.strokeStyle = touching ? '#FCA5A5' : '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      wire.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y - 1.5) : ctx.lineTo(p.x, p.y - 1.5)));
      ctx.stroke();
      ctx.restore();

      // Start & End black star knobs matching real hardware photo
      [startPt, endPt].forEach((pt, idx) => {
        ctx.save();
        ctx.fillStyle = idx === 1 ? '#10B981' : '#1E293B';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(idx === 0 ? 'INÍCIO' : 'META', pt.x, pt.y + 34);
        ctx.restore();
      });

      // Metal ring wand ("argola")
      ctx.save();
      ctx.strokeStyle = touching ? '#EF4444' : '#00B4FF';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(ringPosRef.current.x, ringPosRef.current.y, RING_TOLERANCE_PX, 0, Math.PI * 2);
      ctx.stroke();

      // Wand handle shaft
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ringPosRef.current.x, ringPosRef.current.y + RING_TOLERANCE_PX);
      ctx.lineTo(ringPosRef.current.x, ringPosRef.current.y + 78);
      ctx.stroke();
      ctx.restore();

      if (now - lastHud > 80) {
        lastHud = now;
        setHud({
          elapsedSec: (now - startTime) / 1000,
          touches,
          contactMs: Math.round(contactMs),
          progressPct,
          touchingNow: touching,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const updatePointerPos = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    ringPosRef.current = {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Tempo Decorrido</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {hud.elapsedSec.toFixed(1)} s
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Toques no Aro (Erros)</div>
            <div className={`text-xl font-mono font-semibold tabular-nums ${hud.touchingNow ? 'text-rose-400' : 'text-[#00B4FF]'}`}>
              {hud.touches}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Contacto Elétrico</div>
            <div className="text-xl font-mono font-semibold text-slate-200 tabular-nums">
              {hud.contactMs} ms
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Progresso Percurso</div>
            <div className="text-xl font-mono font-semibold text-emerald-400 tabular-nums">
              {hud.progressPct}%
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => finishTriggerRef.current?.()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Finalizar Percurso
          </button>
          <button
            type="button"
            onClick={onAbort}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/70 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Voltar (Esc)
          </button>
        </div>
      </div>

      <div className="relative bg-gradient-to-b from-[#0F1928] to-[#050A14] border border-slate-800 rounded-xl overflow-hidden flex items-center justify-center py-2">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          data-testid="nerves-canvas"
          onPointerDown={(e) => {
            pointerActiveRef.current = true;
            updatePointerPos(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (pointerActiveRef.current || e.buttons > 0) {
              updatePointerPos(e.clientX, e.clientY);
            }
          }}
          onPointerUp={() => {
            pointerActiveRef.current = false;
          }}
          className="w-full max-w-[760px] aspect-[4/3] h-auto block cursor-crosshair touch-none"
        />
      </div>

      <div className="px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg text-xs text-slate-400 flex flex-wrap items-center justify-between gap-3">
        <span>
          Arraste a argola metálica ao longo do aro até à META (ou use Setas / WASD) sem fechar contacto elétrico no fio de alumínio.
        </span>
        <span className="font-mono text-[#00B4FF]">100% Sem Fios · XIAO ESP32-C3 D3 (GPIO 5) Wi-Fi/BLE</span>
      </div>
    </div>
  );
}

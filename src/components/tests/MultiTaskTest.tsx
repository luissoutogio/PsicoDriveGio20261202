import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  computeCoordinationPrecision,
  computeReactionStats,
  type DiagnosticSessionRecord,
} from '../../utils/diagnostics';
import { playBuzzerTone } from '../AudioFeedback';

interface Props {
  soundEnabled: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

const DURATION_MS = 28000;
const PERIPH_TARGETS = [
  { key: '1', id: 0, label: 'AZUL', hex: '#2563EB' },
  { key: '2', id: 1, label: 'AMARELO', hex: '#EAB308' },
  { key: '4', id: 2, label: 'VERDE', hex: '#10B981' },
];

export function MultiTaskTest({ soundEnabled, onComplete, onAbort }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const playerXRef = useRef(CANVAS_WIDTH / 2);
  const samplesRef = useRef(0);
  const trackErrRef = useRef(0);

  const [timeLeftSec, setTimeLeftSec] = useState(28);
  const [precisionLive, setPrecisionLive] = useState(100);
  const [periphTarget, setPeriphTarget] = useState<(typeof PERIPH_TARGETS)[number] | null>(null);
  const [brakeAlertActive, setBrakeAlertActive] = useState(false);

  const periphRef = useRef<{ target: (typeof PERIPH_TARGETS)[number] | null; shownAt: number }>({
    target: null,
    shownAt: 0,
  });
  const brakeRef = useRef<{ active: boolean; shownAt: number }>({ active: false, shownAt: 0 });
  const cogScoreRef = useRef({ hits: 0, misses: 0, rts: [] as number[] });
  const finishFiredRef = useRef(false);

  const triggerFinish = useCallback(() => {
    if (finishFiredRef.current) return;
    finishFiredRef.current = true;
    const trackPrecision = computeCoordinationPrecision(samplesRef.current, trackErrRef.current);
    const { hits, misses, rts } = cogScoreRef.current;
    const cogTotal = hits + misses;
    const cogPct = cogTotal > 0 ? (hits / cogTotal) * 100 : 100;
    const combinedAcc = Number(((trackPrecision * 0.55) + (cogPct * 0.45)).toFixed(1));
    const stats = computeReactionStats(rts);

    onComplete({
      id: `multi-${Date.now()}`,
      timestampIso: new Date().toISOString(),
      testId: 'multitask',
      testName: 'Capacidade de Realização Multi-Tarefa',
      primaryMetricLabel: 'Índice Multi-Tarefa',
      primaryMetricValue: `${combinedAcc.toFixed(1)}%`,
      secondaryMetricLabel: 'Rastreio / Alertas',
      secondaryMetricValue: `${trackPrecision.toFixed(0)}% · ${hits}/${cogTotal}`,
      accuracyPct: combinedAcc,
      meanReactionMs: stats.meanMs || 520,
      errors: misses,
      trialsCompleted: cogTotal,
      inputSource: 'Rastreio Contínuo + Periférico + Pedal Travão',
      rawSamplesMs: [...rts],
    });
  }, [onComplete]);

  // Spawn periodic peripheral chromatic tasks + brake cues
  useEffect(() => {
    const periphTimer = window.setInterval(() => {
      if (periphRef.current.target) {
        cogScoreRef.current.misses += 1;
      }
      const next = PERIPH_TARGETS[Math.floor(Math.random() * PERIPH_TARGETS.length)];
      periphRef.current = { target: next, shownAt: performance.now() };
      setPeriphTarget(next);
      playBuzzerTone(soundEnabled, 'cue');
    }, 3600);

    const brakeTimer = window.setInterval(() => {
      if (brakeRef.current.active) {
        cogScoreRef.current.misses += 1;
      }
      brakeRef.current = { active: true, shownAt: performance.now() };
      setBrakeAlertActive(true);
      playBuzzerTone(soundEnabled, 'error');
    }, 6400);

    return () => {
      window.clearInterval(periphTimer);
      window.clearInterval(brakeTimer);
    };
  }, [soundEnabled]);

  const handlePeriphAnswer = useCallback(
    (id: number) => {
      const cur = periphRef.current.target;
      if (!cur) return;
      const rt = Math.round(performance.now() - periphRef.current.shownAt);
      if (cur.id === id) {
        cogScoreRef.current.hits += 1;
        cogScoreRef.current.rts.push(rt);
        playBuzzerTone(soundEnabled, 'hit');
      } else {
        cogScoreRef.current.misses += 1;
        playBuzzerTone(soundEnabled, 'error');
      }
      periphRef.current = { target: null, shownAt: 0 };
      setPeriphTarget(null);
    },
    [soundEnabled]
  );

  const handleBrakeAnswer = useCallback(() => {
    if (!brakeRef.current.active) return;
    const rt = Math.round(performance.now() - brakeRef.current.shownAt);
    cogScoreRef.current.hits += 1;
    cogScoreRef.current.rts.push(rt);
    brakeRef.current = { active: false, shownAt: 0 };
    setBrakeAlertActive(false);
    playBuzzerTone(soundEnabled, 'hit');
  }, [soundEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === '1') handlePeriphAnswer(0);
      if (e.key === '2') handlePeriphAnswer(1);
      if (e.key === '4') handlePeriphAnswer(2);
      if (e.key === ' ') {
        e.preventDefault();
        handleBrakeAnswer();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleBrakeAnswer, handlePeriphAnswer, onAbort]);

  // 60Hz Canvas Tracking Loop
  useEffect(() => {
    const startTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const remaining = Math.max(0, DURATION_MS - elapsed);
      setTimeLeftSec(Math.ceil(remaining / 1000));

      const tSec = elapsed / 1000;
      const trackX = CANVAS_WIDTH / 2 + Math.sin(tSec * 1.35) * 210 + Math.cos(tSec * 0.7) * 70;

      if (keysRef.current.left) playerXRef.current -= 7;
      if (keysRef.current.right) playerXRef.current += 7;
      playerXRef.current = Math.max(80, Math.min(CANVAS_WIDTH - 80, playerXRef.current));

      const offTrack = Math.abs(playerXRef.current - trackX) > 62;
      samplesRef.current += 1;
      if (offTrack) trackErrRef.current += 1;

      if (samplesRef.current % 12 === 0) {
        setPrecisionLive(computeCoordinationPrecision(samplesRef.current, trackErrRef.current));
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#070E1A';
          ctx.fillRect(0, 0, CANVAS_WIDTH, 320);

          // Target Lane
          ctx.fillStyle = 'rgba(0,180,255,0.14)';
          ctx.fillRect(trackX - 62, 0, 124, 320);
          ctx.strokeStyle = '#00B4FF';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(trackX, 0);
          ctx.lineTo(trackX, 320);
          ctx.stroke();

          // Player Reticle
          ctx.fillStyle = offTrack ? '#EF4444' : '#10B981';
          ctx.fillRect(playerXRef.current - 26, 210, 52, 64);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.strokeRect(playerXRef.current - 26, 210, 52, 64);
        }
      }

      if (elapsed >= DURATION_MS) {
        triggerFinish();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [triggerFinish]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Restante</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">{timeLeftSec}s</div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Rastreio Faixa</div>
            <div className="text-xl font-mono font-semibold text-emerald-400 tabular-nums">
              {precisionLive.toFixed(1)}%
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-[#070E1A] border border-slate-800 rounded-xl p-4 flex flex-col gap-3">
          <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Canal 1 · Rastreio Contínuo (Setas ← / → ou A / D)
          </div>
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={320}
            className="w-full h-[260px] rounded-lg border border-slate-800"
          />
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onMouseDown={() => (keysRef.current.left = true)}
              onMouseUp={() => (keysRef.current.left = false)}
              onMouseLeave={() => (keysRef.current.left = false)}
              className="px-5 py-2.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-lg"
            >
              ← Esquerda (A)
            </button>
            <button
              type="button"
              onMouseDown={() => (keysRef.current.right = true)}
              onMouseUp={() => (keysRef.current.right = false)}
              onMouseLeave={() => (keysRef.current.right = false)}
              className="px-5 py-2.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-lg"
            >
              Direita (D) →
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Peripheral Channel */}
          <div className="p-4 rounded-xl bg-[#0B1422] border border-slate-800 flex flex-col gap-3">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Canal 2 · Estímulo Periférico
            </div>
            <div className="h-24 rounded-lg bg-[#070E1A] border border-slate-800 flex items-center justify-center">
              {periphTarget ? (
                <div className="flex items-center gap-3">
                  <span
                    className="w-10 h-10 rounded-full border-2 border-white"
                    style={{ backgroundColor: periphTarget.hex }}
                  />
                  <span className="text-base font-bold text-white">{periphTarget.label}</span>
                </div>
              ) : (
                <span className="text-xs text-slate-500 font-mono">Aguardando estímulo...</span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PERIPH_TARGETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handlePeriphAnswer(item.id)}
                  className="py-2.5 px-2 text-xs font-semibold rounded-lg border border-slate-700 bg-[#0C1524] hover:border-[#00B4FF] text-white whitespace-nowrap"
                >
                  [{item.key}] {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Brake Channel */}
          <div className="p-4 rounded-xl bg-[#0B1422] border border-slate-800 flex flex-col gap-3">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Canal 3 · Alerta de Travagem
            </div>
            <button
              type="button"
              onClick={handleBrakeAnswer}
              className={`py-5 px-4 rounded-lg border-2 font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                brakeAlertActive
                  ? 'bg-red-600 border-white text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              <AlertOctagon className="w-5 h-5" />
              {brakeAlertActive ? 'TRAVAR AGORA (ESPAÇO)!' : 'Pedal Travão (Espaço)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

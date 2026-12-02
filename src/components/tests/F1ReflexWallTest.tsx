import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  computeReactionStats,
  F1_POD_COUNT,
  F1_WALL_NODES,
  pickNextF1NodeIndex,
  type DiagnosticSessionRecord,
} from '../../utils/diagnostics';
import { playBuzzerTone } from '../AudioFeedback';

interface F1ReflexWallTestProps {
  soundEnabled: boolean;
  initialMode?: F1WallMode;
  initialIncludePedals?: boolean;
  onComplete: (record: DiagnosticSessionRecord) => void;
  onAbort: () => void;
}

const TARGET_COUNT = 15;

type F1WallMode = 'standard' | 'elite_inhibitory';

export function F1ReflexWallTest({
  soundEnabled,
  initialMode = 'standard',
  initialIncludePedals = true,
  onComplete,
  onAbort,
}: F1ReflexWallTestProps) {
  const [wallMode, setWallMode] = useState<F1WallMode>(initialMode);
  const [includePedals, setIncludePedals] = useState(initialIncludePedals);
  const [targetNum, setTargetNum] = useState(1);
  const [activeNodeIdx, setActiveNodeIdx] = useState<number>(() =>
    pickNextF1NodeIndex(null, initialIncludePedals)
  );
  const [isNoGoDecoy, setIsNoGoDecoy] = useState(false);
  const [hits, setHits] = useState(0);
  const [errors, setErrors] = useState(0);
  const [lastRt, setLastRt] = useState<number | null>(null);
  const [flashErrIdx, setFlashErrIdx] = useState<number | null>(null);

  const activeIdxRef = useRef(activeNodeIdx);
  const isNoGoRef = useRef(false);
  const wallModeRef = useRef<F1WallMode>(initialMode);
  const targetNumRef = useRef(1);
  const hitsRef = useRef(0);
  const errorsRef = useRef(0);
  const timesRef = useRef<number[]>([]);
  const targetSpawnRef = useRef(performance.now());
  const includePedalsRef = useRef(includePedals);

  includePedalsRef.current = includePedals;
  wallModeRef.current = wallMode;

  const spawnNext = useCallback((prevIdx: number, nextNum: number) => {
    if (nextNum > TARGET_COUNT) {
      const stats = computeReactionStats(timesRef.current);
      const totalAttempts = hitsRef.current + errorsRef.current;
      const accuracy = totalAttempts > 0 ? Number(((hitsRef.current / totalAttempts) * 100).toFixed(1)) : 100;

      onComplete({
        id: `f1-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        testId: 'f1_reflex',
        testName:
          wallModeRef.current === 'elite_inhibitory'
            ? 'Muralha Reflexos Elite (Pods Óticos 60mm + Inibição No-Go)'
            : 'Muralha de Reflexos 60mm (5× Pods Óticos + Pedais)',
        primaryMetricLabel: 'Tempo Médio Pods',
        primaryMetricValue: `${stats.meanMs} ms`,
        secondaryMetricLabel: 'Mais Rápido / Erros',
        secondaryMetricValue: `${stats.fastestMs} ms · ${errorsRef.current} err`,
        accuracyPct: accuracy,
        meanReactionMs: stats.meanMs,
        errors: errorsRef.current,
        trialsCompleted: TARGET_COUNT,
        inputSource: includePedalsRef.current
          ? '5× XIAO ESP32-C3 Dome 60mm + Pedais BLE'
          : '5× XIAO ESP32-C3 Dome 60mm ESP-NOW',
        rawSamplesMs: [...timesRef.current],
      });
      return;
    }

    const nextIdx = pickNextF1NodeIndex(prevIdx, includePedalsRef.current);
    const nextIsNoGo = wallModeRef.current === 'elite_inhibitory' && nextNum % 4 === 0;
    activeIdxRef.current = nextIdx;
    isNoGoRef.current = nextIsNoGo;
    targetNumRef.current = nextNum;
    targetSpawnRef.current = performance.now();
    setActiveNodeIdx(nextIdx);
    setIsNoGoDecoy(nextIsNoGo);
    setTargetNum(nextNum);
  }, [onComplete]);

  // Auto-advance No-Go decoy after 1150ms clean inhibition in Elite mode
  useEffect(() => {
    if (!isNoGoDecoy) return;
    const id = window.setTimeout(() => {
      if (isNoGoRef.current) {
        hitsRef.current += 1;
        setHits(hitsRef.current);
        playBuzzerTone(soundEnabled, 'hit');
        spawnNext(activeIdxRef.current, targetNumRef.current + 1);
      }
    }, 1150);
    return () => window.clearTimeout(id);
  }, [isNoGoDecoy, soundEnabled, spawnNext, targetNum]);

  const handleNodeTrigger = useCallback((nodeIndex: number) => {
    if (isNoGoRef.current) {
      errorsRef.current += 1;
      setErrors(errorsRef.current);
      setFlashErrIdx(nodeIndex);
      playBuzzerTone(soundEnabled, 'error');
      window.setTimeout(() => setFlashErrIdx(null), 160);
      spawnNext(activeIdxRef.current, targetNumRef.current + 1);
      return;
    }

    if (nodeIndex === activeIdxRef.current) {
      const rt = Math.round(performance.now() - targetSpawnRef.current);
      timesRef.current.push(rt);
      hitsRef.current += 1;
      setHits(hitsRef.current);
      setLastRt(rt);
      playBuzzerTone(soundEnabled, 'hit');
      spawnNext(nodeIndex, targetNumRef.current + 1);
    } else {
      errorsRef.current += 1;
      setErrors(errorsRef.current);
      setFlashErrIdx(nodeIndex);
      playBuzzerTone(soundEnabled, 'error');
      window.setTimeout(() => setFlashErrIdx(null), 160);
    }
  }, [soundEnabled, spawnNext]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAbort();
        return;
      }
      const keyLower = e.key.toLowerCase();
      const matched = F1_WALL_NODES.find((n) => n.keyHint.toLowerCase() === keyLower);
      if (matched && (includePedalsRef.current || matched.index < F1_POD_COUNT)) {
        handleNodeTrigger(matched.index);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNodeTrigger, onAbort]);

  const activeNode = F1_WALL_NODES[activeNodeIdx] ?? F1_WALL_NODES[0];
  const podBitmaskHex = `0x${activeNode.i2cBitmask.toString(16).padStart(2, '0').toUpperCase()}`;
  const wallNodes = F1_WALL_NODES.slice(0, F1_POD_COUNT);
  const pedalNodes = F1_WALL_NODES.slice(F1_POD_COUNT);

  return (
    <div className="flex flex-col gap-4">
      {/* Telemetry & controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0C1524] border border-slate-800 rounded-lg">
        <div className="flex flex-wrap items-center gap-5">
          <div className="inline-flex rounded-lg border border-slate-700 bg-[#070E1A] p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => {
                setWallMode('standard');
                isNoGoRef.current = false;
                setIsNoGoDecoy(false);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                wallMode === 'standard' ? 'bg-[#00B4FF] text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Padrão Rápido
            </button>
            <button
              type="button"
              onClick={() => {
                setWallMode('elite_inhibitory');
                hitsRef.current = 0;
                errorsRef.current = 0;
                timesRef.current = [];
                setHits(0);
                setErrors(0);
                spawnNext(activeIdxRef.current, 1);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                wallMode === 'elite_inhibitory' ? 'bg-[#00B4FF] text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Elite (Go / No-Go)
            </button>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Alvo Atual</div>
            <div className="text-xl font-mono font-semibold text-white tabular-nums">
              {targetNum} / {TARGET_COUNT}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Última Reação</div>
            <div className="text-xl font-mono font-semibold text-[#00B4FF] tabular-nums">
              {lastRt !== null ? `${lastRt} ms` : '— ms'}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Acertos / Erros</div>
            <div className="text-xl font-mono font-semibold text-slate-100 tabular-nums">
              {hits} <span className="text-slate-500">/</span>{' '}
              <span className={errors > 0 ? 'text-rose-400' : 'text-slate-300'}>{errors}</span>
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">XIAO ESP32-C3 ESP-NOW</div>
            <div className="text-sm font-mono font-semibold text-emerald-400 tabular-nums">
              {isNoGoDecoy ? 'ARMADILHA NO-GO · NÃO TOCAR!' : `${podBitmaskHex} · ${activeNode.code} (${activeNode.colorName})`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const nextVal = !includePedals;
              setIncludePedals(nextVal);
              if (!nextVal && activeIdxRef.current >= F1_POD_COUNT) {
                const safeIdx = pickNextF1NodeIndex(null, false);
                activeIdxRef.current = safeIdx;
                setActiveNodeIdx(safeIdx);
                targetSpawnRef.current = performance.now();
              }
            }}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors duration-75 whitespace-nowrap shrink-0 ${
              includePedals
                ? 'bg-[#00B4FF]/15 text-[#00B4FF] border-[#00B4FF]/50'
                : 'bg-slate-900 text-slate-400 border-slate-700'
            }`}
          >
            Pedais Wi-Fi/BLE: {includePedals ? 'Ativos' : 'Desligados'}
          </button>
          <button
            type="button"
            onClick={onAbort}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/70 rounded-lg transition-colors duration-75 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Voltar (Esc)
          </button>
        </div>
      </div>

      {/* Physical 5x Dome 60mm Optical Pod Switch Wall */}
      <div className="bg-gradient-to-b from-[#0F1928] to-[#050A14] border border-slate-800 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
            5 Pods Óticos Sem Fios · Cúpula Dome 60 mm Iluminados (XIAO ESP32-C3 + LiFePO4)
          </span>
          <span className="text-xs font-mono text-slate-400">
            Clique no pod aceso ou prima a tecla correspondente (Q · W · E · A · S)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 max-w-4xl mx-auto">
          {wallNodes.map((node) => {
            const isActive = activeNodeIdx === node.index;
            const isErrFlash = flashErrIdx === node.index;
            return (
              <button
                key={node.code}
                type="button"
                data-testid={`f1-node-${node.index}`}
                aria-label={`Pod ${node.code} ${node.label}${isActive ? ' ATIVO' : ''}`}
                onClick={() => handleNodeTrigger(node.index)}
                className={`group relative flex flex-col items-center justify-center h-36 rounded-xl border transition-all duration-100 select-none ${
                  isActive
                    ? isNoGoDecoy
                      ? 'bg-rose-950/70 border-rose-500 shadow-[0_0_26px_rgba(244,63,94,0.45)]'
                      : 'bg-emerald-500/15 border-white shadow-[0_0_26px_rgba(0,180,255,0.28)]'
                    : isErrFlash
                    ? 'bg-rose-500/20 border-rose-500'
                    : 'bg-[#0B1422] border-slate-800 hover:border-slate-600'
                }`}
              >
                <span
                  className={`w-16 h-16 rounded-full border-4 flex items-center justify-center font-mono text-sm font-bold transition-transform group-active:scale-95 ${
                    isActive ? 'border-white scale-105' : 'border-slate-600 opacity-55'
                  }`}
                  style={{
                    backgroundColor: isActive ? (isNoGoDecoy ? '#DC2626' : node.ledHex) : '#111C2D',
                    color:
                      isActive && !isNoGoDecoy && (node.colorName === 'Amarelo' || node.colorName === 'Branco')
                        ? '#090D16'
                        : '#FFFFFF',
                  }}
                >
                  {isActive && isNoGoDecoy ? 'NO-GO' : node.keyHint}
                </span>
                <span className="mt-2.5 text-xs font-semibold text-slate-100">{node.code}</span>
                <span className="text-[11px] font-mono text-slate-400">
                  {isActive && isNoGoDecoy ? 'ARMADILHA · NÃO TOCAR' : `${node.colorName} 60mm`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Wireless TFS65 Dual Foot Pedals Row */}
        {includePedals && (
          <div className="mt-6 pt-5 border-t border-slate-800/80 max-w-xl mx-auto">
            <div className="text-center text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-3">
              Pedais Duplos Sem Fios (XIAO ESP32-C3 Wi-Fi/BLE · LiFePO4 3.2V)
            </div>
            <div className="grid grid-cols-2 gap-4">
              {pedalNodes.map((pedal) => {
                const isActive = activeNodeIdx === pedal.index;
                const isErrFlash = flashErrIdx === pedal.index;
                return (
                  <button
                    key={pedal.code}
                    type="button"
                    data-testid={`f1-node-${pedal.index}`}
                    aria-label={`${pedal.label}${isActive ? ' ATIVO' : ''}`}
                    onClick={() => handleNodeTrigger(pedal.index)}
                    className={`flex items-center justify-between px-5 py-4 rounded-xl border transition-all duration-100 ${
                      isActive
                        ? 'bg-amber-400/20 border-amber-300 text-white'
                        : isErrFlash
                        ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                        : 'bg-[#0B1422] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-left">
                      <div className="text-sm font-semibold">{pedal.label}</div>
                      <div className="text-xs font-mono text-slate-400">{pedal.code} · {pedal.channel}</div>
                    </div>
                    <span
                      className={`px-3 py-1.5 rounded-md font-mono text-xs font-bold border ${
                        isActive
                          ? 'bg-amber-400 text-slate-950 border-white'
                          : 'bg-slate-900 text-slate-300 border-slate-700'
                      }`}
                    >
                      Tecla {pedal.keyHint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

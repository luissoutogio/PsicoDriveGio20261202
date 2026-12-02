import type { CountryLegalProfile } from '../data/euCompliance';

export type TestId =
  | 'coordination'
  | 'attention'
  | 'decision'
  | 'memory'
  | 'f1_reflex'
  | 'nerves'
  | 'balance'
  | 'destination_loc'
  | 'multitask'
  | 'comparison_diff'
  | 'zba_anticipation'
  | 'obstacle_check'
  | 'sequential_logic'
  | 'train_driver'
  | 'b5ps_personality'
  | 'labyrinth'
  | 'poker_dice'
  | 'work_cognitive'
  | 'cogbat_planning'
  | 'vigilance_monotony'
  | 'addiction_risk_igt'
  | 'clinical_stroop_sst'
  | 'vocational_aptitude'
  | 'mot_ufov'
  | 'digital_compulsion';

export interface ArcadeButtonSpec {
  id: number;
  name: string;
  rgb: [number, number, number];
  hex: string;
  keyHint: string;
  role: string;
}

export const JOY_ESQ_IDX = 0;
export const JOY_DIR_IDX = 1;
export const BTN_VERMELHO = 2;
export const BTN_VERDE = 4;
export const MENU_DEBOUNCE_MS = 250;
export const MENU_AXIS_THRESHOLD = 0.8;

export const CANVAS_WIDTH = 1024;
export const CANVAS_HEIGHT = 768;

// 6 cores base PsicoDrive (mapeadas aos IDs canónicos 0,1,2,4,5,6 no XIAO ESP32-C3 + PCF8574)
export const ARCADE_BUTTONS: ArcadeButtonSpec[] = [
  { id: 0, name: 'AZUL', rgb: [0, 0, 255], hex: '#0000FF', keyHint: '1', role: 'Resposta Cor Azul (22mm)' },
  { id: 1, name: 'AMARELO', rgb: [255, 255, 0], hex: '#FFFF00', keyHint: '2', role: 'Resposta Cor Amarela (22mm)' },
  { id: 2, name: 'VERMELHO', rgb: [255, 0, 0], hex: '#FF0000', keyHint: '3', role: 'Sair / Voltar & Resposta GO (22mm)' },
  { id: 4, name: 'VERDE', rgb: [0, 255, 0], hex: '#00FF00', keyHint: '4', role: 'Iniciar / Confirmar (22mm)' },
  { id: 5, name: 'BRANCO', rgb: [255, 255, 255], hex: '#FFFFFF', keyHint: '5', role: 'Resposta Cor Branca (22mm)' },
  { id: 6, name: 'PRETO', rgb: [20, 20, 20], hex: '#141414', keyHint: '6', role: 'Resposta Cor Preta (22mm)' },
];

// Conjunto completo das 10 cores de botões 22mm disponíveis na mesa (XIAO ESP32-C3 + 2x PCF8574)
export const DESK_22MM_ALL_COLORS: ArcadeButtonSpec[] = [
  ...ARCADE_BUTTONS,
  { id: 7, name: 'LARANJA', rgb: [255, 107, 0], hex: '#FF6B00', keyHint: '7', role: 'Canal Extra 22mm Laranja' },
  { id: 8, name: 'CIANO', rgb: [0, 210, 255], hex: '#00D2FF', keyHint: '8', role: 'Canal Extra 22mm Ciano' },
  { id: 9, name: 'ROXO', rgb: [168, 85, 247], hex: '#A855F7', keyHint: '9', role: 'Canal Extra 22mm Roxo' },
  { id: 10, name: 'ROSA', rgb: [244, 63, 94], hex: '#F43F5E', keyHint: '0', role: 'Canal Extra 22mm Rosa' },
];

export const COORDINATION_DURATION_MS = 20000;
export const COORDINATION_STEP_PX = 8;
export const COORDINATION_AXIS_DEADZONE = 0.5;
export const COORDINATION_ERROR_THRESHOLD_PX = 60;

export function computeTrackCenterX(timeSec: number, width: number = CANVAS_WIDTH): number {
  return width / 2 + Math.sin(timeSec * 1.6) * 240;
}

export function stepVehiclePosition(
  curX: number,
  axisZero: number,
  width: number = CANVAS_WIDTH
): number {
  let nextX = curX;
  if (axisZero < -COORDINATION_AXIS_DEADZONE) {
    nextX -= COORDINATION_STEP_PX;
  } else if (axisZero > COORDINATION_AXIS_DEADZONE) {
    nextX += COORDINATION_STEP_PX;
  }
  const minX = 64;
  const maxX = width - 64;
  return Math.max(minX, Math.min(maxX, nextX));
}

export function isVehicleOffTrack(curX: number, trackCenterX: number): boolean {
  return Math.abs(curX - trackCenterX) >= COORDINATION_ERROR_THRESHOLD_PX;
}

export function computeCoordinationPrecision(totalSamples: number, errorSamples: number): number {
  if (totalSamples <= 0) return 100;
  const clampedErrors = Math.max(0, Math.min(totalSamples, errorSamples));
  return Number((((totalSamples - clampedErrors) / totalSamples) * 100).toFixed(1));
}

export interface RoadSignSpec {
  id: string;
  filename: string;
  label: string;
  category: 'GO' | 'NO-GO';
  shape: 'octagon' | 'circle_proib' | 'triangle_perigo' | 'red_light' | 'square_info' | 'circle_blue';
}

export function categorizeRoadSign(filename: string): 'GO' | 'NO-GO' {
  const lower = filename.toLowerCase();
  if (
    lower.includes('stop') ||
    lower.includes('proib') ||
    lower.includes('perigo') ||
    lower.includes('vermelho')
  ) {
    return 'GO';
  }
  return 'NO-GO';
}

export const ROAD_SIGNS: RoadSignSpec[] = [
  { id: 'stop', filename: 'sinal_stop.png', label: 'STOP Obrigatório', category: 'GO', shape: 'octagon' },
  { id: 'proib', filename: 'sinal_proibido.png', label: 'Sentido Proibido', category: 'GO', shape: 'circle_proib' },
  { id: 'perigo', filename: 'sinal_perigo.png', label: 'Perigo Iminente', category: 'GO', shape: 'triangle_perigo' },
  { id: 'vermelho', filename: 'semaforo_vermelho.png', label: 'Sinal Vermelho', category: 'GO', shape: 'red_light' },
  { id: 'passadeira', filename: 'sinal_passadeira.png', label: 'Passadeira de Peões', category: 'NO-GO', shape: 'square_info' },
  { id: 'direcao', filename: 'sinal_direcao_obrigatoria.png', label: 'Sentido Obrigatório', category: 'NO-GO', shape: 'circle_blue' },
  { id: 'estacionamento', filename: 'sinal_estacionamento.png', label: 'Parque Autorizado', category: 'NO-GO', shape: 'square_info' },
];

export function generateDecisionDeck(
  totalTrials: number = 10,
  rng: () => number = Math.random
): RoadSignSpec[] {
  const goSigns = ROAD_SIGNS.filter((s) => s.category === 'GO');
  const noGoSigns = ROAD_SIGNS.filter((s) => s.category === 'NO-GO');
  const goCount = Math.round(totalTrials * 0.7);
  const noGoCount = totalTrials - goCount;

  const deck: RoadSignSpec[] = [];
  for (let i = 0; i < goCount; i++) {
    deck.push(goSigns[Math.floor(rng() * goSigns.length)]);
  }
  for (let i = 0; i < noGoCount; i++) {
    deck.push(noGoSigns[Math.floor(rng() * noGoSigns.length)]);
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export interface DecisionEvaluation {
  correct: boolean;
  errorType: 'none' | 'omission' | 'commission' | 'wrong_button';
  reactionMs: number | null;
}

export function evaluateDecisionTrial(
  category: 'GO' | 'NO-GO',
  pressedButtonId: number | null,
  reactionMs: number | null
): DecisionEvaluation {
  if (category === 'GO') {
    if (pressedButtonId === null) {
      return { correct: false, errorType: 'omission', reactionMs: null };
    }
    if (pressedButtonId === BTN_VERMELHO) {
      return { correct: true, errorType: 'none', reactionMs };
    }
    return { correct: false, errorType: 'wrong_button', reactionMs };
  }

  if (pressedButtonId === null) {
    return { correct: true, errorType: 'none', reactionMs: null };
  }
  return { correct: false, errorType: 'commission', reactionMs };
}

export function generateMemorySequence(
  length: number,
  rng: () => number = Math.random,
  pool: ArcadeButtonSpec[] = ARCADE_BUTTONS
): number[] {
  const buttonIds = pool.map((b) => b.id);
  const seq: number[] = [];
  for (let i = 0; i < length; i++) {
    seq.push(buttonIds[Math.floor(rng() * buttonIds.length)]);
  }
  return seq;
}

export interface F1SwitchNode {
  index: number;
  code: string;
  label: string;
  colorName: string;
  ledHex: string;
  zone: 'blazepod' | 'pedal';
  i2cBitmask: number;
  keyHint: string;
  diameterMm: number;
  channel: 'XIAO-C3-POD' | 'XIAO-C3-PEDAL';
}

// 5 Pods Óticos Dome 60mm Iluminados (5 cores disponíveis atualmente) + 2 Pedais sem fios XIAO ESP32-C3
export const F1_WALL_NODES: F1SwitchNode[] = [
  { index: 0, code: 'POD-1', label: 'Dome 60mm Vermelho', colorName: 'Vermelho', ledHex: '#EF4444', zone: 'blazepod', i2cBitmask: 0x01, keyHint: 'Q', diameterMm: 60, channel: 'XIAO-C3-POD' },
  { index: 1, code: 'POD-2', label: 'Dome 60mm Verde', colorName: 'Verde', ledHex: '#10B981', zone: 'blazepod', i2cBitmask: 0x02, keyHint: 'W', diameterMm: 60, channel: 'XIAO-C3-POD' },
  { index: 2, code: 'POD-3', label: 'Dome 60mm Azul', colorName: 'Azul', ledHex: '#3B82F6', zone: 'blazepod', i2cBitmask: 0x04, keyHint: 'E', diameterMm: 60, channel: 'XIAO-C3-POD' },
  { index: 3, code: 'POD-4', label: 'Dome 60mm Amarelo', colorName: 'Amarelo', ledHex: '#FACC15', zone: 'blazepod', i2cBitmask: 0x08, keyHint: 'A', diameterMm: 60, channel: 'XIAO-C3-POD' },
  { index: 4, code: 'POD-5', label: 'Dome 60mm Branco', colorName: 'Branco', ledHex: '#F8FAFC', zone: 'blazepod', i2cBitmask: 0x10, keyHint: 'S', diameterMm: 60, channel: 'XIAO-C3-POD' },
  { index: 5, code: 'PED-E', label: 'Pedal Travão (E)', colorName: 'Travão', ledHex: '#F97316', zone: 'pedal', i2cBitmask: 0x40, keyHint: 'Z', diameterMm: 95, channel: 'XIAO-C3-PEDAL' },
  { index: 6, code: 'PED-D', label: 'Pedal Acel. (D)', colorName: 'Acelerador', ledHex: '#00B4FF', zone: 'pedal', i2cBitmask: 0x80, keyHint: 'C', diameterMm: 95, channel: 'XIAO-C3-PEDAL' },
];

export const F1_POD_COUNT = 5;

export function pickNextF1NodeIndex(
  previousIndex: number | null,
  includePedals: boolean,
  rng: () => number = Math.random
): number {
  const poolSize = includePedals ? F1_WALL_NODES.length : F1_POD_COUNT;
  let candidate = Math.floor(rng() * poolSize);
  if (previousIndex !== null && poolSize > 1 && candidate === previousIndex) {
    candidate = (candidate + 1 + Math.floor(rng() * (poolSize - 1))) % poolSize;
  }
  return candidate;
}

export function computeReactionStats(timesMs: number[]): {
  meanMs: number;
  fastestMs: number;
  slowestMs: number;
  stdDevMs: number;
} {
  if (timesMs.length === 0) {
    return { meanMs: 0, fastestMs: 0, slowestMs: 0, stdDevMs: 0 };
  }
  const sum = timesMs.reduce((acc, v) => acc + v, 0);
  const mean = sum / timesMs.length;
  const fastest = Math.min(...timesMs);
  const slowest = Math.max(...timesMs);
  const variance =
    timesMs.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / timesMs.length;
  return {
    meanMs: Math.round(mean),
    fastestMs: Math.round(fastest),
    slowestMs: Math.round(slowest),
    stdDevMs: Math.round(Math.sqrt(variance)),
  };
}

export interface DiagnosticSessionRecord {
  id: string;
  timestampIso: string;
  testId: TestId;
  testName: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  secondaryMetricLabel: string;
  secondaryMetricValue: string;
  accuracyPct: number;
  meanReactionMs: number | null;
  errors: number;
  trialsCompleted: number;
  inputSource: string;
  rawSamplesMs?: number[];
}

export function formatResultsAsCSV(records: DiagnosticSessionRecord[]): string {
  const headers = [
    'id',
    'timestamp_iso',
    'test_id',
    'test_name',
    'primary_metric_label',
    'primary_metric_value',
    'secondary_metric_label',
    'secondary_metric_value',
    'accuracy_pct',
    'mean_reaction_ms',
    'errors',
    'trials_completed',
    'input_source',
  ];

  const escapeCsv = (val: string | number | null): string => {
    const str = val === null ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = records.map((r) =>
    [
      r.id,
      r.timestampIso,
      r.testId,
      r.testName,
      r.primaryMetricLabel,
      r.primaryMetricValue,
      r.secondaryMetricLabel,
      r.secondaryMetricValue,
      r.accuracyPct,
      r.meanReactionMs ?? '',
      r.errors,
      r.trialsCompleted,
      r.inputSource,
    ]
      .map(escapeCsv)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

export function formatResultsAsJSON(records: DiagnosticSessionRecord[]): string {
  return JSON.stringify(
    {
      suite: 'PsicoDrive Suite v2.0',
      hardwareProfile: 'XIAO ESP32-C3 Wi-Fi/BLE (Sem Cabos) + 10.1" Dwin + 5× Pods Dome 60mm + 10× Botões 22mm',
      exportedAt: new Date().toISOString(),
      totalSessions: records.length,
      sessions: records,
    },
    null,
    2
  );
}

// ==============================================================================
// TESTE DE NERVOS (ARO E ARGOLA) — MATEMÁTICA PURA
// ==============================================================================
export interface Point2D {
  x: number;
  y: number;
}

export function buildNervesWirePath(width: number, height: number): Point2D[] {
  const startX = width * 0.1;
  const endX = width * 0.9;
  const midY = height * 0.5;
  const pts: Point2D[] = [];
  const steps = 140;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = startX + (endX - startX) * u;
    const y =
      midY +
      Math.sin(u * Math.PI * 3.0) * (height * 0.22) +
      Math.sin(u * Math.PI * 6.5) * (height * 0.08);
    pts.push({ x, y });
  }
  return pts;
}

export function distancePointToSegment(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function minDistanceToNervesWire(p: Point2D, wire: Point2D[]): number {
  let minD = Infinity;
  for (let i = 0; i < wire.length - 1; i++) {
    const d = distancePointToSegment(p, wire[i], wire[i + 1]);
    if (d < minD) minD = d;
  }
  return minD;
}

export function computeNervesStabilityPct(totalMs: number, contactMs: number, touches: number): number {
  if (totalMs <= 0) return 100;
  const timePenalty = (Math.min(totalMs, contactMs) / totalMs) * 100;
  const touchPenalty = Math.min(40, touches * 2.5);
  return Number(Math.max(0, 100 - timePenalty - touchPenalty).toFixed(1));
}

// ==============================================================================
// TESTE DE EQUILÍBRIO (BARRA ARQUEADA E ESFERA) — MATEMÁTICA PURA
// ==============================================================================
export interface BalanceBallState {
  posNorm: number; // -1 (extremidade esquerda) a +1 (extremidade direita)
  velNorm: number;
}

export function stepBalanceBall(
  state: BalanceBallState,
  barTiltRad: number,
  dtSec: number
): BalanceBallState {
  const clampedDt = Math.min(0.05, Math.max(0, dtSec));
  const archSlope = state.posNorm * 0.11;
  const netSlope = barTiltRad + archSlope;
  const accel = Math.sin(netSlope) * 3.4;
  let nextVel = (state.velNorm + accel * clampedDt) * 0.992;
  let nextPos = state.posNorm + nextVel * clampedDt;

  if (nextPos <= -1) {
    nextPos = -1;
    nextVel = Math.max(0, -nextVel * 0.25);
  } else if (nextPos >= 1) {
    nextPos = 1;
    nextVel = Math.min(0, -nextVel * 0.25);
  }

  return { posNorm: nextPos, velNorm: nextVel };
}

export function isBallInBalanceZone(posNorm: number): boolean {
  return Math.abs(posNorm) <= 0.45;
}

export function computeBalanceEfficiencyPct(totalSec: number, balancedSec: number): number {
  if (totalSec <= 0) return 0;
  const ratio = Math.min(1, Math.max(0, balancedSec / totalSec));
  return Number((ratio * 100).toFixed(1));
}

// ==============================================================================
// AVALIADOR DE CONFORMIDADE LEGAL POR PAÍS / GRUPO DE CONDUTOR
// ==============================================================================
export function evaluateLegalCompliance(
  record: DiagnosticSessionRecord,
  profile: CountryLegalProfile,
  group: 'G1' | 'G2'
): { compliant: boolean; reason: string } {
  if (record.testId === 'b5ps_personality') {
    const ok = record.accuracyPct >= 55;
    return {
      compliant: ok,
      reason: ok
        ? `Perfil ocupacional 5 Fatores compatível (${profile.code}) · ${record.secondaryMetricValue}`
        : `Perfil 5 Fatores requer entrevista complementar (${profile.code}) · ${record.secondaryMetricValue}`,
    };
  }

  const maxRt =
    group === 'G2'
      ? profile.thresholds.maxMeanReactionMsGroup2
      : profile.thresholds.maxMeanReactionMsGroup1;

  if (record.meanReactionMs !== null && record.meanReactionMs > maxRt) {
    return {
      compliant: false,
      reason: `Latência ${record.meanReactionMs} ms acima do limite ${group} (${maxRt} ms) · ${profile.authority}`,
    };
  }
  if (record.testId === 'decision' && record.errors > profile.thresholds.maxErrorsDecision) {
    return {
      compliant: false,
      reason: `${record.errors} erros excedem o máximo permitido (${profile.thresholds.maxErrorsDecision}) em ${profile.nativeName}`,
    };
  }
  if (record.accuracyPct < profile.thresholds.minPrecisionPct) {
    return {
      compliant: false,
      reason: `Precisão ${record.accuracyPct.toFixed(1)}% abaixo do mínimo (${profile.thresholds.minPrecisionPct}%)`,
    };
  }
  return {
    compliant: true,
    reason: `Conforme critérios ${group} (${profile.code}) · ${profile.primaryLaw}`,
  };
}


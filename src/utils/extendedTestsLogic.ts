// Pure deterministic logic, generators, physics, and evaluators for the 12 new PsicoDrive modules + Object Memory mode

export interface MemoryObjectItem {
  id: string;
  label: string;
  category: 'transito' | 'oficina' | 'seguranca';
}

export interface MemoryObjectScene {
  id: string;
  title: string;
  subtitle: string;
  presentIds: string[];
  studySeconds: number;
}

export const MEMORY_OBJECT_CATALOG: MemoryObjectItem[] = [
  { id: 'semaforo', label: 'Semáforo', category: 'transito' },
  { id: 'cone', label: 'Cone de Obra', category: 'transito' },
  { id: 'extintor', label: 'Extintor CO₂', category: 'seguranca' },
  { id: 'chave', label: 'Chave Inglesa', category: 'oficina' },
  { id: 'bateria', label: 'Bateria 12V', category: 'oficina' },
  { id: 'capacete', label: 'Capacete EPI', category: 'seguranca' },
  { id: 'triangulo', label: 'Triângulo Pré-Sinal', category: 'transito' },
  { id: 'kit_medico', label: 'Mala 1.º Socorros', category: 'seguranca' },
  { id: 'velocimetro', label: 'Velocímetro', category: 'transito' },
  { id: 'colete', label: 'Colete Refletor', category: 'seguranca' },
  { id: 'lanterna', label: 'Lanterna LED', category: 'oficina' },
  { id: 'martelo', label: 'Martelo Emergência', category: 'oficina' },
];

export const MEMORY_OBJECT_SCENES: MemoryObjectScene[] = [
  {
    id: 'scene-cruzamento',
    title: 'Cenário 1: Posto de Controlo Rodoviário',
    subtitle: 'Memorize os 5 objetos presentes na cena antes que desapareçam',
    presentIds: ['semaforo', 'cone', 'triangulo', 'colete', 'velocimetro'],
    studySeconds: 7,
  },
  {
    id: 'scene-oficina',
    title: 'Cenário 2: Bancada Técnica & Segurança',
    subtitle: 'Memorize os 6 equipamentos posicionados na bancada',
    presentIds: ['extintor', 'chave', 'bateria', 'capacete', 'lanterna', 'kit_medico'],
    studySeconds: 8,
  },
  {
    id: 'scene-cabine',
    title: 'Cenário 3: Cabine de Inspeção e Emergência',
    subtitle: 'Memorize todos os 7 itens distribuídos pela estação',
    presentIds: ['semaforo', 'extintor', 'kit_medico', 'martelo', 'colete', 'chave', 'bateria'],
    studySeconds: 9,
  },
];

// ============================================================================
// 1. ANTECIPAÇÃO TEMPO-MOVIMENTO (OCLUSÃO DE TRAJETÓRIA)
// ============================================================================
export interface ZbaTrialConfig {
  id: number;
  speedPxPerSec: number;
  visibleDistPx: number;
  occludedDistPx: number;
  label: string;
}

export const ZBA_TRIALS: ZbaTrialConfig[] = [
  { id: 1, speedPxPerSec: 170, visibleDistPx: 380, occludedDistPx: 220, label: 'Velocidade Baixa · Oclusão Curta' },
  { id: 2, speedPxPerSec: 210, visibleDistPx: 360, occludedDistPx: 260, label: 'Velocidade Média · Túnel Padrão' },
  { id: 3, speedPxPerSec: 260, visibleDistPx: 340, occludedDistPx: 280, label: 'Velocidade Elevada · Oclusão Média' },
  { id: 4, speedPxPerSec: 190, visibleDistPx: 310, occludedDistPx: 310, label: 'Velocidade Moderada · Oclusão Longa' },
  { id: 5, speedPxPerSec: 290, visibleDistPx: 320, occludedDistPx: 300, label: 'Alta Velocidade · Antecipação Fina' },
  { id: 6, speedPxPerSec: 235, visibleDistPx: 290, occludedDistPx: 330, label: 'Oclusão Extensa · Zona Cega' },
  { id: 7, speedPxPerSec: 320, visibleDistPx: 330, occludedDistPx: 290, label: 'Velocidade Expressa · Oclusão Avançada' },
  { id: 8, speedPxPerSec: 160, visibleDistPx: 280, occludedDistPx: 340, label: 'Marcha Lenta · Longa Oclusão' },
];

export function computeZbaArrivalTimeMs(
  visibleDistPx: number,
  occludedDistPx: number,
  speedPxPerSec: number
): number {
  if (speedPxPerSec <= 0) return 0;
  return Math.round(((visibleDistPx + occludedDistPx) / speedPxPerSec) * 1000);
}

export function evaluateZbaTrial(
  expectedArrivalMs: number,
  pressedAtMs: number
): {
  signedErrorMs: number;
  absErrorMs: number;
  accuracyPct: number;
  verdict: 'antecipado' | 'exato' | 'tardio';
} {
  const signedErrorMs = Math.round(pressedAtMs - expectedArrivalMs);
  const absErrorMs = Math.abs(signedErrorMs);
  // Tolerância padrão psicométrica: 0ms = 100%, >=1200ms = 0%
  const accuracyPct = Number(Math.max(0, Math.min(100, (1 - absErrorMs / 1200) * 100)).toFixed(1));
  const verdict =
    absErrorMs <= 140 ? 'exato' : signedErrorMs < 0 ? 'antecipado' : 'tardio';
  return { signedErrorMs, absErrorMs, accuracyPct, verdict };
}

// ============================================================================
// 2. VERIFICAÇÃO DE SITUAÇÃO DESIMPEDIDA (ORIGIN OBSTACLE SCANNING)
// ============================================================================
export type ObstacleSector = 'left' | 'front' | 'right';

export interface ObstacleCheckScenario {
  id: number;
  title: string;
  context: string;
  requiredSectors: ObstacleSector[];
  sectorContent: Record<ObstacleSector, { status: 'clear' | 'hazard'; entityLabel: string }>;
  expectedAction: 'proceed' | 'brake';
}

export const OBSTACLE_SCENARIOS: ObstacleCheckScenario[] = [
  {
    id: 1,
    title: 'Cruzamento em T sem visibilidade à direita',
    context: 'Verifique a origem de tráfego nos ângulos críticos antes de avançar.',
    requiredSectors: ['left', 'front', 'right'],
    sectorContent: {
      left: { status: 'clear', entityLabel: 'Via livre (120 m)' },
      front: { status: 'clear', entityLabel: 'Sem peões' },
      right: { status: 'hazard', entityLabel: 'Motociclo em aproximação rápida' },
    },
    expectedAction: 'brake',
  },
  {
    id: 2,
    title: 'Saída de estacionamento perpendicular',
    context: 'Inspecione ambos os fluxos laterais e a zona frontal antes da manobra.',
    requiredSectors: ['left', 'front', 'right'],
    sectorContent: {
      left: { status: 'clear', entityLabel: 'Faixa desimpedida' },
      front: { status: 'clear', entityLabel: 'Passadeira vazia' },
      right: { status: 'clear', entityLabel: 'Ciclovia sem tráfego' },
    },
    expectedAction: 'proceed',
  },
  {
    id: 3,
    title: 'Acesso a rotunda com ângulo morto esquerdo',
    context: 'Origens de conflito: prioridade de quem circula no anel à esquerda.',
    requiredSectors: ['left', 'front', 'right'],
    sectorContent: {
      left: { status: 'hazard', entityLabel: 'Veículo pesado no anel da rotunda' },
      front: { status: 'clear', entityLabel: 'Entrada desimpedida' },
      right: { status: 'clear', entityLabel: 'Berma livre' },
    },
    expectedAction: 'brake',
  },
  {
    id: 4,
    title: 'Passagem por paragem de autocarro (visão frontal obstruída)',
    context: 'Confirme se há peões ocultos à frente ou veículos a ultrapassar.',
    requiredSectors: ['left', 'front', 'right'],
    sectorContent: {
      left: { status: 'clear', entityLabel: 'Sem ultrapassagens' },
      front: { status: 'hazard', entityLabel: 'Peão a surgir diante do autocarro' },
      right: { status: 'clear', entityLabel: 'Passeio vazio' },
    },
    expectedAction: 'brake',
  },
  {
    id: 5,
    title: 'Cruzamento ferroviário urbano sem barreiras',
    context: 'Confirme origem esquerda e direita da via férrea e frente desimpedida.',
    requiredSectors: ['left', 'front', 'right'],
    sectorContent: {
      left: { status: 'clear', entityLabel: 'Via férrea livre (>300 m)' },
      front: { status: 'clear', entityLabel: 'Saída da intersecção livre' },
      right: { status: 'clear', entityLabel: 'Sem composição ferroviária' },
    },
    expectedAction: 'proceed',
  },
  {
    id: 6,
    title: 'Entroncamento urbano com ciclovia bidirecional',
    context: 'Verifique a origem dos ciclistas pela direita e tráfego pela esquerda.',
    requiredSectors: ['left', 'front', 'right'],
    sectorContent: {
      left: { status: 'clear', entityLabel: 'Sem viaturas' },
      front: { status: 'clear', entityLabel: 'Via ampla livre' },
      right: { status: 'hazard', entityLabel: 'Trotinete elétrica em sentido contrário' },
    },
    expectedAction: 'brake',
  },
  {
    id: 7,
    title: 'Arranque em semáforo verde após fila parada',
    context: 'Verifique se cruzamento desimpediu e se algum veículo furou o vermelho.',
    requiredSectors: ['left', 'front', 'right'],
    sectorContent: {
      left: { status: 'clear', entityLabel: 'Trânsito imobilizado' },
      front: { status: 'clear', entityLabel: 'Cruzamento desocupado' },
      right: { status: 'clear', entityLabel: 'Peões retidos no passeio' },
    },
    expectedAction: 'proceed',
  },
  {
    id: 8,
    title: 'Saída de túnel para zona portuária',
    context: 'Confirme todas as origens antes de cruzar o eixo de empilhadores.',
    requiredSectors: ['left', 'front', 'right'],
    sectorContent: {
      left: { status: 'hazard', entityLabel: 'Empilhador a sair da doca' },
      front: { status: 'clear', entityLabel: 'Piso limpo' },
      right: { status: 'clear', entityLabel: 'Zona sem movimento' },
    },
    expectedAction: 'brake',
  },
];

export function evaluateObstacleCheckTrial(
  requiredSectors: ObstacleSector[],
  checkedSectors: ObstacleSector[],
  hasHazard: boolean,
  action: 'proceed' | 'brake'
): {
  correct: boolean;
  blindProceed: boolean;
  missedHazard: boolean;
  falseBrake: boolean;
  checkedAllRequired: boolean;
} {
  const checkedSet = new Set(checkedSectors);
  const checkedAllRequired = requiredSectors.every((s) => checkedSet.has(s));

  if (action === 'proceed' && !checkedAllRequired) {
    return {
      correct: false,
      blindProceed: true,
      missedHazard: hasHazard,
      falseBrake: false,
      checkedAllRequired,
    };
  }
  if (hasHazard && action === 'proceed') {
    return {
      correct: false,
      blindProceed: false,
      missedHazard: true,
      falseBrake: false,
      checkedAllRequired,
    };
  }
  if (!hasHazard && action === 'brake') {
    return {
      correct: false,
      blindProceed: false,
      missedHazard: false,
      falseBrake: true,
      checkedAllRequired,
    };
  }
  return {
    correct: checkedAllRequired || (hasHazard && action === 'brake' && checkedSectors.length > 0),
    blindProceed: false,
    missedHazard: false,
    falseBrake: false,
    checkedAllRequired,
  };
}

// ============================================================================
// 3. INVENTÁRIO OCUPACIONAL DOS CINCO FATORES (BIG FIVE)
// ============================================================================
export type BigFiveFactor =
  | 'conscientiousness'
  | 'emotional_stability'
  | 'agreeableness'
  | 'extraversion'
  | 'openness';

export interface B5psItem {
  id: number;
  factor: BigFiveFactor;
  reversed: boolean;
  situation: string;
}

export const B5PS_FACTOR_LABELS: Record<BigFiveFactor, { name: string; short: string }> = {
  conscientiousness: { name: 'Conscienciosidade & Rigor', short: 'Consciência' },
  emotional_stability: { name: 'Estabilidade Emocional', short: 'Estabilidade' },
  agreeableness: { name: 'Amabilidade & Cooperação', short: 'Cooperação' },
  extraversion: { name: 'Extroversão & Iniciativa', short: 'Iniciativa' },
  openness: { name: 'Abertura & Adaptação', short: 'Adaptação' },
};

export const B5PS_ITEMS: B5psItem[] = [
  { id: 1, factor: 'conscientiousness', reversed: false, situation: 'Antes de iniciar um turno com veículo ou máquina, verifico sempre a lista completa de inspeção de segurança, mesmo com pressa.' },
  { id: 2, factor: 'emotional_stability', reversed: false, situation: 'Quando outro condutor faz uma manobra perigosa perto de mim, mantenho a calma e foco-me apenas em estabilizar a condução.' },
  { id: 3, factor: 'agreeableness', reversed: false, situation: 'Facilito a cedência de passagem em zonas de afunilamento para manter o fluxo seguro de todos os utentes.' },
  { id: 4, factor: 'extraversion', reversed: false, situation: 'Em situações operacionais em equipa, comunico claramente e tomo a iniciativa para coordenar manobras complexas.' },
  { id: 5, factor: 'openness', reversed: false, situation: 'Adapto-me rapidamente quando implementam novos sistemas digitais de assistência ou novos protocolos de sinalização.' },
  { id: 6, factor: 'conscientiousness', reversed: true, situation: 'Quando estou atrasado numa entrega, considero aceitável saltar verificações rotineiras para recuperar tempo.' },
  { id: 7, factor: 'emotional_stability', reversed: true, situation: 'Fico facilmente irritado e tenso quando o trânsito ou um procedimento técnico sofre atrasos inesperados.' },
  { id: 8, factor: 'agreeableness', reversed: true, situation: 'Em discussões sobre prioridade no trabalho, insisto em impor a minha posição mesmo que aumente o atrito na equipa.' },
  { id: 9, factor: 'extraversion', reversed: true, situation: 'Evito reportar pequenas anomalias ou comunicar alertas verbais a colegas quando não me perguntam diretamente.' },
  { id: 10, factor: 'openness', reversed: true, situation: 'Prefiro manter exatamente os hábitos antigos e sinto desconforto ao aprender rotas ou equipamentos diferentes.' },
  { id: 11, factor: 'conscientiousness', reversed: false, situation: 'Cumpro rigorosamente os limites de velocidade e tempos de descanso regulamentares, mesmo sem fiscalização ativa.' },
  { id: 12, factor: 'emotional_stability', reversed: false, situation: 'Sob pressão de prazos apertados ou ruído intenso na cabine, consigo manter decisões ponderadas sem agir por impulso.' },
  { id: 13, factor: 'agreeableness', reversed: false, situation: 'Colaboro prontamente com colegas menos experientes para evitar erros operacionais.' },
  { id: 14, factor: 'extraversion', reversed: false, situation: 'Sinto-me confortável ao lidar diretamente com passageiros, clientes ou centros de despacho ao longo do dia.' },
  { id: 15, factor: 'openness', reversed: false, situation: 'Analiso proativamente novas soluções para otimizar a segurança em cenários imprevistos de trabalho.' },
];

export function computeB5psScores(responses: Record<number, number>): {
  factors: Record<BigFiveFactor, number>;
  compositeSafetyPct: number;
  profileSummary: string;
} {
  const buckets: Record<BigFiveFactor, number[]> = {
    conscientiousness: [],
    emotional_stability: [],
    agreeableness: [],
    extraversion: [],
    openness: [],
  };

  for (const item of B5PS_ITEMS) {
    const raw = responses[item.id] ?? 3;
    const clamped = Math.max(1, Math.min(5, raw));
    const scored = item.reversed ? 6 - clamped : clamped;
    const pct = ((scored - 1) / 4) * 100;
    buckets[item.factor].push(pct);
  }

  const avg = (arr: number[]) =>
    arr.length === 0 ? 50 : Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);

  const factors: Record<BigFiveFactor, number> = {
    conscientiousness: avg(buckets.conscientiousness),
    emotional_stability: avg(buckets.emotional_stability),
    agreeableness: avg(buckets.agreeableness),
    extraversion: avg(buckets.extraversion),
    openness: avg(buckets.openness),
  };

  // Weighted occupational road-safety index (prioritizes Conscientiousness + Emotional Stability + Agreeableness)
  const compositeSafetyPct = Number(
    (
      factors.conscientiousness * 0.35 +
      factors.emotional_stability * 0.3 +
      factors.agreeableness * 0.15 +
      factors.extraversion * 0.1 +
      factors.openness * 0.1
    ).toFixed(1)
  );

  let profileSummary = 'Perfil Ocupacional Equilibrado (5 Fatores)';
  if (factors.conscientiousness >= 75 && factors.emotional_stability >= 75) {
    profileSummary = 'Perfil Seguro · Elevado Rigor e Autocontrolo Emocional';
  } else if (factors.emotional_stability < 50 || factors.conscientiousness < 50) {
    profileSummary = 'Atenção Clínica · Risco de Impulsividade / Baixa Conformidade Normativa';
  }

  return { factors, compositeSafetyPct, profileSummary };
}

// ============================================================================
// 4. PLANEAMENTO EXECUTIVO (TORRE DE 3 HASTES)
// ============================================================================
export interface CogbatTowerPuzzle {
  id: number;
  title: string;
  capacities: [number, number, number];
  initialPegs: [number[], number[], number[]]; // bottom -> top (colors 1=Cyan, 2=Amber, 3=Rose)
  goalPegs: [number[], number[], number[]];
  optimalMoves: number;
}

export const COGBAT_TOWER_PUZZLES: CogbatTowerPuzzle[] = [
  {
    id: 1,
    title: 'Nível 1 · Planeamento Básico (3 movimentos)',
    capacities: [3, 2, 1],
    initialPegs: [[1, 2], [3], []],
    goalPegs: [[2], [3], [1]],
    optimalMoves: 3,
  },
  {
    id: 2,
    title: 'Nível 2 · Reordenação Intermédia (4 movimentos)',
    capacities: [3, 2, 1],
    initialPegs: [[1, 2], [3], []],
    goalPegs: [[], [2, 3], [1]],
    optimalMoves: 4,
  },
  {
    id: 3,
    title: 'Nível 3 · Restrição de Pino Curto (5 movimentos)',
    capacities: [3, 2, 1],
    initialPegs: [[3, 1], [2], []],
    goalPegs: [[1, 2, 3], [], []],
    optimalMoves: 5,
  },
  {
    id: 4,
    title: 'Nível 4 · Inversão Estruturada (6 movimentos)',
    capacities: [3, 2, 1],
    initialPegs: [[2, 1], [], [3]],
    goalPegs: [[3, 1], [2], []],
    optimalMoves: 6,
  },
  {
    id: 5,
    title: 'Nível 5 · Planeamento Executivo Complexo (7 movimentos)',
    capacities: [3, 2, 1],
    initialPegs: [[1, 3], [2], []],
    goalPegs: [[], [1, 2], [3]],
    optimalMoves: 7,
  },
];

export function clonePegs(pegs: [number[], number[], number[]]): [number[], number[], number[]] {
  return [[...pegs[0]], [...pegs[1]], [...pegs[2]]];
}

export function applyCogbatTowerMove(
  pegs: [number[], number[], number[]],
  fromPeg: number,
  toPeg: number,
  capacities: [number, number, number]
): { valid: boolean; nextPegs: [number[], number[], number[]]; reason?: string } {
  if (fromPeg === toPeg || fromPeg < 0 || fromPeg > 2 || toPeg < 0 || toPeg > 2) {
    return { valid: false, nextPegs: pegs, reason: 'Selecione uma haste diferente.' };
  }
  if (pegs[fromPeg].length === 0) {
    return { valid: false, nextPegs: pegs, reason: 'A haste de origem está vazia.' };
  }
  if (pegs[toPeg].length >= capacities[toPeg]) {
    return { valid: false, nextPegs: pegs, reason: `Capacidade máxima da Haste ${toPeg + 1} (${capacities[toPeg]}) atingida.` };
  }
  const nextPegs = clonePegs(pegs);
  const disk = nextPegs[fromPeg].pop()!;
  nextPegs[toPeg].push(disk);
  return { valid: true, nextPegs };
}

export function isCogbatGoalReached(
  current: [number[], number[], number[]],
  goal: [number[], number[], number[]]
): boolean {
  for (let i = 0; i < 3; i++) {
    if (current[i].length !== goal[i].length) return false;
    for (let j = 0; j < current[i].length; j++) {
      if (current[i][j] !== goal[i][j]) return false;
    }
  }
  return true;
}

export function computeCogbatMinMoves(puzzle: CogbatTowerPuzzle): number {
  const serialize = (p: [number[], number[], number[]]) =>
    `${p[0].join(',')}|${p[1].join(',')}|${p[2].join(',')}`;
  const startKey = serialize(puzzle.initialPegs);
  const visited = new Set<string>([startKey]);
  const queue: Array<{ pegs: [number[], number[], number[]]; moves: number }> = [
    { pegs: clonePegs(puzzle.initialPegs), moves: 0 },
  ];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (isCogbatGoalReached(cur.pegs, puzzle.goalPegs)) return cur.moves;
    for (let f = 0; f < 3; f++) {
      for (let t = 0; t < 3; t++) {
        if (f === t) continue;
        const res = applyCogbatTowerMove(cur.pegs, f, t, puzzle.capacities);
        if (!res.valid) continue;
        const k = serialize(res.nextPegs);
        if (!visited.has(k)) {
          visited.add(k);
          queue.push({ pegs: res.nextPegs, moves: cur.moves + 1 });
        }
      }
    }
  }
  return -1;
}

// ============================================================================
// 5. LABIRINTO — BFS PATH SOLVER & CURATED MAZES
// ============================================================================
export interface MazeLevel {
  id: number;
  title: string;
  size: number;
  // 0 = corridor, 1 = wall
  grid: number[][];
  start: { r: number; c: number };
  exit: { r: number; c: number };
}

export const LABYRINTH_LEVELS: MazeLevel[] = [
  {
    id: 1,
    title: 'Labirinto 1 · Orientação Direta (9×9)',
    size: 9,
    start: { r: 1, c: 1 },
    exit: { r: 7, c: 7 },
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 1],
      [1, 1, 1, 0, 1, 0, 1, 0, 1],
      [1, 0, 0, 0, 0, 0, 1, 0, 1],
      [1, 0, 1, 1, 1, 1, 1, 0, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 1],
      [1, 1, 1, 0, 1, 0, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
  },
  {
    id: 2,
    title: 'Labirinto 2 · Ramificações e Becos (11×11)',
    size: 11,
    start: { r: 1, c: 1 },
    exit: { r: 9, c: 9 },
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
      [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1],
      [1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
      [1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1],
      [1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
      [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1],
      [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
  },
  {
    id: 3,
    title: 'Labirinto 3 · Circuito Complexo (11×11)',
    size: 11,
    start: { r: 9, c: 1 },
    exit: { r: 1, c: 9 },
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1],
      [1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1],
      [1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1],
      [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
      [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
  },
];

export function computeMazeShortestPath(
  grid: number[][],
  start: { r: number; c: number },
  exit: { r: number; c: number }
): number {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const queue: Array<{ r: number; c: number; dist: number }> = [{ ...start, dist: 0 }];
  visited[start.r][start.c] = true;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.r === exit.r && cur.c === exit.c) return cur.dist;
    for (const [dr, dc] of dirs) {
      const nr = cur.r + dr;
      const nc = cur.c + dc;
      if (
        nr >= 0 &&
        nr < rows &&
        nc >= 0 &&
        nc < cols &&
        !visited[nr][nc] &&
        grid[nr][nc] === 0
      ) {
        visited[nr][nc] = true;
        queue.push({ r: nr, c: nc, dist: cur.dist + 1 });
      }
    }
  }
  return -1;
}

// ============================================================================
// 6. LOCALIZAÇÃO DE DESTINOS (SPATIAL DESTINATION GRID)
// ============================================================================
export interface DestinationNode {
  id: string;
  label: string;
  shortCode: string;
  row: number; // 0..3
  col: number; // 0..3
}

export const DESTINATION_NODES: DestinationNode[] = [
  { id: 'HOSP', label: 'Hospital Central', shortCode: 'H', row: 0, col: 0 },
  { id: 'TRIB', label: 'Tribunal', shortCode: 'T', row: 0, col: 2 },
  { id: 'AERO', label: 'Aeroporto', shortCode: 'A', row: 0, col: 3 },
  { id: 'EST', label: 'Estação Ferroviária', shortCode: 'E', row: 1, col: 1 },
  { id: 'CAM', label: 'Câmara Municipal', shortCode: 'C', row: 1, col: 3 },
  { id: 'ROT', label: 'Rotunda Central', shortCode: 'R', row: 2, col: 1 },
  { id: 'PORTO', label: 'Terminal Portuário', shortCode: 'P', row: 2, col: 2 },
  { id: 'PARQ', label: 'Parque Logístico', shortCode: 'L', row: 3, col: 0 },
  { id: 'ESC', label: 'Centro Escolar', shortCode: 'S', row: 3, col: 3 },
];

export interface DestinationTrial {
  id: number;
  startNodeId: string;
  stepsText: string;
  targetNodeId: string;
  optionsIds: string[];
}

export const DESTINATION_TRIALS: DestinationTrial[] = [
  {
    id: 1,
    startNodeId: 'ROT',
    stepsText: 'Parta da Rotunda Central (R) → 1 quarteirão Norte → 1 quarteirão Oeste → 1 quarteirão Norte.',
    targetNodeId: 'HOSP',
    optionsIds: ['HOSP', 'EST', 'TRIB', 'PARQ'],
  },
  {
    id: 2,
    startNodeId: 'EST',
    stepsText: 'Parta da Estação (E) → 1 quarteirão Este → 1 quarteirão Sul → 1 quarteirão Norte.',
    targetNodeId: 'PORTO',
    optionsIds: ['PORTO', 'TRIB', 'CAM', 'ROT'],
  },
  {
    id: 3,
    startNodeId: 'PARQ',
    stepsText: 'Parta do Parque Logístico (L) → 2 quarteirões Este → 2 quarteirões Norte → 1 quarteirão Este.',
    targetNodeId: 'CAM',
    optionsIds: ['CAM', 'AERO', 'PORTO', 'ESC'],
  },
  {
    id: 4,
    startNodeId: 'AERO',
    stepsText: 'Parta do Aeroporto (A) → 1 quarteirão Oeste → 2 quarteirões Sul.',
    targetNodeId: 'PORTO',
    optionsIds: ['PORTO', 'TRIB', 'ROT', 'CAM'],
  },
  {
    id: 5,
    startNodeId: 'HOSP',
    stepsText: 'Parta do Hospital (H) → 2 quarteirões Este → 2 quarteirões Sul → 1 quarteirão Oeste.',
    targetNodeId: 'ROT',
    optionsIds: ['ROT', 'PORTO', 'EST', 'PARQ'],
  },
  {
    id: 6,
    startNodeId: 'TRIB',
    stepsText: 'Parta do Tribunal (T) → 1 quarteirão Este → 3 quarteirões Sul.',
    targetNodeId: 'ESC',
    optionsIds: ['ESC', 'CAM', 'PORTO', 'PARQ'],
  },
];

// ============================================================================
// 7. TESTE DE ENCAIXE DE FIGURA "LÓGICA SEQUENCIAL"
// ============================================================================
export interface SeqLogicStep {
  shape: 'square' | 'hex' | 'diamond' | 'circle';
  rotationDeg: number;
  notchSide: 'top' | 'right' | 'bottom' | 'left';
  fillMode: 'solid' | 'ring' | 'split';
  dots: number;
}

export interface SeqLogicPuzzle {
  id: number;
  ruleHint: string;
  sequence: [SeqLogicStep, SeqLogicStep, SeqLogicStep];
  options: [SeqLogicStep, SeqLogicStep, SeqLogicStep, SeqLogicStep];
  correctIndex: number;
}

export const SEQUENTIAL_LOGIC_PUZZLES: SeqLogicPuzzle[] = [
  {
    id: 1,
    ruleHint: 'Rotação horária +90° do entalhe e incremento +1 ponto por etapa',
    sequence: [
      { shape: 'square', rotationDeg: 0, notchSide: 'top', fillMode: 'ring', dots: 1 },
      { shape: 'square', rotationDeg: 90, notchSide: 'right', fillMode: 'ring', dots: 2 },
      { shape: 'square', rotationDeg: 180, notchSide: 'bottom', fillMode: 'ring', dots: 3 },
    ],
    options: [
      { shape: 'square', rotationDeg: 270, notchSide: 'left', fillMode: 'ring', dots: 4 },
      { shape: 'square', rotationDeg: 90, notchSide: 'right', fillMode: 'ring', dots: 4 },
      { shape: 'square', rotationDeg: 270, notchSide: 'top', fillMode: 'solid', dots: 3 },
      { shape: 'hex', rotationDeg: 270, notchSide: 'left', fillMode: 'ring', dots: 4 },
    ],
    correctIndex: 0,
  },
  {
    id: 2,
    ruleHint: 'Alternância de preenchimento (Anel ↔ Sólido) e alternância de polígono (Hex ↔ Losango)',
    sequence: [
      { shape: 'hex', rotationDeg: 0, notchSide: 'left', fillMode: 'ring', dots: 2 },
      { shape: 'diamond', rotationDeg: 45, notchSide: 'top', fillMode: 'solid', dots: 2 },
      { shape: 'hex', rotationDeg: 0, notchSide: 'right', fillMode: 'ring', dots: 2 },
    ],
    options: [
      { shape: 'diamond', rotationDeg: 45, notchSide: 'top', fillMode: 'ring', dots: 2 },
      { shape: 'diamond', rotationDeg: 45, notchSide: 'bottom', fillMode: 'solid', dots: 2 },
      { shape: 'hex', rotationDeg: 0, notchSide: 'bottom', fillMode: 'solid', dots: 2 },
      { shape: 'square', rotationDeg: 45, notchSide: 'bottom', fillMode: 'solid', dots: 3 },
    ],
    correctIndex: 1,
  },
  {
    id: 3,
    ruleHint: 'Encaixe anti-horário (Topo → Esq → Baixo → Dir) com contagem decrescente 4→3→2→1',
    sequence: [
      { shape: 'circle', rotationDeg: 0, notchSide: 'top', fillMode: 'split', dots: 4 },
      { shape: 'circle', rotationDeg: 270, notchSide: 'left', fillMode: 'split', dots: 3 },
      { shape: 'circle', rotationDeg: 180, notchSide: 'bottom', fillMode: 'split', dots: 2 },
    ],
    options: [
      { shape: 'circle', rotationDeg: 90, notchSide: 'right', fillMode: 'ring', dots: 1 },
      { shape: 'circle', rotationDeg: 90, notchSide: 'left', fillMode: 'split', dots: 1 },
      { shape: 'circle', rotationDeg: 90, notchSide: 'right', fillMode: 'split', dots: 1 },
      { shape: 'circle', rotationDeg: 0, notchSide: 'top', fillMode: 'split', dots: 2 },
    ],
    correctIndex: 2,
  },
  {
    id: 4,
    ruleHint: 'Ciclo geométrico (Quadrado → Hexágono → Círculo → Quadrado) com entalhe fixo à direita e +1 ponto',
    sequence: [
      { shape: 'square', rotationDeg: 0, notchSide: 'right', fillMode: 'solid', dots: 1 },
      { shape: 'hex', rotationDeg: 0, notchSide: 'right', fillMode: 'solid', dots: 2 },
      { shape: 'circle', rotationDeg: 0, notchSide: 'right', fillMode: 'solid', dots: 3 },
    ],
    options: [
      { shape: 'diamond', rotationDeg: 0, notchSide: 'right', fillMode: 'solid', dots: 4 },
      { shape: 'square', rotationDeg: 0, notchSide: 'left', fillMode: 'solid', dots: 4 },
      { shape: 'hex', rotationDeg: 0, notchSide: 'right', fillMode: 'ring', dots: 4 },
      { shape: 'square', rotationDeg: 0, notchSide: 'right', fillMode: 'solid', dots: 4 },
    ],
    correctIndex: 3,
  },
  {
    id: 5,
    ruleHint: 'Rotação +90° por passo com alternância Sólido / Dividido e 2 pontos constantes',
    sequence: [
      { shape: 'diamond', rotationDeg: 0, notchSide: 'top', fillMode: 'solid', dots: 2 },
      { shape: 'diamond', rotationDeg: 90, notchSide: 'right', fillMode: 'split', dots: 2 },
      { shape: 'diamond', rotationDeg: 180, notchSide: 'bottom', fillMode: 'solid', dots: 2 },
    ],
    options: [
      { shape: 'diamond', rotationDeg: 270, notchSide: 'left', fillMode: 'split', dots: 2 },
      { shape: 'diamond', rotationDeg: 270, notchSide: 'left', fillMode: 'solid', dots: 2 },
      { shape: 'diamond', rotationDeg: 90, notchSide: 'right', fillMode: 'split', dots: 2 },
      { shape: 'square', rotationDeg: 270, notchSide: 'left', fillMode: 'split', dots: 3 },
    ],
    correctIndex: 0,
  },
  {
    id: 6,
    ruleHint: 'Pares simétricos de rotação (Esq ↔ Dir) e ciclo Anel → Dividido → Sólido → Anel',
    sequence: [
      { shape: 'hex', rotationDeg: 270, notchSide: 'left', fillMode: 'ring', dots: 3 },
      { shape: 'hex', rotationDeg: 90, notchSide: 'right', fillMode: 'split', dots: 3 },
      { shape: 'hex', rotationDeg: 270, notchSide: 'left', fillMode: 'solid', dots: 3 },
    ],
    options: [
      { shape: 'hex', rotationDeg: 90, notchSide: 'right', fillMode: 'solid', dots: 3 },
      { shape: 'hex', rotationDeg: 90, notchSide: 'right', fillMode: 'ring', dots: 3 },
      { shape: 'hex', rotationDeg: 270, notchSide: 'left', fillMode: 'ring', dots: 2 },
      { shape: 'circle', rotationDeg: 90, notchSide: 'right', fillMode: 'ring', dots: 3 },
    ],
    correctIndex: 1,
  },
];

// ============================================================================
// 8. MAQUINISTAS (FERROVIA: SINAIS, ETCS/VELOCIDADE E SIFA)
// ============================================================================
export type RailSignalAspect =
  | 'green_clear'
  | 'yellow_caution'
  | 'double_yellow_40'
  | 'red_stop'
  | 'obstacle_track';

export type RailDriverAction = 'accelerate_maintain' | 'reduce_40' | 'emergency_brake' | 'horn_caution';

export interface TrainDriverScenario {
  id: number;
  aspect: RailSignalAspect;
  signalLabel: string;
  trackSpeedLimitKmh: number;
  currentSpeedKmh: number;
  etcsCode: string;
  hazardNote: string;
  expectedAction: RailDriverAction;
}

export const TRAIN_DRIVER_SCENARIOS: TrainDriverScenario[] = [
  {
    id: 1,
    aspect: 'green_clear',
    signalLabel: 'Via Livre (Aspeto Verde)',
    trackSpeedLimitKmh: 120,
    currentSpeedKmh: 95,
    etcsCode: 'ETCS L1 · FS 120 km/h',
    hazardNote: 'Cantão seguinte livre. Sem anomalias na via.',
    expectedAction: 'accelerate_maintain',
  },
  {
    id: 2,
    aspect: 'double_yellow_40',
    signalLabel: 'Abrandamento Obrigatório (40 km/h)',
    trackSpeedLimitKmh: 40,
    currentSpeedKmh: 85,
    etcsCode: 'ETCS L1 · Restrição Agulha 40',
    hazardNote: 'Desvio para via secundária a 300 m. Reduza imediatamente para ≤ 40 km/h.',
    expectedAction: 'reduce_40',
  },
  {
    id: 3,
    aspect: 'red_stop',
    signalLabel: 'Sinal Fechado (Paragem Absoluta)',
    trackSpeedLimitKmh: 0,
    currentSpeedKmh: 72,
    etcsCode: 'ETCS · TRIP / EOA Iminente',
    hazardNote: 'Sinal principal vermelho à frente. Acione travagem de emergência.',
    expectedAction: 'emergency_brake',
  },
  {
    id: 4,
    aspect: 'yellow_caution',
    signalLabel: 'Aviso + Pessoal de Via na Berma',
    trackSpeedLimitKmh: 60,
    currentSpeedKmh: 58,
    etcsCode: 'AVISO · Equipa de Manutenção',
    hazardNote: 'Operadores na zona lateral da via. Emita sinal acústico (buzina) e atenção.',
    expectedAction: 'horn_caution',
  },
  {
    id: 5,
    aspect: 'obstacle_track',
    signalLabel: 'Passagem de Nível Obstruída',
    trackSpeedLimitKmh: 0,
    currentSpeedKmh: 90,
    etcsCode: 'ALERTA VISUAL · OBSTÁCULO NA VIA',
    hazardNote: 'Veículo imobilizado dentro dos gabaritos da passagem de nível.',
    expectedAction: 'emergency_brake',
  },
  {
    id: 6,
    aspect: 'green_clear',
    signalLabel: 'Via Livre após Baliza',
    trackSpeedLimitKmh: 140,
    currentSpeedKmh: 110,
    etcsCode: 'ETCS L2 · FS 140 km/h',
    hazardNote: 'Via principal desimpedida. Mantenha marcha regular.',
    expectedAction: 'accelerate_maintain',
  },
  {
    id: 7,
    aspect: 'double_yellow_40',
    signalLabel: 'Sinal de Limite Temporário 40 km/h',
    trackSpeedLimitKmh: 40,
    currentSpeedKmh: 92,
    etcsCode: 'LTC 40 · Zona de Obras Ferroviárias',
    hazardNote: 'Ponte metálica em intervenção. Reduzir velocidade de 92 para 40 km/h.',
    expectedAction: 'reduce_40',
  },
  {
    id: 8,
    aspect: 'yellow_caution',
    signalLabel: 'Passagem de Nível s/ Guarda — Aproximação',
    trackSpeedLimitKmh: 60,
    currentSpeedKmh: 55,
    etcsCode: 'PN S/ GUARDA · Aviso Acústico',
    hazardNote: 'Marco apitador antes de passagem sem barreira. Toque buzina de advertência.',
    expectedAction: 'horn_caution',
  },
];

// ============================================================================
// 9. DADOS LÓGICOS — CONCENTRAÇÃO E SEQUÊNCIA (FORMAS GEOMÉTRICAS)
// ============================================================================
export type PokerRank = '1' | '2' | '3' | '4' | '5' | '6';
export type PokerSuit = 'triangle' | 'circle' | 'square' | 'diamond';

export interface PokerDieFace {
  rank: PokerRank;
  suit: PokerSuit;
}

export interface PokerSequenceRound {
  id: number;
  kind: 'sequence' | 'concentration';
  prompt: string;
  dice: PokerDieFace[];
  options: PokerDieFace[];
  correctIndex: number;
}

export const POKER_DICE_ROUNDS: PokerSequenceRound[] = [
  {
    id: 1,
    kind: 'sequence',
    prompt: 'Sequência decrescente de valor (6 → 5 → 4 → ? ) alternando Triângulo ▲ / Quadrado ■',
    dice: [
      { rank: '6', suit: 'triangle' },
      { rank: '5', suit: 'square' },
      { rank: '4', suit: 'triangle' },
    ],
    options: [
      { rank: '3', suit: 'square' },
      { rank: '3', suit: 'triangle' },
      { rank: '4', suit: 'square' },
      { rank: '2', suit: 'square' },
    ],
    correctIndex: 0,
  },
  {
    id: 2,
    kind: 'concentration',
    prompt: 'Regra de Concentração: Selecione o ÚNICO dado de cor Âmbar (■/◆) e valor superior a 3 (4, 5 ou 6)',
    dice: [
      { rank: '2', suit: 'square' },
      { rank: '5', suit: 'triangle' },
      { rank: '3', suit: 'diamond' },
    ],
    options: [
      { rank: '3', suit: 'square' },
      { rank: '4', suit: 'triangle' },
      { rank: '5', suit: 'diamond' },
      { rank: '2', suit: 'circle' },
    ],
    correctIndex: 2,
  },
  {
    id: 3,
    kind: 'sequence',
    prompt: 'Ciclo das 4 Formas (▲ → ● → ■ → ◆) com progressão de valor 2 → 3 → 4 → ?',
    dice: [
      { rank: '2', suit: 'triangle' },
      { rank: '3', suit: 'circle' },
      { rank: '4', suit: 'square' },
    ],
    options: [
      { rank: '5', suit: 'triangle' },
      { rank: '5', suit: 'diamond' },
      { rank: '6', suit: 'diamond' },
      { rank: '4', suit: 'diamond' },
    ],
    correctIndex: 1,
  },
  {
    id: 4,
    kind: 'concentration',
    prompt: 'Regra Seletiva: Encontre o dado exatamente idêntico ao alvo em destaque na fila [ 4 Losango ◆ ]',
    dice: [
      { rank: '4', suit: 'diamond' },
      { rank: '4', suit: 'triangle' },
      { rank: '5', suit: 'diamond' },
    ],
    options: [
      { rank: '4', suit: 'triangle' },
      { rank: '3', suit: 'diamond' },
      { rank: '5', suit: 'diamond' },
      { rank: '4', suit: 'diamond' },
    ],
    correctIndex: 3,
  },
  {
    id: 5,
    kind: 'sequence',
    prompt: 'Padrão alternado em espelho: 6▲ · 2◆ · 6▲ · ?',
    dice: [
      { rank: '6', suit: 'triangle' },
      { rank: '2', suit: 'diamond' },
      { rank: '6', suit: 'triangle' },
    ],
    options: [
      { rank: '2', suit: 'diamond' },
      { rank: '2', suit: 'circle' },
      { rank: '6', suit: 'diamond' },
      { rank: '4', suit: 'diamond' },
    ],
    correctIndex: 0,
  },
  {
    id: 6,
    kind: 'concentration',
    prompt: 'Regra Inversa: Selecione o único dado com valor baixo (apenas 1 ou 2) que NÃO seja Quadrado (■)',
    dice: [
      { rank: '2', suit: 'square' },
      { rank: '5', suit: 'triangle' },
      { rank: '4', suit: 'diamond' },
    ],
    options: [
      { rank: '1', suit: 'square' },
      { rank: '5', suit: 'diamond' },
      { rank: '2', suit: 'triangle' },
      { rank: '6', suit: 'circle' },
    ],
    correctIndex: 2,
  },
];

// ============================================================================
// 10. COMPETÊNCIA COGNITIVA OPERACIONAL (REGRAS DINÂMICAS)
// ============================================================================
export interface WorkCognitiveTrial {
  id: number;
  activeRule: 'PRIORIDADE_CARGA' | 'PROTOCOLO_SEGURANCA' | 'EXPEDICAO_TURNO';
  ruleDescription: string;
  ticketCode: string;
  weightKg: number;
  adrHazardous: boolean;
  docComplete: boolean;
  shiftWindow: 'DIA' | 'NOITE';
  expectedDecision: 'aprovar' | 'reencaminhar' | 'bloquear';
}

export const WORK_COGNITIVE_TRIALS: WorkCognitiveTrial[] = [
  {
    id: 1,
    activeRule: 'PROTOCOLO_SEGURANCA',
    ruleDescription: 'Bloquear qualquer carga ADR sem documentação completa; caso contrário Aprovar se ≤ 18t ou Reencaminhar se > 18t.',
    ticketCode: 'ORD-401',
    weightKg: 14500,
    adrHazardous: true,
    docComplete: false,
    shiftWindow: 'DIA',
    expectedDecision: 'bloquear',
  },
  {
    id: 2,
    activeRule: 'PROTOCOLO_SEGURANCA',
    ruleDescription: 'Bloquear qualquer carga ADR sem documentação completa; caso contrário Aprovar se ≤ 18t ou Reencaminhar se > 18t.',
    ticketCode: 'ORD-402',
    weightKg: 22400,
    adrHazardous: false,
    docComplete: true,
    shiftWindow: 'DIA',
    expectedDecision: 'reencaminhar',
  },
  {
    id: 3,
    activeRule: 'PRIORIDADE_CARGA',
    ruleDescription: 'Turno NOITE exige documentação completa (senão Bloquear). Se ok: Aprovar apenas ≤ 12t; > 12t deve Reencaminhar para doca pesada.',
    ticketCode: 'ORD-403',
    weightKg: 9800,
    adrHazardous: false,
    docComplete: true,
    shiftWindow: 'NOITE',
    expectedDecision: 'aprovar',
  },
  {
    id: 4,
    activeRule: 'PRIORIDADE_CARGA',
    ruleDescription: 'Turno NOITE exige documentação completa (senão Bloquear). Se ok: Aprovar apenas ≤ 12t; > 12t deve Reencaminhar para doca pesada.',
    ticketCode: 'ORD-404',
    weightKg: 15200,
    adrHazardous: false,
    docComplete: true,
    shiftWindow: 'NOITE',
    expectedDecision: 'reencaminhar',
  },
  {
    id: 5,
    activeRule: 'EXPEDICAO_TURNO',
    ruleDescription: 'Em expedição rápida: cargas ADR vão SEMPRE para Reencaminhar (cais especial); não-ADR sem doc → Bloquear; não-ADR com doc → Aprovar.',
    ticketCode: 'ORD-405',
    weightKg: 6400,
    adrHazardous: true,
    docComplete: true,
    shiftWindow: 'DIA',
    expectedDecision: 'reencaminhar',
  },
  {
    id: 6,
    activeRule: 'EXPEDICAO_TURNO',
    ruleDescription: 'Em expedição rápida: cargas ADR vão SEMPRE para Reencaminhar (cais especial); não-ADR sem doc → Bloquear; não-ADR com doc → Aprovar.',
    ticketCode: 'ORD-406',
    weightKg: 11200,
    adrHazardous: false,
    docComplete: true,
    shiftWindow: 'DIA',
    expectedDecision: 'aprovar',
  },
  {
    id: 7,
    activeRule: 'EXPEDICAO_TURNO',
    ruleDescription: 'Em expedição rápida: cargas ADR vão SEMPRE para Reencaminhar (cais especial); não-ADR sem doc → Bloquear; não-ADR com doc → Aprovar.',
    ticketCode: 'ORD-407',
    weightKg: 8100,
    adrHazardous: false,
    docComplete: false,
    shiftWindow: 'NOITE',
    expectedDecision: 'bloquear',
  },
  {
    id: 8,
    activeRule: 'PROTOCOLO_SEGURANCA',
    ruleDescription: 'Bloquear qualquer carga ADR sem documentação completa; caso contrário Aprovar se ≤ 18t ou Reencaminhar se > 18t.',
    ticketCode: 'ORD-408',
    weightKg: 16900,
    adrHazardous: true,
    docComplete: true,
    shiftWindow: 'DIA',
    expectedDecision: 'aprovar',
  },
];

// ============================================================================
// 11. PERFIS ESPECIALIZADOS DE PERSONALIDADE (ARMAS / POLÍCIA / BOMBEIROS)
// ============================================================================
export type PersonalitySectorProfile =
  | 'drivers'
  | 'weapons_security'
  | 'firefighters_emergency'
  | 'youth_elite';

export interface SectorPersonalityResult {
  factors: Record<BigFiveFactor, number>;
  compositeSafetyPct: number;
  validitySincerityPct: number;
  profileSummary: string;
}

export const B5PS_YOUTH_ELITE_ITEMS: B5psItem[] = [
  { id: 301, factor: 'conscientiousness', reversed: false, situation: 'Quando traço um objetivo académico ou desportivo exigente, mantenho o plano de treino/estudo mesmo quando a motivação inicial diminui.' },
  { id: 302, factor: 'emotional_stability', reversed: false, situation: 'Antes de exames decisivos ou competições importantes, consigo canalizar a tensão para o foco sem bloqueio emocional.' },
  { id: 303, factor: 'openness', reversed: false, situation: 'Encaro feedback crítico de professores ou treinadores como informação valiosa para ajustar a técnica.' },
  { id: 304, factor: 'emotional_stability', reversed: true, situation: 'Um único erro no início de uma prova faz-me perder a concentração e comprometer o restante desempenho.' },
  { id: 305, factor: 'extraversion', reversed: false, situation: 'Em projetos académicos ou competição coletiva, assumo papel ativo na comunicação e incentivo do grupo.' },
  { id: 306, factor: 'conscientiousness', reversed: true, situation: 'Costumo deixar tarefas complexas para a véspera mesmo sabendo que reduz a precisão final.' },
  { id: 307, factor: 'agreeableness', reversed: false, situation: 'Respeito colegas e adversários em competição intensa, mantendo espírito de equipa e cooperação.' },
  { id: 308, factor: 'openness', reversed: false, situation: 'Tenho curiosidade em explorar áreas interdisciplinares ou novas estratégias táticas fora da zona de conforto.' },
];

export const B5PS_WEAPONS_ITEMS: B5psItem[] = [
  { id: 101, factor: 'emotional_stability', reversed: false, situation: 'Perante provocação verbal agressiva durante serviço armado/vigilância, mantenho autocontrolo total e evito qualquer reação hostil ou precipitada.' },
  { id: 102, factor: 'conscientiousness', reversed: false, situation: 'Cumpro rigorosamente o protocolo de bloqueio, guarda em cofre e verificação de câmara vazia mesmo no final de um turno exaustivo.' },
  { id: 103, factor: 'agreeableness', reversed: true, situation: 'Acredito que, em conflitos interpessoais, reagir com dureza imediata é a única forma de impor respeito.' },
  { id: 104, factor: 'emotional_stability', reversed: true, situation: 'Em situações de ameaça súbita ou ruído intenso, sinto o impulso de agir imediatamente antes de confirmar o alvo.' },
  { id: 105, factor: 'conscientiousness', reversed: true, situation: 'Pequenas infrações regulamentares são aceitáveis se facilitarem a resolução rápida de uma ocorrência.' },
  { id: 106, factor: 'agreeableness', reversed: false, situation: 'Privilegio sempre a desescalada verbal e a proporcionalidade antes de considerar qualquer uso da força.' },
  { id: 107, factor: 'extraversion', reversed: false, situation: 'Comunico factos críticos de forma clara, calma e assertiva por rádio com colegas e supervisão.' },
  { id: 108, factor: 'openness', reversed: false, situation: 'Aceito facilmente revisões de procedimentos legais de segurança e formações de atualização.' },
  { id: 109, factor: 'emotional_stability', reversed: false, situation: 'Já me senti ocasionalmente cansado ou impaciente com demoras burocráticas, sabendo gerir esse incómodo sem perder o controlo (Item Validade).' },
  { id: 110, factor: 'conscientiousness', reversed: false, situation: 'Verifico sempre duas vezes as autorizações de acesso e documentação antes de validar a entrada numa zona restrita.' },
];

export const B5PS_FIREFIGHTER_ITEMS: B5psItem[] = [
  { id: 201, factor: 'emotional_stability', reversed: false, situation: 'Num teatro de incêndio ou acidente multivítimas, consigo filtrar o pânico em redor e executar manobras pela ordem exata do treino.' },
  { id: 202, factor: 'agreeableness', reversed: false, situation: 'Confio plenamente na coordenação do binómio e ajusto o meu ritmo para proteger o colega em visibilidade zero.' },
  { id: 203, factor: 'conscientiousness', reversed: false, situation: 'Inspeciono pessoalmente pressão de ARICA, rádio e EPI antes de embarcar no veículo de socorro.' },
  { id: 204, factor: 'emotional_stability', reversed: true, situation: 'Após emergências muito longas em turnos noturnos, costumo tomar atalhos de risco para terminar rápido.' },
  { id: 205, factor: 'extraversion', reversed: false, situation: 'Assumo coordenação imediata com civis em evacuação mantendo postura firme mas tranquilizadora.' },
  { id: 206, factor: 'openness', reversed: false, situation: 'Quando uma rota de acesso está bloqueada, redefino calmamente vias alternativas sem hesitação paralisante.' },
  { id: 207, factor: 'conscientiousness', reversed: true, situation: 'Em ocorrências que parecem rotineiras, considero dispensável usar todos os equipamentos de proteção previstos.' },
  { id: 208, factor: 'agreeableness', reversed: false, situation: 'Partilho informação de risco de imediato com o chefe de equipa mesmo temendo atrasar a manobra.' },
  { id: 209, factor: 'emotional_stability', reversed: false, situation: 'Mantenho precisão na condução de viatura prioritária em marcha de urgência sem ceder à pressão psicológica.' },
  { id: 210, factor: 'openness', reversed: false, situation: 'Analiso friamente os erros após cada ocorrência para melhorar protocolos futuros da corporação.' },
];

export function computeSectorPersonalityScores(
  profile: PersonalitySectorProfile,
  responses: Record<number, number>
): SectorPersonalityResult {
  const items =
    profile === 'weapons_security'
      ? B5PS_WEAPONS_ITEMS
      : profile === 'firefighters_emergency'
      ? B5PS_FIREFIGHTER_ITEMS
      : profile === 'youth_elite'
      ? B5PS_YOUTH_ELITE_ITEMS
      : B5PS_ITEMS;

  const buckets: Record<BigFiveFactor, number[]> = {
    conscientiousness: [],
    emotional_stability: [],
    agreeableness: [],
    extraversion: [],
    openness: [],
  };

  for (const item of items) {
    const raw = responses[item.id] ?? 3;
    const clamped = Math.max(1, Math.min(5, raw));
    const scored = item.reversed ? 6 - clamped : clamped;
    buckets[item.factor].push(((scored - 1) / 4) * 100);
  }

  const avg = (arr: number[]) =>
    arr.length === 0 ? 50 : Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);

  const factors: Record<BigFiveFactor, number> = {
    conscientiousness: avg(buckets.conscientiousness),
    emotional_stability: avg(buckets.emotional_stability),
    agreeableness: avg(buckets.agreeableness),
    extraversion: avg(buckets.extraversion),
    openness: avg(buckets.openness),
  };

  // Detect extreme faking-good uniformity across all items (e.g. answering 5 on every positive & 1 on every reversed identically without variance)
  const vals = items.map((it) => responses[it.id] ?? 3);
  const allSameRaw = vals.every((v) => v === vals[0]);
  const validitySincerityPct = allSameRaw ? 45 : 92;

  const compositeSafetyPct = Number(
    (
      factors.emotional_stability * (profile === 'weapons_security' ? 0.42 : 0.35) +
      factors.conscientiousness * (profile === 'weapons_security' ? 0.33 : 0.35) +
      factors.agreeableness * 0.12 +
      factors.extraversion * 0.06 +
      factors.openness * 0.07
    ).toFixed(1)
  );

  let profileSummary =
    profile === 'weapons_security'
      ? 'Apto Armas/Segurança · Autocontrolo & Baixa Impulsividade'
      : profile === 'firefighters_emergency'
      ? 'Apto Emergência/Proteção Civil · Estabilidade sob Stress'
      : profile === 'youth_elite'
      ? 'Potencial Elevado · Resiliência Académica / Alta Competição'
      : 'Perfil Seguro · Elevado Rigor e Autocontrolo (5 Fatores)';

  if (factors.emotional_stability < 52 || factors.conscientiousness < 52) {
    profileSummary = 'Alerta Clínico · Elevada Impulsividade ou Baixo Rigor Normativo (Rever Entrevista)';
  }

  return { factors, compositeSafetyPct, validitySincerityPct, profileSummary };
}

// ============================================================================
// 12. VELOCIDADE ANTECIPADA DUPLO CRUZAMENTO (PROTOCOLO INTERSECÇÃO)
// ============================================================================
export interface DualZbaCrossingTrial {
  id: number;
  speedAPxPerSec: number;
  speedBPxPerSec: number;
  distFromCenterPx: number;
  occludeRadiusPx: number;
  label: string;
}

export const DUAL_ZBA_TRIALS: DualZbaCrossingTrial[] = [
  { id: 1, speedAPxPerSec: 150, speedBPxPerSec: 150, distFromCenterPx: 300, occludeRadiusPx: 110, label: 'Cruzamento Simétrico · 150 px/s' },
  { id: 2, speedAPxPerSec: 190, speedBPxPerSec: 190, distFromCenterPx: 320, occludeRadiusPx: 130, label: 'Aproximação Média · Zona Cega Ampla' },
  { id: 3, speedAPxPerSec: 230, speedBPxPerSec: 230, distFromCenterPx: 320, occludeRadiusPx: 140, label: 'Alta Velocidade · Intersecção Dupla' },
  { id: 4, speedAPxPerSec: 170, speedBPxPerSec: 210, distFromCenterPx: 310, occludeRadiusPx: 120, label: 'Velocidades Assimétricas (Estimar Alinhamento Central)' },
];

export function computeDualZbaIntersectionMs(trial: DualZbaCrossingTrial): number {
  const avgSpeed = (trial.speedAPxPerSec + trial.speedBPxPerSec) / 2;
  if (avgSpeed <= 0) return 0;
  return Math.round((trial.distFromCenterPx / avgSpeed) * 1000);
}

// ============================================================================
// 13. ATENÇÃO CONCENTRADA SELETIVA (CSC — GRELHA GEOMÉTRICA) & VIGILÂNCIA
// ============================================================================
export interface CscGridCell {
  id: number;
  shape: 'square' | 'diamond';
  topMarks: number;
  bottomMarks: number;
  isTarget: boolean; // Rule: shape === 'square' && topMarks + bottomMarks === 2
}

export function generateCscConcentratedGrid(
  count: number = 36,
  rng: () => number = Math.random
): CscGridCell[] {
  const cells: CscGridCell[] = [];
  for (let i = 0; i < count; i++) {
    const shape: 'square' | 'diamond' = rng() < 0.6 ? 'square' : 'diamond';
    const makeTarget = shape === 'square' && rng() < 0.55;
    let topMarks = 1;
    let bottomMarks = 1;
    if (!makeTarget) {
      const variants = [
        [1, 0],
        [0, 1],
        [2, 1],
        [1, 2],
        [2, 2],
      ];
      const pick = variants[Math.floor(rng() * variants.length)];
      topMarks = pick[0];
      bottomMarks = pick[1];
    } else {
      const targetVariants = [
        [2, 0],
        [1, 1],
        [0, 2],
      ];
      const pick = targetVariants[Math.floor(rng() * targetVariants.length)];
      topMarks = pick[0];
      bottomMarks = pick[1];
    }
    cells.push({
      id: i,
      shape,
      topMarks,
      bottomMarks,
      isTarget: shape === 'square' && topMarks + bottomMarks === 2,
    });
  }
  return cells;
}

export function evaluateConcentrationIndex(
  totalTargets: number,
  hits: number,
  falseAlarms: number
): { concentrationIndexPct: number; omissions: number } {
  const omissions = Math.max(0, totalTargets - hits);
  const net = Math.max(0, hits - falseAlarms);
  const concentrationIndexPct = Number(
    ((net / Math.max(1, totalTargets)) * 100).toFixed(1)
  );
  return { concentrationIndexPct, omissions };
}

export function evaluateMonotonyVigilance(
  half1Hits: number,
  half1Targets: number,
  half2Hits: number,
  half2Targets: number,
  falseAlarms: number
): { overallPct: number; fatigueDropPct: number } {
  const pct1 = (half1Hits / Math.max(1, half1Targets)) * 100;
  const pct2 = (half2Hits / Math.max(1, half2Targets)) * 100;
  const totalTargets = half1Targets + half2Targets;
  const totalHits = half1Hits + half2Hits;
  const penalty = falseAlarms * 5;
  const overallPct = Number(
    Math.max(0, Math.min(100, (totalHits / Math.max(1, totalTargets)) * 100 - penalty)).toFixed(1)
  );
  const fatigueDropPct = Number((pct1 - pct2).toFixed(1));
  return { overallPct, fatigueDropPct };
}

// ============================================================================
// 14. SIMETRIA GEOMÉTRICA RADIAL 8 EIXOS (INSPIRAÇÃO GEOMETRIA IBÉRICA/ÁRABE)
// ============================================================================
export type MosaicSectorColor = 'cyan' | 'amber' | 'slate';

export interface MosaicSpec {
  sectors: [
    MosaicSectorColor,
    MosaicSectorColor,
    MosaicSectorColor,
    MosaicSectorColor,
    MosaicSectorColor,
    MosaicSectorColor,
    MosaicSectorColor,
    MosaicSectorColor
  ];
  innerStarOffsetDeg: 0 | 22.5;
  outerNodes: [0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1];
  centerShape: 'octagon' | 'diamond';
}

export interface GeometricMosaicPair {
  id: number;
  label: string;
  identical: boolean;
  diffDetail: string;
  left: MosaicSpec;
  right: MosaicSpec;
}

export const GEOMETRIC_MOSAIC_PAIRS: GeometricMosaicPair[] = [
  {
    id: 1,
    label: 'Mosaico Radial #01',
    identical: true,
    diffDetail: 'Simetria de 8 eixos exatamente idêntica.',
    left: {
      sectors: ['cyan', 'slate', 'cyan', 'slate', 'cyan', 'slate', 'cyan', 'slate'],
      innerStarOffsetDeg: 0,
      outerNodes: [1, 0, 1, 0, 1, 0, 1, 0],
      centerShape: 'octagon',
    },
    right: {
      sectors: ['cyan', 'slate', 'cyan', 'slate', 'cyan', 'slate', 'cyan', 'slate'],
      innerStarOffsetDeg: 0,
      outerNodes: [1, 0, 1, 0, 1, 0, 1, 0],
      centerShape: 'octagon',
    },
  },
  {
    id: 2,
    label: 'Mosaico Radial #02',
    identical: false,
    diffDetail: 'Sector inferior-esquerdo alterado (ciano vs âmbar).',
    left: {
      sectors: ['amber', 'cyan', 'slate', 'cyan', 'amber', 'cyan', 'slate', 'cyan'],
      innerStarOffsetDeg: 22.5,
      outerNodes: [1, 1, 0, 0, 1, 1, 0, 0],
      centerShape: 'diamond',
    },
    right: {
      sectors: ['amber', 'cyan', 'slate', 'cyan', 'amber', 'amber', 'slate', 'cyan'],
      innerStarOffsetDeg: 22.5,
      outerNodes: [1, 1, 0, 0, 1, 1, 0, 0],
      centerShape: 'diamond',
    },
  },
  {
    id: 3,
    label: 'Mosaico Radial #03',
    identical: false,
    diffDetail: 'Nó luminoso exterior Este suprimido no painel direito.',
    left: {
      sectors: ['slate', 'amber', 'slate', 'amber', 'slate', 'amber', 'slate', 'amber'],
      innerStarOffsetDeg: 0,
      outerNodes: [1, 0, 1, 0, 1, 0, 1, 0],
      centerShape: 'octagon',
    },
    right: {
      sectors: ['slate', 'amber', 'slate', 'amber', 'slate', 'amber', 'slate', 'amber'],
      innerStarOffsetDeg: 0,
      outerNodes: [1, 0, 0, 0, 1, 0, 1, 0],
      centerShape: 'octagon',
    },
  },
  {
    id: 4,
    label: 'Mosaico Radial #04',
    identical: true,
    diffDetail: 'Simetria radial exatamente idêntica.',
    left: {
      sectors: ['cyan', 'amber', 'cyan', 'amber', 'cyan', 'amber', 'cyan', 'amber'],
      innerStarOffsetDeg: 22.5,
      outerNodes: [0, 1, 0, 1, 0, 1, 0, 1],
      centerShape: 'diamond',
    },
    right: {
      sectors: ['cyan', 'amber', 'cyan', 'amber', 'cyan', 'amber', 'cyan', 'amber'],
      innerStarOffsetDeg: 22.5,
      outerNodes: [0, 1, 0, 1, 0, 1, 0, 1],
      centerShape: 'diamond',
    },
  },
  {
    id: 5,
    label: 'Mosaico Radial #05',
    identical: false,
    diffDetail: 'Anel estrelado interior rodado 22,5° no painel direito.',
    left: {
      sectors: ['cyan', 'cyan', 'slate', 'slate', 'cyan', 'cyan', 'slate', 'slate'],
      innerStarOffsetDeg: 0,
      outerNodes: [1, 1, 1, 1, 1, 1, 1, 1],
      centerShape: 'octagon',
    },
    right: {
      sectors: ['cyan', 'cyan', 'slate', 'slate', 'cyan', 'cyan', 'slate', 'slate'],
      innerStarOffsetDeg: 22.5,
      outerNodes: [1, 1, 1, 1, 1, 1, 1, 1],
      centerShape: 'octagon',
    },
  },
  {
    id: 6,
    label: 'Mosaico Radial #06',
    identical: true,
    diffDetail: 'Simetria radial exatamente idêntica.',
    left: {
      sectors: ['amber', 'slate', 'cyan', 'slate', 'amber', 'slate', 'cyan', 'slate'],
      innerStarOffsetDeg: 0,
      outerNodes: [1, 0, 0, 0, 1, 0, 0, 0],
      centerShape: 'octagon',
    },
    right: {
      sectors: ['amber', 'slate', 'cyan', 'slate', 'amber', 'slate', 'cyan', 'slate'],
      innerStarOffsetDeg: 0,
      outerNodes: [1, 0, 0, 0, 1, 0, 0, 0],
      centerShape: 'octagon',
    },
  },
  {
    id: 7,
    label: 'Mosaico Radial #07',
    identical: false,
    diffDetail: 'Geometria do núcleo central alterada (octógono vs losango).',
    left: {
      sectors: ['slate', 'cyan', 'amber', 'cyan', 'slate', 'cyan', 'amber', 'cyan'],
      innerStarOffsetDeg: 22.5,
      outerNodes: [0, 1, 1, 0, 0, 1, 1, 0],
      centerShape: 'octagon',
    },
    right: {
      sectors: ['slate', 'cyan', 'amber', 'cyan', 'slate', 'cyan', 'amber', 'cyan'],
      innerStarOffsetDeg: 22.5,
      outerNodes: [0, 1, 1, 0, 0, 1, 1, 0],
      centerShape: 'diamond',
    },
  },
  {
    id: 8,
    label: 'Mosaico Radial #08',
    identical: true,
    diffDetail: 'Simetria radial exatamente idêntica.',
    left: {
      sectors: ['cyan', 'amber', 'slate', 'amber', 'cyan', 'amber', 'slate', 'amber'],
      innerStarOffsetDeg: 22.5,
      outerNodes: [1, 0, 0, 1, 1, 0, 0, 1],
      centerShape: 'diamond',
    },
    right: {
      sectors: ['cyan', 'amber', 'slate', 'amber', 'cyan', 'amber', 'slate', 'amber'],
      innerStarOffsetDeg: 22.5,
      outerNodes: [1, 0, 0, 1, 1, 0, 0, 1],
      centerShape: 'diamond',
    },
  },
];

// ============================================================================
// 15. CONTAGEM CHOUMA (SUBITIZAÇÃO) & CODIFICAÇÃO BINÁRIA POSICIONAL 3-BITS
// ============================================================================
export type ChoumaBinarySymbol =
  | { kind: 'chouma'; value: number } // 1..9 (top amber horizontal bar = 5, vertical cyan rods = 1..4)
  | { kind: 'binary3'; bits: [0 | 1, 0 | 1, 0 | 1] }; // 1 = continuous cyan bar, 0 = split amber bar

export interface ChoumaBinaryRound {
  id: number;
  category: 'chouma' | 'binary3' | 'mixed';
  prompt: string;
  stimulus: ChoumaBinarySymbol[];
  showQuestionSlot: boolean;
  options: [ChoumaBinarySymbol, ChoumaBinarySymbol, ChoumaBinarySymbol, ChoumaBinarySymbol];
  correctIndex: number;
}

export const CHOUMA_BINARY_ROUNDS: ChoumaBinaryRound[] = [
  {
    id: 1,
    category: 'chouma',
    prompt: 'Progressão Chouma (+2 unidades por etapa; barra horizontal superior vale 5, hastes verticais valem 1): 2 → 4 → 6 → ?',
    stimulus: [
      { kind: 'chouma', value: 2 },
      { kind: 'chouma', value: 4 },
      { kind: 'chouma', value: 6 },
    ],
    showQuestionSlot: true,
    options: [
      { kind: 'chouma', value: 7 },
      { kind: 'chouma', value: 8 },
      { kind: 'chouma', value: 9 },
      { kind: 'chouma', value: 5 },
    ],
    correctIndex: 1,
  },
  {
    id: 2,
    category: 'binary3',
    prompt: 'Incremento Binário 3-Bits (+1 por etapa; barra contínua = 1, partida = 0): 001 → 010 → 011 → ?',
    stimulus: [
      { kind: 'binary3', bits: [0, 0, 1] },
      { kind: 'binary3', bits: [0, 1, 0] },
      { kind: 'binary3', bits: [0, 1, 1] },
    ],
    showQuestionSlot: true,
    options: [
      { kind: 'binary3', bits: [1, 0, 0] },
      { kind: 'binary3', bits: [1, 0, 1] },
      { kind: 'binary3', bits: [1, 1, 0] },
      { kind: 'binary3', bits: [0, 0, 1] },
    ],
    correctIndex: 0,
  },
  {
    id: 3,
    category: 'chouma',
    prompt: 'Cálculo Subitizado Chouma: Selecione o bloco em falta para perfazer o total exato de 12 unidades ([ 3 ] + [ 4 ] + ? = 12).',
    stimulus: [
      { kind: 'chouma', value: 3 },
      { kind: 'chouma', value: 4 },
    ],
    showQuestionSlot: true,
    options: [
      { kind: 'chouma', value: 4 },
      { kind: 'chouma', value: 6 },
      { kind: 'chouma', value: 5 },
      { kind: 'chouma', value: 7 },
    ],
    correctIndex: 2,
  },
  {
    id: 4,
    category: 'binary3',
    prompt: 'Regra Seletiva Binária: Selecione o ÚNICO bloco com barra de base partida (0) e exatamente 2 barras contínuas (1).',
    stimulus: [
      { kind: 'binary3', bits: [1, 0, 1] },
      { kind: 'binary3', bits: [0, 1, 0] },
      { kind: 'binary3', bits: [1, 1, 1] },
    ],
    showQuestionSlot: false,
    options: [
      { kind: 'binary3', bits: [1, 0, 1] },
      { kind: 'binary3', bits: [0, 1, 0] },
      { kind: 'binary3', bits: [1, 1, 1] },
      { kind: 'binary3', bits: [1, 1, 0] },
    ],
    correctIndex: 3,
  },
  {
    id: 5,
    category: 'mixed',
    prompt: 'Codificação Cruzada (pesos 4 · 2 · 1 de cima para baixo): Converta o bloco Chouma [ 6 ] para o seu padrão binário de 3 bits.',
    stimulus: [{ kind: 'chouma', value: 6 }],
    showQuestionSlot: true,
    options: [
      { kind: 'binary3', bits: [1, 0, 1] },
      { kind: 'binary3', bits: [1, 1, 0] },
      { kind: 'binary3', bits: [0, 1, 1] },
      { kind: 'binary3', bits: [1, 1, 1] },
    ],
    correctIndex: 1,
  },
  {
    id: 6,
    category: 'binary3',
    prompt: 'Inversão Lógica Bit-a-Bit (NOT): Selecione o bloco exatamente inverso ao padrão de referência (contínua ↔ partida).',
    stimulus: [{ kind: 'binary3', bits: [1, 0, 1] }],
    showQuestionSlot: true,
    options: [
      { kind: 'binary3', bits: [0, 1, 0] },
      { kind: 'binary3', bits: [1, 0, 0] },
      { kind: 'binary3', bits: [0, 0, 1] },
      { kind: 'binary3', bits: [0, 1, 1] },
    ],
    correctIndex: 0,
  },
];

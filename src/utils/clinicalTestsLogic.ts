// Pure clinical psychology, addiction diagnostics/rehabilitation, 6-axis vocational profile, and dynamic MOT/CVF logic

// ============================================================================
// 1. ADDICTION & IMPULSIVITY: PROBABILISTIC DECKS & DELAY DISCOUNTING
// ============================================================================
export type IgtDeckId = 'A' | 'B' | 'C' | 'D';

export interface IgtDeckSpec {
  id: IgtDeckId;
  label: string;
  rewardPerDraw: number;
  advantageous: boolean;
  // Deterministic cycle of 10 penalties (net over 10 draws: A/B = -250 pts, C/D = +250 pts)
  penaltyCycle: number[];
}

export const IGT_DECKS: Record<IgtDeckId, IgtDeckSpec> = {
  A: {
    id: 'A',
    label: 'Conjunto A',
    rewardPerDraw: 100,
    advantageous: false,
    penaltyCycle: [0, 0, -150, 0, -300, 0, -200, 0, -250, -350], // +1000 - 1250 = -250
  },
  B: {
    id: 'B',
    label: 'Conjunto B',
    rewardPerDraw: 100,
    advantageous: false,
    penaltyCycle: [0, 0, 0, 0, 0, 0, 0, 0, -1250, 0], // +1000 - 1250 = -250 (rare huge loss!)
  },
  C: {
    id: 'C',
    label: 'Conjunto C',
    rewardPerDraw: 50,
    advantageous: true,
    penaltyCycle: [0, 0, -50, 0, -50, 0, -50, 0, -50, -50], // +500 - 250 = +250
  },
  D: {
    id: 'D',
    label: 'Conjunto D',
    rewardPerDraw: 50,
    advantageous: true,
    penaltyCycle: [0, 0, 0, 0, 0, 0, 0, 0, -250, 0], // +500 - 250 = +250
  },
};

export interface IgtEvaluation {
  totalDraws: number;
  advantageousCount: number;
  disadvantageousCount: number;
  netScore: number; // (C + D) - (A + B)
  advantageousPct: number;
  finalBalanceEur: number;
  clinicalProfile: string;
}

export function computeIgtMetrics(
  choices: IgtDeckId[],
  startingBalance: number = 2000
): IgtEvaluation {
  const counts: Record<IgtDeckId, number> = { A: 0, B: 0, C: 0, D: 0 };
  let balance = startingBalance;

  for (const d of choices) {
    const spec = IGT_DECKS[d];
    const drawIndex = counts[d] % spec.penaltyCycle.length;
    counts[d] += 1;
    balance += spec.rewardPerDraw + spec.penaltyCycle[drawIndex];
  }

  const advantageousCount = counts.C + counts.D;
  const disadvantageousCount = counts.A + counts.B;
  const netScore = advantageousCount - disadvantageousCount;
  const totalDraws = choices.length;
  const advantageousPct =
    totalDraws > 0 ? Number(((advantageousCount / totalDraws) * 100).toFixed(1)) : 0;

  let clinicalProfile = 'Tomada de Decisão Equilibrada (Aprendizagem Normal)';
  if (netScore >= 6) {
    clinicalProfile = 'Decisão Adaptativa Sólida · Boa Regulação Ventromedial (Baixo Risco)';
  } else if (netScore < 0) {
    clinicalProfile =
      'Miopia para Risco Futuro · Preferência por Recompensa Imediata (Vulnerabilidade Aditiva/Jogo)';
  }

  return {
    totalDraws,
    advantageousCount,
    disadvantageousCount,
    netScore,
    advantageousPct,
    finalBalanceEur: balance,
    clinicalProfile,
  };
}

export interface DelayDiscountItem {
  id: number;
  delayDays: number;
  delayLabel: string;
  immediateEur: number;
  delayedEur: number;
}

export const DELAY_DISCOUNT_ITEMS: DelayDiscountItem[] = [
  { id: 1, delayDays: 7, delayLabel: '7 dias', immediateEur: 85, delayedEur: 100 },
  { id: 2, delayDays: 30, delayLabel: '1 mês (30 dias)', immediateEur: 70, delayedEur: 100 },
  { id: 3, delayDays: 90, delayLabel: '3 meses', immediateEur: 55, delayedEur: 100 },
  { id: 4, delayDays: 180, delayLabel: '6 meses', immediateEur: 45, delayedEur: 100 },
  { id: 5, delayDays: 365, delayLabel: '1 ano', immediateEur: 35, delayedEur: 100 },
  { id: 6, delayDays: 30, delayLabel: '1 mês (valor elevado)', immediateEur: 40, delayedEur: 100 },
  { id: 7, delayDays: 180, delayLabel: '6 meses (valor elevado)', immediateEur: 25, delayedEur: 100 },
  { id: 8, delayDays: 365, delayLabel: '1 ano (retenção longa)', immediateEur: 20, delayedEur: 100 },
];

export function evaluateDelayDiscounting(
  choices: Array<{ item: DelayDiscountItem; pickedDelayed: boolean }>
): {
  selfControlPct: number;
  impulsiveChoices: number;
  estimatedHyperbolicK: number;
  verdict: string;
} {
  if (choices.length === 0) {
    return { selfControlPct: 0, impulsiveChoices: 0, estimatedHyperbolicK: 0, verdict: 'Sem dados' };
  }
  const delayedCount = choices.filter((c) => c.pickedDelayed).length;
  const impulsiveChoices = choices.length - delayedCount;
  const selfControlPct = Number(((delayedCount / choices.length) * 100).toFixed(1));

  // Mazur k estimation heuristic across answered trials
  let kSum = 0;
  for (const c of choices) {
    const ratio = c.item.delayedEur / Math.max(1, c.item.immediateEur) - 1;
    const trialK = ratio / Math.max(1, c.item.delayDays);
    kSum += c.pickedDelayed ? trialK * 0.25 : trialK * 1.4;
  }
  const estimatedHyperbolicK = Number((kSum / choices.length).toFixed(4));

  let verdict = 'Autocontrolo Temporal Normativo';
  if (selfControlPct >= 75) verdict = 'Elevada Capacidade de Adiamento da Recompensa';
  else if (selfControlPct < 45)
    verdict = 'Desconto Temporal Impulsivo Elevado (Marcador Clínico de Adição)';

  return { selfControlPct, impulsiveChoices, estimatedHyperbolicK, verdict };
}

// ============================================================================
// 2. CLINICAL / ADDICTION COLOR-WORD CONFLICT (CRAVING CUES) & ADAPTIVE STOP-SIGNAL (SSRT)
// ============================================================================
export type StroopColorId = 'RED' | 'BLUE' | 'GREEN' | 'YELLOW';
export type AddictionCueCategory =
  | 'Substâncias Lícitas'
  | 'Substâncias Ilícitas'
  | 'Comportamentais & Ecrãs'
  | 'Controlo';

export type AddictionCueDomain =
  | 'alcohol'
  | 'tobacco'
  | 'medications'
  | 'cannabis'
  | 'stimulants_opioids'
  | 'screens_social'
  | 'gaming_internet'
  | 'online_shopping'
  | 'gambling'
  | 'compulsive_repetitive'
  | 'clinical_neutral';

export interface AddictionCueDomainSpec {
  id: AddictionCueDomain;
  category: AddictionCueCategory;
  label: string;
  targetAudience: string;
}

export const ADDICTION_CUE_DOMAIN_SPECS: AddictionCueDomainSpec[] = [
  { id: 'alcohol', category: 'Substâncias Lícitas', label: 'Álcool', targetAudience: 'Dependência etílica & abstinência' },
  { id: 'tobacco', category: 'Substâncias Lícitas', label: 'Tabaco / Nicotina', targetAudience: 'Tabagismo & cigarros eletrónicos' },
  { id: 'medications', category: 'Substâncias Lícitas', label: 'Medicamentos / Psicofármacos', targetAudience: 'Benzodiazepinas, opiáceos prescritos' },
  { id: 'cannabis', category: 'Substâncias Ilícitas', label: 'Canábis (THC)', targetAudience: 'Jovens & adultos em consumo regular' },
  { id: 'stimulants_opioids', category: 'Substâncias Ilícitas', label: 'Cocaína / Heroína / Ilícitas', targetAudience: 'Estimulantes, cocaína e opiáceos ilícitos' },
  { id: 'screens_social', category: 'Comportamentais & Ecrãs', label: 'Ecrãs Juvenis & Redes Sociais', targetAudience: 'Smartphone, scroll infinito, FOMO & vídeos curtos' },
  { id: 'gaming_internet', category: 'Comportamentais & Ecrãs', label: 'Videojogos & Internet', targetAudience: 'Jogos PC/Smartphone, lootboxes & ranking' },
  { id: 'online_shopping', category: 'Comportamentais & Ecrãs', label: 'Compras Online (Oniomania)', targetAudience: 'Consumo impulsivo digital & descontos flash' },
  { id: 'gambling', category: 'Comportamentais & Ecrãs', label: 'Jogo a Dinheiro', targetAudience: 'Apostas desportivas, casino & raspadinhas' },
  { id: 'compulsive_repetitive', category: 'Comportamentais & Ecrãs', label: 'Condutas Sexuais / Repetitivas', targetAudience: 'Comportamentos sexuais compulsivos & rituais' },
  { id: 'clinical_neutral', category: 'Controlo', label: 'Clínico Geral (Neutro)', targetAudience: 'Linha de base sem pistas aditivas' },
];

export interface StroopColorSpec {
  id: StroopColorId;
  word: string;
  hex: string;
  keyHint: string;
}

export const STROOP_COLORS: StroopColorSpec[] = [
  { id: 'RED', word: 'VERMELHO', hex: '#EF4444', keyHint: '1' },
  { id: 'BLUE', word: 'AZUL', hex: '#3B82F6', keyHint: '2' },
  { id: 'GREEN', word: 'VERDE', hex: '#10B981', keyHint: '3' },
  { id: 'YELLOW', word: 'AMARELO', hex: '#FACC15', keyHint: '4' },
];

const ADDICTION_CUE_WORDS: Record<AddictionCueDomain, string[]> = {
  alcohol: ['CERVEJA', 'VODKA', 'RESSACA', 'COPO', 'BODEGA', 'BRINDE'],
  tobacco: ['CIGARRO', 'NICOTINA', 'ISQUEIRO', 'CINZEIRO', 'VAPOR', 'MAÇO'],
  medications: ['COMPRIMIDO', 'ANSIOLÍTICO', 'RECEITA', 'SEDATIVO', 'CAIXA', 'DOSE'],
  cannabis: ['CANÁBIS', 'CHARRO', 'ERVA', 'THC', 'MORTALHA', 'FUMO'],
  stimulants_opioids: ['DOSE', 'FISSURA', 'LINHA', 'SERINGA', 'PÓ', 'OVERDOSE'],
  screens_social: ['VÍDEO CURTO', 'FEED', 'SCROLL', 'SEGUIDORES', 'NOTIFICAÇÃO', 'ECRÃ'],
  gaming_internet: ['LOOTBOX', 'RANKED', 'STREAM', 'SERVIDOR', 'RESPAWN', 'NÍVEL'],
  online_shopping: ['CARRINHO', 'DESCONTO', 'CUPÃO', 'PROMOÇÃO', 'CHECKOUT', 'ENVIO'],
  gambling: ['APOSTA', 'CASSINO', 'ROLETA', 'FICHAS', 'DOBRO', 'JACKPOT'],
  compulsive_repetitive: ['IMPULSO', 'SEGREDO', 'CLIQUE', 'COMPULSÃO', 'ALÍVIO', 'REPETIÇÃO'],
  clinical_neutral: ['ESTRELA', 'MONTE', 'RODA', 'LIVRO', 'PONTO', 'CARRO'],
};

const NEUTRAL_CONTROL_WORDS = ['MESA', 'CADERNO', 'JANELA', 'TIJOLO', 'NUVEM', 'PORTA'];

export interface StroopTrialItem {
  id: number;
  displayText: string;
  inkColor: StroopColorSpec;
  kind: 'congruent' | 'incongruent' | 'cue' | 'neutral';
}

export function generateClinicalStroopDeck(
  domain: AddictionCueDomain,
  totalTrials: number = 16,
  rng: () => number = Math.random
): StroopTrialItem[] {
  const cueWords = ADDICTION_CUE_WORDS[domain];
  const deck: StroopTrialItem[] = [];

  for (let i = 0; i < totalTrials; i++) {
    const ink = STROOP_COLORS[Math.floor(rng() * STROOP_COLORS.length)];
    const bucket = i % 4;
    if (bucket === 0) {
      deck.push({ id: i + 1, displayText: ink.word, inkColor: ink, kind: 'congruent' });
    } else if (bucket === 1) {
      const others = STROOP_COLORS.filter((c) => c.id !== ink.id);
      const wordColor = others[Math.floor(rng() * others.length)];
      deck.push({ id: i + 1, displayText: wordColor.word, inkColor: ink, kind: 'incongruent' });
    } else if (bucket === 2) {
      const text = cueWords[Math.floor(rng() * cueWords.length)];
      deck.push({ id: i + 1, displayText: text, inkColor: ink, kind: 'cue' });
    } else {
      const text = NEUTRAL_CONTROL_WORDS[Math.floor(rng() * NEUTRAL_CONTROL_WORDS.length)];
      deck.push({ id: i + 1, displayText: text, inkColor: ink, kind: 'neutral' });
    }
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export interface StroopTrialResult {
  kind: StroopTrialItem['kind'];
  correct: boolean;
  rtMs: number;
}

export function computeStroopClinicalMetrics(results: StroopTrialResult[]): {
  accuracyPct: number;
  meanRtMs: number;
  interferenceMs: number;
  cravingBiasMs: number;
} {
  const avg = (arr: number[]) =>
    arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;

  const correctList = results.filter((r) => r.correct);
  const accuracyPct =
    results.length > 0 ? Number(((correctList.length / results.length) * 100).toFixed(1)) : 100;
  const meanRtMs = avg(correctList.map((r) => r.rtMs));

  const cong = avg(correctList.filter((r) => r.kind === 'congruent').map((r) => r.rtMs));
  const incong = avg(correctList.filter((r) => r.kind === 'incongruent').map((r) => r.rtMs));
  const neutral = avg(correctList.filter((r) => r.kind === 'neutral').map((r) => r.rtMs));
  const cue = avg(correctList.filter((r) => r.kind === 'cue').map((r) => r.rtMs));

  const interferenceMs = cong > 0 && incong > 0 ? incong - cong : 0;
  const cravingBiasMs = neutral > 0 && cue > 0 ? cue - neutral : 0;

  return { accuracyPct, meanRtMs, interferenceMs, cravingBiasMs };
}

export function computeSsrtMetrics(
  goRtsMs: number[],
  stopOutcomes: Array<{ inhibited: boolean; ssdMs: number }>
): {
  meanGoRtMs: number;
  meanSsdMs: number;
  ssrtMs: number;
  stopAccuracyPct: number;
} {
  const meanGoRtMs =
    goRtsMs.length > 0
      ? Math.round(goRtsMs.reduce((a, b) => a + b, 0) / goRtsMs.length)
      : 0;
  const meanSsdMs =
    stopOutcomes.length > 0
      ? Math.round(stopOutcomes.reduce((a, b) => a + b.ssdMs, 0) / stopOutcomes.length)
      : 0;
  const inhibitedCount = stopOutcomes.filter((s) => s.inhibited).length;
  const stopAccuracyPct =
    stopOutcomes.length > 0
      ? Number(((inhibitedCount / stopOutcomes.length) * 100).toFixed(1))
      : 100;
  // Standard Mean Method: SSRT = Mean Go RT - Mean Stop-Signal Delay
  const ssrtMs = Math.max(80, meanGoRtMs - meanSsdMs);
  return { meanGoRtMs, meanSsdMs, ssrtMs, stopAccuracyPct };
}

// ============================================================================
// 3. VOCATIONAL 6-AXIS PROFILE & PRE-UNI / PROFESSIONAL APTITUDE
// ============================================================================
export type RiasecDim = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';

export interface RiasecItem {
  id: number;
  dim: RiasecDim;
  statement: string;
}

export const RIASEC_DIM_LABELS: Record<RiasecDim, { name: string; focus: string }> = {
  R: { name: 'Realista (Prático / Técnico)', focus: 'Engenharia Mecânica, Robótica, Operações, Desporto Técnico' },
  I: { name: 'Investigador (Analítico / STEM)', focus: 'Medicina, Informática, Física, Investigação Científica' },
  A: { name: 'Artístico (Criativo / Design)', focus: 'Arquitetura, Design Digital, Comunicação, Artes' },
  S: { name: 'Social (Humano / Clínico)', focus: 'Psicologia, Enfermagem, Ensino, Serviço Social' },
  E: { name: 'Empreendedor (Liderança / Gestão)', focus: 'Gestão, Direito, Economia, Empreendedorismo' },
  C: { name: 'Convencional (Organização / Rigor)', focus: 'Contabilidade, Auditoria, Logística, Administração Pública' },
};

export const RIASEC_ITEMS: RiasecItem[] = [
  { id: 1, dim: 'R', statement: 'Gosto de montar, calibrar ou reparar sistemas físicos, mecânicos ou eletrónicos com precisão manual.' },
  { id: 2, dim: 'R', statement: 'Prefiro atividades dinâmicas em terreno, laboratório ou oficina em vez de trabalho puramente burocrático.' },
  { id: 3, dim: 'I', statement: 'Sinto satisfação ao investigar causas de fenómenos complexos através de dados, lógica e experiência.' },
  { id: 4, dim: 'I', statement: 'Gosto de resolver problemas abstratos de matemática, programação ou diagnóstico clínico/científico.' },
  { id: 5, dim: 'A', statement: 'Tenho facilidade em criar soluções visuais, conceitos originais ou narrativas fora dos padrões rígidos.' },
  { id: 6, dim: 'A', statement: 'Valorizo ambientes profissionais onde a estética, o design e a expressão criativa têm autonomia.' },
  { id: 7, dim: 'S', statement: 'Sinto motivação genuína ao orientar, ensinar, escutar ou apoiar a recuperação de outras pessoas.' },
  { id: 8, dim: 'S', statement: 'Tenho facilidade em mediar conflitos e colaborar em equipas multidisciplinares centradas no utente.' },
  { id: 9, dim: 'E', statement: 'Gosto de liderar projetos, persuadir equipas, assumir responsabilidade por metas e negociar soluções.' },
  { id: 10, dim: 'E', statement: 'Tenho iniciativa para identificar oportunidades novas e mobilizar recursos sob pressão competitiva.' },
  { id: 11, dim: 'C', statement: 'Trabalho melhor com regras claras, métricas verificáveis, checklists, planos financeiros ou auditoria rigorosa.' },
  { id: 12, dim: 'C', statement: 'Deteto rapidamente inconsistências em registos, relatórios ou procedimentos administrativos.' },
];

export function computeRiasecProfile(responses: Record<number, number>): {
  scores: Record<RiasecDim, number>;
  hollandCode: string;
  topDimension: RiasecDim;
  recommendedPaths: string[];
} {
  const buckets: Record<RiasecDim, number[]> = { R: [], I: [], A: [], S: [], E: [], C: [] };
  for (const item of RIASEC_ITEMS) {
    const raw = Math.max(1, Math.min(5, responses[item.id] ?? 3));
    buckets[item.dim].push(((raw - 1) / 4) * 100);
  }
  const scores: Record<RiasecDim, number> = {
    R: Math.round(buckets.R.reduce((a, b) => a + b, 0) / buckets.R.length),
    I: Math.round(buckets.I.reduce((a, b) => a + b, 0) / buckets.I.length),
    A: Math.round(buckets.A.reduce((a, b) => a + b, 0) / buckets.A.length),
    S: Math.round(buckets.S.reduce((a, b) => a + b, 0) / buckets.S.length),
    E: Math.round(buckets.E.reduce((a, b) => a + b, 0) / buckets.E.length),
    C: Math.round(buckets.C.reduce((a, b) => a + b, 0) / buckets.C.length),
  };

  const ranked = (Object.keys(scores) as RiasecDim[]).sort((a, b) => scores[b] - scores[a]);
  const hollandCode = `${ranked[0]}-${ranked[1]}-${ranked[2]}`;
  const recommendedPaths = ranked.slice(0, 3).map((d) => `${RIASEC_DIM_LABELS[d].name}: ${RIASEC_DIM_LABELS[d].focus}`);

  return { scores, hollandCode, topDimension: ranked[0], recommendedPaths };
}

export interface YouthAptitudeQuestion {
  id: number;
  domain: 'Numérico' | 'Lógico-Verbal' | 'Espacial';
  prompt: string;
  options: [string, string, string, string];
  correctIdx: number;
}

export const YOUTH_APTITUDE_QUESTIONS: YouthAptitudeQuestion[] = [
  {
    id: 1,
    domain: 'Numérico',
    prompt: 'Num ensaio metrológico, a latência média desceu de 400 ms para 340 ms após treino. Qual foi a melhoria percentual?',
    options: ['12,5%', '15,0%', '17,6%', '20,0%'],
    correctIdx: 1,
  },
  {
    id: 2,
    domain: 'Lógico-Verbal',
    prompt: 'Todas as baterias acreditadas usam calibração. Alguns módulos são portáteis. Logo:',
    options: [
      'Todos os módulos portáteis têm calibração',
      'Nenhuma bateria acreditada é portátil',
      'Se um equipamento é uma bateria acreditada, então usa calibração',
      'Todos os sistemas calibrados são portáteis',
    ],
    correctIdx: 2,
  },
  {
    id: 3,
    domain: 'Espacial',
    prompt: 'Um cubo fechado tem faces opostas que somam sempre 7 (como um dado padrão). Se o topo mostra 2 e a frente mostra 3, qual o valor na face direita?',
    options: ['1', '4', '5', '6'],
    correctIdx: 0, // Wait: standard right-handed die 1(right) when 2(top) & 3(front) -> Wait: let's verify standard die chirality OR make geometric folding unambiguous! Let's replace with unambiguous 2D/3D rotation!
  },
  {
    id: 4,
    domain: 'Numérico',
    prompt: 'Uma equipa de 4 técnicos calibra 12 estações em 3 horas. Quantas horas demorariam 6 técnicos ao mesmo ritmo para 18 estações?',
    options: ['2,0 h', '3,0 h', '4,0 h', '4,5 h'],
    correctIdx: 1,
  },
  {
    id: 5,
    domain: 'Lógico-Verbal',
    prompt: 'Complete a analogia: METRÓLOGO está para PRECISÃO assim como JUIZ está para:',
    options: ['VELOCIDADE', 'IMPARCIALIDADE', 'LABORATÓRIO', 'ESTATÍSTICA'],
    correctIdx: 1,
  },
  {
    id: 6,
    domain: 'Espacial',
    prompt: 'Se rodar uma seta que aponta para NORTE 90° no sentido horário, depois 180° e por fim 90° anti-horário, para onde aponta?',
    options: ['Norte', 'Sul', 'Este', 'Oeste'],
    correctIdx: 1, // N -> +90 E -> +180 W -> -90 S!
  },
];

// Make Q3 unambiguous geometric grid coordinate fold/rotation:
YOUTH_APTITUDE_QUESTIONS[2] = {
  id: 3,
  domain: 'Espacial',
  prompt: 'Num plano cartesiano, um sensor na posição (2, -3) sofre uma reflexão em relação ao eixo X seguida de deslocamento +4 em X. Nova coordenada:',
  options: ['(6, 3)', '(-2, 3)', '(6, -3)', '(-6, 3)'],
  correctIdx: 0, // (2, -3) reflect X -> (2, 3), +4 X -> (6, 3)
};

// ============================================================================
// 4. MULTIPLE OBJECT TRACKING (MOT) & FUNCTIONAL VISUAL FIELD PHYSICS
// ============================================================================
export interface MotBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isTarget: boolean;
}

export function createMotArenaBalls(
  totalBalls: number = 8,
  targetCount: number = 3,
  width: number = 640,
  height: number = 340,
  speedPxPerSec: number = 135
): MotBall[] {
  const balls: MotBall[] = [];
  for (let i = 0; i < totalBalls; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const angle = ((i * 53 + 25) * Math.PI) / 180;
    balls.push({
      id: i,
      x: 90 + col * ((width - 180) / 3),
      y: 85 + row * (height - 170),
      vx: Math.cos(angle) * speedPxPerSec,
      vy: Math.sin(angle) * speedPxPerSec,
      isTarget: i < targetCount,
    });
  }
  return balls;
}

export function stepMotBalls(
  balls: MotBall[],
  dtSec: number,
  width: number = 640,
  height: number = 340,
  radius: number = 20
): MotBall[] {
  const dt = Math.min(0.05, Math.max(0, dtSec));
  return balls.map((b) => {
    let nx = b.x + b.vx * dt;
    let ny = b.y + b.vy * dt;
    let nvx = b.vx;
    let nvy = b.vy;
    if (nx < radius) {
      nx = radius;
      nvx = Math.abs(nvx);
    } else if (nx > width - radius) {
      nx = width - radius;
      nvx = -Math.abs(nvx);
    }
    if (ny < radius) {
      ny = radius;
      nvy = Math.abs(nvy);
    } else if (ny > height - radius) {
      ny = height - radius;
      nvy = -Math.abs(nvy);
    }
    return { ...b, x: nx, y: ny, vx: nvx, vy: nvy };
  });
}

export function evaluateMotRecall(
  balls: MotBall[],
  selectedIds: number[]
): { hits: number; totalTargets: number; falseAlarms: number; accuracyPct: number } {
  const targets = new Set(balls.filter((b) => b.isTarget).map((b) => b.id));
  let hits = 0;
  let falseAlarms = 0;
  for (const id of selectedIds) {
    if (targets.has(id)) hits += 1;
    else falseAlarms += 1;
  }
  const totalTargets = targets.size;
  const net = Math.max(0, hits - falseAlarms * 0.5);
  const accuracyPct = Number(((net / Math.max(1, totalTargets)) * 100).toFixed(1));
  return { hits, totalTargets, falseAlarms, accuracyPct };
}

// ============================================================================
// 5. MODULE 25: DIGITAL COMPULSION, SCREEN HIJACKING & REVERSAL LEARNING
// ============================================================================
export type DigitalCompulsionContext =
  | 'screens_social'
  | 'gaming'
  | 'online_shopping'
  | 'compulsive_habits';

export type DigitalSymbolId = 'triangle' | 'square' | 'circle';

export interface DigitalHijackTrial {
  id: number;
  targetSymbol: DigitalSymbolId;
  hasNotificationBait: boolean;
  baitTitle: string;
  baitBadge: string;
  baitCorner: 'top-right' | 'bottom-left';
}

export const DIGITAL_BAITS_BY_CONTEXT: Record<
  DigitalCompulsionContext,
  { label: string; titles: string[]; badges: string[] }
> = {
  screens_social: {
    label: 'Ecrãs Juvenis & Redes Sociais',
    titles: ['Nova Menção no Feed', 'Mensagem Direta (99+)', 'Vídeo Viral em Direto', '34 Novos Gostos'],
    badges: ['+99', 'AO VIVO', 'DM', 'NOVO'],
  },
  gaming: {
    label: 'Videojogos (Smartphone / PC)',
    titles: ['Lootbox Épica Pronta!', 'Convite Squad Ranked', 'Bónus Diário a Expirar', 'Perdeste Rank #2'],
    badges: ['DROP', 'XP×3', 'CLÃ', 'PVP'],
  },
  online_shopping: {
    label: 'Compras Online Compulsivas',
    titles: ['Flash -70% Só 2 Min!', 'Envio Grátis no Carrinho', 'Cupão VIP Desbloqueado', 'Última Unidade Stock'],
    badges: ['-70%', 'VIP', 'OFERTA', 'CART'],
  },
  compulsive_habits: {
    label: 'Condutas Repetitivas / Impulsivas',
    titles: ['Alerta Privado Disponível', 'Acesso Imediato Sem Espera', 'Ciclo Rápido Ativo', 'Novo Estímulo Detetado'],
    badges: ['URGENTE', 'AGORA', '1-CLIQUE', 'ALERTA'],
  },
};

export function generateDigitalHijackDeck(
  context: DigitalCompulsionContext,
  totalTrials: number = 16,
  rng: () => number = Math.random
): DigitalHijackTrial[] {
  const symbols: DigitalSymbolId[] = ['triangle', 'square', 'circle'];
  const bank = DIGITAL_BAITS_BY_CONTEXT[context];
  const deck: DigitalHijackTrial[] = [];

  for (let i = 0; i < totalTrials; i++) {
    const hasNotificationBait = i % 2 === 1;
    const sym = symbols[Math.floor(rng() * symbols.length)];
    const title = bank.titles[Math.floor(rng() * bank.titles.length)];
    const badge = bank.badges[Math.floor(rng() * bank.badges.length)];
    deck.push({
      id: i + 1,
      targetSymbol: sym,
      hasNotificationBait,
      baitTitle: title,
      baitBadge: badge,
      baitCorner: i % 4 === 1 ? 'top-right' : 'bottom-left',
    });
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export interface DigitalHijackResult {
  hasBait: boolean;
  clickedBait: boolean;
  correctTarget: boolean;
  rtMs: number;
}

export function computeDigitalHijackMetrics(results: DigitalHijackResult[]): {
  accuracyPct: number;
  meanRtMs: number;
  cleanMeanRtMs: number;
  baitMeanRtMs: number;
  hijackBiasMs: number;
  baitClicks: number;
  totalErrors: number;
} {
  const cleanCorrect = results.filter((r) => !r.hasBait && r.correctTarget && !r.clickedBait);
  const baitCorrect = results.filter((r) => r.hasBait && r.correctTarget && !r.clickedBait);
  const allValid = results.filter((r) => r.correctTarget && !r.clickedBait);

  const avg = (arr: DigitalHijackResult[]) =>
    arr.length > 0 ? Math.round(arr.reduce((s, r) => s + r.rtMs, 0) / arr.length) : 0;

  const cleanMeanRtMs = avg(cleanCorrect);
  const baitMeanRtMs = avg(baitCorrect);
  const meanRtMs = avg(allValid);
  const hijackBiasMs = cleanMeanRtMs > 0 && baitMeanRtMs > 0 ? baitMeanRtMs - cleanMeanRtMs : 0;
  const baitClicks = results.filter((r) => r.clickedBait).length;
  const totalErrors = results.filter((r) => !r.correctTarget || r.clickedBait).length;
  const accuracyPct =
    results.length > 0
      ? Number((((results.length - totalErrors) / results.length) * 100).toFixed(1))
      : 100;

  return {
    accuracyPct,
    meanRtMs,
    cleanMeanRtMs,
    baitMeanRtMs,
    hijackBiasMs,
    baitClicks,
    totalErrors,
  };
}

export interface ReversalTrialOutcome {
  trialIndex: number; // 0-based
  pickedOptimal: boolean;
  rtMs: number;
}

export function evaluateReversalLearning(
  outcomes: ReversalTrialOutcome[],
  reversalStartIdx: number = 8
): {
  acquisitionPct: number;
  reversalPct: number;
  perseverativeErrors: number;
  overallAccuracyPct: number;
  meanRtMs: number;
  clinicalSummary: string;
} {
  const acq = outcomes.filter((o) => o.trialIndex < reversalStartIdx);
  const rev = outcomes.filter((o) => o.trialIndex >= reversalStartIdx);

  const pct = (arr: ReversalTrialOutcome[]) =>
    arr.length > 0
      ? Number(((arr.filter((o) => o.pickedOptimal).length / arr.length) * 100).toFixed(1))
      : 0;

  const acquisitionPct = pct(acq);
  const reversalPct = pct(rev);
  const perseverativeErrors = rev.filter((o) => !o.pickedOptimal).length;
  const overallAccuracyPct = pct(outcomes);
  const meanRtMs =
    outcomes.length > 0
      ? Math.round(outcomes.reduce((s, o) => s + o.rtMs, 0) / outcomes.length)
      : 0;

  let clinicalSummary = 'Flexibilidade Executiva Preservada · Desengaço Rápido do Hábito';
  if (perseverativeErrors >= 6 || reversalPct < 45) {
    clinicalSummary =
      'Rigidez / Perseveração Compulsiva Elevada · Insistência em Hábito Agora Desvantajoso';
  } else if (perseverativeErrors >= 4) {
    clinicalSummary = 'Adaptação Moderada após Reversão de Contingência · Monitorizar Impulso';
  }

  return {
    acquisitionPct,
    reversalPct,
    perseverativeErrors,
    overallAccuracyPct,
    meanRtMs,
    clinicalSummary,
  };
}


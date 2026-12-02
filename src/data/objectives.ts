import type { TestId } from '../utils/diagnostics';
import type { MetrologyCohortId } from '../utils/metrology';

export type ObjectiveId =
  | 'all'
  | 'drivers_eu'
  | 'senior_renewal'
  | 'aviation_drones'
  | 'firearms_police'
  | 'rail_drivers'
  | 'firefighters_emerg'
  | 'heavy_machinery'
  | 'civil_service'
  | 'elite_sports'
  | 'addictions'
  | 'neuro_rehab'
  | 'youth_vocational';

export interface ObjectiveProfile {
  id: ObjectiveId;
  label: string;
  shortLabel: string;
  targetGroup: string;
  legalOrClinicalRef: string;
  recommendedCohortId: MetrologyCohortId | null;
  recommendedTestIds: TestId[];
  objectiveSummary: string;
}

export const OBJECTIVE_PROFILES: ObjectiveProfile[] = [
  {
    id: 'all',
    label: 'Todos os Objetivos (Visão Técnica · 25)',
    shortLabel: 'Todos (25)',
    targetGroup: 'Visão integral de todos os módulos disponíveis na consola',
    legalOrClinicalRef: 'PsicoDrive Suite v2.0 · 25 Módulos',
    recommendedCohortId: null,
    recommendedTestIds: [],
    objectiveSummary:
      'Exibe todos os 25 módulos agrupados pelos separadores neuropsicológicos técnicos.',
  },
  {
    id: 'drivers_eu',
    label: 'Condutores Ligeiros G1 & Pesados G2 (UE)',
    shortLabel: 'Condutores UE',
    targetGroup: 'Carta C/CE/D/DE, Táxis, TVDE, ADR, Prioritários e Instrutores',
    legalOrClinicalRef: 'Diretiva 2006/126/CE · DL 40/2016 (IMT) · DGT · BASt',
    recommendedCohortId: 'eu_drivers_g2',
    recommendedTestIds: [
      'coordination',
      'attention',
      'decision',
      'memory',
      'zba_anticipation',
      'obstacle_check',
      'vigilance_monotony',
      'b5ps_personality',
    ],
    objectiveSummary:
      'Bateria homologável europeia cobrindo coordenação bimanual, reação discriminativa, antecipação tempo-movimento, inibição e monotonia.',
  },
  {
    id: 'senior_renewal',
    label: 'Saúde Sénior & Renovação de Carta (+65 anos)',
    shortLabel: 'Saúde Sénior +65',
    targetGroup: 'Condutores seniores (≥ 65 anos) e rastreio funcional de autonomia',
    legalOrClinicalRef: 'Avaliação Médica/Psicológica Sénior · Campo Visual Funcional (CVF)',
    recommendedCohortId: 'senior_65_plus',
    recommendedTestIds: [
      'mot_ufov',
      'zba_anticipation',
      'obstacle_check',
      'attention',
      'decision',
      'memory',
      'coordination',
      'nerves',
      'vigilance_monotony',
    ],
    objectiveSummary:
      'Avalia amplitude visual funcional (CVF), julgamento temporal por oclusão, verificação de obstáculos, tremor motor e atenção ajustada à faixa etária sénior.',
  },
  {
    id: 'aviation_drones',
    label: 'Aviação, Pilotos de Drones (EASA UAS) & ATC',
    shortLabel: 'Aviação / Drones',
    targetGroup: 'Pilotos UAS Categorias Específica/Certificada, Aviação Ligeira e Controlo',
    legalOrClinicalRef: 'EASA Part-MED · Operações SORA / UAS & Controlo Espacial',
    recommendedCohortId: 'aviation_critical',
    recommendedTestIds: [
      'multitask',
      'mot_ufov',
      'destination_loc',
      'zba_anticipation',
      'coordination',
      'attention',
      'cogbat_planning',
      'sequential_logic',
      'vigilance_monotony',
    ],
    objectiveSummary:
      'Mede atenção dividida dinâmica (MOT/CVF), multi-tarefa sob carga, orientação espacial, planeamento executivo e consistência (CV% ≤ 20%).',
  },
  {
    id: 'firearms_police',
    label: 'Porte de Armas, Segurança & Forças Policiais',
    shortLabel: 'Armas / Polícia',
    targetGroup: 'Licença de Uso e Porte de Arma, Vigilantes Privados e Agentes',
    legalOrClinicalRef: 'Lei 5/2006 & Lei 34/2013 (PSP) · RD 2487/1998 · WaffG §6',
    recommendedCohortId: 'eu_drivers_g2',
    recommendedTestIds: [
      'b5ps_personality',
      'decision',
      'obstacle_check',
      'nerves',
      'coordination',
      'attention',
      'vigilance_monotony',
    ],
    objectiveSummary:
      'Prioriza controlo de impulsividade e sinceridade (5 Fatores Armas/Polícia), decisão inibitória GO/NO-GO, estabilidade motora fina e atenção concentrada.',
  },
  {
    id: 'rail_drivers',
    label: 'Maquinistas Ferroviários (Dir. 2007/59/CE)',
    shortLabel: 'Ferrovia / Maquinista',
    targetGroup: 'Maquinistas de tração ferroviária e operadores de metro/elétrico',
    legalOrClinicalRef: 'Diretiva 2007/59/CE · ERA · SIFA & Sinalética ETCS',
    recommendedCohortId: 'eu_drivers_g2',
    recommendedTestIds: [
      'train_driver',
      'vigilance_monotony',
      'multitask',
      'attention',
      'b5ps_personality',
    ],
    objectiveSummary:
      'Combina perceção ferroviária (aspetos ETCS + vigilância Homem-Morto SIFA), resistência prolongada à monotonia, multi-tarefa e estabilidade.',
  },
  {
    id: 'firefighters_emerg',
    label: 'Bombeiros, Proteção Civil & Emergência',
    shortLabel: 'Bombeiros / Socorro',
    targetGroup: 'Recrutamento e reavaliação de bombeiros, INEM e proteção civil',
    legalOrClinicalRef: 'Normas Nacionais de Proteção Civil · Tolerância ao Stress',
    recommendedCohortId: 'eu_drivers_g2',
    recommendedTestIds: [
      'b5ps_personality',
      'destination_loc',
      'labyrinth',
      'cogbat_planning',
      'attention',
      'vigilance_monotony',
    ],
    objectiveSummary:
      'Avalia tolerância ao pânico e equipa (5 Fatores Emergência), orientação sob pressão, navegação em labirinto, planeamento em Torre e sobrecarga.',
  },
  {
    id: 'heavy_machinery',
    label: 'Máquinas Pesadas, Gruas & Indústria Crítica',
    shortLabel: 'Máquinas / Gruas',
    targetGroup: 'Operadores de gruas torre, empilhadores, minas e logística pesada',
    legalOrClinicalRef: 'Segurança no Trabalho UE · Coordenação & Antecipação de Carga',
    recommendedCohortId: 'eu_drivers_g2',
    recommendedTestIds: [
      'coordination',
      'balance',
      'nerves',
      'zba_anticipation',
      'obstacle_check',
      'work_cognitive',
      'vigilance_monotony',
    ],
    objectiveSummary:
      'Foco em precisão bimanual, equilíbrio barra-esfera, tremor fino, estimativa temporal de deslocação oculta e cumprimento de regras operacionais.',
  },
  {
    id: 'civil_service',
    label: 'Administração Pública & Seleção Laboral',
    shortLabel: 'Seleção Laboral / FP',
    targetGroup: 'Concursos públicos, quadros técnicos, administrativos e logística',
    legalOrClinicalRef: 'BEP / DGAEP · EPSO · Avaliação Cognitiva Ocupacional',
    recommendedCohortId: 'clinical_general',
    recommendedTestIds: [
      'work_cognitive',
      'cogbat_planning',
      'sequential_logic',
      'comparison_diff',
      'vigilance_monotony',
      'b5ps_personality',
    ],
    objectiveSummary:
      'Mede competência cognitiva operacional, planeamento executivo, raciocínio sequencial abstrato, inspeção de erros e perfil Big Five.',
  },
  {
    id: 'elite_sports',
    label: 'Desporto de Elite, Automobilismo & Árbitros',
    shortLabel: 'Desporto Elite',
    targetGroup: 'Atletas federados, pilotos motorsport, esports e arbitragem',
    legalOrClinicalRef: 'Alto Rendimento Visuo-Motor · Rastreio MOT & Muralha 60mm',
    recommendedCohortId: 'elite_sports',
    recommendedTestIds: [
      'f1_reflex',
      'mot_ufov',
      'zba_anticipation',
      'multitask',
      'b5ps_personality',
    ],
    objectiveSummary:
      'Avaliação ao milissegundo com 5× Pods Óticos 60mm (incluindo Go/No-Go Elite), rastreio dinâmico MOT, CVF periférico e tomada de decisão rápida.',
  },
  {
    id: 'addictions',
    label: 'Adições (Substâncias Lícitas/Ilícitas, Ecrãs & Compulsões)',
    shortLabel: 'Adições & Ecrãs',
    targetGroup: 'Álcool, tabaco, medicamentos, drogas ilícitas, ecrãs, redes, jogos, compras e jogo',
    legalOrClinicalRef: 'Metrologia Clínica DSM-5 / CID-11 · Seguimento Baseline → Alta',
    recommendedCohortId: 'addiction_recovery',
    recommendedTestIds: [
      'clinical_stroop_sst',
      'digital_compulsion',
      'addiction_risk_igt',
      'nerves',
      'cogbat_planning',
      'vigilance_monotony',
      'b5ps_personality',
    ],
    objectiveSummary:
      'Quantifica viés de craving (11 perfis), SSRT adaptativo, sequestro por notificações, reversão de hábito, desconto temporal k, conjuntos de risco e tremor motor.',
  },
  {
    id: 'neuro_rehab',
    label: 'Neuropsicologia Clínica (Pós-AVC, Traumatismo & Burnout)',
    shortLabel: 'Neuro-Reabilitação',
    targetGroup: 'Rastreio neuropsicológico de atenção, memória visual, planeamento e tremor',
    legalOrClinicalRef: 'Auditoria Metrológica (Z-Score, CV%, SEM & Delta Longitudinal)',
    recommendedCohortId: 'clinical_general',
    recommendedTestIds: [
      'memory',
      'comparison_diff',
      'labyrinth',
      'cogbat_planning',
      'vigilance_monotony',
      'nerves',
      'mot_ufov',
    ],
    objectiveSummary:
      'Audita memória visual, velocidade de processamento, planeamento executivo, estabilidade motora fina e recuperação longitudinal sessão a sessão.',
  },
  {
    id: 'youth_vocational',
    label: 'Jovens, Pré-Universitários & Orientação Vocacional',
    shortLabel: 'Jovens & Vocacional',
    targetGroup: 'Estudantes do secundário, pré-universitários e transição de carreira',
    legalOrClinicalRef: 'Modelo Vocacional 6 Eixos + Aptidão Analítica + 5 Fatores Jovens',
    recommendedCohortId: 'youth_pre_uni',
    recommendedTestIds: [
      'vocational_aptitude',
      'b5ps_personality',
      'cogbat_planning',
      'sequential_logic',
      'memory',
    ],
    objectiveSummary:
      'Combina inventário vocacional de 6 eixos (perfil Top 3), raciocínio numérico/verbal/espacial, perfil 5 Fatores Pré-Univ e funções executivas.',
  },
];

export const OBJECTIVE_PROFILES_MAP: Record<ObjectiveId, ObjectiveProfile> = Object.fromEntries(
  OBJECTIVE_PROFILES.map((p) => [p.id, p])
) as Record<ObjectiveId, ObjectiveProfile>;

export function filterAndOrderByObjective<T extends { id: TestId }>(
  modules: T[],
  objectiveId: ObjectiveId
): T[] {
  if (objectiveId === 'all') return modules;
  const spec = OBJECTIVE_PROFILES_MAP[objectiveId];
  if (!spec || spec.recommendedTestIds.length === 0) return modules;
  const orderMap = new Map<TestId, number>(
    spec.recommendedTestIds.map((id, index) => [id, index])
  );
  return modules
    .filter((m) => orderMap.has(m.id))
    .sort((a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999));
}

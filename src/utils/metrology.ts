import type { DiagnosticSessionRecord, TestId } from './diagnostics';

export type MetrologyCohortId =
  | 'clinical_general'
  | 'addiction_recovery'
  | 'youth_pre_uni'
  | 'elite_sports'
  | 'eu_drivers_g2'
  | 'senior_65_plus'
  | 'aviation_critical';

export interface MetrologyCohortSpec {
  id: MetrologyCohortId;
  label: string;
  shortLabel: string;
  clinicalFocus: string;
  normRtMeanMs: number;
  normRtSdMs: number;
  normAccuracyMeanPct: number;
  normAccuracySdPct: number;
  maxAcceptableCvPct: number;
}

export const METROLOGY_COHORTS: Record<MetrologyCohortId, MetrologyCohortSpec> = {
  clinical_general: {
    id: 'clinical_general',
    label: 'Psicologia Clínica Geral (Adultos 18–65 anos)',
    shortLabel: 'Clínica Geral',
    clinicalFocus: 'Auditoria de funções executivas, variabilidade atencional (CV%) e despiste neuropsicológico.',
    normRtMeanMs: 470,
    normRtSdMs: 90,
    normAccuracyMeanPct: 86,
    normAccuracySdPct: 9,
    maxAcceptableCvPct: 26,
  },
  addiction_recovery: {
    id: 'addiction_recovery',
    label: 'Adições (Substâncias Lícitas/Ilícitas, Ecrãs, Redes & Compulsões)',
    shortLabel: 'Adições / Clínico',
    clinicalFocus: 'Inibição pré-frontal (SSRT), craving (11 perfis lícitos/ilícitos/ecrãs), sequestro digital, reversão de hábito e seguimento longitudinal.',
    normRtMeanMs: 510,
    normRtSdMs: 110,
    normAccuracyMeanPct: 82,
    normAccuracySdPct: 11,
    maxAcceptableCvPct: 30,
  },
  youth_pre_uni: {
    id: 'youth_pre_uni',
    label: 'Jovens, Pré-Universitários & Potencial Profissional',
    shortLabel: 'Jovens / Carreira',
    clinicalFocus: 'Aptidão multifatorial (6 Eixos Vocacionais + Numérico/Verbal/Espacial), Torre Executiva e flexibilidade cognitiva.',
    normRtMeanMs: 410,
    normRtSdMs: 75,
    normAccuracyMeanPct: 88,
    normAccuracySdPct: 8,
    maxAcceptableCvPct: 24,
  },
  elite_sports: {
    id: 'elite_sports',
    label: 'Desportistas & Alta Competição (Elite)',
    shortLabel: 'Desporto Elite',
    clinicalFocus: 'Velocidade visuo-motora (Pods 60mm), rastreio múltiplo MOT, campo visual funcional (CVF) e precisão sob carga.',
    normRtMeanMs: 325,
    normRtSdMs: 55,
    normAccuracyMeanPct: 93,
    normAccuracySdPct: 5,
    maxAcceptableCvPct: 18,
  },
  eu_drivers_g2: {
    id: 'eu_drivers_g2',
    label: 'Condutores Grupo 2, Ferrovia & Segurança UE',
    shortLabel: 'Condutores / UE',
    clinicalFocus: 'Conformidade normativa (Diretiva 2006/126/CE & 2007/59/CE), resistência à monotonia e tomada de decisão.',
    normRtMeanMs: 440,
    normRtSdMs: 80,
    normAccuracyMeanPct: 87,
    normAccuracySdPct: 8,
    maxAcceptableCvPct: 24,
  },
  senior_65_plus: {
    id: 'senior_65_plus',
    label: 'Saúde Sénior & Renovação de Carta (+65 anos)',
    shortLabel: 'Sénior +65',
    clinicalFocus: 'Avaliação justa à idade sénior: rastreio de campo visual funcional (CVF), antecipação temporal, estabilidade motora e despiste cognitivo precoce.',
    normRtMeanMs: 560,
    normRtSdMs: 115,
    normAccuracyMeanPct: 81,
    normAccuracySdPct: 10,
    maxAcceptableCvPct: 28,
  },
  aviation_critical: {
    id: 'aviation_critical',
    label: 'Aviação, Pilotos de Drones (EASA) & Operações Críticas',
    shortLabel: 'Aviação / EASA',
    clinicalFocus: 'Controlo multi-tarefa contínuo, orientação espacial, planeamento executivo (Torre 3 Hastes) e consistência atencional rigorosa (CV% ≤ 20%).',
    normRtMeanMs: 375,
    normRtSdMs: 65,
    normAccuracyMeanPct: 92,
    normAccuracySdPct: 6,
    maxAcceptableCvPct: 20,
  },
};

export interface SampleMetrologyStats {
  n: number;
  meanMs: number;
  medianMs: number;
  sdMs: number;
  cvPct: number;
  semMs: number;
  iqrMs: number;
  minMs: number;
  maxMs: number;
}

export function computeSampleMetrology(samplesMs: number[]): SampleMetrologyStats | null {
  const clean = samplesMs.filter((x) => Number.isFinite(x) && x > 0);
  if (clean.length === 0) return null;
  const sorted = [...clean].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = sorted.reduce((acc, v) => acc + v, 0) / n;
  const mid = Math.floor(n / 2);
  const median = n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const variance = sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / n;
  const sd = Math.sqrt(variance);
  const cvPct = mean > 0 ? (sd / mean) * 100 : 0;
  const semMs = sd / Math.sqrt(n);
  const q1 = sorted[Math.floor((n - 1) * 0.25)];
  const q3 = sorted[Math.floor((n - 1) * 0.75)];

  return {
    n,
    meanMs: Number(mean.toFixed(1)),
    medianMs: Number(median.toFixed(1)),
    sdMs: Number(sd.toFixed(1)),
    cvPct: Number(cvPct.toFixed(1)),
    semMs: Number(semMs.toFixed(1)),
    iqrMs: Number((q3 - q1).toFixed(1)),
    minMs: sorted[0],
    maxMs: sorted[n - 1],
  };
}

// Standard Normal CDF approximation (Abramowitz & Stegun 7.1.26)
export function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
      Math.exp(-x * x);
  return 0.5 * (1 + sign * y);
}

export type MetrologyBand =
  | 'Superior (PR ≥ 85)'
  | 'Normativo (PR 25–84)'
  | 'Limítrofe (PR 10–24)'
  | 'Défice Significativo (PR < 10)';

export interface SessionMetrologyEvaluation {
  zScore: number;
  percentileRank: number;
  band: MetrologyBand;
  sampleStats: SampleMetrologyStats | null;
  stabilityFlag: 'Estável' | 'Dispersão Moderada' | 'Instabilidade Elevada (CV%)';
}

export function computeSessionMetrology(
  record: DiagnosticSessionRecord,
  cohortId: MetrologyCohortId
): SessionMetrologyEvaluation {
  const cohort = METROLOGY_COHORTS[cohortId];
  const sampleStats = record.rawSamplesMs ? computeSampleMetrology(record.rawSamplesMs) : null;

  // Higher accuracy = positive Z; Lower RT = positive Z
  const zAcc = (record.accuracyPct - cohort.normAccuracyMeanPct) / cohort.normAccuracySdPct;
  const hasRt = record.meanReactionMs !== null && record.meanReactionMs > 0;
  const zRt = hasRt
    ? (cohort.normRtMeanMs - record.meanReactionMs!) / cohort.normRtSdMs
    : zAcc;

  // Penalize excessive intra-individual CV% when available
  const cvPenalty =
    sampleStats && sampleStats.cvPct > cohort.maxAcceptableCvPct
      ? Math.min(1.0, (sampleStats.cvPct - cohort.maxAcceptableCvPct) / 20)
      : 0;

  const combinedZ = Number(((hasRt ? zAcc * 0.55 + zRt * 0.45 : zAcc) - cvPenalty).toFixed(2));
  const clampedZ = Math.max(-3.0, Math.min(3.0, combinedZ));
  const percentileRank = Math.max(1, Math.min(99, Math.round(normalCdf(clampedZ) * 100)));

  let band: MetrologyBand = 'Normativo (PR 25–84)';
  if (percentileRank >= 85) band = 'Superior (PR ≥ 85)';
  else if (percentileRank < 10) band = 'Défice Significativo (PR < 10)';
  else if (percentileRank < 25) band = 'Limítrofe (PR 10–24)';

  let stabilityFlag: SessionMetrologyEvaluation['stabilityFlag'] = 'Estável';
  if (sampleStats) {
    if (sampleStats.cvPct > cohort.maxAcceptableCvPct + 6) {
      stabilityFlag = 'Instabilidade Elevada (CV%)';
    } else if (sampleStats.cvPct > cohort.maxAcceptableCvPct) {
      stabilityFlag = 'Dispersão Moderada';
    }
  }

  return {
    zScore: combinedZ,
    percentileRank,
    band,
    sampleStats,
    stabilityFlag,
  };
}

export type AuditDomainKey =
  | 'psychomotor_reflex'
  | 'inhibition_craving'
  | 'attention_perception'
  | 'executive_risk'
  | 'vocational_personality';

export const TEST_TO_AUDIT_DOMAIN: Record<TestId, AuditDomainKey> = {
  coordination: 'psychomotor_reflex',
  f1_reflex: 'psychomotor_reflex',
  nerves: 'psychomotor_reflex',
  balance: 'psychomotor_reflex',
  decision: 'inhibition_craving',
  obstacle_check: 'inhibition_craving',
  clinical_stroop_sst: 'inhibition_craving',
  digital_compulsion: 'inhibition_craving',
  attention: 'attention_perception',
  multitask: 'attention_perception',
  comparison_diff: 'attention_perception',
  zba_anticipation: 'attention_perception',
  train_driver: 'attention_perception',
  poker_dice: 'attention_perception',
  vigilance_monotony: 'attention_perception',
  mot_ufov: 'attention_perception',
  memory: 'executive_risk',
  destination_loc: 'executive_risk',
  sequential_logic: 'executive_risk',
  labyrinth: 'executive_risk',
  work_cognitive: 'executive_risk',
  cogbat_planning: 'executive_risk',
  addiction_risk_igt: 'executive_risk',
  b5ps_personality: 'vocational_personality',
  vocational_aptitude: 'vocational_personality',
};

export interface DomainAuditMetric {
  key: AuditDomainKey;
  label: string;
  sessionsCount: number;
  meanAccuracyPct: number | null;
  meanPercentile: number | null;
  longitudinalDeltaPct: number | null; // latest - earliest when >= 2 sessions in domain
}

export interface ClinicalMetrologyAudit {
  cohort: MetrologyCohortSpec;
  totalSessions: number;
  globalPotentialIndex: number | null;
  meanCvPct: number | null;
  domains: DomainAuditMetric[];
  clinicalFlags: string[];
}

const DOMAIN_LABELS: Record<AuditDomainKey, string> = {
  psychomotor_reflex: 'Psicomotricidade & Reflexos',
  inhibition_craving: 'Inibição, Conflito Cromático & SSRT',
  attention_perception: 'Atenção, Vigilância & MOT/CVF',
  executive_risk: 'Risco Probabilístico, Memória & Torre',
  vocational_personality: 'Personalidade 5 Fatores & Vocacional',
};

export function buildClinicalMetrologyAudit(
  sessions: DiagnosticSessionRecord[],
  cohortId: MetrologyCohortId
): ClinicalMetrologyAudit {
  const cohort = METROLOGY_COHORTS[cohortId];
  const domainKeys: AuditDomainKey[] = [
    'psychomotor_reflex',
    'inhibition_craving',
    'attention_perception',
    'executive_risk',
    'vocational_personality',
  ];

  const evalsByDomain: Record<
    AuditDomainKey,
    Array<{ record: DiagnosticSessionRecord; evalRes: SessionMetrologyEvaluation }>
  > = {
    psychomotor_reflex: [],
    inhibition_craving: [],
    attention_perception: [],
    executive_risk: [],
    vocational_personality: [],
  };

  const allCvs: number[] = [];
  const allPrs: number[] = [];

  // Sessions are stored newest-first in App.tsx; sort chronologically for longitudinal delta
  const chronological = [...sessions].sort(
    (a, b) => new Date(a.timestampIso).getTime() - new Date(b.timestampIso).getTime()
  );

  for (const s of chronological) {
    const dom = TEST_TO_AUDIT_DOMAIN[s.testId] ?? 'executive_risk';
    const ev = computeSessionMetrology(s, cohortId);
    evalsByDomain[dom].push({ record: s, evalRes: ev });
    allPrs.push(ev.percentileRank);
    if (ev.sampleStats) allCvs.push(ev.sampleStats.cvPct);
  }

  const domains: DomainAuditMetric[] = domainKeys.map((key) => {
    const list = evalsByDomain[key];
    if (list.length === 0) {
      return {
        key,
        label: DOMAIN_LABELS[key],
        sessionsCount: 0,
        meanAccuracyPct: null,
        meanPercentile: null,
        longitudinalDeltaPct: null,
      };
    }
    const meanAcc = Number(
      (list.reduce((a, b) => a + b.record.accuracyPct, 0) / list.length).toFixed(1)
    );
    const meanPr = Math.round(
      list.reduce((a, b) => a + b.evalRes.percentileRank, 0) / list.length
    );
    const longitudinalDeltaPct =
      list.length >= 2
        ? Number(
            (list[list.length - 1].record.accuracyPct - list[0].record.accuracyPct).toFixed(1)
          )
        : null;

    return {
      key,
      label: DOMAIN_LABELS[key],
      sessionsCount: list.length,
      meanAccuracyPct: meanAcc,
      meanPercentile: meanPr,
      longitudinalDeltaPct,
    };
  });

  const globalPotentialIndex =
    allPrs.length > 0
      ? Math.round(allPrs.reduce((a, b) => a + b, 0) / allPrs.length)
      : null;

  const meanCvPct =
    allCvs.length > 0
      ? Number((allCvs.reduce((a, b) => a + b, 0) / allCvs.length).toFixed(1))
      : null;

  const clinicalFlags: string[] = [];
  if (meanCvPct !== null && meanCvPct > cohort.maxAcceptableCvPct) {
    clinicalFlags.push(
      `Variabilidade atencional elevada (CV médio ${meanCvPct}% > limiar ${cohort.maxAcceptableCvPct}% para ${cohort.shortLabel}) — indicador sensível de fadiga, défice atencional ou estado pós-consumo.`
    );
  }
  const inh = domains.find((d) => d.key === 'inhibition_craving');
  if (inh && inh.meanPercentile !== null && inh.meanPercentile < 25) {
    clinicalFlags.push(
      `Controlo Inibitório / Impulsividade abaixo do P25 (PR ${inh.meanPercentile}) — recomenda avaliação aprofundada de recaída ou desinibição pré-frontal.`
    );
  }
  const exec = domains.find((d) => d.key === 'executive_risk');
  if (exec && exec.meanPercentile !== null && exec.meanPercentile < 25) {
    clinicalFlags.push(
      `Tomada de Risco / Funções Executivas em zona limítrofe/défice (PR ${exec.meanPercentile}) — monitorizar risco probabilístico e planeamento em Torre.`
    );
  }

  return {
    cohort,
    totalSessions: sessions.length,
    globalPotentialIndex,
    meanCvPct,
    domains,
    clinicalFlags,
  };
}

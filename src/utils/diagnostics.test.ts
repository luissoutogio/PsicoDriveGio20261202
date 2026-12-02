import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRY_PROFILES } from '../data/euCompliance';
import {
  BTN_VERMELHO,
  buildNervesWirePath,
  CANVAS_WIDTH,
  categorizeRoadSign,
  computeBalanceEfficiencyPct,
  computeCoordinationPrecision,
  computeNervesStabilityPct,
  computeReactionStats,
  computeTrackCenterX,
  DESK_22MM_ALL_COLORS,
  evaluateDecisionTrial,
  evaluateLegalCompliance,
  F1_POD_COUNT,
  F1_WALL_NODES,
  formatResultsAsCSV,
  formatResultsAsJSON,
  generateDecisionDeck,
  isBallInBalanceZone,
  isVehicleOffTrack,
  minDistanceToNervesWire,
  pickNextF1NodeIndex,
  stepBalanceBall,
  stepVehiclePosition,
  type DiagnosticSessionRecord,
} from './diagnostics';

test('coordination track oscillation and movement follow PsicoDrive v2.0 exact math', () => {
  assert.equal(computeTrackCenterX(0, 1024), 512);
  const peakApprox = computeTrackCenterX(Math.PI / (2 * 1.6), 1024);
  assert.ok(Math.abs(peakApprox - (512 + 240)) < 0.01);

  assert.equal(stepVehiclePosition(512, 0.2, CANVAS_WIDTH), 512);
  assert.equal(stepVehiclePosition(512, 0.75, CANVAS_WIDTH), 520);
  assert.equal(stepVehiclePosition(512, -0.9, CANVAS_WIDTH), 504);

  assert.equal(isVehicleOffTrack(571, 512), false);
  assert.equal(isVehicleOffTrack(572, 512), true);
  assert.equal(isVehicleOffTrack(452, 512), true);

  assert.equal(computeCoordinationPrecision(100, 15), 85);
  assert.equal(computeCoordinationPrecision(0, 0), 100);
});

test('road sign categorization follows exact filename keywords for GO vs NO-GO', () => {
  assert.equal(categorizeRoadSign('sinal_stop.png'), 'GO');
  assert.equal(categorizeRoadSign('Proibicao_ultrapassar.png'), 'GO');
  assert.equal(categorizeRoadSign('triangulo_PERIGO.png'), 'GO');
  assert.equal(categorizeRoadSign('semaforo_vermelho.png'), 'GO');
  assert.equal(categorizeRoadSign('passadeira_peoes.png'), 'NO-GO');
  assert.equal(categorizeRoadSign('parque_estacionamento.png'), 'NO-GO');
});

test('decision deck maintains 70% GO / 30% NO-GO split and strict evaluation', () => {
  const deck = generateDecisionDeck(10);
  assert.equal(deck.length, 10);
  const goTotal = deck.filter((s) => s.category === 'GO').length;
  assert.equal(goTotal, 7);

  assert.deepEqual(evaluateDecisionTrial('GO', BTN_VERMELHO, 412), {
    correct: true,
    errorType: 'none',
    reactionMs: 412,
  });
  assert.deepEqual(evaluateDecisionTrial('GO', null, null), {
    correct: false,
    errorType: 'omission',
    reactionMs: null,
  });
  assert.deepEqual(evaluateDecisionTrial('GO', 0, 380), {
    correct: false,
    errorType: 'wrong_button',
    reactionMs: 380,
  });
  assert.deepEqual(evaluateDecisionTrial('NO-GO', null, null), {
    correct: true,
    errorType: 'none',
    reactionMs: null,
  });
  assert.deepEqual(evaluateDecisionTrial('NO-GO', BTN_VERMELHO, 310), {
    correct: false,
    errorType: 'commission',
    reactionMs: 310,
  });
});

test('60mm Dome optical pod wall supports 5 pods + 2 wireless pedals and 10 desk 22mm colors exist', () => {
  assert.equal(F1_POD_COUNT, 5);
  assert.equal(F1_WALL_NODES.length, 7);
  assert.equal(DESK_22MM_ALL_COLORS.length, 10);

  for (let i = 0; i < 30; i++) {
    const next = pickNextF1NodeIndex(2, false);
    assert.notEqual(next, 2);
    assert.ok(next >= 0 && next < F1_POD_COUNT);
  }
  const withPedals = pickNextF1NodeIndex(5, true, () => 0.99);
  assert.ok(withPedals >= 0 && withPedals < F1_WALL_NODES.length && withPedals !== 5);

  const stats = computeReactionStats([280, 320, 400]);
  assert.equal(stats.meanMs, 333);
  assert.equal(stats.fastestMs, 280);
  assert.equal(stats.slowestMs, 400);
});

test('Nerves Loop wire path distance and stability percentage work cleanly', () => {
  const wire = buildNervesWirePath(800, 400);
  assert.ok(wire.length > 50);
  const onWireDist = minDistanceToNervesWire(wire[20], wire);
  assert.ok(onWireDist < 0.01);
  const farDist = minDistanceToNervesWire({ x: wire[20].x, y: wire[20].y + 80 }, wire);
  assert.ok(farDist > 15);
  assert.equal(computeNervesStabilityPct(10000, 1000, 2), 85);
});

test('Balance Bar ball physics and efficiency match video telemetry', () => {
  const s0 = { posNorm: 0, velNorm: 0 };
  const sRight = stepBalanceBall(s0, 0.25, 0.05);
  assert.ok(sRight.posNorm > 0);
  assert.equal(isBallInBalanceZone(0.2), true);
  assert.equal(isBallInBalanceZone(0.8), false);
  assert.equal(computeBalanceEfficiencyPct(48.0, 31.4), 65.4);
});

test('EU compliance evaluator checks Group 1 and Group 2 thresholds per country', () => {
  const sample: DiagnosticSessionRecord = {
    id: 'sess-de-1',
    timestampIso: '2026-11-20T12:00:00.000Z',
    testId: 'attention',
    testName: 'Atenção',
    primaryMetricLabel: 'Tempo Médio',
    primaryMetricValue: '550 ms',
    secondaryMetricLabel: 'Acertos',
    secondaryMetricValue: '9/10',
    accuracyPct: 90,
    meanReactionMs: 550,
    errors: 1,
    trialsCompleted: 10,
    inputSource: 'Mesa ESP32-C3',
  };
  // Germany G1 max is 600ms (pass), G2 max is 490ms (fail)
  assert.equal(evaluateLegalCompliance(sample, COUNTRY_PROFILES.DE, 'G1').compliant, true);
  assert.equal(evaluateLegalCompliance(sample, COUNTRY_PROFILES.DE, 'G2').compliant, false);
  assert.equal(COUNTRY_PROFILES.PL.warningBg, 'yellow');
  assert.equal(COUNTRY_PROFILES.PT.warningBg, 'white');
});

test('CSV and JSON session exporters format records safely', () => {
  const sample: DiagnosticSessionRecord[] = [
    {
      id: 'sess-1',
      timestampIso: '2026-11-20T12:00:00.000Z',
      testId: 'f1_reflex',
      testName: 'Muralha de Reflexos (60mm)',
      primaryMetricLabel: 'Tempo Médio',
      primaryMetricValue: '312 ms',
      secondaryMetricLabel: 'Alvos',
      secondaryMetricValue: '19/20',
      accuracyPct: 95,
      meanReactionMs: 312,
      errors: 1,
      trialsCompleted: 20,
      inputSource: 'Teclado / Simulador',
    },
  ];
  const csv = formatResultsAsCSV(sample);
  assert.ok(csv.includes('timestamp_iso'));
  assert.ok(csv.includes('Muralha de Reflexos (60mm)'));
  const parsed = JSON.parse(formatResultsAsJSON(sample));
  assert.equal(parsed.totalSessions, 1);
  assert.equal(parsed.sessions[0].meanReactionMs, 312);
});

import {
  applyCogbatTowerMove,
  COGBAT_TOWER_PUZZLES,
  computeB5psScores,
  computeCogbatMinMoves,
  computeMazeShortestPath,
  computeZbaArrivalTimeMs,
  evaluateObstacleCheckTrial,
  evaluateZbaTrial,
  isCogbatGoalReached,
  LABYRINTH_LEVELS,
} from './extendedTestsLogic';

test('Time movement anticipation math and error tolerances', () => {
  const arrivalMs = computeZbaArrivalTimeMs(300, 300, 200);
  assert.equal(arrivalMs, 3000);
  const exact = evaluateZbaTrial(3000, 2940);
  assert.equal(exact.signedErrorMs, -60);
  assert.equal(exact.absErrorMs, 60);
  assert.equal(exact.verdict, 'exato');
  assert.ok(exact.accuracyPct > 94);
});

test('Obstacle clearance check enforces inspecting all origins before proceeding', () => {
  const blind = evaluateObstacleCheckTrial(['left', 'front', 'right'], ['left'], false, 'proceed');
  assert.equal(blind.correct, false);
  assert.equal(blind.blindProceed, true);

  const safeProceed = evaluateObstacleCheckTrial(['left', 'front', 'right'], ['left', 'front', 'right'], false, 'proceed');
  assert.equal(safeProceed.correct, true);

  const goodBrake = evaluateObstacleCheckTrial(['left', 'front', 'right'], ['left', 'right'], true, 'brake');
  assert.equal(goodBrake.correct, true);
});

test('Occupational 5-Factor personality scoring computes reverse scoring and safety composite', () => {
  const idealResponses: Record<number, number> = {
    1: 5, 2: 5, 3: 5, 4: 5, 5: 5,
    6: 1, 7: 1, 8: 1, 9: 1, 10: 1,
    11: 5, 12: 5, 13: 5, 14: 5, 15: 5,
  };
  const res = computeB5psScores(idealResponses);
  assert.equal(res.factors.conscientiousness, 100);
  assert.equal(res.factors.emotional_stability, 100);
  assert.equal(res.compositeSafetyPct, 100);
});

test('Executive 3-Peg Tower enforces peg capacities and every puzzle optimalMoves is exact', () => {
  const p1 = COGBAT_TOWER_PUZZLES[0];
  const m1 = applyCogbatTowerMove(p1.initialPegs, 0, 2, p1.capacities);
  assert.equal(m1.valid, true);
  const bad = applyCogbatTowerMove(m1.nextPegs, 1, 2, p1.capacities);
  assert.equal(bad.valid, false);
  assert.equal(isCogbatGoalReached(p1.goalPegs, p1.goalPegs), true);

  for (const puzzle of COGBAT_TOWER_PUZZLES) {
    const exactMin = computeCogbatMinMoves(puzzle);
    assert.equal(exactMin, puzzle.optimalMoves, `Puzzle ${puzzle.id} optimalMoves mismatch`);
  }
});

test('Labyrinth mazes are solvable via BFS shortest path', () => {
  for (const level of LABYRINTH_LEVELS) {
    const shortest = computeMazeShortestPath(level.grid, level.start, level.exit);
    assert.ok(shortest > 8, `Maze ${level.id} should be solvable`);
  }
});

import {
  CHOUMA_BINARY_ROUNDS,
  computeDualZbaIntersectionMs,
  computeSectorPersonalityScores,
  DUAL_ZBA_TRIALS,
  evaluateConcentrationIndex,
  evaluateMonotonyVigilance,
  generateCscConcentratedGrid,
  GEOMETRIC_MOSAIC_PAIRS,
  POKER_DICE_ROUNDS,
} from './extendedTestsLogic';

test('Weapons/Police and Firefighter personality scoring flags impulsivity and computes safety composite', () => {
  const safeWeapons = computeSectorPersonalityScores('weapons_security', {
    101: 5, 102: 5, 103: 1, 104: 1, 105: 1, 106: 5, 107: 4, 108: 5, 109: 4, 110: 5,
  });
  assert.ok(safeWeapons.compositeSafetyPct >= 85);
  assert.equal(safeWeapons.validitySincerityPct, 92);

  const highRisk = computeSectorPersonalityScores('weapons_security', {
    101: 1, 102: 1, 103: 5, 104: 5, 105: 5, 106: 1, 107: 1, 108: 1, 109: 1, 110: 1,
  });
  assert.ok(highRisk.compositeSafetyPct < 30);
});

test('Dual crossing anticipation physics and CSC / Monotony vigilance calculators work cleanly', () => {
  assert.equal(computeDualZbaIntersectionMs(DUAL_ZBA_TRIALS[0]), 2000);
  const grid = generateCscConcentratedGrid(30, () => 0.1);
  assert.equal(grid.length, 30);
  assert.equal(grid.every((c) => c.isTarget), true);

  const csc = evaluateConcentrationIndex(15, 14, 1);
  assert.equal(csc.omissions, 1);
  assert.ok(csc.concentrationIndexPct > 85);

  const vig = evaluateMonotonyVigilance(5, 5, 3, 5, 0);
  assert.equal(vig.overallPct, 80);
  assert.equal(vig.fatigueDropPct, 40);

  assert.equal(POKER_DICE_ROUNDS.length, 6);
  for (const r of POKER_DICE_ROUNDS) {
    assert.ok(r.correctIndex >= 0 && r.correctIndex < r.options.length);
    for (const face of [...r.dice, ...r.options]) {
      assert.ok(['1', '2', '3', '4', '5', '6'].includes(face.rank));
      assert.ok(['triangle', 'circle', 'square', 'diamond'].includes(face.suit));
    }
  }
});

import {
  ADDICTION_CUE_DOMAIN_SPECS,
  computeDigitalHijackMetrics,
  computeIgtMetrics,
  computeRiasecProfile,
  computeSsrtMetrics,
  computeStroopClinicalMetrics,
  createMotArenaBalls,
  DELAY_DISCOUNT_ITEMS,
  evaluateDelayDiscounting,
  evaluateMotRecall,
  evaluateReversalLearning,
  generateClinicalStroopDeck,
  generateDigitalHijackDeck,
  stepMotBalls,
} from './clinicalTestsLogic';
import {
  buildClinicalMetrologyAudit,
  computeSampleMetrology,
  computeSessionMetrology,
  METROLOGY_COHORTS,
} from './metrology';
import {
  filterAndOrderByObjective,
  OBJECTIVE_PROFILES,
} from '../data/objectives';

test('Metrology calculates CV%, SEM, Z-Score, Percentile Rank and Longitudinal Delta', () => {
  const stats = computeSampleMetrology([300, 320, 340, 360]);
  assert.ok(stats !== null);
  assert.equal(stats!.meanMs, 330);
  assert.equal(stats!.medianMs, 330);
  assert.ok(stats!.cvPct > 5 && stats!.cvPct < 8);
  assert.ok(stats!.semMs > 10 && stats!.semMs < 13);

  const s1: DiagnosticSessionRecord = {
    id: 'm1',
    timestampIso: '2026-12-01T10:00:00.000Z',
    testId: 'clinical_stroop_sst',
    testName: 'Conflito Cor-Palavra',
    primaryMetricLabel: 'Interferência',
    primaryMetricValue: '45 ms',
    secondaryMetricLabel: 'Erros',
    secondaryMetricValue: '4 err',
    accuracyPct: 68,
    meanReactionMs: 650,
    errors: 4,
    trialsCompleted: 16,
    inputSource: 'Teclado',
    rawSamplesMs: [300, 1100, 320, 1080],
  };
  const s2: DiagnosticSessionRecord = {
    ...s1,
    id: 'm2',
    timestampIso: '2026-12-10T10:00:00.000Z',
    accuracyPct: 92,
    meanReactionMs: 420,
    rawSamplesMs: [400, 420, 430, 410],
  };

  const ev1 = computeSessionMetrology(s1, 'addiction_recovery');
  const ev2 = computeSessionMetrology(s2, 'addiction_recovery');
  assert.ok(ev2.percentileRank > ev1.percentileRank);
  assert.equal(ev1.stabilityFlag, 'Instabilidade Elevada (CV%)');
  assert.equal(ev2.stabilityFlag, 'Estável');

  const audit = buildClinicalMetrologyAudit([s2, s1], 'addiction_recovery');
  const inhDom = audit.domains.find((d) => d.key === 'inhibition_craving')!;
  assert.equal(inhDom.longitudinalDeltaPct, 24);
});

test('Addiction probabilistic decision sets, Delay Discounting, Color-Word Craving Bias and SSRT evaluate accurately', () => {
  const safeIgt = computeIgtMetrics(['C', 'C', 'D', 'D', 'C', 'D', 'C', 'D']);
  assert.equal(safeIgt.netScore, 8);
  assert.equal(safeIgt.advantageousPct, 100);

  const riskyIgt = computeIgtMetrics(['A', 'B', 'A', 'B', 'A', 'B']);
  assert.equal(riskyIgt.netScore, -6);

  const dd = evaluateDelayDiscounting([
    { item: DELAY_DISCOUNT_ITEMS[0], pickedDelayed: false },
    { item: DELAY_DISCOUNT_ITEMS[1], pickedDelayed: false },
    { item: DELAY_DISCOUNT_ITEMS[2], pickedDelayed: true },
    { item: DELAY_DISCOUNT_ITEMS[3], pickedDelayed: true },
  ]);
  assert.equal(dd.selfControlPct, 50);
  assert.ok(dd.estimatedHyperbolicK > 0);

  const stroop = computeStroopClinicalMetrics([
    { kind: 'congruent', correct: true, rtMs: 420 },
    { kind: 'incongruent', correct: true, rtMs: 560 },
    { kind: 'neutral', correct: true, rtMs: 440 },
    { kind: 'cue', correct: true, rtMs: 590 },
  ]);
  assert.equal(stroop.interferenceMs, 140);
  assert.equal(stroop.cravingBiasMs, 150);

  const ssrt = computeSsrtMetrics([520, 540], [
    { inhibited: true, ssdMs: 200 },
    { inhibited: false, ssdMs: 250 },
  ]);
  assert.equal(ssrt.meanGoRtMs, 530);
  assert.equal(ssrt.meanSsdMs, 225);
  assert.equal(ssrt.ssrtMs, 305);
});

test('Vocational 6-axis profile and MOT multi-object tracking physics work cleanly', () => {
  const riasec = computeRiasecProfile({
    1: 4, 2: 4, // R
    3: 5, 4: 5, // I
    5: 2, 6: 2, // A
    7: 3, 8: 3, // S
    9: 5, 10: 4, // E
    11: 1, 12: 1, // C
  });
  assert.equal(riasec.topDimension, 'I');
  assert.equal(riasec.hollandCode, 'I-E-R');

  const balls = createMotArenaBalls(8, 3, 640, 340, 120);
  const moved = stepMotBalls(balls, 0.04, 640, 340, 20);
  assert.equal(moved.length, 8);
  const evalMot = evaluateMotRecall(balls, [0, 1, 2]);
  assert.equal(evalMot.hits, 3);
  assert.equal(evalMot.accuracyPct, 100);
});

test('All 11 addiction cue domains, digital notification hijack bias, and reversal perseveration evaluate accurately', () => {
  assert.equal(ADDICTION_CUE_DOMAIN_SPECS.length, 11);
  for (const spec of ADDICTION_CUE_DOMAIN_SPECS) {
    const deck = generateClinicalStroopDeck(spec.id, 16);
    assert.equal(deck.length, 16);
  }

  const hijabDeck = generateDigitalHijackDeck('screens_social', 16);
  assert.equal(hijabDeck.length, 16);

  const hijackMetrics = computeDigitalHijackMetrics([
    { hasBait: false, clickedBait: false, correctTarget: true, rtMs: 420 },
    { hasBait: false, clickedBait: false, correctTarget: true, rtMs: 440 },
    { hasBait: true, clickedBait: false, correctTarget: true, rtMs: 590 },
    { hasBait: true, clickedBait: true, correctTarget: false, rtMs: 310 },
  ]);
  assert.equal(hijackMetrics.cleanMeanRtMs, 430);
  assert.equal(hijackMetrics.hijackBiasMs, 160);
  assert.equal(hijackMetrics.baitClicks, 1);

  const revOutcomes = Array.from({ length: 16 }, (_, idx) => ({
    trialIndex: idx,
    pickedOptimal: idx < 8 ? true : idx >= 14, // 6 perseverative errors after reversal at 8
    rtMs: 480,
  }));
  const revEval = evaluateReversalLearning(revOutcomes, 8);
  assert.equal(revEval.acquisitionPct, 100);
  assert.equal(revEval.perseverativeErrors, 6);
  assert.ok(revEval.clinicalSummary.includes('Perseveração Compulsiva Elevada'));
});

test('Objective profiles include senior +65 and aviation/drones, sync metrology cohorts, and cross-filter cleanly', () => {
  assert.ok(OBJECTIVE_PROFILES.length >= 13);
  assert.ok(METROLOGY_COHORTS.senior_65_plus.normRtMeanMs > METROLOGY_COHORTS.aviation_critical.normRtMeanMs);

  const mockCatalog = [
    { id: 'coordination' as const },
    { id: 'f1_reflex' as const },
    { id: 'mot_ufov' as const },
    { id: 'multitask' as const },
    { id: 'zba_anticipation' as const },
    { id: 'clinical_stroop_sst' as const },
  ];

  const aviationFiltered = filterAndOrderByObjective(mockCatalog, 'aviation_drones');
  // aviation_drones lists multitask before mot_ufov and excludes f1_reflex & clinical_stroop_sst
  assert.deepEqual(
    aviationFiltered.map((m) => m.id),
    ['multitask', 'mot_ufov', 'zba_anticipation', 'coordination']
  );

  const allFiltered = filterAndOrderByObjective(mockCatalog, 'all');
  assert.equal(allFiltered.length, mockCatalog.length);
});

test('8-axis geometric mosaics and Chouma/3-bit binary challenges obey exact structural and mathematical invariants', () => {
  assert.equal(GEOMETRIC_MOSAIC_PAIRS.length, 8);
  assert.equal(GEOMETRIC_MOSAIC_PAIRS.filter((p) => p.identical).length, 4);
  for (const pair of GEOMETRIC_MOSAIC_PAIRS) {
    assert.equal(pair.left.sectors.length, 8);
    assert.equal(pair.right.sectors.length, 8);
    assert.equal(pair.left.outerNodes.length, 8);
    assert.equal(pair.right.outerNodes.length, 8);
    const structurallyEqual = JSON.stringify(pair.left) === JSON.stringify(pair.right);
    assert.equal(structurallyEqual, pair.identical, `Mosaic #${pair.id} equality mismatch`);
  }

  assert.equal(CHOUMA_BINARY_ROUNDS.length, 6);
  for (const round of CHOUMA_BINARY_ROUNDS) {
    assert.ok(round.correctIndex >= 0 && round.correctIndex < round.options.length);
    for (const sym of [...round.stimulus, ...round.options]) {
      if (sym.kind === 'chouma') {
        assert.ok(sym.value >= 1 && sym.value <= 9);
      } else {
        assert.equal(sym.bits.length, 3);
        for (const b of sym.bits) assert.ok(b === 0 || b === 1);
      }
    }
  }

  // Verify mathematical correctness of answers across all 6 Chouma/Binary rounds
  const r1Ans = CHOUMA_BINARY_ROUNDS[0].options[CHOUMA_BINARY_ROUNDS[0].correctIndex];
  assert.deepEqual(r1Ans, { kind: 'chouma', value: 8 });
  const r2Ans = CHOUMA_BINARY_ROUNDS[1].options[CHOUMA_BINARY_ROUNDS[1].correctIndex];
  assert.deepEqual(r2Ans, { kind: 'binary3', bits: [1, 0, 0] });
  const r3Ans = CHOUMA_BINARY_ROUNDS[2].options[CHOUMA_BINARY_ROUNDS[2].correctIndex];
  assert.deepEqual(r3Ans, { kind: 'chouma', value: 5 });
  const r4Ans = CHOUMA_BINARY_ROUNDS[3].options[CHOUMA_BINARY_ROUNDS[3].correctIndex];
  assert.deepEqual(r4Ans, { kind: 'binary3', bits: [1, 1, 0] });
  const r5Ans = CHOUMA_BINARY_ROUNDS[4].options[CHOUMA_BINARY_ROUNDS[4].correctIndex];
  assert.deepEqual(r5Ans, { kind: 'binary3', bits: [1, 1, 0] });
  const r6Ans = CHOUMA_BINARY_ROUNDS[5].options[CHOUMA_BINARY_ROUNDS[5].correctIndex];
  assert.deepEqual(r6Ans, { kind: 'binary3', bits: [0, 1, 0] });
});

import {
  DEFAULT_TEST_LAUNCH_CONFIG,
  getBriefingOption,
  TEST_BRIEFINGS,
} from '../data/testBriefings';

test('All 25 diagnostic modules provide pre-start briefings with option-linked instructions', () => {
  const keys = Object.keys(TEST_BRIEFINGS) as Array<keyof typeof TEST_BRIEFINGS>;
  assert.equal(keys.length, 25);
  assert.equal(Object.keys(DEFAULT_TEST_LAUNCH_CONFIG).length, 25);

  for (const id of keys) {
    const spec = TEST_BRIEFINGS[id];
    const defCfg = DEFAULT_TEST_LAUNCH_CONFIG[id];
    assert.ok(spec.options.length >= 1, `${id} should have >=1 option`);
    assert.equal(defCfg.mode, spec.defaultOptionId, `${id} default mode mismatch`);
    const resolved = getBriefingOption(id, defCfg.mode);
    assert.equal(resolved.id, spec.defaultOptionId);

    for (const opt of spec.options) {
      assert.ok(opt.label.length > 3);
      assert.ok(opt.instructions.length > 15);
      assert.ok(opt.objective.length > 10);
      assert.ok(opt.controls.length > 3);
      assert.ok(opt.durationOrTrials.length > 3);
    }
  }

  // Distinct explanations per selected option
  const compTele = getBriefingOption('comparison_diff', 'telemetry');
  const compMosaic = getBriefingOption('comparison_diff', 'geometric_mosaic');
  assert.notEqual(compTele.instructions, compMosaic.instructions);

  const concDice = getBriefingOption('poker_dice', 'logical_dice');
  const concChouma = getBriefingOption('poker_dice', 'chouma_binary');
  assert.notEqual(concDice.instructions, concChouma.instructions);
});

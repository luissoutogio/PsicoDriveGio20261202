import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Brain,
  Briefcase,
  Car,
  CheckCircle2,
  Clock,
  Coins,
  Columns2,
  Compass,
  Cpu,
  Dices,
  Download,
  Eye,
  FileJson,
  Gamepad2,
  Gauge,
  GitBranch,
  Globe2,
  GraduationCap,
  Grid2x2,
  Layers,
  Play,
  Puzzle,
  Radar,
  RotateCcw,
  Route,
  Scale,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Split,
  Target,
  TrainFront,
  TrendingUp,
  UserCheck,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { CodeStudioView } from './components/CodeStudioView';
import { HardwareArchitectureView } from './components/HardwareArchitectureView';
import { LegislationComplianceView } from './components/LegislationComplianceView';
import { AddictionRiskIgtTest } from './components/tests/AddictionRiskIgtTest';
import { AttentionColorTest } from './components/tests/AttentionColorTest';
import { B5psPersonalityTest } from './components/tests/B5psPersonalityTest';
import { BalanceBarTest } from './components/tests/BalanceBarTest';
import { ClinicalStroopSstTest } from './components/tests/ClinicalStroopSstTest';
import { CogbatPlanningTest } from './components/tests/CogbatPlanningTest';
import { ComparisonDiffTest } from './components/tests/ComparisonDiffTest';
import { CoordinationTest } from './components/tests/CoordinationTest';
import { DecisionGoNoGoTest } from './components/tests/DecisionGoNoGoTest';
import { DestinationLocationTest } from './components/tests/DestinationLocationTest';
import { DigitalCompulsionTest } from './components/tests/DigitalCompulsionTest';
import { F1ReflexWallTest } from './components/tests/F1ReflexWallTest';
import { LabyrinthTest } from './components/tests/LabyrinthTest';
import { MemorySequenceTest } from './components/tests/MemorySequenceTest';
import { MotUfovTest } from './components/tests/MotUfovTest';
import { MultiTaskTest } from './components/tests/MultiTaskTest';
import { NervesLoopTest } from './components/tests/NervesLoopTest';
import { ObstacleCheckTest } from './components/tests/ObstacleCheckTest';
import { PokerDiceConcentrationTest } from './components/tests/PokerDiceConcentrationTest';
import { SequentialLogicTest } from './components/tests/SequentialLogicTest';
import { TrainDriverPerceptionTest } from './components/tests/TrainDriverPerceptionTest';
import { VigilanceMonotonyTest } from './components/tests/VigilanceMonotonyTest';
import { VocationalAptitudeTest } from './components/tests/VocationalAptitudeTest';
import { WorkCognitiveTest } from './components/tests/WorkCognitiveTest';
import { ZbaAnticipationTest } from './components/tests/ZbaAnticipationTest';
import { TestBriefingBanner } from './components/TestBriefingBanner';
import { COUNTRY_LIST, COUNTRY_PROFILES, type CountryCode } from './data/euCompliance';
import { EXTENDED_MODULES_PT, UI_TRANSLATIONS } from './data/i18n';
import {
  DEFAULT_TEST_LAUNCH_CONFIG,
  type TestLaunchConfig,
} from './data/testBriefings';
import {
  filterAndOrderByObjective,
  OBJECTIVE_PROFILES,
  OBJECTIVE_PROFILES_MAP,
  type ObjectiveId,
} from './data/objectives';
import {
  evaluateLegalCompliance,
  formatResultsAsCSV,
  formatResultsAsJSON,
  JOY_DIR_IDX,
  MENU_AXIS_THRESHOLD,
  MENU_DEBOUNCE_MS,
  type DiagnosticSessionRecord,
  type TestId,
} from './utils/diagnostics';
import {
  buildClinicalMetrologyAudit,
  computeSessionMetrology,
  METROLOGY_COHORTS,
  type MetrologyCohortId,
} from './utils/metrology';

type AppTab = 'console' | 'hardware' | 'code' | 'legislation' | 'results';
type ConsoleStage = 'menu' | 'briefing' | 'running' | 'result';
type ModuleCategory =
  | 'all'
  | 'psychomotor'
  | 'attention_memory'
  | 'perception_traffic'
  | 'executive_vts';

interface TestModuleCard {
  id: TestId;
  code: string;
  category: Exclude<ModuleCategory, 'all'>;
  title: string;
  specLine: string;
  description: string;
  icon: typeof Car;
}

const INITIAL_SEED_SESSIONS: DiagnosticSessionRecord[] = [
  {
    id: 'seed-f1-01',
    timestampIso: '2026-11-20T09:15:00.000Z',
    testId: 'f1_reflex',
    testName: 'Muralha de Reflexos 60mm (5× Pods Óticos + Pedais)',
    primaryMetricLabel: 'Tempo Médio Pods',
    primaryMetricValue: '318 ms',
    secondaryMetricLabel: 'Mais Rápido / Erros',
    secondaryMetricValue: '246 ms · 0 err',
    accuracyPct: 100,
    meanReactionMs: 318,
    errors: 0,
    trialsCompleted: 15,
    inputSource: '5× XIAO ESP32-C3 Dome 60mm + Pedais BLE',
    rawSamplesMs: [340, 295, 312, 246, 360, 310, 325, 298, 334, 318],
  },
  {
    id: 'seed-coord-01',
    timestampIso: '2026-11-20T09:12:00.000Z',
    testId: 'coordination',
    testName: 'Coordenação (Carrinha)',
    primaryMetricLabel: 'Precisão Global',
    primaryMetricValue: '94.2%',
    secondaryMetricLabel: 'Erros Detetados',
    secondaryMetricValue: '69',
    accuracyPct: 94.2,
    meanReactionMs: null,
    errors: 69,
    trialsCompleted: 1200,
    inputSource: 'XIAO ESP32-C3 ADC (Calibração)',
  },
];

const STORAGE_KEY = 'psicodrive_v2_sessions';

function loadSavedSessions(): DiagnosticSessionRecord[] {
  if (typeof window === 'undefined') return INITIAL_SEED_SESSIONS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SEED_SESSIONS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_SEED_SESSIONS;
  } catch {
    return INITIAL_SEED_SESSIONS;
  }
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('console');
  const [consoleStage, setConsoleStage] = useState<ConsoleStage>('menu');
  const [activeCategory, setActiveCategory] = useState<ModuleCategory>('all');
  const [countryCode, setCountryCode] = useState<CountryCode>('PT');
  const [driverGroup, setDriverGroup] = useState<'G1' | 'G2'>('G2');
  const [selectedTestId, setSelectedTestId] = useState<TestId>('f1_reflex');
  const [activeTestId, setActiveTestId] = useState<TestId>('f1_reflex');
  const [launchConfig, setLaunchConfig] = useState<TestLaunchConfig>(
    () => ({ ...DEFAULT_TEST_LAUNCH_CONFIG.f1_reflex })
  );
  const [runNonce, setRunNonce] = useState<number>(0);
  const [lastResult, setLastResult] = useState<DiagnosticSessionRecord | null>(null);
  const [sessions, setSessions] = useState<DiagnosticSessionRecord[]>(loadSavedSessions);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [connectedPads, setConnectedPads] = useState<number>(0);
  const [metrologyCohort, setMetrologyCohort] = useState<MetrologyCohortId>('clinical_general');
  const [selectedObjectiveId, setSelectedObjectiveId] = useState<ObjectiveId>('all');

  const activeProfile = COUNTRY_PROFILES[countryCode];
  const t = UI_TRANSLATIONS[countryCode];

  const testModules: TestModuleCard[] = useMemo(
    () => [
      { id: 'coordination', code: '01', category: 'psychomotor', title: t.modules.coordination.title, specLine: t.modules.coordination.spec, description: t.modules.coordination.desc, icon: Car },
      { id: 'attention', code: '02', category: 'attention_memory', title: t.modules.attention.title, specLine: t.modules.attention.spec, description: t.modules.attention.desc, icon: Activity },
      { id: 'decision', code: '03', category: 'perception_traffic', title: t.modules.decision.title, specLine: t.modules.decision.spec, description: t.modules.decision.desc, icon: ShieldAlert },
      { id: 'memory', code: '04', category: 'attention_memory', title: t.modules.memory.title, specLine: t.modules.memory.spec, description: t.modules.memory.desc, icon: Layers },
      { id: 'f1_reflex', code: '05', category: 'psychomotor', title: t.modules.f1_reflex.title, specLine: t.modules.f1_reflex.spec, description: t.modules.f1_reflex.desc, icon: Zap },
      { id: 'nerves', code: '06', category: 'psychomotor', title: t.modules.nerves.title, specLine: t.modules.nerves.spec, description: t.modules.nerves.desc, icon: SlidersHorizontal },
      { id: 'balance', code: '07', category: 'psychomotor', title: t.modules.balance.title, specLine: t.modules.balance.spec, description: t.modules.balance.desc, icon: Gauge },
      { id: 'destination_loc', code: '08', category: 'perception_traffic', title: EXTENDED_MODULES_PT.destination_loc.title, specLine: EXTENDED_MODULES_PT.destination_loc.spec, description: EXTENDED_MODULES_PT.destination_loc.desc, icon: Compass },
      { id: 'multitask', code: '09', category: 'attention_memory', title: EXTENDED_MODULES_PT.multitask.title, specLine: EXTENDED_MODULES_PT.multitask.spec, description: EXTENDED_MODULES_PT.multitask.desc, icon: Split },
      { id: 'comparison_diff', code: '10', category: 'attention_memory', title: EXTENDED_MODULES_PT.comparison_diff.title, specLine: EXTENDED_MODULES_PT.comparison_diff.spec, description: EXTENDED_MODULES_PT.comparison_diff.desc, icon: Columns2 },
      { id: 'zba_anticipation', code: '11', category: 'perception_traffic', title: EXTENDED_MODULES_PT.zba_anticipation.title, specLine: EXTENDED_MODULES_PT.zba_anticipation.spec, description: EXTENDED_MODULES_PT.zba_anticipation.desc, icon: Clock },
      { id: 'obstacle_check', code: '12', category: 'perception_traffic', title: EXTENDED_MODULES_PT.obstacle_check.title, specLine: EXTENDED_MODULES_PT.obstacle_check.spec, description: EXTENDED_MODULES_PT.obstacle_check.desc, icon: Eye },
      { id: 'sequential_logic', code: '13', category: 'executive_vts', title: EXTENDED_MODULES_PT.sequential_logic.title, specLine: EXTENDED_MODULES_PT.sequential_logic.spec, description: EXTENDED_MODULES_PT.sequential_logic.desc, icon: Puzzle },
      { id: 'train_driver', code: '14', category: 'perception_traffic', title: EXTENDED_MODULES_PT.train_driver.title, specLine: EXTENDED_MODULES_PT.train_driver.spec, description: EXTENDED_MODULES_PT.train_driver.desc, icon: TrainFront },
      { id: 'b5ps_personality', code: '15', category: 'executive_vts', title: EXTENDED_MODULES_PT.b5ps_personality.title, specLine: EXTENDED_MODULES_PT.b5ps_personality.spec, description: EXTENDED_MODULES_PT.b5ps_personality.desc, icon: UserCheck },
      { id: 'labyrinth', code: '16', category: 'executive_vts', title: EXTENDED_MODULES_PT.labyrinth.title, specLine: EXTENDED_MODULES_PT.labyrinth.spec, description: EXTENDED_MODULES_PT.labyrinth.desc, icon: Route },
      { id: 'poker_dice', code: '17', category: 'attention_memory', title: EXTENDED_MODULES_PT.poker_dice.title, specLine: EXTENDED_MODULES_PT.poker_dice.spec, description: EXTENDED_MODULES_PT.poker_dice.desc, icon: Dices },
      { id: 'work_cognitive', code: '18', category: 'executive_vts', title: EXTENDED_MODULES_PT.work_cognitive.title, specLine: EXTENDED_MODULES_PT.work_cognitive.spec, description: EXTENDED_MODULES_PT.work_cognitive.desc, icon: Briefcase },
      { id: 'cogbat_planning', code: '19', category: 'executive_vts', title: EXTENDED_MODULES_PT.cogbat_planning.title, specLine: EXTENDED_MODULES_PT.cogbat_planning.spec, description: EXTENDED_MODULES_PT.cogbat_planning.desc, icon: GitBranch },
      { id: 'vigilance_monotony', code: '20', category: 'attention_memory', title: EXTENDED_MODULES_PT.vigilance_monotony.title, specLine: EXTENDED_MODULES_PT.vigilance_monotony.spec, description: EXTENDED_MODULES_PT.vigilance_monotony.desc, icon: Radar },
      { id: 'addiction_risk_igt', code: '21', category: 'executive_vts', title: EXTENDED_MODULES_PT.addiction_risk_igt.title, specLine: EXTENDED_MODULES_PT.addiction_risk_igt.spec, description: EXTENDED_MODULES_PT.addiction_risk_igt.desc, icon: Coins },
      { id: 'clinical_stroop_sst', code: '22', category: 'executive_vts', title: EXTENDED_MODULES_PT.clinical_stroop_sst.title, specLine: EXTENDED_MODULES_PT.clinical_stroop_sst.spec, description: EXTENDED_MODULES_PT.clinical_stroop_sst.desc, icon: Brain },
      { id: 'vocational_aptitude', code: '23', category: 'executive_vts', title: EXTENDED_MODULES_PT.vocational_aptitude.title, specLine: EXTENDED_MODULES_PT.vocational_aptitude.spec, description: EXTENDED_MODULES_PT.vocational_aptitude.desc, icon: GraduationCap },
      { id: 'mot_ufov', code: '24', category: 'psychomotor', title: EXTENDED_MODULES_PT.mot_ufov.title, specLine: EXTENDED_MODULES_PT.mot_ufov.spec, description: EXTENDED_MODULES_PT.mot_ufov.desc, icon: Eye },
      { id: 'digital_compulsion', code: '25', category: 'executive_vts', title: EXTENDED_MODULES_PT.digital_compulsion.title, specLine: EXTENDED_MODULES_PT.digital_compulsion.spec, description: EXTENDED_MODULES_PT.digital_compulsion.desc, icon: Smartphone },
    ],
    [t]
  );

  const objectiveFilteredModules = useMemo(
    () => filterAndOrderByObjective(testModules, selectedObjectiveId),
    [selectedObjectiveId, testModules]
  );

  const visibleModules = useMemo(
    () =>
      activeCategory === 'all'
        ? objectiveFilteredModules
        : objectiveFilteredModules.filter((m) => m.category === activeCategory),
    [activeCategory, objectiveFilteredModules]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<Exclude<ModuleCategory, 'all'>, number> = {
      psychomotor: 0,
      attention_memory: 0,
      perception_traffic: 0,
      executive_vts: 0,
    };
    for (const m of objectiveFilteredModules) {
      counts[m.category] += 1;
    }
    return counts;
  }, [objectiveFilteredModules]);

  const handleObjectiveChange = useCallback((nextId: ObjectiveId) => {
    setSelectedObjectiveId(nextId);
    setActiveCategory('all');
    const spec = OBJECTIVE_PROFILES_MAP[nextId];
    if (spec?.recommendedCohortId) {
      setMetrologyCohort(spec.recommendedCohortId);
    }
    if (spec?.recommendedTestIds && spec.recommendedTestIds.length > 0) {
      setSelectedTestId(spec.recommendedTestIds[0]);
    }
  }, []);

  // Support ?autostart=1 for automated testing
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setActiveTab('console');
      setActiveTestId('f1_reflex');
      setConsoleStage('running');
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Ignore storage quota errors
    }
  }, [sessions]);

  // Monitor physical USB Gamepads if plugged in
  useEffect(() => {
    const checkPads = () => {
      if (!navigator.getGamepads) return;
      const pads = Array.from(navigator.getGamepads()).filter(Boolean);
      setConnectedPads(pads.length);
    };
    checkPads();
    window.addEventListener('gamepadconnected', checkPads);
    window.addEventListener('gamepaddisconnected', checkPads);
    return () => {
      window.removeEventListener('gamepadconnected', checkPads);
      window.removeEventListener('gamepaddisconnected', checkPads);
    };
  }, []);

  const startTest = useCallback((testId: TestId) => {
    setSelectedTestId(testId);
    setActiveTestId(testId);
    setLaunchConfig({ ...DEFAULT_TEST_LAUNCH_CONFIG[testId] });
    setConsoleStage('briefing');
  }, []);

  const confirmBriefingStart = useCallback(() => {
    setRunNonce((n) => n + 1);
    setConsoleStage('running');
  }, []);

  // Menu navigation via Keyboard or Gamepad 1 (JOY_DIR_IDX) with 250ms debounce
  useEffect(() => {
    if (activeTab !== 'console' || consoleStage !== 'menu' || visibleModules.length === 0) return;
    const totalMods = visibleModules.length;
    const curVisibleIdx = Math.max(
      0,
      visibleModules.findIndex((m) => m.id === selectedTestId)
    );

    const shiftSelection = (delta: number) => {
      const next = visibleModules[(curVisibleIdx + delta + totalMods) % totalMods];
      if (next) setSelectedTestId(next.id);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        shiftSelection(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        shiftSelection(-1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        shiftSelection(2);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        shiftSelection(-2);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startTest(visibleModules[curVisibleIdx].id);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    let lastMove = 0;
    let rafId = 0;
    const pollMenuGamepad = () => {
      if (navigator.getGamepads) {
        const pads = navigator.getGamepads();
        const pad = pads[JOY_DIR_IDX] || pads[0];
        if (pad) {
          const now = performance.now();
          if (now - lastMove >= MENU_DEBOUNCE_MS) {
            const ax0 = pad.axes?.[0] ?? 0;
            const ax1 = pad.axes?.[1] ?? 0;
            if (Math.abs(ax0) > MENU_AXIS_THRESHOLD) {
              lastMove = now;
              shiftSelection(ax0 > 0 ? 1 : -1);
            } else if (Math.abs(ax1) > MENU_AXIS_THRESHOLD) {
              lastMove = now;
              shiftSelection(ax1 > 0 ? 2 : -2);
            }
          }
          if (pad.buttons?.[4]?.pressed) {
            startTest(visibleModules[curVisibleIdx].id);
          }
        }
      }
      rafId = requestAnimationFrame(pollMenuGamepad);
    };
    rafId = requestAnimationFrame(pollMenuGamepad);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      cancelAnimationFrame(rafId);
    };
  }, [activeTab, consoleStage, selectedTestId, startTest, visibleModules]);

  // Return to menu from result screen via Escape or R (BTN_VERMELHO)
  useEffect(() => {
    if (activeTab !== 'console' || consoleStage !== 'result') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'r' || e.key === 'R') {
        setConsoleStage('menu');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, consoleStage]);

  const handleTestComplete = useCallback((record: DiagnosticSessionRecord) => {
    setLastResult(record);
    setSessions((prev) => [record, ...prev]);
    setConsoleStage('result');
  }, []);

  const handleExportCSV = () => {
    const csv = formatResultsAsCSV(sessions);
    downloadTextFile(`psicodrive_v2_${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8');
  };

  const handleExportJSON = () => {
    const json = formatResultsAsJSON(sessions);
    downloadTextFile(`psicodrive_v2_${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json;charset=utf-8');
  };

  const activeObjective = OBJECTIVE_PROFILES_MAP[selectedObjectiveId] ?? OBJECTIVE_PROFILES[0];
  const selectedModule =
    visibleModules.find((m) => m.id === selectedTestId) ??
    testModules.find((m) => m.id === selectedTestId) ??
    testModules[0];
  const lastCompliance = lastResult
    ? evaluateLegalCompliance(lastResult, activeProfile, driverGroup)
    : null;
  const lastMetrology = lastResult
    ? computeSessionMetrology(lastResult, metrologyCohort)
    : null;
  const metrologyAudit = useMemo(
    () => buildClinicalMetrologyAudit(sessions, metrologyCohort),
    [sessions, metrologyCohort]
  );

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#0F1928] to-[#050A14] text-slate-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-slate-800/90 bg-[#0A121E]/95">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <a
            href="#consola"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('console');
              setConsoleStage('menu');
            }}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            PsicoDrive Suite
          </a>

          <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Navegação principal">
            <button
              type="button"
              onClick={() => {
                setActiveTab('console');
                setConsoleStage('menu');
              }}
              className={`text-sm font-medium transition-colors duration-75 whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                activeTab === 'console'
                  ? 'text-[#00B4FF] border-[#00B4FF]'
                  : 'text-slate-400 hover:text-slate-100 border-transparent'
              }`}
            >
              {t.navConsole}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('hardware')}
              className={`text-sm font-medium transition-colors duration-75 whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                activeTab === 'hardware'
                  ? 'text-[#00B4FF] border-[#00B4FF]'
                  : 'text-slate-400 hover:text-slate-100 border-transparent'
              }`}
            >
              {t.navHardware}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className={`text-sm font-medium transition-colors duration-75 whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                activeTab === 'code'
                  ? 'text-[#00B4FF] border-[#00B4FF]'
                  : 'text-slate-400 hover:text-slate-100 border-transparent'
              }`}
            >
              {t.navCode}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('legislation')}
              className={`text-sm font-medium transition-colors duration-75 whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                activeTab === 'legislation'
                  ? 'text-[#00B4FF] border-[#00B4FF]'
                  : 'text-slate-400 hover:text-slate-100 border-transparent'
              }`}
            >
              {t.navLegislation}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('results')}
              className={`text-sm font-medium transition-colors duration-75 whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                activeTab === 'results'
                  ? 'text-[#00B4FF] border-[#00B4FF]'
                  : 'text-slate-400 hover:text-slate-100 border-transparent'
              }`}
            >
              {t.navResults} ({sessions.length})
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-[#00B4FF] hover:bg-[#33C4FF] rounded-lg transition-colors duration-75 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {t.exportCsv}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-7 flex flex-col gap-6">
        {activeTab === 'console' && (
          <>
            {/* Workspace Control Strip */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  {t.consoleHeading}
                </h1>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1">
                  <span>{activeProfile.primaryLaw}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeProfile.authority}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono text-slate-300">
                    <Gamepad2 className="w-3.5 h-3.5 text-[#00B4FF]" />
                    XIAO ESP32-C3 · Wi-Fi / BLE{connectedPads > 0 ? ` (${connectedPads})` : ''}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs bg-[#0C1524] border border-slate-800 rounded-lg text-slate-300">
                  <Target className="w-3.5 h-3.5 text-[#00B4FF]" />
                  <span className="sr-only">Objetivo Pessoal ou Profissional</span>
                  <select
                    aria-label="Objetivo Pessoal ou Profissional"
                    value={selectedObjectiveId}
                    onChange={(e) => handleObjectiveChange(e.target.value as ObjectiveId)}
                    className="bg-transparent text-white font-medium focus:outline-none cursor-pointer max-w-[260px]"
                  >
                    {OBJECTIVE_PROFILES.map((obj) => (
                      <option key={obj.id} value={obj.id} className="bg-[#0C1524] text-white">
                        {obj.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs bg-[#0C1524] border border-slate-800 rounded-lg text-slate-300">
                  <Globe2 className="w-3.5 h-3.5 text-[#00B4FF]" />
                  <span className="sr-only">País e Idioma UE</span>
                  <select
                    aria-label="País e Idioma UE"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value as CountryCode)}
                    className="bg-transparent text-white font-medium focus:outline-none cursor-pointer"
                  >
                    {COUNTRY_LIST.map((c) => (
                      <option key={c.code} value={c.code} className="bg-[#0C1524] text-white">
                        {c.code} · {c.nativeName} ({c.languageName})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs bg-[#0C1524] border border-slate-800 rounded-lg text-slate-300">
                  <Scale className="w-3.5 h-3.5 text-[#00B4FF]" />
                  <span className="sr-only">Grupo de Carta</span>
                  <select
                    aria-label="Grupo de Carta"
                    value={driverGroup}
                    onChange={(e) => setDriverGroup(e.target.value as 'G1' | 'G2')}
                    className="bg-transparent text-white font-medium focus:outline-none cursor-pointer"
                  >
                    <option value="G1" className="bg-[#0C1524] text-white">
                      Grupo 1 (AM/A/B · ≤{activeProfile.thresholds.maxMeanReactionMsGroup1}ms)
                    </option>
                    <option value="G2" className="bg-[#0C1524] text-white">
                      Grupo 2 (C/D/Prof · ≤{activeProfile.thresholds.maxMeanReactionMsGroup2}ms)
                    </option>
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => setSoundEnabled((v) => !v)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#0C1524] hover:bg-[#132138] border border-slate-800 rounded-lg text-slate-200 transition-colors duration-75 whitespace-nowrap shrink-0"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-[#00B4FF]" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                  )}
                  {soundEnabled ? t.soundActive : t.soundMuted}
                </button>
              </div>
            </div>

            {/* Stage 1: Main Diagnostic Menu (25 Test Modules + Objective & Category Filters) */}
            {consoleStage === 'menu' && (
              <div className="flex flex-col gap-5">
                {selectedObjectiveId !== 'all' && (
                  <div className="px-5 py-3.5 rounded-xl bg-[#0B1422] border border-[#00B4FF]/40 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#00B4FF]">
                        <span>Objetivo Ativo: {activeObjective.shortLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{objectiveFilteredModules.length} módulos na bateria</span>
                        {activeObjective.recommendedCohortId && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              Coorte: {METROLOGY_COHORTS[activeObjective.recommendedCohortId].shortLabel}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-xs text-slate-300">
                        {activeObjective.objectiveSummary} ({activeObjective.legalOrClinicalRef})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleObjectiveChange('all')}
                      className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg whitespace-nowrap shrink-0"
                    >
                      Ver todos (25)
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Categorias de testes">
                  {(
                    [
                      { id: 'all', label: `Todos (${objectiveFilteredModules.length})` },
                      { id: 'psychomotor', label: `Psicomotor & Desporto (${categoryCounts.psychomotor})` },
                      { id: 'attention_memory', label: `Atenção, Discriminação & Monotonia (${categoryCounts.attention_memory})` },
                      { id: 'perception_traffic', label: `Perceção, Trânsito & Ferrovia (${categoryCounts.perception_traffic})` },
                      { id: 'executive_vts', label: `Clínico, Adições & Vocacional (${categoryCounts.executive_vts})` },
                    ] as Array<{ id: ModuleCategory; label: string }>
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={activeCategory === cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                        activeCategory === cat.id
                          ? 'bg-[#00B4FF] border-[#00B4FF] text-slate-950 font-semibold'
                          : 'bg-[#0B1422] border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {visibleModules.length === 0 ? (
                  <div className="p-8 rounded-xl bg-[#0B1422] border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Nenhum módulo deste separador técnico integra a bateria «{activeObjective.shortLabel}».
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Reponha o filtro técnico para visualizar os {objectiveFilteredModules.length} módulos recomendados deste objetivo.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveCategory('all')}
                      className="px-4 py-2 text-xs font-semibold bg-[#00B4FF] hover:bg-[#33C4FF] text-slate-950 rounded-lg whitespace-nowrap shrink-0"
                    >
                      Mostrar toda a bateria
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {visibleModules.map((mod) => {
                    const Icon = mod.icon;
                    const isSelected = mod.id === selectedTestId;
                    return (
                      <div
                        key={mod.id}
                        className={`flex flex-col justify-between p-5 rounded-xl border transition-colors duration-75 ${
                          isSelected
                            ? 'bg-[#12223A]/90 border-[#00B4FF]'
                            : 'bg-[#0B1422]/90 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-3 mb-2.5">
                            <span className="font-mono text-xs font-semibold text-[#00B4FF]">
                              Módulo {mod.code}
                            </span>
                            <Icon className={`w-4 h-4 ${isSelected ? 'text-[#00B4FF]' : 'text-slate-400'}`} />
                          </div>
                          <h2 className="text-base font-semibold text-white leading-snug">{mod.title}</h2>
                          <p className="text-[11px] font-mono text-slate-400 mt-1">{mod.specLine}</p>
                          <p className="text-xs text-slate-300 mt-2.5 leading-relaxed">
                            {mod.description}
                          </p>
                        </div>

                        <div className="mt-5 pt-3.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTestId(mod.id);
                              startTest(mod.id);
                            }}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors duration-75 whitespace-nowrap shrink-0 ${
                              isSelected
                                ? 'bg-[#00B4FF] hover:bg-[#33C4FF] text-slate-950'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-100'
                            }`}
                          >
                            <Play className="w-3.5 h-3.5" />
                            {t.startTest}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedTestId(mod.id)}
                            className="text-xs text-slate-400 hover:text-slate-200 whitespace-nowrap"
                          >
                            {isSelected ? t.selected : t.select}
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Quick Hardware + EU Certification Card in 8th Slot */}
                  <div className="flex flex-col justify-between p-5 rounded-xl border border-slate-800 bg-[#08101C]">
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-2.5">
                        <span className="font-mono text-xs font-semibold text-slate-400">
                          XIAO ESP32-C3 · Sem Cabos
                        </span>
                        <Cpu className="w-4 h-4 text-slate-400" />
                      </div>
                      <h2 className="text-base font-semibold text-white leading-snug">
                        {activeProfile.code} · RED 2014/53/EU
                      </h2>
                      <p className="text-[11px] font-mono text-slate-400 mt-1">
                        5× Dome 60mm · 10× 22mm · LiFePO4
                      </p>
                      <p className="text-xs text-slate-300 mt-2.5 leading-relaxed">
                        Consulte os esquemas XIAO ESP32-C3 (Wi-Fi/BLE), fotos dos botões 60mm/22mm e legislação europeia.
                      </p>
                    </div>
                    <div className="mt-5 pt-3.5 border-t border-slate-800/80 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('legislation')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors duration-75 whitespace-nowrap shrink-0"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        {t.navLegislation}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('hardware')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors duration-75 whitespace-nowrap shrink-0"
                      >
                        <Grid2x2 className="w-3.5 h-3.5" />
                        Hardware
                      </button>
                    </div>
                  </div>
                </div>
                )}

                {/* 60px Contextual Footer Instruction Bar */}
                <div className="h-[60px] px-5 bg-[#070E1A] border border-slate-800 rounded-lg flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs text-slate-300">
                    {t.selected}: <strong className="text-white">{selectedModule.title}</strong> · {t.footerNavHint}
                  </span>
                  <span className="text-xs font-mono text-[#00B4FF]">
                    {activeProfile.code} ({driverGroup}) · BTN_VERDE = 4 · BTN_VERMELHO = 2
                  </span>
                </div>
              </div>
            )}

            {/* Stage 1.5: Pre-Start Briefing & Options Banner */}
            {consoleStage === 'briefing' && (
              <TestBriefingBanner
                testId={activeTestId}
                config={launchConfig}
                onChangeConfig={setLaunchConfig}
                onStart={confirmBriefingStart}
                onBack={() => setConsoleStage('menu')}
              />
            )}

            {/* Stage 2: Active Diagnostic Module */}
            {consoleStage === 'running' && (
              <div key={`${activeTestId}-${runNonce}`} data-testid={`active-test-${activeTestId}`}>
                {activeTestId === 'coordination' && (
                  <CoordinationTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'single' | 'dual_bimanual'}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'attention' && (
                  <AttentionColorTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'colors' | 'multiple_dt'}
                    initialUseAllTenColors={launchConfig.useAllTenColors}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'decision' && (
                  <DecisionGoNoGoTest
                    soundEnabled={soundEnabled}
                    countryProfile={activeProfile}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'memory' && (
                  <MemorySequenceTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'colors' | 'objects'}
                    initialUseAllTenColors={launchConfig.useAllTenColors}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'f1_reflex' && (
                  <F1ReflexWallTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'standard' | 'elite_inhibitory'}
                    initialIncludePedals={launchConfig.includePedals}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'nerves' && (
                  <NervesLoopTest
                    soundEnabled={soundEnabled}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'balance' && (
                  <BalanceBarTest
                    soundEnabled={soundEnabled}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'destination_loc' && (
                  <DestinationLocationTest
                    soundEnabled={soundEnabled}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'multitask' && (
                  <MultiTaskTest
                    soundEnabled={soundEnabled}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'comparison_diff' && (
                  <ComparisonDiffTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'telemetry' | 'geometric_mosaic'}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'zba_anticipation' && (
                  <ZbaAnticipationTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'single_vts' | 'dual_dgt'}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'obstacle_check' && (
                  <ObstacleCheckTest
                    soundEnabled={soundEnabled}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'sequential_logic' && (
                  <SequentialLogicTest
                    soundEnabled={soundEnabled}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'train_driver' && (
                  <TrainDriverPerceptionTest
                    soundEnabled={soundEnabled}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'b5ps_personality' && (
                  <B5psPersonalityTest
                    soundEnabled={soundEnabled}
                    initialMode={
                      launchConfig.mode as
                        | 'drivers'
                        | 'weapons_security'
                        | 'firefighters_emergency'
                        | 'youth_elite'
                    }
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'labyrinth' && (
                  <LabyrinthTest
                    soundEnabled={soundEnabled}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'poker_dice' && (
                  <PokerDiceConcentrationTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'logical_dice' | 'chouma_binary'}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'work_cognitive' && (
                  <WorkCognitiveTest
                    soundEnabled={soundEnabled}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'cogbat_planning' && (
                  <CogbatPlanningTest
                    soundEnabled={soundEnabled}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'vigilance_monotony' && (
                  <VigilanceMonotonyTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'monotony' | 'd2_concentrated'}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'addiction_risk_igt' && (
                  <AddictionRiskIgtTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'igt' | 'delay_discounting'}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'clinical_stroop_sst' && (
                  <ClinicalStroopSstTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'stroop' | 'ssrt'}
                    initialCueDomain={launchConfig.cueDomain}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'vocational_aptitude' && (
                  <VocationalAptitudeTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'riasec' | 'aptitude_reasoning'}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'mot_ufov' && (
                  <MotUfovTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'mot' | 'ufov'}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
                {activeTestId === 'digital_compulsion' && (
                  <DigitalCompulsionTest
                    soundEnabled={soundEnabled}
                    initialMode={launchConfig.mode as 'notification_hijack' | 'reversal_learning'}
                    initialContext={launchConfig.digitalContext}
                    onComplete={handleTestComplete}
                    onAbort={() => setConsoleStage('menu')}
                  />
                )}
              </div>
            )}

            {/* Stage 3: Final Test Result Screen */}
            {consoleStage === 'result' && lastResult && (
              <div
                data-testid="test-result-screen"
                className="max-w-3xl mx-auto w-full bg-[#0B1422] border border-[#00B4FF]/60 rounded-xl p-7 flex flex-col gap-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-800">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
                      {t.resultTitle}
                    </div>
                    <h2 className="text-2xl font-bold text-white mt-1">{lastResult.testName}</h2>
                    <div className="text-xs text-slate-400 mt-1">
                      {lastResult.inputSource} · {new Date(lastResult.timestampIso).toLocaleTimeString('pt-PT')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConsoleStage('menu')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t.returnMenu}
                  </button>
                </div>

                {lastCompliance && (
                  <div
                    data-testid="legal-compliance-banner"
                    className={`p-4 rounded-lg border flex items-start gap-3 ${
                      lastCompliance.compliant
                        ? 'bg-emerald-950/30 border-emerald-800/70 text-emerald-200'
                        : 'bg-amber-950/30 border-amber-800/70 text-amber-200'
                    }`}
                  >
                    {lastCompliance.compliant ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="text-xs font-mono font-semibold uppercase tracking-wider">
                        {lastCompliance.compliant ? 'APTO / CONFORME' : 'NÃO CONFORME / REVER'} · {activeProfile.code} ({driverGroup})
                      </div>
                      <div className="text-sm mt-0.5">{lastCompliance.reason}</div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-[#070E1A] border border-slate-800">
                    <div className="text-xs text-slate-400">{lastResult.primaryMetricLabel}</div>
                    <div className="text-2xl font-mono font-bold text-[#00B4FF] mt-1 tabular-nums">
                      {lastResult.primaryMetricValue}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-[#070E1A] border border-slate-800">
                    <div className="text-xs text-slate-400">{lastResult.secondaryMetricLabel}</div>
                    <div className="text-2xl font-mono font-bold text-white mt-1 tabular-nums">
                      {lastResult.secondaryMetricValue}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-[#070E1A] border border-slate-800">
                    <div className="text-xs text-slate-400">{t.precisionLabel}</div>
                    <div className="text-2xl font-mono font-bold text-emerald-400 mt-1 tabular-nums">
                      {lastResult.accuracyPct.toFixed(1)}%
                    </div>
                  </div>
                </div>

                {lastMetrology && (
                  <div className="p-4 rounded-lg bg-[#070E1A] border border-slate-800 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
                        Metrologia Psicométrica · Coorte: {METROLOGY_COHORTS[metrologyCohort].shortLabel}
                      </span>
                      <span className="text-xs font-mono text-slate-300">{lastMetrology.band}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                      <div>
                        <div className="text-slate-400">Score Z / Percentil</div>
                        <div className="text-base font-bold text-white tabular-nums">
                          Z={lastMetrology.zScore >= 0 ? '+' : ''}
                          {lastMetrology.zScore} · PR {lastMetrology.percentileRank}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">CV% Intraindividual</div>
                        <div className="text-base font-bold text-cyan-300 tabular-nums">
                          {lastMetrology.sampleStats ? `${lastMetrology.sampleStats.cvPct}%` : 'N/A'}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">SEM (Erro Medida)</div>
                        <div className="text-base font-bold text-slate-200 tabular-nums">
                          {lastMetrology.sampleStats ? `±${lastMetrology.sampleStats.semMs} ms` : 'N/A'}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Estabilidade</div>
                        <div className="text-sm font-semibold text-emerald-300">
                          {lastMetrology.stabilityFlag}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {lastResult.rawSamplesMs && lastResult.rawSamplesMs.length > 0 && (
                  <div className="p-4 rounded-lg bg-[#070E1A] border border-slate-800">
                    <div className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-3">
                      Latência por Tentativa (ms)
                    </div>
                    <div className="flex items-end gap-2 h-24">
                      {lastResult.rawSamplesMs.map((ms, idx) => {
                        const maxMs = Math.max(...lastResult.rawSamplesMs!, 600);
                        const heightPct = Math.max(12, Math.round((ms / maxMs) * 100));
                        return (
                          <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                            <span className="text-[10px] font-mono text-slate-400 tabular-nums">{ms}</span>
                            <div
                              className="w-full max-w-[28px] bg-[#00B4FF]/80 rounded-t"
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleExportCSV}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {t.exportCsv}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportJSON}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700"
                    >
                      <FileJson className="w-3.5 h-3.5" />
                      Exportar JSON
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => startTest(lastResult.testId)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#00B4FF] hover:bg-[#33C4FF] text-slate-950 rounded-lg"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {t.repeatTest}
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'hardware' && <HardwareArchitectureView />}

        {activeTab === 'code' && <CodeStudioView />}

        {activeTab === 'legislation' && (
          <LegislationComplianceView
            countryCode={countryCode}
            onSelectCountry={setCountryCode}
          />
        )}

        {activeTab === 'results' && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-white">
                  Auditoria Metrológica &amp; Histórico Clínico
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Avaliação normalizada (Z-Score, PR, CV%, SEM) para Psicologia Clínica, Adições, Orientação Vocacional, Alta Competição e Conformidade UE.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3 py-2 text-xs bg-[#0C1524] border border-slate-800 rounded-lg text-slate-300">
                  <TrendingUp className="w-3.5 h-3.5 text-[#00B4FF]" />
                  <span className="sr-only">Coorte Metrológica</span>
                  <select
                    aria-label="Coorte Metrológica"
                    value={metrologyCohort}
                    onChange={(e) => setMetrologyCohort(e.target.value as MetrologyCohortId)}
                    className="bg-transparent text-white font-medium focus:outline-none cursor-pointer"
                  >
                    {Object.values(METROLOGY_COHORTS).map((c) => (
                      <option key={c.id} value={c.id} className="bg-[#0C1524] text-white">
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={handleExportJSON}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#0C1524] hover:bg-[#132138] text-slate-100 border border-slate-800 rounded-lg"
                >
                  <FileJson className="w-3.5 h-3.5 text-[#00B4FF]" />
                  Descarregar JSON
                </button>
                <button
                  type="button"
                  onClick={() => setSessions([])}
                  className="px-4 py-2 text-xs font-medium text-rose-300 bg-rose-950/40 hover:bg-rose-900/50 border border-rose-900/60 rounded-lg"
                >
                  Limpar Registos
                </button>
              </div>
            </div>

            {/* Clinical Metrology Audit Panel */}
            <section className="p-5 rounded-xl bg-[#0B1422] border border-slate-800 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
                    Painel de Auditoria Metrológica · {metrologyAudit.cohort.shortLabel}
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{metrologyAudit.cohort.clinicalFocus}</p>
                </div>
                <div className="flex items-center gap-6 text-xs font-mono">
                  <div>
                    <div className="text-slate-400">Potencial Global</div>
                    <div className="text-xl font-bold text-[#00B4FF] tabular-nums">
                      {metrologyAudit.globalPotentialIndex !== null
                        ? `PR ${metrologyAudit.globalPotentialIndex}`
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">CV% Médio (Estab.)</div>
                    <div className="text-xl font-bold text-white tabular-nums">
                      {metrologyAudit.meanCvPct !== null ? `${metrologyAudit.meanCvPct}%` : '—'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {metrologyAudit.domains.map((dom) => (
                  <div key={dom.key} className="p-3.5 rounded-lg bg-[#070E1A] border border-slate-800 flex flex-col gap-1">
                    <div className="text-xs font-medium text-slate-200">{dom.label}</div>
                    <div className="text-lg font-mono font-bold text-[#00B4FF] tabular-nums">
                      {dom.meanPercentile !== null ? `PR ${dom.meanPercentile}` : 'Sem dados'}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {dom.sessionsCount} prova(s)
                      {dom.longitudinalDeltaPct !== null && (
                        <span
                          className={`ml-2 ${
                            dom.longitudinalDeltaPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          Δ {dom.longitudinalDeltaPct >= 0 ? '+' : ''}
                          {dom.longitudinalDeltaPct}%
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {metrologyAudit.clinicalFlags.length > 0 && (
                <div className="p-3.5 rounded-lg bg-amber-950/30 border border-amber-800/60 flex flex-col gap-1">
                  <div className="text-xs font-mono font-semibold text-amber-300 uppercase">
                    Indicadores Clínicos / Metrológicos Sinalizados
                  </div>
                  {metrologyAudit.clinicalFlags.map((flag, i) => (
                    <div key={i} className="text-xs text-amber-100">
                      • {flag}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <div className="bg-[#0B1422] border border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-[#08101C] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-4">Hora</th>
                      <th className="py-3 px-4">Módulo</th>
                      <th className="py-3 px-4">Métrica Principal</th>
                      <th className="py-3 px-4">Detalhe</th>
                      <th className="py-3 px-4 text-right">Precisão</th>
                      <th className="py-3 px-4">Metrologia (Z / PR)</th>
                      <th className="py-3 px-4">Parecer {activeProfile.code} ({driverGroup})</th>
                      <th className="py-3 px-4">Entrada</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-sm">
                    {sessions.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-sm text-slate-400">
                          Sem sessões registadas. Execute um teste na Consola para gerar medições.
                        </td>
                      </tr>
                    ) : (
                      sessions.map((s) => {
                        const evalRes = evaluateLegalCompliance(s, activeProfile, driverGroup);
                        const metroRes = computeSessionMetrology(s, metrologyCohort);
                        return (
                          <tr key={s.id} className="hover:bg-slate-900/40">
                            <td className="py-3 px-4 font-mono text-xs text-slate-400 whitespace-nowrap tabular-nums">
                              {new Date(s.timestampIso).toLocaleString('pt-PT')}
                            </td>
                            <td className="py-3 px-4 font-medium text-slate-100">{s.testName}</td>
                            <td className="py-3 px-4 font-mono text-sm font-semibold text-[#00B4FF] tabular-nums">
                              {s.primaryMetricValue}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-300 tabular-nums">
                              {s.secondaryMetricValue}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs text-emerald-400 tabular-nums">
                              {s.accuracyPct.toFixed(1)}%
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-cyan-300 whitespace-nowrap tabular-nums">
                              Z={metroRes.zScore >= 0 ? '+' : ''}
                              {metroRes.zScore} · PR {metroRes.percentileRank}
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <span
                                className={`font-mono font-semibold ${
                                  evalRes.compliant ? 'text-emerald-400' : 'text-amber-400'
                                }`}
                              >
                                {evalRes.compliant ? 'APTO' : 'REVER'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-400">{s.inputSource}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

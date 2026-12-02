import { useEffect } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Gamepad2,
  Info,
  Play,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import {
  ADDICTION_CUE_DOMAIN_SPECS,
  DIGITAL_BAITS_BY_CONTEXT,
  type AddictionCueCategory,
  type DigitalCompulsionContext,
} from '../utils/clinicalTestsLogic';
import {
  getBriefingOption,
  TEST_BRIEFINGS,
  type TestLaunchConfig,
} from '../data/testBriefings';
import type { TestId } from '../utils/diagnostics';

interface TestBriefingBannerProps {
  testId: TestId;
  config: TestLaunchConfig;
  onChangeConfig: (next: TestLaunchConfig) => void;
  onStart: () => void;
  onBack: () => void;
}

const CUE_CATEGORIES: AddictionCueCategory[] = [
  'Substâncias Lícitas',
  'Substâncias Ilícitas',
  'Comportamentais & Ecrãs',
  'Controlo',
];

const DIGITAL_CONTEXTS: Array<{ id: DigitalCompulsionContext; label: string }> = [
  { id: 'screens_social', label: 'Ecrãs & Redes Sociais' },
  { id: 'gaming', label: 'Videojogos (PC / Mobile)' },
  { id: 'online_shopping', label: 'Compras Online' },
  { id: 'compulsive_habits', label: 'Condutas Repetitivas' },
];

export function TestBriefingBanner({
  testId,
  config,
  onChangeConfig,
  onStart,
  onBack,
}: TestBriefingBannerProps) {
  const spec = TEST_BRIEFINGS[testId];
  const activeOpt = getBriefingOption(testId, config.mode);

  const selectedCueSpec = ADDICTION_CUE_DOMAIN_SPECS.find(
    (d) => d.id === config.cueDomain
  );
  const activeCueCategory: AddictionCueCategory =
    selectedCueSpec?.category ?? 'Comportamentais & Ecrãs';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onBack();
      } else if (
        e.key === 'Enter' &&
        document.activeElement?.tagName !== 'BUTTON' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack, onStart]);

  const hasSubOptions =
    Boolean(spec.supportsPedalsToggle) ||
    Boolean(spec.supportsTenColorsToggle) ||
    (Boolean(spec.supportsAddictionCueDomain) && activeOpt.id === 'stroop') ||
    (Boolean(spec.supportsDigitalContext) && activeOpt.id === 'notification_hijack');

  const showOptionsSection = spec.options.length > 1 || hasSubOptions;

  let dynamicInstructions = activeOpt.instructions;
  let dynamicControls = activeOpt.controls;

  if (spec.supportsPedalsToggle) {
    dynamicInstructions += config.includePedals
      ? ' Os pedais sem fios (Esquerdo/Direito) estão ATIVOS nesta sessão.'
      : ' Modo apenas muralha superior (pedais desativados).';
  }
  if (spec.supportsTenColorsToggle) {
    dynamicControls = config.useAllTenColors
      ? '10 Botões 22mm (Teclas [1]–[0]) · Paleta completa ativa'
      : activeOpt.controls;
  }
  if (spec.supportsAddictionCueDomain && activeOpt.id === 'stroop' && selectedCueSpec) {
    dynamicInstructions += ` Perfil aditivo selecionado: ${selectedCueSpec.category} — ${selectedCueSpec.label} (${selectedCueSpec.targetAudience}).`;
  }
  if (spec.supportsDigitalContext && activeOpt.id === 'notification_hijack') {
    const ctxInfo = DIGITAL_BAITS_BY_CONTEXT[config.digitalContext];
    dynamicInstructions += ` Contexto de iscos digitais selecionado: ${ctxInfo.label}.`;
  }

  return (
    <div
      data-testid="test-briefing-banner"
      className="max-w-5xl mx-auto w-full flex flex-col gap-5"
    >
      {/* Top Briefing Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 bg-[#0C1524] border border-slate-800 rounded-xl">
        <div className="flex flex-wrap items-center gap-3">
          <span className="px-2.5 py-1 text-xs font-mono font-semibold rounded bg-[#00B4FF]/15 text-[#00B4FF] border border-[#00B4FF]/30">
            Módulo {spec.code}
          </span>
          <h2 className="text-lg font-semibold text-white">{spec.title}</h2>
          <span className="text-xs font-mono text-slate-400">
            · Preparação Pré-Teste
          </span>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Voltar ao Menu (Esc)
        </button>
      </div>

      {/* Step 1: Prominent Options / Mode & Profile Selector BEFORE Start */}
      {showOptionsSection && (
        <section className="p-5 rounded-xl bg-[#0B1422] border border-slate-800 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
              <SlidersHorizontal className="w-4 h-4" />
              <span>1. Opções e Configuração da Prova</span>
            </div>
            <span className="text-xs text-slate-400">
              Escolha a variante antes de iniciar o cronómetro
            </span>
          </div>

          {spec.options.length > 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {spec.options.map((opt) => {
                const selected = opt.id === activeOpt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        mode: opt.id,
                      })
                    }
                    className={`text-left p-4 rounded-xl border transition-colors flex flex-col justify-between gap-2 ${
                      selected
                        ? 'bg-[#12243E] border-[#00B4FF] shadow-sm'
                        : 'bg-[#070E1A] border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-white leading-snug">
                          {opt.label}
                        </div>
                        <div className="text-[11px] font-mono text-[#00B4FF] mt-0.5">
                          {opt.shortTag}
                        </div>
                      </div>
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          selected ? 'text-[#00B4FF]' : 'text-slate-700'
                        }`}
                      />
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {opt.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* Secondary Configuration Modifiers */}
          {spec.supportsPedalsToggle && (
            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-300">
                Configuração de Hardware (Muralha 60mm):
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeConfig({ ...config, includePedals: true })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    config.includePedals
                      ? 'bg-[#00B4FF] border-[#00B4FF] text-slate-950 font-semibold'
                      : 'bg-[#070E1A] border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  5 Pods + 2 Pedais BLE (7 Nós)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeConfig({ ...config, includePedals: false })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    !config.includePedals
                      ? 'bg-[#00B4FF] border-[#00B4FF] text-slate-950 font-semibold'
                      : 'bg-[#070E1A] border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  Apenas 5 Pods Superiores
                </button>
              </div>
            </div>
          )}

          {spec.supportsTenColorsToggle && (
            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-300">
                Paleta de Botões 22mm (Mesa ESP32-C3):
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeConfig({ ...config, useAllTenColors: false })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    !config.useAllTenColors
                      ? 'bg-[#00B4FF] border-[#00B4FF] text-slate-950 font-semibold'
                      : 'bg-[#070E1A] border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  5 Cores Base (Padrão)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeConfig({ ...config, useAllTenColors: true })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    config.useAllTenColors
                      ? 'bg-amber-400 border-amber-400 text-slate-950 font-semibold'
                      : 'bg-[#070E1A] border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  10 Cores Completas (Alta Carga)
                </button>
              </div>
            </div>
          )}

          {spec.supportsAddictionCueDomain && activeOpt.id === 'stroop' && (
            <div className="pt-3 border-t border-slate-800/80 flex flex-col gap-3">
              <div className="text-xs text-slate-300">
                Perfil Clínico de Pistas / Craving (11 Domínios):
              </div>
              <div className="flex flex-wrap gap-2">
                {CUE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      const firstInCat = ADDICTION_CUE_DOMAIN_SPECS.find(
                        (d) => d.category === cat
                      );
                      if (firstInCat) {
                        onChangeConfig({ ...config, cueDomain: firstInCat.id });
                      }
                    }}
                    className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                      activeCueCategory === cat
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                        : 'bg-[#070E1A] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {ADDICTION_CUE_DOMAIN_SPECS.filter(
                  (d) => d.category === activeCueCategory
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, cueDomain: d.id })}
                    className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                      config.cueDomain === d.id
                        ? 'bg-[#00B4FF] border-[#00B4FF] text-slate-950 font-semibold'
                        : 'bg-[#070E1A] border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {spec.supportsDigitalContext && activeOpt.id === 'notification_hijack' && (
            <div className="pt-3 border-t border-slate-800/80 flex flex-col gap-2">
              <div className="text-xs text-slate-300">
                Contexto de Dependência Comportamental / Ecrãs:
              </div>
              <div className="flex flex-wrap gap-2">
                {DIGITAL_CONTEXTS.map((ctx) => (
                  <button
                    key={ctx.id}
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...config, digitalContext: ctx.id })
                    }
                    className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                      config.digitalContext === ctx.id
                        ? 'bg-[#00B4FF] border-[#00B4FF] text-slate-950 font-semibold'
                        : 'bg-[#070E1A] border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {ctx.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Step 2: Contextual Explanation Banner Tied Directly to Selected Option */}
      <section className="p-6 rounded-xl bg-[#070E1A] border border-[#00B4FF]/45 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <Info className="w-5 h-5 text-[#00B4FF] shrink-0" />
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#00B4FF]">
                {showOptionsSection
                  ? '2. Explicação da Opção Selecionada'
                  : 'Explicação do Teste & Instruções'}
              </div>
              <h3 className="text-base font-semibold text-white">
                {activeOpt.label}
              </h3>
            </div>
          </div>
          <span className="px-3 py-1 text-xs font-mono rounded-md bg-slate-900 border border-slate-700 text-cyan-300">
            {activeOpt.shortTag}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 p-4 rounded-xl bg-[#0C1524] border border-slate-800 flex flex-col gap-2">
            <div className="text-xs font-mono uppercase tracking-wider text-amber-300">
              Instruções de Execução (Para o Avaliado)
            </div>
            <p className="text-sm text-slate-100 leading-relaxed">
              {dynamicInstructions}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#0C1524] border border-slate-800 flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-slate-400">
              <Target className="w-3.5 h-3.5 text-[#00B4FF]" />
              <span>Objetivo Avaliado</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {activeOpt.objective}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="px-4 py-3 rounded-lg bg-[#0C1524] border border-slate-800 flex items-center gap-3">
            <Gamepad2 className="w-4 h-4 text-[#00B4FF] shrink-0" />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400">
                Comandos / Hardware
              </div>
              <div className="text-xs font-medium text-slate-200 mt-0.5">
                {dynamicControls}
              </div>
            </div>
          </div>
          <div className="px-4 py-3 rounded-lg bg-[#0C1524] border border-slate-800 flex items-center gap-3">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400">
                Duração / Estrutura
              </div>
              <div className="text-xs font-medium text-slate-200 mt-0.5">
                {activeOpt.durationOrTrials}
              </div>
            </div>
          </div>
        </div>

        {/* Step 3: Clear Start CTA ("Pronto para começar?") */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80">
          <div className="text-xs text-slate-400">
            O cronómetro e os estímulos só arrancam após confirmar o início da prova.
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-3 text-xs font-medium text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              data-testid="briefing-start-button"
              onClick={onStart}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-bold text-slate-950 bg-[#00B4FF] hover:bg-[#33C4FF] rounded-xl shadow-lg shadow-cyan-500/20 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              Pronto para começar? — Iniciar Prova
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

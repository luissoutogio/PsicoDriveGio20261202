import { CheckCircle2, Globe2, Layers, Scale, ShieldCheck } from 'lucide-react';
import {
  CLINICAL_ADDICTION_SUPPORT_MATRIX,
  COMPETITOR_COMPARISON_MATRIX,
  COUNTRY_LIST,
  COUNTRY_PROFILES,
  EU_BASE_DIRECTIVES,
  EU_SECTOR_MATRIX,
  type CountryCode,
} from '../data/euCompliance';
import { RoadSignSvg } from './RoadSignSvg';
import { ROAD_SIGNS } from '../utils/diagnostics';

interface LegislationComplianceViewProps {
  countryCode: CountryCode;
  onSelectCountry: (code: CountryCode) => void;
}

export function LegislationComplianceView({
  countryCode,
  onSelectCountry,
}: LegislationComplianceViewProps) {
  const profile = COUNTRY_PROFILES[countryCode];
  const warningSign = ROAD_SIGNS.find((s) => s.id === 'perigo')!;
  const stopSign = ROAD_SIGNS.find((s) => s.id === 'stop')!;
  const proibSign = ROAD_SIGNS.find((s) => s.id === 'proib')!;

  return (
    <div className="flex flex-col gap-8">
      {/* Header & Country Selector Strip */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Legislação Europeia, Certificação &amp; Código da Estrada
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Adaptação regulamentar multi-país (Diretiva 2006/126/CE, RED 2014/53/EU, MDR 2017/745) e variações nacionais de sinalização rodoviária.
            </p>
          </div>
          <div className="text-xs font-mono text-[#00B4FF] flex items-center gap-2">
            <Globe2 className="w-4 h-4" />
            Perfil Ativo: {profile.nativeName} ({profile.code}) · {profile.languageName}
          </div>
        </div>

        {/* Country Selection Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {COUNTRY_LIST.map((c) => {
            const active = c.code === countryCode;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => onSelectCountry(c.code)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  active
                    ? 'bg-[#12223A] border-[#00B4FF] text-white'
                    : 'bg-[#0B1422] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-mono font-bold text-[#00B4FF]">{c.code}</div>
                <div className="text-sm font-semibold mt-0.5 truncate">{c.nativeName}</div>
                <div className="text-[11px] text-slate-400 truncate">{c.languageName}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Country Regulatory Dossier */}
      <section className="bg-[#0B1422] border border-slate-800 rounded-xl p-6 flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
              Enquadramento Nacional · {profile.code}
            </div>
            <h2 className="text-xl font-bold text-white mt-1">
              {profile.name} ({profile.nativeName}) — {profile.authority}
            </h2>
            <p className="text-sm text-slate-300 mt-1">{profile.primaryLaw}</p>
          </div>

          <div className="flex flex-wrap gap-3 text-xs font-mono">
            <div className="px-3.5 py-2 rounded-lg bg-[#070E1A] border border-slate-800">
              <div className="text-slate-400">Grupo 1 Máx.</div>
              <div className="text-base font-semibold text-white tabular-nums">
                {profile.thresholds.maxMeanReactionMsGroup1} ms
              </div>
            </div>
            <div className="px-3.5 py-2 rounded-lg bg-[#070E1A] border border-slate-800">
              <div className="text-slate-400">Grupo 2 Máx.</div>
              <div className="text-base font-semibold text-[#00B4FF] tabular-nums">
                {profile.thresholds.maxMeanReactionMsGroup2} ms
              </div>
            </div>
            <div className="px-3.5 py-2 rounded-lg bg-[#070E1A] border border-slate-800">
              <div className="text-slate-400">Precisão Mín.</div>
              <div className="text-base font-semibold text-emerald-400 tabular-nums">
                {profile.thresholds.minPrecisionPct}%
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Legal Requirements */}
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Obrigatoriedade por Grupos</h3>
              <p className="text-sm text-slate-300 mt-1 leading-relaxed">
                {profile.driverGroupsSummary}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">Domínios Avaliados Exigidos</h3>
              <ul className="mt-2 flex flex-col gap-1.5 text-sm text-slate-300">
                {profile.requiredDomains.map((dom, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#00B4FF] shrink-0 mt-0.5" />
                    <span>{dom}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">Requisitos de Certificação Local</h3>
              <ul className="mt-2 flex flex-col gap-1.5 text-xs font-mono text-slate-300">
                {profile.certificationStandards.map((std, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{std}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Highway Code & Localized Road Signage Preview */}
          <div className="bg-[#070E1A] border border-slate-800 rounded-xl p-5 flex flex-col gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-[#00B4FF]">
                Código da Estrada &amp; Sinalização ({profile.code})
              </div>
              <div className="text-sm font-semibold text-white mt-1">{profile.highwayCodeRef}</div>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{profile.signageNotes}</p>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="flex flex-col items-center text-center gap-2 p-3 rounded-lg bg-[#0B1422] border border-slate-800">
                <RoadSignSvg sign={stopSign} size={84} warningBg={profile.warningBg} />
                <span className="text-[11px] text-slate-200 leading-tight">{profile.localizedSigns.stop}</span>
              </div>
              <div className="flex flex-col items-center text-center gap-2 p-3 rounded-lg bg-[#0B1422] border border-slate-800">
                <RoadSignSvg sign={proibSign} size={84} warningBg={profile.warningBg} />
                <span className="text-[11px] text-slate-200 leading-tight">{profile.localizedSigns.proib}</span>
              </div>
              <div className="flex flex-col items-center text-center gap-2 p-3 rounded-lg bg-[#0B1422] border border-slate-800">
                <RoadSignSvg sign={warningSign} size={84} warningBg={profile.warningBg} />
                <span className="text-[11px] text-slate-200 leading-tight">{profile.localizedSigns.perigo}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* EU Directives & Hardware Certification Matrix */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Scale className="w-5 h-5 text-[#00B4FF]" />
          <h2 className="text-lg font-semibold text-white">
            Diretivas Europeias para Certificação do Sistema ESP32 + Software
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EU_BASE_DIRECTIVES.map((dir) => (
            <div key={dir.code} className="p-5 rounded-xl bg-[#0B1422] border border-slate-800">
              <div className="text-xs font-mono text-[#00B4FF]">{dir.scope}</div>
              <h3 className="text-base font-semibold text-white mt-1">{dir.code}</h3>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">{dir.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Multi-Sector EU Coverage Matrix (PsicoDrive + Conventional Site Written Tests) */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#00B4FF]" />
            <h2 className="text-lg font-semibold text-white">
              Matriz Multi-Setorial UE: PsicoDrive Suite + Provas Escritas do Site
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Cobertura integral em 12 setores clínicos, ocupacionais e regulamentados
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {EU_SECTOR_MATRIX.map((item) => {
            const isFullHw = item.coverageStatus === 'Coberto 100% (Hardware + Suite)';
            return (
              <div
                key={item.id}
                className="p-5 rounded-xl bg-[#0B1422] border border-slate-800 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <div className="text-xs font-mono text-[#00B4FF]">{item.countriesRef}</div>
                    <h3 className="text-base font-semibold text-white mt-0.5">{item.sector}</h3>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded text-[11px] font-mono border whitespace-nowrap ${
                      isFullHw
                        ? 'bg-emerald-950/50 border-emerald-800 text-emerald-300'
                        : 'bg-[#070E1A] border-[#00B4FF]/40 text-[#00B4FF]'
                    }`}
                  >
                    {item.coverageStatus}
                  </span>
                </div>

                <div className="text-xs text-slate-400">{item.legalBasis}</div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-lg bg-[#070E1A] border border-slate-800">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 mb-1.5">
                      Bateria Digital &amp; Hardware PsicoDrive
                    </div>
                    <ul className="flex flex-col gap-1 text-xs text-slate-200">
                      {item.requiredDigitalBattery.map((b, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 rounded-lg bg-[#070E1A] border border-slate-800">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300 mb-1.5">
                      Complemento: Provas Escritas no Site
                    </div>
                    <ul className="flex flex-col gap-1 text-xs text-slate-300">
                      {item.conventionalPaperSiteTests.map((t, idx) => (
                        <li key={idx} className="leading-snug">
                          • {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Competitive Differentiation Table: PsicoDrive vs Conventional Systems */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#00B4FF]" />
          <h2 className="text-lg font-semibold text-white">
            Diferenciação Arquitetural de Mercado: Sistemas Convencionais vs PsicoDrive
          </h2>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0B1422]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#070E1A] text-xs font-mono uppercase tracking-wider text-slate-300">
                <th className="py-3.5 px-4">Critério Técnico / Económico</th>
                <th className="py-3.5 px-4">Consolas CRC Proprietárias (Consola Fechada)</th>
                <th className="py-3.5 px-4">Plataformas Desktop Modulares (PC + Dongle)</th>
                <th className="py-3.5 px-4 text-[#00B4FF]">PsicoDrive Suite v2.0</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-xs sm:text-sm">
              {COMPETITOR_COMPARISON_MATRIX.map((row) => (
                <tr key={row.dimension} className="hover:bg-[#070E1A]/60 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                    {row.dimension}
                  </td>
                  <td className="py-3.5 px-4 text-slate-300">{row.crcLegacySystems}</td>
                  <td className="py-3.5 px-4 text-slate-300">{row.modularDesktopPlatforms}</td>
                  <td className="py-3.5 px-4 text-emerald-300 font-medium">{row.psicoDrive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {/* Clinical Psychology & Addiction Coverage Matrix (Hardware + Software + Boundaries) */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Alcance Técnico para Psicólogos em Adições (Substâncias Lícitas/Ilícitas &amp; Comportamentais/Ecrãs)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Mapeamento objetivo do papel do hardware ESP32, dos biomarcadores metrológicos e dos limites clínicos complementados pelas escalas do Site.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0B1422]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#070E1A] text-xs font-mono uppercase tracking-wider text-slate-300">
                <th className="py-3.5 px-4">Tipologia Clínica</th>
                <th className="py-3.5 px-4">Suporte Hardware PsicoDrive</th>
                <th className="py-3.5 px-4">Metrologia Software (Suite)</th>
                <th className="py-3.5 px-4">Fronteira &amp; Complemento Site</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-xs">
              {CLINICAL_ADDICTION_SUPPORT_MATRIX.map((row) => (
                <tr key={row.id} className="hover:bg-[#070E1A]/60 transition-colors align-top">
                  <td className="py-3.5 px-4">
                    <div className="font-mono text-[11px] text-[#00B4FF]">{row.group}</div>
                    <div className="font-semibold text-white mt-0.5">{row.substancesOrBehaviors}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300 leading-relaxed">{row.hardwareSupport}</td>
                  <td className="py-3.5 px-4 text-emerald-300 leading-relaxed">{row.softwareMetrology}</td>
                  <td className="py-3.5 px-4 text-slate-400 leading-relaxed">{row.scopeBoundaryAndSiteComplement}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

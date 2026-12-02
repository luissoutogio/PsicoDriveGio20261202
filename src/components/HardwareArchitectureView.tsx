import { useMemo, useState } from 'react';
import { AlertTriangle, BatteryCharging, Cpu, Search, Wifi } from 'lucide-react';
import {
  HARDWARE_SUBSYSTEMS,
  REAL_BOM_ITEMS,
  type SubsystemId,
} from '../data/hardwareBom';

export function HardwareArchitectureView() {
  const [activeSubsystem, setActiveSubsystem] = useState<SubsystemId>('mesa');
  const [supplierFilter, setSupplierFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const selectedNode = useMemo(
    () => HARDWARE_SUBSYSTEMS.find((s) => s.id === activeSubsystem) || HARDWARE_SUBSYSTEMS[0],
    [activeSubsystem]
  );

  const suppliers = ['ALL', 'NKON', 'Otronic', 'TME', 'Farnell', 'Castro Electrónica', 'AliExpress'];

  const filteredBom = useMemo(() => {
    return REAL_BOM_ITEMS.filter((item) => {
      if (supplierFilter !== 'ALL' && item.supplier !== supplierFilter) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.role.toLowerCase().includes(q) ||
        item.supplier.toLowerCase().includes(q)
      );
    });
  }, [searchTerm, supplierFilter]);

  return (
    <div className="flex flex-col gap-8">
      {/* Architecture Topology Selector */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">
              01. Arquitetura 100% XIAO ESP32-C3 · Wi-Fi / BLE (Sem Placas USB Legadas e Sem Cabos)
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              5× XIAO ESP32-C3 no sistema completo: Mesa 10.1&quot;, Muralha 60mm em peça única (5–8× Dome 60mm), Aro, Barra e Pedais, com caixas impressas na BambuLab X2D.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5 text-[#00B4FF]" />
              5× XIAO ESP32-C3 ESP-NOW
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
              JGNE 18650 3.2V + TP5000
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-[#0B1422] border border-slate-800">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Microcontroladores</div>
            <div className="text-lg font-mono font-semibold text-white mt-1 tabular-nums">5× XIAO ESP32-C3</div>
            <div className="text-xs text-slate-400 mt-0.5">1 Mesa + 1 Muralha 60mm + 3 Periféricos</div>
          </div>
          <div className="p-4 rounded-xl bg-[#0B1422] border border-slate-800">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Mesa de Controlo</div>
            <div className="text-lg font-mono font-semibold text-emerald-400 mt-1 tabular-nums">10× 22mm + 2× Joy</div>
            <div className="text-xs text-slate-400 mt-0.5">3× PCF8574 + 2× LAS0-K-40C43</div>
          </div>
          <div className="p-4 rounded-xl bg-[#0B1422] border border-slate-800">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Muralha 60mm (Peça Única)</div>
            <div className="text-lg font-mono font-semibold text-[#00B4FF] mt-1 tabular-nums">5–8× Dome 60mm</div>
            <div className="text-xs text-slate-400 mt-0.5">1× XIAO C3 + Caixa BambuLab X2D</div>
          </div>
          <div className="p-4 rounded-xl bg-[#0B1422] border border-slate-800">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Aro, Barra &amp; Pedais</div>
            <div className="text-lg font-mono font-semibold text-white mt-1">100% Wi-Fi / BLE</div>
            <div className="text-xs text-slate-400 mt-0.5">Continuidade nos tubos · Sem RJ45</div>
          </div>
        </div>

        {/* 5 Subsystem Interactive Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {HARDWARE_SUBSYSTEMS.map((node) => {
            const isSelected = node.id === activeSubsystem;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setActiveSubsystem(node.id)}
                className={`text-left p-4 rounded-xl border transition-colors duration-75 ${
                  isSelected
                    ? 'bg-[#12223A] border-[#00B4FF] text-white'
                    : 'bg-[#0B1422] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-mono uppercase tracking-wider text-[#00B4FF] mb-1">
                  {node.id === 'parede_f1' ? 'muralha 60mm' : node.id.replace('_', ' ')}
                </div>
                <div className="text-sm font-semibold leading-snug">{node.title}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Subsystem Spec & Pinout Matrix */}
        <div className="bg-[#0B1422] border border-slate-800 rounded-xl p-6 flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-800">
            <div>
              <h3 className="text-lg font-semibold text-white">{selectedNode.title}</h3>
              <p className="text-sm text-slate-400 mt-1">{selectedNode.subtitle}</p>
            </div>
            <div className="flex flex-col sm:items-end gap-1 text-xs font-mono text-slate-300">
              <span className="inline-flex items-center gap-1.5 text-[#00B4FF]">
                <Cpu className="w-3.5 h-3.5" />
                {selectedNode.mcu}
              </span>
              <span className="text-slate-400">{selectedNode.protocol}</span>
              <span className="text-emerald-400">{selectedNode.powerSpec}</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Pino XIAO C3</th>
                  <th className="py-2.5 pr-4">Sinal</th>
                  <th className="py-2.5 pr-4">Ligação Física</th>
                  <th className="py-2.5">Nota Técnica</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {selectedNode.pins.map((row) => (
                  <tr key={row.pin} className="hover:bg-slate-900/40">
                    <td className="py-3 pr-4 font-mono text-xs text-[#00B4FF] whitespace-nowrap">{row.pin}</td>
                    <td className="py-3 pr-4 font-medium text-slate-200">{row.signal}</td>
                    <td className="py-3 pr-4 text-slate-300">{row.target}</td>
                    <td className="py-3 text-xs text-slate-400">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            {selectedNode.engineeringAlerts.map((alert, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 p-3.5 rounded-lg bg-amber-950/30 border border-amber-700/40 text-xs text-amber-100 leading-relaxed"
              >
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{alert}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Physical Buttons & Wireless Peripherals Gallery */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">
            02. Botões Físicos &amp; Periféricos Convertidos para XIAO ESP32-C3 (Sem Fios)
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Fotografias reais dos novos botões Dome 60mm (Pods Óticos), conjunto de 22mm (10 cores de mesa) e conversão sem cabos do Aro de Nervos e Barra de Equilíbrio.
          </p>
        </div>

        {/* New Dome 60mm + 22mm button photos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#0B1422] border border-[#00B4FF]/40 rounded-xl overflow-hidden flex flex-col">
            <img
              src="/assets/aistudio/image_c4513bf9.png"
              alt="Botão Dome 60mm iluminado para muralha de reflexos com pods óticos"
              className="w-full h-56 object-cover bg-slate-950"
            />
            <div className="p-4 flex flex-col gap-1">
              <div className="text-xs font-mono text-[#00B4FF]">Muralha Reflexos 60mm (Peça Única · 5 Cores Atuais)</div>
              <div className="text-sm font-semibold text-white">Botão Dome 60mm Iluminado + 1× XIAO ESP32-C3</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Todos os botões de 60mm ficam numa peça única impressa na BambuLab X2D, geridos por apenas 1× XIAO ESP32-C3 + 2× PCF8574 (entradas e LEDs) + LiFePO4 3.2V.
              </p>
            </div>
          </div>

          <div className="bg-[#0B1422] border border-[#00B4FF]/40 rounded-xl overflow-hidden flex flex-col">
            <img
              src="/assets/aistudio/image_33bef8e0.png"
              alt="Conjunto de botões arcade de 22mm com 10 cores para a mesa de controlo"
              className="w-full h-56 object-cover bg-slate-950"
            />
            <div className="p-4 flex flex-col gap-1">
              <div className="text-xs font-mono text-[#00B4FF]">Mesa de Controlo (10 Cores Disponíveis)</div>
              <div className="text-sm font-semibold text-white">Botões Arcade 22mm + PCF8574 (Sem Placas USB Legadas)</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Usados nos módulos de Memória Visual, Atenção às Cores, Decisão GO/NO-GO e navegação, lidos pelo XIAO ESP32-C3 Coordenador através do barramento I2C (D4/D5).
              </p>
            </div>
          </div>
        </div>

        {/* Converted v1.0 -> wireless peripherals */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#0B1422] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
            <img
              src="/assets/aistudio/image_3436221a.png"
              alt="Teste de Nervos físico com aro de alumínio moldado e haste com argola"
              className="w-full h-52 object-cover bg-slate-950"
            />
            <div className="p-4 flex flex-col gap-1">
              <div className="text-xs font-mono text-[#00B4FF]">Teste de Nervos Sem Fios</div>
              <div className="text-sm font-semibold text-white">XIAO ESP32-C3 D3 (GPIO 5)</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Sem cabo até à consola: XIAO ESP32-C3 e LiFePO4 3.2V na base do aro detetam o contacto da argola e transmitem por Wi-Fi/BLE em &lt; 2 ms.
              </p>
            </div>
          </div>

          <div className="bg-[#0B1422] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
            <img
              src="/assets/aistudio/image_d4e0a03d.png"
              alt="Barra arqueada do Teste de Equilíbrio convertida para operação sem cabo RJ45"
              className="w-full h-52 object-cover bg-slate-950"
            />
            <div className="p-4 flex flex-col gap-1">
              <div className="text-xs font-mono text-[#00B4FF]">Teste de Equilíbrio Sem Cabos</div>
              <div className="text-sm font-semibold text-white">Remoção do Cabo RJ45 → ESP-NOW</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                O antigo cabo espiral RJ45 da foto é substituído por um nó XIAO ESP32-C3 + LiFePO4 embutido, dando total liberdade à inclinação bimanual.
              </p>
            </div>
          </div>

          <div className="bg-[#0B1422] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
            <img
              src="/assets/aistudio/image_f0183c0b.png"
              alt="Dois tubos paralelos de alumínio do Teste de Equilíbrio e esfera metálica de aço"
              className="w-full h-52 object-cover bg-slate-950"
            />
            <div className="p-4 flex flex-col gap-1">
              <div className="text-xs font-mono text-[#00B4FF]">Deteção Esfera nos Tubos Paralelos</div>
              <div className="text-sm font-semibold text-white">Continuidade D3 + Telemetria BLE</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                A esfera metálica fecha o circuito entre as duas barras isoladas ligadas ao XIAO ESP32-C3, enviando Tempo em Equilíbrio e Eficiência (%) sem fios.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Real BOM Inventory from User Invoices */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">
              03. Inventário Real de Componentes (Faturas &amp; Novo Hardware XIAO C3)
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Material consolidado com XIAO ESP32-C3, 5× Dome 60mm, 10 cores 22mm, baterias LiFePO4 (NKON) e eletrónica Otronic/TME/Farnell.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar SKU, componente..."
              aria-label="Filtrar inventário de componentes"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#0B1422] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#00B4FF]"
            />
          </div>
        </div>

        {/* Supplier segmented filter */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0B1422] border border-slate-800 rounded-lg w-fit">
          {suppliers.map((sup) => (
            <button
              key={sup}
              type="button"
              onClick={() => setSupplierFilter(sup)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-75 whitespace-nowrap shrink-0 ${
                supplierFilter === sup
                  ? 'bg-[#00B4FF] text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {sup === 'ALL' ? 'Todos' : sup}
            </button>
          ))}
        </div>

        <div className="bg-[#0B1422] border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#08101C] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Fornecedor</th>
                  <th className="py-3 px-4">Ref / SKU</th>
                  <th className="py-3 px-4">Componente</th>
                  <th className="py-3 px-4 text-right">Qtd</th>
                  <th className="py-3 px-4">Função no PsicoDrive v2.0</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filteredBom.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-slate-400">
                      Nenhum componente corresponde ao filtro atual.
                    </td>
                  </tr>
                ) : (
                  filteredBom.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-900/40">
                      <td className="py-3 px-4 font-medium text-slate-200 whitespace-nowrap">{item.supplier}</td>
                      <td className="py-3 px-4 font-mono text-xs text-[#00B4FF] whitespace-nowrap">{item.sku}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-100">{item.name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{item.technicalNote}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-200 whitespace-nowrap tabular-nums">
                        {item.qty}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-300 leading-relaxed">{item.role}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

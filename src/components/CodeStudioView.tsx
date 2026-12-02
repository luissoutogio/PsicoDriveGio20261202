import { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { CODE_TEMPLATES } from '../data/codeTemplates';

export function CodeStudioView() {
  const [selectedId, setSelectedId] = useState(CODE_TEMPLATES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeFile = CODE_TEMPLATES.find((f) => f.id === selectedId) || CODE_TEMPLATES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      setCopiedId(activeFile.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  const handleDownload = () => {
    const blob = new Blob([activeFile.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-semibold text-white">
          Código-Fonte &amp; Firmware ESP32 — PsicoDrive Suite v2.0
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Código base Python/Pygame refatorado com o módulo completo de Memória Visual, exportação CSV/JSON, receptor UDP para ESP32 e firmwares Arduino para a Muralha 60mm (PCF8574) e Punhos/Pedais LiFePO4.
        </p>
      </div>

      {/* File Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {CODE_TEMPLATES.map((file) => {
          const isSelected = file.id === activeFile.id;
          return (
            <button
              key={file.id}
              type="button"
              onClick={() => setSelectedId(file.id)}
              className={`text-left p-3.5 rounded-xl border transition-colors duration-75 flex flex-col gap-1 ${
                isSelected
                  ? 'bg-[#12223A] border-[#00B4FF] text-white'
                  : 'bg-[#0B1422] border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#00B4FF] truncate">
                  <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                  {file.filename}
                </span>
                <span className="text-[10px] font-mono uppercase text-slate-400">
                  {file.language}
                </span>
              </div>
              <span className="text-xs font-medium text-slate-200 line-clamp-2">{file.title}</span>
            </button>
          );
        })}
      </div>

      {/* Active File Header & Code Display */}
      <div className="bg-[#0B1422] border border-slate-800 rounded-xl overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 px-5 py-4 border-b border-slate-800 bg-[#08101C]">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-white">{activeFile.title}</div>
            <p className="text-xs text-slate-400 mt-1">{activeFile.description}</p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedId === activeFile.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copiar Código
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#00B4FF] hover:bg-[#22C1FF] text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Descarregar {activeFile.filename}
            </button>
          </div>
        </div>

        <pre className="p-5 text-xs leading-relaxed font-mono text-slate-200 overflow-x-auto max-h-[560px] overflow-y-auto bg-[#060C16]">
          <code>{activeFile.code}</code>
        </pre>
      </div>
    </div>
  );
}

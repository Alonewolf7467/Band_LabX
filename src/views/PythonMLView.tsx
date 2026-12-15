import { Check, Code2, Copy, Download, FileCode2 } from 'lucide-react';
import { useState } from 'react';
import { PYTHON_ML_FILES } from '../data/pythonSuite';

export function PythonMLView() {
  const [activeFileId, setActiveFileId] = useState(PYTHON_ML_FILES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeFile =
    PYTHON_ML_FILES.find((f) => f.id === activeFileId) ?? PYTHON_ML_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedId(activeFile.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback copy if clipboard restricted
      const ta = document.createElement('textarea');
      ta.value = activeFile.content;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedId(activeFile.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const downloadTextFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadBundle = () => {
    const combined = PYTHON_ML_FILES.map(
      (f) =>
        `${'='.repeat(78)}\nFILE: ${f.filename}\n${'='.repeat(78)}\n${f.content}\n`
    ).join('\n');
    downloadTextFile('BandLab_X_Python_ML_Suite.txt', combined);
  };

  return (
    <div className="flex flex-col gap-6 px-6 py-7 sm:px-10 lg:px-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/12 pb-5">
        <div>
          <div className="text-xs text-sky-300">
            Desktop Source Code · PySide6 Glassmorphism · OpenCV · MediaPipe · scikit-learn · sounddevice
          </div>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-white">
            BandLab_X Python ML Suite
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Full-fledged local Python application source code mirroring every feature of the live
            web studio—ready to copy or download and run natively with Python 3.10+.
          </p>
        </div>

        <button
          type="button"
          data-hand-interactive="true"
          data-hand-label="Download Full Python Bundle"
          onClick={handleDownloadBundle}
          className="flex min-h-[42px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#0B1217] transition-transform hover:bg-slate-100 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>Download All Files</span>
        </button>
      </div>

      {/* File Tabs + Code Viewer */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Sidebar Module List */}
        <div className="glass-panel flex flex-col gap-1.5 rounded-[22px] p-3 lg:col-span-4 xl:col-span-3">
          {PYTHON_ML_FILES.map((file) => {
            const isSelected = file.id === activeFile.id;
            return (
              <button
                key={file.id}
                type="button"
                data-hand-interactive="true"
                data-hand-label={`Open ${file.filename}`}
                onClick={() => setActiveFileId(file.id)}
                className={`flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-left transition-colors ${
                  isSelected
                    ? 'bg-white text-[#0B1217]'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <FileCode2
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    isSelected ? 'text-[#0B1217]' : 'text-sky-300'
                  }`}
                />
                <div className="min-w-0">
                  <div className="truncate font-mono text-xs font-semibold">{file.filename}</div>
                  <div
                    className={`mt-0.5 line-clamp-2 text-[11px] ${
                      isSelected ? 'text-slate-700' : 'text-slate-400'
                    }`}
                  >
                    {file.summary}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Code Viewport */}
        <div className="glass-panel-dark flex min-w-0 flex-col overflow-hidden rounded-[22px] lg:col-span-8 xl:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <Code2 className="h-4 w-4 text-sky-300" />
              <span className="font-mono text-sm font-semibold text-white">
                {activeFile.filename}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-hand-interactive="true"
                data-hand-label={`Copy ${activeFile.filename}`}
                onClick={() => void handleCopy()}
                className="glass-button flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap"
              >
                {copiedId === activeFile.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                type="button"
                data-hand-interactive="true"
                data-hand-label={`Download ${activeFile.filename}`}
                onClick={() => downloadTextFile(activeFile.filename, activeFile.content)}
                className="flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1217] hover:bg-slate-100 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </button>
            </div>
          </div>

          <pre className="max-h-[540px] overflow-auto p-5 font-mono text-xs leading-relaxed text-slate-200">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}

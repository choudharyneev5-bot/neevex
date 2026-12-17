import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Download,
  FileCode2,
  FileJson,
  FolderUp,
  History,
  Trash2,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { useAuth } from '../context/AuthContext';
import {
  FirestoreJsonExportRecord,
  listUserJsonExports,
  saveJsonExportRecord,
} from '../services/firestoreSync';
import {
  ConvertedFileItem,
  convertBrowserFileToJson,
  convertTextContentToJson,
} from '../utils/fileToJson';

const SAMPLE_CSV = `service,channel,monthlyBudgetUSD,targetROAS
Search Engine Optimization,Organic Search,2500,4.8x
Google Ads Management,Paid Search,4000,5.2x
Meta Ads Acquisition,Paid Social,3200,3.9x
Website Development,Conversion Web,6000,6.1x`;

export function JsonStudioPage() {
  const { firebaseUser, dbUser, token } = useAuth();
  const [items, setItems] = useState<ConvertedFileItem[]>(() => [
    convertTextContentToJson('sample-campaigns.csv', SAMPLE_CSV, 'text/csv'),
  ]);
  const [pasteName, setPasteName] = useState('custom-data.csv');
  const [pasteText, setPasteText] = useState(SAMPLE_CSV);
  const [copied, setCopied] = useState(false);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<FirestoreJsonExportRecord[]>([]);

  useEffect(() => {
    if (!firebaseUser) {
      setHistory([]);
      return;
    }
    void listUserJsonExports()
      .then(setHistory)
      .catch(() => {});
  }, [firebaseUser]);

  const jsonOutputObject =
    items.length === 1
      ? items[0]
      : {
          convertedAt: new Date().toISOString(),
          totalFiles: items.length,
          files: items,
        };

  const formattedJson = JSON.stringify(jsonOutputObject, null, 2);

  async function handleFilesSelected(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    try {
      const converted = await Promise.all(
        Array.from(fileList).map((f) => convertBrowserFileToJson(f))
      );
      setItems(converted);
      if (firebaseUser) {
        await saveJsonExportRecord({
          fileName:
            converted.length === 1
              ? converted[0].name
              : `${converted.length}-files-bundle.json`,
          sourceFormat:
            converted.length === 1 ? converted[0].detectedFormat : 'multi-file',
          recordCount: converted.reduce((acc, item) => acc + item.recordCount, 0),
        });
        const updated = await listUserJsonExports();
        setHistory(updated);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to convert selected files.');
    }
  }

  async function handleConvertPasted() {
    setErrorMsg(null);
    if (!pasteText.trim()) {
      setErrorMsg('Paste some file content first.');
      return;
    }
    const converted = convertTextContentToJson(
      pasteName.trim() || 'pasted.txt',
      pasteText
    );
    setItems([converted]);
    if (firebaseUser) {
      try {
        await saveJsonExportRecord({
          fileName: converted.name,
          sourceFormat: converted.detectedFormat,
          recordCount: converted.recordCount,
        });
        setHistory(await listUserJsonExports());
      } catch {
        // non-blocking metadata save
      }
    }
  }

  function handleDownloadJson() {
    const blob = new Blob([formattedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      items.length === 1
        ? `${items[0].name.replace(/\.[^.]+$/, '')}.json`
        : 'converted-files-bundle.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(formattedJson);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function handleExportAdminProjectJson() {
    if (!token) return;
    setBusyMessage('Packaging all workspace files into JSON...');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/export-project-json', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Admin permission required to export source files.');
      }
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'neevex-project-files.json';
      a.click();
      URL.revokeObjectURL(url);
      setBusyMessage(`Exported ${data.totalFiles} project files to JSON.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed.');
      setBusyMessage(null);
    }
  }

  return (
    <PublicLayout>
      <SeoHead
        title="JSON Studio & File Converter — NEEVEX"
        description="Convert CSV, TSV, XML, Markdown, ENV, TXT, and multi-file batches into clean structured JSON, or export NEEVEX project and catalog data as JSON."
        canonicalPath="/json-studio"
      />

      <section className="bg-[#F5F7FB] border-b border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-[#4263EB] mb-2">NEEVEX JSON Studio</p>
            <h1 className="font-display text-4xl font-bold tracking-tight text-[#10172A]">
              Convert Any Files Into Clean JSON
            </h1>
            <p className="mt-3 text-base text-slate-600 max-w-2xl">
              Drop one or multiple files (CSV, TSV, XML, JSONL, Markdown, INI/ENV, HTML, code, or binary assets) to package them into valid, formatted JSON instantly.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="/api/public/catalog-json"
              download="neevex-agency-catalog.json"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#10172A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <Database className="w-4 h-4 text-[#4263EB]" />
              Export Agency Catalog JSON
            </a>
            {dbUser?.role === 'admin' && (
              <button
                type="button"
                onClick={() => void handleExportAdminProjectJson()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#10172A] hover:bg-[#1E293B] rounded-lg transition-colors"
              >
                <FileCode2 className="w-4 h-4" />
                Export All Project Files JSON
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {errorMsg}
            </div>
          )}
          {busyMessage && (
            <div className="p-3.5 rounded-lg bg-[#F5F7FB] border border-slate-200 text-sm text-[#10172A]">
              {busyMessage}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-6">
              <label className="block border-2 border-dashed border-slate-300 hover:border-[#4263EB] rounded-xl p-7 text-center cursor-pointer bg-[#F5F7FB] transition-colors">
                <FolderUp className="w-8 h-8 text-[#4263EB] mx-auto mb-2.5" />
                <span className="font-display text-base font-bold text-[#10172A] block">
                  Upload Files to Convert to JSON
                </span>
                <span className="text-xs text-slate-500 mt-1 block">
                  Select multiple files at once — CSV, TSV, XML, JSONL, MD, ENV, TXT, TS, or Images
                </span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleFilesSelected(e.target.files)}
                />
              </label>

              <div className="border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#10172A]">
                    Or Paste Text / Table Data
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setPasteText('');
                      setItems([]);
                    }}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear
                  </button>
                </div>

                <div>
                  <label htmlFor="pasteFileName" className="block text-xs font-semibold text-slate-600 mb-1">
                    Filename (controls parser: .csv, .tsv, .xml, .env, .md, .jsonl, .txt)
                  </label>
                  <input
                    id="pasteFileName"
                    type="text"
                    value={pasteName}
                    onChange={(e) => setPasteName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4263EB]"
                  />
                </div>

                <textarea
                  rows={8}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste CSV, XML, ENV, Markdown, or raw text..."
                  className="w-full px-3 py-2.5 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4263EB]"
                />

                <button
                  type="button"
                  onClick={() => void handleConvertPasted()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg transition-colors"
                >
                  <FileJson className="w-4 h-4" />
                  Convert Content to JSON
                </button>
              </div>

              {history.length > 0 && (
                <div className="border border-slate-200 rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <History className="w-4 h-4 text-[#4263EB]" />
                    <h3 className="font-display text-sm font-bold text-[#10172A]">
                      Recent Conversions (Firestore)
                    </h3>
                  </div>
                  <ul className="space-y-2 text-xs">
                    {history.slice(0, 6).map((h) => (
                      <li
                        key={h.id}
                        className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0"
                      >
                        <span className="font-medium text-[#10172A] truncate max-w-[180px]">
                          {h.fileName}
                        </span>
                        <span className="text-slate-500 font-mono">
                          {h.sourceFormat} · {h.recordCount}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-[#10172A]">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-300 font-mono">
                  <FileJson className="w-4 h-4 text-[#4263EB]" />
                  <span>
                    {items.length} file{items.length === 1 ? '' : 's'} converted ·{' '}
                    {formattedJson.length.toLocaleString()} chars
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    disabled={items.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-md transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy JSON'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    disabled={items.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] disabled:opacity-40 rounded-md transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .json
                  </button>
                </div>
              </div>
              <pre className="p-5 text-xs font-mono text-slate-100 overflow-auto max-h-[600px] leading-relaxed">
                {items.length > 0 ? formattedJson : '// Upload or convert a file to inspect JSON output'}
              </pre>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

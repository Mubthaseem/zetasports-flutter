import React from 'react';
import {
  Check,
  Code2,
  Copy,
  Database,
  Globe,
  Play,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import { DataAPI } from '../services/api';

const TS_TYPES_SNIPPET = `export interface Fixture {
  id: string;
  competitionId: string;
  competitionName: string;
  competitionSlug: string;
  country: string;
  round?: string | number;
  utcDate: string;
  status: 'SCHEDULED' | 'IN_PLAY' | 'PAUSED' | 'LIVE' | 'FINISHED' | 'POSTPONED' | 'CANCELLED';
  minute?: number | string | null;
  homeTeam: { id: string; name: string; shortName: string; logoUrl: string; score?: number | null };
  awayTeam: { id: string; name: string; shortName: string; logoUrl: string; score?: number | null };
  score: { home: number | null; away: number | null };
  updatedAt: string;
}`;

export const OpenApiPage: React.FC = () => {
  const endpoints = DataAPI.getEndpoints();
  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const [mirror, setMirror] = React.useState<'cdn' | 'pages' | 'raw'>('cdn');
  const [lang, setLang] = React.useState<'fetch' | 'curl' | 'python' | 'dart'>('fetch');
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  const [testing, setTesting] = React.useState(false);
  const [testResult, setTestResult] = React.useState<{
    status: number;
    latencyMs: number;
    sizeKb: number;
    preview: string;
  } | null>(null);

  const activeEndpoint = endpoints.list[selectedIdx];
  const baseUrl =
    mirror === 'cdn'
      ? endpoints.cdnBase
      : mirror === 'pages'
      ? endpoints.pagesBase
      : endpoints.rawBase;
  const fullUrl = `${baseUrl}/${activeEndpoint.path}`;

  const runLiveTest = async () => {
    setTesting(true);
    const t0 = performance.now();
    try {
      const localUrl = `./data/${activeEndpoint.path}?_t=${Date.now()}`;
      let res = await fetch(localUrl);
      if (!res.ok) {
        res = await fetch(fullUrl);
      }
      const text = await res.text();
      const latencyMs = Math.round(performance.now() - t0);
      const sizeKb = Math.max(1, Math.round(text.length / 1024));
      let formatted = text;
      try {
        formatted = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // leave as raw text
      }
      if (formatted.length > 6000) {
        formatted = formatted.slice(0, 6000) + '\n... [truncated preview — full payload ' + sizeKb + ' KB]';
      }
      setTestResult({ status: res.status, latencyMs, sizeKb, preview: formatted });
    } catch (err: any) {
      setTestResult({
        status: 0,
        latencyMs: Math.round(performance.now() - t0),
        sizeKb: 0,
        preview: String(err?.message || err),
      });
    } finally {
      setTesting(false);
    }
  };

  React.useEffect(() => {
    runLiveTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIdx]);

  const codeSnippet = React.useMemo(() => {
    if (lang === 'curl') {
      return `curl -s "${fullUrl}" | jq .meta`;
    }
    if (lang === 'python') {
      return `import requests\n\ndata = requests.get("${fullUrl}", timeout=10).json()\nprint(data["meta"])`;
    }
    if (lang === 'dart') {
      return `import 'dart:convert';\nimport 'package:http/http.dart' as http;\n\nfinal res = await http.get(Uri.parse('${fullUrl}'));\nfinal data = jsonDecode(res.body);`;
    }
    return `const res = await fetch('${fullUrl}');\nconst data = await res.json();\nconsole.log(data.meta);`;
  }, [lang, fullUrl]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 text-white p-6 sm:p-8 shadow-md">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-bold mb-3">
          <Globe className="w-3.5 h-3.5" />
          MIT OPEN SOURCE · NO API KEYS · JSDELIVR MULTI-CDN
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          Interactive Football API Playground
        </h1>
        <p className="text-sm text-slate-300 mt-2 max-w-2xl">
          Built to handle 10,000+ concurrent developers and apps at $0 cost. Test endpoints live
          below, switch CDN mirrors, and copy ready-to-run code snippets.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
          <div className="rounded-2xl bg-white/10 p-3.5 flex items-center gap-3">
            <Zap className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <div className="text-xs font-bold">jsDelivr Edge CDN</div>
              <div className="text-[11px] text-slate-300">Unlimited global bandwidth</div>
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0" />
            <div>
              <div className="text-xs font-bold">Zero Rate Limits</div>
              <div className="text-[11px] text-slate-300">CORS-enabled static JSON</div>
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5 flex items-center gap-3">
            <Database className="w-5 h-5 text-sky-300 shrink-0" />
            <div>
              <div className="text-xs font-bold">Auto-Purged Cron</div>
              <div className="text-[11px] text-slate-300">Updated every 15m via Actions</div>
            </div>
          </div>
        </div>
      </div>

      {/* Playground Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Endpoint List + Mirror */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Select CDN Mirror
              </span>
              <div className="flex bg-slate-100 p-0.5 rounded-lg text-[11px] font-bold">
                {(
                  [
                    { id: 'cdn', label: 'jsDelivr CDN' },
                    { id: 'pages', label: 'GitHub Pages' },
                    { id: 'raw', label: 'GitHub Raw' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMirror(m.id)}
                    className={`px-2.5 py-1 rounded-md ${
                      mirror === m.id ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {endpoints.list.map((ep, idx) => (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    selectedIdx === idx
                      ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                      : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900">{ep.name}</span>
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">
                      GET
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{ep.desc}</p>
                  <code className="block mt-1.5 text-[11px] font-mono text-blue-700 truncate">
                    /{ep.path}
                  </code>
                </button>
              ))}
            </div>
          </div>

          {/* TypeScript Types */}
          <div className="rounded-2xl bg-slate-900 text-slate-100 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300">
                <Code2 className="w-4 h-4" />
                TypeScript Interface
              </span>
              <button
                type="button"
                onClick={() => copyText('ts', TS_TYPES_SNIPPET)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
              >
                {copiedKey === 'ts' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'ts' ? 'Copied' : 'Copy TS'}
              </button>
            </div>
            <pre className="text-[11px] font-mono text-slate-300 bg-slate-950 rounded-xl p-3 overflow-x-auto max-h-56">
              {TS_TYPES_SNIPPET}
            </pre>
          </div>
        </div>

        {/* Right: Code Snippet + Live Response */}
        <div className="lg:col-span-7 space-y-4">
          {/* Code Snippet Card */}
          <div className="rounded-2xl bg-slate-900 text-slate-100 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl text-xs font-bold">
                {(
                  [
                    { id: 'fetch', label: 'JavaScript' },
                    { id: 'curl', label: 'cURL' },
                    { id: 'python', label: 'Python' },
                    { id: 'dart', label: 'Dart / Flutter' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLang(item.id)}
                    className={`px-3 py-1 rounded-lg ${
                      lang === item.id ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => copyText('snippet', codeSnippet)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
              >
                {copiedKey === 'snippet' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                Copy Code
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 bg-slate-950 rounded-xl px-3 py-2 border border-slate-800">
              <code className="text-xs font-mono text-blue-300 truncate">{fullUrl}</code>
              <button
                type="button"
                onClick={() => copyText('url', fullUrl)}
                className="text-[11px] font-bold text-slate-400 hover:text-white shrink-0"
              >
                {copiedKey === 'url' ? 'Copied!' : 'Copy URL'}
              </button>
            </div>

            <pre className="text-xs font-mono text-emerald-300 bg-slate-950 rounded-xl p-3.5 overflow-x-auto">
              {codeSnippet}
            </pre>
          </div>

          {/* Live Response Tester */}
          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <Terminal className="w-4 h-4 text-blue-600" />
                Live Response Preview
                {testResult && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-mono">
                    {testResult.status} OK · {testResult.latencyMs} ms · {testResult.sizeKb} KB
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={runLiveTest}
                disabled={testing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60"
              >
                <Play className="w-3.5 h-3.5" />
                {testing ? 'Testing...' : 'Run Request'}
              </button>
            </div>
            <pre className="p-4 text-xs font-mono text-slate-800 bg-slate-950 text-sky-200 overflow-auto max-h-96">
              {testResult?.preview || 'Click "Run Request" to test live response...'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

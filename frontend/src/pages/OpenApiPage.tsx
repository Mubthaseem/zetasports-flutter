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
import { Competition, Fixture } from '../types';
import { DataAPI, PlayerDirectoryEntry } from '../services/api';

interface Props {
  competitions: Competition[];
  matches: Fixture[];
  players: PlayerDirectoryEntry[];
}

const TS_TYPES_SNIPPET = `export interface PerLeagueResponse {
  status: 'success';
  league: { id: string; name: string; country: string };
  standings: { table: Array<{ position: number; teamName: string; points: number }> } | null;
  scorers: { scorers: Array<{ playerId: string; playerName: string; goals: number }> } | null;
  fixtures: Array<{ id: string; status: string; homeTeam: { name: string }; awayTeam: { name: string } }>;
}`;

type Scope = 'global' | 'league' | 'match' | 'player';

function toDateInput(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export const OpenApiPage: React.FC<Props> = ({ competitions, matches, players }) => {
  const endpoints = DataAPI.getEndpoints();
  const [scope, setScope] = React.useState<Scope>('global');
  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const [selectedLeagueId, setSelectedLeagueId] = React.useState('47');

  // Cascading Match Filters: League -> From/To Date -> Available Matches
  const [matchLeagueId, setMatchLeagueId] = React.useState('47');
  const [fromDate, setFromDate] = React.useState(() => toDateInput(new Date(Date.now() - 7 * 86400_000)));
  const [toDate, setToDate] = React.useState(() => toDateInput(new Date(Date.now() + 14 * 86400_000)));
  const [selectedMatchId, setSelectedMatchId] = React.useState('');

  // Cascading Player Filters: League -> Team -> Player
  const [playerLeagueId, setPlayerLeagueId] = React.useState('47');
  const [playerTeamFilter, setPlayerTeamFilter] = React.useState('all');
  const [selectedPlayerId, setSelectedPlayerId] = React.useState('');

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

  const filteredMatches = React.useMemo(() => {
    const startMs = fromDate ? new Date(`${fromDate}T00:00:00Z`).getTime() : 0;
    const endMs = toDate ? new Date(`${toDate}T23:59:59Z`).getTime() : Infinity;
    return matches.filter((m) => {
      if (matchLeagueId !== 'all' && String(m.competitionId) !== String(matchLeagueId)) return false;
      const t = new Date(m.utcDate).getTime();
      return t >= startMs && t <= endMs;
    });
  }, [matches, matchLeagueId, fromDate, toDate]);

  React.useEffect(() => {
    if (filteredMatches.length > 0 && !filteredMatches.some((m) => m.id === selectedMatchId)) {
      setSelectedMatchId(filteredMatches[0].id);
    } else if (filteredMatches.length === 0) {
      setSelectedMatchId('');
    }
  }, [filteredMatches, selectedMatchId]);

  const leaguePlayers = React.useMemo(
    () => players.filter((p) => String(p.competitionId) === String(playerLeagueId)),
    [players, playerLeagueId]
  );

  const playerTeams = React.useMemo(
    () => Array.from(new Set(leaguePlayers.map((p) => p.teamName))).sort(),
    [leaguePlayers]
  );

  const filteredPlayers = React.useMemo(
    () =>
      playerTeamFilter === 'all'
        ? leaguePlayers
        : leaguePlayers.filter((p) => p.teamName === playerTeamFilter),
    [leaguePlayers, playerTeamFilter]
  );

  React.useEffect(() => {
    if (filteredPlayers.length > 0 && !filteredPlayers.some((p) => p.playerId === selectedPlayerId)) {
      setSelectedPlayerId(filteredPlayers[0].playerId);
    }
  }, [filteredPlayers, selectedPlayerId]);

  const activePath = React.useMemo(() => {
    if (scope === 'league') return `api/leagues/${selectedLeagueId || '47'}.json`;
    if (scope === 'match') return `api/matches/${selectedMatchId || matches[0]?.id || ''}.json`;
    if (scope === 'player')
      return `api/players/${selectedPlayerId || players[0]?.playerId || ''}.json`;
    return endpoints.list[selectedIdx].path;
  }, [scope, selectedIdx, selectedLeagueId, selectedMatchId, selectedPlayerId, matches, players, endpoints.list]);

  const baseUrl =
    mirror === 'cdn'
      ? endpoints.cdnBase
      : mirror === 'pages'
      ? endpoints.pagesBase
      : endpoints.rawBase;
  const fullUrl = `${baseUrl}/${activePath}`;

  const runLiveTest = React.useCallback(async () => {
    if (!activePath || activePath.endsWith('/.json')) return;
    setTesting(true);
    const t0 = performance.now();
    try {
      const localUrl = `./data/${activePath}?_t=${Date.now()}`;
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
        // raw
      }
      if (formatted.length > 6000) {
        formatted =
          formatted.slice(0, 6000) + `\n... [truncated preview — full payload ${sizeKb} KB]`;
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
  }, [activePath, fullUrl]);

  React.useEffect(() => {
    runLiveTest();
  }, [runLiveTest]);

  const codeSnippet = React.useMemo(() => {
    if (lang === 'curl') return `curl -s "${fullUrl}" | jq .meta`;
    if (lang === 'python')
      return `import requests\n\ndata = requests.get("${fullUrl}", timeout=10).json()\nprint(data["meta"])`;
    if (lang === 'dart')
      return `import 'dart:convert';\nimport 'package:http/http.dart' as http;\n\nfinal res = await http.get(Uri.parse('${fullUrl}'));\nfinal data = jsonDecode(res.body);`;
    return `const res = await fetch('${fullUrl}');\nconst data = await res.json();\nconsole.log(data);`;
  }, [lang, fullUrl]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 text-white p-6 sm:p-8 shadow-md">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-bold mb-3">
          <Globe className="w-3.5 h-3.5" />
          GLOBAL · PER-LEAGUE · PER-MATCH · PER-PLAYER JSON APIS
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          Interactive Football API Playground
        </h1>
        <p className="text-sm text-slate-300 mt-2 max-w-2xl">
          Fetch only what you need—either full global feeds or lightweight per-league, per-match,
          and per-player JSON endpoints served free on jsDelivr &amp; GitHub Pages CDN.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
          <div className="rounded-2xl bg-white/10 p-3.5 flex items-center gap-3">
            <Zap className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <div className="text-xs font-bold">Granular Endpoints</div>
              <div className="text-[11px] text-slate-300">/leagues/47.json · /players/id.json</div>
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0" />
            <div>
              <div className="text-xs font-bold">Zero API Keys</div>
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

      {/* Scope Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'global', label: 'Global Feeds' },
            { id: 'league', label: 'Per-League API' },
            { id: 'match', label: 'Per-Match API' },
            { id: 'player', label: 'Per-Player API' },
          ] as const
        ).map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setScope(s.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
              scope === s.id
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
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

            {scope === 'global' && (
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
            )}

            {scope === 'league' && (
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Choose League ({competitions.length} available)
                </label>
                <select
                  value={selectedLeagueId}
                  onChange={(e) => setSelectedLeagueId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium"
                >
                  {competitions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.country}) — ID: {c.id}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500">
                  Returns league metadata, standings, top scorers, and fixtures for this competition.
                </p>
              </div>
            )}

            {scope === 'match' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    1. Select League
                  </label>
                  <select
                    value={matchLeagueId}
                    onChange={(e) => setMatchLeagueId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium"
                  >
                    <option value="all">All Competitions</option>
                    {competitions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.country})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">From Date</label>
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">To Date</label>
                    <input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    2. Select Match ({filteredMatches.length} available)
                  </label>
                  <select
                    value={selectedMatchId}
                    onChange={(e) => setSelectedMatchId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium"
                  >
                    {filteredMatches.length === 0 ? (
                      <option value="">No matches in this league/date range</option>
                    ) : (
                      filteredMatches.map((m) => (
                        <option key={m.id} value={m.id}>
                          {new Date(m.utcDate).toLocaleDateString([], { month: 'short', day: 'numeric' })} · {m.homeTeam.name} vs {m.awayTeam.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>
            )}

            {scope === 'player' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    1. Select League
                  </label>
                  <select
                    value={playerLeagueId}
                    onChange={(e) => {
                      setPlayerLeagueId(e.target.value);
                      setPlayerTeamFilter('all');
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium"
                  >
                    {competitions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.country})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    2. Filter by Team
                  </label>
                  <select
                    value={playerTeamFilter}
                    onChange={(e) => setPlayerTeamFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium"
                  >
                    <option value="all">All Teams ({leaguePlayers.length} players)</option>
                    {playerTeams.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    3. Select Player ({filteredPlayers.length} available)
                  </label>
                  <select
                    value={selectedPlayerId}
                    onChange={(e) => setSelectedPlayerId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium"
                  >
                    {filteredPlayers.map((p) => (
                      <option key={`${p.competitionId}-${p.playerId}`} value={p.playerId}>
                        #{p.rank} {p.playerName} — {p.teamName} ({p.goals}G)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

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

        <div className="lg:col-span-7 space-y-4">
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
            <pre className="p-4 text-xs font-mono bg-slate-950 text-emerald-300 overflow-auto max-h-96">
              {testResult?.preview || 'Click "Run Request" to test live response...'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { Check, Code2, Copy, ExternalLink, Eye, Layers, Monitor, Palette, Sliders, Smartphone, Sparkles, Tablet } from 'lucide-react';
import { Competition, Fixture } from '../types';
import { PlayerDirectoryEntry } from '../services/api';
import { DesignConfig, EmbedType, EmbedView } from '../components/EmbedView';

interface Props {
  competitions: Competition[];
  matches: Fixture[];
  players: PlayerDirectoryEntry[];
  favoriteLeagues: string[];
}

const PRESETS: { id: string; label: string; cfg: DesignConfig }[] = [
  {
    id: 'broadcast-dark',
    label: 'Broadcast Dark',
    cfg: { theme: 'dark', bg1: '0f172a', bg2: '1e1b4b', angle: 135, text: 'f8fafc', muted: '94a3b8', accent: '38bdf8', border: '334155', bw: 1, radius: 18, shadow: 'elevated', font: 'sans', pad: 'normal', align: 'left', logos: true, stats: true, header: true, branding: true },
  },
  {
    id: 'clean-light',
    label: 'Clean Light',
    cfg: { theme: 'light', bg1: 'ffffff', bg2: 'f8fafc', angle: 135, text: '0f172a', muted: '64748b', accent: '2563eb', border: 'e2e8f0', bw: 1, radius: 16, shadow: 'soft', font: 'sans', pad: 'normal', align: 'left', logos: true, stats: true, header: true, branding: true },
  },
  {
    id: 'neon-cyber',
    label: 'Neon Cyber',
    cfg: { theme: 'dark', bg1: '090d16', bg2: '042f2e', angle: 145, text: 'ecfeff', muted: '5eead4', accent: '10b981', border: '14b8a6', bw: 2, radius: 20, shadow: 'glow', font: 'mono', pad: 'normal', align: 'left', logos: true, stats: true, header: true, branding: true },
  },
  {
    id: 'gold-trophy',
    label: 'Gold Trophy',
    cfg: { theme: 'dark', bg1: '1c1917', bg2: '451a03', angle: 135, text: 'fef3c7', muted: 'd6d3d1', accent: 'f59e0b', border: 'b45309', bw: 1, radius: 16, shadow: 'glow', font: 'serif', pad: 'spacious', align: 'center', logos: true, stats: true, header: true, branding: true },
  },
  {
    id: 'minimal-mono',
    label: 'Minimalist Mono',
    cfg: { theme: 'light', bg1: 'ffffff', bg2: 'ffffff', angle: 90, text: '111827', muted: '6b7280', accent: '111827', border: 'd1d5db', bw: 1, radius: 8, shadow: 'none', font: 'mono', pad: 'compact', align: 'left', logos: true, stats: true, header: true, branding: true },
  },
];

function toDateInput(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export const EmbedBuilderPage: React.FC<Props> = ({
  competitions,
  matches,
  players,
  favoriteLeagues,
}) => {
  const [embedType, setEmbedType] = React.useState<EmbedType>('player');
  const [leagueId, setLeagueId] = React.useState<string>('47');

  // Cascading Match Selector: League -> From/To Date -> Match
  const [fromDate, setFromDate] = React.useState(() => toDateInput(new Date(Date.now() - 7 * 86400_000)));
  const [toDate, setToDate] = React.useState(() => toDateInput(new Date(Date.now() + 14 * 86400_000)));
  const [matchId, setMatchId] = React.useState<string>('');

  // Cascading Player Selector: League -> Team -> Player
  const [teamFilter, setTeamFilter] = React.useState<string>('all');
  const [playerId, setPlayerId] = React.useState<string>('');
  const [rank, setRank] = React.useState<number>(1);
  const [limit, setLimit] = React.useState<number>(8);

  // Photoshop-like Design Config + Canvas State
  const [design, setDesign] = React.useState<DesignConfig>(PRESETS[1].cfg);
  const [viewport, setViewport] = React.useState<'320' | '420' | '640' | 'full'>('420');
  const [canvasBg, setCanvasBg] = React.useState<'checker' | 'dark' | 'light'>('checker');
  const [copied, setCopied] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (favoriteLeagues.length > 0 && !favoriteLeagues.includes(leagueId)) {
      setLeagueId(favoriteLeagues[0]);
    }
  }, [favoriteLeagues, leagueId]);

  const filteredMatches = React.useMemo(() => {
    const startMs = fromDate ? new Date(`${fromDate}T00:00:00Z`).getTime() : 0;
    const endMs = toDate ? new Date(`${toDate}T23:59:59Z`).getTime() : Infinity;
    return matches.filter((m) => {
      if (String(m.competitionId) !== String(leagueId)) return false;
      const t = new Date(m.utcDate).getTime();
      return t >= startMs && t <= endMs;
    });
  }, [matches, leagueId, fromDate, toDate]);

  React.useEffect(() => {
    if (filteredMatches.length > 0 && !filteredMatches.some((m) => m.id === matchId)) {
      setMatchId(filteredMatches[0].id);
    } else if (filteredMatches.length === 0) {
      setMatchId('');
    }
  }, [filteredMatches, matchId]);

  const leaguePlayers = React.useMemo(
    () => players.filter((p) => String(p.competitionId) === String(leagueId)),
    [players, leagueId]
  );

  const teamsInLeague = React.useMemo(
    () => Array.from(new Set(leaguePlayers.map((p) => p.teamName))).sort(),
    [leaguePlayers]
  );

  const filteredPlayers = React.useMemo(
    () => (teamFilter === 'all' ? leaguePlayers : leaguePlayers.filter((p) => p.teamName === teamFilter)),
    [leaguePlayers, teamFilter]
  );

  React.useEffect(() => {
    if (filteredPlayers.length > 0 && playerId && !filteredPlayers.some((p) => p.playerId === playerId)) {
      setPlayerId(filteredPlayers[0].playerId);
    }
  }, [filteredPlayers, playerId]);

  const updateDesign = <K extends keyof DesignConfig>(key: K, val: DesignConfig[K]) => {
    setDesign((prev) => ({ ...prev, [key]: val }));
  };

  const baseUrl =
    typeof window !== 'undefined' && window.location.hostname.includes('github.io')
      ? 'https://mubthaseem.github.io/zetasports-flutter/'
      : typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://mubthaseem.github.io/zetasports-flutter/';

  const queryParams = new URLSearchParams();
  queryParams.set('embed', embedType);
  if (embedType === 'match' && matchId) queryParams.set('id', matchId);
  if (['player', 'standings', 'scorers', 'fixtures', 'match'].includes(embedType)) {
    queryParams.set('league', leagueId);
  }
  if (embedType === 'player') {
    if (playerId) queryParams.set('player', playerId);
    else queryParams.set('rank', String(rank));
  }
  if (['standings', 'scorers', 'fixtures', 'live'].includes(embedType)) {
    queryParams.set('limit', String(limit));
  }
  queryParams.set('theme', design.theme);
  queryParams.set('bg1', design.bg1);
  queryParams.set('bg2', design.bg2);
  queryParams.set('angle', String(design.angle));
  queryParams.set('text', design.text);
  queryParams.set('muted', design.muted);
  queryParams.set('accent', design.accent);
  queryParams.set('border', design.border);
  queryParams.set('bw', String(design.bw));
  queryParams.set('radius', String(design.radius));
  queryParams.set('shadow', design.shadow);
  queryParams.set('font', design.font);
  queryParams.set('pad', design.pad);
  queryParams.set('align', design.align);
  if (!design.logos) queryParams.set('logos', '0');
  if (!design.stats) queryParams.set('stats', '0');
  if (!design.header) queryParams.set('header', '0');
  if (!design.branding) queryParams.set('branding', '0');

  const embedUrl = `${baseUrl}?${queryParams.toString()}`;
  const height = embedType === 'player' ? 250 : embedType === 'match' ? 225 : embedType === 'standings' ? 430 : 370;
  const iframeCode = `<iframe\n  src="${embedUrl}"\n  width="100%"\n  height="${height}"\n  style="border:0;overflow:hidden;"\n  loading="lazy"\n  title="ZETA SPORTS Custom Widget"\n></iframe>`;

  const copyItem = (key: string, val: string) => {
    navigator.clipboard?.writeText(val);
    setCopied(key);
    setTimeout(() => setCopied(null), 1800);
  };

  const compList = favoriteLeagues.length
    ? competitions.filter((c) => favoriteLeagues.includes(String(c.id)))
    : competitions;

  const canvasStyle: React.CSSProperties =
    canvasBg === 'checker'
      ? {
          backgroundImage:
            'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
          backgroundSize: '20px 20px',
          backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
          backgroundColor: '#f8fafc',
        }
      : { backgroundColor: canvasBg === 'dark' ? '#020617' : '#ffffff' };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white p-5 sm:p-7 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            PHOTOSHOP-LIKE WIDGET DESIGN STUDIO
          </div>
          <h1 className="text-2xl font-black tracking-tight">
            Design &amp; Embed Custom Sports Cards
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Select League → Date/Team → Match/Player, customize every gradient, font, border &amp; layer, and export a 1-line live <code className="text-blue-300">&lt;iframe&gt;</code>.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setDesign(p.cfg)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-bold"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Pane Photoshop Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT PANE: Target + Layers */}
        <div className="xl:col-span-3 space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-700">
              <Layers className="w-4 h-4 text-blue-600" />
              Widget &amp; Data Target
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'player', label: 'Player Card' },
                  { id: 'match', label: 'Match Card' },
                  { id: 'standings', label: 'Standings' },
                  { id: 'scorers', label: 'Scorers' },
                  { id: 'live', label: 'Live Ticker' },
                  { id: 'fixtures', label: 'Fixtures' },
                ] as const
              ).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setEmbedType(w.id)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border ${
                    embedType === w.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">1. Select League</label>
              <select
                value={leagueId}
                onChange={(e) => {
                  setLeagueId(e.target.value);
                  setTeamFilter('all');
                  setPlayerId('');
                }}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
              >
                {compList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.country})
                  </option>
                ))}
              </select>
            </div>

            {embedType === 'match' && (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">From</label>
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">To</label>
                    <input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    2. Select Match ({filteredMatches.length})
                  </label>
                  <select
                    value={matchId}
                    onChange={(e) => setMatchId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  >
                    {filteredMatches.length === 0 ? (
                      <option value="">No matches in date range</option>
                    ) : (
                      filteredMatches.map((m) => (
                        <option key={m.id} value={m.id}>
                          {new Date(m.utcDate).toLocaleDateString([], { month: 'short', day: 'numeric' })} · {m.homeTeam.name} vs {m.awayTeam.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </>
            )}

            {embedType === 'player' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">2. Filter Team</label>
                  <select
                    value={teamFilter}
                    onChange={(e) => setTeamFilter(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  >
                    <option value="all">All Teams ({leaguePlayers.length})</option>
                    {teamsInLeague.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    3. Select Player ({filteredPlayers.length})
                  </label>
                  <select
                    value={playerId}
                    onChange={(e) => setPlayerId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  >
                    <option value="">Rank #{rank} Scorer</option>
                    {filteredPlayers.map((p) => (
                      <option key={p.playerId} value={p.playerId}>
                        {p.playerName} — {p.teamName} ({p.goals}G)
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {['standings', 'scorers', 'fixtures', 'live'].includes(embedType) && (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Rows ({limit})
                </label>
                <input
                  type="range"
                  min={3}
                  max={20}
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            )}
          </div>

          {/* Layer Visibility */}
          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-700">
              <Eye className="w-4 h-4 text-blue-600" />
              Layer Visibility
            </div>
            {(
              [
                { key: 'header', label: 'Top Header / League Badge' },
                { key: 'logos', label: 'Team Crests & Logos' },
                { key: 'stats', label: 'Secondary Stats Grid' },
                { key: 'branding', label: 'ZETA SPORTS Footer' },
              ] as const
            ).map((layer) => (
              <label key={layer.key} className="flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer py-1">
                <span>{layer.label}</span>
                <input
                  type="checkbox"
                  checked={design[layer.key]}
                  onChange={(e) => updateDesign(layer.key, e.target.checked)}
                />
              </label>
            ))}
          </div>
        </div>

        {/* CENTER PANE: Artboard Canvas */}
        <div className="xl:col-span-5 space-y-3">
          <div className="rounded-2xl bg-white border border-slate-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {[
                { id: '320' as const, icon: Smartphone, label: '320px' },
                { id: '420' as const, icon: Tablet, label: '420px' },
                { id: '640' as const, icon: Monitor, label: '640px' },
                { id: 'full' as const, icon: Monitor, label: '100%' },
              ].map((v) => {
                const Icon = v.icon;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setViewport(v.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                      viewport === v.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {v.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 text-[11px] font-bold">
              {(['checker', 'light', 'dark'] as const).map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setCanvasBg(bg)}
                  className={`px-2 py-1 rounded capitalize ${
                    canvasBg === bg ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>

          <div
            className="rounded-3xl border border-slate-200 p-4 sm:p-8 min-h-[340px] flex items-center justify-center overflow-x-auto"
            style={canvasStyle}
          >
            <div
              className="w-full transition-all duration-200"
              style={{ maxWidth: viewport === 'full' ? '100%' : `${viewport}px` }}
            >
              <EmbedView
                params={{
                  embed: embedType,
                  league: leagueId,
                  id: matchId || undefined,
                  player: playerId || undefined,
                  rank,
                  limit,
                  ...design,
                }}
              />
            </div>
          </div>

          {/* Export Box */}
          <div className="rounded-2xl bg-slate-900 text-slate-100 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-300">
                <Code2 className="w-4 h-4" />
                Live Iframe HTML
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => copyItem('iframe', iframeCode)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                >
                  {copied === 'iframe' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied === 'iframe' ? 'Copied' : 'Copy Iframe'}
                </button>
                <a
                  href={`?${queryParams.toString()}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open
                </a>
              </div>
            </div>
            <pre className="text-[11px] font-mono text-emerald-300 bg-slate-950 rounded-xl p-3 overflow-x-auto">
              {iframeCode}
            </pre>
          </div>
        </div>

        {/* RIGHT PANE: Photoshop Properties Inspector */}
        <div className="xl:col-span-4 rounded-2xl bg-white border border-slate-200 p-4 space-y-4">
          <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-700">
            <Sliders className="w-4 h-4 text-blue-600" />
            Properties Inspector
          </div>

          {/* Background Gradient */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-blue-600" />
              Fill &amp; Gradient
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="text-[11px] font-semibold text-slate-600">
                Color 1
                <input
                  type="color"
                  value={`#${design.bg1}`}
                  onChange={(e) => updateDesign('bg1', e.target.value.replace('#', ''))}
                  className="mt-1 block w-full h-8 rounded cursor-pointer border border-slate-200"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-600">
                Color 2
                <input
                  type="color"
                  value={`#${design.bg2}`}
                  onChange={(e) => updateDesign('bg2', e.target.value.replace('#', ''))}
                  className="mt-1 block w-full h-8 rounded cursor-pointer border border-slate-200"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-600">
                Angle ({design.angle}°)
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={design.angle}
                  onChange={(e) => updateDesign('angle', Number(e.target.value))}
                  className="mt-3 block w-full"
                />
              </label>
            </div>
          </div>

          {/* Colors */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-800">Typography &amp; Accent Colors</div>
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { key: 'text', label: 'Text' },
                  { key: 'muted', label: 'Muted' },
                  { key: 'accent', label: 'Accent' },
                  { key: 'border', label: 'Border' },
                ] as const
              ).map((c) => (
                <label key={c.key} className="text-[11px] font-semibold text-slate-600">
                  {c.label}
                  <input
                    type="color"
                    value={`#${design[c.key]}`}
                    onChange={(e) => updateDesign(c.key, e.target.value.replace('#', ''))}
                    className="mt-1 block w-full h-8 rounded cursor-pointer border border-slate-200"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Font, Padding, Align */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-800">Font &amp; Layout</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['sans', 'mono', 'serif'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => updateDesign('font', f)}
                  className={`py-1.5 rounded-lg border text-xs font-bold capitalize ${
                    design.font === f ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['compact', 'normal', 'spacious'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => updateDesign('pad', p)}
                  className={`py-1.5 rounded-lg border text-xs font-bold capitalize ${
                    design.pad === p ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(['left', 'center'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => updateDesign('align', a)}
                  className={`py-1.5 rounded-lg border text-xs font-bold capitalize ${
                    design.align === a ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  Align {a}
                </button>
              ))}
            </div>
          </div>

          {/* Border & Shadow */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="grid grid-cols-2 gap-3">
              <label className="text-[11px] font-semibold text-slate-600">
                Radius ({design.radius}px)
                <input
                  type="range"
                  min={0}
                  max={32}
                  value={design.radius}
                  onChange={(e) => updateDesign('radius', Number(e.target.value))}
                  className="mt-1 block w-full"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-600">
                Border ({design.bw}px)
                <input
                  type="range"
                  min={0}
                  max={5}
                  value={design.bw}
                  onChange={(e) => updateDesign('bw', Number(e.target.value))}
                  className="mt-1 block w-full"
                />
              </label>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-600 mb-1">Shadow Effect</div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['none', 'soft', 'elevated', 'glow'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => updateDesign('shadow', s)}
                    className={`py-1.5 rounded-lg border text-[11px] font-bold capitalize ${
                      design.shadow === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

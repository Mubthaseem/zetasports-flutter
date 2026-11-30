import React from 'react';
import { Check, Code2, Copy, ExternalLink, Layers, Sparkles } from 'lucide-react';
import { Competition, Fixture } from '../types';
import { EmbedType, EmbedView } from '../components/EmbedView';

interface Props {
  competitions: Competition[];
  matches: Fixture[];
}

export const EmbedBuilderPage: React.FC<Props> = ({ competitions, matches }) => {
  const [embedType, setEmbedType] = React.useState<EmbedType>('player');
  const [leagueId, setLeagueId] = React.useState<string>('47');
  const [matchId, setMatchId] = React.useState<string>('');
  const [rank, setRank] = React.useState<number>(1);
  const [theme, setTheme] = React.useState<'light' | 'dark'>('light');
  const [limit, setLimit] = React.useState<number>(8);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!matchId && matches.length > 0) {
      setMatchId(matches[0].id);
    }
  }, [matches, matchId]);

  const baseUrl =
    typeof window !== 'undefined' && window.location.hostname.includes('github.io')
      ? 'https://mubthaseem.github.io/zetasports-flutter/'
      : typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://mubthaseem.github.io/zetasports-flutter/';

  const queryParams = new URLSearchParams();
  queryParams.set('embed', embedType);
  if (embedType === 'match' && matchId) {
    queryParams.set('id', matchId);
  }
  if (['player', 'standings', 'scorers', 'fixtures'].includes(embedType)) {
    queryParams.set('league', leagueId);
  }
  if (embedType === 'player') {
    queryParams.set('rank', String(rank));
  }
  if (['standings', 'scorers', 'fixtures', 'live'].includes(embedType)) {
    queryParams.set('limit', String(limit));
  }
  queryParams.set('theme', theme);

  const embedUrl = `${baseUrl}?${queryParams.toString()}`;
  const height =
    embedType === 'player'
      ? 240
      : embedType === 'match'
      ? 220
      : embedType === 'standings'
      ? 420
      : 360;

  const iframeCode = `<iframe\n  src="${embedUrl}"\n  width="100%"\n  height="${height}"\n  style="border:0;border-radius:16px;overflow:hidden;"\n  loading="lazy"\n  title="ZETA SPORTS Live Widget"\n></iframe>`;

  const copySnippet = () => {
    navigator.clipboard?.writeText(iframeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const widgetOptions: { id: EmbedType; label: string; desc: string }[] = [
    { id: 'player', label: 'Player Stat Card', desc: 'Goals, assists, team crest & rank' },
    { id: 'match', label: 'Match Scoreboard', desc: 'Live / FT / kickoff card' },
    { id: 'live', label: 'Live Ticker', desc: 'Auto-updating in-play scores' },
    { id: 'standings', label: 'League Standings', desc: 'Live points & GD table' },
    { id: 'scorers', label: 'Top Scorers List', desc: 'Leaderboard by league' },
    { id: 'fixtures', label: 'League Fixtures', desc: 'Upcoming schedule card' },
  ];

  const standingComps = competitions.filter((c) => c.hasStandings || c.hasTopScorers);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-950 via-slate-900 to-blue-950 text-white p-6 sm:p-8 shadow-md">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-bold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          1-LINE IFRAME EMBED STUDIO
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          Embeddable Football Widgets
        </h1>
        <p className="text-sm text-slate-300 mt-2 max-w-2xl">
          Drop live player cards, match scoreboards, league tables, and top scorers into any
          website, WordPress blog, Notion page, React app, or portfolio with one{' '}
          <code className="px-1.5 py-0.5 rounded bg-white/10 text-blue-200 font-mono text-xs">
            &lt;iframe&gt;
          </code>{' '}
          tag. Zero API keys or setup required.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Layers className="w-4 h-4 text-blue-600" />
              1. Choose Widget Type
            </div>
            <div className="grid grid-cols-2 gap-2">
              {widgetOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setEmbedType(opt.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    embedType === opt.id
                      ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                      : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">{opt.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="font-bold text-slate-900 text-sm">2. Configure Parameters</div>

              {['player', 'standings', 'scorers', 'fixtures'].includes(embedType) && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Competition / League
                  </label>
                  <select
                    value={leagueId}
                    onChange={(e) => setLeagueId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium"
                  >
                    {(standingComps.length ? standingComps : competitions).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.country})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {embedType === 'match' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Select Match
                  </label>
                  <select
                    value={matchId}
                    onChange={(e) => setMatchId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium"
                  >
                    {matches.slice(0, 40).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.homeTeam.name} vs {m.awayTeam.name} ({m.competitionName})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {embedType === 'player' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Scorer Rank in League
                  </label>
                  <select
                    value={rank}
                    onChange={(e) => setRank(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium"
                  >
                    <option value={1}>#1 Top Scorer</option>
                    <option value={2}>#2 Top Scorer</option>
                    <option value={3}>#3 Top Scorer</option>
                  </select>
                </div>
              )}

              {['standings', 'scorers', 'fixtures', 'live'].includes(embedType) && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Max Rows ({limit})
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

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Theme</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['light', 'dark'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTheme(t)}
                      className={`py-2 rounded-xl border text-xs font-bold capitalize ${
                        theme === t
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {t} Theme
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Copy Code */}
          <div className="rounded-2xl bg-slate-900 text-slate-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-300">
                <Code2 className="w-4 h-4" />
                Embed HTML Code
              </span>
              <button
                type="button"
                onClick={copySnippet}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy Iframe'}
              </button>
            </div>
            <pre className="text-xs font-mono text-emerald-300 bg-slate-950 rounded-xl p-3.5 overflow-x-auto">
              {iframeCode}
            </pre>
            <a
              href={`?${queryParams.toString()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white"
            >
              Open raw embed URL in new tab
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Live Preview */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900">Live Widget Preview</span>
            <span className="text-xs font-mono text-slate-500">
              ?{queryParams.toString()}
            </span>
          </div>
          <div
            className={`rounded-3xl border p-4 sm:p-6 transition-colors ${
              theme === 'dark'
                ? 'bg-slate-950 border-slate-800'
                : 'bg-slate-100 border-slate-200'
            }`}
          >
            <div className="max-w-md mx-auto">
              <EmbedView
                params={{
                  embed: embedType,
                  league: leagueId,
                  id: matchId,
                  rank,
                  theme,
                  limit,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import {
  Activity,
  Calendar,
  ChevronLeft,
  Code2,
  ExternalLink,
  Film,
  Flame,
  Globe,
  Layers,
  Newspaper,
  Radio,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trophy,
  X,
} from 'lucide-react';
import { DataAPI, PlayerDirectoryEntry } from './services/api';
import {
  Competition,
  CompetitionScorers,
  CompetitionStandings,
  Fixture,
  NewsArticle,
  NewsItem,
  SyncMeta,
} from './types';
import { MatchCard } from './components/MatchCard';
import { EmbedParams, EmbedType, EmbedView } from './components/EmbedView';
import { MatchCenterPage } from './pages/MatchCenterPage';
import { OpenApiPage } from './pages/OpenApiPage';
import { EmbedBuilderPage } from './pages/EmbedBuilderPage';
import { VideoStudioPage } from './pages/VideoStudioPage';

type Tab = 'home' | 'api' | 'embeds' | 'video' | 'live' | 'fixtures' | 'standings' | 'news';

function parseEmbedParams(): EmbedParams | null {
  if (typeof window === 'undefined') return null;
  const sp = new URLSearchParams(window.location.search);
  const embed = sp.get('embed') as EmbedType | null;
  if (
    !embed ||
    !['player', 'match', 'live', 'standings', 'scorers', 'fixtures'].includes(embed)
  ) {
    return null;
  }
  return {
    embed,
    league: sp.get('league') || '47',
    id: sp.get('id') || undefined,
    rank: sp.get('rank') ? Number(sp.get('rank')) : 1,
    player: sp.get('player') || undefined,
    theme: sp.get('theme') === 'dark' ? 'dark' : 'light',
    limit: sp.get('limit') ? Number(sp.get('limit')) : 8,
    bg1: sp.get('bg1') || undefined,
    bg2: sp.get('bg2') || undefined,
    angle: sp.get('angle') ? Number(sp.get('angle')) : undefined,
    text: sp.get('text') || undefined,
    muted: sp.get('muted') || undefined,
    accent: sp.get('accent') || undefined,
    border: sp.get('border') || undefined,
    bw: sp.get('bw') ? Number(sp.get('bw')) : undefined,
    radius: sp.get('radius') ? Number(sp.get('radius')) : undefined,
    shadow: (sp.get('shadow') as EmbedParams['shadow']) || undefined,
    font: (sp.get('font') as EmbedParams['font']) || undefined,
    pad: (sp.get('pad') as EmbedParams['pad']) || undefined,
    align: (sp.get('align') as EmbedParams['align']) || undefined,
    logos: sp.get('logos') !== '0',
    stats: sp.get('stats') !== '0',
    header: sp.get('header') !== '0',
    branding: sp.get('branding') !== '0',
  };
}

export const App: React.FC = () => {
  const embedParams = React.useMemo(() => parseEmbedParams(), []);
  if (embedParams) {
    return <EmbedView params={embedParams} />;
  }

  const [tab, setTab] = React.useState<Tab>('home');
  const [search, setSearch] = React.useState('');
  const [selectedMatch, setSelectedMatch] = React.useState<Fixture | null>(null);
  const [selectedArticle, setSelectedArticle] = React.useState<NewsArticle | NewsItem | null>(null);

  const [meta, setMeta] = React.useState<SyncMeta | null>(null);
  const [competitions, setCompetitions] = React.useState<Competition[]>([]);
  const [liveMatches, setLiveMatches] = React.useState<Fixture[]>([]);
  const [todayMatches, setTodayMatches] = React.useState<Fixture[]>([]);
  const [upcomingMatches, setUpcomingMatches] = React.useState<Fixture[]>([]);
  const [resultsMatches, setResultsMatches] = React.useState<Fixture[]>([]);
  const [news, setNews] = React.useState<NewsItem[]>([]);
  const [players, setPlayers] = React.useState<PlayerDirectoryEntry[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);

  const [favoriteLeagues, setFavoriteLeagues] = React.useState<string[]>(() =>
    DataAPI.getCustomLeagues()
  );
  const [showCustomizeModal, setShowCustomizeModal] = React.useState(false);
  const [proxyInput, setProxyInput] = React.useState(() => DataAPI.getProxyUrl());
  const [customMatchInput, setCustomMatchInput] = React.useState('');

  const [fixtureMode, setFixtureMode] = React.useState<'upcoming' | 'results'>('upcoming');
  const [selectedCompId, setSelectedCompId] = React.useState<string>('47');
  const [standings, setStandings] = React.useState<CompetitionStandings | null>(null);
  const [scorers, setScorers] = React.useState<CompetitionScorers | null>(null);

  const loadAll = React.useCallback(async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
      DataAPI.clearCache();
    }
    try {
      const [m, c, l, t, u, r, n, p] = await Promise.all([
        DataAPI.getMeta(),
        DataAPI.getCompetitions(),
        DataAPI.getLiveFixtures(),
        DataAPI.getTodayFixtures(),
        DataAPI.getUpcomingFixtures(),
        DataAPI.getResultsFixtures(),
        DataAPI.getLatestNews(),
        DataAPI.getPlayersIndex(),
      ]);
      setMeta(m);
      setCompetitions(c);
      setLiveMatches(l);
      setTodayMatches(t);
      setUpcomingMatches(u);
      setResultsMatches(r);
      setNews(n);
      setPlayers(p);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    loadAll();
    const id = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        DataAPI.getLiveFixtures().then(setLiveMatches);
        DataAPI.getMeta().then(setMeta);
      }
    }, 45000);
    return () => clearInterval(id);
  }, [loadAll]);

  React.useEffect(() => {
    if (tab !== 'standings' || !selectedCompId) return;
    Promise.all([
      DataAPI.getStandings(selectedCompId),
      DataAPI.getScorers(selectedCompId),
    ]).then(([st, sc]) => {
      setStandings(st);
      setScorers(sc);
    });
  }, [tab, selectedCompId]);

  const toggleFavoriteLeague = (id: string) => {
    const next = favoriteLeagues.includes(id)
      ? favoriteLeagues.filter((x) => x !== id)
      : [...favoriteLeagues, id];
    setFavoriteLeagues(next);
    DataAPI.saveCustomLeagues(next);
  };

  const openCustomMatch = async () => {
    const id = customMatchInput.trim();
    if (!id) return;
    const found = await DataAPI.fetchLiveMatchById(id);
    if (found) {
      setSelectedMatch(found);
      setShowCustomizeModal(false);
    }
  };

  const openArticle = async (item: NewsItem) => {
    setSelectedArticle(item);
    const full = await DataAPI.getNewsArticle(item.id);
    if (full) setSelectedArticle(full);
  };

  const filterMatches = (list: Fixture[]) => {
    const q = search.trim().toLowerCase();
    return list.filter((m) => {
      if (favoriteLeagues.length > 0 && !favoriteLeagues.includes(String(m.competitionId))) {
        return false;
      }
      if (!q) return true;
      return (
        m.homeTeam.name.toLowerCase().includes(q) ||
        m.awayTeam.name.toLowerCase().includes(q) ||
        m.competitionName.toLowerCase().includes(q)
      );
    });
  };

  const syncLabel = React.useMemo(() => {
    if (!meta?.lastSuccessfulSync) return 'CDN Cached';
    const mins = Math.max(
      0,
      Math.floor((Date.now() - new Date(meta.lastSuccessfulSync).getTime()) / 60000)
    );
    if (mins < 60) return `Synced ${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `Synced ${hrs}h ago`;
    return `Synced ${Math.floor(hrs / 24)}d ago`;
  }, [meta]);

  const navItems: { id: Tab; label: string; badge?: number }[] = [
    { id: 'home', label: 'Overview' },
    { id: 'api', label: 'API Playground' },
    { id: 'embeds', label: 'Embed Studio' },
    { id: 'video', label: 'Video & Thumbnails' },
    { id: 'live', label: 'Live', badge: liveMatches.length > 0 ? liveMatches.length : undefined },
    { id: 'fixtures', label: 'Matches' },
    { id: 'standings', label: 'Standings' },
    { id: 'news', label: 'News' },
  ];

  const standingComps = competitions.filter((c) => c.hasStandings || c.hasTopScorers);
  const allMatches = React.useMemo(() => {
    const map = new Map<string, Fixture>();
    for (const m of [...liveMatches, ...todayMatches, ...upcomingMatches, ...resultsMatches]) {
      map.set(String(m.id), m);
    }
    return Array.from(map.values());
  }, [liveMatches, todayMatches, upcomingMatches, resultsMatches]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedMatch(null);
              setSelectedArticle(null);
              setTab('home');
            }}
            className="flex items-center gap-2.5 shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white font-black text-lg flex items-center justify-center shadow-sm">
              Z
            </div>
            <div className="text-left leading-tight">
              <div className="font-black tracking-tight text-slate-950 text-base">
                ZETA <span className="text-blue-600">SPORTS</span>
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Open API · Embeds · Video
              </div>
            </div>
          </button>

          <nav className="hidden xl:flex items-center gap-1">
            {navItems.map((item) => {
              const active = !selectedMatch && !selectedArticle && tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedMatch(null);
                    setSelectedArticle(null);
                    setTab(item.id);
                  }}
                  className={`px-2.5 py-2 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {item.id === 'live' && (
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  )}
                  {item.label}
                  {item.badge !== undefined && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-600 text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div className="relative hidden md:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search team or league..."
                className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:border-blue-500 w-36 xl:w-44"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowCustomizeModal(true)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold ${
                favoriteLeagues.length > 0
                  ? 'bg-blue-50 border-blue-300 text-blue-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Customize Leagues & Live Gateway"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {favoriteLeagues.length > 0 ? `Leagues (${favoriteLeagues.length})` : 'Customize'}
              </span>
            </button>

            <span className="hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {syncLabel}
            </span>

            <button
              type="button"
              onClick={() => loadAll(true)}
              title="Refresh data"
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
            </button>
          </div>
        </div>

        <div className="xl:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const active = !selectedMatch && !selectedArticle && tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedMatch(null);
                  setSelectedArticle(null);
                  setTab(item.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                  active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {item.label}
                {item.badge !== undefined ? ` (${item.badge})` : ''}
              </button>
            );
          })}
        </div>
      </header>

      {/* Customize Leagues & Live Gateway Modal */}
      {showCustomizeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-950">
                Customize Leagues &amp; Live Match Lookup
              </h2>
              <button
                type="button"
                onClick={() => setShowCustomizeModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Filter App to Specific Leagues ({favoriteLeagues.length || 'All'})
                </span>
                {favoriteLeagues.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFavoriteLeagues([]);
                      DataAPI.saveCustomLeagues([]);
                    }}
                    className="text-xs font-bold text-blue-600 hover:underline"
                  >
                    Reset to All
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto p-1">
                {competitions.map((c) => {
                  const selected = favoriteLeagues.includes(String(c.id));
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleFavoriteLeague(String(c.id))}
                      className={`p-2 rounded-xl border text-left text-xs font-semibold transition-all ${
                        selected
                          ? 'bg-blue-50 border-blue-500 text-blue-800'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="truncate">{c.name}</div>
                      <div className="text-[10px] opacity-70">{c.country}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Optional Live FotMob Worker / CORS Proxy URL (for any custom/historical match ID)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={proxyInput}
                  onChange={(e) => setProxyInput(e.target.value)}
                  placeholder="https://your-worker.workers.dev"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="button"
                  onClick={() => DataAPI.setProxyUrl(proxyInput)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Open Any Match by FotMob Match ID
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customMatchInput}
                  onChange={(e) => setCustomMatchInput(e.target.value)}
                  placeholder="e.g. 4506308"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="button"
                  onClick={openCustomMatch}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
                >
                  Open Match
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : selectedMatch ? (
          <MatchCenterPage match={selectedMatch} onBack={() => setSelectedMatch(null)} />
        ) : selectedArticle ? (
          <div className="max-w-3xl mx-auto space-y-5">
            <button
              type="button"
              onClick={() => setSelectedArticle(null)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
            >
              <ChevronLeft className="w-4 h-4" />
              Back to news
            </button>
            <article className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
              {selectedArticle.imageUrl && (
                <img
                  src={selectedArticle.imageUrl}
                  alt={selectedArticle.title}
                  className="w-full h-64 sm:h-80 object-cover"
                />
              )}
              <div className="p-6 sm:p-8 space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  {selectedArticle.source} · {new Date(selectedArticle.publishedAt).toLocaleDateString()}
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-950">
                  {selectedArticle.title}
                </h1>
                <p className="text-base text-slate-600 font-medium">{selectedArticle.summary}</p>
                {'content' in selectedArticle && Array.isArray(selectedArticle.content) && (
                  <div className="space-y-4 pt-4 border-t border-slate-100 text-slate-700 leading-relaxed">
                    {selectedArticle.content.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                )}
              </div>
            </article>
          </div>
        ) : tab === 'home' ? (
          <div className="space-y-10">
            <section className="rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-white shadow-lg">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-xs font-bold uppercase tracking-wider text-blue-200">
                    <Flame className="w-3.5 h-3.5" />
                    MIT Open Source · Built for GitHub Developers
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
                    Free Football JSON API, Custom Embeds &amp; Video Studio
                  </h1>
                  <p className="text-sm sm:text-base text-slate-300">
                    Zero API keys. Per-league, per-match &amp; per-player JSON endpoints on jsDelivr
                    CDN, a Photoshop-like widget designer, and a browser video/thumbnail creator.
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setTab('api')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-sm"
                    >
                      <Code2 className="w-4 h-4" />
                      API Playground
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('embeds')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-950 hover:bg-slate-100 text-sm font-bold shadow-sm"
                    >
                      <Layers className="w-4 h-4 text-blue-600" />
                      Embed Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('video')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold shadow-sm"
                    >
                      <Film className="w-4 h-4" />
                      Video &amp; Thumbnails
                    </button>
                    <a
                      href="https://github.com/Mubthaseem/zetasports-flutter"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold"
                    >
                      GitHub
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                <div className="lg:w-[380px] rounded-2xl bg-slate-950/90 border border-white/10 p-4 font-mono text-xs space-y-2 shrink-0">
                  <div className="text-slate-400 text-[11px]">// Per-league / Per-player JSON (no key)</div>
                  <div className="text-emerald-300 overflow-x-auto whitespace-pre">
{`const res = await fetch(
  'https://cdn.jsdelivr.net/gh/Mubthaseem/' +
  'zetasports-flutter@main/data/api/leagues/47.json'
);
const { standings, scorers, fixtures } = await res.json();`}
                  </div>
                </div>
              </div>
            </section>

            {liveMatches.length > 0 && (
              <section className="rounded-3xl p-6 bg-gradient-to-r from-red-50 via-white to-rose-50 border border-red-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
                    <h2 className="text-lg font-black uppercase tracking-wide text-slate-950">
                      Live Matches Now ({liveMatches.length})
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('live')}
                    className="text-xs font-bold text-blue-600 hover:text-blue-800"
                  >
                    View all live &rarr;
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filterMatches(liveMatches)
                    .slice(0, 6)
                    .map((m) => (
                      <MatchCard key={m.id} match={m} onClick={() => setSelectedMatch(m)} />
                    ))}
                </div>
              </section>
            )}

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-blue-600" />
                  {todayMatches.length > 0 ? "Today's Matches" : 'Upcoming Fixtures'}
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('fixtures')}
                  className="text-xs font-bold text-blue-600 hover:text-blue-800"
                >
                  Full schedule &rarr;
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filterMatches(todayMatches.length > 0 ? todayMatches : upcomingMatches)
                  .slice(0, 6)
                  .map((m) => (
                    <MatchCard key={m.id} match={m} onClick={() => setSelectedMatch(m)} />
                  ))}
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-600" />
                  Recent Results
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setFixtureMode('results');
                    setTab('fixtures');
                  }}
                  className="text-xs font-bold text-blue-600 hover:text-blue-800"
                >
                  All results &rarr;
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filterMatches(resultsMatches)
                  .slice(0, 6)
                  .map((m) => (
                    <MatchCard key={m.id} match={m} onClick={() => setSelectedMatch(m)} />
                  ))}
              </div>
            </section>

            {news.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                    <Newspaper className="w-5 h-5 text-blue-600" />
                    Latest News
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('news')}
                    className="text-xs font-bold text-blue-600 hover:text-blue-800"
                  >
                    All stories &rarr;
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {news.slice(0, 3).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openArticle(item)}
                      className="text-left rounded-2xl bg-white border border-slate-200 overflow-hidden hover:border-blue-400 hover:shadow-md transition-all"
                    >
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-40 object-cover"
                          loading="lazy"
                        />
                      )}
                      <div className="p-4 space-y-1.5">
                        <div className="text-[11px] font-bold uppercase text-blue-600">
                          {item.source}
                        </div>
                        <div className="font-bold text-sm text-slate-900 line-clamp-2">
                          {item.title}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : tab === 'api' ? (
          <OpenApiPage competitions={competitions} matches={allMatches} players={players} />
        ) : tab === 'embeds' ? (
          <EmbedBuilderPage
            competitions={competitions}
            matches={allMatches}
            players={players}
            favoriteLeagues={favoriteLeagues}
          />
        ) : tab === 'video' ? (
          <VideoStudioPage competitions={competitions} matches={allMatches} players={players} />
        ) : tab === 'live' ? (
          <div className="space-y-6">
            <h1 className="text-2xl font-black text-slate-950 flex items-center gap-2">
              <Radio className="w-6 h-6 text-red-600" />
              Live Matches ({liveMatches.length})
            </h1>
            {filterMatches(liveMatches).length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filterMatches(liveMatches).map((m) => (
                  <MatchCard key={m.id} match={m} onClick={() => setSelectedMatch(m)} />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center space-y-3">
                <Radio className="w-8 h-8 text-slate-400 mx-auto" />
                <h2 className="text-lg font-bold text-slate-900">No Matches In Play Right Now</h2>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Live scores appear here automatically during active kickoffs.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('fixtures')}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold"
                >
                  View Upcoming Schedule
                </button>
              </div>
            )}
          </div>
        ) : tab === 'fixtures' ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-black text-slate-950">Matches</h1>
              <div className="flex bg-slate-200/70 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setFixtureMode('upcoming')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold ${
                    fixtureMode === 'upcoming' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Upcoming ({upcomingMatches.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFixtureMode('results')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold ${
                    fixtureMode === 'results' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Results ({resultsMatches.length})
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filterMatches(fixtureMode === 'upcoming' ? upcomingMatches : resultsMatches)
                .slice(0, 60)
                .map((m) => (
                  <MatchCard key={m.id} match={m} onClick={() => setSelectedMatch(m)} />
                ))}
            </div>
          </div>
        ) : tab === 'standings' ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-black text-slate-950 flex items-center gap-2">
                <Trophy className="w-6 h-6 text-amber-500" />
                Standings &amp; Top Scorers
              </h1>
              <select
                value={selectedCompId}
                onChange={(e) => setSelectedCompId(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold"
              >
                {standingComps.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.country})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 overflow-x-auto">
                {standings?.table?.length ? (
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                      <tr>
                        <th className="py-3 px-4 text-left">#</th>
                        <th className="py-3 px-2 text-left">Team</th>
                        <th className="py-3 px-2 text-center">P</th>
                        <th className="py-3 px-2 text-center">W</th>
                        <th className="py-3 px-2 text-center">D</th>
                        <th className="py-3 px-2 text-center">L</th>
                        <th className="py-3 px-2 text-center">GD</th>
                        <th className="py-3 px-4 text-right">PTS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {standings.table.map((row) => (
                        <tr key={row.teamId} className="border-b last:border-b-0 border-slate-100">
                          <td className="py-2.5 px-4 font-mono font-bold text-slate-500">
                            {row.position}
                          </td>
                          <td className="py-2.5 px-2 font-semibold text-slate-900 flex items-center gap-2">
                            {row.teamLogoUrl && (
                              <img src={row.teamLogoUrl} alt="" className="w-5 h-5 object-contain" />
                            )}
                            {row.teamName}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono">{row.played}</td>
                          <td className="py-2.5 px-2 text-center font-mono">{row.won}</td>
                          <td className="py-2.5 px-2 text-center font-mono">{row.drawn}</td>
                          <td className="py-2.5 px-2 text-center font-mono">{row.lost}</td>
                          <td className="py-2.5 px-2 text-center font-mono">{row.goalDifference}</td>
                          <td className="py-2.5 px-4 text-right font-mono font-black text-blue-700">
                            {row.points}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No standings table available for this competition.
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 h-fit">
                <h2 className="font-bold text-slate-900">Top Scorers</h2>
                {scorers?.scorers?.length ? (
                  <div className="space-y-3">
                    {scorers.scorers.map((s) => (
                      <div key={s.playerId} className="flex items-center justify-between gap-2 text-sm">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            {s.rank}. {s.playerName}
                          </div>
                          <div className="text-xs text-slate-500 truncate">{s.teamName}</div>
                        </div>
                        <span className="font-mono font-black text-blue-600 px-2.5 py-1 rounded-lg bg-blue-50">
                          {s.goals}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No scorer data available.</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <h1 className="text-2xl font-black text-slate-950">Football News</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {news.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openArticle(item)}
                  className="text-left rounded-2xl bg-white border border-slate-200 overflow-hidden hover:border-blue-400 hover:shadow-md transition-all"
                >
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-44 object-cover"
                      loading="lazy"
                    />
                  )}
                  <div className="p-4 space-y-2">
                    <div className="text-[11px] font-bold uppercase text-blue-600">
                      {item.source} · {new Date(item.publishedAt).toLocaleDateString()}
                    </div>
                    <h3 className="font-bold text-slate-900 line-clamp-2">{item.title}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2">{item.summary}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <Globe className="w-4 h-4 text-blue-600" />
            ZETA SPORTS — Open-Source Football API, Embeds &amp; Video Studio (MIT)
          </div>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/Mubthaseem/zetasports-flutter"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-600 hover:underline"
            >
              GitHub Repository
            </a>
            <span>jsDelivr Multi-CDN · Zero API Keys</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

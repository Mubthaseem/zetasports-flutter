import {
  Competition,
  CompetitionScorers,
  CompetitionStandings,
  Fixture,
  MatchEventsData,
  MatchLineups,
  MatchStatistics,
  NewsArticle,
  NewsItem,
  SyncMeta,
} from '../types';

const CDN_BASE_URL =
  'https://cdn.jsdelivr.net/gh/Mubthaseem/zetasports-flutter@main/data';
const PAGES_BASE_URL =
  'https://mubthaseem.github.io/zetasports-flutter/data';
const RAW_BASE_URL =
  'https://raw.githubusercontent.com/Mubthaseem/zetasports-flutter/main/data';
const LOCAL_BASE_URL = './data';

const memCache = new Map<string, { ts: number; data: unknown }>();

async function fetchJson<T>(path: string, ttlMs = 60_000): Promise<T | null> {
  const now = Date.now();
  const hit = memCache.get(path);
  if (hit && now - hit.ts < ttlMs) {
    return hit.data as T;
  }

  const cacheBuster = ttlMs <= 20_000 ? `?_t=${Math.floor(now / 15_000)}` : '';
  const sources = [
    `${LOCAL_BASE_URL}/${path}${cacheBuster}`,
    `${CDN_BASE_URL}/${path}`,
    `${RAW_BASE_URL}/${path}${cacheBuster}`,
  ];

  for (const url of sources) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const parsed = (await res.json()) as T;
        memCache.set(path, { ts: now, data: parsed });
        return parsed;
      }
    } catch {
      // Try next mirror
    }
  }
  return null;
}

export function isMatchLive(m: Fixture): boolean {
  const status = String(m?.status || '').toUpperCase();
  const minute = String(m?.minute || '').toUpperCase().trim();
  if (
    minute === 'FT' ||
    minute === 'AET' ||
    minute === 'PEN' ||
    minute === 'CANC' ||
    minute === 'PST'
  ) {
    return false;
  }
  return status === 'IN_PLAY' || status === 'PAUSED' || status === 'LIVE';
}

export const DataAPI = {
  clearCache() {
    memCache.clear();
  },

  getEndpoints() {
    const pagesOrigin =
      typeof window !== 'undefined' && window.location.hostname.includes('github.io')
        ? new URL('./data/', window.location.href).href.replace(/\/$/, '')
        : PAGES_BASE_URL;

    return {
      cdnBase: CDN_BASE_URL,
      pagesBase: pagesOrigin,
      rawBase: RAW_BASE_URL,
      list: [
        {
          id: 'matches',
          name: 'Matches Feed',
          path: 'api/matches.json',
          desc: 'Live in-play matches, today schedule, 30d upcoming fixtures, and 7d results.',
        },
        {
          id: 'leagues',
          name: 'Leagues, Standings & Scorers',
          path: 'api/leagues.json',
          desc: 'All 26+ competitions with full standings tables and top scorer leaderboards.',
        },
        {
          id: 'news',
          name: 'Football News Feed',
          path: 'api/news.json',
          desc: 'Latest global football headlines, summaries, and active article bodies.',
        },
        {
          id: 'details',
          name: 'Match Details Feed',
          path: 'api/details.json',
          desc: 'Pre-match previews, starting lineups, events, and team statistics.',
        },
        {
          id: 'meta',
          name: 'Sync Metadata',
          path: 'meta.json',
          desc: 'Platform health check, last successful sync timestamp, and active counts.',
        },
      ],
    };
  },

  async getMeta(): Promise<SyncMeta | null> {
    return fetchJson<SyncMeta>('meta.json', 15_000);
  },

  async getCompetitions(): Promise<Competition[]> {
    return (await fetchJson<Competition[]>('competitions.json', 300_000)) || [];
  },

  async getLiveFixtures(): Promise<Fixture[]> {
    const live = (await fetchJson<Fixture[]>('fixtures/live.json', 15_000)) || [];
    return live.filter(isMatchLive);
  },

  async getTodayFixtures(): Promise<Fixture[]> {
    return (await fetchJson<Fixture[]>('fixtures/today.json', 30_000)) || [];
  },

  async getUpcomingFixtures(): Promise<Fixture[]> {
    return (await fetchJson<Fixture[]>('fixtures/upcoming.json', 120_000)) || [];
  },

  async getResultsFixtures(): Promise<Fixture[]> {
    return (await fetchJson<Fixture[]>('fixtures/results.json', 120_000)) || [];
  },

  async findMatchById(matchId: string): Promise<Fixture | null> {
    const [live, today, upcoming, results] = await Promise.all([
      this.getLiveFixtures(),
      this.getTodayFixtures(),
      this.getUpcomingFixtures(),
      this.getResultsFixtures(),
    ]);
    return (
      [...live, ...today, ...upcoming, ...results].find(
        (m) => String(m.id) === String(matchId)
      ) || null
    );
  },

  async getStandings(competitionId: string): Promise<CompetitionStandings | null> {
    return fetchJson<CompetitionStandings>(`matches/standings/${competitionId}.json`, 180_000);
  },

  async getScorers(competitionId: string): Promise<CompetitionScorers | null> {
    return fetchJson<CompetitionScorers>(`matches/scorers/${competitionId}.json`, 180_000);
  },

  async getMatchLineups(matchId: string): Promise<MatchLineups | null> {
    return fetchJson<MatchLineups>(`matches/lineups/${matchId}.json`, 60_000);
  },

  async getMatchStats(matchId: string): Promise<MatchStatistics | null> {
    return fetchJson<MatchStatistics>(`matches/statistics/${matchId}.json`, 60_000);
  },

  async getMatchEvents(matchId: string): Promise<MatchEventsData | null> {
    return fetchJson<MatchEventsData>(`matches/events/${matchId}.json`, 30_000);
  },

  async getLatestNews(): Promise<NewsItem[]> {
    return (await fetchJson<NewsItem[]>('news/latest.json', 120_000)) || [];
  },

  async getNewsArticle(articleId: string): Promise<NewsArticle | null> {
    return fetchJson<NewsArticle>(`news/articles/${articleId}.json`, 300_000);
  },
};

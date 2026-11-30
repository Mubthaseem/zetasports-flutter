import fs from 'fs';
import path from 'path';
import { DataStorage } from '../utils/storage.js';

function loadDirectoryJson<T = any>(storage: DataStorage, relativeSubdir: string): Record<string, T> {
  const result: Record<string, T> = {};
  const fullDir = storage.resolvePath(relativeSubdir);
  if (fs.existsSync(fullDir)) {
    const files = fs.readdirSync(fullDir).filter(f => f.endsWith('.json'));
    for (const file of files) {
      const id = file.replace('.json', '');
      const data = storage.readJson<T>(`${relativeSubdir}/${file}`);
      if (data) {
        result[id] = data;
      }
    }
  }
  return result;
}

export async function buildApiBundle(): Promise<void> {
  console.log('=== [ZETA SPORTS] Building Unified Master & Modular API Bundles ===');
  const storage = new DataStorage();

  // Core metadata
  const meta = storage.readJson<any>('meta.json') || {};

  // Competitions & Fixtures
  const competitions = storage.readJson<any[]>('competitions.json') || [];
  const live = storage.readJson<any[]>('fixtures/live.json') || [];
  const today = storage.readJson<any[]>('fixtures/today.json') || [];
  const upcoming = storage.readJson<any[]>('fixtures/upcoming.json') || [];
  const results = storage.readJson<any[]>('fixtures/results.json') || [];

  // News headlines & Full articles
  const news = storage.readJson<any[]>('news/latest.json') || [];
  const articles = loadDirectoryJson(storage, 'news/articles');

  // Match details & league data
  const previews = loadDirectoryJson(storage, 'matches/preview');
  const standings = loadDirectoryJson(storage, 'matches/standings');
  const scorers = loadDirectoryJson(storage, 'matches/scorers');
  const lineups = loadDirectoryJson(storage, 'matches/lineups');
  const events = loadDirectoryJson(storage, 'matches/events');
  const statistics = loadDirectoryJson(storage, 'matches/statistics');

  const generatedAt = new Date().toISOString();
  const apiKey = 'zeta_public_free_feed';
  const cdnBase = 'https://cdn.jsdelivr.net/gh/Mubthaseem/zetasports-flutter@main/data';
  const repoRawBase = 'https://raw.githubusercontent.com/Mubthaseem/zetasports-flutter/main/data';
  const pagesBase = 'https://mubthaseem.github.io/zetasports-flutter/data';

  // Keep only articles referenced by current news headlines so bundles stay fast (<500 KB)
  const activeNewsIds = new Set(news.map((n: any) => String(n.id)));
  const activeArticles: Record<string, any> = {};
  for (const [id, art] of Object.entries(articles)) {
    if (activeNewsIds.has(id)) {
      activeArticles[id] = art;
    }
  }

  const summary = {
    competitionsCount: competitions.length,
    liveMatches: live.length,
    todayMatches: today.length,
    upcomingMatches: upcoming.length,
    resultsMatches: results.length,
    newsHeadlinesCount: news.length,
    fullArticlesCount: Object.keys(activeArticles).length,
    standingsLeaguesCount: Object.keys(standings).length,
    scorersLeaguesCount: Object.keys(scorers).length,
    previewsCount: Object.keys(previews).length,
    lineupsCount: Object.keys(lineups).length,
    eventsCount: Object.keys(events).length,
    statisticsCount: Object.keys(statistics).length
  };

  const endpointLinks = {
    master: {
      cdn: `${cdnBase}/api.json`,
      raw: `${repoRawBase}/api.json`,
      pages: `${pagesBase}/api.json`
    },
    matches: {
      cdn: `${cdnBase}/api/matches.json`,
      raw: `${repoRawBase}/api/matches.json`,
      pages: `${pagesBase}/api/matches.json`
    },
    news: {
      cdn: `${cdnBase}/api/news.json`,
      raw: `${repoRawBase}/api/news.json`,
      pages: `${pagesBase}/api/news.json`
    },
    leagues: {
      cdn: `${cdnBase}/api/leagues.json`,
      raw: `${repoRawBase}/api/leagues.json`,
      pages: `${pagesBase}/api/leagues.json`
    },
    details: {
      cdn: `${cdnBase}/api/details.json`,
      raw: `${repoRawBase}/api/details.json`,
      pages: `${pagesBase}/api/details.json`
    }
  };

  // 1. MASTER ALL-IN-ONE BUNDLE (api.json)
  const masterBundle = {
    status: 'success',
    meta: {
      platform: 'Zeta Sports Open Football API',
      version: '2.0.0',
      generatedAt,
      provider: meta.provider || 'FotMob Free Public Gateway',
      apiKey,
      summary,
      endpoints: endpointLinks
    },
    competitions,
    live,
    today,
    upcoming,
    results,
    news,
    articles: activeArticles,
    standings,
    scorers,
    previews,
    lineups,
    events,
    statistics
  };

  // 2. MODULAR MATCHES ENDPOINT (api/matches.json)
  const matchesBundle = {
    status: 'success',
    meta: {
      platform: 'Zeta Sports Open Football API - Matches Feed',
      generatedAt,
      apiKey,
      summary: {
        liveMatches: live.length,
        todayMatches: today.length,
        upcomingMatches: upcoming.length,
        resultsMatches: results.length
      },
      endpoints: endpointLinks.matches
    },
    live,
    today,
    upcoming,
    results
  };

  // 3. MODULAR NEWS & ARTICLES ENDPOINT (api/news.json)
  const newsBundle = {
    status: 'success',
    meta: {
      platform: 'Zeta Sports Open Football API - News & Articles Feed',
      generatedAt,
      apiKey,
      articleBaseUrl: `${cdnBase}/news/articles`,
      summary: {
        newsHeadlinesCount: news.length,
        fullArticlesCount: Object.keys(activeArticles).length
      },
      endpoints: endpointLinks.news
    },
    news,
    articles: activeArticles
  };

  // 4. MODULAR LEAGUES & STANDINGS & SCORERS ENDPOINT (api/leagues.json)
  const leaguesBundle = {
    status: 'success',
    meta: {
      platform: 'Zeta Sports Open Football API - Leagues & Tables Feed',
      generatedAt,
      apiKey,
      summary: {
        competitionsCount: competitions.length,
        standingsLeaguesCount: Object.keys(standings).length,
        scorersLeaguesCount: Object.keys(scorers).length
      },
      endpoints: endpointLinks.leagues
    },
    competitions,
    standings,
    scorers
  };

  // 5. MODULAR MATCH DETAILS ENDPOINT (api/details.json)
  const detailsBundle = {
    status: 'success',
    meta: {
      platform: 'Zeta Sports Open Football API - Match Details & Analytics Feed',
      generatedAt,
      apiKey,
      summary: {
        previewsCount: Object.keys(previews).length,
        lineupsCount: Object.keys(lineups).length,
        eventsCount: Object.keys(events).length,
        statisticsCount: Object.keys(statistics).length
      },
      endpoints: endpointLinks.details
    },
    previews,
    lineups,
    events,
    statistics
  };

  // Ensure api/ subdirectories exist
  for (const sub of ['api', 'api/leagues', 'api/matches', 'api/players']) {
    const dir = storage.resolvePath(sub);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  // 6. PER-LEAGUE API ENDPOINTS (api/leagues/{id}.json)
  const allFixtures = [...live, ...today, ...upcoming, ...results];
  const uniqueFixturesMap = new Map<string, any>();
  for (const f of allFixtures) {
    if (f?.id) uniqueFixturesMap.set(String(f.id), f);
  }

  for (const comp of competitions) {
    const cid = String(comp.id);
    const leagueFixtures = Array.from(uniqueFixturesMap.values()).filter(
      (f: any) => String(f.competitionId) === cid
    );
    await storage.writeJson(
      `api/leagues/${cid}.json`,
      {
        status: 'success',
        meta: {
          platform: 'Zeta Sports Open Football API - Per-League Feed',
          generatedAt,
          apiKey,
          competitionId: cid,
          endpoints: {
            cdn: `${cdnBase}/api/leagues/${cid}.json`,
            pages: `${pagesBase}/api/leagues/${cid}.json`,
            raw: `${repoRawBase}/api/leagues/${cid}.json`
          }
        },
        league: comp,
        standings: standings[cid] || null,
        scorers: scorers[cid] || null,
        fixtures: leagueFixtures
      },
      true
    );
  }

  // 7. PER-MATCH API ENDPOINTS (api/matches/{id}.json)
  const matchTargets = [
    ...live,
    ...today,
    ...results.slice(0, 60),
    ...upcoming.slice(0, 60)
  ];
  const seenMatchIds = new Set<string>();
  for (const m of matchTargets) {
    const mid = String(m.id);
    if (seenMatchIds.has(mid)) continue;
    seenMatchIds.add(mid);
    await storage.writeJson(
      `api/matches/${mid}.json`,
      {
        status: 'success',
        meta: {
          platform: 'Zeta Sports Open Football API - Per-Match Feed',
          generatedAt,
          apiKey,
          matchId: mid,
          endpoints: {
            cdn: `${cdnBase}/api/matches/${mid}.json`,
            pages: `${pagesBase}/api/matches/${mid}.json`,
            raw: `${repoRawBase}/api/matches/${mid}.json`
          }
        },
        match: m,
        preview: previews[mid] || null,
        events: events[mid] || null,
        lineups: lineups[mid] || null,
        statistics: statistics[mid] || null
      },
      true
    );
  }

  // 8. PER-PLAYER API ENDPOINTS (api/players/{playerId}.json + api/players/index.json)
  const playersDirectory: any[] = [];
  for (const [cid, scorerData] of Object.entries(scorers)) {
    const list = (scorerData as any)?.scorers || [];
    for (const p of list) {
      const pid = String(p.playerId);
      const playerRecord = {
        ...p,
        competitionId: cid,
        competitionName: (scorerData as any)?.competitionName || '',
        endpoints: {
          cdn: `${cdnBase}/api/players/${pid}.json`,
          pages: `${pagesBase}/api/players/${pid}.json`,
          raw: `${repoRawBase}/api/players/${pid}.json`,
          embed: `https://mubthaseem.github.io/zetasports-flutter/?embed=player&league=${cid}&player=${pid}`
        }
      };
      playersDirectory.push(playerRecord);
      await storage.writeJson(
        `api/players/${pid}.json`,
        {
          status: 'success',
          meta: {
            platform: 'Zeta Sports Open Football API - Per-Player Feed',
            generatedAt,
            apiKey,
            playerId: pid
          },
          player: playerRecord
        },
        true
      );
    }
  }
  await storage.writeJson(
    'api/players/index.json',
    {
      status: 'success',
      meta: {
        platform: 'Zeta Sports Open Football API - Players Index',
        generatedAt,
        apiKey,
        count: playersDirectory.length
      },
      players: playersDirectory
    },
    true
  );

  // Write minified bundles for fast edge-CDN delivery
  await storage.writeJson('api.json', masterBundle, true);
  await storage.writeJson('api/matches.json', matchesBundle, true);
  await storage.writeJson('api/news.json', newsBundle, true);
  await storage.writeJson('api/leagues.json', leaguesBundle, true);
  await storage.writeJson('api/details.json', detailsBundle, true);

  const masterKb = Math.round(JSON.stringify(masterBundle).length / 1024);
  const matchesKb = Math.round(JSON.stringify(matchesBundle).length / 1024);
  const newsKb = Math.round(JSON.stringify(newsBundle).length / 1024);
  const leaguesKb = Math.round(JSON.stringify(leaguesBundle).length / 1024);
  const detailsKb = Math.round(JSON.stringify(detailsBundle).length / 1024);

  console.log(`Saved master api.json (${masterKb} KB)`);
  console.log(`Saved modular api/matches.json (${matchesKb} KB)`);
  console.log(`Saved modular api/news.json (${newsKb} KB)`);
  console.log(`Saved modular api/leagues.json (${leaguesKb} KB)`);
  console.log(`Saved modular api/details.json (${detailsKb} KB)`);
  console.log('=== All Unified and Modular API Bundles Built Successfully! ===');
}

// Auto-run if executed directly
if (process.argv[1] && (process.argv[1].endsWith('build-api-bundle.ts') || process.argv[1].endsWith('build-api-bundle.js'))) {
  buildApiBundle().catch(err => {
    console.error('Fatal bundle error:', err);
    process.exit(1);
  });
}


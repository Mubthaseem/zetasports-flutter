# ZETA SPORTS — Free Open-Source Football JSON API & Embeddable Widgets

[![MIT License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![CDN Powered by jsDelivr](https://img.shields.io/badge/CDN-jsDelivr%20Multi--CDN-orange.svg)](https://cdn.jsdelivr.net/gh/Mubthaseem/zetasports-flutter@main/data/meta.json)
[![Live Playground](https://img.shields.io/badge/Live-API%20Playground%20%26%20Embeds-2563eb.svg)](https://mubthaseem.github.io/zetasports-flutter/)

**Zero API keys. Zero rate limits. 100% CORS-enabled static JSON & 1-line `<iframe>` widgets.**  
Built for developers, student projects, React/Next.js/Flutter apps, Notion dashboards, and sports blogs across **26+ global football competitions**.

**Live Portal & Interactive Playground:** https://mubthaseem.github.io/zetasports-flutter/

---

## Free Open JSON Endpoints (jsDelivr Multi-CDN)

| Feed | jsDelivr CDN URL | Contents |
|---|---|---|
| **Matches** | `https://cdn.jsdelivr.net/gh/Mubthaseem/zetasports-flutter@main/data/api/matches.json` | Live in-play matches, today's fixtures, 30d upcoming, 7d results |
| **Leagues & Tables** | `https://cdn.jsdelivr.net/gh/Mubthaseem/zetasports-flutter@main/data/api/leagues.json` | Competitions, standings tables, top scorers |
| **Football News** | `https://cdn.jsdelivr.net/gh/Mubthaseem/zetasports-flutter@main/data/api/news.json` | Latest headlines, summaries, and active article bodies |
| **Match Details** | `https://cdn.jsdelivr.net/gh/Mubthaseem/zetasports-flutter@main/data/api/details.json` | Lineups, goal/card events, and match stats |
| **Health & Meta** | `https://cdn.jsdelivr.net/gh/Mubthaseem/zetasports-flutter@main/data/meta.json` | Sync timestamp and active live match count |

> **Mirrors:** Replace the base URL with `https://mubthaseem.github.io/zetasports-flutter/data/...` or `https://raw.githubusercontent.com/Mubthaseem/zetasports-flutter/main/data/...`.

### Quickstart (`fetch` / `curl` / `Python`)

```javascript
const res = await fetch(
  'https://cdn.jsdelivr.net/gh/Mubthaseem/zetasports-flutter@main/data/api/matches.json'
);
const { live, today, upcoming, results } = await res.json();
```

```bash
curl -s "https://cdn.jsdelivr.net/gh/Mubthaseem/zetasports-flutter@main/data/meta.json"
```

```python
import requests
data = requests.get(
    "https://cdn.jsdelivr.net/gh/Mubthaseem/zetasports-flutter@main/data/api/leagues.json"
).json()
```

---

## 1-Line Embeddable `<iframe>` Widgets

Generate customized widgets in the [**Embed Studio**](https://mubthaseem.github.io/zetasports-flutter/) or paste any URL below with `&theme=light` or `&theme=dark`:

| Widget | Embed URL |
|---|---|
| **Player / Top Scorer Card** | `https://mubthaseem.github.io/zetasports-flutter/?embed=player&league=47&rank=1&theme=dark` |
| **Match Scoreboard Card** | `https://mubthaseem.github.io/zetasports-flutter/?embed=match&theme=light` |
| **Live Scores Ticker** | `https://mubthaseem.github.io/zetasports-flutter/?embed=live&limit=8&theme=light` |
| **League Standings Table** | `https://mubthaseem.github.io/zetasports-flutter/?embed=standings&league=47&limit=10&theme=light` |
| **Top Scorers Leaderboard** | `https://mubthaseem.github.io/zetasports-flutter/?embed=scorers&league=47&limit=8&theme=dark` |
| **Upcoming Fixtures** | `https://mubthaseem.github.io/zetasports-flutter/?embed=fixtures&league=47&limit=6&theme=light` |

```html
<iframe
  src="https://mubthaseem.github.io/zetasports-flutter/?embed=player&league=47&rank=1&theme=dark"
  width="100%"
  height="240"
  style="border:0;border-radius:16px;overflow:hidden;"
  loading="lazy"
  title="ZETA SPORTS Player Card"
></iframe>
```

---

## Architecture (10,000+ Concurrent Users at $0 Cost)

1. **Automated Sync Workflows (`.github/workflows/`):** TypeScript `data-pipeline` syncs fixtures, live scores, standings, top scorers, and news on schedule and pushes static JSON to `data/`.
2. **jsDelivr Multi-CDN + Auto-Purge:** Workflows automatically purge updated endpoints on `purge.jsdelivr.net`, keeping global edge caches fresh with unlimited bandwidth.
3. **Resilient Frontend (`frontend/`):** React + Vite + Tailwind app deployed to GitHub Pages with in-memory caching, dual-CDN failover, visibility-aware polling, and strict in-play match filtering.

## Local Development

```bash
# Sync fresh football data into data/
npm ci --prefix data-pipeline
npm run sync:fixtures --prefix data-pipeline
npm run sync:live --prefix data-pipeline
npm run sync:standings --prefix data-pipeline
npm run sync:news --prefix data-pipeline

# Run frontend locally
npm ci --prefix frontend
npm run dev --prefix frontend
```

## License

[MIT](LICENSE)

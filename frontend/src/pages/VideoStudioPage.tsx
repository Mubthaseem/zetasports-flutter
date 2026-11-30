import React from 'react';
import { Download, Film, Image as ImageIcon, Play, RotateCcw, Sparkles, Upload } from 'lucide-react';
import { Competition, Fixture } from '../types';
import { PlayerDirectoryEntry } from '../services/api';

interface Props {
  competitions: Competition[];
  matches: Fixture[];
  players: PlayerDirectoryEntry[];
}

type StudioMode = 'prematch' | 'player' | 'recap';
type AspectRatio = '16:9' | '9:16' | '1:1';

function toDateInput(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function loadCorsImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export const VideoStudioPage: React.FC<Props> = ({ competitions, matches, players }) => {
  const [mode, setMode] = React.useState<StudioMode>('prematch');
  const [aspect, setAspect] = React.useState<AspectRatio>('16:9');
  const [leagueId, setLeagueId] = React.useState('47');
  const [fromDate, setFromDate] = React.useState(() => toDateInput(new Date(Date.now() - 7 * 86400_000)));
  const [toDate, setToDate] = React.useState(() => toDateInput(new Date(Date.now() + 14 * 86400_000)));
  const [matchId, setMatchId] = React.useState('');
  const [playerId, setPlayerId] = React.useState('');

  const [bg1, setBg1] = React.useState('090d16');
  const [bg2, setBg2] = React.useState('1e3a8a');
  const [accent, setAccent] = React.useState('38bdf8');
  const [headline, setHeadline] = React.useState('MATCHDAY PREVIEW');
  const [customPlayerUrl, setCustomPlayerUrl] = React.useState('');

  const [playing, setPlaying] = React.useState(true);
  const [recording, setRecording] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const assetsRef = React.useRef<{
    leagueLogo: HTMLImageElement | null;
    homeLogo: HTMLImageElement | null;
    awayLogo: HTMLImageElement | null;
    playerImg: HTMLImageElement | null;
  }>({ leagueLogo: null, homeLogo: null, awayLogo: null, playerImg: null });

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
    }
  }, [filteredMatches, matchId]);

  const leaguePlayers = React.useMemo(
    () => players.filter((p) => String(p.competitionId) === String(leagueId)),
    [players, leagueId]
  );

  React.useEffect(() => {
    if (leaguePlayers.length > 0 && !leaguePlayers.some((p) => p.playerId === playerId)) {
      setPlayerId(leaguePlayers[0].playerId);
    }
  }, [leaguePlayers, playerId]);

  const activeComp = competitions.find((c) => String(c.id) === String(leagueId));
  const activeMatch = filteredMatches.find((m) => m.id === matchId) || filteredMatches[0] || matches[0];
  const activePlayer = leaguePlayers.find((p) => p.playerId === playerId) || leaguePlayers[0] || players[0];

  const dims =
    aspect === '9:16'
      ? { w: 720, h: 1280 }
      : aspect === '1:1'
      ? { w: 1080, h: 1080 }
      : { w: 1280, h: 720 };

  // Preload logos & player photo
  React.useEffect(() => {
    let alive = true;
    const leagueUrl = activeComp?.logoUrl || `https://images.fotmob.com/image_resources/logo/leaguelogo/${leagueId}.png`;
    const homeUrl = activeMatch?.homeTeam.logoUrl || '';
    const awayUrl = activeMatch?.awayTeam.logoUrl || '';
    const playerUrl =
      customPlayerUrl ||
      (activePlayer?.playerId
        ? `https://images.fotmob.com/image_resources/playerimages/${activePlayer.playerId}.png`
        : '');

    Promise.all([
      loadCorsImage(leagueUrl),
      loadCorsImage(homeUrl),
      loadCorsImage(awayUrl),
      loadCorsImage(playerUrl),
    ]).then(([lg, hm, aw, pl]) => {
      if (!alive) return;
      assetsRef.current = { leagueLogo: lg, homeLogo: hm, awayLogo: aw, playerImg: pl };
    });
    return () => {
      alive = false;
    };
  }, [leagueId, activeComp?.logoUrl, activeMatch?.id, activePlayer?.playerId, customPlayerUrl]);

  const drawFrame = React.useCallback(
    (tNorm: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { w, h } = dims;
      const ease = 1 - Math.pow(1 - Math.min(1, tNorm * 2.2), 3);

      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, `#${bg1}`);
      grad.addColorStop(1, `#${bg2}`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle animated glow circle
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = `#${accent}`;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.45, Math.min(w, h) * (0.28 + 0.04 * Math.sin(tNorm * Math.PI * 2)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Top League Pill + Logo
      const { leagueLogo, homeLogo, awayLogo, playerImg } = assetsRef.current;
      ctx.save();
      ctx.globalAlpha = ease;
      const topY = h * 0.11;
      if (leagueLogo) {
        ctx.drawImage(leagueLogo, w * 0.5 - 24, topY - 52, 48, 48);
      }
      ctx.fillStyle = `#${accent}`;
      ctx.font = `800 ${Math.round(w * 0.024)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(
        `${(activeComp?.name || 'ZETA SPORTS').toUpperCase()} · ${headline.toUpperCase()}`,
        w * 0.5,
        topY + 24
      );
      ctx.restore();

      if (mode === 'player' && activePlayer) {
        // Player Spotlight + Thumbnail
        const cy = h * 0.48;
        ctx.save();
        ctx.globalAlpha = ease;
        if (playerImg) {
          const size = Math.min(w, h) * 0.34;
          ctx.save();
          ctx.beginPath();
          ctx.arc(w * 0.5, cy - size * 0.15, size * 0.5, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(playerImg, w * 0.5 - size * 0.5, cy - size * 0.65, size, size);
          ctx.restore();
        }
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${Math.round(w * 0.05)}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(activePlayer.playerName, w * 0.5, h * 0.68);

        ctx.fillStyle = `#${accent}`;
        ctx.font = `700 ${Math.round(w * 0.028)}px Inter, sans-serif`;
        ctx.fillText(
          `${activePlayer.teamName} · #${activePlayer.rank} SCORER`,
          w * 0.5,
          h * 0.74
        );

        const goalsVal = Math.round(activePlayer.goals * ease);
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${Math.round(w * 0.08)}px JetBrains Mono, monospace`;
        ctx.fillText(`${goalsVal} GOALS`, w * 0.5, h * 0.86);
        ctx.restore();
      } else if (activeMatch) {
        // Pre-Match / Recap with Team Logos + Optional Player Photo
        const cy = h * 0.48;
        const spread = w * (aspect === '9:16' ? 0.24 : 0.27) * ease;
        const logoSize = Math.min(w, h) * 0.18;

        if (homeLogo) {
          ctx.drawImage(homeLogo, w * 0.5 - spread - logoSize / 2, cy - logoSize / 2, logoSize, logoSize);
        }
        if (awayLogo) {
          ctx.drawImage(awayLogo, w * 0.5 + spread - logoSize / 2, cy - logoSize / 2, logoSize, logoSize);
        }

        // Player watermark in background if loaded
        if (playerImg) {
          ctx.save();
          ctx.globalAlpha = 0.22 * ease;
          const ps = Math.min(w, h) * 0.36;
          ctx.drawImage(playerImg, w * 0.5 - ps / 2, cy - ps * 0.55, ps, ps);
          ctx.restore();
        }

        // Team Names
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 ${Math.round(w * 0.028)}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(activeMatch.homeTeam.shortName || activeMatch.homeTeam.name, w * 0.5 - spread, cy + logoSize * 0.78);
        ctx.fillText(activeMatch.awayTeam.shortName || activeMatch.awayTeam.name, w * 0.5 + spread, cy + logoSize * 0.78);

        // Center Score / VS
        const hasScore = mode === 'recap' && activeMatch.score?.home !== null;
        ctx.fillStyle = `#${accent}`;
        ctx.font = `900 ${Math.round(w * 0.065)}px JetBrains Mono, monospace`;
        ctx.fillText(
          hasScore ? `${activeMatch.score.home} - ${activeMatch.score.away}` : 'VS',
          w * 0.5,
          cy + 16
        );

        // Kickoff / Venue Bar
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = `600 ${Math.round(w * 0.022)}px JetBrains Mono, monospace`;
        ctx.fillText(
          `${new Date(activeMatch.utcDate).toLocaleString()} ${activeMatch.venue ? '· ' + activeMatch.venue : ''}`,
          w * 0.5,
          h * 0.84
        );
      }

      // Watermark
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = `600 ${Math.round(w * 0.016)}px JetBrains Mono, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('ZETA SPORTS · OPEN FOOTBALL API', w * 0.5, h * 0.94);
    },
    [dims, bg1, bg2, accent, headline, mode, aspect, activeComp, activeMatch, activePlayer]
  );

  // Animation loop
  React.useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = playing ? ((now - start) % 5000) / 5000 : 1;
      setProgress(Math.round(t * 100));
      drawFrame(t);
      if (playing) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, drawFrame]);

  const downloadThumbnail = () => {
    drawFrame(1);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `zetasports-thumbnail-${mode}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const recordVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') return;
    setRecording(true);
    setPlaying(false);

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `zetasports-${mode}-${aspect.replace(':', 'x')}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      setRecording(false);
      setPlaying(true);
    };

    recorder.start();
    const durationMs = 5000;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / durationMs);
      setProgress(Math.round(t * 100));
      drawFrame(t);
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        recorder.stop();
      }
    };
    requestAnimationFrame(step);
  };

  const handleUploadPlayer = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setCustomPlayerUrl(URL.createObjectURL(f));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-purple-950 to-blue-950 text-white p-6 sm:p-7 shadow-md">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-200 text-xs font-bold mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          BROWSER VIDEO &amp; THUMBNAIL STUDIO
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          Animated Pre-Match Videos &amp; PNG Thumbnails
        </h1>
        <p className="text-sm text-slate-300 mt-1 max-w-2xl">
          Create 30fps animated match intros, player spotlights, and YouTube/Reels thumbnails with
          real league logos, team crests, and player photos—rendered 100% in your browser.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'prematch', label: 'Pre-Match' },
                { id: 'player', label: 'Player' },
                { id: 'recap', label: 'Recap' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  setHeadline(m.id === 'prematch' ? 'MATCHDAY PREVIEW' : m.id === 'player' ? 'PLAYER SPOTLIGHT' : 'FULL TIME RECAP');
                }}
                className={`py-2 rounded-xl border text-xs font-bold ${
                  mode === m.id ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(['16:9', '9:16', '1:1'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setAspect(r)}
                className={`py-1.5 rounded-xl border text-xs font-bold ${
                  aspect === r ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {r} {r === '16:9' ? 'YouTube' : r === '9:16' ? 'Reels' : 'Square'}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">1. League</label>
            <select
              value={leagueId}
              onChange={(e) => setLeagueId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              {competitions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.country})
                </option>
              ))}
            </select>
          </div>

          {mode !== 'player' ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  2. Match ({filteredMatches.length})
                </label>
                <select
                  value={matchId}
                  onChange={(e) => setMatchId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  {filteredMatches.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.homeTeam.name} vs {m.awayTeam.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">2. Player</label>
              <select
                value={playerId}
                onChange={(e) => setPlayerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                {leaguePlayers.map((p) => (
                  <option key={p.playerId} value={p.playerId}>
                    {p.playerName} — {p.teamName} ({p.goals}G)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Headline Text</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="text-[11px] font-semibold text-slate-600">
              BG 1
              <input type="color" value={`#${bg1}`} onChange={(e) => setBg1(e.target.value.replace('#', ''))} className="mt-1 block w-full h-8 rounded border" />
            </label>
            <label className="text-[11px] font-semibold text-slate-600">
              BG 2
              <input type="color" value={`#${bg2}`} onChange={(e) => setBg2(e.target.value.replace('#', ''))} className="mt-1 block w-full h-8 rounded border" />
            </label>
            <label className="text-[11px] font-semibold text-slate-600">
              Accent
              <input type="color" value={`#${accent}`} onChange={(e) => setAccent(e.target.value.replace('#', ''))} className="mt-1 block w-full h-8 rounded border" />
            </label>
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-50 w-full justify-center">
            <Upload className="w-4 h-4 text-blue-600" />
            Upload Custom Player Photo (optional)
            <input type="file" accept="image/*" onChange={handleUploadPlayer} className="hidden" />
          </label>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={downloadThumbnail}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
            >
              <ImageIcon className="w-4 h-4" />
              Download PNG
            </button>
            <button
              type="button"
              onClick={recordVideo}
              disabled={recording}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60"
            >
              <Film className="w-4 h-4" />
              {recording ? `Recording ${progress}%` : 'Export Video'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900">
              Canvas Preview ({dims.w}×{dims.h})
            </span>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700"
            >
              {playing ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Pause Loop' : 'Play Loop'}
            </button>
          </div>
          <div className="rounded-3xl bg-slate-950 border border-slate-800 p-4 flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={dims.w}
              height={dims.h}
              className="max-w-full max-h-[540px] rounded-2xl shadow-lg"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

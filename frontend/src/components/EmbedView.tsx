import React from 'react';
import { Award, Calendar, ExternalLink, Radio, Shield, Trophy } from 'lucide-react';
import { CompetitionScorers, CompetitionStandings, Fixture } from '../types';
import { DataAPI, isMatchLive } from '../services/api';

export type EmbedType = 'player' | 'match' | 'live' | 'standings' | 'scorers' | 'fixtures';

export interface DesignConfig {
  theme: 'light' | 'dark';
  bg1: string;
  bg2: string;
  angle: number;
  text: string;
  muted: string;
  accent: string;
  border: string;
  bw: number;
  radius: number;
  shadow: 'none' | 'soft' | 'elevated' | 'glow';
  font: 'sans' | 'mono' | 'serif';
  pad: 'compact' | 'normal' | 'spacious';
  align: 'left' | 'center';
  logos: boolean;
  stats: boolean;
  header: boolean;
  branding: boolean;
}

export interface EmbedParams extends Partial<DesignConfig> {
  embed: EmbedType;
  league?: string;
  id?: string;
  rank?: number;
  player?: string;
  limit?: number;
}

function cleanHex(v: string | undefined, fallback: string): string {
  const s = String(v || '').replace('#', '').trim();
  return /^[0-9a-fA-F]{6}$/.test(s) ? `#${s}` : `#${fallback}`;
}

export const EmbedView: React.FC<{ params: EmbedParams }> = ({ params }) => {
  const isDark = params.theme === 'dark';
  const leagueId = params.league || '47';
  const rank = Math.max(1, params.rank || 1);
  const limit = Math.min(20, Math.max(3, params.limit || 8));

  const bg1 = cleanHex(params.bg1, isDark ? '0f172a' : 'ffffff');
  const bg2 = cleanHex(params.bg2, isDark ? '1e293b' : 'f8fafc');
  const angle = params.angle ?? 135;
  const textColor = cleanHex(params.text, isDark ? 'f8fafc' : '0f172a');
  const mutedColor = cleanHex(params.muted, isDark ? '94a3b8' : '64748b');
  const accentColor = cleanHex(params.accent, '2563eb');
  const borderColor = cleanHex(params.border, isDark ? '1e293b' : 'e2e8f0');
  const bw = params.bw !== undefined ? Math.max(0, Math.min(6, params.bw)) : 1;
  const radius = params.radius !== undefined ? Math.max(0, Math.min(32, params.radius)) : 16;
  const shadowMode = params.shadow || 'soft';
  const fontFamily =
    params.font === 'mono'
      ? "'JetBrains Mono', monospace"
      : params.font === 'serif'
      ? 'Georgia, Cambria, serif'
      : "'Inter', system-ui, sans-serif";
  const padCls =
    params.pad === 'compact' ? 'p-3' : params.pad === 'spacious' ? 'p-6' : 'p-4';
  const showLogos = params.logos !== false;
  const showStats = params.stats !== false;
  const showHeader = params.header !== false;
  const showBranding = params.branding !== false;

  const boxShadow =
    shadowMode === 'none'
      ? 'none'
      : shadowMode === 'elevated'
      ? '0 20px 40px -12px rgba(15, 23, 42, 0.35)'
      : shadowMode === 'glow'
      ? `0 0 28px -4px ${accentColor}55`
      : '0 4px 16px -2px rgba(15, 23, 42, 0.08)';

  const [standings, setStandings] = React.useState<CompetitionStandings | null>(null);
  const [scorers, setScorers] = React.useState<CompetitionScorers | null>(null);
  const [match, setMatch] = React.useState<Fixture | null>(null);
  const [liveMatches, setLiveMatches] = React.useState<Fixture[]>([]);
  const [fixtures, setFixtures] = React.useState<Fixture[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    const load = async () => {
      try {
        if (params.embed === 'standings') {
          const st = await DataAPI.getStandings(leagueId);
          if (active) setStandings(st);
        } else if (params.embed === 'scorers' || params.embed === 'player') {
          const sc = await DataAPI.getScorers(leagueId);
          if (active) setScorers(sc);
        } else if (params.embed === 'match') {
          let m = params.id ? await DataAPI.findMatchById(params.id) : null;
          if (!m) {
            const [live, today, res] = await Promise.all([
              DataAPI.getLiveFixtures(),
              DataAPI.getTodayFixtures(),
              DataAPI.getResultsFixtures(),
            ]);
            m = live[0] || today[0] || res[0] || null;
          }
          if (active) setMatch(m);
        } else if (params.embed === 'live') {
          const [live, today] = await Promise.all([
            DataAPI.getLiveFixtures(),
            DataAPI.getTodayFixtures(),
          ]);
          if (active) {
            setLiveMatches(live);
            setFixtures(today);
          }
        } else if (params.embed === 'fixtures') {
          const up = await DataAPI.getUpcomingFixtures();
          if (active) {
            setFixtures(up.filter((f) => String(f.competitionId) === String(leagueId)));
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [params.embed, leagueId, params.id]);

  const cardStyle: React.CSSProperties = {
    background: bg1 === bg2 ? bg1 : `linear-gradient(${angle}deg, ${bg1}, ${bg2})`,
    color: textColor,
    borderColor,
    borderWidth: `${bw}px`,
    borderStyle: 'solid',
    borderRadius: `${radius}px`,
    boxShadow,
    fontFamily,
  };

  const pillStyle: React.CSSProperties = {
    backgroundColor: `${accentColor}1a`,
    color: textColor,
    border: `1px solid ${accentColor}33`,
  };

  const footer = showBranding ? (
    <div
      className="mt-3 pt-2 flex items-center justify-between text-[11px]"
      style={{ borderTop: `1px solid ${borderColor}`, color: mutedColor }}
    >
      <a
        href="https://mubthaseem.github.io/zetasports-flutter/"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-semibold hover:opacity-80"
        style={{ color: accentColor }}
      >
        <span>Powered by ZETA SPORTS</span>
        <ExternalLink className="w-3 h-3" />
      </a>
      <span className="font-mono">MIT · Free CDN</span>
    </div>
  ) : null;

  if (loading) {
    return (
      <div className="p-2">
        <div className={`${padCls} animate-pulse`} style={cardStyle}>
          <div className="h-4 w-32 rounded bg-current opacity-15 mb-3" />
          <div className="h-16 rounded bg-current opacity-10" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-2">
      <div className={padCls} style={cardStyle}>
        {params.embed === 'player' && (() => {
          const list = scorers?.scorers || [];
          const playerObj =
            (params.player
              ? list.find((p) => String(p.playerId) === String(params.player))
              : list[rank - 1]) || list[0];

          if (!playerObj) {
            return <div className="text-sm py-4 text-center" style={{ color: mutedColor }}>Player data unavailable.</div>;
          }

          return (
            <div className={params.align === 'center' ? 'text-center' : ''}>
              {showHeader && (
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                    style={{ color: accentColor }}
                  >
                    <Award className="w-4 h-4" />
                    {scorers?.competitionName || 'League'} · #{playerObj.rank} Scorer
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={pillStyle}>
                    LIVE CARD
                  </span>
                </div>
              )}

              <div className={`flex items-center ${params.align === 'center' ? 'flex-col text-center' : 'justify-between'} gap-4`}>
                <div className={`flex items-center ${params.align === 'center' ? 'flex-col' : ''} gap-3 min-w-0`}>
                  {showLogos && (
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                      style={pillStyle}
                    >
                      {playerObj.teamLogoUrl ? (
                        <img src={playerObj.teamLogoUrl} alt={playerObj.teamName} className="w-8 h-8 object-contain" />
                      ) : (
                        <Shield className="w-6 h-6" style={{ color: accentColor }} />
                      )}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-lg font-black truncate">{playerObj.playerName}</div>
                    <div className="text-xs font-medium truncate" style={{ color: mutedColor }}>
                      {playerObj.teamName}
                    </div>
                  </div>
                </div>

                <div className={params.align === 'center' ? '' : 'text-right shrink-0'}>
                  <div className="text-3xl font-black font-mono" style={{ color: accentColor }}>
                    {playerObj.goals}
                  </div>
                  <div className="text-[10px] uppercase font-bold" style={{ color: mutedColor }}>
                    Goals
                  </div>
                </div>
              </div>

              {showStats && (
                <div className="grid grid-cols-3 gap-2 mt-3">
                  <div className="rounded-xl p-2 text-center" style={pillStyle}>
                    <div className="text-sm font-black font-mono">{playerObj.assists ?? '-'}</div>
                    <div className="text-[10px] uppercase" style={{ color: mutedColor }}>Assists</div>
                  </div>
                  <div className="rounded-xl p-2 text-center" style={pillStyle}>
                    <div className="text-sm font-black font-mono">{playerObj.penalties ?? 0}</div>
                    <div className="text-[10px] uppercase" style={{ color: mutedColor }}>Pens</div>
                  </div>
                  <div className="rounded-xl p-2 text-center" style={pillStyle}>
                    <div className="text-sm font-black font-mono">{playerObj.matchesPlayed ?? '-'}</div>
                    <div className="text-[10px] uppercase" style={{ color: mutedColor }}>Apps</div>
                  </div>
                </div>
              )}
              {footer}
            </div>
          );
        })()}

        {params.embed === 'match' && (() => {
          if (!match) {
            return <div className="text-sm py-4 text-center" style={{ color: mutedColor }}>Match not found.</div>;
          }
          const live = isMatchLive(match);
          const hasScore = match.score?.home !== null && match.score?.away !== null;
          return (
            <div>
              {showHeader && (
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="font-semibold truncate" style={{ color: mutedColor }}>
                    {match.competitionName}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                    style={live ? { backgroundColor: '#dc2626', color: '#fff' } : pillStyle}
                  >
                    {live
                      ? match.minute || 'LIVE'
                      : match.status === 'FINISHED'
                      ? 'FT'
                      : new Date(match.utcDate).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                  </span>
                </div>
              )}
              <div className="grid grid-cols-3 items-center gap-2 text-center py-2">
                <div className="flex flex-col items-center gap-1.5">
                  {showLogos && match.homeTeam.logoUrl && (
                    <img src={match.homeTeam.logoUrl} alt="" className="w-8 h-8 object-contain" />
                  )}
                  <span className="text-xs font-bold leading-tight">{match.homeTeam.name}</span>
                </div>
                <div className="text-2xl font-black font-mono" style={{ color: live ? '#ef4444' : accentColor }}>
                  {hasScore ? `${match.score.home} - ${match.score.away}` : 'vs'}
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  {showLogos && match.awayTeam.logoUrl && (
                    <img src={match.awayTeam.logoUrl} alt="" className="w-8 h-8 object-contain" />
                  )}
                  <span className="text-xs font-bold leading-tight">{match.awayTeam.name}</span>
                </div>
              </div>
              {footer}
            </div>
          );
        })()}

        {params.embed === 'standings' && (
          <div>
            {showHeader && (
              <div className="flex items-center gap-1.5 text-sm font-black mb-3">
                <Trophy className="w-4 h-4" style={{ color: accentColor }} />
                {standings?.competitionName || 'League'} Table
              </div>
            )}
            {standings?.table?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${borderColor}`, color: mutedColor }}>
                      <th className="py-1.5 text-left">#</th>
                      <th className="py-1.5 text-left">Team</th>
                      <th className="py-1.5 text-center">P</th>
                      <th className="py-1.5 text-center">GD</th>
                      <th className="py-1.5 text-right">PTS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {standings.table.slice(0, limit).map((row) => (
                      <tr key={row.teamId} style={{ borderBottom: `1px solid ${borderColor}55` }}>
                        <td className="py-1.5 font-mono" style={{ color: mutedColor }}>{row.position}</td>
                        <td className="py-1.5 font-semibold flex items-center gap-1.5">
                          {showLogos && row.teamLogoUrl && (
                            <img src={row.teamLogoUrl} alt="" className="w-4 h-4 object-contain" />
                          )}
                          <span className="truncate max-w-[140px]">{row.teamName}</span>
                        </td>
                        <td className="py-1.5 text-center font-mono">{row.played}</td>
                        <td className="py-1.5 text-center font-mono">{row.goalDifference}</td>
                        <td className="py-1.5 text-right font-mono font-black" style={{ color: accentColor }}>
                          {row.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-sm py-4 text-center" style={{ color: mutedColor }}>No standings available.</div>
            )}
            {footer}
          </div>
        )}

        {params.embed === 'scorers' && (
          <div>
            {showHeader && (
              <div className="flex items-center gap-1.5 text-sm font-black mb-3">
                <Award className="w-4 h-4" style={{ color: accentColor }} />
                {scorers?.competitionName || 'League'} Top Scorers
              </div>
            )}
            {scorers?.scorers?.length ? (
              <div className="space-y-1.5">
                {scorers.scorers.slice(0, limit).map((s) => (
                  <div
                    key={s.playerId}
                    className="flex items-center justify-between py-1.5 text-xs"
                    style={{ borderBottom: `1px solid ${borderColor}55` }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold w-4" style={{ color: mutedColor }}>{s.rank}</span>
                      {showLogos && s.teamLogoUrl && (
                        <img src={s.teamLogoUrl} alt="" className="w-4 h-4 object-contain" />
                      )}
                      <div className="min-w-0">
                        <div className="font-bold truncate">{s.playerName}</div>
                        <div className="text-[10px] truncate" style={{ color: mutedColor }}>{s.teamName}</div>
                      </div>
                    </div>
                    <span className="font-mono font-black text-sm" style={{ color: accentColor }}>
                      {s.goals}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm py-4 text-center" style={{ color: mutedColor }}>No scorer data available.</div>
            )}
            {footer}
          </div>
        )}

        {(params.embed === 'live' || params.embed === 'fixtures') && (() => {
          const items =
            params.embed === 'live'
              ? liveMatches.length > 0
                ? liveMatches
                : fixtures.slice(0, limit)
              : fixtures.slice(0, limit);
          const heading =
            params.embed === 'live'
              ? liveMatches.length > 0
                ? `Live Matches (${liveMatches.length})`
                : "Today's Schedule"
              : 'Upcoming Fixtures';
          return (
            <div>
              {showHeader && (
                <div className="flex items-center gap-1.5 text-sm font-black mb-3">
                  {params.embed === 'live' && liveMatches.length > 0 ? (
                    <Radio className="w-4 h-4 text-red-500" />
                  ) : (
                    <Calendar className="w-4 h-4" style={{ color: accentColor }} />
                  )}
                  {heading}
                </div>
              )}
              {items.length ? (
                <div className="space-y-1.5">
                  {items.map((m) => {
                    const live = isMatchLive(m);
                    const hasScore = m.score?.home !== null && m.score?.away !== null;
                    return (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 py-2 text-xs"
                        style={{ borderBottom: `1px solid ${borderColor}55` }}
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="font-semibold truncate">{m.homeTeam.name}</div>
                          <div className="font-semibold truncate">{m.awayTeam.name}</div>
                        </div>
                        <div className="text-right font-mono shrink-0">
                          {hasScore ? (
                            <div className="font-black" style={{ color: live ? '#ef4444' : textColor }}>
                              {m.score.home} - {m.score.away}
                            </div>
                          ) : (
                            <div style={{ color: mutedColor }}>
                              {new Date(m.utcDate).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          )}
                          <div className="text-[10px]" style={{ color: mutedColor }}>
                            {live
                              ? m.minute || 'LIVE'
                              : m.status === 'FINISHED'
                              ? 'FT'
                              : new Date(m.utcDate).toLocaleDateString([], {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-sm py-4 text-center" style={{ color: mutedColor }}>No matches scheduled.</div>
              )}
              {footer}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

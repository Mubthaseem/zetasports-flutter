import React from 'react';
import { Award, Calendar, ExternalLink, Radio, Shield, Trophy } from 'lucide-react';
import { CompetitionScorers, CompetitionStandings, Fixture } from '../types';
import { DataAPI, isMatchLive } from '../services/api';

export type EmbedType = 'player' | 'match' | 'live' | 'standings' | 'scorers' | 'fixtures';

export interface EmbedParams {
  embed: EmbedType;
  league?: string;
  id?: string;
  rank?: number;
  player?: string;
  theme?: 'light' | 'dark';
  limit?: number;
}

export const EmbedView: React.FC<{ params: EmbedParams }> = ({ params }) => {
  const isDark = params.theme === 'dark';
  const leagueId = params.league || '47';
  const rank = Math.max(1, params.rank || 1);
  const limit = Math.min(20, Math.max(3, params.limit || 8));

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

  const cardCls = isDark
    ? 'bg-slate-900 text-white border-slate-800'
    : 'bg-white text-slate-900 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const rowBorder = isDark ? 'border-slate-800' : 'border-slate-100';
  const pillBg = isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700';

  const footer = (
    <div
      className={`mt-3 pt-2.5 border-t ${rowBorder} flex items-center justify-between text-[11px] ${mutedCls}`}
    >
      <a
        href="https://mubthaseem.github.io/zetasports-flutter/"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-semibold hover:text-blue-500 transition-colors"
      >
        <span>Powered by ZETA SPORTS Open API</span>
        <ExternalLink className="w-3 h-3" />
      </a>
      <span className="font-mono">MIT · Free CDN</span>
    </div>
  );

  if (loading) {
    return (
      <div className={`p-4 min-h-screen ${isDark ? 'bg-slate-950' : 'bg-transparent'}`}>
        <div className={`rounded-2xl border p-5 animate-pulse ${cardCls}`}>
          <div className="h-4 w-32 rounded bg-slate-500/20 mb-3" />
          <div className="h-16 rounded bg-slate-500/10" />
        </div>
      </div>
    );
  }

  return (
    <div className={`p-2 sm:p-3 ${isDark ? 'bg-slate-950' : 'bg-transparent'}`}>
      <div className={`rounded-2xl border p-4 shadow-sm ${cardCls}`}>
        {params.embed === 'player' && (() => {
          const list = scorers?.scorers || [];
          const playerObj =
            (params.player
              ? list.find((p) => String(p.playerId) === String(params.player))
              : list[rank - 1]) || list[0];

          if (!playerObj) {
            return <div className={`text-sm py-4 text-center ${mutedCls}`}>Player data unavailable.</div>;
          }

          return (
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-500">
                  <Award className="w-4 h-4" />
                  {scorers?.competitionName || 'League'} · #{playerObj.rank} Scorer
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${pillBg}`}>
                  LIVE CARD
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                    {playerObj.teamLogoUrl ? (
                      <img src={playerObj.teamLogoUrl} alt={playerObj.teamName} className="w-8 h-8 object-contain" />
                    ) : (
                      <Shield className="w-6 h-6 text-blue-500" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-black truncate">{playerObj.playerName}</div>
                    <div className={`text-xs font-medium truncate ${mutedCls}`}>
                      {playerObj.teamName}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-3xl font-black font-mono text-blue-500">
                    {playerObj.goals}
                  </div>
                  <div className={`text-[10px] uppercase font-bold ${mutedCls}`}>Goals</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4">
                <div className={`rounded-xl p-2 text-center ${pillBg}`}>
                  <div className="text-sm font-black font-mono">{playerObj.assists ?? '-'}</div>
                  <div className={`text-[10px] uppercase ${mutedCls}`}>Assists</div>
                </div>
                <div className={`rounded-xl p-2 text-center ${pillBg}`}>
                  <div className="text-sm font-black font-mono">{playerObj.penalties ?? 0}</div>
                  <div className={`text-[10px] uppercase ${mutedCls}`}>Pens</div>
                </div>
                <div className={`rounded-xl p-2 text-center ${pillBg}`}>
                  <div className="text-sm font-black font-mono">{playerObj.matchesPlayed ?? '-'}</div>
                  <div className={`text-[10px] uppercase ${mutedCls}`}>Apps</div>
                </div>
              </div>
              {footer}
            </div>
          );
        })()}

        {params.embed === 'match' && (() => {
          if (!match) {
            return <div className={`text-sm py-4 text-center ${mutedCls}`}>Match not found.</div>;
          }
          const live = isMatchLive(match);
          const hasScore = match.score?.home !== null && match.score?.away !== null;
          return (
            <div>
              <div className="flex items-center justify-between text-xs mb-3">
                <span className={`font-semibold truncate ${mutedCls}`}>{match.competitionName}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    live ? 'bg-red-600 text-white' : pillBg
                  }`}
                >
                  {live ? match.minute || 'LIVE' : match.status === 'FINISHED' ? 'FT' : new Date(match.utcDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="grid grid-cols-3 items-center gap-2 text-center py-2">
                <div className="flex flex-col items-center gap-1.5">
                  {match.homeTeam.logoUrl && (
                    <img src={match.homeTeam.logoUrl} alt="" className="w-8 h-8 object-contain" />
                  )}
                  <span className="text-xs font-bold leading-tight">{match.homeTeam.name}</span>
                </div>
                <div className="text-2xl font-black font-mono">
                  {hasScore ? `${match.score.home} - ${match.score.away}` : 'vs'}
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  {match.awayTeam.logoUrl && (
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
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-sm font-black">
                <Trophy className="w-4 h-4 text-amber-500" />
                {standings?.competitionName || 'League'} Table
              </span>
            </div>
            {standings?.table?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`border-b ${rowBorder} ${mutedCls}`}>
                      <th className="py-1.5 text-left">#</th>
                      <th className="py-1.5 text-left">Team</th>
                      <th className="py-1.5 text-center">P</th>
                      <th className="py-1.5 text-center">GD</th>
                      <th className="py-1.5 text-right">PTS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {standings.table.slice(0, limit).map((row) => (
                      <tr key={row.teamId} className={`border-b last:border-b-0 ${rowBorder}`}>
                        <td className={`py-1.5 font-mono ${mutedCls}`}>{row.position}</td>
                        <td className="py-1.5 font-semibold flex items-center gap-1.5">
                          {row.teamLogoUrl && (
                            <img src={row.teamLogoUrl} alt="" className="w-4 h-4 object-contain" />
                          )}
                          <span className="truncate max-w-[140px]">{row.teamName}</span>
                        </td>
                        <td className="py-1.5 text-center font-mono">{row.played}</td>
                        <td className="py-1.5 text-center font-mono">{row.goalDifference}</td>
                        <td className="py-1.5 text-right font-mono font-black text-blue-500">
                          {row.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className={`text-sm py-4 text-center ${mutedCls}`}>No standings available.</div>
            )}
            {footer}
          </div>
        )}

        {params.embed === 'scorers' && (
          <div>
            <div className="flex items-center gap-1.5 text-sm font-black mb-3">
              <Award className="w-4 h-4 text-blue-500" />
              {scorers?.competitionName || 'League'} Top Scorers
            </div>
            {scorers?.scorers?.length ? (
              <div className="space-y-2">
                {scorers.scorers.slice(0, limit).map((s) => (
                  <div
                    key={s.playerId}
                    className={`flex items-center justify-between py-1.5 border-b last:border-b-0 ${rowBorder} text-xs`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`font-mono font-bold w-4 ${mutedCls}`}>{s.rank}</span>
                      {s.teamLogoUrl && <img src={s.teamLogoUrl} alt="" className="w-4 h-4 object-contain" />}
                      <div className="min-w-0">
                        <div className="font-bold truncate">{s.playerName}</div>
                        <div className={`text-[10px] truncate ${mutedCls}`}>{s.teamName}</div>
                      </div>
                    </div>
                    <span className="font-mono font-black text-blue-500 text-sm">{s.goals}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className={`text-sm py-4 text-center ${mutedCls}`}>No scorer data available.</div>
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
              <div className="flex items-center gap-1.5 text-sm font-black mb-3">
                {params.embed === 'live' && liveMatches.length > 0 ? (
                  <Radio className="w-4 h-4 text-red-500" />
                ) : (
                  <Calendar className="w-4 h-4 text-blue-500" />
                )}
                {heading}
              </div>
              {items.length ? (
                <div className="space-y-2">
                  {items.map((m) => {
                    const live = isMatchLive(m);
                    const hasScore = m.score?.home !== null && m.score?.away !== null;
                    return (
                      <div
                        key={m.id}
                        className={`flex items-center justify-between gap-2 py-2 border-b last:border-b-0 ${rowBorder} text-xs`}
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="font-semibold truncate">{m.homeTeam.name}</div>
                          <div className="font-semibold truncate">{m.awayTeam.name}</div>
                        </div>
                        <div className="text-right font-mono shrink-0">
                          {hasScore ? (
                            <div className={`font-black ${live ? 'text-red-500' : ''}`}>
                              {m.score.home} - {m.score.away}
                            </div>
                          ) : (
                            <div className={mutedCls}>
                              {new Date(m.utcDate).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          )}
                          <div className={`text-[10px] ${mutedCls}`}>
                            {live ? m.minute || 'LIVE' : m.status === 'FINISHED' ? 'FT' : new Date(m.utcDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className={`text-sm py-4 text-center ${mutedCls}`}>No matches scheduled.</div>
              )}
              {footer}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

import React from 'react';
import { ArrowLeft, Calendar, MapPin, Shield, Activity, Users, ListChecks } from 'lucide-react';
import { Fixture, MatchEventsData, MatchLineups, MatchStatistics } from '../types';
import { DataAPI, isMatchLive } from '../services/api';

interface Props {
  match: Fixture;
  onBack: () => void;
}

export const MatchCenterPage: React.FC<Props> = ({ match, onBack }) => {
  const [events, setEvents] = React.useState<MatchEventsData | null>(null);
  const [stats, setStats] = React.useState<MatchStatistics | null>(null);
  const [lineups, setLineups] = React.useState<MatchLineups | null>(null);
  const [tab, setTab] = React.useState<'events' | 'stats' | 'lineups'>('events');
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      DataAPI.getMatchEvents(match.id),
      DataAPI.getMatchStats(match.id),
      DataAPI.getMatchLineups(match.id),
    ])
      .then(([ev, st, ln]) => {
        if (!active) return;
        setEvents(ev);
        setStats(st);
        setLineups(ln);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [match.id]);

  const live = isMatchLive(match);
  const hasScore =
    match.score?.home !== null &&
    match.score?.home !== undefined &&
    match.score?.away !== null &&
    match.score?.away !== undefined;

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to matches
      </button>

      {/* Scoreboard */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 mb-6">
          <span className="font-semibold uppercase tracking-wider">
            {match.competitionName}
            {match.round ? ` · Round ${match.round}` : ''}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono">
            <Calendar className="w-3.5 h-3.5" />
            {new Date(match.utcDate).toLocaleString()}
          </span>
        </div>

        <div className="grid grid-cols-3 items-center gap-4 text-center">
          <div className="flex flex-col items-center gap-2">
            <div className="w-14 h-14 rounded-2xl bg-white/10 p-2.5 flex items-center justify-center">
              {match.homeTeam.logoUrl ? (
                <img
                  src={match.homeTeam.logoUrl}
                  alt={match.homeTeam.name}
                  className="w-10 h-10 object-contain"
                />
              ) : (
                <Shield className="w-7 h-7 text-slate-300" />
              )}
            </div>
            <div className="font-bold text-sm sm:text-base">{match.homeTeam.name}</div>
          </div>

          <div className="space-y-2">
            <div className="text-3xl sm:text-5xl font-black font-mono tracking-tight">
              {hasScore ? `${match.score.home} - ${match.score.away}` : 'vs'}
            </div>
            <span
              className={`inline-block px-3 py-0.5 rounded-full text-xs font-bold ${
                live
                  ? 'bg-red-500 text-white'
                  : match.status === 'FINISHED'
                  ? 'bg-white/15 text-slate-200'
                  : 'bg-blue-500/30 text-blue-200'
              }`}
            >
              {live ? match.minute || 'LIVE' : match.status === 'FINISHED' ? 'FULL TIME' : 'SCHEDULED'}
            </span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="w-14 h-14 rounded-2xl bg-white/10 p-2.5 flex items-center justify-center">
              {match.awayTeam.logoUrl ? (
                <img
                  src={match.awayTeam.logoUrl}
                  alt={match.awayTeam.name}
                  className="w-10 h-10 object-contain"
                />
              ) : (
                <Shield className="w-7 h-7 text-slate-300" />
              )}
            </div>
            <div className="font-bold text-sm sm:text-base">{match.awayTeam.name}</div>
          </div>
        </div>

        {match.venue && (
          <div className="mt-6 pt-4 border-t border-white/10 text-xs text-slate-300 flex items-center justify-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            {match.venue}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'events', label: 'Events', icon: ListChecks },
          { id: 'stats', label: 'Stats', icon: Activity },
          { id: 'lineups', label: 'Lineups', icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading match telemetry...
        </div>
      ) : tab === 'events' ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
          {events?.events?.length ? (
            events.events.map((ev, i) => (
              <div
                key={ev.id || i}
                className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-slate-100 text-sm"
              >
                <span className="font-mono font-bold text-blue-600 w-12">
                  {String(ev.minute).includes("'") ? ev.minute : `${ev.minute}'`}
                </span>
                <span className="font-semibold text-slate-800 flex-1">
                  {ev.playerName || ev.player || ev.description || ev.type}
                </span>
                <span className="text-xs uppercase font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                  {ev.type}
                </span>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-500 text-center py-6">
              Detailed match events are not available yet for this fixture.
            </p>
          )}
        </div>
      ) : tab === 'stats' ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
          {stats?.stats?.length ? (
            stats.stats.map((s, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span className="font-mono">{s.homeValue}</span>
                  <span>{s.title}</span>
                  <span className="font-mono">{s.awayValue}</span>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-500 text-center py-6">
              Match statistics are not available yet for this fixture.
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          {lineups?.home?.starters?.length || lineups?.away?.starters?.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-bold text-slate-900 mb-2">
                  {match.homeTeam.name} ({lineups.home?.formation || '-'})
                </h3>
                <ul className="space-y-1.5 text-sm">
                  {lineups.home?.starters.map((p) => (
                    <li key={p.id} className="flex justify-between text-slate-700">
                      <span>
                        <strong className="font-mono text-slate-400 mr-2">{p.number}</strong>
                        {p.name}
                      </span>
                      <span className="text-xs text-slate-400">{p.position}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-bold text-slate-900 mb-2">
                  {match.awayTeam.name} ({lineups.away?.formation || '-'})
                </h3>
                <ul className="space-y-1.5 text-sm">
                  {lineups.away?.starters.map((p) => (
                    <li key={p.id} className="flex justify-between text-slate-700">
                      <span>
                        <strong className="font-mono text-slate-400 mr-2">{p.number}</strong>
                        {p.name}
                      </span>
                      <span className="text-xs text-slate-400">{p.position}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 text-center py-6">
              Lineups are published closer to kickoff or when available.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

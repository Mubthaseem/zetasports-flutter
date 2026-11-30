import React from 'react';
import { Clock, Shield } from 'lucide-react';
import { Fixture } from '../types';
import { isMatchLive } from '../services/api';

interface Props {
  match: Fixture;
  onClick?: () => void;
}

export const MatchCard: React.FC<Props> = ({ match, onClick }) => {
  const live = isMatchLive(match);
  const finished = match.status === 'FINISHED' || String(match.minute || '').toUpperCase() === 'FT';

  const kickoffTime = React.useMemo(() => {
    try {
      return new Date(match.utcDate).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '--:--';
    }
  }, [match.utcDate]);

  const kickoffDate = React.useMemo(() => {
    try {
      return new Date(match.utcDate).toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  }, [match.utcDate]);

  const hasScore =
    match.score?.home !== null &&
    match.score?.home !== undefined &&
    match.score?.away !== null &&
    match.score?.away !== undefined;

  const homeWon = finished && hasScore && (match.score.home ?? 0) > (match.score.away ?? 0);
  const awayWon = finished && hasScore && (match.score.away ?? 0) > (match.score.home ?? 0);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-2xl p-4 border transition-all duration-150 ${
        live
          ? 'bg-rose-50/60 border-rose-200 hover:border-rose-400 shadow-sm'
          : 'bg-white border-slate-200 hover:border-blue-400 hover:shadow-md'
      }`}
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100 text-xs">
        <span className="font-semibold text-slate-600 truncate">
          {match.competitionName}
          {match.round ? ` · R${match.round}` : ''}
        </span>

        {live ? (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            {match.minute || 'LIVE'}
          </span>
        ) : finished ? (
          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700">
            FT · {kickoffDate}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600 font-mono">
            <Clock className="w-3 h-3 text-slate-400" />
            {kickoffDate} · {kickoffTime}
          </span>
        )}
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center shrink-0 overflow-hidden border border-slate-200">
              {match.homeTeam.logoUrl ? (
                <img
                  src={match.homeTeam.logoUrl}
                  alt={match.homeTeam.name}
                  className="w-4 h-4 object-contain"
                  loading="lazy"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <Shield className="w-3.5 h-3.5 text-slate-400" />
              )}
            </div>
            <span
              className={`text-sm truncate ${
                homeWon ? 'font-bold text-slate-950' : 'font-medium text-slate-800'
              }`}
            >
              {match.homeTeam.name}
            </span>
          </div>
          <span
            className={`font-mono text-base font-bold min-w-[20px] text-right ${
              live ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {hasScore ? match.score.home : '-'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center shrink-0 overflow-hidden border border-slate-200">
              {match.awayTeam.logoUrl ? (
                <img
                  src={match.awayTeam.logoUrl}
                  alt={match.awayTeam.name}
                  className="w-4 h-4 object-contain"
                  loading="lazy"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <Shield className="w-3.5 h-3.5 text-slate-400" />
              )}
            </div>
            <span
              className={`text-sm truncate ${
                awayWon ? 'font-bold text-slate-950' : 'font-medium text-slate-800'
              }`}
            >
              {match.awayTeam.name}
            </span>
          </div>
          <span
            className={`font-mono text-base font-bold min-w-[20px] text-right ${
              live ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {hasScore ? match.score.away : '-'}
          </span>
        </div>
      </div>
    </button>
  );
};

import React from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import { SyncMeta } from '../types.js';

interface Props {
  meta: SyncMeta | null;
}

export const StaleDataBanner: React.FC<Props> = ({ meta }) => {
  if (!meta || !meta.lastSuccessfulSync) return null;

  const lastSyncTime = new Date(meta.lastSuccessfulSync).getTime();
  const now = Date.now();
  const diffMinutes = Math.floor((now - lastSyncTime) / (1000 * 60));

  // If sync is older than 60 minutes, alert the user
  const isStale = diffMinutes > 60;

  if (!isStale) return null;

  const formatAge = (mins: number) => {
    if (mins < 60) return `${mins} minutes ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ${mins % 60}m ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h ago`;
  };

  return (
    <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-2.5 rounded-lg flex items-center justify-between gap-3 text-sm shadow-sm mb-4">
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
        <span>
          <strong>Data freshness notice:</strong> Match data was last synchronized <strong>{formatAge(diffMinutes)}</strong>. Scheduled GitHub Actions workflow may be awaiting run window.
        </span>
      </div>
      <div className="hidden sm:flex items-center gap-1.5 text-xs text-amber-700 font-mono">
        <Clock className="w-3.5 h-3.5" />
        <span>{new Date(meta.lastSuccessfulSync).toLocaleTimeString()}</span>
      </div>
    </div>
  );
};

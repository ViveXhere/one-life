import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, Skull, Trophy, X } from 'lucide-react';
import { fetchGlobalLeaderboard } from '../firebase/firebaseClient';
import { LeaderboardEntry } from '../game/types';

interface LeaderboardModalProps {
  open: boolean;
  onClose: () => void;
  currentUid?: string | null;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  open,
  onClose,
  currentUid,
}) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchGlobalLeaderboard();
      setEntries(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch global roster.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      void loadLeaderboard();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-3 sm:p-6">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col border border-zinc-700/80 bg-[#08090d] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3 sm:px-6">
          <div>
            <div className="flex items-center gap-2 font-mono-tech text-[11px] tracking-[0.25em] text-red-500 uppercase">
              <Trophy className="h-3.5 w-3.5" />
              SECTOR-09 GLOBAL ROSTER
            </div>
            <h2 className="mt-0.5 text-xl font-bold tracking-wider text-white uppercase sm:text-2xl">
              SURVIVOR & MEMORIAL LEADERBOARD
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadLeaderboard()}
              disabled={loading}
              aria-label="Refresh leaderboard"
              className="flex h-9 w-9 items-center justify-center border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-white hover:text-white disabled:opacity-40"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close leaderboard"
              className="flex h-9 w-9 items-center justify-center border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-red-500 hover:text-red-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Column Header */}
        <div className="grid grid-cols-12 border-b border-zinc-800/80 bg-[#0c0e14] px-4 py-2 font-mono-tech text-[10px] tracking-[0.18em] text-zinc-400 uppercase sm:px-6">
          <div className="col-span-2 sm:col-span-1">RNK</div>
          <div className="col-span-4 sm:col-span-4">OPERATIVE</div>
          <div className="col-span-3 sm:col-span-3">PROGRESS</div>
          <div className="col-span-1 text-right">KILLS</div>
          <div className="col-span-2 text-right">STATUS</div>
        </div>

        {/* Body */}
        <div className="tactical-scroll flex-1 overflow-y-auto px-4 py-2 sm:px-6">
          {loading && entries.length === 0 ? (
            <div className="py-12 text-center font-mono-tech text-xs tracking-widest text-zinc-400 uppercase">
              QUERYING SECTOR-09 ARCHIVES...
            </div>
          ) : error ? (
            <div className="my-6 border border-red-500/40 bg-red-950/30 p-4 text-center">
              <ShieldAlert className="mx-auto h-5 w-5 text-red-400" />
              <p className="mt-2 font-mono-tech text-xs text-red-300">{error}</p>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center font-mono-tech text-xs tracking-widest text-zinc-500 uppercase">
              NO OPERATIVES DEPLOYED YET. BE THE FIRST TO BREACH SECTOR-09.
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/70">
              {entries.map((entry, idx) => {
                const isSelf = currentUid && entry.uid === currentUid;
                const badgeClass =
                  entry.status === 'ESCAPED'
                    ? 'border-amber-400/70 bg-amber-500/15 text-amber-300'
                    : entry.status === 'ALIVE'
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-red-500/60 bg-red-600/20 text-red-400';

                return (
                  <div
                    key={entry.uid}
                    className={`grid grid-cols-12 items-center py-2.5 text-sm ${
                      isSelf ? 'bg-white/5 px-1.5' : ''
                    }`}
                  >
                    <div className="col-span-2 font-mono-tech text-xs font-bold tabular-nums text-zinc-400 sm:col-span-1">
                      #{String(idx + 1).padStart(2, '0')}
                    </div>
                    <div className="col-span-4 truncate pr-2 font-semibold tracking-wide text-white">
                      {entry.displayName}
                      {isSelf && (
                        <span className="ml-1.5 font-mono-tech text-[10px] text-red-400">
                          [YOU]
                        </span>
                      )}
                    </div>
                    <div className="col-span-3 truncate pr-2 font-mono-tech text-[11px] text-zinc-300">
                      {entry.progressLabel}
                    </div>
                    <div className="col-span-1 text-right font-mono-tech text-xs font-bold tabular-nums text-zinc-200">
                      {entry.kills}
                    </div>
                    <div className="col-span-2 flex justify-end">
                      <span
                        className={`inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono-tech text-[10px] font-bold tracking-wider uppercase ${badgeClass}`}
                      >
                        {entry.status === 'DEAD' && <Skull className="h-2.5 w-2.5" />}
                        {entry.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-[#0b0c10] px-4 py-2.5 font-mono-tech text-[10px] tracking-wider text-zinc-500 uppercase sm:px-6">
          <span>TOP 50 // SORTED BY CHAPTER · SURVIVAL · KILLS</span>
          <button
            type="button"
            onClick={onClose}
            className="border border-zinc-700 px-3 py-1 text-zinc-200 hover:border-white hover:text-white"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};

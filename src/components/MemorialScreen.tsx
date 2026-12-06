import React from 'react';
import { LogOut, Skull, Trophy } from 'lucide-react';
import { PlayerRecord } from '../game/types';

interface MemorialScreenProps {
  playerRecord: PlayerRecord;
  onOpenLeaderboard: () => void;
  onSignOut: () => void;
}

export const MemorialScreen: React.FC<MemorialScreenProps> = ({
  playerRecord,
  onOpenLeaderboard,
  onSignOut,
}) => {
  return (
    <div className="tactical-scroll fixed inset-0 z-30 flex flex-col items-center justify-center overflow-y-auto bg-[#060203]/94 p-3 text-center sm:p-5">
      <div className="my-auto w-full max-w-lg border border-red-600/70 bg-[#090507] p-4 shadow-2xl sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center border border-red-500/70 bg-red-950/60">
          <Skull className="h-7 w-7 text-red-500" />
        </div>

        <p className="mt-4 font-mono-tech text-[11px] font-bold tracking-[0.3em] text-red-500 uppercase">
          SIGNAL LOST // PERMANENTLY TERMINATED
        </p>

        <h1 className="mt-1 text-4xl font-bold tracking-[0.14em] text-white uppercase sm:text-5xl">
          FALLEN IN SECTOR-09
        </h1>

        <p className="mt-2 font-mono-tech text-xs text-zinc-400">
          OPERATIVE <span className="font-bold text-white">{playerRecord.displayName}</span> HAS
          EXPENDED THEIR SINGLE BREATH. NO RESPAWN PERMITTED.
        </p>

        <div className="mt-6 divide-y divide-zinc-800 border border-zinc-800 bg-[#0d0709] text-left font-mono-tech text-xs">
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-zinc-500 uppercase">FINAL STATUS</span>
            <span className="font-bold text-red-400">DEAD (LOCKED)</span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-zinc-500 uppercase">FURTHEST PROGRESS</span>
            <span className="font-bold text-white">{playerRecord.progressLabel}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-zinc-500 uppercase">HOSTILES ELIMINATED</span>
            <span className="font-bold tabular-nums text-white">{playerRecord.kills}</span>
          </div>
          <div className="px-4 py-2.5">
            <span className="block text-[10px] text-zinc-500 uppercase">CAUSE OF TERMINATION</span>
            <span className="mt-1 block text-red-300">
              {playerRecord.deathReason || `Eliminated in Chapter ${playerRecord.maxChapter}`}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex flex-1 items-center justify-center gap-2 border border-red-500 bg-red-600 px-4 py-3 font-mono-tech text-xs font-bold tracking-[0.18em] text-white uppercase hover:bg-red-500"
          >
            <Trophy className="h-4 w-4" />
            GLOBAL LEADERBOARD
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="flex items-center justify-center gap-2 border border-zinc-700 bg-zinc-900 px-4 py-3 font-mono-tech text-xs font-bold tracking-[0.16em] text-zinc-300 uppercase hover:border-white hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            SIGN OUT
          </button>
        </div>
      </div>
    </div>
  );
};

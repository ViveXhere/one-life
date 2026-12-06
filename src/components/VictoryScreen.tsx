import React from 'react';
import { Award, LogOut, Trophy } from 'lucide-react';
import { PlayerRecord } from '../game/types';

interface VictoryScreenProps {
  playerRecord: PlayerRecord;
  onOpenLeaderboard: () => void;
  onSignOut: () => void;
}

export const VictoryScreen: React.FC<VictoryScreenProps> = ({
  playerRecord,
  onOpenLeaderboard,
  onSignOut,
}) => {
  return (
    <div className="tactical-scroll fixed inset-0 z-30 flex flex-col items-center justify-center overflow-y-auto bg-[#040605]/92 p-3 text-center sm:p-5">
      <div className="my-auto w-full max-w-lg border border-amber-400/70 bg-[#080a09] p-4 shadow-2xl sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center border border-amber-400/70 bg-amber-500/15">
          <Award className="h-7 w-7 text-amber-300" />
        </div>

        <p className="mt-4 font-mono-tech text-[11px] font-bold tracking-[0.3em] text-emerald-400 uppercase">
          SURFACE BREACHED // DAYLIGHT CONFIRMED
        </p>

        <h1 className="mt-1 text-4xl font-bold tracking-[0.14em] text-white uppercase sm:text-5xl">
          SURVIVED / ESCAPED
        </h1>

        <p className="mt-2 font-mono-tech text-xs text-zinc-300">
          OPERATIVE <span className="font-bold text-white">{playerRecord.displayName}</span>{' '}
          DEFEATED THE WARDEN // OMEGA PRIME, EXPOSED PROJECT HELIOS, AND ESCAPED ALL 50 SECTORS ON A SINGLE BREATH.
        </p>

        <div className="mt-6 divide-y divide-zinc-800 border border-zinc-800 bg-[#0b0e0d] text-left font-mono-tech text-xs">
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-zinc-500 uppercase">FINAL STATUS</span>
            <span className="font-bold text-amber-300">ESCAPED (IMMORTALIZED)</span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-zinc-500 uppercase">SECTOR CLEARED</span>
            <span className="font-bold text-white">{playerRecord.progressLabel}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-zinc-500 uppercase">HOSTILES ELIMINATED</span>
            <span className="font-bold tabular-nums text-white">{playerRecord.kills}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex flex-1 items-center justify-center gap-2 border border-amber-400 bg-amber-500 px-4 py-3 font-mono-tech text-xs font-extrabold tracking-[0.18em] text-black uppercase hover:bg-amber-400"
          >
            <Trophy className="h-4 w-4" />
            VIEW GLOBAL LEADERBOARD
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

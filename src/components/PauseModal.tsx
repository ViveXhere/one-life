import React from 'react';
import { LogOut, Play, Trophy, Volume2, VolumeX } from 'lucide-react';

interface PauseModalProps {
  muted: boolean;
  onResume: () => void;
  onOpenLeaderboard: () => void;
  onToggleMute: () => void;
  onSignOut: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  muted,
  onResume,
  onOpenLeaderboard,
  onToggleMute,
  onSignOut,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/82 p-5">
      <div className="w-full max-w-sm border border-zinc-700 bg-[#08090d] p-6 shadow-2xl">
        <p className="font-mono-tech text-[10px] tracking-[0.25em] text-red-500 uppercase">
          SECTOR-09 // SIMULATION PAUSED
        </p>
        <h2 className="mt-1 text-2xl font-bold tracking-[0.14em] text-white uppercase">
          OPERATIVE STANDBY
        </h2>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 border border-red-500 bg-red-600 py-3 font-mono-tech text-xs font-extrabold tracking-[0.2em] text-white uppercase hover:bg-red-500"
          >
            <Play className="h-4 w-4 fill-current" />
            RESUME MISSION
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex items-center justify-center gap-2 border border-zinc-700 bg-zinc-900 py-3 font-mono-tech text-xs font-bold tracking-[0.18em] text-white uppercase hover:border-white"
          >
            <Trophy className="h-4 w-4 text-amber-400" />
            GLOBAL LEADERBOARD
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center justify-center gap-2 border border-zinc-700 bg-zinc-900 py-3 font-mono-tech text-xs font-bold tracking-[0.18em] text-zinc-200 uppercase hover:border-white"
          >
            {muted ? (
              <>
                <VolumeX className="h-4 w-4 text-red-400" />
                AUDIO: MUTED
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-emerald-400" />
                AUDIO: ACTIVE
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="flex items-center justify-center gap-2 border border-zinc-800 bg-black py-2.5 font-mono-tech text-xs tracking-[0.18em] text-zinc-400 uppercase hover:border-red-500 hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
            SIGN OUT
          </button>
        </div>
      </div>
    </div>
  );
};

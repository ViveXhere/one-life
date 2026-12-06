import React from 'react';
import { LogOut, Play, Sliders, Trophy, Volume2, VolumeX } from 'lucide-react';

interface PauseModalProps {
  muted: boolean;
  lookSensitivity: number;
  onChangeSensitivity: (value: number) => void;
  onResume: () => void;
  onOpenLeaderboard: () => void;
  onToggleMute: () => void;
  onSignOut: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  muted,
  lookSensitivity,
  onChangeSensitivity,
  onResume,
  onOpenLeaderboard,
  onToggleMute,
  onSignOut,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/82 p-4">
      <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto border border-zinc-700 bg-[#08090d] p-5 shadow-2xl">
        <p className="font-mono-tech text-[10px] tracking-[0.25em] text-red-500 uppercase">
          SECTOR-09 // SIMULATION PAUSED
        </p>
        <h2 className="mt-1 text-xl font-bold tracking-[0.14em] text-white uppercase sm:text-2xl">
          OPERATIVE STANDBY
        </h2>

        {/* Aim Sensitivity Settings */}
        <div className="mt-4 border border-zinc-800 bg-zinc-950/90 p-3">
          <div className="flex items-center justify-between font-mono-tech text-[10px] font-bold tracking-[0.16em] uppercase">
            <span className="flex items-center gap-1.5 text-zinc-300">
              <Sliders className="h-3.5 w-3.5 text-sky-400" />
              AIM SENSITIVITY
            </span>
            <span className="tabular-nums text-sky-400">{lookSensitivity.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={3.5}
            step={0.05}
            value={lookSensitivity}
            onChange={(e) => onChangeSensitivity(Number(e.target.value))}
            className="mt-2.5 w-full accent-red-500"
          />
          <div className="mt-1 flex items-center justify-between font-mono-tech text-[9px] text-zinc-500 uppercase">
            <span>SLOW (0.5x)</span>
            <button
              type="button"
              onClick={() => onChangeSensitivity(1.65)}
              className="text-zinc-300 underline hover:text-white"
            >
              DEFAULT (1.65x)
            </button>
            <span>FAST (3.5x)</span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 border border-red-500 bg-red-600 py-2.5 font-mono-tech text-xs font-extrabold tracking-[0.2em] text-white uppercase hover:bg-red-500"
          >
            <Play className="h-4 w-4 fill-current" />
            RESUME MISSION
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex items-center justify-center gap-2 border border-zinc-700 bg-zinc-900 py-2.5 font-mono-tech text-xs font-bold tracking-[0.18em] text-white uppercase hover:border-white"
          >
            <Trophy className="h-4 w-4 text-amber-400" />
            GLOBAL LEADERBOARD
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center justify-center gap-2 border border-zinc-700 bg-zinc-900 py-2.5 font-mono-tech text-xs font-bold tracking-[0.18em] text-zinc-200 uppercase hover:border-white"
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
            className="flex items-center justify-center gap-2 border border-zinc-800 bg-black py-2 font-mono-tech text-xs tracking-[0.18em] text-zinc-400 uppercase hover:border-red-500 hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
            SIGN OUT
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  Play,
  ShieldAlert,
  Skull,
  Trophy,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  CAMPAIGN_ACTS,
  CHAPTER_METADATA,
  PlayerRecord,
  TOTAL_CHAPTERS,
} from '../game/types';

interface TitleScreenProps {
  authReady: boolean;
  user: User | null;
  playerRecord: PlayerRecord | null;
  authBusy: boolean;
  authError: string | null;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onGoogleSignIn: () => void;
  onStartGame: () => void;
  onOpenLeaderboard: () => void;
  onSignOut: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  authReady,
  user,
  playerRecord,
  authBusy,
  authError,
  isFullscreen,
  onToggleFullscreen,
  onGoogleSignIn,
  onStartGame,
  onOpenLeaderboard,
  onSignOut,
}) => {
  const [dossierOpen, setDossierOpen] = useState(false);
  const currentMaxChapter = playerRecord?.maxChapter ?? 1;
  const [selectedAct, setSelectedAct] = useState<1 | 2 | 3 | 4 | 5>(
    () => (Math.floor((currentMaxChapter - 1) / 10) + 1) as 1 | 2 | 3 | 4 | 5,
  );

  const activeAct = CAMPAIGN_ACTS.find((a) => a.id === selectedAct) ?? CAMPAIGN_ACTS[0];
  const actChapterIds = Array.from(
    { length: activeAct.range[1] - activeAct.range[0] + 1 },
    (_, i) => activeAct.range[0] + i,
  );

  return (
    <div className="tactical-scroll fixed inset-0 z-30 flex flex-col justify-between gap-2 overflow-y-auto bg-gradient-to-b from-black/55 via-black/20 to-black/78 px-3 py-2.5 sm:p-8">
      {/* Top Corner Metadata */}
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="font-mono-tech text-[9px] tracking-[0.2em] text-zinc-400 uppercase sm:text-[10px]">
          SECTOR-09 // 50-LEVEL CAMPAIGN
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            className="flex items-center gap-1 border border-white/25 bg-[#08090d]/90 px-2.5 py-1.5 font-mono-tech text-[10px] font-bold tracking-[0.14em] text-zinc-200 uppercase hover:border-white"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setDossierOpen(true)}
            className="flex items-center gap-1.5 border border-white/25 bg-[#08090d]/90 px-2.5 py-1.5 font-mono-tech text-[10px] font-bold tracking-[0.14em] text-zinc-200 uppercase hover:border-sky-400 hover:text-white sm:px-3 sm:text-[11px]"
          >
            <BookOpen className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden sm:inline">STORY</span> INTEL
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex items-center gap-1.5 border border-white/25 bg-[#08090d]/90 px-2.5 py-1.5 font-mono-tech text-[10px] font-bold tracking-[0.14em] text-white uppercase hover:border-red-500 sm:px-3 sm:text-[11px]"
          >
            <Trophy className="h-3.5 w-3.5 text-red-500" />
            LEADERBOARD
          </button>
          {user && (
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              className="flex items-center gap-1 border border-zinc-700 bg-[#08090d]/90 px-2.5 py-1.5 font-mono-tech text-[11px] text-zinc-300 uppercase hover:border-white hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Center / Hero Title Lockup over live 3D corridor pan */}
      <div className="mx-auto my-auto flex w-full max-w-xl flex-col items-center py-1 text-center">
        <span className="border border-red-500/60 bg-red-950/50 px-2.5 py-0.5 font-mono-tech text-[9px] font-bold tracking-[0.24em] text-red-400 uppercase sm:px-3 sm:py-1 sm:text-[10px]">
          STRICT PERMADEATH // 1 LIFE PER GMAIL
        </span>

        {/* Bespoke Inline SVG Title Lockup */}
        <svg
          viewBox="0 0 640 128"
          className="mt-2 max-h-[68px] w-full max-w-[340px] drop-shadow-[0_6px_28px_rgba(220,38,38,0.4)] sm:mt-3 sm:max-h-[112px] sm:max-w-[480px]"
          role="img"
          aria-label="ONE BREATH: NO RESPAWN"
        >
          <line x1="20" y1="16" x2="620" y2="16" stroke="#ef4444" strokeWidth="1.5" strokeOpacity="0.65" />
          <text
            x="320"
            y="72"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="Rajdhani, sans-serif"
            fontWeight="700"
            fontSize="64"
            letterSpacing="12"
          >
            ONE BREATH
          </text>
          <rect x="192" y="88" width="256" height="24" fill="#dc2626" />
          <text
            x="320"
            y="105"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="800"
            fontSize="13"
            letterSpacing="6"
          >
            NO RESPAWN
          </text>
        </svg>

        <p className="mt-1.5 max-w-md text-xs leading-snug tracking-wide text-zinc-300 sm:mt-2.5 sm:text-sm">
          Fifty fortified sectors across 5 Acts sealed by rogue AI OMEGA. Recover the Project
          HELIOS logs, defeat 10 Sector Bosses, and escape on a single breath.
        </p>

        {authError && (
          <div className="mt-2 flex w-full max-w-md items-start gap-2 border border-red-500/50 bg-red-950/85 px-3 py-1.5 text-left font-mono-tech text-[11px] leading-snug text-red-200 sm:mt-3 sm:text-xs">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{authError}</span>
          </div>
        )}

        {/* Primary Action */}
        <div className="mt-3 flex w-full max-w-xs flex-col gap-2 sm:mt-5 sm:gap-2.5">
          {!authReady ? (
            <div className="border border-zinc-700 bg-[#08090d]/90 py-3 font-mono-tech text-xs tracking-[0.2em] text-zinc-400 uppercase">
              INITIALIZING LINK...
            </div>
          ) : !user ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={onGoogleSignIn}
              className="flex items-center justify-center gap-2.5 border border-white bg-white px-5 py-2.5 font-mono-tech text-[11px] font-extrabold tracking-[0.18em] text-black uppercase transition-colors hover:border-red-500 hover:bg-red-600 hover:text-white disabled:opacity-50 sm:px-6 sm:py-3.5 sm:text-xs"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
                />
              </svg>
              {authBusy ? 'AUTHENTICATING...' : 'SIGN IN WITH GOOGLE TO DEPLOY'}
            </button>
          ) : (
            <>
              <div className="border border-zinc-700/80 bg-[#08090d]/90 px-3 py-1.5 font-mono-tech text-[11px] text-zinc-300">
                <div className="truncate font-bold text-white">{playerRecord?.displayName}</div>
                <div className="text-[10px] text-emerald-400">
                  STATUS: ALIVE · CHECKPOINT CH. {playerRecord?.maxChapter ?? 1} / {TOTAL_CHAPTERS}
                </div>
              </div>
              <button
                type="button"
                onClick={onStartGame}
                className="flex items-center justify-center gap-2 border border-red-500 bg-red-600 px-6 py-3 font-mono-tech text-xs font-extrabold tracking-[0.2em] text-white uppercase hover:bg-red-500 sm:py-3.5 sm:text-sm"
              >
                <Play className="h-4 w-4 fill-current" />
                {playerRecord && playerRecord.maxChapter > 1
                  ? `RESUME CHAPTER ${playerRecord.maxChapter}`
                  : 'BREACH SECTOR-09'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Bottom Single Control Hint Line */}
      <div className="shrink-0 text-center font-mono-tech text-[9px] tracking-[0.18em] text-zinc-400 uppercase sm:text-xs">
        LEFT THUMB: MOVE · RIGHT DRAG: LOOK · FIRE / RLD BUTTONS · DESKTOP: WASD + MOUSE
      </div>

      {/* 50-Level / 5-Act Storyline Dossier Modal */}
      {dossierOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-3 sm:p-6">
          <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col border border-zinc-700/80 bg-[#08090d] shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3 sm:px-6">
              <div>
                <p className="font-mono-tech text-[10px] tracking-[0.24em] text-sky-400 uppercase">
                  OPERATION HELIOS // 5 ACTS · 10 BOSSES
                </p>
                <h2 className="mt-0.5 text-xl font-bold tracking-wider text-white uppercase sm:text-2xl">
                  SECTOR-09 STORYLINE (50 LEVELS)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDossierOpen(false)}
                aria-label="Close briefing"
                className="flex h-9 w-9 items-center justify-center border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-red-500 hover:text-red-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 5-Act Selector Tabs */}
            <div className="grid grid-cols-5 border-b border-zinc-800 bg-[#0b0d13]">
              {CAMPAIGN_ACTS.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => setSelectedAct(act.id)}
                  className={`border-r border-zinc-800 px-2 py-2 font-mono-tech text-[10px] font-bold tracking-wider uppercase last:border-r-0 ${
                    selectedAct === act.id
                      ? 'bg-red-600/25 text-white'
                      : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                  }`}
                >
                  ACT {act.id}
                  <span className="block text-[8px] font-normal text-zinc-500">
                    {act.range[0]}-{act.range[1]}
                  </span>
                </button>
              ))}
            </div>

            <div className="border-b border-zinc-800/80 bg-[#0d1017] px-4 py-2.5 sm:px-6">
              <p className="font-mono-tech text-[11px] font-bold tracking-wider text-amber-400 uppercase">
                {activeAct.title}
              </p>
              <p className="mt-0.5 text-xs text-zinc-300">{activeAct.summary}</p>
            </div>

            <div className="tactical-scroll flex-1 space-y-2.5 overflow-y-auto p-4 sm:p-6">
              {actChapterIds.map((id) => {
                const meta = CHAPTER_METADATA[id];
                const reached = id <= currentMaxChapter;
                const cleared = id < currentMaxChapter;
                return (
                  <div
                    key={id}
                    className={`border p-3.5 ${
                      id === currentMaxChapter
                        ? 'border-red-500/70 bg-red-950/20'
                        : meta.bossName
                          ? 'border-amber-500/45 bg-amber-950/15'
                          : reached
                            ? 'border-zinc-700 bg-[#0c0e14]'
                            : 'border-zinc-800/70 bg-[#07080c] opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-mono-tech text-xs font-bold tracking-[0.16em] text-white uppercase">
                        {meta.bossName && <Skull className="h-3.5 w-3.5 text-amber-400" />}
                        CH.{id} // {meta.title}
                      </span>
                      <span className="flex items-center gap-1 font-mono-tech text-[10px] font-bold uppercase">
                        {cleared ? (
                          <span className="flex items-center gap-1 text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" /> CLEARED
                          </span>
                        ) : id === currentMaxChapter ? (
                          <span className="text-red-400">ACTIVE SECTOR</span>
                        ) : (
                          <span className="flex items-center gap-1 text-zinc-500">
                            <Lock className="h-3 w-3" /> {meta.sectorName}
                          </span>
                        )}
                      </span>
                    </div>
                    <p className="mt-1 font-mono-tech text-[10px] tracking-wider text-sky-400 uppercase">
                      {meta.sectorName}
                      {meta.bossName ? ` · BOSS: ${meta.bossName}` : ''}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">{meta.storyLog}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-zinc-800 bg-[#0b0c10] px-4 py-2.5 font-mono-tech text-[10px] tracking-wider text-zinc-400 uppercase sm:px-6">
              <span>SINGLE LIFE // CONQUER ALL {TOTAL_CHAPTERS} SECTORS ON ONE BREATH</span>
              <button
                type="button"
                onClick={() => setDossierOpen(false)}
                className="border border-zinc-700 px-3 py-1 text-zinc-200 hover:border-white hover:text-white"
              >
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

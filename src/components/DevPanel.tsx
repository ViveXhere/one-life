import React, { useState } from 'react';
import { ChevronDown, ChevronRight, RotateCcw, Shield, Terminal, Zap } from 'lucide-react';
import { ADMIN_EMAIL, isAdminEmail } from '../firebase/firebaseClient';
import { CAMPAIGN_ACTS, ChapterId } from '../game/types';

interface DevPanelProps {
  userEmail: string | null | undefined;
  currentChapter: ChapterId;
  godMode: boolean;
  busy: boolean;
  onReviveSelf: () => void;
  onJumpChapter: (chapter: ChapterId) => void;
  onToggleGodMode: () => void;
}

export const DevPanel: React.FC<DevPanelProps> = ({
  userEmail,
  currentChapter,
  godMode,
  busy,
  onReviveSelf,
  onJumpChapter,
  onToggleGodMode,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [selectedAct, setSelectedAct] = useState<1 | 2 | 3 | 4 | 5>(
    () => (Math.floor((currentChapter - 1) / 10) + 1) as 1 | 2 | 3 | 4 | 5,
  );

  // Strict client-side gate: ONLY vivexhere@gmail.com sees this panel
  if (!isAdminEmail(userEmail)) {
    return null;
  }

  const activeAct = CAMPAIGN_ACTS.find((a) => a.id === selectedAct) ?? CAMPAIGN_ACTS[0];
  const actChapters = Array.from(
    { length: activeAct.range[1] - activeAct.range[0] + 1 },
    (_, i) => activeAct.range[0] + i,
  );

  return (
    <div className="pointer-events-auto fixed top-2 left-2.5 z-40 sm:top-3 sm:left-3">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex items-center gap-1 border border-amber-400/70 bg-[#0b0c10]/92 px-2 py-1 font-mono-tech text-[10px] font-bold tracking-[0.14em] text-amber-300 uppercase hover:border-amber-300 hover:text-white sm:px-2.5 sm:py-1.5 sm:text-[11px]"
      >
        <Terminal className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
        DEV
        <span className="hidden sm:inline">PANEL</span>
        {expanded ? (
          <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
        ) : (
          <ChevronRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
        )}
      </button>

      {expanded && (
        <div className="tactical-scroll mt-1.5 max-h-[78dvh] w-72 overflow-y-auto border border-amber-500/50 bg-[#08090d]/96 p-3 shadow-2xl">
          <div className="border-b border-zinc-800 pb-2">
            <p className="font-mono-tech text-[10px] tracking-[0.18em] text-amber-400 uppercase">
              ADMIN OVERRIDE ACTIVE
            </p>
            <p className="truncate font-mono-tech text-[11px] text-zinc-400">{ADMIN_EMAIL}</p>
          </div>

          <div className="mt-2.5 space-y-2">
            <button
              type="button"
              disabled={busy}
              onClick={onReviveSelf}
              className="flex w-full items-center justify-center gap-1.5 border border-emerald-500/60 bg-emerald-950/60 px-2.5 py-2 font-mono-tech text-[11px] font-bold tracking-wider text-emerald-300 uppercase hover:bg-emerald-900/70 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Revive / Reset Self (Ch. 1)
            </button>

            <div>
              <p className="mb-1 flex items-center gap-1 font-mono-tech text-[10px] tracking-wider text-zinc-400 uppercase">
                <Zap className="h-3 w-3 text-amber-400" />
                Jump Sector (50 Levels)
              </p>

              <div className="mb-1.5 grid grid-cols-5 gap-1">
                {CAMPAIGN_ACTS.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => setSelectedAct(act.id)}
                    className={`border py-1 font-mono-tech text-[10px] font-bold uppercase ${
                      selectedAct === act.id
                        ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                        : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500'
                    }`}
                  >
                    A{act.id}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-5 gap-1">
                {actChapters.map((ch) => {
                  const isBoss = ch % 5 === 0;
                  return (
                    <button
                      key={ch}
                      type="button"
                      disabled={busy}
                      onClick={() => onJumpChapter(ch)}
                      className={`border py-1.5 font-mono-tech text-[10px] font-bold uppercase transition-colors ${
                        currentChapter === ch
                          ? 'border-red-500 bg-red-600/35 text-white'
                          : isBoss
                            ? 'border-amber-500/50 bg-amber-950/30 text-amber-300 hover:border-amber-400'
                            : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-amber-400 hover:text-amber-300'
                      }`}
                    >
                      {ch}
                      {isBoss ? 'B' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleGodMode}
              className={`flex w-full items-center justify-between border px-2.5 py-2 font-mono-tech text-[11px] font-bold tracking-wider uppercase ${
                godMode
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5" />
                God Mode
              </span>
              <span>{godMode ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

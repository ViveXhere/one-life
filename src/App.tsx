/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { DevPanel } from './components/DevPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameHud } from './components/GameHud';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MemorialScreen } from './components/MemorialScreen';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { VictoryScreen } from './components/VictoryScreen';
import {
  adminJumpChapter,
  adminRevivePlayer,
  auth,
  fetchOrCreatePlayerRecord,
  isAdminEmail,
  lockPlayerDead,
  lockPlayerEscaped,
  signInWithGoogle,
  signOutPlayer,
  syncAliveProgress,
} from './firebase/firebaseClient';
import { SectorFpsEngine } from './game/engine';
import { CHAPTER_METADATA, ChapterId, GamePhase, HudSnapshot, PlayerRecord } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  hp: 150,
  maxHp: 150,
  ammo: 16,
  reserveAmmo: 64,
  maxMag: 16,
  isReloading: false,
  reloadProgress: 0,
  weaponLevel: 1,
  unlockedWeaponLevel: 1,
  weaponName: 'MK-18 CARBINE',
  weaponCaliber: '9MM AP',
  nextWeaponKills: 3,
  chapter: 1,
  chapterTitle: 'CH.1/50: THE AWAKENING',
  chapterSubtitle: CHAPTER_METADATA[1].subtitle,
  objectiveText: 'LOCATE SECURITY KEYCARD IN SECTOR BAY',
  objectiveProgress: 0,
  isAimingAtEnemy: false,
  isScoped: false,
  hitMarkerTimer: 0,
  damageFlash: 0,
  kills: 0,
  bossHp: null,
  bossMaxHp: null,
  bossName: null,
  isDesktopLocked: false,
  damagePopups: [],
  eventNotice: null,
};

function OneBreathApp() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SectorFpsEngine | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [playerRecord, setPlayerRecord] = useState<PlayerRecord | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [godMode, setGodMode] = useState(false);
  const [adminBusy, setAdminBusy] = useState(false);
  const [storyTriggerId, setStoryTriggerId] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lookSensitivity, setLookSensitivity] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('onebreath_look_sensitivity'));
      return Number.isFinite(saved) && saved >= 0.4 && saved <= 3.8 ? saved : 1.65;
    } catch {
      return 1.65;
    }
  });

  // Refs for latest state inside Three.js engine callbacks
  const userRef = useRef<User | null>(null);
  const recordRef = useRef<PlayerRecord | null>(null);
  const chapterRef = useRef<ChapterId>(1);
  userRef.current = user;
  recordRef.current = playerRecord;

  if (asyncError) {
    throw asyncError;
  }

  // Mount isolated WebGL Three.js engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new SectorFpsEngine(mount, {
      onHudUpdate: (snapshot) => {
        chapterRef.current = snapshot.chapter;
        setHud(snapshot);
      },
      onKillRecorded: (totalKills) => {
        const u = userRef.current;
        const rec = recordRef.current;
        if (!u || !rec || rec.status !== 'ALIVE') return;
        void syncAliveProgress(u, rec, chapterRef.current, totalKills)
          .then((updated) => {
            setPlayerRecord(updated);
          })
          .catch((err) => setAsyncError(err instanceof Error ? err : new Error(String(err))));
      },
      onChapterComplete: (nextChapter, totalKills) => {
        chapterRef.current = nextChapter;
        setStoryTriggerId((prev) => prev + 1);
        const u = userRef.current;
        const rec = recordRef.current;
        if (!u || !rec || rec.status !== 'ALIVE') return;
        void syncAliveProgress(u, rec, nextChapter, totalKills)
          .then((updated) => {
            setPlayerRecord(updated);
          })
          .catch((err) => setAsyncError(err instanceof Error ? err : new Error(String(err))));
      },
      onPlayerDeath: (chapter, totalKills, reason) => {
        setPhase('DEAD');
        const u = userRef.current;
        const rec = recordRef.current;
        if (!u || !rec) return;
        void lockPlayerDead(u, rec, chapter, totalKills, reason)
          .then((updated) => {
            setPlayerRecord(updated);
          })
          .catch((err) => setAsyncError(err instanceof Error ? err : new Error(String(err))));
      },
      onPlayerEscaped: (totalKills) => {
        setPhase('ESCAPED');
        const u = userRef.current;
        const rec = recordRef.current;
        if (!u || !rec) return;
        void lockPlayerEscaped(u, rec, totalKills)
          .then((updated) => {
            setPlayerRecord(updated);
          })
          .catch((err) => setAsyncError(err instanceof Error ? err : new Error(String(err))));
      },
      onPauseRequested: () => {
        setPhase((prev) => {
          if (prev === 'PLAYING') {
            engineRef.current?.setPhase('PAUSED');
            return 'PAUSED';
          }
          return prev;
        });
      },
    });

    engine.setLookSensitivity(lookSensitivity);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setPlayerRecord(null);
        setPhase('TITLE');
        engineRef.current?.setPhase('TITLE');
        setAuthReady(true);
        return;
      }

      try {
        const record = await fetchOrCreatePlayerRecord(nextUser);
        setPlayerRecord(record);
        engineRef.current?.setTotalKills(record.kills);

        if (record.status === 'DEAD') {
          setPhase('DEAD');
          engineRef.current?.setPhase('DEAD');
        } else if (record.status === 'ESCAPED') {
          setPhase('ESCAPED');
          engineRef.current?.setPhase('ESCAPED');
        } else {
          setPhase('TITLE');
          engineRef.current?.setPhase('TITLE');
        }
      } catch (err) {
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    engineRef.current?.sound.unlock();
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In cancelled or failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutPlayer();
    setGodMode(false);
    engineRef.current?.setGodMode(false);
    setPhase('TITLE');
    engineRef.current?.setPhase('TITLE');
  };

  const wantedFullscreenRef = useRef(false);

  const enterImmersiveFullscreen = useCallback(() => {
    wantedFullscreenRef.current = true;
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    if (doc.fullscreenElement || doc.webkitFullscreenElement) return;
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const lockLandscape = () => {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      void orientation?.lock?.('landscape')?.catch(() => {});
    };
    if (el.requestFullscreen) {
      void el
        .requestFullscreen({ navigationUI: 'hide' })
        .then(lockLandscape)
        .catch(() => {
          void el.requestFullscreen?.().then(lockLandscape).catch(() => {});
        });
    } else if (el.webkitRequestFullscreen) {
      try {
        void Promise.resolve(el.webkitRequestFullscreen()).then(lockLandscape).catch(() => {});
      } catch {
        // Ignore unsupported WebKit fullscreen rejections
      }
    }
  }, []);

  useEffect(() => {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    const onFsChange = () => {
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    const onPointerRestore = () => {
      if (wantedFullscreenRef.current && !doc.fullscreenElement && !doc.webkitFullscreenElement) {
        enterImmersiveFullscreen();
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    window.addEventListener('pointerdown', onPointerRestore, { passive: true });
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
      window.removeEventListener('pointerdown', onPointerRestore);
    };
  }, [enterImmersiveFullscreen]);

  const handleToggleFullscreen = useCallback(() => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      wantedFullscreenRef.current = false;
      if (doc.exitFullscreen) {
        void doc.exitFullscreen().catch(() => {});
      } else if (doc.webkitExitFullscreen) {
        void doc.webkitExitFullscreen();
      }
    } else {
      enterImmersiveFullscreen();
    }
  }, [enterImmersiveFullscreen]);

  const handleStartGame = useCallback(() => {
    if (!playerRecord || playerRecord.status !== 'ALIVE') return;
    enterImmersiveFullscreen();
    const startChapter = playerRecord.maxChapter || 1;
    engineRef.current?.sound.unlock();
    engineRef.current?.loadChapter(startChapter, {
      resetHealth: true,
      resetKills: false,
    });
    engineRef.current?.setTotalKills(playerRecord.kills);
    engineRef.current?.setPhase('PLAYING');
    setStoryTriggerId((prev) => prev + 1);
    setPhase('PLAYING');
  }, [playerRecord, enterImmersiveFullscreen]);

  const handlePause = useCallback(() => {
    setPhase('PAUSED');
    engineRef.current?.setPhase('PAUSED');
  }, []);

  const handleResume = useCallback(() => {
    enterImmersiveFullscreen();
    setPhase('PLAYING');
    engineRef.current?.setPhase('PLAYING');
  }, [enterImmersiveFullscreen]);

  const handleToggleMute = useCallback(() => {
    if (!engineRef.current) return;
    const nextMuted = engineRef.current.sound.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleChangeSensitivity = useCallback((value: number) => {
    setLookSensitivity(value);
    engineRef.current?.setLookSensitivity(value);
    try {
      localStorage.setItem('onebreath_look_sensitivity', String(value));
    } catch {
      // Ignore storage failures in private browsers
    }
  }, []);

  // Admin-only overrides (strictly vivexhere@gmail.com)
  const handleAdminRevive = async () => {
    if (!user || !playerRecord || !isAdminEmail(user.email)) return;
    enterImmersiveFullscreen();
    setAdminBusy(true);
    try {
      const updated = await adminRevivePlayer(user, playerRecord);
      setPlayerRecord(updated);
      engineRef.current?.loadChapter(1, { resetHealth: true, resetKills: true });
      engineRef.current?.setPhase('PLAYING');
      setStoryTriggerId((prev) => prev + 1);
      setPhase('PLAYING');
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setAdminBusy(false);
    }
  };

  const handleAdminJump = async (targetChapter: ChapterId) => {
    if (!user || !playerRecord || !isAdminEmail(user.email)) return;
    enterImmersiveFullscreen();
    setAdminBusy(true);
    try {
      const updated = await adminJumpChapter(user, playerRecord, targetChapter, playerRecord.kills);
      setPlayerRecord(updated);
      engineRef.current?.loadChapter(targetChapter, { resetHealth: true, resetKills: false });
      engineRef.current?.setTotalKills(updated.kills);
      engineRef.current?.setPhase('PLAYING');
      setStoryTriggerId((prev) => prev + 1);
      setPhase('PLAYING');
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setAdminBusy(false);
    }
  };

  const handleToggleGodMode = () => {
    if (!isAdminEmail(user?.email)) return;
    const next = !godMode;
    setGodMode(next);
    engineRef.current?.setGodMode(next);
  };

  const isAdmin = isAdminEmail(user?.email);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#040406]">
      {/* Isolated Three.js WebGL Mount Container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0 touch-none-canvas" />

      {/* Strict Admin-Only Collapsible Dev Panel (vivexhere@gmail.com only) */}
      {isAdmin && (
        <DevPanel
          userEmail={user?.email}
          currentChapter={hud.chapter}
          godMode={godMode}
          busy={adminBusy}
          onReviveSelf={() => void handleAdminRevive()}
          onJumpChapter={(ch) => void handleAdminJump(ch)}
          onToggleGodMode={handleToggleGodMode}
        />
      )}

      {/* Title / Google Sign-In Screen */}
      {phase === 'TITLE' && (
        <TitleScreen
          authReady={authReady}
          user={user}
          playerRecord={playerRecord}
          authBusy={authBusy}
          authError={authError}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onStartGame={handleStartGame}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onSignOut={() => void handleSignOut()}
        />
      )}

      {/* Active FPS HUD & Mobile Touch Controls */}
      {phase === 'PLAYING' && (
        <GameHud
          hud={hud}
          isAdmin={isAdmin}
          muted={muted}
          isFullscreen={isFullscreen}
          storyTriggerId={storyTriggerId}
          onSetFiring={(active) => engineRef.current?.setFiring(active)}
          onToggleScope={() => engineRef.current?.toggleScope()}
          onReload={() => engineRef.current?.reload()}
          onCycleWeapon={() => engineRef.current?.cycleWeaponLevel()}
          onPause={handlePause}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onJoystickMove={(nx, ny) => engineRef.current?.setJoystickVector(nx, ny)}
          onLookDelta={(dx, dy) => engineRef.current?.applyLookDelta(dx, dy)}
        />
      )}

      {/* Pause Modal */}
      {phase === 'PAUSED' && (
        <PauseModal
          muted={muted}
          lookSensitivity={lookSensitivity}
          onChangeSensitivity={handleChangeSensitivity}
          onResume={handleResume}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onToggleMute={handleToggleMute}
          onSignOut={() => void handleSignOut()}
        />
      )}

      {/* Permadeath Fallen / Memorial Screen */}
      {phase === 'DEAD' && playerRecord && (
        <MemorialScreen
          playerRecord={playerRecord}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onSignOut={() => void handleSignOut()}
        />
      )}

      {/* Survived / Escaped Victory Screen */}
      {phase === 'ESCAPED' && playerRecord && (
        <VictoryScreen
          playerRecord={playerRecord}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onSignOut={() => void handleSignOut()}
        />
      )}

      {/* Global Top-50 Leaderboard Modal */}
      <LeaderboardModal
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        currentUid={user?.uid}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <OneBreathApp />
    </ErrorBoundary>
  );
}

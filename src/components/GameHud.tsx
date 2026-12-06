import React, { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  RotateCw,
  Skull,
  Target,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { CHAPTER_METADATA, ChapterId, HudSnapshot, WEAPON_LEVELS } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  isAdmin: boolean;
  muted: boolean;
  isFullscreen: boolean;
  storyTriggerId: number;
  onFire: () => void;
  onReload: () => void;
  onCycleWeapon: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onJoystickMove: (nx: number, ny: number) => void;
  onLookDelta: (dxRad: number, dyRad: number) => void;
}

const JOY_MAX_RADIUS = 46;

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  isAdmin,
  muted,
  isFullscreen,
  storyTriggerId,
  onFire,
  onReload,
  onCycleWeapon,
  onPause,
  onToggleMute,
  onToggleFullscreen,
  onJoystickMove,
  onLookDelta,
}) => {
  const [typedText, setTypedText] = useState('');
  const [bannerVisible, setBannerVisible] = useState(false);

  useEffect(() => {
    const fullText = CHAPTER_METADATA[hud.chapter].dialogue;
    setTypedText('');
    setBannerVisible(true);
    let idx = 0;

    const typeTimer = window.setInterval(() => {
      idx += 2;
      setTypedText(fullText.slice(0, idx));
      if (idx >= fullText.length) {
        window.clearInterval(typeTimer);
      }
    }, 24);

    const hideTimer = window.setTimeout(() => {
      setBannerVisible(false);
    }, 8500);

    return () => {
      window.clearInterval(typeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [hud.chapter, storyTriggerId]);

  const joyTouchIdRef = useRef<number | null>(null);
  const joyBaseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyState, setJoyState] = useState<{
    active: boolean;
    baseX: number;
    baseY: number;
    knobX: number;
    knobY: number;
  }>({ active: false, baseX: 0, baseY: 0, knobX: 0, knobY: 0 });

  const lookTouchIdRef = useRef<number | null>(null);
  const lookPrevRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const onJoyMoveRef = useRef(onJoystickMove);
  const onLookDeltaRef = useRef(onLookDelta);
  onJoyMoveRef.current = onJoystickMove;
  onLookDeltaRef.current = onLookDelta;

  // Global window touch trackers prevent stuck joystick or look drag when finger crosses dividers or leaves viewport
  useEffect(() => {
    const resetJoy = () => {
      if (joyTouchIdRef.current !== null) {
        joyTouchIdRef.current = null;
        setJoyState({ active: false, baseX: 0, baseY: 0, knobX: 0, knobY: 0 });
      }
      onJoyMoveRef.current(0, 0);
    };

    const resetLook = () => {
      lookTouchIdRef.current = null;
    };

    const handleWindowTouchMove = (e: TouchEvent) => {
      if (joyTouchIdRef.current !== null) {
        let found: Touch | null = null;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === joyTouchIdRef.current) {
            found = e.touches[i];
            break;
          }
        }
        if (!found) {
          resetJoy();
        } else {
          const dx = found.clientX - joyBaseRef.current.x;
          const dy = found.clientY - joyBaseRef.current.y;
          const dist = Math.hypot(dx, dy);
          const clampedDist = Math.min(dist, JOY_MAX_RADIUS);
          const angle = Math.atan2(dy, dx);
          const kx = dist > 0 ? Math.cos(angle) * clampedDist : 0;
          const ky = dist > 0 ? Math.sin(angle) * clampedDist : 0;
          onJoyMoveRef.current(kx / JOY_MAX_RADIUS, ky / JOY_MAX_RADIUS);
          setJoyState((prev) => ({ ...prev, knobX: kx, knobY: ky }));
        }
      }

      if (lookTouchIdRef.current !== null) {
        let foundLook: Touch | null = null;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === lookTouchIdRef.current) {
            foundLook = e.touches[i];
            break;
          }
        }
        if (!foundLook) {
          resetLook();
        } else {
          const dx = foundLook.clientX - lookPrevRef.current.x;
          const dy = foundLook.clientY - lookPrevRef.current.y;
          lookPrevRef.current = { x: foundLook.clientX, y: foundLook.clientY };
          onLookDeltaRef.current(dx * 0.0052, dy * 0.0044);
        }
      }
    };

    const handleWindowTouchEnd = (e: TouchEvent) => {
      if (joyTouchIdRef.current !== null) {
        let stillActive = false;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === joyTouchIdRef.current) {
            stillActive = true;
            break;
          }
        }
        if (!stillActive) {
          resetJoy();
        }
      }

      if (lookTouchIdRef.current !== null) {
        let stillLooking = false;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === lookTouchIdRef.current) {
            stillLooking = true;
            break;
          }
        }
        if (!stillLooking) {
          resetLook();
        }
      }
    };

    const handleWindowBlur = () => {
      resetJoy();
      resetLook();
    };

    window.addEventListener('touchmove', handleWindowTouchMove, { passive: true });
    window.addEventListener('touchend', handleWindowTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleWindowTouchEnd, { passive: true });
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('touchmove', handleWindowTouchMove);
      window.removeEventListener('touchend', handleWindowTouchEnd);
      window.removeEventListener('touchcancel', handleWindowTouchEnd);
      window.removeEventListener('blur', handleWindowBlur);
      onJoyMoveRef.current(0, 0);
    };
  }, []);

  const handleJoyStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (joyTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    joyTouchIdRef.current = touch.identifier;
    joyBaseRef.current = { x: touch.clientX, y: touch.clientY };
    setJoyState({
      active: true,
      baseX: touch.clientX,
      baseY: touch.clientY,
      knobX: 0,
      knobY: 0,
    });
    onJoystickMove(0, 0);
  };

  const handleLookStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    lookTouchIdRef.current = touch.identifier;
    lookPrevRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const hpSegments = 10;
  const activeSegments = Math.ceil((hpPct / 100) * hpSegments);
  const lowHp = hud.hp <= 45;
  const lowAmmo = hud.ammo <= Math.max(3, Math.floor(hud.maxMag * 0.25));
  const weaponAccent = WEAPON_LEVELS[hud.weaponLevel].accentColor;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Subtle tactical corner vignette for depth */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 58%, rgba(0, 0, 0, 0.52) 100%)',
        }}
      />

      {/* Red Damage Vignette */}
      {hud.damageFlash > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            opacity: Math.min(0.88, hud.damageFlash),
            background:
              'radial-gradient(circle at center, transparent 38%, rgba(220, 38, 38, 0.78) 100%)',
          }}
        />
      )}

      {/* Mobile Touch Zones (Left: Floating Joystick, Right: Camera Look) */}
      <div
        className="pointer-events-auto fixed inset-y-0 left-0 z-10 w-1/2 touch-none-canvas"
        onTouchStart={handleJoyStart}
      />
      <div
        className="pointer-events-auto fixed inset-y-0 right-0 z-10 w-1/2 touch-none-canvas"
        onTouchStart={handleLookStart}
      />

      {/* Floating Virtual Joystick Reticle */}
      {joyState.active && (
        <div
          className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-1/2"
          style={{ left: joyState.baseX, top: joyState.baseY }}
        >
          <div className="relative h-24 w-24 rounded-full border border-white/40 bg-black/45">
            <div
              className="absolute top-1/2 left-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-red-500 bg-white/90 shadow-md"
              style={{
                transform: `translate(calc(-50% + ${joyState.knobX}px), calc(-50% + ${joyState.knobY}px))`,
              }}
            />
          </div>
        </div>
      )}

      {/* TOP HUD CLUSTER */}
      <div
        className={`relative z-30 flex items-start justify-between gap-2 px-3 pt-2 sm:px-5 sm:pt-4 ${
          isAdmin ? 'pl-36 sm:pl-44' : ''
        }`}
      >
        {/* Top-Left Vitals & Kill Telemetry */}
        <div className="border-l-2 border-red-500 border-t border-r border-b border-t-white/15 border-r-white/15 border-b-white/15 bg-[#06070b]/92 px-2.5 py-1.5 shadow-lg sm:px-3 sm:py-2">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <Heart className={`h-3.5 w-3.5 ${lowHp ? 'text-red-500' : 'text-emerald-400'}`} />
              <span className="font-mono-tech text-[10px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
                BIO-VITALS
              </span>
            </div>
            <span
              className={`font-mono-tech text-sm font-extrabold tabular-nums ${
                lowHp ? 'text-red-400' : 'text-white'
              }`}
            >
              {hud.hp}
              <span className="ml-0.5 text-[10px] text-zinc-500">/{hud.maxHp}</span>
            </span>
          </div>

          {/* 10-Segment Tactical HP Bar */}
          <div className="mt-1.5 grid w-40 grid-cols-10 gap-0.5 sm:w-48">
            {Array.from({ length: hpSegments }).map((_, i) => {
              const filled = i < activeSegments;
              return (
                <div
                  key={i}
                  className={`h-2 transition-colors duration-100 ${
                    filled
                      ? lowHp
                        ? 'bg-red-500'
                        : 'bg-white'
                      : 'bg-zinc-800'
                  }`}
                />
              );
            })}
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-3 border-t border-white/10 pt-1 font-mono-tech text-[10px] tracking-wider uppercase">
            <span className="font-bold text-red-400">{hud.chapterTitle}</span>
            <span className="flex items-center gap-1 tabular-nums text-zinc-300">
              <Skull className="h-3 w-3 text-red-400" />
              {hud.kills}
            </span>
          </div>
        </div>

        {/* Top-Right Utility Cluster */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            className="flex h-9 w-9 items-center justify-center border border-white/20 bg-[#06070b]/92 text-zinc-200 hover:border-white sm:h-10 sm:w-10"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-9 w-9 items-center justify-center border border-white/20 bg-[#06070b]/92 text-zinc-200 hover:border-white sm:h-10 sm:w-10"
          >
            {muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="flex h-9 items-center gap-1.5 border border-white/20 bg-[#06070b]/92 px-2.5 font-mono-tech text-[11px] font-bold tracking-[0.16em] text-white uppercase hover:border-red-500 sm:h-10 sm:px-3"
          >
            <Pause className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">PAUSE</span>
          </button>
        </div>
      </div>

      {/* Top-Center Tactical Directive & Boss Telemetry */}
      <div className="relative z-20 mt-2 flex flex-col items-center px-3">
        <div className="flex items-center gap-2 border border-red-500/40 bg-[#06070b]/90 px-3.5 py-1.5 shadow-md">
          <Target className="h-3.5 w-3.5 shrink-0 text-red-500" />
          <p className="font-mono-tech text-[10px] font-bold tracking-[0.16em] text-zinc-100 uppercase sm:text-xs">
            {hud.objectiveText}
          </p>
        </div>
        {hud.objectiveProgress > 0 && hud.objectiveProgress < 1 && (
          <div className="mt-1 h-1.5 w-56 bg-zinc-900">
            <div
              className="h-full bg-emerald-400"
              style={{ width: `${Math.round(hud.objectiveProgress * 100)}%` }}
            />
          </div>
        )}

        {hud.eventNotice && (
          <div className="mt-1.5 border border-emerald-400/60 bg-emerald-950/90 px-3 py-1 font-mono-tech text-[10px] font-bold tracking-[0.18em] text-emerald-300 uppercase shadow-lg">
            {hud.eventNotice}
          </div>
        )}

        {hud.bossHp !== null && hud.bossMaxHp !== null && (
          <div className="mt-2 w-full max-w-sm border border-red-500/70 bg-[#0a0406]/94 px-3.5 py-2 shadow-lg">
            <div className="flex items-center justify-between font-mono-tech text-[10px] font-bold tracking-[0.2em] text-red-400 uppercase">
              <span>{hud.bossName}</span>
              <span className="tabular-nums text-white">
                {hud.bossHp} / {hud.bossMaxHp}
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full bg-zinc-900">
              <div
                className="h-full bg-red-500 transition-all duration-75"
                style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Atmospheric Typewriter Story Dialogue Banner */}
      {bannerVisible && (
        <div className="pointer-events-none fixed top-24 left-1/2 z-30 w-[92%] max-w-xl -translate-x-1/2 border-l-2 border-red-500 border-t border-r border-b border-t-white/10 border-r-white/10 border-b-white/10 bg-[#06070b]/94 px-3.5 py-2 shadow-xl sm:top-32 sm:px-4 sm:py-2.5">
          <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] font-bold tracking-[0.2em] uppercase">
            <span className="text-red-500">
              {CHAPTER_METADATA[hud.chapter as ChapterId].sectorName}
            </span>
            <span
              className={
                CHAPTER_METADATA[hud.chapter as ChapterId].speaker.includes('OMEGA')
                  ? 'text-amber-400'
                  : 'text-sky-400'
              }
            >
              {CHAPTER_METADATA[hud.chapter as ChapterId].speaker}
            </span>
          </div>
          <p className="mt-1 font-mono-tech text-xs leading-relaxed text-zinc-100">
            {typedText}
            <span className="ml-0.5 inline-block h-3 w-1.5 bg-red-500 align-middle" />
          </p>
        </div>
      )}

      {/* Dynamic Center Precision Reticle */}
      <div className="pointer-events-none fixed top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
        <div
          className={`relative flex h-9 w-9 items-center justify-center transition-transform duration-75 ${
            hud.isAimingAtEnemy ? 'scale-110' : 'scale-100'
          }`}
        >
          <span
            className={`absolute top-0 h-2.5 w-[2px] ${
              hud.isAimingAtEnemy ? 'bg-red-500' : 'bg-white/90'
            }`}
          />
          <span
            className={`absolute bottom-0 h-2.5 w-[2px] ${
              hud.isAimingAtEnemy ? 'bg-red-500' : 'bg-white/90'
            }`}
          />
          <span
            className={`absolute left-0 h-[2px] w-2.5 ${
              hud.isAimingAtEnemy ? 'bg-red-500' : 'bg-white/90'
            }`}
          />
          <span
            className={`absolute right-0 h-[2px] w-2.5 ${
              hud.isAimingAtEnemy ? 'bg-red-500' : 'bg-white/90'
            }`}
          />
          <span
            className={`h-1 w-1 rounded-full ${
              hud.isAimingAtEnemy ? 'bg-red-500' : 'bg-white'
            }`}
          />

          {/* Diagonal Hitmarker Flash */}
          {hud.hitMarkerTimer > 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-6 w-[2px] rotate-45 bg-red-400" />
              <div className="absolute h-6 w-[2px] -rotate-45 bg-red-400" />
            </div>
          )}
        </div>
      </div>

      {/* Floating World-Projected Hit Damage Numbers */}
      {hud.damagePopups.map((popup) => (
        <div
          key={popup.id}
          className={`pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-1/2 font-mono-tech font-extrabold tabular-nums tracking-wider ${
            popup.isKill ? 'text-sm text-red-400' : 'text-xs text-amber-300'
          }`}
          style={{
            left: `${popup.x}%`,
            top: `${popup.y}%`,
            textShadow: '0 2px 6px rgba(0,0,0,0.95)',
          }}
        >
          -{popup.amount}
          {popup.isKill ? ' KILL' : ''}
        </div>
      ))}

      {/* Subtle Desktop Control Hint */}
      <div className="pointer-events-none fixed bottom-3 left-4 z-20 hidden border border-white/10 bg-[#06070b]/80 px-2.5 py-1 font-mono-tech text-[10px] tracking-wider text-zinc-400 uppercase md:block">
        {hud.isDesktopLocked
          ? 'WASD MOVE · MOUSE AIM · CLICK FIRE · R RELOAD · 1-4 GUN TIER · ESC PAUSE'
          : 'CLICK VIEWPORT TO LOCK AIM · WASD MOVE · SPACE FIRE · R RELOAD · 1-4 GUN TIER'}
      </div>

      {/* BOTTOM-RIGHT TACTICAL WEAPON TELEMETRY, GUN LEVEL SWITCHER & ACTION TRIGGERS */}
      <div
        className="pointer-events-auto fixed right-3 bottom-3 z-30 flex flex-col items-end gap-2 sm:right-6 sm:bottom-6 sm:gap-2.5"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom)',
          paddingRight: 'env(safe-area-inset-right)',
        }}
      >
        {/* Segmented Magazine, Caliber & Gun Level Readout */}
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            onCycleWeapon();
          }}
          onClick={(e) => {
            e.stopPropagation();
            onCycleWeapon();
          }}
          className="border-r-2 border-t border-l border-b border-t-white/15 border-l-white/15 border-b-white/15 bg-[#06070b]/92 px-3 py-1.5 text-right shadow-lg sm:px-3.5 sm:py-2"
          style={{ borderRightColor: weaponAccent }}
        >
          <div className="flex items-center justify-end gap-1.5 font-mono-tech text-[9px] font-bold tracking-[0.18em] uppercase">
            <Zap className="h-3 w-3" style={{ color: weaponAccent }} />
            <span style={{ color: weaponAccent }}>LVL {hud.weaponLevel}/4</span>
            <span className="text-zinc-300">
              {hud.isReloading ? 'CHAMBERING...' : `${hud.weaponName} // ${hud.weaponCaliber}`}
            </span>
          </div>

          <div className="mt-1 flex items-baseline justify-end gap-1.5 font-mono-tech tabular-nums">
            <span
              className={`text-2xl font-extrabold leading-none sm:text-3xl ${
                lowAmmo ? 'text-red-400' : 'text-white'
              }`}
            >
              {String(hud.ammo).padStart(2, '0')}
            </span>
            <span className="text-sm font-bold text-zinc-500">
              / {String(hud.reserveAmmo).padStart(2, '0')}
            </span>
          </div>

          {/* Magazine Bullet Pips */}
          <div className="mt-1.5 flex flex-wrap justify-end gap-0.5 max-w-[168px]">
            {Array.from({ length: hud.maxMag }).map((_, idx) => {
              const active = idx < hud.ammo;
              return (
                <span
                  key={idx}
                  className="h-2 w-1"
                  style={{
                    backgroundColor: active
                      ? lowAmmo
                        ? '#ef4444'
                        : weaponAccent
                      : '#27272a',
                  }}
                />
              );
            })}
          </div>

          <div className="mt-1 flex items-center justify-end gap-2 font-mono-tech text-[8px] tracking-widest text-zinc-400 uppercase">
            {hud.unlockedWeaponLevel > 1 && (
              <span className="text-sky-400">TAP TO SWITCH ({hud.weaponLevel}/{hud.unlockedWeaponLevel})</span>
            )}
            {hud.nextWeaponKills !== null ? (
              <span>NEXT GUN: {hud.nextWeaponKills} KILLS</span>
            ) : (
              <span className="text-cyan-400">MAX ARSENAL UNLOCKED</span>
            )}
          </div>

          {hud.isReloading && (
            <div className="mt-1.5 h-1 w-full bg-zinc-800">
              <div
                className="h-full bg-amber-400"
                style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
              />
            </div>
          )}
        </button>

        {/* Ergonomic Touch Trigger Cluster */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              onReload();
            }}
            onClick={(e) => {
              e.stopPropagation();
              onReload();
            }}
            disabled={hud.isReloading}
            className="flex h-12 w-12 flex-col items-center justify-center rounded-full border border-white/30 bg-[#090b10]/94 font-mono-tech text-[9px] font-bold tracking-wider text-zinc-200 uppercase shadow-lg active:scale-95 disabled:opacity-45 sm:h-14 sm:w-14"
          >
            <RotateCw className={`h-4 w-4 ${hud.isReloading ? 'animate-spin text-amber-400' : ''}`} />
            <span className="mt-0.5">RLD</span>
          </button>

          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              onFire();
            }}
            onClick={(e) => {
              e.stopPropagation();
              onFire();
            }}
            className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-red-400 bg-red-600/90 font-mono-tech text-[11px] font-extrabold tracking-widest text-white uppercase shadow-[0_0_24px_rgba(220,38,38,0.45)] active:scale-95 active:bg-red-500 sm:h-20 sm:w-20 sm:text-xs"
          >
            <Crosshair className="h-5 w-5 sm:h-6 sm:w-6" />
            <span className="mt-0.5">FIRE</span>
          </button>
        </div>
      </div>
    </div>
  );
};

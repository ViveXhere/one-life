import React, { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Focus,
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
  onSetFiring: (active: boolean) => void;
  onToggleScope: () => void;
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
  onSetFiring,
  onToggleScope,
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
    }, 4800);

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

  const fireTouchIdRef = useRef<number | null>(null);
  const firePrevRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [fireHeld, setFireHeld] = useState(false);

  const onJoyMoveRef = useRef(onJoystickMove);
  const onLookDeltaRef = useRef(onLookDelta);
  const onSetFiringRef = useRef(onSetFiring);
  onJoyMoveRef.current = onJoystickMove;
  onLookDeltaRef.current = onLookDelta;
  onSetFiringRef.current = onSetFiring;

  // Global window touch trackers prevent stuck joystick, look drag, or fire hold across viewports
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

    const resetFire = () => {
      if (fireTouchIdRef.current !== null) {
        fireTouchIdRef.current = null;
        setFireHeld(false);
      }
      onSetFiringRef.current(false);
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
          onLookDeltaRef.current(dx * 0.0068, dy * 0.0056);
        }
      }

      if (fireTouchIdRef.current !== null) {
        let foundFire: Touch | null = null;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === fireTouchIdRef.current) {
            foundFire = e.touches[i];
            break;
          }
        }
        if (!foundFire) {
          resetFire();
        } else {
          const dx = foundFire.clientX - firePrevRef.current.x;
          const dy = foundFire.clientY - firePrevRef.current.y;
          firePrevRef.current = { x: foundFire.clientX, y: foundFire.clientY };
          onLookDeltaRef.current(dx * 0.0068, dy * 0.0056);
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

      if (fireTouchIdRef.current !== null) {
        let stillFiring = false;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === fireTouchIdRef.current) {
            stillFiring = true;
            break;
          }
        }
        if (!stillFiring) {
          resetFire();
        }
      }
    };

    const handleWindowBlur = () => {
      resetJoy();
      resetLook();
      resetFire();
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
      onSetFiringRef.current(false);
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

  const handleFireTouchStart = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (fireTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    fireTouchIdRef.current = touch.identifier;
    firePrevRef.current = { x: touch.clientX, y: touch.clientY };
    setFireHeld(true);
    onSetFiring(true);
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
        className={`relative z-30 flex items-start justify-between gap-2 px-2.5 pt-2 sm:px-4 sm:pt-3 ${
          isAdmin ? 'pl-20 sm:pl-36' : ''
        }`}
      >
        {/* Top-Left Vitals & Kill Telemetry */}
        <div className="border-l-2 border-red-500 border-t border-r border-b border-t-white/15 border-r-white/15 border-b-white/15 bg-[#06070b]/88 px-2 py-1 shadow-md sm:px-2.5 sm:py-1.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <Heart className={`h-3 w-3 ${lowHp ? 'text-red-500' : 'text-emerald-400'}`} />
              <span className="font-mono-tech text-[9px] font-bold tracking-[0.16em] text-zinc-400 uppercase">
                HP
              </span>
            </div>
            <span
              className={`font-mono-tech text-xs font-extrabold tabular-nums sm:text-sm ${
                lowHp ? 'text-red-400' : 'text-white'
              }`}
            >
              {hud.hp}
              <span className="ml-0.5 text-[9px] text-zinc-500">/{hud.maxHp}</span>
            </span>
          </div>

          {/* 10-Segment Tactical HP Bar */}
          <div className="mt-1 grid w-28 grid-cols-10 gap-0.5 sm:w-36">
            {Array.from({ length: hpSegments }).map((_, i) => {
              const filled = i < activeSegments;
              return (
                <div
                  key={i}
                  className={`h-1.5 transition-colors duration-100 ${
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

          <div className="mt-1 flex items-center justify-between gap-2 border-t border-white/10 pt-0.5 font-mono-tech text-[9px] tracking-wider uppercase">
            <span className="font-bold text-red-400">{hud.chapterTitle}</span>
            <span className="flex items-center gap-1 tabular-nums text-zinc-300">
              <Skull className="h-2.5 w-2.5 text-red-400" />
              {hud.kills}
            </span>
          </div>
        </div>

        {/* Top-Right Utility Cluster + Elevated Weapon Switch / Ammo Card */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="flex h-8 w-8 items-center justify-center border border-white/20 bg-[#06070b]/88 text-zinc-200 hover:border-white sm:h-9 sm:w-9"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-8 w-8 items-center justify-center border border-white/20 bg-[#06070b]/88 text-zinc-200 hover:border-white sm:h-9 sm:w-9"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-red-400" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="flex h-8 items-center gap-1 border border-white/20 bg-[#06070b]/88 px-2 font-mono-tech text-[10px] font-bold tracking-[0.14em] text-white uppercase hover:border-red-500 sm:h-9 sm:px-2.5"
            >
              <Pause className="h-3 w-3" />
              <span className="hidden sm:inline">PAUSE</span>
            </button>
          </div>

          {/* Elevated Weapon Telemetry & Switcher Card (keeps right-side aim zone clear) */}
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
            className="border-r-2 border-t border-l border-b border-t-white/15 border-l-white/15 border-b-white/15 bg-[#06070b]/88 px-2 py-1 text-right shadow-md sm:px-2.5 sm:py-1.5"
            style={{ borderRightColor: weaponAccent }}
          >
            <div className="flex items-center justify-end gap-1 font-mono-tech text-[8px] font-bold tracking-[0.14em] uppercase sm:text-[9px]">
              <Zap className="h-2.5 w-2.5" style={{ color: weaponAccent }} />
              <span style={{ color: weaponAccent }}>L{hud.weaponLevel}/4</span>
              <span className="text-zinc-300">
                {hud.isReloading ? 'RELOADING' : hud.weaponName}
              </span>
            </div>

            <div className="mt-0.5 flex items-baseline justify-end gap-1 font-mono-tech tabular-nums">
              <span
                className={`text-base font-extrabold leading-none sm:text-xl ${
                  lowAmmo ? 'text-red-400' : 'text-white'
                }`}
              >
                {String(hud.ammo).padStart(2, '0')}
              </span>
              <span className="text-[11px] font-bold text-zinc-500">
                /{String(hud.reserveAmmo).padStart(2, '0')}
              </span>
            </div>

            <div className="mt-0.5 flex items-center justify-end gap-1.5 font-mono-tech text-[7px] tracking-wider text-zinc-400 uppercase sm:text-[8px]">
              {hud.unlockedWeaponLevel > 1 && (
                <span className="text-sky-400">
                  TAP SWITCH ({hud.weaponLevel}/{hud.unlockedWeaponLevel})
                </span>
              )}
              {hud.nextWeaponKills !== null ? (
                <span>NEXT: {hud.nextWeaponKills}K</span>
              ) : (
                <span className="text-cyan-400">MAX TIER</span>
              )}
            </div>

            {hud.isReloading && (
              <div className="mt-1 h-1 w-full bg-zinc-800">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
                />
              </div>
            )}
          </button>
        </div>
      </div>

      {/* Top-Center Slim Objective Badge */}
      <div className="relative z-20 mt-1 flex flex-col items-center px-3">
        <div className="flex items-center gap-1.5 border border-red-500/40 bg-[#06070b]/84 px-2.5 py-0.5 shadow-sm">
          <Target className="h-3 w-3 shrink-0 text-red-500" />
          <p className="font-mono-tech text-[9px] font-bold tracking-[0.14em] text-zinc-100 uppercase sm:text-[10px]">
            <span className="mr-1.5 text-amber-300">
              {CHAPTER_METADATA[hud.chapter as ChapterId].sectorName.split(' // ')[0]}:
            </span>
            {hud.objectiveText}
          </p>
        </div>
        {hud.objectiveProgress > 0 && hud.objectiveProgress < 1 && (
          <div className="mt-1 h-1 w-44 bg-zinc-900">
            <div
              className="h-full bg-emerald-400"
              style={{ width: `${Math.round(hud.objectiveProgress * 100)}%` }}
            />
          </div>
        )}

        {hud.eventNotice && (
          <div className="mt-1 border border-emerald-400/60 bg-emerald-950/90 px-2.5 py-0.5 font-mono-tech text-[9px] font-bold tracking-[0.16em] text-emerald-300 uppercase shadow">
            {hud.eventNotice}
          </div>
        )}

        {hud.bossHp !== null && hud.bossMaxHp !== null && (
          <div className="mt-1.5 w-full max-w-xs border border-red-500/70 bg-[#0a0406]/90 px-3 py-1 shadow-lg">
            <div className="flex items-center justify-between font-mono-tech text-[9px] font-bold tracking-[0.18em] text-red-400 uppercase">
              <span>{hud.bossName}</span>
              <span className="tabular-nums text-white">
                {hud.bossHp} / {hud.bossMaxHp}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full bg-zinc-900">
              <div
                className="h-full bg-red-500 transition-all duration-75"
                style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Centered Bottom Story Comms Subtitle (clear of left joystick & right triggers) */}
      {bannerVisible && (
        <button
          type="button"
          onClick={() => setBannerVisible(false)}
          onTouchStart={(e) => {
            e.stopPropagation();
            setBannerVisible(false);
          }}
          style={{ bottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
          className="pointer-events-auto fixed left-1/2 z-30 w-[40vw] max-w-xs -translate-x-1/2 border-l-2 border-red-500 border-t border-r border-b border-t-white/10 border-r-white/10 border-b-white/10 bg-[#06070b]/86 px-2.5 py-1.5 text-center shadow-lg sm:bottom-4 sm:w-auto sm:max-w-md"
        >
          <div className="flex items-center justify-between gap-2 font-mono-tech text-[9px] font-bold tracking-[0.14em] uppercase">
            <span
              className={
                CHAPTER_METADATA[hud.chapter as ChapterId].speaker.includes('OMEGA')
                  ? 'text-amber-400'
                  : 'text-sky-400'
              }
            >
              {CHAPTER_METADATA[hud.chapter as ChapterId].speaker}
            </span>
            <span className="shrink-0 text-[8px] text-zinc-500">TAP HIDE</span>
          </div>
          <p className="mt-0.5 line-clamp-2 font-mono-tech text-[10px] leading-snug text-zinc-100 sm:text-[11px]">
            {typedText}
          </p>
        </button>
      )}

      {/* Dynamic Center Precision Reticle + Scoped ADS Optic Ring */}
      <div className="pointer-events-none fixed top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
        {hud.isScoped && (
          <div className="pointer-events-none fixed top-1/2 left-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-400/55 shadow-[0_0_40px_rgba(34,211,238,0.18)] sm:h-56 sm:w-56">
            <div className="absolute top-1/2 -left-4 h-[1px] w-6 bg-cyan-400/70" />
            <div className="absolute top-1/2 -right-4 h-[1px] w-6 bg-cyan-400/70" />
            <div className="absolute -top-4 left-1/2 h-6 w-[1px] bg-cyan-400/70" />
            <div className="absolute -bottom-4 left-1/2 h-6 w-[1px] bg-cyan-400/70" />
          </div>
        )}
        <div
          className={`relative flex items-center justify-center transition-all duration-100 ${
            hud.isScoped ? 'h-6 w-6' : 'h-9 w-9'
          } ${hud.isAimingAtEnemy ? 'scale-110' : 'scale-100'}`}
        >
          <span
            className={`absolute top-0 h-2.5 w-[2px] ${
              hud.isAimingAtEnemy ? 'bg-red-500' : hud.isScoped ? 'bg-cyan-300' : 'bg-white/90'
            }`}
          />
          <span
            className={`absolute bottom-0 h-2.5 w-[2px] ${
              hud.isAimingAtEnemy ? 'bg-red-500' : hud.isScoped ? 'bg-cyan-300' : 'bg-white/90'
            }`}
          />
          <span
            className={`absolute left-0 h-[2px] w-2.5 ${
              hud.isAimingAtEnemy ? 'bg-red-500' : hud.isScoped ? 'bg-cyan-300' : 'bg-white/90'
            }`}
          />
          <span
            className={`absolute right-0 h-[2px] w-2.5 ${
              hud.isAimingAtEnemy ? 'bg-red-500' : hud.isScoped ? 'bg-cyan-300' : 'bg-white/90'
            }`}
          />
          <span
            className={`h-1 w-1 rounded-full ${
              hud.isAimingAtEnemy ? 'bg-red-500' : hud.isScoped ? 'bg-cyan-300' : 'bg-white'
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

      {/* Desktop-only Control Hint (hidden on touch/mobile devices) */}
      {!bannerVisible && (
        <div className="pointer-events-none fixed bottom-2.5 left-3 z-20 hidden border border-white/10 bg-[#06070b]/75 px-2 py-0.5 font-mono-tech text-[9px] tracking-wider text-zinc-400 uppercase [@media(hover:hover)_and_(pointer:fine)]:block">
          {hud.isDesktopLocked
            ? 'WASD · MOUSE · CLICK FIRE · RMB/Q SCOPE · R RELOAD · 1-4 GUN · ESC PAUSE'
            : 'CLICK TO LOCK AIM · WASD · SPACE FIRE · Q SCOPE · R RELOAD · 1-4 GUN'}
        </div>
      )}

      {/* BOTTOM-RIGHT ERGONOMIC THUMB TRIGGERS ONLY: FIRE (left), SCOPE & RLD (right) */}
      <div
        className="pointer-events-auto fixed right-4 bottom-4 z-30 flex items-end gap-3.5 sm:right-8 sm:bottom-8 sm:gap-5"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom)',
          paddingRight: 'env(safe-area-inset-right)',
        }}
      >
        <button
          type="button"
          onTouchStart={handleFireTouchStart}
          onMouseDown={(e) => {
            e.stopPropagation();
            setFireHeld(true);
            onSetFiring(true);
          }}
          onMouseUp={(e) => {
            e.stopPropagation();
            setFireHeld(false);
            onSetFiring(false);
          }}
          onMouseLeave={() => {
            if (fireHeld) {
              setFireHeld(false);
              onSetFiring(false);
            }
          }}
          className={`touch-none-canvas mb-1 flex h-18 w-18 flex-col items-center justify-center rounded-full border-2 font-mono-tech text-[10px] font-extrabold tracking-widest text-white uppercase transition-transform sm:h-20 sm:w-20 sm:text-xs ${
            fireHeld
              ? 'scale-95 border-amber-300 bg-red-500 shadow-[0_0_28px_rgba(239,68,68,0.75)]'
              : 'border-red-400 bg-red-600/90 shadow-[0_0_20px_rgba(220,38,38,0.45)]'
          }`}
        >
          <Crosshair className="h-5 w-5 sm:h-6 sm:w-6" />
          <span className="mt-0.5">FIRE</span>
          <span className="text-[7px] font-normal tracking-wider text-red-100/80">HOLD·AIM</span>
        </button>

        <div className="flex flex-col items-center gap-2.5 pr-1 pb-1 sm:pr-2">
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              onToggleScope();
            }}
            onClick={(e) => {
              e.stopPropagation();
              onToggleScope();
            }}
            aria-label="Toggle Scope"
            className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border font-mono-tech text-[8px] font-bold tracking-wider uppercase shadow-lg active:scale-95 sm:h-13 sm:w-13 ${
              hud.isScoped
                ? 'border-cyan-300 bg-cyan-600/90 text-white shadow-[0_0_16px_rgba(34,211,238,0.55)]'
                : 'border-white/30 bg-[#090b10]/90 text-zinc-200'
            }`}
          >
            <Focus className="h-3.5 w-3.5" />
            <span className="mt-0.5">SCOPE</span>
          </button>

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
            className="flex h-12 w-12 flex-col items-center justify-center rounded-full border border-white/30 bg-[#090b10]/90 font-mono-tech text-[8px] font-bold tracking-wider text-zinc-200 uppercase shadow-lg active:scale-95 disabled:opacity-45 sm:h-13 sm:w-13"
          >
            <RotateCw className={`h-3.5 w-3.5 ${hud.isReloading ? 'animate-spin text-amber-400' : ''}`} />
            <span className="mt-0.5">RLD</span>
          </button>
        </div>
      </div>
    </div>
  );
};

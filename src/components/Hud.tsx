import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Pause,
  Save,
  Sun,
  Moon,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CloudRain,
  CloudLightning,
  Snowflake,
  Sword,
  ArrowDownToLine,
  Thermometer,
  Smile,
  Sparkles,
  Heart,
  Gift,
  Flower2,
  Trophy,
  X,
} from 'lucide-react';
import { MUSIC_BOX_TRACKS } from '../game/audio';
import { ITEM_DEFS } from '../game/data';
import { HOUSE_PRESETS } from '../game/houseBuilder';
import {
  getEffectiveTouchButtonPositions,
  getRegionalWeatherLabel,
  hasCustomButtonPositions,
  BIOME_LABELS,
  CHARACTER_EMOTES,
  CHARACTER_EXPRESSIONS,
  SEASON_LABELS,
  WEATHER_LABELS,
} from '../game/rules';
import { AI_BOT_COMMAND_OPTIONS } from '../game/aiBot';
import { AiBotCommand, ArmorSlot, CharacterEmote, CharacterExpression, HousePresetId, HudSnapshot, TouchButtonId } from '../game/types';
import { ItemIcon } from './ItemIcon';

interface HudProps {
  snap: HudSnapshot;
  onSelectSlot: (idx: number) => void;
  onOpenInventory: () => void;
  onOpenMaps: () => void;
  onOpenAchievements?: () => void;
  onTogglePause: () => void;
  onMountMinimap: (canvas: HTMLCanvasElement | null) => void;
  onTouch: (control: 'left' | 'right' | 'jump' | 'attack' | 'crawl', active: boolean) => void;
  onFishingReel?: (held: boolean) => void;
  onFishingCancel?: () => void;
  onAttachBait?: () => void;
  onKiteHeightDelta?: (delta: number) => void;
  onKiteTieHere?: () => void;
  onKiteStop?: () => void;
  onKiteStart?: () => void;
  onHeadphoneToggle?: () => void;
  onHeadphoneNext?: () => void;
  onTriggerEmote?: (emote: CharacterEmote) => void;
  onSetExpression?: (expr: CharacterExpression) => void;
  onSelectHousePreset?: (preset: HousePresetId) => void;
  onUseKettle?: () => void;
  onPourWaterBucket?: () => void;
  onAiBotCommand?: (cmd: AiBotCommand) => void;
  onAiBotInteract?: () => void;
  onAiBotGift?: () => void;
  onAiBotGiftFlower?: () => void;
  onAiBotChat?: (message: string) => void;
  onAiBotEquipArmor?: (slot: ArmorSlot) => void;
  onAiBotUnequipArmor?: (slot: ArmorSlot) => void;
}

type HoldControl = 'left' | 'right' | 'attack' | 'jump';

export function Hud({
  snap,
  onSelectSlot,
  onOpenInventory,
  onOpenMaps,
  onOpenAchievements,
  onTogglePause,
  onMountMinimap,
  onTouch,
  onFishingReel,
  onFishingCancel,
  onAttachBait,
  onKiteHeightDelta,
  onKiteTieHere,
  onKiteStop,
  onKiteStart,
  onHeadphoneToggle,
  onHeadphoneNext,
  onTriggerEmote,
  onSetExpression,
  onSelectHousePreset,
  onUseKettle,
  onPourWaterBucket,
  onAiBotCommand,
  onAiBotInteract,
  onAiBotGift,
  onAiBotGiftFlower,
  onAiBotChat,
  onAiBotEquipArmor,
  onAiBotUnequipArmor,
}: HudProps) {
  const miniRef = useRef<HTMLCanvasElement | null>(null);
  const activePointersRef = useRef<Map<number, HoldControl>>(new Map());
  const activeStateRef = useRef<Record<HoldControl, boolean>>({
    left: false,
    right: false,
    attack: false,
    jump: false,
  });
  const [activeMoveDir, setActiveMoveDir] = useState<'left' | 'right' | null>(null);
  const [attackPressed, setAttackPressed] = useState(false);
  const [jumpPressed, setJumpPressed] = useState(false);
  const [crawlHeld, setCrawlHeld] = useState(false);
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [emoteTab, setEmoteTab] = useState<'actions' | 'expressions'>('actions');
  const [botPanelOpen, setBotPanelOpen] = useState(false);
  const [botChatInput, setBotChatInput] = useState('');
  const botChatLogRef = useRef<HTMLDivElement | null>(null);

  const vibrateLight = useCallback(() => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(8);
      }
    } catch {
      // ignore unsupported vibration API
    }
  }, []);

  const onTouchRef = useRef(onTouch);
  onTouchRef.current = onTouch;

  const syncHeldControls = useCallback(() => {
    const next: Record<HoldControl, boolean> = {
      left: false,
      right: false,
      attack: false,
      jump: false,
    };
    for (const ctrl of activePointersRef.current.values()) {
      next[ctrl] = true;
    }
    const prev = activeStateRef.current;
    for (const key of ['left', 'right', 'attack', 'jump'] as const) {
      if (prev[key] !== next[key]) {
        onTouchRef.current(key, next[key]);
      }
    }
    activeStateRef.current = next;
    setActiveMoveDir(next.left && !next.right ? 'left' : next.right && !next.left ? 'right' : next.left ? 'left' : null);
    setAttackPressed(next.attack);
    setJumpPressed(next.jump);
  }, []);

  const pressControl = useCallback(
    (pointerId: number, ctrl: HoldControl) => {
      if (activePointersRef.current.get(pointerId) !== ctrl) {
        activePointersRef.current.set(pointerId, ctrl);
        vibrateLight();
        syncHeldControls();
      }
    },
    [syncHeldControls, vibrateLight]
  );

  const releasePointer = useCallback(
    (pointerId: number) => {
      if (activePointersRef.current.delete(pointerId)) {
        syncHeldControls();
      }
    },
    [syncHeldControls]
  );

  useEffect(() => {
    onMountMinimap(miniRef.current);
    return () => {
      onMountMinimap(null);
    };
  }, [onMountMinimap]);

  useEffect(() => {
    const onGlobalPointerUp = (e: PointerEvent) => {
      releasePointer(e.pointerId);
    };
    const onGlobalPointerMove = (e: PointerEvent) => {
      const held = activePointersRef.current.get(e.pointerId);
      if (held !== 'left' && held !== 'right') return;
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-move-dir]');
      const dir = hit?.getAttribute('data-move-dir');
      if (dir === 'left' || dir === 'right') {
        if (dir !== held) {
          activePointersRef.current.set(e.pointerId, dir);
          vibrateLight();
          syncHeldControls();
        }
      }
    };
    const onWindowBlur = () => {
      if (activePointersRef.current.size > 0) {
        activePointersRef.current.clear();
        syncHeldControls();
      }
    };

    window.addEventListener('pointerup', onGlobalPointerUp);
    window.addEventListener('pointercancel', onGlobalPointerUp);
    window.addEventListener('pointermove', onGlobalPointerMove);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('pointerup', onGlobalPointerUp);
      window.removeEventListener('pointercancel', onGlobalPointerUp);
      window.removeEventListener('pointermove', onGlobalPointerMove);
      window.removeEventListener('blur', onWindowBlur);
      activePointersRef.current.clear();
      const release = onTouchRef.current;
      release('left', false);
      release('right', false);
      release('attack', false);
      release('jump', false);
    };
  }, [releasePointer, syncHeldControls, vibrateLight]);

  const hearts = 10;
  const drumsticks = 10;
  const droplets = 10;
  const activeItem = snap.inventory[snap.selectedSlot];
  const activeName = activeItem ? ITEM_DEFS[activeItem.id]?.name : null;
  const ctrl = snap.controlSettings;
  const btnSizeClass =
    ctrl.buttonSize === 'sm'
      ? 'w-12 h-12 min-w-[48px] min-h-[48px]'
      : ctrl.buttonSize === 'lg'
        ? 'w-16 h-16 min-w-[64px] min-h-[64px]'
        : 'w-14 h-14 min-w-[54px] min-h-[54px]';
  const btnOpacityClass =
    ctrl.buttonOpacity === '50'
      ? 'opacity-50'
      : ctrl.buttonOpacity === '75'
        ? 'opacity-75'
        : 'opacity-100';
  const controlsVisClass = ctrl.alwaysShowButtons ? 'flex' : 'touch-controls-auto';
  const iconSizeClass = ctrl.buttonSize === 'lg' ? 'w-7 h-7' : 'w-6 h-6';
  const bottomOffsetClass =
    ctrl.buttonBottomOffset >= 48
      ? 'mb-12'
      : ctrl.buttonBottomOffset >= 32
        ? 'mb-8'
        : ctrl.buttonBottomOffset >= 16
          ? 'mb-4'
          : 'mb-0';
  const topRowReverse = ctrl.utilitySide === 'left';
  const actionsOnLeft = ctrl.actionSide === 'left';
  const usingCustomLayout = hasCustomButtonPositions(ctrl);
  const customPositions = usingCustomLayout ? getEffectiveTouchButtonPositions(ctrl) : null;

  const renderTouchButton = (id: TouchButtonId, customStyle?: React.CSSProperties) => {
    if (id === 'left') {
      return (
        <button
          key="left"
          type="button"
          tabIndex={-1}
          data-touch-btn="left"
          data-move-dir="left"
          aria-label="Đi trái"
          aria-pressed={activeMoveDir === 'left'}
          style={customStyle}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            pressControl(e.pointerId, 'left');
          }}
          onPointerUp={(e) => releasePointer(e.pointerId)}
          onPointerCancel={(e) => releasePointer(e.pointerId)}
          className={`mc-btn ${btnSizeClass} flex items-center justify-center cursor-pointer pointer-events-auto touch-none select-none transition-transform duration-75 ${
            activeMoveDir === 'left' ? 'scale-95 brightness-125 ring-2 ring-[#ffe88a]' : ''
          }`}
        >
          <ArrowLeft className={iconSizeClass} />
        </button>
      );
    }
    if (id === 'right') {
      return (
        <button
          key="right"
          type="button"
          tabIndex={-1}
          data-touch-btn="right"
          data-move-dir="right"
          aria-label="Đi phải"
          aria-pressed={activeMoveDir === 'right'}
          style={customStyle}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            pressControl(e.pointerId, 'right');
          }}
          onPointerUp={(e) => releasePointer(e.pointerId)}
          onPointerCancel={(e) => releasePointer(e.pointerId)}
          className={`mc-btn ${btnSizeClass} flex items-center justify-center cursor-pointer pointer-events-auto touch-none select-none transition-transform duration-75 ${
            activeMoveDir === 'right' ? 'scale-95 brightness-125 ring-2 ring-[#ffe88a]' : ''
          }`}
        >
          <ArrowRight className={iconSizeClass} />
        </button>
      );
    }
    if (id === 'crawl') {
      const nextPoseLabel = snap.inWater
        ? 'Lặn'
        : snap.onLadder
          ? 'Xuống'
          : snap.isSitting
            ? 'Nằm'
            : snap.isCrawling
              ? 'Đứng'
              : 'Ngồi';
      const titleLabel = snap.inWater
        ? 'Giữ để lặn dưới nước (S / C)'
        : snap.onLadder
          ? 'Giữ để đi xuống cầu thang (S / C)'
          : snap.isSitting
            ? 'Đang ngồi · Nhấn để nằm (C)'
            : snap.isCrawling
              ? 'Đang nằm · Nhấn để đứng (C)'
              : 'Ngồi · Giữ để lặn hoặc xuống thang (C)';
      return (
        <button
          key="crawl"
          type="button"
          tabIndex={-1}
          data-touch-btn="crawl"
          aria-label={titleLabel}
          aria-pressed={Boolean(snap.isCrawling || snap.isSitting)}
          title={titleLabel}
          style={customStyle}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.blur();
            vibrateLight();
            setCrawlHeld(true);
            onTouch('crawl', true);
          }}
          onPointerUp={() => {
            setCrawlHeld(false);
            onTouch('crawl', false);
          }}
          onPointerCancel={() => {
            setCrawlHeld(false);
            onTouch('crawl', false);
          }}
          onPointerLeave={() => {
            if (crawlHeld) {
              setCrawlHeld(false);
              onTouch('crawl', false);
            }
          }}
          className={`mc-btn ${btnSizeClass} flex flex-col items-center justify-center gap-0.5 cursor-pointer pointer-events-auto touch-none select-none transition-transform duration-75 ${
            snap.isSitting || crawlHeld
              ? 'bg-[#7d5228] ring-2 ring-[#ffe082] scale-95 brightness-115'
              : snap.isCrawling
                ? 'bg-[#3b6e8c] ring-2 ring-[#8be6ff] scale-95 brightness-115'
                : 'active:scale-95'
          }`}
        >
          <ArrowDownToLine className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="text-[9px] font-bold leading-none">{nextPoseLabel}</span>
        </button>
      );
    }
    if (id === 'attack') {
      return (
        <button
          key="attack"
          type="button"
          tabIndex={-1}
          data-touch-btn="attack"
          aria-label="Đánh"
          aria-pressed={attackPressed}
          style={customStyle}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            pressControl(e.pointerId, 'attack');
          }}
          onPointerUp={(e) => releasePointer(e.pointerId)}
          onPointerCancel={(e) => releasePointer(e.pointerId)}
          className={`mc-btn ${btnSizeClass} flex items-center justify-center bg-[#a83228] cursor-pointer pointer-events-auto touch-none select-none transition-transform duration-75 ${
            attackPressed ? 'scale-95 brightness-125 ring-2 ring-[#ffe88a]' : 'active:scale-95'
          }`}
        >
          <Sword className={iconSizeClass} />
        </button>
      );
    }
    if (id === 'inventory') {
      return (
        <button
          key="inventory"
          type="button"
          tabIndex={-1}
          data-touch-btn="inventory"
          aria-label="Balo"
          style={customStyle}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => {
            e.currentTarget.blur();
            vibrateLight();
            onOpenInventory();
          }}
          className={`mc-btn ${btnSizeClass} flex items-center justify-center cursor-pointer pointer-events-auto touch-none select-none transition-transform duration-75 active:scale-95`}
        >
          <Backpack className={iconSizeClass} />
        </button>
      );
    }
    return (
      <button
        key="jump"
        type="button"
        tabIndex={-1}
        data-touch-btn="jump"
        aria-label="Nhảy"
        aria-pressed={jumpPressed}
        style={customStyle}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          e.preventDefault();
          pressControl(e.pointerId, 'jump');
        }}
        onPointerUp={(e) => releasePointer(e.pointerId)}
        onPointerCancel={(e) => releasePointer(e.pointerId)}
        className={`mc-btn-green ${btnSizeClass} flex items-center justify-center cursor-pointer pointer-events-auto touch-none select-none transition-transform duration-75 ${
          jumpPressed ? 'scale-95 brightness-125 ring-2 ring-[#fff5b8]' : 'active:scale-95'
        }`}
      >
        <ArrowUp className={iconSizeClass} />
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-10 flex flex-col justify-between hud-safe-pad pointer-events-none">
      {/* Ambient hot / cold screen vignette overlay */}
      {snap.temperatureState === 'hot' && (
        <div
          aria-hidden="true"
          data-testid="temp-overlay-hot"
          className="fixed inset-0 pointer-events-none z-0 transition-opacity duration-500"
          style={{
            opacity: Math.min(0.62, (snap.temperatureIntensity ?? 0.5) * 0.66),
            background:
              'radial-gradient(ellipse at center, rgba(255,160,50,0) 48%, rgba(255,105,28,0.42) 82%, rgba(210,48,14,0.68) 100%)',
          }}
        />
      )}
      {snap.temperatureState === 'cold' && (
        <div
          aria-hidden="true"
          data-testid="temp-overlay-cold"
          className="fixed inset-0 pointer-events-none z-0 transition-opacity duration-500"
          style={{
            opacity: Math.min(0.75, (snap.temperatureIntensity ?? 0.5) * 0.78),
            background:
              'radial-gradient(ellipse at center, rgba(160,225,255,0) 45%, rgba(120,205,255,0.42) 80%, rgba(195,240,255,0.78) 100%)',
            boxShadow: 'inset 0 0 64px rgba(170, 230, 255, 0.55)',
          }}
        />
      )}
      {snap.isDizzy && (
        <div
          aria-hidden="true"
          data-testid="temp-overlay-dizzy"
          className="fixed inset-0 pointer-events-none z-0 animate-pulse"
          style={{
            opacity: Math.min(0.55, 0.25 + (snap.dizzyLevel ?? 0.5) * 0.3),
            background:
              'radial-gradient(circle at center, rgba(255,210,100,0.06) 35%, rgba(255,140,40,0.34) 85%, rgba(185,55,10,0.5) 100%)',
            backdropFilter: 'blur(1px)',
          }}
        />
      )}
      {snap.isShivering && (
        <div
          aria-hidden="true"
          data-testid="temp-overlay-shiver"
          className="fixed inset-0 pointer-events-none z-0 animate-pulse"
          style={{
            opacity: Math.min(0.58, 0.26 + (snap.shiverLevel ?? 0.5) * 0.34),
            background:
              'radial-gradient(circle at center, rgba(190,235,255,0.04) 40%, rgba(90,185,255,0.32) 85%, rgba(160,225,255,0.56) 100%)',
            boxShadow: 'inset 0 0 72px rgba(140, 220, 255, 0.6)',
          }}
        />
      )}
      {(snap.stomachSickSec ?? 0) > 0 && (
        <div
          aria-hidden="true"
          data-testid="status-overlay-nausea"
          className="fixed inset-0 pointer-events-none z-0 animate-pulse"
          style={{
            opacity: 0.44,
            background:
              'radial-gradient(circle at center, rgba(132,204,22,0.04) 42%, rgba(101,163,13,0.3) 86%, rgba(63,98,18,0.52) 100%)',
            boxShadow: 'inset 0 0 64px rgba(132, 204, 22, 0.45)',
          }}
        />
      )}
      {/* Top Row: Vital cluster & Utility + Minimap (customizable left/right) */}
      <div
        className={`flex items-start justify-between gap-2 sm:gap-4 ${
          topRowReverse ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        {/* Compact Minecraft-style top-left status line */}
        <div className={`flex flex-col gap-0.5 ${topRowReverse ? 'items-end' : 'items-start'}`}>
          <div className="px-2 py-1 bg-[#1b1815]/60 border border-[#5c5347]/70 flex items-center flex-wrap gap-1.5 text-[11px] sm:text-xs font-display font-semibold text-[#faf5e8] hud-text-shadow tabular-nums">
            {snap.weather === 'thunder' ? (
              <CloudLightning className="w-3.5 h-3.5 text-[#ffe366]" aria-hidden="true" />
            ) : snap.weather === 'rain' ? (
              <CloudRain className="w-3.5 h-3.5 text-[#8cc8ff]" aria-hidden="true" />
            ) : snap.weather === 'snow' ? (
              <Snowflake className="w-3.5 h-3.5 text-[#e8f5ff]" aria-hidden="true" />
            ) : snap.isNight ? (
              <Moon className="w-3.5 h-3.5 text-[#b8ccff]" aria-hidden="true" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[#ffd952]" aria-hidden="true" />
            )}
            <span>Ngày {snap.day}</span>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span>{SEASON_LABELS[snap.season]}</span>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span>
              {snap.dimension === 'nether'
                ? `Địa ngục · ${BIOME_LABELS[snap.currentBiome] ?? snap.currentBiome}`
                : BIOME_LABELS[snap.currentBiome] ?? snap.currentBiome}
            </span>
            {snap.dimension !== 'nether' && (snap.regionalWeather && snap.regionalWeather !== 'clear' ? (
              <>
                <span aria-hidden="true" className="opacity-50">·</span>
                <span>{getRegionalWeatherLabel(snap.regionalWeather)}</span>
              </>
            ) : snap.weather !== 'clear' ? (
              <>
                <span aria-hidden="true" className="opacity-50">·</span>
                <span>{WEATHER_LABELS[snap.weather]}</span>
              </>
            ) : null)}
          </div>
          {/* Temperature Bar ("Thanh nhiệt độ") */}
          <div
            data-testid="temperature-bar"
            className="px-2 py-1 bg-[#1b1815]/75 border border-[#5c5347]/80 flex items-center gap-2 text-[11px] font-display font-semibold text-[#faf5e8] hud-text-shadow select-none"
            aria-label={`Thanh nhiệt độ: ${snap.temperatureState === 'hot' ? 'Nóng' : snap.temperatureState === 'cold' ? 'Lạnh' : 'Ổn định'} (${snap.temperatureValue ?? 50}%)`}
          >
            <div className="flex items-center gap-1">
              <Thermometer
                className={`w-3.5 h-3.5 ${
                  snap.temperatureState === 'hot'
                    ? 'text-[#ff7843]'
                    : snap.temperatureState === 'cold'
                      ? 'text-[#70d6ff]'
                      : 'text-[#85e085]'
                }`}
                aria-hidden="true"
              />
              <span className="text-[10px] uppercase tracking-wide opacity-90">Nhiệt độ</span>
            </div>
            {/* Minecraft style meter: Blue (cold) -> Green (comfortable) -> Red (hot) with live needle */}
            <div className="relative w-20 sm:w-28 h-2.5 bg-[#12100e] border border-[#4a4237] overflow-hidden flex">
              <div className="w-[30%] h-full bg-linear-to-r from-[#2b7fff] to-[#4cc9f0] opacity-80" />
              <div className="w-[40%] h-full bg-linear-to-r from-[#4cc9f0] via-[#52b788] to-[#f4a261] opacity-75" />
              <div className="w-[30%] h-full bg-linear-to-r from-[#f4a261] to-[#e63946] opacity-85" />
              <div
                className="absolute top-0 bottom-0 w-1.5 -ml-[3px] bg-[#ffffff] shadow-[0_0_4px_#ffffff] border-x border-[#1a1410] transition-all duration-300 pointer-events-none"
                style={{ left: `${Math.max(2, Math.min(98, snap.temperatureValue ?? 50))}%` }}
              />
            </div>
            <span
              className={`text-[10px] font-bold ${
                snap.temperatureState === 'hot'
                  ? 'text-[#ff9248]'
                  : snap.temperatureState === 'cold'
                    ? 'text-[#8ee4ff]'
                    : 'text-[#95f095]'
              }`}
            >
              {snap.temperatureState === 'hot'
                ? 'Nóng'
                : snap.temperatureState === 'cold'
                  ? 'Lạnh'
                  : 'Ổn định'}
            </span>
            {snap.isDizzy && (
              <span data-testid="hud-dizzy-badge" className="px-1 py-0.2 bg-[#a84312] text-[#fff1c2] text-[9px] font-bold">
                {(snap.stomachSickSec ?? 0) > 0 ? 'Choáng váng' : 'Chóng mặt'}
              </span>
            )}
            {(snap.stomachSickSec ?? 0) > 0 && (
              <span data-testid="hud-sick-badge" className="px-1 py-0.2 bg-[#4d7c0f] text-[#ecfccb] text-[9px] font-bold">
                Đau bụng · Buồn nôn
              </span>
            )}
            {snap.isFatigued && (
              <span data-testid="hud-fatigue-badge" className="px-1 py-0.2 bg-[#4338ca] text-[#e0e7ff] text-[9px] font-bold">
                Mệt mỏi (Thiếu ngủ)
              </span>
            )}
            {snap.isShivering && (
              <span data-testid="hud-shiver-badge" className="px-1 py-0.2 bg-[#16628f] text-[#dff6ff] text-[9px] font-bold">
                Lạnh run
              </span>
            )}
            {(snap.wearingWarmCoat || snap.wearingRaincoat) && (
              <span className="px-1 py-0.2 bg-[#2d6e1d] text-[#e7ffe0] text-[9px] font-bold">
                {snap.wearingWarmCoat ? 'Áo ấm' : 'Áo mưa'}
              </span>
            )}
            {snap.wearingCoolingCoat && (
              <span data-testid="hud-cooling-coat-badge" className="px-1 py-0.2 bg-[#0284c7] text-[#e0f2fe] text-[9px] font-bold">
                Áo tản nhiệt
              </span>
            )}
          </div>
          {snap.mode === 'creative' && (
            <div className="px-2 py-0.5 bg-[#1b1815]/60 text-[10px] font-display font-bold text-[#ffd966] hud-text-shadow">
              {snap.isFlying ? 'Sáng tạo · Đang bay' : 'Sáng tạo · 2× Space để bay'}
            </div>
          )}
          {snap.nearestStructure && (
            <div className="px-1.5 text-[10px] font-semibold text-[#ffe27a] hud-text-shadow">
              {snap.nearestStructure}
            </div>
          )}

          {/* Personal Emotes & Expressions + Compact AI Bot bar */}
          {!snap.modal && (
            <div className="pointer-events-auto flex flex-col gap-1 mt-0.5 max-w-[calc(100vw-110px)]">
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  data-testid="hud-emote-toggle"
                  onClick={() => {
                    setEmoteOpen((v) => !v);
                    setBotPanelOpen(false);
                  }}
                  className={`px-1.5 py-0.5 text-[10px] font-bold flex items-center gap-1 cursor-pointer leading-tight ${
                    emoteOpen ? 'mc-btn-pe-purple' : 'mc-btn-pe'
                  }`}
                >
                  <Smile className="w-3 h-3 shrink-0" />
                  <span>Hành động</span>
                </button>

                {snap.aiBot && (() => {
                  const botHp = Math.max(0, Math.ceil(snap.aiBot.hp ?? 20));
                  const botMaxHp = Math.max(1, snap.aiBot.maxHp ?? 20);
                  const botHpPct = Math.max(0, Math.min(100, (botHp / botMaxHp) * 100));
                  const hpBarColor =
                    botHpPct > 55 ? '#4ade80' : botHpPct > 28 ? '#facc15' : '#ef4444';
                  return (
                    <button
                      type="button"
                      data-testid="hud-aibot-toggle"
                      onClick={() => {
                        setBotPanelOpen((v) => !v);
                        setEmoteOpen(false);
                      }}
                      title={`Mở bảng điều khiển & trò chuyện với ${snap.aiBot.name} (HP ${botHp}/${botMaxHp})`}
                      className={`px-1.5 py-0.5 text-[10px] font-bold flex items-center gap-1.5 cursor-pointer leading-tight ${
                        botPanelOpen ? 'mc-btn-pe-green' : 'mc-btn-pe'
                      }`}
                    >
                      <Sparkles className="w-2.5 h-2.5 text-[#f9a8d4] shrink-0" />
                      <span className="max-w-[56px] truncate">{snap.aiBot.name}</span>
                      <span
                        data-testid="hud-aibot-mini-hp"
                        className="flex items-center gap-1 shrink-0"
                      >
                        <span className="w-9 h-1.5 bg-[#12100e] border border-[#4a4237] overflow-hidden inline-block">
                          <span
                            className="block h-full transition-all duration-300"
                            style={{
                              width: `${botHpPct}%`,
                              backgroundColor: hpBarColor,
                            }}
                          />
                        </span>
                        <span className="text-[9px] text-[#bbf7d0] tabular-nums">{botHp}</span>
                      </span>
                      {snap.aiBot.isDizzy ? (
                        <span aria-hidden="true">🥵</span>
                      ) : snap.aiBot.isShivering ? (
                        <span aria-hidden="true">🥶</span>
                      ) : snap.aiBot.isCrying ? (
                        <span aria-hidden="true">😢</span>
                      ) : snap.aiBot.isSulking ? (
                        <span aria-hidden="true">😤</span>
                      ) : (
                        <span className="text-[#fda4af] tabular-nums">♥{snap.aiBot.affection}</span>
                      )}
                    </button>
                  );
                })()}
              </div>

              {botPanelOpen && snap.aiBot && (
                <div
                  data-testid="hud-aibot-panel"
                  className="mc-panel-dark w-[228px] sm:w-[258px] max-h-[42vh] overflow-y-auto p-1.5 flex flex-col gap-1 text-white z-30"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-[#ffe27a] flex flex-wrap items-center gap-1 truncate">
                        <span>{snap.aiBot.affectionEmoji}</span>
                        <span className="truncate">{snap.aiBot.name}</span>
                        {snap.aiBot.isDizzy && (
                          <span className="px-1 bg-[#7c2d12] text-[#fed7aa] text-[9px] rounded-xs">🥵 Chóng mặt</span>
                        )}
                        {snap.aiBot.isShivering && (
                          <span className="px-1 bg-[#0c4a6e] text-[#bae6fd] text-[9px] rounded-xs">🥶 Lạnh</span>
                        )}
                        {snap.aiBot.isCrying && (
                          <span className="px-1 bg-[#1e3a8a] text-[#bfdbfe] text-[9px] rounded-xs">😢 Khóc</span>
                        )}
                        {snap.aiBot.isSulking && (
                          <span data-testid="hud-aibot-sulking" className="px-1 bg-[#7f1d1d] text-[#fecaca] text-[9px] rounded-xs">😤 Giận dỗi</span>
                        )}
                      </div>
                      <div className="text-[9.5px] text-[#a7f3d0] truncate">
                        {snap.aiBot.activityLabel}{snap.aiBot.isSprinting ? ' · Chạy nhanh' : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBotPanelOpen(false)}
                      className="p-0.5 text-[#d4d4d4] hover:text-white cursor-pointer shrink-0"
                      aria-label="Đóng bảng Bot AI"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Compact HP + Affection + Hunger & Thirst micro-bars */}
                  <div className="flex flex-col gap-1">
                    {(() => {
                      const botHp = Math.max(0, Math.ceil(snap.aiBot.hp ?? 20));
                      const botMaxHp = Math.max(1, snap.aiBot.maxHp ?? 20);
                      const botHpPct = Math.max(0, Math.min(100, (botHp / botMaxHp) * 100));
                      const hpGradient =
                        botHpPct > 55
                          ? 'linear-gradient(90deg, #16a34a 0%, #4ade80 100%)'
                          : botHpPct > 28
                            ? 'linear-gradient(90deg, #d97706 0%, #facc15 100%)'
                            : 'linear-gradient(90deg, #b91c1c 0%, #f87171 100%)';
                      return (
                        <div className="flex items-center gap-1.5 text-[9.5px] font-bold" data-testid="hud-aibot-hp">
                          <span className="text-[#86efac] flex items-center gap-0.5 shrink-0">
                            ❤️ HP
                          </span>
                          <div className="flex-1 h-2 bg-[#12100e] border border-[#4a4237] overflow-hidden">
                            <div
                              className="h-full transition-all duration-300"
                              style={{
                                width: `${botHpPct}%`,
                                background: hpGradient,
                              }}
                            />
                          </div>
                          <span className="text-[#dcfce7] tabular-nums shrink-0">
                            {botHp}/{botMaxHp}
                          </span>
                        </div>
                      );
                    })()}

                    <div className="flex items-center gap-1.5 text-[9.5px] font-bold" data-testid="hud-aibot-affection">
                      <span className="text-[#fda4af] flex items-center gap-0.5 shrink-0">
                        <Heart className="w-2.5 h-2.5 fill-[#fb7185] text-[#fb7185]" />
                        {snap.aiBot.affectionTier}
                      </span>
                      <div className="flex-1 h-1.5 bg-[#12100e] border border-[#4a4237] overflow-hidden">
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${Math.max(4, Math.min(100, snap.aiBot.affection))}%`,
                            background: 'linear-gradient(90deg, #fb7185 0%, #f472b6 55%, #fbbf24 100%)',
                          }}
                        />
                      </div>
                      <span className="text-[#fef08a] tabular-nums shrink-0">{snap.aiBot.affection}%</span>
                    </div>

                    <div className="grid grid-cols-2 gap-1" data-testid="hud-aibot-needs">
                      <div className="flex items-center gap-1 text-[9px] font-bold">
                        <span className="text-[#fcd34d] shrink-0">🍖{snap.aiBot.hunger ?? 20}</span>
                        <div className="flex-1 h-1.5 bg-[#12100e] border border-[#4a4237] overflow-hidden">
                          <div
                            className="h-full transition-all duration-300"
                            style={{
                              width: `${Math.max(4, Math.min(100, ((snap.aiBot.hunger ?? 20) / 20) * 100))}%`,
                              background: 'linear-gradient(90deg, #ea580c 0%, #f59e0b 100%)',
                            }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-[9px] font-bold">
                        <span className="text-[#7dd3fc] shrink-0">💧{snap.aiBot.thirst ?? 20}</span>
                        <div className="flex-1 h-1.5 bg-[#12100e] border border-[#4a4237] overflow-hidden">
                          <div
                            className="h-full transition-all duration-300"
                            style={{
                              width: `${Math.max(4, Math.min(100, ((snap.aiBot.thirst ?? 20) / 20) * 100))}%`,
                              background: 'linear-gradient(90deg, #0284c7 0%, #38bdf8 100%)',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {(snap.aiBot.headInWater ||
                      snap.aiBot.isDiving ||
                      (snap.aiBot.oxygen ?? snap.aiBot.maxOxygen ?? 10) < (snap.aiBot.maxOxygen ?? 10)) && (
                      <div className="flex items-center gap-1.5 text-[9px] font-bold" data-testid="hud-aibot-oxygen">
                        <span className="text-[#7dd3fc] shrink-0">
                          🫧 {Math.max(0, Math.round(snap.aiBot.oxygen ?? 10))}/{Math.round(snap.aiBot.maxOxygen ?? 10)}
                        </span>
                        <div className="flex-1 h-1.5 bg-[#12100e] border border-[#4a4237] overflow-hidden">
                          <div
                            className="h-full transition-all duration-300"
                            style={{
                              width: `${Math.max(0, Math.min(100, ((snap.aiBot.oxygen ?? 10) / Math.max(1, snap.aiBot.maxOxygen ?? 10)) * 100))}%`,
                              background: 'linear-gradient(90deg, #0284c7 0%, #67e8f9 100%)',
                            }}
                          />
                        </div>
                        {snap.aiBot.isDiving && <span className="text-[#bae6fd] shrink-0">Đang lặn</span>}
                      </div>
                    )}

                    {(() => {
                      const tState = snap.aiBot.temperatureState ?? 'comfortable';
                      const tVal = snap.aiBot.temperatureValue ?? 50;
                      const tPosPct = Math.max(4, Math.min(96, tVal));
                      const tText = tState === 'hot' ? 'Nóng' : tState === 'cold' ? 'Lạnh' : 'Ổn định';
                      const tTextCls =
                        tState === 'hot'
                          ? 'text-[#fb923c]'
                          : tState === 'cold'
                            ? 'text-[#7dd3fc]'
                            : 'text-[#86efac]';
                      return (
                        <div className="flex flex-col gap-0.5" data-testid="hud-aibot-temp">
                          <div className="flex items-center gap-1.5 text-[9px] font-bold">
                            <span className="text-[#cbd5e1] shrink-0">🌡️</span>
                            <div
                              className="relative flex-1 h-1.5 border border-[#4a4237]"
                              style={{
                                background:
                                  'linear-gradient(90deg, #38bdf8 0%, #6ee7b7 50%, #f97316 100%)',
                              }}
                            >
                              <div
                                className="absolute top-0 bottom-0 w-1 bg-white shadow"
                                style={{ left: `calc(${tPosPct}% - 2px)` }}
                              />
                            </div>
                            <span className={`${tTextCls} shrink-0`}>{tText}</span>
                          </div>
                          {(snap.aiBot.wearingWarmCoat ||
                            snap.aiBot.wearingRaincoat ||
                            snap.aiBot.wearingCoolingCoat) && (
                            <div className="flex flex-wrap gap-1 text-[8.5px] font-bold">
                              {snap.aiBot.wearingWarmCoat && (
                                <span className="px-1 bg-[#431407] border border-[#fdba74]/40 text-[#fed7aa]">
                                  🧥 Áo ấm
                                </span>
                              )}
                              {snap.aiBot.wearingRaincoat && (
                                <span className="px-1 bg-[#082f49] border border-[#7dd3fc]/40 text-[#bae6fd]">
                                  ☔ Áo mưa
                                </span>
                              )}
                              {snap.aiBot.wearingCoolingCoat && (
                                <span className="px-1 bg-[#064e3b] border border-[#6ee7b7]/40 text-[#a7f3d0]">
                                  ❄️ Áo tản nhiệt
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Compact single-row stats */}
                  <div
                    className="grid grid-cols-5 gap-0.5 text-[9px] text-center"
                    title={
                      snap.aiBot.inventorySummary && snap.aiBot.inventorySummary.length > 0
                        ? `Túi đồ: ${snap.aiBot.inventorySummary.map((s) => `${ITEM_DEFS[s.id]?.name ?? s.id} x${s.count}`).join(', ')}`
                        : 'Túi đồ trống'
                    }
                  >
                    <div className="bg-[#23201d] border border-[#443d35] py-0.5">
                      <span className="text-[#d6c2a0]">Gỗ</span> <strong>{snap.aiBot.woodCollected}</strong>
                    </div>
                    <div className="bg-[#23201d] border border-[#443d35] py-0.5">
                      <span className="text-[#cbd5e1]">Đá</span> <strong>{snap.aiBot.stoneCollected ?? 0}</strong>
                    </div>
                    <div className="bg-[#23201d] border border-[#443d35] py-0.5">
                      <span className="text-[#93c5fd]">Cá</span> <strong>{snap.aiBot.fishCaught}</strong>
                    </div>
                    <div className="bg-[#23201d] border border-[#443d35] py-0.5">
                      <span className="text-[#fdba74]">Nấu</span> <strong>{snap.aiBot.cookedFood ?? 0}</strong>
                    </div>
                    <div className="bg-[#23201d] border border-[#443d35] py-0.5">
                      <span className="text-[#fde68a]">Nhà</span> <strong>{snap.aiBot.houseProgressPct}%</strong>
                    </div>
                  </div>

                  {/* Compact 4-col request commands */}
                  <div className="grid grid-cols-4 gap-0.5">
                    {AI_BOT_COMMAND_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`hud-aibot-cmd-${opt.id}`}
                        onClick={() => onAiBotCommand?.(opt.id)}
                        className={`px-1 py-0.5 text-[9px] font-bold flex items-center justify-center gap-0.5 cursor-pointer truncate ${
                          snap.aiBot?.command === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
                        }`}
                      >
                        <span>{opt.emoji}</span>
                        <span className="truncate">{opt.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Interaction & Gift actions */}
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      data-testid="hud-aibot-interact"
                      onClick={() => onAiBotInteract?.()}
                      className="mc-btn-pe-purple py-0.5 text-[9.5px] font-bold flex items-center justify-center gap-0.5 cursor-pointer"
                    >
                      <Heart className="w-2.5 h-2.5" />
                      <span>Tương tác</span>
                    </button>
                    <button
                      type="button"
                      data-testid="hud-aibot-gift-flower"
                      onClick={() => onAiBotGiftFlower?.()}
                      className="mc-btn-pe py-0.5 text-[9.5px] font-bold text-[#fbcfe8] flex items-center justify-center gap-0.5 cursor-pointer"
                    >
                      <Flower2 className="w-2.5 h-2.5 text-[#f472b6]" />
                      <span>Tặng hoa</span>
                    </button>
                    <button
                      type="button"
                      data-testid="hud-aibot-gift"
                      onClick={() => onAiBotGift?.()}
                      className="mc-btn-pe-green py-0.5 text-[9.5px] font-bold flex items-center justify-center gap-0.5 cursor-pointer"
                    >
                      <Gift className="w-2.5 h-2.5" />
                      <span>Tặng đồ</span>
                    </button>
                  </div>

                  {/* Compact Bot AI Armor & Coat Equip Bar */}
                  <div className="bg-[#1b1815] border border-[#4a4237] p-1 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between text-[9px] font-bold text-[#fde68a]">
                      <span>Trang bị của {snap.aiBot.name}</span>
                      <span className="text-[#93c5fd] tabular-nums">🛡️ {snap.aiBot.defense ?? 0}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {([
                        { slot: 'helmet', label: 'Mũ' },
                        { slot: 'chestplate', label: 'Áo' },
                        { slot: 'leggings', label: 'Quần' },
                        { slot: 'boots', label: 'Giày' },
                      ] as const).map(({ slot, label }) => {
                        const eq = snap.aiBot?.armor?.[slot] ?? null;
                        return (
                          <button
                            key={slot}
                            type="button"
                            data-testid={`hud-aibot-armor-${slot}`}
                            onClick={() => {
                              if (eq) onAiBotUnequipArmor?.(slot);
                              else onAiBotEquipArmor?.(slot);
                            }}
                            title={
                              eq
                                ? `Tháo ${ITEM_DEFS[eq.id]?.name ?? eq.id} khỏi ${snap.aiBot?.name}`
                                : `Mặc ${label} từ túi đồ cho ${snap.aiBot?.name}`
                            }
                            className={`h-8 flex flex-col items-center justify-center text-[8.5px] font-bold border cursor-pointer transition-colors ${
                              eq
                                ? 'bg-[#35302a] border-[#fbbf24] text-[#fef08a] hover:bg-[#473f36]'
                                : 'bg-[#26221e] border-[#52493f] text-[#a8a29e] hover:bg-[#332e29] hover:text-white'
                            }`}
                          >
                            {eq ? <ItemIcon itemId={eq.id} size={20} /> : <span>{label}</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Compact Built-in AI Companion Chat History + Quick Replies + Free Input */}
                  <div className="border-t border-[#4b4338] pt-1 flex flex-col gap-1">
                    <div
                      ref={botChatLogRef}
                      data-testid="hud-aibot-chat-log"
                      className="max-h-[58px] overflow-y-auto flex flex-col gap-0.5 bg-[#141114] border border-[#4a4237] p-1"
                    >
                      {(snap.aiBot.chatHistory ?? []).slice(-6).map((msg) => (
                        <div
                          key={msg.id}
                          className={`text-[9.5px] leading-snug px-1 py-0.5 max-w-[94%] break-words ${
                            msg.sender === 'player'
                              ? 'self-end bg-[#1e4a5f] text-[#e0f2fe] border border-[#38bdf8]/40'
                              : 'self-start bg-[#3a2234] text-[#ffe4f1] border border-[#f472b6]/40'
                          }`}
                        >
                          {msg.text}
                        </div>
                      ))}
                    </div>

                    {/* Free text chat input */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmed = botChatInput.trim();
                        if (!trimmed) return;
                        onAiBotChat?.(trimmed);
                        setBotChatInput('');
                        window.setTimeout(() => {
                          if (botChatLogRef.current) {
                            botChatLogRef.current.scrollTop = botChatLogRef.current.scrollHeight;
                          }
                        }, 30);
                      }}
                      className="flex items-center gap-1"
                    >
                      <input
                        type="text"
                        data-testid="hud-aibot-chat-input"
                        value={botChatInput}
                        onChange={(e) => setBotChatInput(e.target.value)}
                        onKeyDown={(e) => e.stopPropagation()}
                        placeholder={`Nhắn ${snap.aiBot.name}...`}
                        className="flex-1 min-w-0 px-1.5 py-0.5 text-[10px] bg-[#1e1b1f] text-white border border-[#5d5347] outline-none placeholder:text-[#9c9284]"
                      />
                      <button
                        type="submit"
                        data-testid="hud-aibot-chat-send"
                        className="mc-btn-pe-green px-1.5 py-0.5 text-[10px] font-bold cursor-pointer shrink-0"
                      >
                        Gửi
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {emoteOpen && (
                <div
                  data-testid="hud-emote-panel"
                  className="mc-panel-dark w-[274px] sm:w-[328px] p-2 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        data-testid="emote-tab-actions"
                        onClick={() => setEmoteTab('actions')}
                        className={`px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                          emoteTab === 'actions' ? 'mc-btn-pe-purple' : 'mc-btn-pe'
                        }`}
                      >
                        Hành động
                      </button>
                      <button
                        type="button"
                        data-testid="emote-tab-expressions"
                        onClick={() => setEmoteTab('expressions')}
                        className={`px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                          emoteTab === 'expressions' ? 'mc-btn-pe-purple' : 'mc-btn-pe'
                        }`}
                      >
                        Biểu cảm
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEmoteOpen(false)}
                      aria-label="Đóng hành động"
                      className="text-[#cfcfcf] hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {emoteTab === 'actions' ? (
                    <div className="grid grid-cols-2 gap-1 max-h-56 overflow-y-auto pr-0.5">
                      {CHARACTER_EMOTES.map((em) => {
                        const active = snap.activeEmote === em.id;
                        return (
                          <button
                            key={em.id}
                            type="button"
                            data-testid={`emote-${em.id}`}
                            onClick={() => {
                              onTriggerEmote?.(em.id);
                              setEmoteOpen(false);
                            }}
                            className={`px-2 py-1 text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer border transition-colors ${
                              active
                                ? 'bg-[#7c3aed]/70 border-[#e9d5ff] text-white'
                                : 'bg-[#1c1915]/90 border-[#574e42] text-[#f5efe6] hover:border-[#fde047]'
                            }`}
                          >
                            <span className="text-[12px] leading-none">{em.symbol}</span>
                            <span className="truncate">{em.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1 max-h-44 overflow-y-auto pr-0.5">
                      {CHARACTER_EXPRESSIONS.map((ex) => {
                        const active = (snap.expression ?? snap.appearance?.expression ?? 'normal') === ex.id;
                        return (
                          <button
                            key={ex.id}
                            type="button"
                            data-testid={`expr-${ex.id}`}
                            onClick={() => onSetExpression?.(ex.id)}
                            className={`px-2 py-1 text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer border transition-colors ${
                              active
                                ? 'bg-[#db2777]/70 border-[#fbcfe8] text-white'
                                : 'bg-[#1c1915]/90 border-[#574e42] text-[#f5efe6] hover:border-[#f9a8d4]'
                            }`}
                          >
                            <span className="font-mono text-[10px] leading-none text-[#fde68a] min-w-[26px] text-center">
                              {ex.symbol}
                            </span>
                            <span className="truncate">{ex.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Achievement Unlocked Toast Banner */}
        {snap.achievementBanner && (
          <div
            data-testid="achievement-banner"
            role="status"
            aria-live="polite"
            className="fixed top-3 left-1/2 -translate-x-1/2 z-40 pointer-events-none px-3.5 py-2 bg-[#1c1813]/95 border-2 border-[#facc15] shadow-[0_6px_22px_rgba(0,0,0,0.65)] flex items-center gap-2.5 max-w-[90vw]"
          >
            <span className="text-xl leading-none shrink-0" aria-hidden="true">
              {snap.achievementBanner.icon}
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#fde047] leading-tight">
                Thành tựu mở khóa!
              </div>
              <div className="text-xs sm:text-sm font-display font-bold text-white leading-tight truncate">
                {snap.achievementBanner.title}
              </div>
              <div className="text-[10px] text-[#e5dec9] leading-tight truncate">
                {snap.achievementBanner.description}
              </div>
            </div>
          </div>
        )}

        {/* Compact utility buttons + live Minimap */}
        <div className={`flex flex-col gap-1.5 ${topRowReverse ? 'items-start' : 'items-end'}`}>
          <div className="flex items-center gap-1 pointer-events-auto">
            {onOpenAchievements && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-achievements-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenAchievements();
                }}
                aria-label="Thành tựu"
                title={`Thành tựu (${snap.unlockedAchievements?.length ?? 0}/15)`}
                className="mc-btn w-9 h-9 sm:w-10 sm:h-10 landscape-compact-util flex items-center justify-center cursor-pointer relative"
              >
                <Trophy className="w-4 h-4 text-[#facc15]" />
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMaps();
              }}
              aria-label="Lưu và quản lý map"
              title="Lưu & Quản lý map"
              className="mc-btn w-9 h-9 sm:w-10 sm:h-10 landscape-compact-util flex items-center justify-center cursor-pointer"
            >
              <Save className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              aria-label="Tạm dừng (Esc)"
              title="Tạm dừng (Esc)"
              className="mc-btn w-9 h-9 sm:w-10 sm:h-10 landscape-compact-util flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Live 2D Terrain Minimap */}
          <div className={`hidden sm:flex flex-col gap-0.5 ${topRowReverse ? 'items-start' : 'items-end'}`}>
            <canvas
              ref={miniRef}
              width={136}
              height={74}
              className="mc-panel-dark pixelated w-[136px] h-[74px] landscape-compact-mini"
              aria-label="Bản đồ nhỏ"
            />
            <span className="text-[10px] sm:text-[11px] font-medium text-[#f2eadc] hud-text-shadow tabular-nums">
              X:{snap.playerTileX} · Làng:{snap.villageTileX}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom area: Toast, Interact prompt, Progress bars, Hotbar & customizable touch controls */}
      <div className="flex flex-col items-center gap-2">
        {snap.toast && (
          <div className="px-3.5 py-1.5 mc-panel-dark text-xs sm:text-sm font-medium text-[#fff4c2] text-center max-w-md">
            {snap.toast}
          </div>
        )}

        {snap.interactHint && !snap.modal && (
          <div className="pointer-events-none text-xs sm:text-sm font-semibold text-[#ffe88a] hud-text-shadow text-center">
            {snap.interactHint}
          </div>
        )}

        {snap.eatProgress > 0 && !snap.modal && (
          <div
            className="px-3 py-1 mc-panel-dark flex items-center gap-2"
            role="progressbar"
            aria-label="Đang ăn thực phẩm"
            aria-valuenow={Math.round(snap.eatProgress * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span className="text-[11px] font-bold text-[#ffe680] whitespace-nowrap">Đang ăn...</span>
            <div className="w-24 h-2.5 bg-[#2a231d] border border-[#6e5d48] overflow-hidden">
              <div
                className="h-full bg-[#7be06b]"
                style={{ width: `${Math.min(100, Math.round(snap.eatProgress * 100))}%` }}
              />
            </div>
          </div>
        )}

        {snap.drinkProgress > 0 && snap.eatProgress <= 0 && !snap.modal && (
          <div
            className="px-3 py-1 mc-panel-dark flex items-center gap-2"
            role="progressbar"
            aria-label="Đang uống nước"
            aria-valuenow={Math.round(Math.min(1, snap.drinkProgress) * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span className="text-[11px] font-bold text-[#8be6ff] whitespace-nowrap">Đang uống nước...</span>
            <div className="w-24 h-2.5 bg-[#1b242c] border border-[#447594] overflow-hidden">
              <div
                className="h-full bg-[#3ec4ff]"
                style={{ width: `${Math.min(100, Math.round(Math.min(1, snap.drinkProgress) * 100))}%` }}
              />
            </div>
          </div>
        )}

        {/* Interactive Fishing Mini-Game Bar (smooth, forgiving, easy to read!) */}
        {snap.fishing?.phase === 'bite' && !snap.modal && (() => {
          const inZone =
            snap.fishing.barPos >= snap.fishing.zoneStart - 0.02 &&
            snap.fishing.barPos <= snap.fishing.zoneEnd + 0.02;
          return (
            <div
              data-testid="fishing-minigame"
              className={`mc-panel-dark p-2.5 w-full max-w-xs flex flex-col gap-1.5 pointer-events-auto transition-shadow duration-150 ${
                inZone ? 'ring-2 ring-[#6ee7b7]/80 shadow-[0_0_16px_rgba(52,211,153,0.45)]' : ''
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className={inZone ? 'text-[#86efac]' : 'text-[#ffe88a]'}>
                  {inZone ? 'Đang kéo trúng! Tiếp tục giữ' : 'Cá cắn câu! Giữ để kéo'}
                </span>
                <span className="tabular-nums text-[#ecfeff]">{Math.round(snap.fishing.progress)}%</span>
              </div>
              <div className="relative h-6 w-full bg-[#0e2233] border-2 border-[#3b6a8a] overflow-hidden rounded-sm">
                <div
                  className={`absolute inset-y-0 border-x-2 transition-[left,width,background-color] duration-75 ease-linear ${
                    inZone
                      ? 'bg-[#34d399]/80 border-[#d1fae5]'
                      : 'bg-[#2dd4bf]/55 border-[#99f6e4]'
                  }`}
                  style={{
                    left: `${(snap.fishing.zoneStart * 100).toFixed(2)}%`,
                    width: `${((snap.fishing.zoneEnd - snap.fishing.zoneStart) * 100).toFixed(2)}%`,
                  }}
                />
                <div
                  className="absolute top-0.5 bottom-0.5 w-3 -ml-1.5 bg-[#ffe066] border border-[#78350f] rounded-[2px] shadow-[0_0_8px_rgba(255,224,102,0.85)] transition-[left] duration-75 ease-linear"
                  style={{ left: `${(snap.fishing.barPos * 100).toFixed(2)}%` }}
                />
              </div>
              <div className="h-2.5 w-full bg-[#24201c] border border-[#5c5347] overflow-hidden rounded-sm">
                <div
                  className={`h-full transition-[width,background-color] duration-100 ease-linear ${
                    inZone ? 'bg-[#34d399]' : 'bg-[#fbbf24]'
                  }`}
                  style={{ width: `${Math.min(100, Math.round(snap.fishing.progress))}%` }}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="fishing-reel-btn"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onFishingReel?.(true);
                  }}
                  onPointerUp={() => onFishingReel?.(false)}
                  onPointerCancel={() => onFishingReel?.(false)}
                  onPointerLeave={() => onFishingReel?.(false)}
                  className="mc-btn-green flex-1 py-1.5 text-xs font-bold cursor-pointer touch-none select-none"
                >
                  Kéo cần (Giữ / Space)
                </button>
                <button
                  type="button"
                  onClick={() => onFishingCancel?.()}
                  className="mc-btn px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                >
                  Huỷ
                </button>
              </div>
            </div>
          );
        })()}

        {/* Fishing bait attach button when holding fishing rod */}
        {activeItem?.id === 'fishing_rod' && !snap.fishing && !snap.modal && (
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              data-testid="fishing-bait-btn"
              onClick={() => onAttachBait?.()}
              className={`px-3 py-1.5 text-xs font-display font-bold cursor-pointer ${
                snap.rodBaited ? 'mc-btn-green' : 'mc-btn-amber'
              }`}
            >
              {snap.rodBaited ? 'Cần đã gắn mồi (Chạm nước để quăng)' : 'Gắn mồi vào cần câu'}
            </button>
          </div>
        )}
        {snap.fishing && (snap.fishing.phase === 'casting' || snap.fishing.phase === 'waiting') && !snap.modal && (
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <span className="px-2.5 py-1 mc-panel-dark text-[11px] font-bold text-[#bae6fd]">
              {snap.fishing.phase === 'casting' ? 'Đang quăng cần...' : 'Đang chờ cá bơi lại cắn câu...'}
            </span>
            <button
              type="button"
              onClick={() => onFishingCancel?.()}
              className="mc-btn px-2.5 py-1 text-xs font-bold cursor-pointer"
            >
              Thu cần
            </button>
          </div>
        )}

        {/* Kite flight controls when holding a kite */}
        {activeItem?.id === 'kite' && !snap.modal && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 pointer-events-auto" data-testid="kite-controls">
            {snap.kiteFlying ? (
              <>
                <span className="px-2 py-1 mc-panel-dark text-[11px] font-bold text-[#fde68a] tabular-nums">
                  Độ cao: {Math.round((snap.kiteHeight ?? 1) * 100)}%
                </span>
                <button
                  type="button"
                  data-testid="kite-up-btn"
                  onClick={() => onKiteHeightDelta?.(0.2)}
                  className="mc-btn px-2 py-1 text-xs font-bold cursor-pointer"
                >
                  ▲ Cao hơn
                </button>
                <button
                  type="button"
                  data-testid="kite-down-btn"
                  onClick={() => onKiteHeightDelta?.(-0.2)}
                  className="mc-btn px-2 py-1 text-xs font-bold cursor-pointer"
                >
                  ▼ Thấp hơn
                </button>
                <button
                  type="button"
                  data-testid="kite-tie-btn"
                  onClick={() => onKiteTieHere?.()}
                  className="mc-btn-amber px-2.5 py-1 text-xs font-bold cursor-pointer"
                >
                  Cột dây
                </button>
                <button
                  type="button"
                  data-testid="kite-stop-btn"
                  onClick={() => onKiteStop?.()}
                  className="mc-btn px-2.5 py-1 text-xs font-bold cursor-pointer"
                >
                  Thu diều
                </button>
              </>
            ) : (
              <button
                type="button"
                data-testid="kite-start-btn"
                onClick={() => onKiteStart?.()}
                className="mc-btn-green px-3 py-1.5 text-xs font-display font-bold cursor-pointer"
              >
                Thả diều
              </button>
            )}
          </div>
        )}

        {/* Phone + Headphones music control bar when holding phone */}
        {activeItem?.id === 'phone' && !snap.modal && (() => {
          const hpTracks =
            snap.musicBoxTracks && snap.musicBoxTracks.length > 0
              ? snap.musicBoxTracks
              : MUSIC_BOX_TRACKS;
          const hpIdx = snap.headphoneTrackIndex ?? snap.headphoneState?.trackIndex ?? 0;
          const hpTitle = hpTracks[hpIdx]?.title ?? 'Nhạc tai nghe';
          return (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pointer-events-auto" data-testid="phone-headphone-controls">
              {snap.headphoneConnected ? (
                <>
                  <span className="px-2.5 py-1 mc-panel-dark text-[11px] font-bold text-[#7dd3fc]">
                    {snap.headphonePlaying
                      ? `🎧 Tai nghe: ${hpTitle}`
                      : `🎧 Đã kết nối · ${hpTitle}`}
                  </span>
                  <button
                    type="button"
                    data-testid="headphone-toggle-btn"
                    onClick={() => onHeadphoneToggle?.()}
                    className={`${snap.headphonePlaying ? 'mc-btn-amber' : 'mc-btn-green'} px-2.5 py-1 text-xs font-bold cursor-pointer`}
                  >
                    {snap.headphonePlaying ? 'Tắt' : 'Phát'}
                  </button>
                  <button
                    type="button"
                    data-testid="headphone-next-btn"
                    onClick={() => onHeadphoneNext?.()}
                    className="mc-btn px-2.5 py-1 text-xs font-bold cursor-pointer"
                  >
                    Đổi bài
                  </button>
                </>
              ) : (
                <span className="px-2.5 py-1 mc-panel-dark text-[11px] font-bold text-[#fde68a]">
                  Đeo Tai nghe lên đầu để kết nối với Điện thoại
                </span>
              )}
            </div>
          );
        })()}

        {/* Water Bucket quick pour into Electric Kettle */}
        {activeItem?.id === 'water_bucket' &&
          !snap.modal &&
          (snap.kettleWaterState ?? 'empty') === 'empty' &&
          snap.inventory.some((s) => s?.id === 'electric_kettle') && (
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                data-testid="pour-water-bucket-btn"
                onClick={() => onPourWaterBucket?.()}
                className="mc-btn-pe px-3 py-1.5 text-xs font-display font-bold cursor-pointer"
              >
                Đổ nước vào Ấm siêu tốc
              </button>
            </div>
          )}

        {/* Electric Kettle quick action bar when holding electric_kettle */}
        {activeItem?.id === 'electric_kettle' && !snap.modal && (() => {
          const boiling = (snap.kettleBoilProgress ?? 0) > 0;
          const kState = snap.kettleWaterState ?? 'empty';
          const hasWaterBucket = snap.inventory.some((s) => s?.id === 'water_bucket');
          const btnLabel = boiling
            ? `Đang đun sôi (${Math.min(99, Math.round((snap.kettleBoilProgress ?? 0) * 100))}%)...`
            : kState === 'empty'
              ? snap.nearWater
                ? 'Múc nước vào Ấm siêu tốc'
                : hasWaterBucket
                  ? 'Đổ nước từ Xô vào Ấm'
                  : 'Lại gần nước để múc vào Ấm'
              : kState === 'raw'
                ? 'Bật Ấm đun sôi nước'
                : snap.hasWaterCup
                  ? 'Rót nước sôi vào Ly đựng nước'
                  : 'Cần Ly đựng nước để rót ra';
          return (
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                data-testid="kettle-action-btn"
                onClick={() => onUseKettle?.()}
                className={`px-3 py-1.5 text-xs font-display font-bold cursor-pointer ${
                  kState === 'boiled'
                    ? 'mc-btn-green'
                    : boiling || kState === 'raw'
                      ? 'mc-btn-amber'
                      : 'mc-btn-pe'
                }`}
              >
                {btnLabel}
              </button>
            </div>
          );
        })()}

        {/* Magic Hammer Favorite House Preset Selector */}
        {activeItem?.id === 'magic_hammer' && !snap.modal && (
          <div
            data-testid="magic-hammer-house-bar"
            className="mc-panel-dark px-2 py-1.5 flex flex-col items-center gap-1 pointer-events-auto max-w-[96vw]"
          >
            <div className="text-[10px] sm:text-[11px] font-display font-bold text-[#fde68a]">
              Chọn công trình ({HOUSE_PRESETS.length} mẫu · kèm Hộp nhạc, Tai nghe &amp; Điện thoại)
            </div>
            <div className="flex items-center gap-1 overflow-x-auto max-w-[92vw] pb-0.5 justify-start sm:justify-center">
              {HOUSE_PRESETS.map((preset) => {
                const selected = (snap.selectedHousePreset ?? 'cozy_cottage') === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`house-preset-${preset.id}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectHousePreset?.(preset.id);
                    }}
                    title={preset.subtitle}
                    className={`px-2 py-1 shrink-0 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-display font-bold border-2 cursor-pointer transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-[#2c4f38] border-[#facc15] text-[#fef08a]'
                        : 'bg-[#211d18] border-[#595046] text-[#f5efe2] hover:border-[#b3a189]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 shrink-0 border border-black/50"
                      style={{
                        backgroundColor: preset.swatchPrimary,
                        boxShadow: `inset -3px 0 0 ${preset.swatchAccent}`,
                      }}
                    />
                    <span>{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeName && !snap.modal && (
          <div className="text-[11px] sm:text-xs font-display font-bold text-[#fff8e0] hud-text-shadow">
            {activeName}
          </div>
        )}

        {/* Minecraft-style Vitals directly above Hotbar */}
        {snap.mode === 'survival' && (
          <div className="w-full max-w-[392px] sm:max-w-[464px] px-1 flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2">
              {/* Hearts (left) */}
              <div className="flex items-center gap-px" aria-label={`Máu ${snap.hp}/${snap.maxHp}`}>
                {Array.from({ length: hearts }).map((_, i) => {
                  const full = snap.hp >= (i + 1) * 2;
                  const half = !full && snap.hp === i * 2 + 1;
                  return (
                    <svg key={i} viewBox="0 0 12 12" className="w-3.5 h-3.5 sm:w-4 sm:h-4 drop-shadow-[1px_1px_0_#1a1410]" aria-hidden="true">
                      <path d="M2 2h3v1h2V2h3v1h1v4h-1v1H9v1H8v1H7v1H5v-1H4V9H3V8H2V7H1V3h1V2z" fill="#1b1411" />
                      <path d="M2 3h3v1h2V3h3v4H9v1H8v1H7v1H5V9H4V8H3V7H2V3z" fill={full ? '#d92727' : half ? '#822222' : '#3a3430'} />
                      {half && <path d="M2 3h3v1h1v5H5V8H4V7H3V6H2V3z" fill="#d92727" />}
                      {(full || half) && <rect x="3" y="4" width="2" height="1" fill="#ff9494" />}
                    </svg>
                  );
                })}
              </div>
              {/* Hunger (right) */}
              <div className="flex items-center gap-px" aria-label={`Đói ${snap.hunger}/${snap.maxHunger}`}>
                {Array.from({ length: drumsticks }).map((_, i) => {
                  const full = snap.hunger >= (i + 1) * 2;
                  const half = !full && snap.hunger === i * 2 + 1;
                  return (
                    <svg key={i} viewBox="0 0 12 12" className="w-3.5 h-3.5 sm:w-4 sm:h-4 drop-shadow-[1px_1px_0_#1a1410]" aria-hidden="true">
                      <path d="M4 2h5v4H8v1H6v1H5v1H3v1H2V8h1V7h1V5h0V2z" fill="#1b1411" />
                      <path d="M5 3h3v3H7v1H5V3z" fill={full ? '#c47431' : half ? '#7d4a1f' : '#3a3430'} />
                      <rect x="2" y="8" width="2" height="2" fill={full || half ? '#e8e0cf' : '#524b46'} />
                    </svg>
                  );
                })}
              </div>
            </div>
            {/* Compact Thirst / Armor / Oxygen row */}
            <div className="flex items-center justify-between gap-2 text-[10px] font-display font-bold hud-text-shadow tabular-nums">
              <div className="flex items-center gap-2 text-[#f5efe2]">
                {snap.defense > 0 && <span>Giáp {snap.defense}</span>}
                {snap.isSprinting && <span className="text-[#ffe27a]">Chạy</span>}
                {snap.isSitting && <span className="text-[#ffe082]">Ngồi (Chạm mob để xoa đầu!)</span>}
                {snap.isCrawling && <span className="text-[#ffc9e0]">Nằm (Chạm mob để xoa đầu!)</span>}
                {(snap.coldHypothermiaSec ?? 0) >= 30 && (
                  <span className="text-[#7dd3fc]">Hạ thân nhiệt! (-1 máu/2s)</span>
                )}
              </div>
              <div className="flex items-center gap-1" aria-label={`Khát ${snap.thirst}/${snap.maxThirst}`}>
                {snap.oxygen < snap.maxOxygen && (
                  <span className="text-[#78dcff] mr-1">Oxy {snap.oxygen}</span>
                )}
                {Array.from({ length: droplets }).map((_, i) => {
                  const full = snap.thirst >= (i + 1) * 2;
                  const half = !full && snap.thirst === i * 2 + 1;
                  return (
                    <svg key={i} viewBox="0 0 12 12" className="w-2.5 h-2.5 sm:w-3 sm:h-3 drop-shadow-[1px_1px_0_#11202e]" aria-hidden="true">
                      <path d="M5 1h2v2h1v2h1v4H8v1H4V9H3V5h1V3h1V1z" fill="#121c26" />
                      <path d="M5 2h2v2h1v4H7v1H5V8H4V4h1V2z" fill={full ? '#24a8f0' : half ? '#15628f' : '#323a42'} />
                    </svg>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 9-Slot Hotbar */}
        <div
          className="flex items-center gap-1 p-1 landscape-compact-bar mc-panel-dark pointer-events-auto z-20"
          role="toolbar"
          aria-label="Thanh vật phẩm"
        >
          {snap.inventory.slice(0, 9).map((slot, idx) => {
            const active = idx === snap.selectedSlot;
            return (
              <button
                key={idx}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectSlot(idx);
                }}
                aria-label={`Ô ${idx + 1}: ${slot ? `${ITEM_DEFS[slot.id]?.name ?? slot.id} x${slot.count}` : 'Trống'}`}
                className={`relative w-10 h-10 sm:w-12 sm:h-12 landscape-compact-slot flex items-center justify-center cursor-pointer ${
                  active ? 'mc-slot-active' : 'mc-slot'
                }`}
              >
                <span className="absolute top-0.5 left-1 text-[9px] sm:text-[10px] font-display font-bold text-[#f2ead9]/80 leading-none">
                  {idx + 1}
                </span>
                {slot && (
                  <>
                    <ItemIcon itemId={slot.id} size={24} />
                    {slot.count > 1 && (
                      <span className="absolute bottom-0.5 right-1 text-[10px] sm:text-[11px] font-display font-bold text-white hud-text-shadow tabular-nums leading-none">
                        {slot.count}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>

        {/* Customizable on-screen controls: custom free drag-and-drop coordinates OR side-preset clusters */}
        {usingCustomLayout && customPositions ? (
          <div
            className={`${controlsVisClass} fixed inset-0 z-20 landscape-side-controls pointer-events-none ${btnOpacityClass}`}
            data-testid="touch-controls"
            data-custom-pos="true"
          >
            {(['left', 'right', 'crawl', 'attack', 'inventory', 'jump'] as TouchButtonId[]).map((id) =>
              renderTouchButton(id, {
                position: 'fixed',
                left: `${customPositions[id].x}%`,
                top: `${customPositions[id].y}%`,
                transform: 'translate(-50%, -50%)',
              })
            )}
          </div>
        ) : (
          <div
            className={`${controlsVisClass} ${
              actionsOnLeft ? 'flex-row-reverse' : 'flex-row'
            } ${bottomOffsetClass} items-end justify-between w-full px-1 landscape-side-controls pointer-events-none ${btnOpacityClass}`}
            data-testid="touch-controls"
          >
            <div
              role="group"
              aria-label="Điều khiển di chuyển trái phải"
              className="flex gap-2 p-1.5 rounded-sm pointer-events-none touch-none select-none"
            >
              {renderTouchButton('left')}
              {renderTouchButton('right')}
            </div>
            <div className="flex gap-2 p-1.5 pointer-events-none touch-none select-none">
              {renderTouchButton('crawl')}
              {renderTouchButton('attack')}
              {renderTouchButton('inventory')}
              {renderTouchButton('jump')}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

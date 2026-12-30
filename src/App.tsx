/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { CharacterModal } from './components/CharacterModal';
import { ChestModal } from './components/ChestModal';
import { CreateWorldModal } from './components/CreateWorldModal';
import { FurnaceModal } from './components/FurnaceModal';
import { GameOverModal } from './components/GameOverModal';
import { Hud } from './components/Hud';
import { IntroOverlay } from './components/IntroOverlay';
import { InventoryModal } from './components/InventoryModal';
import { JukeboxModal } from './components/JukeboxModal';
import { MapConfigModal } from './components/MapConfigModal';
import { MapsModal } from './components/MapsModal';
import { PauseModal } from './components/PauseModal';
import { PlayModal } from './components/PlayModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { TradeModal } from './components/TradeModal';
import { WorldLoadingModal } from './components/WorldLoadingModal';
import { DEFAULT_WORLD_GEN_CONFIG } from './game/worldGen';
import { audio } from './game/audio';
import { GameEngine } from './game/engine';
import {
  applyOrientationMode,
  enterImmersive,
  isAndroidOrTouchClient,
} from './game/immersive';
import {
  WardrobeState,
  buyWardrobeAccessory,
  buyWardrobeOutfit,
  loadWardrobe,
  saveWardrobe,
} from './game/wardrobeStore';
import { AiBotCommand, AiBotConfig, GameMode, HudSnapshot, MapSaveMeta, Season, WorldGenConfig } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snap, setSnap] = useState<HudSnapshot | null>(null);
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return true;
    return new URLSearchParams(window.location.search).get('autostart') !== '1';
  });
  const [showPlayMenu, setShowPlayMenu] = useState(false);
  const [showCreateWorld, setShowCreateWorld] = useState(false);
  const [showMapConfig, setShowMapConfig] = useState(false);
  const [editingMap, setEditingMap] = useState<{
    id: string;
    name: string;
    aiBotEnabled: boolean;
  } | null>(null);
  const [showShop, setShowShop] = useState(false);
  const [customWorldName, setCustomWorldName] = useState('Thế giới của tôi');
  const [customWorldSeed, setCustomWorldSeed] = useState('');
  const [customWorldGenConfig, setCustomWorldGenConfig] = useState<WorldGenConfig>(() => ({
    ...DEFAULT_WORLD_GEN_CONFIG,
  }));
  const [pendingWorldOpts, setPendingWorldOpts] = useState<{
    name: string;
    mode: GameMode;
    seed: string;
    peaceful: boolean;
    aiBotConfig?: AiBotConfig;
    worldGenConfig?: WorldGenConfig;
    replaceMapId?: string;
  } | null>(null);
  const pendingWorldOptsRef = useRef(pendingWorldOpts);
  pendingWorldOptsRef.current = pendingWorldOpts;
  const [wardrobe, setWardrobe] = useState<WardrobeState>(() => loadWardrobe());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(canvas, (nextSnap) => {
      setSnap(nextSnap);
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const orientationMode = snap?.controlSettings.orientationMode ?? 'auto';
  useEffect(() => {
    void applyOrientationMode(orientationMode);
  }, [orientationMode]);

  // Maintain Android sticky immersive fullscreen only on initial launch / tab resume (never hijack touch HUD taps)
  useEffect(() => {
    if (!isAndroidOrTouchClient()) return;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void enterImmersive(orientationMode);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [orientationMode]);

  // Prevent accidental pinch-zoom gestures on iOS & keep nav bar hidden from accidental exit
  useEffect(() => {
    const blockGesture = (e: Event) => e.preventDefault();
    document.addEventListener('gesturestart', blockGesture);
    document.addEventListener('gesturechange', blockGesture);
    return () => {
      document.removeEventListener('gesturestart', blockGesture);
      document.removeEventListener('gesturechange', blockGesture);
    };
  }, []);

  // Guard accidental back button / swipe-back exit while playing
  const isPlaying = snap?.screenState === 'playing';
  useEffect(() => {
    if (!isPlaying) return;
    try {
      window.history.pushState({ khoiGameGuard: true }, '');
    } catch {
      // Ignore sandboxed iframe history restrictions
    }
    const onPopState = () => {
      try {
        window.history.pushState({ khoiGameGuard: true }, '');
      } catch {
        // Ignore
      }
      engineRef.current?.handleAccidentalBack();
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [isPlaying]);

  const handleBuyOutfit = useCallback((id: Parameters<typeof buyWardrobeOutfit>[1]) => {
    setWardrobe((prev) => {
      const next = buyWardrobeOutfit(prev, id);
      saveWardrobe(next);
      return next;
    });
  }, []);

  const handleBuyAccessory = useCallback((id: Parameters<typeof buyWardrobeAccessory>[1]) => {
    setWardrobe((prev) => {
      const next = buyWardrobeAccessory(prev, id);
      saveWardrobe(next);
      return next;
    });
  }, []);

  const handleMountMinimap = useCallback((el: HTMLCanvasElement | null) => {
    engineRef.current?.setMinimapCanvas(el);
  }, []);

  const handleTouch = useCallback(
    (control: 'left' | 'right' | 'jump' | 'attack' | 'crawl', active: boolean) => {
      engineRef.current?.setTouchControl(control, active);
    },
    []
  );

  const handleSelectSlot = useCallback((idx: number) => {
    engineRef.current?.selectSlot(idx);
  }, []);

  const handleOpenInventory = useCallback(() => {
    engineRef.current?.openInventory();
  }, []);

  const handleOpenMaps = useCallback(() => {
    engineRef.current?.openMapsModal();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleOpenEditMap = useCallback(async (meta: MapSaveMeta) => {
    const details = await engineRef.current?.getSavedMapDetails(meta.id);
    setEditingMap({
      id: details?.id ?? meta.id,
      name: details?.name ?? meta.name,
      aiBotEnabled: details?.aiBotEnabled ?? meta.aiBotEnabled ?? true,
    });
    setShowMapConfig(true);
  }, []);

  const handleStart = useCallback(
    (
      mode: GameMode,
      continueSave: boolean,
      seedInput?: string,
      aiBotConfig?: AiBotConfig,
      worldGenConfig?: WorldGenConfig,
      worldName?: string,
      replaceMapId?: string
    ) => {
      if (isAndroidOrTouchClient()) {
        void enterImmersive(orientationMode);
      }
      engineRef.current?.startGame(
        mode,
        continueSave,
        seedInput,
        true,
        aiBotConfig,
        worldGenConfig,
        worldName,
        replaceMapId
      );
    },
    [orientationMode]
  );

  const handleWorldLoadingDone = useCallback(() => {
    const opts = pendingWorldOptsRef.current;
    pendingWorldOptsRef.current = null;
    setPendingWorldOpts(null);
    if (opts) {
      handleStart(
        opts.mode,
        false,
        opts.seed,
        opts.aiBotConfig,
        opts.worldGenConfig,
        opts.name,
        opts.replaceMapId
      );
    }
  }, [handleStart]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#1a1816]">
      {/* Isolated Full-Viewport 2D Game Canvas */}
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="block w-full h-full pixelated cursor-crosshair touch-none"
        tabIndex={0}
      />

      {snap?.screenState === 'title' && (
        <TitleScreen
          appearance={snap.appearance}
          playerName={snap.playerName ?? ''}
          onChangePlayerName={(name) => engineRef.current?.setPlayerName(name)}
          showBackdrop
          onOpenPlayMenu={() => setShowPlayMenu(true)}
          onOpenShop={() => setShowShop(true)}
          onOpenCharacter={() => engineRef.current?.openCharacterModal()}
          onOpenSettings={() => engineRef.current?.openSettingsModal()}
        />
      )}

      {snap?.screenState === 'title' && showPlayMenu && !showCreateWorld && !showMapConfig && !snap.modal && (
        <PlayModal
          snap={snap}
          hasSave={snap.hasSave}
          onQuickContinue={() => {
            setShowPlayMenu(false);
            handleStart(snap.mode, true);
          }}
          onOpenCreateWorld={() => setShowCreateWorld(true)}
          onLoadMap={async (id) => {
            const ok = await engineRef.current?.loadMapById(id);
            if (ok) setShowPlayMenu(false);
            return Boolean(ok);
          }}
          onEditMap={(meta) => void handleOpenEditMap(meta)}
          onDeleteMap={(id) => engineRef.current?.deleteMap(id)}
          onExportJson={() => engineRef.current?.exportCurrentMapJson()}
          onImportJson={(raw) => engineRef.current?.importMapJson(raw)}
          onClose={() => setShowPlayMenu(false)}
        />
      )}

      {snap?.screenState === 'title' && showCreateWorld && !snap.modal && (
        <CreateWorldModal
          defaultMode={snap.mode}
          initialWorldName={customWorldName}
          initialSeed={customWorldSeed}
          initialWorldGenConfig={customWorldGenConfig}
          onBack={() => setShowCreateWorld(false)}
          onCreateLocal={(opts) => {
            setShowCreateWorld(false);
            setShowPlayMenu(false);
            setCustomWorldName(opts.name);
            setCustomWorldSeed(opts.seed);
            setCustomWorldGenConfig(opts.worldGenConfig);
            setPendingWorldOpts(opts);
          }}
        />
      )}

      {pendingWorldOpts && (
        <WorldLoadingModal
          worldName={pendingWorldOpts.name}
          onDone={handleWorldLoadingDone}
        />
      )}

      {snap && (snap.screenState === 'playing' || snap.screenState === 'paused' || snap.screenState === 'gameover') && (
        <Hud
          snap={snap}
          onSelectSlot={handleSelectSlot}
          onOpenInventory={handleOpenInventory}
          onOpenMaps={handleOpenMaps}
          onOpenAchievements={() => engineRef.current?.openAchievementsModal()}
          onTogglePause={handleTogglePause}
          onMountMinimap={handleMountMinimap}
          onTouch={handleTouch}
          onFishingReel={(held) => engineRef.current?.setFishingReelHeld(held)}
          onFishingCancel={() => engineRef.current?.cancelFishing()}
          onAttachBait={() => engineRef.current?.attachBaitToFishingRod()}
          onKiteHeightDelta={(delta) => engineRef.current?.adjustPlayerKiteHeight(delta)}
          onKiteTieHere={() => engineRef.current?.tieKiteAtPlayer()}
          onKiteStop={() => engineRef.current?.stopFlyingKite()}
          onKiteStart={() => engineRef.current?.startFlyingKite()}
          onHeadphoneToggle={() => engineRef.current?.toggleHeadphoneMusic()}
          onHeadphoneNext={() => engineRef.current?.nextHeadphoneTrack()}
          onTriggerEmote={(emote) => engineRef.current?.triggerCharacterEmote(emote)}
          onSetExpression={(expr) => engineRef.current?.setCharacterExpression(expr)}
          onSelectHousePreset={(preset) => engineRef.current?.setSelectedHousePreset(preset)}
          onUseKettle={() => engineRef.current?.useHeldKettle()}
          onPourWaterBucket={() => engineRef.current?.pourWaterBucketIntoKettle()}
          onAiBotCommand={(cmd: AiBotCommand) => engineRef.current?.setAiBotCommand(cmd)}
          onAiBotInteract={() => engineRef.current?.interactWithAiBot()}
          onAiBotGift={() => engineRef.current?.giftItemToAiBot()}
          onAiBotGiftFlower={() => engineRef.current?.giftFlowerToAiBot()}
          onAiBotChat={(msg: string) => engineRef.current?.chatWithAiBot(msg)}
          onAiBotEquipArmor={(slot) => engineRef.current?.equipAiBotArmor(slot)}
          onAiBotUnequipArmor={(slot) => engineRef.current?.unequipAiBotArmor(slot)}
        />
      )}

      {snap?.screenState === 'playing' && snap.modal?.kind === 'inventory' && (
        <InventoryModal
          snap={snap}
          nearTable={snap.modal.nearTable}
          onClose={() => engineRef.current?.closeModal()}
          onCraft={(id) => engineRef.current?.craft(id)}
          onCreativeGive={(id, single, targetSlot) => engineRef.current?.giveCreativeItem(id, single, targetSlot)}
          onCreativeClearSlot={(idx) => engineRef.current?.clearInventorySlot(idx)}
          onSlotClick={(idx) => engineRef.current?.equipOrMoveSlot(idx)}
          onMoveSlot={(from, to, split) => engineRef.current?.moveInventorySlot(from, to, split)}
          onSortBackpack={() => engineRef.current?.sortInventoryBackpack()}
          onDropSlot={(idx, single) => engineRef.current?.dropInventorySlot(idx, single)}
          onUnequipArmor={(slot) => engineRef.current?.unequipArmor(slot)}
          onEquipArmorFromDrag={(slot, source) => engineRef.current?.equipArmorFromDrag(slot, source)}
        />
      )}

      {snap?.screenState === 'playing' && snap.modal?.kind === 'furnace' && snap.activeFurnace && (
        <FurnaceModal
          snap={snap}
          furnace={snap.activeFurnace}
          onClose={() => engineRef.current?.closeModal()}
          onTransfer={(kind, idx) => engineRef.current?.transferFurnace(kind, idx)}
        />
      )}

      {snap?.screenState === 'playing' && snap.modal?.kind === 'chest' && snap.activeChest && (
        <ChestModal
          snap={snap}
          chest={snap.activeChest}
          onClose={() => engineRef.current?.closeModal()}
          onTransfer={(dir, idx) => engineRef.current?.transferChest(dir, idx)}
        />
      )}

      {snap?.screenState === 'playing' && snap.modal?.kind === 'trade' && snap.activeVillager && (
        <TradeModal
          snap={snap}
          villager={snap.activeVillager}
          onClose={() => engineRef.current?.closeModal()}
          onTrade={(id) => engineRef.current?.tradeWithVillager(id)}
        />
      )}

      {snap?.screenState === 'playing' && snap.modal?.kind === 'jukebox' && (
        <JukeboxModal
          snap={snap}
          tx={snap.modal.tx}
          ty={snap.modal.ty}
          onPlayTrack={(idx, tx, ty) => engineRef.current?.playMusicBoxTrack(idx, tx, ty)}
          onStop={() => engineRef.current?.stopMusicBox()}
          onPrev={() => engineRef.current?.prevMusicBoxTrack()}
          onNext={() => engineRef.current?.nextMusicBoxTrack()}
          onAddTracks={(files, jx, jy) => engineRef.current?.addMusicBoxTracks(files, jx, jy)}
          onDeleteCustomTrack={(id) => engineRef.current?.deleteCustomMusicBoxTrack(id)}
          onClose={() => engineRef.current?.closeModal()}
        />
      )}

      {snap?.screenState === 'paused' &&
        snap.modal?.kind !== 'maps' &&
        snap.modal?.kind !== 'settings' &&
        snap.modal?.kind !== 'character' &&
        snap.modal?.kind !== 'achievements' && (
          <PauseModal
            snap={snap}
            onResume={() => engineRef.current?.togglePause()}
            onSave={() => engineRef.current?.saveWorld(true)}
            onOpenMaps={() => engineRef.current?.openMapsModal()}
            onOpenAchievements={() => engineRef.current?.openAchievementsModal()}
            onOpenCharacter={() => engineRef.current?.openCharacterModal()}
            onOpenSettings={() => engineRef.current?.openSettingsModal()}
            onSwitchMode={(m) => engineRef.current?.setMode(m)}
            onTitle={() => engineRef.current?.goToTitle()}
          />
        )}

      {showShop && (
        <ShopModal
          wardrobe={wardrobe}
          onBuyOutfit={handleBuyOutfit}
          onBuyAccessory={handleBuyAccessory}
          onClose={() => setShowShop(false)}
        />
      )}

      {snap?.modal?.kind === 'character' && (
        <CharacterModal
          initialAppearance={snap.appearance}
          wardrobe={wardrobe}
          onSave={(appearance) => {
            engineRef.current?.setCharacterAppearance(appearance);
            engineRef.current?.closeModal();
          }}
          onClose={() => engineRef.current?.closeModal()}
        />
      )}

      {snap?.modal?.kind === 'settings' && (
        <SettingsModal
          isInGame={snap.screenState === 'playing' || snap.screenState === 'paused'}
          peaceful={snap.peaceful}
          controlSettings={snap.controlSettings}
          musicState={snap.musicState}
          onSelectMusicDisc={(idx) => audio.playMusicDisc(idx, true)}
          onToggleMusicPlay={() => audio.toggleMusicPlay()}
          onNextMusicDisc={() => audio.nextMusicDisc()}
          onPrevMusicDisc={() => audio.prevMusicDisc()}
          onSetMusicVolume={(v) => audio.setMusicVolume(v)}
          onToggleMusicAutoNext={() => audio.setMusicAutoNext(!snap.musicState.autoNext)}
          onTogglePeaceful={() => engineRef.current?.togglePeaceful()}
          onUpdateControlSettings={(patch) => engineRef.current?.updateControlSettings(patch)}
          onResetControlSettings={() => engineRef.current?.resetControlSettings()}
          onClose={() => engineRef.current?.closeModal()}
        />
      )}

      {snap?.modal?.kind === 'maps' && (
        <MapsModal
          snap={snap}
          canSaveCurrent={snap.screenState === 'playing' || snap.screenState === 'paused'}
          onClose={() => engineRef.current?.closeModal()}
          onSaveAs={(name) => engineRef.current?.saveMapAs(name)}
          onLoadMap={(id) => engineRef.current?.loadMapById(id)}
          onEditMap={(meta) => void handleOpenEditMap(meta)}
          onDeleteMap={(id) => engineRef.current?.deleteMap(id)}
          onExportJson={() => engineRef.current?.exportCurrentMapJson()}
          onImportJson={(raw) => engineRef.current?.importMapJson(raw)}
        />
      )}

      {showMapConfig && snap && editingMap && (
        <MapConfigModal
          mapName={editingMap.name}
          initialAiBotEnabled={editingMap.aiBotEnabled}
          onSaveAiBot={(enabled) => {
            void engineRef.current?.updateSavedMapAiBotEnabled(editingMap.id, enabled);
          }}
          onClose={() => {
            setShowMapConfig(false);
            setEditingMap(null);
          }}
        />
      )}

      {snap?.modal?.kind === 'achievements' && (
        <AchievementsModal
          unlockedIds={snap.unlockedAchievements ?? []}
          onClose={() => engineRef.current?.closeModal()}
        />
      )}

      {snap?.screenState === 'gameover' && (
        <GameOverModal
          snap={snap}
          onRespawn={() => engineRef.current?.respawnPlayer()}
          onMainMenu={() => engineRef.current?.goToTitle()}
        />
      )}

      {showIntro && <IntroOverlay onDone={() => setShowIntro(false)} />}
    </main>
  );
}

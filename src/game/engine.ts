import { audio } from './audio';
import {
  loadUnlockedAchievements,
  saveUnlockedAchievements,
  unlockAchievementInList,
} from './achievements';
import {
  BLOCK_DEFS,
  CREATIVE_STARTER_ITEMS,
  ITEM_DEFS,
  RECIPES,
  VILLAGER_PROFESSION_LABELS,
} from './data';
import {
  CampfireState,
  FishingMinigameState,
} from './types';
import { MultiplayerClient, RoomStatePayload } from './multiplayer';
import { getDaylightLevel, WorldRenderer } from './renderer';
import { textures } from './textures';
import {
  addItemToInventory,
  adjustKiteHeight,
  canConnectHeadphones,
  canSwitchHotbarSlot,
  isHeadphoneDoubleTap,
  KITE_DEFAULT_HEIGHT,
  PLAYER_WALK_SPEED,
  advanceSeasonAndWeather,
  ANIMAL_BEHAVIOR_CONFIG,
  assessSmartMobNavigation,
  BREED_COOLDOWN_SEC,
  BREED_LOVE_DURATION_SEC,
  CACTUS_DAMAGE,
  CAMPFIRE_COOK_TIME_SEC,
  canAddItem,
  canEnterLoveMode,
  canHarvestDrop,
  canHealIronGolemWithItem,
  canMobDrown,
  canStandUpFromCrawl,
  canTameMobWithItem,
  checkWeatherShelter,
  clampTouchButtonPos,
  collectMinerOre,
  computeAmbientTemperature,
  computeGolemJumpVelocity,
  computeHeadPitch,
  computeIncomingDamage,
  computeLightStunParams,
  computeMobFootstepVolume,
  computeMobObstacleAction,
  computeMobSwimAction,
  computeSpatialAudio,
  computeSpiderClimbVy,
  computeTamedFollowVx,
  consumeItem,
  cookDroppedFoodItemId,
  countItem,
  craftRecipe,
  createBabyMobFromParents,
  doesBlockWeather,
  DROWN_DAMAGE,
  ENDERMAN_WATER_DAMAGE,
  ENDERMAN_WATER_TICK_SEC,
  executeTrade,
  findBreedingPartner,
  findGroundFirePlacement,
  findNearestBedRespawn,
  findRandomEndermanTeleportPos,
  findSafeEnderTeleportPos,
  getArmorDefense,
  getBlockSoundMaterial,
  resolveGroundFootstepBlock,
  getHungerDrainRate,
  getMiningDuration,
  getMobDisplayName,
  getPackAlertMobIds,
  getSeasonForDay,
  getSoulSandSpeedMult,
  getWeaponDamage,
  getWeatherWindVector,
  IRON_GOLEM_HEAL_AMOUNT,
  isAquaticSpecies,
  isBedClaimedByOther,
  isBlockSolid,
  isDeepPitVignetteActive,
  isEndermanDamagedByWater,
  isEntityTouchingCactus,
  isFishableWaterSpot,
  isFleeOnPlayerHitAnimal,
  isMinerMineableBlock,
  isMonsterExposedToSunlight,
  isPassablePortalObsidian,
  isPlayerInCave,
  isSmartFriendlyMob,
  isTameableAnimal,
  isValidMonsterSpawnDistance,
  isValidMonsterSpawnSurface,
  isVillagerGoHomeTime,
  isKiteDuskOrNightTime,
  isWithinPlacementReach,
  MAX_OXYGEN,
  MAX_PLACE_REACH,
  MAX_REACH,
  MAX_THIRST,
  MIN_MONSTER_SPAWN_DIST,
  MONSTER_VISION_RANGE,
  pickBabyVillagerName,
  pickGolemTarget,
  pickVillagerDialogue,
  planVillagerDoorAction,
  planVillagerMarriagePair,
  applyRawWaterSicknessState,
  buildCraftingTablePlacement,
  computeSleepFatigueState,
  KETTLE_BOIL_DURATION_SEC,
  KettleWaterState,
  PLAYER_ATTACK_COOLDOWN,
  PLAYER_CRAWL_HEIGHT,
  PLAYER_STAND_HEIGHT,
  RAW_FOOD_COOK_MAP,
  resolveKettleInteractAction,
  resolveMobRetaliationTarget,
  resolveNextFurnitureState,
  SEASON_DURATION_SEC,
  SEASON_LABELS,
  isSpringTetActive,
  shouldBedExplodeInDimension,
  shouldEndermanAttackPlayer,
  shouldMagmaBlockHurt,
  shouldMonsterSeePlayer,
  shouldPetMobOnTap,
  shouldTamedMobDefendPlayer,
  shouldVillagerSleep,
  shouldWaterEvaporateInDimension,
  stepCampfireState,
  stepCreeperFuse,
  stepFishingMinigame,
  stepFluidWindow,
  stepFurnace,
  stepKettleBoilProgress,
  stepMinerVillagerCraft,
  stepOxygenState,
  SLEEP_TRANSITION_DURATION_SEC,
  stepPlayerPose,
  stepSleepTransition,
  stepStomachSickness,
  stepThirstState,
  TAME_CONFIG,
  TOUCH_BUTTON_IDS,
  tryIgniteNetherPortal,
  VILLAGER_MARRIAGE_INTERVAL_SEC,
  WATER_SPEED_MULT,
  WEATHER_DURATION_SEC,
  WEATHER_LABELS,
  WITHER_DURATION_SEC,
  resolveSeatedChairInput,
  isUndergroundMonsterSpawnSpot,
  applySmoothedAnimalDir,
  isValidBotFishingStand,
  shouldVillagerWearWarmCoat,
} from './rules';
import { idbDeleteMap, idbLoadMap, idbSaveMap } from './saveStorage';
import {
  ActiveModal,
  ArmorSlot,
  BiomeType,
  BlockId,
  CharacterAppearance,
  ChestState,
  ControlSettings,
  DAY_LENGTH_SEC,
  DEFAULT_CONTROL_SETTINGS,
  DimensionId,
  DroppedItem,
  FallingTreeEntity,
  FloatingText,
  FurnaceState,
  GameMode,
  GameScreenState,
  GameStats,
  HousePresetId,
  HudSnapshot,
  INVENTORY_SIZE,
  ItemStack,
  KeyBindings,
  loadCharacterAppearance,
  loadPlayerName,
  MapSaveMeta,
  MobEntity,
  MobKind,
  normalizeCharacterAppearance,
  Particle,
  PlayerState,
  Projectile,
  RemotePlayerState,
  RoomPeerInfo,
  saveCharacterAppearance,
  savePlayerName,
  Season,
  SerializedSave,
  TILE_SIZE,
  TouchButtonId,
  WorldGenConfig,
  TouchButtonPos,
  VillagePlanTile,
  WallId,
  WeatherType,
  WORLD_H,
  WORLD_W,
  WorldData,
} from './types';
import {
  DEFAULT_WORLD_GEN_CONFIG,
  decodeRle,
  encodeRle,
  expandWorldEdge,
  generateNetherWorld,
  generateWorld,
  inBounds,
  placeTree,
  setActiveWorldWidth,
  tileIndex,
} from './worldGen';
import { applyRoomWorldSync, mergeContainerStates, MAX_CHAT_HISTORY, sanitizeWorldMeta } from './roomWorldSync';
import { VoiceChatManager } from './voiceChat';
import type { RoomChatMessage, RoomVoicePeerState } from './types';
import { expandNetherWorldEdge } from './worldGen';
import { canBabyVillagerFlyKiteOutdoors, getAnimalHomeReturnDir, getBowDrawParams, shouldPreventAquaticExit } from './rules';
import { pickVillagerActivity, stepExposureEffects } from './rules';
import { computeSaplingStage, getWorldTotalTimeSec } from './rules';
import { loadActiveServerUrl, saveActiveServerUrl } from './serverRegistry';
import { computeCreativeDropThrow, computeSurvivalDropThrow, FLINT_EXPLODE_FUSE_SEC, isDecorativePlaceableBlock, isOutdoorOutsideHouseTile, resolveBlockPlacementCoords, stepDropPickupEligibility } from './rules';
import { computeLadderWaterControl, isIllagerMob, pickIllagerTarget, resolveBiomeWeather } from './rules';
import { canCastFishingRod, findFishingRodSlotForAutoEquip, getCaughtFishReward, stepColdHypothermia } from './rules';
import { findProjectileBlockHit, hasClearProjectileLineOfSight, isValidWaterFishSpawn } from './rules';
import { GOLEM_CHASE_SPEED, GOLEM_PATROL_SPEED } from './rules';
import { isSpecialRareWeather, pickBabyVillagerPlayPhrase } from './rules';
import { findWaterPoolSpan, getEmoteDef, getTargetFishCountForWaterSpan, MIN_WATER_SPAN_FOR_FISH, pickUnderwaterFishForBiome } from './rules';
import type { CharacterEmote, CharacterExpression } from './types';
import { computeSheepHouseAvoidDir, formatFriendActionMessage, FriendActionId, getFriendActionDef, isHouseInteriorOrWall, NETHER_MOB_SPECS, parseFriendActionMessage, pickBabyCatPlayPhrase, shouldBlockMobEnteringHouseTile, stepPortalDwell } from './rules';
import { canRideMobKind, canSpeciesBeTamed, hasClearFishingCastLine, isCreeperBlockedByBlock, isPlacedOrHouseLog, isWoodLogBlock } from './rules';
import {
  buildFavoriteHouseAt,
  computeHouseCandidateBounds,
  doesHouseOverlapExisting,
  getHousePresetMeta,
} from './houseBuilder';
import {
  advanceBabyAnimalDailyGrowth,
  applyWinterNoelDecorations,
  clearWinterNoelDecorations,
  computeAnimalRainShelterTarget,
  ensureVillageTeaTables,
  feedAndGrowBabyAnimal,
  isAnimalRainShelterActive,
  isVillagerColdEnvironment,
  LAND_ANIMAL_KINDS,
  pickSpringTetVillagerContent,
  shouldAnimalSleep,
  stepIronGolemIdleRelax,
  stepPolarBearWinterStockpile,
} from './rules';
import {
  DEFAULT_AI_BOT_CONFIG,
  addBotInventoryItem,
  adjustAiBotAffection,
  buildAiBotAnimalGriefLine,
  buildAiBotChatReply,
  buildAiBotHudSnapshot,
  computeAiBotMoveSpeed,
  consumeBotInventoryItem,
  countBotInventoryItem,
  createInitialAiBotState,
  decideAiBotActivity,
  ensureBotInventory,
  executeBotCraftPlan,
  findCampfirePlaceSpot,
  findFishPondSpotForBot,
  findNearestBotTreeDrop,
  findNearestHouseBuildSpot,
  findNearestLadderColumn,
  findNearestResourceBlockForBot,
  findSeparateBedForBot,
  findSeparateBedPlaceSpot,
  findNearestInteractiveFurniture,
  findNearestRainShelterSpot,
  findNearestTreeTrunkTile,
  findNearestWaterFishingSpot,
  findTargetBlockForBot,
  pickAutoSightseeingLine,
  pickBabyKiteLine,
  findTeaSeatPairForBot,
  findTeaTableAndChairsSetup,
  findTreeSoilReplantPos,
  getAiBotFurnitureInteractionMeta,
  getBotFlowerGiftReply,
  getHousePlanTileCost,
  getRequiredToolForBlock,
  isFlowerItemId,
  getAiBotHousePlan,
  getAiBotMoodExpression,
  getAiBotReactionToPlayerAction,
  getAiBotReactionToPlayerEmote,
  getAiBotReactionToPlayerExpression,
  isAiBotSulking,
  isBotWoodLogBlock,
  isClimbableBlock,
  isEntityOnLadderTile,
  isInteractiveFurnitureBlock,
  isProtectedVillageTile,
  normalizeVietnameseText,
  parseBlockBreakRequest,
  parseBotCraftRequest,
  parseMobAttackRequest,
  pickAiBotChatLine,
  pickAiBotMusicBoredLine,
  pickAiBotMusicPraiseLine,
  pickChildlikeWorldThought,
  pickGatherableMissingMaterial,
  planAiBotObstacleTraversal,
  planBotCraftFromInventory,
  sanitizeAiBotConfig,
  selectAiBotProtectTarget,
  selectBestBotTool,
  findFastestAiBotPath,
  shouldBotOfferRainUmbrella,
  shouldBotRescueBypassObstacle,
  shouldBotTriggerCurious,
  shouldBotTriggerSad,
  shouldBotWaitForTeaPlayer,
  stepAiBotLadderMovement,
  stepAiBotNeeds,
  stepAiBotSurvivalRules,
  stepAiBotWaterMotion,
  syncBotCollectedCountersFromInventory,
} from './aiBot';
import type { PlayerActionReactionKind } from './aiBot';
import type { AiBotCommand, AiBotConfig, AiBotIntent, AiBotState } from './types';

const SAVE_KEY = 'khoi_the_gioi_2d_save_v1';
const SETTINGS_KEY = 'khoi_the_gioi_2d_settings_v1';
const MAPS_INDEX_KEY = 'khoi_the_gioi_2d_maps_index_v2';
const MAP_DATA_PREFIX = 'khoi_the_gioi_2d_map_v2_';
const EAT_DURATION = 0.85;
const PARTICLE_POOL = 220;
const FLOAT_TEXT_POOL = 40;
const GRAVITY = 28;
const PLAYER_SPEED = PLAYER_WALK_SPEED;
const JUMP_VELOCITY = -11.8;
const REACH_DIST = MAX_REACH;
const MINE_REACH_DIST = MAX_REACH;

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private renderer = new WorldRenderer();
  private onSnapshot: (snap: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private snapshotAccum = 0;
  private saveAccum = 0;
  private cropAccum = 0;
  private spawnMobAccum = 0;
  private fishSpawnAccum = 0;
  private stepSoundAccum = 0;
  private botStepSoundAccum = 0;
  private seasonTimer = SEASON_DURATION_SEC;
  private weatherTimer = WEATHER_DURATION_SEC;
  private thunderTimer = 7;
  private ambientMusicTimer = 2.0;
  private ambientMobSoundCooldown = 3.2;
  private ambientAnimalSoundCooldown = 2.0;
  private swimSoundAccum = 0;
  private rainAmbientTimer = 0.4;
  private envAmbientTimer = 2.4;
  private caveAmbientTimer = 7.5;
  private caveDripTimer = 2.8;
  private cavePebbleTimer = 4.2;
  private springBirdTimer = 1.8;
  private fireDamageTimer = 0;
  private groundFireTimers = new Map<string, number>();
  private mobVoiceCooldowns = new Map<number, number>();
  private sleepTransition: { active: boolean; progress: number; startTimeOfDay: number; targetTimeOfDay: number } = {
    active: false,
    progress: 0,
    startTimeOfDay: 0.75,
    targetTimeOfDay: 0.08,
  };
  private targetHeadPitch = 0;
  private lookHoldTimer = 0;
  private waterFlowAccum = 0;
  private lavaFlowAccum = 0;
  private lavaHissCooldown = 0;
  private fluidLevel: Uint8Array = new Uint8Array(WORLD_W * WORLD_H);
  private introPlayed = false;
  private lightningFlash = 0;
  private shelterFactor = 0;
  private lastFrameDt = 0.016;
  private hitstopTimer = 0;
  private trauma = 0;
  private toastText: string | null = null;
  private toastTimer = 0;
  private rangeToastCooldown = 0;
  private saveNotice = 0;

  private screenState: GameScreenState = 'title';
  private mode: GameMode = 'survival';
  private peaceful = false;
  private modal: ActiveModal = null;
  private controlSettings: ControlSettings = this.loadControlSettings();
  private appearance: CharacterAppearance = loadCharacterAppearance();
  private playerName: string = loadPlayerName(this.appearance.gender);
  private timeOfDay = 0.2; // bright morning
  private day = 1;
  private season: Season = 'spring';
  private weather: WeatherType = 'clear';
  private selectedHousePreset: HousePresetId = 'cozy_cottage';
  private activeMapId: string | null = null;
  private activeMapName = 'Thế giới mới';
  private aiBotConfig: AiBotConfig = { ...DEFAULT_AI_BOT_CONFIG };
  private aiBot: AiBotState | null = null;
  private lastPlayerAttackerMobId: number | null = null;
  private lastPlayerAttackedAt = -999;

  private world!: WorldData;
  private player!: PlayerState;
  private mobs: MobEntity[] = [];
  private drops: DroppedItem[] = [];
  private fallingTrees: FallingTreeEntity[] = [];
  private projectiles: Projectile[] = [];
  private ignitedTnts: Array<{ id: number; x: number; y: number; timer: number }> = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private nextEntityId = 1000;
  private stats: GameStats = { day: 1, blocksMined: 0, oresMined: 0, mobsDefeated: 0, tradesCompleted: 0 };
  private unlockedAchievements: string[] = loadUnlockedAchievements();
  private achievementBanner: { id: string; title: string; description: string; icon: string } | null = null;
  private achievementBannerTimer = 0;
  private fishing: FishingMinigameState | null = null;
  private fishingReelHeld = false;
  private rodBaited = false;
  private campfireSizzleTimer = 0;

  // Dimensions (Overworld <-> Nether)
  private currentDimension: DimensionId = 'overworld';
  private overworldCache: {
    world: WorldData;
    mobs: MobEntity[];
    drops: DroppedItem[];
    projectiles: Projectile[];
    fluidLevel: Uint8Array;
    fallingTrees: FallingTreeEntity[];
  } | null = null;
  private netherCache: {
    world: WorldData;
    mobs: MobEntity[];
    drops: DroppedItem[];
    projectiles: Projectile[];
    fluidLevel: Uint8Array;
    fallingTrees: FallingTreeEntity[];
  } | null = null;
  private pendingNetherTileDeltas = new Map<string, number>();

  // Cross-network Multiplayer Rooms
  private mp!: MultiplayerClient;
  private remotePlayers: RemotePlayerState[] = [];
  private roomPeers: RoomPeerInfo[] = [];
  private roomError: string | null = null;
  private roomReconnecting = false;
  private roomSyncReady = true;
  private roomChatMessages: RoomChatMessage[] = [];
  private voicePeers: Record<string, RoomVoicePeerState> = {};
  private voiceMicEnabled = false;
  private voiceMicMuted = false;
  private voiceError: string | null = null;
  private voiceChat!: VoiceChatManager;
  private pendingNetherContainers: {
    chests: Record<string, ChestState>;
    furnaces: Record<string, FurnaceState>;
    campfires: Record<string, CampfireState>;
    furnitureStates: Record<string, number>;
  } = { chests: {}, furnaces: {}, campfires: {}, furnitureStates: {} };
  private pendingRoomJoinCode: string | null = null;
  private metaSyncAccum = 0;
  private villagerMarriageTimer = 0;
  private magmaDamageTimer = 0;

  // Camera
  private camX = 128;
  private camY = 36;
  private viewW = 1280;
  private viewH = 720;

  // Input
  private keys = new Set<string>();
  private mouseX = 640;
  private mouseY = 360;
  private mouseLeftDown = false;
  private mouseLeftJustPressed = false;
  private mouseRightJustPressed = false;
  private keyAttackDown = false;
  private touchLeft = false;
  private touchRight = false;
  private touchJump = false;
  private touchAttack = false;
  private touchCrawl = false;
  private usedKeyboardAim = false;
  private lastJumpTapTime = 0;

  // Mining, building & eating state
  private miningX = -1;
  private miningY = -1;
  private miningProgress = 0;
  private mineSoundTimer = 0;
  private placeCooldown = 0;
  private portalCooldown = 0;
  private portalDwellTimer = 0;
  private portalHintShown = false;
  private postRainRainbowTimer = 0;
  private playerAttackCooldown = 0;
  private enderThrowHold = 0;
  private bowDrawing = false;
  private bowDrawCharge = 0;
  private bowAimAngle = 0;
  private kiteHeight = KITE_DEFAULT_HEIGHT;
  private kiteStowed = false;
  private nextTetheredKiteId = 1;
  private headphoneMusicActive = false;
  private lastEquipTapAt = 0;
  private lastEquipTapX = 0;
  private lastEquipTapY = 0;
  private lastEquipTapItemId = '';
  private lastTextureRebuildAt = 0;
  private smoothTempValue = 50;
  private hotExposure = 0;
  private coldExposure = 0;
  private isDizzy = false;
  private dizzyLevel = 0;
  private isShivering = false;
  private shiverLevel = 0;
  private coldHypothermiaTimer = 0;
  private coldDamageTickTimer = 0;
  private playerOutdoorsRainSec = 0;
  private peerChatBubbles = new Map<string, { text: string; timer: number }>();
  private endermanWaterTimers = new Map<number, number>();
  private springFireworkTimer = 1.6;
  private springFireworks: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    targetY: number;
    color: string;
    burst: boolean;
    age: number;
    maxAge: number;
    sparks: Array<{ x: number; y: number; vx: number; vy: number; color: string; size: number }>;
  }> = [];
  private eatProgress = 0;
  private eatSoundTimer = 0;
  private drinkProgress = 0;
  private drinkVisualTimer = 0;
  private drinkSoundTimer = 0;
  private lastMoveTapDir: -1 | 0 | 1 = 0;
  private lastMoveTapTime = 0;
  private doubleTapSprint = false;
  private startedPressOnSolid = false;
  private startedPressOnMob = false;
  private miningLockUntilRelease = false;
  private pendingInteractTile: { x: number; y: number; startTime: number; startX: number; startY: number } | null = null;
  private lastHitId = 0;
  private resizeObserver: ResizeObserver | null = null;
  private rafTimeoutId: number | null = null;
  private minimapAccum = 0;
  private unsubMusic: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onSnapshot = onSnapshot;
    this.unsubMusic = audio.onMusicChange(() => {
      this.emitSnapshot(true);
    });

    // Pre-allocate pooled particles & floating texts
    for (let i = 0; i < PARTICLE_POOL; i++) {
      this.particles.push({
        active: false, x: 0, y: 0, vx: 0, vy: 0, size: 4, color: '#fff', life: 0, maxLife: 1, gravity: 20,
      });
    }
    for (let i = 0; i < FLOAT_TEXT_POOL; i++) {
      this.floatingTexts.push({
        active: false, x: 0, y: 0, vy: -1, text: '', color: '#fff', life: 0, maxLife: 1,
      });
    }

    this.voiceChat = new VoiceChatManager({
      sendSignal: (targetId, signalType, data) => {
        this.mp.sendRtcSignal(targetId, signalType, data);
      },
      sendVoiceState: (state) => {
        this.mp.sendVoiceState(state);
      },
      onStateChange: (state) => {
        this.voiceMicEnabled = state.enabled;
        this.voiceMicMuted = state.muted;
        this.voiceError = state.error;
        if (this.mp.playerId) {
          this.voicePeers = {
            ...this.voicePeers,
            [this.mp.playerId]: { enabled: state.enabled, muted: state.muted, speaking: state.speaking },
          };
        }
        this.emitSnapshot(true);
      },
    });

    this.mp = new MultiplayerClient({
      onJoined: ({ roomCode, isHost, roomState }) => {
        this.handleRoomJoined(roomCode, isHost, roomState);
      },
      onError: (msg) => {
        this.roomError = msg;
        this.showToast(msg);
        this.emitSnapshot(true);
      },
      onPeersSync: (peers) => {
        this.syncRoomPeers(peers);
      },
      onTileSet: ({ dim, x, y, block, chest, furnace, furnitureState, campfire }) => {
        this.applyRemoteTileSet(dim, x, y, block, chest, furnace, furnitureState, campfire);
      },
      onWorldMeta: (meta) => {
        if (this.mp.isHost) return;
        const clean = sanitizeWorldMeta(meta);
        if (typeof clean.timeOfDay === 'number' && Number.isFinite(clean.timeOfDay)) {
          this.timeOfDay = clean.timeOfDay;
        }
        if (typeof clean.day === 'number' && Number.isFinite(clean.day)) {
          this.day = clean.day;
          this.stats.day = clean.day;
        }
        if (clean.season) this.season = clean.season;
        if (clean.weather) this.weather = clean.weather;
        if (typeof clean.peaceful === 'boolean') this.peaceful = clean.peaceful;
        if (clean.mode) this.mode = clean.mode;
      },
      onChatMessage: (message) => {
        if (message.isPrivate && message.senderId !== this.mp.playerId && message.targetId !== this.mp.playerId) {
          return;
        }
        this.roomChatMessages = [...this.roomChatMessages.slice(-(MAX_CHAT_HISTORY - 1)), message];
        const bubbleText = message.isPrivate ? `(Riêng) ${message.text}` : message.text;
        if (message.senderId === this.mp.playerId) {
          this.player.chatBubble = bubbleText;
          this.player.chatTimer = 5.5;
        } else {
          this.peerChatBubbles.set(message.senderId, { text: bubbleText, timer: 5.5 });
          const friendAct = parseFriendActionMessage(message.text);
          if (friendAct) {
            const peer = this.remotePlayers.find((rp) => rp.id === message.senderId);
            if (peer && peer.dimension === this.currentDimension) {
              const midX = (peer.x + this.player.x) * 0.5;
              const midY = Math.min(peer.y, this.player.y) - 1.2;
              this.spawnParticles(midX, midY, friendAct.particleColor, 14, 3.6);
              this.spawnParticles(peer.x, peer.y - 1.4, friendAct.particleColor, 8, 2.6);
            }
            if (this.player) {
              this.spawnParticles(this.player.x, this.player.y - 1.4, friendAct.particleColor, 10, 2.8);
              this.player.chatBubble = `${friendAct.symbol} ${friendAct.bubbleTarget}`;
              this.player.chatTimer = 3.2;
              if (this.player.expression === 'normal') {
                this.player.expression = 'happy';
              }
            }
          }
        }
        if (message.senderId !== this.mp.playerId && this.modal?.kind !== 'room') {
          this.showToast(
            message.isPrivate
              ? `Tin riêng từ ${message.senderName}: ${message.text.slice(0, 60)}`
              : `${message.senderName}: ${message.text.slice(0, 60)}`
          );
        }
        this.emitSnapshot(true);
      },
      onVoiceState: ({ playerId, enabled, muted, speaking }) => {
        this.voicePeers = {
          ...this.voicePeers,
          [playerId]: { enabled, muted, speaking },
        };
        this.emitSnapshot(true);
      },
      onRtcSignal: ({ fromId, signalType, data }) => {
        void this.voiceChat.handleSignal(fromId, signalType, data);
      },
      onHostPromoted: () => {
        this.syncCurrentWorldBaselineToHost();
        this.showToast('Chủ phòng đã rời đi — bạn trở thành Chủ phòng!');
        this.emitSnapshot(true);
      },
      onReconnecting: (reconnecting) => {
        this.roomReconnecting = reconnecting;
        this.roomSyncReady = !reconnecting;
        if (reconnecting) {
          this.showToast('Mạng chập chờn — giữ nguyên thế giới và khóa đồng bộ tạm thời...');
        } else if (this.mp.roomCode) {
          this.showToast('Đã khôi phục kết nối phòng chơi.');
        }
        this.emitSnapshot(true);
      },
      onLeft: () => {
        this.roomReconnecting = false;
        this.roomSyncReady = true;
        this.remotePlayers = [];
        this.roomPeers = [];
        this.roomChatMessages = [];
        this.peerChatBubbles.clear();
        this.voicePeers = {};
        this.voiceError = null;
        this.voiceChat.setMyPlayerId(null);
        this.voiceChat.disable();
        this.emitSnapshot(true);
      },
    });
    this.mp.setServerUrl(loadActiveServerUrl());
    this.mp.playerName = this.playerName;

    // Boot a live scenic world right away for Title Screen parallax pan
    const hasExisting = this.hasSavedWorld();
    if (hasExisting) {
      // Load saved world silently so Title Screen shows player's actual world if desired
      const loaded = this.tryLoadSaveObject();
      if (loaded) {
        this.applySave(loaded);
        this.screenState = 'title';
      } else {
        this.initNewWorld('survival', false);
      }
    } else {
      this.initNewWorld('survival', false);
    }

    this.attachEvents();
    this.updateCanvasSize();
    this.syncBodyState();
    this.emitSnapshot(true);

    // Check ?autostart=1 and ?room=CODE invite query parameters
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const roomCode = params.get('room')?.trim().toUpperCase();
      if (roomCode) {
        this.pendingRoomJoinCode = roomCode;
        this.modal = { kind: 'room' };
        this.emitSnapshot(true);
      } else if (params.get('autostart') === '1') {
        this.startGame(this.mode, false, undefined, false);
      }
    }

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  setMinimapCanvas(canvas: HTMLCanvasElement | null) {
    this.minimapCanvas = canvas;
  }

  private sanitizeButtonPositions(
    raw?: Partial<Record<TouchButtonId, TouchButtonPos>>
  ): Partial<Record<TouchButtonId, TouchButtonPos>> {
    const out: Partial<Record<TouchButtonId, TouchButtonPos>> = {};
    if (!raw) return out;
    for (const id of TOUCH_BUTTON_IDS) {
      const p = raw[id];
      if (p && typeof p.x === 'number' && typeof p.y === 'number') {
        out[id] = clampTouchButtonPos(p);
      }
    }
    return out;
  }

  private loadControlSettings(): ControlSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ControlSettings>;
        const orient =
          parsed.orientationMode === 'landscape' || parsed.orientationMode === 'portrait'
            ? parsed.orientationMode
            : 'auto';
        const buttonBottomOffset = [0, 16, 32, 48].includes(Number(parsed.buttonBottomOffset))
          ? Number(parsed.buttonBottomOffset)
          : 0;
        return {
          buttonSize: parsed.buttonSize === 'sm' || parsed.buttonSize === 'lg' ? parsed.buttonSize : 'md',
          buttonOpacity: parsed.buttonOpacity === '50' || parsed.buttonOpacity === '75' ? parsed.buttonOpacity : '100',
          alwaysShowButtons: Boolean(parsed.alwaysShowButtons),
          orientationMode: orient,
          actionSide: parsed.actionSide === 'left' ? 'left' : 'right',
          utilitySide: parsed.utilitySide === 'left' ? 'left' : 'right',
          buttonBottomOffset,
          buttonPositions: this.sanitizeButtonPositions(parsed.buttonPositions),
          keyBindings: {
            ...DEFAULT_CONTROL_SETTINGS.keyBindings,
            ...(parsed.keyBindings ?? {}),
          },
        };
      }
    } catch {
      // ignore storage failure
    }
    return {
      ...DEFAULT_CONTROL_SETTINGS,
      buttonPositions: {},
      keyBindings: { ...DEFAULT_CONTROL_SETTINGS.keyBindings },
    };
  }

  private saveControlSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.controlSettings));
    } catch {
      // ignore storage failure
    }
  }

  updateControlSettings(patch: Partial<ControlSettings>) {
    const nextPositions =
      patch.buttonPositions !== undefined
        ? this.sanitizeButtonPositions(patch.buttonPositions)
        : this.sanitizeButtonPositions(this.controlSettings.buttonPositions);
    const merged: ControlSettings = {
      ...this.controlSettings,
      ...patch,
      buttonPositions: nextPositions,
      keyBindings: {
        ...this.controlSettings.keyBindings,
        ...(patch.keyBindings ?? {}),
      },
    };
    this.controlSettings = merged;
    this.saveControlSettings();
    this.emitSnapshot(true);
  }

  setKeyBinding(action: keyof KeyBindings, code: string) {
    this.controlSettings = {
      ...this.controlSettings,
      keyBindings: {
        ...this.controlSettings.keyBindings,
        [action]: code,
      },
    };
    this.saveControlSettings();
    this.showToast('Đã lưu phím tắt mới!');
    this.emitSnapshot(true);
  }

  resetControlSettings() {
    this.controlSettings = {
      ...DEFAULT_CONTROL_SETTINGS,
      buttonPositions: {},
      keyBindings: { ...DEFAULT_CONTROL_SETTINGS.keyBindings },
    };
    this.saveControlSettings();
    this.showToast('Đã đặt lại cài đặt nút bấm mặc định.');
    this.emitSnapshot(true);
  }

  getCharacterAppearance(): CharacterAppearance {
    return { ...this.appearance };
  }

  setCharacterAppearance(next: CharacterAppearance) {
    this.appearance = saveCharacterAppearance(normalizeCharacterAppearance(next));
    if (this.player) {
      this.player.appearance = { ...this.appearance };
    }
    this.showToast('Đã lưu trang phục & nhân vật!');
    this.emitSnapshot(true);
  }

  getPlayerName(): string {
    return this.playerName;
  }

  setPlayerName(name: string) {
    this.playerName = savePlayerName(name, this.appearance.gender);
    this.mp.playerName = this.playerName;
    this.emitSnapshot(true);
  }

  private pushAiBotLogMessage(sender: 'player' | 'bot', text: string, intent: AiBotIntent = 'general') {
    const bot = this.aiBot;
    if (!bot || !bot.enabled) return;
    if (!bot.chatHistory) bot.chatHistory = [];
    const now = Date.now();
    bot.chatHistory.push({
      id: `${sender === 'player' ? 'p' : 'b'}-${now}-${Math.random().toString(36).slice(2, 6)}`,
      sender,
      text,
      intent,
      at: now,
    });
    if (bot.chatHistory.length > 24) {
      bot.chatHistory = bot.chatHistory.slice(-24);
    }
  }

  private triggerAiBotCryForAnimal(kind: MobKind, reason: 'bot_hunger' | 'player_kill') {
    const bot = this.aiBot;
    if (!bot || !bot.enabled || !this.player) return;
    const animalName = getMobDisplayName(kind);
    const line = buildAiBotAnimalGriefLine(animalName, reason, Math.random());
    bot.cryTimer = 6.5;
    bot.expression = 'cry';
    bot.emote = null;
    bot.emoteTimer = 0;
    bot.facing = this.player.x >= bot.x ? 1 : -1;
    bot.chatBubble = line;
    bot.chatTimer = 5.4;
    this.pushAiBotLogMessage('bot', line, 'comfort');
    this.spawnParticles(bot.x, bot.y - 1.35, '#60a5fa', 10, 2.5);
    this.spawnFloatingText(bot.x, bot.y - 2.2, 'Thương quá... 😢', '#93c5fd');
  }

  private notifyAiBotPlayerAction(action: PlayerActionReactionKind, detail?: string) {
    const bot = this.aiBot;
    if (!bot || !bot.enabled || !this.player) return;
    if (Math.hypot(bot.x - this.player.x, bot.y - this.player.y) > 16) return;
    if ((this.elapsed - (bot.lastActionReactAt ?? -10)) < 4.2) return;
    const react = getAiBotReactionToPlayerAction(action, detail);
    bot.lastActionReactAt = this.elapsed;
    bot.reactionTimer = 3.8;
    bot.expression = react.botExpression;
    bot.emote = react.botEmote;
    bot.emoteTimer = 2.4;
    bot.facing = this.player.x >= bot.x ? 1 : -1;
    bot.chatBubble = react.reply;
    bot.chatTimer = 4.2;
    bot.affection = adjustAiBotAffection(bot.affection, react.affectionDelta);
    bot.lastPlayerInteractAt = this.elapsed;
    bot.sadTriggered = false;
    bot.curiousTriggered = false;
    this.pushAiBotLogMessage('bot', react.reply, 'play');
    this.spawnParticles(bot.x, bot.y - 1.45, '#f9a8d4', 6, 2.4);
  }

  setCharacterExpression(expr: CharacterExpression) {
    this.appearance = saveCharacterAppearance(normalizeCharacterAppearance({ ...this.appearance, expression: expr }));
    if (this.player) {
      this.player.expression = expr;
      this.player.appearance = { ...this.appearance };
      this.spawnParticles(this.player.x, this.player.y - 1.5, '#ffe082', 6, 2.2);
      if (this.aiBot && this.aiBot.enabled && Math.hypot(this.aiBot.x - this.player.x, this.aiBot.y - this.player.y) <= 18) {
        const bot = this.aiBot;
        const react = getAiBotReactionToPlayerExpression(expr);
        bot.reactionTimer = 4.6;
        bot.expression = react.botExpression;
        bot.emote = react.botEmote;
        bot.emoteTimer = 2.6;
        bot.facing = this.player.x >= bot.x ? 1 : -1;
        bot.chatBubble = react.question;
        bot.chatTimer = 5.2;
        this.pushAiBotLogMessage('bot', react.question, 'status');
        bot.affection = adjustAiBotAffection(bot.affection, 1.5);
        bot.lastPlayerInteractAt = this.elapsed;
        bot.sadTriggered = false;
        bot.curiousTriggered = false;
        this.spawnFloatingText(bot.x, bot.y - 2.15, react.badge, '#fde68a');
        this.spawnParticles(bot.x, bot.y - 1.4, '#fde047', 6, 2.3);
      }
    }
    audio.uiClick();
    this.emitSnapshot(true);
  }

  triggerCharacterEmote(emote: CharacterEmote) {
    const def = getEmoteDef(emote);
    if (!this.player) return;
    if (this.player.sleeping) this.player.sleeping = false;
    this.player.emote = emote;
    this.player.emoteTimer = def.duration;
    if (def.autoExpression) {
      this.player.expression = def.autoExpression;
    }
    this.player.chatBubble = def.phrase;
    this.player.chatTimer = Math.max(2.0, def.duration);
    this.spawnParticles(this.player.x, this.player.y - 1.4, def.particleColor, 10, 3.0);
    // AI Companion gives tailored reactions matching each player emote!
    if (this.aiBot && this.aiBot.enabled && Math.hypot(this.aiBot.x - this.player.x, this.aiBot.y - this.player.y) <= 16) {
      const bot = this.aiBot;
      const react = getAiBotReactionToPlayerEmote(emote, Math.random());
      bot.reactionTimer = 3.8;
      bot.affection = adjustAiBotAffection(bot.affection, react.affectionDelta);
      bot.emote = react.botEmote;
      bot.emoteTimer = 2.4;
      bot.expression = react.botExpression;
      bot.facing = this.player.x >= bot.x ? 1 : -1;
      bot.chatBubble = react.reply;
      bot.chatTimer = 3.8;
      bot.lastPlayerInteractAt = this.elapsed;
      bot.sadTriggered = false;
      bot.curiousTriggered = false;
      this.pushAiBotLogMessage('bot', react.reply, 'play');
      if (bot.onGround && react.jumpVel < 0) bot.vy = react.jumpVel;
      this.spawnParticles(bot.x, bot.y - 1.4, '#ff7aa2', 7, 2.5);
    }
    audio.uiClick();
    this.emitSnapshot(true);
  }

  setAiBotCommand(cmd: AiBotCommand) {
    if (!this.aiBot || !this.aiBot.enabled) return;
    if (isAiBotSulking(this.aiBot.affection)) {
      const refuseMsg = pickAiBotChatLine('sulk_refuse', Math.random());
      this.aiBot.facing = this.player.x >= this.aiBot.x ? -1 : 1;
      this.aiBot.expression = 'pout';
      this.aiBot.emote = 'shy';
      this.aiBot.emoteTimer = 2.4;
      this.aiBot.reactionTimer = 3.2;
      this.aiBot.chatBubble = refuseMsg;
      this.aiBot.chatTimer = 4.6;
      this.pushAiBotLogMessage('bot', refuseMsg, 'negative');
      audio.uiClick();
      this.showToast(`${this.aiBot.name}: ${refuseMsg}`);
      this.emitSnapshot(true);
      return;
    }
    this.aiBot.command = cmd;
    this.aiBot.fishingActive = false;
    this.aiBot.fishingHasBite = false;
    this.aiBot.decisionTimer = 0.05;
    this.aiBot.sitting = false;
    this.aiBot.sleeping = false;
    this.aiBot.facing = this.player.x >= this.aiBot.x ? 1 : -1;
    if (cmd === 'chop_wood') {
      this.aiBot.activity = 'chop_wood';
      this.aiBot.heldItemId = 'wood_axe';
      this.aiBot.chatBubble = pickAiBotChatLine('chop_wood', 0);
    } else if (cmd === 'build_house') {
      const distToOldPlot =
        this.aiBot.houseOriginX !== null
          ? Math.hypot(
              this.aiBot.houseOriginX - this.player.x,
              (this.aiBot.houseOriginY ?? this.player.y) - this.player.y
            )
          : 0;
      if (this.aiBot.houseComplete || distToOldPlot > 16) {
        this.aiBot.houseComplete = false;
        this.aiBot.houseOriginX = null;
        this.aiBot.houseOriginY = null;
        this.aiBot.housePlanIndex = 0;
      }
      this.aiBot.activity = 'build_house';
      this.aiBot.heldItemId = 'oak_planks';
      this.aiBot.chatBubble = pickAiBotChatLine('build_house', 0);
    } else if (cmd === 'fish') {
      this.aiBot.activity = 'fish';
      this.aiBot.heldItemId = 'fishing_rod';
      this.aiBot.chatBubble = pickAiBotChatLine('fish', 0);
    } else if (cmd === 'stay') {
      this.aiBot.activity = 'stay';
      this.aiBot.vx = 0;
      this.aiBot.chatBubble = pickAiBotChatLine('stay', 0);
    } else if (cmd === 'follow') {
      this.aiBot.activity = 'follow';
      this.aiBot.chatBubble = pickAiBotChatLine('follow', 0);
    } else {
      this.aiBot.activity = 'playful_hop';
      this.aiBot.chatBubble = pickAiBotChatLine('playful', Math.random());
    }
    this.aiBot.chatTimer = 3.5;
    this.aiBot.expression = 'happy';
    this.aiBot.lastPlayerInteractAt = this.elapsed;
    this.aiBot.sadTriggered = false;
    this.aiBot.curiousTriggered = false;
    audio.uiClick();
    this.showToast(`Bot ${this.aiBot.name}: ${this.aiBot.chatBubble}`);
    this.emitSnapshot(true);
  }

  interactWithAiBot() {
    if (!this.aiBot || !this.aiBot.enabled) return;
    const heldSlot = this.player.selectedSlot;
    const heldStack = this.player.inventory[heldSlot];
    const heldDef = heldStack ? ITEM_DEFS[heldStack.id] : null;
    // If player is holding a flower, Bot immediately receives it with delight!
    if (heldStack && heldStack.count > 0 && isFlowerItemId(heldStack.id)) {
      this.giftItemToAiBot(heldSlot);
      return;
    }
    // If player is holding armor or a protective coat, equip it onto Bot AI directly in-map!
    if (heldStack && heldStack.count > 0 && heldDef?.armorSlot) {
      this.equipAiBotArmor(heldDef.armorSlot, heldSlot);
      return;
    }
    const prevAff = this.aiBot.affection;
    this.aiBot.affection = adjustAiBotAffection(this.aiBot.affection, 6);
    this.aiBot.scoldCount = 0;
    this.aiBot.cryTimer = 0;
    this.aiBot.facing = this.player.x >= this.aiBot.x ? 1 : -1;
    this.aiBot.emote = Math.random() < 0.5 ? 'heart' : 'dance';
    this.aiBot.emoteTimer = 2.4;
    this.aiBot.expression = 'heart';
    this.aiBot.reactionTimer = 3.0;
    this.aiBot.lastPlayerInteractAt = this.elapsed;
    this.aiBot.sadTriggered = false;
    this.aiBot.curiousTriggered = false;
    this.aiBot.chatBubble = pickAiBotChatLine('interact', Math.random());
    this.aiBot.chatTimer = 3.8;
    if (this.aiBot.onGround) this.aiBot.vy = -8.2;
    this.spawnParticles(this.aiBot.x, this.aiBot.y - 1.4, '#ff6b9d', 12, 3.2);
    this.spawnFloatingText(this.aiBot.x, this.aiBot.y - 2.1, `+${Math.round(this.aiBot.affection - prevAff)} ♥`, '#ff8fb8');
    audio.uiClick();
    this.unlockAchievement('bot_friend');
    this.showToast(`Tương tác với ${this.aiBot.name}! Thiện cảm ${Math.round(this.aiBot.affection)}%`);
    this.emitSnapshot(true);
  }

  equipAiBotArmor(slot: ArmorSlot, preferredSlotIdx?: number) {
    if (!this.aiBot || !this.aiBot.enabled) return;
    if (!this.aiBot.armor) {
      this.aiBot.armor = { helmet: null, chestplate: null, leggings: null, boots: null };
    }
    let foundIdx = -1;
    if (
      preferredSlotIdx !== undefined &&
      preferredSlotIdx >= 0 &&
      preferredSlotIdx < this.player.inventory.length
    ) {
      const st = this.player.inventory[preferredSlotIdx];
      if (st && st.count > 0 && ITEM_DEFS[st.id]?.armorSlot === slot) {
        foundIdx = preferredSlotIdx;
      }
    }
    if (foundIdx < 0) {
      const sel = this.player.inventory[this.player.selectedSlot];
      if (sel && sel.count > 0 && ITEM_DEFS[sel.id]?.armorSlot === slot) {
        foundIdx = this.player.selectedSlot;
      }
    }
    if (foundIdx < 0) {
      for (let i = 0; i < this.player.inventory.length; i++) {
        const st = this.player.inventory[i];
        if (st && st.count > 0 && ITEM_DEFS[st.id]?.armorSlot === slot) {
          foundIdx = i;
          break;
        }
      }
    }
    const slotLabel =
      slot === 'helmet' ? 'mũ' : slot === 'chestplate' ? 'áo / giáp ngực' : slot === 'leggings' ? 'quần' : 'giày';
    if (foundIdx < 0) {
      this.showToast(`Không có ${slotLabel} phù hợp trong túi đồ để mặc cho ${this.aiBot.name}!`);
      return;
    }
    const nextStack = this.player.inventory[foundIdx]!;
    const nextDef = ITEM_DEFS[nextStack.id];
    const prevEquipped = this.aiBot.armor[slot];
    if (this.mode !== 'creative') {
      nextStack.count -= 1;
      if (nextStack.count <= 0) this.player.inventory[foundIdx] = null;
    }
    if (prevEquipped) {
      addItemToInventory(this.player.inventory, prevEquipped.id, prevEquipped.count || 1);
    }
    this.aiBot.armor[slot] = { id: nextStack.id, count: 1 };
    this.aiBot.affection = adjustAiBotAffection(this.aiBot.affection, 5);
    this.aiBot.expression = 'heart';
    this.aiBot.emote = 'heart';
    this.aiBot.emoteTimer = 2.4;
    this.aiBot.reactionTimer = 3.0;
    this.aiBot.lastPlayerInteractAt = this.elapsed;
    this.aiBot.chatBubble = `Cảm ơn bạn đã mặc ${nextDef?.name ?? nextStack.id} cho mình nha! ✨`;
    this.aiBot.chatTimer = 4.2;
    this.spawnParticles(this.aiBot.x, this.aiBot.y - 1.3, '#fde047', 12, 3.0);
    this.spawnFloatingText(this.aiBot.x, this.aiBot.y - 2.1, `Đã mặc ${nextDef?.name ?? nextStack.id}`, '#bae6fd');
    audio.uiClick();
    this.showToast(`Đã trang bị ${nextDef?.name ?? nextStack.id} cho ${this.aiBot.name}!`);
    this.emitSnapshot(true);
  }

  unequipAiBotArmor(slot: ArmorSlot) {
    if (!this.aiBot || !this.aiBot.enabled || !this.aiBot.armor) return;
    const eq = this.aiBot.armor[slot];
    if (!eq) return;
    const rem = addItemToInventory(this.player.inventory, eq.id, eq.count || 1);
    if (rem > 0) {
      this.showToast('Túi đồ đã đầy, không thể tháo trang bị của bot!');
      return;
    }
    const eqName = ITEM_DEFS[eq.id]?.name ?? eq.id;
    this.aiBot.armor[slot] = null;
    this.aiBot.chatBubble = `Mình trả lại ${eqName} vào túi bạn nhé!`;
    this.aiBot.chatTimer = 3.4;
    audio.uiClick();
    this.showToast(`Đã tháo ${eqName} khỏi ${this.aiBot.name}.`);
    this.emitSnapshot(true);
  }

  private applyAiBotFlowerGift(flowerId: string, showLog = true) {
    if (!this.aiBot || !this.aiBot.enabled) return;
    const gain = 16;
    this.aiBot.affection = adjustAiBotAffection(this.aiBot.affection, gain);
    this.aiBot.scoldCount = 0;
    this.aiBot.cryTimer = 0;
    this.aiBot.facing = this.player.x >= this.aiBot.x ? 1 : -1;
    this.aiBot.heldItemId = flowerId;
    this.aiBot.receivedFlowerId = flowerId;
    this.aiBot.receivedFlowerTimer = 18;
    this.aiBot.emote = 'flower';
    this.aiBot.emoteTimer = 3.2;
    this.aiBot.expression = 'blush';
    this.aiBot.reactionTimer = 3.6;
    this.aiBot.lastPlayerInteractAt = this.elapsed;
    this.aiBot.sadTriggered = false;
    this.aiBot.curiousTriggered = false;
    const fReply = getBotFlowerGiftReply(flowerId, Math.random());
    this.aiBot.chatBubble = fReply.reply;
    this.aiBot.chatTimer = 4.6;
    if (showLog) {
      this.pushAiBotLogMessage('bot', fReply.reply, 'compliment');
    }
    if (this.aiBot.onGround) this.aiBot.vy = -8.6;
    this.spawnParticles(
      this.aiBot.x,
      this.aiBot.y - 1.5,
      flowerId === 'flower_red' ? '#fb7185' : '#fde047',
      16,
      3.6
    );
    this.spawnFloatingText(this.aiBot.x, this.aiBot.y - 2.2, `${fReply.badge} +${gain} ♥`, '#f9a8d4');
  }

  giftFlowerToAiBot() {
    if (!this.aiBot || !this.aiBot.enabled) return;
    const sel = this.player.inventory[this.player.selectedSlot];
    let flowerSlotIdx = sel && sel.count > 0 && isFlowerItemId(sel.id) ? this.player.selectedSlot : -1;
    if (flowerSlotIdx < 0) {
      flowerSlotIdx = this.player.inventory.findIndex((st) => Boolean(st && st.count > 0 && isFlowerItemId(st.id)));
    }
    if (flowerSlotIdx >= 0) {
      this.giftItemToAiBot(flowerSlotIdx);
      return;
    }
    if (this.mode === 'creative') {
      this.applyAiBotFlowerGift('flower_red');
      audio.uiClick();
      this.showToast(`Đã tặng Hoa hồng cho ${this.aiBot.name}! (+16% thiện cảm)`);
      this.emitSnapshot(true);
      return;
    }
    this.showToast(`Trong túi chưa có hoa (Hoa hồng / Hoa cúc vàng) để tặng cho ${this.aiBot.name}!`);
  }

  giftItemToAiBot(preferredSlotIdx?: number) {
    if (!this.aiBot || !this.aiBot.enabled) return;
    let giftedId: string | null = null;
    if (
      preferredSlotIdx !== undefined &&
      preferredSlotIdx >= 0 &&
      preferredSlotIdx < this.player.inventory.length
    ) {
      const pref = this.player.inventory[preferredSlotIdx];
      if (pref && pref.count > 0) {
        giftedId = pref.id;
        if (this.mode !== 'creative') {
          pref.count -= 1;
          if (pref.count <= 0) this.player.inventory[preferredSlotIdx] = null;
        }
      }
    }
    if (!giftedId) {
      const sel = this.player.inventory[this.player.selectedSlot];
      if (sel && sel.count > 0) {
        giftedId = sel.id;
        if (this.mode !== 'creative') {
          sel.count -= 1;
          if (sel.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
        }
      } else {
        for (let i = 0; i < this.player.inventory.length; i++) {
          const st = this.player.inventory[i];
          if (st && st.count > 0) {
            giftedId = st.id;
            if (this.mode !== 'creative') {
              st.count -= 1;
              if (st.count <= 0) this.player.inventory[i] = null;
            }
            break;
          }
        }
      }
    }
    if (giftedId && isFlowerItemId(giftedId)) {
      this.applyAiBotFlowerGift(giftedId);
      audio.uiClick();
      const flowerLabel = ITEM_DEFS[giftedId]?.name ?? 'Bông hoa';
      this.showToast(`${this.aiBot.name} đã nhận ${flowerLabel} và cầm theo bên mình! (+16% thiện cảm)`);
      this.emitSnapshot(true);
      return;
    }
    const isSpecialGift =
      giftedId === 'golden_apple' ||
      giftedId === 'apple' ||
      giftedId === 'bread' ||
      giftedId === 'raw_fish';
    const gain = giftedId ? (isSpecialGift ? 14 : 9) : 5;
    this.aiBot.affection = adjustAiBotAffection(this.aiBot.affection, gain);
    this.aiBot.scoldCount = 0;
    this.aiBot.cryTimer = 0;
    this.aiBot.emote = 'heart';
    this.aiBot.emoteTimer = 2.6;
    this.aiBot.expression = 'heart';
    this.aiBot.reactionTimer = 3.2;
    this.aiBot.lastPlayerInteractAt = this.elapsed;
    this.aiBot.sadTriggered = false;
    this.aiBot.curiousTriggered = false;
    if (giftedId && ITEM_DEFS[giftedId]?.category === 'food') {
      this.aiBot.hunger = Math.min(20, (this.aiBot.hunger ?? 20) + 6);
      if (giftedId === 'boiled_water_cup' || giftedId === 'milk_bucket' || giftedId === 'apple') {
        this.aiBot.thirst = Math.min(20, (this.aiBot.thirst ?? 20) + 6);
      }
    }
    if (giftedId) {
      addBotInventoryItem(ensureBotInventory(this.aiBot), giftedId, 1);
      syncBotCollectedCountersFromInventory(this.aiBot);
      this.aiBot.heldItemId = giftedId;
    }
    this.aiBot.chatBubble = pickAiBotChatLine('gift', Math.random());
    this.aiBot.chatTimer = 4.0;
    if (this.aiBot.onGround) this.aiBot.vy = -8.8;
    this.spawnParticles(this.aiBot.x, this.aiBot.y - 1.5, '#fbbf24', 14, 3.6);
    this.spawnFloatingText(this.aiBot.x, this.aiBot.y - 2.2, `+${gain} ♥`, '#fde047');
    audio.uiClick();
    this.unlockAchievement('bot_friend');
    const itemLabel = giftedId ? (ITEM_DEFS[giftedId]?.name ?? giftedId) : 'lời khen ngọt ngào';
    this.showToast(`Đã tặng ${itemLabel} cho ${this.aiBot.name}! (+${gain}% thiện cảm)`);
    this.emitSnapshot(true);
  }

  chatWithAiBot(rawText: string) {
    if (!this.aiBot || !this.aiBot.enabled) return;
    const text = rawText.trim().slice(0, 180);
    if (!text) return;
    const bot = this.aiBot;
    if (!bot.chatHistory) bot.chatHistory = [];

    const pCol = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.x)));
    const pBiome = this.world.biomes[pCol] ?? 'plains';
    const pWeather =
      this.currentDimension === 'nether'
        ? 'clear'
        : resolveBiomeWeather(this.weather, pBiome, this.season, this.timeOfDay);
    const biomeLabels: Record<string, string> = {
      plains: 'đồng cỏ xanh',
      forest: 'khu rừng',
      cherry: 'rừng hoa anh đào',
      taiga: 'rừng thông lạnh',
      snowy: 'vùng tuyết trắng',
      snowy_plains: 'đồng tuyết',
      desert: 'sa mạc nắng nóng',
      savanna: 'thảo nguyên',
      jungle: 'rừng rậm nhiệt đới',
      swamp: 'đầm lầy',
      ocean: 'vùng biển',
      beach: 'bờ biển',
      mountain: 'vùng núi cao',
      nether: 'Địa ngục Nether',
    };
    const seasonLabels: Record<string, string> = {
      spring: 'xuân',
      summer: 'hạ',
      autumn: 'thu',
      winter: 'đông',
    };
    const weatherLabels: Record<string, string> = {
      clear: 'quang đãng nắng đẹp',
      rain: 'mưa rơi tí tách',
      thunder: 'mưa dông sấm sét',
      snow: 'tuyết rơi trắng xoá',
      monsoon: 'mưa rào lớn',
      rainbow_shower: 'mưa nắng có cầu vồng',
    };
    const timePhase =
      this.timeOfDay < 0.23
        ? 'sáng sớm'
        : this.timeOfDay < 0.45
          ? 'trưa nắng'
          : this.timeOfDay < 0.62
            ? 'chiều hoàng hôn'
            : this.timeOfDay < 0.85
              ? 'tối đầy sao'
              : 'rạng sáng';
    let nearAnimalName: string | null = null;
    for (const m of this.mobs) {
      if (m.deadTimer > 0 || !LAND_ANIMAL_KINDS.has(m.kind)) continue;
      if (Math.hypot(m.x - bot.x, m.y - bot.y) <= 10) {
        nearAnimalName = getMobDisplayName(m.kind);
        break;
      }
    }
    const nearHouse = Boolean(
      bot.houseComplete ||
        findNearestInteractiveFurniture((qx, qy) => this.getBlockAt(qx, qy), bot.x, bot.y, 12)
    );
    const hasWaterNear = Boolean(
      findNearestWaterFishingSpot((qx, qy) => this.getBlockAt(qx, qy), bot.x, bot.y, 12)
    );

    const now = Date.now();
    const res = buildAiBotChatReply(
      text,
      {
        name: bot.name,
        woodCollected: bot.woodCollected,
        fishCaught: bot.fishCaught,
        affection: bot.affection,
        activity: bot.activity,
        houseComplete: bot.houseComplete,
        houseProgressPct: bot.houseComplete ? 100 : 0,
        scoldCount: bot.scoldCount ?? 0,
        hunger: bot.hunger,
        thirst: bot.thirst,
        hp: bot.hp,
        isShivering: Boolean(bot.isShivering),
      },
      Math.random(),
      {
        biomeLabel: this.currentDimension === 'nether' ? 'Địa ngục Nether' : (biomeLabels[pBiome] ?? 'vùng đất này'),
        seasonLabel: seasonLabels[this.season] ?? this.season,
        weatherLabel: weatherLabels[pWeather] ?? 'dễ chịu',
        timePhase,
        nearAnimalName,
        nearHouse,
        hasWater: hasWaterNear,
      }
    );

    bot.chatHistory.push({
      id: `p-${now}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'player',
      text,
      intent: res.intent,
      at: now,
    });
    bot.chatHistory.push({
      id: `b-${now}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'bot',
      text: res.reply,
      intent: res.intent,
      at: now + 1,
    });
    if (bot.chatHistory.length > 24) {
      bot.chatHistory = bot.chatHistory.slice(-24);
    }

    if (res.intent === 'negative') {
      bot.scoldCount = (bot.scoldCount ?? 0) + 1;
      bot.reactionTimer = 4.2;
      if (res.shouldCry) {
        bot.cryTimer = 8.0;
        this.spawnParticles(bot.x, bot.y - 1.45, '#60a5fa', 10, 2.4);
        this.spawnFloatingText(bot.x, bot.y - 2.2, 'Huhu khóc rồi... 😭', '#93c5fd');
      } else {
        this.spawnFloatingText(bot.x, bot.y - 2.2, `${res.affectionDelta} ♥ Buồn rồi...`, '#fda4af');
      }
    } else if (res.resetsScold) {
      bot.scoldCount = 0;
      bot.cryTimer = 0;
    }

    if (!res.refused) {
      if (res.command) {
        bot.command = res.command;
        bot.fishingActive = false;
        bot.fishingHasBite = false;
        if (res.command === 'build_house') {
          const distToOldPlot =
            bot.houseOriginX !== null
              ? Math.hypot(bot.houseOriginX - this.player.x, (bot.houseOriginY ?? this.player.y) - this.player.y)
              : 0;
          if (bot.houseComplete || distToOldPlot > 16) {
            bot.houseComplete = false;
            bot.houseOriginX = null;
            bot.houseOriginY = null;
            bot.housePlanIndex = 0;
          }
        }
        bot.decisionTimer = 0.05;
      }
      if (res.activity) {
        bot.activity = res.activity;
        bot.sitting = false;
        bot.sleeping = false;
        if (res.activity === 'chop_wood') bot.heldItemId = 'wood_axe';
        else if (res.activity === 'build_house') bot.heldItemId = 'oak_planks';
        else if (res.activity === 'fish') bot.heldItemId = 'fishing_rod';
        else if (res.activity === 'combat_assist') bot.heldItemId = 'iron_sword';
        else if (res.activity === 'interact_furniture') {
          const normMsg = normalizeVietnameseText(text);
          let prefBlocks: BlockId[] | null = null;
          if (normMsg.includes('sofa')) prefBlocks = [BlockId.SOFA];
          else if (normMsg.includes('ghe')) prefBlocks = [BlockId.CHAIR, BlockId.SOFA];
          else if (normMsg.includes('tivi')) prefBlocks = [BlockId.TELEVISION];
          else if (normMsg.includes('tu lanh')) prefBlocks = [BlockId.FRIDGE];
          else if (normMsg.includes('bon tam') || normMsg.includes('di tam')) prefBlocks = [BlockId.BATHTUB, BlockId.SHOWER];
          else if (normMsg.includes('bon cau') || normMsg.includes('ve sinh')) prefBlocks = [BlockId.TOILET];
          else if (normMsg.includes('nhac')) {
            bot.chatBubble = 'Chỉ bạn mới đổi nhạc trên Hộp nhạc được thôi!';
            bot.chatTimer = 4.2;
            bot.decisionTimer = 3.5;
            this.showToast(`${bot.name}: "Chỉ bạn mới đổi nhạc trên Hộp nhạc được thôi!"`);
            return;
          }
          else if (normMsg.includes('den')) prefBlocks = [BlockId.LANTERN, BlockId.FLOOR_LAMP];
          else if (normMsg.includes('lo suoi')) prefBlocks = [BlockId.FIREPLACE];
          else if (normMsg.includes('sach')) prefBlocks = [BlockId.BOOKSHELF];
          else if (normMsg.includes('am sieu toc')) prefBlocks = [BlockId.ELECTRIC_KETTLE];
          else if (normMsg.includes('ly nuoc')) prefBlocks = [BlockId.WATER_CUP];
          else if (normMsg.includes('guong')) prefBlocks = [BlockId.BATH_MIRROR];
          else if (normMsg.includes('dong ho')) prefBlocks = [BlockId.WALL_CLOCK];
          else if (normMsg.includes('bon rua')) prefBlocks = [BlockId.SINK];
          else if (normMsg.includes('chau hoa')) prefBlocks = [BlockId.FLOWER_POT];
          else if (normMsg.includes('tranh')) prefBlocks = [BlockId.PAINTING];
          const fSpot = findNearestInteractiveFurniture((qx, qy) => this.getBlockAt(qx, qy), bot.x, bot.y, 24, prefBlocks);
          if (fSpot) {
            bot.furnitureTargetX = fSpot.x;
            bot.furnitureTargetY = fSpot.y;
            bot.furnitureTargetBlockId = fSpot.blockId;
            bot.furnitureCooldown = 0;
          }
          bot.decisionTimer = 5.0;
        } else if (res.activity === 'village_farmer_loot') {
          bot.villageGatherTimer = 0;
          bot.villageGatherDone = false;
          bot.decisionTimer = 10.0;
        } else if (res.activity === 'break_block') {
          const parsedBreak = parseBlockBreakRequest(text);
          if (!parsedBreak || parsedBreak.blockIds.length === 0) {
            bot.activity = 'follow';
            bot.breakTargetX = null;
            bot.breakTargetY = null;
            bot.breakTargetBlockId = null;
            bot.breakTargetName = null;
            res.reply = 'Bạn nói rõ tên block cần phá trong phạm vi 10 block nhé (ví dụ: phá block đất, đá, gỗ, cát...)!';
            bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
          } else {
            const targetTile = findTargetBlockForBot(
              (qx, qy) => this.getBlockAt(qx, qy),
              bot.x,
              bot.y,
              parsedBreak.blockIds,
              10
            );
            if (!targetTile) {
              bot.activity = 'follow';
              bot.breakTargetX = null;
              bot.breakTargetY = null;
              bot.breakTargetBlockId = null;
              bot.breakTargetName = null;
              res.reply = `Mình đã tìm kỹ quanh 10 block rồi nhưng không thấy ${parsedBreak.label} nào để phá cả!`;
              bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
            } else {
              bot.breakTargetX = targetTile.x;
              bot.breakTargetY = targetTile.y;
              bot.breakTargetBlockId = targetTile.blockId;
              bot.breakTargetName = BLOCK_DEFS[targetTile.blockId]?.name ?? parsedBreak.label;
              bot.breakTimer = 0;
              bot.heldItemId = selectBestBotTool(
                ensureBotInventory(bot),
                getRequiredToolForBlock(targetTile.blockId) ?? 'pickaxe'
              );
              bot.decisionTimer = 8.0;
              res.reply = `Tìm thấy ${bot.breakTargetName} trong phạm vi 10 block rồi! Mình chạy qua phá đúng khối đó ngay!`;
              bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
            }
          }
        } else if (res.activity === 'craft_request') {
          const parsedCraft = parseBotCraftRequest(text);
          if (!parsedCraft) {
            bot.activity = 'follow';
            bot.craftRequestTargetId = null;
            bot.craftRequestLabel = null;
            bot.craftRequestCount = 1;
            res.reply =
              'Bạn nói rõ tên vật phẩm cần mình làm nhé (ví dụ: làm giúp mình cuốc đá, rìu sắt, bàn chế tạo, bánh mì, cửa gỗ...)!';
            bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
          } else {
            const inv = ensureBotInventory(bot);
            const plan = planBotCraftFromInventory(inv, parsedCraft.itemId, parsedCraft.count);
            bot.craftRequestTargetId = parsedCraft.itemId;
            bot.craftRequestLabel = parsedCraft.label;
            bot.craftRequestCount = parsedCraft.count;
            bot.gatherTargetX = null;
            bot.gatherTargetY = null;
            bot.gatherTargetBlockId = null;
            bot.gatherTargetItemId = null;
            bot.gatherTimer = 0;
            bot.gatherReason = 'craft_request';
            bot.decisionTimer = 25.0;
            const usedSummary = plan.usedFromInventory
              .map((u) => `${u.count} ${ITEM_DEFS[u.id]?.name ?? u.id}`)
              .join(', ');
            if (plan.canCraftNow) {
              res.reply = usedSummary
                ? `Mình tận dụng ${usedSummary} trong túi (gồm đồ bạn đã cho) để chế tạo ${parsedCraft.count > 1 ? `${parsedCraft.count} ` : ''}${parsedCraft.label} ngay đây! 🛠️✨`
                : `Mình có đủ nguyên liệu rồi, bắt đầu chế tạo ${parsedCraft.count > 1 ? `${parsedCraft.count} ` : ''}${parsedCraft.label} ngay đây! 🛠️`;
            } else {
              const missSummary = plan.missingRaw
                .map((m) => `${m.count} ${ITEM_DEFS[m.id]?.name ?? m.id}`)
                .join(', ');
              res.reply = usedSummary
                ? `Mình tận dụng ${usedSummary} sẵn có, còn thiếu ${missSummary} nên mình tự đi tìm/đào rồi chế tạo ${parsedCraft.label} cho bạn ngay! ⛏️🪓`
                : `Mình chưa đủ nguyên liệu (thiếu ${missSummary}), để mình tự đi đào/chặt gom đủ rồi chế tạo ${parsedCraft.label} giúp bạn nhé! ⛏️🪓`;
            }
            bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
          }
        } else if (res.activity === 'attack_mob') {
          const parsedAttack = parseMobAttackRequest(text);
          let bestMob: MobEntity | null = null;
          let bestDist = Infinity;
          for (const m of this.mobs) {
            if (m.deadTimer > 0) continue;
            const d = Math.hypot(m.x - this.player.x, m.y - this.player.y);
            if (d > 42) continue;
            if (parsedAttack && parsedAttack.kinds.length > 0) {
              if (!parsedAttack.kinds.includes(m.kind)) continue;
            } else if (!m.hostile && !m.angry) {
              continue;
            }
            if (d < bestDist) {
              bestDist = d;
              bestMob = m;
            }
          }
          if (!bestMob && parsedAttack?.isGenericHostile) {
            for (const m of this.mobs) {
              if (m.deadTimer > 0) continue;
              const d = Math.hypot(m.x - this.player.x, m.y - this.player.y);
              if (d <= 20 && d < bestDist) {
                bestDist = d;
                bestMob = m;
              }
            }
          }
          if (!bestMob) {
            bot.activity = 'follow';
            bot.attackTargetMobId = null;
            const targetName = parsedAttack?.label ?? 'mục tiêu';
            res.reply = `Mình tìm quanh đây rồi mà chưa thấy ${targetName} nào gần để đánh cả!`;
            bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
          } else {
            bot.attackTargetMobId = bestMob.id;
            bot.heldItemId = 'iron_sword';
            bot.decisionTimer = 6.0;
            const mName = getMobDisplayName(bestMob.kind);
            res.reply = `Thấy ${mName} rồi! Mình lao tới đánh giúp bạn ngay đây! ⚔️`;
            bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
          }
        } else if (res.activity === 'tea_together') {
          const setupRes = this.setupAiBotTeaTable(bot);
          if (!setupRes.isFurniture) {
            res.reply = 'Quanh đây hơi chật chưa kê bàn được nên mình ngồi cạnh nhau trên cỏ đợi cậu ngồi rót trà chung nha! 🍵♥';
            bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
          } else if (setupRes.placedFurniture) {
            res.reply = 'Mình kê xong 2 ghế gỗ và 1 bàn trà ở giữa rồi nè! Cậu ngồi vào ghế đối diện để mình rót trà uống chung nha! 🍵♥';
            bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
          } else {
            res.reply = 'Có sẵn bộ bàn trà 2 ghế rồi nè! Mình ngồi đợi cậu ngồi vào ghế đối diện rồi rót trà ấm nha! 🍵♥';
            bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
          }
          bot.teaPhase = 'seek_seat';
          bot.teaRitualTimer = 0;
          bot.heldItemId = 'electric_kettle';
          bot.decisionTimer = 25.0;
        } else if (res.activity === 'stay') {
          bot.vx = 0;
        }
      }
      if (res.intent === 'fish_help') {
        const inv = ensureBotInventory(bot);
        const fishIds = ['cooked_fish', 'cooked_salmon', 'raw_fish', 'raw_salmon', 'tropical_fish'];
        let givenLabel = '';
        let totalGiven = 0;
        for (const fid of fishIds) {
          const have = countBotInventoryItem(inv, fid);
          if (have <= 0) continue;
          const giveQty = Math.min(3 - totalGiven, have);
          if (giveQty <= 0) break;
          consumeBotInventoryItem(inv, fid, giveQty);
          addItemToInventory(this.player.inventory, fid, giveQty);
          const fName = ITEM_DEFS[fid]?.name ?? 'Cá';
          givenLabel = givenLabel ? `${givenLabel}, ${giveQty} ${fName}` : `${giveQty} ${fName}`;
          totalGiven += giveQty;
          if (totalGiven >= 3) break;
        }
        if (totalGiven > 0) {
          res.reply = `Mình gửi bạn ${givenLabel} nè! Ăn ngon miệng nhé! 🐟`;
          bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
          this.spawnFloatingText(this.player.x, this.player.y - 2.1, `+${givenLabel}! 🐟`, '#7dd3fc');
          this.spawnParticles(bot.x, bot.y - 1.3, '#7dd3fc', 10, 2.8);
        } else {
          bot.activity = 'fish';
          bot.command = 'fish';
          bot.heldItemId = 'fishing_rod';
          bot.fishingActive = false;
          bot.fishingHasBite = false;
          bot.decisionTimer = 18.0;
          res.reply = 'Mình chưa có cá sẵn trong túi, chờ chút mình ra bờ ao câu về cho bạn liền nha! 🎣';
          bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
        }
      } else if (res.intent === 'sit_chair') {
        const chairSpot = findNearestInteractiveFurniture(
          (qx, qy) => this.getBlockAt(qx, qy),
          bot.x,
          bot.y,
          24,
          [BlockId.CHAIR, BlockId.SOFA]
        );
        if (chairSpot) {
          bot.activity = 'interact_furniture';
          bot.furnitureTargetX = chairSpot.x;
          bot.furnitureTargetY = chairSpot.y;
          bot.furnitureTargetBlockId = chairSpot.blockId;
          bot.furnitureCooldown = 0;
          bot.decisionTimer = 14.0;
        } else {
          bot.activity = 'follow';
          bot.furnitureTargetX = null;
          bot.furnitureTargetY = null;
          bot.furnitureTargetBlockId = null;
          res.reply = 'Quanh đây chưa thấy chiếc ghế hay sofa nào gần để ngồi cả! Bạn đặt ghế giúp mình nhé 🪑';
          bot.chatHistory[bot.chatHistory.length - 1].text = res.reply;
        }
      }
      bot.facing = this.player.x >= bot.x ? 1 : -1;
    } else {
      bot.facing = this.player.x >= bot.x ? -1 : 1;
      bot.reactionTimer = 3.4;
    }

    bot.expression = res.expression;
    if (res.expression === 'giggle' || res.expression === 'heart' || res.expression === 'blush') {
      bot.reactionTimer = 3.6;
    }
    bot.lastPlayerInteractAt = this.elapsed;
    bot.sadTriggered = false;
    bot.curiousTriggered = false;
    if (res.emote) {
      bot.emote = res.emote;
      bot.emoteTimer = 2.6;
    }
    bot.affection = adjustAiBotAffection(bot.affection, res.affectionDelta);
    bot.chatBubble = res.reply;
    bot.chatTimer = 4.8;
    this.unlockAchievement('bot_friend');
    if (
      !res.refused &&
      bot.onGround &&
      (res.intent === 'play' ||
        res.intent === 'compliment' ||
        res.intent === 'thank' ||
        res.intent === 'encourage' ||
        res.intent === 'reconcile' ||
        res.intent === 'greet')
    ) {
      bot.vy = -7.8;
    }

    if (!res.refused && res.giftToPlayer) {
      addItemToInventory(this.player.inventory, res.giftToPlayer.id, res.giftToPlayer.count);
      if (res.intent === 'wood_help' && bot.woodCollected > 0) {
        bot.woodCollected = Math.max(0, bot.woodCollected - res.giftToPlayer.count);
      }
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 2.1,
        `+${res.giftToPlayer.label}`,
        '#fde047'
      );
      this.spawnParticles(bot.x, bot.y - 1.3, '#fde047', 10, 2.8);
    } else if (res.affectionDelta >= 4) {
      this.spawnParticles(bot.x, bot.y - 1.4, '#ff7aa2', 11, 3.0);
    }

    audio.uiClick();
    this.showToast(`${bot.name}: ${res.reply}`);
    this.emitSnapshot(true);
  }

  setSelectedHousePreset(preset: HousePresetId) {
    this.selectedHousePreset = preset;
    const meta = getHousePresetMeta(preset);
    audio.uiClick();
    this.showToast(`Đã chọn mẫu nhà: ${meta.name} — nhấn xuống đất để dựng!`);
    this.emitSnapshot(true);
  }

  useMagicHammerAt(rawTx: number, rawTy: number): boolean {
    if (!this.world || !this.player) return false;
    const tx = Math.max(12, Math.min(this.world.width - 13, Math.floor(rawTx)));
    let anchorY = Math.max(14, Math.min(WORLD_H - 6, Math.floor(rawTy)));

    const clickedBlk = inBounds(tx, anchorY) ? this.getBlockAt(tx, anchorY) : BlockId.AIR;
    if (!BLOCK_DEFS[clickedBlk]?.solid) {
      let foundSolid = false;
      for (let dy = 1; dy <= 10; dy++) {
        if (inBounds(tx, anchorY + dy) && BLOCK_DEFS[this.getBlockAt(tx, anchorY + dy)]?.solid) {
          anchorY = anchorY + dy;
          foundSolid = true;
          break;
        }
      }
      if (!foundSolid) {
        anchorY = Math.max(14, Math.min(WORLD_H - 6, Math.round(this.player.y)));
      }
    } else {
      // Snap upward to the surface top if user clicked deep underground near surface
      while (anchorY > 14 && inBounds(tx, anchorY - 1) && BLOCK_DEFS[this.getBlockAt(tx, anchorY - 1)]?.solid) {
        anchorY -= 1;
      }
    }

    if (!this.world.furnitureStates) this.world.furnitureStates = {};
    if (!this.world.placedLogs) this.world.placedLogs = {};
    if (!this.world.builtHouses) this.world.builtHouses = [];

    const candidateBounds = computeHouseCandidateBounds(
      this.selectedHousePreset,
      tx,
      anchorY,
      this.world.width,
      WORLD_H
    );
    const overlapCheck = doesHouseOverlapExisting({
      bounds: candidateBounds,
      width: this.world.width,
      height: WORLD_H,
      tiles: this.world.tiles,
      builtHouses: this.world.builtHouses,
      extraSpacing: 1,
    });
    if (overlapCheck.overlap) {
      audio.uiClick();
      this.spawnFloatingText(tx + 0.5, anchorY - 2.4, '⚠️ Không thể xây đè lên nhà khác!', '#fda4af');
      this.showToast('Vị trí này đè hoặc quá sát ngôi nhà khác! Hãy di chuyển ra chỗ trống hơn để dùng Búa thần kì.');
      return false;
    }

    const result = buildFavoriteHouseAt({
      preset: this.selectedHousePreset,
      centerX: tx,
      anchorGroundY: anchorY,
      width: this.world.width,
      height: WORLD_H,
      tiles: this.world.tiles,
      walls: this.world.walls,
      chests: this.world.chests,
      furnaces: this.world.furnaces,
      furnitureStates: this.world.furnitureStates,
      placedLogs: this.world.placedLogs,
    });
    this.world.builtHouses.push({
      preset: result.preset,
      leftX: result.leftX,
      rightX: result.rightX,
      groundY: result.groundY,
      roofTopY: result.roofTopY,
    });

    for (const c of result.changedTiles) {
      const fSt = this.world.furnitureStates?.[`${c.x},${c.y}`];
      this.syncTileUpdate(c.x, c.y, c.tile, this.currentDimension, fSt !== undefined ? { furnitureState: fSt } : undefined);
    }

    // Safely place player / nearby mobs above foundation if overlapping footprint
    if (this.player.x >= result.leftX - 1.5 && this.player.x <= result.rightX + 1.5 && this.player.y > result.groundY) {
      this.player.y = result.groundY;
      this.player.vy = 0;
      this.player.onGround = true;
    }
    for (const mob of this.mobs) {
      if (mob.deadTimer > 0) continue;
      if (mob.x >= result.leftX - 1 && mob.x <= result.rightX + 1 && mob.y > result.groundY) {
        mob.y = result.groundY;
        mob.vy = 0;
        mob.onGround = true;
      }
    }

    const meta = getHousePresetMeta(this.selectedHousePreset);
    this.player.swingTimer = this.player.swingDuration;
    this.spawnParticles((result.leftX + result.rightX) * 0.5, result.groundY - 2.5, '#fde047', 22, 6.2);
    this.spawnParticles((result.leftX + result.rightX) * 0.5, result.roofTopY + 1, '#f472b6', 16, 5.4);
    this.spawnFloatingText(tx + 0.5, result.groundY - 4.2, `✨ ${meta.name}!`, '#fef08a');
    if (this.aiBot && this.aiBot.enabled) {
      const bot = this.aiBot;
      bot.facing = tx + 0.5 >= bot.x ? 1 : -1;
      bot.expression = 'surprised';
      bot.emote = 'cheer';
      bot.emoteTimer = 3.0;
      bot.chatBubble = pickAiBotChatLine('house_amazed', Math.random());
      bot.chatTimer = 5.0;
      bot.affection = adjustAiBotAffection(bot.affection, 3);
      bot.lastPlayerInteractAt = this.elapsed;
      bot.sadTriggered = false;
      bot.curiousTriggered = false;
      if (bot.onGround) bot.vy = -8.6;
      this.spawnParticles(bot.x, bot.y - 1.5, '#fde047', 12, 3.2);
      this.spawnFloatingText(bot.x, bot.y - 2.2, 'Oa! Nhà đẹp quá! ✨', '#fef08a');
    }
    audio.craft();
    this.unlockAchievement('builder');
    this.showToast(`Đã dựng xong ${meta.name} với đầy đủ nội thất!`);
    this.emitSnapshot(true);
    return true;
  }

  private inviteAiBotToTea() {
    const bot = this.aiBot;
    if (!bot || !bot.enabled) return;
    const dist = Math.hypot(this.player.x - bot.x, this.player.y - bot.y);
    if (dist > 14) return;
    bot.facing = this.player.x >= bot.x ? 1 : -1;
    bot.teaTimer = 3.8;
    bot.reactionTimer = 3.8;
    bot.thirst = Math.min(20, (bot.thirst ?? 20) + 8);
    bot.hunger = Math.min(20, (bot.hunger ?? 20) + 2);
    bot.expression = 'heart';
    bot.emote = 'heart';
    bot.emoteTimer = 2.8;
    bot.chatBubble = pickAiBotChatLine('tea', Math.random());
    bot.chatTimer = 4.6;
    bot.affection = adjustAiBotAffection(bot.affection, 2.5);
    bot.lastPlayerInteractAt = this.elapsed;
    bot.sadTriggered = false;
    bot.curiousTriggered = false;
    this.spawnParticles(bot.x + bot.facing * 0.4, bot.y - 1.15, '#e0f2fe', 10, 2.2);
    this.spawnFloatingText(bot.x, bot.y - 2.15, '☕ Uống trà cùng bạn!', '#a5f3fc');
  }

  triggerFriendAction(actionId: FriendActionId, targetPeerId?: string | null) {
    if (!this.player) return;
    const def = getFriendActionDef(actionId);
    if (this.player.sleeping) this.player.sleeping = false;

    const sameDimPeers = this.remotePlayers.filter((rp) => rp.dimension === this.currentDimension);
    const chosenPeer = targetPeerId
      ? sameDimPeers.find((rp) => rp.id === targetPeerId) ?? null
      : sameDimPeers.sort(
          (a, b) =>
            Math.hypot(a.x - this.player.x, a.y - this.player.y) -
            Math.hypot(b.x - this.player.x, b.y - this.player.y)
        )[0] ?? null;

    this.player.emote = def.emote;
    this.player.emoteTimer = 2.9;
    this.player.expression = def.id === 'wave_friend' || def.id === 'high_five' ? 'happy' : 'heart';
    this.player.chatBubble = `${def.symbol} ${def.bubbleSelf}`;
    this.player.chatTimer = 3.2;

    if (chosenPeer) {
      this.player.facing = chosenPeer.x >= this.player.x ? 1 : -1;
      const midX = (this.player.x + chosenPeer.x) * 0.5;
      const midY = Math.min(this.player.y, chosenPeer.y) - 1.3;
      this.spawnParticles(midX, midY, def.particleColor, 14, 3.8);
      this.spawnParticles(chosenPeer.x, chosenPeer.y - 1.3, def.particleColor, 9, 2.8);
      this.peerChatBubbles.set(chosenPeer.id, { text: `${def.symbol} ${def.bubbleTarget}`, timer: 3.4 });
      this.spawnFloatingText(midX, midY - 0.5, `${def.symbol} ${def.label}`, def.particleColor);
      const chatText = formatFriendActionMessage(def.id, chosenPeer.name);
      if (this.mp.roomCode && !this.roomReconnecting) {
        this.mp.sendChatMessage(chatText, null);
      }
      this.showToast(`Đã ${def.verb} ${chosenPeer.name}!`);
    } else {
      this.spawnParticles(this.player.x, this.player.y - 1.4, def.particleColor, 12, 3.2);
      this.spawnFloatingText(this.player.x, this.player.y - 2.0, `${def.symbol} ${def.label}`, def.particleColor);
      if (this.mp.roomCode && !this.roomReconnecting) {
        this.mp.sendChatMessage(formatFriendActionMessage(def.id, 'mọi người'), null);
        this.showToast(`Đã gửi ${def.label.toLowerCase()} tới cả phòng!`);
      } else {
        this.showToast(`Đã diễn thử "${def.label}" — vào phòng chơi để tương tác cùng bạn bè!`);
      }
    }
    audio.uiClick();
    this.emitSnapshot(true);
  }

  openCharacterModal() {
    this.modal = { kind: 'character' };
    this.clearInputs();
    this.emitSnapshot(true);
  }

  hasSavedWorld(): boolean {
    if (this.getSavedMaps().length > 0) return true;
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  getSavedMaps(): MapSaveMeta[] {
    try {
      const raw = localStorage.getItem(MAPS_INDEX_KEY);
      if (raw) {
        const list = JSON.parse(raw) as MapSaveMeta[];
        if (Array.isArray(list)) {
          return list.sort((a, b) => b.updatedAt - a.updatedAt);
        }
      }
      // Migrate legacy v1 save seamlessly
      const legacy = localStorage.getItem(SAVE_KEY);
      if (legacy) {
        const parsed = JSON.parse(legacy) as SerializedSave;
        if (parsed?.tilesRle) {
          const id = 'map_legacy';
          const meta: MapSaveMeta = {
            id,
            name: 'Thế giới cũ',
            updatedAt: Date.now(),
            day: parsed.day ?? 1,
            season: parsed.season ?? getSeasonForDay(parsed.day ?? 1),
            weather: parsed.weather ?? 'clear',
            mode: parsed.mode ?? 'survival',
            seed: parsed.seed ?? 1,
          };
          localStorage.setItem(MAP_DATA_PREFIX + id, JSON.stringify({ ...parsed, id, name: meta.name, updatedAt: meta.updatedAt }));
          localStorage.setItem(MAPS_INDEX_KEY, JSON.stringify([meta]));
          return [meta];
        }
      }
      return [];
    } catch {
      return [];
    }
  }

  private createEmptyInventory(): (ItemStack | null)[] {
    return new Array(INVENTORY_SIZE).fill(null);
  }

  private populateStarterKit(_inv: (ItemStack | null)[], _mode: GameMode) {
    // Both Survival and Creative start clean without auto-dumping every item into the bag.
    // In Creative mode, players can pick any item they want from the Inventory catalog tab.
  }

  initNewWorld(mode: GameMode, enterPlaying = true, seed?: number | string, worldGenConfig?: Partial<WorldGenConfig>) {
    this.currentDimension = 'overworld';
    this.overworldCache = null;
    this.netherCache = null;
    this.pendingNetherTileDeltas.clear();
    this.pendingNetherContainers = { chests: {}, furnaces: {}, campfires: {}, furnitureStates: {} };
    const gen = generateWorld(seed, worldGenConfig);
    this.world = gen.world;
    if (!this.world.builtHouses) this.world.builtHouses = [];
    this.mobs = gen.initialMobs;
    this.nextEntityId = this.mobs.reduce((mx, m) => Math.max(mx, m.id), 100) + 1;
    this.drops = [];
    this.projectiles = [];
    this.ignitedTnts = [];
    this.mode = mode;
    this.peaceful = false;
    this.timeOfDay = 0.2;
    this.day = 1;
    this.season = worldGenConfig?.startSeason ?? getSeasonForDay(1);
    ensureVillageTeaTables(this.world);
    if (this.season === 'winter') {
      applyWinterNoelDecorations(this.world);
    } else {
      clearWinterNoelDecorations(this.world);
    }
    this.weather = worldGenConfig?.startWeather ?? 'clear';
    this.seasonTimer = SEASON_DURATION_SEC;
    this.weatherTimer = WEATHER_DURATION_SEC;
    this.fluidLevel.fill(0);
    this.mobVoiceCooldowns.clear();
    this.endermanWaterTimers.clear();
    this.playerAttackCooldown = 0;
    this.enderThrowHold = 0;
    this.lightningFlash = 0;
    this.activeMapId = `map_${Date.now()}`;
    this.activeMapName = `Thế giới #${this.world.seed % 1000}`;
    this.modal = null;
    this.miningProgress = 0;
    this.miningX = -1;
    this.miningY = -1;
    this.stats = { day: 1, blocksMined: 0, oresMined: 0, mobsDefeated: 0, tradesCompleted: 0 };

    const inv = this.createEmptyInventory();
    this.populateStarterKit(inv, mode);

    this.player = {
      x: this.world.spawnX,
      y: this.world.spawnY,
      vx: 0,
      vy: 0,
      w: 0.68,
      h: 1.78,
      facing: 1,
      onGround: true,
      inWater: false,
      inLava: false,
      onLadder: false,
      hp: 20,
      maxHp: 20,
      infiniteHp: false,
      hunger: 20,
      maxHunger: 20,
      thirst: MAX_THIRST,
      maxThirst: MAX_THIRST,
      dehydrationTimer: 0,
      oxygen: 10,
      maxOxygen: 10,
      saturation: 5,
      walkCycle: 0,
      swingTimer: 0,
      swingDuration: 0.28,
      hitFlash: 0,
      invulnTimer: 0,
      fallStartY: null,
      coyoteTimer: 0,
      jumpBuffer: 0,
      squashX: 1,
      squashY: 1,
      spawnX: this.world.spawnX,
      spawnY: this.world.spawnY,
      inventory: inv,
      armor: { helmet: null, chestplate: null, leggings: null, boots: null },
      selectedSlot: 0,
      isFlying: false,
      isSprinting: false,
      leanAngle: 0,
      sitting: false,
      stomachSickTimer: 0,
      stomachTickTimer: 0,
      sleeplessTimeSec: 0,
      lastSleptDay: 1,
      isFatigued: false,
      kettleWaterState: 'empty',
      kettleBoilProgress: 0,
      kettleAnimPhase: null,
      kettleAnimTimer: 0,
      appearance: { ...this.appearance },
    };

    this.drinkProgress = 0;
    this.drinkVisualTimer = 0;
    this.doubleTapSprint = false;
    this.camX = Math.max(0, this.world.spawnX - 10);
    this.camY = this.world.spawnY - 2;
    this.keys.clear();
    this.mouseLeftDown = false;
    this.mouseRightJustPressed = false;
    // Initialize customizable AI Companion Bot right beside the player
    this.aiBot = this.aiBotConfig.enabled
      ? createInitialAiBotState(this.aiBotConfig, this.world.spawnX + 2.4, this.world.spawnY)
      : null;

    if (enterPlaying) {
      this.screenState = 'playing';
      this.camX = Math.max(0, this.player.x - 10);
      this.camY = this.player.y - 2;
      this.showToast(
        mode === 'survival'
          ? 'Bắt đầu tay trắng! Giữ khối Đào · Chạm mục tiêu Tương tác · Chạm trống Đặt 360°.'
          : 'Chế độ Sáng tạo: Ấn 2× Space để bay · Cầm khối click chỗ trống để đặt 360°!'
      );
      this.syncBodyState();
      this.emitSnapshot(true);
    }
  }

  startGame(
    mode: GameMode,
    continueSave: boolean,
    seedInput?: string | number,
    fromUserGesture = true,
    aiBotConfig?: AiBotConfig,
    worldGenConfig?: Partial<WorldGenConfig>,
    worldName?: string,
    replaceMapId?: string
  ) {
    if (aiBotConfig) {
      this.aiBotConfig = sanitizeAiBotConfig(aiBotConfig);
    }
    this.blurActive();
    audio.playIntro(fromUserGesture);
    this.introPlayed = fromUserGesture;
    this.ambientMusicTimer = 2.0;
    this.sleepTransition.active = false;
    this.player.sleeping = false;
    this.player.sitting = false;
    this.player.headPitch = 0;
    if (continueSave) {
      const maps = this.getSavedMaps();
      if (maps.length > 0) {
        const topId = maps[0].id;
        let hasSync = false;
        try {
          hasSync = Boolean(localStorage.getItem(MAP_DATA_PREFIX + topId));
        } catch {
          hasSync = false;
        }
        if (hasSync) {
          void this.loadMapById(topId);
          return;
        }
        const loadedQuick = this.tryLoadSaveObject();
        if (loadedQuick && loadedQuick.id === topId) {
          this.applySave(loadedQuick);
          this.mode = loadedQuick.mode ?? mode;
          this.screenState = 'playing';
          this.modal = null;
          this.camX = this.player.x;
          this.camY = this.player.y - 2;
          this.clearInputs();
          this.focusCanvas();
          this.syncBodyState();
          this.showToast(`Đã tiếp tục Ngày ${this.day} · Mùa ${SEASON_LABELS[this.season]}`);
          this.emitSnapshot(true);
          return;
        }
        void this.loadMapById(topId);
        return;
      }
      const loaded = this.tryLoadSaveObject();
      if (loaded) {
        this.applySave(loaded);
        this.mode = loaded.mode ?? mode;
        this.screenState = 'playing';
        this.modal = null;
        this.camX = this.player.x;
        this.camY = this.player.y - 2;
        this.clearInputs();
        this.focusCanvas();
        this.syncBodyState();
        this.showToast(`Đã tiếp tục Ngày ${this.day} · Mùa ${SEASON_LABELS[this.season]}`);
        this.emitSnapshot(true);
        return;
      }
    }
    this.initNewWorld(mode, true, seedInput, worldGenConfig);
    if (replaceMapId) {
      this.activeMapId = replaceMapId;
    }
    if (worldName && worldName.trim()) {
      this.activeMapName = worldName.trim().slice(0, 32);
    }
    this.focusCanvas();
    this.saveWorld(false);
  }

  handleAccidentalBack() {
    if (this.modal) {
      this.modal = null;
      this.emitSnapshot(true);
      return;
    }
    if (this.screenState === 'playing') {
      this.screenState = 'paused';
      this.clearInputs();
      this.syncBodyState();
      this.showToast('Đã chặn thoát nhầm! Chọn "Về màn hình chính" để thoát.');
      this.emitSnapshot(true);
    }
  }

  openMapsModal() {
    this.modal = { kind: 'maps' };
    this.clearInputs();
    this.emitSnapshot(true);
  }

  openSettingsModal() {
    this.modal = { kind: 'settings' };
    this.clearInputs();
    this.emitSnapshot(true);
  }

  openAchievementsModal() {
    this.modal = { kind: 'achievements' };
    audio.uiClick();
    this.clearInputs();
    this.emitSnapshot(true);
  }

  private unlockAchievement(id: string) {
    const res = unlockAchievementInList(this.unlockedAchievements, id);
    if (!res.unlocked) return;
    this.unlockedAchievements = res.next;
    saveUnlockedAchievements(res.next);
    this.achievementBanner = {
      id: res.unlocked.id,
      title: res.unlocked.title,
      description: res.unlocked.description,
      icon: res.unlocked.icon,
    };
    this.achievementBannerTimer = 4.5;
    audio.achievementUnlock();
    this.emitSnapshot(true);
  }

  openRoomModal() {
    this.roomError = null;
    this.modal = { kind: 'room' };
    this.clearInputs();
    this.emitSnapshot(true);
  }

  getPendingRoomCode(): string | null {
    return this.pendingRoomJoinCode;
  }

  setMultiplayerServerUrl(wsUrl: string) {
    saveActiveServerUrl(wsUrl);
    this.mp.setServerUrl(wsUrl);
    this.emitSnapshot(true);
  }

  createMultiplayerRoom(
    playerName: string,
    mode: GameMode,
    opts?: { roomName?: string; persistent247?: boolean; seed?: number; peaceful?: boolean }
  ) {
    this.roomError = null;
    if (opts?.peaceful !== undefined) {
      this.peaceful = opts.peaceful;
    }
    if (this.screenState !== 'playing' || opts?.seed !== undefined) {
      this.initNewWorld(mode, true, opts?.seed !== undefined ? String(opts.seed) : undefined);
    } else {
      if (this.currentDimension === 'nether') {
        this.switchDimension('overworld', Math.floor(this.world.spawnX), Math.floor(this.world.spawnY));
      }
      if (mode !== this.mode) {
        this.setMode(mode);
      }
    }
    this.playerName = savePlayerName(playerName, this.appearance.gender);
    this.mp.createRoom({
      name: this.playerName,
      mode: this.mode,
      seed: this.world.seed,
      peaceful: this.peaceful,
      timeOfDay: this.timeOfDay,
      day: this.day,
      season: this.season,
      weather: this.weather,
      roomName: opts?.roomName,
      persistent247: opts?.persistent247,
    });
    this.emitSnapshot(true);
  }

  joinMultiplayerRoom(roomCode: string, playerName: string) {
    this.roomError = null;
    this.pendingRoomJoinCode = null;
    this.playerName = savePlayerName(playerName, this.appearance.gender);
    this.mp.joinRoom(roomCode, this.playerName);
    this.emitSnapshot(true);
  }

  leaveMultiplayerRoom() {
    this.voiceChat.disable();
    this.mp.leaveRoom();
    this.roomError = null;
    this.showToast('Đã rời phòng chơi mạng.');
    this.emitSnapshot(true);
  }

  sendRoomChat(text: string, targetId?: string | null) {
    const clean = text.trim();
    if (!clean) return;
    if (!this.mp.roomCode) {
      // Allow local thought bubble even when offline!
      this.player.chatBubble = clean.slice(0, 120);
      this.player.chatTimer = 5.0;
      this.emitSnapshot(true);
      return;
    }
    if (this.roomReconnecting) {
      this.showToast('Chưa thể gửi tin nhắn khi đang mất kết nối.');
      return;
    }
    this.player.chatBubble = clean.slice(0, 120);
    this.player.chatTimer = 5.5;
    this.mp.sendChatMessage(clean, targetId || null);
  }

  async toggleVoiceMic() {
    if (!this.mp.roomCode) return;
    if (this.voiceMicEnabled) {
      this.voiceChat.disable();
    } else {
      const peerIds = this.roomPeers.map((p) => p.id).filter((id) => id !== this.mp.playerId);
      await this.voiceChat.enable(peerIds);
    }
    this.emitSnapshot(true);
  }

  toggleVoiceMute() {
    if (!this.voiceMicEnabled) return;
    this.voiceChat.toggleMute();
    this.emitSnapshot(true);
  }

  private syncCurrentWorldBaselineToHost() {
    this.metaSyncAccum = 0;
    this.roomSyncReady = !this.roomReconnecting;
    if (!this.mp.roomCode || !this.mp.isHost || this.roomReconnecting) return;
    this.mp.sendWorldMeta({
      timeOfDay: this.timeOfDay,
      day: this.day,
      season: this.season,
      weather: this.weather,
      peaceful: this.peaceful,
      mode: this.mode,
    });
  }

  private syncRoomPeers(peers: RemotePlayerState[]) {
    const prevCount = this.roomPeers.length;
    this.roomPeers = peers.map((p) => ({
      id: p.id,
      name: p.name,
      dimension: p.dimension === 'nether' ? 'nether' : 'overworld',
      isHost: Boolean(p.isHost),
    }));
    this.remotePlayers = peers.filter((p) => p.id !== this.mp.playerId);
    const activePeerIds = this.roomPeers.map((p) => p.id);
    this.voiceChat.syncPeers(activePeerIds);
    if (prevCount !== this.roomPeers.length) {
      this.emitSnapshot(true);
    }
  }

  private getDimensionWorld(dim: DimensionId): WorldData | null {
    if (dim === this.currentDimension) return this.world;
    return dim === 'overworld' ? (this.overworldCache?.world ?? null) : (this.netherCache?.world ?? null);
  }

  private handleRoomJoined(roomCode: string, isHost: boolean, roomState: RoomStatePayload) {
    this.roomError = null;
    this.pendingRoomJoinCode = null;
    this.roomReconnecting = false;
    this.roomSyncReady = false;
    this.voiceChat.setMyPlayerId(this.mp.playerId);

    applyRoomWorldSync(roomState, isHost, {
      getCurrentSeed: () => this.world.seed,
      rebuildWorld: (seed, mode) => {
        // Keep the existing rAF loop running smoothly — only swap world data when Client seed differs
        this.initNewWorld(mode, true, seed);
      },
      applyOverworldTile: (tx, ty, blockVal) => {
        const ow = this.getDimensionWorld('overworld');
        if (ow && tx >= 0 && tx < ow.width && ty >= 0 && ty < WORLD_H) {
          ow.tiles[ty * ow.width + tx] = blockVal;
        }
      },
      applyNetherTile: (tx, ty, blockVal) => {
        const nt = this.getDimensionWorld('nether');
        if (nt && tx >= 0 && tx < nt.width && ty >= 0 && ty < WORLD_H) {
          nt.tiles[ty * nt.width + tx] = blockVal;
        } else {
          this.pendingNetherTileDeltas.set(`${tx},${ty}`, blockVal);
        }
      },
      mergeChests: (dim, incoming) => {
        const target = this.getDimensionWorld(dim);
        if (target) {
          target.chests = mergeContainerStates(target.chests, incoming);
        } else if (dim === 'nether') {
          this.pendingNetherContainers.chests = mergeContainerStates(this.pendingNetherContainers.chests, incoming);
        }
      },
      mergeFurnaces: (dim, incoming) => {
        const target = this.getDimensionWorld(dim);
        if (target) {
          target.furnaces = mergeContainerStates(target.furnaces, incoming);
        } else if (dim === 'nether') {
          this.pendingNetherContainers.furnaces = mergeContainerStates(this.pendingNetherContainers.furnaces, incoming);
        }
      },
      mergeCampfires: (dim, incoming) => {
        const target = this.getDimensionWorld(dim);
        if (target) {
          target.campfires = mergeContainerStates(target.campfires, incoming);
        } else if (dim === 'nether') {
          this.pendingNetherContainers.campfires = mergeContainerStates(this.pendingNetherContainers.campfires, incoming);
        }
      },
      mergeFurnitureStates: (dim, incoming) => {
        const target = this.getDimensionWorld(dim);
        if (target) {
          target.furnitureStates = mergeContainerStates(target.furnitureStates, incoming);
        } else if (dim === 'nether') {
          this.pendingNetherContainers.furnitureStates = mergeContainerStates(
            this.pendingNetherContainers.furnitureStates,
            incoming
          );
        }
      },
      applyEnvironment: (env) => {
        if (typeof env.peaceful === 'boolean') this.peaceful = env.peaceful;
        if (typeof env.timeOfDay === 'number' && Number.isFinite(env.timeOfDay)) this.timeOfDay = env.timeOfDay;
        if (typeof env.day === 'number' && Number.isFinite(env.day)) {
          this.day = env.day;
          this.stats.day = env.day;
        }
        if (env.season) this.season = env.season;
        if (env.weather) this.weather = env.weather;
        else if (typeof env.day === 'number') this.season = getSeasonForDay(this.day);
        if (env.mode && !isHost) this.mode = env.mode;
      },
      applyPlayerSpawn: (spawn) => {
        if (!isHost && spawn) {
          const sx = Math.max(1, Math.min(this.world.width - 2, spawn.x));
          const sy = Math.max(1, Math.min(WORLD_H - 2, spawn.y));
          this.player.x = sx;
          this.player.y = sy;
          this.player.spawnX = sx;
          this.player.spawnY = sy;
        } else if (!isHost && syncResultShouldCenterCamera(this.world)) {
          this.camX = Math.max(0, this.world.spawnX - 10);
          this.camY = this.world.spawnY - 2;
        }
      },
    });

    this.activeMapName = `Phòng ${roomCode}`;
    this.screenState = 'playing';
    if (isHost) {
      this.metaSyncAccum = 0;
    }

    this.roomSyncReady = true;
    this.syncRoomPeers(roomState?.peers ?? []);
    this.modal = null;
    this.clearInputs();
    this.focusCanvas();
    this.syncBodyState();
    this.showToast(
      isHost
        ? `Đã tạo phòng ${roomCode}! Chia sẻ mã hoặc link cho bạn bè cùng chơi.`
        : `Đã tham gia phòng ${roomCode}!`
    );
    this.emitSnapshot(true);
  }

  private applyRemoteTileSet(
    dim: DimensionId,
    tx: number,
    ty: number,
    block: number,
    chest?: unknown,
    furnace?: unknown,
    furnitureState?: number,
    campfire?: unknown
  ) {
    const targetDim = dim === 'nether' ? 'nether' : 'overworld';
    const targetWorld =
      targetDim === this.currentDimension
        ? this.world
        : targetDim === 'overworld'
          ? this.overworldCache?.world
          : this.netherCache?.world;
    const targetFluid =
      targetDim === this.currentDimension
        ? this.fluidLevel
        : targetDim === 'overworld'
          ? this.overworldCache?.fluidLevel
          : this.netherCache?.fluidLevel;

    if (!targetWorld) {
      if (targetDim === 'nether') {
        const key = `${tx},${ty}`;
        this.pendingNetherTileDeltas.set(key, block);
        if (chest && typeof chest === 'object') {
          this.pendingNetherContainers.chests[key] = chest as ChestState;
        } else if (chest === null || block !== BlockId.CHEST) {
          delete this.pendingNetherContainers.chests[key];
        }
        if (furnace && typeof furnace === 'object') {
          this.pendingNetherContainers.furnaces[key] = furnace as FurnaceState;
        } else if (furnace === null || block !== BlockId.FURNACE) {
          delete this.pendingNetherContainers.furnaces[key];
        }
        if (campfire && typeof campfire === 'object') {
          this.pendingNetherContainers.campfires[key] = campfire as CampfireState;
        } else if (campfire === null || block !== BlockId.CAMPFIRE) {
          delete this.pendingNetherContainers.campfires[key];
        }
        if (typeof furnitureState === 'number' && Number.isFinite(furnitureState)) {
          this.pendingNetherContainers.furnitureStates[key] = Math.floor(furnitureState);
        }
      }
      return;
    }

    if (tx >= 0 && tx < targetWorld.width && ty >= 0 && ty < WORLD_H) {
      const idx = ty * targetWorld.width + tx;
      targetWorld.tiles[idx] = block;
      if (targetFluid) targetFluid[idx] = 0;
      const key = `${tx},${ty}`;
      if (chest && typeof chest === 'object') {
        targetWorld.chests[key] = chest as ChestState;
      } else if (block !== BlockId.CHEST) {
        delete targetWorld.chests[key];
      }
      if (furnace && typeof furnace === 'object') {
        targetWorld.furnaces[key] = furnace as FurnaceState;
      } else if (block !== BlockId.FURNACE) {
        delete targetWorld.furnaces[key];
      }
      if (campfire && typeof campfire === 'object') {
        targetWorld.campfires = mergeContainerStates(targetWorld.campfires, { [key]: campfire as CampfireState });
      } else if (block !== BlockId.CAMPFIRE && targetWorld.campfires) {
        delete targetWorld.campfires[key];
      }
      if (typeof furnitureState === 'number' && Number.isFinite(furnitureState)) {
        targetWorld.furnitureStates = mergeContainerStates(targetWorld.furnitureStates, {
          [key]: Math.floor(furnitureState),
        });
      }
    }
  }

  private syncTileUpdate(
    tx: number,
    ty: number,
    block: BlockId,
    dim: DimensionId = this.currentDimension,
    extra?: { chest?: unknown; furnace?: unknown; furnitureState?: number; campfire?: unknown }
  ) {
    if (!this.mp.roomCode) return;
    if (!this.roomSyncReady || this.roomReconnecting || !this.mp.canWriteWorldDelta()) return;
    this.mp.sendTileUpdate({
      dim,
      x: tx,
      y: ty,
      block,
      ...(extra ?? {}),
    });
  }

  respawnPlayer() {
    this.blurActive();
    // Always respawn in the Overworld at the nearest valid sleeping bed
    if (this.currentDimension !== 'overworld') {
      this.switchDimension('overworld', Math.round(this.player.spawnX), Math.round(this.player.spawnY), true);
    }
    const bedSpot = findNearestBedRespawn(
      this.player.x,
      this.player.y,
      this.player.spawnX,
      this.player.spawnY,
      this.world.width,
      WORLD_H,
      (x, y) => this.getBlockAt(x, y)
    );
    this.player.spawnX = bedSpot.x;
    this.player.spawnY = bedSpot.y;
    this.player.x = bedSpot.x;
    this.player.y = bedSpot.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.hp = this.player.maxHp;
    this.player.hunger = this.player.maxHunger;
    this.player.thirst = this.player.maxThirst;
    this.player.dehydrationTimer = 0;
    this.player.oxygen = this.player.maxOxygen;
    this.player.invulnTimer = 2.0;
    this.hotExposure = 0;
    this.coldExposure = 0;
    this.isDizzy = false;
    this.dizzyLevel = 0;
    this.isShivering = false;
    this.shiverLevel = 0;
    this.coldHypothermiaTimer = 0;
    this.coldDamageTickTimer = 0;
    this.player.isShivering = false;
    this.player.stomachSickTimer = 0;
    this.player.stomachTickTimer = 0;
    this.player.sleeplessTimeSec = 0;
    this.player.lastSleptDay = this.day;
    this.player.isFatigued = false;
    this.player.kettleAnimPhase = null;
    this.player.kettleAnimTimer = 0;
    this.player.fallStartY = null;
    this.player.isSprinting = false;
    this.player.leanAngle = 0;
    this.camX = this.player.x;
    this.camY = this.player.y - 2;
    this.modal = null;
    this.screenState = 'playing';
    this.clearInputs();
    this.focusCanvas();
    this.syncBodyState();
    this.showToast(
      bedSpot.foundBed ? 'Bạn đã hồi sinh tại nơi ngủ gần nhất!' : 'Bạn đã hồi sinh tại điểm xuất phát!'
    );
    this.emitSnapshot(true);
  }

  setMode(mode: GameMode) {
    this.mode = mode;
    if (mode === 'creative') {
      this.player.hp = this.player.maxHp;
      this.player.hunger = this.player.maxHunger;
      this.player.thirst = this.player.maxThirst;
      this.player.dehydrationTimer = 0;
      this.showToast('Đã bật chế độ Sáng tạo (mở Túi đồ để lấy vật phẩm, 2× Space để bay)');
    } else {
      this.player.isFlying = false;
      this.showToast('Đã bật chế độ Sinh tồn');
    }
    this.emitSnapshot(true);
  }

  giveCreativeItem(itemId: string, single = false, targetSlot?: number | null) {
    if (this.mode !== 'creative') return;
    const def = ITEM_DEFS[itemId];
    if (!def) return;
    const amount = single || def.maxStack === 1 ? 1 : def.maxStack;
    if (
      targetSlot !== undefined &&
      targetSlot !== null &&
      targetSlot >= 0 &&
      targetSlot < this.player.inventory.length &&
      !this.player.inventory[targetSlot]
    ) {
      this.player.inventory[targetSlot] = { id: itemId, count: amount };
      audio.pickup();
      this.showToast(`Đã lấy ${amount}× ${def.name}`);
      this.emitSnapshot(true);
      return;
    }
    const rem = addItemToInventory(this.player.inventory, itemId, amount);
    if (rem < amount) {
      audio.pickup();
      this.showToast(`Đã lấy ${amount - rem}× ${def.name}`);
      this.emitSnapshot(true);
    } else {
      this.showToast('Túi đồ đã đầy!');
    }
  }

  clearInventorySlot(slotIdx: number) {
    if (this.mode !== 'creative') return;
    if (slotIdx < 0 || slotIdx >= this.player.inventory.length) return;
    if (!this.player.inventory[slotIdx]) return;
    this.player.inventory[slotIdx] = null;
    audio.uiClick();
    this.showToast('Đã xóa ô đồ!');
    this.emitSnapshot(true);
  }

  togglePeaceful() {
    this.setPeaceful(!this.peaceful);
  }

  setPeaceful(next: boolean) {
    this.peaceful = next;
    if (next) {
      // Remove all hostile mobs & hostile projectiles immediately (Minecraft Peaceful rule)
      this.mobs = this.mobs.filter((m) => !m.hostile);
      for (const m of this.mobs) {
        if (m.angry) m.angry = false;
      }
      this.projectiles = this.projectiles.filter((p) => p.fromPlayer);
      if (this.player) {
        this.player.hunger = this.player.maxHunger;
        this.player.thirst = this.player.maxThirst;
        this.player.dehydrationTimer = 0;
      }
      this.showToast('Đã bật chế độ Bình yên (quái vật biến mất, không tụt đói).');
    } else {
      this.showToast('Đã tắt chế độ Bình yên (quái vật hoạt động bình thường).');
    }
    this.saveWorld(false);
    this.emitSnapshot(true);
  }

  togglePause() {
    if (this.modal) {
      this.modal = null;
      this.emitSnapshot(true);
      return;
    }
    if (this.screenState === 'playing') {
      this.screenState = 'paused';
      audio.stopMountainWind();
      this.clearInputs();
      this.syncBodyState();
      this.emitSnapshot(true);
    } else if (this.screenState === 'paused') {
      this.screenState = 'playing';
      this.blurActive();
      this.clearInputs();
      this.focusCanvas();
      this.syncBodyState();
      this.emitSnapshot(true);
    }
  }

  goToTitle() {
    this.saveWorld(false);
    audio.stopMountainWind();
    audio.stopMusicBox(true);
    this.modal = null;
    this.screenState = 'title';
    this.clearInputs();
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  isPlayerFlyingKite(): boolean {
    const held = this.player.inventory[this.player.selectedSlot];
    return Boolean(
      held?.id === 'kite' &&
        !this.kiteStowed &&
        !this.player.sleeping &&
        !this.player.crawling
    );
  }

  adjustPlayerKiteHeight(delta: number) {
    if (!this.isPlayerFlyingKite()) return;
    const next = adjustKiteHeight(this.kiteHeight, delta);
    if (next !== this.kiteHeight) {
      this.kiteHeight = next;
      this.emitSnapshot(true);
    }
  }

  stopFlyingKite() {
    if (this.player.inventory[this.player.selectedSlot]?.id !== 'kite') return;
    this.kiteStowed = true;
    audio.uiClick();
    this.showToast('Đã thu diều — bạn có thể đổi ô khác.');
    this.emitSnapshot(true);
  }

  startFlyingKite() {
    if (this.player.inventory[this.player.selectedSlot]?.id !== 'kite') return;
    this.kiteStowed = false;
    audio.uiClick();
    this.showToast('Đang thả diều! Lăn con quay để chỉnh độ cao, chạm bất kỳ đâu để cột dây.');
    this.emitSnapshot(true);
  }

  private tieKiteAtWorldPos(wx: number, wy: number): boolean {
    if (!this.isPlayerFlyingKite()) return false;
    const clampedX = Math.max(0.5, Math.min(this.world.width - 0.5, wx));
    const clampedY = Math.max(1.5, Math.min(WORLD_H - 0.5, wy));
    if (!this.world.tetheredKites) this.world.tetheredKites = [];
    const kiteId = this.nextTetheredKiteId++;
    this.world.tetheredKites.push({
      id: kiteId,
      x: clampedX,
      y: clampedY,
      height: this.kiteHeight,
      facing: this.player.facing,
      colorSet: kiteId % 3,
    });
    if (this.mode !== 'creative') {
      const slot = this.player.inventory[this.player.selectedSlot];
      if (slot && slot.id === 'kite') {
        slot.count -= 1;
        if (slot.count <= 0) {
          this.player.inventory[this.player.selectedSlot] = null;
        }
      }
    }
    this.kiteStowed = true;
    audio.uiClick();
    this.spawnParticles(clampedX, clampedY, '#fef08a', 6, 2.2);
    this.spawnFloatingText(clampedX, clampedY - 0.6, 'Đã cột dây diều!', '#fef08a');
    this.showToast('Đã cột dây diều! Chạm vào nút dây để gỡ và thu lại.');
    this.saveWorld(false);
    this.emitSnapshot(true);
    return true;
  }

  tieKiteAtPlayer() {
    this.tieKiteAtWorldPos(this.player.x + this.player.facing * 0.45, this.player.y - 0.25);
  }

  selectSlot(idx: number) {
    if (idx >= 0 && idx < 9) {
      if (idx !== this.player.selectedSlot && !canSwitchHotbarSlot(this.isPlayerFlyingKite())) {
        this.showToast('Đang thả diều — hãy cột dây hoặc bấm Thu diều trước khi đổi ô!');
        return;
      }
      if (idx !== this.player.selectedSlot) {
        this.kiteStowed = false;
      }
      this.player.selectedSlot = idx;
      this.miningProgress = 0;
      this.eatProgress = 0;
      this.emitSnapshot(true);
    }
  }

  openInventory() {
    if (this.screenState !== 'playing') return;
    if (this.modal?.kind === 'inventory') {
      this.modal = null;
    } else {
      this.modal = { kind: 'inventory', nearTable: this.isNearBlock(BlockId.CRAFTING_TABLE, 4.2) };
      this.clearInputs();
    }
    this.emitSnapshot(true);
  }

  closeModal() {
    if (this.modal?.kind === 'chest' && this.world?.furnitureStates) {
      const [kx, ky] = this.modal.key.split(',').map(Number);
      if (Number.isFinite(kx) && Number.isFinite(ky) && this.getBlockAt(kx, ky) === BlockId.FRIDGE) {
        this.world.furnitureStates[this.modal.key] = 0; // gently close fridge door!
      }
    }
    this.modal = null;
    this.blurActive();
    this.clearInputs();
    this.focusCanvas();
    this.emitSnapshot(true);
  }

  craft(recipeId: string) {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    const nearTable =
      this.mode === 'creative' ||
      (this.modal?.kind === 'inventory' && this.modal.nearTable) ||
      this.isNearBlock(BlockId.CRAFTING_TABLE, 4.2);

    const preview = buildCraftingTablePlacement(
      this.player.inventory,
      recipe,
      nearTable,
      (id) => ITEM_DEFS[id]?.name ?? id
    );
    if (!preview.canCraftNow) {
      if (preview.warningText) {
        this.showToast(preview.warningText);
      }
      audio.uiClick();
      this.emitSnapshot(true);
      return;
    }

    if (craftRecipe(this.player.inventory, recipe, nearTable)) {
      audio.craft();
      if (recipe.id === 'crafting_table' || recipe.output.id === 'crafting_table') {
        this.unlockAchievement('craft_bench');
      } else if (
        recipe.output.id === 'chess_table' ||
        recipe.output.id === 'table' ||
        recipe.output.id === 'chair' ||
        recipe.output.id === 'sofa'
      ) {
        this.unlockAchievement('builder');
      }
      const name = ITEM_DEFS[recipe.output.id]?.name ?? recipe.output.id;
      this.showToast(`Đã chế tạo ${recipe.output.count}x ${name}`);
      this.emitSnapshot(true);
    } else {
      this.showToast('Túi đồ đã đầy, không thể nhận thêm vật phẩm vừa chế tạo!');
      this.emitSnapshot(true);
    }
  }

  equipOrMoveSlot(slotIndex: number) {
    const item = this.player.inventory[slotIndex];
    if (!item) return;
    const def = ITEM_DEFS[item.id];
    if (def?.armorSlot) {
      const slot = def.armorSlot;
      const prev = this.player.armor[slot];
      this.player.armor[slot] = { id: item.id, count: 1 };
      this.player.inventory[slotIndex] = prev;
      if (slot === 'helmet' && prev?.id === 'headphones' && item.id !== 'headphones' && this.headphoneMusicActive) {
        this.headphoneMusicActive = false;
        audio.stopHeadphoneMusic(true);
      }
      audio.uiClick();
      this.emitSnapshot(true);
      return;
    }
    // Quick-move seamlessly between backpack and hotbar (fills empty slot or stacks first!)
    const isHotbar = slotIndex < 9;
    const rangeStart = isHotbar ? 9 : 0;
    const rangeEnd = isHotbar ? 36 : 9;
    const maxStack = def?.maxStack ?? 64;
    // 1. Try merging into existing matching stack in target zone
    for (let i = rangeStart; i < rangeEnd; i++) {
      const dst = this.player.inventory[i];
      if (dst && dst.id === item.id && dst.count < maxStack) {
        const take = Math.min(item.count, maxStack - dst.count);
        dst.count += take;
        item.count -= take;
        if (item.count <= 0) {
          this.player.inventory[slotIndex] = null;
          audio.uiClick();
          this.emitSnapshot(true);
          return;
        }
      }
    }
    // 2. Try first empty slot in target zone
    for (let i = rangeStart; i < rangeEnd; i++) {
      if (!this.player.inventory[i]) {
        this.player.inventory[i] = item;
        this.player.inventory[slotIndex] = null;
        audio.uiClick();
        this.emitSnapshot(true);
        return;
      }
    }
    // 3. Fallback: swap with active hotbar slot when moving from backpack
    if (!isHotbar) {
      const target = this.player.selectedSlot;
      const temp = this.player.inventory[target];
      this.player.inventory[target] = item;
      this.player.inventory[slotIndex] = temp;
      audio.uiClick();
      this.emitSnapshot(true);
    }
  }

  /** Flexibly move, swap, merge/stack, or split-half between ANY two inventory/hotbar slots. */
  moveInventorySlot(fromIdx: number, toIdx: number, splitHalf = false) {
    if (fromIdx === toIdx) return;
    if (fromIdx < 0 || fromIdx >= 36 || toIdx < 0 || toIdx >= 36) return;
    const src = this.player.inventory[fromIdx];
    if (!src) return;
    const dst = this.player.inventory[toIdx];
    const maxStack = ITEM_DEFS[src.id]?.maxStack ?? 64;

    if (splitHalf && src.count > 1) {
      const moveCount = Math.ceil(src.count / 2);
      if (!dst) {
        this.player.inventory[toIdx] = { id: src.id, count: moveCount };
        src.count -= moveCount;
        audio.uiClick();
        this.emitSnapshot(true);
        return;
      }
      if (dst.id === src.id && dst.count < maxStack) {
        const take = Math.min(moveCount, maxStack - dst.count);
        dst.count += take;
        src.count -= take;
        if (src.count <= 0) this.player.inventory[fromIdx] = null;
        audio.uiClick();
        this.emitSnapshot(true);
        return;
      }
      return;
    }

    if (!dst) {
      this.player.inventory[toIdx] = src;
      this.player.inventory[fromIdx] = null;
    } else if (dst.id === src.id && dst.count < maxStack) {
      const take = Math.min(src.count, maxStack - dst.count);
      dst.count += take;
      src.count -= take;
      if (src.count <= 0) this.player.inventory[fromIdx] = null;
    } else {
      // Swap any two slots (hotbar <-> hotbar, backpack <-> backpack, hotbar <-> backpack)
      this.player.inventory[toIdx] = src;
      this.player.inventory[fromIdx] = dst;
    }
    audio.uiClick();
    this.emitSnapshot(true);
  }

  /** Compact, merge identical stacks, and neatly sort backpack slots (9..35). */
  sortInventoryBackpack() {
    const merged: { id: ItemStack['id']; count: number }[] = [];
    for (let i = 9; i < 36; i++) {
      const st = this.player.inventory[i];
      if (!st) continue;
      let rem = st.count;
      const maxStack = ITEM_DEFS[st.id]?.maxStack ?? 64;
      for (const m of merged) {
        if (m.id === st.id && m.count < maxStack) {
          const take = Math.min(rem, maxStack - m.count);
          m.count += take;
          rem -= take;
          if (rem <= 0) break;
        }
      }
      while (rem > 0) {
        const chunk = Math.min(rem, maxStack);
        merged.push({ id: st.id, count: chunk });
        rem -= chunk;
      }
    }
    merged.sort((a, b) => {
      const na = ITEM_DEFS[a.id]?.name ?? a.id;
      const nb = ITEM_DEFS[b.id]?.name ?? b.id;
      return na.localeCompare(nb, 'vi');
    });
    for (let i = 9; i < 36; i++) {
      this.player.inventory[i] = merged[i - 9] ?? null;
    }
    audio.uiClick();
    this.showToast('Đã sắp xếp ba lô!');
    this.emitSnapshot(true);
  }

  /** Drop one item or full stack from an inventory slot into the world. */
  dropInventorySlot(slotIdx: number, single = false) {
    const src = this.player.inventory[slotIdx];
    if (!src) return;
    const dropCount = single ? 1 : src.count;
    if (this.mode === 'creative' && !single) {
      const throwSpec = computeCreativeDropThrow(this.player.facing, this.player.x, this.player.y);
      this.drops.push({
        id: this.nextEntityId++,
        x: throwSpec.x,
        y: throwSpec.y,
        vx: throwSpec.vx,
        vy: throwSpec.vy,
        item: { id: src.id, count: dropCount },
        age: 0,
        pickupDelay: throwSpec.pickupDelay,
        creativeThrow: true,
        hasLeftPickupZone: false,
      });
      src.count -= dropCount;
      if (src.count <= 0) this.player.inventory[slotIdx] = null;
      audio.uiClick();
      this.notifyAiBotPlayerAction('throw_item');
      this.showToast('Đã vứt sạch vật phẩm ra xa — chạy lại để nhặt!');
      this.emitSnapshot(true);
      return;
    }
    // In survival mode, throw item ~6 blocks ahead so player can clearly toss & walk over to pick back up!
    const throwSpec = computeSurvivalDropThrow(this.player.facing, this.player.x, this.player.y);
    this.drops.push({
      id: this.nextEntityId++,
      x: throwSpec.x,
      y: throwSpec.y,
      vx: throwSpec.vx,
      vy: throwSpec.vy,
      item: { id: src.id, count: dropCount },
      age: 0,
      pickupDelay: throwSpec.pickupDelay,
      creativeThrow: throwSpec.creativeThrow,
      hasLeftPickupZone: throwSpec.hasLeftPickupZone,
    });
    src.count -= dropCount;
    if (src.count <= 0) this.player.inventory[slotIdx] = null;
    audio.uiClick();
    this.notifyAiBotPlayerAction('throw_item');
    this.showToast('Đã ném vật phẩm ra xa ~6 khối! Chạy lại để nhặt nhé.');
    this.emitSnapshot(true);
  }

  unequipArmor(slot: ArmorSlot) {
    const eq = this.player.armor[slot];
    if (!eq) return;
    const rem = addItemToInventory(this.player.inventory, eq.id, 1);
    if (rem === 0) {
      this.player.armor[slot] = null;
      if (slot === 'helmet' && eq.id === 'headphones' && this.headphoneMusicActive) {
        this.headphoneMusicActive = false;
        audio.stopHeadphoneMusic(true);
        this.showToast('Đã tháo tai nghe — dừng phát nhạc cá nhân.');
      }
      audio.uiClick();
      this.emitSnapshot(true);
    } else {
      this.showToast('Túi đồ đã đầy!');
    }
  }

  equipArmorFromDrag(
    targetSlot: ArmorSlot,
    source: { fromSlotIdx?: number | null; creativeItemId?: string | null }
  ) {
    const slotLabelMap: Record<ArmorSlot, string> = {
      helmet: 'Đầu',
      chestplate: 'Thân',
      leggings: 'Chân',
      boots: 'Tay / Giày',
    };
    const fromIdx = source.fromSlotIdx ?? null;
    const itemId =
      fromIdx !== null && fromIdx >= 0 && fromIdx < 36
        ? this.player.inventory[fromIdx]?.id
        : this.mode === 'creative'
          ? source.creativeItemId ?? null
          : null;
    if (!itemId) return;
    const def = ITEM_DEFS[itemId];
    if (!def?.armorSlot) {
      this.showToast(`${def?.name ?? itemId} không thể mặc lên người!`);
      return;
    }
    if (def.armorSlot !== targetSlot) {
      this.showToast(`${def.name} dùng cho ô ${slotLabelMap[def.armorSlot]}, hãy kéo vào đúng vị trí!`);
      return;
    }
    const prev = this.player.armor[targetSlot];
    if (fromIdx !== null && fromIdx >= 0 && fromIdx < 36) {
      const stack = this.player.inventory[fromIdx];
      if (!stack) return;
      this.player.armor[targetSlot] = { id: itemId, count: 1 };
      if (stack.count > 1) {
        stack.count -= 1;
        if (prev) addItemToInventory(this.player.inventory, prev.id, 1);
      } else {
        this.player.inventory[fromIdx] = prev;
      }
    } else if (this.mode === 'creative') {
      this.player.armor[targetSlot] = { id: itemId, count: 1 };
    }
    if (targetSlot === 'helmet' && prev?.id === 'headphones' && itemId !== 'headphones' && this.headphoneMusicActive) {
      this.headphoneMusicActive = false;
      audio.stopHeadphoneMusic(true);
    }
    audio.uiClick();
    this.spawnParticles(this.player.x, this.player.y - 1.1, '#fde047', 6, 2.2);
    this.showToast(`Đã trang bị ${def.name} vào ô ${slotLabelMap[targetSlot]}!`);
    this.emitSnapshot(true);
  }

  swapHotbarSlotWith(fromIdx: number, toIdx: number) {
    if (fromIdx === toIdx) return;
    const tmp = this.player.inventory[fromIdx];
    this.player.inventory[fromIdx] = this.player.inventory[toIdx];
    this.player.inventory[toIdx] = tmp;
    this.emitSnapshot(true);
  }

  transferFurnace(kind: 'input' | 'fuel' | 'take_output', itemIdx?: number) {
    if (this.modal?.kind !== 'furnace') return;
    const f = this.getOrCreateFurnace(this.modal.key);
    if (kind === 'take_output') {
      if (!f.output) return;
      const rem = addItemToInventory(this.player.inventory, f.output.id, f.output.count);
      if (rem === 0) f.output = null;
      else f.output.count = rem;
      audio.pickup();
      this.unlockAchievement('first_smelt');
    } else if (itemIdx !== undefined) {
      const src = this.player.inventory[itemIdx];
      if (!src) return;
      const cur = f[kind];
      if (!cur) {
        f[kind] = { ...src };
        this.player.inventory[itemIdx] = null;
      } else if (cur.id === src.id && cur.count < 64) {
        const take = Math.min(64 - cur.count, src.count);
        cur.count += take;
        src.count -= take;
        if (src.count <= 0) this.player.inventory[itemIdx] = null;
      } else {
        this.player.inventory[itemIdx] = cur;
        f[kind] = { ...src };
      }
      audio.uiClick();
    }
    if (this.mp.roomCode) {
      const [fxStr, fyStr] = this.modal.key.split(',');
      this.syncTileUpdate(Number(fxStr), Number(fyStr), BlockId.FURNACE, this.currentDimension, {
        furnace: f,
      });
    }
    this.emitSnapshot(true);
  }

  transferChest(direction: 'to_chest' | 'to_player', idx: number) {
    if (this.modal?.kind !== 'chest') return;
    const chest = this.world.chests[this.modal.key];
    if (!chest) return;
    if (direction === 'to_chest') {
      const item = this.player.inventory[idx];
      if (!item) return;
      const rem = addItemToInventory(chest.items, item.id, item.count);
      this.player.inventory[idx] = rem > 0 ? { id: item.id, count: rem } : null;
      audio.uiClick();
    } else {
      const item = chest.items[idx];
      if (!item) return;
      const rem = addItemToInventory(this.player.inventory, item.id, item.count);
      chest.items[idx] = rem > 0 ? { id: item.id, count: rem } : null;
      audio.pickup();
    }
    if (this.mp.roomCode) {
      const [cxStr, cyStr] = this.modal.key.split(',');
      this.syncTileUpdate(Number(cxStr), Number(cyStr), BlockId.CHEST, this.currentDimension, {
        chest,
      });
    }
    this.emitSnapshot(true);
  }

  tradeWithVillager(tradeId: string) {
    if (this.modal?.kind !== 'trade') return;
    const mobId = this.modal.mobId;
    const v = this.mobs.find((m) => m.id === mobId);
    if (!v || !v.trades) return;
    const trade = v.trades.find((t) => t.id === tradeId);
    if (!trade) return;
    if (executeTrade(this.player.inventory, trade)) {
      audio.trade();
      this.stats.tradesCompleted += 1;
      this.unlockAchievement('explorer');
      const recv = ITEM_DEFS[trade.receive.id]?.name ?? trade.receive.id;
      this.showToast(`Đã đổi lấy ${trade.receive.count}x ${recv}!`);
      this.spawnParticles(v.x, v.y - 1.4, '#46e679', 10, 4);
      this.emitSnapshot(true);
    } else {
      this.showToast('Không đủ vật phẩm hoặc túi đầy.');
    }
  }

  toggleCrawl(desired?: boolean) {
    if (this.screenState !== 'playing' || this.modal || this.player.sleeping) return;
    if (desired === undefined) {
      const currentPose = this.player.crawling ? 'crawl' : this.player.sitting ? 'sit' : 'stand';
      const nextPose = stepPlayerPose(currentPose);
      if (nextPose === 'sit') {
        if (this.player.crawling) {
          const canStand = canStandUpFromCrawl({
            x: this.player.x,
            y: this.player.y,
            w: this.player.w,
            getBlock: (tx, ty) => this.getBlockAt(tx, ty),
          });
          if (!canStand) {
            this.showToast('Trần thấp, không thể ngồi dậy!');
            return;
          }
        }
        this.player.sitting = true;
        this.player.crawling = false;
        this.player.h = PLAYER_STAND_HEIGHT;
        this.player.isSprinting = false;
        this.doubleTapSprint = false;
        this.player.vx = 0;
        this.player.squashX = 1.12;
        this.player.squashY = 0.86;
        this.emitSnapshot(true);
        return;
      }
      if (nextPose === 'crawl') {
        this.player.sitting = false;
        this.player.crawling = true;
        this.player.h = PLAYER_CRAWL_HEIGHT;
        this.player.isSprinting = false;
        this.doubleTapSprint = false;
        this.player.squashX = 1.18;
        this.player.squashY = 0.72;
        this.notifyAiBotPlayerAction('crawl');
        this.emitSnapshot(true);
        return;
      }
      // nextPose === 'stand'
      if (this.player.crawling) {
        const canStand = canStandUpFromCrawl({
          x: this.player.x,
          y: this.player.y,
          w: this.player.w,
          getBlock: (tx, ty) => this.getBlockAt(tx, ty),
        });
        if (!canStand) {
          this.showToast('Trần thấp, không thể đứng dậy!');
          return;
        }
      }
      this.player.sitting = false;
      this.player.crawling = false;
      this.player.h = PLAYER_STAND_HEIGHT;
      this.player.squashX = 0.88;
      this.player.squashY = 1.14;
      this.emitSnapshot(true);
      return;
    }

    if (desired) {
      if (!this.player.crawling) {
        this.player.sitting = false;
        this.player.crawling = true;
        this.player.h = PLAYER_CRAWL_HEIGHT;
        this.player.isSprinting = false;
        this.doubleTapSprint = false;
        this.player.squashX = 1.18;
        this.player.squashY = 0.72;
        this.notifyAiBotPlayerAction('crawl');
        this.emitSnapshot(true);
      }
    } else if (this.player.crawling || this.player.sitting) {
      if (this.player.crawling) {
        const canStand = canStandUpFromCrawl({
          x: this.player.x,
          y: this.player.y,
          w: this.player.w,
          getBlock: (tx, ty) => this.getBlockAt(tx, ty),
        });
        if (!canStand) {
          this.showToast('Trần thấp, không thể đứng dậy!');
          return;
        }
      }
      this.player.sitting = false;
      this.player.crawling = false;
      this.player.h = PLAYER_STAND_HEIGHT;
      this.player.squashX = 0.88;
      this.player.squashY = 1.14;
      this.emitSnapshot(true);
    }
  }

  setTouchControl(control: 'left' | 'right' | 'jump' | 'attack' | 'crawl', active: boolean) {
    if (control === 'left' || control === 'right') {
      const wasActive = control === 'left' ? this.touchLeft : this.touchRight;
      if (control === 'left') this.touchLeft = active;
      else this.touchRight = active;
      if (active && !wasActive) {
        const dir: -1 | 1 = control === 'left' ? -1 : 1;
        const now = performance.now();
        if (this.lastMoveTapDir === dir && now - this.lastMoveTapTime <= 320 && now - this.lastMoveTapTime > 20) {
          this.doubleTapSprint = true;
        }
        this.lastMoveTapDir = dir;
        this.lastMoveTapTime = now;
      }
      return;
    }
    if (control === 'crawl') {
      this.touchCrawl = active;
      if (active && !this.player.inWater && !this.player.onLadder) {
        this.toggleCrawl();
      }
      return;
    }
    if (control === 'jump') {
      if (active && !this.touchJump) {
        this.handleJumpTap();
      }
      this.touchJump = active;
    }
    if (control === 'attack') {
      this.touchAttack = active;
      if (active) {
        this.usedKeyboardAim = true;
      }
    }
  }

  setFishingReelHeld(held: boolean) {
    this.fishingReelHeld = Boolean(held);
  }

  cancelFishing() {
    if (!this.fishing) return;
    this.fishing = null;
    this.fishingReelHeld = false;
    this.emitSnapshot(true);
  }

  attachBaitToFishingRod(): boolean {
    if (this.rodBaited) {
      this.showToast('Cần câu đã gắn mồi rồi! Hãy quăng xuống mặt nước có cá.');
      return true;
    }
    if (this.mode !== 'creative' && countItem(this.player.inventory, 'fishing_bait') <= 0) {
      this.showToast('Chưa có Mồi câu cá! Hãy đào đất hoặc cỏ để tìm mồi.');
      return false;
    }
    if (this.mode === 'survival') {
      consumeItem(this.player.inventory, 'fishing_bait', 1);
    }
    this.rodBaited = true;
    this.spawnFloatingText(this.player.x, this.player.y - 1.85, 'Đã gắn mồi!', '#ffd166');
    this.showToast('Đã gắn mồi vào cần câu! Chạm mặt nước để quăng cần.');
    audio.uiClick();
    this.emitSnapshot(true);
    return true;
  }

  interactNearest() {
    if (this.screenState !== 'playing' || this.modal) return;
    const held = this.player.inventory[this.player.selectedSlot];

    // 1. Nearby villager (wake & trade) or animal interaction (shear sheep, milk cow, tame/sit pet)
    const v = this.getNearbyVillager(MAX_REACH);
    if (v) {
      if (v.sleeping) {
        v.sleeping = false;
        v.wakeTimer = 8;
        this.showToast(`Đã đánh thức ${v.villagerName ?? 'Dân làng'}!`);
      }
      this.modal = { kind: 'trade', mobId: v.id };
      this.clearInputs();
      this.emitSnapshot(true);
      return;
    }
    for (const m of this.mobs) {
      if (m.deadTimer > 0) continue;
      if (Math.hypot(m.x - this.player.x, m.y - this.player.y) > MAX_REACH) continue;
      if (this.tryInteractMob(m, held)) return;
    }

    // 2. Nearby interactive block (furnace, table, chest, bed, door, ripe wheat, bookshelf, tnt)
    const px = Math.floor(this.player.x);
    const py = Math.floor(this.player.y - 0.8);
    let best: { x: number; y: number; dist: number; kind: string } | null = null;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const tx = px + dx;
        const ty = py + dy;
        if (!inBounds(tx, ty)) continue;
        const b = this.world.tiles[tileIndex(tx, ty)] as BlockId;
        const inter = BLOCK_DEFS[b]?.interactive;
        if (inter) {
          const d = Math.hypot(tx + 0.5 - this.player.x, ty + 0.5 - (this.player.y - 0.8));
          if (!best || d < best.dist) best = { x: tx, y: ty, dist: d, kind: inter };
        }
      }
    }
    if (best) {
      this.interactBlock(best.x, best.y);
      return;
    }

    // 3. Drink nearby water when thirsty
    const nearbyWater = this.findNearbyWaterTile();
    if (nearbyWater && this.player.thirst < this.player.maxThirst - 0.5) {
      if (this.tryDrinkWaterFrom(nearbyWater.x, nearbyWater.y, 7)) return;
    }

    // 4. Held utility items (compass, clock, bow)
    if (this.tryUseHeldUtility(held)) return;

    // 5. Separate Interact button never opens the backpack — guide user politely
    const heldDef = held ? ITEM_DEFS[held.id] : undefined;
    if (heldDef?.category === 'food') {
      this.showToast('Giữ màn hình / chuột trái khi cầm thực phẩm để ăn!');
    } else {
      this.showToast('Không có đồ vật, nước hoặc dân làng nào ở gần để tương tác.');
    }
    this.emitSnapshot(true);
  }

  private buildSaveObject(id: string, name: string): SerializedSave {
    const overworldData =
      this.currentDimension === 'overworld'
        ? {
            world: this.world,
            mobs: this.mobs,
          }
        : this.overworldCache ?? { world: this.world, mobs: this.mobs };

    const netherData =
      this.currentDimension === 'nether'
        ? {
            world: this.world,
            mobs: this.mobs,
          }
        : this.netherCache;

    return {
      version: 2,
      id,
      name,
      updatedAt: Date.now(),
      seed: overworldData.world.seed,
      width: overworldData.world.width,
      mode: this.mode,
      peaceful: this.peaceful,
      timeOfDay: this.timeOfDay,
      day: this.day,
      season: this.season,
      weather: this.weather,
      seasonTimer: this.seasonTimer,
      weatherTimer: this.weatherTimer,
      tilesRle: encodeRle(overworldData.world.tiles),
      wallsRle: encodeRle(overworldData.world.walls),
      biomes: overworldData.world.biomes,
      villageX: overworldData.world.villageX,
      villageY: overworldData.world.villageY,
      player: {
        x: this.player.x,
        y: this.player.y,
        hp: this.player.hp,
        hunger: this.player.hunger,
        thirst: this.player.thirst,
        oxygen: this.player.oxygen,
        spawnX: this.player.spawnX,
        spawnY: this.player.spawnY,
        selectedSlot: this.player.selectedSlot,
        inventory: this.player.inventory,
        armor: this.player.armor,
        sleeplessTimeSec: this.player.sleeplessTimeSec ?? 0,
        lastSleptDay: this.player.lastSleptDay ?? this.day,
        stomachSickTimer: this.player.stomachSickTimer ?? 0,
        kettleWaterState: this.player.kettleWaterState ?? 'empty',
      },
      furnaces: overworldData.world.furnaces,
      chests: overworldData.world.chests,
      campfires: overworldData.world.campfires ?? {},
      furnitureStates: overworldData.world.furnitureStates ?? {},
      kettleTimers: overworldData.world.kettleTimers ?? {},
      saplingGrowth: overworldData.world.saplingGrowth ?? {},
      placedLogs: overworldData.world.placedLogs ?? {},
      villagePlan: overworldData.world.villagePlan ?? [],
      bearCaches: overworldData.world.bearCaches ?? [],
      builtHouses: overworldData.world.builtHouses ?? [],
      tetheredKites: overworldData.world.tetheredKites ?? [],
      mobs: (() => {
        const alive = overworldData.mobs.filter((m) => m.deadTimer <= 0);
        const keepAlways = alive.filter(
          (m) => m.kind === 'villager' || m.kind === 'iron_golem' || m.tamed || isAquaticSpecies(m.kind)
        );
        const others = alive.filter(
          (m) => !(m.kind === 'villager' || m.kind === 'iron_golem' || m.tamed || isAquaticSpecies(m.kind))
        );
        return [...keepAlways, ...others].slice(0, 140);
      })(),
      stats: { ...this.stats },
      currentDimension: this.currentDimension,
      netherSave: netherData
        ? {
            width: netherData.world.width,
            tilesRle: encodeRle(netherData.world.tiles),
            wallsRle: encodeRle(netherData.world.walls),
            spawnX: netherData.world.spawnX,
            spawnY: netherData.world.spawnY,
            furnaces: netherData.world.furnaces,
            chests: netherData.world.chests,
            mobs: netherData.mobs.filter((m) => m.deadTimer <= 0).slice(0, 40),
          }
        : undefined,
      aiBotConfig: sanitizeAiBotConfig(this.aiBotConfig),
      worldGenConfig: overworldData.world.worldGenConfig,
      aiBotState: this.aiBot
        ? {
            ...this.aiBot,
            appearance: { ...this.aiBot.appearance },
            armor: {
              helmet: this.aiBot.armor?.helmet ? { ...this.aiBot.armor.helmet } : null,
              chestplate: this.aiBot.armor?.chestplate ? { ...this.aiBot.armor.chestplate } : null,
              leggings: this.aiBot.armor?.leggings ? { ...this.aiBot.armor.leggings } : null,
              boots: this.aiBot.armor?.boots ? { ...this.aiBot.armor.boots } : null,
            },
          }
        : null,
    };
  }

  saveMapAs(rawName: string): boolean {
    const cleanName = rawName.trim().slice(0, 32) || this.activeMapName || `Bản đồ #${this.world.seed % 1000}`;
    const maps = this.getSavedMaps();
    // Unlimited map saves: reuse active id if same name, otherwise create a brand-new slot
    const existingByName = maps.find((m) => m.name.toLowerCase() === cleanName.toLowerCase());
    const id = existingByName ? existingByName.id : `map_${Date.now()}`;
    this.activeMapId = id;
    this.activeMapName = cleanName;
    return this.persistMapSlot(id, cleanName, true);
  }

  saveWorld(notify = true) {
    const id = this.activeMapId ?? `map_${Date.now()}`;
    this.activeMapId = id;
    this.persistMapSlot(id, this.activeMapName, notify);
  }

  private persistMapSlot(id: string, name: string, notify: boolean): boolean {
    try {
      const save = this.buildSaveObject(id, name);
      const meta: MapSaveMeta = {
        id,
        name,
        updatedAt: save.updatedAt ?? Date.now(),
        day: save.day,
        season: save.season ?? this.season,
        weather: save.weather ?? this.weather,
        mode: save.mode,
        seed: save.seed,
        worldGenConfig: save.worldGenConfig,
      };
      const maps = this.getSavedMaps().filter((m) => m.id !== id);
      maps.unshift(meta);
      const serialized = JSON.stringify(save);

      // Primary unlimited backend: IndexedDB stores arbitrarily many worlds
      void idbSaveMap(id, serialized);

      // Update unlimited lightweight metadata index in localStorage
      try {
        localStorage.setItem(MAPS_INDEX_KEY, JSON.stringify(maps));
      } catch {
        // ignore if storage completely restricted
      }

      // Cache recent payloads in localStorage for instant zero-latency synchronous loads
      try {
        localStorage.setItem(MAP_DATA_PREFIX + id, serialized);
        localStorage.setItem(SAVE_KEY, serialized);
      } catch {
        // LocalStorage ~5MB quota hit: keep oldest payloads in IndexedDB and evict cached localStorage copies cleanly
        try {
          for (let i = maps.length - 1; i >= 1; i--) {
            localStorage.removeItem(MAP_DATA_PREFIX + maps[i].id);
          }
          localStorage.setItem(MAP_DATA_PREFIX + id, serialized);
          localStorage.setItem(SAVE_KEY, serialized);
        } catch {
          // Safe fallback: IndexedDB holds the full save
        }
      }

      if (notify) {
        this.saveNotice = Date.now();
        this.showToast(`Đã lưu map "${name}"! (Không giới hạn)`);
        this.emitSnapshot(true);
      }
      return true;
    } catch {
      if (notify) this.showToast('Không thể lưu map.');
      return false;
    }
  }

  async loadMapById(id: string): Promise<boolean> {
    try {
      let raw: string | null = null;
      try {
        raw = localStorage.getItem(MAP_DATA_PREFIX + id);
      } catch {
        raw = null;
      }
      if (!raw) {
        raw = await idbLoadMap(id);
      }
      if (!raw) {
        this.showToast('Không tìm thấy dữ liệu bản đồ này.');
        return false;
      }
      const save = JSON.parse(raw) as SerializedSave;
      if (!save?.tilesRle) return false;
      this.applySave(save);
      this.activeMapId = save.id ?? id;
      this.activeMapName = save.name ?? `Thế giới #${save.seed % 1000}`;
      this.screenState = 'playing';
      this.modal = null;
      this.camX = this.player.x;
      this.camY = this.player.y - 2;
      this.clearInputs();
      this.syncBodyState();
      this.showToast(`Đã mở map "${this.activeMapName}" (Ngày ${this.day} · ${SEASON_LABELS[this.season]})`);
      this.emitSnapshot(true);
      return true;
    } catch {
      this.showToast('Không thể tải map này.');
      return false;
    }
  }

  async getSavedMapDetails(id: string): Promise<{
    id: string;
    name: string;
    mode: GameMode;
    seed: string;
    peaceful: boolean;
    season: Season;
    weather: WeatherType;
    aiBotEnabled: boolean;
    worldGenConfig: WorldGenConfig;
  } | null> {
    try {
      let raw: string | null = null;
      try {
        raw = localStorage.getItem(MAP_DATA_PREFIX + id);
      } catch {
        raw = null;
      }
      if (!raw) {
        raw = await idbLoadMap(id);
      }
      if (!raw) {
        const meta = this.getSavedMaps().find((m) => m.id === id);
        if (!meta) return null;
        return {
          id: meta.id,
          name: meta.name,
          mode: meta.mode,
          seed: String(meta.seed ?? ''),
          peaceful: false,
          season: meta.season,
          weather: meta.weather,
          aiBotEnabled: meta.aiBotEnabled ?? true,
          worldGenConfig: {
            ...DEFAULT_WORLD_GEN_CONFIG,
            ...(meta.worldGenConfig ?? {}),
            startSeason: meta.worldGenConfig?.startSeason ?? meta.season,
            startWeather: meta.worldGenConfig?.startWeather ?? meta.weather ?? 'clear',
          },
        };
      }
      const save = JSON.parse(raw) as SerializedSave;
      const savedCfg: WorldGenConfig = {
        ...DEFAULT_WORLD_GEN_CONFIG,
        ...(save.worldGenConfig ?? {}),
        startSeason: save.worldGenConfig?.startSeason ?? save.season ?? 'spring',
        startWeather: save.worldGenConfig?.startWeather ?? save.weather ?? 'clear',
      };
      return {
        id: save.id ?? id,
        name: save.name ?? `Thế giới #${save.seed % 1000}`,
        mode: save.mode ?? 'survival',
        seed: save.seed ? String(save.seed) : '',
        peaceful: Boolean(save.peaceful),
        season: save.season ?? 'spring',
        weather: save.weather ?? 'clear',
        aiBotEnabled: save.aiBotConfig ? Boolean(save.aiBotConfig.enabled) : true,
        worldGenConfig: savedCfg,
      };
    } catch {
      return null;
    }
  }

  async updateSavedMapAiBotEnabled(id: string, enabled: boolean): Promise<boolean> {
    try {
      let raw: string | null = null;
      try {
        raw = localStorage.getItem(MAP_DATA_PREFIX + id);
      } catch {
        raw = null;
      }
      if (!raw) {
        raw = await idbLoadMap(id);
      }
      if (raw) {
        const save = JSON.parse(raw) as SerializedSave;
        save.aiBotConfig = sanitizeAiBotConfig({
          ...(save.aiBotConfig ?? DEFAULT_AI_BOT_CONFIG),
          enabled,
        });
        if (!enabled) {
          save.aiBotState = null;
        }
        save.updatedAt = Date.now();
        const serialized = JSON.stringify(save);
        void idbSaveMap(id, serialized);
        try {
          localStorage.setItem(MAP_DATA_PREFIX + id, serialized);
          if (this.activeMapId === id) {
            localStorage.setItem(SAVE_KEY, serialized);
          }
        } catch {
          // IndexedDB holds full payload
        }
      }
      const maps = this.getSavedMaps();
      const idx = maps.findIndex((m) => m.id === id);
      if (idx >= 0) {
        maps[idx] = { ...maps[idx], aiBotEnabled: enabled, updatedAt: Date.now() };
        try {
          localStorage.setItem(MAPS_INDEX_KEY, JSON.stringify(maps));
        } catch {
          // ignore
        }
      }
      if (this.activeMapId === id) {
        this.aiBotConfig = sanitizeAiBotConfig({ ...this.aiBotConfig, enabled });
        if (!enabled) {
          this.aiBot = null;
        } else if (!this.aiBot && this.world && this.player) {
          this.aiBot = createInitialAiBotState(this.aiBotConfig, this.player.x + 2.2, this.player.y);
        }
      }
      this.showToast(enabled ? 'Đã bật Bot AI cho map này!' : 'Đã tắt Bot AI cho map này!');
      this.emitSnapshot(true);
      return true;
    } catch {
      this.showToast('Không thể cập nhật cài đặt Bot AI.');
      return false;
    }
  }

  deleteMap(id: string) {
    try {
      void idbDeleteMap(id);
      localStorage.removeItem(MAP_DATA_PREFIX + id);
      const next = this.getSavedMaps().filter((m) => m.id !== id);
      localStorage.setItem(MAPS_INDEX_KEY, JSON.stringify(next));
      if (next.length === 0) {
        localStorage.removeItem(SAVE_KEY);
      }
      if (this.activeMapId === id) this.activeMapId = null;
      this.showToast('Đã xóa bản đồ đã lưu.');
      this.emitSnapshot(true);
    } catch {
      this.showToast('Không thể xóa map.');
    }
  }

  exportCurrentMapJson() {
    try {
      const id = this.activeMapId ?? `map_${Date.now()}`;
      const save = this.buildSaveObject(id, this.activeMapName);
      const blob = new Blob([JSON.stringify(save)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${this.activeMapName.replace(/\s+/g, '_')}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      this.showToast(`Đã xuất file "${a.download}"!`);
      this.emitSnapshot(true);
    } catch {
      this.showToast('Không thể xuất file map.');
    }
  }

  importMapJson(rawText: string): boolean {
    try {
      const parsed = JSON.parse(rawText) as SerializedSave;
      if (!parsed?.tilesRle || !parsed?.player) {
        this.showToast('File map không hợp lệ.');
        return false;
      }
      const id = `map_import_${Date.now()}`;
      const name = (parsed.name || `Map nhập #${parsed.seed % 1000}`).slice(0, 32);
      this.applySave(parsed);
      this.activeMapId = id;
      this.activeMapName = name;
      this.persistMapSlot(id, name, false);
      this.screenState = 'playing';
      this.modal = null;
      this.syncBodyState();
      this.showToast(`Đã nhập và mở map "${name}"!`);
      this.emitSnapshot(true);
      return true;
    } catch {
      this.showToast('Không thể đọc file JSON map.');
      return false;
    }
  }

  private tryLoadSaveObject(): SerializedSave | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SerializedSave;
      if (parsed && (parsed.version === 1 || parsed.version === 2) && parsed.tilesRle) return parsed;
      return null;
    } catch {
      return null;
    }
  }

  private applySave(save: SerializedSave) {
    const saveW = save.width ?? WORLD_W;
    setActiveWorldWidth(saveW);
    const tiles = decodeRle(save.tilesRle, saveW * WORLD_H);
    const walls = decodeRle(save.wallsRle, saveW * WORLD_H);
    if (saveW < WORLD_W || (save.biomes && save.biomes.length !== saveW)) {
      // Old smaller map save: regenerate cleanly with the same seed so expanded world dimensions stay valid
      this.initNewWorld(save.mode ?? 'survival', false, save.seed);
      this.day = save.day ?? 1;
      this.season = save.season ?? getSeasonForDay(this.day);
      this.weather = save.weather ?? 'clear';
      this.activeMapId = save.id ?? this.activeMapId;
      this.activeMapName = save.name ?? this.activeMapName;
      return;
    }
    this.fallingTrees = [];
    this.fluidLevel = new Uint8Array(saveW * WORLD_H);
    const overworldData: WorldData = {
      seed: save.seed,
      width: saveW,
      height: WORLD_H,
      tiles,
      walls,
      spawnX: save.player.spawnX,
      spawnY: save.player.spawnY,
      villageX: save.villageX,
      villageY: save.villageY,
      biomes: save.biomes,
      furnaces: save.furnaces ?? {},
      chests: save.chests ?? {},
      campfires: save.campfires ?? {},
      furnitureStates: save.furnitureStates ?? {},
      kettleTimers: save.kettleTimers ?? {},
      saplingGrowth: save.saplingGrowth ?? {},
      placedLogs: save.placedLogs ?? {},
      villagePlan: save.villagePlan ?? [],
      bearCaches: save.bearCaches ?? [],
      builtHouses: save.builtHouses ?? [],
      tetheredKites: save.tetheredKites ?? [],
      worldGenConfig: save.worldGenConfig,
      winterDecorCoords: [],
    };
    const overworldMobs = this.peaceful ? (save.mobs ?? []).filter((m) => !m.hostile) : (save.mobs ?? []);
    if (!this.peaceful && overworldData.structures) {
      for (const st of overworldData.structures) {
        if (st.kind !== 'witch_hut') continue;
        const hasWitchNear = overworldMobs.some(
          (m) => m.kind === 'witch' && m.deadTimer <= 0 && Math.abs(m.x - st.x) <= 28
        );
        if (!hasWitchNear) {
          overworldMobs.push({
            id: this.nextEntityId++,
            kind: 'witch',
            x: st.x + 0.5,
            y: st.y + 1,
            vx: 0,
            vy: 0,
            w: 0.72,
            h: 1.72,
            hp: 22,
            maxHp: 22,
            facing: 1,
            onGround: true,
            hostile: false,
            neutral: true,
            aiTimer: 2,
            aiDir: 0,
            walkCycle: 0,
            hitFlash: 0,
            attackCooldown: 0,
            telegraphTimer: 0,
            deadTimer: 0,
            homeX: st.x + 0.5,
            squashX: 1,
            squashY: 1,
          });
        }
      }
    }

    this.netherCache = null;
    this.overworldCache = null;
    this.pendingNetherTileDeltas.clear();
    if (save.netherSave && save.netherSave.tilesRle) {
      const nw = save.netherSave.width ?? saveW;
      this.netherCache = {
        world: {
          seed: ((save.seed ^ 0x4e455448) >>> 0) || 1337,
          width: nw,
          height: WORLD_H,
          tiles: decodeRle(save.netherSave.tilesRle, nw * WORLD_H),
          walls: decodeRle(save.netherSave.wallsRle, nw * WORLD_H),
          spawnX: save.netherSave.spawnX,
          spawnY: save.netherSave.spawnY,
          villageX: save.netherSave.spawnX,
          villageY: save.netherSave.spawnY,
          biomes: new Array(nw).fill('badlands'),
          furnaces: save.netherSave.furnaces ?? {},
          chests: save.netherSave.chests ?? {},
        },
        mobs: this.peaceful ? (save.netherSave.mobs ?? []).filter((m) => !m.hostile) : (save.netherSave.mobs ?? []),
        drops: [],
        projectiles: [],
        fluidLevel: new Uint8Array(nw * WORLD_H),
        fallingTrees: [],
      };
    }

    this.currentDimension = save.currentDimension === 'nether' && this.netherCache ? 'nether' : 'overworld';
    if (this.currentDimension === 'nether' && this.netherCache) {
      // Guarantee loaded saved maps never have empty/undefined biome columns
      for (let bx = 0; bx < saveW; bx++) {
        if (!overworldData.biomes[bx]) {
          overworldData.biomes[bx] = bx > 0 && overworldData.biomes[bx - 1] ? overworldData.biomes[bx - 1] : 'plains';
        }
      }
      this.overworldCache = {
        world: overworldData,
        mobs: overworldMobs,
        drops: [],
        projectiles: [],
        fluidLevel: new Uint8Array(saveW * WORLD_H),
        fallingTrees: [],
      };
      this.world = this.netherCache.world;
      this.mobs = this.netherCache.mobs;
      this.fluidLevel = this.netherCache.fluidLevel;
    } else {
      this.world = overworldData;
      this.mobs = overworldMobs;
      this.fluidLevel = new Uint8Array(saveW * WORLD_H);
    }
    setActiveWorldWidth(this.world.width);
    this.nextTetheredKiteId =
      (overworldData.tetheredKites ?? []).reduce((max, k) => Math.max(max, k.id), 0) + 1;
    this.kiteStowed = false;
    this.kiteHeight = KITE_DEFAULT_HEIGHT;

    this.timeOfDay = save.timeOfDay;
    this.day = save.day;
    this.season = save.season ?? getSeasonForDay(save.day);
    ensureVillageTeaTables(overworldData);
    if (this.season === 'winter') {
      applyWinterNoelDecorations(overworldData);
    } else {
      clearWinterNoelDecorations(overworldData);
    }
    this.weather = save.weather ?? 'clear';
    this.seasonTimer =
      typeof save.seasonTimer === 'number' && save.seasonTimer > 0 && save.seasonTimer <= SEASON_DURATION_SEC
        ? save.seasonTimer
        : SEASON_DURATION_SEC;
    this.weatherTimer =
      typeof save.weatherTimer === 'number' && save.weatherTimer > 0 && save.weatherTimer <= WEATHER_DURATION_SEC
        ? save.weatherTimer
        : WEATHER_DURATION_SEC;
    this.mode = save.mode;
    this.peaceful = Boolean(save.peaceful);
    this.activeMapId = save.id ?? this.activeMapId;
    this.activeMapName = save.name ?? this.activeMapName;
    this.stats = save.stats ?? { day: save.day, blocksMined: 0, oresMined: 0, mobsDefeated: 0, tradesCompleted: 0 };
    this.nextEntityId = this.mobs.reduce((mx, m) => Math.max(mx, m.id), 100) + 1;
    this.drops = [];
    this.projectiles = [];
    this.fallingTrees = [];
    this.mobVoiceCooldowns.clear();
    if (save.aiBotConfig) {
      this.aiBotConfig = sanitizeAiBotConfig(save.aiBotConfig);
    }
    if (save.aiBotState && save.aiBotState.enabled) {
      const savedArmor = save.aiBotState.armor;
      this.aiBot = {
        ...createInitialAiBotState(this.aiBotConfig, save.player.x + 2.2, save.player.y),
        ...save.aiBotState,
        appearance: sanitizeAiBotConfig({
          enabled: true,
          name: save.aiBotState.name,
          appearance: save.aiBotState.appearance,
        }).appearance,
        armor: {
          helmet: savedArmor?.helmet ? { ...savedArmor.helmet } : null,
          chestplate: savedArmor?.chestplate ? { ...savedArmor.chestplate } : null,
          leggings: savedArmor?.leggings ? { ...savedArmor.leggings } : null,
          boots: savedArmor?.boots ? { ...savedArmor.boots } : null,
        },
      };
    } else if (save.aiBotConfig && !save.aiBotConfig.enabled) {
      this.aiBot = null;
    } else {
      this.aiBot = null;
    }
    this.player = {
      x: save.player.x,
      y: save.player.y,
      vx: 0,
      vy: 0,
      w: 0.68,
      h: 1.78,
      facing: 1,
      onGround: false,
      inWater: false,
      inLava: false,
      onLadder: false,
      hp: Math.max(1, Math.min(20, save.player.hp || 20)),
      maxHp: 20,
      infiniteHp: false,
      hunger: save.player.hunger,
      maxHunger: 20,
      thirst: save.player.thirst ?? MAX_THIRST,
      maxThirst: MAX_THIRST,
      dehydrationTimer: 0,
      oxygen: save.player.oxygen,
      maxOxygen: 10,
      saturation: 4,
      walkCycle: 0,
      swingTimer: 0,
      swingDuration: 0.22,
      hitFlash: 0,
      invulnTimer: 0,
      fallStartY: null,
      coyoteTimer: 0,
      jumpBuffer: 0,
      squashX: 1,
      squashY: 1,
      spawnX: save.player.spawnX,
      spawnY: save.player.spawnY,
      inventory: save.player.inventory,
      armor: save.player.armor,
      selectedSlot: save.player.selectedSlot,
      isFlying: false,
      isSprinting: false,
      leanAngle: 0,
      headPitch: 0,
      sleeping: false,
      sitting: false,
      stomachSickTimer: save.player.stomachSickTimer ?? 0,
      stomachTickTimer: 0,
      sleeplessTimeSec: save.player.sleeplessTimeSec ?? 0,
      lastSleptDay: save.player.lastSleptDay ?? save.day,
      isFatigued: false,
      kettleWaterState: save.player.kettleWaterState ?? 'empty',
      kettleBoilProgress: 0,
      kettleAnimPhase: null,
      kettleAnimTimer: 0,
      appearance: { ...this.appearance },
    };
    this.camX = this.player.x;
    this.camY = this.player.y - 2;
  }

  private getOrCreateFurnace(key: string): FurnaceState {
    if (!this.world.furnaces[key]) {
      this.world.furnaces[key] = {
        key,
        input: null,
        fuel: null,
        output: null,
        burnTime: 0,
        maxBurnTime: 1,
        cookProgress: 0,
        cookTime: 4,
      };
    }
    return this.world.furnaces[key];
  }

  private isNearBlock(blockId: BlockId, radius: number): boolean {
    const r = Math.ceil(radius);
    const px = Math.floor(this.player.x);
    const py = Math.floor(this.player.y - 0.8);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = px + dx;
        const ty = py + dy;
        if (inBounds(tx, ty) && this.world.tiles[tileIndex(tx, ty)] === blockId) {
          return true;
        }
      }
    }
    return false;
  }

  private getNearbyVillager(range: number): MobEntity | null {
    let best: MobEntity | null = null;
    let bestDist = range;
    for (const m of this.mobs) {
      if (m.kind !== 'villager' || m.deadTimer > 0) continue;
      const d = Math.hypot(m.x - this.player.x, m.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    return best;
  }

  private screenToWorld(clientX: number, clientY: number): { wx: number; wy: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const ox = rect.width / 2 - this.camX * TILE_SIZE;
    const oy = rect.height / 2 - this.camY * TILE_SIZE;
    return {
      wx: (sx - ox) / TILE_SIZE,
      wy: (sy - oy) / TILE_SIZE,
    };
  }

  private getTargetTile(): { x: number; y: number; inRange: boolean; inMineRange: boolean } | null {
    const worldPt = this.screenToWorld(this.mouseX, this.mouseY);
    const tx = Math.floor(worldPt.wx);
    const ty = Math.floor(worldPt.wy);
    if (!inBounds(tx, ty)) return null;
    const dist = Math.hypot(tx + 0.5 - this.player.x, ty + 0.5 - (this.player.y - 0.9));
    return {
      x: tx,
      y: ty,
      inRange: dist <= REACH_DIST,
      inMineRange: dist <= MINE_REACH_DIST,
    };
  }

  private interactBlock(tx: number, ty: number): boolean {
    if (!inBounds(tx, ty)) return false;
    const idx = tileIndex(tx, ty);
    const b = this.world.tiles[idx] as BlockId;
    const def = BLOCK_DEFS[b];
    if (!def?.interactive) return false;
    const key = `${tx},${ty}`;
    if (def.interactive === 'crafting_table') {
      audio.uiClick();
      this.modal = { kind: 'inventory', nearTable: true };
      this.clearInputs();
      this.emitSnapshot(true);
      return true;
    }
    if (def.interactive === 'furnace') {
      audio.uiClick();
      this.getOrCreateFurnace(key);
      this.modal = { kind: 'furnace', key };
      this.clearInputs();
      this.emitSnapshot(true);
      return true;
    }
    if (def.interactive === 'chest' || def.interactive === 'barrel') {
      audio.chestOpen();
      if (!this.world.chests[key]) {
        this.world.chests[key] = { key, items: new Array(18).fill(null) };
      }
      this.modal = { kind: 'chest', key };
      this.clearInputs();
      this.emitSnapshot(true);
      return true;
    }
    if (def.interactive === 'chair') {
      this.player.x = tx + 0.5;
      this.player.y = ty + 0.88;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.crawling = false;
      this.player.sleeping = false;
      this.player.sitting = true;
      this.player.h = PLAYER_STAND_HEIGHT;
      audio.uiClick();
      this.showToast('Đang ngồi nghỉ trên ghế! Di chuyển hoặc nhảy để đứng dậy.');
      this.emitSnapshot(true);
      return true;
    }
    if (def.interactive === 'jukebox') {
      this.modal = { kind: 'jukebox', key, tx, ty };
      this.clearInputs();
      audio.uiClick();
      this.emitSnapshot(true);
      return true;
    }
    if (def.interactive === 'campfire') {
      if (!this.world.campfires) this.world.campfires = {};
      const existing: CampfireState | undefined = this.world.campfires[key];
      if (existing && existing.ready) {
        const outId = existing.itemId || 'cooked_fish';
        const outName = ITEM_DEFS[outId]?.name ?? 'Thức ăn nướng';
        const rem = addItemToInventory(this.player.inventory, outId, 1);
        if (rem > 0) {
          this.spawnDrop(tx + 0.5, ty - 0.2, { id: outId, count: rem });
        }
        delete this.world.campfires[key];
        this.spawnParticles(tx + 0.5, ty + 0.2, '#fbbf24', 10, 3.6);
        this.spawnFloatingText(tx + 0.5, ty - 0.25, `+1 ${outName}!`, '#ffe066');
        audio.pickup();
        this.unlockAchievement('first_smelt');
        this.showToast(`Đã lấy ${outName} thơm lừng từ Lửa trại!`);
        this.emitSnapshot(true);
        return true;
      }
      if (existing && existing.cooking) {
        const left = Math.max(0.1, existing.cookTime - existing.progress);
        this.showToast(`Đang nướng đồ ăn... còn ${left.toFixed(1)} giây.`);
        return true;
      }
      const held = this.player.inventory[this.player.selectedSlot];
      if (held && RAW_FOOD_COOK_MAP[held.id]) {
        const rawId = held.id;
        const rawName = ITEM_DEFS[rawId]?.name ?? 'Thức ăn tươi';
        if (this.mode === 'survival') {
          held.count -= 1;
          if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
        }
        this.world.campfires[key] = {
          key,
          cooking: true,
          progress: 0,
          cookTime: CAMPFIRE_COOK_TIME_SEC,
          ready: false,
          itemId: rawId,
        };
        this.spawnParticles(tx + 0.5, ty + 0.2, '#ff942e', 8, 2.8);
        audio.campfireSizzle(0, 0.8);
        this.showToast(`Đã đặt ${rawName} lên Lửa trại! Chờ ${CAMPFIRE_COOK_TIME_SEC} giây để chín.`);
        this.emitSnapshot(true);
        return true;
      }
      this.showToast('Cầm Cá tươi hoặc Thịt sống nhấn vào Lửa trại để nướng!');
      return true;
    }
    if (
      def.interactive === 'lantern' ||
      def.interactive === 'fireplace' ||
      def.interactive === 'flower_pot' ||
      def.interactive === 'bonsai_pot' ||
      def.interactive === 'succulent_pot' ||
      def.interactive === 'tulip_pot' ||
      def.interactive === 'rose_bush_pot' ||
      def.interactive === 'gift_box' ||
      def.interactive === 'christmas_tree' ||
      def.interactive === 'chess_table' ||
      def.interactive === 'painting' ||
      def.interactive === 'table' ||
      def.interactive === 'sofa' ||
      def.interactive === 'television' ||
      def.interactive === 'fridge' ||
      def.interactive === 'floor_lamp' ||
      def.interactive === 'stove' ||
      def.interactive === 'wall_clock' ||
      def.interactive === 'sink' ||
      def.interactive === 'bathtub' ||
      def.interactive === 'shower' ||
      def.interactive === 'toilet' ||
      def.interactive === 'bath_mirror' ||
      def.interactive === 'towel_rack' ||
      def.interactive === 'laundry_basket'
    ) {
      if (!this.world.furnitureStates) this.world.furnitureStates = {};
      const curState = this.world.furnitureStates[key] ?? 0;
      const nextState = resolveNextFurnitureState(b, curState);
      this.world.furnitureStates[key] = nextState;
      audio.uiClick();
      if (def.interactive === 'lantern') {
        const lit = nextState === 0;
        this.spawnParticles(tx + 0.5, ty + 0.4, lit ? '#ffdb6e' : '#707580', 7, 2.4);
        this.showToast(lit ? 'Đã bật Đèn lồng ấm!' : 'Đã tắt Đèn lồng.');
      } else if (def.interactive === 'fireplace') {
        const lit = nextState === 0;
        this.spawnParticles(tx + 0.5, ty + 0.4, lit ? '#ff942e' : '#666b73', 9, 2.8);
        this.showToast(lit ? 'Đã nhóm lửa Lò sưởi!' : 'Đã tắt Lò sưởi.');
      } else if (def.interactive === 'flower_pot') {
        const flowerNames = [
          'Hoa hồng đỏ',
          'Hướng dương',
          'Hoa lan xanh',
          'Tulip cam',
          'Hoa anh đào',
          'Cúc trắng',
          'Sen vàng',
          'Oải hương tím',
        ];
        this.spawnParticles(tx + 0.5, ty + 0.3, '#ff94b8', 7, 2.4);
        this.showToast(`Chậu hoa (${nextState + 1}/8): ${flowerNames[nextState] ?? 'Hoa xinh'}`);
      } else if (def.interactive === 'bonsai_pot') {
        const names = ['Tùng xanh ngọc', 'Anh đào hồng', 'Phong lá đỏ'];
        this.spawnParticles(tx + 0.5, ty + 0.3, nextState === 1 ? '#fbcfe8' : '#86efac', 7, 2.2);
        this.showToast(`Bonsai: ${names[nextState] ?? 'Cây cảnh'}`);
      } else if (def.interactive === 'succulent_pot') {
        const names = ['Sen đá xanh ngọc', 'Sen đá hồng phấn', 'Sen đá xanh non'];
        this.spawnParticles(tx + 0.5, ty + 0.35, '#99f6e4', 6, 2.0);
        this.showToast(`Chậu sen đá: ${names[nextState] ?? 'Sen đá'}`);
      } else if (def.interactive === 'tulip_pot') {
        const names = ['Tulip hồng pastel', 'Tulip vàng nắng', 'Tulip tím mộng mơ'];
        this.spawnParticles(tx + 0.5, ty + 0.3, '#fde047', 6, 2.2);
        this.showToast(`Chậu tulip: ${names[nextState] ?? 'Tulip'}`);
      } else if (def.interactive === 'rose_bush_pot') {
        const names = ['Hồng đỏ nhung', 'Hồng phấn dịu', 'Hồng kem trắng'];
        this.spawnParticles(tx + 0.5, ty + 0.3, '#fda4af', 7, 2.2);
        this.showToast(`Chậu hồng leo: ${names[nextState] ?? 'Hồng leo'}`);
      } else if (def.interactive === 'gift_box') {
        const names = ['Đỏ ruy băng vàng', 'Xanh thông nơ đỏ', 'Xanh trời tuyết trắng', 'Hồng phấn kem'];
        this.spawnParticles(tx + 0.5, ty + 0.35, nextState === 0 ? '#facc15' : nextState === 1 ? '#ef4444' : '#f9a8d4', 8, 2.5);
        this.showToast(`Hộp quà Noel: ${names[nextState] ?? 'Quà xinh'}`);
      } else if (def.interactive === 'christmas_tree') {
        this.spawnParticles(tx + 0.5, ty + 0.2, nextState === 0 ? '#fde047' : '#fb923c', 10, 2.8);
        this.showToast(nextState === 0 ? 'Cây thông Noel: Đèn nhấp nháy rực rỡ!' : 'Cây thông Noel: Ánh vàng ấm áp!');
      } else if (def.interactive === 'chess_table') {
        const chessMoves = [
          'Bắt đầu ván Cờ Vua mới ♟️',
          'Khai cuộc Tốt & Mã ♞',
          'Trung cuộc cân não — Chiếu tướng! ♜',
          'Chiếu bí! Thắng một ván cờ vua! 👑',
        ];
        this.spawnParticles(tx + 0.5, ty + 0.2, nextState === 3 ? '#fde047' : '#f5efe2', nextState === 3 ? 12 : 6, 2.4);
        this.spawnFloatingText(tx + 0.5, ty - 0.2, nextState === 3 ? '♟️ Chiếu bí!' : '♟️ Nước đi hay!', '#fde68a');
        this.unlockAchievement('chess_master');
        this.showToast(chessMoves[nextState] ?? 'Đánh một nước cờ trên Bàn cờ vua');
      } else if (def.interactive === 'painting') {
        const artNames = [
          'Đồng cỏ xanh nắng sớm',
          'Hoàng hôn núi tím',
          'Hoa anh đào Nhật Bản',
          'Rừng đom đóm đêm hè',
          'Cánh đồng hướng dương',
          'Thác nước thần tiên',
          'Làng mùa thu lá đỏ',
          'Cực quang Bắc cực',
        ];
        this.spawnParticles(tx + 0.5, ty + 0.5, '#ffe082', 8, 2.4);
        this.showToast(`Đổi tranh (${nextState + 1}/8): ${artNames[nextState] ?? 'Tranh phong cảnh'}`);
      } else if (def.interactive === 'table') {
        const decorNames = ['Khăn trải gọn', 'Bộ tách trà ấm', 'Nến thơm dịu', 'Đĩa trái cây tươi'];
        this.spawnParticles(tx + 0.5, ty + 0.25, '#f2d085', 6, 2.2);
        this.showToast(`Trên bàn: ${decorNames[nextState] ?? 'Đồ trang trí'}`);
      } else if (def.interactive === 'sofa') {
        const sofaNames = ['Kem ấm', 'Đỏ đô', 'Xanh trời', 'Xanh ngọc'];
        this.spawnParticles(tx + 0.5, ty + 0.45, '#e8dcc8', 6, 2.1);
        this.showToast(`Sofa êm màu: ${sofaNames[nextState] ?? 'Kem ấm'}`);
      } else if (def.interactive === 'television') {
        const tvNames = ['Đã tắt Ti vi', 'Kênh Thiên nhiên', 'Kênh Hoạt hình', 'Kênh Đêm sao'];
        this.spawnParticles(tx + 0.5, ty + 0.35, nextState === 0 ? '#707580' : '#7dd3fc', 6, 2.2);
        this.showToast(tvNames[nextState] ?? 'Đổi kênh Ti vi');
      } else if (def.interactive === 'fridge') {
        this.world.furnitureStates[key] = 1; // visibly open fridge door
        audio.chestOpen();
        if (!this.world.chests[key]) {
          this.world.chests[key] = { key, items: new Array(18).fill(null) };
        }
        this.spawnParticles(tx + 0.5, ty + 0.45, '#e0f2fe', 7, 2.2);
        this.showToast('Đã mở Tủ lạnh! Cất và lấy đồ ăn thoải mái nhé.');
        this.modal = { kind: 'chest', key };
        this.clearInputs();
        this.emitSnapshot(true);
        return true;
      } else if (def.interactive === 'floor_lamp') {
        const on = nextState === 0;
        this.spawnParticles(tx + 0.5, ty + 0.25, on ? '#fff0a6' : '#707580', 6, 2.2);
        this.showToast(on ? 'Đã bật Đèn cây ấm áp!' : 'Đã tắt Đèn cây.');
      } else if (def.interactive === 'stove') {
        const on = nextState === 0;
        this.spawnParticles(tx + 0.5, ty + 0.35, on ? '#ff922b' : '#707580', 8, 2.6);
        this.showToast(on ? 'Đã bật lửa Bếp nấu ăn!' : 'Đã tắt Bếp nấu.');
      } else if (def.interactive === 'wall_clock') {
        const styles = ['Gỗ sồi cổ điển', 'Viền vàng sang trọng', 'Xanh pastel dịu'];
        this.spawnParticles(tx + 0.5, ty + 0.45, '#fde047', 5, 2.0);
        this.showToast(`Ngày ${this.day} · Đồng hồ: ${styles[nextState] ?? 'Cổ điển'}`);
      } else if (def.interactive === 'sink') {
        const running = nextState === 1;
        this.spawnParticles(tx + 0.5, ty + 0.4, '#7dd3fc', 8, 2.6);
        this.showToast(running ? 'Đã mở vòi nước!' : 'Đã khóa vòi nước.');
      } else if (def.interactive === 'bathtub') {
        // Lie down cozily inside the bathtub!
        this.player.x = tx + 0.5;
        this.player.y = ty + 0.96;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.crawling = true;
        this.player.h = PLAYER_CRAWL_HEIGHT;
        this.player.sleeping = false;
        this.player.sitting = false;
        this.player.expression = 'happy';
        if (nextState === 1) {
          this.spawnParticles(tx + 0.5, ty + 0.5, '#7dd3fc', 14, 3.0);
          audio.waterSplash(0.55);
          this.showToast('Đang nằm vào trong bồn tắm nước ấm! (Nhấn nhảy hoặc nút Nằm để bước ra)');
        } else if (nextState === 2) {
          this.coldExposure = Math.max(0, this.coldExposure - 28);
          this.coldHypothermiaTimer = 0;
          this.isShivering = false;
          this.player.isShivering = false;
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
          this.spawnParticles(tx + 0.5, ty + 0.45, '#f0f9ff', 18, 3.2);
          audio.waterSplash(0.45);
          this.showToast('Đang nằm thư giãn trong bồn bọt xà phòng thơm mát! +2 HP & hết lạnh ♥');
        } else {
          this.spawnParticles(tx + 0.5, ty + 0.55, '#bae6fd', 7, 2.0);
          this.showToast('Đang nằm nghỉ trong bồn tắm (Nhấn lại để xả nước ấm)');
        }
      } else if (def.interactive === 'shower') {
        const on = nextState === 1;
        this.spawnParticles(tx + 0.5, ty + 0.45, '#7dd3fc', on ? 14 : 6, 3.2);
        if (on) {
          this.hotExposure = Math.max(0, this.hotExposure - 24);
          this.isDizzy = false;
          this.player.thirst = Math.min(this.player.maxThirst, this.player.thirst + 2);
          this.showToast('Đã bật vòi hoa sen mát rượi!');
        } else {
          this.showToast('Đã tắt vòi hoa sen.');
        }
      } else if (def.interactive === 'toilet') {
        const open = nextState === 1;
        this.player.x = tx + 0.5;
        this.player.y = ty + 0.92;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.crawling = false;
        this.player.h = PLAYER_STAND_HEIGHT;
        this.player.sleeping = false;
        this.player.sitting = open;
        this.player.expression = open ? 'blush' : 'happy';
        if (open) {
          this.spawnParticles(tx + 0.5, ty + 0.48, '#bae6fd', 10, 2.2);
          this.showToast('Đang ngồi nhà vệ sinh... (Nhấn lại để xả nước, hoặc di chuyển để đứng dậy)');
        } else {
          audio.waterSplash(0.6);
          this.spawnParticles(tx + 0.5, ty + 0.5, '#7dd3fc', 14, 3.0);
          this.showToast('Xả nước ào ào · Sạch bóng ✨');
        }
      } else if (def.interactive === 'bath_mirror') {
        const mirrorNames = ['Gương sáng trong', 'Đã bật đèn LED gương ấm!', 'Gương mờ hơi nước ♥'];
        this.spawnParticles(tx + 0.5, ty + 0.45, nextState === 1 ? '#fef08a' : '#e2e8f0', 7, 2.0);
        this.showToast(mirrorNames[nextState] ?? 'Gương phòng tắm');
      } else if (def.interactive === 'towel_rack') {
        const towelNames = ['Trắng tinh', 'Hồng phấn', 'Xanh trời', 'Vàng kem'];
        this.spawnParticles(tx + 0.5, ty + 0.45, '#fbcfe8', 6, 2.0);
        this.showToast(`Khăn tắm màu: ${towelNames[nextState] ?? 'Trắng tinh'}`);
      } else if (def.interactive === 'laundry_basket') {
        this.spawnParticles(tx + 0.5, ty + 0.45, '#f8fafc', 6, 2.1);
        this.showToast(nextState === 1 ? 'Đã xếp đầy khăn mềm vào giỏ!' : 'Đã cất gọn khăn tắm.');
      }
      this.emitSnapshot(true);
      return true;
    }
    if (def.interactive === 'electric_kettle') {
      if (!this.world.furnitureStates) this.world.furnitureStates = {};
      if (!this.world.kettleTimers) this.world.kettleTimers = {};
      const curState = this.world.furnitureStates[key] ?? 0;
      const held = this.player.inventory[this.player.selectedSlot];
      if (curState === 0) {
        if (held?.id === 'water_bucket') {
          if (this.mode === 'survival') {
            this.player.inventory[this.player.selectedSlot] = { id: 'bucket', count: 1 };
          }
          this.world.furnitureStates[key] = 1;
          audio.waterSplash(0.65);
          this.spawnParticles(tx + 0.5, ty + 0.4, '#7de0ff', 8, 2.4);
          this.showToast('Đã châm nước từ Xô vào Ấm siêu tốc! Nhấn lần nữa để bật đun sôi.');
        } else if (this.findNearbyWaterTile()) {
          this.world.furnitureStates[key] = 1;
          audio.waterSplash(0.6);
          this.spawnParticles(tx + 0.5, ty + 0.4, '#7de0ff', 8, 2.4);
          this.showToast('Đã múc nước vào Ấm siêu tốc! Nhấn lần nữa để đun sôi.');
        } else {
          this.showToast('Cần Xô nước hoặc ở gần nguồn nước để châm vào Ấm siêu tốc!');
        }
      } else if (curState === 1) {
        this.world.furnitureStates[key] = 2;
        this.world.kettleTimers[key] = 0.01;
        audio.uiClick();
        this.spawnParticles(tx + 0.5, ty + 0.35, '#fbbf24', 6, 2.0);
        this.showToast('Đang đun sôi nước bằng Ấm siêu tốc...');
      } else if (curState === 2) {
        const pct = Math.min(99, Math.round(((this.world.kettleTimers[key] ?? 0) / KETTLE_BOIL_DURATION_SEC) * 100));
        this.showToast(`Ấm siêu tốc đang đun sôi (${pct}%)... Chờ chút nhé!`);
      } else {
        // State 3: boiled water ready -> pour into nearby placed WATER_CUP or player's inventory water_cup
        let filledCupBlock = false;
        for (let dy = -1; dy <= 1 && !filledCupBlock; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const cx = tx + dx;
            const cy = ty + dy;
            if (inBounds(cx, cy) && this.getBlockAt(cx, cy) === BlockId.WATER_CUP) {
              const cKey = `${cx},${cy}`;
              if ((this.world.furnitureStates[cKey] ?? 0) === 0) {
                this.world.furnitureStates[cKey] = 1;
                filledCupBlock = true;
                this.spawnParticles(cx + 0.5, cy + 0.35, '#bae6fd', 10, 2.2);
                this.spawnFloatingText(cx + 0.5, cy - 0.1, 'Đầy nước sôi!', '#a5f3fc');
                break;
              }
            }
          }
        }
        if (filledCupBlock) {
          this.world.furnitureStates[key] = 0;
          this.player.kettleAnimPhase = 'pour';
          this.player.kettleAnimTimer = 1.1;
          audio.drinkWater();
          this.showToast('Đã rót nước đun sôi vào Ly đựng nước kế bên!');
        } else if (this.mode === 'creative' || countItem(this.player.inventory, 'water_cup') > 0) {
          if (this.mode === 'survival') {
            consumeItem(this.player.inventory, 'water_cup', 1);
          }
          const rem = addItemToInventory(this.player.inventory, 'boiled_water_cup', 1);
          if (rem > 0) this.spawnDrop(tx + 0.5, ty - 0.1, { id: 'boiled_water_cup', count: rem });
          this.world.furnitureStates[key] = 0;
          this.player.kettleAnimPhase = 'pour';
          this.player.kettleAnimTimer = 1.1;
          audio.drinkWater();
          this.spawnParticles(tx + 0.5, ty + 0.35, '#e0f2fe', 10, 2.4);
          this.showToast('Đã rót được 1 Ly nước đun sôi an toàn!');
        } else {
          this.showToast('Nước đã sôi! Cần Ly đựng nước để rót ra uống.');
        }
      }
      this.emitSnapshot(true);
      return true;
    }
    if (def.interactive === 'water_cup') {
      if (!this.world.furnitureStates) this.world.furnitureStates = {};
      const curState = this.world.furnitureStates[key] ?? 0;
      if (curState >= 1) {
        if (
          this.player.thirst < this.player.maxThirst - 0.4 ||
          (this.player.stomachSickTimer ?? 0) > 0
        ) {
          this.player.thirst = Math.min(this.player.maxThirst, this.player.thirst + 8);
          this.player.dehydrationTimer = 0;
          const hadSick = (this.player.stomachSickTimer ?? 0) > 0;
          this.player.stomachSickTimer = 0;
          this.player.stomachTickTimer = 0;
          if (this.hotExposure < 20) {
            this.isDizzy = false;
            this.dizzyLevel = 0;
          }
          this.world.furnitureStates[key] = 0;
          this.player.kettleAnimPhase = 'drink';
          this.player.kettleAnimTimer = 0.85;
          this.drinkVisualTimer = 0.85;
          audio.drinkWater();
          this.spawnParticles(tx + 0.5, ty + 0.3, '#a5f3fc', 9, 2.4);
          this.spawnFloatingText(this.player.x, this.player.y - 2.1, '+8 Nước sạch!', '#67e8f9');
          this.unlockAchievement('cozy_tea');
          this.inviteAiBotToTea();
          this.showToast(
            hadSick
              ? 'Uống Ly nước đun sôi ấm áp — hết đau bụng & buồn nôn!'
              : 'Đã uống Ly nước đun sôi sạch sẽ!'
          );
        } else {
          this.showToast('Ly đang có nước đun sôi ấm! (Khi khát hãy nhấn lại để uống)');
        }
      } else {
        this.showToast('Ly đựng nước trống — rót nước từ Ấm siêu tốc đã đun sôi vào đây!');
      }
      this.emitSnapshot(true);
      return true;
    }
    if (def.interactive === 'door') {
      const opening = b === BlockId.DOOR_CLOSED;
      const nextBlock = opening ? BlockId.DOOR_OPEN : BlockId.DOOR_CLOSED;
      this.world.tiles[idx] = nextBlock;
      this.syncTileUpdate(tx, ty, nextBlock);
      audio.door(opening);
      return true;
    }
    if (def.interactive === 'bed') {
      if (shouldBedExplodeInDimension(this.currentDimension)) {
        this.world.tiles[idx] = BlockId.AIR;
        this.syncTileUpdate(tx, ty, BlockId.AIR);
        audio.creeperHiss();
        this.explode(tx + 0.5, ty + 0.5, 4.2);
        this.spawnParticles(tx + 0.5, ty + 0.5, '#ff7b24', 18, 5.2);
        if (this.mode === 'survival') {
          this.damagePlayer(8, this.player.x >= tx + 0.5 ? 1 : -1, 'Bạn bị nổ giường ở Địa ngục!');
        }
        this.showToast('BÙM! Giường phát nổ khi dùng ở Địa ngục!');
        this.emitSnapshot(true);
        return true;
      }
      this.player.spawnX = tx + 0.5;
      this.player.spawnY = ty + 1;
      const isNight = this.timeOfDay > 0.52 || this.timeOfDay < 0.04;
      if (isNight && !this.sleepTransition.active) {
        for (const m of this.mobs) {
          if (m.kind === 'villager' && m.bedX === tx && m.bedY === ty) {
            m.sleeping = false;
            m.wakeTimer = 10;
          }
        }
        this.player.x = tx + 0.5;
        this.player.y = ty + 1;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.facing = 1;
        this.player.sleeping = true;
        this.player.sitting = false;
        this.player.headPitch = 0;
        this.clearInputs();
        this.sleepTransition = {
          active: true,
          progress: 0,
          startTimeOfDay: this.timeOfDay,
          targetTimeOfDay: 0.08,
        };
        if (this.aiBot && this.aiBot.enabled) {
          const bot = this.aiBot;
          const getB = (qx: number, qy: number) => this.getBlockAt(qx, qy);
          const inv = ensureBotInventory(bot);
          let botBed = findSeparateBedForBot(getB, tx, ty, 36, (bx, by) =>
            this.mobs.some((m) => m.deadTimer <= 0 && m.kind === 'villager' && m.sleeping && m.bedX === bx && m.bedY === by)
          );
          if (!botBed) {
            botBed = findSeparateBedForBot(getB, Math.floor(bot.x), Math.floor(bot.y - 1), 36, (bx, by) =>
              (bx === tx && by === ty) ||
              this.mobs.some((m) => m.deadTimer <= 0 && m.kind === 'villager' && m.sleeping && m.bedX === bx && m.bedY === by)
            );
          }
          if (!botBed) {
            botBed = findSeparateBedForBot(getB, tx, ty, 56, (bx, by) =>
              this.mobs.some((m) => m.deadTimer <= 0 && m.kind === 'villager' && m.sleeping && m.bedX === bx && m.bedY === by)
            );
          }
          if (!botBed && countBotInventoryItem(inv, 'bed') > 0) {
            const placeSpot = findSeparateBedPlaceSpot(getB, tx, ty, 2, this.world.width - 3);
            if (placeSpot && Math.hypot(placeSpot.x - tx, placeSpot.y - ty) <= 10 && inBounds(placeSpot.x, placeSpot.y)) {
              consumeBotInventoryItem(inv, 'bed', 1);
              syncBotCollectedCountersFromInventory(bot);
              this.world.tiles[tileIndex(placeSpot.x, placeSpot.y)] = BlockId.BED;
              this.syncTileUpdate(placeSpot.x, placeSpot.y, BlockId.BED);
              this.spawnParticles(placeSpot.x + 0.5, placeSpot.y + 0.5, '#f9a8d4', 8, 2.2);
              botBed = placeSpot;
            }
          }
          bot.sleepTargetBedX = botBed ? botBed.x : null;
          bot.sleepTargetBedY = botBed ? botBed.y : null;
          bot.sitting = false;
          bot.crawling = false;
          bot.fishingActive = false;
          if (bot.heldItemId === 'kite') bot.heldItemId = null;
          bot.activity = 'sleep';
          bot.expression = 'sleepy';
          bot.lastPlayerInteractAt = this.elapsed;
          bot.sadTriggered = false;
          bot.affection = adjustAiBotAffection(bot.affection, 2);
          if (botBed) {
            const distBed = Math.hypot(botBed.x + 0.5 - bot.x, botBed.y + 1 - bot.y);
            if (distBed <= 0.95) {
              bot.x = botBed.x + 0.5;
              bot.y = botBed.y + 1;
              bot.vx = 0;
              bot.vy = 0;
              bot.sleeping = true;
              bot.facing = 1;
            } else {
              bot.sleeping = false;
            }
            bot.chatBubble = 'Mình thấy chiếc giường rồi, mình chạy lại ngủ cùng cậu nha! 🌙💤';
          } else {
            bot.sleeping = false;
            bot.chatBubble = 'Quanh đây chưa thấy giường thứ 2, mình chạy lại ngủ cạnh cậu nha 🌙';
          }
          bot.chatTimer = 4.4;
        }
        audio.sleep();
        this.showToast('Chúc ngủ ngon... Trời đang dần sáng!');
      } else if (!isNight) {
        this.showToast('Đã đặt điểm hồi sinh! (Ngủ được vào ban đêm)');
      }
      this.emitSnapshot(true);
      return true;
    }
    if (def.interactive === 'wheat_ripe') {
      this.world.tiles[idx] = BlockId.WHEAT_0;
      this.syncTileUpdate(tx, ty, BlockId.WHEAT_0);
      this.spawnDrop(tx + 0.5, ty + 0.35, { id: 'wheat', count: 2 });
      this.spawnDrop(tx + 0.5, ty + 0.35, { id: 'wheat_seeds', count: 1 });
      this.spawnParticles(tx + 0.5, ty + 0.5, '#ffe066', 8, 3.5);
      audio.blockBreak('leaves');
      this.emitSnapshot(true);
      return true;
    }
    if (def.interactive === 'harvest_food' && def.drop) {
      const count = def.dropCount ?? 2;
      const dropItem = ITEM_DEFS[def.drop];
      this.world.tiles[idx] = BlockId.AIR;
      this.fluidLevel[idx] = 0;
      this.syncTileUpdate(tx, ty, BlockId.AIR);
      if (canAddItem(this.player.inventory, def.drop, count)) {
        addItemToInventory(this.player.inventory, def.drop, count);
        audio.pickup();
      } else {
        this.spawnDrop(tx + 0.5, ty + 0.4, { id: def.drop, count });
      }
      const pCol =
        b === BlockId.BERRY_BUSH ? '#e6223c' :
        b === BlockId.CARROT_CROP ? '#eb7717' :
        b === BlockId.POTATO_CROP ? '#d4a359' : '#63b533';
      this.spawnParticles(tx + 0.5, ty + 0.5, pCol, 9, 3.6);
      audio.blockBreak('leaves');
      this.spawnFloatingText(tx + 0.5, ty + 0.1, `+${count} ${dropItem?.name ?? def.name}`, '#94f58e');
      this.player.swingTimer = this.player.swingDuration;
      this.emitSnapshot(true);
      return true;
    }
    if (def.interactive === 'bookshelf') {
      const tips = [
        'Sách cổ: Kim cương thường nằm ở tầng sâu hơn 84, cạnh dung nham.',
        'Sách cổ: Ngọc lục bảo trao đổi được đồ hiếm với dân làng!',
        'Sách cổ: Vào ban đêm, dân làng sẽ trở về giường trong làng để ngủ.',
        'Sách cổ: Dùng Đá lửa (đào sỏi) + Phôi sắt chế Bật lửa mở Cổng Địa ngục!',
        'Sách cổ: Dùng đồ ăn yêu thích cho 2 thú đã thuần hoá ăn để chúng đẻ con!',
      ];
      const pick = tips[(tx * 7 + ty * 13 + this.day) % tips.length];
      this.showToast(pick);
      this.emitSnapshot(true);
      return true;
    }
    if (def.interactive === 'tnt') {
      this.igniteTntAt(tx, ty);
      return true;
    }
    return false;
  }

  private igniteTntAt(tx: number, ty: number) {
    if (!inBounds(tx, ty)) return;
    const idx = tileIndex(tx, ty);
    if (this.world.tiles[idx] !== BlockId.TNT) return;
    this.world.tiles[idx] = BlockId.AIR;
    this.fluidLevel[idx] = 0;
    this.syncTileUpdate(tx, ty, BlockId.AIR);
    this.ignitedTnts.push({
      id: this.nextEntityId++,
      x: tx,
      y: ty,
      timer: FLINT_EXPLODE_FUSE_SEC,
    });
    this.aimPlayerToward(tx + 0.5, ty + 0.5);
    this.player.swingTimer = this.player.swingDuration;
    audio.flintIgnite();
    audio.creeperHiss();
    this.spawnParticles(tx + 0.5, ty + 0.25, '#ffd43b', 10, 3.6);
    this.showToast('Đã châm ngòi TNT! Nổ sau 4 giây!');
    this.emitSnapshot(true);
  }

  private igniteCreeper(m: MobEntity) {
    if (m.kind !== 'creeper' || m.deadTimer > 0) return;
    m.flintIgnited = true;
    m.telegraphTimer = FLINT_EXPLODE_FUSE_SEC;
    m.angry = true;
    m.vx = 0;
    this.aimPlayerToward(m.x, m.y - 0.8);
    this.player.swingTimer = this.player.swingDuration;
    audio.flintIgnite();
    const spCr = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 18);
    audio.creeperHiss(spCr.pan, Math.max(0.45, spCr.volume));
    this.spawnParticles(m.x, m.y - m.h * 0.6, '#ff9f38', 12, 4.2);
    this.spawnFloatingText(m.x, m.y - m.h - 0.35, 'Xììì... 4s!', '#ffd43b');
    this.showToast('Đã châm ngòi Creeper! Nổ sau 4 giây!');
    this.emitSnapshot(true);
  }

  private findNearbyWaterTile(): { x: number; y: number } | null {
    const px = Math.floor(this.player.x);
    const py = Math.floor(this.player.y - 0.5);
    let best: { x: number; y: number; dist: number } | null = null;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const tx = px + dx;
        const ty = py + dy;
        if (!inBounds(tx, ty)) continue;
        if (this.getBlockAt(tx, ty) === BlockId.WATER) {
          const d = Math.hypot(tx + 0.5 - this.player.x, ty + 0.5 - (this.player.y - 0.6));
          if (d <= 3.2 && (!best || d < best.dist)) {
            best = { x: tx, y: ty, dist: d };
          }
        }
      }
    }
    return best ? { x: best.x, y: best.y } : null;
  }

  private tryDrinkWaterFrom(tx: number, ty: number, sipAmount = 7): boolean {
    if (!inBounds(tx, ty) || this.getBlockAt(tx, ty) !== BlockId.WATER) return false;
    if (this.player.thirst >= this.player.maxThirst - 0.4) {
      this.showToast('Bạn đã uống đủ nước rồi!');
      this.emitSnapshot(true);
      return false;
    }
    const prevThirst = this.player.thirst;
    this.player.thirst = Math.min(this.player.maxThirst, this.player.thirst + sipAmount);
    this.player.dehydrationTimer = 0;
    this.aimPlayerToward(tx + 0.5, ty + 0.5);
    this.player.swingTimer = this.player.swingDuration;
    this.drinkVisualTimer = 0.85;
    audio.drinkWater();
    this.spawnParticles(this.player.x + this.player.facing * 0.3, this.player.y - 1.35, '#7de0ff', 7, 2.8);
    this.spawnParticles(tx + 0.5, ty + 0.25, '#a8ecff', 5, 2.4);
    const gained = Math.max(1, Math.round(this.player.thirst - prevThirst));
    this.spawnFloatingText(this.player.x, this.player.y - 2.15, `+${gained} Nước`, '#66dcff');

    if (this.mode === 'survival') {
      const sickRes = applyRawWaterSicknessState(this.player.stomachSickTimer ?? 0);
      this.player.stomachSickTimer = sickRes.stomachSickTimer;
      this.player.stomachTickTimer = 0;
      this.isDizzy = true;
      this.dizzyLevel = Math.max(this.dizzyLevel, sickRes.dizzyBoost);
      this.spawnParticles(this.player.x, this.player.y - 1.2, '#84cc16', 9, 2.5);
      this.spawnFloatingText(this.player.x, this.player.y - 2.55, 'Đau bụng · Buồn nôn!', '#bef264');
      this.showToast('Ôi! Uống nước tự nhiên chưa đun sôi bị đau bụng, buồn nôn và hơi choáng váng!');
    }
    this.emitSnapshot(true);
    return true;
  }

  private canEatFoodNow(): boolean {
    return (
      this.player.hunger < this.player.maxHunger ||
      this.player.hp < this.player.maxHp ||
      this.player.saturation < 8
    );
  }

  private tryEatHeld(): boolean {
    const held = this.player.inventory[this.player.selectedSlot];
    if (!held) return false;
    const def = ITEM_DEFS[held.id];
    if (def?.category !== 'food') return false;
    const isBoiledCup = held.id === 'boiled_water_cup';
    const hydrationGain =
      isBoiledCup || held.id === 'milk_bucket'
        ? 8
        : held.id === 'melon_slice'
          ? 4
          : held.id === 'apple' || held.id === 'sweet_berries'
            ? 2
            : 0;
    const canHydrate = hydrationGain > 0 && this.player.thirst < this.player.maxThirst - 0.5;
    const canSootheStomach = isBoiledCup && (this.player.stomachSickTimer ?? 0) > 0;
    if (!this.canEatFoodNow() && !canHydrate && !canSootheStomach) {
      this.showToast('Bạn đang no căng bụng rồi!');
      this.emitSnapshot(true);
      return false;
    }
    const prevHp = this.player.hp;
    this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + (def.hunger ?? 3));
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + (def.heal ?? 1));
    this.player.saturation = Math.min(10, this.player.saturation + Math.max(1.5, (def.hunger ?? 3) * 0.5));
    if (hydrationGain > 0) {
      this.player.thirst = Math.min(this.player.maxThirst, this.player.thirst + hydrationGain);
      this.player.dehydrationTimer = 0;
    }
    const wasMilk = held.id === 'milk_bucket';
    if (isBoiledCup) {
      this.player.stomachSickTimer = 0;
      this.player.stomachTickTimer = 0;
      if (this.hotExposure < 20) {
        this.isDizzy = false;
        this.dizzyLevel = 0;
      }
      this.player.kettleAnimPhase = 'drink';
      this.player.kettleAnimTimer = 0.85;
      this.drinkVisualTimer = 0.85;
    }
    if (this.mode === 'survival') {
      held.count -= 1;
      if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
      if (wasMilk) addItemToInventory(this.player.inventory, 'bucket', 1);
      if (isBoiledCup) addItemToInventory(this.player.inventory, 'water_cup', 1);
    }
    if (wasMilk || isBoiledCup) audio.drinkWater();
    else audio.eat();
    const gainedHp = Math.round(this.player.hp - prevHp);
    const label = isBoiledCup
      ? '+8 Nước sạch!'
      : gainedHp > 0
        ? `+${gainedHp} HP`
        : hydrationGain > 0
          ? `+${hydrationGain} Nước`
          : `Ăn ${def.name}!`;
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 2.1,
      label,
      (isBoiledCup || (hydrationGain > 0 && gainedHp === 0)) ? '#66dcff' : '#78f084'
    );
    if (isBoiledCup) {
      this.unlockAchievement('cozy_tea');
      this.inviteAiBotToTea();
      this.showToast(
        canSootheStomach
          ? 'Uống Ly nước đun sôi ấm áp — hết đau bụng & buồn nôn!'
          : 'Đã uống Ly nước đun sôi sạch sẽ!'
      );
    }
    this.emitSnapshot(true);
    return true;
  }

  private tryShootBow(charge = 0.65, angleOverride?: number): boolean {
    const held = this.player.inventory[this.player.selectedSlot];
    if (!held || held.id !== 'bow') return false;
    if (this.mode === 'survival' && !consumeItem(this.player.inventory, 'arrow', 1)) {
      this.showToast('Hết mũi tên!');
      return true;
    }
    const sx = this.player.x;
    const sy = this.player.y - 1.15;
    let angle = angleOverride;
    if (angle === undefined) {
      const worldPt = this.screenToWorld(this.mouseX, this.mouseY);
      angle = Math.atan2(worldPt.wy - sy, worldPt.wx - sx);
    }
    const { speed, damage } = getBowDrawParams(charge);
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    this.projectiles.push({
      id: this.nextEntityId++,
      x: sx,
      y: sy,
      vx,
      vy,
      fromPlayer: true,
      damage,
      life: 3.8,
      angle,
      kind: 'arrow',
    });
    this.player.facing = vx >= 0 ? 1 : -1;
    this.player.swingTimer = this.player.swingDuration;
    audio.bowShoot();
    this.emitSnapshot(true);
    return true;
  }

  private releaseBowShot() {
    if (!this.bowDrawing) return;
    const charge = this.bowDrawCharge;
    const angle = this.bowAimAngle;
    this.bowDrawing = false;
    this.bowDrawCharge = 0;
    this.tryShootBow(charge, angle);
  }

  private triggerPetMob(m: MobEntity) {
    this.player.facing = m.x >= this.player.x ? 1 : -1;
    this.player.petAnimTimer = 0.72;
    this.player.swingTimer = 0.3;
    m.petHappyTimer = 1.5;
    m.vx = 0;
    m.facing = this.player.x >= m.x ? 1 : -1;
    m.squashX = 1.18;
    m.squashY = 0.84;
    this.spawnParticles(m.x, m.y - m.h * 0.9, '#ff5c8a', 10, 3.4);
    this.spawnFloatingText(m.x, m.y - m.h - 0.3, '♥ Vuốt ve!', '#ff9ebb');
    audio.petHappy();
    this.notifyAiBotPlayerAction('pet_animal', getMobDisplayName(m.kind));
    this.showToast(`Bạn vừa vuốt ve ${getMobDisplayName(m.kind)}! Em ấy rất thích ♥`);
  }

  private tryInteractMob(m: MobEntity, held: ItemStack | null): boolean {
    if (m.kind === 'creeper' && held?.id === 'flint_and_steel') {
      this.igniteCreeper(m);
      return true;
    }
    if (m.kind === 'sheep' && held?.id === 'shears') {
      if (m.sheared) {
        this.showToast('Cừu vừa cắt lông xong, chờ chút lông mọc lại nhé!');
        return true;
      }
      const woolCount = 1 + Math.floor(Math.random() * 3);
      m.sheared = true;
      m.woolRegrowTimer = 90;
      this.spawnDrop(m.x, m.y - 0.7, { id: 'wool', count: woolCount });
      this.spawnParticles(m.x, m.y - 0.6, '#f5f2eb', 12, 4.2);
      this.player.swingTimer = this.player.swingDuration;
      audio.shear();
      this.notifyAiBotPlayerAction('shear_sheep');
      this.showToast(`Đã cắt được ${woolCount} Len trắng từ Cừu!`);
      this.emitSnapshot(true);
      return true;
    }
    if ((m.kind === 'cow' || m.kind === 'mooshroom') && held?.id === 'bucket') {
      if (this.mode === 'survival') {
        held.count -= 1;
        if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
      }
      const remMilk = addItemToInventory(this.player.inventory, 'milk_bucket', 1);
      if (remMilk > 0) this.spawnDrop(this.player.x, this.player.y - 0.8, { id: 'milk_bucket', count: remMilk });
      this.spawnParticles(m.x, m.y - 0.6, '#ffffff', 9, 3.2);
      this.player.swingTimer = this.player.swingDuration;
      audio.milkCow();
      this.notifyAiBotPlayerAction('milk_cow');
      this.showToast('Đã vắt được 1 Xô sữa tươi!');
      this.emitSnapshot(true);
      return true;
    }
    if (canRideMobKind(m.kind, m.tamed, m.isBaby) && (!held || !canTameMobWithItem(m.kind, held.id))) {
      const mountLabel = m.kind === 'horse' ? 'Ngựa' : 'Lạc đà';
      if (this.player.ridingMobId === m.id) {
        this.player.ridingMobId = null;
        this.player.vy = -5.5;
        this.showToast(`Đã xuống khỏi lưng ${mountLabel}.`);
      } else {
        this.player.ridingMobId = m.id;
        this.player.sitting = false;
        this.player.crawling = false;
        this.player.sleeping = false;
        m.sitting = false;
        m.sleeping = false;
        this.spawnParticles(m.x, m.y - 1.4, '#fde047', 10, 2.8);
        audio.mobVoice(m.kind, 'ambient', 0, 0.7);
        this.notifyAiBotPlayerAction(m.kind === 'horse' ? 'ride_horse' : 'ride_camel');
        this.showToast(
          m.kind === 'horse'
            ? '🐴 Đang cưỡi Ngựa! A/D phi nước đại, Space nhảy cao, C/Shift để xuống.'
            : 'Đang cưỡi Lạc đà! A/D chạy nhanh, Space nhảy, C/Shift để xuống.'
        );
      }
      this.emitSnapshot(true);
      return true;
    }
    if (canHealIronGolemWithItem(m.kind, held?.id, m.hp, m.maxHp)) {
      if (this.mode === 'survival' && held) {
        held.count -= 1;
        if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
      }
      const actualGain = Math.min(m.maxHp - m.hp, IRON_GOLEM_HEAL_AMOUNT);
      m.hp = Math.min(m.maxHp, m.hp + IRON_GOLEM_HEAL_AMOUNT);
      m.squashX = 1.14;
      m.squashY = 0.88;
      this.spawnParticles(m.x, m.y - m.h * 0.65, '#e8eef5', 11, 3.8);
      this.spawnParticles(m.x, m.y - m.h * 0.8, '#78f084', 6, 3.0);
      this.spawnFloatingText(m.x, m.y - m.h - 0.35, `+${Math.round(actualGain)} HP`, '#78f084');
      this.player.swingTimer = this.player.swingDuration;
      const spG = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 18);
      audio.mineHit('metal', spG.pan, Math.max(0.55, spG.volume));
      this.showToast(`Đã chữa trị +${Math.round(actualGain)} HP cho Người Sắt bằng Phôi sắt!`);
      this.emitSnapshot(true);
      return true;
    }
    if (m.kind === 'iron_golem' && held?.id === 'iron_ingot' && m.hp >= m.maxHp) {
      this.showToast('Người Sắt đang đầy máu rồi!');
      return true;
    }
    // Only Wolves (Dogs) and Cats can be tamed as loyal pets; all other animals eat & breed babies when 2 are fed!
    if (isTameableAnimal(m.kind)) {
      const tameCfg = TAME_CONFIG[m.kind];
      const strictPet = canSpeciesBeTamed(m.kind);
      const favNames = (tameCfg?.items ?? [])
        .slice(0, 2)
        .map((id) => ITEM_DEFS[id]?.name ?? id)
        .join(' hoặc ');

      // Feed baby animals so they grow day by day until adulthood!
      if (m.isBaby && held && canTameMobWithItem(m.kind, held.id)) {
        if (this.mode === 'survival') {
          held.count -= 1;
          if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
        }
        const growRes = feedAndGrowBabyAnimal(m, this.day);
        if (m.kind === 'panda') {
          m.eatingTimer = 4.0;
          m.eatingFood = 'bamboo';
          m.sitting = true;
          m.vx = 0;
        } else if (m.kind === 'polar_bear') {
          m.eatingTimer = 4.0;
          m.eatingFood = 'fish';
          m.sitting = true;
          m.vx = 0;
        }
        m.petHappyTimer = 1.4;
        this.player.swingTimer = this.player.swingDuration;
        audio.eat();
        if (growRes.matured) {
          this.spawnParticles(m.x, m.y - m.h * 0.85, '#fde047', 14, 4.0);
          this.spawnFloatingText(m.x, m.y - m.h - 0.35, '🌟 Trưởng thành rồi!', '#fde047');
          this.showToast(`🌟 Bé ${getMobDisplayName(m.kind)} đã ăn no và lớn thành trưởng thành rồi!`);
        } else {
          this.spawnParticles(m.x, m.y - m.h * 0.8, '#86efac', 10, 3.4);
          this.spawnFloatingText(m.x, m.y - m.h - 0.35, `🌱 Lớn thêm (${growRes.growthDays}/3)`, '#86efac');
          this.showToast(`🌱 Bé ${getMobDisplayName(m.kind)} ăn ngon và lớn dần lên! (${growRes.growthDays}/3 ngày)`);
        }
        this.emitSnapshot(true);
        return true;
      }

      if (strictPet && !m.tamed) {
        if (!held || !canTameMobWithItem(m.kind, held.id)) {
          this.showToast(`Cầm ${favNames || 'thức ăn yêu thích'} để thuần hoá ${getMobDisplayName(m.kind)}!`);
          return true;
        }
        if (this.mode === 'survival') {
          held.count -= 1;
          if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
        }
        m.tameItem = held.id;
        m.tamed = true;
        m.sitting = false;
        m.angry = false;
        m.fleeTimer = 0;
        m.targetMobId = null;
        m.homeX = this.player.x;
        this.spawnParticles(m.x, m.y - m.h * 0.85, '#ff4d79', 10, 3.6);
        this.spawnFloatingText(m.x, m.y - m.h - 0.35, `Đã thuần hoá!`, '#ff9ebb');
        this.player.swingTimer = this.player.swingDuration;
        const spTame = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 16);
        audio.mobVoice(m.kind, 'ambient', spTame.pan, Math.max(0.45, spTame.volume));
        this.unlockAchievement('tame_pet');
        this.showToast(
          m.kind === 'wolf'
            ? 'Đã thuần hoá Sói (Chó)! Chó sẽ đi theo và bảo vệ bạn.'
            : m.kind === 'horse'
              ? '🐴 Đã thuần hoá Ngựa! Chạm lại vào Ngựa (không cầm thức ăn) để cưỡi ngay!'
              : 'Đã thuần hoá Mèo! Cho 2 bé Mèo ăn để sinh mèo con.'
        );
        this.emitSnapshot(true);
        return true;
      }

      // Feed favorite food: trigger cute panda/polar_bear eating animation, heal if injured, OR enter Love Mode to breed!
      if (held && canTameMobWithItem(m.kind, held.id)) {
        const triggerCuteSnack = () => {
          if (m.kind === 'panda') {
            m.eatingTimer = 4.4;
            m.eatingFood = 'bamboo';
            m.sitting = true;
            m.vx = 0;
          } else if (m.kind === 'polar_bear') {
            m.eatingTimer = 4.4;
            m.eatingFood = 'fish';
            m.sitting = true;
            m.vx = 0;
          }
        };

        if (m.hp < m.maxHp) {
          const healGain = Math.max(4, Math.ceil(m.maxHp * 0.35));
          const actualGain = Math.min(m.maxHp - m.hp, healGain);
          m.hp = Math.min(m.maxHp, m.hp + healGain);
          if (this.mode === 'survival') {
            held.count -= 1;
            if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
          }
          triggerCuteSnack();
          this.spawnParticles(m.x, m.y - m.h * 0.8, '#ff6b9d', 9, 3.5);
          this.spawnFloatingText(m.x, m.y - m.h - 0.35, `+${Math.round(actualGain)} HP`, '#78f084');
          this.player.swingTimer = this.player.swingDuration;
          audio.eat();
          const spHeal = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 16);
          audio.mobVoice(m.kind, 'ambient', spHeal.pan, Math.max(0.4, spHeal.volume));
          this.showToast(`Đã cho ${getMobDisplayName(m.kind)} ăn (+${Math.round(actualGain)} HP)!`);
          this.emitSnapshot(true);
          return true;
        }
        if (canEnterLoveMode(m)) {
          if (this.mode === 'survival') {
            held.count -= 1;
            if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
          }
          m.loveTimer = BREED_LOVE_DURATION_SEC;
          m.angry = false;
          m.fleeTimer = 0;
          if (m.kind === 'panda' || m.kind === 'polar_bear') {
            m.eatingTimer = 2.4;
            m.eatingFood = m.kind === 'panda' ? 'bamboo' : 'fish';
            m.sitting = false;
          } else {
            m.sitting = false;
          }
          this.spawnParticles(m.x, m.y - m.h * 0.85, '#ff4d79', 11, 3.8);
          this.spawnFloatingText(m.x, m.y - m.h - 0.35, '♥ Muốn sinh con!', '#ff7aa8');
          this.player.swingTimer = this.player.swingDuration;
          audio.eat();
          const spLove = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 16);
          audio.mobVoice(m.kind, 'ambient', spLove.pan, Math.max(0.4, spLove.volume));
          this.showToast(`Đã cho ${getMobDisplayName(m.kind)} ăn! Cho thêm 1 con đồng loại ăn nữa để sinh con!`);
          this.emitSnapshot(true);
          return true;
        }
        if ((m.breedCooldown ?? 0) > 0 && !m.isBaby) {
          triggerCuteSnack();
          this.showToast(`${getMobDisplayName(m.kind)} cần nghỉ ${Math.ceil(m.breedCooldown!)} giây trước khi sinh thêm.`);
          this.emitSnapshot(true);
          return true;
        }
      }

      if (strictPet && m.tamed) {
        m.sitting = !m.sitting;
        this.player.petAnimTimer = 0.6;
        m.petHappyTimer = 1.25;
        this.spawnParticles(m.x, m.y - m.h * 0.7, m.sitting ? '#ffd93d' : '#78f084', 6, 2.5);
        this.player.swingTimer = this.player.swingDuration;
        this.showToast(
          m.sitting
            ? `${getMobDisplayName(m.kind)} đang ngồi chờ.`
            : `${getMobDisplayName(m.kind)} đang đi theo bạn!`
        );
        this.emitSnapshot(true);
        return true;
      }

      // Non-tameable wild/farm animal: pet & hint favorite breeding food
      this.triggerPetMob(m);
      this.showToast(
        `Cho 2 ${getMobDisplayName(m.kind)} ăn ${favNames || 'thức ăn yêu thích'} để sinh con! (Chỉ thuần hoá được Sói & Mèo)`
      );
      this.emitSnapshot(true);
      return true;
    }
    if (m.kind === 'villager') {
      if (m.sleeping) {
        m.sleeping = false;
        m.wakeTimer = 8;
      }
      const goHome = isVillagerGoHomeTime(this.timeOfDay);
      const dlg = pickVillagerDialogue({
        audience: 'player',
        profession: m.profession,
        isNight: goHome,
        weather: this.weather,
        seedIndex: m.id + this.day + Math.floor(this.elapsed),
      });
      m.chatBubble = dlg.text;
      m.chatTimer = 3.2;
      m.chatCooldown = 10;
      const sp = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 18);
      audio.mobVoice('villager', 'ambient', sp.pan, Math.max(0.5, sp.volume));
      this.modal = { kind: 'trade', mobId: m.id };
      this.clearInputs();
      this.emitSnapshot(true);
      return true;
    }
    return false;
  }

  private tryUseHeldUtility(held: ItemStack | null): boolean {
    if (held?.id === 'compass') {
      if (this.currentDimension === 'nether') {
        this.showToast('La bàn quay loạn xạ — không thể dò đường ở Địa ngục!');
        this.emitSnapshot(true);
        return true;
      }
      const dx = Math.round(this.world.villageX - this.player.x);
      const dirText = Math.abs(dx) < 6 ? 'ngay gần bạn!' : dx > 0 ? `cách ${dx}m về phía Đông →` : `cách ${Math.abs(dx)}m về phía Tây ←`;
      this.showToast(`La bàn: Làng ở ${dirText}`);
      this.emitSnapshot(true);
      return true;
    }
    if (held?.id === 'clock') {
      const hour = Math.floor(((this.timeOfDay * 24) + 6) % 24);
      const phase = this.timeOfDay > 0.52 || this.timeOfDay < 0.04 ? 'Ban đêm' : 'Ban ngày';
      this.showToast(`Đồng hồ: ${String(hour).padStart(2, '0')}:00 (${phase}) · Ngày ${this.day} · Mùa ${SEASON_LABELS[this.season]}`);
      this.emitSnapshot(true);
      return true;
    }
    if (held?.id === 'bow') {
      // Handled via hold-to-draw & release in updateMiningAndCombat / onPointerUp
      return true;
    }
    if (held?.id === 'ender_eye' || held?.id === 'ender_pearl') {
      return this.throwEnderProjectile(held.id);
    }
    if (held?.id === 'magic_hammer') {
      const pt = this.screenToWorld(this.mouseX, this.mouseY);
      return this.useMagicHammerAt(Math.floor(pt.wx), Math.floor(pt.wy));
    }
    if (held?.id === 'electric_kettle') {
      return this.useHeldKettle();
    }
    return false;
  }

  useHeldKettle(): boolean {
    if (this.screenState !== 'playing' || this.modal) return false;
    const held = this.player.inventory[this.player.selectedSlot];
    if (!held || held.id !== 'electric_kettle') return false;
    const p = this.player;
    const nearWater = Boolean(this.findNearbyWaterTile());
    const hasWaterCup = this.mode === 'creative' || countItem(p.inventory, 'water_cup') > 0;
    const hasWaterBucket = countItem(p.inventory, 'water_bucket') > 0;
    const res = resolveKettleInteractAction({
      kettleWaterState: p.kettleWaterState ?? 'empty',
      isBoiling: (p.kettleBoilProgress ?? 0) > 0,
      nearWater,
      hasWaterCup,
      hasWaterBucket,
    });
    if (res.action === 'scoop' || res.action === 'scoop_bucket') {
      if (res.action === 'scoop_bucket' && this.mode === 'survival') {
        if (consumeItem(p.inventory, 'water_bucket', 1)) {
          const remB = addItemToInventory(p.inventory, 'bucket', 1);
          if (remB > 0) this.spawnDrop(p.x, p.y - 0.8, { id: 'bucket', count: remB });
        }
      }
      p.kettleWaterState = 'raw';
      p.kettleBoilProgress = 0;
      p.kettleAnimPhase = 'scoop';
      p.kettleAnimTimer = 0.85;
      p.swingTimer = 0.34;
      audio.waterSplash(0.75);
      this.spawnParticles(p.x + p.facing * 0.65, p.y - 0.7, '#7de0ff', 10, 2.8);
      this.spawnFloatingText(p.x, p.y - 2.15, res.action === 'scoop_bucket' ? 'Rót nước vào Ấm!' : 'Múc nước!', '#7de0ff');
    } else if (res.action === 'boil') {
      p.kettleWaterState = 'raw';
      p.kettleBoilProgress = 0.01;
      p.kettleAnimPhase = 'boil';
      p.kettleAnimTimer = KETTLE_BOIL_DURATION_SEC;
      audio.uiClick();
      this.spawnParticles(p.x + p.facing * 0.5, p.y - 1.0, '#fde047', 7, 2.2);
      this.spawnFloatingText(p.x, p.y - 2.15, 'Đang đun sôi...', '#fbbf24');
    } else if (res.action === 'pour') {
      p.kettleWaterState = 'empty';
      p.kettleBoilProgress = 0;
      p.kettleAnimPhase = 'pour';
      p.kettleAnimTimer = 1.25;
      p.swingTimer = 0.45;
      if (this.mode === 'survival') {
        consumeItem(p.inventory, 'water_cup', 1);
      }
      const rem = addItemToInventory(p.inventory, 'boiled_water_cup', 1);
      if (rem > 0) {
        this.spawnDrop(p.x, p.y - 0.8, { id: 'boiled_water_cup', count: rem });
      }
      audio.drinkWater();
      this.unlockAchievement('cozy_tea');
      this.spawnParticles(p.x + p.facing * 0.68, p.y - 0.95, '#e0f2fe', 12, 2.6);
      this.spawnFloatingText(p.x, p.y - 2.15, '+1 Ly nước đun sôi!', '#67e8f9');
    } else {
      audio.uiClick();
    }
    this.showToast(res.message);
    this.emitSnapshot(true);
    return true;
  }

  pourWaterBucketIntoKettle(): boolean {
    if (this.screenState !== 'playing' || this.modal) return false;
    const held = this.player.inventory[this.player.selectedSlot];
    if (!held || held.id !== 'water_bucket') return false;
    const p = this.player;
    if (countItem(p.inventory, 'electric_kettle') <= 0) {
      this.showToast('Cần có Ấm siêu tốc trong túi đồ hoặc đặt xuống đất để rót nước vào!');
      return false;
    }
    if ((p.kettleWaterState ?? 'empty') !== 'empty' || (p.kettleBoilProgress ?? 0) > 0) {
      this.showToast('Ấm siêu tốc trong túi đang có nước rồi!');
      return false;
    }
    if (this.mode === 'survival') {
      p.inventory[p.selectedSlot] = { id: 'bucket', count: 1 };
    }
    p.kettleWaterState = 'raw';
    p.kettleBoilProgress = 0;
    p.kettleAnimPhase = 'scoop';
    p.kettleAnimTimer = 0.85;
    p.swingTimer = 0.34;
    audio.waterSplash(0.75);
    this.spawnParticles(p.x + p.facing * 0.6, p.y - 0.9, '#7de0ff', 10, 2.6);
    this.spawnFloatingText(p.x, p.y - 2.15, 'Đã cho nước vào Ấm!', '#7de0ff');
    this.showToast('Đã rót nước từ Xô nước vào Ấm siêu tốc! Mở Ấm lên để đun sôi nhé.');
    this.emitSnapshot(true);
    return true;
  }

  private throwEnderProjectile(itemId: string): boolean {
    const worldPt = this.screenToWorld(this.mouseX, this.mouseY);
    const sx = this.player.x;
    const sy = this.player.y - 1.2;
    const dx = worldPt.wx - sx;
    const dy = worldPt.wy - sy;
    const len = Math.hypot(dx, dy) || 1;
    const speed = 17.5;
    if (this.mode === 'survival' && !consumeItem(this.player.inventory, itemId, 1)) {
      return false;
    }
    this.projectiles.push({
      id: this.nextEntityId++,
      x: sx,
      y: sy,
      vx: (dx / len) * speed,
      vy: (dy / len) * speed - 2.2,
      fromPlayer: true,
      damage: 0,
      life: 4.5,
      angle: Math.atan2(dy, dx),
      kind: 'ender_eye',
    });
    this.player.facing = dx >= 0 ? 1 : -1;
    this.player.swingTimer = this.player.swingDuration;
    audio.bowShoot();
    this.spawnParticles(sx, sy, '#2dc98a', 7, 3.2);
    this.emitSnapshot(true);
    return true;
  }

  private isSeedOrCropBlock(blockId?: BlockId): boolean {
    return (
      blockId === BlockId.WHEAT_0 ||
      blockId === BlockId.CARROT_CROP ||
      blockId === BlockId.POTATO_CROP ||
      blockId === BlockId.MELON_STEM ||
      blockId === BlockId.BERRY_BUSH ||
      blockId === BlockId.SAPLING
    );
  }

  private isPlantableSoil(blockId: BlockId): boolean {
    return (
      blockId === BlockId.FARMLAND ||
      blockId === BlockId.GRASS ||
      blockId === BlockId.DIRT ||
      blockId === BlockId.SNOW_GRASS ||
      blockId === BlockId.MYCELIUM ||
      blockId === BlockId.PODZOL ||
      blockId === BlockId.MUD
    );
  }

  private getTreeStyleForBiome(biome: BiomeType): 'oak' | 'birch' | 'spruce' | 'acacia' | 'jungle' | 'cherry' | 'dark_oak' | 'mangrove' {
    if (biome === 'cherry_grove') return 'cherry';
    if (biome === 'dark_forest') return 'dark_oak';
    if (biome === 'mangrove_swamp' || biome === 'swamp') return 'mangrove';
    if (biome === 'birch_forest' || biome === 'flower_forest') return 'birch';
    if (biome === 'taiga' || biome === 'old_growth_taiga' || biome === 'mountains' || biome === 'snowy_plains' || biome === 'ice_spikes') return 'spruce';
    if (biome === 'savanna') return 'acacia';
    if (biome === 'jungle' || biome === 'bamboo_jungle') return 'jungle';
    return 'oak';
  }

  private tryPlaceBlockAt(tx: number, ty: number): boolean {
    if (!inBounds(tx, ty)) return false;
    const held = this.player.inventory[this.player.selectedSlot];
    const heldDef = held ? ITEM_DEFS[held.id] : undefined;
    if (!held) return false;
    if (heldDef?.wallId !== undefined) {
      if (!isWithinPlacementReach(this.player.x, this.player.y, tx, ty, MAX_PLACE_REACH)) {
        this.showToast('Chỉ đặt tường cách tối đa 4 khối!');
        return false;
      }
      const wIdx = tileIndex(tx, ty);
      if (this.world.walls[wIdx] === heldDef.wallId) return false;
      this.world.walls[wIdx] = heldDef.wallId;
      if (this.mode === 'survival') {
        held.count -= 1;
        if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
      }
      this.player.swingTimer = this.player.swingDuration;
      audio.blockPlace('stone');
      this.spawnParticles(tx + 0.5, ty + 0.5, '#c9b79c', 6, 2.4);
      this.emitSnapshot(true);
      return true;
    }
    if (heldDef?.blockId === undefined) return false;

    let placeX = tx;
    let placeY = ty;
    let idx = tileIndex(placeX, placeY);
    let cur = this.world.tiles[idx] as BlockId;
    let placedDecorAtop = false;

    // Allow clicking directly on a soil block while holding seeds/saplings/crops to plant above it
    if (
      this.isSeedOrCropBlock(heldDef.blockId) &&
      this.isPlantableSoil(cur) &&
      inBounds(tx, ty - 1)
    ) {
      const above = this.world.tiles[tileIndex(tx, ty - 1)] as BlockId;
      if (above === BlockId.AIR || BLOCK_DEFS[above]?.replaceable) {
        placeY = ty - 1;
        idx = tileIndex(placeX, placeY);
        cur = above;
      }
    } else if (!this.isSeedOrCropBlock(heldDef.blockId) && isDecorativePlaceableBlock(heldDef.blockId)) {
      // Allow placing decorative blocks cleanly atop another solid block or furniture
      const resolved = resolveBlockPlacementCoords(
        tx,
        ty,
        heldDef.blockId,
        this.world.width,
        WORLD_H,
        (qx, qy) => this.getBlockAt(qx, qy)
      );
      if (resolved.placedAtop) {
        placeX = resolved.placeX;
        placeY = resolved.placeY;
        idx = tileIndex(placeX, placeY);
        cur = this.world.tiles[idx] as BlockId;
        placedDecorAtop = true;
      }
    }

    // Enforce maximum 4-block placement distance from player
    if (!isWithinPlacementReach(this.player.x, this.player.y, placeX, placeY, MAX_PLACE_REACH)) {
      this.showToast('Chỉ đặt đồ cách tối đa 4 khối!');
      return false;
    }

    if (cur !== BlockId.AIR && !BLOCK_DEFS[cur]?.replaceable) return false;

    // Avoid suffocating player inside solid block (including player-placed / house wood logs)
    const blockActsSolid = BLOCK_DEFS[heldDef.blockId].solid || isWoodLogBlock(heldDef.blockId);
    const pOverlap =
      blockActsSolid &&
      placeX + 1 > this.player.x - this.player.w / 2 &&
      placeX < this.player.x + this.player.w / 2 &&
      placeY + 1 > this.player.y - this.player.h &&
      placeY < this.player.y;
    if (pOverlap) return false;

    // Special planting rule for wheat, carrots, potatoes, melons, berry bushes & saplings
    if (this.isSeedOrCropBlock(heldDef.blockId) && !placedDecorAtop) {
      const below = inBounds(placeX, placeY + 1)
        ? (this.world.tiles[tileIndex(placeX, placeY + 1)] as BlockId)
        : BlockId.AIR;
      if (!this.isPlantableSoil(below)) {
        this.showToast('Cần trồng hạt giống và cây con trên đất!');
        return false;
      }
      if (
        (heldDef.blockId === BlockId.WHEAT_0 ||
          heldDef.blockId === BlockId.CARROT_CROP ||
          heldDef.blockId === BlockId.POTATO_CROP ||
          heldDef.blockId === BlockId.MELON_STEM) &&
        (below === BlockId.GRASS || below === BlockId.DIRT || below === BlockId.SNOW_GRASS || below === BlockId.PODZOL)
      ) {
        this.world.tiles[tileIndex(placeX, placeY + 1)] = BlockId.FARMLAND;
        this.syncTileUpdate(placeX, placeY + 1, BlockId.FARMLAND);
      }
    }

    if (heldDef.blockId === BlockId.WATER && shouldWaterEvaporateInDimension(this.currentDimension)) {
      this.spawnParticles(placeX + 0.5, placeY + 0.5, '#e8eef5', 14, 4.2);
      audio.campfireSizzle();
      this.showToast('Nước bốc hơi ngay lập tức ở Địa ngục!');
      this.emitSnapshot(true);
      return true;
    }

    this.world.tiles[idx] = heldDef.blockId;
    this.fluidLevel[idx] = 0;
    if (heldDef.blockId === BlockId.CHEST) {
      this.world.chests[`${placeX},${placeY}`] = {
        key: `${placeX},${placeY}`,
        items: new Array(18).fill(null),
      };
      this.syncTileUpdate(placeX, placeY, heldDef.blockId, this.currentDimension, {
        chest: this.world.chests[`${placeX},${placeY}`],
      });
    } else {
      if (heldDef.blockId === BlockId.SAPLING) {
        if (!this.world.saplingGrowth) this.world.saplingGrowth = {};
        const biome = this.world.biomes[placeX] ?? 'plains';
        this.world.saplingGrowth[`${placeX},${placeY}`] = {
          plantedAtSec: getWorldTotalTimeSec(this.day, this.timeOfDay),
          stage: 0,
          style: this.getTreeStyleForBiome(biome),
        };
      }
      if (isWoodLogBlock(heldDef.blockId)) {
        if (!this.world.placedLogs) this.world.placedLogs = {};
        this.world.placedLogs[`${placeX},${placeY}`] = 1;
      }
      this.syncTileUpdate(placeX, placeY, heldDef.blockId);
    }
    if (this.mode === 'survival') {
      held.count -= 1;
      if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
    }
    this.aimPlayerToward(placeX + 0.5, placeY + 0.5);
    this.player.swingTimer = this.player.swingDuration;
    if (isDecorativePlaceableBlock(heldDef.blockId)) {
      this.unlockAchievement('builder');
    }
    this.spawnParticles(placeX + 0.5, placeY + 0.5, this.isSeedOrCropBlock(heldDef.blockId) ? '#7dd457' : '#d6c39c', 6, 3);
    if (this.isSeedOrCropBlock(heldDef.blockId)) {
      this.spawnFloatingText(placeX + 0.5, placeY + 0.15, 'Đã trồng!', '#98f58e');
    }
    this.emitSnapshot(true);
    return true;
  }

  private tryUseFlintAndSteel(tx: number, ty: number): boolean {
    if (!inBounds(tx, ty)) return false;
    if (!isWithinPlacementReach(this.player.x, this.player.y, tx, ty, MAX_PLACE_REACH)) {
      this.showToast('Chỉ thắp lửa trong phạm vi 4 khối!');
      return true;
    }
    if (this.getBlockAt(tx, ty) === BlockId.TNT) {
      this.igniteTntAt(tx, ty);
      return true;
    }
    const res = tryIgniteNetherPortal(
      tx,
      ty,
      this.world.width,
      WORLD_H,
      (x, y) => this.getBlockAt(x, y),
      (x, y, b) => {
        if (!inBounds(x, y)) return;
        const idx = tileIndex(x, y);
        this.world.tiles[idx] = b;
        this.fluidLevel[idx] = 0;
        this.syncTileUpdate(x, y, b);
      }
    );
    this.aimPlayerToward(tx + 0.5, ty + 0.5);
    this.player.swingTimer = this.player.swingDuration;
    audio.flintIgnite();
    if (res.ignited) {
      this.portalCooldown = Math.max(this.portalCooldown, 2.2);
      this.portalDwellTimer = 0;
      this.portalHintShown = false;
      for (const cell of res.portalTiles) {
        this.spawnParticles(cell.x + 0.5, cell.y + 0.5, '#c77dff', 4, 3.4);
      }
      this.spawnParticles(tx + 0.5, ty + 0.5, '#ff9f38', 10, 4.2);
      this.showToast('Cánh cổng Địa ngục đã mở! Hãy bước vào và đứng trong cổng để xuống Địa ngục.');
      this.emitSnapshot(true);
    } else {
      const fireSpot = findGroundFirePlacement(
        tx,
        ty,
        this.world.width,
        WORLD_H,
        (x, y) => this.getBlockAt(x, y)
      );
      if (fireSpot) {
        const idx = tileIndex(fireSpot.x, fireSpot.y);
        this.world.tiles[idx] = BlockId.FIRE;
        this.fluidLevel[idx] = 0;
        this.syncTileUpdate(fireSpot.x, fireSpot.y, BlockId.FIRE);
        this.groundFireTimers.set(`${fireSpot.x},${fireSpot.y}`, 22);
        this.spawnParticles(fireSpot.x + 0.5, fireSpot.y + 0.5, '#ff9f38', 10, 3.6);
        this.showToast('Đã nhóm lửa! Ném thức ăn sống vào lửa để nướng chín!');
        this.emitSnapshot(true);
      } else {
        this.spawnParticles(tx + 0.5, ty + 0.5, '#ffb84d', 6, 3.0);
        this.showToast('Cần khung Hắc diện thạch kín tối thiểu 2×3 ô để mở Cổng Địa ngục!');
      }
    }
    return true;
  }

  private handleRightAction() {
    const worldPt = this.screenToWorld(this.mouseX, this.mouseY);
    const held = this.player.inventory[this.player.selectedSlot];

    // 1. Interact with nearby mobs (shears on sheep, bucket on cow, trade with villager)
    for (const m of this.mobs) {
      if (m.deadTimer > 0) continue;
      const distPlayer = Math.hypot(m.x - this.player.x, m.y - this.player.y);
      if (distPlayer > MAX_REACH) continue;
      const nearCursor =
        !this.usedKeyboardAim &&
        Math.abs(worldPt.wx - m.x) < 0.85 &&
        worldPt.wy >= m.y - m.h - 0.15 &&
        worldPt.wy <= m.y + 0.15;
      const nearFront = this.usedKeyboardAim && distPlayer <= MAX_REACH && (m.x - this.player.x) * this.player.facing >= -0.3;

      if ((nearCursor || nearFront) && this.tryInteractMob(m, held)) {
        return;
      }
    }

    // 2. Utility held items (compass, clock, bow)
    if (this.tryUseHeldUtility(held)) return;

    const target = this.getTargetTile();
    if (target && target.inRange) {
      const idx = tileIndex(target.x, target.y);
      const cur = this.world.tiles[idx] as BlockId;
      const heldDef = held ? ITEM_DEFS[held.id] : undefined;

      // 3. Flint & Steel ignites Obsidian / Crying Obsidian Nether Portal frames
      if (held?.id === 'flint_and_steel') {
        if (this.tryUseFlintAndSteel(target.x, target.y)) return;
      }

      // 3a. Hoe tills grass/dirt/podzol into farmland
      if (
        heldDef?.toolKind === 'hoe' &&
        (cur === BlockId.GRASS || cur === BlockId.DIRT || cur === BlockId.SNOW_GRASS || cur === BlockId.PODZOL)
      ) {
        this.world.tiles[idx] = BlockId.FARMLAND;
        this.syncTileUpdate(target.x, target.y, BlockId.FARMLAND);
        this.player.swingTimer = this.player.swingDuration;
        this.spawnParticles(target.x + 0.5, target.y + 0.3, '#6e4926', 6, 3);
        this.emitSnapshot(true);
        return;
      }

      // 3b. Bone meal instantly grows wheat, melon stems or saplings
      if (held?.id === 'bone_meal') {
        if (cur === BlockId.WHEAT_0 || cur === BlockId.WHEAT_1 || cur === BlockId.WHEAT_2) {
          this.world.tiles[idx] = BlockId.WHEAT_3;
          this.syncTileUpdate(target.x, target.y, BlockId.WHEAT_3);
          if (this.mode === 'survival') {
            held.count -= 1;
            if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
          }
          this.spawnParticles(target.x + 0.5, target.y + 0.5, '#78f084', 10, 4);
          this.player.swingTimer = this.player.swingDuration;
          this.showToast('Lúa mì đã chín vàng!');
          this.emitSnapshot(true);
          return;
        }
        if (cur === BlockId.MELON_STEM) {
          this.world.tiles[idx] = BlockId.MELON_BLOCK;
          this.syncTileUpdate(target.x, target.y, BlockId.MELON_BLOCK);
          if (this.mode === 'survival') {
            held.count -= 1;
            if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
          }
          this.spawnParticles(target.x + 0.5, target.y + 0.5, '#78f084', 10, 4);
          this.player.swingTimer = this.player.swingDuration;
          this.showToast('Dưa hấu đã chín lớn!');
          this.emitSnapshot(true);
          return;
        }
        if (cur === BlockId.SAPLING) {
          if (this.world.saplingGrowth) delete this.world.saplingGrowth[`${target.x},${target.y}`];
          this.world.tiles[idx] = BlockId.AIR;
          this.syncTileUpdate(target.x, target.y, BlockId.AIR);
          const b = this.world.biomes[target.x] ?? 'plains';
          placeTree(this.world.tiles, target.x, target.y, 5 + Math.floor(Math.random() * 2), this.getTreeStyleForBiome(b));
          if (this.mode === 'survival') {
            held.count -= 1;
            if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
          }
          this.spawnParticles(target.x + 0.5, target.y + 0.5, '#78f084', 12, 4.5);
          this.player.swingTimer = this.player.swingDuration;
          this.showToast('Cây non đã mọc lớn!');
          this.emitSnapshot(true);
          return;
        }
      }

      // 3c. Interactive block (table/furnace/chest/door/bed/wheat_ripe/harvest_food/bookshelf/tnt)
      // If holding a decorative block and clicking a surface with open space above it, place decor atop instead!
      const canPlaceDecorAtop =
        heldDef?.blockId !== undefined &&
        isDecorativePlaceableBlock(heldDef.blockId) &&
        resolveBlockPlacementCoords(target.x, target.y, heldDef.blockId, this.world.width, WORLD_H, (qx, qy) => this.getBlockAt(qx, qy)).placedAtop;
      if (!canPlaceDecorAtop && this.interactBlock(target.x, target.y)) return;

      // 3d. Right-click directly on water to drink when thirsty (unless holding a placeable block)
      if (cur === BlockId.WATER && heldDef?.blockId === undefined && this.player.thirst < this.player.maxThirst - 0.4) {
        if (this.tryDrinkWaterFrom(target.x, target.y, 7)) return;
      }

      // 4. Flexible 360° block placement (plantable seeds/crops on soil first; other food eats smoothly!)
      const heldIsPlantableFoodOnSoil =
        heldDef?.category === 'food' &&
        this.isSeedOrCropBlock(heldDef.blockId) &&
        ((this.isPlantableSoil(cur) &&
          inBounds(target.x, target.y - 1) &&
          (this.world.tiles[tileIndex(target.x, target.y - 1)] === BlockId.AIR ||
            BLOCK_DEFS[this.world.tiles[tileIndex(target.x, target.y - 1)] as BlockId]?.replaceable)) ||
          ((cur === BlockId.AIR || BLOCK_DEFS[cur]?.replaceable) &&
            inBounds(target.x, target.y + 1) &&
            this.isPlantableSoil(this.world.tiles[tileIndex(target.x, target.y + 1)] as BlockId)));
      if (heldDef?.category === 'food' && !heldIsPlantableFoodOnSoil) {
        if (this.tryEatHeld()) return;
      }
      if (this.tryPlaceBlockAt(target.x, target.y)) return;
    }

    // 5. Fallback: Eat held food cleanly on right-click / interact!
    const heldDef = held ? ITEM_DEFS[held.id] : undefined;
    if (heldDef?.category === 'food') {
      this.tryEatHeld();
    }
  }

  private tryMeleeAttack(useFrontAim = false): boolean {
    if (this.playerAttackCooldown > 0 || this.player.swingTimer > 0.08) return false;
    const worldPt = this.screenToWorld(this.mouseX, this.mouseY);
    const heldId = this.player.inventory[this.player.selectedSlot]?.id ?? null;
    const dmg = getWeaponDamage(heldId);

    for (const m of this.mobs) {
      if (m.deadTimer > 0) continue;
      const distPlayer = Math.hypot(m.x - this.player.x, m.y - m.h / 2 - (this.player.y - 0.9));
      if (distPlayer > MAX_REACH) continue;

      const inFront = (m.x - this.player.x) * this.player.facing >= -0.4 && distPlayer <= MAX_REACH;
      const distMouse = Math.hypot(worldPt.wx - m.x, worldPt.wy - (m.y - m.h / 2));
      if ((useFrontAim && inFront) || (!useFrontAim && distMouse <= 1.75)) {
        const dir = m.x >= this.player.x ? 1 : -1;
        this.damageMob(m, dmg, dir, true);
        this.aimPlayerToward(m.x, m.y - m.h * 0.5);
        this.player.swingTimer = this.player.swingDuration;
        this.playerAttackCooldown = PLAYER_ATTACK_COOLDOWN;
        this.lastHitId = m.id;
        return true;
      }
    }
    return false;
  }

  private damageMob(
    m: MobEntity,
    dmg: number,
    dir: number,
    byPlayer: boolean,
    attackerMobId?: number,
    allowEnderTeleport = true
  ) {
    m.hp -= dmg;
    m.hitFlash = 0.14;
    const stun = computeLightStunParams(m.kind);
    m.vx = dir * stun.kbSpeed;
    m.vy = stun.vyPop;
    m.knockbackTimer = stun.stunDuration;
    m.stunTimer = stun.stunDuration;
    m.squashX = 1.16;
    m.squashY = 0.86;
    if (m.neutral && !m.tamed && m.kind !== 'iron_golem') {
      if (!m.isMansionMob || byPlayer || attackerMobId !== undefined) {
        m.angry = true;
      }
    }
    m.sleeping = false;
    m.sitting = false;
    m.wakeTimer = 10;
    // Mob-vs-mob retaliation: if hurt by another mob, turn around and fight back!
    if (attackerMobId !== undefined && attackerMobId !== m.id && m.hp > 0) {
      m.targetMobId = attackerMobId;
      m.retaliateTimer = 14;
      if (m.kind !== 'iron_golem') m.angry = true;
      m.sleeping = false;
      m.fleeTimer = 0;
    }
    if (byPlayer && m.kind === 'villager') {
      m.sleeping = false;
      m.wakeTimer = 10;
      m.fleeTimer = 3.5;
    }
    // Pack vs. solitary animal retaliation vs. flee-on-hit (fox, bee, camel, horse, aquatic fish/axolotl, prey)
    if (byPlayer && !m.tamed && isTameableAnimal(m.kind)) {
      const beh = ANIMAL_BEHAVIOR_CONFIG[m.kind];
      if (beh?.retaliates && !isFleeOnPlayerHitAnimal(m.kind)) {
        const alertIds = new Set(getPackAlertMobIds(m, this.mobs));
        for (const other of this.mobs) {
          if (alertIds.has(other.id)) {
            other.angry = true;
            other.fleeTimer = 0;
          }
        }
        if (m.hp > 0) {
          if (beh.pack && alertIds.size > 1) {
            this.showToast(`Đàn ${getMobDisplayName(m.kind)} nổi giận tấn công bạn!`);
          } else {
            this.showToast(`${getMobDisplayName(m.kind)} quay lại tấn công bạn!`);
          }
        }
      } else {
        const fleeDir: 1 | -1 = m.x >= this.player.x ? 1 : -1;
        m.angry = false;
        m.fleeTimer = 4.2;
        m.aiDir = fleeDir;
        m.facing = fleeDir;
      }
    }
    audio.hitMob();
    const sp = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 20);
    audio.mobVoice(m.kind, m.hp <= 0 ? 'death' : 'hurt', sp.pan, Math.max(0.45, sp.volume));
    this.spawnFloatingText(m.x, m.y - m.h - 0.2, `-${dmg}`, byPlayer ? '#ffe169' : '#ff8c66');
    this.spawnParticles(m.x, m.y - m.h * 0.5, '#d94c3d', 6, 3.8);
    this.hitstopTimer = m.hp <= 0 ? 0.04 : 0.018;
    this.trauma = Math.min(1, this.trauma + (m.hp <= 0 ? 0.22 : 0.08));

    if (m.hp <= 0) {
      m.deadTimer = 0.42;
      this.stats.mobsDefeated += 1;
      if (byPlayer && (m.hostile || m.neutral)) {
        this.unlockAchievement('first_kill');
      }
      this.dropMobLoot(m);
      if (
        byPlayer &&
        LAND_ANIMAL_KINDS.has(m.kind) &&
        this.aiBot &&
        this.aiBot.enabled &&
        Math.hypot(m.x - this.aiBot.x, m.y - this.aiBot.y) <= 20
      ) {
        this.triggerAiBotCryForAnimal(m.kind, 'player_kill');
      }
    } else if (m.kind === 'enderman' && allowEnderTeleport) {
      const tp = findRandomEndermanTeleportPos({
        curX: m.x,
        curY: m.y,
        width: this.world.width,
        height: WORLD_H,
        getBlock: (tx, ty) => (inBounds(tx, ty) ? this.getBlockAt(tx, ty) : BlockId.AIR),
        isBlockedTile: (tx, ty) =>
          isHouseInteriorOrWall(
            tx,
            ty,
            (qx, qy) => (inBounds(qx, qy) ? this.getBlockAt(qx, qy) : BlockId.AIR),
            (qx, qy) => (inBounds(qx, qy) ? (this.world.walls[tileIndex(qx, qy)] as WallId) : WallId.NONE)
          ),
        rand: () => Math.random(),
      });
      if (tp) {
        this.spawnParticles(m.x, m.y - m.h * 0.5, '#c084fc', 12, 4.2);
        m.x = tp.x;
        m.y = tp.y;
        m.vx = 0;
        m.vy = 0;
        m.knockbackTimer = 0;
        m.stunTimer = 0;
        m.onGround = true;
        this.spawnParticles(m.x, m.y - m.h * 0.5, '#a855f7', 12, 4.2);
        const spTp = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 22);
        audio.enderTeleport(spTp.pan, Math.max(0.4, spTp.volume));
      }
    }
  }

  private dropMobLoot(m: MobEntity) {
    const drop = (id: string, count: number) => {
      if (count > 0) this.spawnDrop(m.x, m.y - 0.6, { id, count });
    };
    switch (m.kind) {
      case 'cow':
        drop('raw_beef', 1 + Math.floor(Math.random() * 2));
        drop('leather', 1 + Math.floor(Math.random() * 2));
        break;
      case 'pig':
        drop('raw_pork', 1 + Math.floor(Math.random() * 2));
        break;
      case 'sheep':
        drop('wool', 1 + Math.floor(Math.random() * 2));
        drop('raw_pork', 1);
        break;
      case 'chicken':
        drop('raw_chicken', 1);
        drop('feather', 1 + Math.floor(Math.random() * 2));
        break;
      case 'wolf':
        drop('leather', 1);
        if (Math.random() < 0.4) drop('bone', 1);
        break;
      case 'fox':
        drop('leather', 1);
        if (Math.random() < 0.5) drop('sweet_berries', 1 + Math.floor(Math.random() * 2));
        break;
      case 'ocelot':
        drop('string', 1);
        if (Math.random() < 0.45) drop('feather', 1);
        break;
      case 'rabbit':
        drop('raw_chicken', 1);
        drop('leather', 1);
        if (Math.random() < 0.35) drop('carrot', 1);
        break;
      case 'panda':
        drop('bamboo', 1 + Math.floor(Math.random() * 2));
        break;
      case 'polar_bear':
        drop('raw_beef', 1 + Math.floor(Math.random() * 2));
        drop('leather', 1);
        break;
      case 'camel':
        drop('leather', 2);
        break;
      case 'frog':
        drop('wheat_seeds', 1);
        break;
      case 'horse':
      case 'donkey':
        drop('leather', 1 + Math.floor(Math.random() * 2));
        break;
      case 'llama':
        drop('leather', 1);
        drop('wool', 1);
        break;
      case 'goat':
        drop('wool', 1);
        break;
      case 'cat':
        drop('string', 1 + Math.floor(Math.random() * 2));
        break;
      case 'mooshroom':
        drop('raw_beef', 1 + Math.floor(Math.random() * 2));
        drop('leather', 1);
        break;
      case 'parrot':
        drop('feather', 2 + Math.floor(Math.random() * 2));
        break;
      case 'bee':
        drop('flower_yellow', 1);
        break;
      case 'turtle':
        drop('wheat_seeds', 1);
        break;
      case 'dolphin':
      case 'axolotl':
        drop('raw_chicken', 1);
        break;
      case 'cod':
      case 'salmon':
      case 'tropical_fish':
        drop('raw_fish', 1);
        break;
      case 'bat':
        drop('leather', 1);
        break;
      case 'zombie':
        drop('rotten_flesh', 1 + Math.floor(Math.random() * 2));
        if (Math.random() < 0.22) drop('raw_iron', 1);
        break;
      case 'skeleton':
        drop('bone', 1 + Math.floor(Math.random() * 2));
        drop('arrow', 2 + Math.floor(Math.random() * 3));
        break;
      case 'creeper':
        drop('gunpowder', 1 + Math.floor(Math.random() * 2));
        break;
      case 'spider':
        drop('string', 2);
        break;
      case 'enderman':
        drop('ender_pearl', 1);
        break;
      case 'villager':
        drop('emerald', 1);
        drop('bread', 1);
        break;
      case 'iron_golem':
        drop('iron_ingot', 3 + Math.floor(Math.random() * 2));
        drop('flower_red', 1);
        break;
      case 'witch':
        drop('glass', 1 + Math.floor(Math.random() * 2));
        if (Math.random() < 0.65) drop('redstone', 2);
        if (Math.random() < 0.55) drop('glowstone', 1);
        if (Math.random() < 0.5) drop('apple', 1);
        if (Math.random() < 0.35) drop('emerald', 1);
        break;
      case 'piglin':
        drop('gold_ingot', 1 + (Math.random() < 0.45 ? 1 : 0));
        if (Math.random() < 0.5) drop('rotten_flesh', 1);
        break;
      case 'wither_skeleton':
        drop('coal', 1 + Math.floor(Math.random() * 2));
        drop('bone', 1 + Math.floor(Math.random() * 2));
        break;
      case 'blaze':
        drop('blaze_rod', 1 + (Math.random() < 0.4 ? 1 : 0));
        break;
      case 'ghast':
        drop('ghast_tear', 1);
        drop('gunpowder', 1 + Math.floor(Math.random() * 2));
        break;
      case 'strider':
        drop('string', 1 + (Math.random() < 0.5 ? 1 : 0));
        break;
      case 'magma_cube':
        drop('coal', 1);
        if (Math.random() < 0.35) drop('blaze_rod', 1);
        break;
      case 'hoglin':
        drop('raw_pork', 2 + Math.floor(Math.random() * 2));
        if (Math.random() < 0.65) drop('leather', 1);
        break;
      case 'zombified_piglin':
        drop('gold_ingot', 1);
        if (Math.random() < 0.55) drop('rotten_flesh', 1);
        break;
      case 'pillager':
        drop('arrow', 2 + Math.floor(Math.random() * 3));
        drop('emerald', 1);
        if (Math.random() < 0.25) drop('bow', 1);
        break;
      case 'vindicator':
        drop('emerald', 1 + Math.floor(Math.random() * 2));
        if (Math.random() < 0.45) drop('iron_ingot', 1);
        if (Math.random() < 0.2) drop('iron_axe', 1);
        break;
      case 'evoker':
        drop('emerald', 2 + Math.floor(Math.random() * 3));
        if (Math.random() < 0.35) drop('golden_apple', 1);
        break;
    }
  }

  private damagePlayer(rawDmg: number, dir: number, cause = '', bypassArmor = false, attackerMobId?: number) {
    if (this.mode === 'creative' || this.player.invulnTimer > 0 || this.screenState !== 'playing') return;
    const def = getArmorDefense(this.player.armor);
    const dmg = bypassArmor ? Math.max(1, Math.round(rawDmg)) : computeIncomingDamage(rawDmg, def);
    this.player.hp = Math.max(0, this.player.hp - dmg);
    this.player.sitting = false;
    this.player.hitFlash = 0.22;
    this.player.invulnTimer = 0.55;
    this.player.vx = dir * 5.2;
    this.player.vy = -4.2;
    this.player.squashX = 1.2;
    this.player.squashY = 0.8;
    this.hitstopTimer = 0.04;
    this.trauma = Math.min(1, this.trauma + 0.42);
    audio.playerHurt();
    this.spawnFloatingText(this.player.x, this.player.y - 2.1, `-${dmg}`, '#ff5e57');
    this.spawnParticles(this.player.x, this.player.y - 1.0, '#ff4d4d', 10, 5);

    if (attackerMobId !== undefined) {
      this.lastPlayerAttackerMobId = attackerMobId;
      this.lastPlayerAttackedAt = this.elapsed;
      if (this.aiBot && this.aiBot.enabled && !isAiBotSulking(this.aiBot.affection) && !this.peaceful) {
        this.aiBot.attackTargetMobId = attackerMobId;
        this.aiBot.activity = 'combat_assist';
        this.aiBot.teaPhase = null;
        this.aiBot.sitting = false;
        this.aiBot.heldItemId = 'iron_sword';
        this.aiBot.decisionTimer = 4.0;
        if (this.aiBot.chatTimer <= 0) {
          this.aiBot.chatBubble = 'Á ai dám đánh bạn của mình hả?! Để mình xử lý nó ngay! ⚔️';
          this.aiBot.chatTimer = 3.6;
        }
      }
    }

    // Only tamed dogs (wolves) actively defend the owner against attackers!
    if (attackerMobId !== undefined && this.player.hp > 0) {
      for (const pet of this.mobs) {
        if (
          pet.tamed &&
          shouldTamedMobDefendPlayer(pet.kind) &&
          !pet.sitting &&
          pet.deadTimer <= 0 &&
          pet.id !== attackerMobId
        ) {
          if (Math.hypot(pet.x - this.player.x, pet.y - this.player.y) <= 20) {
            pet.targetMobId = attackerMobId;
            pet.retaliateTimer = 14;
          }
        }
      }
    }

    if (this.player.hp <= 0) {
      // Drop ALL inventory items & equipped armor at death spot so player can recover them!
      const dx = this.player.x;
      const dy = this.player.y - 0.6;
      let droppedCount = 0;
      for (let i = 0; i < this.player.inventory.length; i++) {
        const stack = this.player.inventory[i];
        if (stack && stack.count > 0) {
          this.spawnDrop(dx, dy, stack, true);
          this.player.inventory[i] = null;
          droppedCount++;
        }
      }
      for (const slot of ['helmet', 'chestplate', 'leggings', 'boots'] as ArmorSlot[]) {
        const piece = this.player.armor[slot];
        if (piece && piece.count > 0) {
          this.spawnDrop(dx, dy, piece, true);
          this.player.armor[slot] = null;
          droppedCount++;
        }
      }
      this.screenState = 'gameover';
      this.modal = null;
      this.clearInputs();
      this.syncBodyState();
      const coordNote = droppedCount > 0 ? ` Đồ đã rơi tại (${Math.round(dx)}, ${Math.round(dy)})!` : '';
      this.showToast(`${cause || 'Bạn đã ngã xuống!'}${coordNote}`);
    }
    this.emitSnapshot(true);
  }

  private spawnDrop(x: number, y: number, item: ItemStack, deathDrop = false) {
    this.drops.push({
      id: this.nextEntityId++,
      x,
      y,
      vx: (Math.random() - 0.5) * (deathDrop ? 5.2 : 3.5),
      vy: -3.2 - Math.random() * (deathDrop ? 2.4 : 1.5),
      item: { ...item },
      age: 0,
      pickupDelay: deathDrop ? 0.6 : 0.25,
      deathDrop,
    });
  }

  private spawnParticles(x: number, y: number, color: string, count: number, speed: number) {
    let spawned = 0;
    for (const pt of this.particles) {
      if (pt.active) continue;
      pt.active = true;
      pt.x = x + (Math.random() - 0.5) * 0.4;
      pt.y = y + (Math.random() - 0.5) * 0.4;
      pt.vx = (Math.random() - 0.5) * speed * 2;
      pt.vy = -Math.random() * speed * 1.2 - 1;
      pt.size = 3 + Math.floor(Math.random() * 4);
      pt.color = color;
      pt.maxLife = 0.35 + Math.random() * 0.4;
      pt.life = pt.maxLife;
      pt.gravity = 18;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string) {
    for (const ft of this.floatingTexts) {
      if (ft.active) continue;
      ft.active = true;
      ft.x = x;
      ft.y = y;
      ft.vy = -1.6;
      ft.text = text;
      ft.color = color;
      ft.maxLife = 0.85;
      ft.life = ft.maxLife;
      return;
    }
  }

  private showToast(msg: string) {
    this.toastText = msg;
    this.toastTimer = 3.2;
  }

  private explode(cx: number, cy: number, radius: number) {
    const sp = computeSpatialAudio(cx - this.player.x, cy - this.player.y, 34);
    audio.explosion(sp.pan, Math.max(0.35, sp.volume));
    this.trauma = 1.0;
    this.hitstopTimer = 0.06;
    this.spawnParticles(cx, cy, '#ffad33', 28, 10);
    this.spawnParticles(cx, cy, '#595550', 20, 7);

    const r = Math.ceil(radius);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const tx = Math.floor(cx + dx);
        const ty = Math.floor(cy + dy);
        if (!inBounds(tx, ty)) continue;
        const b = this.world.tiles[tileIndex(tx, ty)] as BlockId;
        if (b === BlockId.BEDROCK || b === BlockId.OBSIDIAN || b === BlockId.WATER || b === BlockId.LAVA) continue;
        if (b !== BlockId.AIR) {
          this.world.tiles[tileIndex(tx, ty)] = BlockId.AIR;
          this.syncTileUpdate(tx, ty, BlockId.AIR);
          if (Math.random() < 0.35 && BLOCK_DEFS[b]?.drop) {
            this.spawnDrop(tx + 0.5, ty + 0.5, { id: BLOCK_DEFS[b].drop!, count: 1 });
          }
        }
      }
    }

    const pDist = Math.hypot(this.player.x - cx, this.player.y - 0.8 - cy);
    if (pDist < radius + 1.8) {
      const dmg = Math.max(2, Math.round((1 - pDist / (radius + 2.2)) * 12));
      this.damagePlayer(dmg, this.player.x >= cx ? 1 : -1, 'Bạn bị Creeper làm nổ tung!');
    }
    if (this.aiBot && this.aiBot.enabled && this.mode === 'survival') {
      const bDist = Math.hypot(this.aiBot.x - cx, this.aiBot.y - 0.8 - cy);
      if (bDist < radius + 1.8) {
        const bDmg = Math.max(2, Math.round((1 - bDist / (radius + 2.2)) * 12));
        this.damageAiBot(bDmg, this.aiBot.x >= cx ? 1 : -1, 'Vụ nổ');
      }
    }
    for (const m of this.mobs) {
      if (m.deadTimer > 0) continue;
      const d = Math.hypot(m.x - cx, m.y - 0.5 - cy);
      if (d < radius + 1.2) {
        this.damageMob(m, 10, m.x >= cx ? 1 : -1, false);
      }
    }
  }

  private damageAiBot(rawDmg: number, pushDir: number, sourceLabel: string, attackerMobId?: number) {
    const bot = this.aiBot;
    if (!bot || !bot.enabled || this.mode !== 'survival') return;
    if (bot.hitFlash > 0.08) return;
    const def = bot.armor ? getArmorDefense(bot.armor) : 0;
    const dmg = computeIncomingDamage(rawDmg, def);
    bot.hp = Math.max(0, bot.hp - dmg);
    bot.sitting = false;
    bot.sleeping = false;
    bot.teaPhase = null;
    bot.hitFlash = 0.24;
    bot.vx = (pushDir || 1) * 4.6;
    bot.vy = -3.8;
    bot.squashX = 1.18;
    bot.squashY = 0.82;
    bot.expression = 'surprised';
    this.spawnFloatingText(bot.x, bot.y - 2.1, `-${dmg}`, '#fb7185');
    this.spawnParticles(bot.x, bot.y - 1.0, '#fb7185', 8, 3.8);
    if (attackerMobId !== undefined && !isAiBotSulking(bot.affection)) {
      bot.attackTargetMobId = attackerMobId;
      bot.activity = 'combat_assist';
      bot.heldItemId = 'iron_sword';
      bot.decisionTimer = 3.5;
      if (bot.chatTimer <= 0) {
        bot.chatBubble = `Ui da! ${sourceLabel} đánh mình kìa! Để mình phản công! ⚔️`;
        bot.chatTimer = 3.2;
      }
    }
    if (bot.hp <= 0) {
      bot.hp = bot.maxHp;
      bot.x = this.player.x + (this.player.facing > 0 ? -1.8 : 1.8);
      bot.y = this.player.y;
      bot.vx = 0;
      bot.vy = 0;
      bot.activity = 'follow';
      bot.attackTargetMobId = null;
      bot.expression = 'cry';
      bot.cryTimer = 4.5;
      bot.chatBubble = `Huhu ${sourceLabel} đánh đau quá nên mình chạy về núp cạnh bạn hồi sức nè! 😭`;
      bot.chatTimer = 5.0;
      this.spawnParticles(bot.x, bot.y - 1.0, '#fda4af', 12, 3.0);
      this.showToast(`${bot.name} bị ${sourceLabel} đánh ngất và đã hồi sức về cạnh bạn!`);
    }
  }

  private resolveMonsterCombatTarget(
    m: MobEntity,
    distToPlayer: number,
    canSeePlayer: boolean
  ): { targetX: number; targetY: number; targetDist: number; targetKind: 'player' | 'bot'; canSee: boolean } {
    const bot = this.aiBot;
    if (bot && bot.enabled && !bot.sleeping && this.mode === 'survival' && !this.peaceful) {
      const distToBot = Math.hypot(bot.x - m.x, bot.y - m.y);
      const canSeeBot = shouldMonsterSeePlayer({
        monsterX: m.x,
        monsterY: m.y,
        playerX: bot.x,
        playerY: bot.y,
        playerCrawling: Boolean(bot.crawling),
        maxRange: MONSTER_VISION_RANGE,
      });
      const preferBot =
        (canSeeBot && !canSeePlayer) ||
        (canSeeBot && distToBot + 0.6 < distToPlayer) ||
        (m.angry && !canSeePlayer && distToBot <= 22);
      if (preferBot) {
        return { targetX: bot.x, targetY: bot.y, targetDist: distToBot, targetKind: 'bot', canSee: true };
      }
    }
    return {
      targetX: this.player.x,
      targetY: this.player.y,
      targetDist: distToPlayer,
      targetKind: 'player',
      canSee: canSeePlayer,
    };
  }

  private loop = (now: number) => {
    const t0 = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = null;
    }
    if (this.achievementBannerTimer > 0) {
      this.achievementBannerTimer -= dt;
      if (this.achievementBannerTimer <= 0) {
        this.achievementBanner = null;
        this.emitSnapshot(true);
      }
    }

    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    if (this.screenState === 'title') {
      // Live animated parallax tour over the village & landscape!
      const tourX = this.world.villageX - 4 + Math.sin(this.elapsed * 0.14) * 14;
      this.camX += (tourX - this.camX) * Math.min(1, dt * 2.5);
      this.camY += (this.world.villageY - 4 - this.camY) * Math.min(1, dt * 2.5);
      this.timeOfDay = (this.timeOfDay + dt * 0.008) % 1;
      this.updateMobs(dt * 0.8, false);
      this.updateParticles(dt);
    } else if (this.screenState === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        this.stepSimulation(dt);
      }
    }

    this.lastFrameDt = Math.max(0.001, Math.min(0.05, dt));
    this.render();

    this.snapshotAccum += dt;
    const snapInterval = this.modal?.kind === 'inventory' ? 0.55 : 0.14;
    if (this.snapshotAccum >= snapInterval) {
      this.snapshotAccum = 0;
      this.emitSnapshot(false);
    }

    // Keep gameplay running smoothly at native vsync (no 16ms stall hitch on active frames!)
    if (this.screenState === 'paused') {
      this.rafTimeoutId = window.setTimeout(() => {
        this.rafTimeoutId = null;
        this.rafId = requestAnimationFrame(this.loop);
      }, 90);
    } else {
      this.rafId = requestAnimationFrame(this.loop);
    }
    void t0;
  };

  private aimPlayerToward(wx: number, wy: number) {
    this.player.facing = wx >= this.player.x ? 1 : -1;
    this.targetHeadPitch = computeHeadPitch(this.player.x, this.player.y - 1.55, wx, wy);
    this.lookHoldTimer = 0.58;
  }

  private stepSimulation(dt: number) {
    // Smooth cinematic night-to-morning sleep transition: keep all mobs, weather, fluids & environment moving live!
    if (this.sleepTransition.active) {
      const botStillRunningToBed = Boolean(
        this.aiBot?.enabled &&
          this.aiBot.activity === 'sleep' &&
          !this.aiBot.sleeping &&
          this.aiBot.sleepTargetBedX !== null &&
          this.sleepTransition.progress >= 0.72
      );
      const timeStepDt = botStillRunningToBed ? dt * 0.08 : dt;
      const sRes = stepSleepTransition(this.sleepTransition, timeStepDt, SLEEP_TRANSITION_DURATION_SEC);
      this.sleepTransition.progress = sRes.progress;
      this.sleepTransition.active = sRes.active;
      this.timeOfDay = sRes.currentTimeOfDay;
      this.player.sleeping = sRes.active;
      this.player.vx = 0;
      this.player.vy = 0;
      // Frame the bed & horizon gently so player watches stars fade into sunrise while world stays alive
      const targetCamX = Math.max(this.viewW / (2 * TILE_SIZE), Math.min(this.world.width - this.viewW / (2 * TILE_SIZE), this.player.x));
      const targetCamY = Math.max(this.viewH / (2 * TILE_SIZE), Math.min(WORLD_H - this.viewH / (2 * TILE_SIZE), this.player.y - 3.6));
      this.camX += (targetCamX - this.camX) * Math.min(1, dt * 4);
      this.camY += (targetCamY - this.camY) * Math.min(1, dt * 4);

      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.4);
      const sleepCycle = advanceSeasonAndWeather(
        {
          season: this.season,
          weather: this.weather,
          seasonTimer: this.seasonTimer,
          weatherTimer: this.weatherTimer,
        },
        dt,
        Math.random
      );
      const prevSleepSeason = this.season;
      const prevSleepWeather = this.weather;
      this.season = sleepCycle.next.season;
      this.weather = sleepCycle.next.weather;
      this.seasonTimer = sleepCycle.next.seasonTimer;
      this.weatherTimer = sleepCycle.next.weatherTimer;
      if (this.currentDimension === 'overworld' && this.season !== prevSleepSeason) {
        if (this.season === 'winter') {
          applyWinterNoelDecorations(this.world);
        } else if (prevSleepSeason === 'winter') {
          clearWinterNoelDecorations(this.world);
        }
      }
      const wasWetSleep = prevSleepWeather === 'rain' || prevSleepWeather === 'thunder';
      if (wasWetSleep && this.weather === 'clear') {
        this.postRainRainbowTimer = 95;
      } else if (this.weather !== 'clear') {
        this.postRainRainbowTimer = 0;
      }

      // Advance furnaces, campfires, water/lava fluids, crops, falling trees, mobs, projectiles & drops while sleeping
      for (const key in this.world.furnaces) {
        stepFurnace(this.world.furnaces[key], dt);
      }
      if (this.world.campfires) {
        for (const key in this.world.campfires) {
          this.world.campfires[key] = stepCampfireState(this.world.campfires[key], dt);
        }
      }
      const spx = Math.floor(this.player.x);
      const spy = Math.floor(this.player.y);
      this.waterFlowAccum += dt;
      if (this.waterFlowAccum >= 0.18) {
        this.waterFlowAccum = 0;
        stepFluidWindow(this.world.tiles, this.fluidLevel, this.world.width, WORLD_H, spx - 52, spx + 52, spy - 32, spy + 32, 'water');
      }
      this.lavaFlowAccum += dt;
      if (this.lavaFlowAccum >= 0.48) {
        this.lavaFlowAccum = 0;
        stepFluidWindow(this.world.tiles, this.fluidLevel, this.world.width, WORLD_H, spx - 52, spx + 52, spy - 32, spy + 32, 'lava');
      }
      this.updateFallingTrees(dt);
      this.updateMobs(dt, false);
      this.updateAiBot(dt);
      this.updateProjectiles(dt);
      this.updateDrops(dt);
      this.updateParticles(dt);

      if (sRes.finished) {
        this.player.sleeping = false;
        this.day += 1;
        this.stats.day = this.day;
        this.player.sleeplessTimeSec = 0;
        this.player.lastSleptDay = this.day;
        this.player.isFatigued = false;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 6);
        for (const m of this.mobs) {
          if (m.kind === 'villager' || m.kind === 'cat') {
            m.sleeping = false;
            m.wakeTimer = 0;
          }
          if (m.deadTimer <= 0 && m.isBaby && m.kind !== 'villager') {
            const adv = advanceBabyAnimalDailyGrowth(m, this.day);
            if (adv.matured) {
              this.spawnParticles(m.x, m.y - m.h * 0.7, '#fde047', 10, 3.0);
              this.spawnFloatingText(m.x, m.y - m.h - 0.3, '🌟 Trưởng thành!', '#fde047');
            }
          }
        }
        if (this.aiBot && this.aiBot.enabled) {
          this.aiBot.sleeping = false;
          this.aiBot.sleepTargetBedX = null;
          this.aiBot.sleepTargetBedY = null;
          this.aiBot.activity = 'follow';
          this.aiBot.expression = 'happy';
          this.aiBot.emote = 'wave';
          this.aiBot.emoteTimer = 2.5;
          this.aiBot.hunger = Math.max(this.aiBot.hunger ?? 20, 14);
          this.aiBot.thirst = Math.max(this.aiBot.thirst ?? 20, 14);
          this.aiBot.chatBubble = pickAiBotChatLine('wake_morning', Math.random());
          this.aiBot.chatTimer = 4.2;
        }
        audio.ambientBird();
        this.spawnParticles(this.player.x, this.player.y - 1.2, '#ffe88a', 12, 3.2);
        this.showToast(`Chào buổi sáng Ngày ${this.day} · Mùa ${SEASON_LABELS[this.season]}! Ngủ ngon hết mệt rồi!`);
        this.emitSnapshot(true);
      }
      return;
    }

    // Day/night cycle (5 min morning->night + 5 min night->morning; 15-min season rotation)
    this.timeOfDay += dt / DAY_LENGTH_SEC;
    if (this.timeOfDay >= 1) {
      this.timeOfDay -= 1;
      this.day += 1;
      this.stats.day = this.day;
      for (const m of this.mobs) {
        if (m.deadTimer <= 0 && m.isBaby && m.kind !== 'villager') {
          const adv = advanceBabyAnimalDailyGrowth(m, this.day);
          if (adv.matured) {
            this.spawnParticles(m.x, m.y - m.h * 0.7, '#fde047', 10, 3.0);
            this.spawnFloatingText(m.x, m.y - m.h - 0.3, '🌟 Trưởng thành!', '#fde047');
          }
        }
      }
      this.showToast(`Ngày ${this.day} bắt đầu! · Mùa ${SEASON_LABELS[this.season]}`);
    }

    // 4 seasons rotate every 15 minutes; weather rolls randomly per season
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.4);
    const cycle = advanceSeasonAndWeather(
      {
        season: this.season,
        weather: this.weather,
        seasonTimer: this.seasonTimer,
        weatherTimer: this.weatherTimer,
      },
      dt,
      Math.random
    );
    const prevActiveSeason = this.season;
    const prevWeather = this.weather;
    this.season = cycle.next.season;
    this.weather = cycle.next.weather;
    this.seasonTimer = cycle.next.seasonTimer;
    this.weatherTimer = cycle.next.weatherTimer;
    const wasRainOrStorm = prevWeather === 'rain' || prevWeather === 'thunder';
    if (wasRainOrStorm && this.weather === 'clear') {
      this.postRainRainbowTimer = 95;
      this.showToast('🌈 Trời vừa tạnh mưa! Cầu vồng rực rỡ xuất hiện kìa!');
    } else if (this.weather !== 'clear') {
      this.postRainRainbowTimer = 0;
    } else if (this.postRainRainbowTimer > 0) {
      this.postRainRainbowTimer = Math.max(0, this.postRainRainbowTimer - dt);
    }
    if (cycle.seasonChanged) {
      if (this.currentDimension === 'overworld') {
        if (this.season === 'winter') {
          applyWinterNoelDecorations(this.world);
        } else if (prevActiveSeason === 'winter') {
          clearWinterNoelDecorations(this.world);
        }
      }
      const rareTag = isSpecialRareWeather(this.weather) ? ' · Hiện tượng hiếm!' : '';
      if (this.season === 'spring' && this.currentDimension === 'overworld') {
        this.showToast(`🧧 Chào Mùa Xuân! Làng mạc trang trí Tết & bắn pháo hoa rực rỡ!${rareTag}`);
      } else if (this.season === 'winter' && this.currentDimension === 'overworld') {
        this.springFireworks = [];
        this.showToast(`🎄 Mùa Đông đến rồi! Nông thôn trang trí cây thông & đèn Noel ấm áp! (${WEATHER_LABELS[this.weather]}${rareTag})`);
      } else {
        this.springFireworks = [];
        this.showToast(`Chào Mùa ${SEASON_LABELS[this.season]}! (${WEATHER_LABELS[this.weather]}${rareTag})`);
      }
    } else if (cycle.weatherChanged && !(wasRainOrStorm && this.weather === 'clear')) {
      if (isSpecialRareWeather(this.weather)) {
        this.showToast(`✨ Hiện tượng thời tiết hiếm toàn thế giới: ${WEATHER_LABELS[this.weather]}!`);
      } else {
        this.showToast(`Thời tiết thay đổi: ${WEATHER_LABELS[this.weather]}`);
      }
    }
    this.updateSpringVillageFireworks(dt);
    // Periodic exploration & seasonal village celebration achievements
    if (Math.floor(this.elapsed) !== Math.floor(this.elapsed - dt) && this.currentDimension === 'overworld') {
      if (Math.abs(this.player.x - this.world.spawnX) >= 70) {
        this.unlockAchievement('explorer');
      }
      const nearVillage = (this.world.structures ?? []).some(
        (s) => s.kind === 'village' && Math.abs(s.x - this.player.x) <= 34
      );
      if (nearVillage) {
        if (this.season === 'winter') {
          this.unlockAchievement('winter_noel');
        }
        if (isSpringTetActive(this.season, this.currentDimension) && (this.timeOfDay > 0.52 || this.timeOfDay < 0.04)) {
          this.unlockAchievement('tet_festival');
        }
      }
    }
    if (this.currentDimension === 'overworld') {
      if (this.weather === 'thunder') {
        this.thunderTimer -= dt;
        if (this.thunderTimer <= 0) {
          this.thunderTimer = 6 + Math.random() * 9;
          this.lightningFlash = 0.9;
          audio.thunder();
          this.trauma = Math.min(1, this.trauma + 0.14);
        }
      }
    } else {
      this.lightningFlash = 0;
    }

    // Gentle looping C418-inspired background felt-piano music
    const isNightAmb = this.timeOfDay > 0.52 || this.timeOfDay < 0.04;
    this.ambientMusicTimer -= dt;
    if (this.ambientMusicTimer <= 0) {
      this.ambientMusicTimer = 17.5 + Math.random() * 4.5;
      audio.playBackgroundMusic(isNightAmb, this.season === 'winter');
    }

    // Clearer layered Minecraft-style ambient environment soundscape (caves, weather & biome)
    const ptxAmb = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.x)));
    const curBiomeAmb = this.world.biomes[ptxAmb] ?? 'plains';
    const isCaveAmb = isPlayerInCave({
      playerX: this.player.x,
      playerY: this.player.y,
      getTile: (tx, ty) =>
        inBounds(tx, ty)
          ? {
              tile: this.world.tiles[tileIndex(tx, ty)] as BlockId,
              wall: this.world.walls[tileIndex(tx, ty)] as WallId,
            }
          : { tile: BlockId.BEDROCK, wall: WallId.STONE },
    });
    const regWeatherAmb =
      this.currentDimension === 'nether'
        ? 'clear'
        : resolveBiomeWeather(this.weather, curBiomeAmb, this.season, this.timeOfDay);
    if (
      this.currentDimension === 'overworld' &&
      !isCaveAmb &&
      (regWeatherAmb === 'rain' ||
        regWeatherAmb === 'thunder' ||
        regWeatherAmb === 'monsoon' ||
        regWeatherAmb === 'rainbow_shower')
    ) {
      this.rainAmbientTimer -= dt;
      if (this.rainAmbientTimer <= 0) {
        this.rainAmbientTimer = 0.78;
        audio.ambientRain(regWeatherAmb === 'thunder' || regWeatherAmb === 'monsoon');
      }
    }
    if (isCaveAmb) {
      this.caveAmbientTimer -= dt;
      if (this.caveAmbientTimer <= 0) {
        this.caveAmbientTimer = 6.5 + Math.random() * 5.5;
        audio.ambientCave();
      }
      this.caveDripTimer -= dt;
      if (this.caveDripTimer <= 0) {
        this.caveDripTimer = 2.2 + Math.random() * 3.0;
        audio.ambientDrip();
      }
      this.cavePebbleTimer -= dt;
      if (this.cavePebbleTimer <= 0) {
        this.cavePebbleTimer = 4.0 + Math.random() * 5.5;
        audio.ambientCavePebble();
      }
    }
    this.envAmbientTimer -= dt;
    if (this.envAmbientTimer <= 0) {
      this.envAmbientTimer = 2.4 + Math.random() * 1.8;
      const ptx = Math.floor(this.player.x);
      const pty = Math.floor(this.player.y);
      let nearWater = false;
      let nearLava = false;
      for (let dy = -3; dy <= 3 && (!nearWater || !nearLava); dy++) {
        for (let dx = -7; dx <= 7; dx++) {
          const b = this.getBlockAt(ptx + dx, pty + dy);
          if (b === BlockId.WATER) nearWater = true;
          else if (b === BlockId.LAVA) nearLava = true;
        }
      }
      if (nearLava) {
        audio.ambientLava();
      } else if (nearWater) {
        audio.ambientWater();
      }
      if (this.currentDimension === 'overworld' && !isCaveAmb) {
        audio.ambientBiome(curBiomeAmb, isNightAmb, this.weather === 'snow' || this.season === 'winter');
      }
    }
    const mountainWindIntensity =
      this.currentDimension === 'overworld' &&
      !isCaveAmb &&
      this.shelterFactor < 0.7 &&
      (curBiomeAmb === 'mountains' || this.player.y <= 34)
        ? (curBiomeAmb === 'mountains'
            ? Math.max(0.45, Math.min(1, (44 - this.player.y) / 14))
            : Math.max(0.25, Math.min(0.85, (36 - this.player.y) / 12))) *
          (1 - this.shelterFactor * 0.85)
        : 0;
    audio.updateMountainWind(mountainWindIntensity);
    audio.updateMusicBoxListener(this.player.x, this.player.y);

    if (this.season === 'spring' && this.currentDimension === 'overworld' && !isCaveAmb && !isNightAmb && this.weather === 'clear') {
      this.springBirdTimer -= dt;
      if (this.springBirdTimer <= 0) {
        this.springBirdTimer = 4.5 + Math.random() * 3.5;
        audio.ambientBird();
      }
    }

    // Step primed TNT blocks (4-second fuse when lit by Flint & Steel or activated)
    for (let i = this.ignitedTnts.length - 1; i >= 0; i--) {
      const tnt = this.ignitedTnts[i];
      tnt.timer -= dt;
      if (Math.random() < dt * 16) {
        this.spawnParticles(tnt.x + 0.5, tnt.y + 0.1, '#ffd43b', 1, 2.2);
      }
      if (tnt.timer <= 0) {
        this.ignitedTnts.splice(i, 1);
        this.explode(tnt.x + 0.5, tnt.y + 0.5, 3.8);
      }
    }

    // Active furnaces keep smelting even while exploring!
    for (const key in this.world.furnaces) {
      stepFurnace(this.world.furnaces[key], dt);
    }

    // Active campfires roast raw fish into cooked fish!
    if (this.world.campfires) {
      this.campfireSizzleTimer = Math.max(0, this.campfireSizzleTimer - dt);
      for (const key in this.world.campfires) {
        const cf = this.world.campfires[key];
        const parts = key.split(',');
        const cfx = Number(parts[0]);
        const cfy = Number(parts[1]);
        if (this.getBlockAt(cfx, cfy) !== BlockId.CAMPFIRE) {
          delete this.world.campfires[key];
          continue;
        }
        const wasReady = cf.ready;
        const nextCf = stepCampfireState(cf, dt);
        this.world.campfires[key] = nextCf;
        if (!wasReady && nextCf.ready) {
          this.spawnParticles(cfx + 0.5, cfy + 0.15, '#ffe066', 10, 3.2);
          this.spawnFloatingText(cfx + 0.5, cfy - 0.3, 'Cá chín!', '#ffe066');
          const spCf = computeSpatialAudio(cfx + 0.5 - this.player.x, cfy + 0.5 - this.player.y, 16);
          if (spCf.volume > 0.08) audio.campfireSizzle(spCf.pan, spCf.volume);
        } else if (nextCf.cooking && this.campfireSizzleTimer <= 0 && Math.random() < 0.25) {
          this.spawnParticles(cfx + 0.5, cfy + 0.1, '#d9d9d9', 1, 1.1);
          const spCf = computeSpatialAudio(cfx + 0.5 - this.player.x, cfy + 0.5 - this.player.y, 14);
          if (spCf.volume > 0.12) audio.campfireSizzle(spCf.pan, spCf.volume * 0.6);
          this.campfireSizzleTimer = 1.1;
        }
      }
    }

    // Active electric kettles (held & placed) advance boiling progress & animations
    if ((this.player.kettleAnimTimer ?? 0) > 0) {
      this.player.kettleAnimTimer = Math.max(0, (this.player.kettleAnimTimer ?? 0) - dt);
      if (this.player.kettleAnimTimer <= 0 && (this.player.kettleBoilProgress ?? 0) <= 0) {
        this.player.kettleAnimPhase = null;
      }
    }
    if ((this.player.kettleBoilProgress ?? 0) > 0) {
      const heldNow = this.player.inventory[this.player.selectedSlot];
      const boilStep = stepKettleBoilProgress(this.player.kettleBoilProgress ?? 0, dt, KETTLE_BOIL_DURATION_SEC);
      this.player.kettleBoilProgress = boilStep.progress;
      if (heldNow?.id === 'electric_kettle') {
        this.player.kettleAnimPhase = 'boil';
        if (Math.random() < dt * 8) {
          this.spawnParticles(this.player.x + this.player.facing * 0.55, this.player.y - 1.15, '#f1f5f9', 1, 1.5);
        }
      }
      if (boilStep.finished) {
        this.player.kettleBoilProgress = 0;
        this.player.kettleWaterState = 'boiled';
        this.player.kettleAnimPhase = null;
        this.player.kettleAnimTimer = 0;
        audio.pickup();
        this.spawnParticles(this.player.x + this.player.facing * 0.55, this.player.y - 1.15, '#86efac', 10, 2.8);
        this.spawnFloatingText(this.player.x, this.player.y - 2.15, 'Nước đã sôi!', '#86efac');
        this.showToast('Ấm siêu tốc đã đun sôi nước! Bấm Rót vào Ly để uống an toàn.');
        this.emitSnapshot(true);
      }
    }
    if (this.world.kettleTimers && this.world.furnitureStates) {
      for (const kKey in this.world.kettleTimers) {
        const parts = kKey.split(',');
        const kx = Number(parts[0]);
        const ky = Number(parts[1]);
        if (this.getBlockAt(kx, ky) !== BlockId.ELECTRIC_KETTLE) {
          delete this.world.kettleTimers[kKey];
          continue;
        }
        const kStep = stepKettleBoilProgress(this.world.kettleTimers[kKey] ?? 0, dt, KETTLE_BOIL_DURATION_SEC);
        this.world.kettleTimers[kKey] = kStep.progress;
        if (Math.random() < dt * 5) {
          this.spawnParticles(kx + 0.5, ky + 0.12, '#e2e8f0', 1, 1.2);
        }
        if (kStep.finished) {
          delete this.world.kettleTimers[kKey];
          this.world.furnitureStates[kKey] = 3;
          audio.pickup();
          this.spawnParticles(kx + 0.5, ky + 0.25, '#86efac', 9, 2.6);
          this.spawnFloatingText(kx + 0.5, ky - 0.15, 'Nước đã sôi!', '#86efac');
          this.emitSnapshot(true);
        }
      }
    }

    // Active fishing line, cast arc animation & real swimming fish attraction/bite mini-game
    if (this.fishing) {
      const heldNow = this.player.inventory[this.player.selectedSlot];
      const distBob = Math.hypot(this.fishing.bobberX - this.player.x, this.fishing.bobberY - this.player.y);
      if (!heldNow || heldNow.id !== 'fishing_rod' || distBob > 14.5) {
        this.fishing = null;
        this.fishingReelHeld = false;
      } else if (this.fishing.phase === 'casting') {
        const castDur = 0.42;
        this.fishing.timer -= dt;
        this.fishing.castProgress = Math.max(0, Math.min(1, 1 - this.fishing.timer / castDur));
        if (this.fishing.timer <= 0) {
          this.fishing.phase = 'waiting';
          this.fishing.castProgress = 1;
          this.fishing.timer = 1.0;
          this.fishing.hookedMobId = null;
          this.fishing.hookedMobKind = null;
          this.spawnParticles(this.fishing.bobberX, this.fishing.bobberY, '#9ee6ff', 8, 2.8);
          this.spawnFloatingText(this.fishing.bobberX, this.fishing.bobberY - 0.55, 'Tõm!', '#bae6fd');
        }
      } else if (this.fishing.phase === 'waiting') {
        this.fishing.timer -= dt;
        // Find a real swimming fish mob in water near the bobber
        const f = this.fishing;
        let targetFish = f.hookedMobId != null
          ? this.mobs.find(
              (mb) =>
                mb.id === f.hookedMobId &&
                mb.deadTimer <= 0 &&
                (mb.kind === 'cod' || mb.kind === 'salmon' || mb.kind === 'tropical_fish')
            ) ?? null
          : null;
        if (!targetFish) {
          let bestDist = 11.5;
          for (const mb of this.mobs) {
            if (mb.deadTimer > 0) continue;
            if (mb.kind !== 'cod' && mb.kind !== 'salmon' && mb.kind !== 'tropical_fish') continue;
            const d = Math.hypot(mb.x - f.bobberX, mb.y - f.bobberY);
            if (d < bestDist) {
              bestDist = d;
              targetFish = mb;
            }
          }
          if (targetFish) {
            f.hookedMobId = targetFish.id;
            f.hookedMobKind = targetFish.kind;
            this.spawnFloatingText(targetFish.x, targetFish.y - 0.6, '!', '#a5f3fc');
          } else {
            f.hookedMobId = null;
            f.hookedMobKind = null;
          }
        }
        if (targetFish) {
          const distHook = Math.hypot(targetFish.x - f.bobberX, targetFish.y - (f.bobberY + 0.3));
          if (distHook <= 0.95) {
            f.phase = 'bite';
            f.barPos = 0.45;
            f.barVel = 0;
            f.zoneStart = 0.28;
            f.zoneEnd = 0.66;
            f.zoneVel = targetFish.kind === 'salmon' ? 0.19 : targetFish.kind === 'tropical_fish' ? 0.21 : 0.16;
            f.progress = 45;
            f.fishBiteTimer = 18;
            this.spawnParticles(f.bobberX, f.bobberY, '#bfefff', 12, 3.8);
            this.spawnFloatingText(f.bobberX, f.bobberY - 0.6, `${getMobDisplayName(targetFish.kind)} cắn câu!`, '#ffe066');
            audio.fishingBite();
            this.showToast(`${getMobDisplayName(targetFish.kind)} đang cắn câu! Giữ nút Kéo cần / Space để kéo lên!`);
            this.emitSnapshot(true);
          }
        } else if (f.timer <= -6) {
          f.timer = 0;
          this.showToast('Chưa thấy cá bơi gần lưỡi câu — thử quăng gần đàn cá nhé!');
        }
      } else if (this.fishing.phase === 'bite') {
        const hookedFish = this.fishing.hookedMobId != null
          ? this.mobs.find((mb) => mb.id === this.fishing!.hookedMobId && mb.deadTimer <= 0) ?? null
          : null;
        if (hookedFish) {
          hookedFish.x = this.fishing.bobberX;
          hookedFish.y = this.fishing.bobberY + 0.32;
          hookedFish.vx = 0;
          hookedFish.vy = 0;
        }
        const holding =
          this.fishingReelHeld ||
          this.keys.has('Space') ||
          this.touchJump ||
          this.touchAttack ||
          this.mouseLeftDown;
        const step = stepFishingMinigame({
          barPos: this.fishing.barPos,
          barVel: this.fishing.barVel,
          zoneStart: this.fishing.zoneStart,
          zoneEnd: this.fishing.zoneEnd,
          zoneVel: this.fishing.zoneVel,
          progress: this.fishing.progress,
          holding,
          dt,
        });
        this.fishing.barPos = step.barPos;
        this.fishing.barVel = step.barVel;
        this.fishing.zoneStart = step.zoneStart;
        this.fishing.zoneEnd = step.zoneEnd;
        this.fishing.zoneVel = step.zoneVel;
        this.fishing.progress = step.progress;
        this.fishing.fishBiteTimer -= dt;
        if (step.caught) {
          const caughtKind = this.fishing.hookedMobKind ?? hookedFish?.kind ?? 'cod';
          if (hookedFish) {
            const idx = this.mobs.indexOf(hookedFish);
            if (idx >= 0) this.mobs.splice(idx, 1);
          }
          const reward = getCaughtFishReward(caughtKind);
          const rem = addItemToInventory(this.player.inventory, reward.itemId, 1);
          if (rem > 0) {
            this.spawnDrop(this.player.x, this.player.y - 0.8, { id: reward.itemId, count: rem });
          }
          this.rodBaited = false;
          this.spawnParticles(this.fishing.bobberX, this.fishing.bobberY, '#38d9a9', 14, 4.5);
          this.spawnFloatingText(this.player.x, this.player.y - 1.9, `+1 ${reward.label}!`, '#5ce8c6');
          audio.fishingCatch();
          this.unlockAchievement('first_fish');
          this.notifyAiBotPlayerAction('catch_fish', reward.label);
          this.showToast(`Câu trúng ${reward.label}! Gắn mồi mới vào cần để câu tiếp nhé.`);
          this.fishing = null;
          this.fishingReelHeld = false;
          this.emitSnapshot(true);
        } else if (step.escaped || this.fishing.fishBiteTimer <= 0) {
          if (hookedFish) {
            // Return escaped fish safely underwater so it never disappears or strands above water
            hookedFish.y = Math.min(WORLD_H - 4, this.fishing.bobberY + 1.0);
            hookedFish.vy = 0.8;
            hookedFish.aiDir = Math.random() < 0.5 ? -1 : 1;
            hookedFish.facing = hookedFish.aiDir;
          }
          this.rodBaited = false;
          this.spawnFloatingText(this.fishing.bobberX, this.fishing.bobberY - 0.5, 'Cá chạy mất rồi!', '#ff9f80');
          this.showToast('Cá tuột mất cùng mồi câu! Hãy gắn mồi mới rồi thử lại.');
          this.fishing = null;
          this.fishingReelHeld = false;
          this.emitSnapshot(true);
        }
      }
    }

    // Extinguish temporary ground fire blocks after duration or when submerged
    if (this.groundFireTimers.size > 0) {
      for (const [fKey, remTime] of this.groundFireTimers.entries()) {
        const [fxStr, fyStr] = fKey.split(',');
        const fx = Number(fxStr);
        const fy = Number(fyStr);
        const curBlock = this.getBlockAt(fx, fy);
        const nextRem = remTime - dt;
        const rainExt =
          this.currentDimension === 'overworld' &&
          (this.weather === 'rain' || this.weather === 'thunder') &&
          !doesBlockWeather(this.getBlockAt(fx, fy - 1));
        if (curBlock !== BlockId.FIRE || nextRem <= 0 || rainExt || this.getBlockAt(fx, fy - 1) === BlockId.WATER) {
          if (curBlock === BlockId.FIRE) {
            const idx = tileIndex(fx, fy);
            this.world.tiles[idx] = BlockId.AIR;
            this.syncTileUpdate(fx, fy, BlockId.AIR);
          }
          this.groundFireTimers.delete(fKey);
        } else {
          this.groundFireTimers.set(fKey, nextRem);
          if (Math.random() < dt * 2.5) {
            this.spawnParticles(fx + 0.5, fy + 0.3, '#ff9f38', 1, 1.5);
          }
        }
      }
    }

    // Periodic wheat & sapling growth (faster in spring/rain, slower in winter!)
    this.cropAccum += dt * (this.weather === 'rain' || this.season === 'spring' ? 1.7 : this.season === 'winter' ? 0.45 : 1);
    if (this.cropAccum >= 2.5) {
      this.cropAccum = 0;
      this.tickCropsAndTrees();
    }

    // Gravity-driven water & lava cellular fluid simulation around player
    this.lavaHissCooldown = Math.max(0, this.lavaHissCooldown - dt);
    this.ambientMobSoundCooldown = Math.max(0, this.ambientMobSoundCooldown - dt);
    this.ambientAnimalSoundCooldown = Math.max(0, this.ambientAnimalSoundCooldown - dt);
    const fpx = Math.floor(this.player.x);
    const fpy = Math.floor(this.player.y);
    this.waterFlowAccum += dt;
    if (this.waterFlowAccum >= 0.18) {
      this.waterFlowAccum = 0;
      const res = stepFluidWindow(
        this.world.tiles,
        this.fluidLevel,
        this.world.width,
        WORLD_H,
        fpx - 52,
        fpx + 52,
        fpy - 32,
        fpy + 32,
        'water'
      );
      if (res.obsidianEvents.length > 0) {
        const ev = res.obsidianEvents[0];
        this.spawnParticles(ev.x + 0.5, ev.y + 0.3, '#f2f4f7', 5, 2.2);
        if (this.lavaHissCooldown <= 0) {
          this.lavaHissCooldown = 0.65;
          const sp = computeSpatialAudio(ev.x + 0.5 - this.player.x, ev.y + 0.5 - this.player.y, 20);
          audio.lavaHiss(sp.pan, sp.volume);
        }
      }
    }
    this.lavaFlowAccum += dt;
    if (this.lavaFlowAccum >= 0.48) {
      this.lavaFlowAccum = 0;
      const res = stepFluidWindow(
        this.world.tiles,
        this.fluidLevel,
        this.world.width,
        WORLD_H,
        fpx - 52,
        fpx + 52,
        fpy - 32,
        fpy + 32,
        'lava'
      );
      if (res.obsidianEvents.length > 0) {
        const ev = res.obsidianEvents[0];
        this.spawnParticles(ev.x + 0.5, ev.y + 0.3, '#f2f4f7', 5, 2.2);
        if (this.lavaHissCooldown <= 0) {
          this.lavaHissCooldown = 0.65;
          const sp = computeSpatialAudio(ev.x + 0.5 - this.player.x, ev.y + 0.5 - this.player.y, 20);
          audio.lavaHiss(sp.pan, sp.volume);
        }
      }
    }

    // Auto-save every 45 seconds ONLY when player is standing calmly so running/jumping never hitches!
    this.saveAccum += dt;
    if (
      this.saveAccum >= 45 &&
      Math.abs(this.player.vx) < 0.2 &&
      this.player.onGround &&
      !this.player.inWater &&
      !this.touchLeft &&
      !this.touchRight &&
      !this.touchJump
    ) {
      this.saveAccum = 0;
      this.saveWorld(false);
    }

    if (!this.modal) {
      this.updatePlayer(dt);
      this.updateMiningAndCombat(dt);
    } else {
      // Gentle damping while modal open
      this.player.vx *= 0.8;
      this.mouseRightJustPressed = false;
    }

    // Hostile mob spawning at night or in dark caves (disabled in Creative & Peaceful)
    this.spawnMobAccum += dt;
    if (this.spawnMobAccum >= 4.5 && this.mode === 'survival' && !this.peaceful) {
      this.spawnMobAccum = 0;
      this.trySpawnHostiles();
    }

    // Dynamic fish spawning in any Overworld water pool >= 5 blocks wide (including player-dug ponds!)
    if (this.currentDimension === 'overworld') {
      this.fishSpawnAccum += dt;
      if (this.fishSpawnAccum >= 7.5) {
        this.fishSpawnAccum = 0;
        const px = Math.floor(this.player.x);
        const py = Math.floor(this.player.y);
        const nearbyFish = this.mobs.filter(
          (m) =>
            (m.kind === 'cod' || m.kind === 'salmon' || m.kind === 'tropical_fish') &&
            Math.abs(m.x - this.player.x) < 42
        );
        if (nearbyFish.length < 18) {
          for (let attempt = 0; attempt < 8; attempt++) {
            const qx = px + Math.floor((Math.random() - 0.5) * 56);
            const qy = py + Math.floor((Math.random() - 0.5) * 20);
            if (qx < 2 || qx >= this.world.width - 2 || qy < 4 || qy >= WORLD_H - 4) continue;
            if (!isValidWaterFishSpawn((tx, ty) => this.getBlockAt(tx, ty), qx, qy)) continue;
            const span = findWaterPoolSpan(qx, qy, (tx, ty) => this.getBlockAt(tx, ty) === BlockId.WATER, 20);
            if (span.width < MIN_WATER_SPAN_FOR_FISH) continue;
            const poolFishCount = nearbyFish.filter(
              (f) => f.x >= span.startX && f.x <= span.endX + 1 && Math.abs(f.y - (qy + 0.55)) < 4
            ).length;
            if (poolFishCount < getTargetFishCountForWaterSpan(span.width)) {
              const biome = this.world.biomes[Math.max(0, Math.min(this.world.width - 1, qx))] ?? 'ocean';
              const fishKind = pickUnderwaterFishForBiome(biome, Math.random);
              this.mobs.push({
                id: this.nextEntityId++,
                kind: fishKind,
                x: qx + 0.5,
                y: qy + 0.55,
                vx: 0,
                vy: 0,
                w: fishKind === 'salmon' ? 0.85 : fishKind === 'tropical_fish' ? 0.62 : 0.72,
                h: fishKind === 'salmon' ? 0.46 : 0.42,
                hp: fishKind === 'salmon' ? 7 : fishKind === 'tropical_fish' ? 5 : 6,
                maxHp: fishKind === 'salmon' ? 7 : fishKind === 'tropical_fish' ? 5 : 6,
                facing: Math.random() < 0.5 ? 1 : -1,
                onGround: false,
                hostile: false,
                aiTimer: 1.4,
                aiDir: 1,
                walkCycle: 0,
                hitFlash: 0,
                attackCooldown: 0,
                telegraphTimer: 0,
                deadTimer: 0,
                homeX: qx + 0.5,
                squashX: 1,
                squashY: 1,
              });
              break;
            }
          }
        }
      }
    }

    // Tick local & peer chat thought-bubble timers
    if (this.player.chatTimer && this.player.chatTimer > 0) {
      this.player.chatTimer = Math.max(0, this.player.chatTimer - dt);
      if (this.player.chatTimer <= 0) this.player.chatBubble = null;
    }
    for (const [peerId, bubble] of this.peerChatBubbles.entries()) {
      bubble.timer -= dt;
      if (bubble.timer <= 0) this.peerChatBubbles.delete(peerId);
    }

    // Prolonged hot dizziness & cold/rain shivering state machine
    if (this.mode === 'survival') {
      const env = this.computePlayerEnvironment();
      const wasDizzy = this.isDizzy;
      const wasShivering = this.isShivering;
      const exp = stepExposureEffects({
        hotExposure: this.hotExposure,
        coldExposure: this.coldExposure,
        tempState: env.temp.state,
        season: this.season,
        daylight: getDaylightLevel(this.timeOfDay),
        inWater: this.player.inWater,
        inRain: this.weather === 'rain' || this.weather === 'thunder',
        dimension: this.currentDimension,
        sheltered: env.sheltered,
        wearingWarmCoat: env.wearingWarmCoat,
        wearingRaincoat: env.wearingRaincoat,
        wearingCoolingCoat: env.wearingCoolingCoat,
        dt,
      });
      this.hotExposure = exp.hotExposure;
      this.coldExposure = exp.coldExposure;
      this.isShivering = exp.isShivering;
      this.shiverLevel = exp.shiverLevel;
      this.player.isShivering = this.isShivering;

      // Raw water stomach sickness & 2-day sleepless eye-circle fatigue
      const sickRes = stepStomachSickness({
        timer: this.player.stomachSickTimer ?? 0,
        tickTimer: this.player.stomachTickTimer ?? 0,
        dt,
      });
      this.player.stomachSickTimer = sickRes.nextTimer;
      this.player.stomachTickTimer = sickRes.nextTickTimer;
      if (sickRes.shouldCrampTick) {
        this.spawnParticles(this.player.x, this.player.y - 1.1, '#84cc16', 4, 1.8);
        this.spawnFloatingText(this.player.x, this.player.y - 2.15, 'Ộc... Buồn nôn', '#bef264');
      }

      this.isDizzy = exp.isDizzy || sickRes.isSick;
      this.dizzyLevel = Math.max(exp.dizzyLevel, sickRes.dizzyContribution);

      this.player.sleeplessTimeSec = (this.player.sleeplessTimeSec ?? 0) + dt;
      const fatigueRes = computeSleepFatigueState({
        sleeplessTimeSec: this.player.sleeplessTimeSec,
        day: this.day,
        lastSleptDay: this.player.lastSleptDay ?? 1,
        mode: this.mode,
      });
      const wasFatigued = Boolean(this.player.isFatigued);
      this.player.isFatigued = fatigueRes.isFatigued;
      if (!wasFatigued && fatigueRes.isFatigued) {
        this.showToast('Bạn đã 2 ngày chưa ngủ! Bị quầng thâm mắt, mệt mỏi và chạy chậm hơn.');
      }

      if (!wasDizzy && this.isDizzy && !sickRes.isSick) {
        this.showToast('Trời nóng quá lâu! Bạn đang bị chóng mặt — hãy tìm bóng râm hoặc nước mát.');
      }
      if (!wasShivering && this.isShivering) {
        this.showToast('Ngâm mưa / nước lạnh quá lâu! Bạn đang lạnh run — hãy mặc áo ấm hoặc áo mưa!');
      }
      if (this.isShivering && Math.random() < dt * 7) {
        this.spawnParticles(this.player.x + (Math.random() - 0.5) * 0.45, this.player.y - 1.0, '#c8f0ff', 1, 0.9);
      }
      if (this.isDizzy && Math.random() < dt * 4) {
        this.spawnParticles(
          this.player.x + (Math.random() - 0.5) * 0.4,
          this.player.y - 1.65,
          sickRes.isSick ? '#bef264' : '#ffbe55',
          1,
          0.7
        );
      }
      // After 30 seconds of cold exposure, lose 1 HP every 2 seconds until finding warmth or wearing warm coat
      const wasHypo = this.coldHypothermiaTimer >= 30;
      const hypo = stepColdHypothermia({
        hypothermiaTimer: this.coldHypothermiaTimer,
        damageTickTimer: this.coldDamageTickTimer,
        tempState: env.temp.state,
        inWater: this.player.inWater,
        inRain: this.weather === 'rain' || this.weather === 'thunder',
        dimension: this.currentDimension,
        sheltered: env.sheltered,
        wearingWarmCoat: env.wearingWarmCoat,
        wearingRaincoat: env.wearingRaincoat,
        dt,
      });
      this.coldHypothermiaTimer = hypo.hypothermiaTimer;
      this.coldDamageTickTimer = hypo.damageTickTimer;
      if (!wasHypo && hypo.active) {
        this.showToast(
          this.player.inWater && env.temp.state === 'cold'
            ? 'Vừa lạnh vừa ngâm nước! Bạn rét run và mất máu nhanh hơn — lên bờ & tìm nơi ấm!'
            : 'Bạn bị lạnh quá lâu! Hãy tìm nơi ấm áp hoặc mặc áo ấm kẻo mất máu.'
        );
      }
      if (hypo.shouldDamage && this.player.invulnTimer <= 0) {
        this.damagePlayer(hypo.damage, 0, 'Bạn bị hạ thân nhiệt vì trời lạnh!');
      }
    } else {
      this.hotExposure = 0;
      this.coldExposure = 0;
      this.coldHypothermiaTimer = 0;
      this.coldDamageTickTimer = 0;
      this.isDizzy = false;
      this.dizzyLevel = 0;
      this.isShivering = false;
      this.shiverLevel = 0;
      this.player.isShivering = false;
      this.player.stomachSickTimer = 0;
      this.player.stomachTickTimer = 0;
      this.player.sleeplessTimeSec = 0;
      this.player.isFatigued = false;
    }

    if (!this.mp.roomCode) {
      this.ensureInfiniteWorldBounds();
    }
    this.updateFallingTrees(dt);
    this.updateMobs(dt, true);
    this.updateAiBot(dt);
    this.updateProjectiles(dt);
    this.updateDrops(dt);
    this.updateParticles(dt);

    // Sync local player & host metadata to multiplayer room peers
    if (this.mp.roomCode) {
      this.mp.sendPlayerState({
        x: this.player.x,
        y: this.player.y,
        vx: this.player.vx,
        vy: this.player.vy,
        facing: this.player.facing,
        dimension: this.currentDimension,
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        walkCycle: this.player.walkCycle,
        swingTimer: this.player.swingTimer,
        crawling: Boolean(this.player.crawling),
        sitting: Boolean(this.player.sitting),
        sleeping: Boolean(this.player.sleeping),
        inWater: this.player.inWater,
        heldItemId: this.player.inventory[this.player.selectedSlot]?.id ?? null,
        armor: this.player.armor,
        appearance: this.appearance,
      });
      if (this.mp.isHost) {
        this.metaSyncAccum += dt;
        if (this.metaSyncAccum >= 3.0) {
          this.metaSyncAccum = 0;
          this.mp.sendWorldMeta({
            timeOfDay: this.timeOfDay,
            day: this.day,
            season: this.season,
            weather: this.weather,
            peaceful: this.peaceful,
            mode: this.mode,
          });
        }
      }
    }

    // Smooth camera follow
    const lookOffsetX = this.player.facing * 1.1;
    const targetCamX = Math.max(
      this.viewW / (2 * TILE_SIZE),
      Math.min(this.world.width - this.viewW / (2 * TILE_SIZE), this.player.x + lookOffsetX)
    );
    const targetCamY = Math.max(
      this.viewH / (2 * TILE_SIZE) - 2,
      Math.min(WORLD_H - this.viewH / (2 * TILE_SIZE), this.player.y - 1.8)
    );
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 7);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 7);
  }

  private ensureInfiniteWorldBounds() {
    const isNether = this.currentDimension === 'nether';
    if (this.player.x > this.world.width - 110) {
      const oldW = this.world.width;
      if (isNether) {
        expandNetherWorldEdge(this.world, 'east', 128);
      } else {
        const exp = expandWorldEdge(this.world, 'east', 128);
        for (const nm of exp.newMobs) {
          this.mobs.push({ ...nm, id: this.nextEntityId++ });
        }
        ensureVillageTeaTables(this.world);
        if (this.season === 'winter') applyWinterNoelDecorations(this.world);
      }
      const nextFluid = new Uint8Array(this.world.width * WORLD_H);
      for (let y = 0; y < WORLD_H; y++) {
        nextFluid.set(this.fluidLevel.subarray(y * oldW, y * oldW + oldW), y * this.world.width);
      }
      this.fluidLevel = nextFluid;
    } else if (this.player.x < 110) {
      const oldW = this.world.width;
      let shiftX = 0;
      let spawnedMobs: MobEntity[] = [];
      if (isNether) {
        shiftX = expandNetherWorldEdge(this.world, 'west', 128).shiftX;
      } else {
        const exp = expandWorldEdge(this.world, 'west', 128);
        shiftX = exp.shiftX;
        spawnedMobs = exp.newMobs;
      }
      const nextFluid = new Uint8Array(this.world.width * WORLD_H);
      for (let y = 0; y < WORLD_H; y++) {
        nextFluid.set(this.fluidLevel.subarray(y * oldW, y * oldW + oldW), y * this.world.width + shiftX);
      }
      this.fluidLevel = nextFluid;
      this.player.x += shiftX;
      this.player.spawnX += shiftX;
      this.camX += shiftX;
      for (const m of this.mobs) {
        m.x += shiftX;
        m.homeX += shiftX;
        if (m.workX !== undefined) m.workX += shiftX;
        if (m.bedX !== undefined) m.bedX += shiftX;
        if (m.strollTargetX !== undefined) m.strollTargetX += shiftX;
      }
      for (const nm of spawnedMobs) {
        this.mobs.push({ ...nm, id: this.nextEntityId++ });
      }
      if (!isNether) {
        ensureVillageTeaTables(this.world);
        if (this.season === 'winter') applyWinterNoelDecorations(this.world);
      }
      for (const d of this.drops) d.x += shiftX;
      for (const p of this.projectiles) p.x += shiftX;
      for (const ft of this.fallingTrees) ft.pivotX += shiftX;
      for (const tnt of this.ignitedTnts) tnt.x += shiftX;
    }
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.swingTimer = Math.max(0, p.swingTimer - dt);
    p.petAnimTimer = Math.max(0, (p.petAnimTimer ?? 0) - dt);
    if ((p.emoteTimer ?? 0) > 0) {
      p.emoteTimer = Math.max(0, (p.emoteTimer ?? 0) - dt);
      if (p.emoteTimer <= 0) {
        p.emote = null;
        p.expression = this.appearance.expression ?? 'normal';
      }
    }
    if (!p.expression) p.expression = this.appearance.expression ?? 'normal';
    this.playerAttackCooldown = Math.max(0, this.playerAttackCooldown - dt);
    if ((p.poisonTimer ?? 0) > 0) {
      p.poisonTimer = Math.max(0, (p.poisonTimer ?? 0) - dt);
      p.poisonTickTimer = (p.poisonTickTimer ?? 1.1) - dt;
      if (Math.random() < dt * 7) {
        this.spawnParticles(p.x + (Math.random() - 0.5) * 0.5, p.y - 1.1, '#65d639', 1, 1.5);
      }
      if ((p.poisonTickTimer ?? 0) <= 0) {
        p.poisonTickTimer = 1.1;
        if (this.mode === 'survival' && !p.infiniteHp && p.hp > 1) {
          p.hp = Math.max(1, p.hp - 1);
          p.hitFlash = 0.22;
          this.spawnFloatingText(p.x, p.y - 2.0, '-1 Độc', '#84cc16');
          this.emitSnapshot(true);
        }
      }
    }
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 12);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 12);
    this.lookHoldTimer = Math.max(0, this.lookHoldTimer - dt);
    const goalPitch = this.lookHoldTimer > 0 ? this.targetHeadPitch : 0;
    const curPitch = p.headPitch ?? 0;
    p.headPitch = curPitch + (goalPitch - curPitch) * Math.min(1, dt * 16);

    // Check fluid/ladder at body center
    const wasInWater = p.inWater;
    const feetBlock = this.getBlockAt(Math.floor(p.x), Math.floor(p.y - 0.1));
    const headOffset = p.crawling ? 0.6 : 1.4;
    const headBlock = this.getBlockAt(Math.floor(p.x), Math.floor(p.y - headOffset));
    p.inWater = feetBlock === BlockId.WATER || headBlock === BlockId.WATER;
    p.headInWater = headBlock === BlockId.WATER;
    p.inLava = feetBlock === BlockId.LAVA || headBlock === BlockId.LAVA;
    p.onLadder = feetBlock === BlockId.LADDER || headBlock === BlockId.LADDER;
    // Keep player height synced cleanly with crawling state
    p.h = p.crawling && !p.isFlying && !p.inWater ? PLAYER_CRAWL_HEIGHT : PLAYER_STAND_HEIGHT;

    // True two-way Overworld <-> Nether dimension travel ONLY when standing inside lit NETHER_PORTAL
    this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    const inNetherPortal = feetBlock === BlockId.NETHER_PORTAL || headBlock === BlockId.NETHER_PORTAL;
    const portalStep = stepPortalDwell({
      dwellTimer: this.portalDwellTimer,
      inPortal: inNetherPortal,
      cooldown: this.portalCooldown,
      dt,
    });
    this.portalDwellTimer = portalStep.nextDwellTimer;
    if (portalStep.entering) {
      if (Math.random() < dt * 16) {
        this.spawnParticles(p.x + (Math.random() - 0.5) * 0.7, p.y - 0.9 + (Math.random() - 0.5) * 0.9, '#c77dff', 1, 2.2);
      }
      if (!this.portalHintShown) {
        this.portalHintShown = true;
        this.showToast(
          this.currentDimension === 'overworld'
            ? 'Đang bước vào Cổng Địa ngục...'
            : 'Đang quay trở về Thế giới chính...'
        );
      }
    } else if (!inNetherPortal) {
      this.portalHintShown = false;
    }
    if (portalStep.shouldTeleport) {
      this.portalHintShown = false;
      const targetDim: DimensionId = this.currentDimension === 'overworld' ? 'nether' : 'overworld';
      this.switchDimension(targetDim, Math.floor(p.x), Math.floor(p.y));
    }

    if (!wasInWater && p.inWater) {
      this.spawnParticles(p.x, p.y - 0.4, '#9ce0ff', 7, 3.4);
      audio.waterSplash(Math.min(1.2, Math.max(0.6, Math.abs(p.vy) / 8)));
    } else if (wasInWater && !p.inWater && p.vy < -1.8) {
      this.spawnParticles(p.x, p.y - 0.2, '#b8ecff', 6, 2.8);
      audio.waterSplash(0.85);
    } else if (p.inWater) {
      const fastSwim = Boolean(p.isSprinting && Math.abs(p.vx) > 0.2);
      if (Math.random() < dt * (fastSwim ? 16 : Math.abs(p.vx) > 0.2 ? 7 : 3)) {
        this.spawnParticles(
          p.x - p.facing * (fastSwim ? 0.35 : 0) + (Math.random() - 0.5) * 0.5,
          p.y - (fastSwim ? 0.55 : 1.1),
          '#d8f4ff',
          fastSwim ? 2 : 1,
          fastSwim ? 1.8 : 1.1
        );
      }
      if (Math.abs(p.vx) > 0.18 || Math.abs(p.vy) > 0.5) {
        this.swimSoundAccum += dt;
        if (this.swimSoundAccum >= (fastSwim ? 0.24 : 0.38)) {
          this.swimSoundAccum = 0;
          audio.waterSwim(fastSwim);
        }
      }
    }

    // Oxygen & Lava damage
    if (this.mode === 'survival') {
      const oxRes = stepOxygenState({
        oxygen: p.oxygen,
        maxOxygen: p.maxOxygen,
        headInWater: p.headInWater,
        drownTimer: p.drownTimer ?? 0,
        dt,
      });
      p.oxygen = oxRes.nextOxygen;
      p.drownTimer = oxRes.nextDrownTimer;
      if (oxRes.shouldDrownDamage && p.invulnTimer <= 0) {
        this.spawnParticles(p.x, p.y - 1.45, '#b8eeff', 6, 2.4);
        audio.drownHurt();
        this.damagePlayer(DROWN_DAMAGE, 0, 'Bạn bị đuối nước!');
      }

      if (p.inLava && p.invulnTimer <= 0) {
        this.damagePlayer(4, -p.facing, 'Bạn bị rơi vào dung nham!');
      }

      if (p.witherTimer && p.witherTimer > 0) {
        p.witherTimer = Math.max(0, p.witherTimer - dt);
        p.witherTickTimer = (p.witherTickTimer ?? 0) + dt;
        if (Math.random() < dt * 8) {
          this.spawnParticles(p.x + (Math.random() - 0.5) * 0.5, p.y - 1.1, '#2b2030', 1, 1.5);
        }
        if (p.witherTickTimer >= 1.25 && p.invulnTimer <= 0) {
          p.witherTickTimer = 0;
          this.damagePlayer(1, 0, 'Bạn bị hiệu ứng Héo mòn (Wither) hạ gục!', true);
        }
      } else {
        p.witherTickTimer = 0;
      }

      // Magma block hurts when standing on it without sneaking/crawling
      const standingOn = this.getBlockAt(Math.floor(p.x), Math.floor(p.y + 0.08));
      if (p.onGround && shouldMagmaBlockHurt(standingOn, Boolean(p.crawling))) {
        this.magmaDamageTimer += dt;
        if (this.magmaDamageTimer >= 0.75 && p.invulnTimer <= 0) {
          this.magmaDamageTimer = 0;
          this.spawnParticles(p.x, p.y - 0.1, '#ff7d26', 6, 2.5);
          this.damagePlayer(1, 0, 'Bạn bị bỏng vì đứng trên đá magma!');
        }
      } else {
        this.magmaDamageTimer = 0;
      }

      // Ground fire hurts player if standing directly in flames in survival
      const feetFireBlock = this.getBlockAt(Math.floor(p.x), Math.floor(p.y - 0.35));
      if (this.mode === 'survival' && feetFireBlock === BlockId.FIRE) {
        this.fireDamageTimer += dt;
        if (this.fireDamageTimer >= 0.85 && p.invulnTimer <= 0) {
          this.fireDamageTimer = 0;
          this.spawnParticles(p.x, p.y - 0.4, '#ff7d26', 6, 2.5);
          this.damagePlayer(1, 0, 'Bạn bị bỏng bởi ngọn lửa!');
        }
      } else {
        this.fireDamageTimer = 0;
      }

      // Minecraft-style cactus prick damage (half a heart = 1 HP, bypasses armor)
      if (p.invulnTimer <= 0) {
        const cactusX = isEntityTouchingCactus(p.x, p.y, p.w, p.h, (tx, ty) =>
          this.getBlockAt(tx, ty)
        );
        if (cactusX !== null) {
          const pushDir = p.x >= cactusX ? 1 : -1;
          this.spawnParticles(p.x, p.y - p.h * 0.55, '#59a637', 7, 3.2);
          this.damagePlayer(CACTUS_DAMAGE, pushDir, 'Bạn bị gai xương rồng đâm chết!', true);
          this.player.vx = pushDir * 3.6;
          this.player.vy = Math.min(this.player.vy, -2.8);
          this.showToast('Ôi! Bạn chạm vào gai xương rồng!');
        }
      }

      this.drinkVisualTimer = Math.max(0, this.drinkVisualTimer - dt * 1.35);

      // Hunger, Thirst & slow health regen (Minecraft Peaceful refills vitals gently)
      if (this.peaceful) {
        p.hunger = Math.min(p.maxHunger, p.hunger + dt * 2.5);
        p.thirst = Math.min(p.maxThirst, p.thirst + dt * 2.5);
        p.dehydrationTimer = 0;
        if (p.hp < p.maxHp) {
          p.saturation += dt;
          if (p.saturation >= 1.5) {
            p.saturation = 0;
            p.hp = Math.min(p.maxHp, p.hp + 1);
          }
        }
      } else {
        const moving = Math.abs(p.vx) > 0.5;
        p.hunger = Math.max(
          0,
          p.hunger -
            dt *
              getHungerDrainRate({
                moving,
                sprinting: Boolean(p.isSprinting),
                isCreativeOrPeaceful: this.peaceful,
              })
        );

        const curBiome = this.world.biomes[Math.max(0, Math.min(this.world.width - 1, Math.floor(p.x)))] ?? 'plains';
        const prevThirst = p.thirst;
        const thirstRes = stepThirstState({
          thirst: p.thirst,
          maxThirst: p.maxThirst,
          dehydrationTimer: p.dehydrationTimer ?? 0,
          moving,
          sprinting: Boolean(p.isSprinting),
          biome: curBiome,
          mode: this.mode,
          peaceful: this.peaceful,
          season: this.season,
          weather: this.weather,
          inWater: Boolean(p.inWater),
          dt,
        });
        p.thirst = thirstRes.nextThirst;
        p.dehydrationTimer = thirstRes.nextDehydrationTimer;
        if (prevThirst > 4 && p.thirst <= 4) {
          this.showToast('Bạn đang khát nước! Đến gần nước và chạm / bấm F để uống.');
        }
        if (thirstRes.shouldDehydrateDamage && p.invulnTimer <= 0) {
          this.damagePlayer(1, 0, 'Bạn đã kiệt sức vì khát nước!');
        }

        if (p.hunger >= 16 && p.thirst >= 10 && p.hp < p.maxHp) {
          p.saturation += dt;
          if (p.saturation >= 3.5) {
            p.saturation = 0;
            p.hp = Math.min(p.maxHp, p.hp + 1);
          }
        }
        if (p.hunger <= 0 && p.invulnTimer <= 0) {
          this.damagePlayer(1, 0, 'Bạn đã kiệt sức vì đói!');
        }
      }
    } else {
      this.drinkVisualTimer = Math.max(0, this.drinkVisualTimer - dt * 1.35);
      if (!p.headInWater) {
        p.oxygen = p.maxOxygen;
        p.drownTimer = 0;
      }
      p.thirst = p.maxThirst;
      p.dehydrationTimer = 0;
    }

    // Horizontal movement (supports Shift / double-tap Sprint & slowed in water)
    if (this.mode !== 'creative' && p.isFlying) {
      p.isFlying = false;
    }
    const kb = this.controlSettings.keyBindings;
    const left = this.keys.has(kb.left) || this.keys.has('ArrowLeft') || this.touchLeft;
    const right = this.keys.has(kb.right) || this.keys.has('ArrowRight') || this.touchRight;
    const move = (right ? 1 : 0) - (left ? 1 : 0);
    const jumpHeldEarly = this.keys.has(kb.jump) || this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touchJump;
    if (p.ridingMobId != null) {
      const mount = this.mobs.find((m) => m.id === p.ridingMobId && m.deadTimer <= 0);
      const dismountPressed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyC');
      if (!mount || !canRideMobKind(mount.kind, mount.tamed, mount.isBaby) || dismountPressed) {
        const mountLabel = mount?.kind === 'horse' ? 'Ngựa' : 'Lạc đà';
        p.ridingMobId = null;
        if (mount) {
          p.vy = -5.8;
          this.showToast(`Đã xuống khỏi lưng ${mountLabel}.`);
        }
      } else {
        const isHorse = mount.kind === 'horse';
        const rideSpeed = isHorse ? 8.8 : 6.8;
        const rideJumpVy = isHorse ? -13.4 : -12.6;
        const seatOffsetY = isHorse ? 0.96 : 0.92;
        mount.sitting = false;
        mount.sleeping = false;
        if (move !== 0) {
          mount.facing = move > 0 ? 1 : -1;
          mount.vx = move * rideSpeed;
          mount.walkCycle += dt * (isHorse ? 13.5 : 11);
        } else {
          mount.vx *= Math.pow(0.75, dt * 60);
        }
        if (jumpHeldEarly && mount.onGround) {
          mount.vy = rideJumpVy;
          mount.onGround = false;
        }
        p.x = mount.x;
        p.y = mount.y - seatOffsetY;
        p.vx = mount.vx;
        p.vy = mount.vy;
        p.facing = mount.facing;
        p.sitting = true;
        p.onGround = mount.onGround;
        p.walkCycle = 0;
        p.leanAngle = move * 0.06;
        return;
      }
    }
    if (p.sitting && !p.onLadder && !p.inWater) {
      const seat = resolveSeatedChairInput({
        move,
        jumpPressed: jumpHeldEarly,
        currentFacing: p.facing,
      });
      p.facing = seat.facing;
      if (!seat.staySeated) {
        p.sitting = false;
      } else {
        p.vx = 0;
        p.walkCycle = 0;
        p.leanAngle = 0;
        p.vy = Math.min(24, p.vy + GRAVITY * dt);
        this.moveEntityWithCollisions(p, dt);
        return;
      }
    }
    const shiftHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const canSprint =
      move !== 0 &&
      !p.crawling &&
      !p.isFlying &&
      !p.onLadder &&
      (this.mode === 'creative' || p.hunger > 4);
    p.isSprinting = canSprint && (shiftHeld || this.doubleTapSprint);
    if (move === 0 || !canSprint) {
      this.doubleTapSprint = false;
    }
    const goalLean = p.sleeping || p.crawling
      ? 0
      : p.inWater && p.isSprinting
        ? 0.36 * p.facing
        : p.isSprinting
          ? 0.14 * p.facing
          : move !== 0
            ? 0.04 * p.facing
            : 0;
    p.leanAngle = (p.leanAngle ?? 0) + (goalLean - (p.leanAngle ?? 0)) * Math.min(1, dt * 14);

    const groundBelowPlayer = this.getBlockAt(Math.floor(p.x), Math.floor(p.y + 0.08));
    const soulSandMult = p.onGround ? getSoulSandSpeedMult(groundBelowPlayer) : 1;
    const exposureMult = this.isDizzy ? 0.86 : this.isShivering ? 0.88 : 1;
    const fatigueMult = p.isFatigued ? 0.82 : 1;
    const sickMult = (p.stomachSickTimer ?? 0) > 0 ? 0.9 : 1;
    const speedMult = (p.isFlying
      ? 1.65
      : p.crawling
        ? 0.45
        : p.inWater
          ? p.isSprinting
            ? WATER_SPEED_MULT * 1.48
            : WATER_SPEED_MULT
          : p.isSprinting
            ? this.mode === 'creative'
              ? 1.55
              : 1.42
            : this.mode === 'creative'
              ? 1.3
              : 1) * soulSandMult * exposureMult * fatigueMult * sickMult;
    const targetVx = move * PLAYER_SPEED * speedMult;
    // Crisp, buttery acceleration/deceleration so movement feels nimble with zero robotic hitching
    const accelRate = move === 0 ? (p.onGround ? 26 : 10) : Math.sign(targetVx) !== Math.sign(p.vx) && Math.abs(p.vx) > 0.5 ? 36 : p.onGround ? 30 : 18;
    p.vx += (targetVx - p.vx) * Math.min(1, dt * accelRate);
    if (move === 0 && Math.abs(p.vx) < 0.08) p.vx = 0;

    if (move !== 0) {
      p.facing = move > 0 ? 1 : -1;
      p.walkCycle += dt * (Math.abs(p.vx) / 3.6);
      if (p.onGround && !p.isFlying && !p.sitting) {
        this.stepSoundAccum += dt;
        const stepInterval = p.isSprinting ? 0.22 : p.crawling ? 0.42 : 0.34;
        if (this.stepSoundAccum >= stepInterval) {
          this.stepSoundAccum = 0;
          const groundBlock = p.inWater
            ? BlockId.WATER
            : resolveGroundFootstepBlock((qx, qy) => this.getBlockAt(qx, qy), p.x, p.y);
          audio.footstep(getBlockSoundMaterial(groundBlock), 0, p.isSprinting ? 1.15 : 0.94);
          this.spawnParticles(p.x - p.facing * 0.15, p.y, '#7a6345', p.isSprinting ? 2 : 1, p.isSprinting ? 2.1 : 1.5);
        }
      }
    } else {
      p.walkCycle = 0;
    }

    // Generous Coyote time for silky responsive jumping off ledges
    if (p.onGround) {
      p.coyoteTimer = 0.13;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    // Vertical controls: Creative Flight / Jump / Swim / Ladder (sit & lie buttons both dive underwater & descend ladders!)
    const jumpHeld = jumpHeldEarly;
    const crawlKeyHeld = this.keys.has(kb.crawl ?? 'KeyC') || this.keys.has('KeyC');
    const rawDownHeld =
      this.keys.has('KeyS') ||
      this.keys.has('ArrowDown') ||
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.touchCrawl;
    const lwCtrl = computeLadderWaterControl({
      onLadder: p.onLadder,
      inWater: p.inWater,
      jumpHeld,
      downHeld: rawDownHeld,
      sitting: p.sitting,
      crawling: p.crawling,
      sitCrawlBtnHeld: this.touchCrawl || crawlKeyHeld,
    });
    const downHeld = rawDownHeld || lwCtrl.descendingOrDiving;

    if (p.isFlying && this.mode === 'creative') {
      const targetVy = jumpHeld ? -7.8 : downHeld ? 7.8 : 0;
      p.vy += (targetVy - p.vy) * Math.min(1, dt * 14);
      p.fallStartY = null;
      p.onGround = false;
      if (Math.random() < dt * 8) {
        this.spawnParticles(p.x + (Math.random() - 0.5) * 0.6, p.y - 0.1, '#d8f4ff', 1, 0.8);
      }
    } else if (p.onLadder) {
      p.vy = lwCtrl.climbingUp ? -5.5 : lwCtrl.descendingOrDiving ? 5.5 : 0;
      p.fallStartY = null;
    } else if (p.inWater) {
      if (lwCtrl.climbingUp) p.vy = Math.max(-4.5, p.vy - 21 * dt);
      else if (lwCtrl.descendingOrDiving) p.vy = Math.min(3.5, p.vy + 18 * dt);
      else p.vy += GRAVITY * 0.22 * dt;
      p.vy = Math.max(-4.5, Math.min(3.2, p.vy));
      p.fallStartY = null;
    } else {
      if ((p.jumpBuffer > 0 || jumpHeld) && p.coyoteTimer > 0) {
        if (
          p.crawling &&
          this.getBlockAt(Math.floor(p.x), Math.floor(p.y - 0.2)) === BlockId.BATHTUB
        ) {
          p.crawling = false;
          p.h = PLAYER_STAND_HEIGHT;
        }
        p.vy = JUMP_VELOCITY;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        p.squashX = 0.84;
        p.squashY = 1.18;
        audio.jump();
      }
      p.vy += GRAVITY * dt;
      p.vy = Math.min(24, p.vy);
    }

    const wasOnGround = p.onGround;
    // Sub-step player physics on slower frames for zero snagging / butter-smooth arcs
    const subSteps = dt > 0.018 ? Math.min(4, Math.ceil(dt / 0.014)) : 1;
    const subDt = dt / subSteps;
    for (let si = 0; si < subSteps; si++) {
      this.moveEntityWithCollisions(p, subDt);
    }

    // Fall damage calculation
    if (!p.isFlying && !p.onGround && !p.inWater && !p.onLadder && p.vy > 0) {
      if (p.fallStartY === null) p.fallStartY = p.y;
    } else if (p.onGround && !wasOnGround && !p.isFlying) {
      p.squashX = 1.22;
      p.squashY = 0.78;
      const fell = p.fallStartY !== null ? p.y - p.fallStartY : 0;
      const groundBlock = resolveGroundFootstepBlock((qx, qy) => this.getBlockAt(qx, qy), p.x, p.y);
      audio.land(getBlockSoundMaterial(groundBlock), fell > 3.2);
      if (p.fallStartY !== null && this.mode === 'survival') {
        if (fell > 4.6) {
          const dmg = Math.floor(fell - 3.6);
          if (dmg > 0) this.damagePlayer(dmg, 0, 'Bạn bị ngã từ trên cao!');
        }
      }
      p.fallStartY = null;
    }
  }

  private getFrontTargetTile(): { x: number; y: number; inRange: boolean } | null {
    const fx = Math.floor(this.player.x + this.player.facing * 1.15);
    const fyCandidates = [
      Math.floor(this.player.y - 1.15),
      Math.floor(this.player.y - 0.3),
      Math.floor(this.player.y + 0.35),
    ];
    for (const fy of fyCandidates) {
      if (inBounds(fx, fy)) {
        const b = this.getBlockAt(fx, fy);
        if (b !== BlockId.AIR && b !== BlockId.WATER && b !== BlockId.LAVA) {
          return { x: fx, y: fy, inRange: true };
        }
      }
    }
    const defY = Math.floor(this.player.y - 1.0);
    return inBounds(fx, defY) ? { x: fx, y: defY, inRange: true } : null;
  }

  private updateMiningAndCombat(dt: number) {
    this.placeCooldown = Math.max(0, this.placeCooldown - dt);
    this.rangeToastCooldown = Math.max(0, this.rangeToastCooldown - dt);

    if (this.mouseRightJustPressed) {
      this.mouseRightJustPressed = false;
      this.handleRightAction();
    }

    const justLeft = this.mouseLeftJustPressed;
    this.mouseLeftJustPressed = false;

    // 1. Direct Attack button/key always attacks mobs in front (respecting 0.8s cooldown)
    if (this.keyAttackDown || this.touchAttack) {
      if (this.playerAttackCooldown <= 0) {
        if (!this.tryMeleeAttack(true) && this.player.swingTimer <= 0.01) {
          this.player.swingTimer = this.player.swingDuration;
          this.playerAttackCooldown = PLAYER_ATTACK_COOLDOWN;
          audio.swing();
        }
      }
      this.miningProgress = 0;
      this.miningX = -1;
      this.miningY = -1;
      this.eatProgress = 0;
      this.enderThrowHold = 0;
      return;
    }

    // 2. Unified Pointer/Mouse Smart Control:
    //    - Tap/Click mob -> attack mob with knockback
    //    - Hold while holding food (and hungry/hurt) -> eat food with progress bar & crumbs!
    //    - Hold while holding Ender Eye / Ender Pearl -> throw and teleport where it hits ground!
    //    - Tap empty air with a block -> place block flexibly 360°
    //    - Hold on a solid block -> mine that block!
    if (this.mouseLeftDown || justLeft) {
      // NEVER hit mobs while mining a solid block — only attack when tapping a mob directly
      // (or when pressing the dedicated Attack button/key above)!
      const allowPointerAttack = this.startedPressOnMob && !this.startedPressOnSolid && this.miningProgress <= 0;
      if (allowPointerAttack && this.tryMeleeAttack(false)) {
        this.miningProgress = 0;
        this.miningX = -1;
        this.miningY = -1;
        this.eatProgress = 0;
        this.enderThrowHold = 0;
        return;
      }

      const held = this.player.inventory[this.player.selectedSlot];
      const heldDef = held ? ITEM_DEFS[held.id] : undefined;
      const cursorTarget = this.getTargetTile();
      const cb = cursorTarget ? this.getBlockAt(cursorTarget.x, cursorTarget.y) : BlockId.AIR;
      const isSolidAtCursor =
        cursorTarget !== null &&
        cb !== BlockId.AIR &&
        cb !== BlockId.WATER &&
        cb !== BlockId.LAVA &&
        !BLOCK_DEFS[cb]?.replaceable;
      const isMiningSolidNow = this.startedPressOnSolid || (isSolidAtCursor && cursorTarget.inMineRange);

      // Hold-to-draw free-aim 360° bow: hold pointer to charge & aim freely, release to fire!
      if (
        this.mouseLeftDown &&
        held?.id === 'bow' &&
        !this.startedPressOnMob &&
        !this.miningLockUntilRelease
      ) {
        const hasArrow =
          this.mode === 'creative' ||
          this.player.inventory.some((slot) => slot && slot.id === 'arrow' && slot.count > 0);
        if (!hasArrow) {
          if (justLeft) this.showToast('Hết mũi tên!');
          this.bowDrawing = false;
          this.bowDrawCharge = 0;
        } else {
          const worldPt = this.screenToWorld(this.mouseX, this.mouseY);
          const sx = this.player.x;
          const sy = this.player.y - 1.15;
          this.bowAimAngle = Math.atan2(worldPt.wy - sy, worldPt.wx - sx);
          this.bowDrawing = true;
          this.bowDrawCharge = Math.min(1, this.bowDrawCharge + dt / 0.65);
          this.player.facing = Math.cos(this.bowAimAngle) >= 0 ? 1 : -1;
          this.miningProgress = 0;
          this.miningX = -1;
          this.miningY = -1;
          this.eatProgress = 0;
          this.drinkProgress = 0;
          this.enderThrowHold = 0;
          return;
        }
      } else if (this.bowDrawing && (!this.mouseLeftDown || held?.id !== 'bow')) {
        if (held?.id === 'bow') this.releaseBowShot();
        else {
          this.bowDrawing = false;
          this.bowDrawCharge = 0;
        }
      }

      // Hold-to-throw Ender Eye or Ender Pearl to teleport where it hits ground!
      if (
        this.mouseLeftDown &&
        !isMiningSolidNow &&
        !this.startedPressOnMob &&
        !this.miningLockUntilRelease &&
        (held?.id === 'ender_eye' || held?.id === 'ender_pearl')
      ) {
        this.miningProgress = 0;
        this.miningX = -1;
        this.miningY = -1;
        this.eatProgress = 0;
        this.drinkProgress = 0;
        this.enderThrowHold += dt / 0.28;
        if (Math.random() < dt * 10) {
          this.spawnParticles(this.player.x + this.player.facing * 0.28, this.player.y - 1.2, '#4ee89b', 1, 1.4);
        }
        if (this.enderThrowHold >= 1) {
          this.enderThrowHold = 0;
          this.miningLockUntilRelease = true;
          this.throwEnderProjectile(held.id);
        }
        return;
      } else {
        this.enderThrowHold = 0;
      }

      // Hold-to-eat when holding food (and NOT aiming to mine a solid block)
      if (
        this.mouseLeftDown &&
        !isMiningSolidNow &&
        heldDef?.category === 'food' &&
        (this.canEatFoodNow() ||
          (held?.id === 'boiled_water_cup' &&
            (this.player.thirst < this.player.maxThirst - 0.4 || (this.player.stomachSickTimer ?? 0) > 0)) ||
          ((held?.id === 'milk_bucket' || held?.id === 'melon_slice' || held?.id === 'apple' || held?.id === 'sweet_berries') &&
            this.player.thirst < this.player.maxThirst - 0.5))
      ) {
        this.miningProgress = 0;
        this.miningX = -1;
        this.miningY = -1;
        this.drinkProgress = 0;
        this.eatProgress += dt / EAT_DURATION;
        this.eatSoundTimer -= dt;
        if (this.eatSoundTimer <= 0) {
          this.eatSoundTimer = 0.22;
          audio.eatCrunch();
          this.spawnParticles(this.player.x + this.player.facing * 0.25, this.player.y - 1.35, '#e8c488', 2, 2.2);
        }
        if (this.eatProgress >= 1) {
          this.eatProgress = 0;
          this.tryEatHeld();
        }
        return;
      } else {
        this.eatProgress = 0;
      }

      // Hold-to-drink directly from Water when thirsty (and not holding a placeable block)
      if (
        this.mouseLeftDown &&
        !this.startedPressOnSolid &&
        !this.startedPressOnMob &&
        heldDef?.blockId === undefined &&
        cursorTarget &&
        cursorTarget.inRange &&
        cb === BlockId.WATER &&
        this.player.thirst < this.player.maxThirst - 0.4
      ) {
        this.miningProgress = 0;
        this.miningX = -1;
        this.miningY = -1;
        this.drinkProgress += dt / 0.75;
        this.drinkSoundTimer -= dt;
        if (this.drinkSoundTimer <= 0) {
          this.drinkSoundTimer = 0.26;
          audio.drinkWater();
          this.spawnParticles(this.player.x + this.player.facing * 0.28, this.player.y - 1.35, '#7de0ff', 3, 2.2);
        }
        if (this.drinkProgress >= 1) {
          this.drinkProgress = 0;
          this.tryDrinkWaterFrom(cursorTarget.x, cursorTarget.y, 7);
        }
        return;
      } else {
        this.drinkProgress = 0;
      }

      // Only place held block when the press gesture did NOT start by mining a solid block
      // and did NOT just break a block (prevents held block from replacing broken block & disappearing!)
      if (
        !this.startedPressOnSolid &&
        !this.miningLockUntilRelease &&
        cursorTarget &&
        cursorTarget.inRange
      ) {
        if (cb === BlockId.AIR || BLOCK_DEFS[cb]?.replaceable) {
          if (heldDef?.blockId !== undefined || heldDef?.wallId !== undefined) {
            if ((justLeft || this.placeCooldown <= 0) && this.tryPlaceBlockAt(cursorTarget.x, cursorTarget.y)) {
              this.placeCooldown = 0.16;
            }
            this.miningProgress = 0;
            this.miningX = -1;
            this.miningY = -1;
            return;
          }
          if (justLeft && this.tryUseHeldUtility(held)) {
            this.miningProgress = 0;
            return;
          }
        }
      }
    } else {
      this.eatProgress = 0;
      this.enderThrowHold = 0;
    }

    if (!this.mouseLeftDown) {
      this.miningProgress = 0;
      this.miningX = -1;
      this.miningY = -1;
      return;
    }

    // Defer mining briefly when pressing an interactive block so quick taps interact cleanly!
    if (this.pendingInteractTile) {
      const heldTime = this.elapsed - this.pendingInteractTile.startTime;
      if (heldTime < 0.28) {
        this.miningProgress = 0;
        this.miningX = -1;
        this.miningY = -1;
        return;
      }
      this.pendingInteractTile = null;
      this.startedPressOnSolid = true;
    }

    const target = this.getTargetTile();
    if (!target || !target.inRange) {
      if (this.player.swingTimer <= 0.01) {
        this.player.swingTimer = this.player.swingDuration;
        audio.swing();
      }
      this.miningProgress = 0;
      return;
    }

    const b = this.getBlockAt(target.x, target.y);
    if (b === BlockId.AIR || b === BlockId.WATER || b === BlockId.LAVA) {
      if (this.player.swingTimer <= 0.01) {
        this.player.swingTimer = this.player.swingDuration;
        audio.swing();
      }
      this.miningProgress = 0;
      return;
    }

    if (!target.inMineRange) {
      this.miningProgress = 0;
      this.miningX = -1;
      this.miningY = -1;
      if (this.rangeToastCooldown <= 0) {
        this.rangeToastCooldown = 2.2;
        this.showToast('Quá xa! Tối đa đào xa 3 khối.');
      }
      return;
    }

    if (target.x !== this.miningX || target.y !== this.miningY) {
      this.miningX = target.x;
      this.miningY = target.y;
      this.miningProgress = 0;
    }

    const heldId = this.player.inventory[this.player.selectedSlot]?.id ?? null;
    const duration = this.mode === 'creative' ? 0.08 : getMiningDuration(b, heldId);
    if (duration === Infinity) return;

    this.aimPlayerToward(target.x + 0.5, target.y + 0.5);
    if (this.player.swingTimer <= 0.01) {
      this.player.swingTimer = this.player.swingDuration;
    }

    this.miningProgress += dt / duration;
    this.mineSoundTimer -= dt;
    if (this.mineSoundTimer <= 0) {
      this.mineSoundTimer = 0.22;
      audio.mineHit(getBlockSoundMaterial(b));
      this.spawnParticles(target.x + 0.5, target.y + 0.5, '#bfb49f', 2, 2.5);
    }

    if (this.miningProgress >= 1) {
      this.miningProgress = 0;
      this.miningLockUntilRelease = true; // never auto-place held block into the newly broken space
      this.breakBlock(target.x, target.y, heldId);
      // Reset mining coords so player can keep holding mine while running straight through ore veins!
      this.miningX = -1;
      this.miningY = -1;
    }
  }

  private breakBlock(tx: number, ty: number, heldId: string | null) {
    const idx = tileIndex(tx, ty);
    const b = this.world.tiles[idx] as BlockId;
    const def = BLOCK_DEFS[b];
    if (!def) return;

    // Also drop chest contents if breaking a chest
    const key = `${tx},${ty}`;
    const wasPlacedOrHouseLog = isPlacedOrHouseLog({
      tx,
      ty,
      block: b,
      getWall: (qx, qy) => (inBounds(qx, qy) ? (this.world.walls[tileIndex(qx, qy)] as WallId) : WallId.NONE),
      isPlacedLog: (qx, qy) => Boolean(this.world.placedLogs?.[`${qx},${qy}`]),
    });
    if (this.world.placedLogs?.[key]) {
      delete this.world.placedLogs[key];
    }
    if ((b === BlockId.CHEST || b === BlockId.FRIDGE) && this.world.chests[key]) {
      for (const it of this.world.chests[key].items) {
        if (it) this.spawnDrop(tx + 0.5, ty + 0.5, it);
      }
      delete this.world.chests[key];
    }
    if (b === BlockId.FURNACE && this.world.furnaces[key]) {
      const f = this.world.furnaces[key];
      if (f.input) this.spawnDrop(tx + 0.5, ty + 0.5, f.input);
      if (f.fuel) this.spawnDrop(tx + 0.5, ty + 0.5, f.fuel);
      if (f.output) this.spawnDrop(tx + 0.5, ty + 0.5, f.output);
      delete this.world.furnaces[key];
    }
    if (b === BlockId.JUKEBOX) {
      const mb = audio.getMusicBoxState();
      if (mb.playing && mb.posX !== null && mb.posY !== null && Math.floor(mb.posX) === tx && Math.floor(mb.posY) === ty) {
        audio.stopMusicBox(true);
      }
    }

    this.world.tiles[idx] = BlockId.AIR;
    this.fluidLevel[idx] = 0;
    this.syncTileUpdate(tx, ty, BlockId.AIR);
    this.stats.blocksMined += 1;
    if (
      b === BlockId.COAL_ORE || b === BlockId.COPPER_ORE || b === BlockId.IRON_ORE ||
      b === BlockId.GOLD_ORE || b === BlockId.REDSTONE_ORE || b === BlockId.LAPIS_ORE ||
      b === BlockId.EMERALD_ORE || b === BlockId.DIAMOND_ORE
    ) {
      this.stats.oresMined += 1;
      this.unlockAchievement('first_ore');
    }
    if (this.isTreeLog(b)) {
      this.unlockAchievement('first_wood');
    }

    audio.blockBreak(getBlockSoundMaterial(b));
    const particleColor =
      b === BlockId.DIAMOND_ORE ? '#28d7e0' :
      b === BlockId.EMERALD_ORE ? '#19b859' :
      b === BlockId.GOLD_ORE ? '#f5c52b' :
      b === BlockId.REDSTONE_ORE ? '#d91e1e' :
      b === BlockId.BERRY_BUSH ? '#e6223c' :
      b === BlockId.CARROT_CROP ? '#eb7717' :
      b === BlockId.POTATO_CROP ? '#d4a359' :
      b === BlockId.MELON_BLOCK ? '#63b533' :
      b === BlockId.GRASS || b === BlockId.OAK_LEAVES || b === BlockId.BIRCH_LEAVES || b === BlockId.SPRUCE_LEAVES || b === BlockId.ACACIA_LEAVES ? '#5a9c3b' :
      b === BlockId.OAK_LOG || b === BlockId.SPRUCE_LOG || b === BlockId.ACACIA_LOG || b === BlockId.OAK_PLANKS ? '#9e703f' :
      b === BlockId.BIRCH_LOG ? '#ebe8df' : '#8c8c8f';
    this.spawnParticles(tx + 0.5, ty + 0.5, particleColor, 10, 4.5);

    if (b === BlockId.GRAVEL && Math.random() < 0.25) {
      this.spawnDrop(tx + 0.5, ty + 0.5, { id: 'flint', count: 1 });
    } else if (def.drop && (this.mode === 'creative' || canHarvestDrop(b, heldId))) {
      this.spawnDrop(tx + 0.5, ty + 0.5, { id: def.drop, count: def.dropCount ?? 1 });
      // Chance to unearth fishing bait while digging dirt/grass/mud/farmland!
      if (
        (b === BlockId.DIRT ||
          b === BlockId.GRASS ||
          b === BlockId.MUD ||
          b === BlockId.FARMLAND ||
          b === BlockId.SNOW_GRASS ||
          b === BlockId.PODZOL) &&
        Math.random() < 0.35
      ) {
        this.spawnDrop(tx + 0.5, ty + 0.5, { id: 'fishing_bait', count: 1 });
      }
      // Chance for bonus apple from oak/birch leaves, pinecone from spruce leaves
      if ((b === BlockId.OAK_LEAVES || b === BlockId.BIRCH_LEAVES) && Math.random() < 0.2) {
        this.spawnDrop(tx + 0.5, ty + 0.5, { id: 'apple', count: 1 });
      } else if (b === BlockId.SPRUCE_LEAVES && Math.random() < 0.35) {
        this.spawnDrop(tx + 0.5, ty + 0.5, { id: 'pinecone', count: 1 });
      }
      // Wheat drops seeds too
      if (b === BlockId.WHEAT_3) {
        this.spawnDrop(tx + 0.5, ty + 0.5, { id: 'wheat_seeds', count: 2 });
      }
    } else if (def.minTier && this.mode === 'survival') {
      this.showToast(`Cần cúp cấp cao hơn để lấy ${def.name}!`);
    }

    // Trigger falling-tree physics when chopping natural trees (skip for placed/house logs!)
    if (this.isTreeLog(b) && !wasPlacedOrHouseLog) {
      this.tryFellTree(tx, ty, b);
    }
  }

  private isTreeLog(b: BlockId): boolean {
    return (
      b === BlockId.OAK_LOG ||
      b === BlockId.BIRCH_LOG ||
      b === BlockId.SPRUCE_LOG ||
      b === BlockId.ACACIA_LOG ||
      b === BlockId.CHERRY_LOG ||
      b === BlockId.DARK_OAK_LOG ||
      b === BlockId.MANGROVE_LOG
    );
  }

  private isTreeLeaf(b: BlockId): boolean {
    return (
      b === BlockId.OAK_LEAVES ||
      b === BlockId.BIRCH_LEAVES ||
      b === BlockId.SPRUCE_LEAVES ||
      b === BlockId.ACACIA_LEAVES ||
      b === BlockId.CHERRY_LEAVES ||
      b === BlockId.DARK_OAK_LEAVES ||
      b === BlockId.MANGROVE_LEAVES
    );
  }

  private tryFellTree(baseX: number, baseY: number, logBlock: BlockId, pusherX?: number) {
    // 1. Collect ALL connected trunk & branch logs of this tree via generous BFS
    const visitedLogs = new Set<string>();
    const logs: { x: number; y: number; block: BlockId }[] = [];
    const logQueue: [number, number][] = [[baseX, baseY - 1]];
    while (logQueue.length > 0 && logs.length < 36) {
      const [cx, cy] = logQueue.shift()!;
      const k = `${cx},${cy}`;
      if (visitedLogs.has(k) || !inBounds(cx, cy)) continue;
      const blk = this.world.tiles[tileIndex(cx, cy)] as BlockId;
      if (blk === logBlock && Math.abs(cx - baseX) <= 6) {
        visitedLogs.add(k);
        logs.push({ x: cx, y: cy, block: blk });
        // Follow straight & diagonal upward branches
        logQueue.push(
          [cx, cy - 1],
          [cx - 1, cy - 1],
          [cx + 1, cy - 1],
          [cx - 1, cy],
          [cx + 1, cy]
        );
      }
    }
    if (logs.length === 0) return;

    // 2. Flood-fill ALL connected canopy leaves belonging to this tree so ZERO leaves stay floating!
    const visitedLeaves = new Set<string>();
    const leaves: { x: number; y: number; block: BlockId }[] = [];
    const leafQueue: [number, number][] = [];
    const isNearOurLog = (lx: number, ly: number, maxDist: number) => {
      for (const lg of logs) {
        if (Math.hypot(lx - lg.x, ly - lg.y) <= maxDist) return true;
      }
      return false;
    };
    const isCloserToOtherTree = (lx: number, ly: number) => {
      // Only stop canopy spread if a leaf is touching another tree's separate trunk
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1]]) {
        const nx = lx + dx;
        const ny = ly + dy;
        if (!inBounds(nx, ny)) continue;
        const nb = this.world.tiles[tileIndex(nx, ny)] as BlockId;
        if (this.isTreeLog(nb) && !visitedLogs.has(`${nx},${ny}`)) {
          return true;
        }
      }
      return false;
    };

    // Seed flood-fill from every leaf within 2 tiles of any trunk/branch log
    for (const lg of logs) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const lx = lg.x + dx;
          const ly = lg.y + dy;
          const k = `${lx},${ly}`;
          if (visitedLeaves.has(k) || !inBounds(lx, ly)) continue;
          const blk = this.world.tiles[tileIndex(lx, ly)] as BlockId;
          if (this.isTreeLeaf(blk)) {
            visitedLeaves.add(k);
            leaves.push({ x: lx, y: ly, block: blk });
            leafQueue.push([lx, ly]);
          }
        }
      }
    }

    // Expand across the entire connected canopy (up to 6.5 tiles from any log of this tree)
    while (leafQueue.length > 0 && leaves.length < 180) {
      const [cx, cy] = leafQueue.shift()!;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const lx = cx + dx;
          const ly = cy + dy;
          const k = `${lx},${ly}`;
          if (visitedLeaves.has(k) || !inBounds(lx, ly)) continue;
          if (!isNearOurLog(lx, ly, 6.5)) continue;
          const blk = this.world.tiles[tileIndex(lx, ly)] as BlockId;
          if (this.isTreeLeaf(blk) && !isCloserToOtherTree(lx, ly)) {
            visitedLeaves.add(k);
            leaves.push({ x: lx, y: ly, block: blk });
            leafQueue.push([lx, ly]);
          }
        }
      }
    }
    if (leaves.length < 1 && logs.length < 2) return;

    // Remove tree blocks from world & spawn rotating FallingTreeEntity tipping away from player
    const blocks: { dx: number; dy: number; block: BlockId }[] = [];
    for (const lg of logs) {
      this.world.tiles[tileIndex(lg.x, lg.y)] = BlockId.AIR;
      this.syncTileUpdate(lg.x, lg.y, BlockId.AIR);
      blocks.push({ dx: lg.x - baseX, dy: lg.y - baseY, block: lg.block });
    }
    for (const lf of leaves) {
      this.world.tiles[tileIndex(lf.x, lf.y)] = BlockId.AIR;
      this.syncTileUpdate(lf.x, lf.y, BlockId.AIR);
      blocks.push({ dx: lf.x - baseX, dy: lf.y - baseY, block: lf.block });
    }
    const dir: 1 | -1 = (pusherX ?? this.player.x) <= baseX + 0.5 ? 1 : -1;
    const style: FallingTreeEntity['style'] =
      logBlock === BlockId.BIRCH_LOG ? 'birch' :
      logBlock === BlockId.SPRUCE_LOG ? 'spruce' :
      logBlock === BlockId.ACACIA_LOG ? 'acacia' :
      logBlock === BlockId.CHERRY_LOG ? 'cherry' :
      logBlock === BlockId.DARK_OAK_LOG ? 'dark_oak' :
      logBlock === BlockId.MANGROVE_LOG ? 'mangrove' : 'oak';

    this.fallingTrees.push({
      id: this.nextEntityId++,
      pivotX: baseX,
      pivotY: baseY,
      dir,
      angle: 0,
      angularVel: dir * 0.45,
      fallenTime: 0,
      maxAngle: Math.PI * 0.49,
      style,
      blocks,
    });
    this.spawnFloatingText(baseX + 0.5, baseY - 1.4, 'RẮC! Cây đang đổ!', '#ffe27a');
  }

  private updateFallingTrees(dt: number) {
    for (let i = this.fallingTrees.length - 1; i >= 0; i--) {
      const ft = this.fallingTrees[i];
      if (Math.abs(ft.angle) < ft.maxAngle) {
        ft.angularVel += ft.dir * 5.6 * dt;
        ft.angle += ft.angularVel * dt;
        if (Math.abs(ft.angle) >= ft.maxAngle) {
          ft.angle = ft.dir * ft.maxAngle;
          this.trauma = Math.min(1, this.trauma + 0.25);
          // Impact burst & shatter into wood logs + saplings + apples at true rotated landing spots!
          const cosA = Math.cos(ft.angle);
          const sinA = Math.sin(ft.angle);
          let saplingDropped = false;
          let lastLeafX = ft.pivotX + ft.dir * 2;
          let lastLeafY = ft.pivotY + 0.5;
          let leafCount = 0;
          for (const blk of ft.blocks) {
            const wx = ft.pivotX + 0.5 + blk.dx * cosA - blk.dy * sinA;
            const wy = ft.pivotY + 0.75 + Math.max(-2.5, (blk.dx * sinA + blk.dy * cosA) * 0.25);
            const def = BLOCK_DEFS[blk.block];
            if (!def) continue;
            if (this.isTreeLog(blk.block)) {
              if (def.drop) this.spawnDrop(wx, wy, { id: def.drop, count: 1 });
              this.spawnParticles(wx, wy, '#9e703f', 3, 3.2);
            } else if (this.isTreeLeaf(blk.block)) {
              leafCount++;
              lastLeafX = wx;
              lastLeafY = wy;
              if (Math.random() < 0.28) {
                this.spawnDrop(wx, wy, { id: 'sapling', count: 1 });
                saplingDropped = true;
              }
              if (blk.block === BlockId.SPRUCE_LEAVES && Math.random() < 0.35) {
                this.spawnDrop(wx, wy, { id: 'pinecone', count: 1 });
              } else if (Math.random() < 0.12) {
                this.spawnDrop(wx, wy, { id: 'apple', count: 1 });
              }
              this.spawnParticles(wx, wy, blk.block === BlockId.CHERRY_LEAVES ? '#f7b2d0' : '#5a9c3b', 2, 2.8);
            }
          }
          if (leafCount > 0 && !saplingDropped) {
            this.spawnDrop(lastLeafX, lastLeafY, { id: 'sapling', count: 1 });
          }
        }
      } else {
        ft.fallenTime += dt;
        if (ft.fallenTime >= 0.45) {
          this.fallingTrees.splice(i, 1);
        }
      }
    }
  }

  private tickCropsAndTrees() {
    // Scan window around player for growing wheat, melon stems, saplings, and Spring lush wildflowers
    const px = Math.floor(this.player.x);
    const py = Math.floor(this.player.y);
    const isSpringOverworld = this.season === 'spring' && this.currentDimension === 'overworld';
    const probes = isSpringOverworld ? 110 : 75;
    const planTiles = this.world.villagePlan ?? [];
    for (let i = 0; i < probes; i++) {
      const tx = px + Math.floor((Math.random() - 0.5) * 64);
      const ty = py + Math.floor((Math.random() - 0.5) * 28);
      if (!inBounds(tx, ty)) continue;
      const idx = tileIndex(tx, ty);
      const b = this.world.tiles[idx] as BlockId;
      if (b === BlockId.WHEAT_0 || b === BlockId.WHEAT_1 || b === BlockId.WHEAT_2) {
        this.world.tiles[idx] = b + 1;
      } else if (b === BlockId.MELON_STEM && Math.random() < 0.28) {
        this.world.tiles[idx] = BlockId.MELON_BLOCK;
      } else if (b === BlockId.SAPLING) {
        const key = `${tx},${ty}`;
        if (!this.world.saplingGrowth) this.world.saplingGrowth = {};
        if (!this.world.saplingGrowth[key]) {
          const biome = this.world.biomes[tx] ?? 'plains';
          this.world.saplingGrowth[key] = {
            plantedAtSec: getWorldTotalTimeSec(this.day, this.timeOfDay),
            stage: 0,
            style: this.getTreeStyleForBiome(biome),
          };
        }
      } else if (
        isSpringOverworld &&
        b === BlockId.AIR &&
        ty + 1 < WORLD_H &&
        this.world.tiles[tileIndex(tx, ty + 1)] === BlockId.GRASS &&
        this.world.walls[idx] === WallId.NONE &&
        !planTiles.some((pt) => Math.abs(pt.x - tx) <= 1 && Math.abs(pt.y - ty) <= 2) &&
        Math.random() < 0.14
      ) {
        const rSpring = Math.random();
        const flora =
          rSpring < 0.42
            ? BlockId.TALL_GRASS
            : rSpring < 0.69
              ? BlockId.FLOWER_RED
              : rSpring < 0.96
                ? BlockId.FLOWER_YELLOW
                : BlockId.SAPLING;
        this.world.tiles[idx] = flora;
        if (flora === BlockId.SAPLING) {
          if (!this.world.saplingGrowth) this.world.saplingGrowth = {};
          const biome = this.world.biomes[tx] ?? 'plains';
          this.world.saplingGrowth[`${tx},${ty}`] = {
            plantedAtSec: getWorldTotalTimeSec(this.day, this.timeOfDay),
            stage: 0,
            style: this.getTreeStyleForBiome(biome),
          };
        }
      }
    }

    // Deterministic 2-day 3-stage sapling growth: 0 (Mầm cây) -> 1 day (Cây trung) -> 2 days (Cây trưởng thành)
    if (this.currentDimension === 'overworld' && this.world.saplingGrowth) {
      const worldSec = getWorldTotalTimeSec(this.day, this.timeOfDay);
      for (const [key, sg] of Object.entries(this.world.saplingGrowth)) {
        const [txStr, tyStr] = key.split(',');
        const tx = Number(txStr);
        const ty = Number(tyStr);
        if (!inBounds(tx, ty) || this.world.tiles[tileIndex(tx, ty)] !== BlockId.SAPLING) {
          delete this.world.saplingGrowth[key];
          continue;
        }
        const nextStage = computeSaplingStage(worldSec, sg.plantedAtSec);
        if (nextStage === 1 && sg.stage < 1) {
          sg.stage = 1;
          this.spawnParticles(tx + 0.5, ty + 0.3, '#72c94f', 8, 2.2);
          this.spawnFloatingText(tx + 0.5, ty - 0.5, 'Cây trung!', '#a3f078');
        } else if (nextStage === 2) {
          const biome = this.world.biomes[tx] ?? 'plains';
          const style = sg.style ?? this.getTreeStyleForBiome(biome);
          this.world.tiles[tileIndex(tx, ty)] = BlockId.AIR;
          placeTree(this.world.tiles, tx, ty, 5 + Math.floor(Math.random() * 2), style);
          delete this.world.saplingGrowth[key];
          this.spawnParticles(tx + 0.5, ty - 1.5, '#7dd457', 12, 3.2);
        }
      }
    }
  }

  private trySpawnHostiles() {
    if (this.peaceful) return;
    if (this.currentDimension === 'nether') {
      const activeNetherMobs = this.mobs.filter((m) => m.deadTimer <= 0).length;
      if (activeNetherMobs >= 22) return;
      const side = Math.random() > 0.5 ? 1 : -1;
      const sx = Math.floor(this.player.x + side * (10 + Math.floor(Math.random() * 18)));
      if (sx < 6 || sx >= this.world.width - 6) return;
      if (Math.abs(sx - this.world.spawnX) <= 8) return; // Keep return portal safe
      const b = this.world.biomes[sx];
      const r = Math.random();
      const kind: 'piglin' | 'wither_skeleton' | 'blaze' | 'ghast' | 'magma_cube' | 'hoglin' | 'zombified_piglin' =
        r < 0.14
          ? 'ghast'
          : b === 'crimson_forest'
            ? (r < 0.55 ? 'hoglin' : 'piglin')
            : b === 'soul_sand_valley'
              ? (r < 0.65 ? 'wither_skeleton' : 'blaze')
              : b === 'basalt_deltas' || b === 'magma_caverns'
                ? (r < 0.65 ? 'magma_cube' : 'blaze')
                : r < 0.40
                  ? 'zombified_piglin'
                  : r < 0.65
                    ? 'piglin'
                    : r < 0.82
                      ? 'wither_skeleton'
                      : 'blaze';
      const spec = NETHER_MOB_SPECS[kind];
      let sy = -1;
      if (kind === 'ghast') {
        sy = Math.max(24, Math.min(54, Math.floor(this.player.y - 6 + (Math.random() - 0.5) * 6)));
      } else {
        for (let y = Math.max(20, Math.floor(this.player.y) - 10); y < Math.min(WORLD_H - 12, Math.floor(this.player.y) + 12); y++) {
          const cur = this.getBlockAt(sx, y);
          const a1 = this.getBlockAt(sx, y - 1);
          const a2 = this.getBlockAt(sx, y - 2);
          if (isBlockSolid(cur) && cur !== BlockId.MAGMA_BLOCK && a1 === BlockId.AIR && a2 === BlockId.AIR) {
            sy = kind === 'blaze' ? y - 2 : y;
            break;
          }
        }
      }
      if (sy === -1) return;
      this.mobs.push({
        id: this.nextEntityId++,
        kind,
        x: sx + 0.5,
        y: sy,
        vx: 0,
        vy: 0,
        w: spec.w,
        h: spec.h,
        hp: spec.hp,
        maxHp: spec.hp,
        facing: side > 0 ? -1 : 1,
        onGround: kind !== 'ghast' && kind !== 'blaze',
        hostile: spec.hostile,
        neutral: spec.neutral,
        angry: false,
        aiTimer: 1 + Math.random() * 2,
        aiDir: 0,
        walkCycle: 0,
        hitFlash: 0,
        attackCooldown: 0.9,
        telegraphTimer: 0,
        deadTimer: 0,
        homeX: sx + 0.5,
        squashX: 1,
        squashY: 1,
      });
      return;
    }
    const hostileCount = this.mobs.filter((m) => m.hostile && m.deadTimer <= 0).length;
    if (hostileCount >= 10) return;

    const isNight = this.timeOfDay > 0.52 || this.timeOfDay < 0.04;
    const isUnderground = this.player.y > 42;
    if (!isUnderground && !isNight) return;

    const side = Math.random() > 0.5 ? 1 : -1;
    const sx = Math.floor(this.player.x + side * (MIN_MONSTER_SPAWN_DIST + Math.floor(Math.random() * 16)));
    if (sx < 4 || sx >= this.world.width - 4) return;
    const peerXs = this.remotePlayers
      .filter((rp) => rp.dimension === this.currentDimension)
      .map((rp) => rp.x);
    if (!isValidMonsterSpawnDistance(sx + 0.5, this.player.x, peerXs)) return;

    // Overworld hostile monsters ONLY spawn underground beneath solid ceiling rock/dirt (never on the open surface!)
    let spawnY = -1;
    const surfaceColY = this.getSurfaceYAtTile(sx);
    const searchCenter = Math.max(surfaceColY + 4, Math.floor(this.player.y));
    const planTiles = this.world.villagePlan ?? [];
    for (let y = Math.max(surfaceColY + 3, searchCenter - 12); y < Math.min(WORLD_H - 5, searchCenter + 16); y++) {
      if (
        !isUndergroundMonsterSpawnSpot({
          spawnX: sx,
          spawnY: y,
          surfaceY: surfaceColY,
          getBlock: (qx, qy) => this.getBlockAt(qx, qy),
          minDepthBelowSurface: 3,
        })
      ) {
        continue;
      }
      const cur = this.getBlockAt(sx, y);
      const above = this.getBlockAt(sx, y - 1);
      const above2 = this.getBlockAt(sx, y - 2);
      const isVillageStructureTile = planTiles.some((pt) => Math.abs(pt.x - sx) <= 1 && Math.abs(pt.y - y) <= 2);
      const hasInteriorBelow =
        inBounds(sx, y + 2) &&
        (this.world.walls[tileIndex(sx, y + 1)] === WallId.PLANKS ||
          this.world.walls[tileIndex(sx, y + 1)] === WallId.BIRCH_PLANKS ||
          this.world.walls[tileIndex(sx, y + 1)] === WallId.SPRUCE_PLANKS ||
          this.world.walls[tileIndex(sx, y + 1)] === WallId.COBBLESTONE ||
          this.world.walls[tileIndex(sx, y + 1)] === WallId.BRICKS ||
          this.world.walls[tileIndex(sx, y + 1)] === WallId.STONE_BRICKS ||
          this.world.walls[tileIndex(sx, y + 1)] === WallId.SANDSTONE ||
          this.world.walls[tileIndex(sx, y + 2)] === WallId.PLANKS ||
          this.world.walls[tileIndex(sx, y + 2)] === WallId.BIRCH_PLANKS ||
          this.world.walls[tileIndex(sx, y + 2)] === WallId.SPRUCE_PLANKS ||
          this.world.walls[tileIndex(sx, y + 2)] === WallId.COBBLESTONE);
      const hasWallAtSpawn =
        inBounds(sx, y - 1) &&
        (this.world.walls[tileIndex(sx, y - 1)] !== WallId.NONE ||
          this.world.walls[tileIndex(sx, y - 2)] !== WallId.NONE);
      const outdoorOutsideHouse = isOutdoorOutsideHouseTile(
        sx,
        y - 1,
        this.world.width,
        WORLD_H,
        (qx, qy) => this.getBlockAt(qx, qy),
        (qx, qy) => (inBounds(qx, qy) ? (this.world.walls[tileIndex(qx, qy)] as WallId) : WallId.NONE),
        planTiles
      );
      if (
        isValidMonsterSpawnSurface({
          groundBlock: cur,
          above1: above,
          above2: above2,
          isVillageStructureTile,
          hasInteriorBelow,
          hasWallAtSpawn,
          isInsideHouseEnclosure: !outdoorOutsideHouse,
        })
      ) {
        spawnY = y;
        break;
      }
    }
    if (spawnY === -1) return;

    // Keep village slightly safer directly next to iron golem
    if (Math.abs(sx - this.world.villageX) < 6 && isNight && Math.random() < 0.45) return;

    const roll = Math.random();
    const spawnBiome = this.world.biomes[sx];
    const kind: MobKind =
      roll < 0.30 ? 'zombie' :
      roll < 0.52 ? 'skeleton' :
      roll < 0.70 ? 'creeper' :
      roll < 0.84 ? 'spider' :
      roll < 0.92 ? (spawnBiome === 'swamp' || spawnBiome === 'mangrove_swamp' || Math.random() < 0.45 ? 'witch' : 'enderman') :
      'enderman';

    const specs: Record<string, { w: number; h: number; hp: number; neutral?: boolean }> = {
      zombie: { w: 0.7, h: 1.78, hp: 18 },
      skeleton: { w: 0.65, h: 1.75, hp: 14 },
      creeper: { w: 0.68, h: 1.28, hp: 16 },
      spider: { w: 1.0, h: 0.75, hp: 14 },
      enderman: { w: 0.72, h: 2.45, hp: 28, neutral: true },
      witch: { w: 0.72, h: 1.72, hp: 22, neutral: true },
    };
    const sp = specs[kind];
    this.mobs.push({
      id: this.nextEntityId++,
      kind,
      x: sx + 0.5,
      y: spawnY,
      vx: 0,
      vy: 0,
      w: sp.w,
      h: sp.h,
      hp: sp.hp,
      maxHp: sp.hp,
      facing: side > 0 ? -1 : 1,
      onGround: true,
      hostile: !sp.neutral,
      neutral: sp.neutral,
      angry: false,
      aiTimer: 1,
      aiDir: 0,
      walkCycle: 0,
      hitFlash: 0,
      attackCooldown: 0.8,
      telegraphTimer: 0,
      deadTimer: 0,
      homeX: sx + 0.5,
      squashX: 1,
      squashY: 1,
    });
  }

  private updateMobs(dt: number, allowHostileCombat: boolean) {
    const isDay = this.timeOfDay > 0.05 && this.timeOfDay < 0.50;

    // Regrow wool on sheared sheep smoothly over time
    for (const m of this.mobs) {
      if (m.kind === 'sheep' && m.sheared && (m.woolRegrowTimer ?? 0) > 0) {
        m.woolRegrowTimer = Math.max(0, (m.woolRegrowTimer ?? 0) - dt);
        if (m.woolRegrowTimer <= 0) {
          m.sheared = false;
          this.spawnParticles(m.x, m.y - 0.6, '#fbf8f2', 6, 2.2);
        }
      }
    }

    // Every 60 real minutes, two adult villagers marry & welcome a cute baby villager
    if (this.currentDimension === 'overworld') {
      this.villagerMarriageTimer += dt;
      if (this.villagerMarriageTimer >= VILLAGER_MARRIAGE_INTERVAL_SEC) {
        this.villagerMarriageTimer = 0;
        const plan = planVillagerMarriagePair(this.mobs);
        if (plan) {
          this.spawnParticles(plan.parentA.x, plan.parentA.y - 1.7, '#ff4d79', 10, 3.2);
          this.spawnParticles(plan.parentB.x, plan.parentB.y - 1.7, '#ff4d79', 10, 3.2);
          const babyCount = this.mobs.filter((x) => x.kind === 'villager' && x.isBaby).length;
          this.mobs.push({
            id: this.nextEntityId++,
            kind: 'villager',
            isBaby: true,
            x: plan.spawnX,
            y: plan.spawnY,
            vx: 0,
            vy: -4.2,
            w: 0.48,
            h: 1.08,
            hp: 14,
            maxHp: 14,
            facing: 1,
            onGround: false,
            hostile: false,
            aiTimer: 1.2,
            aiDir: 1,
            walkCycle: 0,
            hitFlash: 0,
            attackCooldown: 0,
            telegraphTimer: 0,
            deadTimer: 0,
            homeX: plan.parentA.homeX,
            workX: plan.parentA.homeX,
            villagerName: pickBabyVillagerName(babyCount),
            trades: [],
            squashX: 1,
            squashY: 1,
          });
          this.showToast('Chúc mừng! Hai dân làng đã kết hôn và sinh một em bé dễ thương ♥');
        }
      }
    }

    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      m.hitFlash = Math.max(0, m.hitFlash - dt);
      m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      if (m.petHappyTimer && m.petHappyTimer > 0) {
        m.petHappyTimer = Math.max(0, m.petHappyTimer - dt);
        if (Math.random() < dt * 4.5) {
          this.spawnParticles(m.x + (Math.random() - 0.5) * 0.4, m.y - m.h - 0.15, '#ff7aa8', 1, 1.5);
        }
      }
      if (m.loveTimer && m.loveTimer > 0) {
        m.loveTimer = Math.max(0, m.loveTimer - dt);
        if (Math.random() < dt * 3.2) {
          this.spawnParticles(m.x + (Math.random() - 0.5) * 0.4, m.y - m.h - 0.15, '#ff4d79', 1, 1.4);
        }
      }
      if (m.breedCooldown && m.breedCooldown > 0) {
        m.breedCooldown = Math.max(0, m.breedCooldown - dt);
      }
      if (m.minerCraftTimer && m.minerCraftTimer > 0) {
        m.minerCraftTimer = Math.max(0, m.minerCraftTimer - dt);
      }
      if (m.retaliateTimer && m.retaliateTimer > 0) {
        m.retaliateTimer = Math.max(0, m.retaliateTimer - dt);
        if (m.retaliateTimer <= 0) m.targetMobId = null;
      }
      if (m.attackAnim && m.attackAnim > 0) {
        m.attackAnim = Math.max(0, m.attackAnim - dt);
      }
      if (m.wakeTimer && m.wakeTimer > 0) {
        m.wakeTimer = Math.max(0, m.wakeTimer - dt);
      }
      m.squashX += (1 - m.squashX) * Math.min(1, dt * 10);
      m.squashY += (1 - m.squashY) * Math.min(1, dt * 10);

      if (m.deadTimer > 0) {
        m.deadTimer -= dt;
        if (m.deadTimer <= 0) this.mobs.splice(i, 1);
        continue;
      }

      // Despawn far-away hostiles so pool stays lean (NEVER despawn aquatic fish, structure Illagers, or Witch Hut residents!)
      if (
        (m.hostile || m.neutral) &&
        !m.tamed &&
        !isIllagerMob(m.kind) &&
        !isAquaticSpecies(m.kind) &&
        !(m.kind === 'witch' && m.homeX !== undefined) &&
        Math.abs(m.x - this.player.x) > 68
      ) {
        this.mobs.splice(i, 1);
        continue;
      }

      // ALL Overworld surface monsters exposed to direct sunny daylight (not raining/under shade) burn until dead!
      const exposedToSun = isMonsterExposedToSunlight({
        kind: m.kind,
        hostile: m.hostile,
        isDay,
        weather: this.weather,
        dimension: this.currentDimension,
        x: m.x,
        y: m.y,
        getBlock: (tx, ty) => (inBounds(tx, ty) ? this.getBlockAt(tx, ty) : BlockId.AIR),
      });
      if (exposedToSun) {
        m.burning = true;
        if (Math.random() < dt * 8) {
          this.spawnParticles(m.x + (Math.random() - 0.5) * 0.4, m.y - m.h * 0.65, '#ff8b2e', 1, 2.2);
        }
        m.aiTimer -= dt;
        if (m.aiTimer <= 0) {
          m.aiTimer = 0.85;
          this.damageMob(m, 3, m.facing, false, undefined, false);
          if (m.deadTimer > 0) continue;
        }
      } else {
        m.burning = false;
      }
      if (m.turnCooldown && m.turnCooldown > 0) {
        m.turnCooldown = Math.max(0, m.turnCooldown - dt);
      }

      // Preserve crisp knockback momentum (slowed inside water) so mobs visibly react when hit
      if (m.knockbackTimer && m.knockbackTimer > 0) {
        m.knockbackTimer = Math.max(0, m.knockbackTimer - dt);
        const kbFeet = this.getBlockAt(Math.floor(m.x), Math.floor(m.y - 0.2));
        const kbHead = this.getBlockAt(Math.floor(m.x), Math.floor(m.y - m.h * 0.78));
        m.inWater = kbFeet === BlockId.WATER || kbHead === BlockId.WATER;
        m.headInWater = kbHead === BlockId.WATER;
        m.vx *= Math.max(0, 1 - dt * (m.inWater ? 6.5 : 3.2));
        if (Math.random() < dt * 16) {
          this.spawnParticles(m.x, m.y - 0.35, m.inWater ? '#b8eeff' : '#e8dfd0', 1, 1.4);
        }
        const gravKb = m.inWater ? GRAVITY * 0.22 : m.kind === 'chicken' && m.vy > 0 ? GRAVITY * 0.35 : GRAVITY;
        m.vy = Math.min(m.inWater ? 2.6 : 20, m.vy + gravKb * dt);
        const kbSwim = computeMobSwimAction({
          kind: m.kind,
          inWater: Boolean(m.inWater),
          headInWater: Boolean(m.headInWater),
          currentVy: m.vy,
          blockedX: false,
          aiDir: m.aiDir,
          sleeping: m.sleeping,
        });
        if (kbSwim.targetVy !== null) m.vy = kbSwim.targetVy;
        if (m.headInWater && canMobDrown(m.kind)) {
          const mOx = stepOxygenState({
            oxygen: m.oxygen ?? MAX_OXYGEN,
            maxOxygen: m.maxOxygen ?? MAX_OXYGEN,
            headInWater: true,
            drownTimer: m.drownTimer ?? 0,
            dt,
          });
          m.oxygen = mOx.nextOxygen;
          m.drownTimer = mOx.nextDrownTimer;
        } else if (!canMobDrown(m.kind)) {
          m.oxygen = m.maxOxygen ?? MAX_OXYGEN;
          m.drownTimer = 0;
        }
        this.moveEntityWithCollisions(m, dt, { kind: m.kind, tamed: m.tamed });
        continue;
      }

      const distToPlayer = Math.hypot(this.player.x - m.x, this.player.y - m.y);
      const canSeePlayer = shouldMonsterSeePlayer({
        monsterX: m.x,
        monsterY: m.y,
        playerX: this.player.x,
        playerY: this.player.y,
        playerCrawling: Boolean(this.player.crawling),
        maxRange: MONSTER_VISION_RANGE,
      });
      if (
        m.kind === 'enderman' &&
        !m.angry &&
        shouldEndermanAttackPlayer({
          playerCrawling: Boolean(this.player.crawling),
          playerSleeping: Boolean(this.player.sleeping),
        }) &&
        canSeePlayer &&
        (this.player.x - m.x) * m.facing >= -0.4 &&
        allowHostileCombat &&
        !this.peaceful &&
        this.mode === 'survival'
      ) {
        m.angry = true;
      }
      const isAggressive =
        !m.tamed && !this.peaceful && (m.hostile || m.angry) && allowHostileCombat && this.mode === 'survival';

      // Minecraft-style spatial ambient vocalizations for ALL nearby animals, villagers, golems & mobs!
      const isAnimal = isTameableAnimal(m.kind);
      if (distToPlayer < (isAnimal ? 19 : 17) && !m.sleeping) {
        const sp = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, isAnimal ? 19 : 17);
        const lastPlayed = this.mobVoiceCooldowns.get(m.id) ?? -999;
        if (isAnimal && this.ambientAnimalSoundCooldown <= 0) {
          if (this.elapsed - lastPlayed >= 6.5 && Math.random() < dt * 1.15) {
            this.mobVoiceCooldowns.set(m.id, this.elapsed);
            this.ambientAnimalSoundCooldown = 2.4 + Math.random() * 2.1;
            audio.mobVoice(m.kind, 'ambient', sp.pan, Math.max(0.18, sp.volume));
          }
        } else if (!isAnimal && this.ambientMobSoundCooldown <= 0) {
          if (this.elapsed - lastPlayed >= 8.5 && Math.random() < dt * 0.72) {
            this.mobVoiceCooldowns.set(m.id, this.elapsed);
            this.ambientMobSoundCooldown = 3.2 + Math.random() * 2.6;
            audio.mobVoice(m.kind, 'ambient', sp.pan, Math.max(0.16, sp.volume));
          }
        }
      }

      if (m.kind === 'villager') {
        const isRainy = this.weather === 'rain' || this.weather === 'thunder';
        const isNightWindow = isVillagerGoHomeTime(this.timeOfDay);
        // Check cold shivering for villagers outdoors without nearby fire/heat
        const vCol = Math.max(0, Math.min(this.world.width - 1, Math.floor(m.x)));
        const vBiome = this.world.biomes[vCol] ?? 'plains';
        const vWeather =
          this.currentDimension === 'nether'
            ? 'clear'
            : resolveBiomeWeather(this.weather, vBiome, this.season, this.timeOfDay);
        let vSheltered = false;
        const vHeadY = Math.floor(m.y - 1);
        for (let dy = 1; dy <= 6; dy++) {
          if (inBounds(vCol, vHeadY - dy) && doesBlockWeather(this.getBlockAt(vCol, vHeadY - dy))) {
            vSheltered = true;
            break;
          }
        }
        let nearHeat = false;
        for (let hx = vCol - 4; hx <= vCol + 4 && !nearHeat; hx++) {
          for (let hy = vHeadY - 2; hy <= vHeadY + 2; hy++) {
            if (!inBounds(hx, hy)) continue;
            const hb = this.getBlockAt(hx, hy);
            if (
              hb === BlockId.CAMPFIRE ||
              hb === BlockId.FIREPLACE ||
              hb === BlockId.FURNACE ||
              hb === BlockId.TORCH ||
              hb === BlockId.CHIMNEY
            ) {
              nearHeat = true;
              break;
            }
          }
        }
        const wearingWarmCoat = shouldVillagerWearWarmCoat(this.season, vBiome);
        m.isShivering =
          !m.sleeping &&
          isVillagerColdEnvironment({
            dimension: this.currentDimension,
            biome: vBiome,
            season: this.season,
            weather: vWeather,
            daylight: getDaylightLevel(this.timeOfDay),
            isSheltered: vSheltered,
            inWater: Boolean(m.inWater),
            nearHeatSource: nearHeat,
            wearingWarmCoat,
          });
        if (m.isShivering) {
          if (Math.random() < dt * 1.9) {
            this.spawnParticles(m.x + m.facing * 0.28, m.y - m.h * 0.72, '#e0f4ff', 1, 0.55);
          }
          if ((m.chatCooldown ?? 0) <= 0 && !m.chatBubble && distToPlayer < 12) {
            const coldLines = [
              'Brrr... Lạnh run cầm cập rồi!',
              'Trời lạnh quá, ước gì có đống lửa ấm!',
              'Gió buốt quá, tay chân rét cóng hết rồi...',
            ];
            m.chatBubble = coldLines[(m.id + this.day) % coldLines.length];
            m.chatTimer = 3.1;
            m.chatCooldown = 14 + Math.random() * 8;
          }
        }
        if (m.isBaby) {
          // Natural, human-like playtime AI for baby villagers: tag/chase, giggling face-to-face, waving & hopping together!
          m.sleeping = false;
          m.sitting = false;
          m.rainActivity = null;
          const maxRoam = isRainy || isNightWindow ? 2.4 : 10.5;
          const dxH = m.homeX - m.x;
          m.playTimer = (m.playTimer ?? 0) - dt;
          const getVb = (tx: number, ty: number) => (inBounds(tx, ty) ? this.getBlockAt(tx, ty) : BlockId.AIR);
          const getVw = (tx: number, ty: number) =>
            inBounds(tx, ty) ? (this.world.walls[tileIndex(tx, ty)] as WallId) : WallId.NONE;
          const canFlyKiteOutdoors = canBabyVillagerFlyKiteOutdoors({
            isBaby: m.isBaby,
            season: this.season,
            isRainy,
            timeOfDay: this.timeOfDay,
            dimension: this.currentDimension,
            x: m.x,
            y: m.y,
            h: m.h,
            getBlock: getVb,
            getWall: getVw,
          });
          if (canFlyKiteOutdoors) {
            m.rainActivity = 'fly_kite';
          }
          if ((m.chatTimer ?? 0) > 0) {
            m.chatTimer = Math.max(0, (m.chatTimer ?? 0) - dt);
            if (m.chatTimer === 0) m.chatBubble = null;
          }
          if (m.rainActivity === 'fly_kite') {
            if ((m.playTimer ?? 0) <= 0) {
              m.playTimer = 2.6 + Math.random() * 2.4;
              const edgeBias = Math.abs(dxH) > 7 ? Math.sign(dxH) : (Math.random() < 0.5 ? -1 : 1);
              m.aiDir = edgeBias >= 0 ? 1 : -1;
              if (!m.chatBubble && Math.random() < 0.35 && distToPlayer < 16) {
                m.chatBubble = pickBabyKiteLine(Math.random());
                m.chatTimer = 3.2;
              }
            }
            const nextStepX = m.x + (m.aiDir || 1) * 1.1;
            const nextStepOutdoors = canBabyVillagerFlyKiteOutdoors({
              isBaby: m.isBaby,
              season: this.season,
              isRainy,
              timeOfDay: this.timeOfDay,
              dimension: this.currentDimension,
              x: nextStepX,
              y: m.y,
              h: m.h,
              getBlock: getVb,
              getWall: getVw,
            });
            if (!nextStepOutdoors) {
              m.aiDir = (m.aiDir || 1) >= 0 ? -1 : 1;
            }
            m.vx = (m.aiDir || 1) * 2.45;
            m.facing = m.aiDir >= 0 ? 1 : -1;
            if (m.onGround && Math.random() < dt * 1.1) {
              m.vy = -3.8;
              m.onGround = false;
            }
            continue;
          }

          // Look for another baby villager OR a cute nearby cat to play with!
          let playmate: MobEntity | null = null;
          let bestMateDist = isRainy || isNightWindow ? 6.5 : 14;
          let nearbyCat: MobEntity | null = null;
          let bestCatDist = isRainy || isNightWindow ? 5.5 : 11;
          for (const other of this.mobs) {
            if (other.id === m.id || other.deadTimer > 0) continue;
            const dOther = Math.hypot(other.x - m.x, other.y - m.y);
            if (other.kind === 'villager' && other.isBaby && dOther < bestMateDist) {
              bestMateDist = dOther;
              playmate = other;
            } else if (other.kind === 'cat' && dOther < bestCatDist) {
              bestCatDist = dOther;
              nearbyCat = other;
            }
          }

          if (nearbyCat && (!playmate || bestCatDist < bestMateDist * 0.85)) {
            // Cute interaction: baby villager happily visits, waves & pets nearby cat!
            m.playPartnerId = nearbyCat.id;
            const toCat = nearbyCat.x >= m.x ? 1 : -1;
            m.aiDir = toCat;
            m.facing = toCat;
            if (bestCatDist > 1.35) {
              m.vx = toCat * 2.15;
              m.playRole = 'chaser';
            } else {
              m.vx = 0;
              m.playRole = 'wave';
              if ((m.playTimer ?? 0) <= 0) {
                m.playTimer = 2.8 + Math.random() * 2.4;
                nearbyCat.petHappyTimer = 2.2;
                nearbyCat.aiDir = 0;
                nearbyCat.facing = m.x >= nearbyCat.x ? 1 : -1;
                if (!m.chatBubble && Math.random() < 0.78) {
                  m.chatBubble = pickBabyCatPlayPhrase(Math.random());
                  m.chatTimer = 2.6;
                }
                this.spawnParticles((m.x + nearbyCat.x) * 0.5, nearbyCat.y - 0.8, '#ff7aa8', 6, 2.2);
              }
              if (m.onGround && Math.random() < dt * 1.4) {
                m.vy = -4.2;
                m.onGround = false;
              }
            }
          } else if (playmate) {
            m.playPartnerId = playmate.id;
            const toMate = playmate.x >= m.x ? 1 : -1;
            // Assign complementary roles when starting or switching a play round
            if ((m.playTimer ?? 0) <= 0 || !m.playRole) {
              m.playTimer = 2.6 + Math.random() * 2.8;
              const roll = Math.random();
              if (bestMateDist <= 1.55) {
                m.playRole = roll < 0.55 ? 'giggle' : 'wave';
                playmate.playRole = roll < 0.55 ? 'wave' : 'giggle';
                playmate.playTimer = m.playTimer;
                if (!m.chatBubble && Math.random() < 0.68) {
                  m.chatBubble = pickBabyVillagerPlayPhrase(m.playRole);
                  m.chatTimer = 2.2;
                }
              } else if (m.id < playmate.id ? roll < 0.65 : roll < 0.35) {
                m.playRole = 'chaser';
                playmate.playRole = 'runner';
                playmate.playTimer = m.playTimer;
                if (!m.chatBubble && Math.random() < 0.6) {
                  m.chatBubble = pickBabyVillagerPlayPhrase('chaser');
                  m.chatTimer = 2.0;
                }
              } else {
                m.playRole = 'runner';
                playmate.playRole = 'chaser';
                playmate.playTimer = m.playTimer;
                if (!m.chatBubble && Math.random() < 0.6) {
                  m.chatBubble = pickBabyVillagerPlayPhrase('runner');
                  m.chatTimer = 2.0;
                }
              }
            }

            if (Math.abs(dxH) > maxRoam) {
              m.aiDir = dxH >= 0 ? 1 : -1;
              m.vx = m.aiDir * 2.1;
            } else if (m.playRole === 'chaser') {
              m.aiDir = toMate;
              m.vx = toMate * (isRainy || isNightWindow ? 1.95 : 2.85);
              if (bestMateDist <= 1.25) {
                // Tag! Laugh & swap roles!
                m.playRole = 'giggle';
                m.playTimer = 1.6;
                playmate.playRole = 'chaser';
                playmate.playTimer = 3.2;
                if (!m.chatBubble) {
                  m.chatBubble = 'Bắt được rồi nè!';
                  m.chatTimer = 2.0;
                }
                this.spawnParticles((m.x + playmate.x) * 0.5, m.y - 1.0, '#ffd4e8', 5, 2.2);
              } else if (m.onGround && Math.random() < dt * 1.4) {
                m.vy = -5.6;
                m.onGround = false;
              }
            } else if (m.playRole === 'runner') {
              // Run playfully away from chaser while staying near home
              const away: -1 | 1 = toMate === 1 ? -1 : 1;
              m.aiDir = away;
              m.vx = away * (isRainy || isNightWindow ? 1.9 : 2.75);
              if (m.onGround && Math.random() < dt * 1.8) {
                m.vy = -5.8;
                m.onGround = false;
              }
            } else {
              // Giggle / wave excitedly face-to-face with playmate + joyful little hops!
              m.aiDir = toMate;
              m.vx = 0;
              if (m.onGround && Math.random() < dt * 2.2) {
                m.vy = -4.6;
                m.onGround = false;
              }
            }
            m.facing = m.aiDir;
          } else {
            // Solo joyful hopping & waving around the home yard
            m.playPartnerId = null;
            m.aiTimer -= dt;
            if (m.aiTimer <= 0) {
              m.aiTimer = 1.4 + Math.random() * 2.2;
              m.playRole = Math.random() < 0.35 ? 'wave' : null;
              m.aiDir =
                Math.abs(dxH) > maxRoam
                  ? dxH >= 0
                    ? 1
                    : -1
                  : Math.random() < 0.4
                    ? -1
                    : Math.random() < 0.8
                      ? 1
                      : 0;
              if (m.onGround && Math.random() < 0.58) {
                m.vy = -5.4;
                m.onGround = false;
              }
              if (m.playRole === 'wave' && !m.chatBubble && Math.random() < 0.3) {
                m.chatBubble = pickBabyVillagerPlayPhrase('wave');
                m.chatTimer = 1.8;
              }
            }
            m.vx = m.aiDir * (isRainy || isNightWindow ? 1.75 : 2.35);
            if (m.aiDir !== 0) m.facing = m.aiDir;
          }
        } else if (m.fleeTimer && m.fleeTimer > 0) {
          m.fleeTimer = Math.max(0, m.fleeTimer - dt);
          m.sleeping = false;
          m.sitting = false;
          m.rainActivity = null;
          const fleeDir = m.x >= this.player.x ? 1 : -1;
          m.vx = fleeDir * 3.8;
          m.facing = fleeDir;
        } else {
          const isSpringTetNight = isNightWindow && isSpringTetActive(this.season, this.currentDimension);
          const goHome = (!isSpringTetNight && isNightWindow) || isRainy;
          let hasValidBed = false;
          if (goHome && !(m.wakeTimer && m.wakeTimer > 0)) {
            if (
              m.bedX !== undefined &&
              m.bedY !== undefined &&
              this.getBlockAt(m.bedX, m.bedY) === BlockId.BED &&
              !isBedClaimedByOther(m.bedX, m.bedY, m.id, this.mobs, this.player)
            ) {
              hasValidBed = true;
            } else {
              m.bedX = undefined;
              m.bedY = undefined;
              const found = this.findNearestBed(m.homeX, m.y, m.id);
              if (found) {
                m.bedX = found.x;
                m.bedY = found.y;
                hasValidBed = true;
              }
            }
          }

          // Locate nearest baby villager near this village for rainy-day indoor play
          let nearbyBaby: MobEntity | null = null;
          let bestBabyDist = 20;
          for (const other of this.mobs) {
            if (other.kind === 'villager' && other.isBaby && other.deadTimer <= 0) {
              const bd = Math.abs(other.x - m.homeX);
              if (bd < bestBabyDist) {
                bestBabyDist = bd;
                nearbyBaby = other;
              }
            }
          }

          const isSpringMorning =
            this.season === 'spring' &&
            this.currentDimension === 'overworld' &&
            this.timeOfDay >= 0.08 &&
            this.timeOfDay < 0.36;
          const activity = pickVillagerActivity({
            isNight: isNightWindow,
            isRainy,
            hasValidBed,
            hasNearbyBaby: Boolean(nearbyBaby),
            isSpringTet: isSpringTetNight,
            isSpringMorning,
            wakeTimer: m.wakeTimer ?? 0,
            seed: m.id * 5 + Math.floor(this.elapsed / 22),
          });

          if (m.chatTimer && m.chatTimer > 0) {
            m.chatTimer = Math.max(0, m.chatTimer - dt);
            if (m.chatTimer <= 0) m.chatBubble = null;
          }
          if (m.chatCooldown && m.chatCooldown > 0) {
            m.chatCooldown = Math.max(0, m.chatCooldown - dt);
          }
          if (m.chatReplyDelay && m.chatReplyDelay > 0) {
            m.chatReplyDelay -= dt;
            if (m.chatReplyDelay <= 0 && m.chatReplyText) {
              m.chatBubble = m.chatReplyText;
              m.chatTimer = 3.2;
              m.chatReplyText = null;
              m.chatReplyDelay = 0;
              if (distToPlayer < 18) {
                const spR = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 18);
                audio.mobVoice('villager', 'ambient', spR.pan, Math.max(0.22, spR.volume * 0.85));
              }
            }
          }

          if (activity === 'sleep') {
            m.sitting = false;
            m.rainActivity = isNightWindow ? null : 'sleep';
            const targetX = hasValidBed && m.bedX !== undefined ? m.bedX + 0.5 : m.homeX;
            const targetY = hasValidBed && m.bedY !== undefined ? m.bedY + 1 : m.y;
            const sleepState = shouldVillagerSleep({
              isNight: true,
              wakeTimer: m.wakeTimer ?? 0,
              hasValidBed,
              distX: targetX - m.x,
              distY: targetY - m.y,
            });
            if (sleepState === 'sleep') {
              m.x = targetX;
              m.y = targetY;
              m.vx = 0;
              m.vy = 0;
              m.sleeping = true;
              m.facing = 1;
            } else {
              m.sleeping = false;
              const dx = targetX - m.x;
              const dir: 1 | -1 = dx >= 0 ? 1 : -1;
              m.facing = dir;
              m.vx = dir * 2.15;
            }
          } else if (activity === 'tet_festival' || (activity === 'tea' && (isSpringTetNight || isSpringMorning))) {
            // Spring (Tết) nights & Spring mornings: Villagers gather at the village tea table drinking warm tea!
            m.sleeping = false;
            m.rainActivity = activity === 'tet_festival' ? 'tet_festival' : 'tea';
            const villages = (this.world.structures ?? []).filter((s) => s.kind === 'village');
            let plazaX = m.homeX;
            if (villages.length > 0) {
              let bestD = Infinity;
              for (const v of villages) {
                const dv = Math.abs(v.x - m.x);
                if (dv < bestD) {
                  bestD = dv;
                  plazaX = v.x;
                }
              }
            }
            let teaSpotX: number | null = null;
            const scanCenter = Math.round(plazaX);
            for (let rx = 0; rx <= 18 && teaSpotX === null; rx++) {
              for (const sgn of rx === 0 ? [0] : [1, -1]) {
                const qx = scanCenter + rx * sgn;
                if (qx < 2 || qx >= this.world.width - 2) continue;
                for (let qy = Math.max(2, Math.floor(m.y) - 5); qy <= Math.min(WORLD_H - 2, Math.floor(m.y) + 5); qy++) {
                  if (this.getBlockAt(qx, qy) === BlockId.TABLE) {
                    teaSpotX = qx + (m.id % 2 === 0 ? -0.95 : 0.95);
                    break;
                  }
                }
              }
            }
            const goalX =
              activity === 'tea' && teaSpotX !== null
                ? teaSpotX
                : plazaX + ((m.id % 5) - 2) * 1.4;
            const dxGoal = goalX - m.x;
            if (Math.abs(dxGoal) > 1.25) {
              m.sitting = false;
              const dir: 1 | -1 = dxGoal >= 0 ? 1 : -1;
              m.vx = dir * 2.05;
              m.facing = dir;
            } else {
              m.vx = 0;
              if (activity === 'tea') {
                m.sitting = true;
                m.facing = teaSpotX !== null ? (teaSpotX >= m.x ? 1 : -1) : m.facing;
                m.teaCupTimer = ((m.teaCupTimer ?? 0) + dt) % 10;
                if (Math.random() < dt * 1.4) {
                  this.spawnParticles(m.x + m.facing * 0.28, m.y - 0.85, '#f5efe2', 1, 0.5);
                }
              } else {
                m.sitting = false;
                m.aiTimer -= dt;
                if (m.aiTimer <= 0) {
                  m.aiTimer = 1.8 + Math.random() * 2.0;
                  if (m.onGround && Math.random() < 0.55) {
                    m.vy = -4.1;
                    m.onGround = false;
                  }
                  if (Math.random() < 0.7) {
                    this.spawnParticles(
                      m.x + m.facing * 0.35,
                      m.y - 1.2,
                      Math.random() < 0.5 ? '#ffd166' : '#ff4d6d',
                      4,
                      2.2
                    );
                  }
                }
              }
              if ((m.chatCooldown ?? 0) <= 0 && !m.chatBubble) {
                if (isSpringMorning && !isSpringTetNight) {
                  const morningLines = [
                    'Buổi sáng mùa xuân làm tách trà ấm thật dễ chịu! 🍵',
                    'Trà sáng thơm quá, mời bác dùng chung nha! ☕',
                    'Sáng xuân mát lành, ngồi nhâm nhi trà ngắm hoa thích thật! 🌸',
                  ];
                  m.chatBubble = morningLines[Math.abs(m.id + this.day) % morningLines.length];
                  m.chatTimer = 3.6;
                  m.chatCooldown = 14 + Math.random() * 8;
                } else {
                  const tet = pickSpringTetVillagerContent(m.id + this.day + Math.floor(this.elapsed * 0.25));
                  m.chatBubble = tet.line;
                  m.chatTimer = 3.8;
                  m.chatCooldown = 12 + Math.random() * 8;
                  if (distToPlayer < 18) {
                    const spTet = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 18);
                    audio.mobVoice('villager', 'ambient', spTet.pan, Math.max(0.25, spTet.volume * 0.8));
                  }
                  const peer = this.mobs.find(
                    (o) =>
                      o.id !== m.id &&
                      o.kind === 'villager' &&
                      o.deadTimer <= 0 &&
                      Math.abs(o.x - m.x) <= 9 &&
                      !o.chatBubble
                  );
                  if (peer) {
                    peer.chatReplyText = tet.reply;
                    peer.chatReplyDelay = 1.4;
                    peer.chatCooldown = 12;
                  }
                }
              }
            }
          } else if (activity === 'tea' || activity === 'play_with_baby' || activity === 'seek_home') {
            m.sleeping = false;
            m.rainActivity = activity === 'seek_home' ? null : activity;
            if (activity === 'play_with_baby' && nearbyBaby) {
              m.sitting = false;
              const dxBaby = nearbyBaby.x - m.x;
              const safeGoalX = Math.abs(nearbyBaby.x - m.homeX) <= 14 ? nearbyBaby.x : m.homeX;
              const dxTarget = safeGoalX - m.x;
              if (Math.abs(dxTarget) > 1.7) {
                const dir: 1 | -1 = dxTarget >= 0 ? 1 : -1;
                m.vx = dir * 1.95;
                m.facing = dir;
              } else {
                m.vx = 0;
                m.facing = dxBaby >= 0 ? 1 : -1;
                m.aiTimer -= dt;
                if (m.aiTimer <= 0) {
                  m.aiTimer = 2.0 + Math.random() * 2.2;
                  if (m.onGround && Math.random() < 0.45) {
                    m.vy = -4.2;
                    m.onGround = false;
                  }
                  if ((m.chatCooldown ?? 0) <= 0 && !m.chatBubble) {
                    const playLines = [
                      'Bé ngoan ở trong nhà chơi nhé, ngoài trời mưa to lắm!',
                      'Nào hai bác cháu mình cùng chơi trốn tìm nha!',
                      'Trời mưa nghe tí tách thật vui, bé cười tươi lên nào!',
                    ];
                    m.chatBubble = playLines[(m.id + this.day) % playLines.length];
                    m.chatTimer = 3.2;
                    m.chatCooldown = 14 + Math.random() * 8;
                  }
                }
              }
            } else {
              // Sit indoors at home & drink hot tea when raining!
              const dxHome = m.homeX - m.x;
              if (Math.abs(dxHome) > 1.45) {
                m.sitting = false;
                const dir: 1 | -1 = dxHome >= 0 ? 1 : -1;
                m.vx = dir * 1.95;
                m.facing = dir;
              } else {
                m.vx = 0;
                m.sitting = activity === 'tea';
                if (activity === 'tea') {
                  m.teaCupTimer = ((m.teaCupTimer ?? 0) + dt) % 10;
                  if (Math.random() < dt * 1.2) {
                    this.spawnParticles(m.x + m.facing * 0.28, m.y - 0.85, '#f5efe2', 1, 0.45);
                  }
                  if ((m.chatCooldown ?? 0) <= 0 && !m.chatBubble && distToPlayer < 8) {
                    const dlg = pickVillagerDialogue({
                      audience: 'player',
                      profession: m.profession,
                      isNight: false,
                      weather: this.weather,
                      seedIndex: m.id + this.day + Math.floor(this.elapsed * 0.4),
                    });
                    m.chatBubble = dlg.text;
                    m.chatTimer = 3.4;
                    m.chatCooldown = 16 + Math.random() * 8;
                  }
                }
              }
            }
          } else {
            // Sunny / clear daytime: villagers work normally!
            m.sleeping = false;
            m.sitting = false;
            m.rainActivity = null;
            const workAnchor = m.workX ?? m.homeX;

            // Mutual greeting with Player
            if (distToPlayer < 3.4) {
              m.vx = 0;
              m.facing = this.player.x >= m.x ? 1 : -1;
              if ((m.chatCooldown ?? 0) <= 0 && !m.chatBubble) {
                const dlg = pickVillagerDialogue({
                  audience: 'player',
                  profession: m.profession,
                  isNight: false,
                  weather: this.weather,
                  seedIndex: m.id + this.day + Math.floor(this.elapsed * 0.5),
                });
                m.chatBubble = dlg.text;
                m.chatTimer = 3.4;
                m.chatCooldown = 14 + Math.random() * 8;
                const spP = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 16);
                audio.mobVoice('villager', 'ambient', spP.pan, Math.max(0.28, spP.volume * 0.9));
              }
            } else {
              // Villager-to-Villager social chatting when meeting another awake villager
              let peerChatting = false;
              if ((m.chatCooldown ?? 0) <= 0 && !m.chatBubble && !m.chatReplyText) {
                for (const other of this.mobs) {
                  if (
                    other.id === m.id ||
                    other.kind !== 'villager' ||
                    other.deadTimer > 0 ||
                    other.sleeping ||
                    (other.fleeTimer ?? 0) > 0 ||
                    (other.chatCooldown ?? 0) > 0 ||
                    other.chatBubble ||
                    other.chatReplyText
                  ) {
                    continue;
                  }
                  if (Math.abs(other.x - m.x) <= 3.4 && Math.abs(other.y - m.y) < 1.8) {
                    const dlg = pickVillagerDialogue({
                      audience: 'villager',
                      seedIndex: m.id + other.id + this.day + Math.floor(this.elapsed * 0.3),
                    });
                    m.vx = 0;
                    other.vx = 0;
                    m.facing = other.x >= m.x ? 1 : -1;
                    other.facing = m.x >= other.x ? 1 : -1;
                    m.chatBubble = dlg.text;
                    m.chatTimer = 3.2;
                    m.chatCooldown = 16 + Math.random() * 10;
                    other.chatReplyText = dlg.reply ?? 'Chào bác nhé!';
                    other.chatReplyDelay = 1.65;
                    other.chatCooldown = 16 + Math.random() * 10;
                    peerChatting = true;
                    if (distToPlayer < 18) {
                      const spV = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 18);
                      audio.mobVoice('villager', 'ambient', spV.pan, Math.max(0.22, spV.volume * 0.85));
                    }
                    break;
                  }
                }
              }
              if (!peerChatting && (m.chatBubble || m.chatReplyText)) {
                m.vx = 0;
              } else if (!peerChatting) {
                const station = this.findVillagerWorkstation(m);
                if (station) {
                  const dx = station.x + 0.5 - m.x;
                  if (Math.abs(dx) > 1.2) {
                    const dir: 1 | -1 = dx >= 0 ? 1 : -1;
                    m.facing = dir;
                    m.vx = dir * 1.7;
                  } else {
                    m.vx = 0;
                    m.facing = dx >= 0 ? 1 : -1;
                    m.aiTimer -= dt;
                    if (m.aiTimer <= 0) {
                      m.aiTimer = station.kind === 'repair' || station.kind === 'clear_grass' ? 1.8 : 3.0 + Math.random() * 2.4;
                      this.performVillagerJob(m, station);
                    }
                  }
                } else {
                  m.aiTimer -= dt;
                  if (m.aiTimer <= 0) {
                    m.aiTimer = 2 + Math.random() * 3.5;
                    if (Math.abs(m.x - workAnchor) > 6) {
                      m.aiDir = m.x > workAnchor ? -1 : 1;
                    } else {
                      const r = Math.random();
                      m.aiDir = r < 0.35 ? -1 : r < 0.7 ? 1 : 0;
                    }
                  }
                  m.vx = m.aiDir * 1.4;
                  if (m.aiDir !== 0) m.facing = m.aiDir;
                }
              }
            }
          }
        }

        // Open doors ahead and close them behind after walking into/out of a house
        const doorPlan = planVillagerDoorAction({
          x: m.x,
          y: m.y,
          vx: m.vx,
          facing: m.facing,
          sleeping: Boolean(m.sleeping),
          lastDoorX: m.lastDoorX,
          lastDoorY: m.lastDoorY,
          getBlock: (tx, ty) => (inBounds(tx, ty) ? this.getBlockAt(tx, ty) : BlockId.AIR),
          isDoorwayOccupied: (tx, ty) => {
            const cx = tx + 0.5;
            const cy = ty + 1;
            if (Math.abs(this.player.x - cx) < 0.85 && Math.abs(this.player.y - cy) < 1.5) return true;
            return this.mobs.some(
              (o) =>
                o.id !== m.id &&
                o.deadTimer <= 0 &&
                Math.abs(o.x - cx) < 0.8 &&
                Math.abs(o.y - cy) < 1.5
            );
          },
        });
        if (doorPlan.openTile) {
          const { x: dxTile, y: dyTile } = doorPlan.openTile;
          this.world.tiles[tileIndex(dxTile, dyTile)] = BlockId.DOOR_OPEN;
          if (Math.hypot(dxTile + 0.5 - this.player.x, dyTile + 0.5 - this.player.y) < 18) {
            audio.door(true);
          }
        }
        if (doorPlan.closeTile) {
          const { x: dxTile, y: dyTile } = doorPlan.closeTile;
          this.world.tiles[tileIndex(dxTile, dyTile)] = BlockId.DOOR_CLOSED;
          if (Math.hypot(dxTile + 0.5 - this.player.x, dyTile + 0.5 - this.player.y) < 18) {
            audio.door(false);
          }
        }
        m.lastDoorX = doorPlan.nextLastDoor?.x;
        m.lastDoorY = doorPlan.nextLastDoor?.y;
      } else if (m.kind === 'iron_golem') {
        // Iron Golems walk slowly on land while patrolling, then sprint fast to smash the nearest monster,
        // and sit down peacefully to relax with a poppy flower when no threat is nearby!
        m.angry = false;
        const targetHostile = pickGolemTarget(m, this.mobs, 28, 18);
        if (targetHostile) {
          m.sitting = false;
          m.sitCooldown = 4.0;
          const dxH = Math.abs(targetHostile.x - m.x);
          const dyH = Math.abs(targetHostile.y - m.y);
          const dir = targetHostile.x >= m.x ? 1 : -1;
          m.facing = dir;
          m.vx = dir * GOLEM_CHASE_SPEED;
          if (m.onGround && Math.random() < dt * 9) {
            this.spawnParticles(m.x - dir * 0.4, m.y - 0.1, '#d9d4c7', 1, 1.4);
          }
          const jumpVel = computeGolemJumpVelocity({
            golemY: m.y,
            targetY: targetHostile.y,
            onGround: m.onGround,
            inWater: Boolean(m.inWater),
            blockedX: (m.stuckTimer ?? 0) > 0.08 || (targetHostile.y < m.y - 0.5 && dxH < 6),
          });
          if (jumpVel !== null) {
            m.vy = jumpVel;
            m.onGround = false;
          }
          if (dxH < 2.3 && dyH < 2.7 && m.attackCooldown <= 0) {
            m.attackCooldown = 0.88;
            m.attackAnim = 0.52;
            const spG = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 22);
            audio.mobVoice('iron_golem', 'hurt', spG.pan, Math.max(0.3, spG.volume));
            this.damageMob(targetHostile, 13, dir, false, m.id);
            targetHostile.vy = -9.8;
            this.spawnParticles(targetHostile.x, targetHostile.y - 0.6, '#f0f4ff', 9, 5.4);
          }
        } else {
          const relax = stepIronGolemIdleRelax({
            hasTarget: false,
            sitting: Boolean(m.sitting),
            onGround: m.onGround,
            inWater: Boolean(m.inWater),
            sitCooldown: m.sitCooldown ?? 1.2,
            aiTimer: m.aiTimer,
            dt,
            roll: Math.random(),
          });
          m.sitting = relax.sitting;
          m.sitCooldown = relax.sitCooldown;
          m.aiTimer = relax.aiTimer;
          if (m.sitting) {
            m.vx = 0;
            m.aiDir = 0;
          } else {
            m.aiTimer -= dt;
            if (m.aiTimer <= 0) {
              m.aiTimer = 2.6 + Math.random() * 2.8;
              if (Math.abs(m.x - m.homeX) > 20) m.aiDir = m.x > m.homeX ? -1 : 1;
              else m.aiDir = Math.random() < 0.5 ? -1 : 1;
            }
            m.vx = m.aiDir * GOLEM_PATROL_SPEED;
            if (m.aiDir !== 0) m.facing = m.aiDir;
          }
        }
      } else if (m.targetMobId) {
        // Mob-vs-mob retaliation: chase and fight the mob that attacked us!
        const rival = resolveMobRetaliationTarget(m, this.mobs, 26);
        if (!rival) {
          m.targetMobId = null;
          m.retaliateTimer = 0;
        } else {
          const distR = Math.hypot(rival.x - m.x, rival.y - m.y);
          const dir = rival.x >= m.x ? 1 : -1;
          m.facing = dir;
          const speed =
            m.kind === 'spider'
              ? 4.1
              : m.kind === 'enderman'
                ? 4.3
                : m.kind === 'wolf'
                  ? 4.0
                  : m.kind === 'polar_bear'
                    ? 3.1
                    : m.kind === 'chicken'
                      ? 2.4
                      : 3.2;
          m.vx = dir * speed;
          if (distR < 1.8 && m.attackCooldown <= 0) {
            m.attackCooldown = m.kind === 'spider' || m.kind === 'wolf' ? 0.85 : 1.05;
            m.attackAnim = 0.42;
            const atkDmg =
              m.kind === 'polar_bear'
                ? 6
                : m.kind === 'enderman'
                  ? 5
                  : m.kind === 'wolf'
                    ? 4
                    : m.kind === 'zombie' || m.kind === 'spider'
                      ? 3
                      : 2;
            this.damageMob(rival, atkDmg, dir, false, m.id);
          }
        }
      } else if (!isAggressive) {
        // Love-mode adult animals (both tamed pets AND fed farm/wild animals!) seek a matching partner & produce a baby!
        let breedingHandled = false;
        if (!m.isBaby && (m.loveTimer ?? 0) > 0 && !m.sitting) {
          const partner = findBreedingPartner(m, this.mobs, 12);
          if (partner) {
            breedingHandled = true;
            const dxMate = partner.x - m.x;
            const distMate = Math.hypot(dxMate, partner.y - m.y);
            const dirMate: 1 | -1 = dxMate >= 0 ? 1 : -1;
            m.facing = dirMate;
            m.vx = dirMate * 2.9;
            if (distMate <= 1.85) {
              m.loveTimer = 0;
              partner.loveTimer = 0;
              m.breedCooldown = BREED_COOLDOWN_SEC;
              partner.breedCooldown = BREED_COOLDOWN_SEC;
              const baby = createBabyMobFromParents(m, partner, this.nextEntityId++);
              this.mobs.push(baby);
              this.spawnParticles(baby.x, baby.y - baby.h, '#ff4d79', 14, 4.4);
              this.spawnFloatingText(baby.x, baby.y - 1.2, '♥ Bé mới chào đời!', '#ff99c2');
              this.showToast(`Chúc mừng! Bé ${getMobDisplayName(m.kind)} vừa chào đời!`);
              const spBaby = computeSpatialAudio(baby.x - this.player.x, baby.y - this.player.y, 16);
              audio.mobVoice(m.kind, 'ambient', spBaby.pan, Math.max(0.45, spBaby.volume));
              this.emitSnapshot(true);
            }
          }
        }

        // Cute bamboo-gnawing Panda & fish-eating Polar Bear sit animations!
        let eatingSnackActive = false;
        if (!breedingHandled && (m.kind === 'panda' || m.kind === 'polar_bear')) {
          if ((m.eatingTimer ?? 0) > 0) {
            m.eatingTimer = Math.max(0, (m.eatingTimer ?? 0) - dt);
            m.sitting = true;
            m.vx = 0;
            m.aiDir = 0;
            eatingSnackActive = true;
            if (Math.random() < dt * 2.2) {
              this.spawnParticles(
                m.x + m.facing * 0.42,
                m.y - m.h * 0.6,
                m.kind === 'panda' ? '#7de855' : '#9ee6ff',
                1,
                1.2
              );
            }
            if ((m.eatingTimer ?? 0) <= 0) {
              m.eatingFood = null;
              m.sitting = false;
            }
          } else if (m.onGround && !m.inWater && (m.fleeTimer ?? 0) <= 0 && !m.isBaby && m.aiDir === 0 && Math.random() < dt * 0.14) {
            m.eatingTimer = 4.2 + Math.random() * 1.8;
            m.eatingFood = m.kind === 'panda' ? 'bamboo' : 'fish';
            m.sitting = true;
            m.vx = 0;
            eatingSnackActive = true;
          }
        }

        if (this.player.ridingMobId === m.id) {
          // Player is actively riding & steering this mount via updatePlayer
        } else if (breedingHandled || eatingSnackActive) {
          // movement handled cleanly above
        } else if (m.tamed) {
          // ONLY tamed dogs (wolves) protect the player against nearby hostile monsters!
          if (shouldTamedMobDefendPlayer(m.kind) && !m.sitting && !this.peaceful) {
            let closestHostile: MobEntity | null = null;
            let closestD = 14;
            for (const other of this.mobs) {
              if (!other.hostile || other.deadTimer > 0) continue;
              const d = Math.hypot(other.x - this.player.x, other.y - this.player.y);
              if (d < closestD) {
                closestD = d;
                closestHostile = other;
              }
            }
            if (closestHostile) {
              m.targetMobId = closestHostile.id;
              m.retaliateTimer = 10;
            }
          }
          // Cats love curling up & sleeping right beside their sleeping owner!
          const playerSleepingNear = m.kind === 'cat' && this.player.sleeping && Math.hypot(this.player.x - m.x, this.player.y - m.y) < 12;
          if (playerSleepingNear) {
            const dxBed = this.player.x + (m.id % 2 === 0 ? 0.85 : -0.85) - m.x;
            if (Math.abs(dxBed) > 0.65) {
              m.sleeping = false;
              m.facing = dxBed >= 0 ? 1 : -1;
              m.vx = m.facing * 2.2;
            } else {
              m.vx = 0;
              m.sleeping = true;
              m.sitting = true;
              m.facing = this.player.facing;
              if (Math.random() < dt * 0.45) {
                this.spawnParticles(m.x, m.y - 0.65, '#ff99c8', 1, 1.0);
              }
            }
          } else {
            if (m.kind === 'cat' && m.sleeping) m.sleeping = false;
            const follow = computeTamedFollowVx({
              mobX: m.x,
              playerX: this.player.x,
              sitting: m.sitting,
              speed: m.kind === 'wolf' ? 4.2 : 3.2,
            });
            if (follow.shouldTeleport && !m.sitting) {
              const targetTpX = this.player.x - this.player.facing * 2.0;
              const txCheck = Math.floor(targetTpX);
              const tyCheck = Math.floor(this.player.y - 0.5);
              if (!this.isTileSolidForCollision(txCheck, tyCheck)) {
                m.x = targetTpX;
                m.y = this.player.y;
                m.vx = 0;
                m.vy = 0;
              }
            } else {
              m.vx = follow.vx;
              if (follow.facing) m.facing = follow.facing;
            }
          }
        } else if (m.fleeTimer && m.fleeTimer > 0) {
          m.fleeTimer = Math.max(0, m.fleeTimer - dt);
          const beh = ANIMAL_BEHAVIOR_CONFIG[m.kind];
          const fleeSpeed = beh?.speed && beh.speed > 0 ? beh.speed : 3.8;
          m.vx = m.aiDir * fleeSpeed;
          if (m.aiDir !== 0) m.facing = m.aiDir;
        } else {
          // Passive animals wander gently; pack species drift loosely toward nearby packmates
          const beh = ANIMAL_BEHAVIOR_CONFIG[m.kind];
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 1.5 + Math.random() * 3.5;
            if (beh?.pack) {
              let nearestMate: MobEntity | null = null;
              let bestD = 18;
              for (const other of this.mobs) {
                if (other.id === m.id || other.kind !== m.kind || other.tamed || other.deadTimer > 0) continue;
                const d = Math.hypot(other.x - m.x, other.y - m.y);
                if (d < bestD) {
                  bestD = d;
                  nearestMate = other;
                }
              }
              if (nearestMate && bestD > 5.0) {
                m.aiDir = nearestMate.x >= m.x ? 1 : -1;
              } else {
                const r = Math.random();
                m.aiDir = r < 0.35 ? -1 : r < 0.7 ? 1 : 0;
              }
            } else {
              const r = Math.random();
              m.aiDir = r < 0.35 ? -1 : r < 0.7 ? 1 : 0;
            }
          }
          // Cozy cat co-sleeping beside sleeping villager or owner at night!
          let catCoSleeping = false;
          if (m.kind === 'cat') {
            let sleepPartner: { x: number; y: number; facing: 1 | -1 } | null = null;
            if (this.player.sleeping && Math.hypot(this.player.x - m.x, this.player.y - m.y) < 10) {
              sleepPartner = { x: this.player.x, y: this.player.y, facing: this.player.facing };
            } else {
              let bestD = 12;
              for (const other of this.mobs) {
                if (other.kind === 'villager' && other.sleeping && other.deadTimer <= 0) {
                  const d = Math.hypot(other.x - m.x, other.y - m.y);
                  if (d < bestD) {
                    bestD = d;
                    sleepPartner = { x: other.x, y: other.y, facing: other.facing };
                  }
                }
              }
            }
            if (sleepPartner) {
              const targetX = sleepPartner.x + (m.id % 2 === 0 ? 0.85 : -0.85);
              const dxS = targetX - m.x;
              if (Math.abs(dxS) > 0.7) {
                m.sleeping = false;
                m.aiDir = dxS >= 0 ? 1 : -1;
                m.facing = m.aiDir;
                m.vx = m.aiDir * 1.9;
              } else {
                m.vx = 0;
                m.aiDir = 0;
                m.sleeping = true;
                m.facing = sleepPartner.facing;
                if (Math.random() < dt * 0.45) {
                  this.spawnParticles(m.x, m.y - 0.65, '#ff99c8', 1, 1.0);
                }
              }
              catCoSleeping = true;
            } else {
              m.sleeping = false;
            }
          }
          if (!catCoSleeping) {
            const mCol = Math.max(0, Math.min(this.world.width - 1, Math.floor(m.x)));
            const mBiome = this.world.biomes[mCol] ?? 'plains';
            const mWeather =
              this.currentDimension === 'nether'
                ? 'clear'
                : resolveBiomeWeather(this.weather, mBiome, this.season, this.timeOfDay);

            // 1. Polar bear winter food stockpiling beside their den
            let bearStockpilingMove = false;
            if (m.kind === 'polar_bear' && this.season === 'winter') {
              if (m.denX === undefined) {
                m.denX = m.homeX;
                m.denY = Math.round(m.y);
              }
              if (m.foodStockpileCount === undefined) {
                m.foodStockpileCount = 2;
                if (!this.world.bearCaches) this.world.bearCaches = [];
                if (!this.world.bearCaches.some((c) => c.bearId === m.id || Math.abs(c.x - m.denX!) < 1.2)) {
                  this.world.bearCaches.push({
                    bearId: m.id,
                    x: m.denX,
                    y: m.denY ?? Math.round(m.y),
                    count: 2,
                    foodId: 'raw_fish',
                  });
                }
              }
              const stockpile = stepPolarBearWinterStockpile({
                season: this.season,
                x: m.x,
                denX: m.denX,
                currentCount: m.foodStockpileCount ?? 0,
                cooldownTimer: m.aiTimer,
                dt,
              });
              m.foodStockpileCount = stockpile.nextCount;
              m.aiTimer = stockpile.nextCooldown;
              if (stockpile.addedFood) {
                if (!this.world.bearCaches) this.world.bearCaches = [];
                const foodId = stockpile.nextCount % 2 === 0 ? 'raw_fish' : 'sweet_berries';
                const existing = this.world.bearCaches.find((c) => c.bearId === m.id || Math.abs(c.x - m.denX!) < 1.2);
                if (existing) {
                  existing.count = stockpile.nextCount;
                  existing.foodId = foodId;
                } else {
                  this.world.bearCaches.push({
                    bearId: m.id,
                    x: m.denX,
                    y: m.denY ?? Math.round(m.y),
                    count: stockpile.nextCount,
                    foodId,
                  });
                }
                this.spawnParticles(m.denX + 0.4, (m.denY ?? m.y) - 0.5, '#bae6fd', 7, 2.4);
              }
              if (stockpile.dir !== 0) {
                m.aiDir = stockpile.dir;
                m.facing = stockpile.dir;
                m.vx = stockpile.dir * 1.55;
                m.sleeping = false;
                m.sitting = false;
                bearStockpilingMove = true;
              }
            }

            // 2. Cute sleeping behavior for ALL friendly animals (at night or winter den)
            const animalShouldSleep =
              !bearStockpilingMove &&
              shouldAnimalSleep({
                kind: m.kind,
                isNight: !isDay,
                season: this.season,
                isAngry: m.angry,
                isFleeing: (m.fleeTimer ?? 0) > 0,
                inWater: m.inWater,
                eating: (m.eatingTimer ?? 0) > 0,
                hasTargetMob: Boolean(m.targetMobId),
                inLove: (m.loveTimer ?? 0) > 0,
                wakeTimer: m.wakeTimer,
                nearDenOrHome:
                  m.kind === 'polar_bear' &&
                  Math.abs(m.x - (m.denX ?? m.homeX)) <= 2.2 &&
                  (m.foodStockpileCount ?? 0) >= 6,
              });

            if (animalShouldSleep) {
              m.sleeping = true;
              m.sitting = true;
              m.rainActivity = null;
              m.vx = 0;
              m.aiDir = 0;
            } else if (!bearStockpilingMove) {
              m.sleeping = false;

              // 3. Land animals return to their habitat & shelter under cover/burrow when raining
              if (isAnimalRainShelterActive(mWeather, m.kind)) {
                const shelter = computeAnimalRainShelterTarget({
                  x: m.x,
                  y: m.y,
                  homeX: m.homeX,
                  width: this.world.width,
                  height: WORLD_H,
                  getBlock: (qx, qy) => (inBounds(qx, qy) ? this.getBlockAt(qx, qy) : BlockId.AIR),
                });
                if (shelter.shelteredNow) {
                  m.vx = 0;
                  m.aiDir = 0;
                  m.sitting = true;
                  m.rainActivity = 'shelter';
                } else if (shelter.dir !== 0) {
                  m.sitting = false;
                  m.rainActivity = null;
                  m.aiDir = shelter.dir;
                  m.facing = shelter.dir;
                  m.vx = shelter.dir * 1.95;
                } else {
                  m.sitting = true;
                  m.rainActivity = 'shelter';
                  m.vx = 0;
                }
              } else {
                m.sitting = false;
                m.rainActivity = null;
                // Tether wild untamed animals to their home range & native biome (and keep frogs & sheep out of villages!)
                const homeDir = getAnimalHomeReturnDir({
                  x: m.x,
                  homeX: m.homeX,
                  currentBiome: this.world.biomes[mCol],
                  homeBiome: this.world.biomes[Math.max(0, Math.min(this.world.width - 1, Math.floor(m.homeX)))],
                  maxRange: m.kind === 'sheep' ? 18 : 12,
                });
                const sheepAvoidHouseDir =
                  m.kind === 'sheep'
                    ? computeSheepHouseAvoidDir({
                        x: m.x,
                        y: m.y,
                        scanRadius: 11,
                        getWall: (qx, qy) => (inBounds(qx, qy) ? (this.world.walls[tileIndex(qx, qy)] as WallId) : WallId.NONE),
                      })
                    : 0;
                let desiredHomeDir: -1 | 0 | 1 = m.aiDir;
                if (m.kind === 'squirrel') {
                  // Squirrels live near their home tree, search for pinecones, bring them back, and munch them!
                  const homeTreeX = m.nestX ?? m.homeX;
                  if ((m.eatTimer ?? 0) > 0) {
                    m.eatTimer = Math.max(0, (m.eatTimer ?? 0) - dt);
                    desiredHomeDir = 0;
                    m.vx = 0;
                    if (Math.random() < dt * 4) {
                      this.spawnParticles(m.x + m.facing * 0.22, m.y - 0.35, '#8c5a2b', 1, 1.2);
                    }
                    if ((m.eatTimer ?? 0) <= 0) m.carryingPinecone = false;
                  } else if (m.carryingPinecone) {
                    const dxTree = homeTreeX - m.x;
                    if (Math.abs(dxTree) > 1.1) {
                      desiredHomeDir = dxTree >= 0 ? 1 : -1;
                    } else {
                      desiredHomeDir = 0;
                      m.eatTimer = 3.2;
                    }
                  } else {
                    // Search for a dropped pinecone item nearby first
                    let bestDropX: number | null = null;
                    let bestDropDist = 11;
                    for (let di = 0; di < this.drops.length; di++) {
                      const d = this.drops[di];
                      if (d.item.id === 'pinecone') {
                        const dd = Math.hypot(d.x - m.x, d.y - m.y);
                        if (dd < bestDropDist) {
                          bestDropDist = dd;
                          bestDropX = d.x;
                        }
                      }
                    }
                    if (bestDropX !== null) {
                      if (bestDropDist < 1.0) {
                        const pickIdx = this.drops.findIndex((d) => d.item.id === 'pinecone' && Math.hypot(d.x - m.x, d.y - m.y) < 1.1);
                        if (pickIdx >= 0) {
                          const drop = this.drops[pickIdx];
                          if (drop.item.count > 1) drop.item.count--;
                          else this.drops.splice(pickIdx, 1);
                        }
                        m.carryingPinecone = true;
                        desiredHomeDir = homeTreeX >= m.x ? 1 : -1;
                      } else {
                        desiredHomeDir = bestDropX >= m.x ? 1 : -1;
                      }
                    } else if (Math.abs(m.x - homeTreeX) > 7.5) {
                      desiredHomeDir = homeTreeX >= m.x ? 1 : -1;
                    } else {
                      // Occasionally forage a pinecone beneath spruce leaves
                      const footB = this.getBlockAt(Math.floor(m.x), Math.floor(m.y));
                      if (footB === BlockId.GRASS || footB === BlockId.PODZOL || footB === BlockId.SNOW_GRASS) {
                        if (Math.random() < dt * 0.14) {
                          m.carryingPinecone = true;
                          this.spawnParticles(m.x, m.y - 0.1, '#8c5a2b', 3, 1.8);
                        }
                      }
                    }
                  }
                } else if (sheepAvoidHouseDir !== 0) {
                  desiredHomeDir = sheepAvoidHouseDir;
                } else if (homeDir !== 0) {
                  desiredHomeDir = homeDir;
                } else if (m.kind === 'frog' && Math.abs(m.x - this.world.villageX) < 18) {
                  desiredHomeDir = m.x >= this.world.villageX ? 1 : -1;
                } else if (m.kind === 'sheep' && Math.abs(m.x - this.world.villageX) < 20) {
                  desiredHomeDir = m.x >= this.world.villageX ? 1 : -1;
                }
                const smDir = applySmoothedAnimalDir({
                  currentDir: m.aiDir,
                  desiredDir: desiredHomeDir,
                  turnCooldown: m.turnCooldown ?? 0,
                });
                m.aiDir = smDir.nextDir;
                m.turnCooldown = smDir.nextCooldown;
                m.vx =
                  m.aiDir *
                  (m.kind === 'squirrel'
                    ? 2.2
                    : m.kind === 'chicken' || m.kind === 'rabbit' || m.kind === 'frog'
                      ? 1.7
                      : 1.3);
                if (m.aiDir !== 0) m.facing = m.aiDir;
              }
            }
          }
        }
      } else if (isTameableAnimal(m.kind) && m.angry) {
        const cTarget = this.resolveMonsterCombatTarget(m, distToPlayer, true);
        if (cTarget.targetDist > 28) {
          m.angry = false;
          m.vx = 0;
        } else {
          const beh = ANIMAL_BEHAVIOR_CONFIG[m.kind];
          const dir = cTarget.targetX >= m.x ? 1 : -1;
          m.facing = dir;
          const speed = beh?.speed ?? 3.4;
          const reach =
            m.kind === 'polar_bear' || m.kind === 'horse' || m.kind === 'camel' || m.kind === 'llama'
              ? 1.75
              : 1.45;
          m.vx = dir * speed;
          if (m.onGround && (m.kind === 'wolf' || m.kind === 'fox' || m.kind === 'goat') && cTarget.targetDist > 2.2 && cTarget.targetDist < 5.5 && Math.random() < dt * 1.4) {
            m.vy = -7.6;
          }
          if (cTarget.targetDist < reach && m.attackCooldown <= 0) {
            m.attackCooldown = 1.05;
            m.attackAnim = 0.4;
            const aName = getMobDisplayName(m.kind);
            if (cTarget.targetKind === 'bot') {
              this.damageAiBot(beh?.damage ?? 2, dir, aName, m.id);
            } else {
              this.damagePlayer(
                beh?.damage ?? 2,
                dir,
                `Bạn bị ${aName} hạ gục!`,
                false,
                m.id
              );
            }
          }
        }
      } else if (
        m.kind === 'zombie' ||
        m.kind === 'enderman' ||
        m.kind === 'wither_skeleton' ||
        m.kind === 'piglin' ||
        m.kind === 'zombified_piglin' ||
        m.kind === 'hoglin'
      ) {
        const cTarget = this.resolveMonsterCombatTarget(m, distToPlayer, canSeePlayer);
        const endermanPeacefulToLying =
          m.kind === 'enderman' &&
          cTarget.targetKind === 'player' &&
          !shouldEndermanAttackPlayer({
            playerCrawling: Boolean(this.player.crawling),
            playerSleeping: Boolean(this.player.sleeping),
          });
        // ALL Nether mobs (piglin, zombified_piglin, hoglin, wither_skeleton) ALWAYS attack player AND AI Bot!
        if (!cTarget.canSee || endermanPeacefulToLying) {
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 1.6 + Math.random() * 2.6;
            const r = Math.random();
            m.aiDir = r < 0.35 ? -1 : r < 0.7 ? 1 : 0;
          }
          m.vx = m.aiDir * (m.kind === 'zombie' ? 0.85 : 1.35);
          if (m.aiDir !== 0) m.facing = m.aiDir;
        } else {
          const dir = cTarget.targetX >= m.x ? 1 : -1;
          m.facing = dir;
          const speed =
            m.kind === 'enderman'
              ? 4.2
              : m.kind === 'hoglin'
                ? 3.3
                : m.kind === 'zombified_piglin'
                  ? 3.2
                  : m.kind === 'piglin'
                    ? 3.1
                    : m.kind === 'wither_skeleton'
                      ? 2.9
                      : 1.45;
          m.vx = dir * speed;
          if (cTarget.targetDist < 1.5 && m.attackCooldown <= 0) {
            m.attackCooldown = 1.1;
            m.attackAnim = 0.42;
            const dmg =
              m.kind === 'enderman'
                ? 2
                : m.kind === 'hoglin' || m.kind === 'zombified_piglin'
                  ? 5
                  : m.kind === 'wither_skeleton' || m.kind === 'piglin'
                    ? 4
                    : 3;
            const label = getMobDisplayName(m.kind);
            if (cTarget.targetKind === 'bot') {
              this.damageAiBot(dmg, dir, label, m.id);
              if (m.kind === 'hoglin' && this.aiBot) this.aiBot.vy = -5.2;
            } else {
              this.damagePlayer(dmg, dir, `Bạn bị ${label} hạ gục!`, false, m.id);
              if (m.kind === 'hoglin' && this.mode === 'survival') {
                this.player.vy = -5.8;
              }
              if (m.kind === 'wither_skeleton' && this.mode === 'survival') {
                this.player.witherTimer = WITHER_DURATION_SEC;
                this.spawnParticles(this.player.x, this.player.y - 1.1, '#261c2b', 9, 3.0);
                this.showToast('Bạn bị hiệu ứng Héo mòn (Wither) từ Wither Skeleton!');
              }
            }
          }
        }
      } else if (m.kind === 'magma_cube') {
        const cTarget = this.resolveMonsterCombatTarget(m, distToPlayer, canSeePlayer);
        if (!cTarget.canSee) {
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 1.2 + Math.random() * 1.8;
            const r = Math.random();
            m.aiDir = r < 0.35 ? -1 : r < 0.7 ? 1 : 0;
            if (m.onGround && m.aiDir !== 0) {
              m.vy = -6.4;
              m.onGround = false;
            }
          }
          m.vx = m.aiDir * 1.6;
          if (m.aiDir !== 0) m.facing = m.aiDir;
        } else {
          const dir = cTarget.targetX >= m.x ? 1 : -1;
          m.facing = dir;
          m.vx = dir * 2.6;
          if (m.onGround) {
            m.vy = -7.6;
            m.onGround = false;
            m.squashX = 1.22;
            m.squashY = 0.78;
          }
          if (cTarget.targetDist < 1.35 && m.attackCooldown <= 0) {
            m.attackCooldown = 0.95;
            m.attackAnim = 0.38;
            if (cTarget.targetKind === 'bot') {
              this.damageAiBot(4, dir, 'Khối Magma', m.id);
            } else {
              this.damagePlayer(4, dir, 'Bạn bị Khối Magma thiêu đốt!', false, m.id);
            }
          }
        }
      } else if (m.kind === 'strider') {
        const cTarget = this.resolveMonsterCombatTarget(m, distToPlayer, canSeePlayer);
        if (!cTarget.canSee) {
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 1.8 + Math.random() * 2.6;
            const r = Math.random();
            m.aiDir = r < 0.38 ? -1 : r < 0.76 ? 1 : 0;
          }
          m.vx = m.aiDir * 1.85;
          if (m.aiDir !== 0) m.facing = m.aiDir;
        } else {
          const dir = cTarget.targetX >= m.x ? 1 : -1;
          m.facing = dir;
          m.vx = dir * 2.5;
          if (cTarget.targetDist < 1.35 && m.attackCooldown <= 0) {
            m.attackCooldown = 1.1;
            m.attackAnim = 0.38;
            if (cTarget.targetKind === 'bot') {
              this.damageAiBot(3, dir, 'Strider', m.id);
            } else {
              this.damagePlayer(3, dir, 'Bạn bị Strider húc gục!', false, m.id);
            }
          }
        }
        const feetLava = this.getBlockAt(Math.floor(m.x), Math.floor(m.y - 0.1));
        const belowLava = this.getBlockAt(Math.floor(m.x), Math.floor(m.y + 0.1));
        if (feetLava === BlockId.LAVA) {
          m.vy = -2.2;
          m.onGround = true;
        } else if (belowLava === BlockId.LAVA && m.vy > 0) {
          m.vy = 0;
          m.onGround = true;
        }
      } else if (m.kind === 'spider') {
        const cTarget = this.resolveMonsterCombatTarget(m, distToPlayer, canSeePlayer);
        if (!cTarget.canSee) {
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 1.4 + Math.random() * 2.4;
            const r = Math.random();
            m.aiDir = r < 0.35 ? -1 : r < 0.7 ? 1 : 0;
          }
          m.vx = m.aiDir * 1.45;
          if (m.aiDir !== 0) m.facing = m.aiDir;
        } else {
          const dir = cTarget.targetX >= m.x ? 1 : -1;
          m.facing = dir;
          m.vx = dir * 3.9;
          if (m.onGround && cTarget.targetDist > 1.8 && cTarget.targetDist <= MONSTER_VISION_RANGE && Math.random() < dt * 1.8) {
            m.vy = -8.2;
            m.vx = dir * 7.2;
            m.attackAnim = 0.4;
          }
          if (cTarget.targetDist < 1.4 && m.attackCooldown <= 0) {
            m.attackCooldown = 0.95;
            m.attackAnim = 0.4;
            if (cTarget.targetKind === 'bot') {
              this.damageAiBot(2, dir, 'Nhện', m.id);
            } else {
              this.damagePlayer(2, dir, 'Bạn bị Nhện cắn gục!', false, m.id);
            }
          }
        }
      } else if (m.kind === 'skeleton') {
        const cTarget = this.resolveMonsterCombatTarget(m, distToPlayer, canSeePlayer);
        if (!cTarget.canSee) {
          m.telegraphTimer = 0;
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 1.8 + Math.random() * 2.5;
            const r = Math.random();
            m.aiDir = r < 0.35 ? -1 : r < 0.7 ? 1 : 0;
          }
          m.vx = m.aiDir * 1.25;
          if (m.aiDir !== 0) m.facing = m.aiDir;
        } else {
          const dir = cTarget.targetX >= m.x ? 1 : -1;
          m.facing = dir;
          m.vx = cTarget.targetDist < 2.4 ? -dir * 1.9 : cTarget.targetDist > 3.6 ? dir * 1.65 : 0;
          if (m.attackCooldown <= 0) {
            if (m.telegraphTimer <= 0) {
              m.telegraphTimer = 0.65;
            } else {
              m.telegraphTimer -= dt;
              if (m.telegraphTimer <= 0) {
                m.attackCooldown = 2.4;
                m.attackAnim = 0.35;
                const dx = cTarget.targetX - m.x;
                const dy = cTarget.targetY - 1.0 - (m.y - 1.1);
                const len = Math.hypot(dx, dy) || 1;
                this.projectiles.push({
                  id: this.nextEntityId++,
                  x: m.x,
                  y: m.y - 1.1,
                  vx: (dx / len) * 12,
                  vy: (dy / len) * 12 - 1.2,
                  fromPlayer: false,
                  damage: 3,
                  life: 3.0,
                  angle: Math.atan2(dy, dx),
                  ownerMobId: m.id,
                });
                const spBow = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 20);
                audio.bowShoot(spBow.pan, Math.max(0.25, spBow.volume));
              }
            }
          }
        }
      } else if (m.kind === 'witch') {
        const cTarget = this.resolveMonsterCombatTarget(m, distToPlayer, canSeePlayer);
        m.drinkHealCooldown = Math.max(0, (m.drinkHealCooldown ?? 0) - dt);
        if ((m.drinkingHealTimer ?? 0) > 0) {
          m.drinkingHealTimer = (m.drinkingHealTimer ?? 0) - dt;
          m.vx = 0;
          if (Math.random() < dt * 10) {
            this.spawnParticles(m.x + (Math.random() - 0.5) * 0.4, m.y - 1.25, '#f472b6', 1, 1.8);
          }
          if ((m.drinkingHealTimer ?? 0) <= 0) {
            m.hp = Math.min(m.maxHp, m.hp + 7);
            m.drinkHealCooldown = 10;
            this.spawnParticles(m.x, m.y - 1.1, '#ec4899', 9, 3.0);
            this.spawnFloatingText(m.x, m.y - 1.9, '+7 HP', '#f472b6');
          }
        } else if (!isAggressive || !cTarget.canSee) {
          m.aiTimer -= dt;
          if (m.homeX !== undefined && Math.abs(m.x - m.homeX) > 2.2) {
            m.aiDir = m.x > m.homeX ? -1 : 1;
            m.aiTimer = 1.2;
          } else if (m.aiTimer <= 0) {
            m.aiTimer = 1.8 + Math.random() * 2.4;
            const r = Math.random();
            m.aiDir = r < 0.32 ? -1 : r < 0.64 ? 1 : 0;
          }
          m.vx = m.aiDir * 1.15;
          if (m.aiDir !== 0) m.facing = m.aiDir;
        } else {
          if (m.hp < m.maxHp * 0.65 && (m.drinkHealCooldown ?? 0) <= 0) {
            m.drinkingHealTimer = 1.2;
            m.vx = 0;
            this.spawnParticles(m.x, m.y - 1.3, '#f9a8d4', 6, 2.2);
          } else {
            const dir = cTarget.targetX >= m.x ? 1 : -1;
            m.facing = dir;
            m.vx = cTarget.targetDist < 2.6 ? -dir * 1.9 : dir * 1.6;
            if (m.attackCooldown <= 0) {
              m.attackCooldown = 2.4;
              m.attackAnim = 0.4;
              const dx = cTarget.targetX - m.x;
              const dy = cTarget.targetY - 1.0 - (m.y - 1.1);
              const len = Math.hypot(dx, dy) || 1;
              this.projectiles.push({
                id: this.nextEntityId++,
                x: m.x,
                y: m.y - 1.1,
                vx: (dx / len) * 9.5,
                vy: (dy / len) * 9.5 - 2.1,
                fromPlayer: false,
                damage: 2,
                life: 3.0,
                angle: Math.atan2(dy, dx),
                kind: 'witch_poison',
                ownerMobId: m.id,
              });
            }
          }
        }
      } else if (isIllagerMob(m.kind)) {
        const territoryR = m.territoryRadius ?? 20;
        const target = pickIllagerTarget(
          m,
          this.mobs,
          {
            x: this.player.x,
            y: this.player.y,
            canTarget:
              allowHostileCombat &&
              !this.peaceful &&
              this.mode === 'survival' &&
              (!m.isMansionMob || Boolean(m.angry)),
          },
          territoryR
        );
        if (!target) {
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 1.6 + Math.random() * 2.2;
            const dxHome = m.homeX - m.x;
            if (Math.abs(dxHome) > territoryR * 0.55) {
              m.aiDir = dxHome >= 0 ? 1 : -1;
            } else {
              const r = Math.random();
              m.aiDir = r < 0.35 ? -1 : r < 0.7 ? 1 : 0;
            }
          }
          m.vx = m.aiDir * 1.45;
          if (m.aiDir !== 0) m.facing = m.aiDir;
        } else {
          const botRef =
            target.kind === 'player'
              ? this.resolveMonsterCombatTarget(m, distToPlayer, true)
              : null;
          const targetIsBot = target.kind === 'player' && botRef?.targetKind === 'bot';
          const tx =
            target.kind === 'mob'
              ? target.mob.x
              : targetIsBot && this.aiBot
                ? this.aiBot.x
                : this.player.x;
          const ty =
            target.kind === 'mob'
              ? target.mob.y - target.mob.h * 0.5
              : targetIsBot && this.aiBot
                ? this.aiBot.y - 0.9
                : this.player.y - 0.9;
          const dir: 1 | -1 = tx >= m.x ? 1 : -1;
          m.facing = dir;
          const distT = Math.hypot(tx - m.x, ty - (m.y - 1.0));
          const hasClearSight = hasClearProjectileLineOfSight(
            m.x,
            m.y - 1.1,
            tx,
            ty,
            (bx, by) => this.getBlockAt(bx, by)
          );
          if (m.kind === 'vindicator') {
            m.vx = dir * 3.55;
            if (hasClearSight && distT < 1.65 && m.attackCooldown <= 0) {
              m.attackCooldown = 0.95;
              m.attackAnim = 0.42;
              if (target.kind === 'mob') {
                this.damageMob(target.mob, 4, dir, false, m.id);
              } else if (targetIsBot) {
                this.damageAiBot(4, dir, 'Vindicator', m.id);
              } else {
                this.damagePlayer(4, dir, 'Bạn bị Vindicator tấn công!', false, m.id);
              }
            }
          } else if (m.kind === 'pillager') {
            m.vx = distT < 4.5 && hasClearSight ? -dir * 1.8 : distT > 8.0 || !hasClearSight ? dir * 2.1 : 0;
            if (hasClearSight && m.attackCooldown <= 0) {
              m.attackCooldown = 2.0;
              m.attackAnim = 0.35;
              const dx = tx - m.x;
              const dy = ty - (m.y - 1.1);
              const len = Math.hypot(dx, dy) || 1;
              this.projectiles.push({
                id: this.nextEntityId++,
                x: m.x + dir * 0.4,
                y: m.y - 1.1,
                vx: (dx / len) * 13,
                vy: (dy / len) * 13 - 1.0,
                fromPlayer: false,
                sourceTeam: 'illager',
                damage: 3,
                life: 3.0,
                angle: Math.atan2(dy, dx),
                ownerMobId: m.id,
              });
              const spP = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 22);
              if (spP.volume > 0.08) audio.bowShoot(spP.pan, Math.max(0.22, spP.volume));
            }
          } else {
            // Evoker casts glowing emerald/amethyst magic orbs only when line-of-sight is clear (never through houses!)
            m.vx = distT < 4.2 && hasClearSight ? -dir * 1.6 : distT > 8.5 || !hasClearSight ? dir * 1.75 : 0;
            if (hasClearSight && m.attackCooldown <= 0) {
              m.attackCooldown = 2.3;
              m.attackAnim = 0.52;
              const dx = tx - m.x;
              const dy = ty - (m.y - 1.2);
              const len = Math.hypot(dx, dy) || 1;
              this.projectiles.push({
                id: this.nextEntityId++,
                x: m.x + dir * 0.45,
                y: m.y - 1.2,
                vx: (dx / len) * 10.5,
                vy: (dy / len) * 10.5,
                fromPlayer: false,
                sourceTeam: 'illager',
                damage: 4,
                life: 3.0,
                angle: Math.atan2(dy, dx),
                kind: 'evoker_orb',
                ownerMobId: m.id,
              });
              this.spawnParticles(m.x, m.y - 1.4, '#34d399', 8, 2.6);
            }
          }
        }
      } else if (m.kind === 'blaze') {
        const cTarget = this.resolveMonsterCombatTarget(m, distToPlayer, canSeePlayer);
        if (!cTarget.canSee) {
          m.blazeBurstCount = 0;
          m.blazeBurstTimer = 0;
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 1.8 + Math.random() * 2.4;
            const r = Math.random();
            m.aiDir = r < 0.38 ? -1 : r < 0.76 ? 1 : 0;
          }
          m.vx = m.aiDir * 1.5;
          if (m.aiDir !== 0) m.facing = m.aiDir;
        } else {
          const dir = cTarget.targetX >= m.x ? 1 : -1;
          m.facing = dir;
          m.vx = cTarget.targetDist < 2.5 ? -dir * 2.0 : cTarget.targetDist > 4.0 ? dir * 2.3 : 0;
          if ((m.blazeBurstCount ?? 0) > 0) {
            m.blazeBurstTimer = (m.blazeBurstTimer ?? 0) - dt;
            if ((m.blazeBurstTimer ?? 0) <= 0) {
              m.blazeBurstCount = (m.blazeBurstCount ?? 1) - 1;
              m.blazeBurstTimer = 0.24;
              m.attackAnim = 0.35;
              const dx = cTarget.targetX - m.x;
              const dy = cTarget.targetY - 1.0 - (m.y - 1.1);
              const len = Math.hypot(dx, dy) || 1;
              this.projectiles.push({
                id: this.nextEntityId++,
                x: m.x + dir * 0.45,
                y: m.y - 1.1,
                vx: (dx / len) * 11,
                vy: (dy / len) * 11,
                fromPlayer: false,
                damage: 3,
                life: 2.8,
                angle: Math.atan2(dy, dx),
                kind: 'blaze_fireball',
                ownerMobId: m.id,
              });
              this.spawnParticles(m.x + dir * 0.45, m.y - 1.1, '#ff9f1c', 5, 2.8);
              const spBlz = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 20);
              audio.bowShoot(spBlz.pan, Math.max(0.28, spBlz.volume));
            }
          } else if (m.attackCooldown <= 0) {
            m.blazeBurstCount = 3;
            m.blazeBurstTimer = 0.1;
            m.attackCooldown = 2.8;
          }
        }
      } else if (m.kind === 'ghast') {
        const cTarget = this.resolveMonsterCombatTarget(m, distToPlayer, canSeePlayer);
        if (!cTarget.canSee) {
          m.telegraphTimer = 0;
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 2.2 + Math.random() * 2.8;
            const r = Math.random();
            m.aiDir = r < 0.4 ? -1 : r < 0.8 ? 1 : 0;
          }
          m.vx = m.aiDir * 1.4;
          if (m.aiDir !== 0) m.facing = m.aiDir;
        } else {
          const dir = cTarget.targetX >= m.x ? 1 : -1;
          m.facing = dir;
          m.vx = cTarget.targetDist < 2.8 ? -dir * 1.6 : 0;
          if (m.attackCooldown <= 0) {
            if (m.telegraphTimer <= 0) {
              m.telegraphTimer = 0.55;
            } else {
              m.telegraphTimer -= dt;
              if (m.telegraphTimer <= 0) {
                m.attackCooldown = 3.0;
                m.attackAnim = 0.45;
                const dx = cTarget.targetX - m.x;
                const dy = cTarget.targetY - 0.9 - (m.y - 0.8);
                const len = Math.hypot(dx, dy) || 1;
                this.projectiles.push({
                  id: this.nextEntityId++,
                  x: m.x + dir * 0.7,
                  y: m.y - 0.8,
                  vx: (dx / len) * 9.5,
                  vy: (dy / len) * 9.5,
                  fromPlayer: false,
                  damage: 5,
                  life: 3.6,
                  angle: Math.atan2(dy, dx),
                  kind: 'ghast_fireball',
                  ownerMobId: m.id,
                });
                this.spawnParticles(m.x + dir * 0.7, m.y - 0.8, '#ff7b00', 8, 3.4);
                const spGh = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 24);
                audio.explosion(spGh.pan, Math.max(0.2, spGh.volume * 0.45));
              }
            }
          }
        }
      } else if (m.kind === 'creeper') {
        if (m.flintIgnited) {
          const fuse = stepCreeperFuse({
            distToPlayer,
            telegraphTimer: m.telegraphTimer,
            dt,
            fuseSec: FLINT_EXPLODE_FUSE_SEC,
            flintIgnited: true,
          });
          m.telegraphTimer = fuse.nextTimer;
          if (Math.random() < dt * 14) {
            this.spawnParticles(m.x, m.y - m.h * 0.7, '#ffad33', 1, 1.8);
          }
          if (fuse.shouldExplode) {
            this.explode(m.x, m.y - 0.7, 3.4);
            this.mobs.splice(i, 1);
            continue;
          }
          m.vx = 0;
        } else if (!canSeePlayer) {
          m.telegraphTimer = 0;
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 1.8 + Math.random() * 2.5;
            const r = Math.random();
            m.aiDir = r < 0.35 ? -1 : r < 0.7 ? 1 : 0;
          }
          m.vx = m.aiDir * 1.2;
          if (m.aiDir !== 0) m.facing = m.aiDir;
        } else {
          const cTarget = this.resolveMonsterCombatTarget(m, distToPlayer, true);
          const dir = cTarget.targetX >= m.x ? 1 : -1;
          m.facing = dir;
          const creeperBlocked = isCreeperBlockedByBlock({
            creeperX: m.x,
            creeperY: m.y,
            playerX: cTarget.targetX,
            playerY: cTarget.targetY,
            isSolidAt: (qx, qy) => this.isTileSolidForCollision(qx, qy),
          });
          const fuse = stepCreeperFuse({
            distToPlayer: cTarget.targetDist,
            telegraphTimer: m.telegraphTimer,
            dt,
            blockedByTile: creeperBlocked,
          });
          m.telegraphTimer = fuse.nextTimer;
          if (fuse.shouldHiss) {
            const spCr = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 18);
            audio.creeperHiss(spCr.pan, Math.max(0.35, spCr.volume));
          }
          if (fuse.shouldExplode) {
            this.explode(m.x, m.y - 0.7, 3.2);
            this.mobs.splice(i, 1);
            continue;
          }
          m.vx = fuse.fusing ? 0 : dir * 2.3;
        }
      }

      // Underwater swimming slowdown, buoyancy, bubbles & drowning for ALL mobs like Minecraft!
      const wasMobInWater = Boolean(m.inWater);
      const feetBlock = this.getBlockAt(Math.floor(m.x), Math.floor(m.y - 0.25));
      const headBlock = this.getBlockAt(Math.floor(m.x), Math.floor(m.y - m.h * 0.78));
      const mobInWater = feetBlock === BlockId.WATER || headBlock === BlockId.WATER;
      const mobHeadInWater = headBlock === BlockId.WATER;
      m.inWater = mobInWater;
      m.headInWater = mobHeadInWater;

      // Endermen CANNOT touch water — touching water deals periodic damage and makes them leap away!
      if (isEndermanDamagedByWater(m.kind, mobInWater)) {
        const wt = (this.endermanWaterTimers.get(m.id) ?? 0) + dt;
        if (wt >= ENDERMAN_WATER_TICK_SEC) {
          this.endermanWaterTimers.set(m.id, 0);
          this.damageMob(m, ENDERMAN_WATER_DAMAGE, -m.facing, false);
          this.spawnParticles(m.x, m.y - m.h * 0.5, '#c084fc', 8, 3.6);
          if (m.onGround || mobInWater) {
            m.vy = -8.4;
          }
          if (m.deadTimer > 0) continue;
        } else {
          this.endermanWaterTimers.set(m.id, wt);
        }
      } else if (m.kind === 'enderman') {
        this.endermanWaterTimers.delete(m.id);
      }

      if (mobInWater) {
        m.vx *= isAquaticSpecies(m.kind) ? 1.0 : WATER_SPEED_MULT;
        m.swimCycle = (m.swimCycle ?? 0) + dt * (Math.abs(m.vx) > 0.12 ? 7.0 : 3.2);
        if (!wasMobInWater) {
          this.spawnParticles(m.x, m.y - 0.3, '#9ce0ff', 5, 2.8);
        } else if (Math.random() < dt * (Math.abs(m.vx) > 0.12 ? 5.5 : 2.2)) {
          this.spawnParticles(m.x + (Math.random() - 0.5) * 0.5, m.y - m.h * 0.65, '#d8f4ff', 1, 1.0);
        }
      }

      // Minecraft-style oxygen drain & drowning damage (Aquatic fish/axolotl/turtles & Iron Golems NEVER drown!)
      if (canMobDrown(m.kind)) {
        const maxMobOx = m.maxOxygen ?? MAX_OXYGEN;
        const mobOxRes = stepOxygenState({
          oxygen: m.oxygen ?? maxMobOx,
          maxOxygen: maxMobOx,
          headInWater: mobHeadInWater,
          drownTimer: m.drownTimer ?? 0,
          dt,
        });
        m.maxOxygen = maxMobOx;
        m.oxygen = mobOxRes.nextOxygen;
        m.drownTimer = mobOxRes.nextDrownTimer;
        if (mobOxRes.shouldDrownDamage && m.deadTimer <= 0) {
          m.hp -= DROWN_DAMAGE;
          m.hitFlash = 0.16;
          m.squashX = 1.15;
          m.squashY = 0.85;
          this.spawnFloatingText(m.x, m.y - m.h - 0.2, `-${DROWN_DAMAGE}`, '#6bd8ff');
          this.spawnParticles(m.x, m.y - m.h * 0.75, '#a8ecff', 7, 2.8);
          if (Math.hypot(m.x - this.player.x, m.y - this.player.y) < 18) {
            const spD = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 18);
            audio.mobVoice(m.kind, m.hp <= 0 ? 'death' : 'hurt', spD.pan, Math.max(0.25, spD.volume));
          }
          if (m.hp <= 0) {
            m.deadTimer = 0.42;
            this.dropMobLoot(m);
            continue;
          }
        }
      } else {
        m.maxOxygen = m.maxOxygen ?? MAX_OXYGEN;
        m.oxygen = m.maxOxygen;
        m.drownTimer = 0;
      }

      // Cactus prick damage for mobs/animals walking past cacti (half a heart = 1 HP)
      if ((m.cactusCooldown ?? 0) > 0) {
        m.cactusCooldown = Math.max(0, (m.cactusCooldown ?? 0) - dt);
      } else if (m.deadTimer <= 0) {
        const cactusX = isEntityTouchingCactus(m.x, m.y, m.w, m.h, (tx, ty) =>
          this.getBlockAt(tx, ty)
        );
        if (cactusX !== null) {
          const pushDir = m.x >= cactusX ? 1 : -1;
          m.cactusCooldown = 0.65;
          m.hp -= CACTUS_DAMAGE;
          m.hitFlash = 0.16;
          m.vx = pushDir * 3.0;
          m.vy = Math.min(m.vy, -2.5);
          m.squashX = 1.14;
          m.squashY = 0.86;
          this.spawnFloatingText(m.x, m.y - m.h - 0.2, `-${CACTUS_DAMAGE}`, '#82e056');
          this.spawnParticles(m.x, m.y - m.h * 0.5, '#59a637', 5, 2.6);
          if (Math.hypot(m.x - this.player.x, m.y - this.player.y) < 18) {
            const spC = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 18);
            audio.mobVoice(m.kind, m.hp <= 0 ? 'death' : 'hurt', spC.pan, Math.max(0.2, spC.volume));
          }
          if (m.hp <= 0) {
            m.deadTimer = 0.42;
            this.dropMobLoot(m);
            continue;
          }
        }
      }

      // Flying/hovering AI for parrots, songbirds, bees, bats, Blazes & Ghasts; smooth aquatic AI for fish/dolphins/axolotls/turtles
      const isFlyer =
        m.kind === 'parrot' ||
        m.kind === 'songbird' ||
        m.kind === 'bee' ||
        m.kind === 'bat' ||
        m.kind === 'blaze' ||
        m.kind === 'ghast';
      const isSwimmer =
        m.kind === 'dolphin' ||
        m.kind === 'axolotl' ||
        m.kind === 'turtle' ||
        m.kind === 'cod' ||
        m.kind === 'salmon' ||
        m.kind === 'tropical_fish';
      if (isFlyer && !m.sitting) {
        if (m.sleeping) {
          m.vx = 0;
          const restY = m.kind === 'songbird' ? (m.nestY ?? this.getSurfaceYAtTile(Math.floor(m.x)) - 2.5) : null;
          if (restY !== null && Math.abs(restY - m.y) > 0.2) {
            m.vy = Math.max(-2.0, Math.min(2.0, (restY - m.y) * 2.2));
          } else {
            m.vy = m.onGround ? 0 : 1.6;
          }
        } else if (m.kind === 'songbird') {
          const mate = m.mateId ? this.mobs.find((o) => o.id === m.mateId && o.deadTimer <= 0) : null;
          const homeNestX = m.nestX ?? m.homeX;
          const homeNestY = m.nestY ?? Math.max(10, this.getSurfaceYAtTile(Math.floor(m.x)) - 4);
          m.perchTimer = Math.max(0, (m.perchTimer ?? 0) - dt);
          let targetX = homeNestX + Math.sin(this.elapsed * 0.45 + m.id) * 5.5;
          let targetY = homeNestY - 1.2 + Math.sin(this.elapsed * 2.4 + m.id * 1.3) * 0.9;
          if (mate) {
            const distMate = Math.hypot(mate.x - m.x, mate.y - m.y);
            if (distMate > 2.2) {
              // Bonded pair flies together closely across the sky!
              targetX = mate.x + (m.id > mate.id ? -0.9 : 0.9);
              targetY = mate.y + Math.sin(this.elapsed * 3.0 + m.id) * 0.4;
            }
          }
          if (m.perchTimer > 0 && Math.hypot(homeNestX - m.x, homeNestY - m.y) < 1.2) {
            // Cozy resting at tree nest together
            m.vx = 0;
            m.vy = (homeNestY - m.y) * 2.5;
            if (Math.random() < dt * 0.35) {
              this.spawnParticles(m.x, m.y - 0.5, '#fde047', 1, 1.0);
            }
          } else {
            const dxBird = targetX - m.x;
            const dyBird = targetY - m.y;
            m.vx = Math.max(-3.6, Math.min(3.6, dxBird * 1.6));
            m.vy = Math.max(-3.0, Math.min(3.0, dyBird * 2.2));
            if (Math.abs(m.vx) > 0.25) m.facing = m.vx >= 0 ? 1 : -1;
            if (Math.hypot(homeNestX - m.x, homeNestY - m.y) < 0.85 && Math.random() < dt * 0.18) {
              m.perchTimer = 3.5 + Math.random() * 2.5;
            }
          }
        } else {
          const hoverPhase = this.elapsed * (m.kind === 'bee' ? 5.2 : m.kind === 'bat' ? 6.8 : m.kind === 'blaze' ? 4.4 : 2.6) + m.id * 1.7;
          const groundYBelow = this.getSurfaceYAtTile(Math.floor(m.x));
          const targetAlt =
            m.kind === 'bat'
              ? Math.min(WORLD_H - 12, groundYBelow + 3 + Math.sin(hoverPhase * 0.4) * 2.5)
              : m.kind === 'ghast'
                ? Math.max(11, groundYBelow - 5.2 + Math.sin(hoverPhase) * 0.9)
                : m.kind === 'blaze'
                  ? Math.max(12, groundYBelow - 2.3 + Math.sin(hoverPhase) * 0.65)
                  : groundYBelow - (m.kind === 'bee' ? 2.1 : 2.8) + Math.sin(hoverPhase) * 0.65;
          const dyAlt = targetAlt - m.y;
          m.vy = Math.max(-4.2, Math.min(4.2, dyAlt * 2.4 + Math.sin(hoverPhase * 1.3) * 0.8));
        }
      } else if (isSwimmer && mobInWater) {
        // Real fish swim directly toward the baited player OR AI bot fishing bobber!
        const isPlayerFishTarget =
          this.fishing &&
          this.fishing.phase === 'waiting' &&
          this.fishing.hookedMobId === m.id &&
          (m.kind === 'cod' || m.kind === 'salmon' || m.kind === 'tropical_fish');
        const isBotFishTarget =
          this.aiBot?.enabled &&
          this.aiBot.fishingActive &&
          !this.aiBot.fishingHasBite &&
          this.aiBot.fishingTargetMobId === m.id &&
          (m.kind === 'cod' || m.kind === 'salmon' || m.kind === 'tropical_fish');
        if ((isPlayerFishTarget && this.fishing) || (isBotFishTarget && this.aiBot)) {
          const targetBx = isPlayerFishTarget && this.fishing ? this.fishing.bobberX : this.aiBot!.fishingBobberX;
          const targetBy = isPlayerFishTarget && this.fishing ? this.fishing.bobberY : this.aiBot!.fishingBobberY;
          const dxB = targetBx - m.x;
          const dyB = targetBy + 0.3 - m.y;
          const dB = Math.hypot(dxB, dyB) || 1;
          const chaseSpeed = 2.65;
          m.vx = (dxB / dB) * chaseSpeed;
          m.vy = (dyB / dB) * chaseSpeed * 0.85;
          m.facing = dxB >= 0 ? 1 : -1;
          m.aiDir = m.facing;
        } else {
          // Keep fish, dolphins & axolotls strictly submerged in water — never swim or hop onto land!
          const swimWave = Math.sin(this.elapsed * 2.2 + m.id) * 1.1;
          const headAbove = !mobHeadInWater;
          m.vy = headAbove ? Math.max(1.2, swimWave) : swimWave;
          const aheadX = Math.floor(m.x + (m.vx >= 0 ? 0.58 : -0.58));
          const aheadY = Math.floor(m.y - 0.25);
          if (shouldPreventAquaticExit(m.kind, this.getBlockAt(aheadX, aheadY))) {
            m.aiDir = m.vx >= 0 ? -1 : 1;
            m.facing = m.aiDir;
            m.vx = m.aiDir * 1.25;
          }
        }
      } else if (isSwimmer && !mobInWater && m.kind !== 'turtle') {
        // If a fish or dolphin ever ends up at the shore edge, immediately steer back into nearby water — never walk on land!
        let foundWaterDir: -1 | 1 | null = null;
        for (let r = 1; r <= 3 && foundWaterDir === null; r++) {
          for (const d of [-1, 1] as const) {
            const wx = Math.floor(m.x + d * r);
            for (let wyOff = -1; wyOff <= 2; wyOff++) {
              if (this.getBlockAt(wx, Math.floor(m.y) + wyOff) === BlockId.WATER) {
                foundWaterDir = d;
                break;
              }
            }
            if (foundWaterDir !== null) break;
          }
        }
        m.vy = Math.min(14, m.vy + GRAVITY * dt);
        m.vx = foundWaterDir !== null ? foundWaterDir * 2.4 : 0;
        if (foundWaterDir !== null) {
          m.aiDir = foundWaterDir;
          m.facing = foundWaterDir;
        }
      } else {
        // Gravity, active upward swimming to surface, and smart obstacle jumping
        const grav = mobInWater ? GRAVITY * 0.22 : m.kind === 'chicken' && m.vy > 0 ? GRAVITY * 0.35 : GRAVITY;
        m.vy = Math.min(mobInWater ? 2.6 : 20, m.vy + grav * dt);

        const preSwim = computeMobSwimAction({
          kind: m.kind,
          inWater: mobInWater,
          headInWater: mobHeadInWater,
          currentVy: m.vy,
          blockedX: false,
          aiDir: m.aiDir,
          sleeping: m.sleeping,
        });
        if (preSwim.targetVy !== null) {
          m.vy = preSwim.targetVy;
        }
        if (preSwim.steerDir !== null && m.kind !== 'villager') {
          m.aiDir = preSwim.steerDir;
          m.facing = preSwim.steerDir;
          m.vx = preSwim.steerDir * (m.kind === 'chicken' ? 1.5 : 1.35) * WATER_SPEED_MULT;
        }
      }

      // Smart navigation for animals, villagers, and Iron Golems; respect sitting/relaxing/sheltering & active mount!
      if (isSmartFriendlyMob(m.kind) && !isFlyer && !m.sleeping && !m.sitting && this.player.ridingMobId !== m.id) {
        let nearbyThreatX: number | null = null;
        if (!m.angry && m.kind !== 'iron_golem' && !m.tamed) {
          let bestThreatDist = 8.5;
          for (const other of this.mobs) {
            if (!other.hostile || other.deadTimer > 0) continue;
            const dxThreat = Math.abs(other.x - m.x);
            if (dxThreat < bestThreatDist && Math.abs(other.y - m.y) < 3.5) {
              bestThreatDist = dxThreat;
              nearbyThreatX = other.x;
            }
          }
        }

        const mobColSmart = Math.max(0, Math.min(this.world.width - 1, Math.floor(m.x)));
        const mobRegWeather =
          this.currentDimension === 'nether'
            ? 'clear'
            : resolveBiomeWeather(this.weather, this.world.biomes[mobColSmart] ?? 'plains', this.season, this.timeOfDay);
        const isPrecip =
          mobRegWeather === 'rain' ||
          mobRegWeather === 'thunder' ||
          mobRegWeather === 'monsoon' ||
          mobRegWeather === 'rainbow_shower';
        let isSheltered = true;
        let nearbyShelterX: number | null = null;
        if (isPrecip && !m.tamed && !m.angry) {
          const wind = getWeatherWindVector(this.weather, this.elapsed);
          isSheltered = checkWeatherShelter({
            x: m.x,
            y: m.y,
            h: m.h,
            windVx: wind.vx,
            windVy: wind.vy,
            maxDist: 28,
            getBlock: (tx, ty) => (inBounds(tx, ty) ? this.getBlockAt(tx, ty) : BlockId.AIR),
          }).sheltered;
          if (!isSheltered) {
            const baseTx = Math.floor(m.x);
            const headTy = Math.floor(m.y - m.h);
            let bestShelterDist = 99;
            for (let dx = -9; dx <= 9; dx++) {
              const qx = baseTx + dx;
              if (!inBounds(qx, headTy)) continue;
              for (let dy = 1; dy <= 10; dy++) {
                const qy = headTy - dy;
                if (qy < 0) break;
                if (doesBlockWeather(this.getBlockAt(qx, qy))) {
                  if (Math.abs(dx) < bestShelterDist) {
                    bestShelterDist = Math.abs(dx);
                    nearbyShelterX = qx + 0.5;
                  }
                  break;
                }
              }
            }
          }
        }

        let nearbyForageX: number | null = null;
        if (
          !m.tamed &&
          !m.angry &&
          !isPrecip &&
          (m.kind === 'cow' ||
            m.kind === 'sheep' ||
            m.kind === 'pig' ||
            m.kind === 'mooshroom' ||
            m.kind === 'bee' ||
            m.kind === 'rabbit' ||
            m.kind === 'goat')
        ) {
          const baseTx = Math.floor(m.x);
          const baseTy = Math.floor(m.y - 0.3);
          let bestForageDist = 99;
          for (let dx = -6; dx <= 6; dx++) {
            const qx = baseTx + dx;
            for (let dy = -1; dy <= 1; dy++) {
              const qy = baseTy + dy;
              if (!inBounds(qx, qy)) continue;
              const blk = this.getBlockAt(qx, qy);
              const good =
                blk === BlockId.FLOWER_RED ||
                blk === BlockId.FLOWER_YELLOW ||
                (m.kind !== 'bee' && blk === BlockId.TALL_GRASS);
              if (good && Math.abs(dx) < bestForageDist) {
                bestForageDist = Math.abs(dx);
                nearbyForageX = qx + 0.5;
              }
            }
          }
        }

        const smart = assessSmartMobNavigation({
          kind: m.kind,
          x: m.x,
          y: m.y,
          vx: m.vx,
          onGround: m.onGround,
          inWater: mobInWater,
          angry: m.angry,
          tamed: m.tamed,
          sleeping: m.sleeping,
          weather: this.weather,
          nearbyThreatX,
          nearbyForageX,
          nearbyShelterX,
          isSheltered,
          getBlock: (tx, ty) => (inBounds(tx, ty) ? this.getBlockAt(tx, ty) : BlockId.AIR),
        });

        if (smart.steerDir !== null) {
          const isUrgent = smart.reason === 'threat' || smart.reason === 'hazard' || smart.reason === 'cliff';
          const smSteer = applySmoothedAnimalDir({
            currentDir: m.aiDir,
            desiredDir: smart.steerDir,
            turnCooldown: m.turnCooldown ?? 0,
            forceImmediate: isUrgent,
          });
          m.aiDir = smSteer.nextDir;
          m.turnCooldown = smSteer.nextCooldown;
          if (m.aiDir !== 0) {
            m.facing = m.aiDir;
            const steerSpeed =
              smart.reason === 'threat'
                ? 3.4
                : smart.reason === 'shelter'
                  ? Math.max(Math.abs(m.vx), 2.1)
                  : Math.max(Math.abs(m.vx), 1.4);
            m.vx = m.aiDir * steerSpeed;
          }
        }
        if (smart.shouldJumpGap && m.onGround && !mobInWater) {
          m.vy = m.kind === 'goat' ? -11.4 : m.kind === 'horse' ? -10.5 : m.kind === 'iron_golem' ? -9.8 : -9.4;
        }
      }

      const desiredVx = m.vx;
      const prevSwimmerX = m.x;
      const prevSwimmerY = m.y;
      const moveRes = this.moveEntityWithCollisions(m, dt, { kind: m.kind, tamed: m.tamed });
      if (this.player.ridingMobId === m.id) {
        this.player.x = m.x;
        this.player.y = m.y - (m.kind === 'horse' ? 0.96 : 0.92);
        this.player.onGround = m.onGround;
      }
      if (isSwimmer && mobInWater && m.kind !== 'turtle') {
        const nextBlock = this.getBlockAt(Math.floor(m.x), Math.floor(m.y - 0.25));
        if (shouldPreventAquaticExit(m.kind, nextBlock)) {
          m.x = prevSwimmerX;
          m.y = prevSwimmerY;
          m.aiDir = m.facing >= 0 ? -1 : 1;
          m.facing = m.aiDir;
          m.vx = m.aiDir * 1.1;
          m.vy = Math.max(0.4, m.vy);
        }
      }
      let spiderClimbVy: number | null = null;
      if (m.kind === 'spider') {
        const climbHeadY = Math.floor(m.y - m.h - 0.15);
        const climbMinX = Math.floor(m.x - m.w * 0.45);
        const climbMaxX = Math.floor(m.x + m.w * 0.45);
        let canSpiderClimbAbove = true;
        for (let cx = climbMinX; cx <= climbMaxX; cx++) {
          if (isBlockSolid(this.getBlockAt(cx, climbHeadY))) {
            canSpiderClimbAbove = false;
            break;
          }
        }
        spiderClimbVy = computeSpiderClimbVy({
          kind: m.kind,
          blockedX: moveRes.blockedX,
          desiredVx,
          inWater: mobInWater,
          sleeping: Boolean(m.sleeping),
          canClimbAbove: canSpiderClimbAbove,
        });
        if (spiderClimbVy !== null) {
          m.vy = spiderClimbVy;
          m.stuckTimer = 0;
          m.walkCycle += dt * 4.5;
        }
      }
      const canTurnAround = !m.hostile && !m.angry && !(m.fleeTimer && m.fleeTimer > 0) && m.kind !== 'iron_golem';
      const action = computeMobObstacleAction({
        desiredVx,
        blockedX: moveRes.blockedX,
        onGround: m.onGround,
        inWater: mobInWater,
        sleeping: m.sleeping,
        stuckTimer: m.stuckTimer ?? 0,
        dt,
        canTurnAround,
      });
      m.stuckTimer = spiderClimbVy !== null ? 0 : action.nextStuckTimer;
      if (action.shouldJump && !isFlyer && spiderClimbVy === null) {
        m.vy = m.kind === 'goat' ? -11.4 : m.kind === 'horse' ? -10.5 : m.kind === 'iron_golem' ? -13.2 : -9.4;
      } else if (m.kind === 'goat' && m.onGround && !mobInWater && Math.random() < dt * 0.16) {
        m.vy = -10.2;
      } else if (!isFlyer && m.kind !== 'iron_golem' && (action.shouldSwimUp || (mobInWater && moveRes.blockedX))) {
        const edgeSwim = computeMobSwimAction({
          kind: m.kind,
          inWater: mobInWater,
          headInWater: mobHeadInWater,
          currentVy: m.vy,
          blockedX: moveRes.blockedX,
          aiDir: m.aiDir,
          sleeping: m.sleeping,
        });
        m.vy = edgeSwim.targetVy ?? Math.min(m.vy, -6.5);
      }
      if (action.flipDir && m.aiDir !== 0) {
        const smFlip = applySmoothedAnimalDir({
          currentDir: m.aiDir,
          desiredDir: m.aiDir === 1 ? -1 : 1,
          turnCooldown: m.turnCooldown ?? 0,
          forceImmediate: false,
        });
        m.aiDir = smFlip.nextDir;
        m.turnCooldown = smFlip.nextCooldown;
        if (m.aiDir !== 0) m.facing = m.aiDir;
      }
      if (Math.abs(desiredVx) > 0.15 && !moveRes.blockedX && !mobInWater) {
        m.walkCycle += dt * (Math.abs(desiredVx) / 2.2);
        // Spatial footstep / running sound for all grounded moving mobs and animals!
        m.stepSoundTimer = (m.stepSoundTimer ?? 0) - dt;
        if (m.onGround && m.stepSoundTimer <= 0) {
          const distP = Math.hypot(m.x - this.player.x, m.y - this.player.y);
          const vol = computeMobFootstepVolume(distP, 18);
          if (vol > 0.04) {
            const groundB = this.getBlockAt(Math.floor(m.x), Math.floor(m.y + 0.08));
            const mat = getBlockSoundMaterial(groundB);
            const spStep = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 18);
            audio.footstep(mat, spStep.pan, vol);
          }
          m.stepSoundTimer = Math.max(0.24, Math.min(0.62, 0.9 / Math.max(1.2, Math.abs(desiredVx))));
        }
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      const isFireball = p.kind === 'blaze_fireball' || p.kind === 'ghast_fireball' || p.kind === 'evoker_orb';
      const isEnderEye = p.kind === 'ender_eye';
      const isPoisonPotion = p.kind === 'witch_poison';
      if (!isFireball) {
        p.vy += (isEnderEye ? 9 : isPoisonPotion ? 11 : 10.5) * dt;
      }
      const prevX = p.x;
      const prevY = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle = Math.atan2(p.vy, p.vx);

      if (isEnderEye && Math.random() < 0.7) {
        this.spawnParticles(p.x, p.y, '#38e89e', 1, 1.4);
      } else if (p.kind === 'evoker_orb' && Math.random() < 0.75) {
        this.spawnParticles(p.x, p.y, Math.random() < 0.5 ? '#34d399' : '#c084fc', 1, 1.6);
      } else if (isFireball && Math.random() < 0.75) {
        this.spawnParticles(p.x, p.y, p.kind === 'ghast_fireball' ? '#ff5500' : '#ffaa22', 1, 1.8);
      } else if (isPoisonPotion && Math.random() < 0.65) {
        this.spawnParticles(p.x, p.y, '#84cc16', 1, 1.3);
      }

      const sweptHit = findProjectileBlockHit(prevX, prevY, p.x, p.y, (tx, ty) => this.getBlockAt(tx, ty));
      if (sweptHit) {
        p.x = sweptHit.x;
        p.y = sweptHit.y;
      }
      const hitBlock = Boolean(sweptHit) || isBlockSolid(this.getBlockAt(Math.floor(p.x), Math.floor(p.y)));
      if (p.life <= 0 || hitBlock) {
        if (isEnderEye) {
          const tp = findSafeEnderTeleportPos({
            hitX: p.x,
            hitY: p.y,
            width: this.world.width,
            height: WORLD_H,
            getBlock: (tx, ty) => this.getBlockAt(tx, ty),
          });
          this.spawnParticles(this.player.x, this.player.y - 1.0, '#38e89e', 10, 3.6);
          this.player.x = tp.x;
          this.player.y = tp.y;
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.fallStartY = null;
          this.spawnParticles(tp.x, tp.y - 1.0, '#a8ff6e', 14, 4.4);
          audio.waterSplash(0.5);
          this.showToast('Dịch chuyển tức thời tới vị trí Mắt Ender!');
        } else if (p.kind === 'ghast_fireball') {
          this.explode(p.x, p.y, 1.6);
        } else if (isPoisonPotion) {
          this.spawnParticles(p.x, p.y, '#84cc16', 12, 3.8);
          this.spawnParticles(p.x, p.y, '#a855f7', 6, 3.0);
          if (Math.hypot(p.x - this.player.x, p.y - (this.player.y - 0.9)) < 2.2) {
            this.player.poisonTimer = 6.0;
            this.player.poisonTickTimer = 1.0;
            this.damagePlayer(p.damage, p.vx >= 0 ? 1 : -1, 'Bạn bị trúng độc của Phù thủy!');
          }
        } else {
          this.spawnParticles(p.x, p.y, isFireball ? '#ff8822' : '#c9c2b2', 4, 2.5);
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.fromPlayer && !isEnderEye) {
        let hit = false;
        for (const m of this.mobs) {
          if (m.deadTimer > 0) continue;
          if (Math.abs(p.x - m.x) < m.w * 0.65 && p.y >= m.y - m.h && p.y <= m.y) {
            this.damageMob(m, p.damage, p.vx >= 0 ? 1 : -1, true);
            hit = true;
            break;
          }
        }
        if (hit) {
          this.projectiles.splice(i, 1);
        }
      } else if (!p.fromPlayer) {
        if (p.sourceTeam === 'illager') {
          let hitMob = false;
          for (const m of this.mobs) {
            if (m.deadTimer > 0 || isIllagerMob(m.kind)) continue;
            if (Math.abs(p.x - m.x) < m.w * 0.65 && p.y >= m.y - m.h && p.y <= m.y) {
              this.damageMob(m, p.damage, p.vx >= 0 ? 1 : -1, false);
              hitMob = true;
              break;
            }
          }
          if (hitMob) {
            this.projectiles.splice(i, 1);
            continue;
          }
        }
        if (
          this.aiBot &&
          this.aiBot.enabled &&
          this.mode === 'survival' &&
          Math.abs(p.x - this.aiBot.x) < 0.55 &&
          p.y >= this.aiBot.y - 1.72 &&
          p.y <= this.aiBot.y
        ) {
          if (p.kind === 'ghast_fireball') {
            this.explode(p.x, p.y, 1.6);
          } else {
            const srcLabel =
              p.kind === 'blaze_fireball'
                ? 'Blaze'
                : p.kind === 'evoker_orb'
                  ? 'Evoker'
                  : p.kind === 'witch_poison'
                    ? 'Phù thủy'
                    : p.sourceTeam === 'illager'
                      ? 'Pillager'
                      : 'Bộ xương';
            this.damageAiBot(p.damage, p.vx >= 0 ? 1 : -1, srcLabel, p.ownerMobId);
          }
          this.projectiles.splice(i, 1);
          continue;
        }
        if (
          Math.abs(p.x - this.player.x) < this.player.w * 0.6 &&
          p.y >= this.player.y - this.player.h &&
          p.y <= this.player.y
        ) {
          if (p.kind === 'ghast_fireball') {
            this.explode(p.x, p.y, 1.6);
          } else if (isPoisonPotion) {
            this.player.poisonTimer = 6.0;
            this.player.poisonTickTimer = 1.0;
            this.spawnParticles(p.x, p.y, '#84cc16', 12, 3.8);
            this.spawnParticles(p.x, p.y, '#a855f7', 6, 3.0);
            this.damagePlayer(p.damage, p.vx >= 0 ? 1 : -1, 'Bạn bị trúng độc của Phù thủy!', false, p.ownerMobId);
          } else {
            const msg =
              p.kind === 'blaze_fireball'
                ? 'Bạn bị cầu lửa của Blaze thiêu rụi!'
                : p.kind === 'evoker_orb'
                  ? 'Bạn bị phép thuật của Evoker đánh trúng!'
                  : p.sourceTeam === 'illager'
                    ? 'Bạn bị Pillager bắn hạ!'
                    : 'Bạn bị Bộ xương bắn hạ!';
            this.damagePlayer(p.damage, p.vx >= 0 ? 1 : -1, msg, false, p.ownerMobId);
          }
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateDrops(dt: number) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      d.pickupDelay = Math.max(0, d.pickupDelay - dt);
      d.vy = Math.min(18, d.vy + 20 * dt);
      const onSolidFloor = isBlockSolid(this.getBlockAt(Math.floor(d.x), Math.floor(d.y + 0.05)));
      d.vx *= d.creativeThrow ? (onSolidFloor ? Math.pow(0.84, dt * 60) : Math.pow(0.97, dt * 60)) : 0.92;
      const nextDx = d.x + d.vx * dt;
      if (d.creativeThrow && isBlockSolid(this.getBlockAt(Math.floor(nextDx), Math.floor(d.y - 0.2)))) {
        d.vx = 0;
      } else {
        d.x = nextDx;
      }
      d.y += d.vy * dt;

      if (isBlockSolid(this.getBlockAt(Math.floor(d.x), Math.floor(d.y)))) {
        d.y = Math.floor(d.y);
        d.vy = 0;
      }

      // Raw food tossed into fire/campfire cooks automatically!
      const dropTx = Math.floor(d.x);
      const dropTy = Math.floor(d.y - 0.12);
      const bAtDrop = this.getBlockAt(dropTx, dropTy);
      const bBelowDrop = this.getBlockAt(dropTx, Math.floor(d.y + 0.05));
      if (
        bAtDrop === BlockId.FIRE ||
        bAtDrop === BlockId.CAMPFIRE ||
        bAtDrop === BlockId.FIREPLACE ||
        bBelowDrop === BlockId.FIRE ||
        bBelowDrop === BlockId.CAMPFIRE
      ) {
        const cookedId = cookDroppedFoodItemId(d.item.id);
        if (cookedId) {
          d.item.id = cookedId;
          d.vy = -3.4;
          d.age = 0;
          this.spawnParticles(d.x, d.y - 0.25, '#ffd43b', 9, 3.2);
          this.spawnFloatingText(d.x, d.y - 0.65, 'Đã chín!', '#ffe066');
          audio.campfireSizzle();
        }
      }

      // AI Bot happily catches flowers or tossed materials thrown to her!
      if (
        this.aiBot?.enabled &&
        d.age > 0.32 &&
        Math.hypot(d.x - this.aiBot.x, d.y - (this.aiBot.y - 0.8)) < 1.45
      ) {
        if (isFlowerItemId(d.item.id)) {
          this.applyAiBotFlowerGift(d.item.id);
          audio.pickup();
          d.item.count -= 1;
          this.showToast(`${this.aiBot.name} đã nhặt và nhận bông hoa của bạn! 🌸`);
          if (d.item.count <= 0) {
            this.drops.splice(i, 1);
            continue;
          }
        } else if (
          (Math.hypot(this.player.x - this.aiBot.x, this.player.y - this.aiBot.y) > 1.75 ||
            (this.aiBot.activity === 'chop_wood' &&
              findNearestBotTreeDrop([d], this.aiBot.x, this.aiBot.y, 2.2) !== null)) &&
          ITEM_DEFS[d.item.id]
        ) {
          const botInv = ensureBotInventory(this.aiBot);
          const leftover = addBotInventoryItem(botInv, d.item.id, d.item.count);
          const picked = d.item.count - leftover;
          if (picked > 0) {
            syncBotCollectedCountersFromInventory(this.aiBot);
            this.aiBot.heldItemId = d.item.id;
            audio.pickup();
            this.spawnFloatingText(this.aiBot.x, this.aiBot.y - 2.0, `+${picked} Túi Bot`, '#93c5fd');
            if (leftover <= 0) {
              this.drops.splice(i, 1);
              continue;
            }
            d.item.count = leftover;
          }
        }
      }

      // Magnetic pull & pickup eligibility (Creative "Vứt hết" flings far away & waits for player to run over!)
      const dx = this.player.x - d.x;
      const dy = this.player.y - 0.8 - d.y;
      const dist = Math.hypot(dx, dy);
      const elig = stepDropPickupEligibility(d, dist);
      d.hasLeftPickupZone = elig.hasLeftPickupZone;
      if (elig.allowMagnet) {
        d.x += (dx / (dist || 1)) * 9 * dt;
        d.y += (dy / (dist || 1)) * 9 * dt;
      }
      if (elig.canPickup && (elig.allowMagnet ? dist < 0.75 : true)) {
        const rem = addItemToInventory(this.player.inventory, d.item.id, d.item.count);
        if (rem < d.item.count) {
          audio.pickup();
          if (rem === 0) {
            this.drops.splice(i, 1);
            continue;
          } else {
            d.item.count = rem;
          }
        }
      }
      if (d.age > (d.deathDrop ? 900 : 90)) this.drops.splice(i, 1);
    }
  }

  private updateParticles(dt: number) {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    for (const ft of this.floatingTexts) {
      if (!ft.active) continue;
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.active = false;
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  private isTileSolidForCollision(tx: number, ty: number): boolean {
    const b = this.getBlockAt(tx, ty);
    if (b === BlockId.DOOR_CLOSED || this.getBlockAt(tx, ty + 1) === BlockId.DOOR_CLOSED) return true;
    if (
      isBlockSolid(b) &&
      !isPassablePortalObsidian(tx, ty, (qx, qy) => this.getBlockAt(qx, qy))
    ) {
      return true;
    }
    if (
      isPlacedOrHouseLog({
        tx,
        ty,
        block: b,
        getWall: (qx, qy) => (inBounds(qx, qy) ? (this.world.walls[tileIndex(qx, qy)] as WallId) : WallId.NONE),
        isPlacedLog: (qx, qy) => Boolean(this.world.placedLogs?.[`${qx},${qy}`]),
      })
    ) {
      return true;
    }
    return false;
  }

  private moveEntityWithCollisions(
    e: { x: number; y: number; vx: number; vy: number; w: number; h: number; onGround: boolean },
    dt: number,
    mobGuard?: { kind: MobKind; tamed?: boolean }
  ): { blockedX: boolean; hitHead: boolean; hitGround: boolean } {
    const hw = e.w / 2;
    const fromHouseInterior = mobGuard
      ? isHouseInteriorOrWall(
          Math.floor(e.x),
          Math.floor(e.y - 0.5),
          (qx, qy) => (inBounds(qx, qy) ? this.getBlockAt(qx, qy) : BlockId.AIR),
          (qx, qy) => (inBounds(qx, qy) ? (this.world.walls[tileIndex(qx, qy)] as WallId) : WallId.NONE)
        )
      : false;

    const isBlockedForEntity = (tx: number, ty: number): boolean => {
      if (this.isTileSolidForCollision(tx, ty)) return true;
      if (
        mobGuard &&
        shouldBlockMobEnteringHouseTile({
          kind: mobGuard.kind,
          tamed: mobGuard.tamed,
          tx,
          ty,
          fromHouseInterior,
          getBlock: (qx, qy) => (inBounds(qx, qy) ? this.getBlockAt(qx, qy) : BlockId.AIR),
          getWall: (qx, qy) => (inBounds(qx, qy) ? (this.world.walls[tileIndex(qx, qy)] as WallId) : WallId.NONE),
        })
      ) {
        return true;
      }
      return false;
    };

    // Horizontal move
    const nextX = Math.max(hw + 0.5, Math.min(this.world.width - hw - 0.5, e.x + e.vx * dt));
    const checkSide = e.vx >= 0 ? Math.floor(nextX + hw) : Math.floor(nextX - hw);
    let blockedX = false;
    const minTileY = Math.floor(e.y - e.h + 0.08);
    const maxTileY = Math.floor(e.y - 0.08);
    for (let ty = minTileY; ty <= maxTileY; ty++) {
      if (isBlockedForEntity(checkSide, ty)) {
        blockedX = true;
        break;
      }
    }
    if (!blockedX) {
      e.x = nextX;
    } else {
      // Effortless step-up onto the 1-block obsidian sill directly below a lit Nether Portal pillar
      const sillBlock = this.getBlockAt(checkSide, maxTileY);
      const isPortalSill =
        !mobGuard &&
        (sillBlock === BlockId.OBSIDIAN || sillBlock === BlockId.CRYING_OBSIDIAN) &&
        isPassablePortalObsidian(checkSide, maxTileY - 1, (qx, qy) => this.getBlockAt(qx, qy)) &&
        !isBlockSolid(this.getBlockAt(checkSide, maxTileY - 2));
      if (isPortalSill && e.onGround && Math.abs(e.vx) > 0.2) {
        e.y = maxTileY;
        e.x = nextX;
        blockedX = false;
      } else {
        e.vx = 0;
      }
    }

    // Vertical move
    const nextY = e.y + e.vy * dt;
    e.onGround = false;
    let hitHead = false;
    let hitGround = false;
    const minTileX = Math.floor(e.x - hw + 0.05);
    const maxTileX = Math.floor(e.x + hw - 0.05);

    if (e.vy >= 0) {
      const footY = Math.floor(nextY);
      let hit = false;
      for (let tx = minTileX; tx <= maxTileX; tx++) {
        if (this.isTileSolidForCollision(tx, footY) || (mobGuard && !fromHouseInterior && shouldBlockMobEnteringHouseTile({
          kind: mobGuard.kind,
          tamed: mobGuard.tamed,
          tx,
          ty: footY,
          fromHouseInterior,
          getBlock: (qx, qy) => (inBounds(qx, qy) ? this.getBlockAt(qx, qy) : BlockId.AIR),
          getWall: (qx, qy) => (inBounds(qx, qy) ? (this.world.walls[tileIndex(qx, qy)] as WallId) : WallId.NONE),
        }))) {
          hit = true;
          break;
        }
      }
      if (hit) {
        e.y = footY;
        e.vy = 0;
        e.onGround = true;
        hitGround = true;
      } else {
        e.y = nextY;
      }
    } else {
      const headY = Math.floor(nextY - e.h);
      let hit = false;
      for (let tx = minTileX; tx <= maxTileX; tx++) {
        if (this.isTileSolidForCollision(tx, headY) || (mobGuard && !fromHouseInterior && shouldBlockMobEnteringHouseTile({
          kind: mobGuard.kind,
          tamed: mobGuard.tamed,
          tx,
          ty: headY,
          fromHouseInterior,
          getBlock: (qx, qy) => (inBounds(qx, qy) ? this.getBlockAt(qx, qy) : BlockId.AIR),
          getWall: (qx, qy) => (inBounds(qx, qy) ? (this.world.walls[tileIndex(qx, qy)] as WallId) : WallId.NONE),
        }))) {
          hit = true;
          break;
        }
      }
      if (hit) {
        // Gentle smooth head-corner nudge only when nudged X actually clears the ceiling block
        const leftEdgeOpen = !this.isTileSolidForCollision(Math.floor(e.x - hw + 0.05), headY);
        const rightEdgeOpen = !this.isTileSolidForCollision(Math.floor(e.x + hw - 0.05), headY);
        let nudgedClear = false;
        if (!mobGuard && leftEdgeOpen && !rightEdgeOpen && e.vx <= 0.5) {
          const candX = e.x - Math.min(0.06, 2.4 * dt);
          if (
            !this.isTileSolidForCollision(Math.floor(candX - hw + 0.05), headY) &&
            !this.isTileSolidForCollision(Math.floor(candX + hw - 0.05), headY)
          ) {
            e.x = candX;
            nudgedClear = true;
          }
        } else if (!mobGuard && rightEdgeOpen && !leftEdgeOpen && e.vx >= -0.5) {
          const candX = e.x + Math.min(0.06, 2.4 * dt);
          if (
            !this.isTileSolidForCollision(Math.floor(candX - hw + 0.05), headY) &&
            !this.isTileSolidForCollision(Math.floor(candX + hw - 0.05), headY)
          ) {
            e.x = candX;
            nudgedClear = true;
          }
        }
        if (nudgedClear) {
          e.y = nextY;
        } else {
          e.y = headY + 1 + e.h;
          e.vy = 0;
          hitHead = true;
        }
      } else {
        e.y = nextY;
      }
    }

    if (e.y > WORLD_H - 1) {
      e.y = WORLD_H - 1;
      e.vy = 0;
      e.onGround = true;
      hitGround = true;
    }
    return { blockedX, hitHead, hitGround };
  }

  private getBlockAt(tx: number, ty: number): BlockId {
    if (tx < 0 || tx >= this.world.width || ty < 0 || ty >= (this.world.height || WORLD_H)) {
      return BlockId.BEDROCK;
    }
    const b = this.world.tiles[ty * this.world.width + tx] as BlockId | undefined;
    return b !== undefined && BLOCK_DEFS[b] ? b : BlockId.AIR;
  }

  private setupAiBotTeaTable(bot: AiBotState): { isFurniture: boolean; placedFurniture: boolean } {
    const setup = findTeaTableAndChairsSetup(
      (qx, qy) => this.getBlockAt(qx, qy),
      (b) => isBlockSolid(b),
      this.player.x,
      this.player.y,
      14
    );
    if (setup) {
      let placedFurniture = false;
      if (
        setup.needsPlacement &&
        setup.leftChairTileX !== undefined &&
        setup.tableTileX !== undefined &&
        setup.rightChairTileX !== undefined &&
        setup.groundTileY !== undefined
      ) {
        const gy = setup.groundTileY;
        const w = this.world.width;
        const h = this.world.height || WORLD_H;
        const placeOne = (tx: number, blockId: BlockId) => {
          if (tx < 0 || tx >= w || gy < 0 || gy >= h) return;
          const idx = gy * w + tx;
          this.world.tiles[idx] = blockId;
        };
        placeOne(setup.leftChairTileX, BlockId.CHAIR);
        placeOne(setup.tableTileX, BlockId.TABLE);
        placeOne(setup.rightChairTileX, BlockId.CHAIR);
        this.spawnParticles(setup.tableTileX + 0.5, gy + 0.5, '#f5d0a9', 10, 2.4);
        placedFurniture = true;
      }
      bot.teaSeatX = setup.botSeatX;
      bot.teaSeatY = setup.botSeatY;
      bot.teaTableX = setup.tableX ?? (setup.botSeatX + setup.playerSeatX) * 0.5;
      bot.teaTableY = setup.tableY ?? setup.botSeatY;
      bot.teaPlayerSeatX = setup.playerSeatX;
      bot.teaPlayerSeatY = setup.playerSeatY;
      return { isFurniture: true, placedFurniture };
    }

    // Fallback when terrain has no clear 3-tile flat ground nearby
    const sideDir = bot.x >= this.player.x ? 1 : -1;
    bot.teaSeatX = this.player.x + sideDir * 1.4;
    bot.teaSeatY = this.player.y;
    bot.teaTableX = this.player.x + sideDir * 0.7;
    bot.teaTableY = this.player.y;
    bot.teaPlayerSeatX = this.player.x;
    bot.teaPlayerSeatY = this.player.y;
    return { isFurniture: false, placedFurniture: false };
  }

  private updateSpringVillageFireworks(dt: number) {
    if (!isSpringTetActive(this.season, this.currentDimension)) {
      if (this.springFireworks.length > 0) this.springFireworks = [];
      return;
    }

    const palette = ['#ff4d6d', '#ffd166', '#ff9f1c', '#f72585', '#4cc9f0', '#b5e48c', '#fff3b0'];
    const villages: Array<{ x: number; y: number }> = (this.world.structures ?? [])
      .filter((s) => s.kind === 'village')
      .map((s) => ({ x: s.x, y: s.y }));
    if (villages.length === 0 && typeof this.world.villageX === 'number') {
      villages.push({ x: this.world.villageX, y: this.world.villageY });
    }

    this.springFireworkTimer -= dt;
    if (this.springFireworkTimer <= 0 && villages.length > 0) {
      this.springFireworkTimer = 1.65 + Math.random() * 1.45;
      // Launch fireworks above visible/nearby villages (cap total active rockets for crisp 60fps)
      const nearVillages = villages.filter((v) => Math.abs(v.x - this.player.x) <= 72);
      if (nearVillages.length > 0 && this.springFireworks.length < 10) {
        const v = nearVillages[Math.floor(Math.random() * nearVillages.length)];
        const lx = v.x + (Math.random() - 0.5) * 20;
        const ly = v.y - 0.5;
        const targetY = ly - (12 + Math.random() * 7.5);
        const color = palette[Math.floor(Math.random() * palette.length)];
        this.springFireworks.push({
          x: lx,
          y: ly,
          vx: (Math.random() - 0.5) * 1.2,
          vy: -(11.5 + Math.random() * 3.0),
          targetY,
          color,
          burst: false,
          age: 0,
          maxAge: 2.35,
          sparks: [],
        });
        const sp = computeSpatialAudio(lx - this.player.x, ly - this.player.y, 46);
        if (sp.volume > 0.08) {
          audio.fireworkLaunch(sp.pan, Math.min(0.6, sp.volume * 0.65));
        }
      }
    }

    for (let i = this.springFireworks.length - 1; i >= 0; i--) {
      const fw = this.springFireworks[i];
      fw.age += dt;
      if (!fw.burst) {
        fw.x += fw.vx * dt;
        fw.y += fw.vy * dt;
        fw.vy += 4.2 * dt;
        if (fw.y <= fw.targetY || fw.vy >= -0.6) {
          fw.burst = true;
          fw.age = 0;
          fw.maxAge = 1.65;
          const sparkCount = 26 + Math.floor(Math.random() * 14);
          const color2 = palette[Math.floor(Math.random() * palette.length)];
          for (let s = 0; s < sparkCount; s++) {
            const ang = (s / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
            const spd = 2.8 + Math.random() * 4.8;
            fw.sparks.push({
              x: fw.x,
              y: fw.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: s % 3 === 0 ? color2 : s % 5 === 0 ? '#fffbeb' : fw.color,
              size: 2.0 + Math.random() * 2.2,
            });
          }
          const sp = computeSpatialAudio(fw.x - this.player.x, fw.y - this.player.y, 52);
          if (sp.volume > 0.08) {
            audio.fireworkBurst(sp.pan, Math.min(0.85, sp.volume * 0.85));
          }
        }
      } else {
        for (const spk of fw.sparks) {
          spk.x += spk.vx * dt;
          spk.y += spk.vy * dt;
          spk.vx *= Math.pow(0.28, dt);
          spk.vy = spk.vy * Math.pow(0.35, dt) + 3.4 * dt;
        }
        if (fw.age >= fw.maxAge) {
          this.springFireworks.splice(i, 1);
        }
      }
    }
  }

  private updateAiBot(dt: number) {
    const bot = this.aiBot;
    if (!bot || !bot.enabled || !this.world || !this.player) return;

    const botInv = ensureBotInventory(bot);
    syncBotCollectedCountersFromInventory(bot);

    if (bot.sleeping && this.sleepTransition.active) {
      bot.vx = 0;
      bot.vy = 0;
      bot.onLadder = false;
      bot.expression = 'sleepy';
      return;
    }

    // Timers
    if (bot.chatTimer > 0) bot.chatTimer = Math.max(0, bot.chatTimer - dt);
    if (bot.emoteTimer > 0) {
      bot.emoteTimer = Math.max(0, bot.emoteTimer - dt);
      if (bot.emoteTimer <= 0) bot.emote = null;
    }
    if (bot.swingTimer > 0) bot.swingTimer = Math.max(0, bot.swingTimer - dt);
    if (bot.hitFlash > 0) bot.hitFlash = Math.max(0, bot.hitFlash - dt);
    if (bot.attackCooldown > 0) bot.attackCooldown = Math.max(0, bot.attackCooldown - dt);
    if (bot.hopTimer > 0) bot.hopTimer = Math.max(0, bot.hopTimer - dt);
    if ((bot.teaTimer ?? 0) > 0) bot.teaTimer = Math.max(0, (bot.teaTimer ?? 0) - dt);
    if ((bot.forageCooldown ?? 0) > 0) bot.forageCooldown = Math.max(0, (bot.forageCooldown ?? 0) - dt);
    if ((bot.cryTimer ?? 0) > 0) bot.cryTimer = Math.max(0, (bot.cryTimer ?? 0) - dt);
    if ((bot.reactionTimer ?? 0) > 0) bot.reactionTimer = Math.max(0, (bot.reactionTimer ?? 0) - dt);
    if ((bot.petAnimalCooldown ?? 0) > 0) bot.petAnimalCooldown = Math.max(0, (bot.petAnimalCooldown ?? 0) - dt);
    if ((bot.rainAskCooldown ?? 0) > 0) bot.rainAskCooldown = Math.max(0, (bot.rainAskCooldown ?? 0) - dt);
    if ((bot.furnitureCooldown ?? 0) > 0) bot.furnitureCooldown = Math.max(0, (bot.furnitureCooldown ?? 0) - dt);
    if ((bot.worldThoughtCooldown ?? 0) > 0) bot.worldThoughtCooldown = Math.max(0, (bot.worldThoughtCooldown ?? 0) - dt);
    if ((bot.teaInviteCooldown ?? 0) > 0) bot.teaInviteCooldown = Math.max(0, (bot.teaInviteCooldown ?? 0) - dt);
    if ((bot.musicListenCooldown ?? 0) > 0) bot.musicListenCooldown = Math.max(0, (bot.musicListenCooldown ?? 0) - dt);
    if ((bot.kiteCooldown ?? 0) > 0) bot.kiteCooldown = Math.max(0, (bot.kiteCooldown ?? 0) - dt);
    if ((bot.receivedFlowerTimer ?? 0) > 0) {
      bot.receivedFlowerTimer = Math.max(0, (bot.receivedFlowerTimer ?? 0) - dt);
      if ((bot.receivedFlowerTimer ?? 0) <= 0) {
        bot.receivedFlowerId = null;
      }
    }
    bot.squashX += (1 - bot.squashX) * Math.min(1, dt * 10);
    bot.squashY += (1 - bot.squashY) * Math.min(1, dt * 10);

    // Decay AI bot hunger & thirst naturally
    const steppedNeeds = stepAiBotNeeds(bot.hunger ?? 20, bot.thirst ?? 20, dt, bot.activity);
    bot.hunger = steppedNeeds.hunger;
    bot.thirst = steppedNeeds.thirst;

    // Evaluate AI bot environmental temperature & exposure effects identically to the player!
    const botEnv = this.computeEntityEnvironment(
      bot.x,
      bot.y,
      bot.crawling ? 0.92 : 1.72,
      bot.armor,
      Boolean(bot.inWater)
    );
    const botBiome = botEnv.curBiome;
    const botCol = botEnv.ptx;
    const botHeadY = botEnv.headY;
    const botWeather = botEnv.regWeather;
    const botNearHeat = botEnv.nearHeatSource;
    const botSheltered = botEnv.sheltered;
    const botTemp = botEnv.temp;
    const botIsColdEnv = botTemp.state === 'cold';
    bot.isSheltered = botSheltered;
    bot.ambientTempState = botTemp.state;
    bot.ambientTempIntensity = botTemp.intensity;
    bot.ambientTempValue = Math.round((bot.ambientTempValue ?? 50) + (botTemp.value - (bot.ambientTempValue ?? 50)) * 0.25);

    const wasBotShivering = Boolean(bot.isShivering);
    const wasBotDizzy = Boolean(bot.isDizzy);
    if (this.mode === 'survival') {
      const botExp = stepExposureEffects({
        hotExposure: bot.hotExposure ?? bot.hotExposureSec ?? 0,
        coldExposure: bot.coldExposure ?? bot.coldExposureSec ?? 0,
        tempState: botTemp.state,
        season: this.season,
        daylight: getDaylightLevel(this.timeOfDay),
        inWater: Boolean(bot.inWater),
        inRain: this.weather === 'rain' || this.weather === 'thunder',
        dimension: this.currentDimension,
        sheltered: botSheltered,
        wearingWarmCoat: botEnv.wearingWarmCoat,
        wearingRaincoat: botEnv.wearingRaincoat,
        wearingCoolingCoat: botEnv.wearingCoolingCoat,
        dt,
      });
      let nextColdExp = botExp.coldExposure;
      let nextShiver = botExp.isShivering;
      let nextShiverLevel = botExp.shiverLevel;
      if ((bot.teaTimer ?? 0) > 0) {
        nextColdExp = Math.max(0, nextColdExp - dt * 4);
        nextShiver = false;
        nextShiverLevel = 0;
      }
      bot.hotExposure = botExp.hotExposure;
      bot.hotExposureSec = botExp.hotExposure;
      bot.coldExposure = nextColdExp;
      bot.coldExposureSec = nextColdExp;
      bot.isShivering = nextShiver;
      bot.shiverLevel = nextShiverLevel;
      bot.isDizzy = botExp.isDizzy;
      bot.dizzyLevel = botExp.dizzyLevel;

      if (!wasBotShivering && bot.isShivering) {
        bot.chatBubble = pickAiBotChatLine('cold_shiver', Math.random());
        bot.chatTimer = 4.2;
        this.spawnFloatingText(bot.x, bot.y - 2.1, 'Lạnh run 🥶', '#7dd3fc');
      }
      if (!wasBotDizzy && bot.isDizzy) {
        bot.chatBubble = 'Trời nóng quá đi, mình hơi chóng mặt rồi... 🥵';
        bot.chatTimer = 4.2;
        this.spawnFloatingText(bot.x, bot.y - 2.1, 'Chóng mặt 🥵', '#fb923c');
      }
      if (bot.isShivering && Math.random() < dt * 4.5) {
        this.spawnParticles(bot.x + bot.facing * 0.25, bot.y - 1.3, '#c8f0ff', 1, 0.8);
      }
      if (bot.isDizzy && Math.random() < dt * 3.5) {
        this.spawnParticles(bot.x + (Math.random() - 0.5) * 0.4, bot.y - 1.65, '#ffbe55', 1, 0.7);
      }

      if ((bot.teaTimer ?? 0) > 0) {
        bot.coldHypothermiaSec = Math.max(0, (bot.coldHypothermiaSec ?? 0) - dt * 4);
        bot.coldDamageTickTimer = 0;
      } else {
        const wasBotHypo = (bot.coldHypothermiaSec ?? 0) >= 30;
        const botHypo = stepColdHypothermia({
          hypothermiaTimer: bot.coldHypothermiaSec ?? 0,
          damageTickTimer: bot.coldDamageTickTimer ?? 0,
          tempState: botTemp.state,
          inWater: Boolean(bot.inWater),
          inRain: this.weather === 'rain' || this.weather === 'thunder',
          dimension: this.currentDimension,
          sheltered: botSheltered,
          wearingWarmCoat: botEnv.wearingWarmCoat,
          wearingRaincoat: botEnv.wearingRaincoat,
          dt,
        });
        bot.coldHypothermiaSec = botHypo.hypothermiaTimer;
        bot.coldDamageTickTimer = botHypo.damageTickTimer;
        bot.coldDamageTimer = botHypo.damageTickTimer;
        if (!wasBotHypo && botHypo.active) {
          this.spawnFloatingText(bot.x, bot.y - 2.15, 'Hạ thân nhiệt 🥶', '#7dd3fc');
        }
        if (botHypo.shouldDamage && !this.peaceful) {
          const def = bot.armor ? getArmorDefense(bot.armor) : 0;
          const dmg = computeIncomingDamage(botHypo.damage, def);
          bot.hp = Math.max(0, bot.hp - dmg);
          bot.hitFlash = 0.16;
          this.spawnFloatingText(bot.x, bot.y - 2.0, `-${dmg} Lạnh 🥶`, '#7dd3fc');
        }
      }
    } else {
      bot.hotExposure = 0;
      bot.hotExposureSec = 0;
      bot.coldExposure = 0;
      bot.coldExposureSec = 0;
      bot.coldHypothermiaSec = 0;
      bot.coldDamageTickTimer = 0;
      bot.coldDamageTimer = 0;
      bot.isDizzy = false;
      bot.dizzyLevel = 0;
      bot.isShivering = false;
      bot.shiverLevel = 0;
    }

    // Track player idle stillness (3 min -> curious check-in)
    if (bot.lastPlayerX === null || bot.lastPlayerY === null) {
      bot.lastPlayerX = this.player.x;
      bot.lastPlayerY = this.player.y;
    } else if (Math.hypot(this.player.x - bot.lastPlayerX, this.player.y - bot.lastPlayerY) > 0.35) {
      bot.lastPlayerX = this.player.x;
      bot.lastPlayerY = this.player.y;
      bot.playerStillTimer = 0;
      bot.curiousTriggered = false;
    } else {
      bot.playerStillTimer = (bot.playerStillTimer ?? 0) + dt;
    }

    if (shouldBotTriggerCurious(bot.playerStillTimer ?? 0, Boolean(bot.curiousTriggered))) {
      bot.curiousTriggered = true;
      bot.facing = this.player.x >= bot.x ? 1 : -1;
      bot.expression = 'surprised';
      bot.emote = 'wave';
      bot.emoteTimer = 2.6;
      bot.chatBubble = pickAiBotChatLine('curious_idle', Math.random());
      bot.chatTimer = 5.5;
      this.spawnFloatingText(bot.x, bot.y - 2.2, 'Bạn ổn không? 👀', '#fde047');
    }

    // Track time since last player interaction (10 min -> lonely/sad reaction)
    const noInteractSec = this.elapsed - (bot.lastPlayerInteractAt ?? 0);
    if (shouldBotTriggerSad(noInteractSec, Boolean(bot.sadTriggered))) {
      bot.sadTriggered = true;
      bot.expression = 'cry';
      bot.chatBubble = pickAiBotChatLine('sad_lonely', Math.random());
      bot.chatTimer = 6.5;
      this.spawnFloatingText(bot.x, bot.y - 2.2, 'Buồn quá đi... 😢', '#93c5fd');
    }

    // Keep bot nearby if player teleports or runs very far (unless set to 'stay' or sleeping separately)
    const distPlayer = Math.hypot(this.player.x - bot.x, this.player.y - bot.y);
    if (bot.command !== 'stay' && bot.activity !== 'sleep' && bot.activity !== 'tea_together' && distPlayer > 36) {
      const targetX = Math.max(2.5, Math.min(this.world.width - 2.5, this.player.x + (this.player.facing > 0 ? -2.2 : 2.2)));
      const txCol = Math.floor(targetX);
      let safeY = this.player.y;
      const basePy = Math.round(this.player.y);
      for (let dy = 0; dy <= 5; dy++) {
        const cy = basePy - dy;
        if (
          !this.isTileSolidForCollision(txCol, cy - 1) &&
          !this.isTileSolidForCollision(txCol, cy - 2) &&
          this.isTileSolidForCollision(txCol, cy)
        ) {
          safeY = cy;
          break;
        }
      }
      bot.x = targetX;
      bot.y = safeY;
      bot.vx = 0;
      bot.vy = 0;
      bot.onLadder = false;
      bot.sitting = false;
      bot.fishingActive = false;
      this.spawnParticles(bot.x, bot.y - 1.0, '#f9a8d4', 8, 2.5);
    }

    const isRaining =
      this.currentDimension === 'overworld' &&
      (this.weather === 'rain' ||
        this.weather === 'thunder' ||
        this.weather === 'snow' ||
        botWeather === 'rain' ||
        botWeather === 'thunder' ||
        botWeather === 'monsoon' ||
        botWeather === 'rainbow_shower');
    const getB = (tx: number, ty: number): BlockId => this.getBlockAt(tx, ty);
    const isVillageProtected = (tx: number, ty: number): boolean =>
      isProtectedVillageTile(tx, ty, this.world.villagePlan, 0);
    const botSulking = isAiBotSulking(bot.affection);

    // Check if player is standing outdoors in the rain -> AI Bot offers to shelter/share umbrella!
    const playerCol = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.x)));
    const playerHeadY = Math.floor(this.player.y - 1);
    const playerBiome = this.world.biomes[playerCol] ?? 'plains';
    const playerRegWeather =
      this.currentDimension === 'nether'
        ? 'clear'
        : resolveBiomeWeather(this.weather, playerBiome, this.season, this.timeOfDay);
    let playerOverheadSheltered = false;
    for (let dy = 1; dy <= 6; dy++) {
      if (inBounds(playerCol, playerHeadY - dy) && doesBlockWeather(this.getBlockAt(playerCol, playerHeadY - dy))) {
        playerOverheadSheltered = true;
        break;
      }
    }
    const isRealRainAtPlayer =
      this.currentDimension === 'overworld' &&
      (playerRegWeather === 'rain' ||
        playerRegWeather === 'thunder' ||
        playerRegWeather === 'monsoon' ||
        playerRegWeather === 'rainbow_shower');
    if (isRealRainAtPlayer && !playerOverheadSheltered) {
      this.playerOutdoorsRainSec += dt;
    } else {
      this.playerOutdoorsRainSec = Math.max(0, this.playerOutdoorsRainSec - dt * 2.0);
    }
    const playerWearingRaincoat = this.player.armor.chestplate?.id === 'raincoat';
    if (
      shouldBotOfferRainUmbrella({
        isRaining: isRealRainAtPlayer,
        playerSheltered: playerOverheadSheltered,
        playerWearingRaincoat,
        playerOutdoorsRainSec: this.playerOutdoorsRainSec,
        rainAskCooldown: bot.rainAskCooldown ?? 0,
        isSulking: botSulking,
        botSleeping: Boolean(bot.sleeping),
        distanceToPlayer: distPlayer,
      })
    ) {
      bot.rainAskCooldown = 50;
      bot.facing = this.player.x >= bot.x ? 1 : -1;
      bot.expression = 'surprised';
      bot.emote = 'wave';
      bot.emoteTimer = 3.2;
      bot.reactionTimer = 3.8;
      const askRainLine = pickAiBotChatLine('rain_umbrella', Math.random());
      bot.chatBubble = askRainLine;
      bot.chatTimer = 6.0;
      this.pushAiBotLogMessage('bot', askRainLine, 'rain_umbrella');
      this.spawnFloatingText(bot.x, bot.y - 2.2, 'Cần che mưa không? ☔', '#7dd3fc');
    }

    // Check hostile target: prioritize attacker that scared/hurt player, then nearby threats
    const playerScared =
      this.player.expression === 'cry' ||
      this.player.expression === 'surprised' ||
      this.player.hp < this.player.maxHp * 0.6;
    const protectSel =
      this.peaceful || botSulking
        ? { target: null as MobEntity | null, reason: null }
        : selectAiBotProtectTarget({
            mobs: this.mobs,
            playerX: this.player.x,
            playerY: this.player.y,
            botX: bot.x,
            botY: bot.y,
            playerScared,
            lastPlayerAttackerMobId: this.lastPlayerAttackerMobId,
            lastPlayerAttackedAt: this.lastPlayerAttackedAt,
            nowElapsed: this.elapsed,
            forcedTargetMobId: bot.attackTargetMobId ?? null,
          });
    const hostileTarget = protectSel.target;
    if (bot.attackTargetMobId !== null && bot.attackTargetMobId !== undefined) {
      const stillAlive = this.mobs.some((m) => m.id === bot.attackTargetMobId && m.deadTimer <= 0);
      if (!stillAlive) {
        bot.attackTargetMobId = null;
        if (bot.activity === 'attack_mob') {
          bot.activity = 'follow';
          bot.decisionTimer = 1.5;
        }
      }
    }

    // Check nearby friendly land animal for loving & petting
    let nearestAnimal: MobEntity | null = null;
    let bestAnimalDist = 10;
    for (const m of this.mobs) {
      if (m.deadTimer > 0 || !LAND_ANIMAL_KINDS.has(m.kind)) continue;
      const d = Math.hypot(m.x - bot.x, m.y - bot.y);
      if (d < bestAnimalDist) {
        bestAnimalDist = d;
        nearestAnimal = m;
      }
    }

    // Periodic smart decision refresh
    const fishPondNear = findFishPondSpotForBot(getB, bot.x, bot.y, this.mobs, 18);
    const furnitureNear = findNearestInteractiveFurniture(getB, bot.x, bot.y, 18);
    if (bot.command === 'follow' && bot.activity === 'fish' && distPlayer > 6.5) {
      bot.decisionTimer = Math.min(bot.decisionTimer, 0.15);
    }
    bot.decisionTimer -= dt;
    const isBusyRitual =
      bot.activity === 'tea_together' ||
      bot.activity === 'attack_mob' ||
      bot.activity === 'craft_request' ||
      bot.activity === 'gather_resource' ||
      bot.activity === 'break_block' ||
      bot.activity === 'village_farmer_loot' ||
      bot.activity === 'listen_music' ||
      bot.activity === 'fly_kite' ||
      bot.activity === 'sleep';
    const mbNow = audio.getMusicBoxState();
    const isMusicBoxAudible = Boolean(
      mbNow.playing &&
        mbNow.posX !== null &&
        mbNow.posY !== null &&
        Math.hypot(mbNow.posX - bot.x, mbNow.posY - bot.y) <= 26
    );
    if (
      isMusicBoxAudible &&
      !botSulking &&
      !bot.sleeping &&
      !isBusyRitual &&
      !hostileTarget &&
      bot.command !== 'stay' &&
      (bot.musicListenCooldown ?? 0) <= 0 &&
      bot.activity !== 'listen_music'
    ) {
      bot.decisionTimer = Math.min(bot.decisionTimer, 0.25);
    }
    if ((bot.decisionTimer <= 0 && !isBusyRitual) || (hostileTarget && bot.activity !== 'combat_assist' && bot.activity !== 'attack_mob' && bot.activity !== 'sleep')) {
      const treeSpot = findNearestTreeTrunkTile(getB, bot.x, bot.y, 20);
      const hasPendingTreePickupOrReplant =
        (bot.replantTargetX != null && bot.replantTargetY != null) ||
        Boolean(findNearestBotTreeDrop(this.drops, bot.x, bot.y, 14)) ||
        this.fallingTrees.some((ft) => Math.abs(ft.pivotX - bot.x) <= 10);
      const waterSpot = findNearestWaterFishingSpot(getB, bot.x, bot.y, 22);
      const shelterSpot =
        isRaining || botIsColdEnv ? findNearestRainShelterSpot(getB, bot.x, bot.y, 28) : null;
      const needCookFood =
        ((bot.hunger ?? 20) < 12 || this.player.hunger < 12) &&
        ((bot.rawFood ?? 0) > 0 || Boolean(fishPondNear) || Boolean(nearestAnimal));
      const botOwnsKiteDecision = countBotInventoryItem(botInv, 'kite') > 0;
      const nextAct = decideAiBotActivity({
        command: bot.command,
        isRaining,
        isColdOutdoors: botIsColdEnv && !botSheltered,
        isDuskOrNight: isKiteDuskOrNightTime(this.timeOfDay),
        hasHostileNear: Boolean(hostileTarget),
        hasTreeNear: Boolean(treeSpot),
        hasPendingTreePickupOrReplant,
        hasWaterNear: Boolean(waterSpot),
        hasFishPondNear: Boolean(fishPondNear),
        hasShelterNear: Boolean(shelterSpot),
        hasFriendlyAnimalNear: Boolean(nearestAnimal && (bot.petAnimalCooldown ?? 0) <= 0),
        hasFurnitureNear: Boolean(furnitureNear && (bot.furnitureCooldown ?? 0) <= 0),
        needCookFood,
        isSulking: botSulking,
        isSummerClear: this.season === 'summer' && !isRaining && this.currentDimension === 'overworld' && !botSheltered,
        ownsKite: botOwnsKiteDecision,
        kiteCooldown: bot.kiteCooldown ?? 0,
        isMusicBoxAudible,
        musicListenCooldown: bot.musicListenCooldown ?? 0,
        houseComplete: bot.houseComplete,
        distanceToPlayer: distPlayer,
        currentActivity: bot.activity,
        rng: Math.random(),
      });
      if (nextAct !== bot.activity) {
        bot.activity = nextAct;
        bot.fishingActive = false;
        bot.fishingHasBite = false;
        bot.sitting = false;
        bot.crawling = false;
        if (nextAct !== 'fly_kite' && bot.heldItemId === 'kite') {
          bot.heldItemId = null;
        }
        if (nextAct === 'listen_music') {
          bot.musicListenTimer = 0;
          bot.musicListenDuration = 14 + Math.random() * 8;
          bot.musicPraiseCooldown = 0;
          bot.lastMusicBoxTrackIdx = -1;
        }
        if (nextAct === 'fly_kite') {
          bot.kiteFlyTimer = 0;
          bot.kiteFlyDuration = 12 + Math.random() * 6;
          bot.heldItemId = 'kite';
          if (bot.chatTimer <= 0) {
            bot.chatBubble = 'Đứng ở đây thả diều đón gió thích thật đó! 🪁✨';
            bot.chatTimer = 3.8;
          }
        }
        if (nextAct === 'interact_furniture' && furnitureNear) {
          bot.furnitureTargetX = furnitureNear.x;
          bot.furnitureTargetY = furnitureNear.y;
          bot.furnitureTargetBlockId = furnitureNear.blockId;
        }
        if (nextAct === 'shelter_rain' && bot.chatTimer <= 0) {
          bot.chatBubble =
            botIsColdEnv && !isRaining
              ? pickAiBotChatLine('cold_shiver', Math.random())
              : shelterSpot?.isTreeCanopy
                ? pickAiBotChatLine('shelter_rain_tree', Math.random())
                : pickAiBotChatLine('shelter_rain', Math.random());
          bot.chatTimer = 3.8;
        } else if (nextAct === 'combat_assist' && bot.chatTimer <= 0) {
          bot.chatBubble = pickAiBotChatLine('combat', Math.random());
          bot.chatTimer = 3.2;
        } else if (nextAct === 'playful_hop' && bot.chatTimer <= 0 && Math.random() < 0.55) {
          bot.chatBubble = pickAiBotChatLine('playful', Math.random());
          bot.chatTimer = 3.0;
        } else if (nextAct === 'emote_interact') {
          bot.emote = Math.random() < 0.5 ? 'wave' : 'dance';
          bot.emoteTimer = 2.4;
          bot.expression = 'happy';
          if (bot.chatTimer <= 0) {
            bot.chatBubble = pickAiBotChatLine('interact', Math.random());
            bot.chatTimer = 3.2;
          }
        }
      }
      bot.decisionTimer = nextAct === 'combat_assist' ? 0.5 : nextAct === 'listen_music' || nextAct === 'fly_kite' ? 2.5 : 3.4 + Math.random() * 2.5;
    }

    let desiredVx = 0;
    const botGroundBlock = this.getBlockAt(Math.floor(bot.x), Math.floor(bot.y + 0.08));
    const speedSpec = computeAiBotMoveSpeed({
      baseSpeed: PLAYER_SPEED,
      isCreative: this.mode === 'creative',
      playerSprinting: Boolean(this.player.isSprinting),
      distanceToPlayer: distPlayer,
      activity: bot.activity,
      isShivering: Boolean(bot.isShivering),
      isDizzy: Boolean(bot.isDizzy),
      crawling: Boolean(bot.crawling),
      inWater: Boolean(bot.inWater),
      onGround: bot.onGround,
      groundBlock: botGroundBlock,
    });
    const moveSpeed = speedSpec.speed;
    bot.isSprinting = speedSpec.isSprinting;

    let navTargetX: number | null = null;
    let navTargetY: number | null = null;
    const moveTowardsX = (tx: number, stopDist = 0.8, ty?: number) => {
      navTargetX = tx;
      if (ty !== undefined) navTargetY = ty;
      const dx = tx - bot.x;
      if (Math.abs(dx) > stopDist) {
        desiredVx = Math.sign(dx) * moveSpeed;
        bot.facing = dx >= 0 ? 1 : -1;
        return false;
      }
      return true;
    };

    const giveBonusItem = (itemId: string, count: number, note: string) => {
      const leftover = addItemToInventory(this.player.inventory, itemId, count);
      if (leftover > 0) {
        this.drops.push({
          id: this.nextEntityId++,
          x: this.player.x,
          y: this.player.y - 0.8,
          vx: (Math.random() - 0.5) * 1.5,
          vy: -3.2,
          item: { id: itemId, count: leftover },
          age: 0,
          pickupDelay: 0.4,
        });
      }
      this.spawnFloatingText(bot.x, bot.y - 2.0, note, '#fde68a');
    };

    if (bot.autoChatCooldown && bot.autoChatCooldown > 0) {
      bot.autoChatCooldown = Math.max(0, bot.autoChatCooldown - dt);
    }
    if (
      bot.command === 'auto' &&
      (bot.autoChatCooldown ?? 0) <= 0 &&
      !botSulking &&
      !bot.sleeping &&
      bot.chatTimer <= 0 &&
      bot.activity !== 'combat_assist' &&
      bot.activity !== 'attack_mob' &&
      bot.activity !== 'tea_together' &&
      distPlayer < 16
    ) {
      bot.autoChatCooldown = 16 + Math.random() * 10;
      bot.chatBubble = bot.heldItemId === 'kite'
        ? pickBabyKiteLine(Math.random()).replace('con', 'mình').replace('Bác', 'Cậu')
        : pickAutoSightseeingLine(Math.random());
      bot.chatTimer = 4.6;
      bot.expression = 'happy';
      bot.emote = Math.random() < 0.5 ? 'wave' : 'heart';
      bot.emoteTimer = 2.0;
    }

    if (
      (bot.worldThoughtCooldown ?? 0) <= 0 &&
      !botSulking &&
      !bot.sleeping &&
      bot.chatTimer <= 0 &&
      bot.activity !== 'combat_assist' &&
      bot.activity !== 'attack_mob' &&
      bot.activity !== 'tea_together' &&
      distPlayer < 14
    ) {
      bot.worldThoughtCooldown = 20 + Math.random() * 14;
      let nearFlower = false;
      for (let fx = botCol - 4; fx <= botCol + 4 && !nearFlower; fx++) {
        for (let fy = botHeadY - 2; fy <= botHeadY + 2; fy++) {
          if (!inBounds(fx, fy)) continue;
          const fb = this.getBlockAt(fx, fy);
          if (fb === BlockId.FLOWER_RED || fb === BlockId.FLOWER_YELLOW || fb === BlockId.FLOWER_POT) {
            nearFlower = true;
            break;
          }
        }
      }
      let nearBabyAnimal = false;
      for (const m of this.mobs) {
        if (m.deadTimer > 0 || !LAND_ANIMAL_KINDS.has(m.kind) || !m.isBaby) continue;
        if (Math.hypot(m.x - bot.x, m.y - bot.y) <= 9) {
          nearBabyAnimal = true;
          break;
        }
      }
      const dl = Math.max(0, Math.sin(this.timeOfDay * Math.PI * 2) * 0.5 + 0.5);
      const thought = pickChildlikeWorldThought(
        {
          biome: botBiome,
          season: this.season,
          weather: botWeather,
          daylight: dl,
          nearFlower,
          nearBabyAnimal,
          nearWater: Boolean(fishPondNear),
          nearCampfire: botNearHeat,
          nearHouse: Boolean(furnitureNear),
          hasHostileNear: Boolean(hostileTarget),
          isShivering: Boolean(bot.isShivering),
          affection: bot.affection,
          botName: bot.name,
        },
        Math.random()
      );
      bot.chatBubble = thought.text;
      bot.chatTimer = 5.2;
      bot.expression = thought.expression;
      bot.emote = thought.emote;
      bot.emoteTimer = 2.4;
      bot.reactionTimer = 3.2;
      if (thought.shouldHop && bot.onGround) {
        bot.vy = -8.4;
        bot.squashX = 0.86;
        bot.squashY = 1.18;
      }
    }

    if (
      bot.activity !== 'fish' &&
      bot.activity !== 'interact_furniture' &&
      bot.activity !== 'tea_together' &&
      bot.activity !== 'listen_music'
    ) {
      bot.sitting = false;
      const headBlockedHere =
        this.isTileSolidForCollision(Math.floor(bot.x - 0.28), Math.floor(bot.y - 1.35)) ||
        this.isTileSolidForCollision(Math.floor(bot.x + 0.28), Math.floor(bot.y - 1.35));
      if (!headBlockedHere) {
        bot.crawling = false;
      }
    }
    if (bot.activity !== 'fly_kite' && bot.heldItemId === 'kite') {
      bot.heldItemId = null;
    }

    if (botSulking) {
      desiredVx = 0;
      bot.sitting = false;
      bot.fishingActive = false;
      bot.facing = this.player.x >= bot.x ? -1 : 1;
      bot.expression = (bot.cryTimer ?? 0) > 0 ? 'cry' : 'pout';
    } else if (bot.activity === 'stay') {
      desiredVx = 0;
      bot.facing = this.player.x >= bot.x ? 1 : -1;
      bot.expression = getAiBotMoodExpression({
        hasHostileNear: Boolean(hostileTarget),
        isDrinkingTea: (bot.teaTimer ?? 0) > 0,
        isCrying: (bot.cryTimer ?? 0) > 0,
        isShivering: Boolean(bot.isShivering),
        isSadLonely: Boolean(bot.sadTriggered),
        isHungryOrThirsty: (bot.hunger ?? 20) < 8 || (bot.thirst ?? 20) < 8,
        isRaining,
        isCurious: Boolean(bot.curiousTriggered),
        recentPositiveInteract: noInteractSec < 15,
      });
    } else if (bot.activity === 'village_farmer_loot') {
      if (!bot.villageGatherDone) {
        // Locate nearest farmer villager, falling back to nearest village structure or farm
        let targetX: number | null = null;
        let bestDist = Infinity;
        for (const m of this.mobs) {
          if (m.deadTimer > 0 || m.kind !== 'villager') continue;
          const d = Math.hypot(m.x - bot.x, m.y - bot.y);
          const weight = m.profession === 'farmer' ? d * 0.65 : d;
          if (weight < bestDist) {
            bestDist = weight;
            targetX = m.x;
          }
        }
        if (targetX === null && this.world.structures && this.world.structures.length > 0) {
          for (const st of this.world.structures) {
            if (st.kind !== 'village') continue;
            const d = Math.abs(st.x - bot.x);
            if (d < bestDist) {
              bestDist = d;
              targetX = st.x;
            }
          }
        }
        if (targetX === null) {
          targetX = this.world.villageX ?? this.player.x;
        }
        const arrivedFarm = moveTowardsX(targetX, 1.38, this.player.y);
        if (arrivedFarm) {
          desiredVx = 0;
          bot.facing = targetX >= bot.x ? 1 : -1;
          bot.villageGatherTimer = (bot.villageGatherTimer ?? 0) + dt;
          if (bot.swingTimer <= 0) bot.swingTimer = 0.35;
          bot.expression = 'happy';
          if (Math.random() < dt * 4) {
            this.spawnParticles(bot.x + bot.facing * 0.6, bot.y - 1.1, '#fde047', 1, 1.8);
          }
          if (bot.villageGatherTimer >= 1.5) {
            bot.villageGatherDone = true;
            bot.villageGatherTimer = 0;
            bot.chatBubble = 'Xin được nguyên liệu của bác nông dân rồi! Đang mang về cho bạn nè~';
            bot.chatTimer = 4.0;
          }
        }
      } else {
        const backToPlayer = moveTowardsX(this.player.x, 1.35, this.player.y);
        if (backToPlayer) {
          desiredVx = 0;
          bot.villageGatherDone = false;
          bot.villageGatherTimer = 0;
          giveBonusItem('wheat', 4, '+4 Lúa mì');
          giveBonusItem('carrot', 2, '+2 Cà rốt');
          giveBonusItem('potato', 2, '+2 Khoai tây');
          giveBonusItem('bread', 2, '+2 Bánh mì');
          giveBonusItem('wheat_seeds', 3, '+3 Hạt giống');
          bot.affection = adjustAiBotAffection(bot.affection, 3);
          bot.emote = 'heart';
          bot.emoteTimer = 2.4;
          bot.expression = 'heart';
          bot.chatBubble = 'Mình mang lúa mì, cà rốt, khoai tây, bánh mì và hạt giống từ bác nông dân về rồi nè! 🌾';
          bot.chatTimer = 5.0;
          this.spawnParticles(this.player.x, this.player.y - 1.3, '#fde047', 12, 3.0);
          bot.activity = 'follow';
          bot.decisionTimer = 4.0;
        }
      }
    } else if (bot.activity === 'break_block') {
      const btx = bot.breakTargetX ?? null;
      const bty = bot.breakTargetY ?? null;
      const bId = bot.breakTargetBlockId ?? null;
      const distFromBot = btx !== null && bty !== null ? Math.hypot(btx + 0.5 - bot.x, bty + 0.5 - bot.y) : Infinity;
      const actualBlk = btx !== null && bty !== null && inBounds(btx, bty) ? this.getBlockAt(btx, bty) : BlockId.AIR;
      if (btx === null || bty === null || bId === null || actualBlk !== bId || actualBlk === BlockId.BEDROCK || distFromBot > 11.5) {
        bot.breakTargetX = null;
        bot.breakTargetY = null;
        bot.breakTargetBlockId = null;
        bot.breakTargetName = null;
        bot.breakTimer = 0;
        bot.activity = 'follow';
        bot.decisionTimer = 2.0;
      } else {
        const distTile = Math.hypot(btx + 0.5 - bot.x, bty + 0.5 - (bot.y - 0.9));
        if (distTile > 2.4) {
          moveTowardsX(btx + 0.5, 1.3, bty + 1);
        } else {
          desiredVx = 0;
          bot.facing = btx + 0.5 >= bot.x ? 1 : -1;
          const reqTool = getRequiredToolForBlock(actualBlk) ?? 'pickaxe';
          bot.heldItemId = selectBestBotTool(botInv, reqTool);
          bot.breakTimer = (bot.breakTimer ?? 0) + dt;
          if (bot.swingTimer <= 0) bot.swingTimer = 0.25;
          if (Math.random() < dt * 8) {
            this.spawnParticles(btx + 0.5, bty + 0.5, '#d6c2a0', 1, 2.2);
          }
          if (bot.breakTimer >= 0.65) {
            const def = BLOCK_DEFS[actualBlk];
            const dropId = def?.drop ?? null;
            const blkName = bot.breakTargetName ?? def?.name ?? 'block';
            this.world.tiles[tileIndex(btx, bty)] = BlockId.AIR;
            this.syncTileUpdate(btx, bty, BlockId.AIR);
            audio.blockBreak(getBlockSoundMaterial(actualBlk));
            this.spawnParticles(btx + 0.5, bty + 0.5, '#cbd5e1', 10, 3.2);
            if (dropId && ITEM_DEFS[dropId]) {
              giveBonusItem(dropId, 1, `+1 ${ITEM_DEFS[dropId].name}`);
            }
            bot.chatBubble = `Mình phá xong đúng khối ${blkName} cho bạn rồi nhé! ✨`;
            bot.chatTimer = 4.2;
            bot.affection = adjustAiBotAffection(bot.affection, 2);
            bot.breakTargetX = null;
            bot.breakTargetY = null;
            bot.breakTargetBlockId = null;
            bot.breakTargetName = null;
            bot.breakTimer = 0;
            bot.activity = 'follow';
            bot.decisionTimer = 3.0;
          }
        }
      }
    } else if (bot.activity === 'interact_furniture') {
      let fTx = bot.furnitureTargetX ?? null;
      let fTy = bot.furnitureTargetY ?? null;
      let fBlock = fTx !== null && fTy !== null ? this.getBlockAt(fTx, fTy) : BlockId.AIR;
      if (!isInteractiveFurnitureBlock(fBlock)) {
        const refind = furnitureNear ?? findNearestInteractiveFurniture(getB, bot.x, bot.y, 18);
        if (refind) {
          fTx = refind.x;
          fTy = refind.y;
          fBlock = refind.blockId;
          bot.furnitureTargetX = fTx;
          bot.furnitureTargetY = fTy;
          bot.furnitureTargetBlockId = fBlock;
        }
      }
      if (fTx !== null && fTy !== null && isInteractiveFurnitureBlock(fBlock)) {
        const restingInFurniture = (bot.sitting || bot.crawling) && (bot.furnitureCooldown ?? 0) > 7;
        const arrivedF = restingInFurniture ? true : moveTowardsX(fTx + 0.5, 1.15);
        if (arrivedF) {
          desiredVx = 0;
          bot.facing = fTx + 0.5 >= bot.x ? 1 : -1;
          if ((bot.furnitureCooldown ?? 0) <= 0) {
            if (!this.world.furnitureStates) this.world.furnitureStates = {};
            const fKey = `${fTx},${fTy}`;
            const curSt = this.world.furnitureStates[fKey] ?? 0;
            const nextSt =
              fBlock === BlockId.FRIDGE
                ? 1
                : fBlock === BlockId.ELECTRIC_KETTLE
                  ? (curSt + 1) % 4
                  : resolveNextFurnitureState(fBlock, curSt);
            if (fBlock !== BlockId.CHEST && fBlock !== BlockId.BARREL && fBlock !== BlockId.CRAFTING_TABLE && fBlock !== BlockId.FURNACE && fBlock !== BlockId.CAMPFIRE && fBlock !== BlockId.BED && fBlock !== BlockId.JUKEBOX) {
              this.world.furnitureStates[fKey] = nextSt;
            }
            if (fBlock === BlockId.JUKEBOX) {
              // Music Box tracks can ONLY be changed manually by the player clicking the box and pressing ↪️.
            }
            const meta = getAiBotFurnitureInteractionMeta(fBlock, nextSt);
            if (meta.shouldLie) {
              bot.x = fTx + 0.5;
              bot.y = fTy + meta.sitOffsetY;
              bot.vx = 0;
              bot.vy = 0;
              bot.crawling = true;
              bot.sitting = false;
              bot.sleeping = false;
            } else if (meta.shouldSit) {
              bot.x = fTx + 0.5;
              bot.y = fTy + meta.sitOffsetY;
              bot.vx = 0;
              bot.vy = 0;
              bot.sitting = true;
              bot.crawling = false;
            }
            if (meta.healHp > 0) bot.hp = Math.min(bot.maxHp, bot.hp + meta.healHp);
            if (meta.gainHunger > 0) bot.hunger = Math.min(20, (bot.hunger ?? 20) + meta.gainHunger);
            if (meta.gainThirst > 0) bot.thirst = Math.min(20, (bot.thirst ?? 20) + meta.gainThirst);
            if (meta.clearCold) {
              bot.coldExposureSec = 0;
              bot.isShivering = false;
            }
            bot.expression = meta.expression;
            bot.emote = meta.emote;
            bot.emoteTimer = 2.6;
            bot.reactionTimer = 3.2;
            bot.swingTimer = 0.28;
            bot.chatBubble = meta.speech;
            bot.chatTimer = 4.6;
            bot.furnitureCooldown = 14;
            bot.decisionTimer = 4.5;
            this.spawnParticles(fTx + 0.5, fTy + 0.4, meta.particleColor, 9, 2.5);
            if (meta.soundKind === 'water') audio.waterSplash(0.5);
            else if (meta.soundKind === 'chest') audio.chestOpen();
            else audio.uiClick();
          }
        }
      } else {
        bot.decisionTimer = 0.1;
      }
    } else if (bot.activity === 'tea_together') {
      const seatX = bot.teaSeatX ?? this.player.x + 1.15;
      const seatY = bot.teaSeatY ?? this.player.y;
      const pSeatX = bot.teaPlayerSeatX ?? this.player.x;
      const pSeatY = bot.teaPlayerSeatY ?? this.player.y;
      const tableX = bot.teaTableX ?? (seatX + pSeatX) * 0.5;
      const tableY = bot.teaTableY ?? (seatY + pSeatY) * 0.5;
      if (bot.teaPhase === 'seek_seat' || !bot.teaPhase) {
        bot.heldItemId = 'electric_kettle';
        const arrivedSeat = moveTowardsX(seatX, 0.55);
        if (arrivedSeat) {
          desiredVx = 0;
          bot.x = seatX;
          bot.y = seatY;
          bot.vx = 0;
          bot.vy = 0;
          bot.sitting = true;
          bot.facing = tableX >= seatX ? 1 : -1;
          bot.teaPhase = 'waiting_player';
          bot.teaRitualTimer = 0;
          bot.expression = 'happy';
          bot.emote = 'wave';
          bot.emoteTimer = 2.4;
          bot.chatBubble = 'Mình ngồi sẵn rồi nè! Cậu ngồi xuống ghế kia rồi mình rót trà nha 🍵♥';
          bot.chatTimer = 5.5;
          this.showToast(`Ngồi xuống ghế đối diện để uống trà cùng ${bot.name} nhé!`);
        }
      } else if (bot.teaPhase === 'waiting_player') {
        desiredVx = 0;
        bot.x = seatX;
        bot.y = seatY;
        bot.vx = 0;
        bot.vy = 0;
        bot.sitting = true;
        bot.facing = tableX >= seatX ? 1 : -1;
        bot.heldItemId = 'electric_kettle';
        bot.expression = 'happy';
        bot.teaRitualTimer = (bot.teaRitualTimer ?? 0) + dt;
        const teaWait = shouldBotWaitForTeaPlayer({
          teaPhase: bot.teaPhase,
          playerSitting: Boolean(this.player.sitting),
          playerDistToSeat: Math.hypot(this.player.x - pSeatX, this.player.y - pSeatY),
          playerDistToTable: Math.hypot(this.player.x - tableX, this.player.y - tableY),
        });
        if (teaWait.shouldStartPouring) {
          this.player.x = pSeatX;
          this.player.y = pSeatY;
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.facing = tableX >= pSeatX ? 1 : -1;
          bot.teaPhase = 'pouring';
          bot.teaRitualTimer = 0;
          bot.expression = 'happy';
          bot.emote = 'sparkle';
          bot.emoteTimer = 2.2;
          bot.chatBubble = 'Cậu ngồi rồi nè! Để mình rót trà thơm vào ly cho hai đứa nha~ 🍵';
          bot.chatTimer = 3.0;
          const sp = computeSpatialAudio(bot.x - this.player.x, bot.y - this.player.y, 18);
          audio.teaPour(sp.pan, Math.max(0.45, sp.volume));
        }
      } else if (bot.teaPhase === 'pouring') {
        desiredVx = 0;
        bot.vx = 0;
        bot.vy = 0;
        bot.sitting = true;
        bot.facing = tableX >= seatX ? 1 : -1;
        bot.heldItemId = 'electric_kettle';
        bot.teaRitualTimer = (bot.teaRitualTimer ?? 0) + dt;
        if (Math.random() < dt * 8) {
          this.spawnParticles(tableX + (Math.random() - 0.5) * 0.25, tableY - 0.85, '#fef3c7', 1, 1.4);
        }
        if ((bot.teaRitualTimer ?? 0) >= 2.6) {
          bot.teaPhase = 'sipping';
          bot.teaRitualTimer = 0;
          bot.teaTimer = 4.0;
          bot.heldItemId = 'boiled_water_cup';
          bot.expression = 'happy';
          bot.emote = 'heart';
          bot.emoteTimer = 3.0;
          bot.chatBubble = 'Rót xong rồi nè! Nâng ly uống trà ấm với gương mặt thật vui nhé ♥🍵';
          bot.chatTimer = 4.0;
          this.player.expression = 'happy';
          this.player.emote = 'heart';
          this.player.emoteTimer = 3.0;
          this.player.kettleAnimPhase = 'drink';
          this.player.kettleAnimTimer = 4.0;
        }
      } else if (bot.teaPhase === 'sipping') {
        desiredVx = 0;
        bot.vx = 0;
        bot.vy = 0;
        bot.sitting = true;
        bot.facing = tableX >= seatX ? 1 : -1;
        bot.heldItemId = 'boiled_water_cup';
        bot.expression = 'happy';
        if (this.player.sitting) {
          this.player.expression = 'happy';
        }
        bot.teaRitualTimer = (bot.teaRitualTimer ?? 0) + dt;
        if (Math.random() < dt * 4) {
          this.spawnParticles(bot.x + bot.facing * 0.3, bot.y - 1.15, '#ffedd5', 1, 1.2);
          this.spawnParticles(this.player.x + this.player.facing * 0.3, this.player.y - 1.15, '#ffedd5', 1, 1.2);
        }
        if ((bot.teaRitualTimer ?? 0) >= 4.0) {
          bot.teaPhase = null;
          bot.teaRitualTimer = 0;
          bot.teaTimer = 0;
          bot.sitting = false;
          this.player.sitting = false;
          this.player.kettleAnimPhase = null;
          this.player.kettleAnimTimer = 0;
          bot.thirst = Math.min(20, (bot.thirst ?? 20) + 12);
          bot.hp = Math.min(bot.maxHp, bot.hp + 4);
          bot.coldExposureSec = 0;
          bot.isShivering = false;
          this.player.thirst = Math.min(MAX_THIRST, this.player.thirst + 12);
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 4);
          this.player.isShivering = false;
          this.unlockAchievement('cozy_tea');
          bot.affection = adjustAiBotAffection(bot.affection, 8);
          bot.expression = 'happy';
          bot.emote = 'heart';
          bot.emoteTimer = 2.8;
          bot.chatBubble = 'Trà ấm ngon quá đi! Thư giãn uống trà với cậu vui lắm luôn ♥';
          bot.chatTimer = 4.6;
          this.spawnParticles(bot.x, bot.y - 1.4, '#fda4af', 9, 2.5);
          this.spawnParticles(this.player.x, this.player.y - 1.4, '#fde68a', 9, 2.5);
          this.spawnFloatingText(this.player.x, this.player.y - 2.1, '+12 💧 +4 HP ♥', '#fde68a');
          bot.activity = 'follow';
          bot.heldItemId = null;
          bot.decisionTimer = 4.0;
        }
      }
    } else if ((bot.activity === 'combat_assist' || bot.activity === 'attack_mob') && hostileTarget) {
      bot.heldItemId = 'iron_sword';
      bot.expression = 'pout';
        const arrived = moveTowardsX(hostileTarget.x, 1.65, hostileTarget.y);
      if (arrived && bot.attackCooldown <= 0) {
        bot.attackCooldown = 0.6;
        bot.swingTimer = 0.25;
        hostileTarget.hp -= 5;
        hostileTarget.hitFlash = 0.18;
        hostileTarget.vx = Math.sign(hostileTarget.x - bot.x || 1) * 4.5;
        hostileTarget.vy = -4.2;
        if (hostileTarget.hostile || isTameableAnimal(hostileTarget.kind)) {
          hostileTarget.angry = true;
        }
        this.spawnParticles(hostileTarget.x, hostileTarget.y - 0.8, '#ff7b7b', 8, 3.0);
        if (hostileTarget.hp <= 0) {
          hostileTarget.deadTimer = 0.45;
          if (this.lastPlayerAttackerMobId === hostileTarget.id) {
            this.lastPlayerAttackerMobId = null;
          }
          if (bot.attackTargetMobId === hostileTarget.id) {
            bot.attackTargetMobId = null;
            if (bot.activity === 'attack_mob') {
              bot.activity = 'follow';
              bot.decisionTimer = 1.5;
            }
          }
          bot.affection = adjustAiBotAffection(bot.affection, 2.5);
          this.spawnFloatingText(bot.x, bot.y - 2.1, 'Bảo vệ bạn +2.5♥', '#f9a8d4');
        }
      }
    } else if (bot.activity === 'pet_animal' && nearestAnimal) {
      const arrived = moveTowardsX(nearestAnimal.x, 1.15, nearestAnimal.y);
      if (arrived) {
        bot.facing = nearestAnimal.x >= bot.x ? 1 : -1;
        bot.expression = 'heart';
        bot.emote = 'heart';
        bot.emoteTimer = 1.6;
        if (bot.swingTimer <= 0) bot.swingTimer = 0.25;
        nearestAnimal.petHappyTimer = 1.8;
        nearestAnimal.vx = 0;
        if ((bot.petAnimalCooldown ?? 0) <= 0) {
          bot.petAnimalCooldown = 14;
          bot.reactionTimer = 3.0;
          bot.chatBubble = pickAiBotChatLine('pet_animal', Math.random());
          bot.chatTimer = 4.0;
          bot.affection = adjustAiBotAffection(bot.affection, 1.5);
          this.spawnParticles(nearestAnimal.x, nearestAnimal.y - nearestAnimal.h * 0.85, '#ff5c8a', 9, 3.0);
          this.spawnParticles(bot.x, bot.y - 1.35, '#ff8fb8', 5, 2.2);
          this.spawnFloatingText(nearestAnimal.x, nearestAnimal.y - nearestAnimal.h - 0.3, '♥ Thương bé!', '#ff9ebb');
        }
      }
    } else if (bot.activity === 'listen_music') {
      const mb = audio.getMusicBoxState();
      if (!mb.playing || mb.posX === null || mb.posY === null || Math.hypot(mb.posX - bot.x, mb.posY - bot.y) > 28) {
        bot.sitting = false;
        bot.musicListenTimer = 0;
        bot.activity = 'wander';
        bot.decisionTimer = 2.0;
        if (!mb.playing && bot.chatTimer <= 0) {
          bot.chatBubble = 'Nhạc tắt rồi hả cậu? Mình đứng dậy đi chơi tiếp nhé! ♪';
          bot.chatTimer = 3.2;
        }
      } else {
        // Prefer sitting near the Music Box (on a nearby chair/sofa if available, otherwise beside the box)
        let sitTargetX = mb.posX + (bot.x >= mb.posX ? 1.8 : -1.8);
        let sitTargetY = mb.posY + 0.5;
        for (let dx = -3; dx <= 3; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            const cx = Math.floor(mb.posX) + dx;
            const cy = Math.floor(mb.posY) + dy;
            if (!inBounds(cx, cy)) continue;
            const blk = this.getBlockAt(cx, cy);
            if (blk === BlockId.CHAIR || blk === BlockId.SOFA) {
              sitTargetX = cx + 0.5;
              sitTargetY = cy + 1;
              break;
            }
          }
        }
        const arrivedMusic = moveTowardsX(sitTargetX, 0.9, sitTargetY);
        if (arrivedMusic || bot.sitting) {
          desiredVx = 0;
          bot.vx = 0;
          bot.sitting = true;
          bot.crawling = false;
          bot.facing = mb.posX >= bot.x ? 1 : -1;
          bot.expression = 'happy';
          if ((bot.musicListenTimer ?? 0) === 0) {
            bot.musicListenDuration = 14 + Math.random() * 8;
            bot.musicPraiseCooldown = 0;
            bot.lastMusicBoxTrackIdx = mb.trackIndex;
          }
          if (bot.lastMusicBoxTrackIdx !== mb.trackIndex) {
            bot.lastMusicBoxTrackIdx = mb.trackIndex;
            bot.musicPraiseCooldown = Math.min(bot.musicPraiseCooldown ?? 0, 0.3);
          }
          bot.musicListenTimer = (bot.musicListenTimer ?? 0) + dt;
          bot.musicPraiseCooldown = Math.max(0, (bot.musicPraiseCooldown ?? 0) - dt);
          const mbTracks = audio.getMusicBoxTracks();
          const track = mbTracks[mb.trackIndex] ?? mbTracks[0];
          if ((bot.musicPraiseCooldown ?? 0) <= 0 && track) {
            bot.musicPraiseCooldown = 7.5;
            bot.chatBubble = pickAiBotMusicPraiseLine(track.title, Math.random());
            bot.chatTimer = 4.6;
            bot.emote = Math.random() < 0.55 ? 'heart' : 'sparkle';
            bot.emoteTimer = 2.4;
            bot.affection = adjustAiBotAffection(bot.affection, 0.8);
          }
          if (Math.random() < dt * 2.4 && track) {
            this.spawnParticles(bot.x + (Math.random() - 0.5) * 0.6, bot.y - 1.55, track.color, 1, 1.5);
          }
          if ((bot.musicListenTimer ?? 0) >= (bot.musicListenDuration ?? 16)) {
            bot.sitting = false;
            bot.musicListenTimer = 0;
            bot.musicListenCooldown = 28;
            bot.chatBubble = pickAiBotMusicBoredLine(Math.random());
            bot.chatTimer = 4.2;
            bot.emote = 'wave';
            bot.emoteTimer = 1.8;
            bot.activity = 'wander';
            bot.strollTimer = 0;
            bot.decisionTimer = 3.5;
          }
        }
      }
    } else if (bot.activity === 'shelter_rain') {
      const sh = findNearestRainShelterSpot(getB, bot.x, bot.y, 28);
      if (sh) {
        const arrivedShelter = moveTowardsX(sh.x, 0.55, sh.y);
        if (arrivedShelter) {
          desiredVx = 0;
          bot.vx = 0;
          bot.facing = this.player.x >= bot.x ? 1 : -1;
          bot.expression = bot.isShivering ? 'pout' : 'happy';
        } else {
          bot.expression = bot.isShivering ? 'pout' : 'sleepy';
        }
      } else {
        moveTowardsX(this.player.x - 1.5, 1.2, this.player.y);
        bot.expression = bot.isShivering ? 'pout' : 'sleepy';
      }
    } else if (bot.activity === 'chop_wood') {
      bot.heldItemId = selectBestBotTool(botInv, 'axe');
      if ((bot.cryTimer ?? 0) <= 0 && (bot.reactionTimer ?? 0) <= 0) bot.expression = 'happy';
      const nearTreeDrop = findNearestBotTreeDrop(this.drops, bot.x, bot.y, 14);
      const nearFallingTree = this.fallingTrees.find((ft) => Math.abs(ft.pivotX - bot.x) <= 10);
      if (nearTreeDrop) {
        moveTowardsX(nearTreeDrop.x, 0.75, nearTreeDrop.y);
        if (Math.hypot(nearTreeDrop.x - bot.x, nearTreeDrop.y - (bot.y - 0.8)) < 1.45) {
          const leftover = addBotInventoryItem(botInv, nearTreeDrop.item.id, nearTreeDrop.item.count);
          const picked = nearTreeDrop.item.count - leftover;
          if (picked > 0) {
            syncBotCollectedCountersFromInventory(bot);
            audio.pickup();
            this.spawnFloatingText(bot.x, bot.y - 2.0, `+${picked} Túi Bot`, '#93c5fd');
            const dropIdx = this.drops.indexOf(nearTreeDrop);
            if (dropIdx >= 0) {
              if (leftover <= 0) this.drops.splice(dropIdx, 1);
              else nearTreeDrop.item.count = leftover;
            }
          }
        }
      } else if (nearFallingTree) {
        desiredVx = 0;
        bot.facing = nearFallingTree.pivotX + 0.5 >= bot.x ? 1 : -1;
      } else if (bot.replantTargetX != null && bot.replantTargetY != null) {
        const rx = bot.replantTargetX;
        const ry = bot.replantTargetY;
        const validSoil = findTreeSoilReplantPos(rx, ry + 1, getB);
        if (!inBounds(rx, ry) || Math.hypot(rx - bot.x, ry - bot.y) > 16 || !validSoil) {
          bot.replantTargetX = null;
          bot.replantTargetY = null;
        } else {
          const arrivedReplant = moveTowardsX(rx + 0.5, 1.8, ry + 1);
          if (arrivedReplant) {
            if (this.getBlockAt(rx, ry) === BlockId.AIR) {
              if (countBotInventoryItem(botInv, 'sapling') > 0) {
                consumeBotInventoryItem(botInv, 'sapling', 1);
              }
              this.world.tiles[tileIndex(rx, ry)] = BlockId.SAPLING;
              this.syncTileUpdate(rx, ry, BlockId.SAPLING);
              if (!this.world.saplingGrowth) this.world.saplingGrowth = {};
              const biome = this.world.biomes[rx] ?? 'plains';
              this.world.saplingGrowth[`${rx},${ry}`] = {
                plantedAtSec: getWorldTotalTimeSec(this.day, this.timeOfDay),
                stage: 0,
                style: this.getTreeStyleForBiome(biome),
              };
              audio.blockPlace('grass');
              this.spawnParticles(rx + 0.5, ry + 0.6, '#7de855', 8, 2.4);
              this.spawnFloatingText(rx + 0.5, ry - 0.5, '🌱 Trồng lại cây!', '#86efac');
              bot.swingTimer = 0.25;
              bot.chatBubble = 'Mình nhặt gỗ và trồng lại cây non rồi nè! 🌱';
              bot.chatTimer = 3.6;
              bot.affection = adjustAiBotAffection(bot.affection, 1);
            }
            bot.replantTargetX = null;
            bot.replantTargetY = null;
          }
        }
      } else {
        const tree = findNearestTreeTrunkTile(getB, bot.x, bot.y, 22, isVillageProtected);
        if (tree) {
          const arrived = moveTowardsX(tree.x + 0.5, 1.7, tree.y + 1);
          if (arrived) {
            bot.chopTimer += dt;
            if (bot.swingTimer <= 0) bot.swingTimer = 0.26;
            if (bot.chopTimer >= 0.95) {
              bot.chopTimer = 0;
              const b = this.getBlockAt(tree.x, tree.y);
              if (isBotWoodLogBlock(b) && !isVillageProtected(tree.x, tree.y)) {
                const replantSpot = findTreeSoilReplantPos(tree.x, tree.y, getB);
                bot.replantTargetX = replantSpot?.x ?? tree.x;
                bot.replantTargetY = replantSpot?.y ?? tree.y;
                const dropId = BLOCK_DEFS[b]?.drop ?? 'oak_log';
                this.world.tiles[tileIndex(tree.x, tree.y)] = BlockId.AIR;
                this.syncTileUpdate(tree.x, tree.y, BlockId.AIR);
                this.spawnParticles(tree.x + 0.5, tree.y + 0.5, '#a47148', 10, 3.0);
                audio.blockBreak('wood');
                // Realistic physics tree felling when bot cuts down a tree trunk!
                this.tryFellTree(tree.x, tree.y, b, bot.x);
                if (countBotInventoryItem(botInv, dropId) < 12) {
                  addBotInventoryItem(botInv, dropId, 1);
                  syncBotCollectedCountersFromInventory(bot);
                  this.spawnFloatingText(bot.x, bot.y - 2.0, `+1 ${ITEM_DEFS[dropId]?.name ?? 'Gỗ'} (Túi Bot)`, '#fde68a');
                } else {
                  giveBonusItem(dropId, 1, `+1 ${ITEM_DEFS[dropId]?.name ?? 'Gỗ'}`);
                }
                if (bot.woodCollected % 3 === 0) {
                  bot.affection = adjustAiBotAffection(bot.affection, 1.5);
                  bot.chatBubble = pickAiBotChatLine('chop_wood', Math.random());
                  bot.chatTimer = 3.0;
                }
              }
            }
          }
        } else {
          if (bot.command === 'chop_wood') bot.command = 'auto';
          bot.activity = 'follow';
          bot.decisionTimer = 1.5;
        }
      }
    } else if (bot.activity === 'gather_resource') {
      const wantId = bot.gatherTargetItemId;
      if (!wantId) {
        bot.activity = bot.gatherReason === 'craft_request' ? 'craft_request' : bot.gatherReason === 'build_house' ? 'build_house' : 'follow';
        bot.decisionTimer = 0.2;
      } else if (wantId === 'wool' && !findNearestResourceBlockForBot(getB, bot.x, bot.y, 'wool', 48, isVillageProtected)) {
        const sheep = this.mobs
          .filter((m) => m.deadTimer <= 0 && m.kind === 'sheep' && Math.hypot(m.x - bot.x, m.y - bot.y) <= 44)
          .sort((a, b) => Math.hypot(a.x - bot.x, a.y - bot.y) - Math.hypot(b.x - bot.x, b.y - bot.y))[0];
        if (!sheep) {
          bot.gatherTargetItemId = null;
          bot.activity = 'follow';
          bot.command = 'follow';
          bot.chatBubble = 'Mình không thấy cừu hay khối len gần đây để lấy thêm Len làm tiếp đâu bạn ơi!';
          bot.chatTimer = 4.6;
          bot.decisionTimer = 3.0;
        } else {
          const arrivedSheep = moveTowardsX(sheep.x, 1.4, sheep.y);
          if (arrivedSheep) {
            desiredVx = 0;
            bot.heldItemId = 'wood_sword';
            bot.gatherTimer = (bot.gatherTimer ?? 0) + dt;
            if (bot.swingTimer <= 0) bot.swingTimer = 0.26;
            if ((bot.gatherTimer ?? 0) >= 0.6) {
              bot.gatherTimer = 0;
              addBotInventoryItem(botInv, 'wool', 2);
              syncBotCollectedCountersFromInventory(bot);
              this.spawnParticles(sheep.x, sheep.y - 0.6, '#f8fafc', 8, 2.4);
              this.spawnFloatingText(bot.x, bot.y - 2.0, '+2 Len cừu 🐑', '#f8fafc');
              audio.pickup();
              bot.gatherTargetItemId = null;
              bot.activity = bot.gatherReason === 'craft_request' ? 'craft_request' : 'build_house';
              bot.decisionTimer = 18.0;
            }
          }
        }
      } else {
        let gtx = bot.gatherTargetX ?? null;
        let gty = bot.gatherTargetY ?? null;
        let gBlk = gtx !== null && gty !== null && inBounds(gtx, gty) ? this.getBlockAt(gtx, gty) : BlockId.AIR;
        if (
          gtx === null ||
          gty === null ||
          gBlk === BlockId.AIR ||
          gBlk !== bot.gatherTargetBlockId ||
          isVillageProtected(gtx, gty)
        ) {
          const found = findNearestResourceBlockForBot(getB, bot.x, bot.y, wantId, 48, isVillageProtected);
          if (!found) {
            bot.gatherTargetX = null;
            bot.gatherTargetY = null;
            bot.gatherTargetBlockId = null;
            bot.gatherTargetItemId = null;
            bot.gatherTimer = 0;
            bot.activity = 'follow';
            if (bot.gatherReason === 'build_house') bot.command = 'follow';
            const missingLabel = ITEM_DEFS[wantId]?.name ?? wantId;
            bot.chatBubble = `Quanh đây 48 block chưa thấy ${missingLabel} ngoài khu làng để gom! Bạn cho mình xin thêm vào túi nhé.`;
            bot.chatTimer = 4.6;
            bot.decisionTimer = 3.0;
          } else {
            gtx = found.x;
            gty = found.y;
            gBlk = found.blockId;
            bot.gatherTargetX = gtx;
            bot.gatherTargetY = gty;
            bot.gatherTargetBlockId = gBlk;
            bot.gatherTimer = 0;
          }
        }
        if (gtx !== null && gty !== null && gBlk !== BlockId.AIR && bot.activity === 'gather_resource' && !isVillageProtected(gtx, gty)) {
          const reqTool = getRequiredToolForBlock(gBlk) ?? 'pickaxe';
          bot.heldItemId = selectBestBotTool(botInv, reqTool);
          const distTarget = Math.hypot(gtx + 0.5 - bot.x, gty + 0.5 - (bot.y - 0.8));
          if (distTarget > 2.6) {
            moveTowardsX(gtx + 0.5, 1.5, gty + 1);
          } else {
            desiredVx = 0;
            bot.facing = gtx + 0.5 >= bot.x ? 1 : -1;
            bot.gatherTimer = (bot.gatherTimer ?? 0) + dt;
            if (bot.swingTimer <= 0) bot.swingTimer = 0.25;
            if (Math.random() < dt * 7) {
              this.spawnParticles(gtx + 0.5, gty + 0.5, '#cbd5e1', 1, 2.0);
            }
            if ((bot.gatherTimer ?? 0) >= 0.65) {
              bot.gatherTimer = 0;
              const def = BLOCK_DEFS[gBlk];
              const dropId = def?.drop && ITEM_DEFS[def.drop] ? def.drop : wantId;
              const dropCount = def?.dropCount ?? 1;
              this.world.tiles[tileIndex(gtx, gty)] = BlockId.AIR;
              this.syncTileUpdate(gtx, gty, BlockId.AIR);
              audio.blockBreak(getBlockSoundMaterial(gBlk));
              this.spawnParticles(gtx + 0.5, gty + 0.5, '#cbd5e1', 9, 3.0);
              addBotInventoryItem(botInv, dropId, dropCount);
              syncBotCollectedCountersFromInventory(bot);
              this.spawnFloatingText(bot.x, bot.y - 2.0, `+${dropCount} ${ITEM_DEFS[dropId]?.name ?? dropId}`, '#fde68a');
              bot.gatherTargetX = null;
              bot.gatherTargetY = null;
              bot.gatherTargetBlockId = null;

              // Check if parent craft or house step now has enough raw materials; if missing another material, immediately gather it next!
              let stillNeeds = false;
              let nextMissingPlan: ReturnType<typeof planBotCraftFromInventory> | null = null;
              if (bot.gatherReason === 'craft_request' && bot.craftRequestTargetId) {
                const recheck = planBotCraftFromInventory(botInv, bot.craftRequestTargetId, bot.craftRequestCount ?? 1);
                nextMissingPlan = recheck;
                stillNeeds = recheck.missingRaw.some((m) => m.id === wantId);
              } else if (bot.gatherReason === 'build_house' && bot.houseOriginX !== null && bot.houseOriginY !== null) {
                const plan = getAiBotHousePlan(bot.houseOriginX, bot.houseOriginY);
                const stepPeek = plan[bot.housePlanIndex];
                const cost = stepPeek ? getHousePlanTileCost(stepPeek.tile) : null;
                if (cost && countBotInventoryItem(botInv, cost.id) < cost.count) {
                  const recheck = planBotCraftFromInventory(botInv, cost.id, cost.count);
                  nextMissingPlan = recheck;
                  stillNeeds = recheck.missingRaw.some((m) => m.id === wantId);
                }
              }
              if (!stillNeeds) {
                if (nextMissingPlan && !nextMissingPlan.canCraftNow && nextMissingPlan.missingRaw.length > 0) {
                  const hasSheepNearby = this.mobs.some((m) => m.deadTimer <= 0 && m.kind === 'sheep' && Math.hypot(m.x - bot.x, m.y - bot.y) <= 48);
                  const nextMat = pickGatherableMissingMaterial(getB, bot.x, bot.y, nextMissingPlan.missingRaw, hasSheepNearby, 56, isVillageProtected);
                  if (nextMat) {
                    bot.gatherTargetItemId = nextMat.itemId;
                    bot.gatherTargetX = nextMat.blockTarget?.x ?? null;
                    bot.gatherTargetY = nextMat.blockTarget?.y ?? null;
                    bot.gatherTargetBlockId = nextMat.blockTarget?.blockId ?? null;
                    bot.gatherTimer = 0;
                    bot.decisionTimer = 24.0;
                    if (bot.chatTimer <= 0) {
                      bot.chatBubble = `Đủ ${ITEM_DEFS[wantId]?.name ?? wantId} rồi, đi tìm tiếp ${ITEM_DEFS[nextMat.itemId]?.name ?? nextMat.itemId} nè!`;
                      bot.chatTimer = 3.0;
                    }
                  } else {
                    bot.gatherTargetItemId = null;
                    bot.activity = bot.gatherReason === 'craft_request' ? 'craft_request' : 'build_house';
                    bot.decisionTimer = 20.0;
                  }
                } else {
                  bot.gatherTargetItemId = null;
                  bot.activity = bot.gatherReason === 'craft_request' ? 'craft_request' : 'build_house';
                  bot.decisionTimer = 20.0;
                }
              }
            }
          }
        }
      }
    } else if (bot.activity === 'craft_request') {
      const targetId = bot.craftRequestTargetId ?? null;
      const targetCount = Math.max(1, bot.craftRequestCount ?? 1);
      const targetLabel = bot.craftRequestLabel ?? (targetId ? ITEM_DEFS[targetId]?.name ?? targetId : 'vật phẩm');
      if (!targetId) {
        bot.activity = 'follow';
        bot.decisionTimer = 2.0;
      } else {
        const plan = planBotCraftFromInventory(botInv, targetId, targetCount);
        if (!plan.canCraftNow) {
          const hasSheepForWool = this.mobs.some((m) => m.deadTimer <= 0 && m.kind === 'sheep' && Math.hypot(m.x - bot.x, m.y - bot.y) <= 48);
          const pick = pickGatherableMissingMaterial(getB, bot.x, bot.y, plan.missingRaw, hasSheepForWool, 56, isVillageProtected);
          if (pick) {
            bot.gatherReason = 'craft_request';
            bot.gatherTargetItemId = pick.itemId;
            bot.gatherTargetX = pick.blockTarget?.x ?? null;
            bot.gatherTargetY = pick.blockTarget?.y ?? null;
            bot.gatherTargetBlockId = pick.blockTarget?.blockId ?? null;
            bot.gatherTimer = 0;
            bot.activity = 'gather_resource';
            bot.decisionTimer = 24.0;
            if (bot.chatTimer <= 0) {
              bot.chatBubble = `Đang đi tìm ${ITEM_DEFS[pick.itemId]?.name ?? pick.itemId} để chế ${targetLabel} nè!`;
              bot.chatTimer = 3.2;
            }
          } else {
            const missText = plan.missingRaw.map((m) => `${m.count} ${ITEM_DEFS[m.id]?.name ?? m.id}`).join(', ');
            bot.activity = 'follow';
            bot.craftRequestTargetId = null;
            bot.craftRequestLabel = null;
            bot.chatBubble = `Mình còn thiếu ${missText || 'nguyên liệu'} mà quanh đây chưa có, bạn tặng thêm vào túi mình nhé!`;
            bot.chatTimer = 4.8;
            bot.decisionTimer = 3.5;
          }
        } else {
          const stationBlock = plan.requiresFurnace
            ? BlockId.FURNACE
            : plan.requiresTable
              ? BlockId.CRAFTING_TABLE
              : null;
          const nearStation = stationBlock ? findTargetBlockForBot(getB, bot.x, bot.y, [stationBlock], 18) : null;
          if (nearStation && Math.hypot(nearStation.x + 0.5 - bot.x, nearStation.y + 0.5 - (bot.y - 0.8)) > 2.6) {
            moveTowardsX(nearStation.x + 0.5, 1.5, nearStation.y + 1);
            bot.heldItemId = plan.usedFromInventory[0]?.id ?? 'oak_planks';
          } else {
            const arrivedPlayer = moveTowardsX(this.player.x, 1.85, this.player.y);
            if (arrivedPlayer) {
              desiredVx = 0;
              bot.facing = this.player.x >= bot.x ? 1 : -1;
              const res = executeBotCraftPlan(botInv, targetId, targetCount);
              syncBotCollectedCountersFromInventory(bot);
              if (res.crafted) {
                consumeBotInventoryItem(botInv, targetId, targetCount);
                syncBotCollectedCountersFromInventory(bot);
                bot.heldItemId = targetId;
                bot.swingTimer = 0.3;
                audio.craft();
                giveBonusItem(targetId, targetCount, `+${targetCount} ${targetLabel} 🛠️`);
                bot.affection = adjustAiBotAffection(bot.affection, 4);
                bot.emote = 'heart';
                bot.emoteTimer = 2.6;
                bot.expression = 'heart';
                bot.chatBubble = `Mình đã chế tạo xong ${targetCount > 1 ? `${targetCount} ` : ''}${targetLabel} đưa cho bạn rồi nè! 🛠️♥`;
                bot.chatTimer = 4.8;
                this.spawnParticles(this.player.x, this.player.y - 1.2, '#fde047', 12, 3.0);
              }
              bot.craftRequestTargetId = null;
              bot.craftRequestLabel = null;
              bot.gatherReason = null;
              bot.activity = 'follow';
              bot.decisionTimer = 3.5;
            }
          }
        }
      }
    } else if (bot.activity === 'build_house') {
      if ((bot.cryTimer ?? 0) <= 0 && (bot.reactionTimer ?? 0) <= 0) bot.expression = 'happy';
      if (
        bot.houseOriginX === null ||
        bot.houseOriginY === null ||
        (bot.housePlanIndex === 0 && Math.abs(bot.houseOriginX - this.player.x) > 16)
      ) {
        const spot = findNearestHouseBuildSpot(getB, this.player.x, this.player.y, 6);
        bot.houseOriginX = spot.x;
        bot.houseOriginY = spot.y;
        bot.housePlanIndex = 0;
        bot.chatBubble = pickAiBotChatLine('build_house', 0);
        bot.chatTimer = 3.6;
      }
      const plan = getAiBotHousePlan(bot.houseOriginX, bot.houseOriginY);
      if (bot.housePlanIndex >= plan.length) {
        bot.houseComplete = true;
        bot.affection = adjustAiBotAffection(bot.affection, 8);
        bot.emote = 'dance';
        bot.emoteTimer = 2.8;
        bot.chatBubble = pickAiBotChatLine('build_house', 0.9);
        bot.chatTimer = 4.5;
        this.spawnParticles(bot.x, bot.y - 1.5, '#fde047', 16, 3.8);
        bot.activity = 'playful_hop';
        bot.decisionTimer = 2.5;
      } else {
        const stepPeek = plan[bot.housePlanIndex];
        const tileCost = getHousePlanTileCost(stepPeek.tile);
        const arrived = moveTowardsX(bot.houseOriginX + 0.5, 4.4, bot.houseOriginY);
        if (arrived) {
          bot.buildTimer += dt;
          if (bot.buildTimer >= 0.44) {
            bot.buildTimer = 0;
            let canPlace = true;
            if (tileCost !== null && countBotInventoryItem(botInv, tileCost.id) < tileCost.count) {
              canPlace = false;
              const craftPlan = planBotCraftFromInventory(botInv, tileCost.id, tileCost.count);
              if (craftPlan.canCraftNow) {
                const craftedRes = executeBotCraftPlan(botInv, tileCost.id, tileCost.count);
                syncBotCollectedCountersFromInventory(bot);
                if (craftedRes.crafted) {
                  audio.craft();
                  bot.heldItemId = tileCost.id;
                  this.spawnFloatingText(bot.x, bot.y - 2.1, `🛠️ Chế ${ITEM_DEFS[tileCost.id]?.name ?? tileCost.id}`, '#fde68a');
                  canPlace = countBotInventoryItem(botInv, tileCost.id) >= tileCost.count;
                }
              } else {
                const hasSheepNearby = this.mobs.some((m) => m.deadTimer <= 0 && m.kind === 'sheep' && Math.hypot(m.x - bot.x, m.y - bot.y) <= 48);
                const pick = pickGatherableMissingMaterial(getB, bot.x, bot.y, craftPlan.missingRaw, hasSheepNearby, 56, isVillageProtected);
                if (pick) {
                  bot.gatherReason = 'build_house';
                  bot.gatherTargetItemId = pick.itemId;
                  bot.gatherTargetX = pick.blockTarget?.x ?? null;
                  bot.gatherTargetY = pick.blockTarget?.y ?? null;
                  bot.gatherTargetBlockId = pick.blockTarget?.blockId ?? null;
                  bot.gatherTimer = 0;
                  bot.activity = 'gather_resource';
                  bot.decisionTimer = 24.0;
                  bot.heldItemId = selectBestBotTool(botInv, pick.blockTarget ? getRequiredToolForBlock(pick.blockTarget.blockId) ?? 'pickaxe' : 'axe');
                  this.spawnFloatingText(bot.x, bot.y - 2.1, `Đi tìm ${ITEM_DEFS[pick.itemId]?.name ?? pick.itemId}!`, '#fde68a');
                } else {
                  const needId = craftPlan.missingRaw[0]?.id ?? tileCost.id;
                  const missName = ITEM_DEFS[needId]?.name ?? needId;
                  bot.activity = 'follow';
                  bot.command = 'follow';
                  bot.chatBubble = `Trong túi mình hết ${missName} và quanh đây chưa có để làm tiếp nhà, bạn cho mình thêm ${missName} nhé!`;
                  bot.chatTimer = 4.8;
                  bot.decisionTimer = 3.0;
                }
              }
            }

            if (canPlace) {
              const step = plan[bot.housePlanIndex++];
              if (tileCost !== null) {
                consumeBotInventoryItem(botInv, tileCost.id, tileCost.count);
                syncBotCollectedCountersFromInventory(bot);
                bot.heldItemId = tileCost.id;
              }
              if (inBounds(step.x, step.y)) {
                this.world.tiles[tileIndex(step.x, step.y)] = step.tile;
                if (step.wall !== undefined) {
                  this.world.walls[tileIndex(step.x, step.y)] = step.wall;
                }
                this.syncTileUpdate(step.x, step.y, step.tile);
                bot.swingTimer = 0.22;
                bot.facing = step.x >= bot.x ? 1 : -1;
                const mat = getBlockSoundMaterial(step.tile);
                this.spawnParticles(step.x + 0.5, step.y + 0.5, mat === 'stone' ? '#94a3b8' : '#d4a373', 6, 2.2);
                audio.blockPlace(mat);
              }
            }
          }
        }
      }
    } else if (bot.activity === 'fish') {
      bot.heldItemId = 'fishing_rod';
      const pondSpot = findFishPondSpotForBot(getB, bot.x, bot.y, this.mobs, 26);
      const fallbackSpot = bot.command === 'fish' ? findNearestWaterFishingSpot(getB, bot.x, bot.y, 24) : null;
      const spot = pondSpot ?? fallbackSpot;
      if (spot) {
        const arrived = moveTowardsX(spot.standX, 0.85, spot.standY);
        const groundTile = this.getBlockAt(Math.floor(bot.x), Math.floor(bot.y + 0.15));
        const validShore = isValidBotFishingStand({
          onGround: bot.onGround,
          inWater: Boolean(bot.inWater),
          groundSolid: Boolean(BLOCK_DEFS[groundTile]?.solid),
          botY: bot.y,
          standY: spot.standY,
        });
        if (arrived && !validShore) {
          bot.fishingActive = false;
          bot.fishingHasBite = false;
          bot.sitting = false;
        } else if (arrived && validShore) {
          const rodStartX = bot.x + (spot.bobberX >= bot.x ? 0.62 : -0.62);
          const rodStartY = bot.y - 0.88;
          const clearCast = hasClearFishingCastLine(
            rodStartX,
            rodStartY,
            spot.bobberX,
            spot.bobberY,
            (qx, qy) => Boolean(BLOCK_DEFS[this.getBlockAt(qx, qy)]?.solid)
          );
          if (!clearCast) {
            bot.fishingActive = false;
            bot.fishingHasBite = false;
            bot.sitting = false;
            return;
          }
          desiredVx = 0;
          bot.vx = 0;
          bot.facing = spot.bobberX >= bot.x ? 1 : -1;
          bot.sitting = true; // Bot sits gracefully on the solid pond shore while fishing!
          bot.fishingActive = true;
          bot.fishingBobberX = spot.bobberX;
          bot.fishingBobberY = spot.bobberY;
          const targetFishMob = pondSpot
            ? this.mobs.find((fm) => fm.id === pondSpot.fishMobId && fm.deadTimer <= 0)
            : this.mobs.find(
                (fm) =>
                  fm.deadTimer <= 0 &&
                  (fm.kind === 'cod' || fm.kind === 'salmon' || fm.kind === 'tropical_fish') &&
                  Math.hypot(fm.x - spot.bobberX, fm.y - spot.bobberY) <= 8.5
              );
          bot.fishingTargetMobId = targetFishMob ? targetFishMob.id : null;
          bot.expression = bot.fishingHasBite ? 'surprised' : 'happy';

          // Realistic fishing: wait for the real swimming fish mob to actually reach the bobber!
          if (!bot.fishingHasBite) {
            if (targetFishMob) {
              const distFish = Math.hypot(targetFishMob.x - spot.bobberX, targetFishMob.y - (spot.bobberY + 0.3));
              if (distFish <= 1.25) {
                bot.fishingHasBite = true;
                bot.fishingTimer = 0;
                audio.waterSplash(0.55);
                this.spawnParticles(spot.bobberX, spot.bobberY, '#93c5fd', 10, 2.8);
                this.spawnFloatingText(spot.bobberX, spot.bobberY - 0.8, 'Cá cắn câu! 🐟', '#7dd3fc');
              }
            }
          } else {
            bot.fishingTimer += dt;
            if (bot.fishingTimer >= 0.85) {
              bot.fishingTimer = 0;
              bot.fishingHasBite = false;
              let caughtReward = { itemId: 'raw_fish', label: 'Cá tươi' };
              if (bot.fishingTargetMobId != null) {
                const fIdx = this.mobs.findIndex((fm) => fm.id === bot.fishingTargetMobId && fm.deadTimer <= 0);
                if (fIdx >= 0) {
                  const caughtMob = this.mobs[fIdx];
                  caughtReward = getCaughtFishReward(caughtMob.kind);
                  this.mobs.splice(fIdx, 1);
                }
                bot.fishingTargetMobId = null;
              }
              bot.fishCaught += 1;
              bot.rawFood = (bot.rawFood ?? 0) + 1;
              bot.rawFoodItemId = caughtReward.itemId;
              addBotInventoryItem(botInv, caughtReward.itemId, 1);
              bot.swingTimer = 0.26;
              bot.affection = adjustAiBotAffection(bot.affection, 2);
              audio.waterSplash(0.65);
              if (bot.chatTimer <= 0) {
                bot.chatBubble = pickAiBotChatLine('fish', 0.9);
                bot.chatTimer = 3.2;
              }
              this.spawnParticles(spot.bobberX, spot.bobberY, '#bae6fd', 14, 3.2);
              this.spawnFloatingText(bot.x, bot.y - 2.0, `+1 ${caughtReward.label}! 🎣`, '#bae6fd');
              // If bot or player is hungry, immediately switch to placing a campfire & grilling the fish!
              if ((bot.hunger ?? 20) < 16 || this.player.hunger < 16) {
                bot.activity = 'cook_food';
                bot.sitting = false;
                bot.fishingActive = false;
                bot.decisionTimer = 5.0;
              }
            }
          }
        } else {
          bot.sitting = false;
          bot.fishingActive = false;
        }
      } else {
        bot.sitting = false;
        bot.fishingActive = false;
        bot.decisionTimer = 0.1;
      }
    } else if (bot.activity === 'cook_food') {
      if ((bot.cryTimer ?? 0) <= 0 && (bot.reactionTimer ?? 0) <= 0) bot.expression = 'happy';
      const rawId = bot.rawFoodItemId ?? 'raw_fish';
      const hasRawFood = (bot.rawFood ?? 0) > 0;

      // Step 1: Acquire raw food (fish from pond OR hunt an adult meat animal if needed)
      if (!hasRawFood) {
        const fishPond = findFishPondSpotForBot(getB, bot.x, bot.y, this.mobs, 16);
        const huntableAnimals = this.mobs.filter(
          (m) =>
            m.deadTimer <= 0 &&
            !m.isBaby &&
            !m.tamed &&
            (m.kind === 'pig' || m.kind === 'cow' || m.kind === 'chicken') &&
            Math.hypot(m.x - bot.x, m.y - bot.y) <= 20
        );
        if (fishPond && huntableAnimals.length === 0) {
          bot.activity = 'fish';
          bot.decisionTimer = 4.5;
        } else if (huntableAnimals.length > 0) {
          huntableAnimals.sort((a, b) => Math.hypot(a.x - bot.x, a.y - bot.y) - Math.hypot(b.x - bot.x, b.y - bot.y));
          const prey = huntableAnimals[0];
          bot.huntingMobId = prey.id;
          bot.heldItemId = 'iron_sword';
          const arrivedPrey = moveTowardsX(prey.x, 1.4);
          if (arrivedPrey && bot.attackCooldown <= 0) {
            bot.attackCooldown = 0.65;
            bot.swingTimer = 0.25;
            this.damageMob(prey, 5, prey.x >= bot.x ? 1 : -1, false);
            if (prey.hp <= 0 || prey.deadTimer > 0) {
              const meatId =
                prey.kind === 'pig' ? 'raw_pork' : prey.kind === 'chicken' ? 'raw_chicken' : 'raw_beef';
              bot.rawFood = (bot.rawFood ?? 0) + 1;
              bot.rawFoodItemId = meatId;
              bot.huntingMobId = null;
              this.triggerAiBotCryForAnimal(prey.kind, 'bot_hunger');
            }
          }
        } else if (fishPond) {
          bot.activity = 'fish';
          bot.decisionTimer = 4.5;
        } else {
          // Fallback: forage wild berries/fish if no animals or ponds around
          bot.rawFood = 1;
          bot.rawFoodItemId = 'raw_fish';
        }
      } else {
        // Step 2: Find nearby real BlockId.CAMPFIRE, or physically place one on dry ground!
        bot.heldItemId = rawId;
        let cfX: number | null = null;
        let cfY: number | null = null;
        const bx0 = Math.floor(bot.x);
        const by0 = Math.floor(bot.y);
        for (let dx = -12; dx <= 12 && cfX === null; dx++) {
          for (let dy = -5; dy <= 5; dy++) {
            const tx = bx0 + dx;
            const ty = by0 + dy;
            if (this.getBlockAt(tx, ty) === BlockId.CAMPFIRE) {
              cfX = tx;
              cfY = ty;
              break;
            }
          }
        }

        if (cfX === null || cfY === null) {
          const spot = findCampfirePlaceSpot(getB, bot.x, bot.y, this.player.x);
          if (spot) {
            const arrivedSpot = moveTowardsX(spot.x + 0.5, 1.8);
            if (arrivedSpot) {
              this.world.tiles[tileIndex(spot.x, spot.y)] = BlockId.CAMPFIRE;
              this.syncTileUpdate(spot.x, spot.y, BlockId.CAMPFIRE);
              audio.blockPlace('wood');
              this.spawnParticles(spot.x + 0.5, spot.y + 0.4, '#ff942e', 10, 2.8);
              cfX = spot.x;
              cfY = spot.y;
              bot.campfireKey = `${cfX},${cfY}`;
              bot.chatBubble = pickAiBotChatLine('cook_food', 0);
              bot.chatTimer = 3.8;
            }
          }
        }

        if (cfX !== null && cfY !== null) {
          const cfKey = `${cfX},${cfY}`;
          bot.campfireKey = cfKey;
          const arrivedCf = moveTowardsX(cfX + 0.5, 1.45);
          if (arrivedCf) {
            if (!this.world.campfires) this.world.campfires = {};
            const existingCf = this.world.campfires[cfKey];
            if (!existingCf) {
              this.world.campfires[cfKey] = {
                key: cfKey,
                cooking: true,
                progress: 0,
                cookTime: CAMPFIRE_COOK_TIME_SEC,
                ready: false,
                itemId: rawId,
              };
              audio.campfireSizzle(0, 0.7);
              this.spawnParticles(cfX + 0.5, cfY + 0.25, '#fb923c', 6, 2.0);
            } else if (existingCf.ready) {
              const cookedId = existingCf.itemId || RAW_FOOD_COOK_MAP[rawId] || 'cooked_fish';
              const cookedName = ITEM_DEFS[cookedId]?.name ?? 'Đồ nướng thơm lừng';
              delete this.world.campfires[cfKey];
              bot.rawFood = Math.max(0, (bot.rawFood ?? 1) - 1);
              bot.rawFoodItemId = null;
              bot.cookedFood = (bot.cookedFood ?? 0) + 1;
              bot.heldItemId = cookedId;
              bot.hunger = Math.min(20, (bot.hunger ?? 20) + 8);
              bot.swingTimer = 0.28;
              audio.pickup();
              giveBonusItem(cookedId, 1, `+1 ${cookedName}! 🍳`);
              bot.chatBubble = pickAiBotChatLine('cook_food', 0.9);
              bot.chatTimer = 4.2;
              bot.affection = adjustAiBotAffection(bot.affection, 2.5);
              this.spawnParticles(cfX + 0.5, cfY + 0.1, '#fde047', 12, 2.8);
            } else {
              // Wait beside campfire while real stepCampfireState ticks every frame
              bot.facing = cfX + 0.5 >= bot.x ? 1 : -1;
              bot.expression = 'happy';
            }
          }
        }
      }
    } else if (bot.activity === 'sleep') {
      if (!this.sleepTransition.active) {
        bot.sleeping = false;
        bot.sleepTargetBedX = null;
        bot.sleepTargetBedY = null;
        bot.activity = 'follow';
      } else {
        if (bot.sleepTargetBedX === null || bot.sleepTargetBedY === null) {
          const pxTile = Math.floor(this.player.x);
          const pyTile = Math.floor(this.player.y - 1);
          const foundNearbyBed =
            findSeparateBedForBot(getB, pxTile, pyTile, 36, (bx, by) =>
              this.mobs.some((m) => m.deadTimer <= 0 && m.kind === 'villager' && m.sleeping && m.bedX === bx && m.bedY === by)
            ) ??
            findSeparateBedForBot(getB, Math.floor(bot.x), Math.floor(bot.y - 1), 36, (bx, by) =>
              (bx === pxTile && by === pyTile) ||
              this.mobs.some((m) => m.deadTimer <= 0 && m.kind === 'villager' && m.sleeping && m.bedX === bx && m.bedY === by)
            );
          if (foundNearbyBed) {
            bot.sleepTargetBedX = foundNearbyBed.x;
            bot.sleepTargetBedY = foundNearbyBed.y;
          }
        }
        const hasTargetBed = bot.sleepTargetBedX !== null && bot.sleepTargetBedY !== null;
        const targetX = hasTargetBed
          ? (bot.sleepTargetBedX as number) + 0.5
          : this.player.x + (bot.x >= this.player.x ? 2.0 : -2.0);
        const targetY = hasTargetBed ? (bot.sleepTargetBedY as number) + 1 : this.player.y;
        const arrivedBedX = moveTowardsX(targetX, 0.72, targetY);
        bot.expression = 'sleepy';
        if (arrivedBedX && Math.abs(targetX - bot.x) <= 0.9 && Math.abs(targetY - bot.y) <= 1.25) {
          desiredVx = 0;
          bot.x = targetX;
          bot.y = targetY;
          bot.vx = 0;
          bot.vy = 0;
          bot.onLadder = false;
          bot.crawling = false;
          bot.sleeping = true;
          bot.facing = 1;
        }
      }
    } else if (bot.activity === 'fly_kite') {
      const isDuskNow = isKiteDuskOrNightTime(this.timeOfDay);
      if (isDuskNow || isRaining || botSheltered || botIsColdEnv || bot.command !== 'auto') {
        bot.heldItemId = null;
        bot.kiteFlyTimer = 0;
        bot.kiteCooldown = 20;
        if (isDuskNow && bot.chatTimer <= 0) {
          bot.chatBubble = 'Chiều tà rồi, mình cất diều kẻo tối nhé! 🪁🌅';
          bot.chatTimer = 3.8;
        }
        bot.activity = 'wander';
        bot.decisionTimer = 2.0;
      } else {
        // Stand steadily in one open spot flying kite until bored
        desiredVx = 0;
        bot.vx *= Math.max(0, 1 - dt * 10);
        bot.sitting = false;
        bot.crawling = false;
        bot.heldItemId = 'kite';
        bot.expression = 'happy';
        if ((bot.kiteFlyTimer ?? 0) === 0) {
          bot.kiteFlyDuration = 12 + Math.random() * 6;
        }
        bot.kiteFlyTimer = (bot.kiteFlyTimer ?? 0) + dt;
        if ((bot.kiteFlyTimer ?? 0) >= (bot.kiteFlyDuration ?? 15)) {
          bot.heldItemId = null;
          bot.kiteFlyTimer = 0;
          bot.kiteCooldown = 36 + Math.random() * 18;
          bot.chatBubble = 'Thả diều nãy giờ hơi chán rồi, mình cất diều đi dạo tiếp nhé! 🪁';
          bot.chatTimer = 4.0;
          bot.activity = 'wander';
          bot.strollTimer = 0;
          bot.decisionTimer = 3.2;
        }
      }
    } else if (bot.activity === 'playful_hop' || bot.activity === 'emote_interact') {
      if ((bot.cryTimer ?? 0) <= 0 && (bot.reactionTimer ?? 0) <= 0) bot.expression = 'happy';
      const targetFollow = this.player.x + Math.sin(this.elapsed * 1.4) * 2.8;
      moveTowardsX(targetFollow, 0.75, this.player.y);
      if (bot.onGround && bot.hopTimer <= 0) {
        bot.vy = -11.8;
        bot.hopTimer = 0.65 + Math.random() * 0.4;
        bot.squashX = 0.82;
        bot.squashY = 1.25;
      }
    } else if (bot.activity === 'wander') {
      // Lively free-roam sightseeing: pick roaming spots and pet animals along the way!
      if (bot.heldItemId === 'kite') {
        bot.heldItemId = null;
      }
      if ((bot.strollTimer ?? 0) <= 0 || bot.strollTargetX == null) {
        bot.strollTimer = 3.2 + Math.random() * 3.4;
        const offset = (Math.random() < 0.5 ? -1 : 1) * (3.5 + Math.random() * 5.5);
        bot.strollTargetX = this.player.x + offset;
      } else {
        bot.strollTimer = Math.max(0, (bot.strollTimer ?? 0) - dt);
      }
      const arrivedStroll = moveTowardsX(bot.strollTargetX, 1.0, this.player.y);
      if (arrivedStroll) {
        // Pick a fresh spot so Bot keeps exploring instead of parking still!
        bot.strollTimer = 0;
        if (nearestAnimal && Math.hypot(nearestAnimal.x - bot.x, nearestAnimal.y - bot.y) <= 6 && (bot.petAnimalCooldown ?? 0) <= 0) {
          bot.activity = 'pet_animal';
          bot.decisionTimer = 5.5;
        }
      }
      // Pet any cute friendly animal passing right by during a free-roam stroll!
      if (nearestAnimal && Math.hypot(nearestAnimal.x - bot.x, nearestAnimal.y - bot.y) <= 2.4 && (bot.petAnimalCooldown ?? 0) <= 0) {
        bot.petAnimalCooldown = 14;
        nearestAnimal.petHappyTimer = 2.0;
        nearestAnimal.vx = 0;
        bot.expression = 'heart';
        bot.emote = 'heart';
        bot.emoteTimer = 1.8;
        bot.swingTimer = 0.25;
        bot.chatBubble = pickAiBotChatLine('pet_animal', Math.random());
        bot.chatTimer = 4.0;
        this.spawnParticles(nearestAnimal.x, nearestAnimal.y - nearestAnimal.h * 0.85, '#ff5c8a', 8, 2.8);
      }
      if ((bot.cryTimer ?? 0) <= 0 && (bot.reactionTimer ?? 0) <= 0) bot.expression = 'happy';
    } else if (
      bot.command === 'auto' &&
      bot.activity === 'follow' &&
      Math.abs(bot.x - this.player.x) < 3.6 &&
      !hostileTarget &&
      !(this.player.inWater && this.player.headInWater)
    ) {
      // Never stand idle in auto free-roam mode: transition straight into strolling/sightseeing!
      bot.activity = 'wander';
      bot.strollTimer = 0;
      bot.decisionTimer = 5.5;
    } else {
      // Follow beside player warmly & match player sprint speed when distant
      const distToPlayer = Math.abs(bot.x - this.player.x);
      const sprintMatch = distToPlayer > 3.8 || this.player.isSprinting;
      const followSpeed = sprintMatch ? 1.35 : 0.82;
      bot.isSprinting = sprintMatch;
      const followX = this.player.x + (this.player.facing > 0 ? -2.2 : 2.2);
      moveTowardsX(followX, followSpeed, this.player.y);
      if ((bot.receivedFlowerTimer ?? 0) > 0 && bot.receivedFlowerId) {
        bot.heldItemId = bot.receivedFlowerId;
      }
      if ((bot.cryTimer ?? 0) <= 0 && (bot.reactionTimer ?? 0) <= 0) bot.expression = 'happy';
    }

    // Smart fastest pathfinding around walls, doors, crawl gaps, water, ladders & enclosed structures (e.g. Witch Hut)
    let pathAction: string | null = null;
    if (!bot.sitting && !bot.sleeping && navTargetX !== null && bot.activity !== 'stay') {
      const targetGoalY = navTargetY ?? this.player.y;
      const directDist = Math.hypot(navTargetX - bot.x, targetGoalY - bot.y);
      const aheadDir =
        Math.abs(navTargetX - bot.x) > 0.25 ? Math.sign(navTargetX - bot.x) : bot.facing;
      const aheadTx = Math.floor(bot.x + aheadDir * 0.65);
      const aheadBlocked =
        this.isTileSolidForCollision(aheadTx, Math.floor(bot.y - 0.15)) ||
        this.isTileSolidForCollision(aheadTx, Math.floor(bot.y - 1.2)) ||
        this.getBlockAt(aheadTx, Math.floor(bot.y - 0.15)) === BlockId.DOOR_CLOSED ||
        this.getBlockAt(aheadTx, Math.floor(bot.y - 1.2)) === BlockId.DOOR_CLOSED;

      if (aheadBlocked || Math.abs(targetGoalY - bot.y) >= 1.05 || directDist > 2.2) {
        const wideSearch = bot.activity === 'sleep' || Math.abs(targetGoalY - bot.y) >= 1.15;
        const fastStep = findFastestAiBotPath({
          startX: bot.x,
          startY: bot.y,
          goalX: navTargetX,
          goalY: targetGoalY,
          getBlock: getB,
          isSolid: (tx, ty) => this.isTileSolidForCollision(tx, ty),
          maxRadiusX: wideSearch ? 38 : 22,
          maxRadiusY: wideSearch ? 16 : 12,
          maxExpand: wideSearch ? 2600 : 1400,
        });
        if (fastStep) {
          pathAction = fastStep.action;
          const stepCenterX = fastStep.nextX + 0.5;
          const stepDx = stepCenterX - bot.x;
          if (Math.abs(stepDx) > 0.12) {
            desiredVx = Math.sign(stepDx) * moveSpeed;
            bot.facing = stepDx >= 0 ? 1 : -1;
          }
          const ceilingOverhead =
            this.isTileSolidForCollision(Math.floor(bot.x - 0.28), Math.floor(bot.y - 1.35)) ||
            this.isTileSolidForCollision(Math.floor(bot.x + 0.28), Math.floor(bot.y - 1.35));
          if (fastStep.action === 'crawl') {
            bot.crawling = true;
          } else if (fastStep.action !== 'walk' && !ceilingOverhead) {
            bot.crawling = false;
          }
          if (fastStep.action === 'open_door') {
            for (const dyCheck of [-1, 0, 1]) {
              const tyDoor = fastStep.nextY + dyCheck;
              if (inBounds(fastStep.nextX, tyDoor) && this.getBlockAt(fastStep.nextX, tyDoor) === BlockId.DOOR_CLOSED) {
                this.world.tiles[tileIndex(fastStep.nextX, tyDoor)] = BlockId.DOOR_OPEN;
                this.syncTileUpdate(fastStep.nextX, tyDoor, BlockId.DOOR_OPEN);
                audio.door(true);
              }
            }
          }
          if ((fastStep.action === 'jump_1' || fastStep.action === 'jump_2') && bot.onGround) {
            const headClear =
              !this.isTileSolidForCollision(Math.floor(bot.x - 0.24), Math.floor(bot.y - 1.88)) &&
              !this.isTileSolidForCollision(Math.floor(bot.x + 0.24), Math.floor(bot.y - 1.88));
            if (headClear) {
              bot.vy = fastStep.action === 'jump_2' ? -12.9 : -10.9;
              bot.onGround = false;
              bot.squashX = 0.88;
              bot.squashY = 1.15;
            }
          }
          if (fastStep.action === 'climb_up' || fastStep.action === 'climb_down') {
            navTargetX = stepCenterX;
            navTargetY = fastStep.nextY + 0.5;
          }
        }
      }
    }

    // Ladder seeking & climbing (supports climbing both UP and DOWN to follow player or reach beds!)
    const onLadderTile = !bot.sitting && !bot.sleeping && isEntityOnLadderTile(bot.x, bot.y, getB, Boolean(bot.onLadder));
    const climbingDownEntry =
      !bot.sitting &&
      !bot.sleeping &&
      navTargetY !== null &&
      navTargetY > bot.y + 0.55 &&
      (isClimbableBlock(getB(Math.floor(bot.x - 0.18), Math.floor(bot.y + 0.25))) ||
        isClimbableBlock(getB(Math.floor(bot.x), Math.floor(bot.y + 0.25))) ||
        isClimbableBlock(getB(Math.floor(bot.x + 0.18), Math.floor(bot.y + 0.25))));
    if (
      !bot.sitting &&
      !bot.sleeping &&
      (!pathAction || pathAction === 'walk' || pathAction === 'crawl') &&
      navTargetY !== null &&
      Math.abs(navTargetY - bot.y) >= 1.15 &&
      !onLadderTile &&
      !climbingDownEntry
    ) {
      const ladderCol = findNearestLadderColumn(getB, bot.x, bot.y, navTargetY, 24);
      if (ladderCol && (pathAction === null || Math.abs(ladderCol.x - bot.x) <= 20)) {
        navTargetX = ladderCol.x;
        const dxLad = ladderCol.x - bot.x;
        if (Math.abs(dxLad) > 0.2) {
          desiredVx = Math.sign(dxLad) * moveSpeed;
          bot.facing = dxLad >= 0 ? 1 : -1;
        }
      }
    }

    if ((onLadderTile || climbingDownEntry) && navTargetY !== null && (Math.abs(navTargetY - bot.y) >= 0.35 || bot.onLadder)) {
      const ladderStep = stepAiBotLadderMovement({
        botX: bot.x,
        botY: bot.y,
        targetX: navTargetX ?? this.player.x,
        targetY: navTargetY,
        onLadderTile: true,
        moveSpeed,
      });
      bot.onLadder = ladderStep.onLadder;
      bot.vx = ladderStep.vx;
      bot.vy = ladderStep.vy;
      bot.onGround = false;
      bot.fallStartY = null;
    } else {
      bot.onLadder = false;
      bot.vx += (desiredVx - bot.vx) * Math.min(1, dt * 12);
    }

    if (Math.abs(bot.vx) > 0.22 && !bot.sitting && !bot.sleeping && !bot.onLadder) {
      bot.walkCycle += dt * (Math.abs(bot.vx) / 3.6);
      if (bot.onGround && !bot.crawling) {
        this.botStepSoundAccum += dt;
        const botStepInterval = bot.isSprinting ? 0.24 : 0.36;
        if (this.botStepSoundAccum >= botStepInterval) {
          this.botStepSoundAccum = 0;
          const sp = computeSpatialAudio(bot.x - this.player.x, bot.y - this.player.y, 18);
          if (sp.volume > 0.04) {
            const botGround = bot.inWater
              ? BlockId.WATER
              : resolveGroundFootstepBlock(getB, bot.x, bot.y);
            audio.footstep(getBlockSoundMaterial(botGround), sp.pan, sp.volume * 0.72);
          }
        }
      }
    }

    bot.mineBlockTimer = 0; // Never destroy blocks when obstructed — find fastest route cleanly!
    if (!bot.sitting && !bot.sleeping && !bot.onLadder) {
      const moveDir =
        Math.abs(desiredVx) > 0.1
          ? Math.sign(desiredVx)
          : Math.abs(bot.vx) > 0.1
            ? Math.sign(bot.vx)
            : bot.facing;
      const checkTx = Math.floor(bot.x + moveDir * 0.48);
      const feetTy = Math.floor(bot.y - 0.15);
      const headTy = Math.floor(bot.y - 1.2);
      const blockFeetId = this.getBlockAt(checkTx, feetTy);
      const blockHeadId = this.getBlockAt(checkTx, headTy);
      let doorTileY: number | null = null;
      if (blockFeetId === BlockId.DOOR_CLOSED) doorTileY = feetTy;
      else if (this.getBlockAt(checkTx, feetTy + 1) === BlockId.DOOR_CLOSED) doorTileY = feetTy + 1;
      else if (blockHeadId === BlockId.DOOR_CLOSED) doorTileY = headTy;
      else if (this.getBlockAt(checkTx, headTy + 1) === BlockId.DOOR_CLOSED) doorTileY = headTy + 1;
      const isClosedDoor = doorTileY !== null;
      const blockedFeet = this.isTileSolidForCollision(checkTx, feetTy);
      const blockedHead = this.isTileSolidForCollision(checkTx, headTy);
      const aboveFeet2Solid = this.isTileSolidForCollision(checkTx, feetTy - 2);
      const aboveHead2Solid = this.isTileSolidForCollision(checkTx, feetTy - 3);
      const botHeadClear =
        !this.isTileSolidForCollision(Math.floor(bot.x - 0.24), Math.floor(bot.y - 1.88)) &&
        !this.isTileSolidForCollision(Math.floor(bot.x + 0.24), Math.floor(bot.y - 1.88));

      const traversal = planAiBotObstacleTraversal({
        blockedFeet,
        blockedHead,
        aboveFeet2Solid,
        aboveHead2Solid,
        isClosedDoor,
        onGround: bot.onGround,
        desiredVx,
      });

      if (traversal.action === 'open_door' && doorTileY !== null) {
        const allowOpenDoor = navTargetX !== null || Math.abs(desiredVx) > 0.05;
        bot.vx = 0;
        if (allowOpenDoor) {
          const dKey = `${checkTx},${doorTileY}`;
          bot.doorOpenTimer = bot.doorWaitKey === dKey ? (bot.doorOpenTimer ?? 0) + dt : dt;
          bot.doorWaitKey = dKey;
          if (bot.swingTimer <= 0) bot.swingTimer = 0.22;
          if (bot.doorOpenTimer >= 0.08 && inBounds(checkTx, doorTileY)) {
            for (const dyDoor of [-1, 0, 1]) {
              const td = doorTileY + dyDoor;
              if (inBounds(checkTx, td) && this.getBlockAt(checkTx, td) === BlockId.DOOR_CLOSED) {
                this.world.tiles[tileIndex(checkTx, td)] = BlockId.DOOR_OPEN;
                this.syncTileUpdate(checkTx, td, BlockId.DOOR_OPEN);
              }
            }
            audio.door(true);
            bot.doorOpenTimer = 0;
            bot.doorWaitKey = null;
          }
        } else {
          bot.doorOpenTimer = 0;
          bot.doorWaitKey = null;
        }
      } else {
        bot.doorOpenTimer = 0;
        bot.doorWaitKey = null;
        if (!blockedFeet && blockedHead && Math.abs(desiredVx) > 0.1) {
          bot.crawling = true;
        } else if (
          !bot.inWater &&
          (traversal.action === 'jump_1' || traversal.action === 'jump_2') &&
          traversal.jumpVy < 0 &&
          bot.onGround &&
          botHeadClear
        ) {
          bot.vy = traversal.jumpVy;
          bot.onGround = false;
          bot.squashX = 0.88;
          bot.squashY = 1.15;
          bot.vx = desiredVx * 0.92;
        } else if (traversal.action === 'blocked' && pathAction !== 'crawl') {
          bot.vx = 0;
        }
      }
    }

    // Stuck-timer rescue bypass: never teleport while walking to bed for sleep
    if (!bot.sitting && !bot.sleeping && bot.activity !== 'sleep' && navTargetX !== null && bot.activity !== 'stay' && Math.abs(desiredVx) > 0.1) {
      const targetGoalY = navTargetY ?? this.player.y;
      const distToTarget = Math.hypot(navTargetX - bot.x, targetGoalY - bot.y);
      const prevX = bot.lastPosX ?? bot.x;
      const prevY = bot.lastPosY ?? bot.y;
      const moved = Math.hypot(bot.x - prevX, bot.y - prevY);
      bot.lastPosX = bot.x;
      bot.lastPosY = bot.y;
      if (distToTarget > 2.2 && (moved < Math.max(0.015, dt * 0.55) || pathAction === null)) {
        bot.stuckTimer = (bot.stuckTimer ?? 0) + (pathAction === null ? dt * 2.2 : dt);
        if (shouldBotRescueBypassObstacle({ stuckTimer: bot.stuckTimer, distToTarget })) {
          const baseTx = Math.floor(navTargetX);
          const baseTy = Math.floor(targetGoalY);
          let foundX: number | null = null;
          let foundY: number | null = null;
          for (let r = 0; r <= 4 && foundX === null; r++) {
            for (const dx of r === 0 ? [0] : [-r, r]) {
              const tx = baseTx + dx;
              for (let dy = -2; dy <= 3; dy++) {
                const ty = baseTy + dy;
                if (
                  inBounds(tx, ty) &&
                  !this.isTileSolidForCollision(tx, ty - 1) &&
                  !this.isTileSolidForCollision(tx, ty - 2) &&
                  this.isTileSolidForCollision(tx, ty)
                ) {
                  foundX = tx + 0.5;
                  foundY = ty;
                  break;
                }
              }
              if (foundX !== null) break;
            }
          }
          if (foundX !== null && foundY !== null) {
            this.spawnParticles(bot.x, bot.y - 0.9, '#bae6fd', 8, 2.8);
            bot.x = foundX;
            bot.y = foundY;
            bot.vx = 0;
            bot.vy = 0;
            bot.crawling = false;
            bot.lastPosX = foundX;
            bot.lastPosY = foundY;
            this.spawnParticles(foundX, foundY - 0.9, '#e0f2fe', 10, 2.8);
            this.spawnFloatingText(foundX, foundY - 2.1, '💨 Tìm đường nhanh!', '#bae6fd');
          }
          bot.stuckTimer = 0;
        }
      } else {
        bot.stuckTimer = Math.max(0, (bot.stuckTimer ?? 0) - dt * 2.5);
      }
    } else {
      bot.stuckTimer = 0;
      bot.lastPosX = bot.x;
      bot.lastPosY = bot.y;
    }

    // Override bot facial expression for urgent/emotional states cleanly while preserving reaction/grief timers
    if ((bot.cryTimer ?? 0) > 0) {
      bot.expression = 'cry';
    } else if (bot.teaTimer > 0) {
      bot.expression = 'heart';
    } else if (hostileTarget) {
      bot.expression = 'pout';
    } else if ((bot.reactionTimer ?? 0) > 0) {
      // Keep active laughing/hurt/sulking/emote reaction expression visible
    } else if (botSulking) {
      bot.expression = 'pout';
    } else if (bot.sadTriggered) {
      bot.expression = 'cry';
    } else if (bot.isShivering) {
      bot.expression = 'pout';
    } else if (bot.curiousTriggered && bot.chatTimer > 0) {
      bot.expression = 'surprised';
    }

    // Water buoyancy, underwater diving & surfacing for air (skipped while climbing ladder or sitting/sleeping)
    const wasBotInWater = Boolean(bot.inWater);
    const curFootBlk = this.getBlockAt(Math.floor(bot.x), Math.floor(bot.y - 0.35));
    const curHeadBlk = this.getBlockAt(Math.floor(bot.x), Math.floor(bot.y - 1.45));
    bot.inWater = curFootBlk === BlockId.WATER || curHeadBlk === BlockId.WATER;
    const headInWater = curHeadBlk === BlockId.WATER;
    bot.headInWater = headInWater;
    const inLava = curFootBlk === BlockId.LAVA || curHeadBlk === BlockId.LAVA;
    if (!bot.sitting && !bot.sleeping && !bot.onLadder) {
      const prevDiving = Boolean(bot.isDiving);
      const waterStep = stepAiBotWaterMotion({
        inWater: bot.inWater,
        headInWater,
        vy: bot.vy,
        gravity: GRAVITY,
        dt,
        botY: bot.y,
        targetY: navTargetY,
        playerInWater: Boolean(this.player.inWater),
        playerHeadInWater: Boolean(this.player.headInWater),
        playerY: this.player.y,
        oxygen: bot.oxygen ?? 10,
        mode: this.mode,
        movingHorizontally: Math.abs(bot.vx) > 0.25,
      });
      bot.vy = waterStep.vy;
      bot.isDiving = waterStep.isDiving;
      if (bot.inWater) {
        if (!wasBotInWater) {
          this.spawnParticles(bot.x, bot.y - 0.4, '#d8f4ff', 8, 2.2);
          const sp = computeSpatialAudio(bot.x - this.player.x, bot.y - this.player.y, 18);
          if (sp.volume > 0.04) audio.waterSplash(sp.volume * 0.55);
        } else if ((waterStep.isDiving || headInWater) && Math.random() < dt * 5.5) {
          this.spawnParticles(bot.x + (Math.random() - 0.5) * 0.45, bot.y - 1.25, '#b8eeff', 1, 1.0);
        }
        if (waterStep.surfacingForAir && !prevDiving && bot.chatTimer <= 0) {
          bot.chatBubble = 'Sắp hết hơi rồi, mình ngoi lên thở xíu nha! 🫧';
          bot.chatTimer = 3.2;
        }
      }
    } else {
      bot.isDiving = false;
    }

    const wasBotOnGround = bot.onGround;
    if (!bot.sitting && !bot.sleeping) {
      const botH = bot.crawling ? 0.92 : 1.72;
      const botBox = {
        x: bot.x,
        y: bot.y,
        vx: bot.vx,
        vy: bot.vy,
        w: 0.68,
        h: botH,
        onGround: bot.onGround,
      };
      const subSteps = Math.max(1, Math.min(4, Math.ceil(dt * 60)));
      const subDt = dt / subSteps;
      let anyHitGround = false;
      let landImpactVy = 0;
      for (let s = 0; s < subSteps; s++) {
        const preVy = botBox.vy;
        const colRes = this.moveEntityWithCollisions(botBox, subDt);
        if (colRes.hitGround) {
          anyHitGround = true;
          if (preVy > landImpactVy) landImpactVy = preVy;
        }
        if (bot.onLadder && botBox.vy < 0 && colRes.hitHead) {
          botBox.vy = 0;
        }
      }
      bot.x = Math.max(2.5, Math.min(this.world.width - 2.5, botBox.x));
      bot.y = Math.max(4, Math.min(WORLD_H - 2, botBox.y));
      bot.vx = botBox.vx;
      bot.vy = botBox.vy;
      bot.onGround = bot.onLadder ? false : botBox.onGround;
      if (anyHitGround && !wasBotOnGround && landImpactVy > 7) {
        bot.squashX = 1.16;
        bot.squashY = 0.86;
      }
    }

    // Apply all player survival physics rules (drowning, fall damage, magma, fire, cactus, overheat, regen)
    const botStandingOn = this.getBlockAt(Math.floor(bot.x), Math.floor(bot.y + 0.08));
    const botCactusX = isEntityTouchingCactus(bot.x, bot.y, 0.68, bot.crawling ? 0.92 : 1.72, getB);
    const survRes = stepAiBotSurvivalRules({
      mode: this.mode,
      peaceful: this.peaceful,
      oxygen: bot.oxygen ?? 10,
      maxOxygen: bot.maxOxygen ?? 10,
      drownTimer: bot.drownTimer ?? 0,
      headInWater,
      inWater: bot.inWater,
      inLava,
      onGround: bot.onGround,
      wasOnGround: wasBotOnGround,
      y: bot.y,
      fallStartY: bot.fallStartY ?? null,
      vy: bot.vy,
      standingOnBlock: botStandingOn,
      crawling: Boolean(bot.crawling),
      feetBlock: curFootBlk,
      touchingCactus: botCactusX !== null,
      hunger: bot.hunger ?? 20,
      thirst: bot.thirst ?? 20,
      hp: bot.hp,
      maxHp: bot.maxHp,
      regenTimer: bot.regenTimer ?? 0,
      magmaTimer: bot.magmaTimer ?? 0,
      fireTimer: bot.fireTimer ?? 0,
      cactusTimer: bot.cactusTimer ?? 0,
      hotExposureSec: bot.hotExposureSec ?? 0,
      biome: botBiome,
      season: this.season,
      isSheltered: botSheltered,
      daylight: getDaylightLevel(this.timeOfDay),
      dt,
      skipHeatAccumulation: true,
    });
    const botDefense = bot.armor ? getArmorDefense(bot.armor) : 0;
    const adjustedBotDamage =
      survRes.damageTaken > 0 && botDefense > 0 && survRes.damageCause !== 'drown'
        ? computeIncomingDamage(survRes.damageTaken, botDefense)
        : survRes.damageTaken;
    const mitigatedDiff = Math.max(0, survRes.damageTaken - adjustedBotDamage);
    bot.hp = Math.min(bot.maxHp, survRes.nextHp + mitigatedDiff);
    bot.oxygen = survRes.nextOxygen;
    bot.drownTimer = survRes.nextDrownTimer;
    bot.fallStartY = survRes.nextFallStartY;
    bot.regenTimer = survRes.nextRegenTimer;
    bot.magmaTimer = survRes.nextMagmaTimer;
    bot.fireTimer = survRes.nextFireTimer;
    bot.cactusTimer = survRes.nextCactusTimer;
    if (adjustedBotDamage > 0) {
      bot.hitFlash = 0.2;
      bot.squashX = 1.18;
      bot.squashY = 0.82;
      if (survRes.damageCause === 'drown') {
        this.spawnParticles(bot.x, bot.y - 1.45, '#b8eeff', 6, 2.4);
      } else if (survRes.damageCause === 'cactus' && botCactusX !== null) {
        const pushDir = bot.x >= botCactusX ? 1 : -1;
        bot.vx = pushDir * 3.2;
        bot.vy = -2.8;
        this.spawnParticles(bot.x, bot.y - 0.9, '#59a637', 6, 2.5);
      } else if (survRes.damageCause === 'lava' || survRes.damageCause === 'magma' || survRes.damageCause === 'fire') {
        this.spawnParticles(bot.x, bot.y - 0.5, '#ff7d26', 6, 2.5);
      }
      this.spawnFloatingText(bot.x, bot.y - 2.0, `-${adjustedBotDamage} ♥`, '#fb7185');
    }
    if (bot.hp <= 0 && this.mode === 'survival') {
      bot.hp = Math.round(bot.maxHp * 0.6);
      bot.oxygen = bot.maxOxygen ?? 10;
      bot.hunger = Math.max(bot.hunger ?? 12, 12);
      bot.thirst = Math.max(bot.thirst ?? 12, 12);
      const rx = Math.max(2.5, Math.min(this.world.width - 2.5, this.player.x + (this.player.facing > 0 ? -1.8 : 1.8)));
      const rxCol = Math.floor(rx);
      let ry = this.player.y;
      const basePy = Math.round(this.player.y);
      for (let dy = 0; dy <= 5; dy++) {
        const cy = basePy - dy;
        if (
          !this.isTileSolidForCollision(rxCol, cy - 1) &&
          !this.isTileSolidForCollision(rxCol, cy - 2) &&
          this.isTileSolidForCollision(rxCol, cy)
        ) {
          ry = cy;
          break;
        }
      }
      bot.x = rx;
      bot.y = ry;
      bot.vx = 0;
      bot.vy = 0;
      bot.onLadder = false;
      bot.fallStartY = null;
      bot.expression = 'cry';
      bot.chatBubble = 'Huhu mình vừa gặp nạn và được hồi sinh cạnh bạn rồi nè!';
      bot.chatTimer = 4.2;
      this.spawnParticles(bot.x, bot.y - 1.0, '#f9a8d4', 14, 3.2);
    }
  }

  private render() {
    const shakeMag = this.trauma * this.trauma * 10;
    const dizzySwayX = this.isDizzy ? Math.sin(this.elapsed * 3.1) * (3 + 4.5 * this.dizzyLevel) : 0;
    const dizzySwayY = this.isDizzy ? Math.cos(this.elapsed * 2.4) * (2 + 3 * this.dizzyLevel) : 0;
    const shakeX = (Math.random() * 2 - 1) * shakeMag + dizzySwayX;
    const shakeY = (Math.random() * 2 - 1) * shakeMag + dizzySwayY;

    const target =
      this.screenState === 'playing' && !this.modal
        ? this.usedKeyboardAim
          ? this.getFrontTargetTile()
          : this.getTargetTile()
        : null;
    const nearbyV = this.screenState === 'playing' && !this.modal ? this.getNearbyVillager(MAX_REACH) : null;

    const pCol = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.x)));
    let surfaceYAtPlayer = 39;
    for (let sy = 4; sy < WORLD_H - 2; sy++) {
      const sb = this.world.tiles[tileIndex(pCol, sy)] as BlockId;
      if (
        isBlockSolid(sb) &&
        sb !== BlockId.OAK_LOG &&
        sb !== BlockId.BIRCH_LOG &&
        sb !== BlockId.SPRUCE_LOG &&
        sb !== BlockId.ACACIA_LOG &&
        sb !== BlockId.OAK_LEAVES &&
        sb !== BlockId.BIRCH_LEAVES &&
        sb !== BlockId.SPRUCE_LEAVES &&
        sb !== BlockId.ACACIA_LEAVES
      ) {
        surfaceYAtPlayer = sy;
        break;
      }
    }
    const isDeepPit =
      this.screenState === 'playing' &&
      isDeepPitVignetteActive({
        playerY: this.player.y,
        surfaceY: surfaceYAtPlayer,
      });

    // Smooth wind-angle weather shelter detection (-windVx / windVy) so rain/snow/regional effects smoothly fade indoors
    const ptxR = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.x)));
    const curBiomeR = this.world.biomes[ptxR] ?? 'plains';
    const regionalWeather =
      this.currentDimension === 'nether'
        ? 'clear'
        : resolveBiomeWeather(this.weather, curBiomeR, this.season, this.timeOfDay);
    const wind = getWeatherWindVector(regionalWeather, this.elapsed);
    const shelterRes =
      regionalWeather === 'clear' || regionalWeather === 'heatwave'
        ? { sheltered: false, hitTile: null }
        : checkWeatherShelter({
            x: this.player.x,
            y: this.player.y,
            h: this.player.h,
            windVx: wind.vx,
            windVy: Math.max(2, wind.vy),
            getBlock: (tx, ty) => this.getBlockAt(tx, ty),
          });
    const targetShelter = shelterRes.sheltered ? 1 : 0;
    this.shelterFactor += (targetShelter - this.shelterFactor) * Math.min(1, this.lastFrameDt * 5.2);

    const visibleRemotePlayers = this.remotePlayers
      .filter((rp) => rp.dimension === this.currentDimension)
      .map((rp) => {
        const bubble = this.peerChatBubbles.get(rp.id);
        return bubble ? { ...rp, chatBubble: bubble.text, chatTimer: bubble.timer } : rp;
      });

    this.renderer.render(this.ctx, this.viewW, this.viewH, {
      world: this.world,
      player: this.player,
      aiBot: this.aiBot,
      remotePlayers: visibleRemotePlayers,
      dimension: this.currentDimension,
      mobs: this.mobs,
      drops: this.drops,
      projectiles: this.projectiles,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      camX: this.camX,
      camY: this.camY,
      shakeX,
      shakeY,
      day: this.day,
      timeOfDay: this.timeOfDay,
      season: this.season,
      weather: this.weather,
      regionalWeather,
      lightningFlash: this.lightningFlash,
      elapsed: this.elapsed,
      dt: this.lastFrameDt,
      shelterFactor: this.currentDimension === 'nether' ? 1 : this.shelterFactor,
      targetTile: target,
      miningTile: this.miningProgress > 0 ? { x: this.miningX, y: this.miningY, progress: this.miningProgress } : null,
      showHudReticle: this.screenState === 'playing' && !this.modal && !this.sleepTransition.active,
      nearbyVillagerId: nearbyV?.id ?? null,
      sleepOverlay: this.sleepTransition.active ? this.sleepTransition.progress : undefined,
      isDeepPit,
      eatProgress: this.eatProgress,
      drinkProgress: Math.max(this.drinkProgress, this.drinkVisualTimer),
      fishing: this.fishing,
      fallingTrees: this.fallingTrees,
      ignitedTnts: this.ignitedTnts,
      selectedHousePreset: this.selectedHousePreset,
      postRainRainbowTimer: this.postRainRainbowTimer,
      ridingMobId: this.player.ridingMobId ?? null,
      kiteFlying: this.isPlayerFlyingKite(),
      kiteHeight: this.kiteHeight,
      springFireworks: this.springFireworks,
      bowAim: this.bowDrawing
        ? {
            active: true,
            charge: this.bowDrawCharge,
            angle: this.bowAimAngle,
            originX: this.player.x,
            originY: this.player.y - 1.15,
          }
        : null,
    });

    if (this.minimapCanvas && this.screenState === 'playing') {
      this.minimapAccum += this.lastFrameDt;
      if (this.minimapAccum >= 0.12) {
        this.minimapAccum = 0;
        const mctx = this.minimapCanvas.getContext('2d');
        if (mctx) {
          this.renderer.renderMinimap(
            mctx,
            this.minimapCanvas.width,
            this.minimapCanvas.height,
            this.world,
            this.player,
            this.mobs,
            this.currentDimension
          );
        }
      }
    }
  }

  private switchDimension(targetDim: DimensionId, portalHintX: number, portalHintY: number, silent = false) {
    if (this.currentDimension === targetDim) return;
    this.ignitedTnts = [];
    const prevSnapshot = {
      world: this.world,
      mobs: this.mobs,
      drops: this.drops,
      projectiles: this.projectiles,
      fluidLevel: this.fluidLevel,
      fallingTrees: this.fallingTrees,
    };
    if (this.currentDimension === 'overworld') {
      this.overworldCache = prevSnapshot;
    } else {
      this.netherCache = prevSnapshot;
    }

    this.currentDimension = targetDim;
    if (targetDim === 'nether') {
      if (!this.netherCache) {
        const owWorld = this.overworldCache ? this.overworldCache.world : prevSnapshot.world;
        const gen = generateNetherWorld(owWorld.seed, owWorld.width, portalHintX);
        if (this.pendingNetherTileDeltas.size > 0) {
          for (const [k, blk] of this.pendingNetherTileDeltas.entries()) {
            const [txStr, tyStr] = k.split(',');
            const tx = Number(txStr);
            const ty = Number(tyStr);
            if (tx >= 0 && tx < gen.world.width && ty >= 0 && ty < WORLD_H) {
              gen.world.tiles[ty * gen.world.width + tx] = blk;
            }
          }
          this.pendingNetherTileDeltas.clear();
        }
        gen.world.chests = mergeContainerStates(gen.world.chests, this.pendingNetherContainers.chests);
        gen.world.furnaces = mergeContainerStates(gen.world.furnaces, this.pendingNetherContainers.furnaces);
        gen.world.campfires = mergeContainerStates(gen.world.campfires, this.pendingNetherContainers.campfires);
        gen.world.furnitureStates = mergeContainerStates(
          gen.world.furnitureStates,
          this.pendingNetherContainers.furnitureStates
        );
        this.pendingNetherContainers = { chests: {}, furnaces: {}, campfires: {}, furnitureStates: {} };
        this.netherCache = {
          world: gen.world,
          mobs: this.peaceful ? gen.initialMobs.filter((m) => !m.hostile) : gen.initialMobs,
          drops: [],
          projectiles: [],
          fluidLevel: new Uint8Array(gen.world.width * WORLD_H),
          fallingTrees: [],
        };
      }
      this.world = this.netherCache.world;
      this.mobs = this.netherCache.mobs;
      this.drops = this.netherCache.drops;
      this.projectiles = this.netherCache.projectiles;
      this.fluidLevel = this.netherCache.fluidLevel;
      this.fallingTrees = this.netherCache.fallingTrees;
    } else if (this.overworldCache) {
      this.world = this.overworldCache.world;
      this.mobs = this.overworldCache.mobs;
      this.drops = this.overworldCache.drops;
      this.projectiles = this.overworldCache.projectiles;
      this.fluidLevel = this.overworldCache.fluidLevel;
      this.fallingTrees = this.overworldCache.fallingTrees;
    }

    setActiveWorldWidth(this.world.width);
    this.nextEntityId = Math.max(this.nextEntityId, this.mobs.reduce((mx, m) => Math.max(mx, m.id), 100) + 1);

    if (!silent) {
      const dest = this.ensureLinkedReturnPortal(portalHintX, portalHintY);
      this.spawnParticles(this.player.x, this.player.y - 1.0, '#b96bff', 16, 4.5);
      this.player.x = dest.x;
      this.player.y = dest.y;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.fallStartY = dest.y;
      this.portalCooldown = 3.5;
      this.trauma = Math.min(1, this.trauma + 0.25);
      this.camX = this.player.x;
      this.camY = this.player.y - 2;
      this.spawnParticles(this.player.x, this.player.y - 1.0, '#c77dff', 18, 4.8);
      audio.portalTravel();
      if (targetDim === 'nether') {
        this.unlockAchievement('enter_nether');
      }
      this.showToast(
        targetDim === 'nether'
          ? 'Đã bước qua Cổng sang Địa ngục!'
          : 'Đã quay về Thế giới Chính qua Cổng Địa ngục!'
      );
      this.emitSnapshot(true);
    }
  }

  private ensureLinkedReturnPortal(hintX: number, _hintY: number): { x: number; y: number } {
    const cx = Math.max(12, Math.min(this.world.width - 12, Math.round(hintX)));
    // Look for nearest existing lit NETHER_PORTAL around cx
    let bestPortal: { x: number; y: number; dist: number } | null = null;
    for (let dx = -24; dx <= 24; dx++) {
      const tx = cx + dx;
      if (tx < 2 || tx >= this.world.width - 2) continue;
      for (let ty = 8; ty < WORLD_H - 8; ty++) {
        if (this.getBlockAt(tx, ty) === BlockId.NETHER_PORTAL && this.getBlockAt(tx, ty + 1) === BlockId.OBSIDIAN) {
          const d = Math.abs(tx - cx);
          if (!bestPortal || d < bestPortal.dist) {
            bestPortal = { x: tx, y: ty + 1, dist: d };
          }
        }
      }
    }
    if (bestPortal) {
      return { x: bestPortal.x + 0.5, y: bestPortal.y };
    }

    // Build a clean safe Obsidian landing pad & lit return portal
    const baseY = this.currentDimension === 'nether' ? 58 : Math.max(16, Math.min(72, this.getSurfaceYAtTile(cx)));
    const setTileSynced = (x: number, y: number, b: BlockId) => {
      if (!inBounds(x, y)) return;
      const idx = tileIndex(x, y);
      this.world.tiles[idx] = b;
      this.fluidLevel[idx] = 0;
      this.syncTileUpdate(x, y, b);
    };
    for (let x = cx - 4; x <= cx + 5; x++) {
      for (let y = baseY - 6; y < baseY; y++) {
        setTileSynced(x, y, BlockId.AIR);
      }
      setTileSynced(x, baseY, BlockId.OBSIDIAN);
      if (this.currentDimension === 'nether') {
        setTileSynced(x, baseY + 1, BlockId.NETHER_BRICK);
      }
    }
    for (let x = cx - 1; x <= cx + 2; x++) {
      setTileSynced(x, baseY, BlockId.OBSIDIAN);
      setTileSynced(x, baseY - 4, BlockId.OBSIDIAN);
    }
    for (let y = baseY - 4; y <= baseY; y++) {
      setTileSynced(cx - 1, y, BlockId.OBSIDIAN);
      setTileSynced(cx + 2, y, BlockId.OBSIDIAN);
    }
    for (let y = baseY - 3; y <= baseY - 1; y++) {
      setTileSynced(cx, y, BlockId.NETHER_PORTAL);
      setTileSynced(cx + 1, y, BlockId.NETHER_PORTAL);
    }
    return { x: cx + 0.5, y: baseY };
  }

  private getSurfaceYAtTile(col: number): number {
    const safeCol = Math.max(0, Math.min(this.world.width - 1, col));
    for (let sy = 4; sy < WORLD_H - 2; sy++) {
      const sb = this.world.tiles[tileIndex(safeCol, sy)] as BlockId;
      if (
        isBlockSolid(sb) &&
        sb !== BlockId.OAK_LOG &&
        sb !== BlockId.BIRCH_LOG &&
        sb !== BlockId.SPRUCE_LOG &&
        sb !== BlockId.ACACIA_LOG &&
        sb !== BlockId.CHERRY_LOG &&
        sb !== BlockId.DARK_OAK_LOG &&
        sb !== BlockId.MANGROVE_LOG
      ) {
        return sy;
      }
    }
    return 39;
  }

  private findVillagerWorkstation(
    m: MobEntity
  ):
    | { kind: 'repair'; x: number; y: number; block: BlockId; repairEntry: VillagePlanTile }
    | { kind: 'clear_grass'; x: number; y: number; block: BlockId }
    | { kind: 'work'; x: number; y: number; block: BlockId }
    | null {
    const cx = Math.floor(m.workX ?? m.homeX);
    const cy = Math.floor(m.y - 0.5);

    // Villagers focus directly on their assigned profession stations (no house-repair / stray-grass pacing loops!)
    // Miner villagers actively mine stone/ores at quarry/mine and smelt/craft items to sell!
    if (m.profession === 'miner') {
      const bag = m.minerOreBag ?? {};
      const bagTotal = Object.values(bag).reduce((s, v) => s + v, 0);
      const goCraft = bagTotal >= 3 || (m.minerCraftTimer ?? 0) <= 0 && bagTotal >= 1;
      if (goCraft) {
        for (const wanted of [BlockId.FURNACE, BlockId.CRAFTING_TABLE]) {
          let best: { x: number; y: number; dist: number } | null = null;
          for (let dx = -22; dx <= 22; dx++) {
            for (let dy = -5; dy <= 4; dy++) {
              const tx = cx + dx;
              const ty = cy + dy;
              if (!inBounds(tx, ty)) continue;
              if (this.getBlockAt(tx, ty) === wanted) {
                const d = Math.abs(tx + 0.5 - m.x) + Math.abs(dy) * 2;
                if (!best || d < best.dist) best = { x: tx, y: ty, dist: d };
              }
            }
          }
          if (best) return { kind: 'work', x: best.x, y: best.y, block: wanted };
        }
      }
      const planSet = new Set((this.world.villagePlan ?? []).map((p) => `${p.x},${p.y}`));
      let bestMine: { x: number; y: number; block: BlockId; dist: number } | null = null;
      for (let dx = -20; dx <= 20; dx++) {
        for (let dy = -6; dy <= 8; dy++) {
          const tx = cx + dx;
          const ty = cy + dy;
          if (!inBounds(tx, ty)) continue;
          if (planSet.has(`${tx},${ty}`)) continue;
          const b = this.getBlockAt(tx, ty);
          if (!isMinerMineableBlock(b)) continue;
          const isOre =
            b === BlockId.COAL_ORE ||
            b === BlockId.COPPER_ORE ||
            b === BlockId.IRON_ORE ||
            b === BlockId.GOLD_ORE ||
            b === BlockId.DIAMOND_ORE;
          const d = Math.abs(tx + 0.5 - m.x) + Math.abs(dy) * 1.8 - (isOre ? 3.5 : 0);
          if (!bestMine || d < bestMine.dist) {
            bestMine = { x: tx, y: ty, block: b, dist: d };
          }
        }
      }
      if (bestMine) return { kind: 'work', x: bestMine.x, y: bestMine.y, block: bestMine.block };
      return null;
    }

    if (m.profession === 'blacksmith') {
      // Blacksmith alternates between mining exposed IRON_ORE near forge and smelting at FURNACE!
      const preferOre = Math.floor(this.elapsed / 9 + m.id) % 2 === 0;
      const order: BlockId[] = preferOre
        ? [BlockId.IRON_ORE, BlockId.FURNACE]
        : [BlockId.FURNACE, BlockId.IRON_ORE];
      for (const wanted of order) {
        let best: { x: number; y: number; dist: number } | null = null;
        for (let dx = -20; dx <= 20; dx++) {
          for (let dy = -4; dy <= 3; dy++) {
            const tx = cx + dx;
            const ty = cy + dy;
            if (!inBounds(tx, ty)) continue;
            if (this.getBlockAt(tx, ty) === wanted) {
              const d = Math.abs(tx + 0.5 - m.x) + Math.abs(dy) * 2;
              if (!best || d < best.dist) best = { x: tx, y: ty, dist: d };
            }
          }
        }
        if (best) return { kind: 'work', x: best.x, y: best.y, block: wanted };
      }
      return null;
    }

    if (m.profession === 'farmer') {
      const scanTargets: BlockId[] = [
        BlockId.WHEAT_3,
        BlockId.FARMLAND,
        BlockId.WHEAT_0,
        BlockId.WHEAT_1,
        BlockId.WHEAT_2,
      ];
      for (const wanted of scanTargets) {
        let best: { x: number; y: number; dist: number } | null = null;
        for (let dx = -16; dx <= 16; dx++) {
          for (let dy = -3; dy <= 3; dy++) {
            const tx = cx + dx;
            const ty = cy + dy;
            if (!inBounds(tx, ty)) continue;
            const b = this.getBlockAt(tx, ty);
            if (b !== wanted) continue;
            if (wanted === BlockId.FARMLAND && (!inBounds(tx, ty - 1) || this.getBlockAt(tx, ty - 1) !== BlockId.AIR)) {
              continue;
            }
            const d = Math.abs(tx + 0.5 - m.x) + Math.abs(dy) * 2;
            if (!best || d < best.dist) best = { x: tx, y: ty, dist: d };
          }
        }
        if (best) return { kind: 'work', x: best.x, y: best.y, block: wanted };
      }
      for (let dx = -10; dx <= 10; dx++) {
        const tx = cx + dx;
        for (let dy = -2; dy <= 2; dy++) {
          const ty = cy + dy;
          if (!inBounds(tx, ty) || !inBounds(tx, ty - 1)) continue;
          const b = this.getBlockAt(tx, ty);
          if ((b === BlockId.GRASS || b === BlockId.DIRT) && this.getBlockAt(tx, ty - 1) === BlockId.AIR) {
            return { kind: 'work', x: tx, y: ty, block: b };
          }
        }
      }
      return null;
    }

    const targets: BlockId[] =
      m.profession === 'librarian'
        ? [BlockId.BOOKSHELF]
        : [BlockId.CRAFTING_TABLE, BlockId.CHEST];

    for (const wanted of targets) {
      let best: { x: number; y: number; dist: number } | null = null;
      for (let dx = -16; dx <= 16; dx++) {
        for (let dy = -3; dy <= 3; dy++) {
          const tx = cx + dx;
          const ty = cy + dy;
          if (!inBounds(tx, ty)) continue;
          if (this.getBlockAt(tx, ty) === wanted) {
            const d = Math.abs(tx + 0.5 - m.x) + Math.abs(dy) * 2;
            if (!best || d < best.dist) best = { x: tx, y: ty, dist: d };
          }
        }
      }
      if (best) return { kind: 'work', x: best.x, y: best.y, block: wanted };
    }
    return null;
  }

  private performVillagerJob(
    m: MobEntity,
    station:
      | { kind: 'repair'; x: number; y: number; block: BlockId; repairEntry: VillagePlanTile }
      | { kind: 'clear_grass'; x: number; y: number; block: BlockId }
      | { kind: 'work'; x: number; y: number; block: BlockId }
  ) {
    const { x: tx, y: ty, block } = station;
    if (!inBounds(tx, ty)) return;
    const idx = tileIndex(tx, ty);

    if (station.kind === 'repair') {
      const entry = station.repairEntry;
      m.jobTool = 'hammer';
      m.attackAnim = 0.42;
      if (entry.wall !== WallId.NONE) {
        this.world.walls[idx] = entry.wall;
      }
      if (entry.tile !== BlockId.AIR) {
        this.world.tiles[idx] = entry.tile;
      }
      this.spawnParticles(tx + 0.5, ty + 0.5, '#f2d085', 7, 2.8);
      this.spawnFloatingText(m.x, m.y - 2.1, 'Sửa nhà!', '#ffe082');
      if (Math.hypot(m.x - this.player.x, m.y - this.player.y) < 16) {
        const spR = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 16);
        audio.blockPlace('wood', spR.pan, Math.max(0.2, spR.volume * 0.65));
      }
      return;
    }

    if (station.kind === 'clear_grass') {
      m.jobTool = 'hoe';
      m.attackAnim = 0.38;
      if (this.getBlockAt(tx, ty) === BlockId.TALL_GRASS) {
        this.world.tiles[idx] = BlockId.AIR;
        this.spawnParticles(tx + 0.5, ty + 0.6, '#6cb83d', 6, 2.4);
        this.spawnFloatingText(m.x, m.y - 2.1, 'Dọn cỏ', '#a6f07e');
        if (Math.hypot(m.x - this.player.x, m.y - this.player.y) < 14) {
          const spG = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 14);
          audio.blockBreak('leaves', spG.pan, Math.max(0.18, spG.volume * 0.6));
        }
      }
      return;
    }

    if (m.profession === 'miner') {
      m.jobTool = 'pickaxe';
      m.attackAnim = 0.45;
      const spM = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 16);
      if (block === BlockId.FURNACE || block === BlockId.CRAFTING_TABLE) {
        const crafted = stepMinerVillagerCraft(m.minerOreBag ?? {}, m.trades ?? []);
        m.minerOreBag = crafted.bag;
        m.trades = crafted.trades;
        m.minerCraftTimer = 8;
        if (crafted.craftedItemId) {
          const itemName = ITEM_DEFS[crafted.craftedItemId]?.name ?? crafted.craftedItemId;
          this.spawnParticles(tx + 0.5, ty + 0.3, '#ffd954', 9, 3.2);
          this.spawnFloatingText(m.x, m.y - 2.2, `Chế ${itemName}!`, '#ffe680');
          if (spM.volume > 0.05) audio.mineHit('metal', spM.pan, spM.volume * 0.65);
        } else {
          this.spawnParticles(tx + 0.5, ty + 0.3, '#ffb35c', 5, 2.2);
          this.spawnFloatingText(m.x, m.y - 2.1, 'Kiểm tra lò', '#ffd494');
        }
      } else if (isMinerMineableBlock(block)) {
        m.minerOreBag = collectMinerOre(m.minerOreBag ?? {}, block);
        m.minerCraftTimer = 6;
        const oreColor =
          block === BlockId.DIAMOND_ORE ? '#4ef2ff' :
          block === BlockId.GOLD_ORE ? '#ffe052' :
          block === BlockId.IRON_ORE ? '#e6c5a3' :
          block === BlockId.COPPER_ORE ? '#e08448' :
          block === BlockId.COAL_ORE ? '#484c54' : '#9aa0a8';
        this.spawnParticles(tx + 0.5, ty + 0.4, oreColor, 7, 3.2);
        this.spawnFloatingText(m.x, m.y - 2.1, `Đào ${BLOCK_DEFS[block]?.name ?? 'khoáng sản'}`, oreColor);
        if (spM.volume > 0.05) audio.mineHit('stone', spM.pan, spM.volume * 0.72);
        if (Math.random() < 0.45 && ty < this.world.villageY + 6) {
          this.world.tiles[idx] = block === BlockId.STONE ? BlockId.AIR : BlockId.COBBLESTONE;
        }
      }
      return;
    }

    if (m.profession === 'farmer') {
      m.jobTool = 'hoe';
      m.attackAnim = 0.42;
      if (block === BlockId.WHEAT_3) {
        this.world.tiles[idx] = BlockId.WHEAT_0;
        this.spawnParticles(tx + 0.5, ty + 0.5, '#ffe066', 6, 3);
        this.spawnFloatingText(m.x, m.y - 2.1, 'Thu hoạch & Gieo', '#ffe066');
      } else if (block === BlockId.WHEAT_0 || block === BlockId.WHEAT_1 || block === BlockId.WHEAT_2) {
        this.world.tiles[idx] = block + 1;
        this.spawnParticles(tx + 0.5, ty + 0.5, '#78f084', 5, 2.5);
        this.spawnFloatingText(m.x, m.y - 2.1, 'Chăm lúa', '#78f084');
      } else if (block === BlockId.FARMLAND && inBounds(tx, ty - 1) && this.getBlockAt(tx, ty - 1) === BlockId.AIR) {
        this.world.tiles[tileIndex(tx, ty - 1)] = BlockId.WHEAT_0;
        this.spawnParticles(tx + 0.5, ty - 0.5, '#9ce066', 6, 2.5);
        this.spawnFloatingText(m.x, m.y - 2.1, 'Trồng lúa', '#9ce066');
      } else if ((block === BlockId.GRASS || block === BlockId.DIRT) && inBounds(tx, ty - 1) && this.getBlockAt(tx, ty - 1) === BlockId.AIR) {
        this.world.tiles[idx] = BlockId.FARMLAND;
        this.world.tiles[tileIndex(tx, ty - 1)] = BlockId.WHEAT_0;
        this.spawnParticles(tx + 0.5, ty - 0.4, '#8c6239', 6, 2.6);
        this.spawnFloatingText(m.x, m.y - 2.1, 'Trồng lúa', '#9ce066');
      }
      if (Math.hypot(m.x - this.player.x, m.y - this.player.y) < 14) {
        const spJ = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 14);
        audio.tillDirt();
        if (spJ.volume > 0.25) audio.mineHit('dirt', spJ.pan, spJ.volume * 0.65);
      }
    } else if (m.profession === 'blacksmith') {
      m.jobTool = 'pickaxe';
      m.attackAnim = 0.45;
      const spS = computeSpatialAudio(m.x - this.player.x, m.y - this.player.y, 15);
      if (block === BlockId.IRON_ORE) {
        this.spawnParticles(tx + 0.5, ty + 0.4, '#d9b99b', 7, 3.4);
        this.spawnFloatingText(m.x, m.y - 2.1, 'Đào quặng sắt', '#e6c5a3');
        if (spS.volume > 0.05) {
          audio.mineHit('stone', spS.pan, spS.volume * 0.72);
        }
        if (Math.random() < 0.35 && ty < this.world.villageY) {
          this.world.tiles[idx] = BlockId.COBBLESTONE;
        }
      } else {
        this.spawnParticles(tx + 0.5, ty + 0.25, '#ff9c33', 6, 3.2);
        this.spawnFloatingText(m.x, m.y - 2.1, 'Rèn sắt', '#ffb35c');
        if (spS.volume > 0.05) {
          audio.mineHit('metal', spS.pan, spS.volume * 0.65);
        }
      }
    } else if (m.profession === 'librarian') {
      m.jobTool = 'book';
      m.attackAnim = 0.4;
      this.spawnParticles(tx + 0.5, ty + 0.3, '#f7e6a3', 5, 2.2);
      this.spawnFloatingText(m.x, m.y - 2.1, 'Đọc sách', '#e8f0ff');
    } else {
      m.jobTool = null;
      this.spawnParticles(tx + 0.5, ty + 0.2, '#f2eee6', 5, 2.0);
      this.spawnFloatingText(m.x, m.y - 2.1, 'Chuẩn bị đồ', '#ffd7b3');
    }
  }

  private findNearestBed(homeX: number, y: number, selfId: number): { x: number; y: number } | null {
    const cx = Math.floor(homeX);
    const cy = Math.floor(y);
    let best: { x: number; y: number; dist: number } | null = null;
    for (let dx = -24; dx <= 24; dx++) {
      for (let dy = -6; dy <= 6; dy++) {
        const tx = cx + dx;
        const ty = cy + dy;
        if (!inBounds(tx, ty)) continue;
        if (
          this.getBlockAt(tx, ty) === BlockId.BED &&
          !isBedClaimedByOther(tx, ty, selfId, this.mobs, this.player)
        ) {
          const dist = Math.abs(dx) + Math.abs(dy) * 2;
          if (!best || dist < best.dist) best = { x: tx, y: ty, dist };
        }
      }
    }
    return best ? { x: best.x, y: best.y } : null;
  }

  private getNearbyInteractHint(): string | null {
    if (this.screenState !== 'playing' || this.modal) return null;
    const nearbyV = this.getNearbyVillager(MAX_REACH);
    if (nearbyV) {
      const prof = VILLAGER_PROFESSION_LABELS[nearbyV.profession ?? 'farmer'];
      return nearbyV.sleeping
        ? `Chạm vào ${nearbyV.villagerName} (${prof}) để đánh thức & giao dịch`
        : `Chạm vào ${nearbyV.villagerName} (${prof}) để giao dịch`;
    }
    const px = Math.floor(this.player.x);
    const py = Math.floor(this.player.y - 0.8);
    const isNight = this.timeOfDay > 0.52 || this.timeOfDay < 0.04;
    let best: { kind: string; block: BlockId; dist: number } | null = null;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const tx = px + dx;
        const ty = py + dy;
        if (!inBounds(tx, ty)) continue;
        const b = this.world.tiles[tileIndex(tx, ty)] as BlockId;
        const inter = BLOCK_DEFS[b]?.interactive;
        if (inter) {
          const d = Math.hypot(tx + 0.5 - this.player.x, ty + 0.5 - (this.player.y - 0.8));
          if (d <= 2.9 && (!best || d < best.dist)) best = { kind: inter, block: b, dist: d };
        }
      }
    }
    if (!best) {
      if (this.player.thirst < this.player.maxThirst - 2 && this.findNearbyWaterTile()) {
        return 'Chạm vào Nước (hoặc bấm F) để uống nước!';
      }
      return null;
    }
    switch (best.kind) {
      case 'crafting_table':
        return 'Chạm vào Bàn chế tạo để mở';
      case 'furnace':
        return 'Chạm vào Lò nung để mở';
      case 'chest':
        return 'Chạm vào Rương gỗ để mở';
      case 'barrel':
        return 'Chạm vào Thùng gỗ sồi để mở';
      case 'chair':
        return 'Chạm vào Ghế gỗ để ngồi nghỉ';
      case 'table':
        return 'Chạm vào Bàn trang trí để đổi đồ trên bàn';
      case 'lantern':
        return 'Chạm vào Đèn lồng ấm để bật/tắt';
      case 'flower_pot':
        return 'Chạm vào Chậu hoa để đổi loài hoa (8 loại)';
      case 'bonsai_pot':
      case 'succulent_pot':
      case 'tulip_pot':
      case 'rose_bush_pot':
        return 'Chạm vào Chậu cây cảnh để đổi màu sắc';
      case 'gift_box':
        return 'Chạm vào Hộp quà Noel để đổi màu gói quà';
      case 'christmas_tree':
        return 'Chạm vào Cây thông Noel để đổi kiểu đèn';
      case 'chess_table':
        return 'Chạm vào Bàn cờ vua để chơi cờ';
      case 'painting':
        return 'Chạm vào Tranh treo tường để đổi bức tranh';
      case 'fireplace':
        return 'Chạm vào Lò sưởi ấm để nhóm/tắt lửa';
      case 'jukebox':
        return 'Chạm vào Hộp nhạc để mở nhạc';
      case 'campfire':
        return 'Cầm Cá tươi nhấn Lửa trại để nướng cá thơm!';
      case 'door':
        return best.block === BlockId.DOOR_CLOSED
          ? 'Chạm vào Cửa gỗ để mở'
          : 'Chạm vào Cửa gỗ để đóng';
      case 'bed':
        return isNight
          ? 'Chạm vào Giường để ngủ qua đêm'
          : 'Chạm vào Giường để đặt điểm hồi sinh';
      case 'wheat_ripe':
        return 'Chạm vào Lúa chín để thu hoạch';
      case 'harvest_food':
        return `Chạm để hái ${BLOCK_DEFS[best.block]?.name ?? 'thực phẩm'}`;
      case 'bookshelf':
        return 'Chạm vào Kệ sách để đọc';
      case 'tnt':
        return 'Chạm vào TNT để kích nổ!';
      default:
        return null;
    }
  }

  private computeEntityEnvironment(
    x: number,
    y: number,
    h: number,
    armor: Record<ArmorSlot, ItemStack | null> | undefined,
    inWater: boolean
  ) {
    const ptx = Math.max(0, Math.min(this.world.width - 1, Math.floor(x)));
    const pty = Math.max(0, Math.min(WORLD_H - 1, Math.floor(y)));
    const curBiome = this.world.biomes[ptx] ?? 'plains';
    let nearHeatSource = false;
    let nearLava = false;
    let nearColdSource = false;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const bx = ptx + dx;
        const by = pty + dy;
        if (!inBounds(bx, by)) continue;
        const bb = this.getBlockAt(bx, by);
        if (bb === BlockId.LAVA) {
          nearLava = true;
          nearHeatSource = true;
        } else if (
          bb === BlockId.CAMPFIRE ||
          bb === BlockId.FIREPLACE ||
          bb === BlockId.STOVE ||
          bb === BlockId.FURNACE ||
          bb === BlockId.FIRE ||
          bb === BlockId.MAGMA_BLOCK
        ) {
          nearHeatSource = true;
        } else if (
          (bb === BlockId.PACKED_ICE || bb === BlockId.SNOW_BLOCK) &&
          Math.abs(dx) <= 2 &&
          Math.abs(dy) <= 2
        ) {
          nearColdSource = true;
        }
      }
    }
    const shelterRes = checkWeatherShelter({
      x: ptx + 0.5,
      y: pty,
      h,
      windVx: 0,
      windVy: 10,
      maxDist: 16,
      getBlock: (tx, ty) => (inBounds(tx, ty) ? this.getBlockAt(tx, ty) : BlockId.AIR),
    });
    const wearingWarmCoat = armor?.chestplate?.id === 'warm_coat';
    const wearingRaincoat = armor?.chestplate?.id === 'raincoat';
    const wearingCoolingCoat = armor?.chestplate?.id === 'cooling_coat';
    const temp = computeAmbientTemperature({
      biome: curBiome,
      season: this.season,
      weather: this.weather,
      dimension: this.currentDimension,
      daylight: getDaylightLevel(this.timeOfDay),
      nearHeatSource,
      nearLava,
      nearColdSource,
      sheltered: shelterRes.sheltered,
      wearingWarmCoat,
      wearingRaincoat,
      wearingCoolingCoat,
      inWater,
    });
    const regWeather =
      this.currentDimension === 'nether'
        ? 'clear'
        : resolveBiomeWeather(this.weather, curBiome, this.season, this.timeOfDay);
    return {
      temp,
      curBiome,
      regWeather,
      nearHeatSource,
      ptx,
      headY: Math.floor(y - 1),
      sheltered: shelterRes.sheltered,
      wearingWarmCoat,
      wearingRaincoat,
      wearingCoolingCoat,
    };
  }

  private computePlayerEnvironment() {
    return this.computeEntityEnvironment(
      this.player.x,
      this.player.y,
      this.player.h,
      this.player.armor,
      Boolean(this.player.inWater)
    );
  }

  private emitSnapshot(force: boolean) {
    if (!force && !this.onSnapshot) return;
    const interactHint = this.getNearbyInteractHint();

    let activeFurnace: FurnaceState | null = null;
    if (this.modal?.kind === 'furnace') {
      activeFurnace = { ...this.getOrCreateFurnace(this.modal.key) };
    }
    let activeChest = null;
    if (this.modal?.kind === 'chest' && this.world.chests[this.modal.key]) {
      activeChest = {
        key: this.modal.key,
        items: this.world.chests[this.modal.key].items.map((s) => (s ? { ...s } : null)),
      };
    }
    let activeVillager = null;
    if (this.modal?.kind === 'trade') {
      const mobId = this.modal.mobId;
      const v = this.mobs.find((m) => m.id === mobId);
      if (v && v.trades && v.profession) {
        activeVillager = {
          id: v.id,
          name: v.villagerName ?? 'Dân làng',
          profession: v.profession,
          trades: v.trades.map((t) => ({ ...t })),
        };
      }
    }

    const ptx = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.x)));
    const pty = Math.round(this.player.y);
    let nearestStructure: string | null = null;
    if (this.world.structures && this.world.structures.length > 0) {
      let bestDist = 48;
      for (const s of this.world.structures) {
        const d = Math.hypot(s.x - this.player.x, s.y - this.player.y);
        if (d < bestDist) {
          bestDist = d;
          nearestStructure = `${s.name} (${Math.round(d)}m)`;
        }
      }
    }

    const { temp, curBiome, wearingWarmCoat, wearingRaincoat, wearingCoolingCoat } = this.computePlayerEnvironment();
    this.smoothTempValue += (temp.value - this.smoothTempValue) * 0.25;
    const displayTempVal = Math.round(this.smoothTempValue);

    this.onSnapshot({
      screenState: this.screenState,
      mode: this.mode,
      peaceful: this.peaceful,
      isFlying: this.player.isFlying,
      isSprinting: Boolean(this.player.isSprinting),
      isCrawling: Boolean(this.player.crawling),
      isSitting: Boolean(this.player.sitting),
      inWater: Boolean(this.player.inWater),
      onLadder: Boolean(this.player.onLadder),
      eatProgress: this.eatProgress,
      drinkProgress: Math.max(this.drinkProgress, this.drinkVisualTimer),
      appearance: { ...this.appearance },
      expression: this.player.expression ?? this.appearance.expression ?? 'normal',
      activeEmote: (this.player.emoteTimer ?? 0) > 0 ? (this.player.emote ?? null) : null,
      aiBot: this.aiBot && this.aiBot.enabled ? buildAiBotHudSnapshot(this.aiBot) : null,
      fishing: this.fishing ? { ...this.fishing } : null,
      rodBaited: this.rodBaited,
      kiteFlying: this.isPlayerFlyingKite(),
      kiteHeight: this.kiteHeight,
      tetheredKiteCount: this.world.tetheredKites?.length ?? 0,
      headphoneConnected: canConnectHeadphones(
        this.player.armor.helmet?.id,
        this.player.inventory[this.player.selectedSlot]?.id
      ),
      headphonePlaying: audio.getHeadphoneState().playing,
      headphoneTrackIndex: audio.getHeadphoneState().trackIndex,
      headphoneState: audio.getHeadphoneState(),
      coldHypothermiaSec: this.coldHypothermiaTimer,
      temperatureState: temp.state,
      temperatureIntensity: temp.intensity,
      temperatureValue: displayTempVal,
      isDizzy: this.isDizzy,
      dizzyLevel: this.dizzyLevel,
      isShivering: this.isShivering,
      shiverLevel: this.shiverLevel,
      wearingWarmCoat,
      wearingRaincoat,
      wearingCoolingCoat,
      isStomachSick: (this.player.stomachSickTimer ?? 0) > 0,
      stomachSickSec: this.player.stomachSickTimer ?? 0,
      isFatigued: Boolean(this.player.isFatigued),
      daysWithoutSleep: computeSleepFatigueState({
        sleeplessTimeSec: this.player.sleeplessTimeSec ?? 0,
        day: this.day,
        lastSleptDay: this.player.lastSleptDay ?? 1,
        mode: this.mode,
      }).daysWithoutSleep,
      kettleWaterState: this.player.kettleWaterState ?? 'empty',
      kettleBoilProgress: this.player.kettleBoilProgress ?? 0,
      kettleAnimPhase: this.player.kettleAnimPhase ?? null,
      hasWaterCup: this.mode === 'creative' || countItem(this.player.inventory, 'water_cup') > 0,
      nearWater: Boolean(this.findNearbyWaterTile()),
      controlSettings: {
        ...this.controlSettings,
        buttonPositions: { ...(this.controlSettings.buttonPositions ?? {}) },
        keyBindings: { ...this.controlSettings.keyBindings },
      },
      musicState: audio.getMusicState(),
      musicBoxState: audio.getMusicBoxState(),
      musicBoxTracks: audio.getMusicBoxTracks(),
      playerName: this.playerName,
      modal: this.modal,
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      infiniteHp: Boolean(this.player.infiniteHp),
      hunger: Math.round(this.player.hunger),
      maxHunger: this.player.maxHunger,
      thirst: Math.round(this.player.thirst),
      maxThirst: this.player.maxThirst,
      oxygen: Math.round(this.player.oxygen),
      maxOxygen: this.player.maxOxygen,
      defense: getArmorDefense(this.player.armor),
      day: this.day,
      season: this.season,
      weather: this.weather,
      regionalWeather:
        this.currentDimension === 'nether'
          ? 'clear'
          : resolveBiomeWeather(this.weather, curBiome, this.season, this.timeOfDay),
      seasonTimeLeft: Math.max(0, Math.ceil(this.seasonTimer)),
      weatherTimeLeft: Math.max(0, Math.ceil(this.weatherTimer)),
      timeOfDay: this.timeOfDay,
      isNight: this.timeOfDay > 0.52 || this.timeOfDay < 0.04,
      inventory: this.player.inventory.map((s) => (s ? { ...s } : null)),
      armor: { ...this.player.armor },
      selectedSlot: this.player.selectedSlot,
      selectedHousePreset: this.selectedHousePreset,
      hasSave: this.hasSavedWorld(),
      savedMaps: this.getSavedMaps(),
      activeMapId: this.activeMapId,
      activeMapName: this.activeMapName,
      seed: this.world.seed,
      toast: this.toastText,
      interactHint,
      activeFurnace,
      activeChest,
      activeVillager,
      stats: { ...this.stats },
      unlockedAchievements: this.unlockedAchievements.slice(),
      achievementBanner: this.achievementBanner ? { ...this.achievementBanner } : null,
      playerTileX: Math.round(this.player.x),
      playerTileY: pty,
      surfaceTileY: 62,
      villageTileX: Math.round(this.world.villageX),
      villageTileY: Math.round(this.world.villageY),
      currentBiome: curBiome,
      dimension: this.currentDimension,
      nearestStructure,
      saveNotice: this.saveNotice,
      room: {
        connected: Boolean(this.mp.roomCode),
        reconnecting: this.roomReconnecting,
        syncReady: this.roomSyncReady,
        roomCode: this.mp.roomCode,
        isHost: this.mp.isHost,
        playerId: this.mp.playerId,
        playerName: this.mp.playerName,
        peers: this.roomPeers.slice(),
        error: this.roomError,
        chatMessages: this.roomChatMessages.slice(),
        micEnabled: this.voiceMicEnabled,
        micMuted: this.voiceMicMuted,
        voiceError: this.voiceError,
        voicePeers: { ...this.voicePeers },
        serverUrl: this.mp.getActiveServerUrl(),
      },
    });
  }

  playMusicBoxTrack(index: number, tx: number, ty: number) {
    const tracks = audio.getMusicBoxTracks();
    if (tracks.length === 0) return;
    const safeIdx = ((Math.floor(index) % tracks.length) + tracks.length) % tracks.length;
    const track = tracks[safeIdx];
    audio.playMusicBoxTrack(safeIdx, tx + 0.5, ty + 0.5);
    if (this.player) {
      audio.updateMusicBoxListener(this.player.x, this.player.y);
    }
    this.spawnParticles(tx + 0.5, ty + 0.1, track.color, 9, 3.2);
    this.spawnFloatingText(tx + 0.5, ty - 0.1, `♪ ${track.title}`, track.color);
    this.showToast(`Hộp nhạc: ${track.title}`);
    this.emitSnapshot(true);
  }

  async addMusicBoxTracks(files: FileList | File[], tx?: number, ty?: number): Promise<number> {
    const added = await audio.addCustomMusicBoxFiles(
      files,
      tx !== undefined ? tx + 0.5 : null,
      ty !== undefined ? ty + 0.5 : null
    );
    if (added > 0) {
      if (this.player) audio.updateMusicBoxListener(this.player.x, this.player.y);
      this.showToast(`Đã thêm ${added} bài nhạc vào Hộp nhạc!`);
      this.emitSnapshot(true);
    }
    return added;
  }

  async deleteCustomMusicBoxTrack(id: string): Promise<void> {
    await audio.deleteCustomMusicBoxTrack(id);
    if (this.player) audio.updateMusicBoxListener(this.player.x, this.player.y);
    this.showToast('Đã xoá bài nhạc khỏi Hộp nhạc.');
    this.emitSnapshot(true);
  }

  stopMusicBox() {
    audio.stopMusicBox(true);
    this.emitSnapshot(true);
  }

  toggleHeadphoneMusic() {
    if (!canConnectHeadphones(this.player.armor.helmet?.id, this.player.inventory[this.player.selectedSlot]?.id)) {
      this.showToast('Hãy đeo Tai nghe lên đầu và cầm Điện thoại để nghe nhạc!');
      return;
    }
    const hpState = audio.getHeadphoneState();
    if (this.headphoneMusicActive && hpState.playing) {
      this.headphoneMusicActive = false;
      audio.stopHeadphoneMusic(true);
      this.showToast('Đã tạm dừng nhạc trên Tai nghe.');
    } else {
      this.headphoneMusicActive = true;
      audio.playHeadphoneTrack();
      const st = audio.getHeadphoneState();
      const tracks = audio.getMusicBoxTracks();
      const track = tracks[st.trackIndex];
      if (track) {
        this.spawnParticles(this.player.x, this.player.y - 1.5, '#38bdf8', 7, 2.5);
        this.showToast(`Tai nghe đang phát: ${track.title}`);
      }
    }
    this.emitSnapshot(true);
  }

  nextHeadphoneTrack() {
    if (!canConnectHeadphones(this.player.armor.helmet?.id, this.player.inventory[this.player.selectedSlot]?.id)) {
      this.showToast('Hãy đeo Tai nghe lên đầu và cầm Điện thoại để đổi bài!');
      return;
    }
    this.headphoneMusicActive = true;
    audio.nextHeadphoneTrack();
    const st = audio.getHeadphoneState();
    const tracks = audio.getMusicBoxTracks();
    const track = tracks[st.trackIndex];
    if (track) {
      this.spawnParticles(this.player.x, this.player.y - 1.5, track.color, 7, 2.6);
      this.spawnFloatingText(this.player.x, this.player.y - 2.1, `🎧 ${track.title}`, '#38bdf8');
      this.showToast(`Tai nghe: ${track.title}`);
    }
    this.emitSnapshot(true);
  }

  nextMusicBoxTrack() {
    audio.nextMusicBoxTrack();
    if (this.player) audio.updateMusicBoxListener(this.player.x, this.player.y);
    const st = audio.getMusicBoxState();
    const tracks = audio.getMusicBoxTracks();
    const track = tracks[st.trackIndex];
    if (track) this.showToast(`Hộp nhạc: ${track.title}`);
    this.emitSnapshot(true);
  }

  prevMusicBoxTrack() {
    audio.prevMusicBoxTrack();
    if (this.player) audio.updateMusicBoxListener(this.player.x, this.player.y);
    const st = audio.getMusicBoxState();
    const tracks = audio.getMusicBoxTracks();
    const track = tracks[st.trackIndex];
    if (track) this.showToast(`Hộp nhạc: ${track.title}`);
    this.emitSnapshot(true);
  }

  private syncBodyState() {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = this.screenState;
    }
  }

  private clearInputs() {
    this.keys.clear();
    this.mouseLeftDown = false;
    this.mouseLeftJustPressed = false;
    this.mouseRightJustPressed = false;
    this.keyAttackDown = false;
    this.touchLeft = false;
    this.touchRight = false;
    this.touchJump = false;
    this.touchAttack = false;
    this.touchCrawl = false;
    this.eatProgress = 0;
    this.drinkProgress = 0;
    this.doubleTapSprint = false;
    this.startedPressOnSolid = false;
    this.startedPressOnMob = false;
    this.miningLockUntilRelease = false;
    this.pendingInteractTile = null;
  }

  private blurActive() {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  private focusCanvas() {
    if (this.screenState === 'playing' && !this.modal) {
      try {
        this.canvas.focus({ preventScroll: true });
      } catch {
        // ignore focus restriction
      }
    }
  }

  private updateCanvasSize = () => {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(240, h);
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private handleJumpTap() {
    const now = performance.now();
    if (this.mode === 'creative') {
      if (now - this.lastJumpTapTime <= 340 && now - this.lastJumpTapTime > 25) {
        this.player.isFlying = !this.player.isFlying;
        this.player.vy = 0;
        this.player.fallStartY = null;
        this.lastJumpTapTime = 0;
        this.showToast(
          this.player.isFlying
            ? 'Đang bay! Giữ Space bay lên · Shift/S hạ xuống · 2× Space để tắt'
            : 'Đã tắt chế độ bay'
        );
        this.emitSnapshot(true);
        return;
      }
      this.lastJumpTapTime = now;
    }
    this.player.jumpBuffer = 0.16;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const activeEl = (e.target as HTMLElement | null) ?? (document.activeElement as HTMLElement | null);
    if (
      activeEl &&
      (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT' || activeEl.isContentEditable)
    ) {
      return;
    }
    if (this.screenState === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this.startGame(this.mode, false);
      }
      return;
    }

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      this.togglePause();
      return;
    }
    if (this.screenState !== 'playing') return;

    const kb = this.controlSettings.keyBindings;
    if (e.code === kb.inventory || e.code === 'Tab') {
      this.openInventory();
      return;
    }
    if (e.code === kb.interact) {
      this.interactNearest();
      return;
    }
    if (e.code === kb.attack || e.code === 'KeyZ') {
      this.keyAttackDown = true;
      this.usedKeyboardAim = true;
      return;
    }
    if (e.code === (kb.crawl ?? 'KeyC')) {
      if (!this.player.inWater && !this.player.onLadder) {
        this.toggleCrawl();
      }
      return;
    }
    if (e.code === 'KeyK') {
      this.usedKeyboardAim = true;
      this.mouseRightJustPressed = true;
      return;
    }
    if (e.code === 'KeyQ') {
      this.dropInventorySlot(this.player.selectedSlot, !e.shiftKey);
      return;
    }
    if (e.code.startsWith('Digit')) {
      const n = Number(e.code.slice(5));
      if (n >= 1 && n <= 9) {
        this.selectSlot(n - 1);
      }
    }

    const isLeftKey = e.code === kb.left || e.code === 'ArrowLeft';
    const isRightKey = e.code === kb.right || e.code === 'ArrowRight';
    if ((isLeftKey || isRightKey) && !this.keys.has(e.code)) {
      const dir: -1 | 1 = isLeftKey ? -1 : 1;
      const now = performance.now();
      if (this.lastMoveTapDir === dir && now - this.lastMoveTapTime <= 320 && now - this.lastMoveTapTime > 20) {
        this.doubleTapSprint = true;
      }
      this.lastMoveTapDir = dir;
      this.lastMoveTapTime = now;
    }

    if ((e.code === kb.jump || e.code === 'KeyW' || e.code === 'ArrowUp') && !this.keys.has(e.code)) {
      this.handleJumpTap();
    }
    this.keys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const kb = this.controlSettings.keyBindings;
    this.keys.delete(e.code);
    if (e.code === kb.attack || e.code === 'KeyZ') {
      this.keyAttackDown = false;
    }
    // Variable jump height cut (keeps minimum 1.4+ block jump height even on fast taps)
    if (
      !this.player.isFlying &&
      (e.code === kb.jump || e.code === 'KeyW' || e.code === 'ArrowUp') &&
      this.player.vy < -3 &&
      !this.player.inWater
    ) {
      this.player.vy = Math.max(this.player.vy * 0.76, -8.9);
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    this.mouseX = e.clientX;
    this.mouseY = e.clientY;
    this.usedKeyboardAim = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    if (!this.introPlayed) {
      this.introPlayed = true;
      audio.playIntro();
    }
    if (e.target !== this.canvas || this.screenState !== 'playing' || this.modal) return;
    this.mouseX = e.clientX;
    this.mouseY = e.clientY;
    this.usedKeyboardAim = false;
    if (e.button === 0 || e.pointerType === 'touch') {
      const worldPt = this.screenToWorld(this.mouseX, this.mouseY);
      const tx = Math.floor(worldPt.wx);
      const ty = Math.floor(worldPt.wy);
      const held = this.player.inventory[this.player.selectedSlot];

      // Retrieve tethered kite when tapping its knot/peg anchor (when not actively flying another kite)
      if (!this.isPlayerFlyingKite() && this.world.tetheredKites && this.world.tetheredKites.length > 0) {
        const tkIdx = this.world.tetheredKites.findIndex(
          (tk) => Math.hypot(worldPt.wx - tk.x, worldPt.wy - tk.y) <= 0.95
        );
        if (tkIdx >= 0) {
          const [removed] = this.world.tetheredKites.splice(tkIdx, 1);
          if (this.mode !== 'creative') {
            addItemToInventory(this.player.inventory, 'kite', 1);
          }
          audio.uiClick();
          this.spawnParticles(removed.x, removed.y, '#bae6fd', 5, 2.0);
          this.showToast('Đã gỡ và thu lại Diều giấy!');
          this.saveWorld(false);
          this.emitSnapshot(true);
          return;
        }
      }

      // Tie kite string anywhere when actively flying a kite
      if (this.isPlayerFlyingKite()) {
        this.tieKiteAtWorldPos(worldPt.wx, worldPt.wy);
        return;
      }

      // Holding ANY wearable item/armor: double-tap screen to auto-equip into Đầu / Thân / Quần / Giày!
      const heldEquipDef = held ? ITEM_DEFS[held.id] : undefined;
      if (held && heldEquipDef?.armorSlot) {
        const nowMs = performance.now();
        if (
          this.lastEquipTapItemId === held.id &&
          isHeadphoneDoubleTap(this.lastEquipTapAt, nowMs, this.lastEquipTapX, this.lastEquipTapY, e.clientX, e.clientY)
        ) {
          this.lastEquipTapAt = 0;
          this.lastEquipTapItemId = '';
          const slotLabelMap: Record<ArmorSlot, string> = {
            helmet: 'Đầu',
            chestplate: 'Thân',
            leggings: 'Chân',
            boots: 'Giày',
          };
          this.equipOrMoveSlot(this.player.selectedSlot);
          this.spawnParticles(this.player.x, this.player.y - 1.1, '#fde047', 8, 2.6);
          this.showToast(`Đã trang bị ${heldEquipDef.name} vào ô ${slotLabelMap[heldEquipDef.armorSlot]}!`);
          return;
        }
        this.lastEquipTapAt = nowMs;
        this.lastEquipTapX = e.clientX;
        this.lastEquipTapY = e.clientY;
        this.lastEquipTapItemId = held.id;
      }

      // Direct tap-to-pet ("xoa đầu") when sitting or lying down/crawling, OR tap-to-interact on nearby mobs
      for (const m of this.mobs) {
        if (m.deadTimer > 0) continue;
        const distPlayer = Math.hypot(m.x - this.player.x, m.y - m.h / 2 - (this.player.y - 0.9));
        if (distPlayer > MAX_REACH) continue;
        const canPetPose = Boolean(this.player.crawling || this.player.sitting);
        const hitMob =
          Math.abs(worldPt.wx - m.x) <= Math.max(canPetPose ? 1.0 : 0.85, m.w * (canPetPose ? 0.95 : 0.8)) &&
          worldPt.wy >= m.y - m.h - (canPetPose ? 0.45 : 0.25) &&
          worldPt.wy <= m.y + 0.25;
        if (hitMob) {
          if (shouldPetMobOnTap(this.player.crawling, m.kind, Boolean(this.player.sitting))) {
            this.triggerPetMob(m);
            return;
          }
          if (
            m.kind === 'villager' ||
            canRideMobKind(m.kind, m.tamed, m.isBaby) ||
            (m.kind === 'creeper' && held?.id === 'flint_and_steel') ||
            (m.kind === 'iron_golem' && held?.id === 'iron_ingot') ||
            ((m.kind === 'sheep' && held?.id === 'shears') ||
              ((m.kind === 'cow' || m.kind === 'mooshroom') && held?.id === 'bucket')) ||
            (isTameableAnimal(m.kind) && (m.tamed || canTameMobWithItem(m.kind, held?.id)))
          ) {
            if (this.tryInteractMob(m, held)) {
              return;
            }
          }
        }
      }

      // Auto-equip fishing rod + attach bait when holding bait and tapping/holding screen
      let activeHeld = held;
      const autoRodSlot = findFishingRodSlotForAutoEquip(held?.id, this.player.inventory);
      if (autoRodSlot >= 0) {
        const attached = this.attachBaitToFishingRod();
        if (attached) {
          this.player.selectedSlot = autoRodSlot;
          activeHeld = this.player.inventory[autoRodSlot];
          this.emitSnapshot(true);
        }
      }

      // Fishing rod cast / reel when tapping water surface (MUST attach bait before casting!)
      if (activeHeld?.id === 'fishing_rod') {
        if (this.fishing) {
          if (this.fishing.phase === 'bite') {
            this.fishingReelHeld = true;
            return;
          }
          this.fishing = null;
          this.fishingReelHeld = false;
          this.showToast('Đã thu cần câu.');
          this.emitSnapshot(true);
          return;
        }
        if (!canCastFishingRod(this.rodBaited)) {
          this.showToast('Bạn phải gắn mồi vào cần câu trước khi quăng! Bấm nút "Gắn mồi" trên màn hình.');
          this.emitSnapshot(true);
          return;
        }
        const clickedBlock = inBounds(tx, ty) ? this.getBlockAt(tx, ty) : BlockId.AIR;
        if (clickedBlock === BlockId.WATER) {
          const distW = Math.hypot(tx + 0.5 - this.player.x, ty + 0.5 - this.player.y);
          if (distW <= 11) {
            const hasFishMob = this.mobs.some(
              (mb) =>
                mb.deadTimer <= 0 &&
                (mb.kind === 'cod' || mb.kind === 'salmon' || mb.kind === 'tropical_fish') &&
                Math.hypot(mb.x - (tx + 0.5), mb.y - (ty + 0.5)) <= 12
            );
            const fishable = isFishableWaterSpot(tx, ty, this.world.width, WORLD_H, (qx, qy) => this.getBlockAt(qx, qy), hasFishMob);
            if (!fishable || !hasFishMob) {
              this.showToast('Chưa có cá bơi dưới vùng nước này! Hãy tìm hồ hoặc sông có cá bơi.');
              return;
            }
            const castFacing = tx + 0.5 >= this.player.x ? 1 : -1;
            const castStartX = this.player.x + castFacing * 0.75;
            const castStartY = this.player.y - 1.35;
            const hasClearCast = hasClearFishingCastLine(
              castStartX,
              castStartY,
              tx + 0.5,
              ty + 0.25,
              (qx, qy) => Boolean(BLOCK_DEFS[this.getBlockAt(qx, qy)]?.solid)
            );
            if (!hasClearCast) {
              this.showToast('Không thể quăng cần câu xuyên qua block! Hãy đứng ở chỗ thoáng hơn.');
              return;
            }
            this.player.facing = castFacing;
            this.fishing = {
              phase: 'casting',
              bobberX: tx + 0.5,
              bobberY: ty + 0.25,
              castStartX,
              castStartY,
              castProgress: 0,
              hookedMobId: null,
              hookedMobKind: null,
              barPos: 0.4,
              barVel: 0,
              zoneStart: 0.3,
              zoneEnd: 0.62,
              zoneVel: 0.32,
              progress: 35,
              timer: 0.42,
              hasFish: false,
              fishBiteTimer: 12,
            };
            audio.fishingCast();
            this.spawnParticles(tx + 0.5, ty + 0.2, '#b8ecff', 5, 2.1);
            this.showToast('Đã quăng cần câu! Cá dưới nước đang phát hiện mồi...');
            this.emitSnapshot(true);
            return;
          }
        }
      }

      // Magic Hammer instant favorite house builder on ANY ground click/tap!
      if (held?.id === 'magic_hammer' && inBounds(tx, ty)) {
        this.useMagicHammerAt(tx, ty);
        return;
      }

      // Bucket scooping water -> Xô nước, and Xô nước pouring into carried Electric Kettle!
      if (held?.id === 'bucket' && inBounds(tx, ty) && this.getBlockAt(tx, ty) === BlockId.WATER) {
        const distWater = Math.hypot(tx + 0.5 - this.player.x, ty + 0.5 - (this.player.y - 0.8));
        if (distWater <= MAX_PLACE_REACH) {
          if (held.count > 1) {
            held.count -= 1;
            const remW = addItemToInventory(this.player.inventory, 'water_bucket', 1);
            if (remW > 0) this.spawnDrop(this.player.x, this.player.y - 0.8, { id: 'water_bucket', count: remW });
          } else {
            this.player.inventory[this.player.selectedSlot] = { id: 'water_bucket', count: 1 };
          }
          this.player.swingTimer = this.player.swingDuration;
          audio.waterSplash(0.75);
          this.spawnParticles(tx + 0.5, ty + 0.3, '#7de0ff', 10, 2.6);
          this.spawnFloatingText(tx + 0.5, ty - 0.2, 'Múc nước vào Xô!', '#7de0ff');
          this.showToast('Đã múc nước vào Xô! Nhấn vào Ấm siêu tốc để cho nước vào ấm.');
          this.emitSnapshot(true);
          return;
        }
      }
      if (held?.id === 'water_bucket' && inBounds(tx, ty)) {
        const clickedBlock = this.getBlockAt(tx, ty);
        const canFillCarriedKettle =
          clickedBlock !== BlockId.ELECTRIC_KETTLE &&
          !BLOCK_DEFS[clickedBlock]?.interactive &&
          countItem(this.player.inventory, 'electric_kettle') > 0 &&
          (this.player.kettleWaterState ?? 'empty') === 'empty' &&
          (this.player.kettleBoilProgress ?? 0) <= 0;
        if (canFillCarriedKettle) {
          this.pourWaterBucketIntoKettle();
          return;
        }
      }

      // Handheld Electric Kettle: click water to scoop, or click when containing water to boil/pour
      if (held?.id === 'electric_kettle') {
        const clickedWater = inBounds(tx, ty) && this.getBlockAt(tx, ty) === BlockId.WATER;
        const hasWaterBucketInBag = countItem(this.player.inventory, 'water_bucket') > 0;
        if (clickedWater || hasWaterBucketInBag || (this.player.kettleWaterState ?? 'empty') !== 'empty' || (this.player.kettleBoilProgress ?? 0) > 0) {
          this.useHeldKettle();
          return;
        }
      }

      this.mouseLeftDown = true;
      this.mouseLeftJustPressed = true;
      this.miningLockUntilRelease = false;
      this.pendingInteractTile = null;

      // Check whether the user tapped directly on an interactive block (tap = interact, hold = mine!)
      if (inBounds(tx, ty)) {
        const b = this.getBlockAt(tx, ty);
        const tileDist = Math.hypot(tx + 0.5 - this.player.x, ty + 0.5 - (this.player.y - 0.8));
        const heldDef = held ? ITEM_DEFS[held.id] : undefined;
        const isInteractiveBlock = Boolean(BLOCK_DEFS[b]?.interactive);
        const isToolUseOnBlock =
          (heldDef?.toolKind === 'hoe' &&
            (b === BlockId.GRASS || b === BlockId.DIRT || b === BlockId.SNOW_GRASS || b === BlockId.PODZOL)) ||
          (this.isSeedOrCropBlock(heldDef?.blockId) &&
            this.isPlantableSoil(b) &&
            inBounds(tx, ty - 1) &&
            (this.world.tiles[tileIndex(tx, ty - 1)] === BlockId.AIR ||
              BLOCK_DEFS[this.world.tiles[tileIndex(tx, ty - 1)] as BlockId]?.replaceable)) ||
          (held?.id === 'bone_meal' &&
            (b === BlockId.WHEAT_0 ||
              b === BlockId.WHEAT_1 ||
              b === BlockId.WHEAT_2 ||
              b === BlockId.MELON_STEM ||
              b === BlockId.SAPLING)) ||
          (held?.id === 'flint_and_steel' &&
            (b === BlockId.OBSIDIAN || b === BlockId.CRYING_OBSIDIAN || b === BlockId.TNT || b === BlockId.AIR)) ||
          (heldDef?.blockId !== undefined &&
            !this.isSeedOrCropBlock(heldDef.blockId) &&
            isDecorativePlaceableBlock(heldDef.blockId) &&
            resolveBlockPlacementCoords(tx, ty, heldDef.blockId, this.world.width, WORLD_H, (qx, qy) => this.getBlockAt(qx, qy)).placedAtop);

        if ((isInteractiveBlock || isToolUseOnBlock) && tileDist <= MAX_PLACE_REACH) {
          this.pendingInteractTile = {
            x: tx,
            y: ty,
            startTime: this.elapsed,
            startX: e.clientX,
            startY: e.clientY,
          };
          this.startedPressOnSolid = true;
          this.startedPressOnMob = false;
          return;
        }
      }

      // Check whether the user tapped directly on a solid block OR on a mob hitbox
      let tappedMob = false;
      for (const m of this.mobs) {
        if (m.deadTimer > 0) continue;
        const distPlayer = Math.hypot(m.x - this.player.x, m.y - m.h / 2 - (this.player.y - 0.9));
        if (distPlayer > MAX_REACH) continue;
        if (
          Math.abs(worldPt.wx - m.x) <= Math.max(0.7, m.w * 0.7) &&
          worldPt.wy >= m.y - m.h - 0.15 &&
          worldPt.wy <= m.y + 0.15
        ) {
          tappedMob = true;
          break;
        }
      }

      if (inBounds(tx, ty)) {
        const b = this.getBlockAt(tx, ty);
        const isSolid =
          b !== BlockId.AIR && b !== BlockId.WATER && b !== BlockId.LAVA && !BLOCK_DEFS[b]?.replaceable;
        // Prioritize solid block mining if pressing directly on a solid tile (prevents hitting mobs while mining!)
        if (isSolid && !tappedMob) {
          this.startedPressOnSolid = true;
          this.startedPressOnMob = false;
        } else if (tappedMob) {
          this.startedPressOnMob = true;
          this.startedPressOnSolid = false;
        } else {
          this.startedPressOnSolid = false;
          this.startedPressOnMob = false;
        }
      } else {
        this.startedPressOnSolid = false;
        this.startedPressOnMob = tappedMob;
      }
    } else if (e.button === 2) {
      this.mouseRightJustPressed = true;
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.button === 0 || e.pointerType === 'touch') {
      this.fishingReelHeld = false;
      if (this.pendingInteractTile) {
        const pt = this.pendingInteractTile;
        const moved = Math.hypot(e.clientX - pt.startX, e.clientY - pt.startY);
        const heldTime = this.elapsed - pt.startTime;
        this.pendingInteractTile = null;
        if (heldTime <= 0.3 && moved <= 24 && this.screenState === 'playing' && !this.modal) {
          const held = this.player.inventory[this.player.selectedSlot];
          const heldDef = held ? ITEM_DEFS[held.id] : undefined;
          const idx = tileIndex(pt.x, pt.y);
          const cur = inBounds(pt.x, pt.y) ? (this.world.tiles[idx] as BlockId) : BlockId.AIR;
          let handled = false;
          if (held?.id === 'flint_and_steel') {
            handled = this.tryUseFlintAndSteel(pt.x, pt.y);
          } else if (
            heldDef?.toolKind === 'hoe' &&
            (cur === BlockId.GRASS || cur === BlockId.DIRT || cur === BlockId.SNOW_GRASS || cur === BlockId.PODZOL)
          ) {
            this.world.tiles[idx] = BlockId.FARMLAND;
            this.syncTileUpdate(pt.x, pt.y, BlockId.FARMLAND);
            this.player.swingTimer = this.player.swingDuration;
            this.spawnParticles(pt.x + 0.5, pt.y + 0.3, '#6e4926', 6, 3);
            this.emitSnapshot(true);
            handled = true;
          } else if (this.isSeedOrCropBlock(heldDef?.blockId) && this.isPlantableSoil(cur)) {
            handled = this.tryPlaceBlockAt(pt.x, pt.y);
          } else if (
            heldDef?.blockId !== undefined &&
            !this.isSeedOrCropBlock(heldDef.blockId) &&
            isDecorativePlaceableBlock(heldDef.blockId) &&
            resolveBlockPlacementCoords(pt.x, pt.y, heldDef.blockId, this.world.width, WORLD_H, (qx, qy) => this.getBlockAt(qx, qy)).placedAtop
          ) {
            handled = this.tryPlaceBlockAt(pt.x, pt.y);
          } else if (held?.id === 'bone_meal') {
            if (cur === BlockId.WHEAT_0 || cur === BlockId.WHEAT_1 || cur === BlockId.WHEAT_2) {
              this.world.tiles[idx] = BlockId.WHEAT_3;
              this.syncTileUpdate(pt.x, pt.y, BlockId.WHEAT_3);
              if (this.mode === 'survival') {
                held.count -= 1;
                if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
              }
              this.spawnParticles(pt.x + 0.5, pt.y + 0.5, '#78f084', 10, 4);
              this.player.swingTimer = this.player.swingDuration;
              this.showToast('Lúa mì đã chín vàng!');
              this.emitSnapshot(true);
              handled = true;
            } else if (cur === BlockId.MELON_STEM) {
              this.world.tiles[idx] = BlockId.MELON_BLOCK;
              this.syncTileUpdate(pt.x, pt.y, BlockId.MELON_BLOCK);
              if (this.mode === 'survival') {
                held.count -= 1;
                if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
              }
              this.spawnParticles(pt.x + 0.5, pt.y + 0.5, '#78f084', 10, 4);
              this.player.swingTimer = this.player.swingDuration;
              this.showToast('Dưa hấu đã chín lớn!');
              this.emitSnapshot(true);
              handled = true;
            } else if (cur === BlockId.SAPLING) {
              this.world.tiles[idx] = BlockId.AIR;
              this.syncTileUpdate(pt.x, pt.y, BlockId.AIR);
              const biome = this.world.biomes[pt.x] ?? 'plains';
              placeTree(this.world.tiles, pt.x, pt.y, 5 + Math.floor(Math.random() * 2), this.getTreeStyleForBiome(biome));
              if (this.mode === 'survival') {
                held.count -= 1;
                if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
              }
              this.spawnParticles(pt.x + 0.5, pt.y + 0.5, '#78f084', 12, 4.5);
              this.player.swingTimer = this.player.swingDuration;
              this.showToast('Cây non đã mọc lớn!');
              this.emitSnapshot(true);
              handled = true;
            }
          }
          if (!handled) {
            this.interactBlock(pt.x, pt.y);
          }
        }
      }
      if (this.bowDrawing) {
        this.releaseBowShot();
      }
      this.mouseLeftDown = false;
      this.eatProgress = 0;
      this.startedPressOnSolid = false;
      this.startedPressOnMob = false;
      this.miningLockUntilRelease = false;
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.screenState !== 'playing' || this.modal) return;
    if (this.isPlayerFlyingKite()) {
      e.preventDefault();
      this.adjustPlayerKiteHeight(e.deltaY < 0 ? 0.15 : -0.15);
      return;
    }
    const dir = e.deltaY > 0 ? 1 : -1;
    const next = (this.player.selectedSlot + dir + 9) % 9;
    this.selectSlot(next);
  };

  private recoverCanvasTextures() {
    const now = performance.now();
    if (now - this.lastTextureRebuildAt < 350) return;
    this.lastTextureRebuildAt = now;
    textures.rebuild();
    this.renderer.resetCaches();
    this.updateCanvasSize();
  }

  private onContextMenu = (e: MouseEvent) => {
    if (e.target === this.canvas) e.preventDefault();
  };

  private onWindowBlur = () => {
    this.clearInputs();
  };

  private onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      this.clearInputs();
    } else if (document.visibilityState === 'visible') {
      this.recoverCanvasTextures();
    }
  };

  private onFullscreenChange = () => {
    this.recoverCanvasTextures();
  };

  private onPageShow = () => {
    this.recoverCanvasTextures();
  };

  private attachEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('pageshow', this.onPageShow);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('fullscreenchange', this.onFullscreenChange);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(this.updateCanvasSize);
      this.resizeObserver.observe(this.canvas.parentElement);
    } else {
      window.addEventListener('resize', this.updateCanvasSize);
    }
  }

  destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.rafTimeoutId !== null) clearTimeout(this.rafTimeoutId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('pageshow', this.onPageShow);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    if (this.resizeObserver) this.resizeObserver.disconnect();
    window.removeEventListener('resize', this.updateCanvasSize);
    if (this.unsubMusic) {
      this.unsubMusic();
      this.unsubMusic = null;
    }
    this.voiceChat.disable();
    this.mp.destroy();
  }
}

function syncResultShouldCenterCamera(world: WorldData): boolean {
  return Number.isFinite(world.spawnX) && Number.isFinite(world.spawnY);
}

import { BLOCK_DEFS, ITEM_DEFS, SMELT_RECIPES, TIER_ORDER } from './data';
import {
  ArmorSlot,
  BiomeType,
  BlockId,
  CharacterEmote,
  CharacterExpression,
  ControlSettings,
  DAY_LENGTH_SEC,
  DimensionId,
  FurnaceState,
  GameMode,
  HudSide,
  ItemStack,
  MobEntity,
  MobKind,
  Recipe,
  RegionalWeatherKind,
  Season,
  SmeltRecipe,
  TouchButtonId,
  TouchButtonPos,
  VillagePlanTile,
  VillagerProfession,
  VillagerTrade,
  WallId,
  WeatherType,
  WorldData,
} from './types';

export const DAYS_PER_SEASON = 3;
export const SEASON_DURATION_SEC = 1200; // 20 real minutes per season
export const WEATHER_DURATION_SEC = 400; // 400 seconds per random global weather change

export const SEASON_ORDER: Season[] = ['spring', 'summer', 'autumn', 'winter'];

export const SEASON_LABELS: Record<Season, string> = {
  spring: 'Xuân',
  summer: 'Hạ',
  autumn: 'Thu',
  winter: 'Đông',
};

export const WEATHER_LABELS: Record<WeatherType, string> = {
  clear: 'Quang đãng',
  rain: 'Mưa',
  thunder: 'Giông sét',
  snow: 'Tuyết rơi',
  meteor_shower: 'Mưa sao băng',
  golden_mist: 'Sương mù vàng óng',
  petal_storm: 'Bão cánh hoa',
  diamond_frost: 'Sương kim cương',
};

export function isSpecialRareWeather(w: WeatherType | RegionalWeatherKind): boolean {
  return w === 'meteor_shower' || w === 'golden_mist' || w === 'petal_storm' || w === 'diamond_frost';
}

export function getSeasonForDay(day: number): Season {
  const safeDay = Math.max(1, Math.floor(day));
  const idx = Math.floor((safeDay - 1) / DAYS_PER_SEASON) % SEASON_ORDER.length;
  return SEASON_ORDER[idx];
}

export function getNextSeason(season: Season): Season {
  const idx = SEASON_ORDER.indexOf(season);
  return SEASON_ORDER[(idx + 1) % SEASON_ORDER.length];
}

/** Spring Tết village decorations & sky fireworks activate only in Overworld spring and auto-clear afterward. */
export function isSpringTetActive(season: Season, dimension: string): boolean {
  return season === 'spring' && dimension === 'overworld';
}

/** Endermen ignore players who are lying down (crawling) or sleeping as they pass by. */
export function shouldEndermanAttackPlayer(params: {
  playerCrawling: boolean;
  playerSleeping: boolean;
}): boolean {
  return !params.playerCrawling && !params.playerSleeping;
}

/**
 * Rolls random global weather tailored to the active season, with a very rare (~2.5-2.8%)
 * chance of a breathtaking special phenomenon covering the entire Overworld!
 */
export function rollWeatherForSeason(season: Season, roll: number): WeatherType {
  const r = Math.max(0, Math.min(0.9999, roll));
  switch (season) {
    case 'winter':
      // Winter: mostly snow / cold overcast, rare sunny breaks & diamond frost
      if (r >= 0.96 && r < 0.988) return 'diamond_frost';
      return r < 0.22 ? 'clear' : 'snow';
    case 'spring':
      // Spring: bright sunny skies, very low rain & zero snow, rare petal storm
      if (r >= 0.965 && r < 0.992) return 'petal_storm';
      return r < 0.74 ? 'clear' : r < 0.93 ? 'rain' : 'thunder';
    case 'autumn':
      // Autumn: warm, pleasant, low rain, rare golden mist
      if (r >= 0.96 && r < 0.988) return 'golden_mist';
      return r < 0.68 ? 'clear' : r < 0.92 ? 'rain' : 'thunder';
    case 'summer':
    default:
      // Summer: sunny much more often than rain, rare meteor shower
      if (r >= 0.96 && r < 0.988) return 'meteor_shower';
      return r < 0.72 ? 'clear' : r < 0.91 ? 'rain' : 'thunder';
  }
}

export interface CycleState {
  season: Season;
  weather: WeatherType;
  seasonTimer: number;
  weatherTimer: number;
}

/** Advances real-time 20-minute season rotation and seasonal random weather changes. */
export function advanceSeasonAndWeather(
  state: CycleState,
  dt: number,
  roll: () => number
): { next: CycleState; seasonChanged: boolean; weatherChanged: boolean } {
  let { season, weather, seasonTimer, weatherTimer } = state;
  let seasonChanged = false;
  let weatherChanged = false;

  seasonTimer -= dt;
  if (seasonTimer <= 0) {
    seasonTimer = SEASON_DURATION_SEC + (seasonTimer % SEASON_DURATION_SEC);
    season = getNextSeason(season);
    seasonChanged = true;
    const seasonalWeather = rollWeatherForSeason(season, roll());
    if (seasonalWeather !== weather) {
      weather = seasonalWeather;
      weatherChanged = true;
    }
    weatherTimer = WEATHER_DURATION_SEC;
  }

  weatherTimer -= dt;
  if (weatherTimer <= 0) {
    weatherTimer = WEATHER_DURATION_SEC + (weatherTimer % WEATHER_DURATION_SEC);
    const rolled = rollWeatherForSeason(season, roll());
    if (rolled !== weather) {
      weather = rolled;
      weatherChanged = true;
    }
  }

  return {
    next: { season, weather, seasonTimer, weatherTimer },
    seasonChanged,
    weatherChanged,
  };
}

/** Pure obstacle-jump decision for villagers, animals, golems, and mobs. */
export function computeMobObstacleAction(input: {
  desiredVx: number;
  blockedX: boolean;
  onGround: boolean;
  inWater: boolean;
  sleeping?: boolean;
  stuckTimer: number;
  dt: number;
  canTurnAround: boolean;
}): { shouldJump: boolean; shouldSwimUp: boolean; flipDir: boolean; nextStuckTimer: number } {
  if (input.sleeping || Math.abs(input.desiredVx) <= 0.12) {
    return { shouldJump: false, shouldSwimUp: false, flipDir: false, nextStuckTimer: 0 };
  }
  if (!input.blockedX) {
    return {
      shouldJump: false,
      shouldSwimUp: false,
      flipDir: false,
      nextStuckTimer: Math.max(0, input.stuckTimer - input.dt * 2),
    };
  }
  const nextStuck = input.stuckTimer + input.dt;
  const shouldJump = input.onGround && !input.inWater;
  const shouldSwimUp = input.inWater;
  const flipDir = input.canTurnAround && nextStuck >= 1.35;
  return {
    shouldJump,
    shouldSwimUp,
    flipDir,
    nextStuckTimer: flipDir ? 0 : nextStuck,
  };
}

export const WATER_SPEED_MULT = 0.42;
export const MAX_OXYGEN = 10;
export const DROWN_TICK_SEC = 1.0;
export const DROWN_DAMAGE = 2;

/** Pure Minecraft-style oxygen drain/refill & drowning damage timer for players and mobs. */
export function stepOxygenState(input: {
  oxygen: number;
  maxOxygen: number;
  headInWater: boolean;
  drownTimer: number;
  dt: number;
}): { nextOxygen: number; nextDrownTimer: number; shouldDrownDamage: boolean } {
  if (!input.headInWater) {
    return {
      nextOxygen: Math.min(input.maxOxygen, input.oxygen + input.dt * 3.0),
      nextDrownTimer: 0,
      shouldDrownDamage: false,
    };
  }
  const nextOxygen = Math.max(0, input.oxygen - input.dt * 1.0);
  if (nextOxygen > 0) {
    return { nextOxygen, nextDrownTimer: 0, shouldDrownDamage: false };
  }
  const nextTimer = input.drownTimer + input.dt;
  if (nextTimer >= DROWN_TICK_SEC) {
    return {
      nextOxygen: 0,
      nextDrownTimer: nextTimer - DROWN_TICK_SEC,
      shouldDrownDamage: true,
    };
  }
  return { nextOxygen: 0, nextDrownTimer: nextTimer, shouldDrownDamage: false };
}

export type BlockSoundMaterial =
  | 'stone'
  | 'ore'
  | 'dirt'
  | 'grass'
  | 'wood'
  | 'leaves'
  | 'glass'
  | 'sand'
  | 'gravel'
  | 'snow'
  | 'wool'
  | 'metal'
  | 'netherrack'
  | 'water';

export function getBlockSoundMaterial(blockId: BlockId): BlockSoundMaterial {
  switch (blockId) {
    case BlockId.COAL_ORE:
    case BlockId.COPPER_ORE:
    case BlockId.IRON_ORE:
    case BlockId.GOLD_ORE:
    case BlockId.REDSTONE_ORE:
    case BlockId.LAPIS_ORE:
    case BlockId.EMERALD_ORE:
    case BlockId.DIAMOND_ORE:
    case BlockId.AMETHYST_BLOCK:
    case BlockId.SCULK:
      return 'ore';
    case BlockId.OAK_LOG:
    case BlockId.BIRCH_LOG:
    case BlockId.SPRUCE_LOG:
    case BlockId.ACACIA_LOG:
    case BlockId.CHERRY_LOG:
    case BlockId.DARK_OAK_LOG:
    case BlockId.MANGROVE_LOG:
    case BlockId.OAK_PLANKS:
    case BlockId.CRAFTING_TABLE:
    case BlockId.CHEST:
    case BlockId.BOOKSHELF:
    case BlockId.DOOR_CLOSED:
    case BlockId.DOOR_OPEN:
    case BlockId.LADDER:
    case BlockId.FENCE:
    case BlockId.BAMBOO:
    case BlockId.CHAIR:
    case BlockId.TABLE:
    case BlockId.CHESS_TABLE:
    case BlockId.BARREL:
    case BlockId.JUKEBOX:
    case BlockId.CAMPFIRE:
    case BlockId.SOFA:
    case BlockId.WALL_CLOCK:
    case BlockId.PAINTING:
    case BlockId.FLOWER_POT:
    case BlockId.MUSHROOM_STEM:
      return 'wood';
    case BlockId.BED:
    case BlockId.WOOL:
    case BlockId.TOWEL_RACK:
    case BlockId.LAUNDRY_BASKET:
      return 'wool';
    case BlockId.GRASS:
    case BlockId.HAY_BALE:
      return 'grass';
    case BlockId.SNOW_GRASS:
    case BlockId.SNOW_BLOCK:
    case BlockId.PACKED_ICE:
      return 'snow';
    case BlockId.DIRT:
    case BlockId.FARMLAND:
    case BlockId.MUD:
    case BlockId.PODZOL:
    case BlockId.MYCELIUM:
      return 'dirt';
    case BlockId.GRAVEL:
      return 'gravel';
    case BlockId.SAND:
    case BlockId.RED_SAND:
    case BlockId.SOUL_SAND:
      return 'sand';
    case BlockId.IRON_BLOCK:
    case BlockId.GOLD_BLOCK:
    case BlockId.COPPER_BLOCK:
    case BlockId.DIAMOND_BLOCK:
    case BlockId.EMERALD_BLOCK:
    case BlockId.LAPIS_BLOCK:
    case BlockId.REDSTONE_BLOCK:
    case BlockId.CAULDRON:
    case BlockId.RAIL:
    case BlockId.FRIDGE:
    case BlockId.STOVE:
    case BlockId.TELEVISION:
    case BlockId.ELECTRIC_KETTLE:
    case BlockId.LANTERN:
    case BlockId.FLOOR_LAMP:
    case BlockId.SHOWER:
      return 'metal';
    case BlockId.OAK_LEAVES:
    case BlockId.BIRCH_LEAVES:
    case BlockId.SPRUCE_LEAVES:
    case BlockId.ACACIA_LEAVES:
    case BlockId.CHERRY_LEAVES:
    case BlockId.DARK_OAK_LEAVES:
    case BlockId.MANGROVE_LEAVES:
    case BlockId.WHEAT_0:
    case BlockId.WHEAT_1:
    case BlockId.WHEAT_2:
    case BlockId.WHEAT_3:
    case BlockId.BERRY_BUSH:
    case BlockId.CARROT_CROP:
    case BlockId.POTATO_CROP:
    case BlockId.MELON_BLOCK:
    case BlockId.MELON_STEM:
    case BlockId.FLOWER_RED:
    case BlockId.FLOWER_YELLOW:
    case BlockId.TALL_GRASS:
    case BlockId.SAPLING:
    case BlockId.BONSAI_POT:
    case BlockId.SUCCULENT_POT:
    case BlockId.FERN_PLANTER:
    case BlockId.TULIP_POT:
    case BlockId.ROSE_BUSH_POT:
    case BlockId.LAVENDER_POT:
    case BlockId.CHRISTMAS_TREE:
    case BlockId.CHRISTMAS_WREATH:
    case BlockId.CACTUS:
    case BlockId.RED_MUSHROOM_BLOCK:
    case BlockId.BROWN_MUSHROOM_BLOCK:
      return 'leaves';
    case BlockId.GIFT_BOX:
    case BlockId.SNOWMAN_DECOR:
      return 'wool';
    case BlockId.GLASS:
    case BlockId.GLOWSTONE:
    case BlockId.SEA_LANTERN:
    case BlockId.BATHTUB:
    case BlockId.TOILET:
    case BlockId.SINK:
    case BlockId.BATH_MIRROR:
    case BlockId.WATER_CUP:
    case BlockId.CHRISTMAS_LIGHTS:
      return 'glass';
    case BlockId.NETHERRACK:
    case BlockId.NETHER_BRICK:
    case BlockId.MAGMA_BLOCK:
    case BlockId.CRYING_OBSIDIAN:
    case BlockId.CORAL_BLOCK:
      return 'netherrack';
    case BlockId.WATER:
      return 'water';
    case BlockId.STONE:
    case BlockId.COBBLESTONE:
    case BlockId.BEDROCK:
    case BlockId.SANDSTONE:
    case BlockId.OBSIDIAN:
    case BlockId.BRICK:
    case BlockId.COAL_BLOCK:
    case BlockId.TERRACOTTA:
    case BlockId.RED_TERRACOTTA:
    case BlockId.ORANGE_TERRACOTTA:
    case BlockId.YELLOW_TERRACOTTA:
    case BlockId.BLUE_TERRACOTTA:
    case BlockId.PRISMARINE:
    case BlockId.MOSSY_COBBLESTONE:
    case BlockId.STONE_BRICKS:
    case BlockId.DEEPSLATE:
    case BlockId.END_STONE:
    case BlockId.QUARTZ_BLOCK:
    case BlockId.FURNACE:
    case BlockId.FIREPLACE:
    case BlockId.CHIMNEY:
    default:
      return 'stone';
  }
}

/**
 * Picks the exact ground/surface block under an entity's feet so running emits crisp footsteps on
 * dirt, grass, stone, all ores, water puddles, furniture, and edges between tiles.
 */
export function resolveGroundFootstepBlock(
  getBlock: (tx: number, ty: number) => BlockId,
  x: number,
  y: number
): BlockId {
  const feetY = Math.floor(y - 0.08);
  const belowY = Math.floor(y + 0.14);
  const cx = Math.floor(x);
  const atFeet = getBlock(cx, feetY);
  if (atFeet === BlockId.WATER) return BlockId.WATER;
  const belowCenter = getBlock(cx, belowY);
  if (belowCenter !== BlockId.AIR && belowCenter !== BlockId.LAVA) {
    return belowCenter;
  }
  if (atFeet !== BlockId.AIR && atFeet !== BlockId.LAVA && atFeet !== BlockId.TORCH && atFeet !== BlockId.FIRE) {
    return atFeet;
  }
  const leftEdge = getBlock(Math.floor(x - 0.24), belowY);
  if (leftEdge !== BlockId.AIR && leftEdge !== BlockId.LAVA) return leftEdge;
  const rightEdge = getBlock(Math.floor(x + 0.24), belowY);
  if (rightEdge !== BlockId.AIR && rightEdge !== BlockId.LAVA) return rightEdge;
  return BlockId.STONE;
}

/**
 * Computes Minecraft-style distance attenuation and stereo pan for world-space audio.
 * Returns volume in [0, 1] and pan in [-1, 1].
 */
export function computeSpatialAudio(
  dx: number,
  dy: number,
  maxDist = 20
): { volume: number; pan: number } {
  const dist = Math.hypot(dx, dy);
  if (dist >= maxDist || maxDist <= 0) {
    return { volume: 0, pan: Math.max(-1, Math.min(1, dx / Math.max(1, maxDist))) };
  }
  const linear = 1 - dist / maxDist;
  const volume = Math.max(0, Math.min(1, linear * linear * 0.92 + linear * 0.08));
  const pan = Math.max(-0.92, Math.min(0.92, dx / Math.max(6, maxDist * 0.55)));
  return { volume, pan };
}

export const SLEEP_TRANSITION_DURATION_SEC = 6.8;

/** Smoothly advances timeOfDay across midnight into bright morning during bed sleep animation. */
export function stepSleepTransition(
  state: { active: boolean; progress: number; startTimeOfDay: number; targetTimeOfDay?: number },
  dt: number,
  durationSec = SLEEP_TRANSITION_DURATION_SEC
): { active: boolean; progress: number; currentTimeOfDay: number; finished: boolean } {
  if (!state.active) {
    return {
      active: false,
      progress: 0,
      currentTimeOfDay: state.startTimeOfDay,
      finished: false,
    };
  }
  const target = state.targetTimeOfDay ?? 0.08;
  const forwardArc = (target - state.startTimeOfDay + 1) % 1 || 0.36;
  const nextProgress = Math.min(1, state.progress + Math.max(0, dt) / Math.max(0.5, durationSec));
  // Smooth ease-in-out curve so night glides into golden dawn & bright morning
  const eased =
    nextProgress < 0.5
      ? 2 * nextProgress * nextProgress
      : 1 - Math.pow(-2 * nextProgress + 2, 2) / 2;
  const currentTimeOfDay = (state.startTimeOfDay + forwardArc * eased) % 1;
  const finished = nextProgress >= 1;
  return {
    active: !finished,
    progress: nextProgress,
    currentTimeOfDay: finished ? target : currentTimeOfDay,
    finished,
  };
}

/** Computes clamped vertical gaze angle in radians (<0 up, >0 down) toward a world target. */
export function computeHeadPitch(
  playerX: number,
  playerHeadY: number,
  targetX: number,
  targetY: number
): number {
  const dx = Math.abs(targetX - playerX);
  const dy = targetY - playerHeadY;
  const raw = Math.atan2(dy, Math.max(0.35, dx));
  return Math.max(-0.85, Math.min(0.85, raw));
}

export const CREEPER_IGNITE_DIST = 2.2;
export const CREEPER_CANCEL_DIST = 4.2;
export const CREEPER_FUSE_SEC = 1.5;
export const FLINT_EXPLODE_FUSE_SEC = 4.0;
export const VILLAGE_FENCE_OFFSET = 5;
export const ANIMAL_PEN_OFFSET = 6;
export const CACTUS_DAMAGE = 1; // Half a heart (maxHp = 20 = 10 hearts)

/**
 * Pure Minecraft-style Creeper fuse state machine:
 * - Only starts hissing/fusing when very close (`distToPlayer < igniteDist`).
 * - Smoothly cools/cancels if the player retreats beyond `cancelDist` (unless ignited via Flint & Steel).
 * - Explodes ONLY when fuse completes while player remained within range (or always when flint-ignited).
 */
export function stepCreeperFuse(input: {
  distToPlayer: number;
  telegraphTimer: number;
  dt: number;
  igniteDist?: number;
  cancelDist?: number;
  fuseSec?: number;
  flintIgnited?: boolean;
  blockedByTile?: boolean;
}): {
  nextTimer: number;
  shouldExplode: boolean;
  shouldHiss: boolean;
  stopped: boolean;
  fusing: boolean;
} {
  const igniteDist = input.igniteDist ?? CREEPER_IGNITE_DIST;
  const cancelDist = input.cancelDist ?? CREEPER_CANCEL_DIST;
  const fuseSec = input.fuseSec ?? CREEPER_FUSE_SEC;
  const cur = input.telegraphTimer;

  // A creeper blocked by a solid block in front of it cannot start fusing or detonate!
  if (input.blockedByTile && !input.flintIgnited) {
    return {
      nextTimer: 0,
      shouldExplode: false,
      shouldHiss: false,
      stopped: cur > 0,
      fusing: false,
    };
  }

  if (cur <= 0) {
    if (input.distToPlayer < igniteDist) {
      return {
        nextTimer: fuseSec,
        shouldExplode: false,
        shouldHiss: true,
        stopped: false,
        fusing: true,
      };
    }
    return {
      nextTimer: 0,
      shouldExplode: false,
      shouldHiss: false,
      stopped: false,
      fusing: false,
    };
  }

  // Player escaped beyond cancel radius -> defuse smoothly (unless force-ignited with Flint & Steel)!
  if (!input.flintIgnited && input.distToPlayer > cancelDist) {
    return {
      nextTimer: 0,
      shouldExplode: false,
      shouldHiss: false,
      stopped: true,
      fusing: false,
    };
  }

  const next = cur - Math.max(0, input.dt);
  if (next <= 0) {
    return {
      nextTimer: 0,
      shouldExplode: true,
      shouldHiss: false,
      stopped: false,
      fusing: false,
    };
  }
  return {
    nextTimer: next,
    shouldExplode: false,
    shouldHiss: false,
    stopped: false,
    fusing: true,
  };
}

/**
 * Checks whether a solid block stands directly between a creeper and the player so the creeper
 * cannot detonate through walls or front cover blocks.
 */
export function isCreeperBlockedByBlock(input: {
  creeperX: number;
  creeperY: number;
  playerX: number;
  playerY: number;
  isSolidAt: (tx: number, ty: number) => boolean;
}): boolean {
  const sx = input.creeperX;
  const sy = input.creeperY - 0.64;
  const ex = input.playerX;
  const ey = input.playerY - 0.72;
  const dist = Math.hypot(ex - sx, ey - sy);
  if (dist < 0.35) return false;

  const steps = Math.max(4, Math.ceil(dist * 4));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (t < 0.12 || t > 0.9) continue;
    const tx = Math.floor(sx + (ex - sx) * t);
    const ty = Math.floor(sy + (ey - sy) * t);
    if (input.isSolidAt(tx, ty)) return true;
  }

  // Also check the tile directly in front of the creeper face at mid-torso height when player is horizontally separated
  const dx = ex - sx;
  if (Math.abs(dx) > 0.75) {
    const frontTx = Math.floor(sx + (dx >= 0 ? 0.72 : -0.72));
    const frontMidTy = Math.floor(input.creeperY - 0.52);
    if (frontTx !== Math.floor(ex) && input.isSolidAt(frontTx, frontMidTy)) {
      return true;
    }
  }
  return false;
}

/**
 * Checks whether a fishing cast from (startX, startY) to (endX, endY) has a clear line of sight
 * without passing through any solid block.
 */
export function hasClearFishingCastLine(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  isSolidAt: (tx: number, ty: number) => boolean
): boolean {
  const dist = Math.hypot(endX - startX, endY - startY);
  if (dist < 0.25) return true;
  const steps = Math.max(6, Math.ceil(dist * 6));
  const endTx = Math.floor(endX);
  const endTy = Math.floor(endY);
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    if (t > 0.96) continue;
    const tx = Math.floor(startX + (endX - startX) * t);
    const ty = Math.floor(startY + (endY - startY) * t);
    if (tx === endTx && ty === endTy) continue;
    if (isSolidAt(tx, ty)) return false;
  }
  return true;
}

/**
 * Clips a fishing line segment to the first solid block encountered along the curve
 * so the rendered line never passes visually through walls or terrain.
 */
export function clipFishingLineToSolid(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  isSolidAt: (tx: number, ty: number) => boolean
): { x: number; y: number; blocked: boolean } {
  const dist = Math.hypot(endX - startX, endY - startY);
  if (dist < 0.25) return { x: endX, y: endY, blocked: false };
  const steps = Math.max(6, Math.ceil(dist * 6));
  const endTx = Math.floor(endX);
  const endTy = Math.floor(endY);
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const px = startX + (endX - startX) * t;
    const py = startY + (endY - startY) * t;
    const tx = Math.floor(px);
    const ty = Math.floor(py);
    if (tx === endTx && ty === endTy) continue;
    if (isSolidAt(tx, ty)) {
      return { x: px, y: py, blocked: true };
    }
  }
  return { x: endX, y: endY, blocked: false };
}

/**
 * Checks whether an entity bounding box (bottom-center x,y with width w and height h)
 * is touching or brushing past a cactus block. Returns the cactus tile center X for knockback.
 */
export function isEntityTouchingCactus(
  x: number,
  y: number,
  w: number,
  h: number,
  getBlock: (tx: number, ty: number) => BlockId,
  margin = 0.05
): number | null {
  const minTx = Math.floor(x - w / 2 - margin);
  const maxTx = Math.floor(x + w / 2 + margin);
  const minTy = Math.floor(y - h + 0.08);
  const maxTy = Math.floor(y - 0.08);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (getBlock(tx, ty) === BlockId.CACTUS) {
        return tx + 0.5;
      }
    }
  }
  return null;
}

/**
 * Pure buoyant swimming helper so animals, villagers, and golems actively swim up
 * to keep their head above the water surface and hop onto dry land instead of drowning!
 */
export function computeMobSwimAction(input: {
  kind: MobKind;
  inWater: boolean;
  headInWater: boolean;
  currentVy: number;
  blockedX: boolean;
  aiDir: -1 | 0 | 1;
  sleeping?: boolean;
}): { targetVy: number | null; hopOut: boolean; steerDir: -1 | 1 | null } {
  if (!input.inWater || input.sleeping) {
    return { targetVy: null, hopOut: false, steerDir: null };
  }

  if (input.kind === 'iron_golem') {
    // Iron Golem can swim and stay buoyant
    return {
      targetVy: -3.5,
      hopOut: true,
      steerDir: input.aiDir !== 0 ? input.aiDir : 1,
    };
  }

  const isFriendly =
    input.kind === 'cow' ||
    input.kind === 'pig' ||
    input.kind === 'sheep' ||
    input.kind === 'chicken' ||
    input.kind === 'horse' ||
    input.kind === 'donkey' ||
    input.kind === 'llama' ||
    input.kind === 'goat' ||
    input.kind === 'cat' ||
    input.kind === 'mooshroom' ||
    input.kind === 'villager';

  if (
    input.kind === 'turtle' ||
    input.kind === 'dolphin' ||
    input.kind === 'axolotl' ||
    input.kind === 'cod' ||
    input.kind === 'salmon' ||
    input.kind === 'tropical_fish'
  ) {
    return { targetVy: null, hopOut: false, steerDir: null };
  }

  if (isFriendly) {
    const steerDir: -1 | 1 | null = input.aiDir === 0 ? 1 : null;
    if (input.headInWater) {
      return {
        targetVy: Math.min(input.currentVy, -5.6),
        hopOut: false,
        steerDir,
      };
    }
    if (input.blockedX) {
      return {
        targetVy: Math.min(input.currentVy, -8.2),
        hopOut: true,
        steerDir,
      };
    }
    if (input.currentVy > 0.35) {
      return {
        targetVy: Math.min(input.currentVy, -2.4),
        hopOut: false,
        steerDir,
      };
    }
    return { targetVy: null, hopOut: false, steerDir };
  }

  // Hostile mobs also paddle upward slightly when chasing through water
  if (input.headInWater) {
    return { targetVy: Math.min(input.currentVy, -3.5), hopOut: false, steerDir: null };
  }
  if (input.blockedX) {
    return { targetVy: Math.min(input.currentVy, -6.5), hopOut: true, steerDir: null };
  }
  return { targetVy: null, hopOut: false, steerDir: null };
}

const VILLAGER_PLAYER_GREETINGS: Record<VillagerProfession, string[]> = {
  farmer: [
    'Chào bạn! Hôm nay lúa tốt lắm!',
    'Cần lúa mì hay cà rốt tươi không?',
    'Hái thêm quả mọng ăn lấy sức nhé!',
  ],
  blacksmith: [
    'Lò rèn lúc nào cũng đỏ lửa!',
    'Cần cúp sắt hay kiếm xịn không bạn?',
    'Đào sâu xuống núi sẽ thấy quặng quý!',
  ],
  librarian: [
    'Chào người bạn ham khám phá!',
    'Đọc kệ sách để xem nhiều mẹo hay nhé.',
    'Vùng rừng bạch dương rất đẹp đấy!',
  ],
  butcher: [
    'Thịt nướng nóng hổi vừa ra lò đây!',
    'Nhớ ăn uống đầy đủ khi đi xa nhé.',
    'Bò, heo gần đây rất béo tốt!',
  ],
  cleric: [
    'Nguyện bình an đến với hành trình của bạn.',
    'Táo vàng quý hiếm đổi bằng ngọc lục bảo.',
  ],
  cartographer: [
    'La bàn và đồng hồ chỉ đường không bao giờ lạc.',
    'Bản đồ toàn cõi 1080x1080 trong tầm tay!',
  ],
  fletcher: [
    'Cung tên và mũi tên chuẩn xác bách phát bách trúng.',
    'Đổi que gỗ lấy ngọc lục bảo nào!',
  ],
  mason: [
    'Đá mịn và gạch nung xây lâu đài kiên cố.',
    'Cần vật liệu xây dựng vững chắc cứ tìm tôi.',
  ],
  shepherd: [
    'Len trắng mềm mại và kéo cắt lông cừu.',
    'Chăn nuôi cừu lấy len giao lưu nào!',
  ],
  miner: [
    'Đào sâu xuống mỏ tìm quặng quý nào!',
    'Cúp sắt và đèn lồng vừa chế tạo xong đây!',
    'Tôi mới luyện được ít thỏi sắt và đồ xịn để bán!',
  ],
};

const VILLAGER_PEER_CHATS: { text: string; reply: string }[] = [
  { text: 'Chào bác, hôm nay buôn bán thế nào?', reply: 'Khá lắm, khách ghé suốt!' },
  { text: 'Ruộng lúa ngoài kia xanh mướt ghê!', reply: 'Ừ, sắp tới vụ thu hoạch rồi!' },
  { text: 'Có Người sắt canh làng yên tâm thật.', reply: 'Đúng rồi, lũ quái không dám vào!' },
  { text: 'Tối nay nhớ về đúng nhà ngủ nhé!', reply: 'Chắc chắn rồi, chúc ngủ ngon sớm!' },
  { text: 'Nghe nói rừng rậm có nhiều dưa hấu lắm.', reply: 'Thật à? Để hôm nào đi hái thử!' },
  { text: 'Hôm nay thời tiết dễ chịu quá nhỉ!', reply: 'Quá tuyệt, làm việc nhẹ nhàng hẳn!' },
];

/** Picks natural Vietnamese speech lines for villagers greeting the player or chatting with each other. */
export function pickVillagerDialogue(input: {
  audience: 'player' | 'villager';
  profession?: VillagerProfession;
  isNight?: boolean;
  weather?: WeatherType;
  seedIndex?: number;
}): { text: string; reply?: string } {
  const idx = Math.abs(Math.floor(input.seedIndex ?? 0));
  if (input.audience === 'villager') {
    const pair = VILLAGER_PEER_CHATS[idx % VILLAGER_PEER_CHATS.length];
    return { text: pair.text, reply: pair.reply };
  }
  if (input.isNight) {
    const nightLines = [
      'Trời tối rồi, bạn nhớ cẩn thận nhé!',
      'Sắp đến giờ tôi về nhà đóng cửa ngủ rồi.',
      'Ban đêm có quái vật, ở gần làng cho an toàn!',
    ];
    return { text: nightLines[idx % nightLines.length] };
  }
  if (input.weather === 'rain' || input.weather === 'thunder') {
    const rainLines = [
      'Trời mưa rồi, vào nhà uống chén trà nóng cho ấm!',
      'Mưa lớn quá, ngồi nhà nghỉ ngơi chơi với bé thôi.',
      'Trời mưa mát quá, cây trồng mau lớn lắm!',
      'Chờ trời nắng ráo tôi lại ra làm việc nhé!',
    ];
    return { text: rainLines[idx % rainLines.length] };
  }
  if (input.weather === 'snow') {
    return { text: 'Trời lạnh có tuyết rơi, vào nhà sưởi ấm nhé!' };
  }
  const pool = VILLAGER_PLAYER_GREETINGS[input.profession ?? 'farmer'];
  return { text: pool[idx % pool.length] };
}

/**
 * Pure Iron Golem target selector:
 * - Prioritizes ANY hostile monster threatening ANY villager (within `villagerGuardDist` of a villager).
 * - Also engages any hostile monster within `golemGuardDist` of the golem itself.
 * - Never targets villagers or passive animals.
 */
export function pickGolemTarget<
  T extends { x: number; y: number; kind: string; hostile: boolean; deadTimer: number }
>(
  golem: { x: number; y: number; homeX: number },
  mobs: T[],
  golemGuardDist = 24,
  villagerGuardDist = 16
): T | null {
  let best: T | null = null;
  let bestScore = Infinity;

  for (const other of mobs) {
    if (!other.hostile || other.deadTimer > 0) continue;
    const dGolem = Math.hypot(other.x - golem.x, other.y - golem.y);
    const dHome = Math.hypot(other.x - golem.homeX, 0);
    let minVillagerDist = Infinity;
    for (const vm of mobs) {
      if (vm.kind === 'villager' && vm.deadTimer <= 0) {
        const dv = Math.hypot(other.x - vm.x, other.y - vm.y);
        if (dv < minVillagerDist) minVillagerDist = dv;
      }
    }
    const threateningVillager = minVillagerDist < villagerGuardDist;
    const nearGolemOrVillage = dGolem < golemGuardDist || dHome < golemGuardDist;
    if (!threateningVillager && !nearGolemOrVillage) continue;

    // Heavily prioritize monsters closest to a villager so golem protects villagers immediately
    const score = threateningVillager ? minVillagerDist * 0.45 + dGolem * 0.15 : dGolem + 8;
    if (score < bestScore) {
      bestScore = score;
      best = other;
    }
  }
  return best;
}

export const MAX_PLACE_REACH = 4.0;
export const MAX_REACH = 4.0;

/** Enforce maximum item/block placement, mining & attack distance (strictly <= 4 tiles from player center). */
export function isWithinPlacementReach(
  playerX: number,
  playerY: number,
  tileX: number,
  tileY: number,
  maxReach = MAX_PLACE_REACH
): boolean {
  const dist = Math.hypot(tileX + 0.5 - playerX, tileY + 0.5 - (playerY - 0.9));
  return dist <= maxReach;
}

/** Gentle hit stun & knockback tuning so hitting mobs feels crisp without excessive freeze/launch. */
export function computeLightStunParams(kind: MobKind): {
  kbSpeed: number;
  vyPop: number;
  stunDuration: number;
} {
  if (kind === 'iron_golem' || kind === 'polar_bear' || kind === 'horse' || kind === 'donkey' || kind === 'llama') {
    return { kbSpeed: 2.4, vyPop: -2.0, stunDuration: 0.14 };
  }
  if (kind === 'chicken' || kind === 'rabbit' || kind === 'frog' || kind === 'parrot' || kind === 'bee' || kind === 'bat' || kind === 'axolotl') {
    return { kbSpeed: 4.8, vyPop: -3.2, stunDuration: 0.18 };
  }
  return { kbSpeed: 4.2, vyPop: -2.8, stunDuration: 0.18 };
}

const NON_TAMEABLE_MOBS = new Set<MobKind>([
  'zombie',
  'skeleton',
  'creeper',
  'spider',
  'enderman',
  'villager',
  'iron_golem',
  'witch',
  'pillager',
  'vindicator',
  'evoker',
]);

export const STRICT_TAMEABLE_PETS = new Set<MobKind>(['wolf', 'cat', 'horse']);

/** Wolves (Dogs), Cats, and Horses can be tamed; all other animals breed when fed! */
export function canSpeciesBeTamed(kind: MobKind): boolean {
  return STRICT_TAMEABLE_PETS.has(kind);
}

/** Camels can always be ridden as adults; Horses can be ridden once tamed as adults! */
export function canRideMobKind(
  kind: MobKind,
  tamed?: boolean,
  isBaby?: boolean
): boolean {
  if (isBaby) return false;
  if (kind === 'camel') return true;
  if (kind === 'horse') return Boolean(tamed);
  return false;
}

/** Returns true for every animal species (everything except monsters, villagers, and iron golems). */
export function isTameableAnimal(kind: MobKind): boolean {
  return !NON_TAMEABLE_MOBS.has(kind);
}

export const TAME_CONFIG: Partial<
  Record<MobKind, { items: string[]; label: string; collar: string; protector?: boolean }>
> = {
  wolf: { items: ['bone'], label: 'Sói', collar: '#e02f2f', protector: true },
  fox: { items: ['sweet_berries'], label: 'Cáo', collar: '#2db84e' },
  ocelot: { items: ['raw_fish', 'raw_chicken', 'sweet_berries'], label: 'Mèo rừng', collar: '#2f82e6' },
  cat: { items: ['raw_fish', 'cooked_fish', 'raw_chicken', 'milk_bucket'], label: 'Mèo', collar: '#f59e0b' },
  rabbit: { items: ['carrot'], label: 'Thỏ', collar: '#f279b6' },
  panda: { items: ['bamboo', 'melon_slice'], label: 'Gấu trúc', collar: '#5ec936' },
  polar_bear: { items: ['raw_fish', 'cooked_fish', 'raw_beef', 'raw_pork'], label: 'Gấu Bắc cực', collar: '#29d4e0' },
  camel: { items: ['wheat', 'cactus'], label: 'Lạc đà', collar: '#e6a82e' },
  frog: { items: ['wheat_seeds', 'sweet_berries'], label: 'Ếch', collar: '#ffd93d' },
  horse: { items: ['apple', 'wheat', 'golden_apple'], label: 'Ngựa', collar: '#b85c28' },
  donkey: { items: ['apple', 'wheat'], label: 'Lừa', collar: '#8a8275' },
  llama: { items: ['wheat'], label: 'Lạc đà Alpaca', collar: '#e0527b' },
  parrot: { items: ['wheat_seeds', 'melon_seeds'], label: 'Vẹt', collar: '#e83845' },
  axolotl: { items: ['raw_chicken', 'sweet_berries'], label: 'Kỳ giông Axolotl', collar: '#ff85c0' },
  cow: { items: ['wheat'], label: 'Bò', collar: '#8d6e63' },
  pig: { items: ['carrot', 'apple'], label: 'Lợn', collar: '#f48fb1' },
  sheep: { items: ['wheat'], label: 'Cừu', collar: '#f5f2eb' },
  chicken: { items: ['wheat_seeds', 'melon_seeds'], label: 'Gà', collar: '#ffd54f' },
  goat: { items: ['wheat'], label: 'Dê núi', collar: '#b0bec5' },
  mooshroom: { items: ['wheat'], label: 'Bò nấm', collar: '#d32f2f' },
  bee: { items: ['sweet_berries'], label: 'Ong mật', collar: '#ffb300' },
  turtle: { items: ['melon_slice'], label: 'Rùa biển', collar: '#4caf50' },
  dolphin: { items: ['raw_chicken'], label: 'Cá heo', collar: '#4fc3f7' },
  bat: { items: ['apple'], label: 'Dơi hang', collar: '#7e57c2' },
};

export interface AnimalBehaviorConfig {
  pack: boolean;
  retaliates: boolean;
  packRadius: number;
  damage: number;
  speed: number;
  packSpawnMin: number;
  packSpawnMax: number;
}

/**
 * Pack vs. solitary retaliation AI config:
 * - Pack retaliators rally nearby untamed members of the same species when attacked.
 * - Solitary retaliators fight back alone.
 * - Meek prey flee when struck.
 */
export const ANIMAL_BEHAVIOR_CONFIG: Partial<Record<MobKind, AnimalBehaviorConfig>> = {
  // Pack retaliators
  wolf: { pack: true, retaliates: true, packRadius: 15, damage: 3, speed: 4.1, packSpawnMin: 2, packSpawnMax: 3 },
  polar_bear: { pack: true, retaliates: true, packRadius: 14, damage: 4, speed: 3.2, packSpawnMin: 2, packSpawnMax: 2 },
  llama: { pack: true, retaliates: true, packRadius: 13, damage: 2, speed: 3.2, packSpawnMin: 2, packSpawnMax: 3 },
  goat: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.8, packSpawnMin: 2, packSpawnMax: 2 },
  panda: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.4, packSpawnMin: 2, packSpawnMax: 2 },
  // Solitary retaliators
  ocelot: { pack: false, retaliates: true, packRadius: 0, damage: 2, speed: 3.9, packSpawnMin: 1, packSpawnMax: 1 },
  cat: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 4.2, packSpawnMin: 1, packSpawnMax: 1 },
  donkey: { pack: false, retaliates: true, packRadius: 0, damage: 2, speed: 3.4, packSpawnMin: 1, packSpawnMax: 2 },
  cow: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.7, packSpawnMin: 2, packSpawnMax: 2 },
  mooshroom: { pack: false, retaliates: true, packRadius: 0, damage: 2, speed: 2.9, packSpawnMin: 2, packSpawnMax: 2 },
  // Aquatic creatures (live strictly underwater without drowning & never fight back)
  dolphin: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 4.2, packSpawnMin: 2, packSpawnMax: 3 },
  turtle: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 2.4, packSpawnMin: 1, packSpawnMax: 2 },
  axolotl: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.6, packSpawnMin: 1, packSpawnMax: 2 },
  cod: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.4, packSpawnMin: 2, packSpawnMax: 4 },
  salmon: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.8, packSpawnMin: 2, packSpawnMax: 4 },
  tropical_fish: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.5, packSpawnMin: 2, packSpawnMax: 4 },
  // Animals that flee when attacked by the player (fox, bee, camel, horse & gentle prey)
  fox: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 4.6, packSpawnMin: 2, packSpawnMax: 2 },
  bee: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 4.4, packSpawnMin: 2, packSpawnMax: 3 },
  camel: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.9, packSpawnMin: 1, packSpawnMax: 2 },
  horse: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 4.9, packSpawnMin: 2, packSpawnMax: 3 },
  sheep: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.4, packSpawnMin: 2, packSpawnMax: 2 },
  pig: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.4, packSpawnMin: 1, packSpawnMax: 2 },
  chicken: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.2, packSpawnMin: 2, packSpawnMax: 3 },
  rabbit: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.8, packSpawnMin: 1, packSpawnMax: 2 },
  frog: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.2, packSpawnMin: 1, packSpawnMax: 2 },
  parrot: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.8, packSpawnMin: 1, packSpawnMax: 2 },
  songbird: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.6, packSpawnMin: 2, packSpawnMax: 2 },
  squirrel: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.5, packSpawnMin: 1, packSpawnMax: 2 },
  bat: { pack: false, retaliates: false, packRadius: 0, damage: 0, speed: 3.8, packSpawnMin: 1, packSpawnMax: 2 },
};

/**
 * Returns the IDs of all alive untamed animals that should turn angry and counter-attack
 * when the player attacks `target`. Pack animals alert nearby same-species packmates;
 * solitary retaliators return only `[target.id]`; fleeing prey return `[]`.
 */
export function getPackAlertMobIds<
  T extends { id: number; kind: MobKind; x: number; y: number; deadTimer: number; hp: number; tamed?: boolean }
>(target: T, mobs: T[]): number[] {
  if (target.tamed || !isTameableAnimal(target.kind)) return [];
  const cfg = ANIMAL_BEHAVIOR_CONFIG[target.kind];
  if (!cfg || !cfg.retaliates) return [];
  if (!cfg.pack) return [target.id];

  const ids: number[] = [];
  for (const m of mobs) {
    if (m.kind !== target.kind || m.tamed || m.deadTimer > 0 || m.hp <= 0) continue;
    if (m.id === target.id || Math.hypot(m.x - target.x, m.y - target.y) <= cfg.packRadius) {
      ids.push(m.id);
    }
  }
  return ids;
}

/**
 * Only the vertical Obsidian / Crying Obsidian side pillars directly adjacent horizontally
 * to a lit NETHER_PORTAL tile allow walking through horizontally so players enter the portal smoothly
 * while floor platforms, bottom sills, top bars, and regular obsidian remain 100% solid.
 */
export function isPassablePortalObsidian(
  tx: number,
  ty: number,
  getBlock: (qx: number, qy: number) => BlockId
): boolean {
  const b = getBlock(tx, ty);
  if (b !== BlockId.OBSIDIAN && b !== BlockId.CRYING_OBSIDIAN) return false;
  return (
    getBlock(tx - 1, ty) === BlockId.NETHER_PORTAL ||
    getBlock(tx + 1, ty) === BlockId.NETHER_PORTAL
  );
}

export function canTameMobWithItem(kind: MobKind, itemId: string | null | undefined): boolean {
  if (!itemId) return false;
  const cfg = TAME_CONFIG[kind];
  return Boolean(cfg && cfg.items.includes(itemId));
}

export function getMobDisplayName(kind: MobKind): string {
  const cfg = TAME_CONFIG[kind];
  if (cfg) return cfg.label;
  const names: Partial<Record<MobKind, string>> = {
    cow: 'Bò',
    pig: 'Lợn',
    sheep: 'Cừu',
    chicken: 'Gà',
    goat: 'Dê núi',
    mooshroom: 'Bò nấm',
    bee: 'Ong mật',
    turtle: 'Rùa biển',
    dolphin: 'Cá heo',
    cod: 'Cá tuyết',
    salmon: 'Cá hồi',
    tropical_fish: 'Cá nhiệt đới',
    bat: 'Dơi hang',
    songbird: 'Chim hót',
    squirrel: 'Sóc',
    villager: 'Dân làng',
    iron_golem: 'Người sắt',
    zombie: 'Thây ma',
    skeleton: 'Bộ xương',
    creeper: 'Creeper',
    spider: 'Nhện',
    enderman: 'Enderman',
    witch: 'Phù thủy',
    piglin: 'Piglin',
    wither_skeleton: 'Wither Skeleton',
    blaze: 'Blaze',
    ghast: 'Ghast',
    strider: 'Strider',
    magma_cube: 'Magma Cube',
    hoglin: 'Hoglin',
    zombified_piglin: 'Zombified Piglin',
  };
  return names[kind] ?? kind;
}

/** Pure helper determining follow velocity for a tamed pet toward its owner. */
export function computeTamedFollowVx(input: {
  mobX: number;
  playerX: number;
  sitting?: boolean;
  speed?: number;
}): { vx: number; facing: 1 | -1 | null; shouldTeleport: boolean } {
  if (input.sitting) {
    return { vx: 0, facing: null, shouldTeleport: false };
  }
  const dx = input.playerX - input.mobX;
  const dist = Math.abs(dx);
  if (dist > 28) {
    return { vx: 0, facing: dx >= 0 ? 1 : -1, shouldTeleport: true };
  }
  if (dist <= 2.6) {
    return { vx: 0, facing: dist > 0.6 ? (dx >= 0 ? 1 : -1) : null, shouldTeleport: false };
  }
  const spd = input.speed ?? 3.6;
  return { vx: (dx >= 0 ? 1 : -1) * spd, facing: dx >= 0 ? 1 : -1, shouldTeleport: false };
}

/** Returns authentic passive/tameable animals for each Minecraft biome. */
export function pickBiomeAnimal(biome: BiomeType, rng: () => number): MobKind {
  const r = rng();
  switch (biome) {
    case 'taiga':
    case 'old_growth_taiga':
      return r < 0.24 ? 'wolf' : r < 0.44 ? 'squirrel' : r < 0.62 ? 'fox' : r < 0.78 ? 'songbird' : r < 0.9 ? 'rabbit' : 'goat';
    case 'cherry_grove':
      return r < 0.26 ? 'bee' : r < 0.48 ? 'songbird' : r < 0.68 ? 'fox' : r < 0.84 ? 'rabbit' : 'sheep';
    case 'bamboo_jungle':
      return r < 0.42 ? 'panda' : r < 0.72 ? 'parrot' : 'ocelot';
    case 'jungle':
      return r < 0.44 ? 'parrot' : r < 0.80 ? 'ocelot' : 'chicken';
    case 'desert':
    case 'badlands':
      return r < 0.55 ? 'camel' : r < 0.8 ? 'rabbit' : 'donkey';
    case 'snowy_plains':
    case 'ice_spikes':
      return r < 0.36 ? 'polar_bear' : r < 0.58 ? 'goat' : r < 0.76 ? 'squirrel' : r < 0.9 ? 'rabbit' : 'wolf';
    case 'swamp':
    case 'mangrove_swamp':
      return r < 0.36 ? 'axolotl' : r < 0.58 ? 'tropical_fish' : r < 0.76 ? 'cod' : 'turtle';
    case 'mushroom_fields':
      return r < 0.72 ? 'mooshroom' : 'bee';
    case 'ocean':
      return r < 0.34 ? 'cod' : r < 0.62 ? 'salmon' : r < 0.84 ? 'dolphin' : 'turtle';
    case 'warm_ocean':
      return r < 0.45 ? 'tropical_fish' : r < 0.72 ? 'dolphin' : r < 0.88 ? 'turtle' : 'axolotl';
    case 'stony_shore':
      return r < 0.42 ? 'turtle' : r < 0.72 ? 'goat' : r < 0.88 ? 'cod' : 'dolphin';
    case 'flower_forest':
      return r < 0.22 ? 'bee' : r < 0.40 ? 'songbird' : r < 0.56 ? 'squirrel' : r < 0.72 ? 'fox' : r < 0.86 ? 'rabbit' : 'horse';
    case 'forest':
    case 'dark_forest':
    case 'birch_forest':
      return r < 0.18 ? 'songbird' : r < 0.34 ? 'squirrel' : r < 0.50 ? 'wolf' : r < 0.66 ? 'fox' : r < 0.80 ? 'rabbit' : r < 0.90 ? 'frog' : 'bee';
    case 'savanna':
      return r < 0.25 ? 'horse' : r < 0.45 ? 'llama' : r < 0.62 ? 'camel' : r < 0.78 ? 'donkey' : 'sheep';
    case 'mountains':
      return r < 0.4 ? 'goat' : r < 0.7 ? 'llama' : r < 0.88 ? 'wolf' : 'sheep';
    case 'meadow':
    case 'sunflower_plains':
      return r < 0.26 ? 'bee' : r < 0.48 ? 'horse' : r < 0.66 ? 'donkey' : r < 0.82 ? 'rabbit' : 'sheep';
    case 'plains':
    default:
      return r < 0.16 ? 'horse' : r < 0.28 ? 'donkey' : r < 0.4 ? 'cat' : r < 0.52 ? 'bee' : r < 0.64 ? 'rabbit' : r < 0.76 ? 'cow' : r < 0.86 ? 'sheep' : r < 0.94 ? 'pig' : 'chicken';
  }
}

/** Picks an authentic underwater fish species for a given biome pond, river, or ocean. */
export function pickUnderwaterFishForBiome(
  biome: BiomeType,
  rng: () => number
): 'cod' | 'salmon' | 'tropical_fish' {
  const r = rng();
  if (
    biome === 'warm_ocean' ||
    biome === 'jungle' ||
    biome === 'bamboo_jungle' ||
    biome === 'mangrove_swamp' ||
    biome === 'savanna' ||
    biome === 'desert'
  ) {
    return r < 0.72 ? 'tropical_fish' : 'cod';
  }
  if (
    biome === 'taiga' ||
    biome === 'old_growth_taiga' ||
    biome === 'snowy_plains' ||
    biome === 'ice_spikes' ||
    biome === 'mountains'
  ) {
    return r < 0.72 ? 'salmon' : 'cod';
  }
  if (biome === 'swamp') {
    return r < 0.45 ? 'cod' : r < 0.8 ? 'tropical_fish' : 'salmon';
  }
  return r < 0.52 ? 'cod' : r < 0.85 ? 'salmon' : 'tropical_fish';
}

/**
 * Pure mob-vs-mob retaliation target resolver:
 * When a mob is hurt by another living mob, it locks onto that attacker so it fights back
 * until the attacker dies, moves too far away, or the retaliation timer expires.
 */
export function resolveMobRetaliationTarget<
  T extends { id: number; x: number; y: number; deadTimer: number; hp: number }
>(
  mob: { id: number; x: number; y: number; targetMobId?: number | null; retaliateTimer?: number },
  mobs: T[],
  maxChaseDist = 24
): T | null {
  if (!mob.targetMobId || (mob.retaliateTimer !== undefined && mob.retaliateTimer <= 0)) {
    return null;
  }
  if (mob.targetMobId === mob.id) return null;
  const target = mobs.find((other) => other.id === mob.targetMobId);
  if (!target || target.deadTimer > 0 || target.hp <= 0) return null;
  if (Math.hypot(target.x - mob.x, target.y - mob.y) > maxChaseDist) return null;
  return target;
}

/**
 * Pure villager sleep decision:
 * - Villagers NEVER sleep without a real BED block (`hasValidBed === false`).
 * - At night with a valid bed, they walk to it and sleep only upon reaching it.
 * - Daytime or wake cooldown always keeps them awake.
 */
export function shouldVillagerSleep(input: {
  isNight: boolean;
  wakeTimer: number;
  hasValidBed: boolean;
  distX: number;
  distY: number;
}): 'sleep' | 'walk_to_bed' | 'awake' {
  if (!input.isNight || input.wakeTimer > 0 || !input.hasValidBed) {
    return 'awake';
  }
  if (Math.abs(input.distX) <= 0.45 && Math.abs(input.distY) < 1.5) {
    return 'sleep';
  }
  return 'walk_to_bed';
}

/** Dusk-to-dawn window when villagers finish work and head back to their own houses. */
export function isVillagerGoHomeTime(timeOfDay: number): boolean {
  return timeOfDay >= 0.47 || timeOfDay < 0.04;
}

/** Dusk/evening ("chiều tà") and night window when bots and children pack away kites. */
export function isKiteDuskOrNightTime(timeOfDay: number): boolean {
  return timeOfDay >= 0.42 || timeOfDay < 0.05;
}

/** Baby villagers only fly kites outdoors on clear summer days (never inside houses or under roofs). */
export function canBabyVillagerFlyKiteOutdoors(params: {
  isBaby: boolean;
  season: Season;
  isRainy: boolean;
  timeOfDay: number;
  dimension: DimensionId;
  x: number;
  y: number;
  h: number;
  getBlock: (tx: number, ty: number) => BlockId;
  getWall: (tx: number, ty: number) => WallId;
}): boolean {
  if (
    !params.isBaby ||
    params.season !== 'summer' ||
    params.isRainy ||
    params.dimension !== 'overworld' ||
    isKiteDuskOrNightTime(params.timeOfDay)
  ) {
    return false;
  }
  const shelter = checkWeatherShelter({
    x: params.x,
    y: params.y,
    h: params.h,
    windVx: 0,
    windVy: 10,
    maxDist: 16,
    getBlock: params.getBlock,
  });
  if (shelter.sheltered) return false;
  if (
    isHouseInteriorOrWall(
      Math.floor(params.x),
      Math.floor(params.y - 0.5),
      params.getBlock,
      params.getWall
    )
  ) {
    return false;
  }
  return true;
}

/** Checks whether a given bed tile is already owned/claimed by another living villager or an actively sleeping player. */
export function isBedClaimedByOther<
  T extends { id: number; kind: string; deadTimer: number; bedX?: number; bedY?: number }
>(
  bedX: number,
  bedY: number,
  selfId: number,
  mobs: T[],
  playerBedOccupant?: { sleeping?: boolean; x: number; y: number }
): boolean {
  if (playerBedOccupant?.sleeping) {
    const px = Math.abs(playerBedOccupant.x - (bedX + 0.5));
    const py = Math.abs(playerBedOccupant.y - (bedY + 1));
    if (px <= 0.85 && py <= 1.25) return true;
  }
  for (const m of mobs) {
    if (m.id === selfId || m.kind !== 'villager' || m.deadTimer > 0) continue;
    if (m.bedX === bedX && m.bedY === bedY) return true;
  }
  return false;
}

export const MAX_THIRST = 20;
export const DEHYDRATION_TICK_SEC = 3.5;

export const SPRINT_OR_FAST_SWIM_HUNGER_MULT = 1.05;

/** Computes hunger points drained per second; sprinting and fast swimming drain 5% faster. */
export function getHungerDrainRate(input: {
  moving: boolean;
  sprinting: boolean;
  isCreativeOrPeaceful: boolean;
}): number {
  if (input.isCreativeOrPeaceful) return 0;
  if (input.moving && input.sprinting) return 0.21 * SPRINT_OR_FAST_SWIM_HUNGER_MULT;
  if (input.moving) return 0.042;
  return 0.011;
}

/** Pure thirst decay and dehydration damage helper for Survival mode. */
export function stepThirstState(input: {
  thirst: number;
  maxThirst: number;
  moving: boolean;
  sprinting: boolean;
  biome: BiomeType;
  peaceful: boolean;
  mode: GameMode;
  dehydrationTimer: number;
  season?: Season;
  weather?: WeatherType;
  inWater?: boolean;
  dt: number;
}): { nextThirst: number; nextDehydrationTimer: number; shouldDehydrateDamage: boolean } {
  if (input.mode === 'creative' || input.peaceful) {
    return {
      nextThirst: input.maxThirst,
      nextDehydrationTimer: 0,
      shouldDehydrateDamage: false,
    };
  }
  let heatMult = input.biome === 'desert' ? 1.4 : input.biome === 'savanna' ? 1.2 : 1.0;
  if (input.weather === 'clear') heatMult *= 1.28;
  if (input.season === 'summer') heatMult *= 1.18;
  if (input.inWater) heatMult *= 0.6;
  const baseRate = input.moving && input.sprinting ? 0.24 : input.moving ? 0.055 : 0.018;
  const nextThirst = Math.max(0, input.thirst - baseRate * heatMult * Math.max(0, input.dt));
  if (nextThirst > 0) {
    return {
      nextThirst,
      nextDehydrationTimer: 0,
      shouldDehydrateDamage: false,
    };
  }
  const nextTimer = input.dehydrationTimer + Math.max(0, input.dt);
  if (nextTimer >= DEHYDRATION_TICK_SEC) {
    return {
      nextThirst: 0,
      nextDehydrationTimer: nextTimer - DEHYDRATION_TICK_SEC,
      shouldDehydrateDamage: true,
    };
  }
  return {
    nextThirst: 0,
    nextDehydrationTimer: nextTimer,
    shouldDehydrateDamage: false,
  };
}

/** Vignette only activates when the player is deep down in a pit or underground tunnel — never on surface night. */
export function isDeepPitVignetteActive(input: { playerY: number; surfaceY: number }): boolean {
  return input.playerY >= input.surfaceY + 9 || input.playerY >= 60;
}

/** Checks that a surface tile column is open air outdoors (no building wall backdrop, no water/lava, solid floor). */
export function isClearOutsideSpot(
  x: number,
  groundY: number,
  worldWidth: number,
  worldHeight: number,
  getTileWall: (tx: number, ty: number) => { tile: BlockId; wall: WallId }
): boolean {
  if (x < 2 || x >= worldWidth - 2 || groundY < 5 || groundY >= worldHeight - 1) return false;
  const floor = getTileWall(x, groundY);
  if (!BLOCK_DEFS[floor.tile]?.solid || floor.tile === BlockId.WATER || floor.tile === BlockId.LAVA) {
    return false;
  }
  for (let dy = 1; dy <= 4; dy++) {
    const above = getTileWall(x, groundY - dy);
    if (above.tile !== BlockId.AIR || above.wall !== WallId.NONE) return false;
  }
  return true;
}

/**
 * Determines whether the player is inside a cave or deep underground cavern
 * (excluding man-made wooden/cobble village houses).
 */
export function isPlayerInCave(input: {
  playerX: number;
  playerY: number;
  getTile: (tx: number, ty: number) => { tile: BlockId; wall: WallId };
}): boolean {
  const px = Math.floor(input.playerX);
  const py = Math.floor(input.playerY - 0.8);
  const atBody = input.getTile(px, py);

  // Inside a built village house -> NOT a cave
  if (
    atBody.wall === WallId.PLANKS ||
    atBody.wall === WallId.BIRCH_PLANKS ||
    atBody.wall === WallId.SPRUCE_PLANKS ||
    atBody.wall === WallId.COBBLESTONE ||
    atBody.wall === WallId.BRICKS ||
    atBody.wall === WallId.STONE_BRICKS
  ) {
    return false;
  }

  // Deep underground cavern layer
  if (input.playerY > 54) {
    return true;
  }

  // Near-surface cave / mountain tunnel: stone/ore roof overhead AND natural stone backdrop
  if (input.playerY >= 22) {
    let hasNaturalRockRoof = false;
    for (let dy = 1; dy <= 10; dy++) {
      const above = input.getTile(px, py - dy);
      if (
        above.tile === BlockId.STONE ||
        above.tile === BlockId.COAL_ORE ||
        above.tile === BlockId.IRON_ORE ||
        above.tile === BlockId.COPPER_ORE ||
        above.tile === BlockId.SANDSTONE ||
        above.tile === BlockId.GRAVEL
      ) {
        hasNaturalRockRoof = true;
        break;
      }
      if (above.tile !== BlockId.AIR && above.tile !== BlockId.TORCH) {
        break;
      }
    }
    if (hasNaturalRockRoof && (atBody.wall === WallId.STONE || input.playerY > 46)) {
      return true;
    }
  }
  return false;
}

export interface VillagerDoorPlan {
  openTile: { x: number; y: number } | null;
  closeTile: { x: number; y: number } | null;
  nextLastDoor: { x: number; y: number } | null;
}

/**
 * Pure villager door interaction helper:
 * - Opens any closed door directly in front of a walking villager.
 * - Remembers the last opened door and closes it once the villager has passed through
 *   (or lies down inside to sleep) and the doorway is clear of other entities.
 */
export function planVillagerDoorAction(input: {
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  sleeping: boolean;
  lastDoorX?: number;
  lastDoorY?: number;
  getBlock: (tx: number, ty: number) => BlockId;
  isDoorwayOccupied: (tx: number, ty: number) => boolean;
}): VillagerDoorPlan {
  let openTile: { x: number; y: number } | null = null;
  let closeTile: { x: number; y: number } | null = null;
  let nextLastDoor: { x: number; y: number } | null =
    input.lastDoorX !== undefined && input.lastDoorY !== undefined
      ? { x: input.lastDoorX, y: input.lastDoorY }
      : null;

  const doorY = Math.floor(input.y - 0.5);

  // 1. Open a closed door ahead while moving toward it
  if (!input.sleeping && Math.abs(input.vx) > 0.08) {
    const dir = input.vx >= 0 ? 1 : -1;
    const probeTiles = [
      Math.floor(input.x + dir * 0.72),
      Math.floor(input.x + dir * 0.42),
    ];
    for (const tx of probeTiles) {
      if (input.getBlock(tx, doorY) === BlockId.DOOR_CLOSED) {
        openTile = { x: tx, y: doorY };
        nextLastDoor = { x: tx, y: doorY };
        break;
      }
    }
  }

  // 2. Close the previously opened door once the villager has passed cleanly through
  if (nextLastDoor && !openTile) {
    const blk = input.getBlock(nextLastDoor.x, nextLastDoor.y);
    if (blk !== BlockId.DOOR_OPEN) {
      nextLastDoor = null;
    } else {
      const distX = Math.abs(input.x - (nextLastDoor.x + 0.5));
      const distY = Math.abs(input.y - (nextLastDoor.y + 1));
      const readyToClose = (input.sleeping && distX >= 0.75) || distX >= 1.15 || distY >= 2.2;
      if (readyToClose && !input.isDoorwayOccupied(nextLastDoor.x, nextLastDoor.y)) {
        closeTile = { x: nextLastDoor.x, y: nextLastDoor.y };
        nextLastDoor = null;
      }
    }
  }

  return { openTile, closeTile, nextLastDoor };
}

function isFluidPassable(b: BlockId): boolean {
  return (
    b === BlockId.AIR ||
    b === BlockId.FLOWER_RED ||
    b === BlockId.FLOWER_YELLOW ||
    b === BlockId.TALL_GRASS ||
    b === BlockId.SAPLING ||
    b === BlockId.TORCH
  );
}

/**
 * Gravity-first cellular fluid step for WATER and LAVA:
 * - Falls straight down into air/replaceable plants (obeying gravity).
 * - Spreads left/right ONLY when supported by solid ground (water: 7, lava: 4).
 * - Water meeting lava cools lava into OBSIDIAN (source) or COBBLESTONE (flowing).
 * - Flowing cells (level > 0) drain back to AIR when their source is removed.
 */
export function stepFluidWindow(
  tiles: Uint8Array,
  levels: Uint8Array,
  width: number,
  height: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  fluidKind: 'water' | 'lava'
): { changed: boolean; obsidianEvents: { x: number; y: number }[] } {
  const fluidId = fluidKind === 'water' ? BlockId.WATER : BlockId.LAVA;
  const otherId = fluidKind === 'water' ? BlockId.LAVA : BlockId.WATER;
  const maxSpread = fluidKind === 'water' ? 7 : 4;

  const x0 = Math.max(1, minX);
  const x1 = Math.min(width - 2, maxX);
  const y0 = Math.max(1, minY);
  const y1 = Math.min(height - 2, maxY);

  const writes: { idx: number; block: BlockId; level: number }[] = [];
  const obsidianEvents: { x: number; y: number }[] = [];

  for (let y = y1; y >= y0; y--) {
    for (let x = x0; x <= x1; x++) {
      const idx = y * width + x;
      const b = tiles[idx] as BlockId;
      if (b !== fluidId) continue;

      const lvl = levels[idx];
      const belowIdx = (y + 1) * width + x;
      const below = tiles[belowIdx] as BlockId;

      // 1. Check gravity downward flow first
      if (isFluidPassable(below)) {
        writes.push({ idx: belowIdx, block: fluidId, level: 1 });
      } else if (below === otherId) {
        const cooled = levels[belowIdx] === 0 && below === BlockId.LAVA ? BlockId.OBSIDIAN : BlockId.COBBLESTONE;
        writes.push({ idx: belowIdx, block: cooled, level: 0 });
        obsidianEvents.push({ x, y: y + 1 });
      } else if (below !== fluidId) {
        // 2. Resting on solid surface -> spread horizontally up to maxSpread
        if (lvl < maxSpread) {
          const nextLvl = lvl + 1;
          for (const dx of [-1, 1]) {
            const nIdx = y * width + (x + dx);
            const nb = tiles[nIdx] as BlockId;
            if (isFluidPassable(nb)) {
              writes.push({ idx: nIdx, block: fluidId, level: nextLvl });
            } else if (nb === otherId) {
              const cooled = levels[nIdx] === 0 && nb === BlockId.LAVA ? BlockId.OBSIDIAN : BlockId.COBBLESTONE;
              writes.push({ idx: nIdx, block: cooled, level: 0 });
              obsidianEvents.push({ x: x + dx, y });
            }
          }
        }
      }

      // 3. Drain flowing cells (level > 0) if they lose upstream support
      if (lvl > 0) {
        const aboveIdx = (y - 1) * width + x;
        const hasAbove = tiles[aboveIdx] === fluidId;
        const leftIdx = y * width + (x - 1);
        const rightIdx = y * width + (x + 1);
        const hasLeftParent = tiles[leftIdx] === fluidId && levels[leftIdx] < lvl;
        const hasRightParent = tiles[rightIdx] === fluidId && levels[rightIdx] < lvl;
        if (!hasAbove && !hasLeftParent && !hasRightParent) {
          writes.push({ idx, block: BlockId.AIR, level: 0 });
        }
      }
    }
  }

  let changed = false;
  for (const w of writes) {
    if (tiles[w.idx] !== w.block || levels[w.idx] !== w.level) {
      tiles[w.idx] = w.block;
      levels[w.idx] = w.level;
      changed = true;
    }
  }

  return { changed, obsidianEvents };
}

export function countItem(inventory: (ItemStack | null)[], itemId: string): number {
  let total = 0;
  for (const slot of inventory) {
    if (slot && slot.id === itemId) total += slot.count;
  }
  return total;
}

export function canAddItem(inventory: (ItemStack | null)[], itemId: string, count: number): boolean {
  const def = ITEM_DEFS[itemId];
  const maxStack = def ? def.maxStack : 64;
  let remaining = count;
  for (const slot of inventory) {
    if (!slot) {
      remaining -= maxStack;
    } else if (slot.id === itemId && slot.count < maxStack) {
      remaining -= maxStack - slot.count;
    }
    if (remaining <= 0) return true;
  }
  return false;
}

/** Mutates a shallow-cloned or live inventory array; returns leftover count that didn't fit. */
export function addItemToInventory(
  inventory: (ItemStack | null)[],
  itemId: string,
  count: number
): number {
  const def = ITEM_DEFS[itemId];
  const maxStack = def ? def.maxStack : 64;
  let remaining = count;

  // First fill existing partial stacks
  for (let i = 0; i < inventory.length && remaining > 0; i++) {
    const slot = inventory[i];
    if (slot && slot.id === itemId && slot.count < maxStack) {
      const add = Math.min(maxStack - slot.count, remaining);
      slot.count += add;
      remaining -= add;
    }
  }
  // Then fill empty slots
  for (let i = 0; i < inventory.length && remaining > 0; i++) {
    if (!inventory[i]) {
      const add = Math.min(maxStack, remaining);
      inventory[i] = { id: itemId, count: add };
      remaining -= add;
    }
  }
  return remaining;
}

export function consumeItem(
  inventory: (ItemStack | null)[],
  itemId: string,
  count: number
): boolean {
  if (countItem(inventory, itemId) < count) return false;
  let remaining = count;
  for (let i = inventory.length - 1; i >= 0 && remaining > 0; i--) {
    const slot = inventory[i];
    if (slot && slot.id === itemId) {
      const take = Math.min(slot.count, remaining);
      slot.count -= take;
      remaining -= take;
      if (slot.count <= 0) inventory[i] = null;
    }
  }
  return true;
}

export function canCraft(
  inventory: (ItemStack | null)[],
  recipe: Recipe,
  hasCraftingTable: boolean
): boolean {
  if (recipe.requiresTable && !hasCraftingTable) return false;
  for (const ing of recipe.ingredients) {
    if (countItem(inventory, ing.id) < ing.count) return false;
  }
  return true;
}

export function craftRecipe(
  inventory: (ItemStack | null)[],
  recipe: Recipe,
  hasCraftingTable: boolean
): boolean {
  if (!canCraft(inventory, recipe, hasCraftingTable)) return false;
  // Simulate consumption to verify space
  const sim = inventory.map((s) => (s ? { ...s } : null));
  for (const ing of recipe.ingredients) {
    consumeItem(sim, ing.id, ing.count);
  }
  if (!canAddItem(sim, recipe.output.id, recipe.output.count)) return false;

  for (const ing of recipe.ingredients) {
    consumeItem(inventory, ing.id, ing.count);
  }
  addItemToInventory(inventory, recipe.output.id, recipe.output.count);
  return true;
}

export function getSmeltRecipe(inputId: string): SmeltRecipe | null {
  return SMELT_RECIPES.find((r) => r.input === inputId) ?? null;
}

export function stepFurnace(furnace: FurnaceState, dt: number): boolean {
  let changed = false;
  const recipe = furnace.input ? getSmeltRecipe(furnace.input.id) : null;
  const canOutput =
    recipe &&
    (!furnace.output ||
      (furnace.output.id === recipe.output && furnace.output.count < 64));

  if (furnace.burnTime > 0) {
    furnace.burnTime = Math.max(0, furnace.burnTime - dt);
    changed = true;
  }

  // Light fuel when ready to smelt
  if (furnace.burnTime <= 0 && recipe && canOutput && furnace.fuel && furnace.fuel.count > 0) {
    const fuelDef = ITEM_DEFS[furnace.fuel.id];
    if (fuelDef?.fuelTime && fuelDef.fuelTime > 0) {
      furnace.burnTime = fuelDef.fuelTime;
      furnace.maxBurnTime = fuelDef.fuelTime;
      furnace.fuel.count -= 1;
      if (furnace.fuel.count <= 0) furnace.fuel = null;
      changed = true;
    }
  }

  if (furnace.burnTime > 0 && recipe && canOutput) {
    furnace.cookTime = recipe.time;
    furnace.cookProgress += dt;
    changed = true;
    if (furnace.cookProgress >= recipe.time) {
      furnace.cookProgress = 0;
      if (furnace.input) {
        furnace.input.count -= 1;
        if (furnace.input.count <= 0) furnace.input = null;
      }
      if (furnace.output) {
        furnace.output.count += 1;
      } else {
        furnace.output = { id: recipe.output, count: 1 };
      }
    }
  } else if (furnace.cookProgress > 0) {
    furnace.cookProgress = Math.max(0, furnace.cookProgress - dt * 1.5);
    changed = true;
  }

  return changed;
}

export const MINING_DURATION_MULT = 1.28;

export function getMiningDuration(blockId: BlockId, heldItemId: string | null): number {
  const block = BLOCK_DEFS[blockId];
  if (!block || block.hardness === Infinity) return Infinity;
  if (block.hardness <= 0) return 0.01;

  const held = heldItemId ? ITEM_DEFS[heldItemId] : null;
  const toolMatch = held && block.tool && held.toolKind === block.tool;
  const speed = toolMatch && held?.miningPower ? held.miningPower : 1.0;

  // Wrong tool penalty on stone/ores
  const heldTier = held?.tier ? TIER_ORDER[held.tier] : 0;
  const minTier = block.minTier ? TIER_ORDER[block.minTier] : 0;
  const penalty = block.minTier && (!toolMatch || heldTier < minTier) ? 2.4 : 1.0;

  return Math.max(0.11, (block.hardness * penalty * MINING_DURATION_MULT) / speed);
}

export function canHarvestDrop(blockId: BlockId, heldItemId: string | null): boolean {
  const block = BLOCK_DEFS[blockId];
  if (!block || !block.drop) return false;
  if (!block.minTier) return true;
  const held = heldItemId ? ITEM_DEFS[heldItemId] : null;
  if (!held || held.toolKind !== block.tool) return false;
  const heldTier = held.tier ? TIER_ORDER[held.tier] : 0;
  const reqTier = TIER_ORDER[block.minTier];
  return heldTier >= reqTier;
}

export function getArmorDefense(armor: Record<ArmorSlot, ItemStack | null>): number {
  let def = 0;
  for (const key of ['helmet', 'chestplate', 'leggings', 'boots'] as ArmorSlot[]) {
    const item = armor[key];
    if (item && ITEM_DEFS[item.id]?.defense) {
      def += ITEM_DEFS[item.id].defense!;
    }
  }
  return def;
}

export function computeIncomingDamage(rawDamage: number, defense: number): number {
  // Each defense point cuts ~3.5% damage, capped at 72%, always at least 1 damage for real hits
  const reduction = Math.min(0.72, defense * 0.035);
  return Math.max(1, Math.round(rawDamage * (1 - reduction)));
}

export function getWeaponDamage(heldItemId: string | null): number {
  if (!heldItemId) return 2;
  const def = ITEM_DEFS[heldItemId];
  return def?.damage ?? 2;
}

export function canExecuteTrade(
  inventory: (ItemStack | null)[],
  trade: VillagerTrade
): boolean {
  if (trade.uses >= trade.maxUses) return false;
  if (countItem(inventory, trade.give.id) < trade.give.count) return false;
  const sim = inventory.map((s) => (s ? { ...s } : null));
  consumeItem(sim, trade.give.id, trade.give.count);
  return canAddItem(sim, trade.receive.id, trade.receive.count);
}

export function executeTrade(
  inventory: (ItemStack | null)[],
  trade: VillagerTrade
): boolean {
  if (!canExecuteTrade(inventory, trade)) return false;
  consumeItem(inventory, trade.give.id, trade.give.count);
  addItemToInventory(inventory, trade.receive.id, trade.receive.count);
  trade.uses += 1;
  return true;
}

export function isBlockSolid(blockId: BlockId): boolean {
  return BLOCK_DEFS[blockId]?.solid ?? false;
}

const SFX_MATERIALS: readonly BlockSoundMaterial[] = [
  'grass',
  'dirt',
  'stone',
  'wood',
  'sand',
  'snow',
  'leaves',
  'wool',
  'metal',
  'glass',
];

const SFX_ANIMAL_KINDS = ['cow', 'pig', 'sheep', 'chicken'] as const;

export const SFX_VARIANTS: Record<string, readonly string[]> = (() => {
  const map: Record<string, readonly string[]> = {};
  for (const mat of SFX_MATERIALS) {
    map[`step:${mat}`] = [1, 2, 3, 4].map((n) => `/assets/sfx/step_${mat}_${n}.wav`);
    map[`dig:${mat}`] = [1, 2, 3].map((n) => `/assets/sfx/dig_${mat}_${n}.wav`);
    map[`break:${mat}`] = [1, 2, 3].map((n) => `/assets/sfx/break_${mat}_${n}.wav`);
  }
  for (const animal of SFX_ANIMAL_KINDS) {
    map[`mob:${animal}:ambient`] = [1, 2, 3].map((n) => `/assets/sfx/mob_${animal}_ambient_${n}.wav`);
    map[`mob:${animal}:hurt`] = [1, 2].map((n) => `/assets/sfx/mob_${animal}_hurt_${n}.wav`);
    map[`mob:${animal}:death`] = [1, 2].map((n) => `/assets/sfx/mob_${animal}_hurt_${n}.wav`);
  }
  return map;
})();

/**
 * Pure Minecraft-style SFX picker:
 * - Selects a random audio file variant while avoiding an immediate back-to-back repeat when >= 2 variants exist.
 * - Applies subtle random pitch scaling (`playbackRate` in [minPitch, maxPitch]).
 */
export function pickSfxVariantAndPitch(
  variants: readonly string[],
  lastVariantIdx: number | undefined,
  minPitch = 0.88,
  maxPitch = 1.12,
  rng: () => number = Math.random
): { url: string; variantIdx: number; pitch: number } | null {
  if (!variants || variants.length === 0) return null;
  let idx = 0;
  if (variants.length > 1) {
    const rawIdx = Math.floor(Math.max(0, Math.min(0.99999, rng())) * variants.length);
    idx = rawIdx === lastVariantIdx ? (rawIdx + 1) % variants.length : rawIdx;
  }
  const pitchRoll = Math.max(0, Math.min(1, rng()));
  const pitch = minPitch + (maxPitch - minPitch) * pitchRoll;
  return {
    url: variants[idx],
    variantIdx: idx,
    pitch: Number(pitch.toFixed(4)),
  };
}



export function collectConnectedTreeBlocks(
  startX: number,
  startY: number,
  worldWidth: number,
  worldHeight: number,
  getTile: (x: number, y: number) => { tile: BlockId; wall: WallId }
): {
  pivotX: number;
  pivotY: number;
  style: 'oak' | 'birch' | 'spruce' | 'acacia';
  blocks: { dx: number; dy: number; block: BlockId }[];
} | null {
  const start = getTile(startX, startY);
  let logStyle: 'oak' | 'birch' | 'spruce' | 'acacia' = 'oak';
  if (start.tile === BlockId.BIRCH_LOG) logStyle = 'birch';
  else if (start.tile === BlockId.SPRUCE_LOG) logStyle = 'spruce';
  else if (start.tile === BlockId.ACACIA_LOG) logStyle = 'acacia';
  else if (start.tile !== BlockId.OAK_LOG) return null;

  const visited = new Set<string>();
  const queue: { x: number; y: number }[] = [{ x: startX, y: startY }];
  visited.add(`${startX},${startY}`);

  const collectedLogs: { x: number; y: number; block: BlockId }[] = [];
  const collectedLeaves: { x: number; y: number; block: BlockId }[] = [];

  let isHouseWall = false;

  while (queue.length > 0) {
    const cur = queue.pop()!;
    const curTile = getTile(cur.x, cur.y);

    if (
      curTile.wall === WallId.PLANKS ||
      curTile.wall === WallId.BIRCH_PLANKS ||
      curTile.wall === WallId.SPRUCE_PLANKS ||
      curTile.wall === WallId.COBBLESTONE ||
      curTile.wall === WallId.STONE ||
      curTile.wall === WallId.BRICKS ||
      curTile.wall === WallId.STONE_BRICKS ||
      curTile.tile === BlockId.OAK_PLANKS ||
      curTile.tile === BlockId.DOOR_CLOSED ||
      curTile.tile === BlockId.DOOR_OPEN ||
      curTile.tile === BlockId.GLASS ||
      curTile.tile === BlockId.BED ||
      curTile.tile === BlockId.FURNACE ||
      curTile.tile === BlockId.CHEST ||
      curTile.tile === BlockId.FENCE ||
      curTile.tile === BlockId.BRICK
    ) {
      isHouseWall = true;
      break;
    }

    const isLog =
      curTile.tile === BlockId.OAK_LOG ||
      curTile.tile === BlockId.BIRCH_LOG ||
      curTile.tile === BlockId.SPRUCE_LOG ||
      curTile.tile === BlockId.ACACIA_LOG;
    const isLeaf =
      curTile.tile === BlockId.OAK_LEAVES ||
      curTile.tile === BlockId.BIRCH_LEAVES ||
      curTile.tile === BlockId.SPRUCE_LEAVES ||
      curTile.tile === BlockId.ACACIA_LEAVES;

    if (isLog) {
      collectedLogs.push({ x: cur.x, y: cur.y, block: curTile.tile });
    } else if (isLeaf) {
      collectedLeaves.push({ x: cur.x, y: cur.y, block: curTile.tile });
    }

    const neighbors = [
      { x: cur.x, y: cur.y - 1 },
      { x: cur.x, y: cur.y + 1 },
      { x: cur.x - 1, y: cur.y },
      { x: cur.x + 1, y: cur.y },
      { x: cur.x - 1, y: cur.y - 1 },
      { x: cur.x + 1, y: cur.y - 1 },
    ];

    for (const n of neighbors) {
      if (n.x < 0 || n.x >= worldWidth || n.y < 0 || n.y >= worldHeight) continue;
      const key = `${n.x},${n.y}`;
      if (visited.has(key)) continue;
      const nt = getTile(n.x, n.y);
      const isNLog =
        nt.tile === BlockId.OAK_LOG ||
        nt.tile === BlockId.BIRCH_LOG ||
        nt.tile === BlockId.SPRUCE_LOG ||
        nt.tile === BlockId.ACACIA_LOG;
      const isNLeaf =
        nt.tile === BlockId.OAK_LEAVES ||
        nt.tile === BlockId.BIRCH_LEAVES ||
        nt.tile === BlockId.SPRUCE_LEAVES ||
        nt.tile === BlockId.ACACIA_LEAVES;

      if (isNLog || isNLeaf) {
        visited.add(key);
        queue.push(n);
      }
    }
  }

  if (isHouseWall || collectedLeaves.length < 2 || collectedLogs.length < 1) {
    return null;
  }

  const pivotX = startX;
  const pivotY = startY;
  const allBlocks = [...collectedLogs, ...collectedLeaves];
  const blocks = allBlocks.map((b) => ({
    dx: b.x - pivotX,
    dy: b.y - pivotY,
    block: b.block,
  }));

  return { pivotX, pivotY, style: logStyle, blocks };
}

export function planVillagerDayActivity(input: {
  isNight: boolean;
  isRaining: boolean;
  timeOfDay: number;
  workX?: number;
  homeX?: number;
  currentX: number;
  rng: () => number;
}): { mode: 'work' | 'stroll' | 'home'; targetX: number } {
  if (input.isNight || input.isRaining) {
    return { mode: 'home', targetX: input.homeX ?? input.currentX };
  }
  const cycle = (input.timeOfDay * 10) % 2;
  if (cycle < 1.1) {
    return { mode: 'work', targetX: input.workX ?? input.currentX };
  } else {
    const base = input.workX ?? input.homeX ?? input.currentX;
    const offset = (input.rng() - 0.5) * 28;
    return { mode: 'stroll', targetX: Math.round(base + offset) };
  }
}

export const BIOME_LABELS: Record<BiomeType, string> = {
  plains: 'Đồng bằng',
  sunflower_plains: 'Đồng hoa hướng dương',
  meadow: 'Đồng cỏ hoa',
  forest: 'Rừng sồi',
  flower_forest: 'Rừng hoa',
  birch_forest: 'Rừng bạch dương',
  dark_forest: 'Rừng tối',
  cherry_grove: 'Rừng hoa anh đào',
  taiga: 'Rừng thông Taiga',
  old_growth_taiga: 'Rừng thông cổ đại',
  jungle: 'Rừng rậm nhiệt đới',
  bamboo_jungle: 'Rừng tre',
  savanna: 'Thảo nguyên Savanna',
  desert: 'Sa mạc',
  badlands: 'Đất xấu Mesa',
  swamp: 'Đầm lầy',
  mangrove_swamp: 'Đầm lầy ngập mặn',
  mushroom_fields: 'Đảo nấm',
  snowy_plains: 'Đồng tuyết',
  ice_spikes: 'Đỉnh băng nhọn',
  mountains: 'Núi cao',
  stony_shore: 'Bờ đá',
  ocean: 'Đại dương',
  warm_ocean: 'Đại dương ấm',
  nether_wastes: 'Hoang mạc Địa ngục',
  crimson_forest: 'Rừng Nấm Đỏ',
  warped_forest: 'Rừng Nấm Xanh',
  soul_sand_valley: 'Thung lũng Cát Linh hồn',
  basalt_deltas: 'Đồng bằng Đá Đen',
  magma_caverns: 'Hang Magma rực lửa',
  glowstone_groves: 'Rừng Đá phát sáng',
  quartz_spires: 'Đỉnh Thạch anh Địa ngục',
};

export const PLAYER_STAND_HEIGHT = 1.8;
export const PLAYER_CRAWL_HEIGHT = 0.85;

/** Checks whether the player has headroom to stand up from prone crawling. */
export function canStandUpFromCrawl(input: {
  x: number;
  y: number;
  w: number;
  getBlock: (tx: number, ty: number) => BlockId;
}): boolean {
  const halfW = Math.max(0.1, input.w / 2 - 0.04);
  const minX = Math.floor(input.x - halfW);
  const maxX = Math.floor(input.x + halfW);
  const standTopY = Math.floor(input.y - PLAYER_STAND_HEIGHT + 0.02);
  const crawlTopY = Math.floor(input.y - PLAYER_CRAWL_HEIGHT - 0.02);
  for (let ty = standTopY; ty <= crawlTopY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      if (isBlockSolid(input.getBlock(tx, ty))) return false;
    }
  }
  return true;
}

/** Dedicated weather occlusion check strictly separate from isBlockSolid. */
export function doesBlockWeather(blockId: BlockId): boolean {
  return Boolean(BLOCK_DEFS[blockId]?.blocksWeather);
}

/** Wind velocity vector in world tiles/sec for each weather state. */
export function getWeatherWindVector(
  weather: RegionalWeatherKind,
  elapsed: number
): { vx: number; vy: number } {
  if (weather === 'thunder') {
    const gust = Math.sin(elapsed * 0.9) * 2.2 + Math.sin(elapsed * 2.1) * 0.8;
    return { vx: -7.5 + gust, vy: 21.0 };
  }
  if (weather === 'monsoon') {
    const gust = Math.sin(elapsed * 0.75) * 1.6;
    return { vx: -5.4 + gust, vy: 19.5 };
  }
  if (weather === 'rain' || weather === 'rainbow_shower') {
    const gust = Math.sin(elapsed * 0.55) * 1.1;
    return { vx: (weather === 'rainbow_shower' ? -2.6 : -3.6) + gust, vy: weather === 'rainbow_shower' ? 14.5 : 16.5 };
  }
  if (weather === 'sandstorm') {
    const gust = Math.sin(elapsed * 1.7) * 2.6;
    return { vx: -11.5 + gust, vy: 3.4 };
  }
  if (weather === 'blizzard') {
    const gust = Math.sin(elapsed * 1.35) * 2.4;
    return { vx: -8.4 + gust, vy: 7.8 };
  }
  if (weather === 'snow') {
    const drift = Math.sin(elapsed * 0.45) * 0.9;
    return { vx: -1.4 + drift, vy: 2.8 };
  }
  if (weather === 'blossom_breeze') {
    const drift = Math.sin(elapsed * 0.85) * 1.1;
    return { vx: -2.4 + drift, vy: 1.9 };
  }
  if (weather === 'swamp_mist') {
    const drift = Math.sin(elapsed * 0.5) * 0.6;
    return { vx: -1.1 + drift, vy: 0.9 };
  }
  if (weather === 'meteor_shower') {
    return { vx: -9.5, vy: 11.2 };
  }
  if (weather === 'petal_storm') {
    const swirl = Math.sin(elapsed * 1.1) * 1.8;
    return { vx: -3.2 + swirl, vy: 2.1 };
  }
  if (weather === 'golden_mist') {
    const float = Math.sin(elapsed * 0.65) * 0.7;
    return { vx: -0.9 + float, vy: 0.65 };
  }
  if (weather === 'diamond_frost') {
    const shimmer = Math.sin(elapsed * 0.9) * 0.85;
    return { vx: -1.5 + shimmer, vy: 1.7 };
  }
  return { vx: 0, vy: 0 };
}

/**
 * Traces rays upward from a point along the reverse wind vector (-windVx / windVy)
 * with small clamped steps so strong diagonal wind never skips thin roofs or corners.
 */
export function isPointExposedToWeather(input: {
  x: number;
  y: number;
  windVx: number;
  windVy: number;
  maxDist?: number;
  stepSize?: number;
  getBlock: (tx: number, ty: number) => BlockId;
}): { exposed: boolean; hitTile: { x: number; y: number } | null } {
  const maxDist = input.maxDist ?? 42;
  const step = Math.max(0.15, Math.min(0.45, input.stepSize ?? 0.35));
  const vySafe = Math.max(0.5, input.windVy);
  // Reverse wind slope: move UP (-1 in y) and opposite wind horizontally (-windVx / windVy)
  const rawDx = -input.windVx / vySafe;
  const clampedDx = Math.max(-2.4, Math.min(2.4, rawDx));
  const len = Math.hypot(clampedDx, -1);
  const ux = clampedDx / len;
  const uy = -1 / len;

  for (let d = step; d <= maxDist; d += step) {
    const px = input.x + ux * d;
    const py = input.y + uy * d;
    if (py < 0) break;
    const tx = Math.floor(px);
    const ty = Math.floor(py);
    const blk = input.getBlock(tx, ty);
    if (doesBlockWeather(blk)) {
      return { exposed: false, hitTile: { x: tx, y: ty } };
    }
  }
  return { exposed: true, hitTile: null };
}

/**
 * Checks whether a character (player/mob) is sheltered from precipitation using
 * multi-point reverse-wind raycasts across head/shoulders.
 */
export function checkWeatherShelter(input: {
  x: number;
  y: number;
  h: number;
  windVx: number;
  windVy: number;
  maxDist?: number;
  getBlock: (tx: number, ty: number) => BlockId;
}): { sheltered: boolean; hitTile: { x: number; y: number } | null } {
  const probeY = input.y - Math.max(0.4, input.h * 0.65);
  const offsets = [0, -0.26, 0.26];
  let hitCount = 0;
  let primaryHit: { x: number; y: number } | null = null;
  for (const ox of offsets) {
    const res = isPointExposedToWeather({
      x: input.x + ox,
      y: probeY,
      windVx: input.windVx,
      windVy: input.windVy,
      maxDist: input.maxDist,
      getBlock: input.getBlock,
    });
    if (!res.exposed) {
      hitCount += 1;
      if (!primaryHit && res.hitTile) primaryHit = res.hitTile;
    }
  }
  // Consider sheltered if center & at least one side (or >=2 probes) are covered
  return {
    sheltered: hitCount >= 2,
    hitTile: primaryHit,
  };
}

/**
 * Advances a rain/snow drop with clamped dt and sub-stepped raycasting so
 * high diagonal wind never tunnels through thin roofs or corner tiles.
 */
export function stepWeatherDropSubsteps(input: {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dt: number;
  maxSubstepDist?: number;
  getBlock: (tx: number, ty: number) => BlockId;
}): {
  x: number;
  y: number;
  hit: boolean;
  hitX: number;
  hitY: number;
  hitBlock: BlockId;
  prevX: number;
  prevY: number;
} {
  const clampedDt = Math.max(0, Math.min(0.05, input.dt));
  const moveX = input.vx * clampedDt;
  const moveY = input.vy * clampedDt;
  const dist = Math.hypot(moveX, moveY);
  const maxStep = Math.max(0.15, Math.min(0.4, input.maxSubstepDist ?? 0.3));
  const steps = Math.max(1, Math.ceil(dist / maxStep));
  const stepX = moveX / steps;
  const stepY = moveY / steps;

  let cx = input.x;
  let cy = input.y;
  let px = input.x;
  let py = input.y;

  for (let i = 0; i < steps; i++) {
    px = cx;
    py = cy;
    cx += stepX;
    cy += stepY;
    const tx = Math.floor(cx);
    const ty = Math.floor(cy);
    const blk = input.getBlock(tx, ty);
    if (doesBlockWeather(blk) || blk === BlockId.WATER) {
      return {
        x: cx,
        y: cy,
        hit: true,
        hitX: px,
        hitY: Math.min(cy, ty + 0.04),
        hitBlock: blk,
        prevX: px,
        prevY: py,
      };
    }
  }

  return {
    x: cx,
    y: cy,
    hit: false,
    hitX: cx,
    hitY: cy,
    hitBlock: BlockId.AIR,
    prevX: px,
    prevY: py,
  };
}

export const TOUCH_BUTTON_IDS: readonly TouchButtonId[] = [
  'left',
  'right',
  'crawl',
  'attack',
  'inventory',
  'jump',
];

export function clampTouchButtonPos(pos: TouchButtonPos): TouchButtonPos {
  return {
    x: Math.round(Math.max(6, Math.min(94, Number.isFinite(pos.x) ? pos.x : 50)) * 10) / 10,
    y: Math.round(Math.max(18, Math.min(93, Number.isFinite(pos.y) ? pos.y : 85)) * 10) / 10,
  };
}

export function getDefaultTouchButtonPositions(
  actionSide: HudSide = 'right',
  buttonBottomOffset = 0
): Record<TouchButtonId, TouchButtonPos> {
  const lift = Math.max(0, Math.min(8, buttonBottomOffset / 10));
  const rowY = Number((87 - lift).toFixed(1));
  if (actionSide === 'left') {
    return {
      jump: { x: 10, y: rowY },
      inventory: { x: 21, y: rowY },
      attack: { x: 32, y: rowY },
      crawl: { x: 43, y: rowY },
      left: { x: 78, y: rowY },
      right: { x: 90, y: rowY },
    };
  }
  return {
    left: { x: 10, y: rowY },
    right: { x: 22, y: rowY },
    crawl: { x: 57, y: rowY },
    attack: { x: 68, y: rowY },
    inventory: { x: 79, y: rowY },
    jump: { x: 90, y: rowY },
  };
}

export function hasCustomButtonPositions(settings: ControlSettings): boolean {
  const pos = settings.buttonPositions;
  if (!pos) return false;
  return TOUCH_BUTTON_IDS.some((id) => pos[id] !== undefined);
}

export function getEffectiveTouchButtonPositions(
  settings: ControlSettings
): Record<TouchButtonId, TouchButtonPos> {
  const base = getDefaultTouchButtonPositions(settings.actionSide, settings.buttonBottomOffset);
  const custom = settings.buttonPositions ?? {};
  return {
    left: custom.left ? clampTouchButtonPos(custom.left) : base.left,
    right: custom.right ? clampTouchButtonPos(custom.right) : base.right,
    crawl: custom.crawl ? clampTouchButtonPos(custom.crawl) : base.crawl,
    attack: custom.attack ? clampTouchButtonPos(custom.attack) : base.attack,
    inventory: custom.inventory ? clampTouchButtonPos(custom.inventory) : base.inventory,
    jump: custom.jump ? clampTouchButtonPos(custom.jump) : base.jump,
  };
}

const HOSTILE_MONSTER_KINDS = new Set<MobKind>([
  'zombie',
  'skeleton',
  'creeper',
  'spider',
  'enderman',
  'pillager',
  'vindicator',
  'evoker',
  'piglin',
  'wither_skeleton',
  'blaze',
  'ghast',
  'strider',
  'magma_cube',
  'hoglin',
  'zombified_piglin',
]);

/** Animals, villagers, and Iron Golems possess smart awareness; hostile monsters remain simple-minded. */
export function isSmartFriendlyMob(kind: MobKind): boolean {
  return !HOSTILE_MONSTER_KINDS.has(kind);
}

export function isSimpleMonster(kind: MobKind): boolean {
  return HOSTILE_MONSTER_KINDS.has(kind);
}

export interface SmartMobNavResult {
  avoidHazard: boolean;
  shouldJumpGap: boolean;
  steerDir: -1 | 1 | null;
  reason: 'hazard' | 'cliff' | 'threat' | 'shelter' | 'forage' | 'gap' | 'none';
}

function isDangerousTile(b: BlockId): boolean {
  return b === BlockId.LAVA || b === BlockId.CACTUS || b === BlockId.TNT;
}

/**
 * Intelligent spatial navigation for animals, villagers, and iron golems:
 * - Avoids stepping into lava, cacti, or deep cliffs (>= 4-tile drop) 1-2 blocks ahead.
 * - Jumps safely across 1-tile gaps when solid landing exists beyond.
 * - Flees away from nearby hostile monsters (for passive animals & villagers).
 * - Seeks overhead roof/tree shelter when raining/thundering.
 * - Bees & grazing animals gravitate gently toward flowers/tall grass.
 * Hostile monsters NEVER call this and remain predictably simple.
 */
export function assessSmartMobNavigation(input: {
  kind: MobKind;
  x: number;
  y: number;
  vx: number;
  onGround: boolean;
  inWater: boolean;
  angry?: boolean;
  tamed?: boolean;
  sleeping?: boolean;
  weather: WeatherType;
  nearbyThreatX?: number | null;
  nearbyForageX?: number | null;
  nearbyShelterX?: number | null;
  isSheltered?: boolean;
  getBlock: (tx: number, ty: number) => BlockId;
}): SmartMobNavResult {
  if (!isSmartFriendlyMob(input.kind) || input.sleeping || input.inWater) {
    return { avoidHazard: false, shouldJumpGap: false, steerDir: null, reason: 'none' };
  }

  // 1. Evasion from nearby hostile monsters for non-combatant passive animals & villagers
  if (
    input.nearbyThreatX !== undefined &&
    input.nearbyThreatX !== null &&
    !input.angry &&
    input.kind !== 'iron_golem' &&
    !input.tamed
  ) {
    const fleeDir: -1 | 1 = input.x >= input.nearbyThreatX ? 1 : -1;
    // Only flee if the escape direction itself isn't immediately into lava/cliff
    const escapeTx = Math.floor(input.x + fleeDir * 1.15);
    const footTy = Math.floor(input.y);
    if (!isDangerousTile(input.getBlock(escapeTx, footTy - 1)) && !isDangerousTile(input.getBlock(escapeTx, footTy))) {
      return { avoidHazard: false, shouldJumpGap: false, steerDir: fleeDir, reason: 'threat' };
    }
  }

  // 2. Forward hazard / deep-cliff lookahead (1-2 tiles ahead in movement direction)
  const moveDir: -1 | 1 | 0 = Math.abs(input.vx) > 0.15 ? (input.vx >= 0 ? 1 : -1) : 0;
  if (moveDir !== 0 && input.onGround) {
    const footY = Math.floor(input.y);
    const aheadX1 = Math.floor(input.x + moveDir * 0.95);
    const aheadX2 = Math.floor(input.x + moveDir * 1.85);

    // Check lava / cactus directly ahead at shin, body, or floor level
    for (let dy = -1; dy <= 1; dy++) {
      if (isDangerousTile(input.getBlock(aheadX1, footY + dy)) || isDangerousTile(input.getBlock(aheadX2, footY + dy))) {
        return {
          avoidHazard: true,
          shouldJumpGap: false,
          steerDir: moveDir === 1 ? -1 : 1,
          reason: 'hazard',
        };
      }
    }

    // Check deep cliff drop (>= 4 blocks of empty air below aheadX1)
    const floorAhead1 = input.getBlock(aheadX1, footY);
    if (!isBlockSolid(floorAhead1) && floorAhead1 !== BlockId.WATER) {
      let dropDepth = 0;
      for (let d = 1; d <= 5; d++) {
        const below = input.getBlock(aheadX1, footY + d);
        if (isBlockSolid(below) || below === BlockId.WATER) break;
        dropDepth++;
      }
      if (dropDepth >= 3) {
        // Check if it's a clean 1-tile gap with safe solid ground on the far side (aheadX2)
        const landingSolid =
          isBlockSolid(input.getBlock(aheadX2, footY)) ||
          isBlockSolid(input.getBlock(aheadX2, footY - 1)) ||
          isBlockSolid(input.getBlock(aheadX2, footY + 1));
        const headClear = !isBlockSolid(input.getBlock(Math.floor(input.x), footY - 2));
        if (landingSolid && headClear && !isDangerousTile(input.getBlock(aheadX2, footY - 1))) {
          return { avoidHazard: false, shouldJumpGap: true, steerDir: null, reason: 'gap' };
        }
        return {
          avoidHazard: true,
          shouldJumpGap: false,
          steerDir: moveDir === 1 ? -1 : 1,
          reason: 'cliff',
        };
      }
    }
  }

  // 3. Rain/thunder shelter seeking for wild animals & villagers when exposed outside
  if (
    (input.weather === 'rain' || input.weather === 'thunder') &&
    !input.isSheltered &&
    !input.angry &&
    !input.tamed &&
    input.nearbyShelterX !== undefined &&
    input.nearbyShelterX !== null
  ) {
    const dx = input.nearbyShelterX - input.x;
    if (Math.abs(dx) > 0.8) {
      return {
        avoidHazard: false,
        shouldJumpGap: false,
        steerDir: dx >= 0 ? 1 : -1,
        reason: 'shelter',
      };
    }
  }

  // 4. Gentle foraging attraction toward nearby flowers/crops when idle/wandering
  if (
    !input.angry &&
    !input.tamed &&
    input.nearbyForageX !== undefined &&
    input.nearbyForageX !== null
  ) {
    const dx = input.nearbyForageX - input.x;
    if (Math.abs(dx) > 1.2 && Math.abs(dx) < 10) {
      return {
        avoidHazard: false,
        shouldJumpGap: false,
        steerDir: dx >= 0 ? 1 : -1,
        reason: 'forage',
      };
    }
  }

  return { avoidHazard: false, shouldJumpGap: false, steerDir: null, reason: 'none' };
}

function isPortalFrameBlock(b: BlockId): boolean {
  return b === BlockId.OBSIDIAN || b === BlockId.CRYING_OBSIDIAN;
}

function isPortalInteriorEmpty(b: BlockId): boolean {
  return b === BlockId.AIR || b === BlockId.TALL_GRASS || b === BlockId.FLOWER_RED || b === BlockId.FLOWER_YELLOW;
}

/**
 * Pure Nether Portal ignition helper for Flint & Steel.
 * Accepts clicking either an empty interior tile inside an Obsidian/Crying Obsidian frame
 * OR clicking directly on an Obsidian frame block.
 * Requires an enclosed air interior >= 2 tiles wide and >= 3 tiles tall bounded completely by Obsidian/Crying Obsidian.
 */
export function tryIgniteNetherPortal(
  tx: number,
  ty: number,
  width: number,
  height: number,
  getBlock: (x: number, y: number) => BlockId,
  setBlock: (x: number, y: number, b: BlockId) => void
): { ignited: boolean; portalTiles: Array<{ x: number; y: number }> } {
  const inWorld = (x: number, y: number) => x >= 0 && x < width && y >= 0 && y < height;
  if (!inWorld(tx, ty)) return { ignited: false, portalTiles: [] };

  const candidates: Array<{ x: number; y: number }> = [];
  const clicked = getBlock(tx, ty);
  if (isPortalInteriorEmpty(clicked)) {
    candidates.push({ x: tx, y: ty });
  } else if (isPortalFrameBlock(clicked)) {
    const dirs = [
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
    ];
    for (const d of dirs) {
      const nx = tx + d.dx;
      const ny = ty + d.dy;
      if (inWorld(nx, ny) && isPortalInteriorEmpty(getBlock(nx, ny))) {
        candidates.push({ x: nx, y: ny });
      }
    }
  }

  for (const seed of candidates) {
    const visited = new Set<string>();
    const queue: Array<{ x: number; y: number }> = [seed];
    const interior: Array<{ x: number; y: number }> = [];
    visited.add(`${seed.x},${seed.y}`);
    let enclosed = true;
    let minX = seed.x;
    let maxX = seed.x;
    let minY = seed.y;
    let maxY = seed.y;

    while (queue.length > 0 && enclosed) {
      const cur = queue.shift()!;
      interior.push(cur);
      if (interior.length > 72) {
        enclosed = false;
        break;
      }
      if (cur.x < minX) minX = cur.x;
      if (cur.x > maxX) maxX = cur.x;
      if (cur.y < minY) minY = cur.y;
      if (cur.y > maxY) maxY = cur.y;

      const neighbors = [
        { x: cur.x + 1, y: cur.y },
        { x: cur.x - 1, y: cur.y },
        { x: cur.x, y: cur.y + 1 },
        { x: cur.x, y: cur.y - 1 },
      ];
      for (const nb of neighbors) {
        if (!inWorld(nb.x, nb.y)) {
          enclosed = false;
          break;
        }
        const b = getBlock(nb.x, nb.y);
        if (isPortalFrameBlock(b)) continue;
        if (isPortalInteriorEmpty(b) || b === BlockId.NETHER_PORTAL) {
          const k = `${nb.x},${nb.y}`;
          if (!visited.has(k)) {
            visited.add(k);
            queue.push(nb);
          }
        } else {
          enclosed = false;
          break;
        }
      }
    }

    const spanW = maxX - minX + 1;
    const spanH = maxY - minY + 1;
    if (enclosed && spanW >= 2 && spanH >= 3 && interior.length >= 6) {
      const portalTiles: Array<{ x: number; y: number }> = [];
      for (const cell of interior) {
        if (getBlock(cell.x, cell.y) !== BlockId.NETHER_PORTAL) {
          setBlock(cell.x, cell.y, BlockId.NETHER_PORTAL);
          portalTiles.push(cell);
        }
      }
      if (portalTiles.length > 0) {
        return { ignited: true, portalTiles };
      }
    }
  }

  return { ignited: false, portalTiles: [] };
}

/**
 * Finds the nearest valid sleeping bed to respawn at.
 * Prefers the player's saved spawn bed if it still exists as BlockId.BED;
 * otherwise scans the Overworld for the closest BlockId.BED to the player's position.
 */
export function findNearestBedRespawn(
  playerX: number,
  playerY: number,
  preferredX: number,
  preferredY: number,
  width: number,
  height: number,
  getBlock: (x: number, y: number) => BlockId
): { x: number; y: number; foundBed: boolean } {
  const prefTx = Math.floor(preferredX);
  const prefTy = Math.floor(preferredY);
  const checkBedAt = (tx: number, ty: number): { x: number; y: number } | null => {
    if (tx < 1 || tx >= width - 1 || ty < 2 || ty >= height - 1) return null;
    if (getBlock(tx, ty) !== BlockId.BED) return null;
    const head1 = getBlock(tx, ty - 1);
    const head2 = getBlock(tx, ty - 2);
    if (!isBlockSolid(head1) && !isBlockSolid(head2)) {
      return { x: tx + 0.5, y: ty + 0.99 };
    }
    return null;
  };

  // First check saved bed near (prefTx, prefTy)
  for (let dy = -2; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const spot = checkBedAt(prefTx + dx, prefTy + dy);
      if (spot) return { ...spot, foundBed: true };
    }
  }

  // Scan the world for the nearest existing bed to (playerX, playerY)
  let bestSpot: { x: number; y: number } | null = null;
  let bestDistSq = Infinity;
  for (let y = 2; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (getBlock(x, y) !== BlockId.BED) continue;
      const spot = checkBedAt(x, y);
      if (!spot) continue;
      const dSq = (spot.x - playerX) * (spot.x - playerX) + (spot.y - playerY) * (spot.y - playerY);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestSpot = spot;
      }
    }
  }

  if (bestSpot) {
    return { ...bestSpot, foundBed: true };
  }

  return { x: preferredX, y: preferredY, foundBed: false };
}

export const VILLAGE_FARM_EXTRA_WIDTH = 6;
export const BREED_LOVE_DURATION_SEC = 25;
export const BREED_COOLDOWN_SEC = 45;

/** Checks if an adult animal can enter love mode (only wolf/cat require taming; all other animals breed directly when fed!). */
export function canEnterLoveMode(mob: {
  kind: MobKind;
  tamed?: boolean;
  isBaby?: boolean;
  loveTimer?: number;
  breedCooldown?: number;
  deadTimer: number;
  hp: number;
}): boolean {
  if (!isTameableAnimal(mob.kind) || mob.isBaby) return false;
  if (canSpeciesBeTamed(mob.kind) && !mob.tamed) return false;
  if (mob.deadTimer > 0 || mob.hp <= 0) return false;
  if ((mob.loveTimer ?? 0) > 0) return false;
  if ((mob.breedCooldown ?? 0) > 0) return false;
  return true;
}

/** Finds a nearby matching-species adult partner in love mode ready to breed. */
export function findBreedingPartner<
  T extends {
    id: number;
    kind: MobKind;
    x: number;
    y: number;
    tamed?: boolean;
    isBaby?: boolean;
    loveTimer?: number;
    deadTimer: number;
    hp: number;
  }
>(mob: T, mobs: T[], range = 8): T | null {
  const needsTamed = canSpeciesBeTamed(mob.kind);
  if ((needsTamed && !mob.tamed) || mob.isBaby || (mob.loveTimer ?? 0) <= 0 || mob.deadTimer > 0 || mob.hp <= 0) {
    return null;
  }
  let best: T | null = null;
  let bestDist = Infinity;
  for (const other of mobs) {
    if (other.id === mob.id || other.kind !== mob.kind) continue;
    if ((needsTamed && !other.tamed) || other.isBaby || (other.loveTimer ?? 0) <= 0) continue;
    if (other.deadTimer > 0 || other.hp <= 0) continue;
    const d = Math.hypot(other.x - mob.x, other.y - mob.y);
    if (d <= range && d < bestDist) {
      bestDist = d;
      best = other;
    }
  }
  return best;
}

/** Spawns a cute baby mob between two bred parent animals (tamed only for wolf & cat). */
export function createBabyMobFromParents(a: MobEntity, b: MobEntity, newId: number): MobEntity {
  const spawnX = (a.x + b.x) * 0.5;
  const spawnY = Math.min(a.y, b.y);
  const adultW = a.adultW ?? a.w;
  const adultH = a.adultH ?? a.h;
  const adultMaxHp = a.adultMaxHp ?? a.maxHp;
  const babyMaxHp = Math.max(4, Math.round(adultMaxHp * 0.6));
  const babyTamed = canSpeciesBeTamed(a.kind) ? Boolean(a.tamed && b.tamed) : false;
  return {
    ...a,
    id: newId,
    x: spawnX,
    y: spawnY,
    vx: 0,
    vy: -1.5,
    w: Number((adultW * 0.56).toFixed(2)),
    h: Number((adultH * 0.56).toFixed(2)),
    hp: babyMaxHp,
    maxHp: babyMaxHp,
    adultW,
    adultH,
    adultMaxHp,
    tamed: babyTamed,
    sitting: false,
    isBaby: true,
    growthDays: 0,
    growthProgress: 0,
    fedOnDay: -1,
    loveTimer: 0,
    breedCooldown: BREED_COOLDOWN_SEC,
    angry: false,
    targetMobId: null,
    retaliateTimer: 0,
    attackCooldown: 0,
    deadTimer: 0,
    hitFlash: 0,
    stunTimer: 0,
    aiTimer: 1.5,
    walkCycle: 0,
    squashX: 1.15,
    squashY: 0.85,
  };
}

/** Finds the nearest TALL_GRASS tile around a village point so villagers can keep the village tidy. */
export function findNearbyGrassToClear(
  cx: number,
  cy: number,
  width: number,
  height: number,
  getBlock: (x: number, y: number) => BlockId,
  radius = 14
): { x: number; y: number } | null {
  const minX = Math.max(1, Math.floor(cx - radius));
  const maxX = Math.min(width - 2, Math.floor(cx + radius));
  const minY = Math.max(1, Math.floor(cy - 6));
  const maxY = Math.min(height - 2, Math.floor(cy + 4));
  let best: { x: number; y: number } | null = null;
  let bestDistSq = Infinity;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (getBlock(x, y) !== BlockId.TALL_GRASS) continue;
      const dSq = (x + 0.5 - cx) ** 2 + (y + 1 - cy) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = { x, y };
      }
    }
  }
  return best;
}

/** Finds a damaged or missing block/wall in the village architectural plan for villagers to repair. */
export function findDamagedVillageTile(
  plan: VillagePlanTile[],
  mobX: number,
  mobY: number,
  getBlock: (x: number, y: number) => BlockId,
  getWall: (x: number, y: number) => WallId,
  radius = 28
): VillagePlanTile | null {
  let best: VillagePlanTile | null = null;
  let bestDistSq = Infinity;
  for (const entry of plan) {
    const curTile = getBlock(entry.x, entry.y);
    const curWall = getWall(entry.x, entry.y);
    const doorStillValid =
      (entry.tile === BlockId.DOOR_CLOSED || entry.tile === BlockId.DOOR_OPEN) &&
      (curTile === BlockId.DOOR_CLOSED || curTile === BlockId.DOOR_OPEN);
    const tileDamaged = entry.tile !== BlockId.AIR && !doorStillValid && curTile !== entry.tile;
    const wallDamaged = entry.wall !== WallId.NONE && curWall !== entry.wall;
    if (!tileDamaged && !wallDamaged) continue;

    const dSq = (entry.x + 0.5 - mobX) ** 2 + (entry.y + 0.5 - mobY) ** 2;
    if (dSq <= radius * radius && dSq < bestDistSq) {
      bestDistSq = dSq;
      best = entry;
    }
  }
  return best;
}

export function isMinerMineableBlock(block: BlockId): boolean {
  return (
    block === BlockId.STONE ||
    block === BlockId.COBBLESTONE ||
    block === BlockId.COAL_ORE ||
    block === BlockId.COPPER_ORE ||
    block === BlockId.IRON_ORE ||
    block === BlockId.GOLD_ORE ||
    block === BlockId.DIAMOND_ORE
  );
}

export function collectMinerOre(bag: Record<string, number>, minedBlock: BlockId): Record<string, number> {
  const next = { ...bag };
  if (minedBlock === BlockId.COAL_ORE) next.coal = (next.coal ?? 0) + 1;
  else if (minedBlock === BlockId.COPPER_ORE) next.raw_copper = (next.raw_copper ?? 0) + 1;
  else if (minedBlock === BlockId.IRON_ORE) next.raw_iron = (next.raw_iron ?? 0) + 1;
  else if (minedBlock === BlockId.GOLD_ORE) next.raw_gold = (next.raw_gold ?? 0) + 1;
  else if (minedBlock === BlockId.DIAMOND_ORE) next.diamond = (next.diamond ?? 0) + 1;
  else if (minedBlock === BlockId.STONE || minedBlock === BlockId.COBBLESTONE) {
    next.cobblestone = (next.cobblestone ?? 0) + 1;
  }
  return next;
}

export const MINER_CRAFTABLE_OFFERS: Array<{
  tradeId: string;
  requires: Record<string, number>;
  receive: { id: string; count: number };
  priceEmerald: number;
  maxUses: number;
}> = [
  { tradeId: 'mn_craft_diamond_pick', requires: { diamond: 2 }, receive: { id: 'diamond_pickaxe', count: 1 }, priceEmerald: 7, maxUses: 3 },
  { tradeId: 'mn_craft_iron_helmet', requires: { raw_iron: 3 }, receive: { id: 'iron_helmet', count: 1 }, priceEmerald: 4, maxUses: 5 },
  { tradeId: 'mn_craft_iron_sword', requires: { raw_iron: 2, coal: 1 }, receive: { id: 'iron_sword', count: 1 }, priceEmerald: 3, maxUses: 6 },
  { tradeId: 'mn_craft_lantern', requires: { raw_iron: 1, coal: 1 }, receive: { id: 'lantern', count: 4 }, priceEmerald: 2, maxUses: 10 },
  { tradeId: 'mn_craft_torch', requires: { coal: 2 }, receive: { id: 'torch', count: 16 }, priceEmerald: 1, maxUses: 12 },
  { tradeId: 'mn_craft_stone_pick', requires: { cobblestone: 3 }, receive: { id: 'stone_pickaxe', count: 1 }, priceEmerald: 1, maxUses: 8 },
];

/** Converts a miner villager's gathered ores into crafted trade goods / restocks sold-out items. */
export function stepMinerVillagerCraft(
  bag: Record<string, number>,
  trades: VillagerTrade[]
): { bag: Record<string, number>; craftedItemId: string | null; trades: VillagerTrade[] } {
  const nextBag = { ...bag };
  const nextTrades = trades.map((t) => ({ ...t }));
  for (const spec of MINER_CRAFTABLE_OFFERS) {
    const canCraft = Object.entries(spec.requires).every(([k, need]) => (nextBag[k] ?? 0) >= need);
    if (!canCraft) continue;
    for (const [k, need] of Object.entries(spec.requires)) {
      nextBag[k] = (nextBag[k] ?? 0) - need;
    }
    const existing = nextTrades.find((t) => t.id === spec.tradeId || t.receive.id === spec.receive.id);
    if (existing) {
      existing.uses = 0;
      existing.maxUses = Math.max(existing.maxUses, spec.maxUses);
    } else {
      nextTrades.push({
        id: spec.tradeId,
        give: { id: 'emerald', count: spec.priceEmerald },
        receive: { ...spec.receive },
        uses: 0,
        maxUses: spec.maxUses,
      });
    }
    return { bag: nextBag, craftedItemId: spec.receive.id, trades: nextTrades };
  }
  return { bag: nextBag, craftedItemId: null, trades: nextTrades };
}

export const FURNITURE_STATE_CYCLE: Partial<Record<BlockId, number>> = {
  [BlockId.LANTERN]: 2,     // 0: on, 1: off
  [BlockId.FIREPLACE]: 2,   // 0: lit, 1: unlit
  [BlockId.FLOWER_POT]: 8,  // 0: rose, 1: sunflower, 2: orchid, 3: tulip, 4: sakura, 5: daisy, 6: golden lotus, 7: lavender
  [BlockId.BONSAI_POT]: 3,  // 0: jade pine, 1: cherry sakura, 2: autumn maple
  [BlockId.SUCCULENT_POT]: 3, // 0: mint rosette, 1: pink echeveria, 2: trio mix
  [BlockId.TULIP_POT]: 3,   // 0: pink, 1: sunny yellow, 2: coral rainbow
  [BlockId.ROSE_BUSH_POT]: 3, // 0: crimson, 1: blush pink, 2: ivory cream
  [BlockId.PAINTING]: 8,    // 0..7 scenic landscapes (meadow, sunset, sakura, firefly forest, sunflower, waterfall, autumn, aurora)
  [BlockId.TABLE]: 4,       // 0: clean cloth, 1: tea cup, 2: candle, 3: fruit bowl
  [BlockId.SOFA]: 4,        // 0: cream, 1: crimson, 2: sky blue, 3: emerald
  [BlockId.TELEVISION]: 4,  // 0: off, 1: nature, 2: cartoon, 3: starry night
  [BlockId.FRIDGE]: 2,      // 0: closed, 1: open with food light
  [BlockId.FLOOR_LAMP]: 2,  // 0: warm on, 1: off
  [BlockId.STOVE]: 2,       // 0: cooking fire on, 1: off
  [BlockId.WALL_CLOCK]: 3,  // 0: oak classic, 1: gold chime, 2: sky pastel
  [BlockId.SINK]: 2,        // 0: faucet off, 1: water running
  [BlockId.BATHTUB]: 3,     // 0: empty, 1: warm water, 2: bubble bath
  [BlockId.SHOWER]: 2,      // 0: off, 1: rainfall spray running
  [BlockId.TOILET]: 2,      // 0: lid closed, 1: lid open / flush
  [BlockId.BATH_MIRROR]: 3, // 0: clear, 1: warm LED glow, 2: steamy heart
  [BlockId.TOWEL_RACK]: 4,  // 0: white, 1: pink, 2: sky blue, 3: butter cream
  [BlockId.LAUNDRY_BASKET]: 2, // 0: neat empty, 1: full fluffy towels
  [BlockId.ELECTRIC_KETTLE]: 4, // 0: empty, 1: raw water, 2: boiling, 3: boiled ready
  [BlockId.WATER_CUP]: 2, // 0: empty glass, 1: boiled water ready to drink
  [BlockId.CHRISTMAS_TREE]: 2, // 0: twinkling lights on, 1: cozy warm gold glow
  [BlockId.GIFT_BOX]: 4, // 0: red/gold, 1: green/red, 2: sky/silver, 3: pink/cream
  [BlockId.CHESS_TABLE]: 4, // 0: opening, 1: midgame, 2: check, 3: checkmate
};

export function resolveNextFurnitureState(blockId: BlockId, currentState = 0): number {
  const count = FURNITURE_STATE_CYCLE[blockId] ?? 2;
  return (Math.max(0, Math.floor(currentState)) + 1) % count;
}







export function isDoorBlock(block: BlockId): boolean {
  return block === BlockId.DOOR_CLOSED || block === BlockId.DOOR_OPEN;
}

/** Only tamed dogs (wolves) actively help the player fight monsters. */
export function shouldTamedMobDefendPlayer(kind: MobKind): boolean {
  return kind === 'wolf';
}

/** When sitting or lying down, tapping any living mob/animal lets the player pet it ("vút ve / xoa đầu"). */
export function shouldPetMobOnTap(
  isCrawling: boolean | undefined,
  kind: MobKind,
  isSitting = false
): boolean {
  if (!isCrawling && !isSitting) return false;
  return Boolean(kind);
}

/** Computes subtle distance-attenuated footstep/dig volume for nearby mobs and animals. */
export function computeMobFootstepVolume(dist: number, maxDist = 18): number {
  if (!Number.isFinite(dist) || dist < 0 || dist >= maxDist) return 0;
  const ratio = 1 - dist / maxDist;
  return Number((ratio * ratio * 0.55).toFixed(3));
}

export const CAMPFIRE_COOK_TIME_SEC = 5.0;

/** Advances campfire cooking progress for raw fish and raw meats into cooked food. */
export function stepCampfireState(
  state: {
    key: string;
    cooking: boolean;
    progress: number;
    cookTime: number;
    ready: boolean;
    itemId: string;
  },
  dt: number
): {
  key: string;
  cooking: boolean;
  progress: number;
  cookTime: number;
  ready: boolean;
  itemId: string;
} {
  if (!state.cooking || state.ready) return state;
  const nextProgress = Math.min(state.cookTime, state.progress + Math.max(0, dt));
  const ready = nextProgress >= state.cookTime;
  const cookedId = RAW_FOOD_COOK_MAP[state.itemId] ?? 'cooked_fish';
  return {
    ...state,
    progress: nextProgress,
    cooking: !ready,
    ready,
    itemId: ready ? cookedId : state.itemId,
  };
}

/** Checks if a water tile is deep enough or has aquatic fish/mobs nearby for casting a fishing line. */
export function isFishableWaterSpot(
  wx: number,
  wy: number,
  width: number,
  height: number,
  getBlock: (x: number, y: number) => BlockId,
  hasFishMobNearby = false
): boolean {
  if (wx < 1 || wx >= width - 1 || wy < 1 || wy >= height - 1) return false;
  if (getBlock(wx, wy) !== BlockId.WATER) return false;
  if (hasFishMobNearby) return true;
  let waterDepth = 0;
  for (let dy = 0; dy <= 4 && wy + dy < height; dy++) {
    if (getBlock(wx, wy + dy) === BlockId.WATER) waterDepth++;
    else break;
  }
  return waterDepth >= 2;
}

export interface FishingMiniStepInput {
  barPos: number;
  barVel: number;
  zoneStart: number;
  zoneEnd: number;
  zoneVel: number;
  progress: number;
  holding: boolean;
  dt: number;
}

export interface FishingMiniStepResult {
  barPos: number;
  barVel: number;
  zoneStart: number;
  zoneEnd: number;
  zoneVel: number;
  progress: number;
  caught: boolean;
  escaped: boolean;
}

/** Pure simulation step for the smooth, beginner-friendly interactive fishing mini-game bar. */
export function stepFishingMinigame(input: FishingMiniStepInput): FishingMiniStepResult {
  const dt = Math.max(0, Math.min(0.05, input.dt));
  // Smooth, forgiving momentum with gentle damping so the hook feels silky to control
  const accel = input.holding ? 2.15 : -1.75;
  const damped = input.barVel * Math.max(0, 1 - dt * 2.1);
  let barVel = Math.max(-0.98, Math.min(0.98, damped + accel * dt));
  let barPos = input.barPos + barVel * dt;
  if (barPos < 0) {
    barPos = 0;
    barVel = Math.max(0, -barVel * 0.14);
  } else if (barPos > 1) {
    barPos = 1;
    barVel = Math.min(0, -barVel * 0.14);
  }

  // Wider green zone & calmer target fish speed make fishing relaxing and fun
  const zoneW = Math.max(0.28, input.zoneEnd - input.zoneStart);
  const maxZoneSpeed = 0.22;
  let zoneVel = Math.max(-maxZoneSpeed, Math.min(maxZoneSpeed, input.zoneVel));
  let zoneStart = input.zoneStart + zoneVel * dt;
  if (zoneStart < 0.03) {
    zoneStart = 0.03;
    zoneVel = Math.abs(zoneVel);
  } else if (zoneStart + zoneW > 0.97) {
    zoneStart = 0.97 - zoneW;
    zoneVel = -Math.abs(zoneVel);
  }
  const zoneEnd = zoneStart + zoneW;

  const inside = barPos >= zoneStart - 0.02 && barPos <= zoneEnd + 0.02;
  const progress = Math.max(0, Math.min(100, input.progress + (inside ? 62 : -12) * dt));
  return {
    barPos,
    barVel,
    zoneStart,
    zoneEnd,
    zoneVel,
    progress,
    caught: progress >= 100,
    escaped: progress <= 0,
  };
}

// === Nether biomes & mechanics, Iron Golem healing, Ambient Temperature, Daylight Burning, Villager Marriage ===

export const VILLAGER_MARRIAGE_INTERVAL_SEC = 3600; // 60 minutes
export const IRON_GOLEM_HEAL_AMOUNT = 25;
export const SOUL_SAND_SPEED_MULT = 0.58;

export const NETHER_BIOMES: readonly BiomeType[] = [
  'nether_wastes',
  'crimson_forest',
  'warped_forest',
  'soul_sand_valley',
  'basalt_deltas',
  'magma_caverns',
  'glowstone_groves',
  'quartz_spires',
];

/** All 5 official Minecraft Nether biomes + bonus rich Nether sub-biomes. */
export const MINECRAFT_CORE_NETHER_BIOMES: BiomeType[] = [
  'nether_wastes',
  'crimson_forest',
  'warped_forest',
  'soul_sand_valley',
  'basalt_deltas',
];

/** Deterministically maps an X coordinate in the Nether (including infinite expansion) to one of all 8 Nether biomes. */
export function pickNetherBiomeAt(x: number, width: number, seed = 0): BiomeType {
  const safeW = Math.max(1, width);
  const offset = Math.abs(Math.floor(seed)) % NETHER_BIOMES.length;
  // Support negative/expanded coordinates cleanly with repeating biome bands of ~width/8
  const bandSize = Math.max(48, safeW / NETHER_BIOMES.length);
  const rawBand = Math.floor(x / bandSize);
  const idx = (((rawBand + offset) % NETHER_BIOMES.length) + NETHER_BIOMES.length) % NETHER_BIOMES.length;
  return NETHER_BIOMES[idx];
}

export function shouldBedExplodeInDimension(dimension: DimensionId): boolean {
  return dimension === 'nether';
}

export function shouldWaterEvaporateInDimension(dimension: DimensionId): boolean {
  return dimension === 'nether';
}

export function getSoulSandSpeedMult(blockBelow: BlockId): number {
  return blockBelow === BlockId.SOUL_SAND ? SOUL_SAND_SPEED_MULT : 1;
}

export function shouldMagmaBlockHurt(blockBelow: BlockId, crawling: boolean): boolean {
  return blockBelow === BlockId.MAGMA_BLOCK && !crawling;
}

export function canHealIronGolemWithItem(
  kind: MobKind,
  heldItemId: string | null | undefined,
  hp: number,
  maxHp: number
): boolean {
  return kind === 'iron_golem' && heldItemId === 'iron_ingot' && hp > 0 && hp < maxHp;
}

export type WaterTempKind = 'cold' | 'cool' | 'warm' | 'neutral';

/**
 * Computes seasonal water temperature from season and daylight (0..1):
 * - Spring: cold at night, comfortable (not cold) during the day.
 * - Summer: warm at night, refreshingly cool during the day (helps relieve heat!).
 * - Autumn: cold at night, cool during the day.
 * - Winter: cold day and night.
 */
export function evaluateWaterTemperature(season: Season, daylight = 0.7): WaterTempKind {
  const isNight = daylight < 0.5;
  if (season === 'winter') return 'cold';
  if (season === 'spring') return isNight ? 'cold' : 'neutral';
  if (season === 'summer') return isNight ? 'warm' : 'cool';
  // autumn
  return daylight < 0.45 ? 'cold' : 'cool';
}

export interface AmbientTemperatureInput {
  biome: BiomeType;
  season: Season;
  weather: WeatherType;
  dimension: DimensionId;
  daylight?: number;
  nearHeatSource?: boolean;
  nearLava?: boolean;
  nearColdSource?: boolean;
  sheltered?: boolean;
  wearingWarmCoat?: boolean;
  wearingRaincoat?: boolean;
  wearingCoolingCoat?: boolean;
  inWater?: boolean;
}

export interface AmbientTemperatureResult {
  state: 'hot' | 'cold' | 'comfortable';
  intensity: number; // 0..1
  value: number; // 0..100 (50 neutral, <30 cold, >70 hot)
}

/** Computes player screen temperature state (hot/cold/comfortable) from biome, dimension, season, weather, contact heat/cold, coats & shelter. */
export function computeAmbientTemperature(input: AmbientTemperatureInput): AmbientTemperatureResult {
  let score = 0; // positive = hot, negative = cold
  const waterTemp = evaluateWaterTemperature(input.season, input.daylight ?? 0.7);
  const inColdWater = Boolean(input.inWater && input.dimension === 'overworld' && waterTemp === 'cold');
  const isColdSeasonOrRain =
    input.dimension === 'overworld' &&
    (input.season === 'winter' ||
      input.weather === 'rain' ||
      input.weather === 'thunder' ||
      input.weather === 'snow');
  const hasDirectColdContact = Boolean(input.nearColdSource && input.dimension === 'overworld');

  if (input.dimension === 'nether') {
    score =
      input.biome === 'soul_sand_valley'
        ? 0.58
        : input.biome === 'warped_forest'
          ? 0.48
          : input.biome === 'magma_caverns'
            ? 0.96
            : input.biome === 'basalt_deltas'
              ? 0.88
              : 0.84;
  } else {
    if (input.biome === 'desert' || input.biome === 'badlands') score += 0.36;
    else if (input.biome === 'savanna' || input.biome === 'jungle' || input.biome === 'bamboo_jungle') score += 0.24;

    if (input.season === 'summer') score += 0.48;

    if (isColdSeasonOrRain) {
      if (input.season === 'winter') {
        score -= 0.58;
        if (input.biome === 'ice_spikes' || input.biome === 'snowy_plains') score -= 0.24;
        else if (input.biome === 'mountains' || input.biome === 'taiga' || input.biome === 'old_growth_taiga') score -= 0.14;
      }
      if (input.weather === 'snow') score -= 0.24;
      else if (input.weather === 'rain' || input.weather === 'thunder') score -= 0.56;
    }
    if (hasDirectColdContact) {
      score -= 0.55;
    }
  }

  if (input.sheltered && input.dimension === 'overworld') {
    score *= 0.48;
  }
  if (input.nearLava) {
    score = Math.max(score, 0.72) + 0.18;
  } else if (input.nearHeatSource) {
    if (score < 0) score = Math.min(0.24, score + 0.55);
    else score += 0.22;
  }

  if (input.dimension === 'overworld') {
    if (input.wearingRaincoat) {
      if (input.weather === 'rain' || input.weather === 'thunder') {
        score += 0.48;
      } else if (score < 0) {
        score = Math.min(0.22, score + 0.22);
      }
    }
    if (input.wearingWarmCoat && score < 0) {
      score = Math.min(0.24, score + 0.72);
    }
    if (input.wearingCoolingCoat && score > 0) {
      score = Math.max(-0.08, score - 0.72);
    }
    if (input.inWater) {
      if (waterTemp === 'cool') {
        // Refreshing summer daytime (or autumn day) water cools down heat without freezing
        if (score > 0) score = Math.max(-0.18, score - (input.season === 'summer' ? 0.95 : 0.55));
        else score = Math.max(-0.18, score - 0.12);
      } else if (waterTemp === 'warm') {
        // Summer night water feels pleasantly warm — never chilly
        if (score < 0.05) score = 0.05;
      } else if (waterTemp === 'neutral') {
        // Spring daytime water is comfortable — not cold
        if (score > 0) score = Math.max(0, score - 0.25);
        else if (score < 0 && !isColdSeasonOrRain && !hasDirectColdContact) score = 0;
      } else if (waterTemp === 'cold') {
        score -= input.season === 'winter' ? 0.65 : 0.55;
      }
    }
    if (!isColdSeasonOrRain && !hasDirectColdContact && !inColdWater && score < 0) {
      score = 0;
    }
  } else if (input.wearingCoolingCoat && score > 0) {
    // Cooling coat also noticeably cools down hot Nether zones
    score = Math.max(0.18, score - 0.62);
  }

  // Spring in the Overworld is comfortably warm and never triggers overheating dizziness unless right beside lava
  if (input.dimension === 'overworld' && input.season === 'spring' && !input.nearLava && score > 0.42) {
    score = 0.42;
  }

  const clamped = Math.max(-1, Math.min(1, score));
  const value = Math.round(50 + clamped * 50);
  if (clamped >= 0.45) {
    return {
      state: 'hot',
      intensity: Math.min(1, Math.max(0.18, (clamped - 0.3) / 0.7)),
      value,
    };
  }
  if ((isColdSeasonOrRain || hasDirectColdContact || inColdWater) && clamped <= -0.45) {
    return {
      state: 'cold',
      intensity: Math.min(1, Math.max(0.18, (-clamped - 0.3) / 0.7)),
      value,
    };
  }
  return { state: 'comfortable', intensity: 0, value };
}

export type VillagerActivity = 'work' | 'sleep' | 'tea' | 'play_with_baby' | 'seek_home' | 'tet_festival';

export interface VillagerActivityInput {
  isNight: boolean;
  isRainy: boolean;
  hasValidBed: boolean;
  hasNearbyBaby: boolean;
  wakeTimer: number;
  /** Deterministic bucket seed (e.g. villagerId * 3 + Math.floor(elapsed / 20)) */
  seed: number;
  /** True during Overworld Spring nights for lively Tết tea, banter & folk games */
  isSpringTet?: boolean;
  /** True during Overworld Spring mornings so villagers drink cozy morning tea */
  isSpringMorning?: boolean;
}

/**
 * Pure villager daily/weather activity selector:
 * - Spring (Tết) nights: stay awake in the village square drinking tea, chatting, and playing folk games.
 * - Normal nighttime: go home and sleep in own bed (with pajamas).
 * - Rainy/thunder weather: stay indoors and rotate between drinking tea, napping, or playing with baby villagers.
 * - Spring mornings: gather at the village tea table for morning tea.
 * - Sunny/clear daytime: work normally.
 */
export function pickVillagerActivity(input: VillagerActivityInput): VillagerActivity {
  if (input.isNight) {
    if (input.isSpringTet) {
      return Math.abs(Math.floor(input.seed)) % 2 === 0 ? 'tea' : 'tet_festival';
    }
    return input.hasValidBed && input.wakeTimer <= 0 ? 'sleep' : 'seek_home';
  }
  if (input.isRainy) {
    const options: VillagerActivity[] = ['tea'];
    if (input.hasValidBed && input.wakeTimer <= 0) {
      options.push('sleep');
    }
    if (input.hasNearbyBaby) {
      options.push('play_with_baby');
    }
    const idx = Math.abs(Math.floor(input.seed)) % options.length;
    return options[idx];
  }
  if (input.isSpringMorning) {
    return 'tea';
  }
  return 'work';
}

const SPRING_TET_FOLK_GAMES: ReadonlyArray<{ game: string; line: string; reply: string }> = [
  {
    game: 'Ô ăn quan',
    line: 'Đêm Xuân rảnh rỗi, ra bàn đá chơi ván Ô ăn quan với mình nào! 🏮',
    reply: 'Hay quá! Mình bốc ô này ăn hết quân luôn nè! 😄',
  },
  {
    game: 'Múa lân',
    line: 'Tùng cheng tùng cheng! Làng mình múa lân đón Tết rộn ràng quá! 🦁',
    reply: 'Chúc cả làng năm mới phát tài phát lộc, mùa màng bội thu nha! 🧧',
  },
  {
    game: 'Bầu cua',
    line: 'Quây quần chơi Bầu cua tôm cá đón giao thừa vui quá bác ơi! 🎲',
    reply: 'Haha ra con nai với cá rồi kìa, may mắn cả năm luôn! ✨',
  },
  {
    game: 'Đánh đu',
    line: 'Ra sân đình đánh đu hội Xuân đi, gió mát trăng thanh thích lắm! 🌸',
    reply: 'Nhún cao lên nào! Đêm Xuân ấm áp uống chén trà thật sảng khoái! 🍵',
  },
  {
    game: 'Chúc Tết',
    line: 'Mời bạn chén trà nóng đêm Xuân! Chúc một năm bình an vui vẻ nha! ☕',
    reply: 'Cảm ơn bác! Ngồi bên pháo hoa nhâm nhi trà Tết thật tuyệt! 🎆',
  },
];

export function pickSpringTetVillagerContent(seed: number): { game: string; line: string; reply: string } {
  const idx = Math.abs(Math.floor(seed)) % SPRING_TET_FOLK_GAMES.length;
  return SPRING_TET_FOLK_GAMES[idx];
}

export interface ExposureEffectInput {
  hotExposure: number;
  coldExposure: number;
  tempState: 'hot' | 'cold' | 'comfortable';
  season?: Season;
  daylight?: number;
  inWater: boolean;
  inRain: boolean;
  dimension: DimensionId;
  sheltered: boolean;
  wearingWarmCoat: boolean;
  wearingRaincoat: boolean;
  wearingCoolingCoat?: boolean;
  dt: number;
}

export interface ExposureEffectResult {
  hotExposure: number;
  coldExposure: number;
  isDizzy: boolean;
  dizzyLevel: number; // 0..1
  isShivering: boolean;
  shiverLevel: number; // 0..1
}

export const HOT_DIZZY_THRESHOLD_SEC = 6.0;
export const COLD_SHIVER_THRESHOLD_SEC = 5.0;
export const MAX_EXPOSURE_SEC = 14.0;

/**
 * Pure prolonged heat/cold exposure state machine:
 * - Prolonged heat causes dizziness (`isDizzy` / `dizzyLevel`).
 * - Prolonged rain exposure, swimming in cold water, or cold weather causes shivering (`isShivering` / `shiverLevel`).
 * - Wearing `warm_coat` cancels all cold/rain/swimming shivering.
 * - Wearing `raincoat` cancels rain shivering and strongly softens wet chill.
 */
export function stepExposureEffects(input: ExposureEffectInput): ExposureEffectResult {
  const dt = Math.max(0, Math.min(0.25, input.dt));
  let hot = Math.max(0, Math.min(MAX_EXPOSURE_SEC, input.hotExposure));
  let cold = Math.max(0, Math.min(MAX_EXPOSURE_SEC, input.coldExposure));

  const waterTemp: WaterTempKind | null = input.season
    ? evaluateWaterTemperature(input.season, input.daylight ?? 0.7)
    : null;
  const isCoolSummerWater = Boolean(input.inWater && waterTemp === 'cool' && input.season === 'summer');
  const isWarmOrNeutralWater = Boolean(input.inWater && (waterTemp === 'warm' || waterTemp === 'neutral'));

  // Heat dizziness accumulation (cooling coat and summer daytime water eliminate heat dizziness rapidly)
  if (input.wearingCoolingCoat) {
    hot -= dt * 4.2;
  } else if (isCoolSummerWater) {
    hot -= dt * 5.2;
  } else if (input.tempState === 'hot' && !input.inWater) {
    const rate = input.sheltered && input.dimension === 'overworld' ? 0.5 : 1.0;
    hot += dt * rate;
  } else {
    const coolRate = input.inWater || input.tempState === 'cold' ? 3.2 : 1.8;
    hot -= dt * coolRate;
  }

  // Cold shivering accumulation (rain, prolonged swimming in cold water, cold weather)
  if (input.wearingWarmCoat) {
    // Warm coat completely eliminates cold / rain / swim shivering
    cold -= dt * 4.0;
  } else if (input.dimension === 'nether') {
    cold -= dt * 4.0;
  } else {
    const rainActive = input.inRain && !input.sheltered;
    const coldWeatherActive = input.tempState === 'cold';
    const waterChillsNow = input.inWater && !isWarmOrNeutralWater && !isCoolSummerWater;

    if (input.wearingRaincoat) {
      // Raincoat eliminates rain-induced shivering completely; water chill is softened heavily
      if (waterChillsNow) {
        cold += dt * (coldWeatherActive ? 0.3 : 0.0);
      } else {
        cold -= dt * 3.8;
      }
    } else {
      let coldRate = 0;
      if (rainActive) coldRate += 1.25;
      if (waterChillsNow) {
        coldRate += coldWeatherActive || rainActive ? 1.65 : waterTemp === 'cold' ? 1.25 : 1.05;
      }
      if (coldWeatherActive && !rainActive && !input.inWater) {
        coldRate += input.sheltered ? 0.45 : 1.0;
      }
      if (coldRate > 0) {
        cold += dt * coldRate;
      } else {
        cold -= dt * 2.4;
      }
    }
  }

  hot = Math.max(0, Math.min(MAX_EXPOSURE_SEC, hot));
  cold = Math.max(0, Math.min(MAX_EXPOSURE_SEC, cold));

  const isDizzy = hot >= HOT_DIZZY_THRESHOLD_SEC;
  const dizzyLevel = isDizzy ? Math.min(1, (hot - HOT_DIZZY_THRESHOLD_SEC) / 6.0) : 0;

  const isShivering = cold >= COLD_SHIVER_THRESHOLD_SEC;
  const shiverLevel = isShivering ? Math.min(1, (cold - COLD_SHIVER_THRESHOLD_SEC) / 5.0) : 0;

  return {
    hotExposure: hot,
    coldExposure: cold,
    isDizzy,
    dizzyLevel,
    isShivering,
    shiverLevel,
  };
}

/** Returns true when a surface monster in the Overworld is exposed to direct sunny daylight (not raining/thunder and no blocking overhead block). */
export function isMonsterExposedToSunlight(input: {
  kind: MobKind;
  hostile: boolean;
  isDay: boolean;
  weather?: WeatherType;
  dimension: DimensionId;
  x: number;
  y: number;
  getBlock: (tx: number, ty: number) => BlockId;
}): boolean {
  if (input.dimension !== 'overworld' || !input.isDay) return false;
  if (input.weather === 'rain' || input.weather === 'thunder' || input.weather === 'snow') return false;
  if (isIllagerMob(input.kind)) return false;
  const isSurfaceMonster =
    input.hostile ||
    input.kind === 'zombie' ||
    input.kind === 'skeleton' ||
    input.kind === 'creeper' ||
    input.kind === 'spider' ||
    input.kind === 'enderman' ||
    input.kind === 'witch';
  if (!isSurfaceMonster) return false;

  const sampleXs = [
    Math.floor(input.x),
    Math.floor(input.x - 0.22),
    Math.floor(input.x + 0.22),
  ];
  const startY = Math.floor(input.y - 0.6);
  for (const tx of sampleXs) {
    for (let ty = startY; ty >= 0; ty--) {
      const b = input.getBlock(tx, ty);
      if (b === BlockId.AIR || b === BlockId.TALL_GRASS || b === BlockId.TORCH || b === BlockId.LANTERN) {
        continue;
      }
      const def = BLOCK_DEFS[b];
      if (def?.solid || b === BlockId.GLASS || (def && !def.transparent && b !== BlockId.WATER)) {
        return false; // Protected by ANY solid/overhead block, roof, glass, or leaves
      }
    }
  }
  return true;
}

/** Prevents strictly underwater fish/aquatic mobs from leaving water onto dry land. */
export function shouldPreventAquaticExit(kind: MobKind, targetBlock: BlockId): boolean {
  if (!isAquaticSpecies(kind) || kind === 'turtle') return false;
  return targetBlock !== BlockId.WATER;
}

/** Keeps wild animals tethered near their home coordinate and native biome. */
export function getAnimalHomeReturnDir(input: {
  x: number;
  homeX: number;
  currentBiome?: BiomeType;
  homeBiome?: BiomeType;
  maxRange?: number;
}): -1 | 0 | 1 {
  const maxR = input.maxRange ?? 12;
  const dx = input.x - input.homeX;
  const wrongBiome = Boolean(input.currentBiome && input.homeBiome && input.currentBiome !== input.homeBiome);
  if (Math.abs(dx) > maxR || (wrongBiome && Math.abs(dx) > 2)) {
    return dx > 0 ? -1 : 1;
  }
  return 0;
}

/** Pure bow hold-to-draw velocity and damage calculator for free-direction shooting. */
export function getBowDrawParams(charge: number): { speed: number; damage: number; gravity: number } {
  const c = Math.max(0, Math.min(1, charge));
  return {
    speed: 12 + c * 16,
    damage: 3 + Math.round(c * 8),
    gravity: 11.5 - c * 2.5,
  };
}

const BABY_VILLAGER_NAMES = ['Bé Na', 'Bé Tí', 'Bé Bông', 'Bé Sóc', 'Bé Mít', 'Bé Mây', 'Bé Bi', 'Bé Tôm'];

export function pickBabyVillagerName(index: number): string {
  return BABY_VILLAGER_NAMES[Math.abs(Math.floor(index)) % BABY_VILLAGER_NAMES.length];
}

export function planVillagerMarriagePair(
  mobs: readonly Pick<MobEntity, 'id' | 'kind' | 'isBaby' | 'deadTimer' | 'x' | 'y' | 'homeX'>[]
): { parentA: { id: number; x: number; y: number; homeX: number }; parentB: { id: number; x: number; y: number; homeX: number }; spawnX: number; spawnY: number } | null {
  const adults = mobs.filter((m) => m.kind === 'villager' && !m.isBaby && m.deadTimer <= 0);
  if (adults.length < 2) return null;
  let bestPair: [typeof adults[number], typeof adults[number]] | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < adults.length; i++) {
    for (let j = i + 1; j < adults.length; j++) {
      const a = adults[i];
      const b = adults[j];
      const d = Math.abs(a.homeX - b.homeX);
      if (d <= 64 && d < bestDist) {
        bestDist = d;
        bestPair = [a, b];
      }
    }
  }
  if (!bestPair) bestPair = [adults[0], adults[1]];
  const [parentA, parentB] = bestPair;
  return {
    parentA: { id: parentA.id, x: parentA.x, y: parentA.y, homeX: parentA.homeX },
    parentB: { id: parentB.id, x: parentB.x, y: parentB.y, homeX: parentB.homeX },
    spawnX: (parentA.x + parentB.x) * 0.5,
    spawnY: Math.min(parentA.y, parentB.y),
  };
}

// === Combat Cooldown, 5-Block Vision, Enderman Water & Ender Eye Teleport, Aquatic Survival, Nether Mobs, Golem Jump ===

export const PLAYER_ATTACK_COOLDOWN = 0.4;
export const MONSTER_VISION_RANGE = 5.0;
export const ENDERMAN_WATER_DAMAGE = 2;
export const ENDERMAN_WATER_TICK_SEC = 0.55;
export const WITHER_DURATION_SEC = 5.0;

export function isAquaticSpecies(kind: MobKind): boolean {
  return (
    kind === 'dolphin' ||
    kind === 'axolotl' ||
    kind === 'turtle' ||
    kind === 'cod' ||
    kind === 'salmon' ||
    kind === 'tropical_fish'
  );
}

export function canMobDrown(kind: MobKind): boolean {
  if (kind === 'iron_golem') return false;
  if (isAquaticSpecies(kind)) return false;
  return true;
}

export function isNetherMonster(kind: MobKind): boolean {
  return (
    kind === 'piglin' ||
    kind === 'wither_skeleton' ||
    kind === 'blaze' ||
    kind === 'ghast' ||
    kind === 'magma_cube' ||
    kind === 'hoglin' ||
    kind === 'zombified_piglin'
  );
}

export function isNetherNativeMob(kind: MobKind): boolean {
  return kind === 'strider' || isNetherMonster(kind);
}

export const NETHER_MOB_SPECS: Record<
  'piglin' | 'wither_skeleton' | 'blaze' | 'ghast' | 'strider' | 'magma_cube' | 'hoglin' | 'zombified_piglin',
  { w: number; h: number; hp: number; hostile: boolean; neutral?: boolean; damage: number; speed: number }
> = {
  piglin: { w: 0.72, h: 1.72, hp: 18, hostile: true, neutral: false, damage: 4, speed: 3.1 },
  wither_skeleton: { w: 0.74, h: 2.08, hp: 22, hostile: true, neutral: false, damage: 4, speed: 2.9 },
  blaze: { w: 0.76, h: 1.72, hp: 20, hostile: true, neutral: false, damage: 3, speed: 2.5 },
  ghast: { w: 1.65, h: 1.65, hp: 16, hostile: true, neutral: false, damage: 5, speed: 1.8 },
  strider: { w: 0.9, h: 0.92, hp: 16, hostile: true, neutral: false, damage: 3, speed: 2.5 },
  magma_cube: { w: 0.95, h: 0.95, hp: 16, hostile: true, neutral: false, damage: 4, speed: 2.6 },
  hoglin: { w: 1.25, h: 1.15, hp: 28, hostile: true, neutral: false, damage: 5, speed: 3.3 },
  zombified_piglin: { w: 0.72, h: 1.72, hp: 20, hostile: true, neutral: false, damage: 5, speed: 3.2 },
};

export function isEndermanDamagedByWater(kind: MobKind, inWater: boolean): boolean {
  return kind === 'enderman' && inWater;
}

export function isFleeOnPlayerHitAnimal(kind: MobKind): boolean {
  if (!isTameableAnimal(kind)) return false;
  const cfg = ANIMAL_BEHAVIOR_CONFIG[kind];
  return Boolean(cfg && !cfg.retaliates);
}

export function shouldMonsterSeePlayer(input: {
  monsterX: number;
  monsterY: number;
  playerX: number;
  playerY: number;
  playerCrawling?: boolean;
  maxRange?: number;
}): boolean {
  const baseRange = input.maxRange ?? MONSTER_VISION_RANGE;
  const effectiveRange = input.playerCrawling ? Math.min(baseRange, 3.5) : baseRange;
  const dist = Math.hypot(input.playerX - input.monsterX, input.playerY - input.monsterY);
  return dist <= effectiveRange;
}

const HOUSE_OR_ROOF_BLOCKS = new Set<BlockId>([
  BlockId.OAK_PLANKS,
  BlockId.BRICK,
  BlockId.STONE_BRICKS,
  BlockId.SANDSTONE,
  BlockId.WOOL,
  BlockId.TERRACOTTA,
  BlockId.RED_TERRACOTTA,
  BlockId.ORANGE_TERRACOTTA,
  BlockId.YELLOW_TERRACOTTA,
  BlockId.BLUE_TERRACOTTA,
  BlockId.HAY_BALE,
  BlockId.BOOKSHELF,
  BlockId.GLASS,
  BlockId.DOOR_CLOSED,
  BlockId.DOOR_OPEN,
  BlockId.BED,
  BlockId.FURNACE,
  BlockId.CRAFTING_TABLE,
  BlockId.CHEST,
  BlockId.CHAIR,
  BlockId.TABLE,
  BlockId.CHESS_TABLE,
  BlockId.SOFA,
  BlockId.TELEVISION,
  BlockId.FRIDGE,
  BlockId.FLOOR_LAMP,
  BlockId.STOVE,
  BlockId.WALL_CLOCK,
  BlockId.SINK,
  BlockId.BATHTUB,
  BlockId.SHOWER,
  BlockId.TOILET,
  BlockId.BATH_MIRROR,
  BlockId.TOWEL_RACK,
  BlockId.LAUNDRY_BASKET,
  BlockId.ELECTRIC_KETTLE,
  BlockId.WATER_CUP,
  BlockId.LANTERN,
  BlockId.FLOWER_POT,
  BlockId.BONSAI_POT,
  BlockId.SUCCULENT_POT,
  BlockId.FERN_PLANTER,
  BlockId.TULIP_POT,
  BlockId.ROSE_BUSH_POT,
  BlockId.LAVENDER_POT,
  BlockId.CHRISTMAS_TREE,
  BlockId.CHRISTMAS_WREATH,
  BlockId.GIFT_BOX,
  BlockId.SNOWMAN_DECOR,
  BlockId.CHRISTMAS_LIGHTS,
  BlockId.PAINTING,
  BlockId.FIREPLACE,
  BlockId.CHIMNEY,
  BlockId.CAMPFIRE,
  BlockId.BARREL,
  BlockId.JUKEBOX,
  BlockId.FENCE,
  BlockId.TORCH,
]);

const MANMADE_HOUSE_WALLS = new Set<WallId>([
  WallId.PLANKS,
  WallId.BIRCH_PLANKS,
  WallId.SPRUCE_PLANKS,
  WallId.COBBLESTONE,
  WallId.BRICKS,
  WallId.STONE_BRICKS,
  WallId.SANDSTONE,
]);

/** Ensures hostile Overworld mobs spawn ONLY on natural ground/mountains/caves outside houses, NEVER inside rooms or on rooftops. */
export function isValidMonsterSpawnSurface(input: {
  groundBlock: BlockId;
  above1: BlockId;
  above2: BlockId;
  isVillageStructureTile?: boolean;
  hasInteriorBelow?: boolean;
  hasWallAtSpawn?: boolean;
  isInsideHouseEnclosure?: boolean;
}): boolean {
  if (
    input.isVillageStructureTile ||
    input.hasInteriorBelow ||
    input.hasWallAtSpawn ||
    input.isInsideHouseEnclosure
  ) {
    return false;
  }
  if (!isBlockSolid(input.groundBlock)) return false;
  if (HOUSE_OR_ROOF_BLOCKS.has(input.groundBlock)) return false;
  if (input.above1 !== BlockId.AIR || input.above2 !== BlockId.AIR) return false;
  return true;
}

/**
 * Checks whether `(tx, ty)` (standing above `ty + 1` floor) is inside a player/villager house enclosure,
 * covered by man-made interior walls or roof structures, so hostile monsters only spawn strictly outside houses.
 */
export function isOutdoorOutsideHouseTile(
  tx: number,
  ty: number,
  width: number,
  height: number,
  getBlock: (qx: number, qy: number) => BlockId,
  getWall: (qx: number, qy: number) => WallId,
  villagePlan?: readonly VillagePlanTile[]
): boolean {
  if (tx < 1 || tx >= width - 1 || ty < 2 || ty >= height - 1) return false;
  if (
    MANMADE_HOUSE_WALLS.has(getWall(tx, ty)) ||
    MANMADE_HOUSE_WALLS.has(getWall(tx, ty - 1)) ||
    MANMADE_HOUSE_WALLS.has(getWall(tx, ty + 1))
  ) {
    return false;
  }
  for (let dy = 1; dy <= 8; dy++) {
    const oy = ty - dy;
    if (oy < 0) break;
    const overhead = getBlock(tx, oy);
    if (HOUSE_OR_ROOF_BLOCKS.has(overhead) || MANMADE_HOUSE_WALLS.has(getWall(tx, oy))) {
      return false;
    }
    if (isBlockSolid(overhead)) break; // Natural cave ceiling stops house check
  }
  for (let dx = -2; dx <= 2; dx++) {
    const qx = tx + dx;
    if (qx < 0 || qx >= width) continue;
    const nearby = getBlock(qx, ty);
    if (
      nearby === BlockId.DOOR_CLOSED ||
      nearby === BlockId.DOOR_OPEN ||
      nearby === BlockId.BED ||
      nearby === BlockId.FIREPLACE
    ) {
      return false;
    }
  }
  if (villagePlan && villagePlan.length > 0) {
    for (const vp of villagePlan) {
      if (Math.abs(vp.x - tx) <= 2 && Math.abs(vp.y - ty) <= 3) {
        return false;
      }
    }
  }
  return true;
}

export function computeGolemJumpVelocity(input: {
  golemY: number;
  targetY: number;
  onGround: boolean;
  inWater: boolean;
  blockedX: boolean;
}): number | null {
  if (input.inWater || !input.onGround) return null;
  const targetHigher = input.targetY < input.golemY - 0.6;
  if (targetHigher || input.blockedX) {
    return targetHigher ? -13.8 : -11.6;
  }
  return null;
}

export function findSafeEnderTeleportPos(input: {
  hitX: number;
  hitY: number;
  width: number;
  height: number;
  getBlock: (tx: number, ty: number) => BlockId;
}): { x: number; y: number } {
  const clampX = Math.max(1.5, Math.min(input.width - 1.5, input.hitX));
  const baseTx = Math.floor(clampX);
  const baseTy = Math.max(3, Math.min(input.height - 3, Math.floor(input.hitY)));

  const isPassable = (tx: number, ty: number): boolean => {
    if (tx < 1 || tx >= input.width - 1 || ty < 1 || ty >= input.height - 1) return false;
    const b = input.getBlock(tx, ty);
    if (b === BlockId.LAVA || b === BlockId.NETHER_PORTAL) return false;
    return !isBlockSolid(b);
  };

  for (let r = 0; r <= 5; r++) {
    const dxOrder = r === 0 ? [0] : [-r, r];
    for (const dx of dxOrder) {
      const tx = Math.max(1, Math.min(input.width - 2, baseTx + dx));
      for (let dy = 0; dy <= 8; dy++) {
        for (const sy of dy === 0 ? [0] : [-dy, dy]) {
          const ty = Math.max(3, Math.min(input.height - 2, baseTy + sy));
          if (isBlockSolid(input.getBlock(tx, ty)) && isPassable(tx, ty - 1) && isPassable(tx, ty - 2)) {
            return { x: tx + 0.5, y: ty };
          }
        }
      }
    }
  }
  // Fallback: stand directly above hit column if clear
  for (let ty = baseTy; ty >= 3; ty--) {
    if (isPassable(baseTx, ty) && isPassable(baseTx, ty - 1)) {
      return { x: baseTx + 0.5, y: ty + 0.99 };
    }
  }
  return { x: clampX, y: Math.max(3, baseTy - 1) };
}

export function pickRandomSpawnColumn(input: {
  width: number;
  biomes: readonly BiomeType[];
  surfaceY: readonly number[];
  getBlock: (tx: number, ty: number) => BlockId;
  rand: () => number;
  fallbackX: number;
}): number {
  const minX = 18;
  const maxX = Math.max(minX + 1, input.width - 18);
  const candidates: number[] = [];
  for (let x = minX; x <= maxX; x++) {
    const b = input.biomes[x];
    if (b === 'ocean' || b === 'warm_ocean') continue;
    const sy = input.surfaceY[x];
    if (!Number.isFinite(sy) || sy < 8) continue;
    const ground = input.getBlock(x, sy);
    const a1 = input.getBlock(x, sy - 1);
    const a2 = input.getBlock(x, sy - 2);
    if (
      isBlockSolid(ground) &&
      ground !== BlockId.CACTUS &&
      ground !== BlockId.LAVA &&
      a1 === BlockId.AIR &&
      a2 === BlockId.AIR
    ) {
      candidates.push(x);
    }
  }
  if (candidates.length === 0) return input.fallbackX;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, input.rand())) * candidates.length);
  return candidates[idx];
}

export function isPlayerWearingGoldArmor(armor: Record<ArmorSlot, ItemStack | null>): boolean {
  return (['helmet', 'chestplate', 'leggings', 'boots'] as const).some((slot) => {
    const piece = armor[slot];
    return Boolean(piece && piece.id.startsWith('gold_'));
  });
}

// === Safe Monster Spawn Distance, Flint & Steel Ground Fire, Dropped Food Cooking, Sit/Lie Pose Toggle ===

export const MIN_MONSTER_SPAWN_DIST = 26;

export function isValidMonsterSpawnDistance(
  spawnX: number,
  playerX: number,
  peerXs: readonly number[] = [],
  minDist = MIN_MONSTER_SPAWN_DIST
): boolean {
  if (!Number.isFinite(spawnX) || !Number.isFinite(playerX)) return false;
  if (Math.abs(spawnX - playerX) < minDist) return false;
  for (const px of peerXs) {
    if (Number.isFinite(px) && Math.abs(spawnX - px) < minDist) return false;
  }
  return true;
}

export const RAW_FOOD_COOK_MAP: Record<string, string> = {
  raw_beef: 'cooked_beef',
  raw_pork: 'cooked_pork',
  raw_chicken: 'cooked_chicken',
  raw_fish: 'cooked_fish',
  potato: 'baked_potato',
};

export function cookDroppedFoodItemId(itemId: string): string | null {
  return RAW_FOOD_COOK_MAP[itemId] ?? null;
}

export function findGroundFirePlacement(
  tx: number,
  ty: number,
  width: number,
  height: number,
  getBlock: (x: number, y: number) => BlockId
): { x: number; y: number } | null {
  const validAt = (fx: number, fy: number): boolean => {
    if (fx < 1 || fx >= width - 1 || fy < 1 || fy >= height - 1) return false;
    const cur = getBlock(fx, fy);
    const below = getBlock(fx, fy + 1);
    if (cur !== BlockId.AIR && cur !== BlockId.TALL_GRASS) return false;
    if (!isBlockSolid(below) || below === BlockId.WATER || below === BlockId.LAVA) return false;
    return true;
  };
  if (validAt(tx, ty)) return { x: tx, y: ty };
  if (validAt(tx, ty - 1)) return { x: tx, y: ty - 1 };
  return null;
}

export type PlayerPose = 'stand' | 'sit' | 'crawl';

export function stepPlayerPose(current: PlayerPose): PlayerPose {
  if (current === 'stand') return 'sit';
  if (current === 'sit') return 'crawl';
  return 'stand';
}

/** Picks a random safe nearby landing position when an Enderman takes damage and teleports like Minecraft. */
export function findRandomEndermanTeleportPos(input: {
  curX: number;
  curY: number;
  width: number;
  height: number;
  getBlock: (tx: number, ty: number) => BlockId;
  isBlockedTile?: (tx: number, ty: number) => boolean;
  rand: () => number;
}): { x: number; y: number } | null {
  const isPassableDry = (tx: number, ty: number): boolean => {
    if (tx < 1 || tx >= input.width - 1 || ty < 1 || ty >= input.height - 1) return false;
    const b = input.getBlock(tx, ty);
    if (b === BlockId.WATER || b === BlockId.LAVA || b === BlockId.NETHER_PORTAL || b === BlockId.FIRE) return false;
    if (input.isBlockedTile && input.isBlockedTile(tx, ty)) return false;
    return !isBlockSolid(b);
  };

  for (let attempt = 0; attempt < 24; attempt++) {
    const sign = input.rand() < 0.5 ? -1 : 1;
    const dist = 3 + Math.floor(input.rand() * 11); // 3..13 blocks away
    const tx = Math.max(2, Math.min(input.width - 3, Math.floor(input.curX + sign * dist)));
    const yOff = Math.floor((input.rand() - 0.5) * 10);
    const startY = Math.max(4, Math.min(input.height - 2, Math.floor(input.curY) + yOff));
    for (let d = 0; d <= 6; d++) {
      for (const s of d === 0 ? [0] : [-d, d]) {
        const ty = Math.max(4, Math.min(input.height - 2, startY + s));
        const floor = input.getBlock(tx, ty);
        if (
          isBlockSolid(floor) &&
          floor !== BlockId.CACTUS &&
          floor !== BlockId.MAGMA_BLOCK &&
          isPassableDry(tx, ty - 1) &&
          isPassableDry(tx, ty - 2) &&
          isPassableDry(tx, ty - 3)
        ) {
          const nx = tx + 0.5;
          if (Math.hypot(nx - input.curX, ty - input.curY) >= 2.2) {
            return { x: nx, y: ty };
          }
        }
      }
    }
  }
  return null;
}

/** Returns upward wall-climb velocity for spiders pushing against solid vertical walls. */
export function computeSpiderClimbVy(input: {
  kind: MobKind;
  blockedX: boolean;
  desiredVx: number;
  inWater: boolean;
  sleeping: boolean;
  canClimbAbove: boolean;
}): number | null {
  if (input.kind !== 'spider' || input.sleeping || input.inWater) return null;
  if (!input.blockedX || Math.abs(input.desiredVx) <= 0.1) return null;
  if (!input.canClimbAbove) return null;
  return -4.6;
}

// === 2-Day 3-Stage Sapling Growth (Mầm cây -> Cây trung -> Cây trưởng thành) ===

export const SAPLING_MEDIUM_TIME_SEC = DAY_LENGTH_SEC; // 1 in-game day
export const SAPLING_MATURE_TIME_SEC = DAY_LENGTH_SEC * 2; // 2 in-game days

export function getWorldTotalTimeSec(day: number, timeOfDay: number): number {
  const safeDay = Math.max(1, Math.floor(Number.isFinite(day) ? day : 1));
  const safeTime = Math.max(0, Math.min(1, Number.isFinite(timeOfDay) ? timeOfDay : 0));
  return (safeDay - 1) * DAY_LENGTH_SEC + safeTime * DAY_LENGTH_SEC;
}

export function computeSaplingStage(worldAgeSec: number, plantedAtSec: number): 0 | 1 | 2 {
  const elapsed = Math.max(0, worldAgeSec - plantedAtSec);
  if (elapsed >= SAPLING_MATURE_TIME_SEC) return 2;
  if (elapsed >= SAPLING_MEDIUM_TIME_SEC) return 1;
  return 0;
}

// === Decorative Placement Atop Other Blocks & Creative Mode Far Drop Throw ===

const DECORATIVE_PLACEABLE_BLOCKS = new Set<BlockId>([
  BlockId.FLOWER_POT,
  BlockId.BONSAI_POT,
  BlockId.SUCCULENT_POT,
  BlockId.FERN_PLANTER,
  BlockId.TULIP_POT,
  BlockId.ROSE_BUSH_POT,
  BlockId.LAVENDER_POT,
  BlockId.CHRISTMAS_TREE,
  BlockId.CHRISTMAS_WREATH,
  BlockId.GIFT_BOX,
  BlockId.SNOWMAN_DECOR,
  BlockId.CHRISTMAS_LIGHTS,
  BlockId.LANTERN,
  BlockId.TORCH,
  BlockId.CAMPFIRE,
  BlockId.CHAIR,
  BlockId.TABLE,
  BlockId.CHESS_TABLE,
  BlockId.SOFA,
  BlockId.TELEVISION,
  BlockId.FRIDGE,
  BlockId.FLOOR_LAMP,
  BlockId.STOVE,
  BlockId.WALL_CLOCK,
  BlockId.SINK,
  BlockId.BATHTUB,
  BlockId.SHOWER,
  BlockId.TOILET,
  BlockId.BATH_MIRROR,
  BlockId.TOWEL_RACK,
  BlockId.LAUNDRY_BASKET,
  BlockId.ELECTRIC_KETTLE,
  BlockId.WATER_CUP,
  BlockId.PAINTING,
  BlockId.CHIMNEY,
  BlockId.BARREL,
  BlockId.JUKEBOX,
  BlockId.BOOKSHELF,
  BlockId.CAULDRON,
  BlockId.FLOWER_RED,
  BlockId.FLOWER_YELLOW,
  BlockId.HAY_BALE,
]);

export function isDecorativePlaceableBlock(blockId?: BlockId): boolean {
  return blockId !== undefined && DECORATIVE_PLACEABLE_BLOCKS.has(blockId);
}

/**
 * Resolves where a held block should be placed.
 * If the player holds a decorative block and clicks onto another block or furniture (e.g., table, plank, stone),
 * automatically snaps placement cleanly atop that block `(tx, ty - 1)` when open!
 */
export function resolveBlockPlacementCoords(
  tx: number,
  ty: number,
  heldBlockId: BlockId | undefined,
  width: number,
  height: number,
  getBlock: (qx: number, qy: number) => BlockId
): { placeX: number; placeY: number; placedAtop: boolean } {
  const inBounds = (qx: number, qy: number) => qx >= 0 && qx < width && qy >= 0 && qy < height;
  if (!inBounds(tx, ty)) return { placeX: tx, placeY: ty, placedAtop: false };
  const target = getBlock(tx, ty);
  const canReplace = (b: BlockId) => b === BlockId.AIR || b === BlockId.WATER || b === BlockId.TALL_GRASS;
  if (
    heldBlockId !== undefined &&
    isDecorativePlaceableBlock(heldBlockId) &&
    !canReplace(target) &&
    inBounds(tx, ty - 1) &&
    canReplace(getBlock(tx, ty - 1))
  ) {
    return { placeX: tx, placeY: ty - 1, placedAtop: true };
  }
  return { placeX: tx, placeY: ty, placedAtop: false };
}

/** Creative mode "Vứt hết" flings the full stack far forward so it does not auto-magnet back to the player. */
export function computeCreativeDropThrow(facing: 1 | -1, playerX: number, playerY: number) {
  return {
    x: playerX + facing * 1.35,
    y: playerY - 1.15,
    vx: facing * 11.8,
    vy: -4.8,
    pickupDelay: 1.5,
    creativeThrow: true,
    hasLeftPickupZone: false,
  };
}

/**
 * Survival mode item throw launches the dropped item ~6 blocks ahead of the player
 * in a crisp parabolic arc so it lands clearly far away and can be walked over & picked back up.
 */
export function computeSurvivalDropThrow(facing: 1 | -1, playerX: number, playerY: number) {
  return {
    x: playerX + facing * 0.85,
    y: playerY - 1.18,
    vx: facing * 9.8,
    vy: -5.4,
    pickupDelay: 0.9,
    creativeThrow: true, // disables immediate auto-magnet so item truly travels ~6 blocks away
    hasLeftPickupZone: false,
  };
}

/**
 * Pure pickup eligibility check:
 * - Normal drops behave normally (short pickupDelay + magnet pull).
 * - Thrown drops (survival 6-block throw & creative "Vứt hết") travel away first without magnet pull
 *   so the player can walk up and pick them right back up.
 */
export function stepDropPickupEligibility(
  drop: { creativeThrow?: boolean; hasLeftPickupZone?: boolean; pickupDelay: number },
  distToPlayer: number
): { hasLeftPickupZone: boolean; allowMagnet: boolean; canPickup: boolean } {
  if (!drop.creativeThrow) {
    const canPickup = drop.pickupDelay <= 0 && distToPlayer < 1.25;
    return {
      hasLeftPickupZone: true,
      allowMagnet: drop.pickupDelay <= 0 && distToPlayer < 3.0,
      canPickup,
    };
  }
  const hasLeft = Boolean(drop.hasLeftPickupZone) || distToPlayer > 3.2 || drop.pickupDelay <= 0;
  return {
    hasLeftPickupZone: hasLeft,
    allowMagnet: false,
    canPickup: hasLeft && drop.pickupDelay <= 0 && distToPlayer <= 1.25,
  };
}

/**
 * Global unified weather across the entire Overworld:
 * wherever the player travels, the active weather phenomenon stays the exact same everywhere!
 */
export function resolveBiomeWeather(
  baseWeather: WeatherType,
  _biome: BiomeType,
  _season: Season,
  _timeOfDay: number
): RegionalWeatherKind {
  return baseWeather;
}

export const REGIONAL_WEATHER_LABELS: Record<RegionalWeatherKind, string> = {
  clear: 'Nắng ráo',
  rain: 'Mưa rào',
  thunder: 'Dông bão',
  snow: 'Tuyết rơi',
  meteor_shower: 'Mưa sao băng',
  golden_mist: 'Sương mù vàng óng',
  petal_storm: 'Bão cánh hoa',
  diamond_frost: 'Sương kim cương',
  sandstorm: 'Bão cát sa mạc',
  heatwave: 'Nắng gắt sa mạc',
  blizzard: 'Bão tuyết núi cao',
  blossom_breeze: 'Gió hoa bay',
  monsoon: 'Mưa nhiệt đới',
  swamp_mist: 'Sương mù ẩm',
  rainbow_shower: 'Mưa cầu vồng',
};

export function getRegionalWeatherLabel(kind: RegionalWeatherKind): string {
  return REGIONAL_WEATHER_LABELS[kind] ?? 'Nắng ráo';
}

export function isRegionalPrecip(kind: RegionalWeatherKind): boolean {
  return kind !== 'clear' && kind !== 'heatwave';
}

export const BABY_VILLAGER_PLAY_PHRASES: readonly string[] = [
  'Đuổi bắt đi!',
  'Chạy mau nào!',
  'Bắt được rồi nè!',
  'Haha vui quá!',
  'Tới lượt bạn đó!',
  'Đố bắt kịp mình!',
  '♪ La la la ♪',
  'Chơi tiếp nha!',
];

export function pickBabyVillagerPlayPhrase(role: 'chaser' | 'runner' | 'giggle' | 'wave', roll = Math.random()): string {
  const pool =
    role === 'chaser'
      ? ['Đuổi bắt đi!', 'Đứng lại nào!', 'Mình bắt được nè!']
      : role === 'runner'
        ? ['Chạy mau nào!', 'Đố bắt kịp mình!', 'Á haha!']
        : role === 'wave'
          ? ['Chào bạn nha!', 'Chơi cùng mình đi!', '♪ La la la ♪']
          : ['Haha vui quá!', 'Tới lượt bạn đó!', 'Chơi tiếp nha!'];
  const idx = Math.floor(Math.max(0, Math.min(0.9999, roll)) * pool.length);
  return pool[idx];
}

/** Pure helper determining ladder climbing down & underwater diving for BOTH Sit and Lie/Crawl inputs. */
export function computeLadderWaterControl(input: {
  onLadder: boolean;
  inWater: boolean;
  jumpHeld: boolean;
  downHeld: boolean;
  sitting?: boolean;
  crawling?: boolean;
  sitCrawlBtnHeld?: boolean;
}): { climbingUp: boolean; descendingOrDiving: boolean } {
  if (!input.onLadder && !input.inWater) {
    return { climbingUp: false, descendingOrDiving: false };
  }
  if (input.jumpHeld) {
    return { climbingUp: true, descendingOrDiving: false };
  }
  const descendingOrDiving = Boolean(
    input.downHeld || input.sitCrawlBtnHeld || input.sitting || input.crawling
  );
  return { climbingUp: false, descendingOrDiving };
}

const ILLAGER_KINDS = new Set<MobKind>(['pillager', 'vindicator', 'evoker']);

export function isIllagerMob(kind: MobKind): boolean {
  return ILLAGER_KINDS.has(kind);
}

/**
 * Cute Illager territory AI:
 * Patrols structure home territory and attacks ANY non-Illager living mob inside `homeX ± territoryRadius`,
 * plus hostile-eligible players inside their territory!
 */
export function pickIllagerTarget<
  T extends {
    id: number;
    kind: MobKind;
    x: number;
    y: number;
    homeX: number;
    deadTimer: number;
    territoryRadius?: number;
  },
>(
  illager: T,
  mobs: readonly T[],
  player: { x: number; y: number; canTarget: boolean },
  defaultTerritoryRadius = 20
): { kind: 'mob'; mob: T; distX: number } | { kind: 'player'; distX: number } | null {
  const radius = illager.territoryRadius ?? defaultTerritoryRadius;
  let bestMob: T | null = null;
  let bestDist = Infinity;

  for (const m of mobs) {
    if (m.id === illager.id || m.deadTimer > 0 || isIllagerMob(m.kind)) continue;
    if (Math.abs(m.x - illager.homeX) > radius) continue;
    if (Math.abs(m.y - illager.y) > 10) continue;
    const d = Math.hypot(m.x - illager.x, (m.y - illager.y) * 0.7);
    if (d < bestDist) {
      bestDist = d;
      bestMob = m;
    }
  }

  let playerDist = Infinity;
  if (
    player.canTarget &&
    Math.abs(player.x - illager.homeX) <= radius &&
    Math.abs(player.y - illager.y) <= 10
  ) {
    playerDist = Math.hypot(player.x - illager.x, (player.y - illager.y) * 0.7);
  }

  if (playerDist < bestDist && Number.isFinite(playerDist)) {
    return { kind: 'player', distX: Math.abs(player.x - illager.x) };
  }
  if (bestMob) {
    return { kind: 'mob', mob: bestMob, distX: Math.abs(bestMob.x - illager.x) };
  }
  return null;
}

export const COLD_DAMAGE_THRESHOLD_SEC = 30.0;
export const COLD_DAMAGE_INTERVAL_SEC = 2.0;
export const COLD_DAMAGE_AMOUNT = 1;

export interface ColdHypothermiaInput {
  hypothermiaTimer: number;
  damageTickTimer: number;
  tempState: 'hot' | 'cold' | 'comfortable';
  inWater: boolean;
  inRain: boolean;
  dimension: DimensionId;
  sheltered: boolean;
  wearingWarmCoat: boolean;
  wearingRaincoat: boolean;
  dt: number;
}

export interface ColdHypothermiaResult {
  hypothermiaTimer: number;
  damageTickTimer: number;
  active: boolean;
  shouldDamage: boolean;
  damage: number;
}

/**
 * Pure cold hypothermia rule:
 * After 30 seconds of cold exposure (without a warm coat or warmth), player loses 1 HP every 2 seconds.
 */
export function stepColdHypothermia(input: ColdHypothermiaInput): ColdHypothermiaResult {
  const dt = Math.max(0, Math.min(0.25, input.dt));
  if (input.wearingWarmCoat || input.dimension === 'nether' || input.tempState === 'hot') {
    return {
      hypothermiaTimer: Math.max(0, input.hypothermiaTimer - dt * 5.0),
      damageTickTimer: 0,
      active: false,
      shouldDamage: false,
      damage: 0,
    };
  }
  const exposedRain = input.inRain && !input.sheltered && !input.wearingRaincoat;
  const isColdNow = input.tempState === 'cold' || exposedRain || (input.inWater && !input.wearingRaincoat);
  if (!isColdNow) {
    return {
      hypothermiaTimer: Math.max(0, input.hypothermiaTimer - dt * 3.0),
      damageTickTimer: 0,
      active: false,
      shouldDamage: false,
      damage: 0,
    };
  }

  const inColdWater = Boolean(input.inWater && !input.wearingRaincoat && input.tempState === 'cold');
  const accumMult = inColdWater ? 2.5 : input.inWater && !input.wearingRaincoat ? 1.45 : 1.0;
  const nextHypo = input.hypothermiaTimer + dt * accumMult;
  if (nextHypo < COLD_DAMAGE_THRESHOLD_SEC) {
    return {
      hypothermiaTimer: nextHypo,
      damageTickTimer: 0,
      active: false,
      shouldDamage: false,
      damage: 0,
    };
  }

  const tickMult = inColdWater ? 1.5 : 1.0;
  const nextTick = input.damageTickTimer + dt * tickMult;
  if (nextTick >= COLD_DAMAGE_INTERVAL_SEC) {
    return {
      hypothermiaTimer: nextHypo,
      damageTickTimer: nextTick - COLD_DAMAGE_INTERVAL_SEC,
      active: true,
      shouldDamage: true,
      damage: COLD_DAMAGE_AMOUNT,
    };
  }
  return {
    hypothermiaTimer: nextHypo,
    damageTickTimer: nextTick,
    active: true,
    shouldDamage: false,
    damage: 0,
  };
}

export const GOLEM_PATROL_SPEED = 0.95;
export const GOLEM_CHASE_SPEED = 4.6;

/** True on the night of every 3rd day (Day 3, 6, 9...) for the Overworld aurora sky animation. */
export function isAuroraNight(day: number, daylight: number): boolean {
  return day > 0 && day % 3 === 0 && daylight < 0.48;
}

const STAR_BLOCKING_WEATHER = new Set<RegionalWeatherKind>([
  'rain',
  'thunder',
  'monsoon',
  'snow',
  'blizzard',
  'rainbow_shower',
  'sandstorm',
]);

/** Romantic starry night sky appears during twilight & night when NOT raining, storming, or snowing. */
export function shouldRenderStarryNightSky(
  daylight: number,
  weather: RegionalWeatherKind
): boolean {
  return daylight < 0.62 && !STAR_BLOCKING_WEATHER.has(weather);
}

/** Returns true if a fishing rod is allowed to cast based on whether bait is currently attached. */
export function canCastFishingRod(rodBaited: boolean): boolean {
  return Boolean(rodBaited);
}

/**
 * When holding fishing_bait, returns the inventory slot index of a fishing_rod
 * if one is available so holding/tapping the screen can auto-equip bait + rod.
 */
export function findFishingRodSlotForAutoEquip(
  heldItemId: string | null | undefined,
  inventory: ReadonlyArray<{ id: string; count: number } | null>
): number {
  if (heldItemId !== 'fishing_bait') return -1;
  return inventory.findIndex((s) => s !== null && s.id === 'fishing_rod' && s.count > 0);
}

/** Maps a real swimming fish mob kind to its corresponding caught fish item and Vietnamese name. */
export function getCaughtFishReward(kind: MobKind): { itemId: string; label: string } {
  switch (kind) {
    case 'salmon':
      return { itemId: 'raw_fish', label: 'Cá hồi tươi' };
    case 'tropical_fish':
      return { itemId: 'raw_fish', label: 'Cá nhiệt đới' };
    case 'cod':
    default:
      return { itemId: 'raw_fish', label: 'Cá tuyết tươi' };
  }
}

export interface CharacterExpressionDef {
  id: CharacterExpression;
  label: string;
  symbol: string;
}

export const CHARACTER_EXPRESSIONS: CharacterExpressionDef[] = [
  { id: 'normal', label: 'Bình thường', symbol: '•‿•' },
  { id: 'happy', label: 'Vui vẻ', symbol: '^‿^' },
  { id: 'giggle', label: 'Cười tít', symbol: '>‿<' },
  { id: 'heart', label: 'Mắt tim', symbol: '♥‿♥' },
  { id: 'surprised', label: 'Ngạc nhiên', symbol: '°o°' },
  { id: 'pout', label: 'Giận dỗi', symbol: '•︵•' },
  { id: 'sleepy', label: 'Buồn ngủ', symbol: '-｡-' },
  { id: 'blush', label: 'Đỏ mặt', symbol: '⁄⁄•' },
  { id: 'cry', label: 'Khóc nhè', symbol: 'T_T' },
  { id: 'cool', label: 'Ngầu', symbol: '■‿■' },
];

export interface CharacterEmoteDef {
  id: CharacterEmote;
  label: string;
  symbol: string;
  duration: number;
  autoExpression?: CharacterExpression;
  phrase: string;
  particleColor: string;
}

export const CHARACTER_EMOTES: CharacterEmoteDef[] = [
  { id: 'wave', label: 'Vẫy tay', symbol: '👋', duration: 2.6, autoExpression: 'happy', phrase: 'Xin chào nha~', particleColor: '#fde047' },
  { id: 'dance', label: 'Nhảy múa', symbol: '💃', duration: 4.0, autoExpression: 'giggle', phrase: 'Quẩy lên nào♪', particleColor: '#67e8f9' },
  { id: 'heart', label: 'Gửi tim', symbol: '💕', duration: 2.8, autoExpression: 'heart', phrase: 'Yêu thương ♥', particleColor: '#ff5d9e' },
  { id: 'cheer', label: 'Cổ vũ', symbol: '🎉', duration: 2.6, autoExpression: 'happy', phrase: 'Yeah! Tuyệt vời!', particleColor: '#fbbf24' },
  { id: 'spin', label: 'Xoay vòng', symbol: '🌀', duration: 2.2, autoExpression: 'giggle', phrase: 'Viu~ vui quá!', particleColor: '#c084fc' },
  { id: 'shy', label: 'E thẹn', symbol: '🌸', duration: 3.0, autoExpression: 'blush', phrase: 'Ngại quá à…', particleColor: '#fda4af' },
  { id: 'bow', label: 'Cúi chào', symbol: '🙇', duration: 2.4, autoExpression: 'normal', phrase: 'Cảm ơn nhiều!', particleColor: '#bae6fd' },
  { id: 'sleepy', label: 'Ngáp ngủ', symbol: '💤', duration: 3.4, autoExpression: 'sleepy', phrase: 'Buồn ngủ ghê…', particleColor: '#cbd5e1' },
  { id: 'flower', label: 'Tặng hoa', symbol: '🌷', duration: 2.8, autoExpression: 'blush', phrase: 'Tặng bạn nè ✿', particleColor: '#f9a8d4' },
  { id: 'sparkle', label: 'Tỏa sáng', symbol: '✨', duration: 3.0, autoExpression: 'happy', phrase: 'Lấp lánh nè~', particleColor: '#fef08a' },
];

export function getEmoteDef(id: CharacterEmote): CharacterEmoteDef {
  return CHARACTER_EMOTES.find((e) => e.id === id) ?? CHARACTER_EMOTES[0];
}

export const MIN_WATER_SPAN_FOR_FISH = 5;

/** Measures horizontal contiguous water span containing (x, y). */
export function findWaterPoolSpan(
  x: number,
  y: number,
  isWaterAt: (tx: number, ty: number) => boolean,
  maxScan = 24
): { startX: number; endX: number; width: number } {
  if (!isWaterAt(x, y)) return { startX: x, endX: x - 1, width: 0 };
  let startX = x;
  while (startX > x - maxScan && isWaterAt(startX - 1, y)) startX--;
  let endX = x;
  while (endX < x + maxScan && isWaterAt(endX + 1, y)) endX++;
  return { startX, endX, width: endX - startX + 1 };
}

/** Returns how many fish belong in a water pool of the given horizontal block width. */
export function getTargetFishCountForWaterSpan(width: number): number {
  if (width < MIN_WATER_SPAN_FOR_FISH) return 0;
  return Math.min(5, Math.max(2, Math.floor(width / 3)));
}

export const PORTAL_DWELL_DURATION_SEC = 1.1;

/** Advances portal dwell timer; only triggers teleport after standing strictly inside a lit portal for PORTAL_DWELL_DURATION_SEC. */
export function stepPortalDwell(input: {
  dwellTimer: number;
  inPortal: boolean;
  cooldown: number;
  dt: number;
}): { nextDwellTimer: number; shouldTeleport: boolean; entering: boolean } {
  if (!input.inPortal || input.cooldown > 0) {
    return {
      nextDwellTimer: Math.max(0, input.dwellTimer - input.dt * 2.5),
      shouldTeleport: false,
      entering: false,
    };
  }
  const nextDwell = input.dwellTimer + Math.max(0, input.dt);
  if (nextDwell >= PORTAL_DWELL_DURATION_SEC) {
    return {
      nextDwellTimer: 0,
      shouldTeleport: true,
      entering: false,
    };
  }
  return {
    nextDwellTimer: nextDwell,
    shouldTeleport: false,
    entering: true,
  };
}

export type FriendActionId =
  | 'wave_friend'
  | 'hug'
  | 'high_five'
  | 'gift_flower'
  | 'send_heart'
  | 'dance_together';

export interface FriendActionDef {
  id: FriendActionId;
  label: string;
  symbol: string;
  emote: CharacterEmote;
  particleColor: string;
  verb: string;
  bubbleSelf: string;
  bubbleTarget: string;
}

export const FRIEND_ACTIONS: FriendActionDef[] = [
  { id: 'wave_friend', label: 'Vẫy chào', symbol: '👋', emote: 'wave', particleColor: '#fde047', verb: 'vẫy tay chào', bubbleSelf: 'Chào bạn nha~', bubbleTarget: 'Chào lại nè!' },
  { id: 'hug', label: 'Ôm bạn', symbol: '🤗', emote: 'heart', particleColor: '#fb7185', verb: 'ôm ấm áp', bubbleSelf: 'Ôm cái nào ♥', bubbleTarget: 'Ấm quá đi~' },
  { id: 'high_five', label: 'Đập tay', symbol: '🙌', emote: 'cheer', particleColor: '#38bdf8', verb: 'đập tay vui vẻ với', bubbleSelf: 'Đập tay nào!', bubbleTarget: 'Bốp! Tuyệt vời!' },
  { id: 'gift_flower', label: 'Tặng hoa', symbol: '💐', emote: 'flower', particleColor: '#f472b6', verb: 'tặng bó hoa xinh cho', bubbleSelf: 'Tặng bạn hoa nè ✿', bubbleTarget: 'Cảm ơn nhiều nha!' },
  { id: 'send_heart', label: 'Gửi tim', symbol: '💕', emote: 'heart', particleColor: '#ff4d94', verb: 'gửi tim yêu thương tới', bubbleSelf: 'Gửi tim cho bạn ♥', bubbleTarget: 'Nhận tim rồi nè!' },
  { id: 'dance_together', label: 'Nhảy cùng', symbol: '🎶', emote: 'dance', particleColor: '#a78bfa', verb: 'rủ nhảy múa cùng', bubbleSelf: 'Nhảy cùng mình nào♪', bubbleTarget: 'Quẩy lên thôi♪' },
];

export function getFriendActionDef(id: FriendActionId): FriendActionDef {
  return FRIEND_ACTIONS.find((a) => a.id === id) ?? FRIEND_ACTIONS[0];
}

export const FRIEND_ACTION_TAG = '[Hành động]';

export function formatFriendActionMessage(actionId: FriendActionId, targetName: string): string {
  const def = getFriendActionDef(actionId);
  return `${def.symbol} ${FRIEND_ACTION_TAG} ${def.verb} ${targetName}!`;
}

export function parseFriendActionMessage(text: string): FriendActionDef | null {
  if (!text.includes(FRIEND_ACTION_TAG)) return null;
  for (const def of FRIEND_ACTIONS) {
    if (text.includes(def.verb)) return def;
  }
  return FRIEND_ACTIONS[0];
}

const BABY_CAT_PLAY_PHRASES = [
  'Mèo ơi dễ thương quá!',
  'Meo meo~ lại đây chơi nè!',
  'Xoa đầu bé mèo tí nha ♥',
  'Bé mèo ngoan quá đi!',
  'Cho bé mèo ôm chút nào~',
];

export function pickBabyCatPlayPhrase(roll = Math.random()): string {
  const idx = Math.max(0, Math.min(BABY_CAT_PLAY_PHRASES.length - 1, Math.floor(roll * BABY_CAT_PLAY_PHRASES.length)));
  return BABY_CAT_PLAY_PHRASES[idx];
}

/** True if tile is part of a man-made house wall/interior enclosure or closed door. */
export function isHouseInteriorOrWall(
  tx: number,
  ty: number,
  getBlock: (qx: number, qy: number) => BlockId,
  getWall: (qx: number, qy: number) => WallId
): boolean {
  const b = getBlock(tx, ty);
  if (b === BlockId.DOOR_CLOSED) return true;
  return MANMADE_HOUSE_WALLS.has(getWall(tx, ty));
}

/**
 * Prevents mobs from phasing or wandering into houses:
 * - Solid walls & closed doors block ALL entities.
 * - Non-villager/non-tamed-pet mobs are additionally blocked from entering man-made house walls & open doors.
 */
export function shouldBlockMobEnteringHouseTile(input: {
  kind: MobKind;
  tamed?: boolean;
  tx: number;
  ty: number;
  fromHouseInterior: boolean;
  getBlock: (qx: number, qy: number) => BlockId;
  getWall: (qx: number, qy: number) => WallId;
}): boolean {
  const b = input.getBlock(input.tx, input.ty);
  if (b === BlockId.DOOR_CLOSED) return true;
  // Residents (villagers) and tamed pets (cats/dogs) may pass through open doorways only.
  if (input.kind === 'villager') return false;
  if (input.tamed && (input.kind === 'cat' || input.kind === 'wolf')) return false;
  // Non-resident mobs cannot walk into open doors or man-made house interiors from outside.
  if (b === BlockId.DOOR_OPEN) return true;
  if (!input.fromHouseInterior && MANMADE_HOUSE_WALLS.has(input.getWall(input.tx, input.ty))) {
    return true;
  }
  return false;
}

/** Returns a gentle horizontal steer away from nearby man-made house walls so sheep live freely outside villages. */
export function computeSheepHouseAvoidDir(input: {
  x: number;
  y: number;
  scanRadius?: number;
  getWall: (qx: number, qy: number) => WallId;
}): -1 | 0 | 1 {
  const r = input.scanRadius ?? 10;
  const cx = Math.floor(input.x);
  const cy = Math.floor(input.y) - 1;
  let nearestDx = 0;
  let bestDist = Infinity;
  for (let dx = -r; dx <= r; dx++) {
    if (dx === 0) continue;
    if (MANMADE_HOUSE_WALLS.has(input.getWall(cx + dx, cy)) || MANMADE_HOUSE_WALLS.has(input.getWall(cx + dx, cy - 1))) {
      const ad = Math.abs(dx);
      if (ad < bestDist) {
        bestDist = ad;
        nearestDx = dx;
      }
    }
  }
  if (nearestDx === 0) return 0;
  return nearestDx > 0 ? -1 : 1;
}

export const WOOD_LOG_BLOCKS = new Set<BlockId>([
  BlockId.OAK_LOG,
  BlockId.BIRCH_LOG,
  BlockId.SPRUCE_LOG,
  BlockId.ACACIA_LOG,
  BlockId.CHERRY_LOG,
  BlockId.DARK_OAK_LOG,
  BlockId.MANGROVE_LOG,
]);

export function isWoodLogBlock(b: BlockId): boolean {
  return WOOD_LOG_BLOCKS.has(b);
}

/**
 * Natural forest/biome tree trunks stay pass-through so players can run smoothly past trees.
 * Wood logs placed inside/around houses (with man-made walls) or explicitly placed by the player
 * become solid jump-on blocks so players can climb and stand on them.
 */
export function isPlacedOrHouseLog(input: {
  tx: number;
  ty: number;
  block: BlockId;
  getWall: (qx: number, qy: number) => WallId;
  isPlacedLog?: (qx: number, qy: number) => boolean;
}): boolean {
  if (!WOOD_LOG_BLOCKS.has(input.block)) return false;
  if (input.isPlacedLog?.(input.tx, input.ty)) return true;
  if (MANMADE_HOUSE_WALLS.has(input.getWall(input.tx, input.ty))) return true;
  return false;
}

/**
 * When no hostile monsters are nearby, Iron Golems periodically sit down in one spot
 * to relax peacefully, standing up immediately when threats appear.
 */
export function stepIronGolemIdleRelax(input: {
  hasTarget: boolean;
  sitting: boolean;
  onGround: boolean;
  inWater: boolean;
  sitCooldown: number;
  aiTimer: number;
  dt: number;
  roll?: number;
}): {
  sitting: boolean;
  sitCooldown: number;
  aiTimer: number;
} {
  if (input.hasTarget || input.inWater) {
    return {
      sitting: false,
      sitCooldown: Math.max(input.sitCooldown, 2.8),
      aiTimer: input.aiTimer,
    };
  }
  if (input.sitting) {
    if (!input.onGround) {
      return { sitting: false, sitCooldown: 2.5, aiTimer: 1.5 };
    }
    const nextTimer = input.aiTimer - input.dt;
    if (nextTimer <= 0) {
      return { sitting: false, sitCooldown: 3.4, aiTimer: 2.4 };
    }
    return { sitting: true, sitCooldown: 0, aiTimer: nextTimer };
  }
  const nextCooldown = Math.max(0, input.sitCooldown - input.dt);
  if (input.onGround && nextCooldown <= 0 && (input.roll ?? 0.5) < 0.72) {
    return {
      sitting: true,
      sitCooldown: 0,
      aiTimer: 8.5 + (input.roll ?? 0.5) * 4.5,
    };
  }
  return {
    sitting: false,
    sitCooldown: nextCooldown,
    aiTimer: input.aiTimer,
  };
}

/**
 * Determines whether a villager feels cold outdoors (shivers & shows frost breath).
 * Sheltered indoors or near warm heat sources protects villagers from freezing.
 */
export function isVillagerColdEnvironment(input: {
  dimension?: DimensionId;
  biome: BiomeType;
  season: Season;
  weather: RegionalWeatherKind;
  daylight: number;
  isSheltered: boolean;
  inWater: boolean;
  nearHeatSource: boolean;
  wearingWarmCoat?: boolean;
}): boolean {
  if (input.dimension === 'nether') return false;
  if (input.wearingWarmCoat) return false;
  if (input.nearHeatSource) return false;
  if (input.isSheltered && !input.inWater) return false;

  const coldBiome =
    input.biome === 'snowy_plains' ||
    input.biome === 'ice_spikes' ||
    input.biome === 'mountains' ||
    input.biome === 'taiga' ||
    input.biome === 'old_growth_taiga' ||
    input.biome === 'stony_shore';
  const chillyWeather =
    input.weather === 'snow' ||
    input.weather === 'diamond_frost' ||
    input.weather === 'rain' ||
    input.weather === 'thunder' ||
    input.weather === 'monsoon';
  const coldSeason = input.season === 'winter';
  const coldNight = input.daylight < 0.44 && (coldBiome || chillyWeather);

  if (input.inWater) {
    const wt = evaluateWaterTemperature(input.season, input.daylight);
    if (wt === 'cold' || coldBiome || chillyWeather) return true;
    return false;
  }
  return coldSeason || coldBiome || chillyWeather || coldNight;
}

/**
 * True when a villager should visually wear a warm winter coat & scarf:
 * either during Winter OR whenever they live in a cold biome (even in Spring/Summer/Autumn).
 */
export function shouldVillagerWearWarmCoat(season: Season, biome: BiomeType): boolean {
  if (season === 'winter') return true;
  return (
    biome === 'snowy_plains' ||
    biome === 'ice_spikes' ||
    biome === 'mountains' ||
    biome === 'taiga' ||
    biome === 'old_growth_taiga' ||
    biome === 'stony_shore'
  );
}

/**
 * Smooth spatial distance attenuation for a placed Music Box (Hộp nhạc).
 * Returns 1 within `fullDist` blocks, smoothly fades down to 0 at `maxDist` blocks.
 */
export function computeMusicBoxDistanceVolume(
  playerX: number,
  playerY: number,
  boxX: number,
  boxY: number,
  fullDist = 4,
  maxDist = 26
): number {
  const d = Math.hypot(playerX - boxX, playerY - boxY);
  if (d <= fullDist) return 1;
  if (d >= maxDist) return 0;
  const t = 1 - (d - fullDist) / (maxDist - fullDist);
  return Math.max(0, Math.min(1, t * t));
}

/**
 * Guarantees the AI Bot only casts/sits to fish while firmly standing on solid dry shore
 * (never floating in mid-air above a pond or swimming in water).
 */
export function isValidBotFishingStand(params: {
  onGround: boolean;
  inWater: boolean;
  groundSolid: boolean;
  botY: number;
  standY: number;
}): boolean {
  return (
    params.onGround &&
    !params.inWater &&
    params.groundSolid &&
    Math.abs(params.botY - params.standY) <= 1.25
  );
}

export const LAND_ANIMAL_KINDS = new Set<MobKind>([
  'cow',
  'pig',
  'sheep',
  'chicken',
  'wolf',
  'fox',
  'ocelot',
  'rabbit',
  'panda',
  'polar_bear',
  'camel',
  'frog',
  'horse',
  'donkey',
  'llama',
  'goat',
  'cat',
  'mooshroom',
  'parrot',
  'songbird',
  'squirrel',
  'bee',
  'turtle',
]);

export function isAnimalRainShelterActive(weather: RegionalWeatherKind, kind: MobKind): boolean {
  if (!LAND_ANIMAL_KINDS.has(kind)) return false;
  return (
    weather === 'rain' ||
    weather === 'thunder' ||
    weather === 'monsoon' ||
    weather === 'rainbow_shower'
  );
}

/**
 * Scans near an animal's habitat (`x` and `homeX`) for solid overhead shelter
 * (canopy leaves, cave overhangs, burrows, village awnings, or roofs) so land mobs
 * return to their habitat and shelter cleanly during rainy weather.
 */
export function computeAnimalRainShelterTarget(input: {
  x: number;
  y: number;
  homeX: number;
  width: number;
  height: number;
  getBlock: (tx: number, ty: number) => BlockId;
}): { shelteredNow: boolean; targetX: number | null; dir: -1 | 0 | 1; inBurrowFallback?: boolean } {
  const cx = Math.floor(input.x);
  const headY = Math.floor(input.y - 1);
  const hasRoofAt = (qx: number, qy: number): boolean => {
    if (qx < 1 || qx >= input.width - 1 || qy < 2 || qy >= input.height - 1) return false;
    const body = input.getBlock(qx, qy);
    if (BLOCK_DEFS[body]?.solid) return false;
    for (let dy = 1; dy <= 8; dy++) {
      const above = qy - dy;
      if (above < 0) break;
      const b = input.getBlock(qx, above);
      if (doesBlockWeather(b)) return true;
    }
    return false;
  };

  if (hasRoofAt(cx, headY)) {
    return { shelteredNow: true, targetX: cx + 0.5, dir: 0 };
  }

  let bestX: number | null = null;
  let bestScore = Infinity;
  for (let dx = -24; dx <= 24; dx++) {
    const qx = cx + dx;
    if (hasRoofAt(qx, headY) || hasRoofAt(qx, headY - 1) || hasRoofAt(qx, headY + 1)) {
      const score = Math.abs(dx) * 0.8 + Math.abs(qx - input.homeX) * 0.45;
      if (score < bestScore) {
        bestScore = score;
        bestX = qx + 0.5;
      }
    }
  }

  if (bestX !== null) {
    const diff = bestX - input.x;
    return {
      shelteredNow: Math.abs(diff) <= 0.5,
      targetX: bestX,
      dir: Math.abs(diff) <= 0.5 ? 0 : diff > 0 ? 1 : -1,
    };
  }

  const dxHome = input.homeX - input.x;
  if (Math.abs(dxHome) > 2.2) {
    return {
      shelteredNow: false,
      targetX: input.homeX,
      dir: dxHome > 0 ? 1 : -1,
    };
  }
  // No overhanging tree nearby in open plains/desert: huddle low in home burrow/nest!
  return { shelteredNow: true, targetX: input.homeX, dir: 0, inBurrowFallback: true };
}

export const CUTE_SLEEPABLE_ANIMAL_KINDS = new Set<MobKind>([
  'cow',
  'pig',
  'sheep',
  'chicken',
  'wolf',
  'fox',
  'ocelot',
  'rabbit',
  'panda',
  'polar_bear',
  'camel',
  'frog',
  'horse',
  'donkey',
  'llama',
  'goat',
  'cat',
  'mooshroom',
  'parrot',
  'songbird',
  'squirrel',
  'bee',
  'bat',
  'turtle',
]);

export function shouldAnimalSleep(input: {
  kind: MobKind;
  isNight: boolean;
  season: Season;
  isAngry?: boolean;
  isFleeing?: boolean;
  inWater?: boolean;
  eating?: boolean;
  hasTargetMob?: boolean;
  inLove?: boolean;
  wakeTimer?: number;
  nearDenOrHome?: boolean;
}): boolean {
  if (!CUTE_SLEEPABLE_ANIMAL_KINDS.has(input.kind)) return false;
  if (
    input.isAngry ||
    input.isFleeing ||
    input.inWater ||
    input.eating ||
    input.hasTargetMob ||
    input.inLove ||
    (input.wakeTimer ?? 0) > 0
  ) {
    return false;
  }
  // Polar bears hibernate cozily next to their food-stocked den in winter & also sleep at night
  if (input.kind === 'polar_bear' && input.season === 'winter' && input.nearDenOrHome) {
    return true;
  }
  return input.isNight;
}

export function stepPolarBearWinterStockpile(input: {
  season: Season;
  x: number;
  denX: number;
  currentCount: number;
  maxCount?: number;
  cooldownTimer: number;
  dt: number;
}): {
  activeWinterHabit: boolean;
  dir: -1 | 0 | 1;
  nextCount: number;
  nextCooldown: number;
  addedFood: boolean;
  shouldSleepAtDen: boolean;
} {
  const cap = input.maxCount ?? 6;
  if (input.season !== 'winter') {
    return {
      activeWinterHabit: false,
      dir: 0,
      nextCount: input.currentCount,
      nextCooldown: 0,
      addedFood: false,
      shouldSleepAtDen: false,
    };
  }
  const count = Math.max(0, Math.min(cap, input.currentCount));
  const dx = input.denX - input.x;
  const dist = Math.abs(dx);
  const nextCooldown = Math.max(0, input.cooldownTimer - input.dt);
  if (count >= cap && dist <= 1.65) {
    return {
      activeWinterHabit: true,
      dir: 0,
      nextCount: count,
      nextCooldown,
      addedFood: false,
      shouldSleepAtDen: true,
    };
  }
  if (dist > 1.4) {
    return {
      activeWinterHabit: true,
      dir: dx >= 0 ? 1 : -1,
      nextCount: count,
      nextCooldown,
      addedFood: false,
      shouldSleepAtDen: false,
    };
  }
  if (count < cap && nextCooldown <= 0) {
    return {
      activeWinterHabit: true,
      dir: 0,
      nextCount: count + 1,
      nextCooldown: 2.1,
      addedFood: true,
      shouldSleepAtDen: count + 1 >= cap,
    };
  }
  return {
    activeWinterHabit: true,
    dir: 0,
    nextCount: count,
    nextCooldown,
    addedFood: false,
    shouldSleepAtDen: count >= cap,
  };
}

export function shouldSpawnNightFireflies(input: {
  dimension?: DimensionId;
  season: Season;
  weather: RegionalWeatherKind;
  daylight: number;
}): boolean {
  if (input.dimension === 'nether') return false;
  if (input.daylight >= 0.48) return false;
  if (input.season === 'winter') return false;
  if (
    input.weather === 'thunder' ||
    input.weather === 'monsoon' ||
    input.weather === 'snow' ||
    input.weather === 'diamond_frost' ||
    input.weather === 'sandstorm' ||
    input.weather === 'blizzard'
  ) {
    return false;
  }
  return true;
}

export function getFireflyDensityForBiome(biome: BiomeType, season: Season): number {
  if (season === 'winter') return 0;
  const warmBonus = season === 'summer' ? 1.85 : season === 'spring' ? 1.45 : 1.05;
  if (
    biome === 'forest' ||
    biome === 'birch_forest' ||
    biome === 'dark_forest' ||
    biome === 'flower_forest' ||
    biome === 'cherry_grove' ||
    biome === 'jungle' ||
    biome === 'bamboo_jungle' ||
    biome === 'swamp' ||
    biome === 'mangrove_swamp'
  ) {
    return 1.95 * warmBonus;
  }
  if (biome === 'meadow' || biome === 'plains' || biome === 'sunflower_plains') {
    return 1.15 * warmBonus;
  }
  if (biome === 'snowy_plains' || biome === 'ice_spikes') return 0;
  return 0.55 * warmBonus;
}

// === Prompt #11: Raw Water Sickness, Electric Kettle + Cup, 2-Day Sleepless Fatigue & Crafting Table Grid ===

export const RAW_WATER_SICKNESS_DURATION_SEC = 16;

export function applyRawWaterSicknessState(currentSickTimer = 0): {
  stomachSickTimer: number;
  dizzyBoost: number;
  speedMult: number;
  nauseaSwirlIntensity: number;
} {
  return {
    stomachSickTimer: Math.max(currentSickTimer, RAW_WATER_SICKNESS_DURATION_SEC),
    dizzyBoost: 0.48,
    speedMult: 0.9,
    nauseaSwirlIntensity: 0.72,
  };
}

export function stepStomachSickness(input: {
  timer: number;
  tickTimer: number;
  dt: number;
}): {
  nextTimer: number;
  nextTickTimer: number;
  isSick: boolean;
  shouldCrampTick: boolean;
  speedMult: number;
  dizzyContribution: number;
} {
  if (input.timer <= 0) {
    return {
      nextTimer: 0,
      nextTickTimer: 0,
      isSick: false,
      shouldCrampTick: false,
      speedMult: 1,
      dizzyContribution: 0,
    };
  }
  const nextTimer = Math.max(0, input.timer - input.dt);
  let nextTickTimer = input.tickTimer + input.dt;
  let shouldCrampTick = false;
  if (nextTickTimer >= 3.4) {
    nextTickTimer -= 3.4;
    shouldCrampTick = true;
  }
  return {
    nextTimer,
    nextTickTimer,
    isSick: nextTimer > 0,
    shouldCrampTick,
    speedMult: nextTimer > 0 ? 0.9 : 1,
    dizzyContribution:
      nextTimer > 0
        ? Math.min(0.55, 0.28 + (nextTimer / RAW_WATER_SICKNESS_DURATION_SEC) * 0.27)
        : 0,
  };
}

export const SLEEP_FATIGUE_DAYS = 2;
export const SLEEP_FATIGUE_THRESHOLD_SEC = SLEEP_FATIGUE_DAYS * DAY_LENGTH_SEC;

export function computeSleepFatigueState(input: {
  sleeplessTimeSec: number;
  day: number;
  lastSleptDay: number;
  mode?: GameMode;
}): {
  isFatigued: boolean;
  hasDarkEyeCircles: boolean;
  speedMult: number;
  daysWithoutSleep: number;
} {
  if (input.mode === 'creative') {
    return {
      isFatigued: false,
      hasDarkEyeCircles: false,
      speedMult: 1,
      daysWithoutSleep: 0,
    };
  }
  const byTime = Math.max(0, input.sleeplessTimeSec) / DAY_LENGTH_SEC;
  const byDays = Math.max(0, input.day - input.lastSleptDay);
  const daysWithoutSleep = Math.max(byTime, byDays);
  const isFatigued =
    input.sleeplessTimeSec >= SLEEP_FATIGUE_THRESHOLD_SEC || byDays >= SLEEP_FATIGUE_DAYS;
  return {
    isFatigued,
    hasDarkEyeCircles: isFatigued,
    speedMult: isFatigued ? 0.82 : 1,
    daysWithoutSleep,
  };
}

export const KETTLE_BOIL_DURATION_SEC = 3.5;

export type KettleWaterState = 'empty' | 'raw' | 'boiled';

export function resolveKettleInteractAction(input: {
  kettleWaterState: KettleWaterState;
  isBoiling: boolean;
  nearWater: boolean;
  hasWaterCup: boolean;
  hasWaterBucket?: boolean;
}): {
  action: 'scoop' | 'scoop_bucket' | 'boil' | 'pour' | 'need_water' | 'already_boiling' | 'need_cup';
  nextKettleWaterState: KettleWaterState;
  message: string;
} {
  if (input.isBoiling) {
    return {
      action: 'already_boiling',
      nextKettleWaterState: 'raw',
      message: 'Ấm siêu tốc đang đun sôi nước, vui lòng chờ một lát...',
    };
  }
  if (input.kettleWaterState === 'empty') {
    if (input.hasWaterBucket && !input.nearWater) {
      return {
        action: 'scoop_bucket',
        nextKettleWaterState: 'raw',
        message: 'Đã rót nước từ Xô nước vào Ấm siêu tốc! Nhấn lần nữa để đun sôi.',
      };
    }
    if (input.nearWater) {
      return {
        action: 'scoop',
        nextKettleWaterState: 'raw',
        message: 'Đã múc nước vào Ấm siêu tốc! Nhấn lần nữa để đun sôi.',
      };
    }
    return {
      action: 'need_water',
      nextKettleWaterState: 'empty',
      message: 'Hãy cầm Xô múc nước hoặc đến gần hồ/sông để châm nước vào Ấm siêu tốc!',
    };
  }
  if (input.kettleWaterState === 'raw') {
    return {
      action: 'boil',
      nextKettleWaterState: 'raw',
      message: 'Đang bật Ấm siêu tốc đun sôi nước...',
    };
  }
  // boiled
  if (input.hasWaterCup) {
    return {
      action: 'pour',
      nextKettleWaterState: 'empty',
      message: 'Đã rót nước đun sôi vào Ly đựng nước!',
    };
  }
  return {
    action: 'need_cup',
    nextKettleWaterState: 'boiled',
    message: 'Nước đã sôi! Cần có Ly đựng nước để rót ra uống.',
  };
}

export function stepKettleBoilProgress(
  progress: number,
  dt: number,
  durationSec = KETTLE_BOIL_DURATION_SEC
): { progress: number; finished: boolean } {
  if (progress <= 0) return { progress: 0, finished: false };
  const next = Math.min(1, progress + dt / Math.max(0.5, durationSec));
  return { progress: next, finished: next >= 1 };
}

export interface CraftingTableSlotCell {
  slotIndex: number;
  itemId: string;
  required: number;
  haveAllocated: number;
  missing: number;
}

export interface CraftingMissingItem {
  itemId: string;
  name: string;
  required: number;
  have: number;
  missing: number;
}

export interface CraftingTablePreview {
  slots: (CraftingTableSlotCell | null)[];
  missingItems: CraftingMissingItem[];
  missingTable: boolean;
  canCraftNow: boolean;
  warningText: string | null;
}

const GRID_3X3_LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [3, 5],
  3: [3, 4, 5],
  4: [0, 1, 3, 4],
  5: [1, 3, 4, 5, 7],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 7],
  8: [0, 1, 2, 3, 5, 6, 7, 8],
  9: [0, 1, 2, 3, 4, 5, 6, 7, 8],
};

export function buildCraftingTablePlacement(
  inventory: (ItemStack | null)[],
  recipe: Recipe,
  hasCraftingTable: boolean,
  getName: (id: string) => string = (id) => id
): CraftingTablePreview {
  const slots: (CraftingTableSlotCell | null)[] = new Array(9).fill(null);
  const missingItems: CraftingMissingItem[] = [];
  const remainingHave: Record<string, number> = {};
  for (const ing of recipe.ingredients) {
    if (remainingHave[ing.id] === undefined) {
      remainingHave[ing.id] = countItem(inventory, ing.id);
    }
  }

  for (const ing of recipe.ingredients) {
    const haveTotal = countItem(inventory, ing.id);
    if (haveTotal < ing.count) {
      missingItems.push({
        itemId: ing.id,
        name: getName(ing.id),
        required: ing.count,
        have: haveTotal,
        missing: ing.count - haveTotal,
      });
    }
  }

  const totalUnits = recipe.ingredients.reduce((sum, ing) => sum + ing.count, 0);
  if (totalUnits <= 9 && totalUnits >= 1) {
    const targetIndices = GRID_3X3_LAYOUTS[totalUnits] ?? [0, 1, 2, 3, 4, 5, 6, 7, 8];
    let cursor = 0;
    for (const ing of recipe.ingredients) {
      let avail = remainingHave[ing.id] ?? 0;
      for (let u = 0; u < ing.count && cursor < targetIndices.length; u++) {
        const sIdx = targetIndices[cursor++];
        const alloc = avail > 0 ? 1 : 0;
        if (avail > 0) avail -= 1;
        slots[sIdx] = {
          slotIndex: sIdx,
          itemId: ing.id,
          required: 1,
          haveAllocated: alloc,
          missing: 1 - alloc,
        };
      }
      remainingHave[ing.id] = avail;
    }
  } else {
    const targetIndices =
      GRID_3X3_LAYOUTS[Math.min(9, recipe.ingredients.length)] ?? [0, 1, 2, 3, 4, 5, 6, 7, 8];
    recipe.ingredients.forEach((ing, idx) => {
      if (idx >= targetIndices.length) return;
      const sIdx = targetIndices[idx];
      const avail = remainingHave[ing.id] ?? 0;
      const alloc = Math.min(ing.count, avail);
      remainingHave[ing.id] = Math.max(0, avail - alloc);
      slots[sIdx] = {
        slotIndex: sIdx,
        itemId: ing.id,
        required: ing.count,
        haveAllocated: alloc,
        missing: Math.max(0, ing.count - alloc),
      };
    });
  }

  const missingTable = Boolean(recipe.requiresTable && !hasCraftingTable);
  const canCraftNow = !missingTable && missingItems.length === 0;
  let warningText: string | null = null;
  if (missingTable && missingItems.length > 0) {
    const listStr = missingItems.map((m) => `${m.missing}× ${m.name}`).join(', ');
    warningText = `Cần Bàn chế tạo và thiếu nguyên liệu: ${listStr}`;
  } else if (missingTable) {
    warningText = 'Cần đứng gần Bàn chế tạo để đặt công thức này!';
  } else if (missingItems.length > 0) {
    const listStr = missingItems.map((m) => `${m.missing}× ${m.name}`).join(', ');
    warningText = `Thiếu nguyên liệu: Cần thêm ${listStr}`;
  }

  return {
    slots,
    missingItems,
    missingTable,
    canCraftNow,
    warningText,
  };
}

/**
 * Sky cloud density profile: when weather is dry (not raining/stormy/snowing),
 * render fewer, lighter wispy clouds against a clearer, brighter blue sky.
 */
export interface SkyCloudProfile {
  isPrecip: boolean;
  isStormy: boolean;
  wispyCount: number;
  cumulusCount: number;
  baseAlpha: number;
  wispyAlphaScale: number;
  cumulusAlphaScale: number;
  clearBlueBoost: number;
}

export function getSkyCloudProfile(weather: RegionalWeatherKind, daylight: number): SkyCloudProfile {
  const isStormy = weather === 'rain' || weather === 'thunder' || weather === 'monsoon';
  const isPrecip = isStormy || weather === 'snow' || weather === 'blizzard' || weather === 'rainbow_shower';
  if (isStormy) {
    return {
      isPrecip: true,
      isStormy: true,
      wispyCount: 6,
      cumulusCount: 7,
      baseAlpha: Math.max(0.46, daylight * 0.78),
      wispyAlphaScale: 0.56,
      cumulusAlphaScale: 0.78,
      clearBlueBoost: 0,
    };
  }
  if (isPrecip) {
    return {
      isPrecip: true,
      isStormy: false,
      wispyCount: 5,
      cumulusCount: 5,
      baseAlpha: Math.max(0.32, daylight * 0.68),
      wispyAlphaScale: 0.44,
      cumulusAlphaScale: 0.66,
      clearBlueBoost: 0,
    };
  }
  // Clear dry weather: crisp bright blue sky with very few delicate drifting clouds
  return {
    isPrecip: false,
    isStormy: false,
    wispyCount: 1,
    cumulusCount: 2,
    baseAlpha: Math.max(0.12, daylight * 0.46),
    wispyAlphaScale: 0.22,
    cumulusAlphaScale: 0.42,
    clearBlueBoost: 1,
  };
}

/** Woodland Mansion spawns rarely (~22% of worlds) deep in dark forests. */
export const WOODLAND_MANSION_SPAWN_CHANCE = 0.22;

export function shouldSpawnWoodlandMansion(roll: number): boolean {
  return roll >= 0 && roll < WOODLAND_MANSION_SPAWN_CHANCE;
}

export function isAquaticFishKind(kind: MobKind): boolean {
  return kind === 'cod' || kind === 'salmon' || kind === 'tropical_fish';
}

/** Strict guard so fish only ever spawn submerged inside a real water tile. */
export function isValidWaterFishSpawn(
  getBlock: (tx: number, ty: number) => BlockId,
  tx: number,
  ty: number
): boolean {
  if (!Number.isFinite(tx) || !Number.isFinite(ty)) return false;
  const x = Math.floor(tx);
  const y = Math.floor(ty);
  return getBlock(x, y) === BlockId.WATER;
}

/** Returns true for blocks that physically stop arrows, magic orbs, and Illager sightlines. */
export function isProjectileBlockingBlock(blockId: BlockId): boolean {
  if (blockId === BlockId.DOOR_CLOSED) return true;
  if (blockId === BlockId.DOOR_OPEN || blockId === BlockId.WATER || blockId === BlockId.LAVA) return false;
  return Boolean(BLOCK_DEFS[blockId]?.solid);
}

/**
 * Checks whether a clear line of sight exists between (x0, y0) and (x1, y1)
 * without crossing any solid block or closed house door.
 */
export function hasClearProjectileLineOfSight(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  getBlock: (tx: number, ty: number) => BlockId
): boolean {
  return findProjectileBlockHit(x0, y0, x1, y1, getBlock) === null;
}

/**
 * Swept segment sample from (x0, y0) to (x1, y1) returning the first blocking tile hit,
 * preventing fast arrows/magic bolts from tunneling through 1-block house walls.
 */
export function findProjectileBlockHit(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  getBlock: (tx: number, ty: number) => BlockId
): { tx: number; ty: number; x: number; y: number } | null {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist * 4));
  let lastTx = Number.NaN;
  let lastTy = Number.NaN;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = x0 + dx * t;
    const py = y0 + dy * t;
    const tx = Math.floor(px);
    const ty = Math.floor(py);
    if (tx === lastTx && ty === lastTy) continue;
    lastTx = tx;
    lastTy = ty;
    if (isProjectileBlockingBlock(getBlock(tx, ty))) {
      return { tx, ty, x: px, y: py };
    }
  }
  return null;
}

export const BABY_ANIMAL_MATURE_DAYS = 3;

export function getBabyAnimalRenderScale(mob: Pick<MobEntity, 'kind' | 'isBaby' | 'growthDays' | 'growthProgress'>): number {
  if (!mob.isBaby) return 1;
  if (mob.kind === 'villager') return 0.62;
  const progress = Math.max(
    0,
    Math.min(1, mob.growthProgress ?? ((mob.growthDays ?? 0) / BABY_ANIMAL_MATURE_DAYS))
  );
  // Grows visibly across days/feedings: 0.54 (newborn) -> 0.69 (Day 1) -> 0.85 (Day 2) -> 1.0 (Adult)
  return Number((0.54 + progress * 0.36).toFixed(2));
}

function applyBabyGrowthScale(mob: MobEntity, progress: number) {
  const adultW = mob.adultW ?? Number((mob.w / 0.56).toFixed(2));
  const adultH = mob.adultH ?? Number((mob.h / 0.56).toFixed(2));
  const adultMaxHp = mob.adultMaxHp ?? Math.max(mob.maxHp, Math.round(mob.maxHp / 0.6));
  mob.adultW = adultW;
  mob.adultH = adultH;
  mob.adultMaxHp = adultMaxHp;
  const factor = 0.56 + Math.max(0, Math.min(1, progress)) * 0.44;
  mob.w = Number((adultW * factor).toFixed(2));
  mob.h = Number((adultH * factor).toFixed(2));
  mob.maxHp = Math.max(mob.maxHp, Math.round(adultMaxHp * factor));
  mob.hp = Math.min(mob.maxHp, mob.hp + 2);
}

/**
 * Feeds a baby animal so it grows larger day by day until reaching adulthood (3 stages).
 */
export function feedAndGrowBabyAnimal(
  mob: MobEntity,
  currentDay: number
): { grew: boolean; matured: boolean; growthDays: number; nextScale: number } {
  if (!mob.isBaby || mob.kind === 'villager') {
    return { grew: false, matured: false, growthDays: BABY_ANIMAL_MATURE_DAYS, nextScale: 1 };
  }
  const prevDays = mob.growthDays ?? 0;
  const nextDays = Math.min(BABY_ANIMAL_MATURE_DAYS, prevDays + 1);
  const nextProgress = Math.min(1, Math.max((mob.growthProgress ?? 0) + 0.34, nextDays / BABY_ANIMAL_MATURE_DAYS));
  mob.growthDays = nextDays;
  mob.growthProgress = nextProgress;
  mob.fedOnDay = currentDay;
  mob.petHappyTimer = 1.6;

  if (nextDays >= BABY_ANIMAL_MATURE_DAYS || nextProgress >= 1) {
    const adultW = mob.adultW ?? Number((mob.w / 0.56).toFixed(2));
    const adultH = mob.adultH ?? Number((mob.h / 0.56).toFixed(2));
    const adultMaxHp = mob.adultMaxHp ?? Math.max(mob.maxHp, Math.round(mob.maxHp / 0.6));
    mob.isBaby = false;
    mob.growthDays = BABY_ANIMAL_MATURE_DAYS;
    mob.growthProgress = 1;
    mob.w = adultW;
    mob.h = adultH;
    mob.maxHp = adultMaxHp;
    mob.hp = adultMaxHp;
    mob.breedCooldown = 25;
    return { grew: true, matured: true, growthDays: BABY_ANIMAL_MATURE_DAYS, nextScale: 1 };
  }

  applyBabyGrowthScale(mob, nextProgress);
  return {
    grew: true,
    matured: false,
    growthDays: nextDays,
    nextScale: getBabyAnimalRenderScale(mob),
  };
}

/**
 * Advances baby animal growth when a new day starts (faster if fed, steady natural grazing growth too).
 */
export function advanceBabyAnimalDailyGrowth(
  mob: MobEntity,
  newDay: number
): { matured: boolean; nextScale: number } {
  if (!mob.isBaby || mob.kind === 'villager') {
    return { matured: false, nextScale: 1 };
  }
  // If already fed recently or grazing naturally on the new day, advance 1 daily step!
  const ateRecently = (mob.fedOnDay ?? -1) >= newDay - 1;
  const deltaProgress = ateRecently ? 0.34 : 0.22;
  const nextProgress = Math.min(1, (mob.growthProgress ?? 0) + deltaProgress);
  const nextDays = Math.min(BABY_ANIMAL_MATURE_DAYS, Math.floor(nextProgress * BABY_ANIMAL_MATURE_DAYS + 0.05));
  mob.growthProgress = nextProgress;
  mob.growthDays = nextDays;

  if (nextProgress >= 1 || nextDays >= BABY_ANIMAL_MATURE_DAYS) {
    const adultW = mob.adultW ?? Number((mob.w / 0.56).toFixed(2));
    const adultH = mob.adultH ?? Number((mob.h / 0.56).toFixed(2));
    const adultMaxHp = mob.adultMaxHp ?? Math.max(mob.maxHp, Math.round(mob.maxHp / 0.6));
    mob.isBaby = false;
    mob.growthDays = BABY_ANIMAL_MATURE_DAYS;
    mob.growthProgress = 1;
    mob.w = adultW;
    mob.h = adultH;
    mob.maxHp = adultMaxHp;
    mob.hp = adultMaxHp;
    return { matured: true, nextScale: 1 };
  }

  applyBabyGrowthScale(mob, nextProgress);
  return { matured: false, nextScale: getBabyAnimalRenderScale(mob) };
}

/** Chair seating rule: moving left/right keeps player seated and turns facing; only jump exits. */
export function resolveSeatedChairInput(input: {
  move: number;
  jumpPressed: boolean;
  currentFacing: 1 | -1;
}): { staySeated: boolean; facing: 1 | -1 } {
  const nextFacing: 1 | -1 = input.move > 0 ? 1 : input.move < 0 ? -1 : input.currentFacing;
  return { staySeated: !input.jumpPressed, facing: nextFacing };
}

/** Overworld hostile monsters must only spawn underground beneath solid ceiling rock/dirt. */
export function isUndergroundMonsterSpawnSpot(input: {
  spawnY: number;
  surfaceY: number;
  getBlock: (tx: number, ty: number) => BlockId;
  spawnX: number;
  minDepthBelowSurface?: number;
}): boolean {
  const minDepth = input.minDepthBelowSurface ?? 3;
  if (input.spawnY < input.surfaceY + minDepth) return false;
  // Verify there is solid overhead ceiling within 10 blocks above (true cave/underground pocket, not open sky)
  let solidOverheadCount = 0;
  for (let dy = 2; dy <= 12; dy++) {
    const b = input.getBlock(input.spawnX, input.spawnY - dy);
    if (isBlockSolid(b) && !isDoorTile(b)) {
      solidOverheadCount++;
      if (solidOverheadCount >= 2) return true;
    }
  }
  return false;
}

export function isDoorTile(block: BlockId): boolean {
  return block === BlockId.DOOR_CLOSED || block === BlockId.DOOR_OPEN;
}

/** Ensures animals never spawn inside solid blocks, stuck in doors, or trapped in closed walls. */
export function findSafeAnimalSpawnY(input: {
  x: number;
  preferredY: number;
  worldH: number;
  getBlock: (tx: number, ty: number) => BlockId;
  isFlyer?: boolean;
}): number | null {
  const tx = Math.floor(input.x);
  const startY = Math.max(4, Math.min(input.worldH - 4, Math.round(input.preferredY)));
  if (input.isFlyer) {
    for (let off = 0; off <= 6; off++) {
      for (const y of off === 0 ? [startY] : [startY - off, startY + off]) {
        if (y < 4 || y >= input.worldH - 4) continue;
        const b = input.getBlock(tx, y - 1);
        if (!isBlockSolid(b) && !isDoorTile(b) && b !== BlockId.WATER && b !== BlockId.LAVA) {
          return y;
        }
      }
    }
    return null;
  }
  for (let off = 0; off <= 8; off++) {
    const candidates = off === 0 ? [startY] : [startY - off, startY + off];
    for (const y of candidates) {
      if (y < 4 || y >= input.worldH - 3) continue;
      const ground = input.getBlock(tx, y);
      const body = input.getBlock(tx, y - 1);
      const head = input.getBlock(tx, y - 2);
      if (
        isBlockSolid(ground) &&
        !isDoorTile(ground) &&
        ground !== BlockId.CACTUS &&
        ground !== BlockId.MAGMA_BLOCK &&
        !isBlockSolid(body) &&
        !isDoorTile(body) &&
        body !== BlockId.LAVA &&
        body !== BlockId.WATER &&
        !isBlockSolid(head) &&
        !isDoorTile(head) &&
        head !== BlockId.LAVA
      ) {
        return y;
      }
    }
  }
  return null;
}

/** Prevents rapid left/right jittering when an animal changes wandering/steering direction. */
export function applySmoothedAnimalDir(input: {
  currentDir: -1 | 0 | 1;
  desiredDir: -1 | 0 | 1;
  turnCooldown: number;
  forceImmediate?: boolean;
}): { nextDir: -1 | 0 | 1; nextCooldown: number } {
  if (input.desiredDir === input.currentDir) {
    return { nextDir: input.currentDir, nextCooldown: input.turnCooldown };
  }
  if (input.desiredDir === 0) {
    return { nextDir: 0, nextCooldown: Math.max(0.25, input.turnCooldown) };
  }
  if (!input.forceImmediate && input.currentDir !== 0 && input.turnCooldown > 0) {
    return { nextDir: input.currentDir, nextCooldown: input.turnCooldown };
  }
  return { nextDir: input.desiredDir, nextCooldown: 0.72 };
}

/**
 * Places festive Winter Noel decorations (Christmas tree, gift boxes, snowman, wreaths, twinkling lights)
 * along open exterior plaza tiles of every village when Winter arrives.
 */
export function applyWinterNoelDecorations(
  world: Pick<WorldData, 'width' | 'height' | 'tiles' | 'walls' | 'structures' | 'furnitureStates' | 'winterDecorCoords'>
): number {
  const villages = (world.structures ?? []).filter((s) => s.kind === 'village');
  if (villages.length === 0) return 0;
  if (!world.furnitureStates) world.furnitureStates = {};
  if (!world.winterDecorCoords) world.winterDecorCoords = [];

  const isDoor = (b: BlockId) => b === BlockId.DOOR_CLOSED || b === BlockId.DOOR_OPEN;
  const props: BlockId[] = [
    BlockId.CHRISTMAS_TREE,
    BlockId.GIFT_BOX,
    BlockId.SNOWMAN_DECOR,
    BlockId.CHRISTMAS_WREATH,
  ];
  let placed = 0;

  for (let vi = 0; vi < villages.length; vi++) {
    const v = villages[vi];
    const cx = Math.round(v.x);
    const cy = Math.round(v.y);
    if (world.winterDecorCoords.some((c) => Math.abs(c.x - cx) <= 22)) {
      continue;
    }
    const chosenXs: number[] = [];

    // Scan outward from village center for clean open ground spots not blocking doors or interior rooms
    const offsets: number[] = [0];
    for (let d = 1; d <= 18; d++) offsets.push(d, -d);

    for (const dx of offsets) {
      if (chosenXs.length >= props.length) break;
      const tx = cx + dx;
      if (tx < 2 || tx >= world.width - 2) continue;
      if (chosenXs.some((px) => Math.abs(px - tx) < 3)) continue;

      for (let ty = Math.max(3, cy - 3); ty <= Math.min(world.height - 2, cy + 5); ty++) {
        const idx = ty * world.width + tx;
        const aboveIdx = (ty - 1) * world.width + tx;
        const headIdx = (ty - 2) * world.width + tx;
        const ground = world.tiles[idx] as BlockId;
        const above = world.tiles[aboveIdx] as BlockId;
        const head = world.tiles[headIdx] as BlockId;
        const wallAbove = world.walls ? (world.walls[aboveIdx] as WallId) : WallId.NONE;
        const leftB = world.tiles[(ty - 1) * world.width + (tx - 1)] as BlockId;
        const rightB = world.tiles[(ty - 1) * world.width + (tx + 1)] as BlockId;

        if (
          isBlockSolid(ground) &&
          !isDoor(ground) &&
          ground !== BlockId.WATER &&
          ground !== BlockId.LAVA &&
          above === BlockId.AIR &&
          head === BlockId.AIR &&
          wallAbove === WallId.NONE &&
          !isDoor(leftB) &&
          !isDoor(rightB)
        ) {
          const propId = props[chosenXs.length];
          world.tiles[aboveIdx] = propId;
          world.furnitureStates[`${tx},${ty - 1}`] = propId === BlockId.GIFT_BOX ? (chosenXs.length + vi) % 4 : 0;
          world.winterDecorCoords.push({ x: tx, y: ty - 1, blockId: propId });
          placed++;

          // Hang twinkling Noel lights 2 tiles overhead if open air
          const highIdx = (ty - 3) * world.width + tx;
          if (chosenXs.length === 0 && ty - 3 >= 2 && (world.tiles[highIdx] as BlockId) === BlockId.AIR) {
            world.tiles[highIdx] = BlockId.CHRISTMAS_LIGHTS;
            world.winterDecorCoords.push({ x: tx, y: ty - 3, blockId: BlockId.CHRISTMAS_LIGHTS });
            placed++;
          }
          chosenXs.push(tx);
          break;
        }
      }
    }
  }
  return placed;
}

/**
 * Removes seasonal auto-placed Winter Noel village props when leaving Winter without disturbing player builds.
 */
export function clearWinterNoelDecorations(
  world: Pick<WorldData, 'width' | 'height' | 'tiles' | 'furnitureStates' | 'winterDecorCoords'>
): number {
  const coords = world.winterDecorCoords;
  if (!coords || coords.length === 0) return 0;
  let removed = 0;
  for (const c of coords) {
    if (c.x < 0 || c.x >= world.width || c.y < 0 || c.y >= world.height) continue;
    const idx = c.y * world.width + c.x;
    if ((world.tiles[idx] as BlockId) === c.blockId) {
      world.tiles[idx] = BlockId.AIR;
      if (world.furnitureStates) delete world.furnitureStates[`${c.x},${c.y}`];
      removed++;
    }
  }
  world.winterDecorCoords = [];
  return removed;
}

/**
 * Ensures every village structure on the map has at least one cozy outdoor tea table set
 * ([CHAIR, TABLE(tea-cup state), CHAIR]) without blocking any house doorway.
 */
export function ensureVillageTeaTables(
  world: Pick<WorldData, 'width' | 'height' | 'tiles' | 'walls' | 'structures' | 'furnitureStates' | 'villagePlan'>
): number {
  const villages = (world.structures ?? []).filter((s) => s.kind === 'village');
  if (villages.length === 0) return 0;
  if (!world.furnitureStates) world.furnitureStates = {};

  const isDoor = (b: BlockId) => b === BlockId.DOOR_CLOSED || b === BlockId.DOOR_OPEN;
  const isClearOrReplaceable = (b: BlockId): boolean =>
    b === BlockId.AIR ||
    b === BlockId.TALL_GRASS ||
    b === BlockId.FLOWER_RED ||
    b === BlockId.FLOWER_YELLOW;
  const isCropOrLiquid = (b: BlockId): boolean =>
    b === BlockId.WATER ||
    b === BlockId.LAVA ||
    b === BlockId.FARMLAND ||
    b === BlockId.WHEAT_0 ||
    b === BlockId.WHEAT_1 ||
    b === BlockId.WHEAT_2 ||
    b === BlockId.WHEAT_3 ||
    b === BlockId.CARROT_CROP ||
    b === BlockId.POTATO_CROP;
  let placedTables = 0;

  for (const v of villages) {
    const cx = Math.round(v.x);
    const cy = Math.round(v.y);
    let alreadyHasTeaTable = false;

    for (let tx = Math.max(1, cx - 22); tx <= Math.min(world.width - 2, cx + 22) && !alreadyHasTeaTable; tx++) {
      for (let ty = Math.max(2, cy - 6); ty <= Math.min(world.height - 2, cy + 6); ty++) {
        if ((world.tiles[ty * world.width + tx] as BlockId) === BlockId.TABLE) {
          const key = `${tx},${ty}`;
          if (world.furnitureStates[key] === undefined) {
            world.furnitureStates[key] = 1; // steaming tea cup
          }
          alreadyHasTeaTable = true;
          break;
        }
      }
    }
    if (alreadyHasTeaTable) continue;

    const offsets: number[] = [0];
    for (let d = 1; d <= 24; d++) offsets.push(d, -d);

    const canPlaceAt = (px: number, ty: number, allowInsideWall: boolean): boolean => {
      if (px < 1 || px >= world.width - 1 || ty < 3 || ty >= world.height - 1) return false;
      const ground = world.tiles[ty * world.width + px] as BlockId;
      const above = world.tiles[(ty - 1) * world.width + px] as BlockId;
      const head = world.tiles[(ty - 2) * world.width + px] as BlockId;
      const wallAbove = world.walls ? (world.walls[(ty - 1) * world.width + px] as WallId) : WallId.NONE;
      if (
        !isBlockSolid(ground) ||
        isDoor(ground) ||
        isCropOrLiquid(ground) ||
        !isClearOrReplaceable(above) ||
        !isClearOrReplaceable(head) ||
        (!allowInsideWall && wallAbove !== WallId.NONE)
      ) {
        return false;
      }
      const leftAdj = world.tiles[(ty - 1) * world.width + Math.max(0, px - 1)] as BlockId;
      const rightAdj = world.tiles[(ty - 1) * world.width + Math.min(world.width - 1, px + 1)] as BlockId;
      if (isDoor(leftAdj) || isDoor(rightAdj)) return false;
      return true;
    };

    const tryLayouts: readonly { span: number[]; chairs: number[]; tableOffset: number; allowWall: boolean }[] = [
      { span: [-1, 0, 1], chairs: [-1, 1], tableOffset: 0, allowWall: false },
      { span: [-1, 0], chairs: [-1], tableOffset: 0, allowWall: false },
      { span: [0, 1], chairs: [1], tableOffset: 0, allowWall: false },
      { span: [0], chairs: [], tableOffset: 0, allowWall: false },
      { span: [-1, 0, 1], chairs: [-1, 1], tableOffset: 0, allowWall: true },
      { span: [0], chairs: [], tableOffset: 0, allowWall: true },
    ];

    let done = false;
    for (const layout of tryLayouts) {
      if (done) break;
      for (const dx of offsets) {
        if (done) break;
        const tx = cx + dx;
        if (tx < 2 || tx >= world.width - 2) continue;

        for (let ty = Math.max(3, cy - 6); ty <= Math.min(world.height - 2, cy + 6); ty++) {
          if (!layout.span.every((k) => canPlaceAt(tx + k, ty, layout.allowWall))) continue;
          const tCol = tx + layout.tableOffset;
          const tIdx = (ty - 1) * world.width + tCol;
          world.tiles[tIdx] = BlockId.TABLE;
          world.furnitureStates[`${tCol},${ty - 1}`] = 1;
          if (world.villagePlan) {
            world.villagePlan.push({ x: tCol, y: ty - 1, tile: BlockId.TABLE, wall: WallId.NONE });
          }
          for (const ck of layout.chairs) {
            const cCol = tx + ck;
            world.tiles[(ty - 1) * world.width + cCol] = BlockId.CHAIR;
            if (world.villagePlan) {
              world.villagePlan.push({ x: cCol, y: ty - 1, tile: BlockId.CHAIR, wall: WallId.NONE });
            }
          }
          placedTables++;
          done = true;
          break;
        }
      }
    }
  }
  return placedTables;
}

export const KITE_MIN_HEIGHT = 0.35;
export const KITE_MAX_HEIGHT = 2.4;
export const KITE_DEFAULT_HEIGHT = 1.0;

/** Adjusts active kite flight height smoothly when scrolling the reel wheel or pressing reel buttons. */
export function adjustKiteHeight(current: number, delta: number): number {
  const base = Number.isFinite(current) ? current : KITE_DEFAULT_HEIGHT;
  const next = base + delta;
  return Math.round(Math.max(KITE_MIN_HEIGHT, Math.min(KITE_MAX_HEIGHT, next)) * 100) / 100;
}

/** Prevents switching hotbar slots while the player is actively flying a kite. */
export function canSwitchHotbarSlot(isFlyingKite: boolean): boolean {
  return !isFlyingKite;
}

/** Shared base walking speed for player and AI Bot (slowed gently for cozier pacing). */
export const PLAYER_WALK_SPEED = 4.2;

/** Returns true when the player wears headphones on their head and holds the music phone. */
export function canConnectHeadphones(
  helmetId: string | undefined | null,
  heldItemId: string | undefined | null
): boolean {
  return helmetId === 'headphones' && heldItemId === 'phone';
}

/** Detects a quick double-tap/double-click on screen for switching tracks via Phone + Headphones. */
export function isHeadphoneDoubleTap(
  lastTapAtMs: number,
  nowMs: number,
  lastX: number,
  lastY: number,
  x: number,
  y: number
): boolean {
  if (lastTapAtMs <= 0) return false;
  const dt = nowMs - lastTapAtMs;
  if (dt < 30 || dt > 420) return false;
  return Math.hypot(x - lastX, y - lastY) <= 52;
}

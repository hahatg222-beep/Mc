import { BLOCK_DEFS, ITEM_DEFS, RECIPES, SMELT_RECIPES } from './data';
import {
  AiBotActivity,
  AiBotChatMessage,
  AiBotCommand,
  AiBotConfig,
  AiBotHudSnapshot,
  AiBotIntent,
  AiBotState,
  ArmorSlot,
  BiomeType,
  BlockId,
  CharacterAppearance,
  CharacterEmote,
  CharacterExpression,
  DimensionId,
  ItemStack,
  RegionalWeatherKind,
  Season,
  WallId,
  normalizeCharacterAppearance,
} from './types';
import {
  CACTUS_DAMAGE,
  DROWN_DAMAGE,
  WATER_SPEED_MULT,
  evaluateWaterTemperature,
  getArmorDefense,
  getSoulSandSpeedMult,
  hasClearFishingCastLine,
  shouldMagmaBlockHurt,
  stepOxygenState,
} from './rules';

export const DEFAULT_AI_BOT_CONFIG: AiBotConfig = {
  enabled: true,
  name: 'Mây',
  appearance: {
    gender: 'female',
    skinTone: '#f4cbb0',
    hairStyle: 'ponytail',
    hairColor: '#d97236',
    eyeColor: '#2d936c',
    outfitStyle: 'tunic',
    shirtColor: '#f472b6',
    pantsColor: '#4f46e5',
    accessory: 'flower_crown',
    expression: 'happy',
  },
};

export interface AiBotAffectionTier {
  label: string;
  emoji: string;
  min: number;
  nextMin: number;
  color: string;
}

export const AI_BOT_AFFECTION_TIERS: AiBotAffectionTier[] = [
  { label: 'Xa lạ', emoji: '🌱', min: 0, nextMin: 20, color: '#94a3b8' },
  { label: 'Quen biết', emoji: '😊', min: 20, nextMin: 45, color: '#38bdf8' },
  { label: 'Thân thiết', emoji: '🌟', min: 45, nextMin: 70, color: '#a78bfa' },
  { label: 'Bạn tốt', emoji: '💛', min: 70, nextMin: 90, color: '#fbbf24' },
  { label: 'Tri kỷ', emoji: '💖', min: 90, nextMin: 100, color: '#f472b6' },
];

export const AI_BOT_COMMAND_OPTIONS: Array<{ id: AiBotCommand; label: string; emoji: string }> = [
  { id: 'auto', label: 'Tự do', emoji: '✨' },
  { id: 'follow', label: 'Đi theo', emoji: '🐾' },
  { id: 'cook_food', label: 'Nấu ăn', emoji: '🍳' },
  { id: 'stay', label: 'Ở lại', emoji: '🧍' },
];

export function sanitizeAiBotName(raw?: string | null): string {
  const cleaned = (raw ?? '').trim().replace(/\s+/g, ' ').slice(0, 18);
  return cleaned || 'Mây';
}

export function sanitizeAiBotConfig(raw?: Partial<AiBotConfig> | null): AiBotConfig {
  const enabled = raw ? Boolean(raw.enabled) : DEFAULT_AI_BOT_CONFIG.enabled;
  const name = sanitizeAiBotName(raw?.name ?? DEFAULT_AI_BOT_CONFIG.name);
  const appearance: CharacterAppearance = normalizeCharacterAppearance(
    raw?.appearance ?? DEFAULT_AI_BOT_CONFIG.appearance
  );
  return { enabled, name, appearance };
}

export function createInitialAiBotState(
  config: AiBotConfig,
  spawnX: number,
  spawnY: number
): AiBotState {
  const clean = sanitizeAiBotConfig(config);
  return {
    enabled: clean.enabled,
    name: clean.name,
    appearance: { ...clean.appearance },
    x: spawnX,
    y: spawnY,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: true,
    inWater: false,
    headInWater: false,
    isDiving: false,
    hp: 20,
    maxHp: 20,
    walkCycle: 0,
    swingTimer: 0,
    hitFlash: 0,
    squashX: 1,
    squashY: 1,
    command: 'auto',
    activity: 'follow',
    affection: 32,
    targetX: null,
    targetY: null,
    chopTimer: 0,
    buildTimer: 0,
    houseOriginX: null,
    houseOriginY: null,
    housePlanIndex: 0,
    houseComplete: false,
    woodCollected: 0,
    stoneCollected: 0,
    rawFood: 0,
    cookedFood: 0,
    fishCaught: 0,
    cookTimer: 0,
    fishingActive: false,
    fishingTimer: 0,
    fishingHasBite: false,
    fishingBobberX: spawnX + 2,
    fishingBobberY: spawnY,
    decisionTimer: 1.5,
    hopTimer: 0.8,
    attackCooldown: 0,
    heldItemId: 'wood_axe',
    expression: clean.appearance.expression ?? 'happy',
    emote: 'wave',
    emoteTimer: 2.2,
    chatBubble: `Chào bạn! Mình là ${clean.name}, cùng phiêu lưu nhé!`,
    chatTimer: 4.5,
    chatHistory: [
      {
        id: 'welcome-0',
        sender: 'bot',
        text: `Chào bạn! Mình là ${clean.name}. Cứ nhắn mình nếu cần chặt gỗ, xây nhà, câu cá, đánh quái hay tâm sự nha!`,
        intent: 'greet',
        at: 0,
      },
    ],
    crawling: false,
    sitting: false,
    sleeping: false,
    hunger: 20,
    thirst: 20,
    teaTimer: 0,
    mineBlockTimer: 0,
    forageCooldown: 0,
    lastPlayerInteractAt: 0,
    playerStillTimer: 0,
    lastPlayerX: null,
    lastPlayerY: null,
    curiousTriggered: false,
    sadTriggered: false,
    isSprinting: false,
    isShivering: false,
    shiverLevel: 0,
    isDizzy: false,
    dizzyLevel: 0,
    coldExposureSec: 0,
    coldDamageTimer: 0,
    coldHypothermiaSec: 0,
    coldDamageTickTimer: 0,
    hotExposure: 0,
    coldExposure: 0,
    ambientTempState: 'comfortable',
    ambientTempValue: 50,
    ambientTempIntensity: 0,
    isSheltered: false,
    cryTimer: 0,
    scoldCount: 0,
    rainAskCooldown: 0,
    furnitureCooldown: 0,
    furnitureTargetX: null,
    furnitureTargetY: null,
    furnitureTargetBlockId: null,
    petAnimalCooldown: 0,
    reactionTimer: 0,
    lastActionReactAt: 0,
    oxygen: 10,
    maxOxygen: 10,
    drownTimer: 0,
    fallStartY: null,
    magmaTimer: 0,
    fireTimer: 0,
    cactusTimer: 0,
    hotExposureSec: 0,
    regenTimer: 0,
    rawFoodItemId: null,
    huntingMobId: null,
    campfireKey: null,
    fishingTargetMobId: null,
    armor: { helmet: null, chestplate: null, leggings: null, boots: null },
    breakTargetX: null,
    breakTargetY: null,
    breakTargetBlockId: null,
    breakTargetName: null,
    breakTimer: 0,
    villageGatherTimer: 0,
    villageGatherDone: false,
    attackTargetMobId: null,
    teaPhase: null,
    teaSeatX: null,
    teaSeatY: null,
    teaTableX: null,
    teaTableY: null,
    teaPlayerSeatX: null,
    teaPlayerSeatY: null,
    teaRitualTimer: 0,
    worldThoughtCooldown: 14,
    teaInviteCooldown: 18,
    inventory: [
      { id: 'wood_axe', count: 1 },
      { id: 'wood_pickaxe', count: 1 },
      ...Array(25).fill(null),
    ],
    onLadder: false,
    sleepTargetBedX: null,
    sleepTargetBedY: null,
    craftRequestTargetId: null,
    craftRequestLabel: null,
    craftRequestCount: 1,
    gatherTargetX: null,
    gatherTargetY: null,
    gatherTargetBlockId: null,
    gatherTargetItemId: null,
    gatherTimer: 0,
    gatherReason: null,
    doorOpenTimer: 0,
    doorWaitKey: null,
    replantTargetX: null,
    replantTargetY: null,
    musicListenTimer: 0,
    musicListenDuration: 16,
    musicListenCooldown: 0,
    musicPraiseCooldown: 0,
    lastMusicBoxTrackIdx: -1,
    kiteFlyTimer: 0,
    kiteFlyDuration: 15,
    kiteCooldown: 0,
  };
}

export function adjustAiBotAffection(current: number, delta: number): number {
  const next = (Number.isFinite(current) ? current : 0) + delta;
  return Math.max(0, Math.min(100, Math.round(next * 10) / 10));
}

export function isAiBotSulking(affection: number): boolean {
  return (Number.isFinite(affection) ? affection : 0) <= 0;
}

export function getAiBotAffectionTier(affection: number): AiBotAffectionTier {
  const val = Math.max(0, Math.min(100, affection));
  let chosen = AI_BOT_AFFECTION_TIERS[0];
  for (const tier of AI_BOT_AFFECTION_TIERS) {
    if (val >= tier.min) chosen = tier;
  }
  return chosen;
}

export function getAiBotActivityLabel(activity: AiBotActivity): string {
  switch (activity) {
    case 'follow':
      return 'Đi theo bạn';
    case 'wander':
      return 'Đang dạo chơi';
    case 'playful_hop':
      return 'Hiếu động tung tăng';
    case 'chop_wood':
      return 'Đang đập gỗ';
    case 'build_house':
      return 'Đang xây nhà gỗ';
    case 'fish':
      return 'Đang câu cá';
    case 'cook_food':
      return 'Đang nấu đồ ăn';
    case 'sleep':
      return 'Đang ngủ ngon';
    case 'shelter_rain':
      return 'Đang trú mưa';
    case 'combat_assist':
      return 'Bảo vệ bạn';
    case 'attack_mob':
      return 'Tấn công mục tiêu';
    case 'tea_together':
      return 'Ngồi uống trà chung';
    case 'pet_animal':
      return 'Vuốt ve động vật';
    case 'interact_furniture':
      return 'Dùng đồ nội thất';
    case 'village_farmer_loot':
      return 'Vào làng lấy nông sản';
    case 'break_block':
      return 'Đang phá khối giúp bạn';
    case 'craft_request':
      return 'Chế tạo theo yêu cầu';
    case 'gather_resource':
      return 'Đang tìm nguyên liệu';
    case 'emote_interact':
      return 'Tương tác vui vẻ';
    case 'listen_music':
      return 'Ngồi nghe nhạc chill';
    case 'fly_kite':
      return 'Đang đứng thả diều';
    case 'stay':
      return 'Đang đứng chờ';
  }
}

export function isBotWoodLogBlock(b: BlockId): boolean {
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

export function isBotTreeCanopyBlock(b: BlockId): boolean {
  return (
    b === BlockId.OAK_LEAVES ||
    b === BlockId.BIRCH_LEAVES ||
    b === BlockId.SPRUCE_LEAVES ||
    b === BlockId.ACACIA_LEAVES ||
    b === BlockId.CHERRY_LEAVES ||
    b === BlockId.DARK_OAK_LEAVES ||
    b === BlockId.MANGROVE_LEAVES ||
    b === BlockId.RED_MUSHROOM_BLOCK ||
    b === BlockId.BROWN_MUSHROOM_BLOCK
  );
}

export function isBotSolidCoverBlock(b: BlockId): boolean {
  return (
    b === BlockId.OAK_PLANKS ||
    b === BlockId.COBBLESTONE ||
    b === BlockId.STONE ||
    b === BlockId.DIRT ||
    isBotTreeCanopyBlock(b) ||
    b === BlockId.SANDSTONE ||
    b === BlockId.SNOW_BLOCK ||
    b === BlockId.TERRACOTTA ||
    b === BlockId.BRICK ||
    b === BlockId.QUARTZ_BLOCK
  );
}

export function isBotPassableTile(b: BlockId): boolean {
  return (
    b === BlockId.AIR ||
    b === BlockId.WATER ||
    b === BlockId.TALL_GRASS ||
    b === BlockId.FLOWER_RED ||
    b === BlockId.FLOWER_YELLOW ||
    b === BlockId.DOOR_OPEN ||
    b === BlockId.TORCH ||
    b === BlockId.LANTERN ||
    isBotWoodLogBlock(b)
  );
}

export interface HousePlanBlock {
  x: number;
  y: number;
  tile: BlockId;
  wall?: WallId;
}

/**
 * Generates a prettier, spacious 9x6 cozy gabled cottage block plan centered at originX
 * with floor directly at groundY. Uses ZERO interior BlockId.GLASS blocks inside rooms!
 */
export function getAiBotHousePlan(originX: number, groundY: number): HousePlanBlock[] {
  const ox = Math.floor(originX);
  const gy = Math.floor(groundY);
  const plan: HousePlanBlock[] = [];

  // 1. Stone foundation beneath & warm oak plank floor (x: -4..+4)
  for (let dx = -4; dx <= 4; dx++) {
    plan.push({ x: ox + dx, y: gy + 1, tile: BlockId.COBBLESTONE });
    plan.push({ x: ox + dx, y: gy, tile: BlockId.OAK_PLANKS, wall: WallId.BIRCH_PLANKS });
  }
  // 2. Cozy bright Birch interior background walls + clean airy interior (contrasts with outer oak trim!)
  for (let dy = 1; dy <= 4; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      plan.push({ x: ox + dx, y: gy - dy, tile: BlockId.AIR, wall: WallId.BIRCH_PLANKS });
    }
  }
  // 3. Left & right timber corner walls + front door + single exterior right window
  for (let dy = 1; dy <= 4; dy++) {
    plan.push({
      x: ox - 4,
      y: gy - dy,
      tile: dy <= 2 ? BlockId.DOOR_CLOSED : BlockId.OAK_LOG,
      wall: WallId.BIRCH_PLANKS,
    });
    plan.push({
      x: ox + 4,
      y: gy - dy,
      tile: dy === 2 ? BlockId.GLASS : BlockId.OAK_LOG,
      wall: WallId.BIRCH_PLANKS,
    });
  }
  // 4. Layered cozy gabled roof overhang with warm chimney
  for (let dx = -5; dx <= 5; dx++) {
    plan.push({ x: ox + dx, y: gy - 5, tile: BlockId.OAK_PLANKS });
  }
  for (let dx = -3; dx <= 3; dx++) {
    plan.push({ x: ox + dx, y: gy - 6, tile: BlockId.OAK_PLANKS });
  }
  for (let dx = -1; dx <= 1; dx++) {
    plan.push({ x: ox + dx, y: gy - 7, tile: BlockId.BRICK });
  }
  // Chimney rising on right slope
  plan.push({ x: ox + 2, y: gy - 7, tile: BlockId.CHIMNEY });
  plan.push({ x: ox + 2, y: gy - 8, tile: BlockId.CHIMNEY });

  // 5. Complete cozy furnishings inside with TWO separate beds (player & Bot sleep separately) + flower pots
  plan.push({ x: ox - 5, y: gy - 1, tile: BlockId.FLOWER_POT });
  plan.push({ x: ox + 5, y: gy - 1, tile: BlockId.FLOWER_POT });
  plan.push({ x: ox - 3, y: gy - 1, tile: BlockId.BED, wall: WallId.BIRCH_PLANKS });
  plan.push({ x: ox - 2, y: gy - 1, tile: BlockId.SOFA, wall: WallId.BIRCH_PLANKS });
  plan.push({ x: ox - 1, y: gy - 1, tile: BlockId.CRAFTING_TABLE, wall: WallId.BIRCH_PLANKS });
  plan.push({ x: ox, y: gy - 1, tile: BlockId.TABLE, wall: WallId.BIRCH_PLANKS });
  plan.push({ x: ox, y: gy - 3, tile: BlockId.PAINTING, wall: WallId.BIRCH_PLANKS });
  plan.push({ x: ox + 1, y: gy - 1, tile: BlockId.FURNACE, wall: WallId.BIRCH_PLANKS });
  plan.push({ x: ox + 2, y: gy - 1, tile: BlockId.CHEST, wall: WallId.BIRCH_PLANKS });
  plan.push({ x: ox + 3, y: gy - 1, tile: BlockId.BED, wall: WallId.BIRCH_PLANKS });
  plan.push({ x: ox - 1, y: gy - 4, tile: BlockId.LANTERN, wall: WallId.BIRCH_PLANKS });
  plan.push({ x: ox + 2, y: gy - 4, tile: BlockId.LANTERN, wall: WallId.BIRCH_PLANKS });
  return plan;
}

export function isProtectedVillageTile(
  tx: number,
  ty: number,
  villagePlan?: ReadonlyArray<{ x: number; y: number }>,
  pad = 0
): boolean {
  if (!villagePlan || villagePlan.length === 0) return false;
  for (let i = 0; i < villagePlan.length; i++) {
    const p = villagePlan[i];
    if (Math.abs(p.x - tx) <= pad && Math.abs(p.y - ty) <= pad) return true;
  }
  return false;
}

export function findNearestTreeTrunkTile(
  getBlock: (tx: number, ty: number) => BlockId,
  originX: number,
  originY: number,
  maxRadius = 24,
  isProtected?: (tx: number, ty: number) => boolean
): { x: number; y: number } | null {
  const ox = Math.floor(originX);
  const oy = Math.floor(originY);
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;

  for (let dx = -maxRadius; dx <= maxRadius; dx++) {
    const tx = ox + dx;
    for (let dy = -8; dy <= 6; dy++) {
      const ty = oy + dy;
      if (isProtected?.(tx, ty)) continue;
      if (!isBotWoodLogBlock(getBlock(tx, ty))) continue;
      // Avoid chopping trunks deep inside a closed house (has plank wall/floor directly underneath)
      const below = getBlock(tx, ty + 1);
      if (below === BlockId.OAK_PLANKS || below === BlockId.COBBLESTONE) continue;
      // Prefer the base log of the tree so felling tips the whole trunk physically
      let baseY = ty;
      for (let step = 0; step < 8; step++) {
        const lower = getBlock(tx, baseY + 1);
        if (isBotWoodLogBlock(lower) && !isProtected?.(tx, baseY + 1)) baseY += 1;
        else break;
      }
      const d = Math.hypot(dx, baseY - oy);
      if (d < bestDist) {
        bestDist = d;
        best = { x: tx, y: baseY };
      }
    }
  }
  return best;
}

const BOT_TREE_REPLANT_SOILS = new Set<BlockId>([
  BlockId.GRASS,
  BlockId.DIRT,
  BlockId.PODZOL,
  BlockId.SNOW_GRASS,
  BlockId.MUD,
]);

const BOT_TREE_DROP_IDS = new Set<string>([
  'oak_log',
  'birch_log',
  'spruce_log',
  'acacia_log',
  'dark_oak_log',
  'cherry_log',
  'mangrove_log',
  'sapling',
  'apple',
  'pinecone',
  'stick',
]);

export function findTreeSoilReplantPos(
  tx: number,
  baseY: number,
  getBlock: (x: number, y: number) => BlockId
): { x: number; y: number } | null {
  const cx = Math.floor(tx);
  const startY = Math.floor(baseY);
  for (let y = startY; y <= startY + 5; y++) {
    const soil = getBlock(cx, y);
    if (BOT_TREE_REPLANT_SOILS.has(soil)) {
      const above = getBlock(cx, y - 1);
      if (above === BlockId.AIR || isBotWoodLogBlock(above)) {
        return { x: cx, y: y - 1 };
      }
    }
  }
  return null;
}

export function findNearestBotTreeDrop<T extends { x: number; y: number; age: number; item: { id: string; count: number } }>(
  drops: ReadonlyArray<T>,
  botX: number,
  botY: number,
  maxDist = 14
): T | null {
  let best: T | null = null;
  let bestD = Infinity;
  for (const d of drops) {
    if (d.age <= 0.18 || !BOT_TREE_DROP_IDS.has(d.item.id)) continue;
    const dist = Math.hypot(d.x - botX, d.y - botY);
    if (dist <= maxDist && dist < bestD) {
      bestD = dist;
      best = d;
    }
  }
  return best;
}

export function shouldBotWaitForTeaPlayer(params: {
  teaPhase: AiBotState['teaPhase'];
  playerSitting: boolean;
  playerDistToSeat: number;
  playerDistToTable: number;
}): { waitPatiently: boolean; shouldStartPouring: boolean } {
  if (params.teaPhase !== 'waiting_player') {
    return { waitPatiently: false, shouldStartPouring: false };
  }
  if (params.playerSitting && (params.playerDistToSeat <= 3.6 || params.playerDistToTable <= 4.4)) {
    return { waitPatiently: false, shouldStartPouring: true };
  }
  return { waitPatiently: true, shouldStartPouring: false };
}

export function findNearestWaterFishingSpot(
  getBlock: (tx: number, ty: number) => BlockId,
  originX: number,
  originY: number,
  maxRadius = 26
): { standX: number; standY: number; bobberX: number; bobberY: number } | null {
  const ox = Math.floor(originX);
  const oy = Math.floor(originY);
  let best: { standX: number; standY: number; bobberX: number; bobberY: number } | null = null;
  let bestDist = Infinity;

  for (let dx = -maxRadius; dx <= maxRadius; dx++) {
    const wx = ox + dx;
    for (let dy = -6; dy <= 8; dy++) {
      const wy = oy + dy;
      if (getBlock(wx, wy) !== BlockId.WATER) continue;
      if (getBlock(wx, wy - 1) === BlockId.WATER) continue; // surface water tile only
      // Find dry bank tile next to water surface (1..3 tiles away)
      for (const dir of [-1, 1]) {
        for (let step = 1; step <= 2; step++) {
          const sx = wx + dir * step;
          for (let sy = wy - 1; sy <= wy + 1; sy++) {
            const ground = getBlock(sx, sy);
            const head1 = getBlock(sx, sy - 1);
            const head2 = getBlock(sx, sy - 2);
            if (
              ground !== BlockId.AIR &&
              ground !== BlockId.WATER &&
              Boolean(BLOCK_DEFS[ground]?.solid) &&
              isBotPassableTile(head1) &&
              isBotPassableTile(head2)
            ) {
              const dist = Math.hypot(sx - originX, sy - originY);
              if (dist < bestDist) {
                const bx = wx + 0.5 - dir * 0.4;
                const by = wy + 0.15;
                const rodX = sx + 0.5;
                const rodY = sy - 0.88;
                if (!hasClearFishingCastLine(rodX, rodY, bx, by, (qx, qy) => Boolean(BLOCK_DEFS[getBlock(qx, qy)]?.solid))) {
                  continue;
                }
                bestDist = dist;
                best = {
                  standX: sx + 0.5,
                  standY: sy,
                  bobberX: bx,
                  bobberY: by,
                };
              }
            }
          }
        }
      }
    }
  }
  return best;
}

export function findNearestRainShelterSpot(
  getBlock: (tx: number, ty: number) => BlockId,
  originX: number,
  originY: number,
  maxRadius = 26
): { x: number; y: number; isTreeCanopy?: boolean } | null {
  const ox = Math.floor(originX);
  const oy = Math.floor(originY);
  let best: { x: number; y: number; isTreeCanopy?: boolean } | null = null;
  let bestDist = Infinity;

  for (let dx = -maxRadius; dx <= maxRadius; dx++) {
    const tx = ox + dx;
    for (let dy = -7; dy <= 7; dy++) {
      const ty = oy + dy;
      const floor = getBlock(tx, ty);
      if (floor === BlockId.AIR || floor === BlockId.WATER || floor === BlockId.LAVA) continue;
      if (!BLOCK_DEFS[floor]?.solid) continue;
      const head1 = getBlock(tx, ty - 1);
      const head2 = getBlock(tx, ty - 2);
      if (head1 === BlockId.WATER || head2 === BlockId.WATER || head1 === BlockId.LAVA || head2 === BlockId.LAVA) continue;
      const head1Ok = isBotPassableTile(head1) || !BLOCK_DEFS[head1]?.solid;
      const head2Ok = isBotPassableTile(head2) || isBotTreeCanopyBlock(head2) || !BLOCK_DEFS[head2]?.solid;
      if (!head1Ok || !head2Ok) continue;
      // Check overhead roof or tree canopy within 2..11 blocks above
      let covered = false;
      let isTreeCanopy = false;
      for (let h = 2; h <= 11; h++) {
        const overhead = getBlock(tx, ty - h);
        if (isBotTreeCanopyBlock(overhead)) {
          covered = true;
          isTreeCanopy = true;
          break;
        }
        if (isBotSolidCoverBlock(overhead)) {
          covered = true;
          break;
        }
      }
      if (!covered) continue;
      const dist = Math.hypot(dx, dy);
      if (dist < bestDist) {
        bestDist = dist;
        best = { x: tx + 0.5, y: ty, isTreeCanopy };
      }
    }
  }
  return best;
}

function isBotTerrainGroundBlock(b: BlockId): boolean {
  if (
    b === BlockId.AIR ||
    b === BlockId.WATER ||
    b === BlockId.LAVA ||
    b === BlockId.TALL_GRASS ||
    b === BlockId.FLOWER_RED ||
    b === BlockId.FLOWER_YELLOW ||
    b === BlockId.SAPLING ||
    b === BlockId.BAMBOO ||
    b === BlockId.CACTUS ||
    b === BlockId.OAK_LEAVES ||
    b === BlockId.BIRCH_LEAVES ||
    b === BlockId.SPRUCE_LEAVES ||
    b === BlockId.ACACIA_LEAVES ||
    b === BlockId.CHERRY_LEAVES ||
    b === BlockId.DARK_OAK_LEAVES ||
    b === BlockId.MANGROVE_LEAVES ||
    b === BlockId.RED_MUSHROOM_BLOCK ||
    b === BlockId.BROWN_MUSHROOM_BLOCK ||
    b === BlockId.MUSHROOM_STEM ||
    b === BlockId.TORCH ||
    b === BlockId.LANTERN ||
    isBotWoodLogBlock(b)
  ) {
    return false;
  }
  return true;
}

export function findNearestHouseBuildSpot(
  getBlock: (tx: number, ty: number) => BlockId,
  originX: number,
  originY: number,
  preferredOffset = 6
): { x: number; y: number } {
  const ox = Math.floor(originX);
  const oy = Math.floor(originY);
  const baseOff = Math.max(4, Math.min(8, Math.floor(preferredOffset)));
  const candidateOffsets = [baseOff, baseOff - 1, baseOff + 1, baseOff + 2, baseOff + 4, baseOff + 6, baseOff + 8];
  for (const off of candidateOffsets) {
    if (off < 4) continue;
    for (const side of [1, -1]) {
      const cx = ox + side * off;
      let groundY: number | null = null;
      for (let y = oy - 7; y <= oy + 8; y++) {
        const b = getBlock(cx, y);
        const above = getBlock(cx, y - 1);
        if (isBotTerrainGroundBlock(b) && !isBotTerrainGroundBlock(above) && above !== BlockId.WATER && above !== BlockId.LAVA) {
          groundY = y;
          break;
        }
      }
      if (groundY === null) continue;
      // Ensure footprint is dry and has no water/lava hazards
      let dryOk = true;
      for (let dx = -3; dx <= 3; dx++) {
        const fb = getBlock(cx + dx, groundY);
        const above1 = getBlock(cx + dx, groundY - 1);
        const above2 = getBlock(cx + dx, groundY - 2);
        if (fb === BlockId.WATER || fb === BlockId.LAVA || above1 === BlockId.WATER || above2 === BlockId.WATER) {
          dryOk = false;
          break;
        }
      }
      if (dryOk) {
        return { x: cx, y: groundY };
      }
    }
  }
  return { x: ox + baseOff, y: oy };
}

export const BOT_INVENTORY_SIZE = 27;

export function createStarterBotInventory(): (ItemStack | null)[] {
  const slots: (ItemStack | null)[] = Array(BOT_INVENTORY_SIZE).fill(null);
  slots[0] = { id: 'wood_axe', count: 1 };
  slots[1] = { id: 'wood_pickaxe', count: 1 };
  return slots;
}

export function ensureBotInventory(bot: { inventory?: (ItemStack | null)[] | null }): (ItemStack | null)[] {
  if (!Array.isArray(bot.inventory) || bot.inventory.length === 0) {
    bot.inventory = createStarterBotInventory();
  }
  while (bot.inventory.length < BOT_INVENTORY_SIZE) {
    bot.inventory.push(null);
  }
  return bot.inventory;
}

export function countBotInventoryItem(inv: ReadonlyArray<ItemStack | null> | null | undefined, itemId: string): number {
  if (!inv) return 0;
  let total = 0;
  for (const s of inv) {
    if (s && s.id === itemId && s.count > 0) total += s.count;
  }
  return total;
}

export function addBotInventoryItem(inv: (ItemStack | null)[], itemId: string, count: number): number {
  let rem = Math.max(0, Math.floor(count));
  if (rem <= 0) return 0;
  const maxStack = ITEM_DEFS[itemId]?.maxStack ?? 64;
  for (let i = 0; i < inv.length && rem > 0; i++) {
    const s = inv[i];
    if (s && s.id === itemId && s.count < maxStack) {
      const add = Math.min(rem, maxStack - s.count);
      s.count += add;
      rem -= add;
    }
  }
  for (let i = 0; i < inv.length && rem > 0; i++) {
    if (!inv[i]) {
      const add = Math.min(rem, maxStack);
      inv[i] = { id: itemId, count: add };
      rem -= add;
    }
  }
  return rem;
}

export function consumeBotInventoryItem(inv: (ItemStack | null)[], itemId: string, count: number): boolean {
  const need = Math.max(0, Math.floor(count));
  if (need <= 0) return true;
  if (countBotInventoryItem(inv, itemId) < need) return false;
  let rem = need;
  for (let i = 0; i < inv.length && rem > 0; i++) {
    const s = inv[i];
    if (s && s.id === itemId && s.count > 0) {
      const take = Math.min(rem, s.count);
      s.count -= take;
      rem -= take;
      if (s.count <= 0) inv[i] = null;
    }
  }
  return true;
}

export function summarizeBotInventory(inv: ReadonlyArray<ItemStack | null> | null | undefined): ItemStack[] {
  if (!inv) return [];
  const totals = new Map<string, number>();
  for (const s of inv) {
    if (!s || s.count <= 0) continue;
    totals.set(s.id, (totals.get(s.id) ?? 0) + s.count);
  }
  return Array.from(totals.entries()).map(([id, count]) => ({ id, count }));
}

export function syncBotCollectedCountersFromInventory(
  bot: Pick<AiBotState, 'inventory' | 'woodCollected' | 'stoneCollected'>
): void {
  const inv = ensureBotInventory(bot);
  const woodIds = [
    'oak_log',
    'birch_log',
    'spruce_log',
    'acacia_log',
    'cherry_log',
    'dark_oak_log',
    'mangrove_log',
    'oak_planks',
  ];
  const stoneIds = ['cobblestone', 'stone', 'brick', 'stone_bricks', 'sandstone', 'deepslate'];
  let woodTotal = 0;
  for (const id of woodIds) woodTotal += countBotInventoryItem(inv, id);
  let stoneTotal = 0;
  for (const id of stoneIds) stoneTotal += countBotInventoryItem(inv, id);
  bot.woodCollected = woodTotal;
  bot.stoneCollected = stoneTotal;
}

const TOOL_TIER_RANK: Record<string, number> = {
  wood: 1,
  gold: 2,
  stone: 3,
  iron: 4,
  diamond: 5,
};

export function getRequiredToolForBlock(blockId: BlockId): 'pickaxe' | 'axe' | 'shovel' | null {
  const def = BLOCK_DEFS[blockId];
  if (def?.tool === 'pickaxe' || def?.tool === 'axe' || def?.tool === 'shovel') {
    return def.tool;
  }
  if (isBotWoodLogBlock(blockId) || blockId === BlockId.OAK_PLANKS || blockId === BlockId.DOOR_CLOSED) {
    return 'axe';
  }
  if (
    blockId === BlockId.STONE ||
    blockId === BlockId.COBBLESTONE ||
    blockId === BlockId.MOSSY_COBBLESTONE ||
    blockId === BlockId.BRICK ||
    blockId === BlockId.STONE_BRICKS ||
    blockId === BlockId.DEEPSLATE ||
    blockId === BlockId.COAL_ORE ||
    blockId === BlockId.COPPER_ORE ||
    blockId === BlockId.IRON_ORE ||
    blockId === BlockId.GOLD_ORE ||
    blockId === BlockId.DIAMOND_ORE ||
    blockId === BlockId.EMERALD_ORE ||
    blockId === BlockId.LAPIS_ORE ||
    blockId === BlockId.REDSTONE_ORE
  ) {
    return 'pickaxe';
  }
  return null;
}

export function selectBestBotTool(
  inv: ReadonlyArray<ItemStack | null> | null | undefined,
  kind: 'pickaxe' | 'axe' | 'shovel' | 'sword'
): string {
  let bestId = kind === 'sword' ? 'wood_sword' : kind === 'shovel' ? 'wood_shovel' : `wood_${kind}`;
  let bestRank = 0;
  if (inv) {
    for (const s of inv) {
      if (!s || s.count <= 0) continue;
      const def = ITEM_DEFS[s.id];
      if (def?.toolKind === kind) {
        const rank = TOOL_TIER_RANK[def.tier ?? 'wood'] ?? 1;
        if (rank > bestRank) {
          bestRank = rank;
          bestId = s.id;
        }
      }
    }
  }
  return bestId;
}

export function isClimbableBlock(b: BlockId): boolean {
  return b === BlockId.LADDER || b === BlockId.BAMBOO || Boolean(BLOCK_DEFS[b]?.climbable);
}

export function isEntityOnLadderTile(
  x: number,
  y: number,
  getBlock: (tx: number, ty: number) => BlockId,
  includeTopSupport = false
): boolean {
  const footTy = Math.floor(y - 0.15);
  const bodyTy = Math.floor(y - 0.95);
  const belowTy = Math.floor(y + 0.18);
  for (const qx of [Math.floor(x - 0.2), Math.floor(x), Math.floor(x + 0.2)]) {
    if (isClimbableBlock(getBlock(qx, footTy)) || isClimbableBlock(getBlock(qx, bodyTy))) {
      return true;
    }
    if (includeTopSupport && isClimbableBlock(getBlock(qx, belowTy))) {
      return true;
    }
  }
  return false;
}

export function findNearestLadderColumn(
  getBlock: (tx: number, ty: number) => BlockId,
  startX: number,
  startY: number,
  targetY: number,
  maxHorizontal = 24
): { tileX: number; x: number } | null {
  const sx = Math.floor(startX);
  const sy = Math.floor(startY - 0.2);
  const tyGoal = Math.floor(targetY - 0.2);
  const goingUp = tyGoal < sy;
  const minCheckY = Math.min(sy, tyGoal) - 2;
  const maxCheckY = Math.max(sy, tyGoal) + 2;
  let best: { tileX: number; x: number; dist: number } | null = null;

  for (let dx = -maxHorizontal; dx <= maxHorizontal; dx++) {
    const col = sx + dx;
    let climbTiles = 0;
    let hasEntryNearBot = false;
    let hasReachTowardGoal = false;
    for (let y = minCheckY; y <= maxCheckY; y++) {
      if (isClimbableBlock(getBlock(col, y))) {
        climbTiles += 1;
        if (Math.abs(y - sy) <= 2) hasEntryNearBot = true;
        if (goingUp ? y <= tyGoal + 1 : y >= tyGoal - 1) hasReachTowardGoal = true;
      }
    }
    if (climbTiles >= 2 && (hasEntryNearBot || hasReachTowardGoal)) {
      const dist = Math.abs(col + 0.5 - startX);
      if (!best || dist < best.dist) {
        best = { tileX: col, x: col + 0.5, dist };
      }
    }
  }
  return best ? { tileX: best.tileX, x: best.x } : null;
}

export function stepAiBotLadderMovement(params: {
  botX: number;
  botY: number;
  targetX: number;
  targetY: number;
  onLadderTile: boolean;
  moveSpeed: number;
}): { onLadder: boolean; vx: number; vy: number; climbingDir: -1 | 0 | 1 } {
  if (!params.onLadderTile) {
    return { onLadder: false, vx: 0, vy: 0, climbingDir: 0 };
  }
  const dy = params.targetY - params.botY;
  const dx = params.targetX - params.botX;
  if (dy < -0.15) {
    // Climb up cleanly while centering on the ladder column until reaching the upper floor height
    return {
      onLadder: true,
      vx: Math.abs(dx) > 0.25 && Math.abs(dx) < 1.2 ? Math.sign(dx) * 1.4 : 0,
      vy: -5.4,
      climbingDir: -1,
    };
  }
  if (dy > 0.45) {
    // Climb down cleanly
    return {
      onLadder: true,
      vx: Math.abs(dx) > 0.25 && Math.abs(dx) < 1.2 ? Math.sign(dx) * 1.4 : 0,
      vy: 4.8,
      climbingDir: 1,
    };
  }
  // Reached target floor height on ladder: hold vertical & step off horizontally toward targetX
  return {
    onLadder: true,
    vx: Math.abs(dx) > 0.12 ? Math.sign(dx) * Math.max(2.6, params.moveSpeed * 0.92) : 0,
    vy: 0,
    climbingDir: 0,
  };
}

export function getHousePlanTileCost(tile: BlockId): ItemStack | null {
  if (tile === BlockId.AIR) return null;
  switch (tile) {
    case BlockId.OAK_PLANKS:
      return { id: 'oak_planks', count: 1 };
    case BlockId.OAK_LOG:
      return { id: 'oak_log', count: 1 };
    case BlockId.COBBLESTONE:
      return { id: 'cobblestone', count: 1 };
    case BlockId.BRICK:
      return { id: 'brick', count: 1 };
    case BlockId.CHIMNEY:
      return { id: 'chimney', count: 1 };
    case BlockId.DOOR_CLOSED:
      return { id: 'door', count: 1 };
    case BlockId.GLASS:
      return { id: 'glass', count: 1 };
    case BlockId.BED:
      return { id: 'bed', count: 1 };
    case BlockId.SOFA:
      return { id: 'sofa', count: 1 };
    case BlockId.TABLE:
      return { id: 'table', count: 1 };
    case BlockId.CRAFTING_TABLE:
      return { id: 'crafting_table', count: 1 };
    case BlockId.FURNACE:
      return { id: 'furnace', count: 1 };
    case BlockId.CHEST:
      return { id: 'chest', count: 1 };
    case BlockId.LANTERN:
      return { id: 'lantern', count: 1 };
    case BlockId.FLOWER_POT:
      return { id: 'flower_pot', count: 1 };
    case BlockId.PAINTING:
      return { id: 'painting', count: 1 };
    default: {
      const drop = BLOCK_DEFS[tile]?.drop;
      return drop && ITEM_DEFS[drop] ? { id: drop, count: 1 } : null;
    }
  }
}

export const RESOURCE_BLOCKS_FOR_ITEM: Record<string, BlockId[]> = {
  oak_log: [
    BlockId.OAK_LOG,
    BlockId.BIRCH_LOG,
    BlockId.SPRUCE_LOG,
    BlockId.ACACIA_LOG,
    BlockId.CHERRY_LOG,
    BlockId.DARK_OAK_LOG,
    BlockId.MANGROVE_LOG,
  ],
  birch_log: [BlockId.BIRCH_LOG],
  spruce_log: [BlockId.SPRUCE_LOG],
  acacia_log: [BlockId.ACACIA_LOG],
  cherry_log: [BlockId.CHERRY_LOG],
  dark_oak_log: [BlockId.DARK_OAK_LOG],
  mangrove_log: [BlockId.MANGROVE_LOG],
  oak_planks: [
    BlockId.OAK_LOG,
    BlockId.BIRCH_LOG,
    BlockId.SPRUCE_LOG,
    BlockId.ACACIA_LOG,
    BlockId.CHERRY_LOG,
    BlockId.DARK_OAK_LOG,
    BlockId.MANGROVE_LOG,
  ],
  stick: [
    BlockId.OAK_LOG,
    BlockId.BIRCH_LOG,
    BlockId.SPRUCE_LOG,
    BlockId.ACACIA_LOG,
    BlockId.CHERRY_LOG,
    BlockId.DARK_OAK_LOG,
    BlockId.MANGROVE_LOG,
  ],
  cobblestone: [BlockId.STONE, BlockId.COBBLESTONE, BlockId.MOSSY_COBBLESTONE],
  mossy_cobblestone: [BlockId.MOSSY_COBBLESTONE],
  stone: [BlockId.STONE, BlockId.COBBLESTONE],
  deepslate: [BlockId.DEEPSLATE],
  coal: [BlockId.COAL_ORE],
  raw_copper: [BlockId.COPPER_ORE],
  raw_iron: [BlockId.IRON_ORE],
  raw_gold: [BlockId.GOLD_ORE],
  redstone: [BlockId.REDSTONE_ORE],
  lapis: [BlockId.LAPIS_ORE],
  emerald: [BlockId.EMERALD_ORE],
  diamond: [BlockId.DIAMOND_ORE],
  sand: [BlockId.SAND, BlockId.SANDSTONE],
  red_sand: [BlockId.RED_SAND],
  sandstone: [BlockId.SANDSTONE],
  dirt: [BlockId.DIRT, BlockId.GRASS],
  mud: [BlockId.MUD],
  podzol: [BlockId.PODZOL],
  gravel: [BlockId.GRAVEL],
  wool: [BlockId.WOOL],
  packed_ice: [BlockId.PACKED_ICE],
  snow_block: [BlockId.SNOW_BLOCK, BlockId.SNOW_GRASS],
  cactus: [BlockId.CACTUS],
  bamboo: [BlockId.BAMBOO],
  flower_red: [BlockId.FLOWER_RED],
  flower_yellow: [BlockId.FLOWER_YELLOW],
  tall_grass: [BlockId.TALL_GRASS],
  sapling: [BlockId.SAPLING, BlockId.OAK_LEAVES, BlockId.BIRCH_LEAVES, BlockId.SPRUCE_LEAVES, BlockId.CHERRY_LEAVES],
  oak_leaves: [BlockId.OAK_LEAVES],
  cherry_leaves: [BlockId.CHERRY_LEAVES],
  brick: [BlockId.BRICK],
  terracotta: [BlockId.TERRACOTTA],
  netherrack: [BlockId.NETHERRACK],
  soul_sand: [BlockId.SOUL_SAND],
  magma_block: [BlockId.MAGMA_BLOCK],
  obsidian: [BlockId.OBSIDIAN, BlockId.CRYING_OBSIDIAN],
  glowstone_dust: [BlockId.GLOWSTONE],
  quartz: [BlockId.QUARTZ_BLOCK],
  prismarine: [BlockId.PRISMARINE],
  amethyst_block: [BlockId.AMETHYST_BLOCK],
  hay_bale: [BlockId.HAY_BALE],
};

/**
 * Picks the first missing raw crafting ingredient that the bot can actually find in the nearby world
 * (either as a mineable block via RESOURCE_BLOCKS_FOR_ITEM or sheep for wool).
 */
export function pickGatherableMissingMaterial(
  getBlock: (tx: number, ty: number) => BlockId,
  originX: number,
  originY: number,
  missingRaw: ReadonlyArray<{ id: string; count: number }>,
  hasNearbySheep: boolean,
  maxRadius = 56,
  isProtected?: (tx: number, ty: number) => boolean
): { itemId: string; blockTarget: { x: number; y: number; blockId: BlockId } | null; useSheep: boolean } | null {
  for (const miss of missingRaw) {
    const found = findNearestResourceBlockForBot(getBlock, originX, originY, miss.id, maxRadius, isProtected);
    if (found) {
      return { itemId: miss.id, blockTarget: found, useSheep: false };
    }
    if (miss.id === 'wool' && hasNearbySheep) {
      return { itemId: 'wool', blockTarget: null, useSheep: true };
    }
  }
  return null;
}

export function findNearestResourceBlockForBot(
  getBlock: (tx: number, ty: number) => BlockId,
  originX: number,
  originY: number,
  wantedItemId: string,
  maxRadius = 28,
  isProtected?: (tx: number, ty: number) => boolean
): { x: number; y: number; blockId: BlockId } | null {
  const candidates = RESOURCE_BLOCKS_FOR_ITEM[wantedItemId];
  if (!candidates || candidates.length === 0) return null;
  const wantedSet = new Set(candidates);
  const ox = Math.floor(originX);
  const oy = Math.floor(originY);
  let best: { x: number; y: number; blockId: BlockId; dist: number } | null = null;

  for (let dx = -maxRadius; dx <= maxRadius; dx++) {
    const tx = ox + dx;
    for (let dy = -12; dy <= 14; dy++) {
      const ty = oy + dy;
      if (isProtected?.(tx, ty)) continue;
      const b = getBlock(tx, ty);
      if (!wantedSet.has(b)) continue;
      // Avoid breaking player/bot/villager houses when foraging wood/cobblestone
      if (isBotWoodLogBlock(b) || b === BlockId.COBBLESTONE) {
        const below = getBlock(tx, ty + 1);
        const above = getBlock(tx, ty - 1);
        if (
          below === BlockId.OAK_PLANKS ||
          above === BlockId.OAK_PLANKS ||
          below === BlockId.BED ||
          above === BlockId.DOOR_CLOSED
        ) {
          continue;
        }
      }
      const dist = Math.hypot(tx + 0.5 - originX, ty + 0.5 - originY);
      if (!best || dist < best.dist) {
        best = { x: tx, y: ty, blockId: b, dist };
      }
    }
  }
  return best ? { x: best.x, y: best.y, blockId: best.blockId } : null;
}

export interface CraftPlanStep {
  kind: 'craft' | 'smelt';
  recipeId?: string;
  outputId: string;
  outputCount: number;
  times: number;
  requiresTable: boolean;
}

export interface BotCraftPlanResult {
  targetItemId: string;
  targetCount: number;
  canCraftNow: boolean;
  steps: CraftPlanStep[];
  missingRaw: ItemStack[];
  usedFromInventory: ItemStack[];
  requiresTable: boolean;
  requiresFurnace: boolean;
}

const WOOD_LOG_ALIASES = ['oak_log', 'birch_log', 'spruce_log', 'acacia_log', 'cherry_log', 'dark_oak_log', 'mangrove_log'];

export function planBotCraftFromInventory(
  inv: ReadonlyArray<ItemStack | null> | null | undefined,
  targetItemId: string,
  targetCount = 1
): BotCraftPlanResult {
  const virtual: Record<string, number> = {};
  const initial: Record<string, number> = {};
  if (inv) {
    for (const s of inv) {
      if (s && s.count > 0) {
        virtual[s.id] = (virtual[s.id] ?? 0) + s.count;
        initial[s.id] = (initial[s.id] ?? 0) + s.count;
      }
    }
  }

  const steps: CraftPlanStep[] = [];
  const missingMap = new Map<string, number>();
  let requiresTable = false;
  let requiresFurnace = false;

  const addMissing = (id: string, count: number) => {
    missingMap.set(id, (missingMap.get(id) ?? 0) + count);
  };

  const acquire = (itemId: string, need: number, depth: number, visiting: Set<string>): boolean => {
    if (need <= 0) return true;
    const avail = virtual[itemId] ?? 0;
    if (avail >= need) {
      virtual[itemId] = avail - need;
      return true;
    }
    let remaining = need - avail;
    if (avail > 0) virtual[itemId] = 0;

    if (depth > 5 || visiting.has(itemId)) {
      addMissing(itemId, remaining);
      return false;
    }
    visiting.add(itemId);

    // Pick best matching crafting recipes (prioritize planks matching logs already in inventory!)
    const matchingRecipes = RECIPES.filter((r) => r.output.id === itemId);
    let chosenRecipe = matchingRecipes[0];
    if (matchingRecipes.length > 1) {
      chosenRecipe =
        matchingRecipes.find((r) => r.ingredients.every((ing) => (virtual[ing.id] ?? 0) >= ing.count)) ??
        matchingRecipes.find((r) => r.ingredients.some((ing) => (virtual[ing.id] ?? 0) > 0)) ??
        matchingRecipes[0];
    }

    if (chosenRecipe) {
      const times = Math.ceil(remaining / chosenRecipe.output.count);
      const snapshotVirtual = { ...virtual };
      const snapshotStepsLen = steps.length;
      let allOk = true;
      for (const ing of chosenRecipe.ingredients) {
        const ingOk = acquire(ing.id, ing.count * times, depth + 1, new Set(visiting));
        if (!ingOk) allOk = false;
      }
      if (chosenRecipe.requiresTable) requiresTable = true;
      if (allOk) {
        const produced = chosenRecipe.output.count * times;
        const surplus = produced - remaining;
        if (surplus > 0) virtual[itemId] = (virtual[itemId] ?? 0) + surplus;
        steps.push({
          kind: 'craft',
          recipeId: chosenRecipe.id,
          outputId: itemId,
          outputCount: produced,
          times,
          requiresTable: chosenRecipe.requiresTable,
        });
        visiting.delete(itemId);
        return true;
      }
      // Keep missing materials computed cleanly, rewind virtual/steps when missing
      void snapshotVirtual;
      steps.length = snapshotStepsLen;
      visiting.delete(itemId);
      return false;
    }

    const smeltRecipe = SMELT_RECIPES.find((s) => s.output === itemId);
    if (smeltRecipe) {
      requiresFurnace = true;
      const snapshotStepsLen = steps.length;
      const inOk = acquire(smeltRecipe.input, remaining, depth + 1, new Set(visiting));
      // Also check fuel if smelting needed
      let fuelOk = true;
      if ((virtual['coal'] ?? 0) >= 1) {
        virtual['coal'] -= 1;
      } else if ((virtual['oak_planks'] ?? 0) >= 1) {
        virtual['oak_planks'] -= 1;
      } else if (WOOD_LOG_ALIASES.some((lid) => (virtual[lid] ?? 0) >= 1)) {
        const lid = WOOD_LOG_ALIASES.find((id) => (virtual[id] ?? 0) >= 1)!;
        virtual[lid] -= 1;
      } else {
        fuelOk = false;
        addMissing('coal', 1);
      }
      if (inOk && fuelOk) {
        steps.push({
          kind: 'smelt',
          outputId: itemId,
          outputCount: remaining,
          times: remaining,
          requiresTable: false,
        });
        visiting.delete(itemId);
        return true;
      }
      steps.length = snapshotStepsLen;
      visiting.delete(itemId);
      return false;
    }

    // Raw material: cannot be crafted further; accept any log variant if itemId is 'oak_log'
    if (itemId === 'oak_log') {
      for (const altLog of WOOD_LOG_ALIASES) {
        if (altLog === 'oak_log') continue;
        const altAvail = virtual[altLog] ?? 0;
        if (altAvail > 0) {
          const take = Math.min(remaining, altAvail);
          virtual[altLog] = altAvail - take;
          remaining -= take;
          if (remaining <= 0) {
            visiting.delete(itemId);
            return true;
          }
        }
      }
    }

    addMissing(itemId, remaining);
    visiting.delete(itemId);
    return false;
  };

  const canCraftNow = acquire(targetItemId, Math.max(1, Math.floor(targetCount)), 0, new Set());
  const usedFromInventory: ItemStack[] = [];
  for (const [id, origCount] of Object.entries(initial)) {
    const used = origCount - (virtual[id] ?? 0);
    if (used > 0) {
      usedFromInventory.push({ id, count: used });
    }
  }
  const missingRaw: ItemStack[] = Array.from(missingMap.entries()).map(([id, count]) => ({ id, count }));

  return {
    targetItemId,
    targetCount: Math.max(1, Math.floor(targetCount)),
    canCraftNow,
    steps,
    missingRaw,
    usedFromInventory,
    requiresTable,
    requiresFurnace,
  };
}

export function executeBotCraftPlan(
  inv: (ItemStack | null)[],
  targetItemId: string,
  targetCount = 1
): { crafted: boolean; plan: BotCraftPlanResult } {
  const plan = planBotCraftFromInventory(inv, targetItemId, targetCount);
  if (!plan.canCraftNow) {
    return { crafted: false, plan };
  }
  for (const used of plan.usedFromInventory) {
    consumeBotInventoryItem(inv, used.id, used.count);
  }
  // Also preserve any crafting surpluses produced along intermediate craft steps
  addBotInventoryItem(inv, targetItemId, plan.targetCount);
  return { crafted: true, plan };
}

/**
 * Finds an existing separate BlockId.BED strictly within `maxRadius` (default 10) blocks
 * of the player's bed so the AI Bot sleeps on her own separate bed nearby.
 */
export function findSeparateBedForBot(
  getBlock: (tx: number, ty: number) => BlockId,
  playerBedX: number,
  playerBedY: number,
  maxRadius = 10,
  isBedBlocked?: (bx: number, by: number) => boolean
): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;
  const rCeil = Math.ceil(maxRadius);
  for (let dx = -rCeil; dx <= rCeil; dx++) {
    const bx = playerBedX + dx;
    for (let dy = -rCeil; dy <= rCeil; dy++) {
      const by = playerBedY + dy;
      if (bx === playerBedX && by === playerBedY) continue;
      const d = Math.hypot(dx, dy);
      if (d > maxRadius) continue;
      if (getBlock(bx, by) !== BlockId.BED) continue;
      if (isBedBlocked?.(bx, by)) continue;
      if (d < bestDist) {
        bestDist = d;
        best = { x: bx, y: by };
      }
    }
  }
  return best;
}

/**
 * Finds a flat dry tile near the player's bed where the AI Bot can place its own
 * separate bed so player and Bot each sleep on their own bed.
 */
export function findSeparateBedPlaceSpot(
  getBlock: (tx: number, ty: number) => BlockId,
  playerBedX: number,
  playerBedY: number,
  minX = 2,
  maxX = 99999
): { x: number; y: number } | null {
  const dxOrder = [2, -2, 3, -3, 1, -1, 4, -4, 5, -5, 6, -6];
  for (const dy of [0, -1, 1, -2, 2]) {
    for (const dx of dxOrder) {
      const tx = playerBedX + dx;
      const ty = playerBedY + dy;
      if (tx < minX || tx > maxX) continue;
      if (tx === playerBedX && ty === playerBedY) continue;
      const cur = getBlock(tx, ty);
      const above = getBlock(tx, ty - 1);
      const below = getBlock(tx, ty + 1);
      const curOk =
        cur === BlockId.AIR ||
        cur === BlockId.TALL_GRASS ||
        cur === BlockId.FLOWER_RED ||
        cur === BlockId.FLOWER_YELLOW;
      const aboveOk =
        above === BlockId.AIR ||
        above === BlockId.TALL_GRASS ||
        above === BlockId.TORCH ||
        above === BlockId.LANTERN;
      const belowOk =
        below !== BlockId.AIR &&
        below !== BlockId.WATER &&
        below !== BlockId.LAVA &&
        below !== BlockId.BED &&
        below !== BlockId.CACTUS &&
        below !== BlockId.DOOR_CLOSED &&
        below !== BlockId.DOOR_OPEN;
      if (curOk && aboveOk && belowOk) {
        return { x: tx, y: ty };
      }
    }
  }
  return null;
}

export function isFlowerItemId(itemId: string | null | undefined): boolean {
  return itemId === 'flower_red' || itemId === 'flower_yellow';
}

export function getBotFlowerGiftReply(itemId: string, rng = 0.5): { reply: string; badge: string } {
  if (itemId === 'flower_red') {
    const lines = [
      'Oa bông hoa hồng đỏ thắm đẹp quá đi! Mình nhận lấy và cầm theo bên mình nha 🌸♥',
      'Cảm ơn cậu tặng hoa hồng cho mình nè! Mình giữ thật cẩn thận luôn đó 🌹✨',
    ];
    return {
      reply: lines[Math.min(lines.length - 1, Math.floor(rng * lines.length))],
      badge: '🌹 Nhận hoa hồng!',
    };
  }
  const lines = [
    'Oa bông hoa cúc vàng rực rỡ thơm quá trời! Mình nhận lấy nha 🌼♥',
    'Cảm ơn cậu tặng hoa xinh cho mình nhé! Mình vui lắm luôn đó 🌻✨',
  ];
  return {
    reply: lines[Math.min(lines.length - 1, Math.floor(rng * lines.length))],
    badge: '🌼 Nhận hoa xinh!',
  };
}

export interface FishPondSpot {
  standX: number;
  standY: number;
  bobberX: number;
  bobberY: number;
  fishMobId: number;
}

const AQUATIC_FISH_KINDS = new Set(['cod', 'salmon', 'tropical_fish']);

/**
 * Finds a dry pond bank adjacent to surface WATER that actually has live swimming fish nearby,
 * so the AI Bot only sits down to fish when arriving at a pond containing real fish.
 */
export function findFishPondSpotForBot(
  getBlock: (tx: number, ty: number) => BlockId,
  originX: number,
  originY: number,
  mobs: ReadonlyArray<{ id: number; kind: string; x: number; y: number; deadTimer?: number }>,
  maxRadius = 26
): FishPondSpot | null {
  const liveFish = mobs.filter((m) => AQUATIC_FISH_KINDS.has(m.kind) && (m.deadTimer ?? 0) <= 0);
  if (liveFish.length === 0) return null;

  const ox = Math.floor(originX);
  const oy = Math.floor(originY);
  let best: FishPondSpot | null = null;
  let bestDist = Infinity;

  for (let dx = -maxRadius; dx <= maxRadius; dx++) {
    const wx = ox + dx;
    for (let dy = -6; dy <= 8; dy++) {
      const wy = oy + dy;
      if (getBlock(wx, wy) !== BlockId.WATER) continue;
      if (getBlock(wx, wy - 1) === BlockId.WATER) continue;

      let nearbyFishId: number | null = null;
      let nearestFishD = 5.0;
      for (const f of liveFish) {
        const fd = Math.hypot(f.x - (wx + 0.5), f.y - (wy + 0.5));
        if (fd <= nearestFishD) {
          nearestFishD = fd;
          nearbyFishId = f.id;
        }
      }
      if (nearbyFishId === null) continue;

      for (const dir of [-1, 1]) {
        for (let step = 1; step <= 3; step++) {
          const sx = wx + dir * step;
          for (let sy = wy - 1; sy <= wy + 1; sy++) {
            const ground = getBlock(sx, sy);
            const head1 = getBlock(sx, sy - 1);
            const head2 = getBlock(sx, sy - 2);
            if (
              ground !== BlockId.AIR &&
              ground !== BlockId.WATER &&
              ground !== BlockId.LAVA &&
              ground !== BlockId.CACTUS &&
              Boolean(BLOCK_DEFS[ground]?.solid) &&
              isBotPassableTile(head1) &&
              isBotPassableTile(head2)
            ) {
              const dist = Math.hypot(sx + 0.5 - originX, sy - originY);
              if (dist < bestDist) {
                const bx = wx + 0.5 - dir * 0.35;
                const by = wy + 0.18;
                const rodX = sx + 0.5;
                const rodY = sy - 0.88;
                if (!hasClearFishingCastLine(rodX, rodY, bx, by, (qx, qy) => Boolean(BLOCK_DEFS[getBlock(qx, qy)]?.solid))) {
                  continue;
                }
                bestDist = dist;
                best = {
                  standX: sx + 0.5,
                  standY: sy,
                  bobberX: bx,
                  bobberY: by,
                  fishMobId: nearbyFishId,
                };
              }
            }
          }
        }
      }
    }
  }
  return best;
}

/**
 * Finds a flat dry ground tile near the bot where a Campfire block can be physically placed.
 */
export function findCampfirePlaceSpot(
  getBlock: (tx: number, ty: number) => BlockId,
  originX: number,
  originY: number,
  avoidX?: number
): { x: number; y: number } | null {
  const ox = Math.floor(originX);
  const oy = Math.floor(originY);
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;

  for (let dx = -5; dx <= 5; dx++) {
    const tx = ox + dx;
    if (avoidX !== undefined && Math.abs(tx + 0.5 - avoidX) < 1.1) continue;
    for (let dy = -3; dy <= 3; dy++) {
      const ty = oy + dy;
      const cur = getBlock(tx, ty);
      const above = getBlock(tx, ty - 1);
      const below = getBlock(tx, ty + 1);
      if ((cur === BlockId.AIR || cur === BlockId.TALL_GRASS) && above === BlockId.AIR) {
        if (
          below !== BlockId.AIR &&
          below !== BlockId.WATER &&
          below !== BlockId.LAVA &&
          below !== BlockId.CACTUS &&
          below !== BlockId.DOOR_CLOSED &&
          below !== BlockId.DOOR_OPEN &&
          below !== BlockId.CAMPFIRE &&
          !isBotWoodLogBlock(below)
        ) {
          const d = Math.hypot(tx + 0.5 - originX, ty - originY);
          if (d < bestDist) {
            bestDist = d;
            best = { x: tx, y: ty };
          }
        }
      }
    }
  }
  return best;
}

export const INTERACTIVE_FURNITURE_BLOCKS: ReadonlyArray<BlockId> = [
  BlockId.CHAIR,
  BlockId.SOFA,
  BlockId.TABLE,
  BlockId.CHESS_TABLE,
  BlockId.LANTERN,
  BlockId.FLOWER_POT,
  BlockId.PAINTING,
  BlockId.FIREPLACE,
  BlockId.BARREL,
  BlockId.CAMPFIRE,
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
  BlockId.BED,
  BlockId.CHEST,
  BlockId.BOOKSHELF,
  BlockId.CRAFTING_TABLE,
  BlockId.FURNACE,
];

const INTERACTIVE_FURNITURE_SET = new Set<BlockId>(INTERACTIVE_FURNITURE_BLOCKS);

export function isInteractiveFurnitureBlock(b: BlockId): boolean {
  return INTERACTIVE_FURNITURE_SET.has(b);
}

export function findNearestInteractiveFurniture(
  getBlock: (tx: number, ty: number) => BlockId,
  originX: number,
  originY: number,
  maxRadius = 18,
  preferredBlocks?: ReadonlyArray<BlockId> | null
): { x: number; y: number; blockId: BlockId } | null {
  const ox = Math.floor(originX);
  const oy = Math.floor(originY);
  const prefSet = preferredBlocks && preferredBlocks.length > 0 ? new Set(preferredBlocks) : null;
  let bestPref: { x: number; y: number; blockId: BlockId } | null = null;
  let bestPrefDist = Infinity;
  let bestAny: { x: number; y: number; blockId: BlockId } | null = null;
  let bestAnyDist = Infinity;

  for (let dx = -maxRadius; dx <= maxRadius; dx++) {
    const tx = ox + dx;
    for (let dy = -6; dy <= 5; dy++) {
      const ty = oy + dy;
      const b = getBlock(tx, ty);
      if (!INTERACTIVE_FURNITURE_SET.has(b)) continue;
      const d = Math.hypot(tx + 0.5 - originX, ty + 0.5 - originY);
      if (prefSet?.has(b) && d < bestPrefDist) {
        bestPrefDist = d;
        bestPref = { x: tx, y: ty, blockId: b };
      }
      if (d < bestAnyDist) {
        bestAnyDist = d;
        bestAny = { x: tx, y: ty, blockId: b };
      }
    }
  }
  return bestPref ?? bestAny;
}

export interface AiBotFurnitureActionMeta {
  speech: string;
  expression: CharacterExpression;
  emote: CharacterEmote;
  shouldSit: boolean;
  shouldLie?: boolean;
  sitOffsetY: number;
  particleColor: string;
  healHp: number;
  gainHunger: number;
  gainThirst: number;
  clearCold: boolean;
  soundKind: 'click' | 'water' | 'chest' | 'fire';
}

export function getAiBotFurnitureInteractionMeta(
  blockId: BlockId,
  nextState: number
): AiBotFurnitureActionMeta {
  switch (blockId) {
    case BlockId.CHAIR:
      return {
        speech: 'Ngồi ghế gỗ nghỉ xíu thích ghê~ bạn ngồi chung với mình hông? 🪑',
        expression: 'happy',
        emote: 'wave',
        shouldSit: true,
        shouldLie: false,
        sitOffsetY: 0.88,
        particleColor: '#fde68a',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.SOFA:
      return {
        speech: 'Ghế sofa êm ái quá trời luôn á! Ngồi nghỉ cùng mình nhé ♥',
        expression: 'heart',
        emote: 'heart',
        shouldSit: true,
        shouldLie: false,
        sitOffsetY: 0.88,
        particleColor: '#f9a8d4',
        healHp: 1,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.BATHTUB:
      return {
        speech: 'Đang nằm ngâm mình trong bồn tắm ấm áp thư giãn quá đi mất~ 🛁✨',
        expression: 'heart',
        emote: 'sparkle',
        shouldSit: false,
        shouldLie: true,
        sitOffsetY: 0.96,
        particleColor: '#7dd3fc',
        healHp: 2,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: true,
        soundKind: 'water',
      };
    case BlockId.TOILET:
      return {
        speech: nextState === 1 ? 'Đang ngồi nhà vệ sinh chút nha, đừng nhìn trộm đó hí hí~ 🚽' : 'Xả nước sạch bóng rồi nè ✨',
        expression: nextState === 1 ? 'blush' : 'happy',
        emote: 'shy',
        shouldSit: nextState === 1,
        shouldLie: false,
        sitOffsetY: 0.92,
        particleColor: '#bae6fd',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: nextState === 1 ? 'click' : 'water',
      };
    case BlockId.TELEVISION:
      return {
        speech: nextState === 0 ? 'Tắt Ti vi nghỉ mắt chút nhé 📺' : 'Bật Ti vi xem hoạt hình chung nè bạn ơi! 📺✨',
        expression: nextState === 0 ? 'normal' : 'giggle',
        emote: 'cheer',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#7dd3fc',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.FRIDGE:
      return {
        speech: 'Mở tủ lạnh kiếm chút đồ ăn mát lạnh nè! Ngon ghê 😋🧊',
        expression: 'happy',
        emote: 'heart',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#e0f2fe',
        healHp: 0,
        gainHunger: 4,
        gainThirst: 2,
        clearCold: false,
        soundKind: 'chest',
      };
    case BlockId.JUKEBOX:
      return {
        speech: 'Hộp nhạc này chỉ bạn mới đổi bài được thôi nha, mình đứng nghe cùng nhé! 🎶',
        expression: 'happy',
        emote: 'dance',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#f472b6',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.FIREPLACE:
      return {
        speech: nextState === 0 ? 'Nhóm lửa lò sưởi ấm áp quá trời ơi! 🔥♥' : 'Dập bớt lửa lò sưởi cho thoáng nhé~',
        expression: nextState === 0 ? 'heart' : 'normal',
        emote: 'sparkle',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fb923c',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: nextState === 0,
        soundKind: 'fire',
      };
    case BlockId.LANTERN:
    case BlockId.FLOOR_LAMP:
      return {
        speech: nextState === 0 ? 'Bật đèn sáng ấm lung linh cả căn phòng luôn ✨💡' : 'Tắt bớt đèn cho dịu mắt nè~',
        expression: 'happy',
        emote: 'sparkle',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fef08a',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.ELECTRIC_KETTLE:
      return {
        speech: 'Bấm Ấm siêu tốc đun nước nóng pha trà uống nè ☕💧',
        expression: 'happy',
        emote: 'heart',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#bae6fd',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 4,
        clearCold: true,
        soundKind: 'water',
      };
    case BlockId.WATER_CUP:
      return {
        speech: 'Cầm ly uống ngụm nước ấm ngọt dịu nè~ đã khát ghê! 🥤',
        expression: 'heart',
        emote: 'heart',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#a5f3fc',
        healHp: 1,
        gainHunger: 0,
        gainThirst: 7,
        clearCold: false,
        soundKind: 'water',
      };
    case BlockId.FLOWER_POT:
      return {
        speech: 'Tưới nước & ngắm chậu hoa xinh nở rộ nè 🌸🌼',
        expression: 'blush',
        emote: 'flower',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#f9a8d4',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.PAINTING:
      return {
        speech: 'Ngắm bức tranh phong cảnh treo tường nghệ thuật ghê luôn á! 🖼️✨',
        expression: 'surprised',
        emote: 'sparkle',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fde047',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.TABLE:
      return {
        speech: 'Lau dọn và bày biện bàn trang trí cho thật xinh nào~ ✨',
        expression: 'happy',
        emote: 'cheer',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fcd34d',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.CHESS_TABLE:
      return {
        speech:
          nextState === 3
            ? 'Chiếu bí! Ván cờ vua đỉnh quá bạn ơi! ♟️🏆'
            : 'Đi một nước cờ trên Bàn cờ vua nè~ đấu với mình hông? ♟️',
        expression: nextState === 3 ? 'giggle' : 'happy',
        emote: nextState === 3 ? 'cheer' : 'sparkle',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fde047',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.STOVE:
      return {
        speech: nextState === 0 ? 'Bật bếp lên chuẩn bị trổ tài nấu ăn nè! 🍳' : 'Tắt bếp cẩn thận xong xuôi rồi nha~',
        expression: 'happy',
        emote: 'cheer',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fb923c',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: nextState === 0,
        soundKind: 'fire',
      };
    case BlockId.WALL_CLOCK:
      return {
        speech: 'Xem đồng hồ treo tường coi mấy giờ rồi nè~ tích tắc tích tắc 🕰️',
        expression: 'surprised',
        emote: 'wave',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fde047',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.SINK:
      return {
        speech: 'Mở vòi bồn rửa tay sạch sẽ thơm tho nè! 🧼💧',
        expression: 'happy',
        emote: 'sparkle',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#7dd3fc',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 3,
        clearCold: false,
        soundKind: 'water',
      };
    case BlockId.SHOWER:
      return {
        speech: nextState === 1 ? 'Đứng dưới vòi hoa sen mát rượi sảng khoái quá đi! 🚿' : 'Khoá vòi hoa sen lại nè~',
        expression: 'happy',
        emote: 'sparkle',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#7dd3fc',
        healHp: 1,
        gainHunger: 0,
        gainThirst: 2,
        clearCold: false,
        soundKind: 'water',
      };
    case BlockId.BATH_MIRROR:
      return {
        speech: 'Soi gương phòng tắm chỉnh lại mái tóc cho dễ thương nè 🪞✨',
        expression: 'blush',
        emote: 'shy',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fef08a',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.TOWEL_RACK:
      return {
        speech: 'Chọn chiếc khăn tắm mềm mịn trên giá treo nè 🧣',
        expression: 'happy',
        emote: 'wave',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fbcfe8',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: true,
        soundKind: 'click',
      };
    case BlockId.LAUNDRY_BASKET:
      return {
        speech: 'Gấp khăn ngay ngắn bỏ vào giỏ đồ tắm gọn gàng ghê chưa! 🧺',
        expression: 'happy',
        emote: 'cheer',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#f8fafc',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.BED:
      return {
        speech: 'Vỗ nhẹ gối êm trên giường nè~ tối ngủ chung nha 🛏️💤',
        expression: 'sleepy',
        emote: 'heart',
        shouldSit: true,
        sitOffsetY: 0.9,
        particleColor: '#fda4af',
        healHp: 1,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.CHEST:
    case BlockId.BARREL:
      return {
        speech: 'Mở rương gỗ kiểm tra kho báu ngăn nắp ghê chưa nè! 📦✨',
        expression: 'surprised',
        emote: 'cheer',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fde68a',
        healHp: 0,
        gainHunger: 1,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'chest',
      };
    case BlockId.BOOKSHELF:
      return {
        speech: 'Đọc ké quyển sách hay trên kệ sách nha~ thêm nhiều kiến thức mới quá! 📚',
        expression: 'happy',
        emote: 'sparkle',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fcd34d',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.CRAFTING_TABLE:
      return {
        speech: 'Xem bàn chế tạo xem hôm nay mình làm được món gì xịn không nào! 🔨',
        expression: 'happy',
        emote: 'cheer',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#d4a373',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: false,
        soundKind: 'click',
      };
    case BlockId.FURNACE:
      return {
        speech: 'Sưởi ấm tay bên lò nung đỏ rực nè~ 🔥',
        expression: 'happy',
        emote: 'sparkle',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fb923c',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: true,
        soundKind: 'fire',
      };
    case BlockId.CAMPFIRE:
    default:
      return {
        speech: 'Ngồi sưởi ấm bên ánh lửa bập bùng thật dễ chịu quá đi 🔥♥',
        expression: 'heart',
        emote: 'heart',
        shouldSit: false,
        sitOffsetY: 1,
        particleColor: '#fb923c',
        healHp: 0,
        gainHunger: 0,
        gainThirst: 0,
        clearCold: true,
        soundKind: 'fire',
      };
  }
}

export function planAiBotObstacleTraversal(params: {
  blockedFeet: boolean;
  blockedHead: boolean;
  aboveFeet2Solid: boolean;
  aboveHead2Solid: boolean;
  isClosedDoor: boolean;
  onGround: boolean;
  desiredVx: number;
}): { action: 'walk' | 'open_door' | 'jump_1' | 'jump_2' | 'blocked'; jumpVy: number } {
  if (params.isClosedDoor) {
    return { action: 'open_door', jumpVy: 0 };
  }
  if (!params.blockedFeet && !params.blockedHead) {
    return { action: 'walk', jumpVy: 0 };
  }
  if (Math.abs(params.desiredVx) <= 0.1) {
    return { action: 'blocked', jumpVy: 0 };
  }
  if (params.blockedFeet && !params.blockedHead && !params.aboveFeet2Solid) {
    return { action: 'jump_1', jumpVy: params.onGround ? -10.9 : 0 };
  }
  if (params.blockedFeet && params.blockedHead && !params.aboveFeet2Solid && !params.aboveHead2Solid) {
    return { action: 'jump_2', jumpVy: params.onGround ? -12.9 : 0 };
  }
  if (!params.blockedFeet && params.blockedHead && !params.aboveHead2Solid) {
    return { action: 'jump_1', jumpVy: params.onGround ? -10.5 : 0 };
  }
  return { action: 'blocked', jumpVy: 0 };
}

export type AiBotPathAction =
  | 'walk'
  | 'open_door'
  | 'jump_1'
  | 'jump_2'
  | 'crawl'
  | 'climb_up'
  | 'climb_down'
  | 'swim'
  | 'drop';

export interface AiBotPathStep {
  nextX: number;
  nextY: number;
  action: AiBotPathAction;
  pathLength: number;
}

/**
 * Bounded weighted Dijkstra pathfinder that lets the Bot AI find the fastest
 * non-destructive way past walls, doors, 1-block crawl gaps, ladders, water,
 * and enclosed structures such as the Witch Hut.
 * Node coordinates `(tx, ty)` denote the tile occupied by the bot's feet (`y` is foot tile row).
 */
export function findFastestAiBotPath(params: {
  startX: number;
  startY: number;
  goalX: number;
  goalY: number;
  getBlock: (tx: number, ty: number) => BlockId;
  isSolid: (tx: number, ty: number) => boolean;
  maxRadiusX?: number;
  maxRadiusY?: number;
  maxExpand?: number;
}): AiBotPathStep | null {
  const sx = Math.floor(params.startX);
  const sy = Math.floor(params.startY - 0.1);
  const gx = Math.floor(params.goalX);
  const gy = Math.floor(params.goalY - 0.1);
  if (sx === gx && sy === gy) return null;

  const rx = params.maxRadiusX ?? 20;
  const ry = params.maxRadiusY ?? 12;
  const minX = Math.min(sx, gx) - Math.max(6, Math.floor(rx * 0.45));
  const maxX = Math.max(sx, gx) + Math.max(6, Math.floor(rx * 0.45));
  const clampedMinX = Math.max(minX, sx - rx);
  const clampedMaxX = Math.min(maxX, sx + rx);
  const clampedMinY = Math.min(sy, gy) - ry;
  const clampedMaxY = Math.max(sy, gy) + ry;

  const inSearch = (x: number, y: number) =>
    x >= clampedMinX && x <= clampedMaxX && y >= clampedMinY && y <= clampedMaxY;

  const isPassableFoot = (x: number, y: number) => {
    const b = params.getBlock(x, y);
    if (b === BlockId.DOOR_CLOSED) return true;
    return !params.isSolid(x, y);
  };
  const isPassableHead = (x: number, y: number) => {
    const b = params.getBlock(x, y - 1);
    if (b === BlockId.DOOR_CLOSED) return true;
    return !params.isSolid(x, y - 1);
  };
  const isDoorCell = (x: number, y: number) =>
    params.getBlock(x, y) === BlockId.DOOR_CLOSED || params.getBlock(x, y - 1) === BlockId.DOOR_CLOSED;
  const isWater = (x: number, y: number) =>
    params.getBlock(x, y) === BlockId.WATER || params.getBlock(x, y - 1) === BlockId.WATER;
  const isLadder = (x: number, y: number) =>
    isClimbableBlock(params.getBlock(x, y)) || isClimbableBlock(params.getBlock(x, y - 1));
  const isSupported = (x: number, y: number) =>
    params.isSolid(x, y + 1) || isWater(x, y) || isLadder(x, y) || isClimbableBlock(params.getBlock(x, y + 1));

  // If the exact goal tile isn't standable/open, allow reaching any cell within radius 1 of goal.
  const isGoal = (x: number, y: number) =>
    (x === gx && y === gy) || (Math.abs(x - gx) <= 1 && Math.abs(y - gy) <= 1 && isSupported(x, y));

  const keyOf = (x: number, y: number) => (y - clampedMinY) * 1024 + (x - clampedMinX);
  const dist = new Map<number, number>();
  const parent = new Map<number, { px: number; py: number; action: AiBotPathAction }>();
  const open: Array<{ x: number; y: number; g: number; f: number }> = [];

  const h = (x: number, y: number) => Math.abs(x - gx) + Math.abs(y - gy);
  const startKey = keyOf(sx, sy);
  dist.set(startKey, 0);
  open.push({ x: sx, y: sy, g: 0, f: h(sx, sy) });

  let bestNode: { x: number; y: number; g: number } | null = null;
  let bestCloseNode: { x: number; y: number; d: number; g: number } | null = null;
  let expanded = 0;
  const MAX_EXPAND = params.maxExpand ?? 1200;

  while (open.length > 0 && expanded < MAX_EXPAND) {
    // Pop lowest f (small bounded queue)
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open[bestIdx];
    open[bestIdx] = open[open.length - 1];
    open.pop();

    const ck = keyOf(cur.x, cur.y);
    const known = dist.get(ck);
    if (known !== undefined && cur.g > known + 1e-6) continue;
    expanded++;

    const curGoalDist = Math.abs(cur.x - gx) + Math.abs(cur.y - gy);
    if ((cur.x !== sx || cur.y !== sy) && isSupported(cur.x, cur.y)) {
      if (!bestCloseNode || curGoalDist < bestCloseNode.d || (curGoalDist === bestCloseNode.d && cur.g < bestCloseNode.g)) {
        bestCloseNode = { x: cur.x, y: cur.y, d: curGoalDist, g: cur.g };
      }
    }

    if (isGoal(cur.x, cur.y) && (cur.x !== sx || cur.y !== sy)) {
      bestNode = { x: cur.x, y: cur.y, g: cur.g };
      break;
    }

    const pushEdge = (nx: number, ny: number, cost: number, action: AiBotPathAction) => {
      if (!inSearch(nx, ny)) return;
      const nk = keyOf(nx, ny);
      const ng = cur.g + cost;
      const prev = dist.get(nk);
      if (prev === undefined || ng < prev) {
        dist.set(nk, ng);
        parent.set(nk, { px: cur.x, py: cur.y, action });
        open.push({ x: nx, y: ny, g: ng, f: ng + h(nx, ny) * 0.95 });
      }
    };

    // Vertical ladder / water edges
    const curOnLadder = isLadder(cur.x, cur.y);
    const curInWater = isWater(cur.x, cur.y);
    if (curOnLadder || curInWater) {
      if (isPassableFoot(cur.x, cur.y - 1) && isPassableHead(cur.x, cur.y - 1)) {
        pushEdge(cur.x, cur.y - 1, curOnLadder ? 1.15 : 1.5, curOnLadder ? 'climb_up' : 'swim');
      }
      if (isPassableFoot(cur.x, cur.y + 1)) {
        pushEdge(cur.x, cur.y + 1, curOnLadder ? 1.15 : 1.5, curOnLadder ? 'climb_down' : 'swim');
      }
    }
    if (!curOnLadder && isClimbableBlock(params.getBlock(cur.x, cur.y + 1)) && isPassableFoot(cur.x, cur.y + 1)) {
      pushEdge(cur.x, cur.y + 1, 1.15, 'climb_down');
    }

    // Horizontal neighbors (left / right)
    for (const dx of [-1, 1]) {
      const nx = cur.x + dx;
      if (!inSearch(nx, cur.y)) continue;

      // 1. Walk / Open Door / Swim straight across
      if (isPassableFoot(nx, cur.y) && isPassableHead(nx, cur.y)) {
        const door = isDoorCell(nx, cur.y);
        if (isSupported(nx, cur.y)) {
          pushEdge(
            nx,
            cur.y,
            door ? 1.25 : isWater(nx, cur.y) ? 1.5 : 1.0,
            door ? 'open_door' : isWater(nx, cur.y) ? 'swim' : 'walk'
          );
        } else {
          // Drop down up to 8 blocks to find safe landing
          for (let d = 1; d <= 8; d++) {
            const dy = cur.y + d;
            if (!inSearch(nx, dy) || !isPassableFoot(nx, dy)) break;
            if (isSupported(nx, dy)) {
              pushEdge(nx, dy, 0.95 + d * 0.12, door ? 'open_door' : 'drop');
              break;
            }
          }
        }
      } else if (isPassableFoot(nx, cur.y) && !isPassableHead(nx, cur.y) && !isDoorCell(nx, cur.y)) {
        // 2. Crawl through a 1-block-tall opening!
        if (isSupported(nx, cur.y)) {
          pushEdge(nx, cur.y, 1.55, 'crawl');
        }
      }

      // 3. Jump up 1 block (needs headroom above cur.y - 2)
      const headClear1 = isPassableHead(cur.x, cur.y - 1);
      if (
        headClear1 &&
        isPassableFoot(nx, cur.y - 1) &&
        isPassableHead(nx, cur.y - 1) &&
        (isSupported(nx, cur.y - 1) || isSupported(cur.x, cur.y))
      ) {
        pushEdge(nx, cur.y - 1, isDoorCell(nx, cur.y - 1) ? 1.5 : 1.35, 'jump_1');
      }

      // 4. High jump up 2 blocks (needs 2 blocks headroom above cur.y)
      const headClear2 = isPassableHead(cur.x, cur.y - 1) && isPassableHead(cur.x, cur.y - 2);
      if (
        headClear2 &&
        isSupported(cur.x, cur.y) &&
        isPassableFoot(nx, cur.y - 2) &&
        isPassableHead(nx, cur.y - 2) &&
        isSupported(nx, cur.y - 2)
      ) {
        pushEdge(nx, cur.y - 2, 2.05, 'jump_2');
      }
    }
  }

  let target = bestNode;
  if (!target && bestCloseNode) {
    const startDist = Math.abs(sx - gx) + Math.abs(sy - gy);
    if (bestCloseNode.d < startDist) {
      target = { x: bestCloseNode.x, y: bestCloseNode.y, g: bestCloseNode.g };
    }
  }
  if (!target) return null;

  // Walk parent chain back to the first step out of (sx, sy)
  let cx = target.x;
  let cy = target.y;
  let steps = 0;
  let lastAction: AiBotPathAction = 'walk';
  while (steps < 200) {
    const ck = keyOf(cx, cy);
    const p = parent.get(ck);
    if (!p) return null;
    lastAction = p.action;
    steps++;
    if (p.px === sx && p.py === sy) {
      return { nextX: cx, nextY: cy, action: lastAction, pathLength: steps };
    }
    cx = p.px;
    cy = p.py;
  }
  return null;
}

export function shouldBotRescueBypassObstacle(params: {
  stuckTimer: number;
  distToTarget: number;
}): boolean {
  return params.stuckTimer >= 1.8 && params.distToTarget > 2.2;
}

export function shouldBotOfferRainUmbrella(params: {
  isRaining: boolean;
  playerSheltered: boolean;
  playerWearingRaincoat?: boolean;
  playerOutdoorsRainSec: number;
  rainAskCooldown: number;
  isSulking: boolean;
  botSleeping: boolean;
  distanceToPlayer: number;
}): boolean {
  if (!params.isRaining) return false;
  if (params.playerSheltered || params.playerWearingRaincoat) return false;
  if (params.isSulking || params.botSleeping) return false;
  if (params.rainAskCooldown > 0) return false;
  if (params.distanceToPlayer > 20) return false;
  return params.playerOutdoorsRainSec >= 2.2;
}

export interface AiBotDecisionContext {
  command: AiBotCommand;
  isRaining: boolean;
  isColdOutdoors?: boolean;
  isDuskOrNight?: boolean;
  hasHostileNear: boolean;
  hasTreeNear: boolean;
  hasWaterNear: boolean;
  hasFishPondNear?: boolean;
  hasShelterNear: boolean;
  hasFriendlyAnimalNear?: boolean;
  hasFurnitureNear?: boolean;
  needCookFood?: boolean;
  isSulking?: boolean;
  isSummerClear?: boolean;
  ownsKite?: boolean;
  kiteCooldown?: number;
  isMusicBoxAudible?: boolean;
  musicListenCooldown?: number;
  houseComplete: boolean;
  hasPendingTreePickupOrReplant?: boolean;
  distanceToPlayer: number;
  currentActivity: AiBotActivity;
  rng: number; // 0..1
}

export function decideAiBotActivity(ctx: AiBotDecisionContext): AiBotActivity {
  if (ctx.isSulking) return 'stay';
  if (ctx.command === 'stay') return 'stay';
  if (ctx.hasHostileNear) return 'combat_assist';
  if ((ctx.isRaining || ctx.isColdOutdoors) && ctx.hasShelterNear && (ctx.command !== 'follow' || ctx.distanceToPlayer <= 6)) {
    return 'shelter_rain';
  }
  if (
    ctx.isMusicBoxAudible &&
    (ctx.musicListenCooldown ?? 0) <= 0 &&
    ctx.command !== 'cook_food' &&
    ctx.command !== 'chop_wood' &&
    ctx.command !== 'build_house' &&
    (ctx.command !== 'follow' || ctx.distanceToPlayer <= 8)
  ) {
    return 'listen_music';
  }
  if (ctx.command === 'follow') {
    if (ctx.distanceToPlayer > 3.2) return 'follow';
    if (ctx.hasFishPondNear) return 'fish';
    if (ctx.hasFriendlyAnimalNear && ctx.rng < 0.25) return 'pet_animal';
    return ctx.rng < 0.35 ? 'playful_hop' : 'follow';
  }
  if (ctx.command === 'chop_wood') {
    return ctx.hasTreeNear || ctx.hasPendingTreePickupOrReplant ? 'chop_wood' : 'follow';
  }
  if (ctx.command === 'build_house') {
    return ctx.houseComplete ? 'playful_hop' : 'build_house';
  }
  if (ctx.command === 'fish') {
    return ctx.hasWaterNear || ctx.hasFishPondNear ? 'fish' : 'follow';
  }
  if (ctx.command === 'cook_food') {
    return 'cook_food';
  }

  // Autonomous energetic player-like behavior ('auto'): stroll, fly kites in daytime, pet animals, chat & play!
  if (ctx.distanceToPlayer > 16 && !ctx.hasPendingTreePickupOrReplant) return 'follow';
  if (ctx.currentActivity === 'chop_wood' && ctx.hasPendingTreePickupOrReplant) return 'chop_wood';
  if (ctx.needCookFood) return 'cook_food';
  if (
    (ctx.isSummerClear || ctx.ownsKite) &&
    !ctx.isRaining &&
    !ctx.isDuskOrNight &&
    !ctx.isColdOutdoors &&
    (ctx.kiteCooldown ?? 0) <= 0 &&
    ctx.rng < 0.32
  ) {
    return 'fly_kite';
  }
  if (ctx.hasFriendlyAnimalNear && ctx.rng < 0.34) return 'pet_animal';
  if (ctx.rng < 0.58) return 'wander';
  if (ctx.hasFishPondNear && ctx.rng < 0.68) return 'fish';
  if (ctx.hasFurnitureNear && ctx.rng < 0.78) return 'interact_furniture';
  if (ctx.rng < 0.90) return 'playful_hop';
  if (ctx.rng < 0.95 && !ctx.houseComplete) return 'build_house';
  return 'emote_interact';
}

export function pickAutoSightseeingLine(rng = 0.5): string {
  const lines = [
    'Cảnh quanh đây đẹp quá trời luôn, đi dạo thích ghê! 🌸',
    'Gió mát rượi luôn á, cậu nhìn mây trôi trên trời kìa! ☁️✨',
    'Ở đây yên bình thật đó, để mình dạo quanh ngắm hoa một xíu nha! 🌼',
    'Cậu ơi đang làm gì thế? Mình đi dạo xung quanh xem có gì vui nè! 😊',
    'Cỏ cây xanh mướt dễ thương ghê, đi chơi với cậu là nhất luôn! ♥',
    'Không khí trong lành quá, nghe tiếng gió thổi thích thật sự! 🍃',
  ];
  const idx = Math.max(0, Math.min(lines.length - 1, Math.floor(rng * lines.length)));
  return lines[idx];
}

export function pickBabyKiteLine(rng = 0.5): string {
  const lines = [
    'Gió mùa hè mát quá! Diều bay cao tít luôn nè! 🪁',
    'Waaa diều của con bay qua cả mái nhà rồi! ✨',
    'Chạy nhanh hơn nữa cho diều bay vút lên trời nào! 🪁💨',
    'Hè vui quá đi! Bác ơi nhìn diều sắc màu nè! 🌈',
  ];
  const idx = Math.max(0, Math.min(lines.length - 1, Math.floor(rng * lines.length)));
  return lines[idx];
}

const CHAT_LINES: Record<string, string[]> = {
  greet: [
    'Chào bạn! Đi khám phá cùng mình nha!',
    'Hôm nay trời đẹp ghê, mình đi chơi thôi!',
    'Cần giúp gì cứ bấm gọi mình nha~',
  ],
  chop_wood: [
    'Để mình đi chặt thêm ít gỗ cho bạn!',
    'Cộp cộp! Đốn củi siêu nhanh nè!',
    'Có thêm gỗ mới rồi nè, chia cho bạn nè!',
  ],
  build_house: [
    'Để mình xây một căn nhà gỗ ấm áp nha!',
    'Thêm mái ngói và đèn lồng cho xinh nè!',
    'Xong rồi! Nhà gỗ dễ thương ghê chưa!',
  ],
  fish: [
    'Tới bờ ao có cá rồi! Để mình ngồi xuống buông cần câu nha~ 🎣',
    'Suỵt... ngồi bờ ao chờ cá cắn câu thích ghê nè!',
    'Aaa! Câu được con cá tươi rói dưới ao rồi nè!',
  ],
  shelter_rain: [
    'Trời mưa rồi! Mau vào mái che kẻo ướt!',
    'Mưa to ghê, mình nấp ở đây chờ tạnh nha!',
    'Đứng trú mưa thế này cũng chill quá ha!',
  ],
  combat: [
    'Tránh ra! Không được làm bạn của mình sợ! ⚔️',
    'Dám đánh bạn của mình hả?! Để mình xử lý nó ngay!',
    'Đừng sợ nha bạn ơi! Mình đánh quái bảo vệ bạn liền đây!',
  ],
  playful: [
    'Nhảy tưng tưng vui quá đi!',
    'Hí hí, chạy thi với mình hông?',
    'Yêu thế giới nhỏ này ghê!',
  ],
  interact: [
    'Hi hi! Vui quá khi được đi cùng bạn!',
    'Thả tim cho bạn nè ♥',
    'Cậu dễ thương quá đi mất!',
  ],
  gift: [
    'Ôi cảm ơn bạn nhiều lắm nha! ♥',
    'Waa, quà cho mình hả? Thích quá đi!',
    'Độ thân thiết tăng vọt rồi nè!',
  ],
  follow: [
    'Chờ mình với, mình theo sát bạn nè!',
    'Đi đâu cho mình đi ké với!',
  ],
  stay: [
    'Okay, mình đứng chờ bạn ở đây nha!',
  ],
  tea: [
    'Trà ấm thơm quá đi! Cùng nhâm nhi với bạn nè ☕',
    'Chúc bạn ngon miệng nha! Ngồi uống trà chung thật bình yên ♥',
    'Ấm bụng quá chừng! Mình thích uống trà với bạn nhất đó~',
  ],
  house_amazed: [
    'Oa!! Căn nhà đẹp quá trời luôn!! Bạn xây giỏi ghê!! ✨',
    'Trời ơi biệt thự xinh lung linh luôn! Cho mình ở ké với nha! 🏡',
    'Waaa! Búa thần kì đỉnh thật sự, mình mê tít luôn rồi!',
  ],
  curious_idle: [
    'Ủa bạn đang suy nghĩ gì thế? Sao đứng im nãy giờ vậy? 👀',
    'Bạn ơi có chuyện gì không? Đứng ngắm cảnh hay đang AFK thế nè?',
    'Nè nè~ bạn ổn không? Mình tò mò quá đi mất!',
  ],
  sad_lonely: [
    'Huhu... lâu lắm rồi bạn không nói chuyện với mình... buồn quá đi 😢',
    'Bạn quên mình rồi hả... lại xoa đầu hay trò chuyện với mình chút đi...',
    'Đứng một mình hơi cô đơn đó nha... mau quay lại chơi với mình đi 🥺',
  ],
  forage_food: [
    'Mình kiếm được đồ ăn ngon rồi nè, chia cho bạn một phần luôn! 🍞',
    'Bạn đói rồi đúng không? Ăn táo/bánh mì mình tìm được nhé! 🍎',
  ],
  forage_water: [
    'Mình đi lấy ít nước ấm sạch cho bạn và mình uống nè! 💧',
    'Uống ngụm nước đi kẻo khát nha bạn ơi~ 🥤',
  ],
  mine_obstacle: [
    'Có khối cản đường kìa, để mình đập ra cho nhé!',
  ],
  cook_food: [
    'Để mình đặt lửa trại nhóm bếp nướng cá/thịt thơm lừng cho hai đứa nha! 🔥',
    'Thơm phức quá trời! Đồ nướng trên lửa trại chín rồi nè, bạn ăn chung nha! 🍖',
  ],
  sleep_night: [
    'Buồn ngủ quá rồi, chúc bạn ngủ thật ngon nha! 💤',
    'Nằm ngủ cạnh bạn ấm áp lắm luôn~ Ngủ ngon nhé ♥',
  ],
  wake_morning: [
    'Chào buổi sáng! Hôm nay mình lại phiêu lưu thật vui nhé! ☀️',
  ],
  pet_animal: [
    'Bé đáng yêu quá đi mất~ cho mình vuốt ve xoa đầu cái nha ♥',
    'Thương các bé động vật hiền lành ghê á! Ngoan nào ngoan nào 🐾',
    'Bộ lông mềm mịn quá trời! Mình yêu động vật lắm luôn ♥',
  ],
  cold_shiver: [
    'Brrr... Lạnh quá trời ơi! Răng mình va lập cập luôn rồi nè 🥶',
    'Lạnh run hết cả người rồi bạn ơi, lại gần lửa sưởi hay vào nhà ấm đi!',
  ],
  negative_hurt: [
    'Ơ... sao bạn lại nói vậy với mình... mình buồn lắm đó 😔',
    'Mình làm gì sai hả? Nghe nặng lời vậy mình tủi thân ghê... 🥺',
  ],
  rain_umbrella: [
    'Trời đang mưa mà bạn đứng ngoài trời ướt hết kìa! Bạn có cần mình che mưa hay tìm mái hiên trú cùng không? ☔',
    'Mưa rơi ướt áo rồi bạn ơi! Cần mình che mưa hay chạy vào nhà trú chung với mình không nè? ☔💛',
  ],
  shelter_rain_tree: [
    'Mưa rồi! Mình chạy vào dưới tán cây trú mưa đỡ ướt nha~ 🌳☔',
    'Dưới tán cây này che mưa tốt ghê, đứng nghỉ xíu chờ tạnh nhé! 🍃☔',
    'Cây xanh che hết nước mưa rồi, đứng đây tránh mưa siêu mát luôn! 🌳✨',
  ],
  sulk_refuse: [
    'Hứ! Hết sạch thiện cảm rồi, mình đang giận bạn nên không thèm nghe lời đâu! 😤',
    'Không! Mình giận dỗi rồi đó, khi nào bạn xin lỗi hay dỗ dành mình thì mới nghe lời lại! 😤',
  ],
};

export function pickAiBotMusicPraiseLine(trackTitle: string, rng = 0.5): string {
  const lines = [
    `Bài "${trackTitle}" hay quá đi mất! ♪ Ngồi đung đưa đầu nghe chill ghê~ ♥`,
    `Nhạc hay xỉu luôn á! Giai điệu "${trackTitle}" nghe cuốn thật sự 🎶✨`,
    `Ôi bài "${trackTitle}" dễ thương quá trời! Ngồi lắc lư theo nhịp thích ghê~ 🎵`,
    `Cậu mở nhạc gu đỉnh ghê! Nghe "${trackTitle}" thấy bình yên quá đi ♥🎶`,
  ];
  const idx = Math.max(0, Math.min(lines.length - 1, Math.floor(rng * lines.length)));
  return lines[idx];
}

export function pickAiBotMusicBoredLine(rng = 0.5): string {
  const lines = [
    'Nghe nãy giờ hơi chán rồi nè, mình đứng dậy đi dạo chơi tiếp nha! ✨',
    'Nghe vậy đủ chill rồi, chán ngồi im quá nên mình đứng lên vận động xíu đây! 😊',
    'Ngồi nghe lâu mỏi chân quá, mình đứng dậy khám phá tiếp nha cậu~ 🌸',
  ];
  const idx = Math.max(0, Math.min(lines.length - 1, Math.floor(rng * lines.length)));
  return lines[idx];
}

export function pickAiBotChatLine(category: keyof typeof CHAT_LINES | string, rng: number): string {
  const pool = CHAT_LINES[category] ?? CHAT_LINES.greet;
  const idx = Math.max(0, Math.min(pool.length - 1, Math.floor(rng * pool.length)));
  return pool[idx];
}

export interface AiBotQuickReply {
  id: string;
  label: string;
  message: string;
  emoji: string;
}

export const AI_BOT_QUICK_REPLIES: AiBotQuickReply[] = [
  { id: 'greet', label: 'Chào cậu!', message: 'Chào cậu nha, hôm nay đi chơi cùng mình nhé!', emoji: '👋' },
  { id: 'feeling', label: 'Cậu sao rồi?', message: 'Hôm nay cậu thấy vui không, có mệt hay đói không?', emoji: '💬' },
  { id: 'tea', label: 'Uống trà', message: 'Ngồi ghế uống trà chung với mình nhé!', emoji: '🍵' },
  { id: 'furniture', label: 'Dùng nội thất', message: 'Cậu vào nhà ngồi ghế sofa xem tivi hay ngâm bồn tắm đi!', emoji: '🛋️' },
  { id: 'rain_umbrella', label: 'Che mưa nhé', message: 'Trời mưa rồi, mình cần che mưa cùng cậu nè!', emoji: '☔' },
  { id: 'village_loot', label: 'Lấy đồ nông dân', message: 'Vào làng lấy giúp mình nguyên liệu của các bác nông dân', emoji: '🌾' },
  { id: 'craft_item', label: 'Chế tạo cúp đá', message: 'Cậu tận dụng đồ trong túi chế tạo giúp mình cúp đá nhé!', emoji: '⚒️' },
  { id: 'break_block', label: 'Phá block đất', message: 'Cậu phá giúp mình block đất', emoji: '⛏️' },
  { id: 'attack_mob', label: 'Đánh quái gần', message: 'Cậu đánh con quái gần đây giúp mình đi!', emoji: '⚔️' },
  { id: 'chop', label: 'Đi chặt gỗ', message: 'Cậu đi chặt gỗ giúp mình với nhé!', emoji: '🪓' },
  { id: 'build', label: 'Xây nhà', message: 'Xây cho mình một căn nhà gỗ dễ thương đi!', emoji: '🏡' },
  { id: 'fish', label: 'Đi câu cá', message: 'Ra bờ ao có cá ngồi câu giúp mình đi nào!', emoji: '🎣' },
  { id: 'cook', label: 'Nướng lửa trại', message: 'Đặt lửa trại nướng cá và thịt ăn chung đi!', emoji: '🔥' },
  { id: 'follow', label: 'Theo mình', message: 'Lại đây đi theo sát mình nha!', emoji: '🐾' },
  { id: 'stay', label: 'Ở lại chờ', message: 'Ở đây đứng chờ mình một chút nhé!', emoji: '🧍' },
  { id: 'combat', label: 'Bảo vệ mình', message: 'Có quái vật làm mình sợ quá, bảo vệ mình với!', emoji: '🛡️' },
  { id: 'food', label: 'Mình đói quá', message: 'Mình đói rồi, cậu có đồ ăn hay cá không?', emoji: '🍎' },
  { id: 'heal', label: 'Mình bị đau', message: 'Mình bị đau và mệt quá rồi...', emoji: '🩹' },
  { id: 'tease', label: 'Trêu đùa', message: 'Lêu lêu đồ ngố dễ thương kìa hí hí!', emoji: '😜' },
  { id: 'encourage', label: 'Cố lên nhé', message: 'Cậu làm tốt lắm, cố lên nha mình tin cậu!', emoji: '🌟' },
  { id: 'secret', label: 'Tâm sự bí mật', message: 'Kể cho mình nghe bí mật hay ước mơ của cậu đi!', emoji: '🤫' },
  { id: 'joke', label: 'Kể chuyện vui', message: 'Kể chuyện cười cho mình vui lên chút đi!', emoji: '😄' },
  { id: 'thank', label: 'Cảm ơn cậu', message: 'Cảm ơn cậu nhiều lắm vì luôn giúp mình!', emoji: '🌸' },
  { id: 'praise', label: 'Cậu dễ thương!', message: 'Cậu dễ thương và giỏi lắm luôn á!', emoji: '💖' },
  { id: 'sorry', label: 'Xin lỗi nhé', message: 'Xin lỗi cậu nha, đừng buồn mình nữa nhé ♥', emoji: '🥺' },
  { id: 'auto', label: 'Tự do đi', message: 'Thôi nghỉ đi, cậu tự do vui chơi nha!', emoji: '✨' },
];

export function normalizeVietnameseText(input: string): string {
  return (input ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface ParsedBlockBreakRequest {
  label: string;
  blockIds: BlockId[];
}

const BLOCK_BREAK_ALIASES: Array<{ phrases: string[]; label: string; blockIds: BlockId[] }> = [
  { phrases: ['da cuoi', 'cobblestone', 'cobble'], label: 'Đá cuội', blockIds: [BlockId.COBBLESTONE] },
  { phrases: ['quang kim cuong', 'kim cuong', 'diamond ore', 'diamond'], label: 'Quặng kim cương', blockIds: [BlockId.DIAMOND_ORE] },
  { phrases: ['quang sat', 'iron ore', 'iron'], label: 'Quặng sắt', blockIds: [BlockId.IRON_ORE] },
  { phrases: ['quang vang', 'gold ore', 'gold'], label: 'Quặng vàng', blockIds: [BlockId.GOLD_ORE] },
  { phrases: ['quang than', 'than', 'coal ore', 'coal'], label: 'Quặng than', blockIds: [BlockId.COAL_ORE] },
  { phrases: ['quang dong', 'copper ore', 'copper'], label: 'Quặng đồng', blockIds: [BlockId.COPPER_ORE] },
  { phrases: ['quang ngoc luc bao', 'ngoc luc bao', 'emerald ore', 'emerald'], label: 'Quặng ngọc lục bảo', blockIds: [BlockId.EMERALD_ORE] },
  { phrases: ['quang luu ly', 'lapis ore', 'lapis'], label: 'Quặng lưu ly', blockIds: [BlockId.LAPIS_ORE] },
  { phrases: ['quang da do', 'redstone ore', 'redstone'], label: 'Quặng đá đỏ', blockIds: [BlockId.REDSTONE_ORE] },
  { phrases: ['hac dien thach', 'obsidian'], label: 'Hắc diện thạch', blockIds: [BlockId.OBSIDIAN] },
  { phrases: ['da cat', 'sandstone'], label: 'Đá cát', blockIds: [BlockId.SANDSTONE] },
  { phrases: ['gach da', 'stone bricks'], label: 'Gạch đá', blockIds: [BlockId.STONE_BRICKS] },
  { phrases: ['gach', 'brick'], label: 'Gạch', blockIds: [BlockId.BRICK] },
  { phrases: ['van go', 'van', 'oak planks', 'planks', 'plank'], label: 'Ván gỗ', blockIds: [BlockId.OAK_PLANKS] },
  {
    phrases: ['go soi', 'go bach duong', 'go thong', 'go anh dao', 'go', 'cay go', 'oak log', 'birch log', 'log', 'wood'],
    label: 'Khối gỗ',
    blockIds: [
      BlockId.OAK_LOG,
      BlockId.BIRCH_LOG,
      BlockId.SPRUCE_LOG,
      BlockId.ACACIA_LOG,
      BlockId.CHERRY_LOG,
      BlockId.DARK_OAK_LOG,
      BlockId.MANGROVE_LOG,
    ],
  },
  {
    phrases: ['la cay', 'la', 'leaves', 'oak leaves'],
    label: 'Lá cây',
    blockIds: [
      BlockId.OAK_LEAVES,
      BlockId.BIRCH_LEAVES,
      BlockId.SPRUCE_LEAVES,
      BlockId.ACACIA_LEAVES,
      BlockId.CHERRY_LEAVES,
      BlockId.DARK_OAK_LEAVES,
      BlockId.MANGROVE_LEAVES,
    ],
  },
  { phrases: ['dat nung', 'terracotta'], label: 'Đất nung', blockIds: [BlockId.TERRACOTTA] },
  { phrases: ['dat co', 'khoi co', 'co', 'grass block', 'grass'], label: 'Đất cỏ', blockIds: [BlockId.GRASS, BlockId.TALL_GRASS] },
  { phrases: ['dat', 'khoi dat', 'dirt'], label: 'Đất', blockIds: [BlockId.DIRT, BlockId.GRASS] },
  { phrases: ['da', 'khoi da', 'stone'], label: 'Đá', blockIds: [BlockId.STONE, BlockId.COBBLESTONE] },
  { phrases: ['cat', 'sand'], label: 'Cát', blockIds: [BlockId.SAND] },
  { phrases: ['soi', 'gravel'], label: 'Sỏi', blockIds: [BlockId.GRAVEL] },
  { phrases: ['kinh', 'glass'], label: 'Kính', blockIds: [BlockId.GLASS] },
  { phrases: ['len', 'wool'], label: 'Len', blockIds: [BlockId.WOOL] },
  { phrases: ['tuyet', 'snow block', 'snow'], label: 'Khối tuyết', blockIds: [BlockId.SNOW_BLOCK, BlockId.SNOW_GRASS] },
  { phrases: ['bang nen', 'bang', 'packed ice', 'ice'], label: 'Băng nén', blockIds: [BlockId.PACKED_ICE] },
  { phrases: ['xuong rong', 'cactus'], label: 'Xương rồng', blockIds: [BlockId.CACTUS] },
  { phrases: ['dua hau', 'melon'], label: 'Dưa hấu', blockIds: [BlockId.MELON_BLOCK] },
  { phrases: ['co kho', 'rom', 'hay bale', 'hay'], label: 'Bó rơm', blockIds: [BlockId.HAY_BALE] },
  { phrases: ['thach anh', 'quartz'], label: 'Thạch anh', blockIds: [BlockId.QUARTZ_BLOCK] },
  { phrases: ['da nguc', 'netherrack'], label: 'Đá Địa ngục', blockIds: [BlockId.NETHERRACK] },
];

export function parseBlockBreakRequest(rawMessage: string): ParsedBlockBreakRequest | null {
  const norm = normalizeVietnameseText(rawMessage);
  if (!norm) return null;
  const triggers = ['pha giup minh', 'pha giup', 'dap giup minh', 'dap giup', 'pha block', 'dap block', 'pha khoi', 'dap khoi', 'break block', 'mine block'];
  if (!triggers.some((t) => norm.includes(t)) && !(/\b(pha|dap|dao)\b/.test(norm) && /\b(block|khoi)\b/.test(norm))) {
    return null;
  }
  const afterMatch = norm.match(/(?:pha|dap|dao|break|mine)(?:\s+giup(?:\s+minh)?)?(?:\s+(?:block|khoi|cai))?\s+(.+)$/);
  const targetText = ` ${(afterMatch ? afterMatch[1] : norm).replace(/\b(giup|minh|nhe|nha|voi|di|cai|khoi|block|o|day|gan|nay)\b/g, ' ').replace(/\s+/g, ' ').trim()} `;
  const fullPadded = ` ${norm} `;
  for (const entry of BLOCK_BREAK_ALIASES) {
    if (entry.phrases.some((p) => targetText.includes(` ${p} `))) {
      return { label: entry.label, blockIds: entry.blockIds };
    }
  }
  for (const entry of BLOCK_BREAK_ALIASES) {
    if (entry.phrases.some((p) => fullPadded.includes(` ${p} `))) {
      return { label: entry.label, blockIds: entry.blockIds };
    }
  }
  return null;
}

export interface ParsedBotCraftRequest {
  itemId: string;
  label: string;
  count: number;
}

const CRAFT_ITEM_ALIASES: Array<{ phrases: string[]; itemId: string }> = [
  { phrases: ['bua than ky', 'bua than ki', 'magic hammer'], itemId: 'magic_hammer' },
  { phrases: ['ao tan nhiet', 'ao chong nong', 'cooling coat'], itemId: 'cooling_coat' },
  { phrases: ['ao am mua dong', 'ao am', 'warm coat'], itemId: 'warm_coat' },
  { phrases: ['ao mua', 'raincoat'], itemId: 'raincoat' },
  { phrases: ['cup kim cuong', 'cuoc kim cuong', 'diamond pickaxe'], itemId: 'diamond_pickaxe' },
  { phrases: ['cup sat', 'cuoc sat', 'iron pickaxe'], itemId: 'iron_pickaxe' },
  { phrases: ['cup vang', 'cuoc vang', 'gold pickaxe'], itemId: 'gold_pickaxe' },
  { phrases: ['cup da', 'cuoc da', 'stone pickaxe'], itemId: 'stone_pickaxe' },
  { phrases: ['cup go', 'cuoc go', 'wood pickaxe'], itemId: 'wood_pickaxe' },
  { phrases: ['riu kim cuong', 'diamond axe'], itemId: 'diamond_axe' },
  { phrases: ['riu sat', 'iron axe'], itemId: 'iron_axe' },
  { phrases: ['riu vang', 'gold axe'], itemId: 'gold_axe' },
  { phrases: ['riu da', 'stone axe'], itemId: 'stone_axe' },
  { phrases: ['riu go', 'wood axe'], itemId: 'wood_axe' },
  { phrases: ['xeng kim cuong', 'diamond shovel'], itemId: 'diamond_shovel' },
  { phrases: ['xeng sat', 'iron shovel'], itemId: 'iron_shovel' },
  { phrases: ['xeng da', 'stone shovel'], itemId: 'stone_shovel' },
  { phrases: ['xeng go', 'wood shovel'], itemId: 'wood_shovel' },
  { phrases: ['kiem kim cuong', 'diamond sword'], itemId: 'diamond_sword' },
  { phrases: ['kiem sat', 'iron sword'], itemId: 'iron_sword' },
  { phrases: ['kiem vang', 'gold sword'], itemId: 'gold_sword' },
  { phrases: ['kiem da', 'stone sword'], itemId: 'stone_sword' },
  { phrases: ['kiem go', 'wood sword'], itemId: 'wood_sword' },
  { phrases: ['ban che tao', 'crafting table'], itemId: 'crafting_table' },
  { phrases: ['lo nung', 'furnace'], itemId: 'furnace' },
  { phrases: ['ruong go', 'ruong', 'chest'], itemId: 'chest' },
  { phrases: ['cua go', 'door'], itemId: 'door' },
  { phrases: ['giuong', 'bed'], itemId: 'bed' },
  { phrases: ['thang go', 'cau thang', 'thang', 'ladder'], itemId: 'ladder' },
  { phrases: ['van go', 'tam van', 'oak planks', 'planks'], itemId: 'oak_planks' },
  { phrases: ['que go', 'gay go', 'stick'], itemId: 'stick' },
  { phrases: ['duoc', 'torch'], itemId: 'torch' },
  { phrases: ['den long', 'lantern'], itemId: 'lantern' },
  { phrases: ['lua trai', 'campfire'], itemId: 'campfire' },
  { phrases: ['thoi sat', 'iron ingot'], itemId: 'iron_ingot' },
  { phrases: ['thoi dong', 'copper ingot'], itemId: 'copper_ingot' },
  { phrases: ['thoi vang', 'gold ingot'], itemId: 'gold_ingot' },
  { phrases: ['kinh', 'glass'], itemId: 'glass' },
  { phrases: ['gach', 'brick'], itemId: 'brick' },
  { phrases: ['da min', 'stone'], itemId: 'stone' },
  { phrases: ['banh mi', 'bread'], itemId: 'bread' },
  { phrases: ['can cau ca', 'can cau', 'fishing rod'], itemId: 'fishing_rod' },
  { phrases: ['cung ten', 'bow'], itemId: 'bow' },
  { phrases: ['mui ten', 'arrow'], itemId: 'arrow' },
  { phrases: ['xo sat', 'bucket'], itemId: 'bucket' },
  { phrases: ['la ban', 'compass'], itemId: 'compass' },
  { phrases: ['dong ho', 'clock'], itemId: 'clock' },
  { phrases: ['ghe go', 'ghe', 'chair'], itemId: 'chair' },
  { phrases: ['ban trang tri', 'ban', 'table'], itemId: 'table' },
  { phrases: ['sofa'], itemId: 'sofa' },
  { phrases: ['ke sach', 'bookshelf'], itemId: 'bookshelf' },
  { phrases: ['hang rao', 'fence'], itemId: 'fence' },
  { phrases: ['mu sat', 'iron helmet'], itemId: 'iron_helmet' },
  { phrases: ['giap sat', 'ao sat', 'iron chestplate'], itemId: 'iron_chestplate' },
  { phrases: ['mu kim cuong', 'diamond helmet'], itemId: 'diamond_helmet' },
  { phrases: ['ao kim cuong', 'giap kim cuong', 'diamond chestplate'], itemId: 'diamond_chestplate' },
];

export function parseBotCraftRequest(rawMessage: string): ParsedBotCraftRequest | null {
  const norm = normalizeVietnameseText(rawMessage);
  if (!norm) return null;
  const hasCraftVerb =
    /\b(che tao|tao ra|tao giup|tao cho|lam ra|lam giup|lam cho|nung|luyen|tan dung|dung do|craft|smelt|make)\b/.test(
      norm
    );
  if (!hasCraftVerb) return null;

  // Exclude house building or food cooking phrases so existing intents stay distinct unless a concrete recipe item is named
  const padded = ` ${norm} `;
  let matchedItemId: string | null = null;
  for (const entry of CRAFT_ITEM_ALIASES) {
    if (entry.phrases.some((p) => padded.includes(` ${p} `))) {
      matchedItemId = entry.itemId;
      break;
    }
  }
  if (!matchedItemId) {
    // Try dynamic match against craftable/smeltable ITEM_DEFS names
    const craftableIds = new Set<string>([
      ...RECIPES.map((r) => r.output.id),
      ...SMELT_RECIPES.map((s) => s.output),
    ]);
    let bestLen = 0;
    for (const id of craftableIds) {
      const def = ITEM_DEFS[id];
      if (!def) continue;
      const nName = normalizeVietnameseText(def.name);
      if (nName && nName.length > bestLen && padded.includes(` ${nName} `)) {
        bestLen = nName.length;
        matchedItemId = id;
      }
    }
  }
  if (!matchedItemId) return null;

  const qtyMatch = norm.match(/\b([1-9][0-9]?)\s+(?:cai|chiec|khoi|cay|bo|thoi|vien|mieng|tam)?\s*/);
  const count = qtyMatch ? Math.max(1, Math.min(16, Number(qtyMatch[1]) || 1)) : 1;
  return {
    itemId: matchedItemId,
    label: ITEM_DEFS[matchedItemId]?.name ?? matchedItemId,
    count,
  };
}

export function findTargetBlockForBot(
  getBlock: (tx: number, ty: number) => BlockId,
  originX: number,
  originY: number,
  targetBlockIds: ReadonlyArray<BlockId>,
  radius = 10,
  isProtected?: (tx: number, ty: number) => boolean
): { x: number; y: number; blockId: BlockId; distance: number } | null {
  if (!targetBlockIds.length) return null;
  const wanted = new Set(targetBlockIds);
  const ox = Math.floor(originX);
  const oy = Math.floor(originY);
  const rCeil = Math.ceil(radius);
  let best: { x: number; y: number; blockId: BlockId; distance: number } | null = null;
  for (let dx = -rCeil; dx <= rCeil; dx++) {
    for (let dy = -rCeil; dy <= rCeil; dy++) {
      const dist = Math.hypot(dx, dy);
      if (dist > radius) continue;
      const tx = ox + dx;
      const ty = oy + dy;
      if (isProtected?.(tx, ty)) continue;
      const b = getBlock(tx, ty);
      if (b === BlockId.BEDROCK || b === BlockId.AIR) continue;
      if (!wanted.has(b)) continue;
      if (!best || dist < best.distance) {
        best = { x: tx, y: ty, blockId: b, distance: dist };
      }
    }
  }
  return best;
}

export function parseAiBotMessageIntent(rawMessage: string): AiBotIntent {
  const norm = normalizeVietnameseText(rawMessage);
  if (!norm) return 'general';

  const padded = ` ${norm} `;
  const hasAny = (phrases: string[]) =>
    phrases.some((p) => padded.includes(` ${p} `));

  // Apology / reconciliation (check before negative & comfort so "xin lỗi đừng buồn" is rewarded!)
  if (
    hasAny([
      'xin loi',
      'dung buon',
      'dung gian',
      'het gian',
      'tha loi',
      'thuong lai',
      'bot buon',
      'dung khoc',
      'lam hoa',
      'sorry',
      'forgive',
    ])
  ) {
    return 'reconcile';
  }

  // Sleeping together (checked before negative so unaccented "di ngu" / "ngu ngon" never collides with "ngu")
  const lowerAccented = (rawMessage ?? '').toLowerCase();
  if (
    hasAny(['chuc ngu ngon', 'ngu ngon nha', 'ngu ngon nhe', 'good night', 'goodnight'])
  ) {
    return 'goodnight';
  }
  if (
    lowerAccented.includes('ngủ') ||
    hasAny(['di ngu', 'ngu thoi', 'ngu di', 'buon ngu', 'sleep'])
  ) {
    return 'sleep';
  }

  // Negative / hostile / cursing / scolding messages -> lower bot affection, sadden, and make cry on repeated scolding!
  if (
    hasAny([
      'ghet',
      'ghet may',
      'ghet cau',
      'khong thich',
      'khong ua',
      'vo dung',
      'vo ich',
      'do te',
      'te qua',
      'toi te',
      'xau qua',
      'xau xi',
      'xau tinh',
      'do ngu',
      'ngu qua',
      'ngu the',
      'ngu si',
      'ngu ngoc',
      'ngu dot',
      'ngu that',
      'ngu vay',
      'may ngu',
      'cau ngu',
      'bot ngu',
      'do ngoc',
      'ngoc qua',
      'do khung',
      'do dien',
      'do toi',
      'do hoi',
      'do mat net',
      'lao toet',
      'mat day',
      'im di',
      'im mom',
      'cam mom',
      'cut di',
      'xeo di',
      'bien di',
      'bien khuat',
      'phien qua',
      'phien phuc',
      'chan may',
      'chan cau',
      'do dang ghet',
      'dang ghet',
      'rac ruoi',
      'bo di',
      'di khuat',
      'buc minh',
      'la mang',
      'chui may',
      'hate you',
      'useless',
      'stupid',
      'idiot',
      'shut up',
      'go away',
      'annoying',
    ])
  ) {
    return 'negative';
  }

  // Negation / stop overrides
  if (
    lowerAccented.includes('chờ mình') ||
    lowerAccented.includes('chờ chút') ||
    lowerAccented.includes('chờ đây') ||
    lowerAccented.includes('đứng chờ') ||
    hasAny([
      'dung di',
      'dung chay',
      'ngung lai',
      'dung lai',
      'o lai',
      'o day',
      'cho day',
      'dung cho',
      'dung yen',
      'stay',
      'wait',
    ])
  ) {
    return 'stay';
  }
  if (
    hasAny([
      'tu do',
      'thoi nghi',
      'nghi ngoi',
      'khong can nua',
      'tu choi',
      'auto',
      'muon lam gi thi lam',
    ])
  ) {
    return 'auto';
  }

  // Seated tea ritual together (checked before furniture_use so "ngồi ghế uống trà" enters tea_together!)
  if (
    hasAny([
      'uong tra',
      'pha tra',
      'rot tra',
      'tra am',
      'tra nong',
      'tach tra',
      'am tra',
      'cung uong tra',
      'ngoi uong tra',
      'moi tra',
      'tea time',
      'drink tea',
      'drink some tea',
    ]) ||
    (/\btra\b/.test(norm) && /\b(uong|pha|rot|ngoi|cung|moi|am|nong|tach)\b/.test(norm))
  ) {
    return 'tea_together';
  }

  // Explicit request to attack a specific mob via chat (checked before combat_assist!)
  const parsedMobAttack = parseMobAttackRequest(rawMessage);
  if (parsedMobAttack && (parsedMobAttack.kinds.length > 0 || parsedMobAttack.isExplicitCommand)) {
    return 'attack_mob';
  }

  // Urgent combat / danger help / scared player defense
  if (
    hasAny([
      'quai',
      'quai vat',
      'zombie',
      'skeleton',
      'creeper',
      'nhen',
      'cuu',
      'bao ve',
      'nguy hiem',
      'danh no',
      'danh quai',
      'danh giup',
      'tan cong',
      'giup minh danh',
      'so qua',
      'minh so',
      'bi danh',
      'help',
      'protect',
    ])
  ) {
    return 'combat_assist';
  }

  // Explicit request to sit down on a chair / sofa (checked before generic furniture_use)
  if (
    hasAny([
      'ngoi xuong ghe',
      'ngoi ghe',
      'ngoi xuong',
      'ngoi sofa',
      'ngoi nghi',
      'sit on chair',
      'sit down',
    ]) &&
    !hasAny(['tivi', 'tu lanh', 'bon tam', 'di tam', 'bon cau', 'bat den', 'lo suoi', 'nhac', 'ke sach', 'doc sach'])
  ) {
    return 'sit_chair';
  }

  // Furniture interaction requests
  if (
    hasAny([
      'noi that',
      'ngoi ghe',
      'ngoi sofa',
      'sofa',
      'bat tivi',
      'xem tivi',
      'mo tivi',
      'tu lanh',
      'bon tam',
      'di tam',
      'voi hoa sen',
      'bon cau',
      'di ve sinh',
      'bat den',
      'den long',
      'den cay',
      'lo suoi',
      'am sieu toc',
      'ly nuoc',
      'may phat nhac',
      'nghe nhac',
      'ke sach',
      'doc sach',
      'chau hoa',
      'soi guong',
      'dong ho',
      'bon rua',
      'ban trang tri',
      'ban co',
      'co vua',
      'choi co',
    ])
  ) {
    return 'furniture_use';
  }

  // Rain umbrella / shelter offering
  if (hasAny(['che mua', 'can che mua', 'che o', 'che du', 'cay du', 'lay o', 'o che', 'mai hien', 'che ho', 'ao mua'])) {
    return 'rain_umbrella';
  }

  // Gather materials from village farmers
  if (
    hasAny([
      'nguyen lieu cua cac bac nong dan',
      'nguyen lieu nong dan',
      'bac nong dan',
      'nong dan trong lang',
      'vao lang lay',
      'lay nong san',
      'do cua nong dan',
      'farmer loot',
    ]) ||
    (norm.includes('lang') && norm.includes('nong dan')) ||
    (norm.includes('lang') && norm.includes('nguyen lieu'))
  ) {
    return 'village_farmer_loot';
  }

  // Explicit request to craft or smelt an item (prioritized so "tận dụng gỗ chế tạo ván gỗ" triggers crafting)
  if (parseBotCraftRequest(rawMessage)) {
    return 'craft_request';
  }

  // Explicit request to break a specific block within 10 blocks
  if (parseBlockBreakRequest(rawMessage)) {
    return 'break_block';
  }

  // Building shelter / house
  if (
    hasAny([
      'xay nha',
      'lam nha',
      'dung nha',
      'xay giup',
      'lam cho o',
      'cho o',
      'can nha',
      'nha go',
      'build house',
      'xay',
    ])
  ) {
    return 'build_house';
  }

  // Wood chopping & wood sharing
  if (
    hasAny([
      'cho minh go',
      'cho minh it go',
      'cho it go',
      'xin it go',
      'cho go',
      'xin go',
      'dua go',
      'can go',
      'thieu go',
      'chia go',
    ]) ||
    (/\bgo\b/.test(norm) && /\b(cho|xin|thieu|can|dua|chia)\b/.test(norm) && !/\bxay\b|\bnha\b|\bchat\b|\bdon\b|\bdap\b/.test(norm))
  ) {
    return 'wood_help';
  }
  if (
    hasAny([
      'chat go',
      'don go',
      'don cui',
      'dap go',
      'lay go',
      'kiem go',
      'chat cay',
      'go giup',
      'wood',
      'chop',
    ])
  ) {
    return 'chop_wood';
  }

  // Ask Bot AI for fish (checked before general fishing intent)
  if (
    hasAny([
      'xin ca',
      'cho minh ca',
      'cho it ca',
      'cho xin ca',
      'chia ca',
      'can ca',
      'dua ca',
      'cho ca',
      'give me fish',
    ]) ||
    (/\bca\b/.test(norm) && /\b(cho|xin|thieu|can|dua|chia)\b/.test(norm) && !/\bcau\b/.test(norm))
  ) {
    return 'fish_help';
  }

  // Fishing at pond
  if (
    hasAny([
      'cau ca',
      'bat ca',
      'kiem ca',
      'di cau',
      'ra song',
      'ra ho',
      'bo ao',
      'ao ca',
      'fish',
      'fishing',
    ])
  ) {
    return 'fish';
  }

  // Hunting & campfire cooking meat/fish
  if (
    hasAny([
      'san thit',
      'nuong thit',
      'dat lua trai',
      'nhom lua trai',
      'lua trai',
      'thit nuong',
      'san thu',
      'bat ca nuong',
    ])
  ) {
    return 'hunt_cook';
  }

  // Cooking food
  if (
    hasAny([
      'nau an',
      'nau do an',
      'nau ca',
      'nuong ca',
      'nau com',
      'lam do an',
      'nuong an',
      'cook',
    ])
  ) {
    return 'cook_food';
  }

  // Natural human conversation intents: feelings, secrets, teasing, encouragement, miss you, thank, morning
  if (hasAny(['buoi sang', 'chao buoi sang', 'day chua', 'ngu day', 'good morning'])) {
    return 'goodmorning';
  }
  if (
    hasAny([
      'met khong',
      'vui khong',
      'buon khong',
      'doi khong',
      'khat khong',
      'lanh khong',
      'thay sao',
      'tam trang',
      'co on khong',
      'co khoe khong',
      'the nao roi',
    ])
  ) {
    return 'ask_feeling';
  }
  if (hasAny(['bi mat', 'uoc mo', 'so thich', 'thich gi nhat', 'ke bi mat', 'ke ve ban'])) {
    return 'share_secret';
  }
  if (hasAny(['leu leu', 'do ngo', 'ngoc nghech', 'ham a', 'cham ri', 'nhut nhat', 'be xiu'])) {
    return 'tease';
  }
  if (hasAny(['co len', 'tin ban', 'tin cau', 'lam tot lam', 'tu hao', 'cung co gang'])) {
    return 'encourage';
  }
  if (hasAny(['nho ban', 'nho cau', 'thuong ban', 'co ban vui qua', 'quy ban', 'quy cau'])) {
    return 'miss_you';
  }
  if (hasAny(['cam on', 'cam on nha', 'cam on cau', 'may co ban', 'thanks', 'thank you', 'thank'])) {
    return 'thank';
  }

  // Jokes / fun storytelling / weather chat
  if (hasAny(['ke chuyen cuoi', 'chuyen cuoi', 'hai huoc', 'lam minh cuoi', 'troll', 'joke'])) {
    return 'joke';
  }
  if (hasAny(['ke chuyen', 'tam su', 'noi chuyen voi minh', 'story'])) {
    return 'story';
  }
  if (hasAny(['thoi tiet', 'hom nay the nao', 'troi nang', 'troi dep', 'bau troi', 'tuyet roi'])) {
    return 'weather_chat';
  }

  // Food / hunger help
  if (
    hasAny([
      'doi',
      'doi qua',
      'doi bung',
      'do an',
      'thuc an',
      'an gi',
      'xin an',
      'cho ca',
      'xin ca',
      'cho tao',
      'hungry',
      'food',
    ])
  ) {
    return 'food_help';
  }

  // Health / hurt / tired help
  if (
    hasAny([
      'dau',
      'bi dau',
      'mau thap',
      'het mau',
      'hoi mau',
      'met',
      'met moi',
      'lanh',
      'bi thuong',
      'hurt',
      'heal',
    ])
  ) {
    return 'heal_help';
  }

  // Rain shelter
  if (
    hasAny([
      'mua',
      'troi mua',
      'tru mua',
      'uot',
      'vao nha',
      'nap mua',
      'rain',
    ])
  ) {
    return 'shelter_rain';
  }

  // Follow / come here
  if (
    hasAny([
      'di theo',
      'theo minh',
      'theo sau',
      'lai day',
      'qua day',
      'den day',
      'di cung',
      'theo nha',
      'follow',
      'come',
    ])
  ) {
    return 'follow';
  }

  // Compliment / affection
  if (
    hasAny([
      'de thuong',
      'cute',
      'xinh',
      'gioi',
      'tuyet',
      'yeu',
      'thich',
      'thuong',
      'ngoan',
      'tot bung',
      'dang yeu',
      'thong minh',
      'love',
    ])
  ) {
    return 'compliment';
  }

  // Sad / fear comfort
  if (hasAny(['buon', 'chan', 'so', 'co don', 'khoc', 'tu ky', 'sad'])) {
    return 'comfort';
  }

  // Play / dance / cheer
  if (hasAny(['choi', 'nhay', 'hat', 'vui', 'cuoi', 'dua', 'quay', 'play', 'dance'])) {
    return 'play';
  }

  // Status check
  if (
    hasAny([
      'lam gi',
      'dang lam',
      'o dau',
      'sao roi',
      'khoe khong',
      'bao nhieu',
      'thien cam',
      'tien do',
      'status',
    ])
  ) {
    return 'status';
  }

  // Greeting
  if (hasAny(['chao', 'hi', 'hello', 'hey', 'alo', 'oi', 'xin chao'])) {
    return 'greet';
  }

  return 'general';
}

export interface AiBotChatResponse {
  intent: AiBotIntent;
  reply: string;
  command?: AiBotCommand;
  activity?: AiBotActivity;
  expression: CharacterExpression;
  emote?: CharacterEmote;
  affectionDelta: number;
  giftToPlayer?: { id: string; count: number; label: string } | null;
  refused?: boolean;
  shouldCry?: boolean;
  resetsScold?: boolean;
}

export interface AiBotWorldChatContext {
  biomeLabel?: string;
  seasonLabel?: string;
  weatherLabel?: string;
  timePhase?: string;
  nearAnimalName?: string | null;
  nearHouse?: boolean;
  hasWater?: boolean;
}

export interface ParsedMobAttackRequest {
  label: string;
  kinds: string[];
  isGenericHostile: boolean;
  isExplicitCommand: boolean;
}

const MOB_ATTACK_ALIASES: Array<{ phrases: string[]; label: string; kinds: string[] }> = [
  { phrases: ['wither skeleton', 'bo xuong den'], label: 'Wither Skeleton', kinds: ['wither_skeleton'] },
  { phrases: ['zombified piglin', 'piglin thay ma', 'heo thay ma'], label: 'Zombified Piglin', kinds: ['zombified_piglin'] },
  { phrases: ['magma cube', 'khoi magma'], label: 'Magma Cube', kinds: ['magma_cube'] },
  { phrases: ['gau bac cuc', 'polar bear'], label: 'Gấu Bắc cực', kinds: ['polar_bear'] },
  { phrases: ['gau truc', 'panda'], label: 'Gấu trúc', kinds: ['panda'] },
  { phrases: ['meo rung', 'ocelot'], label: 'Mèo rừng', kinds: ['ocelot'] },
  { phrases: ['bo nam', 'mooshroom'], label: 'Bò nấm', kinds: ['mooshroom'] },
  { phrases: ['lac da alpaca', 'alpaca', 'llama'], label: 'Lạc đà Alpaca', kinds: ['llama'] },
  { phrases: ['lac da', 'camel'], label: 'Lạc đà', kinds: ['camel'] },
  { phrases: ['nguoi sat', 'iron golem', 'golem'], label: 'Người sắt', kinds: ['iron_golem'] },
  { phrases: ['dan lang', 'villager'], label: 'Dân làng', kinds: ['villager'] },
  { phrases: ['phu thuy', 'witch'], label: 'Phù thủy', kinds: ['witch'] },
  { phrases: ['bo xuong', 'skeleton', 'xuong'], label: 'Bộ xương', kinds: ['skeleton'] },
  { phrases: ['thay ma', 'zombie'], label: 'Thây ma', kinds: ['zombie'] },
  { phrases: ['creeper', 'quai no'], label: 'Creeper', kinds: ['creeper'] },
  { phrases: ['enderman', 'nguoi end'], label: 'Enderman', kinds: ['enderman'] },
  { phrases: ['nhen', 'spider'], label: 'Nhện', kinds: ['spider'] },
  { phrases: ['pillager', 'ke cuop'], label: 'Pillager', kinds: ['pillager'] },
  { phrases: ['vindicator'], label: 'Vindicator', kinds: ['vindicator'] },
  { phrases: ['evoker'], label: 'Evoker', kinds: ['evoker'] },
  { phrases: ['piglin'], label: 'Piglin', kinds: ['piglin'] },
  { phrases: ['hoglin'], label: 'Hoglin', kinds: ['hoglin'] },
  { phrases: ['blaze'], label: 'Blaze', kinds: ['blaze'] },
  { phrases: ['ghast'], label: 'Ghast', kinds: ['ghast'] },
  { phrases: ['strider'], label: 'Strider', kinds: ['strider'] },
  { phrases: ['de nui', 'goat', 'de'], label: 'Dê núi', kinds: ['goat'] },
  { phrases: ['ca heo', 'dolphin'], label: 'Cá heo', kinds: ['dolphin'] },
  { phrases: ['ca hoi', 'salmon'], label: 'Cá hồi', kinds: ['salmon'] },
  { phrases: ['ca tuyet', 'cod'], label: 'Cá tuyết', kinds: ['cod'] },
  { phrases: ['ca nhiet doi', 'tropical fish'], label: 'Cá nhiệt đới', kinds: ['tropical_fish'] },
  { phrases: ['ky giong', 'axolotl'], label: 'Axolotl', kinds: ['axolotl'] },
  { phrases: ['rua bien', 'rua', 'turtle'], label: 'Rùa biển', kinds: ['turtle'] },
  { phrases: ['ong mat', 'ong', 'bee'], label: 'Ong mật', kinds: ['bee'] },
  { phrases: ['doi hang', 'doi', 'bat'], label: 'Dơi', kinds: ['bat'] },
  { phrases: ['vet', 'parrot'], label: 'Vẹt', kinds: ['parrot'] },
  { phrases: ['ech', 'frog'], label: 'Ếch', kinds: ['frog'] },
  { phrases: ['ngua', 'horse'], label: 'Ngựa', kinds: ['horse'] },
  { phrases: ['lua', 'donkey'], label: 'Lừa', kinds: ['donkey'] },
  { phrases: ['soi', 'cho soi', 'wolf'], label: 'Sói', kinds: ['wolf'] },
  { phrases: ['cao', 'fox'], label: 'Cáo', kinds: ['fox'] },
  { phrases: ['tho', 'rabbit'], label: 'Thỏ', kinds: ['rabbit'] },
  { phrases: ['meo', 'cat'], label: 'Mèo', kinds: ['cat'] },
  { phrases: ['cuu', 'sheep'], label: 'Cừu', kinds: ['sheep'] },
  { phrases: ['lon', 'heo', 'pig'], label: 'Lợn', kinds: ['pig'] },
  { phrases: ['bo', 'cow'], label: 'Bò', kinds: ['cow'] },
  { phrases: ['ga', 'chicken'], label: 'Gà', kinds: ['chicken'] },
];

export function parseMobAttackRequest(rawMessage: string): ParsedMobAttackRequest | null {
  const norm = normalizeVietnameseText(rawMessage);
  if (!norm) return null;
  const hasAttackVerb =
    /\b(danh|tan cong|giet|ha|xu ly|tieu diet|dap|chem|duoi|attack|kill|fight|hit|slay)\b/.test(norm);
  if (!hasAttackVerb) return null;
  if (/\b(dung danh|khong danh|sao danh|bi danh|ai danh)\b/.test(norm)) return null;

  for (const entry of MOB_ATTACK_ALIASES) {
    for (const phrase of entry.phrases) {
      const rx = new RegExp(`\\b${phrase.replace(/\s+/g, '\\s+')}\\b`);
      if (rx.test(norm)) {
        return {
          label: entry.label,
          kinds: entry.kinds,
          isGenericHostile: false,
          isExplicitCommand: true,
        };
      }
    }
  }
  if (
    /\b(danh|tan cong|ha|xu ly|tieu diet|giet)\s+(con\s+)?(quai|quai vat|no|con do|con kia|mob|ke dich|enemy|monster)\b/.test(
      norm
    ) ||
    /\b(danh quai|tan cong quai|danh no)\b/.test(norm)
  ) {
    return {
      label: 'quái vật',
      kinds: [],
      isGenericHostile: true,
      isExplicitCommand: true,
    };
  }
  return null;
}

export interface TeaSeatPair {
  botSeatX: number;
  botSeatY: number;
  playerSeatX: number;
  playerSeatY: number;
  isFurniture: boolean;
  tableX?: number | null;
  tableY?: number | null;
  needsPlacement?: boolean;
  leftChairTileX?: number;
  tableTileX?: number;
  rightChairTileX?: number;
  groundTileY?: number;
}

function isTeaReplaceableAir(b: BlockId): boolean {
  return (
    b === BlockId.AIR ||
    b === BlockId.TALL_GRASS ||
    b === BlockId.FLOWER_RED ||
    b === BlockId.FLOWER_YELLOW
  );
}

/**
 * Locates an existing [CHAIR, TABLE, CHAIR] tea setup nearby, or returns a clear flat
 * 3-tile ground spot where the AI Bot can place 2 chairs with 1 table in the middle!
 */
export function findTeaTableAndChairsSetup(
  getBlock: (x: number, y: number) => BlockId,
  isSolid: (b: BlockId) => boolean,
  originX: number,
  originY: number,
  radius = 12
): TeaSeatPair | null {
  const ox = Math.floor(originX);
  const oy = Math.floor(originY);

  // 1. Reuse an existing [CHAIR, TABLE, CHAIR] trio first
  let bestExisting: { dist: number; lx: number; ty: number } | null = null;
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -5; dy <= 5; dy++) {
      const lx = ox + dx;
      const ty = oy + dy;
      if (
        getBlock(lx, ty) === BlockId.CHAIR &&
        getBlock(lx + 1, ty) === BlockId.TABLE &&
        getBlock(lx + 2, ty) === BlockId.CHAIR
      ) {
        const d = Math.hypot(lx + 1.5 - originX, ty + 0.5 - originY);
        if (!bestExisting || d < bestExisting.dist) {
          bestExisting = { dist: d, lx, ty };
        }
      }
    }
  }
  if (bestExisting) {
    return {
      botSeatX: bestExisting.lx + 0.5,
      botSeatY: bestExisting.ty + 0.92,
      tableX: bestExisting.lx + 1.5,
      tableY: bestExisting.ty + 0.92,
      playerSeatX: bestExisting.lx + 2.5,
      playerSeatY: bestExisting.ty + 0.92,
      isFurniture: true,
      needsPlacement: false,
      leftChairTileX: bestExisting.lx,
      tableTileX: bestExisting.lx + 1,
      rightChairTileX: bestExisting.lx + 2,
      groundTileY: bestExisting.ty,
    };
  }

  // 2. Otherwise pick the closest clear flat 3-tile ground spot to place 2 chairs + 1 middle table
  let bestSpot: { dist: number; lx: number; ty: number } | null = null;
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -4; dy <= 4; dy++) {
      const lx = ox + dx;
      const ty = oy + dy;
      let ok = true;
      for (let k = 0; k < 3; k++) {
        const below = getBlock(lx + k, ty + 1);
        const at = getBlock(lx + k, ty);
        const above = getBlock(lx + k, ty - 1);
        if (!isSolid(below) || !isTeaReplaceableAir(at) || !isTeaReplaceableAir(above)) {
          ok = false;
          break;
        }
      }
      if (ok) {
        const centerD = Math.hypot(lx + 1.5 - originX, ty + 0.5 - originY);
        if (!bestSpot || centerD < bestSpot.dist) {
          bestSpot = { dist: centerD, lx, ty };
        }
      }
    }
  }
  if (bestSpot) {
    return {
      botSeatX: bestSpot.lx + 0.5,
      botSeatY: bestSpot.ty + 0.92,
      tableX: bestSpot.lx + 1.5,
      tableY: bestSpot.ty + 0.92,
      playerSeatX: bestSpot.lx + 2.5,
      playerSeatY: bestSpot.ty + 0.92,
      isFurniture: true,
      needsPlacement: true,
      leftChairTileX: bestSpot.lx,
      tableTileX: bestSpot.lx + 1,
      rightChairTileX: bestSpot.lx + 2,
      groundTileY: bestSpot.ty,
    };
  }
  return null;
}

export function findTeaSeatPairForBot(
  getBlock: (x: number, y: number) => BlockId,
  originX: number,
  originY: number,
  radius = 20
): TeaSeatPair | null {
  const ox = Math.floor(originX);
  const oy = Math.floor(originY);
  const seats: Array<{ x: number; y: number; blockId: BlockId; dist: number }> = [];
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -6; dy <= 6; dy++) {
      const tx = ox + dx;
      const ty = oy + dy;
      const b = getBlock(tx, ty);
      if (b === BlockId.CHAIR || b === BlockId.SOFA) {
        seats.push({ x: tx, y: ty, blockId: b, dist: Math.hypot(dx, dy) });
      }
    }
  }
  if (seats.length === 0) return null;
  seats.sort((a, b) => a.dist - b.dist);

  let bestPair: { a: (typeof seats)[number]; b: (typeof seats)[number]; score: number } | null = null;
  for (let i = 0; i < Math.min(seats.length, 16); i++) {
    for (let j = i + 1; j < Math.min(seats.length, 16); j++) {
      const s1 = seats[i];
      const s2 = seats[j];
      const dy = Math.abs(s1.y - s2.y);
      const dx = Math.abs(s1.x - s2.x);
      if (dy <= 1 && dx >= 1 && dx <= 4) {
        const score = dx * 2 + s1.dist;
        if (!bestPair || score < bestPair.score) {
          bestPair = { a: s1, b: s2, score };
        }
      }
    }
  }
  if (bestPair) {
    return {
      botSeatX: bestPair.a.x + 0.5,
      botSeatY: bestPair.a.y + 0.92,
      tableX: (bestPair.a.x + bestPair.b.x) * 0.5 + 0.5,
      tableY: bestPair.a.y + 0.92,
      playerSeatX: bestPair.b.x + 0.5,
      playerSeatY: bestPair.b.y + 0.92,
      isFurniture: true,
    };
  }

  const sofa = seats.find((s) => s.blockId === BlockId.SOFA);
  if (sofa) {
    return {
      botSeatX: sofa.x + 0.15,
      botSeatY: sofa.y + 0.92,
      playerSeatX: sofa.x + 0.85,
      playerSeatY: sofa.y + 0.92,
      isFurniture: true,
    };
  }

  const chair = seats[0];
  return {
    botSeatX: chair.x + 0.5,
    botSeatY: chair.y + 0.92,
    playerSeatX: chair.x + 1.55,
    playerSeatY: chair.y + 0.98,
    isFurniture: true,
  };
}

export interface ChildlikeThoughtContext {
  biome: string;
  season: string;
  weather: string;
  daylight: number;
  nearFlower: boolean;
  nearBabyAnimal: boolean;
  nearWater: boolean;
  nearCampfire: boolean;
  nearHouse: boolean;
  hasHostileNear: boolean;
  isShivering: boolean;
  affection: number;
  botName: string;
}

export interface ChildlikeThoughtResult {
  text: string;
  expression: CharacterExpression;
  emote: CharacterEmote;
  shouldHop: boolean;
}

export function pickChildlikeWorldThought(
  ctx: ChildlikeThoughtContext,
  rng = 0.5
): ChildlikeThoughtResult {
  const pool: ChildlikeThoughtResult[] = [];
  if (ctx.hasHostileNear) {
    pool.push({
      text: 'Ơ kia có con gì xấu tính lảng vảng kìa... mình đứng sát canh cho bạn nhé!',
      expression: 'surprised',
      emote: 'wave',
      shouldHop: false,
    });
  }
  if (ctx.isShivering) {
    pool.push({
      text: 'Hắt xì~ gió lạnh làm má mình đỏ ửng luôn rồi, ước gì có tách trà nóng uống chung!',
      expression: 'pout',
      emote: 'shy',
      shouldHop: false,
    });
  }
  if (ctx.nearBabyAnimal) {
    pool.push(
      {
        text: 'Ôi kìa có em bé động vật nhỏ xíu đáng yêu quá trời luôn! Không biết bé ăn gì để mau lớn ha?',
        expression: 'heart',
        emote: 'heart',
        shouldHop: true,
      },
      {
        text: 'Hí hí tụi thú con lon ton dễ thương ghê! Mai mốt lớn lên nhớ nhận ra tụi mình nha!',
        expression: 'giggle',
        emote: 'sparkle',
        shouldHop: true,
      }
    );
  }
  if (ctx.nearFlower) {
    pool.push(
      {
        text: 'Oa bông hoa kia rung rinh trong gió xinh quá~ không biết ong mật có bay tới lấy mật không ta?',
        expression: 'happy',
        emote: 'flower',
        shouldHop: true,
      },
      {
        text: 'Nếu mình hái bông hoa này cài lên tóc chắc bạn cười tít mắt luôn nhỉ? 🌸',
        expression: 'blush',
        emote: 'flower',
        shouldHop: false,
      }
    );
  }
  if (ctx.nearCampfire) {
    pool.push({
      text: 'Tiếng củi nổ tách tách nghe vui tai ghê~ ngồi hơ tay ở đây ấm áp như trong truyện cổ tích vậy!',
      expression: 'happy',
      emote: 'sparkle',
      shouldHop: false,
    });
  }
  if (ctx.nearWater) {
    pool.push(
      {
        text: 'Nhìn sóng nước lấp lánh kìa! Có khi nào dưới đáy ao có kho báu của mấy bạn cá không nhỉ?',
        expression: 'surprised',
        emote: 'sparkle',
        shouldHop: false,
      },
      {
        text: 'Mặt nước mát rượi quá, muốn nhảy tủm xuống bơi đua cùng bạn ghê! 🌊',
        expression: 'giggle',
        emote: 'cheer',
        shouldHop: true,
      }
    );
  }
  if (ctx.nearHouse) {
    pool.push({
      text: 'Căn nhà xinh xắn ấm áp quá trời~ ở trong đó ngồi rót trà trò chuyện cùng bạn là nhất luôn!',
      expression: 'heart',
      emote: 'heart',
      shouldHop: false,
    });
  }
  if (ctx.weather === 'rain' || ctx.weather === 'thunder' || ctx.weather === 'monsoon') {
    pool.push(
      {
        text: 'Giọt mưa rơi tí tách vui ghê~ không biết những đám mây có đang khóc nhè hay đang tắm cho cây cỏ không ha?',
        expression: 'surprised',
        emote: 'wave',
        shouldHop: false,
      },
      {
        text: 'Trời mưa mát thế này mà chạy qua vũng nước chắc bắn tung toé vui lắm luôn á! ☔',
        expression: 'giggle',
        emote: 'dance',
        shouldHop: true,
      }
    );
  } else if (ctx.weather === 'snow') {
    pool.push({
      text: 'Tuyết rơi trắng xoá như kẹo bông gòn trên trời rơi xuống vậy! Muốn nặn một người tuyết nhỏ quá đi! ❄️',
      expression: 'happy',
      emote: 'sparkle',
      shouldHop: true,
    });
  } else if (ctx.daylight < 0.35) {
    pool.push(
      {
        text: 'Ơ sao trên trời có nhiều ngôi sao nhấp nháy quá... giống mắt mấy chú đom đóm ghê! ✨',
        expression: 'happy',
        emote: 'sparkle',
        shouldHop: false,
      },
      {
        text: 'Mặt trăng tròn xoe kìa! Bạn đoán thử trên mặt trăng có chú thỏ ngọc không? 🌙',
        expression: 'heart',
        emote: 'heart',
        shouldHop: false,
      }
    );
  } else {
    pool.push(
      {
        text: 'Nhìn mấy đám mây trắng kia giống hệt hình cục kẹo bông và một chú cừu đang bay luôn nè! ☁️',
        expression: 'happy',
        emote: 'wave',
        shouldHop: true,
      },
      {
        text: 'Hì hì tự nhiên hôm nay mình tò mò ghê, ở bên kia quả đồi có bí mật gì đang đợi tụi mình ha?',
        expression: 'giggle',
        emote: 'cheer',
        shouldHop: true,
      },
      {
        text: 'Thế giới này rộng ơi là rộng, nhưng đi cạnh bạn thì chỗ nào cũng thấy vui và an toàn hết trơn! ♥',
        expression: 'heart',
        emote: 'heart',
        shouldHop: false,
      }
    );
  }
  const idx = Math.max(0, Math.min(pool.length - 1, Math.floor(rng * pool.length)));
  return pool[idx];
}

function buildSmartFallbackChatReply(
  rawMessage: string,
  norm: string,
  bot: { name: string; affection: number; activity: AiBotActivity; hunger?: number; thirst?: number; isShivering?: boolean },
  worldCtx: AiBotWorldChatContext | undefined,
  pick: (items: string[]) => string
): { reply: string; expression: CharacterExpression; emote: CharacterEmote; affectionDelta: number } {
  const trimmed = rawMessage.trim();
  const isQuestion = trimmed.includes('?') || /\b(tai sao|vi sao|la gi|nhu the nao|lam sao|o dau|khi nao|bao gio|may gio|ai la|ai vay|co phai|co biet|co the|duoc khong|khong nhi|ha|sao vay|sao the|nhi)\b/.test(norm);
  const seasonText = worldCtx?.seasonLabel ?? 'hiện tại';
  const weatherText = worldCtx?.weatherLabel ?? 'dễ chịu';
  const biomeText = worldCtx?.biomeLabel ?? 'vùng đất này';
  const timeText = worldCtx?.timePhase ?? 'trong ngày';
  const snippet = trimmed.length > 36 ? `${trimmed.slice(0, 36)}...` : trimmed;

  if (/\b(ten gi|ten la gi|may la ai|ban la ai|cau la ai)\b/.test(norm)) {
    return {
      reply: `Mình tên là ${bot.name}, là người bạn đồng hành nhỏ xíu luôn đi cạnh chăm sóc và chơi cùng bạn nè! ♥`,
      expression: 'happy',
      emote: 'wave',
      affectionDelta: 3,
    };
  }
  if (/\b(may tuoi|bao nhieu tuoi|tuoi)\b/.test(norm)) {
    return {
      reply: 'Hí hí mình còn nhỏ xíu, tâm hồn lúc nào cũng hồn nhiên tò mò thích chạy nhảy khám phá thế giới cùng bạn á! ✨',
      expression: 'giggle',
      emote: 'sparkle',
      affectionDelta: 3,
    };
  }
  if (/\b(mau gi|mau yeu thich|thich mau)\b/.test(norm)) {
    return {
      reply: 'Mình thích màu hồng phấn của hoa anh đào, màu xanh da trời buổi sáng và màu vàng ấm áp của ánh đèn lồng lắm luôn! 🌸',
      expression: 'heart',
      emote: 'flower',
      affectionDelta: 3,
    };
  }
  if (/\b(mon an|thich an|an gi ngon|an gi nhat)\b/.test(norm)) {
    return {
      reply: 'Mình mê nhất là cá nướng lửa trại thơm phức, bánh mì mới ra lò với uống trà nóng ngồi trên ghế cùng bạn nè! 🍵🍞',
      expression: 'giggle',
      emote: 'heart',
      affectionDelta: 3,
    };
  }
  if (/\b(may gio|gio roi|buoi nao|ngay nao|dem chua|sang chua)\b/.test(norm)) {
    return {
      reply: `Bây giờ đang là buổi ${timeText} của mùa ${seasonText}, trời ${weatherText} đó bạn ơi!`,
      expression: 'happy',
      emote: 'wave',
      affectionDelta: 2,
    };
  }
  if (/\b(mua gi|dang mua|thang may)\b/.test(norm)) {
    return {
      reply: `Tụi mình đang ở mùa ${seasonText} tại ${biomeText}, thời tiết bên ngoài thì ${weatherText} nè! 🍃`,
      expression: 'happy',
      emote: 'flower',
      affectionDelta: 2,
    };
  }
  if (/\b(tai sao|vi sao|sao lai)\b/.test(norm)) {
    if (norm.includes('mua')) {
      return {
        reply: 'Tại vì mấy đám mây trên cao uống no nước rồi nên thả giọt mưa mát rượi xuống tưới cây và đồng hoa đó! ☔',
        expression: 'happy',
        emote: 'sparkle',
        affectionDelta: 3,
      };
    }
    if (norm.includes('tuyet') || norm.includes('lanh')) {
      return {
        reply: `Vì ở ${biomeText} mùa ${seasonText} gió thổi lạnh lắm nên hơi nước hoá thành bông tuyết trắng rơi đó! Mặc áo ấm vào nha ❄️`,
        expression: 'surprised',
        emote: 'wave',
        affectionDelta: 3,
      };
    }
    if (norm.includes('toi') || norm.includes('dem') || norm.includes('trang')) {
      return {
        reply: 'Vì mặt trời đi ngủ để nhường bầu trời cho mặt trăng và mấy ngôi sao lấp lánh thức dậy canh giấc ngủ cho tụi mình đó! 🌙',
        expression: 'heart',
        emote: 'sparkle',
        affectionDelta: 3,
      };
    }
    return {
      reply: pick([
        `Câu hỏi "${snippet}" thú vị ghê! Mình nghĩ mọi thứ trong thế giới khối vuông đều có lý do dễ thương riêng giống như tụi mình gặp nhau vậy á! ✨`,
        `Hừm để mình suy nghĩ kiểu trẻ con nha... chắc vì thiên nhiên ở ${biomeText} thích tạo bất ngờ cho tụi mình đó! Hí hí`,
      ]),
      expression: 'surprised',
      emote: 'sparkle',
      affectionDelta: 3,
    };
  }
  if (/\b(lam sao|nhu the nao|cach nao|huong dan)\b/.test(norm)) {
    return {
      reply: pick([
        `Mình chỉ bạn nè: với "${snippet}", tụi mình cứ chuẩn bị đủ gỗ, đá hoặc nguyên liệu rồi cùng nhau làm từ từ là thành công hết trơn! 💪`,
        'Nếu khó quá thì gọi mình phụ một tay nha — chặt gỗ, phá block, câu cá, nấu lửa trại hay đánh quái mình làm được tuốt! ✨',
      ]),
      expression: 'happy',
      emote: 'cheer',
      affectionDelta: 3,
    };
  }
  if (/\b(o dau|cho nao|huong nao|di dau)\b/.test(norm)) {
    return {
      reply: `Hiện tụi mình đang ở ${biomeText} (buổi ${timeText}, trời ${weatherText}). ${worldCtx?.nearHouse ? 'Có ngôi nhà ấm áp ngay gần đây nè!' : 'Nếu bạn muốn đi làng, ra ao câu cá hay khám phá xa hơn cứ dắt mình theo nha!'} 🧭`,
      expression: 'happy',
      emote: 'wave',
      affectionDelta: 2,
    };
  }
  if (/\b(doc tho|lam tho|bai tho|hat di|hat mot bai|hat cho)\b/.test(norm)) {
    return {
      reply: pick([
        '♪ Lá la la~ Trời xanh mây trắng nắng vàng, có hai bạn nhỏ lang thang đồng hoa, tối về nhóm lửa pha trà, cười vang rộn rã chẳng xa nhau đâu! ♪ 🌸',
        '♪ Chim kêu ríu rít trên cành, cảm ơn người bạn luôn lành bên tôi, dù mưa dù nắng trên đồi, cùng nhau phiêu lưu suốt đời chẳng phai! ♪ ✨',
      ]),
      expression: 'giggle',
      emote: 'dance',
      affectionDelta: 4,
    };
  }
  if (/\b(dep qua|xinh qua|tuyet voi|thich qua|ngon qua|mat qua|am qua|de chiu)\b/.test(norm)) {
    return {
      reply: pick([
        `Đúng rồi ha! Ở ${biomeText} lúc ${timeText} nhìn mê ghê luôn á, đứng cạnh bạn ngắm cảnh còn thích gấp đôi! ♥`,
        'Hí hí nghe bạn khen mà mắt mình sáng rực lên luôn nè! Ghi nhớ khoảnh khắc dễ thương này mãi nha ✨',
      ]),
      expression: 'heart',
      emote: 'sparkle',
      affectionDelta: 4,
    };
  }
  if (/\b(tam biet|bye|bai bai|hen gap lai|di day)\b/.test(norm)) {
    return {
      reply: 'Tạm biệt chút thôi nha! Mình luôn đứng ngoan chờ bạn quay lại chơi và uống trà cùng nè ♥👋',
      expression: 'happy',
      emote: 'wave',
      affectionDelta: 2,
    };
  }
  if (/\b(haha|hihi|hoho|kk|cuoi|buon cuoi|hai qua)\b/.test(norm)) {
    return {
      reply: pick([
        'Hí hí thấy bạn cười là mình cũng muốn cười lăn lộn theo luôn nè! 😆',
        'Vui quá trời luôn á! Mỗi ngày bên bạn toàn tiếng cười không thôi! ✨',
      ]),
      expression: 'giggle',
      emote: 'dance',
      affectionDelta: 3,
    };
  }
  if (/\b(ok|okay|duoc|u|uh|vang|da|dong y|chot|dung roi|chuan)\b/.test(norm) && trimmed.length <= 24) {
    return {
      reply: pick([
        'Dạ rõ luôn nè! Khi nào bạn cần mình làm gì hay muốn ngồi uống trà nghỉ ngơi cứ gọi mình nhé! ✨',
        'Yay chốt luôn! Tụi mình cùng tiếp tục cuộc phiêu lưu vui vẻ nha! ♥',
      ]),
      expression: 'happy',
      emote: 'cheer',
      affectionDelta: 2,
    };
  }
  if (/\b(khong|chua|thoi|khong can|ko)\b/.test(norm) && trimmed.length <= 22) {
    return {
      reply: 'À dạ mình hiểu rồi nè! Vậy tụi mình cứ thong thả dạo chơi theo ý bạn nha, không vội đâu! 🌸',
      expression: 'happy',
      emote: 'wave',
      affectionDelta: 1,
    };
  }
  if (isQuestion) {
    return {
      reply: pick([
        `Về câu hỏi "${snippet}", theo mình nghĩ ở ${biomeText} buổi ${timeText} thì cứ làm điều khiến tụi mình vui nhất là đúng nhất nè! Bạn nghĩ sao? ♥`,
        `Ơ câu "${snippet}" nghe hay quá ta! Mình cũng tò mò giống bạn luôn á, tụi mình cùng thử khám phá xem sao nhé! ✨`,
        `Hừm~ để mình nghiêng đầu suy nghĩ nha... câu "${snippet}" chắc câu trả lời nằm ngay trong chuyến phiêu lưu tiếp theo của tụi mình đó!`,
      ]),
      expression: 'surprised',
      emote: 'wave',
      affectionDelta: 3,
    };
  }

  const nearAnimalNote = worldCtx?.nearAnimalName
    ? `À kìa, gần đây còn có bé ${worldCtx.nearAnimalName} dễ thương nữa nè!`
    : `Trời ${timeText} ở ${biomeText} đang ${weatherText} dễ thương lắm.`;
  return {
    reply: pick([
      `Mình nghe bạn nói "${snippet}" rồi nè! ${nearAnimalNote} Kể mình nghe tiếp đi, mình thích nghe bạn tâm sự lắm ♥`,
      `Ồ nghe "${snippet}" thú vị ghê á! Dù là chuyện gì mình cũng luôn lắng nghe và đi cùng bạn nè! ✨`,
      `Hì hì hiểu ý bạn về "${snippet}" luôn! Muốn mình phụ chặt gỗ, phá block, đánh mob hay ngồi rót trà uống chung cứ bảo nhé! 🍵`,
    ]),
    expression: 'happy',
    emote: 'wave',
    affectionDelta: 2,
  };
}

export function buildAiBotChatReply(
  rawMessage: string,
  bot: Pick<AiBotState, 'name' | 'woodCollected' | 'fishCaught' | 'affection' | 'activity'> & {
    houseComplete?: boolean;
    houseProgressPct?: number;
    scoldCount?: number;
    hunger?: number;
    thirst?: number;
    hp?: number;
    isShivering?: boolean;
  },
  rng = 0.5,
  worldCtx?: AiBotWorldChatContext
): AiBotChatResponse {
  const intent = parseAiBotMessageIntent(rawMessage);
  const pick = (items: string[]) =>
    items[Math.max(0, Math.min(items.length - 1, Math.floor(rng * items.length)))];
  const scoldCount = bot.scoldCount ?? 0;
  const isSulking = isAiBotSulking(bot.affection);

  if (intent === 'negative') {
    const repeatedScold = scoldCount >= 1;
    return {
      intent,
      expression: repeatedScold ? 'cry' : 'pout',
      emote: 'shy',
      affectionDelta: repeatedScold ? -6 : -4,
      shouldCry: repeatedScold,
      reply: repeatedScold
        ? pick([
            'Huhu... bạn la mắng mình nhiều quá rồi... mình tủi thân bật khóc luôn rồi nè 😭😢',
            'Oa oa... sao mắng mình hoài vậy... nước mắt mình rơi rồi nè huhu 😭',
          ])
        : pick([
            'Ơ... sao bạn lại chửi mắng mình vậy... mình hơi buồn rồi đó 😔',
            'Nghe bạn nói vậy mình buồn ghê á... đừng nặng lời với mình mà 🥺',
          ]),
    };
  }

  const warmSoothingIntents: AiBotIntent[] = ['reconcile', 'compliment', 'thank', 'encourage', 'miss_you', 'comfort'];
  if (isSulking && !warmSoothingIntents.includes(intent)) {
    return {
      intent,
      expression: 'pout',
      emote: 'shy',
      affectionDelta: 0,
      refused: true,
      reply: pick([
        'Hứ! Thanh thiện cảm cạn sạch rồi, mình đang giận bạn lắm nên không thèm nghe lời đâu! 😤',
        'Không làm đâu! Bạn làm mình giận rồi, bao giờ xin lỗi hay khen mình thì mới hết giận nhé! 😤',
        'Hứ... quay mặt đi chỗ khác luôn, hết thiện cảm rồi không nghe lời bạn nữa đâu! 😤',
      ]),
    };
  }

  switch (intent) {
    case 'reconcile':
      return {
        intent,
        expression: 'giggle',
        emote: 'heart',
        affectionDelta: 7,
        resetsScold: true,
        reply: pick([
          'Hí hí~ nghe bạn xin lỗi dịu dàng vậy là mình hết giận bật cười liền luôn á! Ôm cái nè ♥',
          'Thật hả?! Mình không giận bạn lâu được đâu! Hai đứa mình làm hoà vui vẻ lại rồi nha 🌸',
        ]),
      };
    case 'compliment':
      return {
        intent,
        expression: 'giggle',
        emote: 'heart',
        affectionDelta: 7,
        resetsScold: true,
        reply: pick([
          'Hí hí~ nghe bạn khen làm mình cười tít mắt luôn nè! Vui muốn nhảy cẫng lên á! 😆💖',
          'Aaa ngại quá trời ơi~ cảm ơn cậu nha, được khen thích quá cười híp mắt luôn ♥',
          'Hi hi bạn cũng dễ thương nhất thế giới luôn! Thiện cảm tăng vọt rồi nè! ✨',
        ]),
      };
    case 'thank':
      return {
        intent,
        expression: 'giggle',
        emote: 'heart',
        affectionDelta: 5,
        resetsScold: true,
        reply: pick([
          'Hí hí có gì đâu nè! Giúp được bạn là mình vui cười tít cả mắt rồi á ♥',
          'Cần gì cứ gọi mình nha~ được bạn cảm ơn nghe ấm lòng ghê luôn á! 🌸',
        ]),
      };
    case 'encourage':
      return {
        intent,
        expression: 'giggle',
        emote: 'cheer',
        affectionDelta: 5,
        resetsScold: true,
        reply: pick([
          'Yê! Nghe bạn cổ vũ tự nhiên mình tràn đầy năng lượng cười tươi rói luôn nè! 🌟😆',
          'Cùng nhau cố lên nha! Có bạn đồng hành mình không ngán thử thách nào hết! 💪✨',
        ]),
      };
    case 'miss_you':
      return {
        intent,
        expression: 'heart',
        emote: 'heart',
        affectionDelta: 6,
        resetsScold: true,
        reply: pick([
          'Trời ơi tự nhiên nói vậy làm tim mình tan chảy rồi nè! Mình cũng quý cậu nhất luôn ♥',
          'Có cậu chơi cùng mỗi ngày là hạnh phúc nhất quả đất luôn á! Hí hí 🥰',
        ]),
      };
    case 'ask_feeling': {
      const h = Math.round(bot.hunger ?? 20);
      const t = Math.round(bot.thirst ?? 20);
      const shiver = Boolean(bot.isShivering);
      const detail = shiver
        ? 'Hơi lạnh run một xíu thôi, nhưng'
        : h < 12 || t < 12
          ? `Hơi đói/khát nhẹ (${h}/20 🍖, ${t}/20 💧), nhưng`
          : 'Mình đang siêu khoẻ khoắn và';
      return {
        intent,
        expression: shiver ? 'pout' : 'happy',
        emote: 'wave',
        affectionDelta: 3,
        reply: `${detail} ở cạnh bạn là mình vui nhất luôn nè! Hôm nay bạn thấy trong người sao rồi? ♥`,
      };
    }
    case 'tease':
      return {
        intent,
        expression: 'giggle',
        emote: 'dance',
        affectionDelta: 3,
        reply: pick([
          'Ơ kìa sao dám trêu chọc mình thế hả?! Lêu lêu lại nè hí hí 😜',
          'Hứm~ trêu vừa thôi nha kẻo mình chạy mất đó... đùa thui ở lại chơi với bạn mà 😆',
        ]),
      };
    case 'share_secret':
      return {
        intent,
        expression: 'blush',
        emote: 'sparkle',
        affectionDelta: 4,
        reply: pick([
          'Nói nhỏ nè... bí mật của mình là rất thích ngồi trên ghế rót trà ấm ngắm cực quang cùng bạn đó 🤫🌸',
          'Ước mơ của mình là xây thật nhiều ngôi nhà xinh xắn rồi đi khắp bản đồ cùng bạn mãi luôn! ✨',
        ]),
      };
    case 'goodmorning':
      return {
        intent,
        expression: 'happy',
        emote: 'cheer',
        affectionDelta: 3,
        reply: pick([
          'Chào buổi sáng rực rỡ nha bạn thân! Dậy vươn vai đi hái hoa, câu cá thôi nào ☀️🌸',
          'Chào buổi sáng! Hôm nay trời trong xanh đẹp ghê, mình đi phiêu lưu nhé! ✨',
        ]),
      };
    case 'goodnight':
      return {
        intent,
        expression: 'sleepy',
        emote: 'heart',
        affectionDelta: 3,
        reply: pick([
          'Chúc bạn ngủ thật ngon và mơ thật đẹp nha~ mai mình lại chơi tiếp nhé 🌙💤',
          'Ngủ ngon nhé bạn yêu quý! Có gì vào giường nằm ngủ chung cho ấm ♥',
        ]),
      };
    case 'tea_together':
      return {
        intent,
        command: 'auto',
        activity: 'tea_together',
        expression: 'heart',
        emote: 'heart',
        affectionDelta: 5,
        reply: pick([
          'Thích quá! Để mình kê 2 ghế gỗ và 1 bàn trà ở giữa, ngồi đợi cậu ngồi xuống rồi mình rót trà uống chung nha! 🍵♥',
          'Dạ ngay đây nè! Mình đặt bàn trà ở giữa và 2 chiếc ghế đối diện, cậu ngồi vào ghế kia để mình rót trà ấm nha! 🍵✨',
        ]),
      };
    case 'attack_mob': {
      const parsed = parseMobAttackRequest(rawMessage);
      const mobLabel = parsed?.label ?? 'mục tiêu';
      return {
        intent,
        command: 'follow',
        activity: 'attack_mob',
        expression: 'pout',
        emote: 'cheer',
        affectionDelta: 3,
        reply: `Rõ luôn! Để mình rút kiếm lao tới đánh ${mobLabel} giúp bạn ngay đây! ⚔️`,
      };
    }
    case 'furniture_use':
      return {
        intent,
        command: 'auto',
        activity: 'interact_furniture',
        expression: 'happy',
        emote: 'sparkle',
        affectionDelta: 3,
        reply: pick([
          'Okay luôn! Để mình chạy tới thử dùng đồ nội thất trong nhà cho bạn xem nè! 🛋️✨',
          'Thích ghê! Mình qua ngồi nghỉ, bật đèn, xem tivi hoặc dùng đồ nội thất ngay đây! 🏡',
        ]),
      };
    case 'rain_umbrella':
      return {
        intent,
        activity: 'shelter_rain',
        expression: 'happy',
        emote: 'wave',
        affectionDelta: 4,
        reply: pick([
          'Để mình chạy sát lại che mưa và dẫn bạn vào mái hiên ấm áp ngay nha! Đừng để bị cảm lạnh đó ☔♥',
          'Có mình ở đây che mưa cho bạn rồi! Mau chạy vào chỗ có mái che cùng mình nhé ☔',
        ]),
      };
    case 'village_farmer_loot':
      return {
        intent,
        command: 'auto',
        activity: 'village_farmer_loot',
        expression: 'happy',
        emote: 'cheer',
        affectionDelta: 4,
        reply: pick([
          'Rõ luôn! Để mình chạy vào làng xin và gom nguyên liệu từ các bác nông dân đem về cho bạn nha! 🌾🥕',
          'Okay bạn ơi! Mình ghé thăm các bác nông dân trong làng lấy ít lúa mì, cà rốt, bánh mì và hạt giống về ngay đây! 🏡',
        ]),
      };
    case 'craft_request': {
      const req = parseBotCraftRequest(rawMessage);
      const itemLabel = req?.label ?? 'vật phẩm đó';
      const qtyStr = req && req.count > 1 ? `${req.count} ` : '';
      return {
        intent,
        command: 'auto',
        activity: 'craft_request',
        expression: 'happy',
        emote: 'sparkle',
        affectionDelta: 4,
        reply: `Okay luôn! Để mình kiểm tra nguyên liệu trong túi (kể cả đồ bạn vừa cho), nếu thiếu mình sẽ đi đào/chặt rồi chế tạo ${qtyStr}${itemLabel} giúp bạn ngay! 🛠️✨`,
      };
    }
    case 'break_block': {
      const req = parseBlockBreakRequest(rawMessage);
      const blkLabel = req?.label ?? 'khối đó';
      return {
        intent,
        command: 'auto',
        activity: 'break_block',
        expression: 'happy',
        emote: 'cheer',
        affectionDelta: 3,
        reply: `Okay! Để mình quét trong phạm vi 10 block tìm đúng khối "${blkLabel}" rồi phá giúp bạn ngay nhé! ⛏️`,
      };
    }
    case 'chop_wood':
      return {
        intent,
        command: 'chop_wood',
        activity: 'chop_wood',
        expression: 'happy',
        emote: 'cheer',
        affectionDelta: 3,
        reply: pick([
          'Rõ luôn! Để mình chạy đi chặt thêm gỗ ngay cho bạn nha!',
          'Okay bạn ơi, vác rìu đi đốn củi liền đây! 🪓',
        ]),
      };
    case 'wood_help': {
      const shareCount = Math.max(2, Math.min(8, bot.woodCollected > 0 ? Math.min(bot.woodCollected, 6) : 4));
      return {
        intent,
        command: 'chop_wood',
        activity: 'chop_wood',
        expression: 'happy',
        emote: 'wave',
        affectionDelta: 4,
        giftToPlayer: { id: 'oak_log', count: shareCount, label: `${shareCount} Gỗ sồi` },
        reply: `Mình gửi bạn ${shareCount} khúc gỗ sồi nè! Xong mình đi chặt thêm tiếp cho nha! 🪵`,
      };
    }
    case 'build_house':
      return {
        intent,
        command: 'build_house',
        activity: 'build_house',
        expression: 'happy',
        emote: 'cheer',
        affectionDelta: 4,
        reply: pick([
          'Yay! Để mình xây một căn nhà gỗ thật ấm áp và dễ thương cho bạn nhé! 🏡',
          'Nhận lệnh! Mình bắt tay dựng mái, lắp cửa và treo đèn lồng ngay đây!',
        ]),
      };
    case 'sit_chair':
      return {
        intent,
        command: 'auto',
        activity: 'interact_furniture',
        expression: 'happy',
        emote: 'wave',
        affectionDelta: 3,
        reply: pick([
          'Dạ~ để mình tìm chiếc ghế gần nhất rồi ngồi xuống nghỉ ngoan nè! 🪑',
          'Okay luôn! Mình chạy qua ngồi ghế ngay đây! ✨',
        ]),
      };
    case 'fish_help':
      return {
        intent,
        expression: 'happy',
        emote: 'wave',
        affectionDelta: 4,
        reply: pick([
          'Để mình kiểm tra túi cá chia cho bạn liền nha! 🐟',
          'Coi mình có sẵn cá trong túi không nhé, có là gửi bạn ngay! 🐠',
        ]),
      };
    case 'fish':
      return {
        intent,
        command: 'fish',
        activity: 'fish',
        expression: 'happy',
        emote: 'wave',
        affectionDelta: 3,
        reply: pick([
          'Ra bờ ao có cá ngồi xuống câu liền đây! Câu được mình chia hoặc nướng cho bạn nha! 🎣',
          'Chờ mình chút nha, mình tìm bờ ao có cá tung tăng rồi ngồi buông cần câu nè~',
        ]),
      };
    case 'hunt_cook':
    case 'cook_food':
      return {
        intent,
        command: 'cook_food',
        activity: 'cook_food',
        expression: 'happy',
        emote: 'cheer',
        affectionDelta: 3,
        reply: pick([
          'Okay! Để mình đặt lửa trại, câu cá hoặc săn thịt nướng thơm lừng chia cho cả hai nha! 🔥',
          'Nhận lệnh đầu bếp! Chờ chút mình nhóm lửa trại nướng đồ ăn nóng hổi cho bạn liền đây! 🍖',
        ]),
      };
    case 'sleep':
      return {
        intent,
        activity: 'sleep',
        expression: 'sleepy',
        emote: 'heart',
        affectionDelta: 4,
        reply: pick([
          'Dạ, mình nằm ngủ cạnh bạn nha! Chúc bạn ngủ thật ngon~ 💤',
          'Khò khò... ngủ chung ấm áp quá đi ♥',
        ]),
      };
    case 'follow':
      return {
        intent,
        command: 'follow',
        activity: 'follow',
        expression: 'happy',
        emote: 'cheer',
        affectionDelta: 3,
        reply: pick([
          'Mình tới ngay nè! Đi đâu cho mình bám theo với nha! 🐾',
          'Chờ mình xíu, mình chạy lại đi sát bên bạn liền đây!',
        ]),
      };
    case 'stay':
      return {
        intent,
        command: 'stay',
        activity: 'stay',
        expression: 'normal',
        emote: 'wave',
        affectionDelta: 1,
        reply: pick([
          'Được rồi, mình ngoan ngoãn đứng yên chờ bạn ở đây nha!',
          'Okay, mình giữ chỗ ở đây, cần gì cứ nhắn gọi mình nhé!',
        ]),
      };
    case 'combat_assist':
      return {
        intent,
        command: 'follow',
        activity: 'combat_assist',
        expression: 'pout',
        emote: 'cheer',
        affectionDelta: 5,
        reply: pick([
          'Đừng sợ nha! Có mình đứng chắn trước mặt rồi, để mình lao lên đánh con quái đó bảo vệ bạn! ⚔️',
          'Kẻ nào dám làm bạn của mình sợ hả?! Mình tới xử lý nó ngay đây!',
        ]),
      };
    case 'shelter_rain':
      return {
        intent,
        activity: 'shelter_rain',
        expression: 'surprised',
        emote: 'wave',
        affectionDelta: 2,
        reply: pick([
          'Mưa rồi hả! Mau chui dưới mái che kẻo cảm lạnh bạn ơi! Bạn có cần mình che mưa cùng không? ☔',
          'Để mình tìm chỗ có mái nấp mưa ngay, bạn cũng vào trong đi nha!',
        ]),
      };
    case 'food_help':
      return {
        intent,
        expression: 'heart',
        emote: 'heart',
        affectionDelta: 4,
        giftToPlayer: { id: 'bread', count: 2, label: '2 Bánh mì' },
        reply: pick([
          'Ôi thương ghê! Mình gửi bạn 2 ổ bánh mì ăn tạm trước nhé, xong mình đi đặt lửa trại nướng cá cho bạn luôn! 🍞',
          'Ăn liền đi kẻo tụt sức! Mình chia bạn 2 bánh mì nè, thích ăn thịt nướng hay cá nướng cứ bảo mình nha!',
        ]),
      };
    case 'heal_help':
      return {
        intent,
        expression: 'heart',
        emote: 'heart',
        affectionDelta: 4,
        giftToPlayer: { id: 'apple', count: 2, label: '2 Táo đỏ' },
        reply: 'Bạn bị đau hả? Ăn tạm 2 quả táo đỏ mình cất dành để hồi sức nhé! Mình luôn bên cạnh chăm sóc bạn ♥',
      };
    case 'comfort':
      return {
        intent,
        expression: 'heart',
        emote: 'heart',
        affectionDelta: 5,
        resetsScold: true,
        reply: pick([
          'Đừng buồn hay sợ nữa nha, lúc nào cũng có mình ở cạnh bảo vệ và nghe bạn tâm sự nè! ♥',
          'Ôm bạn một cái thật ấm áp! Nghỉ chút rồi mình đi hái hoa ngắm trời cùng nhau nhé!',
        ]),
      };
    case 'play':
      return {
        intent,
        activity: 'playful_hop',
        expression: 'giggle',
        emote: 'dance',
        affectionDelta: 5,
        reply: pick([
          'Yay! Nhảy tưng tưng vui quá trời luôn! Cậu nhảy theo mình đi! ♪',
          'Tới giờ quẩy rồi! Chạy đua qua đồng hoa cùng mình nha!',
        ]),
      };
    case 'joke':
      return {
        intent,
        expression: 'giggle',
        emote: 'dance',
        affectionDelta: 4,
        reply: pick([
          'Hí hí nghe nè: Con cừu nào đi ngủ hay đếm chính mình? Là con cừu mất ngủ đó! 😆',
          'Đố bạn nha: Tại sao Zombie không bao giờ thắng được tụi mình? Vì mình có tình bạn siêu cấp vô địch nè! 🤭',
          'Chuyện vui nè: Creeper hỏi bạn "hôm nay nổ không?" — mình đáp "không, hôm nay chỉ nổ nụ cười thôi!" ✨',
        ]),
      };
    case 'story':
      return {
        intent,
        expression: 'heart',
        emote: 'sparkle',
        affectionDelta: 4,
        reply: pick([
          'Ngày xưa ở thung lũng hoa anh đào có hai người bạn nhỏ, ngày nào cũng cùng nhau nhóm lửa trại, câu cá bên bờ ao và ngắm cực quang... chính là tụi mình đó! 🌸',
          'Mỗi lần đi cạnh bạn qua những cánh đồng nắng sớm, mình thấy thế giới khối vuông này dịu dàng lắm luôn á ♥',
        ]),
      };
    case 'weather_chat':
      return {
        intent,
        expression: 'happy',
        emote: 'flower',
        affectionDelta: 3,
        reply: worldCtx?.weatherLabel
          ? `Thời tiết ở ${worldCtx.biomeLabel ?? 'đây'} mùa ${worldCtx.seasonLabel ?? 'này'} đang ${worldCtx.weatherLabel} nè! Hợp để ngồi ghế rót trà nóng hoặc dạo quanh bờ ao ghê ha! 🍵☀️`
          : pick([
              'Trời hôm nay hợp để dạo quanh bờ ao câu cá hoặc pha ấm trà nóng trò chuyện ghê bạn ha! ☀️',
              'Dù nắng ấm, mưa rơi hay tuyết trắng, chỉ cần có bạn bên cạnh là thời tiết nào cũng đẹp hết trơn á! 🌈',
            ]),
      };
    case 'status': {
      const tier = getAiBotAffectionTier(bot.affection);
      return {
        intent,
        expression: 'happy',
        emote: 'wave',
        affectionDelta: 2,
        reply: `Mình đang "${getAiBotActivityLabel(bot.activity)}" nè! Đã gom ${bot.woodCollected} gỗ, câu ${bot.fishCaught} cá, thiện cảm ${Math.round(bot.affection)}% (${tier.label}).`,
      };
    }
    case 'auto':
      return {
        intent,
        command: 'auto',
        activity: 'playful_hop',
        expression: 'happy',
        emote: 'wave',
        affectionDelta: 2,
        reply: 'Cảm ơn bạn nha! Giờ mình tự do chạy nhảy, chặt gỗ, câu cá giúp bạn luôn!',
      };
    case 'greet':
      return {
        intent,
        expression: 'happy',
        emote: 'wave',
        affectionDelta: 3,
        reply: pick([
          `Chào bạn nha! Mình là ${bot.name}, hôm nay mình giúp gì cho bạn nào?`,
          'Hế lô! Gọi mình có việc gì hay muốn đi phiêu lưu cùng nhau thế? ♥',
          'Chào cậu buổi phiêu lưu mới! Muốn mình câu cá, nướng đồ ăn, ngồi uống trà hay xây nhà cứ bảo nhé! ✨',
        ]),
      };
    case 'general':
    default: {
      const fallback = buildSmartFallbackChatReply(
        rawMessage,
        normalizeVietnameseText(rawMessage),
        bot,
        worldCtx,
        pick
      );
      return {
        intent: 'general',
        expression: fallback.expression,
        emote: fallback.emote,
        affectionDelta: fallback.affectionDelta,
        reply: fallback.reply,
      };
    }
  }
}

export function computeAiBotMoveSpeed(params: {
  baseSpeed: number;
  isCreative: boolean;
  playerSprinting: boolean;
  distanceToPlayer: number;
  activity: AiBotActivity;
  isShivering: boolean;
  isDizzy?: boolean;
  crawling?: boolean;
  inWater?: boolean;
  onGround?: boolean;
  groundBlock?: BlockId;
}): { speed: number; isSprinting: boolean } {
  const sprintMult = params.isCreative ? 1.55 : 1.42;
  const shouldSprint =
    params.activity === 'combat_assist' ||
    params.activity === 'shelter_rain' ||
    params.activity === 'sleep' ||
    (params.playerSprinting && params.distanceToPlayer > 2.2) ||
    params.distanceToPlayer > 5.0;
  const exposureMult = params.isDizzy ? 0.86 : params.isShivering ? 0.88 : 1.0;
  const soulSandMult =
    params.onGround !== false && params.groundBlock !== undefined
      ? getSoulSandSpeedMult(params.groundBlock)
      : 1.0;
  let baseFactor: number;
  if (params.crawling) {
    baseFactor = 0.45;
  } else if (params.inWater) {
    baseFactor = shouldSprint ? WATER_SPEED_MULT * 1.48 : WATER_SPEED_MULT;
  } else {
    baseFactor = shouldSprint
      ? sprintMult
      : params.activity === 'follow' || params.activity === 'chop_wood' || params.activity === 'build_house'
        ? (params.isCreative ? 1.24 : 1.0)
        : 0.82;
  }
  return {
    speed: Number((params.baseSpeed * baseFactor * exposureMult * soulSandMult).toFixed(2)),
    isSprinting: shouldSprint && !params.crawling,
  };
}

/**
 * Computes AI Bot vertical swimming & diving physics underwater, matching the player's
 * water physics while surfacing automatically before oxygen runs out in survival mode.
 */
export function stepAiBotWaterMotion(params: {
  inWater: boolean;
  headInWater: boolean;
  vy: number;
  gravity: number;
  dt: number;
  botY: number;
  targetY: number | null;
  playerInWater: boolean;
  playerHeadInWater: boolean;
  playerY: number;
  oxygen: number;
  mode: 'survival' | 'creative';
  movingHorizontally: boolean;
}): { vy: number; isDiving: boolean; surfacingForAir: boolean } {
  if (!params.inWater) {
    return {
      vy: Math.min(24, params.vy + params.gravity * params.dt),
      isDiving: false,
      surfacingForAir: false,
    };
  }

  const surfacingForAir =
    params.mode === 'survival' && params.headInWater && params.oxygen <= 3.2;

  let nextVy = params.vy;
  let isDiving = false;

  if (surfacingForAir) {
    // Swim straight up strongly to catch breath before drowning
    nextVy = Math.max(-4.5, nextVy - 21 * params.dt);
  } else {
    const canDiveSafely = params.mode === 'creative' || params.oxygen > 3.2;
    const goalY =
      params.targetY !== null
        ? params.targetY
        : params.playerInWater
          ? params.playerY
          : null;
    const playerDivingBelow =
      params.playerInWater &&
      (params.playerHeadInWater || params.playerY > params.botY + 0.45) &&
      params.playerY > params.botY + 0.35;
    const targetBelow = goalY !== null && goalY > params.botY + 0.45;
    const targetAbove = goalY !== null && goalY < params.botY - 0.55;

    if (canDiveSafely && (playerDivingBelow || targetBelow)) {
      // Dive smoothly downward toward underwater target or diving player
      nextVy = Math.min(3.5, nextVy + 18 * params.dt);
      isDiving = true;
    } else if (targetAbove) {
      // Swim upward when target/player ascends toward the surface
      nextVy = Math.max(-4.5, nextVy - 21 * params.dt);
    } else if (params.headInWater && !params.playerHeadInWater) {
      // Gently return to the surface to breathe when idling underwater alone
      nextVy = Math.max(-4.5, nextVy - 16 * params.dt);
    } else if (params.movingHorizontally && !params.playerHeadInWater && Math.abs(nextVy) < 0.2) {
      // Stay lightly buoyant while swimming across the surface
      nextVy += params.gravity * 0.14 * params.dt;
    } else {
      // Match player's light underwater gravity
      nextVy += params.gravity * 0.22 * params.dt;
    }
  }

  return {
    vy: Math.max(-4.5, Math.min(3.2, nextVy)),
    isDiving,
    surfacingForAir,
  };
}

export function evaluateAiBotColdState(params: {
  dimension: DimensionId;
  biome: BiomeType;
  season: Season;
  weather: RegionalWeatherKind;
  daylight: number;
  isSheltered: boolean;
  inWater: boolean;
  nearHeatSource: boolean;
  isDrinkingTea: boolean;
  wearingWarmCoat?: boolean;
  wearingRaincoat?: boolean;
  coldExposureSec: number;
  coldDamageTimer: number;
  dt: number;
}): {
  isColdEnv: boolean;
  isShivering: boolean;
  nextColdExposureSec: number;
  nextColdDamageTimer: number;
  shouldTakeColdDamage: boolean;
} {
  if (params.dimension === 'nether' || params.nearHeatSource || params.isDrinkingTea || params.wearingWarmCoat) {
    return {
      isColdEnv: false,
      isShivering: false,
      nextColdExposureSec: Math.max(0, params.coldExposureSec - params.dt * 4.5),
      nextColdDamageTimer: 0,
      shouldTakeColdDamage: false,
    };
  }
  const coldBiome =
    params.biome === 'snowy_plains' ||
    params.biome === 'ice_spikes' ||
    params.biome === 'mountains' ||
    params.biome === 'taiga' ||
    params.biome === 'old_growth_taiga' ||
    params.biome === 'stony_shore';
  const chillyWeather =
    params.weather === 'snow' ||
    params.weather === 'diamond_frost' ||
    params.weather === 'blizzard' ||
    (!params.wearingRaincoat && (params.weather === 'rain' || params.weather === 'thunder'));
  const waterTemp = evaluateWaterTemperature(params.season, params.daylight);
  const isColdEnv = params.inWater
    ? waterTemp === 'cold' || coldBiome || chillyWeather
    : !params.isSheltered && (params.season === 'winter' || coldBiome || chillyWeather);
  if (!isColdEnv) {
    return {
      isColdEnv: false,
      isShivering: false,
      nextColdExposureSec: Math.max(0, params.coldExposureSec - params.dt * 2.5),
      nextColdDamageTimer: 0,
      shouldTakeColdDamage: false,
    };
  }
  const rate = params.inWater ? 1.85 : params.season === 'winter' || params.weather === 'snow' ? 1.35 : 1.0;
  const nextExposure = Math.min(60, params.coldExposureSec + params.dt * rate);
  const isShivering = nextExposure >= 8;
  let nextDamageTimer = params.coldDamageTimer;
  let shouldTakeColdDamage = false;
  if (nextExposure >= 30) {
    nextDamageTimer += params.dt;
    if (nextDamageTimer >= 3.2) {
      nextDamageTimer -= 3.2;
      shouldTakeColdDamage = true;
    }
  } else {
    nextDamageTimer = 0;
  }
  return {
    isColdEnv: true,
    isShivering,
    nextColdExposureSec: nextExposure,
    nextColdDamageTimer: nextDamageTimer,
    shouldTakeColdDamage,
  };
}

export function buildAiBotAnimalGriefLine(
  animalDisplayName: string,
  reason: 'bot_hunger' | 'player_kill',
  rng = 0.5
): string {
  const pool =
    reason === 'bot_hunger'
      ? [
          `Huhu... xin lỗi bé ${animalDisplayName} nha, vì đói quá mà mình lỡ tay kiếm thức ăn... thương quá đi 😢`,
          `Huhu đừng giận mình nhé ${animalDisplayName}... lần sau mình sẽ ráng đi câu cá hái táo thôi 😭`,
        ]
      : [
          `Huhu... bé ${animalDisplayName} hiền lành quá mà... sao lại mất rồi, thương bé quá đi 😢`,
          `Huhu tội nghiệp bé ${animalDisplayName} quá... đừng đánh động vật nha, mình khóc mất thôi 😭`,
        ];
  return pool[Math.max(0, Math.min(pool.length - 1, Math.floor(rng * pool.length)))];
}

export function getAiBotReactionToPlayerEmote(
  emote: CharacterEmote,
  rng = 0.5
): {
  botEmote: CharacterEmote;
  botExpression: CharacterExpression;
  reply: string;
  jumpVel: number;
  affectionDelta: number;
} {
  const pick = (items: string[]) => items[Math.max(0, Math.min(items.length - 1, Math.floor(rng * items.length)))];
  switch (emote) {
    case 'wave':
      return {
        botEmote: 'wave',
        botExpression: 'happy',
        reply: pick(['Hế lô bạn thân! Mình vẫy tay chào lại nè 👋', 'Chào cậu nha! Hôm nay nhìn cậu rạng rỡ ghê!']),
        jumpVel: -6.5,
        affectionDelta: 2,
      };
    case 'dance':
      return {
        botEmote: 'dance',
        botExpression: 'giggle',
        reply: pick(['Waa nhảy hả! Cho mình quẩy nhảy chung theo nhịp với nha ♪', 'Vũ điệu siêu dễ thương luôn á! Cùng nhảy nào!']),
        jumpVel: -8.2,
        affectionDelta: 3,
      };
    case 'heart':
      return {
        botEmote: 'heart',
        botExpression: 'heart',
        reply: pick(['Áà thả tim cho mình hả ♥ Mình cũng thương bạn nhiều lắm luôn!', 'Nhận trọn trái tim siêu to khổng lồ của cậu nè 💖']),
        jumpVel: -7.5,
        affectionDelta: 3.5,
      };
    case 'cheer':
      return {
        botEmote: 'cheer',
        botExpression: 'happy',
        reply: pick(['Zô zô! Cố lên nè, có chuyện gì ăn mừng thế bạn ơi! 🎉', 'Hoan hô! Hai đứa mình đỉnh nhất luôn á!']),
        jumpVel: -8.8,
        affectionDelta: 2.5,
      };
    case 'spin':
      return {
        botEmote: 'spin',
        botExpression: 'surprised',
        reply: pick(['Úi xoay vòng tròn chóng mặt dễ thương quá trời ơi! Mình xoay cùng nè~', 'Xoay một vòng điệu nghệ luôn ta ơi ✨']),
        jumpVel: -7.8,
        affectionDelta: 2.5,
      };
    case 'shy':
      return {
        botEmote: 'flower',
        botExpression: 'blush',
        reply: pick(['Hi hi sao tự nhiên cậu ngại ngùng thế~ đáng yêu xỉu luôn 🌸', 'Đừng ngại mà, có mỗi mình với cậu ở đây thôi nè ♥']),
        jumpVel: -5.2,
        affectionDelta: 3,
      };
    case 'bow':
      return {
        botEmote: 'bow',
        botExpression: 'happy',
        reply: pick(['Quý tộc lịch sự ghê ta! Mình cũng cúi chào đáp lễ bạn nè 🎩', 'Cúi chào trang trọng quá đi mất, hí hí~']),
        jumpVel: -4.5,
        affectionDelta: 2.5,
      };
    case 'sleepy':
      return {
        botEmote: 'sleepy',
        botExpression: 'sleepy',
        reply: pick(['Ngáp theo cậu luôn rồi nè... buồn ngủ rồi mình vào giường ngủ nha 💤', 'Trời ơi lây cơn buồn ngủ từ cậu rồi á~']),
        jumpVel: 0,
        affectionDelta: 2,
      };
    case 'flower':
      return {
        botEmote: 'heart',
        botExpression: 'blush',
        reply: pick(['Oa bông hoa xinh quá đi! Cảm ơn cậu đã tặng hoa cho mình nha 🌼', 'Thơm ngào ngạt luôn á! Mình cài lên tóc được không nè ♥']),
        jumpVel: -7.0,
        affectionDelta: 3.5,
      };
    case 'sparkle':
    default:
      return {
        botEmote: 'sparkle',
        botExpression: 'cool',
        reply: pick(['Lấp lánh tỏa sáng như ngôi sao luôn kìa bạn ơi ✨', 'Hào quang rực rỡ quá đi! Ngầu hết nấc luôn!']),
        jumpVel: -7.2,
        affectionDelta: 2.5,
      };
  }
}

export function getAiBotReactionToPlayerExpression(expr: CharacterExpression): {
  botExpression: CharacterExpression;
  botEmote: CharacterEmote;
  question: string;
  badge: string;
} {
  switch (expr) {
    case 'cry':
      return {
        botExpression: 'cry',
        botEmote: 'heart',
        question: 'Ơ kìa sao tự nhiên cậu khóc thế? Có chuyện gì buồn kể mình nghe đi, mình ôm an ủi nè 🥺',
        badge: 'Thương cậu quá... 😢',
      };
    case 'pout':
      return {
        botExpression: 'surprised',
        botEmote: 'wave',
        question: 'Ủa ai làm cậu giận phồng má lên thế kia? Kể mình nghe xem nào, mình bênh cậu liền! 😆',
        badge: 'Sao giận thế? 👀',
      };
    case 'blush':
      return {
        botExpression: 'giggle',
        botEmote: 'shy',
        question: 'Áà~ sao tự nhiên mặt cậu đỏ ửng lên hết rồi kìa? Đang ngại chuyện gì đúng hông~ 🌸',
        badge: 'Đỏ mặt kìa~ 🌸',
      };
    case 'surprised':
      return {
        botExpression: 'surprised',
        botEmote: 'wave',
        question: 'Ủa cậu nhìn thấy gì mà mắt tròn xoe ngạc nhiên dữ vậy? Cho mình xem chung với! 👀',
        badge: 'Gì thế cậu?! 👀',
      };
    case 'sleepy':
      return {
        botExpression: 'sleepy',
        botEmote: 'sleepy',
        question: 'Mắt cậu lim dim buồn ngủ rồi kìa! Hôm nay mệt lắm hả, tối mình ngủ sớm nha? 💤',
        badge: 'Buồn ngủ hả? 💤',
      };
    case 'cool':
      return {
        botExpression: 'cool',
        botEmote: 'cheer',
        question: 'Ối dồi ôi ánh mắt ngầu đét thế bạn ơi! Chuẩn bị đi chinh phục boss hay sao vậy? 😎',
        badge: 'Ngầu quá ta! 😎',
      };
    case 'giggle':
      return {
        botExpression: 'giggle',
        botEmote: 'cheer',
        question: 'Cười khúc khích một mình gì thế kia? Có bí mật gì vui kể cho mình nghe với đi! 🤭',
        badge: 'Cười gì thế? 🤭',
      };
    case 'heart':
      return {
        botExpression: 'heart',
        botEmote: 'heart',
        question: 'Trời ơi mắt long lanh toàn trái tim luôn kìa! Đang thích thứ gì lắm đúng không nè? ♥',
        badge: 'Mắt trái tim kìa ♥',
      };
    case 'happy':
      return {
        botExpression: 'happy',
        botEmote: 'cheer',
        question: 'Thấy cậu cười tươi rạng rỡ ghê! Hôm nay có điều gì làm cậu vui thế, kể mình nghe với được không? ✨',
        badge: 'Tươi ghê ha! ✨',
      };
    case 'normal':
    default:
      return {
        botExpression: 'surprised',
        botEmote: 'wave',
        question: 'Nay nhìn gương mặt cậu điềm tĩnh sâu lắng ghê nha~ đang suy nghĩ kế hoạch gì thế? 🙂',
        badge: 'Đang nghĩ gì thế? 🤔',
      };
  }
}

export type PlayerActionReactionKind =
  | 'pet_animal'
  | 'shear_sheep'
  | 'milk_cow'
  | 'ride_camel'
  | 'ride_horse'
  | 'crawl'
  | 'kettle_drink'
  | 'throw_item'
  | 'catch_fish';

export function getAiBotReactionToPlayerAction(
  action: PlayerActionReactionKind,
  detail?: string
): { botExpression: CharacterExpression; botEmote: CharacterEmote; reply: string; affectionDelta: number } {
  switch (action) {
    case 'pet_animal':
      return {
        botExpression: 'heart',
        botEmote: 'heart',
        reply: `Waa nhìn bé ${detail ?? 'động vật'} thích được cậu vuốt ve ghê kìa! Đáng yêu quá đi ♥`,
        affectionDelta: 1.5,
      };
    case 'shear_sheep':
      return {
        botExpression: 'giggle',
        botEmote: 'cheer',
        reply: 'Hí hí cắt lông cừu xong nhìn bé tròn trĩnh dễ thương xỉu luôn á! 🐑',
        affectionDelta: 1,
      };
    case 'milk_cow':
      return {
        botExpression: 'happy',
        botEmote: 'cheer',
        reply: 'Sữa bò tươi nguyên chất luôn kìa! Uống cho khoẻ nhé bạn ơi 🥛',
        affectionDelta: 1,
      };
    case 'ride_camel':
      return {
        botExpression: 'surprised',
        botEmote: 'cheer',
        reply: 'Oa cưỡi lạc đà oai phong lẫm liệt quá trời luôn! Chạy nhanh ghê á 🐪',
        affectionDelta: 1.5,
      };
    case 'ride_horse':
      return {
        botExpression: 'heart',
        botEmote: 'cheer',
        reply: 'Waa cậu thuần hoá và cưỡi ngựa phi nước đại ngầu quá trời luôn! 🐴✨',
        affectionDelta: 2,
      };
    case 'crawl':
      return {
        botExpression: 'giggle',
        botEmote: 'wave',
        reply: 'Ủa cậu bò lổm ngổm tìm kho báu hay đang trốn ai thế kia? Hí hí 😆',
        affectionDelta: 1,
      };
    case 'kettle_drink':
      return {
        botExpression: 'happy',
        botEmote: 'heart',
        reply: 'Uống nước đun sôi thế này vừa sạch vừa ấm bụng lắm nha bạn! 💧',
        affectionDelta: 1.5,
      };
    case 'throw_item':
      return {
        botExpression: 'surprised',
        botEmote: 'wave',
        reply: 'Ui ném đồ bay xa tít luôn kìa! Cẩn thận kẻo rớt mất nha bạn ơi~',
        affectionDelta: 0.5,
      };
    case 'catch_fish':
      return {
        botExpression: 'happy',
        botEmote: 'cheer',
        reply: `Siêu quá trời! Cậu câu được ${detail ?? 'cá tươi'} to ghê luôn á 🎣`,
        affectionDelta: 1.5,
      };
  }
}

export const AI_BOT_IDLE_CURIOUS_SEC = 180; // 3 minutes standing still
export const AI_BOT_LONELY_SAD_SEC = 600; // 10 minutes without interaction

export function stepAiBotNeeds(
  hunger: number,
  thirst: number,
  dt: number,
  activity: AiBotActivity
): { hunger: number; thirst: number } {
  const workMult =
    activity === 'chop_wood' || activity === 'build_house' || activity === 'combat_assist'
      ? 1.5
      : activity === 'stay'
        ? 0.55
        : 1.0;
  // ~1 point hunger every ~55s, ~1 point thirst every ~42s during normal play
  const nextHunger = Math.max(0, Math.min(20, hunger - dt * 0.018 * workMult));
  const nextThirst = Math.max(0, Math.min(20, thirst - dt * 0.024 * workMult));
  return { hunger: nextHunger, thirst: nextThirst };
}

export function shouldBotTriggerCurious(playerStillSec: number, alreadyTriggered: boolean): boolean {
  return !alreadyTriggered && playerStillSec >= AI_BOT_IDLE_CURIOUS_SEC;
}

export function shouldBotTriggerSad(noInteractSec: number, alreadyTriggered: boolean): boolean {
  return !alreadyTriggered && noInteractSec >= AI_BOT_LONELY_SAD_SEC;
}

export function getAiBotMoodExpression(params: {
  hasHostileNear: boolean;
  isDrinkingTea: boolean;
  isCrying?: boolean;
  isShivering?: boolean;
  isPettingAnimal?: boolean;
  isSadLonely: boolean;
  isHungryOrThirsty: boolean;
  isRaining: boolean;
  isCurious: boolean;
  recentPositiveInteract: boolean;
}): CharacterExpression {
  if (params.isCrying) return 'cry';
  if (params.isDrinkingTea || params.isPettingAnimal) return 'heart';
  if (params.hasHostileNear) return 'pout';
  if (params.isSadLonely) return 'cry';
  if (params.isShivering) return 'pout';
  if (params.recentPositiveInteract) return 'happy';
  if (params.isHungryOrThirsty) return 'pout';
  if (params.isCurious) return 'surprised';
  if (params.isRaining) return 'sleepy';
  return 'happy';
}

export interface AiBotSurvivalStepInput {
  mode: 'survival' | 'creative';
  peaceful: boolean;
  oxygen: number;
  maxOxygen: number;
  drownTimer: number;
  headInWater: boolean;
  inWater: boolean;
  inLava: boolean;
  onGround: boolean;
  wasOnGround: boolean;
  y: number;
  fallStartY: number | null;
  vy: number;
  standingOnBlock: BlockId;
  crawling: boolean;
  feetBlock: BlockId;
  touchingCactus: boolean;
  hunger: number;
  thirst: number;
  hp: number;
  maxHp: number;
  regenTimer: number;
  magmaTimer: number;
  fireTimer: number;
  cactusTimer: number;
  hotExposureSec: number;
  biome: BiomeType;
  season: Season;
  isSheltered: boolean;
  daylight: number;
  dt: number;
  skipHeatAccumulation?: boolean;
}

export interface AiBotSurvivalStepResult {
  nextHp: number;
  nextOxygen: number;
  nextDrownTimer: number;
  nextFallStartY: number | null;
  nextRegenTimer: number;
  nextMagmaTimer: number;
  nextFireTimer: number;
  nextCactusTimer: number;
  nextHotExposureSec: number;
  damageTaken: number;
  damageCause: 'drown' | 'fall' | 'lava' | 'magma' | 'fire' | 'cactus' | 'starve' | null;
  healedHp: number;
  isOverheated: boolean;
}

/**
 * Applies full player survival physics rules (drowning, fall damage, lava, magma, fire, cactus,
 * desert overheating, starvation/dehydration, and natural HP regeneration) equally to the AI Bot.
 */
export function stepAiBotSurvivalRules(input: AiBotSurvivalStepInput): AiBotSurvivalStepResult {
  let nextHp = input.hp;
  let nextOxygen = input.oxygen;
  let nextDrownTimer = input.drownTimer;
  let nextFallStartY = input.fallStartY;
  let nextRegenTimer = input.regenTimer;
  let nextMagmaTimer = input.magmaTimer;
  let nextFireTimer = input.fireTimer;
  let nextCactusTimer = input.cactusTimer;
  let nextHotExposureSec = input.hotExposureSec;
  let damageTaken = 0;
  let damageCause: AiBotSurvivalStepResult['damageCause'] = null;
  let healedHp = 0;

  // Fall tracking works identically in all modes
  if (!input.onGround && !input.inWater && input.vy > 0) {
    if (nextFallStartY === null) nextFallStartY = input.y;
  } else if (input.onGround && !input.wasOnGround) {
    const fell = nextFallStartY !== null ? input.y - nextFallStartY : 0;
    if (input.mode === 'survival' && fell > 4.6) {
      const dmg = Math.floor(fell - 3.6);
      if (dmg > 0) {
        nextHp = Math.max(0, nextHp - dmg);
        damageTaken += dmg;
        damageCause = 'fall';
      }
    }
    nextFallStartY = null;
  } else if (input.inWater) {
    nextFallStartY = null;
  }

  // Hot biome / summer exposure check (swimming in cool summer daytime water actively relieves overheating!)
  const hotBiome = input.biome === 'desert' || input.biome === 'badlands' || input.biome === 'savanna';
  const botWaterTemp = evaluateWaterTemperature(input.season, input.daylight);
  const hotNow = hotBiome && !input.isSheltered && !input.inWater && (input.season === 'summer' || input.daylight > 0.65);
  const botCoolRate = input.inWater && botWaterTemp === 'cool' && input.season === 'summer' ? 5.2 : input.inWater ? 3.5 : 2.5;
  if (!input.skipHeatAccumulation) {
    nextHotExposureSec = hotNow
      ? Math.min(45, nextHotExposureSec + input.dt)
      : Math.max(0, nextHotExposureSec - input.dt * botCoolRate);
  }
  const isOverheated = nextHotExposureSec >= 18;

  if (input.mode === 'creative') {
    if (!input.headInWater) {
      nextOxygen = input.maxOxygen;
      nextDrownTimer = 0;
    }
    return {
      nextHp: input.maxHp,
      nextOxygen,
      nextDrownTimer,
      nextFallStartY,
      nextRegenTimer: 0,
      nextMagmaTimer: 0,
      nextFireTimer: 0,
      nextCactusTimer: 0,
      nextHotExposureSec,
      damageTaken: 0,
      damageCause: null,
      healedHp: 0,
      isOverheated,
    };
  }

  // Oxygen & drowning
  const oxRes = stepOxygenState({
    oxygen: nextOxygen,
    maxOxygen: input.maxOxygen,
    headInWater: input.headInWater,
    drownTimer: nextDrownTimer,
    dt: input.dt,
  });
  nextOxygen = oxRes.nextOxygen;
  nextDrownTimer = oxRes.nextDrownTimer;
  if (oxRes.shouldDrownDamage) {
    nextHp = Math.max(0, nextHp - DROWN_DAMAGE);
    damageTaken += DROWN_DAMAGE;
    damageCause = 'drown';
  }

  // Lava, magma, fire, cactus hazards
  if (input.inLava) {
    nextFireTimer += input.dt;
    if (nextFireTimer >= 0.6) {
      nextFireTimer = 0;
      nextHp = Math.max(0, nextHp - 4);
      damageTaken += 4;
      damageCause = 'lava';
    }
  } else if (input.feetBlock === BlockId.FIRE) {
    nextFireTimer += input.dt;
    if (nextFireTimer >= 0.85) {
      nextFireTimer = 0;
      nextHp = Math.max(0, nextHp - 1);
      damageTaken += 1;
      damageCause = 'fire';
    }
  } else {
    nextFireTimer = 0;
  }

  if (input.onGround && shouldMagmaBlockHurt(input.standingOnBlock, input.crawling)) {
    nextMagmaTimer += input.dt;
    if (nextMagmaTimer >= 0.75) {
      nextMagmaTimer = 0;
      nextHp = Math.max(0, nextHp - 1);
      damageTaken += 1;
      damageCause = 'magma';
    }
  } else {
    nextMagmaTimer = 0;
  }

  if (input.touchingCactus) {
    nextCactusTimer += input.dt;
    if (nextCactusTimer >= 0.55) {
      nextCactusTimer = 0;
      nextHp = Math.max(0, nextHp - CACTUS_DAMAGE);
      damageTaken += CACTUS_DAMAGE;
      damageCause = 'cactus';
    }
  } else {
    nextCactusTimer = 0.55; // immediate prick on first touch
  }

  // Natural regeneration vs starvation / dehydration
  if (input.peaceful || (input.hunger >= 16 && input.thirst >= 10)) {
    if (nextHp > 0 && nextHp < input.maxHp) {
      nextRegenTimer += input.dt;
      const interval = input.peaceful ? 1.5 : 3.5;
      if (nextRegenTimer >= interval) {
        nextRegenTimer = 0;
        nextHp = Math.min(input.maxHp, nextHp + 1);
        healedHp = 1;
      }
    } else {
      nextRegenTimer = 0;
    }
  } else if (!input.peaceful && (input.hunger <= 0 || input.thirst <= 0)) {
    nextRegenTimer += input.dt;
    if (nextRegenTimer >= 3.2) {
      nextRegenTimer = 0;
      nextHp = Math.max(0, nextHp - 1);
      damageTaken += 1;
      damageCause = 'starve';
    }
  } else {
    nextRegenTimer = 0;
  }

  return {
    nextHp,
    nextOxygen,
    nextDrownTimer,
    nextFallStartY,
    nextRegenTimer,
    nextMagmaTimer,
    nextFireTimer,
    nextCactusTimer,
    nextHotExposureSec,
    damageTaken,
    damageCause,
    healedHp,
    isOverheated,
  };
}

/**
 * Selects which hostile mob the AI Bot should fight to protect the player,
 * prioritizing the exact monster that hurt the player when scared or under attack.
 */
export function selectAiBotProtectTarget<
  T extends { id: number; hostile: boolean; deadTimer: number; x: number; y: number }
>(params: {
  mobs: ReadonlyArray<T>;
  playerX: number;
  playerY: number;
  botX: number;
  botY: number;
  playerScared: boolean;
  lastPlayerAttackerMobId: number | null;
  lastPlayerAttackedAt: number;
  nowElapsed: number;
  forcedTargetMobId?: number | null;
}): { target: T | null; reason: 'ordered' | 'attacker' | 'scared_guard' | 'nearby' | null } {
  if (params.forcedTargetMobId !== null && params.forcedTargetMobId !== undefined) {
    const ordered = params.mobs.find(
      (m) => m.id === params.forcedTargetMobId && m.deadTimer <= 0
    );
    if (ordered && Math.hypot(ordered.x - params.playerX, ordered.y - params.playerY) <= 44) {
      return { target: ordered, reason: 'ordered' };
    }
  }

  if (
    params.lastPlayerAttackerMobId !== null &&
    params.nowElapsed - params.lastPlayerAttackedAt <= 22
  ) {
    const attacker = params.mobs.find(
      (m) => m.id === params.lastPlayerAttackerMobId && m.deadTimer <= 0
    );
    if (attacker && Math.hypot(attacker.x - params.playerX, attacker.y - params.playerY) <= 24) {
      return { target: attacker, reason: 'attacker' };
    }
  }

  const guardRadius = params.playerScared ? 15.0 : 9.5;
  let best: T | null = null;
  let bestDist = Infinity;
  for (const m of params.mobs) {
    if (!m.hostile || m.deadTimer > 0) continue;
    const dp = Math.hypot(m.x - params.playerX, m.y - params.playerY);
    const db = Math.hypot(m.x - params.botX, m.y - params.botY);
    if (dp <= guardRadius || db <= 8.5) {
      const score = params.playerScared ? dp : db;
      if (score < bestDist) {
        bestDist = score;
        best = m;
      }
    }
  }
  if (!best) return { target: null, reason: null };
  return { target: best, reason: params.playerScared ? 'scared_guard' : 'nearby' };
}

export function buildAiBotHudSnapshot(bot: AiBotState): AiBotHudSnapshot {
  const tier = getAiBotAffectionTier(bot.affection);
  const planLen = getAiBotHousePlan(0, 0).length;
  const houseProgressPct = bot.houseComplete
    ? 100
    : Math.max(0, Math.min(100, Math.round((bot.housePlanIndex / Math.max(1, planLen)) * 100)));
  const inv = ensureBotInventory(bot);
  return {
    name: bot.name,
    gender: bot.appearance.gender,
    affection: Math.round(bot.affection),
    affectionTier: tier.label,
    affectionEmoji: tier.emoji,
    command: bot.command,
    activity: bot.activity,
    activityLabel: getAiBotActivityLabel(bot.activity),
    hp: Math.round(bot.hp),
    maxHp: Math.round(bot.maxHp),
    hunger: Math.round(bot.hunger ?? 20),
    thirst: Math.round(bot.thirst ?? 20),
    oxygen: Math.round(bot.oxygen ?? 10),
    maxOxygen: Math.round(bot.maxOxygen ?? 10),
    headInWater: Boolean(bot.headInWater),
    isDiving: Boolean(bot.isDiving),
    woodCollected: bot.woodCollected,
    stoneCollected: bot.stoneCollected ?? 0,
    cookedFood: bot.cookedFood ?? 0,
    fishCaught: bot.fishCaught,
    houseProgressPct,
    chatBubble: bot.chatTimer > 0 ? bot.chatBubble : null,
    chatHistory: (bot.chatHistory ?? []).slice(-20),
    appearance: { ...bot.appearance },
    isSprinting: Boolean(bot.isSprinting),
    isShivering: Boolean(bot.isShivering),
    shiverLevel: bot.shiverLevel ?? 0,
    isDizzy: Boolean(bot.isDizzy),
    dizzyLevel: bot.dizzyLevel ?? 0,
    coldHypothermiaSec: bot.coldHypothermiaSec ?? 0,
    temperatureState: bot.ambientTempState ?? 'comfortable',
    temperatureIntensity: bot.ambientTempIntensity ?? 0,
    temperatureValue: Math.round(bot.ambientTempValue ?? 50),
    wearingWarmCoat: bot.armor?.chestplate?.id === 'warm_coat',
    wearingRaincoat: bot.armor?.chestplate?.id === 'raincoat',
    wearingCoolingCoat: bot.armor?.chestplate?.id === 'cooling_coat',
    isCrying: Boolean((bot.cryTimer ?? 0) > 0 || bot.expression === 'cry'),
    scoldCount: bot.scoldCount ?? 0,
    isSulking: isAiBotSulking(bot.affection),
    armor: {
      helmet: bot.armor?.helmet ? { ...bot.armor.helmet } : null,
      chestplate: bot.armor?.chestplate ? { ...bot.armor.chestplate } : null,
      leggings: bot.armor?.leggings ? { ...bot.armor.leggings } : null,
      boots: bot.armor?.boots ? { ...bot.armor.boots } : null,
    },
    defense: bot.armor ? getArmorDefense(bot.armor) : 0,
    teaPhase: bot.teaPhase ?? null,
    inventorySummary: summarizeBotInventory(inv),
    heldItemId: bot.heldItemId ?? null,
    onLadder: Boolean(bot.onLadder),
  };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AI_BOT_COMMAND_OPTIONS,
  AI_BOT_QUICK_REPLIES,
  DEFAULT_AI_BOT_CONFIG,
  INTERACTIVE_FURNITURE_BLOCKS,
  addBotInventoryItem,
  adjustAiBotAffection,
  buildAiBotAnimalGriefLine,
  buildAiBotChatReply,
  buildAiBotHudSnapshot,
  computeAiBotMoveSpeed,
  countBotInventoryItem,
  createInitialAiBotState,
  createStarterBotInventory,
  decideAiBotActivity,
  evaluateAiBotColdState,
  executeBotCraftPlan,
  findCampfirePlaceSpot,
  findFishPondSpotForBot,
  findNearestHouseBuildSpot,
  findNearestLadderColumn,
  findSeparateBedForBot,
  findSeparateBedPlaceSpot,
  findNearestInteractiveFurniture,
  findNearestRainShelterSpot,
  findNearestTreeTrunkTile,
  findNearestWaterFishingSpot,
  findTargetBlockForBot,
  findTeaSeatPairForBot,
  findTeaTableAndChairsSetup,
  findTreeSoilReplantPos,
  findNearestBotTreeDrop,
  getAiBotAffectionTier,
  isProtectedVillageTile,
  getAiBotFurnitureInteractionMeta,
  getBotFlowerGiftReply,
  getHousePlanTileCost,
  getRequiredToolForBlock,
  isEntityOnLadderTile,
  isFlowerItemId,
  getAiBotHousePlan,
  getAiBotMoodExpression,
  getAiBotReactionToPlayerAction,
  getAiBotReactionToPlayerEmote,
  getAiBotReactionToPlayerExpression,
  isAiBotSulking,
  isInteractiveFurnitureBlock,
  parseAiBotMessageIntent,
  parseBlockBreakRequest,
  parseBotCraftRequest,
  parseMobAttackRequest,
  RESOURCE_BLOCKS_FOR_ITEM,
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
} from './aiBot';
import { BlockId, CharacterEmote, CharacterExpression, HousePresetId, WallId } from './types';
import { buildFavoriteHouseAt, computeHouseCandidateBounds, doesHouseOverlapExisting } from './houseBuilder';
import { CAMPFIRE_COOK_TIME_SEC, FURNITURE_STATE_CYCLE, SLEEP_TRANSITION_DURATION_SEC, stepCampfireState } from './rules';
import { expandWorldEdge, generateNetherWorld, generateWorld } from './worldGen';

test('AI Bot config sanitization preserves custom name, gender, and outfit', () => {
  const cfg = sanitizeAiBotConfig({
    enabled: true,
    name: '   Bảo   Anh   ',
    appearance: {
      ...DEFAULT_AI_BOT_CONFIG.appearance,
      gender: 'male',
      shirtColor: '#2563eb',
      accessory: 'glasses',
    },
  });
  assert.equal(cfg.enabled, true);
  assert.equal(cfg.name, 'Bảo Anh');
  assert.equal(cfg.appearance.gender, 'male');
  assert.equal(cfg.appearance.shirtColor, '#2563eb');
  assert.equal(cfg.appearance.accessory, 'glasses');
});

test('AI Bot affection clamps within 0..100 and advances tiers cleanly', () => {
  assert.equal(adjustAiBotAffection(95, 20), 100);
  assert.equal(adjustAiBotAffection(5, -15), 0);
  assert.equal(getAiBotAffectionTier(5).label, 'Xa lạ');
  assert.equal(getAiBotAffectionTier(25).label, 'Quen biết');
  assert.equal(getAiBotAffectionTier(55).label, 'Thân thiết');
  assert.equal(getAiBotAffectionTier(75).label, 'Bạn tốt');
  assert.equal(getAiBotAffectionTier(96).label, 'Tri kỷ');
});

test('AI Bot decision brain prioritizes stay, combat assist, rain shelter, and explicit commands', () => {
  assert.equal(
    decideAiBotActivity({
      command: 'stay',
      isRaining: true,
      hasHostileNear: true,
      hasTreeNear: true,
      hasWaterNear: true,
      hasShelterNear: true,
      houseComplete: false,
      distanceToPlayer: 20,
      currentActivity: 'follow',
      rng: 0.1,
    }),
    'stay'
  );
  assert.equal(
    decideAiBotActivity({
      command: 'auto',
      isRaining: false,
      hasHostileNear: true,
      hasTreeNear: true,
      hasWaterNear: true,
      hasShelterNear: true,
      houseComplete: false,
      distanceToPlayer: 2,
      currentActivity: 'follow',
      rng: 0.8,
    }),
    'combat_assist'
  );
  assert.equal(
    decideAiBotActivity({
      command: 'auto',
      isRaining: true,
      hasHostileNear: false,
      hasTreeNear: true,
      hasWaterNear: true,
      hasShelterNear: true,
      houseComplete: false,
      distanceToPlayer: 3,
      currentActivity: 'chop_wood',
      rng: 0.5,
    }),
    'shelter_rain'
  );
  assert.equal(
    decideAiBotActivity({
      command: 'chop_wood',
      isRaining: false,
      hasHostileNear: false,
      hasTreeNear: true,
      hasWaterNear: true,
      hasShelterNear: false,
      houseComplete: false,
      distanceToPlayer: 4,
      currentActivity: 'follow',
      rng: 0.9,
    }),
    'chop_wood'
  );
  assert.equal(
    decideAiBotActivity({
      command: 'fish',
      isRaining: false,
      hasHostileNear: false,
      hasTreeNear: false,
      hasWaterNear: true,
      hasShelterNear: false,
      houseComplete: false,
      distanceToPlayer: 4,
      currentActivity: 'follow',
      rng: 0.9,
    }),
    'fish'
  );
  assert.equal(
    decideAiBotActivity({
      command: 'build_house',
      isRaining: false,
      hasHostileNear: false,
      hasTreeNear: false,
      hasWaterNear: false,
      hasShelterNear: false,
      houseComplete: false,
      distanceToPlayer: 4,
      currentActivity: 'follow',
      rng: 0.5,
    }),
    'build_house'
  );
});

test('AI Bot target finders locate real wood logs, fishing banks, rain shelters, and house plots', () => {
  const worldMap = new Map<string, BlockId>();
  const setB = (x: number, y: number, b: BlockId) => worldMap.set(`${x},${y}`, b);
  const getB = (x: number, y: number): BlockId => worldMap.get(`${x},${y}`) ?? BlockId.AIR;

  // Flat grass floor
  for (let x = -15; x <= 25; x++) setB(x, 20, BlockId.GRASS);
  // Real tree trunk at x=5
  setB(5, 19, BlockId.OAK_LOG);
  setB(5, 18, BlockId.OAK_LOG);
  // Pond at x=10..12
  setB(10, 20, BlockId.WATER);
  setB(11, 20, BlockId.WATER);
  setB(12, 20, BlockId.WATER);
  // Rain shelter roof at x=-4, y=16
  setB(-4, 16, BlockId.OAK_PLANKS);

  const tree = findNearestTreeTrunkTile(getB, 0, 19, 15);
  assert.deepEqual(tree, { x: 5, y: 19 });

  const fish = findNearestWaterFishingSpot(getB, 6, 20, 15);
  assert.ok(fish && fish.bobberX >= 9.5 && fish.bobberX <= 12.5);

  const shelter = findNearestRainShelterSpot(getB, 0, 20, 15);
  assert.ok(shelter && Math.floor(shelter.x) === -4 && shelter.y === 20);

  const plot = findNearestHouseBuildSpot(getB, 0, 20, 6);
  assert.ok(plot && plot.y === 20);

  const plan = getAiBotHousePlan(plot.x, plot.y);
  assert.ok(plan.some((p) => p.tile === BlockId.BED));
  assert.ok(plan.some((p) => p.tile === BlockId.CRAFTING_TABLE));
  assert.ok(plan.some((p) => p.tile === BlockId.DOOR_CLOSED));
  assert.ok(plan.some((p) => p.tile === BlockId.LANTERN));
});

test('AI Bot initial state, HUD snapshot, and Vietnamese chat lines are valid', () => {
  const bot = createInitialAiBotState(DEFAULT_AI_BOT_CONFIG, 42.5, 38);
  const snap = buildAiBotHudSnapshot(bot);
  assert.equal(snap.name, 'Mây');
  assert.equal(snap.affection, 32);
  assert.equal(snap.affectionTier, 'Quen biết');
  assert.equal(snap.houseProgressPct, 0);
  assert.ok(pickAiBotChatLine('gift', 0.2).length > 5);
});

test('Every generated village structure always has >= 2 live adult villagers and >= 1 baby villager', () => {
  const seeds = ['LangDongVui1', 'VillageCheck2026', 'HoaAnhDao99', 'DesertOasis7', 'SnowPeak42'];
  for (const seed of seeds) {
    const { world, initialMobs } = generateWorld(seed);
    const villages = (world.structures ?? []).filter((s) => s.kind === 'village');
    assert.ok(villages.length >= 2, `Seed ${seed} should have at least 2 villages`);
    for (const v of villages) {
      const adults = initialMobs.filter(
        (m) => m.kind === 'villager' && !m.isBaby && Math.abs(m.x - v.x) <= 48
      );
      const babies = initialMobs.filter(
        (m) => m.kind === 'villager' && Boolean(m.isBaby) && Math.abs(m.x - v.x) <= 48
      );
      assert.ok(
        adults.length >= 2,
        `Seed ${seed} village "${v.name}" at x=${v.x} had only ${adults.length} adult villagers`
      );
      assert.ok(
        babies.length >= 1,
        `Seed ${seed} village "${v.name}" at x=${v.x} had 0 baby villagers`
      );
    }
  }
});

test('AI Bot Vietnamese chat parser understands commands, accents/no-accents, food/heal/wood help, and quick replies', () => {
  assert.equal(parseAiBotMessageIntent('đi chặt gỗ giúp mình nhé'), 'chop_wood');
  assert.equal(parseAiBotMessageIntent('di chat go giup minh'), 'chop_wood');
  assert.equal(parseAiBotMessageIntent('xây cho mình căn nhà gỗ'), 'build_house');
  assert.equal(parseAiBotMessageIntent('ra sông câu cá đi'), 'fish');
  assert.equal(parseAiBotMessageIntent('theo minh nao'), 'follow');
  assert.equal(parseAiBotMessageIntent('ở lại đây chờ mình'), 'stay');
  assert.equal(parseAiBotMessageIntent('có quái vật cứu với!'), 'combat_assist');
  assert.equal(parseAiBotMessageIntent('mình đói quá'), 'food_help');
  assert.equal(parseAiBotMessageIntent('mình bị đau quá'), 'heal_help');
  assert.equal(parseAiBotMessageIntent('cậu dễ thương lắm!'), 'compliment');
  assert.equal(parseAiBotMessageIntent('cho mình ít gỗ với'), 'wood_help');
  assert.ok(AI_BOT_QUICK_REPLIES.length >= 8);

  const bot = createInitialAiBotState(DEFAULT_AI_BOT_CONFIG, 10, 40);
  assert.ok((bot.chatHistory ?? []).length >= 1);

  const foodReply = buildAiBotChatReply('mình đói bụng rồi', { ...bot, houseProgressPct: 0 });
  assert.equal(foodReply.intent, 'food_help');
  assert.ok(foodReply.giftToPlayer && foodReply.giftToPlayer.id === 'bread');

  const woodReply = buildAiBotChatReply('xin gỗ với', { ...bot, woodCollected: 5, houseProgressPct: 0 });
  assert.equal(woodReply.intent, 'wood_help');
  assert.ok(woodReply.giftToPlayer && woodReply.giftToPlayer.id === 'oak_log');
});

test('Woodland Mansion mobs spawn neutral/passive until hit by the player', () => {
  let foundMansion = false;
  for (let i = 0; i < 40; i++) {
    const { world, initialMobs } = generateWorld(`MansionNeutralCheck_${i}`);
    const mansion = world.structures?.find((s) => s.kind === 'woodland_mansion');
    if (!mansion) continue;
    foundMansion = true;
    const guards = initialMobs.filter((m) => m.isMansionMob);
    assert.ok(guards.length >= 3, 'Expected Woodland Mansion to have neutral guards');
    for (const g of guards) {
      assert.equal(g.neutral, true);
      assert.equal(g.angry, false);
    }
    break;
  }
  assert.ok(foundMansion, 'Expected to locate a Woodland Mansion across 40 seeds');
});

test('Endless world expansion assigns valid biome to every column and avoids flat barren ocean/land strips', () => {
  const { world } = generateWorld('EndlessBiomeTest123');
  expandWorldEdge(world, 'east', 128);
  expandWorldEdge(world, 'west', 128);
  for (let x = 0; x < world.width; x++) {
    assert.ok(Boolean(world.biomes[x]), `Missing biome at column ${x}`);
  }
});

test('Magic Hammer houses never place interior GLASS blocks inside rooms across all 5 presets', () => {
  const presets: HousePresetId[] = [
    'cozy_cottage',
    'cherry_villa',
    'royal_manor',
    'nordic_chalet',
    'modern_skyhouse',
  ];
  for (const preset of presets) {
    const w = 100;
    const h = 80;
    const tiles = new Uint8Array(w * h);
    const walls = new Uint8Array(w * h);
    const res = buildFavoriteHouseAt({
      preset,
      centerX: 50,
      anchorGroundY: 50,
      width: w,
      height: h,
      tiles,
      walls,
      chests: {},
      furnaces: {},
      furnitureStates: {},
      placedLogs: {},
    });
    for (let x = res.leftX + 1; x <= res.rightX - 1; x++) {
      for (let y = res.groundY - 7; y < res.groundY; y++) {
        assert.notEqual(
          tiles[y * w + x],
          BlockId.GLASS,
          `Preset ${preset} placed unexpected interior GLASS at (${x}, ${y})`
        );
      }
    }
  }
});

test('AI Bot needs decay, 3m curious & 10m sad triggers, mood expressions, and 8 scenic paintings', () => {
  const stepped = stepAiBotNeeds(20, 20, 100, 'chop_wood');
  assert.ok(stepped.hunger < 20 && stepped.thirst < 20);
  assert.equal(shouldBotTriggerCurious(179, false), false);
  assert.equal(shouldBotTriggerCurious(180, false), true);
  assert.equal(shouldBotTriggerCurious(200, true), false);

  assert.equal(shouldBotTriggerSad(599, false), false);
  assert.equal(shouldBotTriggerSad(600, false), true);
  assert.equal(shouldBotTriggerSad(700, true), false);

  assert.equal(
    getAiBotMoodExpression({
      hasHostileNear: true,
      isDrinkingTea: false,
      isSadLonely: false,
      isHungryOrThirsty: false,
      isRaining: false,
      isCurious: false,
      recentPositiveInteract: false,
    }),
    'pout'
  );
  assert.equal(
    getAiBotMoodExpression({
      hasHostileNear: false,
      isDrinkingTea: true,
      isSadLonely: true,
      isHungryOrThirsty: false,
      isRaining: false,
      isCurious: false,
      recentPositiveInteract: false,
    }),
    'heart'
  );
  assert.equal(
    getAiBotMoodExpression({
      hasHostileNear: false,
      isDrinkingTea: false,
      isSadLonely: true,
      isHungryOrThirsty: false,
      isRaining: false,
      isCurious: false,
      recentPositiveInteract: false,
    }),
    'cry'
  );
  assert.equal(FURNITURE_STATE_CYCLE[BlockId.PAINTING], 8);
});

test('AI Bot upgraded cottage has zero interior GLASS, full furnishings, and supports cook_food / sleep intents', () => {
  const plan = getAiBotHousePlan(20, 40);
  // Zero interior glass blocks (interior spans x: 17..23, y: 36..39)
  for (const step of plan) {
    if (step.x >= 17 && step.x <= 23 && step.y >= 36 && step.y <= 39) {
      assert.notEqual(step.tile, BlockId.GLASS, `Unexpected interior GLASS at (${step.x}, ${step.y})`);
    }
  }
  assert.ok(plan.some((p) => p.tile === BlockId.FURNACE));
  assert.ok(plan.some((p) => p.tile === BlockId.CHIMNEY));
  assert.ok(plan.some((p) => p.tile === BlockId.PAINTING));
  assert.ok(plan.some((p) => p.tile === BlockId.SOFA));
  assert.ok(plan.some((p) => p.tile === BlockId.BED));

  assert.equal(parseAiBotMessageIntent('nấu cá giúp mình nha'), 'cook_food');
  assert.equal(parseAiBotMessageIntent('đi ngủ thôi bạn ơi'), 'sleep');
});

test('Seasonal weather favors sunny spring/summer, mild pleasant autumn, snowy winter, and survival drops throw ~6 blocks', async () => {
  const { rollWeatherForSeason, computeSurvivalDropThrow, stepDropPickupEligibility } = await import('./rules');
  const count = (season: 'spring' | 'summer' | 'autumn' | 'winter', target: string) => {
    let n = 0;
    for (let i = 0; i < 100; i++) {
      if (rollWeatherForSeason(season, i / 100) === target) n++;
    }
    return n;
  };
  assert.ok(count('spring', 'clear') >= 70, 'Spring should be mostly sunny');
  assert.equal(count('spring', 'snow'), 0, 'Spring should not snow globally');
  assert.ok(count('winter', 'snow') >= 70, 'Winter should be mostly snowy');
  assert.ok(count('summer', 'clear') > count('summer', 'rain'), 'Summer should have more sun than rain');
  assert.ok(count('autumn', 'clear') > count('autumn', 'rain'), 'Autumn should have more pleasant sun than rain');

  // Simulate survival drop throw trajectory with matching engine gravity & drag
  const spec = computeSurvivalDropThrow(1, 50, 40);
  let x = spec.x;
  let y = spec.y;
  let vx = spec.vx;
  let vy = spec.vy;
  const dt = 1 / 60;
  for (let i = 0; i < 120; i++) {
    vy = Math.min(18, vy + 20 * dt);
    const onFloor = y >= 40;
    vx *= onFloor ? Math.pow(0.84, dt * 60) : Math.pow(0.97, dt * 60);
    x += vx * dt;
    y = Math.min(40, y + vy * dt);
    if (onFloor) vy = 0;
  }
  const travel = x - 50;
  assert.ok(travel >= 4.8 && travel <= 8.0, `Expected ~6-block survival drop throw, got ${travel.toFixed(2)}`);

  // Verify pickup works cleanly once player walks over after delay
  const elig = stepDropPickupEligibility({ creativeThrow: true, hasLeftPickupZone: true, pickupDelay: 0 }, 0.8);
  assert.equal(elig.canPickup, true);
});

test('AI Bot sprints at matching player sprint speed, feels cold outdoors, and warms near heat or indoors', () => {
  const walkSpec = computeAiBotMoveSpeed({
    baseSpeed: 5.0,
    isCreative: false,
    playerSprinting: false,
    distanceToPlayer: 2.0,
    activity: 'follow',
    isShivering: false,
  });
  const sprintSpec = computeAiBotMoveSpeed({
    baseSpeed: 5.0,
    isCreative: false,
    playerSprinting: true,
    distanceToPlayer: 3.0,
    activity: 'follow',
    isShivering: false,
  });
  const coldSprintSpec = computeAiBotMoveSpeed({
    baseSpeed: 5.0,
    isCreative: true,
    playerSprinting: true,
    distanceToPlayer: 3.0,
    activity: 'follow',
    isShivering: true,
  });
  assert.equal(walkSpec.isSprinting, false);
  assert.equal(walkSpec.speed, 5.0);
  assert.equal(sprintSpec.isSprinting, true);
  assert.equal(sprintSpec.speed, Number((5.0 * 1.42).toFixed(2)));
  assert.equal(coldSprintSpec.isSprinting, true);
  assert.equal(coldSprintSpec.speed, Number((5.0 * 1.55 * 0.88).toFixed(2)));

  // Cold buildup outdoors in snowy winter -> shivers after >= 8s & takes damage after >= 30s
  const freezing = evaluateAiBotColdState({
    dimension: 'overworld',
    biome: 'snowy_plains',
    season: 'winter',
    weather: 'snow',
    daylight: 0.4,
    isSheltered: false,
    inWater: false,
    nearHeatSource: false,
    isDrinkingTea: false,
    coldExposureSec: 29,
    coldDamageTimer: 3.0,
    dt: 1.5,
  });
  assert.equal(freezing.isColdEnv, true);
  assert.equal(freezing.isShivering, true);
  assert.equal(freezing.shouldTakeColdDamage, true);

  // Near campfire or indoors warms bot cleanly
  const warmed = evaluateAiBotColdState({
    dimension: 'overworld',
    biome: 'snowy_plains',
    season: 'winter',
    weather: 'snow',
    daylight: 0.4,
    isSheltered: true,
    inWater: false,
    nearHeatSource: true,
    isDrinkingTea: false,
    coldExposureSec: 15,
    coldDamageTimer: 0,
    dt: 2.0,
  });
  assert.equal(warmed.isColdEnv, false);
  assert.equal(warmed.isShivering, false);
  assert.ok(warmed.nextColdExposureSec < 15);
});

test('AI Bot cries when animal dies or food-hunted, pets friendly animals, and tailors reactions to emotes, expressions & actions', () => {
  const actPet = decideAiBotActivity({
    command: 'auto',
    isRaining: false,
    isColdOutdoors: false,
    hasHostileNear: false,
    hasTreeNear: false,
    hasWaterNear: false,
    hasShelterNear: false,
    hasFriendlyAnimalNear: true,
    houseComplete: true,
    distanceToPlayer: 3,
    currentActivity: 'follow',
    rng: 0.05,
  });
  assert.equal(actPet, 'pet_animal');

  const actColdShelter = decideAiBotActivity({
    command: 'auto',
    isRaining: false,
    isColdOutdoors: true,
    hasHostileNear: false,
    hasTreeNear: true,
    hasWaterNear: true,
    hasShelterNear: true,
    hasFriendlyAnimalNear: false,
    houseComplete: true,
    distanceToPlayer: 3,
    currentActivity: 'follow',
    rng: 0.5,
  });
  assert.equal(actColdShelter, 'shelter_rain');

  const griefBot = buildAiBotAnimalGriefLine('Bò', 'bot_hunger', 0);
  const griefPlayer = buildAiBotAnimalGriefLine('Cừu', 'player_kill', 0);
  assert.ok(griefBot.includes('Bò') && griefBot.toLowerCase().includes('huhu'));
  assert.ok(griefPlayer.includes('Cừu') && griefPlayer.toLowerCase().includes('huhu'));

  const emotes: CharacterEmote[] = ['wave', 'dance', 'heart', 'cheer', 'spin', 'shy', 'bow', 'sleepy', 'flower', 'sparkle'];
  const emoteReplies = new Set(emotes.map((e) => getAiBotReactionToPlayerEmote(e, 0).reply));
  assert.equal(emoteReplies.size, emotes.length);

  const exprs: CharacterExpression[] = ['normal', 'happy', 'giggle', 'heart', 'surprised', 'pout', 'sleepy', 'blush', 'cry', 'cool'];
  const exprQuestions = new Set(exprs.map((ex) => getAiBotReactionToPlayerExpression(ex).question));
  assert.equal(exprQuestions.size, exprs.length);
  for (const ex of exprs) {
    assert.ok(getAiBotReactionToPlayerExpression(ex).question.includes('?'));
  }

  const actionKinds = [
    'pet_animal',
    'shear_sheep',
    'milk_cow',
    'ride_camel',
    'crawl',
    'kettle_drink',
    'throw_item',
    'catch_fish',
  ] as const;
  const actionReplies = new Set(actionKinds.map((a) => getAiBotReactionToPlayerAction(a, 'Cá chép').reply));
  assert.equal(actionReplies.size, actionKinds.length);
});

test('Natural baby animals spawn in generated worlds and all enclosed Overworld & Nether buildings include doors', () => {
  const { world, initialMobs } = generateWorld('BabyAndDoorWorld2026');
  const animalBabies = initialMobs.filter((m) => m.isBaby && m.kind !== 'villager');
  assert.ok(animalBabies.length >= 2, `Expected >= 2 natural baby animals in Overworld, got ${animalBabies.length}`);

  const checkHasDoorNear = (w: typeof world, cx: number, cy: number, rx: number, ry: number): boolean => {
    for (let dx = -rx; dx <= rx; dx++) {
      const tx = cx + dx;
      if (tx < 0 || tx >= w.width) continue;
      for (let dy = -ry; dy <= ry; dy++) {
        const ty = cy + dy;
        if (ty < 0 || ty >= 96) continue;
        if (w.tiles[ty * w.width + tx] === BlockId.DOOR_CLOSED) return true;
      }
    }
    return false;
  };

  const overworldDoorTypes = new Set([
    'village',
    'desert_pyramid',
    'jungle_temple',
    'igloo',
    'witch_hut',
    'pillager_outpost',
    'woodland_mansion',
    'illager_camp',
    'stronghold',
    'ancient_city',
    'nether_fortress',
    'bastion_remnant',
    'dungeon',
  ]);
  for (const st of world.structures ?? []) {
    if (!overworldDoorTypes.has(st.kind)) continue;
    assert.ok(
      checkHasDoorNear(world, st.x, st.y, 26, 16),
      `Overworld structure ${st.kind} (${st.name}) at (${st.x}, ${st.y}) is missing DOOR_CLOSED`
    );
  }

  const { world: nether } = generateNetherWorld('NetherDoorCheck2026');
  const netherDoorTypes = new Set([
    'nether_fortress',
    'bastion_remnant',
    'crimson_shrine',
    'warped_observatory',
    'soul_fossil_altar',
    'basalt_spire',
    'magma_forge',
    'glowstone_sanctuary',
    'quartz_citadel',
  ]);
  for (const st of nether.structures ?? []) {
    if (!netherDoorTypes.has(st.kind)) continue;
    assert.ok(
      checkHasDoorNear(nether, st.x, st.y, 24, 14),
      `Nether structure ${st.kind} (${st.name}) at (${st.x}, ${st.y}) is missing DOOR_CLOSED`
    );
  }
});

test('Negative Vietnamese messages reduce AI Bot affection and apologies heal affection; new conversational intents work cleanly', () => {
  const bot = createInitialAiBotState(DEFAULT_AI_BOT_CONFIG, 20, 40);

  const negativeMsgs = [
    'ghét mày quá',
    'đồ vô dụng',
    'cút đi phiền quá',
    'không thích cậu nữa',
    'xấu xí ngu quá',
  ];
  for (const msg of negativeMsgs) {
    assert.equal(parseAiBotMessageIntent(msg), 'negative', `Expected negative intent for: ${msg}`);
    const res = buildAiBotChatReply(msg, { ...bot, houseProgressPct: 0 }, 0.2);
    assert.ok(res.affectionDelta < 0, `Expected negative affectionDelta for "${msg}", got ${res.affectionDelta}`);
    assert.ok(res.expression === 'cry' || res.expression === 'pout');
    assert.ok(adjustAiBotAffection(bot.affection, res.affectionDelta) < bot.affection);
  }

  assert.equal(parseAiBotMessageIntent('xin lỗi cậu đừng buồn nữa'), 'reconcile');
  const rec = buildAiBotChatReply('xin lỗi cậu đừng buồn nữa', { ...bot, houseProgressPct: 0 }, 0.5);
  assert.ok(rec.affectionDelta > 0);
  assert.equal(rec.emote, 'heart');

  assert.equal(parseAiBotMessageIntent('kể chuyện cười đi'), 'joke');
  assert.equal(parseAiBotMessageIntent('kể chuyện đi bạn ơi'), 'story');
  assert.equal(parseAiBotMessageIntent('thời tiết hôm nay thế nào'), 'weather_chat');
  assert.equal(parseAiBotMessageIntent('đặt lửa trại nướng thịt ăn đi'), 'hunt_cook');
  assert.ok(AI_BOT_QUICK_REPLIES.length >= 14);
});

test('AI Bot shares full player survival physics (drowning, fall, magma, cactus, regen) and protects scared/hurt player from attacker', () => {
  // 1. Drowning when head submerged and oxygen runs out
  const drown = stepAiBotSurvivalRules({
    mode: 'survival',
    peaceful: false,
    oxygen: 0.1,
    maxOxygen: 10,
    drownTimer: 1.0,
    headInWater: true,
    inWater: true,
    inLava: false,
    onGround: false,
    wasOnGround: false,
    y: 44,
    fallStartY: null,
    vy: 1,
    standingOnBlock: BlockId.WATER,
    crawling: false,
    feetBlock: BlockId.WATER,
    touchingCactus: false,
    hunger: 18,
    thirst: 18,
    hp: 20,
    maxHp: 20,
    regenTimer: 0,
    magmaTimer: 0,
    fireTimer: 0,
    cactusTimer: 0,
    hotExposureSec: 0,
    biome: 'plains',
    season: 'spring',
    isSheltered: false,
    daylight: 1,
    dt: 0.5,
  });
  assert.equal(drown.damageCause, 'drown');
  assert.ok(drown.nextHp < 20);

  // 2. Fall damage after > 4.6 block drop onto solid floor
  const fallHit = stepAiBotSurvivalRules({
    mode: 'survival',
    peaceful: false,
    oxygen: 10,
    maxOxygen: 10,
    drownTimer: 0,
    headInWater: false,
    inWater: false,
    inLava: false,
    onGround: true,
    wasOnGround: false,
    y: 50,
    fallStartY: 40,
    vy: 0,
    standingOnBlock: BlockId.STONE,
    crawling: false,
    feetBlock: BlockId.AIR,
    touchingCactus: false,
    hunger: 18,
    thirst: 18,
    hp: 20,
    maxHp: 20,
    regenTimer: 0,
    magmaTimer: 0,
    fireTimer: 0,
    cactusTimer: 0,
    hotExposureSec: 0,
    biome: 'plains',
    season: 'spring',
    isSheltered: false,
    daylight: 1,
    dt: 0.05,
  });
  assert.equal(fallHit.damageCause, 'fall');
  assert.equal(fallHit.damageTaken, 6);

  // 3. Natural HP regeneration when well-fed & hydrated
  const regen = stepAiBotSurvivalRules({
    mode: 'survival',
    peaceful: false,
    oxygen: 10,
    maxOxygen: 10,
    drownTimer: 0,
    headInWater: false,
    inWater: false,
    inLava: false,
    onGround: true,
    wasOnGround: true,
    y: 40,
    fallStartY: null,
    vy: 0,
    standingOnBlock: BlockId.GRASS,
    crawling: false,
    feetBlock: BlockId.AIR,
    touchingCactus: false,
    hunger: 18,
    thirst: 15,
    hp: 15,
    maxHp: 20,
    regenTimer: 3.4,
    magmaTimer: 0,
    fireTimer: 0,
    cactusTimer: 0,
    hotExposureSec: 0,
    biome: 'plains',
    season: 'spring',
    isSheltered: false,
    daylight: 1,
    dt: 0.2,
  });
  assert.equal(regen.healedHp, 1);
  assert.equal(regen.nextHp, 16);

  // 4. Protection priority locks onto exact attacker mob even at wider scared-guard distance
  const prot = selectAiBotProtectTarget({
    mobs: [
      { id: 10, hostile: true, deadTimer: 0, x: 54, y: 40 },
      { id: 20, hostile: true, deadTimer: 0, x: 63, y: 40 },
    ],
    playerX: 50,
    playerY: 40,
    botX: 48,
    botY: 40,
    playerScared: true,
    lastPlayerAttackerMobId: 20,
    lastPlayerAttackedAt: 100,
    nowElapsed: 104,
  });
  assert.equal(prot.reason, 'attacker');
  assert.equal(prot.target?.id, 20);
});

test('AI Bot only sits to fish when pond contains live fish, places campfires cleanly, and cooks raw meat & fish', () => {
  const map = new Map<string, BlockId>();
  const setB = (x: number, y: number, b: BlockId) => map.set(`${x},${y}`, b);
  const getB = (x: number, y: number) => map.get(`${x},${y}`) ?? BlockId.AIR;

  for (let x = 0; x <= 30; x++) {
    setB(x, 20, BlockId.GRASS);
    setB(x, 21, BlockId.DIRT);
  }
  setB(15, 20, BlockId.WATER);
  setB(16, 20, BlockId.WATER);

  // Empty water pond without live fish -> null!
  assert.equal(findFishPondSpotForBot(getB, 13, 20, [], 20), null);

  // Once live fish swim in the pond -> bot locates bank spot + fishMobId
  const pondSpot = findFishPondSpotForBot(
    getB,
    13,
    20,
    [{ id: 77, kind: 'salmon', x: 15.6, y: 20.4, deadTimer: 0 }],
    20
  );
  assert.ok(pondSpot && pondSpot.fishMobId === 77);
  assert.ok(pondSpot.standX < 15 || pondSpot.standX > 16);

  // Following player near a fish pond triggers fishing sit transition
  assert.equal(
    decideAiBotActivity({
      command: 'follow',
      isRaining: false,
      hasHostileNear: false,
      hasTreeNear: false,
      hasWaterNear: true,
      hasFishPondNear: true,
      hasShelterNear: false,
      houseComplete: true,
      distanceToPlayer: 1.8,
      currentActivity: 'follow',
      rng: 0.9,
    }),
    'fish'
  );

  // Campfire placement spot avoids player and finds dry solid ground
  const cfSpot = findCampfirePlaceSpot(getB, 8, 20, 8.2);
  assert.ok(cfSpot && cfSpot.y === 19 && getB(cfSpot.x, cfSpot.y + 1) === BlockId.GRASS);

  // Campfire cooks raw pork -> cooked pork cleanly
  let porkCf = {
    key: '9,19',
    cooking: true,
    progress: 0,
    cookTime: CAMPFIRE_COOK_TIME_SEC,
    ready: false,
    itemId: 'raw_pork',
  };
  porkCf = stepCampfireState(porkCf, CAMPFIRE_COOK_TIME_SEC + 0.1);
  assert.equal(porkCf.ready, true);
  assert.equal(porkCf.itemId, 'cooked_pork');
});

test('Human-like chat intents, scold->cry escalation, happy laugh on praise, and sulking refusal at 0 affection', () => {
  assert.ok(AI_BOT_QUICK_REPLIES.length >= 6);
  assert.equal(parseAiBotMessageIntent('Chào buổi sáng nha'), 'goodmorning');
  assert.equal(parseAiBotMessageIntent('Chúc ngủ ngon nhé'), 'goodnight');
  assert.equal(parseAiBotMessageIntent('Cảm ơn bạn nhiều lắm'), 'thank');
  assert.equal(parseAiBotMessageIntent('Cố lên nhé bạn ơi'), 'encourage');
  assert.equal(parseAiBotMessageIntent('Nhớ bạn quá à'), 'miss_you');
  assert.equal(parseAiBotMessageIntent('Hôm nay có mệt không?'), 'ask_feeling');
  assert.equal(parseAiBotMessageIntent('Lêu lêu đồ ngố dễ thương'), 'tease');
  assert.equal(parseAiBotMessageIntent('Kể bí mật nhỏ nghe đi'), 'share_secret');
  assert.equal(parseAiBotMessageIntent('Trời mưa rồi có cần che ô không?'), 'rain_umbrella');
  assert.equal(parseAiBotMessageIntent('Ra xem tivi và ngồi ghế sofa đi'), 'furniture_use');

  // 1. Single scold -> pout + mild drop (-4), NOT crying yet
  const firstScold = buildAiBotChatReply('đồ ngu ngốc đáng ghét', {
    name: 'Mimi',
    woodCollected: 2,
    fishCaught: 1,
    affection: 55,
    scoldCount: 0,
    activity: 'follow',
  });
  assert.equal(firstScold.intent, 'negative');
  assert.equal(firstScold.expression, 'pout');
  assert.equal(firstScold.affectionDelta, -4);
  assert.ok(!firstScold.shouldCry);

  // 2. Repeated scold -> crying expression + shouldCry + deeper drop (-6)
  const repeatScold = buildAiBotChatReply('cút đi đồ vô dụng', {
    name: 'Mimi',
    woodCollected: 2,
    fishCaught: 1,
    affection: 51,
    scoldCount: 1,
    activity: 'follow',
  });
  assert.equal(repeatScold.intent, 'negative');
  assert.equal(repeatScold.expression, 'cry');
  assert.equal(repeatScold.shouldCry, true);
  assert.equal(repeatScold.affectionDelta, -6);

  // 3. Compliments, thankfulness, encouragement, and apology -> happy laugh ('giggle') & reset scoldCount
  for (const warmMsg of ['bạn giỏi quá xinh đẹp tuyệt vời', 'cảm ơn bạn nhiều', 'cố lên nha', 'mình xin lỗi đừng giận nữa']) {
    const warmReply = buildAiBotChatReply(warmMsg, {
      name: 'Mimi',
      woodCollected: 2,
      fishCaught: 1,
      affection: 50,
      scoldCount: 2,
      activity: 'follow',
    });
    assert.equal(warmReply.expression, 'giggle');
    assert.equal(warmReply.resetsScold, true);
    assert.ok(warmReply.affectionDelta > 0);
  }

  // 4. At 0 affection (sulking), bot refuses orders & commands, but softens on apology/praise
  assert.equal(isAiBotSulking(0), true);
  assert.equal(isAiBotSulking(1), false);
  const sulkCmd = buildAiBotChatReply('đi chặt gỗ xây nhà giùm mình', {
    name: 'Mimi',
    woodCollected: 0,
    fishCaught: 0,
    affection: 0,
    scoldCount: 3,
    activity: 'stay',
  });
  assert.equal(sulkCmd.refused, true);
  assert.equal(sulkCmd.expression, 'pout');
  assert.equal(sulkCmd.affectionDelta, 0);

  const sulkActivity = decideAiBotActivity({
    command: 'follow',
    isRaining: false,
    hasHostileNear: true,
    hasTreeNear: true,
    hasWaterNear: true,
    hasShelterNear: true,
    hasFurnitureNear: true,
    isSulking: true,
    houseComplete: false,
    distanceToPlayer: 10,
    currentActivity: 'follow',
    rng: 0.5,
  });
  assert.equal(sulkActivity, 'stay');

  const reconcileReply = buildAiBotChatReply('xin lỗi mà đừng giận nữa', {
    name: 'Mimi',
    woodCollected: 0,
    fishCaught: 0,
    affection: 0,
    scoldCount: 3,
    activity: 'stay',
  });
  assert.ok(!reconcileReply.refused);
  assert.equal(reconcileReply.expression, 'giggle');
  assert.ok(reconcileReply.affectionDelta > 0);

  const hud = buildAiBotHudSnapshot({
    ...createInitialAiBotState(DEFAULT_AI_BOT_CONFIG, 0, 0),
    affection: 0,
    scoldCount: 2,
  });
  assert.equal(hud.isSulking, true);
  assert.equal(hud.scoldCount, 2);
});

test('Obstacle traversal jumps over 1-2 block obstacles without breaking blocks, and Bot offers rain umbrella outdoors', () => {
  // 1-block wall -> jump_1
  const j1 = planAiBotObstacleTraversal({
    blockedFeet: true,
    blockedHead: false,
    aboveFeet2Solid: false,
    aboveHead2Solid: false,
    isClosedDoor: false,
    onGround: true,
    desiredVx: 4.2,
  });
  assert.equal(j1.action, 'jump_1');
  assert.ok(j1.jumpVy < -9);

  // 2-block wall -> jump_2
  const j2 = planAiBotObstacleTraversal({
    blockedFeet: true,
    blockedHead: true,
    aboveFeet2Solid: false,
    aboveHead2Solid: false,
    isClosedDoor: false,
    onGround: true,
    desiredVx: -4.0,
  });
  assert.equal(j2.action, 'jump_2');
  assert.ok(j2.jumpVy < j1.jumpVy);

  // Closed door -> open_door
  const door = planAiBotObstacleTraversal({
    blockedFeet: true,
    blockedHead: true,
    aboveFeet2Solid: true,
    aboveHead2Solid: true,
    isClosedDoor: true,
    onGround: true,
    desiredVx: 3.5,
  });
  assert.equal(door.action, 'open_door');

  // Rain umbrella question triggers outdoors during rain after >= 2.2s, never indoors/raincoat/sulking
  assert.equal(
    shouldBotOfferRainUmbrella({
      isRaining: true,
      playerSheltered: false,
      playerWearingRaincoat: false,
      playerOutdoorsRainSec: 2.5,
      rainAskCooldown: 0,
      isSulking: false,
      botSleeping: false,
      distanceToPlayer: 4.5,
    }),
    true
  );
  assert.equal(
    shouldBotOfferRainUmbrella({
      isRaining: true,
      playerSheltered: true,
      playerWearingRaincoat: false,
      playerOutdoorsRainSec: 5.0,
      rainAskCooldown: 0,
      isSulking: false,
      botSleeping: false,
      distanceToPlayer: 4.5,
    }),
    false
  );
  assert.equal(
    shouldBotOfferRainUmbrella({
      isRaining: true,
      playerSheltered: false,
      playerWearingRaincoat: true,
      playerOutdoorsRainSec: 5.0,
      rainAskCooldown: 0,
      isSulking: false,
      botSleeping: false,
      distanceToPlayer: 4.5,
    }),
    false
  );

  // Engine source check: obstacle block-mining destruction was removed
  const engineSrc = fs.readFileSync(path.join(process.cwd(), 'src/game/engine.ts'), 'utf8');
  assert.equal(engineSrc.includes('mine_obstacle'), false);
  assert.equal(engineSrc.includes('setTile(mineX'), false);
  assert.equal(engineSrc.includes('planAiBotObstacleTraversal'), true);
});

test('AI Bot interacts with all household furniture pieces and fireflies stay strictly stationary', () => {
  for (const fb of INTERACTIVE_FURNITURE_BLOCKS) {
    assert.equal(isInteractiveFurnitureBlock(fb), true);
    const meta = getAiBotFurnitureInteractionMeta(fb, 1);
    assert.ok(meta.speech.length > 0);
  }
  assert.ok(INTERACTIVE_FURNITURE_BLOCKS.includes(BlockId.BATHTUB));
  assert.ok(INTERACTIVE_FURNITURE_BLOCKS.includes(BlockId.TOILET));
  assert.ok(INTERACTIVE_FURNITURE_BLOCKS.includes(BlockId.TELEVISION));
  assert.ok(INTERACTIVE_FURNITURE_BLOCKS.includes(BlockId.FRIDGE));
  assert.ok(INTERACTIVE_FURNITURE_BLOCKS.includes(BlockId.ELECTRIC_KETTLE));
  assert.ok(INTERACTIVE_FURNITURE_BLOCKS.includes(BlockId.SOFA));

  // Preferred lookup picks bathtub when requested
  const room = new Map<string, BlockId>([
    ['10,20', BlockId.CHAIR],
    ['14,20', BlockId.BATHTUB],
  ]);
  const foundBath = findNearestInteractiveFurniture(
    (x, y) => room.get(`${x},${y}`) ?? BlockId.AIR,
    11,
    20,
    10,
    [BlockId.BATHTUB]
  );
  assert.deepEqual(foundBath, { x: 14, y: 20, blockId: BlockId.BATHTUB });

  // Renderer source check: night fireflies must stay stationary (no fireflyPool or position drift speed)
  const rendererSrc = fs.readFileSync(path.join(process.cwd(), 'src/game/renderer.ts'), 'utf8');
  assert.equal(rendererSrc.includes('fireflyPool'), false);
  assert.equal(rendererSrc.includes('drawWorldNightFireflies'), true);
});

test('AI Bot supports village farmer gathering, strict 10-block target breaking, coat cold protection, and armor snapshot', () => {
  // Village farmer gathering intent & reply
  const villageIntent = parseAiBotMessageIntent('vào làng lấy giúp mình nguyên liệu của các bác nông dân');
  assert.equal(villageIntent, 'village_farmer_loot');
  const bot = createInitialAiBotState(DEFAULT_AI_BOT_CONFIG, 20, 40);
  const vReply = buildAiBotChatReply('vào làng lấy giúp mình nguyên liệu của các bác nông dân', {
    ...bot,
    houseProgressPct: 0,
  });
  assert.equal(vReply.intent, 'village_farmer_loot');
  assert.equal(vReply.activity, 'village_farmer_loot');

  // Specific block break parsing (accented, unaccented, English)
  const reqDirt = parseBlockBreakRequest('cậu phá giúp mình block đất nhé');
  assert.ok(reqDirt && reqDirt.blockIds.includes(BlockId.DIRT));
  const reqStone = parseBlockBreakRequest('pha giup minh block stone');
  assert.ok(reqStone && reqStone.blockIds.includes(BlockId.STONE));
  const reqCobble = parseBlockBreakRequest('phá giúp mình khối đá cuội');
  assert.ok(reqCobble && reqCobble.blockIds.includes(BlockId.COBBLESTONE));

  // Strict 10-block radius search & BEDROCK skip
  const worldTiles = new Map<string, BlockId>([
    ['25,40', BlockId.DIRT], // dist 5 -> OK
    ['32,40', BlockId.STONE], // dist 12 -> OUTSIDE 10-block radius
    ['22,40', BlockId.BEDROCK], // unbreakable -> skipped
  ]);
  const getB = (x: number, y: number) => worldTiles.get(`${x},${y}`) ?? BlockId.AIR;

  const hitDirt = findTargetBlockForBot(getB, 20, 40, [BlockId.DIRT], 10);
  assert.deepEqual(hitDirt, { x: 25, y: 40, blockId: BlockId.DIRT, distance: 5 });

  const missStone = findTargetBlockForBot(getB, 20, 40, [BlockId.STONE], 10);
  assert.equal(missStone, null, 'Must NOT return blocks beyond 10-block radius');

  const skipBedrock = findTargetBlockForBot(getB, 20, 40, [BlockId.BEDROCK], 10);
  assert.equal(skipBedrock, null, 'Must NEVER break BEDROCK');

  // Cold protection from warm_coat & raincoat
  const freezingBase = evaluateAiBotColdState({
    dimension: 'overworld',
    biome: 'snowy_plains',
    season: 'winter',
    weather: 'snow',
    daylight: 0.2,
    isSheltered: false,
    inWater: false,
    nearHeatSource: false,
    isDrinkingTea: false,
    wearingWarmCoat: false,
    wearingRaincoat: false,
    coldExposureSec: 2,
    coldDamageTimer: 0,
    dt: 5,
  });
  assert.ok(freezingBase.nextColdExposureSec > 2);

  const warmCoatProtected = evaluateAiBotColdState({
    dimension: 'overworld',
    biome: 'snowy_plains',
    season: 'winter',
    weather: 'snow',
    daylight: 0.2,
    isSheltered: false,
    inWater: false,
    nearHeatSource: false,
    isDrinkingTea: false,
    wearingWarmCoat: true,
    wearingRaincoat: false,
    coldExposureSec: 12,
    coldDamageTimer: 0,
    dt: 2,
  });
  assert.ok(warmCoatProtected.nextColdExposureSec < 12, 'Warm coat must cool down cold exposure');
  assert.equal(warmCoatProtected.isShivering, false);

  const raincoatProtected = evaluateAiBotColdState({
    dimension: 'overworld',
    biome: 'plains',
    season: 'summer',
    weather: 'rain',
    daylight: 0.8,
    isSheltered: false,
    inWater: false,
    nearHeatSource: false,
    isDrinkingTea: false,
    wearingWarmCoat: false,
    wearingRaincoat: true,
    coldExposureSec: 5,
    coldDamageTimer: 0,
    dt: 2,
  });
  assert.ok(raincoatProtected.nextColdExposureSec <= 5, 'Raincoat must prevent rain chill buildup');

  // HUD snapshot exposes equipped Bot AI armor & defense
  bot.armor = {
    helmet: { id: 'iron_helmet', count: 1 },
    chestplate: { id: 'cooling_coat', count: 1 },
    leggings: null,
    boots: null,
  };
  const hud = buildAiBotHudSnapshot(bot);
  assert.equal(hud.armor?.helmet?.id, 'iron_helmet');
  assert.equal(hud.armor?.chestplate?.id, 'cooling_coat');
  assert.ok((hud.defense ?? 0) >= 4);

  // Source safety checks for IntroOverlay (5s, custom image, no skip button), delete confirms & water/lava split
  const introSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/IntroOverlay.tsx'), 'utf8');
  assert.ok(introSrc.includes('1798460967949_7b938a34.png'));
  assert.ok(introSrc.includes('5000'));
  assert.equal(introSrc.includes('intro-skip-btn'), false);

  const playModalSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/PlayModal.tsx'), 'utf8');
  assert.ok(playModalSrc.includes('confirm-delete-map-modal'));
  const mapsModalSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/MapsModal.tsx'), 'utf8');
  assert.ok(mapsModalSrc.includes('confirm-delete-map-modal'));

  const rendererSrc = fs.readFileSync(path.join(process.cwd(), 'src/game/renderer.ts'), 'utf8');
  assert.ok(rendererSrc.includes('if (tile === BlockId.WATER)'));
  assert.ok(rendererSrc.includes('else if (tile === BlockId.LAVA)'));
});

test('Smooth player-identical running animation rate and no doubled stride bounce', () => {
  const engineSrc = fs.readFileSync(path.join(process.cwd(), 'src/game/engine.ts'), 'utf8');
  assert.ok(engineSrc.includes('bot.walkCycle += dt * (Math.abs(bot.vx) / 3.6);'));
  const rendererSrc = fs.readFileSync(path.join(process.cwd(), 'src/game/renderer.ts'), 'utf8');
  assert.ok(rendererSrc.includes('const strideBounce = 0;'));
  assert.ok(rendererSrc.includes("const isPouringTea = bot.teaPhase === 'pouring' || bot.teaPhase === 'waiting_player';"));
});

test('parseMobAttackRequest recognizes accented, unaccented, English, generic, and ignores negations', () => {
  assert.deepEqual(parseMobAttackRequest('đánh con bò đi')?.kinds, ['cow']);
  assert.deepEqual(parseMobAttackRequest('tan cong creeper giup minh')?.kinds, ['creeper']);
  assert.deepEqual(parseMobAttackRequest('attack zombie now')?.kinds, ['zombie']);
  assert.deepEqual(parseMobAttackRequest('giet con soi')?.kinds, ['wolf']);
  assert.equal(parseMobAttackRequest('đánh con quái kia đi')?.isGenericHostile, true);
  assert.equal(parseMobAttackRequest('đừng đánh con bò nha'), null);
  assert.equal(parseMobAttackRequest('mình bị đánh rồi'), null);
  assert.equal(parseAiBotMessageIntent('đánh con bò giúp mình'), 'attack_mob');
  assert.equal(parseAiBotMessageIntent('có quái vật cứu với'), 'combat_assist');
});

test('selectAiBotProtectTarget retaliates against ANY attacking mob and obeys forced chat attack order', () => {
  const mobs = [
    { id: 1, hostile: false, deadTimer: 0, x: 5, y: 10 },
    { id: 2, hostile: false, deadTimer: 0, x: 12, y: 10 },
    { id: 3, hostile: true, deadTimer: 0, x: 2, y: 10 },
  ];
  const retaliate = selectAiBotProtectTarget({
    mobs,
    playerX: 4,
    playerY: 10,
    botX: 3,
    botY: 10,
    playerScared: false,
    lastPlayerAttackerMobId: 1,
    lastPlayerAttackedAt: 10,
    nowElapsed: 14,
  });
  assert.equal(retaliate.reason, 'attacker');
  assert.equal(retaliate.target?.id, 1);

  const ordered = selectAiBotProtectTarget({
    mobs,
    playerX: 4,
    playerY: 10,
    botX: 3,
    botY: 10,
    playerScared: false,
    lastPlayerAttackerMobId: 1,
    lastPlayerAttackedAt: 10,
    nowElapsed: 14,
    forcedTargetMobId: 2,
  });
  assert.equal(ordered.reason, 'ordered');
  assert.equal(ordered.target?.id, 2);
});

test('findTeaSeatPairForBot handles two chairs, single sofa, single chair, and empty room fallback', () => {
  const twoChairs = (x: number, y: number) =>
    y === 10 && (x === 5 || x === 7) ? BlockId.CHAIR : BlockId.AIR;
  const pair = findTeaSeatPairForBot(twoChairs, 6, 10, 10);
  assert.ok(pair);
  assert.equal(pair.isFurniture, true);
  assert.notEqual(pair.botSeatX, pair.playerSeatX);

  const singleSofa = (x: number, y: number) =>
    y === 10 && x === 6 ? BlockId.SOFA : BlockId.AIR;
  const sofaPair = findTeaSeatPairForBot(singleSofa, 6, 10, 10);
  assert.ok(sofaPair);
  assert.equal(sofaPair.isFurniture, true);

  const emptyRoom = () => BlockId.AIR;
  assert.equal(findTeaSeatPairForBot(emptyRoom, 6, 10, 10), null);
});

test('pickChildlikeWorldThought produces sweet reactions to world features', () => {
  const flowerThought = pickChildlikeWorldThought({
    biome: 'plains',
    season: 'spring',
    weather: 'clear',
    daylight: 0.9,
    nearFlower: true,
    nearBabyAnimal: false,
    nearWater: false,
    nearCampfire: false,
    nearHouse: false,
    hasHostileNear: false,
    isShivering: false,
    affection: 70,
    botName: 'Mina',
  }, 0.1);
  assert.ok(flowerThought.text.includes('hoa'));

  const babyThought = pickChildlikeWorldThought({
    biome: 'plains',
    season: 'spring',
    weather: 'clear',
    daylight: 0.9,
    nearFlower: false,
    nearBabyAnimal: true,
    nearWater: false,
    nearCampfire: false,
    nearHouse: false,
    hasHostileNear: false,
    isShivering: false,
    affection: 70,
    botName: 'Mina',
  }, 0.1);
  assert.ok(babyThought.text.length > 10);
  assert.equal(babyThought.shouldHop, true);
});

test('Comprehensive chat handles tea ritual, questions, poems, and arbitrary statements with live world context', () => {
  assert.equal(parseAiBotMessageIntent('Ngồi ghế uống trà chung với mình nhé!'), 'tea_together');
  assert.ok(AI_BOT_QUICK_REPLIES.some((q) => q.id === 'tea'));
  assert.ok(AI_BOT_QUICK_REPLIES.some((q) => q.id === 'attack_mob'));

  const bot = createInitialAiBotState(DEFAULT_AI_BOT_CONFIG, 0, 0);
  const worldCtx = {
    biomeLabel: 'rừng hoa anh đào',
    seasonLabel: 'xuân',
    weatherLabel: 'mưa rơi tí tách',
    timePhase: 'chiều hoàng hôn',
    nearAnimalName: 'Thỏ',
    nearHouse: true,
    hasWater: true,
  };

  const teaReply = buildAiBotChatReply('Ngồi uống trà cùng mình nha', bot, 0.2, worldCtx);
  assert.equal(teaReply.intent, 'tea_together');
  assert.equal(teaReply.activity, 'tea_together');

  const rainWhy = buildAiBotChatReply('Tại sao trời lại mưa vậy?', bot, 0.2, worldCtx);
  assert.ok(rainWhy.reply.includes('mây') || rainWhy.reply.includes('mưa'));

  const timeAsk = buildAiBotChatReply('Bây giờ mấy giờ rồi?', bot, 0.2, worldCtx);
  assert.ok(timeAsk.reply.includes('chiều hoàng hôn'));

  const colorAsk = buildAiBotChatReply('Cậu thích màu gì nhất?', bot, 0.2, worldCtx);
  assert.ok(colorAsk.reply.length > 20);

  const poemAsk = buildAiBotChatReply('Đọc thơ cho mình nghe đi', bot, 0.2, worldCtx);
  assert.ok(poemAsk.reply.includes('♪'));

  const customAsk = buildAiBotChatReply('Hôm nay tớ gặp con cầu vồng siêu bự luôn', bot, 0.2, worldCtx);
  assert.ok(customAsk.reply.includes('cầu vồng') || customAsk.reply.includes('Thỏ'));
});

test('findTeaTableAndChairsSetup reuses existing [CHAIR, TABLE, CHAIR] and proposes clear 3-tile placement otherwise', () => {
  const isSolid = (b: BlockId) => b === BlockId.GRASS || b === BlockId.STONE || b === BlockId.CHAIR || b === BlockId.TABLE;
  const existingSet = (x: number, y: number) => {
    if (y === 11) return BlockId.GRASS;
    if (y === 10 && x === 10) return BlockId.CHAIR;
    if (y === 10 && x === 11) return BlockId.TABLE;
    if (y === 10 && x === 12) return BlockId.CHAIR;
    return BlockId.AIR;
  };
  const reused = findTeaTableAndChairsSetup(existingSet, isSolid, 11, 10, 8);
  assert.ok(reused);
  assert.equal(reused.needsPlacement, false);
  assert.equal(reused.tableX, 11.5);
  assert.equal(reused.tableY, 10.92);
  assert.equal(reused.botSeatX, 10.5);
  assert.equal(reused.playerSeatX, 12.5);
  assert.equal(reused.leftChairTileX, 10);
  assert.equal(reused.tableTileX, 11);
  assert.equal(reused.rightChairTileX, 12);

  const flatField = (_x: number, y: number) => (y >= 11 ? BlockId.GRASS : BlockId.AIR);
  const placed = findTeaTableAndChairsSetup(flatField, isSolid, 20, 10, 8);
  assert.ok(placed);
  assert.equal(placed.needsPlacement, true);
  assert.ok(typeof placed.tableX === 'number' && typeof placed.tableY === 'number');
  assert.equal(Math.abs(placed.botSeatX - placed.playerSeatX), 2);
  assert.equal((placed.botSeatX + placed.playerSeatX) / 2, placed.tableX);
});

test('Bot builds house near player ignoring leaves, lies in bathtub, sits on toilet, receives flowers, and sleeps in separate bed', () => {
  // 1. House build spot ignores canopy leaves and anchors within 4..8 blocks of player
  const treeCanopyWorld = (x: number, y: number) => {
    if (y >= 40) return BlockId.GRASS;
    if (x >= 103 && x <= 109 && y >= 34 && y <= 36) return BlockId.OAK_LEAVES;
    if (x === 106 && y >= 37 && y <= 39) return BlockId.OAK_LOG;
    return BlockId.AIR;
  };
  const houseSpot = findNearestHouseBuildSpot(treeCanopyWorld, 100.5, 40, 6);
  assert.equal(houseSpot.y, 40, 'House floor must anchor on real terrain ground, never canopy leaves');
  assert.ok(Math.abs(houseSpot.x - 100) <= 10, `House should build close to player (x=${houseSpot.x})`);

  // Cottage plan includes TWO separate beds
  const planBeds = getAiBotHousePlan(houseSpot.x, houseSpot.y).filter((s) => s.tile === BlockId.BED);
  assert.equal(planBeds.length, 2);
  assert.notEqual(planBeds[0].x, planBeds[1].x);

  // 2. Separate beds for Player and Bot
  const twoBedWorld = (x: number, y: number) => {
    if (y === 41) return BlockId.OAK_PLANKS;
    if (y === 40 && x === 10) return BlockId.BED;
    if (y === 40 && x === 16) return BlockId.BED;
    return BlockId.AIR;
  };
  const sep = findSeparateBedForBot(twoBedWorld, 10, 40, 20);
  assert.deepEqual(sep, { x: 16, y: 40 });

  const oneBedWorld = (x: number, y: number) => {
    if (y === 41) return BlockId.GRASS;
    if (y === 40 && x === 10) return BlockId.BED;
    return BlockId.AIR;
  };
  assert.equal(findSeparateBedForBot(oneBedWorld, 10, 40, 20), null);
  const placeSecond = findSeparateBedPlaceSpot(oneBedWorld, 10, 40, 2, 100);
  assert.ok(placeSecond && placeSecond.x !== 10 && placeSecond.y === 40);

  // 3. Bathtub = lie inside, Toilet = sit
  const bathMeta = getAiBotFurnitureInteractionMeta(BlockId.BATHTUB, 1);
  assert.equal(bathMeta.shouldLie, true);
  assert.equal(bathMeta.shouldSit, false);

  const toiletSitMeta = getAiBotFurnitureInteractionMeta(BlockId.TOILET, 1);
  assert.equal(toiletSitMeta.shouldSit, true);
  assert.equal(toiletSitMeta.shouldLie, false);

  // 4. Flower gifting helpers & HUD/Engine integration
  assert.equal(isFlowerItemId('flower_red'), true);
  assert.equal(isFlowerItemId('flower_yellow'), true);
  assert.equal(isFlowerItemId('dirt'), false);
  const redReply = getBotFlowerGiftReply('flower_red', 0.1);
  assert.ok(redReply.reply.includes('hoa') && redReply.badge.includes('hoa'));

  const hudSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'Hud.tsx'), 'utf8');
  assert.ok(hudSrc.includes('hud-aibot-gift-flower'));
  const engSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'game', 'engine.ts'), 'utf8');
  assert.ok(engSrc.includes('giftFlowerToAiBot') && engSrc.includes('applyAiBotFlowerGift'));
});

test('Magic Hammer houses never overlap existing footprints or structure tiles', () => {
  const W = 120;
  const H = 60;
  const tiles = new Uint8Array(W * H);
  const b1 = computeHouseCandidateBounds('cozy_cottage', 30, 40, W, H);
  const bOverlap = computeHouseCandidateBounds('cherry_villa', 35, 40, W, H);
  // cozy_cottage width=18 (halfW=9) -> centerX = rightX + 2 + 9 guarantees leftX = rightX + 2 (> pad=1)
  const bAdjacent = computeHouseCandidateBounds('cozy_cottage', b1.rightX + 2 + 9, 40, W, H);
  const bFar = computeHouseCandidateBounds('cozy_cottage', 80, 40, W, H);

  const firstRes = doesHouseOverlapExisting({ bounds: b1, width: W, height: H, tiles, builtHouses: [] });
  assert.equal(firstRes.overlap, false);

  const built = [{ preset: b1.preset, leftX: b1.leftX, rightX: b1.rightX, groundY: b1.groundY, roofTopY: b1.roofTopY }];
  const overlapRes = doesHouseOverlapExisting({ bounds: bOverlap, width: W, height: H, tiles, builtHouses: built });
  assert.equal(overlapRes.overlap, true);
  assert.equal(overlapRes.reason, 'footprint');

  // Touching within 1-tile spacing pad also rejects overlap
  const touchBounds = { ...b1, leftX: b1.rightX + 1, rightX: b1.rightX + 18 };
  const touchRes = doesHouseOverlapExisting({ bounds: touchBounds, width: W, height: H, tiles, builtHouses: built });
  assert.equal(touchRes.overlap, true);

  // Far placement with empty tiles succeeds
  assert.equal(doesHouseOverlapExisting({ bounds: bAdjacent, width: W, height: H, tiles, builtHouses: built }).overlap, false);
  assert.equal(doesHouseOverlapExisting({ bounds: bFar, width: W, height: H, tiles, builtHouses: built }).overlap, false);

  // Existing placed house block inside tiles rejects even if builtHouses is empty
  tiles[(bFar.groundY - 2) * W + bFar.leftX + 2] = BlockId.OAK_PLANKS;
  const tileOverlap = doesHouseOverlapExisting({ bounds: bFar, width: W, height: H, tiles, builtHouses: [] });
  assert.equal(tileOverlap.overlap, true);
  assert.equal(tileOverlap.reason, 'structure_tile');
});

test('AI Bot finds and climbs ladders smoothly up and down, steps off cleanly, and uses slower sleep duration', () => {
  assert.equal(SLEEP_TRANSITION_DURATION_SEC, 6.8);

  // Ladder column at x=12 connecting floor y=40 up to 2nd floor y=36
  const ladderHouse = (x: number, y: number): BlockId => {
    if (x === 12 && y >= 36 && y <= 39) return BlockId.LADDER;
    if (y === 40) return BlockId.OAK_PLANKS;
    if (y === 36 && x !== 12) return BlockId.OAK_PLANKS;
    return BlockId.AIR;
  };
  assert.equal(isEntityOnLadderTile(12.5, 40, ladderHouse), true);
  assert.equal(isEntityOnLadderTile(16.5, 40, ladderHouse), false);

  const col = findNearestLadderColumn(ladderHouse, 15.5, 40, 36, 12);
  assert.deepEqual(col, { tileX: 12, x: 12.5 });

  // Climbing up when targetY is above botY (including near top edge dy = -0.2)
  const climbUp = stepAiBotLadderMovement({
    botX: 12.5,
    botY: 36.2,
    targetX: 20.5,
    targetY: 36,
    onLadderTile: true,
    moveSpeed: 4.5,
  });
  assert.equal(climbUp.onLadder, true);
  assert.equal(climbUp.climbingDir, -1);
  assert.ok(climbUp.vy < 0);

  // Reached upper floor height -> holds vertical and steps toward targetX
  const stepOff = stepAiBotLadderMovement({
    botX: 12.5,
    botY: 36.0,
    targetX: 20.5,
    targetY: 36.0,
    onLadderTile: true,
    moveSpeed: 4.5,
  });
  assert.equal(stepOff.climbingDir, 0);
  assert.equal(stepOff.vy, 0);
  assert.ok(stepOff.vx > 0);

  // Climbing down
  const climbDown = stepAiBotLadderMovement({
    botX: 12.5,
    botY: 36,
    targetX: 15,
    targetY: 40,
    onLadderTile: true,
    moveSpeed: 4.5,
  });
  assert.equal(climbDown.climbingDir, 1);
  assert.ok(climbDown.vy > 0);
});

test('AI Bot searches strictly within 10 blocks for separate bed and builds multi-story bed within reach', () => {
  // Inside Magic Hammer cozy_cottage, check 2nd-floor spare bed is <= 10 blocks from 1st-floor bed
  const W = 80;
  const H = 60;
  const tiles = new Uint8Array(W * H);
  const walls = new Uint8Array(W * H);
  buildFavoriteHouseAt({
    preset: 'cozy_cottage',
    centerX: 40,
    anchorGroundY: 40,
    width: W,
    height: H,
    tiles,
    walls,
    chests: {},
    furnaces: {},
    furnitureStates: {},
  });
  const beds: { x: number; y: number }[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (tiles[y * W + x] === BlockId.BED) beds.push({ x, y });
    }
  }
  assert.equal(beds.length, 2, 'Magic Hammer house should provide two separate beds');
  const dBeds = Math.hypot(beds[0].x - beds[1].x, beds[0].y - beds[1].y);
  assert.ok(dBeds <= 10, `Separate bed in Magic Hammer house must be within 10 blocks (got ${dBeds.toFixed(2)})`);

  // Strictly rejects beds > 10 blocks away and accepts <= 10 blocks away
  const mapBeds = (x: number, y: number) => {
    if (x === 20 && y === 40) return BlockId.BED; // player's bed
    if (x === 31 && y === 40) return BlockId.BED; // 11 blocks away -> out of 10-block range
    return BlockId.AIR;
  };
  assert.equal(findSeparateBedForBot(mapBeds, 20, 40, 10), null);

  const mapBedsWithin = (x: number, y: number) => {
    if (x === 20 && y === 40) return BlockId.BED;
    if (x === 28 && y === 36) return BlockId.BED; // hypot(8, -4) = 8.94 <= 10
    return BlockId.AIR;
  };
  assert.deepEqual(findSeparateBedForBot(mapBedsWithin, 20, 40, 10), { x: 28, y: 36 });
});

test('AI Bot equips pickaxe for stone/ores and axe for logs, uses inventory & player gifts to craft requests', () => {
  // 1. Dynamic tool requirement & best-tier selection
  assert.equal(getRequiredToolForBlock(BlockId.STONE), 'pickaxe');
  assert.equal(getRequiredToolForBlock(BlockId.IRON_ORE), 'pickaxe');
  assert.equal(getRequiredToolForBlock(BlockId.OAK_LOG), 'axe');
  assert.equal(getRequiredToolForBlock(BlockId.BIRCH_LOG), 'axe');

  const inv = createStarterBotInventory();
  assert.equal(selectBestBotTool(inv, 'pickaxe'), 'wood_pickaxe');
  assert.equal(selectBestBotTool(inv, 'axe'), 'wood_axe');

  // Player gifts Bot an iron_ingot & sticks -> Bot crafts iron_pickaxe using gifted items, then equips iron_pickaxe!
  const reqPick = parseBotCraftRequest('dùng đồ mình cho chế tạo cuốc sắt giúp mình nhé');
  assert.ok(reqPick && reqPick.itemId === 'iron_pickaxe');

  addBotInventoryItem(inv, 'iron_ingot', 3);
  addBotInventoryItem(inv, 'stick', 2);
  const craftRes = executeBotCraftPlan(inv, 'iron_pickaxe', 1);
  assert.equal(craftRes.crafted, true);
  assert.equal(countBotInventoryItem(inv, 'iron_pickaxe'), 1);
  assert.equal(countBotInventoryItem(inv, 'iron_ingot'), 0);
  assert.equal(selectBestBotTool(inv, 'pickaxe'), 'iron_pickaxe');

  // Missing raw items are reported honestly without cheating
  const emptyInv = new Array(27).fill(null);
  const missingPlan = planBotCraftFromInventory(emptyInv, 'stone_pickaxe', 1);
  assert.equal(missingPlan.canCraftNow, false);
  assert.ok(missingPlan.missingRaw.some((m) => m.id === 'cobblestone'));

  // House block material cost helper maps building tiles cleanly
  assert.deepEqual(getHousePlanTileCost(BlockId.OAK_PLANKS), { id: 'oak_planks', count: 1 });
  assert.deepEqual(getHousePlanTileCost(BlockId.BED), { id: 'bed', count: 1 });

  // Bot craft intent parses chat message & updates HUD snapshot inventorySummary
  assert.equal(parseAiBotMessageIntent('tận dụng sắt mình cho làm cuốc sắt'), 'craft_request');
  const bot = createInitialAiBotState(DEFAULT_AI_BOT_CONFIG, 10, 40);
  addBotInventoryItem(bot.inventory!, 'oak_log', 4);
  const hud = buildAiBotHudSnapshot(bot);
  assert.ok(hud.inventorySummary?.some((s) => s.id === 'oak_log' && s.count === 4));
});

test('AI Bot avoids fishing through solid walls and gathers each corresponding missing material for crafting', () => {
  // Fishing spot blocked by a solid stone wall must be rejected
  const blockedPond = (x: number, y: number): BlockId => {
    if (y === 11 && x >= 8 && x <= 14) return BlockId.STONE; // solid ground
    if (y === 10 && x === 12) return BlockId.WATER; // surface water
    if (y >= 6 && y <= 10 && (x === 11 || x === 13)) return BlockId.STONE; // tall solid walls blocking both sides
    return BlockId.AIR;
  };
  const spotBlocked = findNearestWaterFishingSpot(blockedPond, 9, 11, 8);
  assert.equal(spotBlocked, null, 'Bot should not pick a fishing spot whose cast passes through a wall');

  // Expanded RESOURCE_BLOCKS_FOR_ITEM covers plants, planks, sticks, terracotta, nether blocks
  for (const key of ['oak_planks', 'stick', 'flower_red', 'flower_yellow', 'tall_grass', 'sapling', 'brick', 'netherrack', 'obsidian']) {
    assert.ok(Array.isArray(RESOURCE_BLOCKS_FOR_ITEM[key]) && RESOURCE_BLOCKS_FOR_ITEM[key].length > 0, `Missing mapping for ${key}`);
  }

  // pickGatherableMissingMaterial selects the first missing item actually available nearby
  const matWorld = (x: number, y: number): BlockId => {
    if (x === 14 && y === 10) return BlockId.FLOWER_YELLOW;
    if (x === 16 && y === 10) return BlockId.OAK_LOG;
    return BlockId.AIR;
  };
  const picked = pickGatherableMissingMaterial(
    matWorld,
    10,
    10,
    [
      { id: 'diamond', count: 1 }, // not nearby
      { id: 'flower_yellow', count: 2 }, // available at (14,10)
      { id: 'oak_log', count: 1 },
    ],
    false,
    20
  );
  assert.ok(picked);
  assert.equal(picked.itemId, 'flower_yellow');
  assert.equal(picked.blockTarget?.x, 14);
});

test('AI Bot protects villager houses, picks lowest trunk base for physics tree felling, and follows seasonal water temp', () => {
  const villagePlan = [
    { x: 12, y: 10 },
    { x: 12, y: 9 },
    { x: 13, y: 10 },
  ];
  assert.equal(isProtectedVillageTile(12, 10, villagePlan), true);
  assert.equal(isProtectedVillageTile(20, 10, villagePlan), false);

  const isProt = (tx: number, ty: number) => isProtectedVillageTile(tx, ty, villagePlan);
  const world = (x: number, y: number): BlockId => {
    // Village log at x=12 (must be skipped!)
    if (x === 12 && (y === 10 || y === 9)) return BlockId.OAK_LOG;
    // Wild tree trunk at x=18, y=7..10 (lowest base is y=10!)
    if (x === 18 && y >= 7 && y <= 10) return BlockId.OAK_LOG;
    return BlockId.AIR;
  };
  const tree = findNearestTreeTrunkTile(world, 10, 9, 20, isProt);
  assert.ok(tree, 'Bot should find the wild tree outside the village');
  assert.equal(tree.x, 18, 'Bot must skip village house log at x=12');
  assert.equal(tree.y, 10, 'Bot should target the lowest base trunk log so the whole tree falls physically');

  const matPick = pickGatherableMissingMaterial(
    world,
    10,
    10,
    [{ id: 'oak_log', count: 2 }],
    false,
    25,
    isProt
  );
  assert.ok(matPick?.blockTarget);
  assert.equal(matPick.blockTarget.x, 18, 'Bot gathering must skip protected villager house blocks');

  // Seasonal water temperature for AI bot:
  // Spring day water -> NOT cold; Spring night water -> COLD
  const springDay = evaluateAiBotColdState({
    dimension: 'overworld',
    biome: 'plains',
    season: 'spring',
    weather: 'clear',
    daylight: 0.8,
    isSheltered: false,
    inWater: true,
    nearHeatSource: false,
    isDrinkingTea: false,
    coldExposureSec: 0,
    coldDamageTimer: 0,
    dt: 0.5,
  });
  assert.equal(springDay.isColdEnv, false, 'Spring daytime water must not chill AI bot');

  const springNight = evaluateAiBotColdState({
    dimension: 'overworld',
    biome: 'plains',
    season: 'spring',
    weather: 'clear',
    daylight: 0.2,
    isSheltered: false,
    inWater: true,
    nearHeatSource: false,
    isDrinkingTea: false,
    coldExposureSec: 0,
    coldDamageTimer: 0,
    dt: 0.5,
  });
  assert.equal(springNight.isColdEnv, true, 'Spring nighttime water must chill AI bot');

  // Summer night water -> WARM (not cold)
  const summerNight = evaluateAiBotColdState({
    dimension: 'overworld',
    biome: 'plains',
    season: 'summer',
    weather: 'clear',
    daylight: 0.2,
    isSheltered: false,
    inWater: true,
    nearHeatSource: false,
    isDrinkingTea: false,
    coldExposureSec: 0,
    coldDamageTimer: 0,
    dt: 0.5,
  });
  assert.equal(summerNight.isColdEnv, false, 'Summer nighttime water must feel warm for AI bot');
});

test('AI Bot waits patiently while seated for tea, picks up felled wood drops, replants saplings, uses Birch house walls, and reacts to horse riding', () => {
  // 1. Tea waiting never exits prematurely until player sits near seat/table
  const waitStanding = shouldBotWaitForTeaPlayer({
    teaPhase: 'waiting_player',
    playerSitting: false,
    playerDistToSeat: 1.0,
    playerDistToTable: 1.2,
  });
  assert.equal(waitStanding.waitPatiently, true);
  assert.equal(waitStanding.shouldStartPouring, false);

  const waitFarSeated = shouldBotWaitForTeaPlayer({
    teaPhase: 'waiting_player',
    playerSitting: true,
    playerDistToSeat: 10.5,
    playerDistToTable: 11.2,
  });
  assert.equal(waitFarSeated.waitPatiently, true);
  assert.equal(waitFarSeated.shouldStartPouring, false);

  const startPour = shouldBotWaitForTeaPlayer({
    teaPhase: 'waiting_player',
    playerSitting: true,
    playerDistToSeat: 2.1,
    playerDistToTable: 2.8,
  });
  assert.equal(startPour.waitPatiently, false);
  assert.equal(startPour.shouldStartPouring, true);

  const engineSrc = fs.readFileSync(path.join(process.cwd(), 'src/game/engine.ts'), 'utf8');
  assert.equal(engineSrc.includes('(bot.teaRitualTimer ?? 0) >= 60'), false, 'Bot must wait patiently for tea without a 60s timeout');

  // 2. Tree soil replant spot & felled drop pickup
  const getB = (x: number, y: number): BlockId => {
    if (x === 14 && y === 20) return BlockId.GRASS;
    if (x === 14 && y === 19) return BlockId.AIR;
    return BlockId.AIR;
  };
  const replant = findTreeSoilReplantPos(14, 19, getB);
  assert.deepEqual(replant, { x: 14, y: 19 });

  const drops = [
    { x: 25, y: 19, age: 0.5, item: { id: 'cobblestone', count: 1 } },
    { x: 18, y: 19, age: 0.1, item: { id: 'oak_log', count: 2 } }, // too fresh
    { x: 16, y: 19, age: 0.4, item: { id: 'oak_log', count: 3 } },
    { x: 22, y: 19, age: 0.4, item: { id: 'sapling', count: 1 } },
  ];
  const pickedDrop = findNearestBotTreeDrop(drops, 14, 19, 14);
  assert.equal(pickedDrop?.item.id, 'oak_log');
  assert.equal(pickedDrop?.x, 16);

  // Activity stays 'chop_wood' while drops or sapling replanting are pending even if no tree trunk remains
  const stayChop = decideAiBotActivity({
    command: 'chop_wood',
    isRaining: false,
    isColdOutdoors: false,
    hasHostileNear: false,
    hasTreeNear: false,
    hasPendingTreePickupOrReplant: true,
    hasWaterNear: false,
    hasFishPondNear: false,
    hasShelterNear: false,
    hasFriendlyAnimalNear: false,
    hasFurnitureNear: false,
    needCookFood: false,
    isSulking: false,
    houseComplete: true,
    distanceToPlayer: 4,
    currentActivity: 'chop_wood',
    rng: 0.5,
  });
  assert.equal(stayChop, 'chop_wood');

  // 3. Bot house plan uses distinct Birch plank walls
  const plan = getAiBotHousePlan(20, 40);
  assert.ok(plan.some((p) => p.wall === WallId.BIRCH_PLANKS));
  assert.equal(plan.some((p) => p.wall === WallId.PLANKS), false);

  // 4. Bot reaction to horse riding
  const rideReact = getAiBotReactionToPlayerAction('ride_horse');
  assert.ok(rideReact.reply.length > 0);
  assert.equal(rideReact.botEmote, 'cheer');
});

test('AI Bot command list removes build_house, chop_wood, fish and smart pathfinder bypasses walls, doors, crawl gaps & witch hut', () => {
  const cmdIds = AI_BOT_COMMAND_OPTIONS.map((o) => o.id);
  assert.deepEqual(cmdIds, ['auto', 'follow', 'cook_food', 'stay']);
  assert.equal(cmdIds.includes('chop_wood'), false);
  assert.equal(cmdIds.includes('build_house'), false);
  assert.equal(cmdIds.includes('fish'), false);

  const solidSet = new Set([
    BlockId.DIRT,
    BlockId.STONE,
    BlockId.STONE_BRICKS,
    BlockId.DEEPSLATE,
    BlockId.GLASS,
    BlockId.DOOR_CLOSED,
  ]);

  const makeGrid = (blocks: Map<string, BlockId>, floorY = 20) => ({
    getBlock: (x: number, y: number): BlockId => {
      if (y >= floorY) return BlockId.DIRT;
      return blocks.get(`${x},${y}`) ?? BlockId.AIR;
    },
    isSolid: (x: number, y: number): boolean => {
      if (y >= floorY) return true;
      const b = blocks.get(`${x},${y}`) ?? BlockId.AIR;
      return solidSet.has(b);
    },
  });

  // 1. Jumps straight over a 1-block wall
  const wall1 = new Map<string, BlockId>([['12,19', BlockId.STONE_BRICKS]]);
  const stepWall = findFastestAiBotPath({
    startX: 11.5,
    startY: 20,
    goalX: 14.5,
    goalY: 20,
    ...makeGrid(wall1),
  });
  assert.ok(stepWall, 'Path over 1-block wall should exist');
  assert.equal(stepWall!.action, 'jump_1');
  assert.equal(stepWall!.nextX, 12);
  assert.equal(stepWall!.nextY, 18);

  // 2. Walks through a closed door directly
  const doorWall = new Map<string, BlockId>([
    ['12,19', BlockId.DOOR_CLOSED],
    ['12,18', BlockId.DOOR_CLOSED],
    ['12,17', BlockId.STONE_BRICKS],
    ['12,16', BlockId.STONE_BRICKS],
  ]);
  const stepDoor = findFastestAiBotPath({
    startX: 11.5,
    startY: 20,
    goalX: 14.5,
    goalY: 20,
    ...makeGrid(doorWall),
  });
  assert.ok(stepDoor, 'Path through closed door should exist');
  assert.equal(stepDoor!.action, 'open_door');
  assert.equal(stepDoor!.nextX, 12);

  // 3. Crawls through a 1-block-tall gap under a low stone wall
  const crawlWall = new Map<string, BlockId>([
    ['12,18', BlockId.STONE_BRICKS],
    ['12,17', BlockId.STONE_BRICKS],
    ['12,16', BlockId.STONE_BRICKS],
    ['12,15', BlockId.STONE_BRICKS],
  ]);
  const stepCrawl = findFastestAiBotPath({
    startX: 11.5,
    startY: 20,
    goalX: 14.5,
    goalY: 20,
    ...makeGrid(crawlWall),
  });
  assert.ok(stepCrawl, 'Path crawling under 1-block ceiling should exist');
  assert.equal(stepCrawl!.action, 'crawl');
  assert.equal(stepCrawl!.nextX, 12);

  // 4. Witch Hut layout: left-side doorway path enters through door, while sheer right wall returns null so rescue bypass triggers cleanly
  const whBlocks = new Map<string, BlockId>();
  const whX = 20;
  const whY = 20;
  for (let dx = -3; dx <= 3; dx++) whBlocks.set(`${whX + dx},${whY - 2}`, BlockId.STONE_BRICKS);
  whBlocks.set(`${whX - 3},${whY - 1}`, BlockId.DEEPSLATE);
  whBlocks.set(`${whX - 3},${whY}`, BlockId.DEEPSLATE);
  whBlocks.set(`${whX + 3},${whY - 1}`, BlockId.DEEPSLATE);
  whBlocks.set(`${whX + 3},${whY}`, BlockId.DEEPSLATE);
  for (let dy = 3; dy <= 5; dy++) {
    whBlocks.set(`${whX - 3},${whY - dy}`, BlockId.STONE_BRICKS);
    whBlocks.set(`${whX + 3},${whY - dy}`, BlockId.STONE_BRICKS);
  }
  whBlocks.set(`${whX - 3},${whY - 3}`, BlockId.DOOR_CLOSED);
  whBlocks.delete(`${whX - 3},${whY - 4}`);
  whBlocks.set(`${whX + 3},${whY - 4}`, BlockId.GLASS);
  // Roof capping top so it's truly enclosed except the left doorway
  for (let dx = -3; dx <= 3; dx++) whBlocks.set(`${whX + dx},${whY - 6}`, BlockId.DEEPSLATE);
  // Porch step outside left doorway lets bot jump up & open the door into the hut
  whBlocks.set(`${whX - 4},${whY - 1}`, BlockId.STONE_BRICKS);
  const whLeftStep = findFastestAiBotPath({
    startX: whX - 3.5,
    startY: whY - 1,
    goalX: whX + 0.5,
    goalY: whY - 2,
    ...makeGrid(whBlocks, whY + 1),
  });
  assert.ok(whLeftStep, 'Path from left porch into Witch Hut doorway should exist');
  assert.equal(whLeftStep!.action, 'jump_1');
  assert.equal(whLeftStep!.nextX, whX - 3);

  // From strictly sealed sheer right side (no doorway or stair on right), pathfinder returns null cleanly (no block destruction)
  const whRightBlocked = findFastestAiBotPath({
    startX: whX + 4.5,
    startY: whY + 1,
    goalX: whX + 0.5,
    goalY: whY - 2,
    ...makeGrid(whBlocks, whY + 1),
  });
  assert.equal(whRightBlocked, null);

  // 5. Rescue bypass triggers only when genuinely stuck > 1.8s and far from target
  assert.equal(shouldBotRescueBypassObstacle({ stuckTimer: 1.2, distToTarget: 5 }), false);
  assert.equal(shouldBotRescueBypassObstacle({ stuckTimer: 2.5, distToTarget: 1.5 }), false);
  assert.equal(shouldBotRescueBypassObstacle({ stuckTimer: 1.9, distToTarget: 4.5 }), true);
});

test('AI Bot supports asking for fish and sitting on chairs via chat, and ignores non-solid shore blocks when fishing', () => {
  assert.equal(parseAiBotMessageIntent('xin cá'), 'fish_help');
  assert.equal(parseAiBotMessageIntent('cho mình xin ít cá nhé'), 'fish_help');
  assert.equal(parseAiBotMessageIntent('ngồi xuống ghế'), 'sit_chair');
  assert.equal(parseAiBotMessageIntent('mây ngồi ghế nghỉ đi'), 'sit_chair');

  const bot = createInitialAiBotState(DEFAULT_AI_BOT_CONFIG, 10, 40);
  const sitReply = buildAiBotChatReply('ngồi xuống ghế đi', bot);
  assert.equal(sitReply.intent, 'sit_chair');
  assert.equal(sitReply.activity, 'interact_furniture');

  const fishHelpReply = buildAiBotChatReply('cho mình xin cá', bot);
  assert.equal(fishHelpReply.intent, 'fish_help');

  // Non-solid leaves beside water must NOT be accepted as a fishing shore
  const tiles = new Map<string, BlockId>([
    ['10,20', BlockId.WATER],
    ['11,20', BlockId.OAK_LEAVES],
  ]);
  const getB = (x: number, y: number) => tiles.get(`${x},${y}`) ?? BlockId.AIR;
  assert.equal(findNearestWaterFishingSpot(getB, 11, 20, 6), null);

  tiles.set('11,20', BlockId.GRASS);
  const validSpot = findNearestWaterFishingSpot(getB, 11, 20, 6);
  assert.ok(validSpot, 'Solid grass block beside water should be a valid shore');
});

test('Auto free-roam bot actively wanders, pets animals, chats, and flies kites without standing idle', () => {
  for (let i = 0; i < 20; i++) {
    const act = decideAiBotActivity({
      command: 'auto',
      isRaining: false,
      hasHostileNear: false,
      hasTreeNear: true,
      hasWaterNear: false,
      hasFishPondNear: false,
      hasShelterNear: false,
      hasFriendlyAnimalNear: true,
      hasFurnitureNear: false,
      houseComplete: true,
      distanceToPlayer: 4,
      currentActivity: 'wander',
      rng: i / 20,
    });
    assert.notEqual(act, 'stay', 'Auto free-roam bot must not stand still');
    assert.notEqual(act, 'follow', 'Nearby auto free-roam bot must keep roaming/interacting');
  }
  const petAct = decideAiBotActivity({
    command: 'auto',
    isRaining: false,
    hasHostileNear: false,
    hasTreeNear: false,
    hasWaterNear: false,
    hasFishPondNear: false,
    hasShelterNear: false,
    hasFriendlyAnimalNear: true,
    hasFurnitureNear: false,
    houseComplete: true,
    distanceToPlayer: 4,
    currentActivity: 'wander',
    rng: 0.1,
  });
  assert.equal(petAct, 'pet_animal');
});

test('AI Bot must never interact with or change Music Box tracks', () => {
  assert.equal(INTERACTIVE_FURNITURE_BLOCKS.includes(BlockId.JUKEBOX), false);
  const meta = getAiBotFurnitureInteractionMeta(BlockId.JUKEBOX, 1);
  assert.ok(meta.speech.includes('chỉ bạn mới đổi bài'), 'Expected jukebox speech to defer control to player');
});

test('AI Bot only chops trees when explicitly requested via chat command', () => {
  for (let i = 0; i < 40; i++) {
    const act = decideAiBotActivity({
      command: 'auto',
      isRaining: false,
      hasHostileNear: false,
      hasTreeNear: true,
      hasWaterNear: false,
      hasFishPondNear: false,
      hasShelterNear: false,
      hasFriendlyAnimalNear: false,
      hasFurnitureNear: false,
      houseComplete: true,
      distanceToPlayer: 4,
      currentActivity: 'wander',
      rng: i / 40,
    });
    assert.notEqual(act, 'chop_wood', 'Auto bot must never chop trees unprompted');
  }
  const orderedAct = decideAiBotActivity({
    command: 'chop_wood',
    isRaining: false,
    hasHostileNear: false,
    hasTreeNear: true,
    hasWaterNear: false,
    hasFishPondNear: false,
    hasShelterNear: false,
    houseComplete: true,
    distanceToPlayer: 4,
    currentActivity: 'wander',
    rng: 0.5,
  });
  assert.equal(orderedAct, 'chop_wood');
});

test('AI Bot listens to Music Box, praises songs, stands up when bored, shelters under tall tree canopies, finds distant sleep beds, and shows HP bar', () => {
  // 1. Bot sits & listens to music when audible & off cooldown
  const listenAct = decideAiBotActivity({
    command: 'auto',
    isRaining: false,
    hasHostileNear: false,
    hasTreeNear: false,
    hasWaterNear: false,
    hasFishPondNear: false,
    hasShelterNear: false,
    isMusicBoxAudible: true,
    musicListenCooldown: 0,
    houseComplete: true,
    distanceToPlayer: 4,
    currentActivity: 'wander',
    rng: 0.25,
  });
  assert.equal(listenAct, 'listen_music');

  // When bored (musicListenCooldown > 0), Bot stops choosing listen_music immediately
  const boredAct = decideAiBotActivity({
    command: 'auto',
    isRaining: false,
    hasHostileNear: false,
    hasTreeNear: false,
    hasWaterNear: false,
    hasFishPondNear: false,
    hasShelterNear: false,
    isMusicBoxAudible: true,
    musicListenCooldown: 20,
    houseComplete: true,
    distanceToPlayer: 4,
    currentActivity: 'wander',
    rng: 0.25,
  });
  assert.notEqual(boredAct, 'listen_music');

  const praise = pickAiBotMusicPraiseLine('Night Dance', 0.1);
  assert.ok(praise.includes('Night Dance'));
  const boredLine = pickAiBotMusicBoredLine(0.3);
  assert.ok(boredLine.length > 8);

  // 2. Tall tree canopy rain shelter (leaf canopy 9 blocks overhead above dry grass, rejecting water)
  const treeRainMap = (x: number, y: number): BlockId => {
    if (y === 41) return x === 12 ? BlockId.WATER : BlockId.GRASS;
    if (y === 32 && x >= 11 && x <= 14) return BlockId.OAK_LEAVES; // 9 blocks above y=40!
    return BlockId.AIR;
  };
  const canopyShelter = findNearestRainShelterSpot(treeRainMap, 8, 40, 14);
  assert.ok(canopyShelter, 'Should locate tall oak leaf canopy rain shelter');
  assert.equal(canopyShelter!.isTreeCanopy, true);
  assert.notEqual(canopyShelter!.x, 12, 'Must not choose water tile for rain shelter');
  assert.equal(canopyShelter!.y, 41);

  // 3. Bedtime sleep speed boosts sprint so Bot reaches surrounding beds on time
  const sleepSpeed = computeAiBotMoveSpeed({
    baseSpeed: 4.2,
    isCreative: false,
    playerSprinting: false,
    distanceToPlayer: 20,
    activity: 'sleep',
    isShivering: false,
  });
  assert.equal(sleepSpeed.isSprinting, true);
  assert.ok(sleepSpeed.speed > 4.2);

  // Surrounding bed up to 32 tiles away is found when player sleeps
  const distantBedMap = (x: number, y: number) => {
    if (y === 41) return BlockId.GRASS;
    if (x === 10 && y === 40) return BlockId.BED;
    if (x === 36 && y === 40) return BlockId.BED;
    return BlockId.AIR;
  };
  assert.deepEqual(findSeparateBedForBot(distantBedMap, 10, 40, 32), { x: 36, y: 40 });

  // 4. Renderer head-sway + Bot HP health bar + HUD HP bar checks
  const rendererSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'game', 'renderer.ts'), 'utf8');
  assert.ok(rendererSrc.includes('isListeningMusic'));
  assert.ok(rendererSrc.includes('musicHeadSway'));
  assert.ok(rendererSrc.includes('bot.hp'));

  const hudSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'Hud.tsx'), 'utf8');
  assert.ok(hudSrc.includes('hud-aibot-hp'));
  assert.ok(hudSrc.includes('hud-aibot-mini-hp'));
});

test('AI Bot shelters under low tree canopies, flies kite stationary until dusk, and navigates ladders up/down without teleporting to sleep', () => {
  // 1. Low tree canopy with leaves right at ty - 2 (head2) is still a valid rain shelter
  const lowCanopyMap = (x: number, y: number): BlockId => {
    if (y === 41) return BlockId.GRASS;
    if (y === 39 && x >= 11 && x <= 13) return BlockId.OAK_LEAVES; // ty - 2 canopy
    return BlockId.AIR;
  };
  const lowCanopy = findNearestRainShelterSpot(lowCanopyMap, 8, 41, 10);
  assert.ok(lowCanopy, 'Bot should shelter under tree canopy even at ty - 2');
  assert.equal(lowCanopy!.isTreeCanopy, true);

  // 2. Stationary daytime fly_kite vs dusk cutoff
  const dayKiteAct = decideAiBotActivity({
    command: 'auto',
    isRaining: false,
    isDuskOrNight: false,
    hasHostileNear: false,
    hasTreeNear: false,
    hasWaterNear: false,
    hasFishPondNear: false,
    hasShelterNear: false,
    ownsKite: true,
    kiteCooldown: 0,
    houseComplete: true,
    distanceToPlayer: 4,
    currentActivity: 'wander',
    rng: 0.15,
  });
  assert.equal(dayKiteAct, 'fly_kite');

  const duskAct = decideAiBotActivity({
    command: 'auto',
    isRaining: false,
    isDuskOrNight: true,
    hasHostileNear: false,
    hasTreeNear: false,
    hasWaterNear: false,
    hasFishPondNear: false,
    hasShelterNear: false,
    ownsKite: true,
    kiteCooldown: 0,
    houseComplete: true,
    distanceToPlayer: 4,
    currentActivity: 'fly_kite',
    rng: 0.15,
  });
  assert.notEqual(duskAct, 'fly_kite', 'Bot must pack away kite at dusk (chiều tà)');

  // 3. Ladder climb up & climb down pathfinding + step-off
  const ladderSolid = new Set([BlockId.DIRT, BlockId.OAK_PLANKS]);
  const ladderMap = new Map<string, BlockId>();
  for (let x = 0; x <= 20; x++) {
    ladderMap.set(`${x},20`, BlockId.DIRT);
    if (x !== 10) ladderMap.set(`${x},15`, BlockId.OAK_PLANKS);
  }
  for (let y = 15; y <= 19; y++) {
    ladderMap.set(`10,${y}`, BlockId.LADDER);
  }
  const getLadderBlock = (x: number, y: number) => ladderMap.get(`${x},${y}`) ?? BlockId.AIR;
  const isLadderSolid = (x: number, y: number) => ladderSolid.has(getLadderBlock(x, y));

  const upStep = findFastestAiBotPath({
    startX: 10.5,
    startY: 19.5,
    goalX: 14.5,
    goalY: 15,
    getBlock: getLadderBlock,
    isSolid: isLadderSolid,
    maxRadiusX: 20,
    maxRadiusY: 12,
  });
  assert.ok(upStep, 'Path climbing up ladder to upper floor should exist');
  assert.equal(upStep!.action, 'climb_up');

  const downCol = findNearestLadderColumn(getLadderBlock, 12.5, 15, 20, 24);
  assert.deepEqual(downCol, { tileX: 10, x: 10.5 });

  const downStep = findFastestAiBotPath({
    startX: 10.5,
    startY: 15,
    goalX: 14.5,
    goalY: 20,
    getBlock: getLadderBlock,
    isSolid: isLadderSolid,
    maxRadiusX: 20,
    maxRadiusY: 12,
  });
  assert.ok(downStep, 'Path climbing down ladder to lower floor should exist');
  assert.equal(downStep!.action, 'climb_down');

  const stepOff = stepAiBotLadderMovement({
    botX: 10.5,
    botY: 15,
    targetX: 14,
    targetY: 15,
    onLadderTile: true,
    moveSpeed: 4.2,
  });
  assert.equal(stepOff.climbingDir, 0);
  assert.ok(stepOff.vx > 0, 'Bot at top of ladder should step horizontally onto floor');

  // 4. Engine never allows rescue-teleport while bot.activity === 'sleep' and keeps Witch Hut residents alive
  const engineSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'game', 'engine.ts'), 'utf8');
  assert.ok(engineSrc.includes("bot.activity !== 'sleep'"));
  assert.ok(engineSrc.includes("bot.activity === 'fly_kite'"));
  assert.ok(engineSrc.includes("!(m.kind === 'witch' && m.homeX !== undefined)"));
});

test('AI Bot environmental temperature, exposure state, coats, and physical movement multipliers match player rules', () => {
  // 1. Initial bot state + HUD snapshot include temperature, dizzy, shiver, and coat fields
  const bot = createInitialAiBotState(DEFAULT_AI_BOT_CONFIG, 12, 35);
  assert.equal(bot.isDizzy, false);
  assert.equal(bot.isShivering, false);
  assert.equal(bot.ambientTempState, 'comfortable');

  const hotBotHud = buildAiBotHudSnapshot({
    ...bot,
    isDizzy: true,
    dizzyLevel: 0.72,
    ambientTempState: 'hot',
    ambientTempValue: 0.95,
    ambientTempIntensity: 0.7,
    armor: {
      helmet: null,
      chestplate: { id: 'cooling_coat', count: 1 },
      leggings: null,
      boots: null,
    },
  });
  assert.equal(hotBotHud.isDizzy, true);
  assert.equal(hotBotHud.temperatureState, 'hot');
  assert.equal(hotBotHud.wearingCoolingCoat, true);
  assert.equal(hotBotHud.wearingWarmCoat, false);

  // 2. Physical speed multipliers apply dizzy (0.86), crawl (0.45), water, and SOUL_SAND identically to player
  const baseWalk = computeAiBotMoveSpeed({
    baseSpeed: 4.15,
    isCreative: false,
    playerSprinting: false,
    activity: 'follow',
    distanceToPlayer: 3,
    isShivering: false,
    isDizzy: false,
    crawling: false,
    inWater: false,
    onGround: true,
    groundBlock: BlockId.GRASS,
  });
  const dizzyWalk = computeAiBotMoveSpeed({
    baseSpeed: 4.15,
    isCreative: false,
    playerSprinting: false,
    activity: 'follow',
    distanceToPlayer: 3,
    isShivering: false,
    isDizzy: true,
    crawling: false,
    inWater: false,
    onGround: true,
    groundBlock: BlockId.GRASS,
  });
  const crawlWalk = computeAiBotMoveSpeed({
    baseSpeed: 4.15,
    isCreative: false,
    playerSprinting: false,
    activity: 'follow',
    distanceToPlayer: 3,
    isShivering: false,
    isDizzy: false,
    crawling: true,
    inWater: false,
    onGround: true,
    groundBlock: BlockId.GRASS,
  });
  const waterWalk = computeAiBotMoveSpeed({
    baseSpeed: 4.15,
    isCreative: false,
    playerSprinting: false,
    activity: 'follow',
    distanceToPlayer: 3,
    isShivering: false,
    isDizzy: false,
    crawling: false,
    inWater: true,
    onGround: false,
    groundBlock: BlockId.AIR,
  });
  const soulSandWalk = computeAiBotMoveSpeed({
    baseSpeed: 4.15,
    isCreative: false,
    playerSprinting: false,
    activity: 'follow',
    distanceToPlayer: 3,
    isShivering: false,
    isDizzy: false,
    crawling: false,
    inWater: false,
    onGround: true,
    groundBlock: BlockId.SOUL_SAND,
  });
  assert.ok(dizzyWalk.speed < baseWalk.speed);
  assert.ok(crawlWalk.speed < baseWalk.speed * 0.5);
  assert.ok(waterWalk.speed < baseWalk.speed);
  assert.ok(soulSandWalk.speed < baseWalk.speed);

  // 3. Shared computeEntityEnvironment + HUD/renderer integration present
  const engineSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'game', 'engine.ts'), 'utf8');
  assert.ok(engineSrc.includes('computeEntityEnvironment('));
  assert.ok(engineSrc.includes('skipHeatAccumulation: true'));
  const hudSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'Hud.tsx'), 'utf8');
  assert.ok(hudSrc.includes('hud-aibot-temp'));
  const rendererSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'game', 'renderer.ts'), 'utf8');
  assert.ok(rendererSrc.includes('isDizzyBot'));
});

test('AI Bot dives underwater alongside player, surfaces safely when low on oxygen, and TitleScreen allows free name typing', () => {
  // 1. Dives downward smoothly when player dives underwater with sufficient oxygen
  const divingStep = stepAiBotWaterMotion({
    inWater: true,
    headInWater: true,
    vy: 0,
    gravity: 28,
    dt: 0.1,
    botY: 40,
    targetY: 44,
    playerInWater: true,
    playerHeadInWater: true,
    playerY: 44,
    oxygen: 8,
    mode: 'survival',
    movingHorizontally: true,
  });
  assert.equal(divingStep.isDiving, true);
  assert.equal(divingStep.surfacingForAir, false);
  assert.ok(divingStep.vy > 0, 'Bot should accelerate downward when diving');

  // 2. Swims strongly upward for air before drowning in survival mode
  const breathStep = stepAiBotWaterMotion({
    inWater: true,
    headInWater: true,
    vy: 1.5,
    gravity: 28,
    dt: 0.1,
    botY: 44,
    targetY: 46,
    playerInWater: true,
    playerHeadInWater: true,
    playerY: 46,
    oxygen: 2.5,
    mode: 'survival',
    movingHorizontally: false,
  });
  assert.equal(breathStep.surfacingForAir, true);
  assert.equal(breathStep.isDiving, false);
  assert.ok(breathStep.vy < 1.5, 'Bot must swim upward to breathe when oxygen is low');

  // 3. Creative mode lets Bot keep diving endlessly even at low oxygen value
  const creativeDive = stepAiBotWaterMotion({
    inWater: true,
    headInWater: true,
    vy: 0,
    gravity: 28,
    dt: 0.1,
    botY: 40,
    targetY: 45,
    playerInWater: true,
    playerHeadInWater: true,
    playerY: 45,
    oxygen: 0,
    mode: 'creative',
    movingHorizontally: false,
  });
  assert.equal(creativeDive.isDiving, true);
  assert.equal(creativeDive.surfacingForAir, false);
  assert.ok(creativeDive.vy > 0);

  // 4. Gently surfaces to breathe when idling underwater while player is on surface
  const idleSurface = stepAiBotWaterMotion({
    inWater: true,
    headInWater: true,
    vy: 0,
    gravity: 28,
    dt: 0.1,
    botY: 43,
    targetY: null,
    playerInWater: false,
    playerHeadInWater: false,
    playerY: 39,
    oxygen: 9,
    mode: 'survival',
    movingHorizontally: false,
  });
  assert.equal(idleSurface.isDiving, false);
  assert.ok(idleSurface.vy < 0);

  // 5. Renderer & HUD draw oxygen pips/bar, TitleScreen uses IME-safe draftName input
  const rendererSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'game', 'renderer.ts'), 'utf8');
  assert.ok(rendererSrc.includes('headInWater: Boolean(bot.headInWater)'));
  assert.ok(rendererSrc.includes('maxBotOx'));
  const hudSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'Hud.tsx'), 'utf8');
  assert.ok(hudSrc.includes('hud-aibot-oxygen'));
  const titleSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'TitleScreen.tsx'), 'utf8');
  assert.ok(titleSrc.includes('draftName'));
  assert.ok(titleSrc.includes('onCompositionStart'));
  assert.ok(titleSrc.includes('e.stopPropagation()'));
});

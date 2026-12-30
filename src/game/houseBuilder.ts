import { BLOCK_DEFS } from './data';
import { BlockId, BuiltHouseFootprint, ChestState, FurnaceState, HousePresetId, WallId } from './types';

export interface HousePresetMeta {
  id: HousePresetId;
  name: string;
  subtitle: string;
  swatchPrimary: string;
  swatchAccent: string;
  width: number;
  height: number;
}

export const HOUSE_PRESETS: HousePresetMeta[] = [
  {
    id: 'cozy_cottage',
    name: 'Nhà Gỗ Cổ Điển',
    subtitle: '2 tầng ấm cúng · đủ nội thất',
    swatchPrimary: '#b07b42',
    swatchAccent: '#8c3523',
    width: 18,
    height: 11,
  },
  {
    id: 'cherry_villa',
    name: 'Biệt Thự Anh Đào',
    subtitle: 'Lãng mạn hồng pastel · ban công hoa',
    swatchPrimary: '#f4a4c0',
    swatchAccent: '#d9d1c3',
    width: 18,
    height: 11,
  },
  {
    id: 'royal_manor',
    name: 'Dinh Thự Hoàng Gia',
    subtitle: 'Đá cẩm thạch & vàng · đại sảnh',
    swatchPrimary: '#90969e',
    swatchAccent: '#e6b41e',
    width: 20,
    height: 12,
  },
  {
    id: 'nordic_chalet',
    name: 'Nhà Tuyết Bắc Âu',
    subtitle: 'Gỗ thông ấm & lò sưởi mùa đông',
    swatchPrimary: '#7d5b3b',
    swatchAccent: '#bae6fd',
    width: 18,
    height: 11,
  },
  {
    id: 'modern_skyhouse',
    name: 'Biệt Phủ Kính Hiện Đại',
    subtitle: 'Thạch anh trắng & cửa kính toàn cảnh',
    swatchPrimary: '#f3efe6',
    swatchAccent: '#38bdf8',
    width: 18,
    height: 11,
  },
  {
    id: 'emerald_garden_house',
    name: 'Nhà Vườn Ngọc Bích',
    subtitle: 'Xanh ngọc rực rỡ · mái vòm cây xanh',
    swatchPrimary: '#10b981',
    swatchAccent: '#facc15',
    width: 18,
    height: 11,
  },
  {
    id: 'desert_palace',
    name: 'Cung Điện Sa Mạc',
    subtitle: 'Đá cát vàng · tháp canh hoàng hôn',
    swatchPrimary: '#e6cf98',
    swatchAccent: '#f59e0b',
    width: 20,
    height: 12,
  },
  {
    id: 'beach_bungalow',
    name: 'Biệt Thự Biển Xanh',
    subtitle: 'Lăng kính biển · đèn san hô mát lành',
    swatchPrimary: '#38bdf8',
    swatchAccent: '#fef08a',
    width: 18,
    height: 11,
  },
  {
    id: 'amethyst_observatory',
    name: 'Đài Thạch Anh Tím',
    subtitle: 'Thạch anh tím phát sáng · ngắm sao đêm',
    swatchPrimary: '#a855f7',
    swatchAccent: '#e9d5ff',
    width: 18,
    height: 12,
  },
  {
    id: 'witch_sanctuary',
    name: 'Biệt Phủ Phù Thủy',
    subtitle: 'Hắc diện thạch tím · tháp phù thủy bí ẩn',
    swatchPrimary: '#581c87',
    swatchAccent: '#f472b6',
    width: 18,
    height: 12,
  },
  {
    id: 'bamboo_pagoda',
    name: 'Đình Trúc Cổ Truyền',
    subtitle: 'Mái ngói đỏ cong · trúc xanh yên bình',
    swatchPrimary: '#dc2626',
    swatchAccent: '#84cc16',
    width: 20,
    height: 12,
  },
  {
    id: 'cozy_bakery',
    name: 'Tiệm Bánh Ngọt',
    subtitle: 'Gạch đất nung cam ấm · ánh đèn mật ong',
    swatchPrimary: '#fb923c',
    swatchAccent: '#fef3c7',
    width: 18,
    height: 11,
  },
];

export function getHousePresetMeta(id: HousePresetId): HousePresetMeta {
  return HOUSE_PRESETS.find((p) => p.id === id) ?? HOUSE_PRESETS[0];
}

interface Palette {
  foundation: BlockId;
  frame: BlockId;
  floor: BlockId;
  roof: BlockId;
  roofTrim: BlockId;
  wallMain: WallId;
  wallBath: WallId;
  groundFill: BlockId;
  flowerBlock: BlockId;
  lanternBlock: BlockId;
}

const PALETTES: Record<HousePresetId, Palette> = {
  cozy_cottage: {
    foundation: BlockId.STONE_BRICKS,
    frame: BlockId.OAK_LOG,
    floor: BlockId.OAK_PLANKS,
    roof: BlockId.BRICK,
    roofTrim: BlockId.OAK_PLANKS,
    wallMain: WallId.BIRCH_PLANKS,
    wallBath: WallId.STONE_BRICKS,
    groundFill: BlockId.DIRT,
    flowerBlock: BlockId.FLOWER_RED,
    lanternBlock: BlockId.LANTERN,
  },
  cherry_villa: {
    foundation: BlockId.QUARTZ_BLOCK,
    frame: BlockId.CHERRY_LOG,
    floor: BlockId.OAK_PLANKS,
    roof: BlockId.CHERRY_LEAVES,
    roofTrim: BlockId.QUARTZ_BLOCK,
    wallMain: WallId.BRICKS,
    wallBath: WallId.STONE_BRICKS,
    groundFill: BlockId.DIRT,
    flowerBlock: BlockId.FLOWER_RED,
    lanternBlock: BlockId.LANTERN,
  },
  royal_manor: {
    foundation: BlockId.DEEPSLATE,
    frame: BlockId.DARK_OAK_LOG,
    floor: BlockId.QUARTZ_BLOCK,
    roof: BlockId.TERRACOTTA,
    roofTrim: BlockId.GOLD_BLOCK,
    wallMain: WallId.STONE_BRICKS,
    wallBath: WallId.STONE_BRICKS,
    groundFill: BlockId.STONE,
    flowerBlock: BlockId.FLOWER_YELLOW,
    lanternBlock: BlockId.LANTERN,
  },
  nordic_chalet: {
    foundation: BlockId.COBBLESTONE,
    frame: BlockId.SPRUCE_LOG,
    floor: BlockId.OAK_PLANKS,
    roof: BlockId.OAK_PLANKS,
    roofTrim: BlockId.SNOW_BLOCK,
    wallMain: WallId.SPRUCE_PLANKS,
    wallBath: WallId.COBBLESTONE,
    groundFill: BlockId.SNOW_GRASS,
    flowerBlock: BlockId.FLOWER_YELLOW,
    lanternBlock: BlockId.LANTERN,
  },
  modern_skyhouse: {
    foundation: BlockId.QUARTZ_BLOCK,
    frame: BlockId.QUARTZ_BLOCK,
    floor: BlockId.QUARTZ_BLOCK,
    roof: BlockId.PRISMARINE,
    roofTrim: BlockId.QUARTZ_BLOCK,
    wallMain: WallId.STONE_BRICKS,
    wallBath: WallId.STONE_BRICKS,
    groundFill: BlockId.DIRT,
    flowerBlock: BlockId.FLOWER_RED,
    lanternBlock: BlockId.SEA_LANTERN,
  },
  emerald_garden_house: {
    foundation: BlockId.MOSSY_COBBLESTONE,
    frame: BlockId.BIRCH_LOG,
    floor: BlockId.OAK_PLANKS,
    roof: BlockId.EMERALD_BLOCK,
    roofTrim: BlockId.GOLD_BLOCK,
    wallMain: WallId.BIRCH_PLANKS,
    wallBath: WallId.STONE_BRICKS,
    groundFill: BlockId.DIRT,
    flowerBlock: BlockId.FLOWER_YELLOW,
    lanternBlock: BlockId.GLOWSTONE,
  },
  desert_palace: {
    foundation: BlockId.SANDSTONE,
    frame: BlockId.SANDSTONE,
    floor: BlockId.ORANGE_TERRACOTTA,
    roof: BlockId.YELLOW_TERRACOTTA,
    roofTrim: BlockId.GOLD_BLOCK,
    wallMain: WallId.SANDSTONE,
    wallBath: WallId.STONE_BRICKS,
    groundFill: BlockId.SAND,
    flowerBlock: BlockId.FLOWER_YELLOW,
    lanternBlock: BlockId.GLOWSTONE,
  },
  beach_bungalow: {
    foundation: BlockId.SANDSTONE,
    frame: BlockId.PRISMARINE,
    floor: BlockId.OAK_PLANKS,
    roof: BlockId.BLUE_TERRACOTTA,
    roofTrim: BlockId.QUARTZ_BLOCK,
    wallMain: WallId.BIRCH_PLANKS,
    wallBath: WallId.STONE_BRICKS,
    groundFill: BlockId.SAND,
    flowerBlock: BlockId.FLOWER_RED,
    lanternBlock: BlockId.SEA_LANTERN,
  },
  amethyst_observatory: {
    foundation: BlockId.DEEPSLATE,
    frame: BlockId.AMETHYST_BLOCK,
    floor: BlockId.QUARTZ_BLOCK,
    roof: BlockId.AMETHYST_BLOCK,
    roofTrim: BlockId.SEA_LANTERN,
    wallMain: WallId.STONE_BRICKS,
    wallBath: WallId.STONE_BRICKS,
    groundFill: BlockId.STONE,
    flowerBlock: BlockId.FLOWER_RED,
    lanternBlock: BlockId.SEA_LANTERN,
  },
  witch_sanctuary: {
    foundation: BlockId.OBSIDIAN,
    frame: BlockId.CRYING_OBSIDIAN,
    floor: BlockId.DEEPSLATE,
    roof: BlockId.AMETHYST_BLOCK,
    roofTrim: BlockId.GOLD_BLOCK,
    wallMain: WallId.SPRUCE_PLANKS,
    wallBath: WallId.COBBLESTONE,
    groundFill: BlockId.DIRT,
    flowerBlock: BlockId.FLOWER_RED,
    lanternBlock: BlockId.GLOWSTONE,
  },
  bamboo_pagoda: {
    foundation: BlockId.STONE_BRICKS,
    frame: BlockId.DARK_OAK_LOG,
    floor: BlockId.OAK_PLANKS,
    roof: BlockId.RED_TERRACOTTA,
    roofTrim: BlockId.GOLD_BLOCK,
    wallMain: WallId.BIRCH_PLANKS,
    wallBath: WallId.STONE_BRICKS,
    groundFill: BlockId.DIRT,
    flowerBlock: BlockId.FLOWER_RED,
    lanternBlock: BlockId.LANTERN,
  },
  cozy_bakery: {
    foundation: BlockId.BRICK,
    frame: BlockId.OAK_LOG,
    floor: BlockId.OAK_PLANKS,
    roof: BlockId.ORANGE_TERRACOTTA,
    roofTrim: BlockId.YELLOW_TERRACOTTA,
    wallMain: WallId.BIRCH_PLANKS,
    wallBath: WallId.BRICKS,
    groundFill: BlockId.DIRT,
    flowerBlock: BlockId.FLOWER_YELLOW,
    lanternBlock: BlockId.GLOWSTONE,
  },
};

export interface BuiltHouseResult {
  preset: HousePresetId;
  leftX: number;
  rightX: number;
  groundY: number;
  roofTopY: number;
  changedTiles: { x: number; y: number; tile: BlockId }[];
  chestKeys: string[];
  furnaceKeys: string[];
  doorwayX: number;
  doorwayY: number;
}

export interface HouseCandidateBounds {
  preset: HousePresetId;
  leftX: number;
  rightX: number;
  groundY: number;
  roofTopY: number;
}

export function computeHouseCandidateBounds(
  preset: HousePresetId,
  centerX: number,
  anchorGroundY: number,
  width: number,
  height: number
): HouseCandidateBounds {
  const meta = getHousePresetMeta(preset);
  const halfW = Math.floor(meta.width / 2);
  const leftX = Math.max(4, Math.min(width - meta.width - 4, Math.floor(centerX) - halfW));
  const rightX = leftX + meta.width - 1;
  const groundY = Math.max(18, Math.min(height - 6, Math.floor(anchorGroundY)));
  const floor2CeilingY = groundY - 8;
  const roofTopY = floor2CeilingY - 3;
  return { preset, leftX, rightX, groundY, roofTopY };
}

const STRUCTURE_BLOCKS_NO_OVERLAP = new Set<BlockId>([
  BlockId.OAK_PLANKS,
  BlockId.BRICK,
  BlockId.STONE_BRICKS,
  BlockId.QUARTZ_BLOCK,
  BlockId.DEEPSLATE,
  BlockId.PRISMARINE,
  BlockId.TERRACOTTA,
  BlockId.DOOR_CLOSED,
  BlockId.DOOR_OPEN,
  BlockId.BED,
  BlockId.CHEST,
  BlockId.FURNACE,
  BlockId.CRAFTING_TABLE,
  BlockId.SOFA,
  BlockId.BATHTUB,
  BlockId.TOILET,
  BlockId.LADDER,
  BlockId.FIREPLACE,
  BlockId.GLASS,
  BlockId.LANTERN,
  BlockId.CHIMNEY,
  BlockId.TABLE,
  BlockId.CHAIR,
  BlockId.BOOKSHELF,
  BlockId.SEA_LANTERN,
  BlockId.FLOOR_LAMP,
  BlockId.TELEVISION,
  BlockId.FRIDGE,
  BlockId.STOVE,
  BlockId.SINK,
]);

export function doesHouseOverlapExisting(input: {
  bounds: HouseCandidateBounds;
  width: number;
  height: number;
  tiles?: Uint8Array;
  builtHouses?: ReadonlyArray<BuiltHouseFootprint>;
  extraSpacing?: number;
}): { overlap: boolean; reason: 'footprint' | 'structure_tile' | null } {
  const pad = Math.max(0, input.extraSpacing ?? 1);
  const { leftX, rightX, groundY, roofTopY } = input.bounds;

  if (input.builtHouses) {
    for (const h of input.builtHouses) {
      const horizOverlap = leftX - pad <= h.rightX && rightX + pad >= h.leftX;
      const vertOverlap = roofTopY <= h.groundY && groundY >= h.roofTopY;
      if (horizOverlap && vertOverlap) {
        return { overlap: true, reason: 'footprint' };
      }
    }
  }

  if (input.tiles && input.width > 0 && input.height > 0) {
    const minX = Math.max(0, leftX - pad);
    const maxX = Math.min(input.width - 1, rightX + pad);
    const minY = Math.max(0, roofTopY);
    const maxY = Math.min(input.height - 1, groundY - 1);
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        const blk = input.tiles[y * input.width + x] as BlockId;
        if (STRUCTURE_BLOCKS_NO_OVERLAP.has(blk)) {
          return { overlap: true, reason: 'structure_tile' };
        }
      }
    }
  }

  return { overlap: false, reason: null };
}

/**
 * Builds a complete, two-story, fully-furnished luxury dream house directly anchored
 * on the world grid at `(centerX, anchorGroundY)`. Used by Magic Hammer on click!
 */
export function buildFavoriteHouseAt(input: {
  preset: HousePresetId;
  centerX: number;
  anchorGroundY: number;
  width: number;
  height: number;
  tiles: Uint8Array;
  walls: Uint8Array;
  chests: Record<string, ChestState>;
  furnaces: Record<string, FurnaceState>;
  furnitureStates: Record<string, number>;
  placedLogs?: Record<string, 1>;
}): BuiltHouseResult {
  const meta = getHousePresetMeta(input.preset);
  const pal = PALETTES[input.preset];
  const halfW = Math.floor(meta.width / 2);
  const leftX = Math.max(4, Math.min(input.width - meta.width - 4, input.centerX - halfW));
  const rightX = leftX + meta.width - 1;
  const groundY = Math.max(18, Math.min(input.height - 6, input.anchorGroundY));
  const floor1CeilingY = groundY - 4;
  const floor2FloorY = floor1CeilingY;
  const floor2CeilingY = groundY - 8;
  const roofPeakY = groundY - (meta.height - 1);

  const changedMap = new Map<string, { x: number; y: number; tile: BlockId }>();
  const chestKeys: string[] = [];
  const furnaceKeys: string[] = [];

  const inB = (x: number, y: number) => x >= 0 && x < input.width && y >= 0 && y < input.height;
  const tIdx = (x: number, y: number) => y * input.width + x;

  const setTile = (x: number, y: number, tile: BlockId) => {
    if (!inB(x, y)) return;
    input.tiles[tIdx(x, y)] = tile;
    changedMap.set(`${x},${y}`, { x, y, tile });
    if (
      tile === BlockId.OAK_LOG ||
      tile === BlockId.BIRCH_LOG ||
      tile === BlockId.SPRUCE_LOG ||
      tile === BlockId.CHERRY_LOG ||
      tile === BlockId.DARK_OAK_LOG
    ) {
      if (input.placedLogs) input.placedLogs[`${x},${y}`] = 1;
    } else if (input.placedLogs) {
      delete input.placedLogs[`${x},${y}`];
    }
  };

  const setWall = (x: number, y: number, wall: WallId) => {
    if (!inB(x, y)) return;
    input.walls[tIdx(x, y)] = wall;
  };

  // 1. Clear airspace cleanly inside & above house + stabilize terrain foundation beneath
  for (let x = leftX - 1; x <= rightX + 1; x++) {
    for (let y = roofPeakY - 3; y < groundY; y++) {
      if (!inB(x, y)) continue;
      if (x >= leftX && x <= rightX && y >= floor2CeilingY) {
        setTile(x, y, BlockId.AIR);
      } else {
        const cur = input.tiles[tIdx(x, y)] as BlockId;
        if (cur !== BlockId.WATER && cur !== BlockId.LAVA) {
          setTile(x, y, BlockId.AIR);
        }
      }
    }
    // Solid support columns underneath the house so it sits firmly even on slopes
    setTile(x, groundY, x >= leftX && x <= rightX ? pal.foundation : pal.groundFill);
    for (let sy = groundY + 1; sy <= Math.min(input.height - 2, groundY + 6); sy++) {
      if (!inB(x, sy)) break;
      const cur = input.tiles[tIdx(x, sy)] as BlockId;
      if (!BLOCK_DEFS[cur]?.solid || cur === BlockId.WATER) {
        setTile(x, sy, sy === groundY + 1 ? BlockId.COBBLESTONE : pal.groundFill);
      }
    }
  }

  // Bathroom zone on right end of 1st floor (4 inner tiles before right outer wall)
  const bathStartX = rightX - 4;

  // 2. Interior background walls (full sky occlusion)
  for (let x = leftX + 1; x <= rightX - 1; x++) {
    for (let y = floor2CeilingY + 1; y < groundY; y++) {
      const isBath = y > floor2FloorY && x >= bathStartX;
      setWall(x, y, isBath ? pal.wallBath : pal.wallMain);
    }
  }

  // 3. Outer pillars, side walls, panoramic glass windows & doors on both ends
  for (let y = floor2CeilingY; y < groundY; y++) {
    const isFirstFloorDoor = y === groundY - 1 || y === groundY - 2;
    const isSecondFloorWindow = y === floor2FloorY - 2;
    if (isFirstFloorDoor) {
      setTile(leftX, y, y === groundY - 1 ? BlockId.DOOR_CLOSED : BlockId.AIR);
      setWall(leftX, y, pal.wallMain);
      setTile(rightX, y, y === groundY - 1 ? BlockId.DOOR_CLOSED : BlockId.AIR);
      setWall(rightX, y, pal.wallBath);
    } else if (isSecondFloorWindow) {
      setTile(leftX, y, BlockId.GLASS);
      setTile(rightX, y, BlockId.GLASS);
    } else {
      setTile(leftX, y, pal.frame);
      setTile(rightX, y, pal.frame);
    }
  }

  // 4. Floor 2 slab + ceiling beams + pitched or modern roof + chimney
  for (let x = leftX + 1; x <= rightX - 1; x++) {
    setTile(x, floor2FloorY, pal.floor);
    setTile(x, floor2CeilingY, pal.floor);
  }

  if (input.preset === 'modern_skyhouse' || input.preset === 'beach_bungalow') {
    // Sleek overhanging modern roof + rooftop garden terrace
    for (let x = leftX - 1; x <= rightX + 1; x++) {
      setTile(x, floor2CeilingY - 1, pal.roofTrim);
    }
    for (let x = leftX + 1; x <= rightX - 1; x += 4) {
      setTile(x, floor2CeilingY - 2, pal.flowerBlock);
    }
    setTile(leftX + 3, floor2CeilingY - 2, BlockId.SEA_LANTERN);
    setTile(rightX - 3, floor2CeilingY - 2, BlockId.SEA_LANTERN);
  } else if (input.preset === 'desert_palace') {
    // Royal crenelated palace battlements + golden central dome spire
    for (let x = leftX - 1; x <= rightX + 1; x++) {
      setTile(x, floor2CeilingY - 1, pal.roof);
      if ((x - leftX) % 2 === 0) setTile(x, floor2CeilingY - 2, pal.roofTrim);
    }
    const midX = Math.floor((leftX + rightX) / 2);
    for (let x = midX - 2; x <= midX + 2; x++) setTile(x, floor2CeilingY - 2, pal.roof);
    setTile(midX, floor2CeilingY - 3, BlockId.GOLD_BLOCK);
  } else if (input.preset === 'amethyst_observatory' || input.preset === 'witch_sanctuary') {
    // Mystical crystal dome / pointed wizard spire
    const midX = Math.floor((leftX + rightX) / 2);
    for (let step = 0; step <= 3; step++) {
      const rxL = leftX + step * 2;
      const rxR = rightX - step * 2;
      for (let x = rxL; x <= rxR; x++) {
        setTile(x, floor2CeilingY - 1 - step, x === rxL || x === rxR ? pal.roofTrim : pal.roof);
      }
    }
    setTile(midX, floor2CeilingY - 4, pal.lanternBlock);
  } else if (input.preset === 'bamboo_pagoda') {
    // Sweeping tiered pagoda eaves with upturned golden tips
    for (let x = leftX - 2; x <= rightX + 2; x++) {
      setTile(x, floor2CeilingY - 1, pal.roof);
    }
    setTile(leftX - 2, floor2CeilingY - 2, pal.roofTrim);
    setTile(rightX + 2, floor2CeilingY - 2, pal.roofTrim);
    for (let x = leftX + 2; x <= rightX - 2; x++) {
      setTile(x, floor2CeilingY - 2, pal.roof);
    }
    for (let x = leftX + 4; x <= rightX - 4; x++) {
      setTile(x, floor2CeilingY - 3, x === leftX + 4 || x === rightX - 4 ? pal.roofTrim : pal.roof);
    }
  } else {
    // Gabled / stepped roof with overhang & smoking brick chimney
    const span = rightX - leftX + 2;
    const maxSteps = Math.min(3, Math.floor(span / 5));
    for (let step = 0; step <= maxSteps; step++) {
      const rxL = leftX - 1 + step * 2;
      const rxR = rightX + 1 - step * 2;
      const ry = floor2CeilingY - step;
      if (step === 0) {
        setTile(leftX - 1, ry, pal.roofTrim);
        setTile(rightX + 1, ry, pal.roofTrim);
      } else {
        for (let x = rxL; x <= rxR; x++) {
          const isEdge = x === rxL || x === rxR;
          setTile(x, ry, isEdge ? pal.roofTrim : pal.roof);
        }
      }
    }
    // Brick chimney rising gracefully on left-center slope
    const chimX = leftX + 4;
    setTile(chimX, floor2CeilingY - 2, BlockId.CHIMNEY);
    setTile(chimX, floor2CeilingY - 3, BlockId.CHIMNEY);
  }

  // Front garden lanterns, stone entry steps & flower beds beside entrances
  if (inB(leftX - 1, groundY - 1)) {
    setTile(leftX - 1, groundY - 1, pal.flowerBlock);
  }
  if (inB(leftX - 2, groundY - 1)) {
    setTile(leftX - 2, groundY - 1, pal.foundation);
    setTile(leftX - 2, groundY - 2, pal.lanternBlock);
    input.furnitureStates[`${leftX - 2},${groundY - 2}`] = 1;
  }
  if (inB(rightX + 1, groundY - 1)) {
    setTile(rightX + 1, groundY - 1, pal.flowerBlock);
  }
  if (inB(rightX + 2, groundY - 1)) {
    setTile(rightX + 2, groundY - 1, pal.foundation);
    setTile(rightX + 2, groundY - 2, pal.lanternBlock);
    input.furnitureStates[`${rightX + 2},${groundY - 2}`] = 1;
  }

  // 5. Partition between 1F Living/Kitchen and Bathroom (no glass blocks placed inside rooms!)
  const bathDividerX = bathStartX - 1;
  setTile(bathDividerX, groundY - 3, pal.frame);
  setTile(bathDividerX, groundY - 2, BlockId.AIR);
  setTile(bathDividerX, groundY - 1, BlockId.DOOR_CLOSED);

  // 6. Ladder connecting 1F and 2F cleanly
  const ladderX = leftX + 1;
  setTile(ladderX, floor2FloorY, BlockId.LADDER);
  setTile(ladderX, groundY - 1, BlockId.LADDER);
  setTile(ladderX, groundY - 2, BlockId.LADDER);
  setTile(ladderX, groundY - 3, BlockId.LADDER);

  // 7. Full Luxury Interior Furnishings!
  // --- Ground Floor (left -> right): Living Room + Kitchen + Full Bathroom ---
  const livingStart = leftX + 2;
  setTile(livingStart, groundY - 1, BlockId.FIREPLACE);
  input.furnitureStates[`${livingStart},${groundY - 1}`] = 1; // cozy warm fire lit!
  setTile(livingStart + 1, groundY - 1, BlockId.SOFA);
  input.furnitureStates[`${livingStart + 1},${groundY - 1}`] = input.preset === 'cherry_villa' ? 2 : 0;
  setTile(livingStart + 2, groundY - 1, BlockId.TABLE);
  setTile(livingStart + 2, groundY - 2, BlockId.FLOWER_POT);
  setTile(livingStart + 3, groundY - 1, BlockId.TELEVISION);
  input.furnitureStates[`${livingStart + 3},${groundY - 1}`] = 1; // TV turned on!
  setTile(livingStart + 4, groundY - 1, BlockId.FLOOR_LAMP);
  input.furnitureStates[`${livingStart + 4},${groundY - 1}`] = 1;
  setTile(livingStart + 3, groundY - 3, BlockId.WALL_CLOCK);
  setTile(livingStart + 5, groundY - 1, BlockId.JUKEBOX);

  // Kitchen & Craft Corner
  const kitStart = livingStart + 6;
  setTile(kitStart, groundY - 1, BlockId.CRAFTING_TABLE);
  setTile(kitStart + 1, groundY - 1, BlockId.FURNACE);
  const furnKey = `${kitStart + 1},${groundY - 1}`;
  furnaceKeys.push(furnKey);
  input.furnaces[furnKey] = {
    key: furnKey,
    input: null,
    fuel: { id: 'coal', count: 8 },
    output: null,
    burnTime: 0,
    maxBurnTime: 0,
    cookProgress: 0,
    cookTime: 4,
  };
  setTile(kitStart + 2, groundY - 1, BlockId.STOVE);
  input.furnitureStates[`${kitStart + 2},${groundY - 1}`] = 1;
  setTile(kitStart + 3, groundY - 1, BlockId.FRIDGE);
  // Wall lantern lighting above kitchen
  setTile(kitStart + 1, groundY - 3, pal.lanternBlock);
  input.furnitureStates[`${kitStart + 1},${groundY - 3}`] = 1;

  // Full Luxury Bathroom (right side 1F)
  setTile(bathStartX, groundY - 1, BlockId.TOILET);
  setTile(bathStartX + 1, groundY - 1, BlockId.SINK);
  setTile(bathStartX + 1, groundY - 2, BlockId.BATH_MIRROR);
  input.furnitureStates[`${bathStartX + 1},${groundY - 2}`] = 1;
  setTile(bathStartX + 2, groundY - 1, BlockId.BATHTUB);
  input.furnitureStates[`${bathStartX + 2},${groundY - 1}`] = 1; // warm bubble bath!
  setTile(bathStartX + 2, groundY - 3, BlockId.SHOWER);
  setTile(bathStartX + 3, groundY - 1, BlockId.LAUNDRY_BASKET);
  setTile(bathStartX + 3, groundY - 2, BlockId.TOWEL_RACK);

  // --- Second Floor: Master Bedroom + Library + Treasure Vault ---
  setTile(leftX + 3, floor2FloorY - 1, BlockId.BED);
  setTile(leftX + 4, floor2FloorY - 1, BlockId.FLOOR_LAMP);
  input.furnitureStates[`${leftX + 4},${floor2FloorY - 1}`] = 1;
  setTile(leftX + 5, floor2FloorY - 1, BlockId.BOOKSHELF);
  setTile(leftX + 6, floor2FloorY - 1, BlockId.BOOKSHELF);
  setTile(leftX + 6, floor2FloorY - 3, BlockId.PAINTING);
  setTile(leftX + 8, floor2FloorY - 1, BlockId.CHAIR);
  setTile(leftX + 9, floor2FloorY - 1, BlockId.TABLE);
  setTile(leftX + 9, floor2FloorY - 2, BlockId.WATER_CUP);
  setTile(leftX + 10, floor2FloorY - 1, BlockId.TABLE);
  setTile(leftX + 10, floor2FloorY - 2, BlockId.ELECTRIC_KETTLE);
  const spareBedX = Math.min(rightX - 3, leftX + 11);
  setTile(spareBedX, floor2FloorY - 1, BlockId.BED);
  setTile(leftX + 12, floor2FloorY - 1, BlockId.BARREL);
  setTile(rightX - 2, floor2FloorY - 1, BlockId.CHEST);
  setTile(leftX + 8, floor2FloorY - 3, pal.lanternBlock);
  input.furnitureStates[`${leftX + 8},${floor2FloorY - 3}`] = 1;
  setTile(rightX - 2, floor2FloorY - 3, pal.lanternBlock);
  input.furnitureStates[`${rightX - 2},${floor2FloorY - 3}`] = 1;

  // Stock starter housewarming chest on 2nd floor
  const chestKey = `${rightX - 2},${floor2FloorY - 1}`;
  chestKeys.push(chestKey);
  const chestItems: ChestState['items'] = Array(27).fill(null);
  const houseGifts = [
    { id: 'headphones', count: 1 },
    { id: 'phone', count: 1 },
    { id: 'bread', count: 6 },
    { id: 'cooked_fish', count: 4 },
    { id: 'apple', count: 6 },
    { id: 'torch', count: 16 },
    { id: 'iron_ingot', count: 6 },
    { id: 'emerald', count: 3 },
    { id: 'water_cup', count: 2 },
  ];
  houseGifts.forEach((g, idx) => {
    chestItems[idx] = { ...g };
  });
  input.chests[chestKey] = { key: chestKey, items: chestItems };

  return {
    preset: input.preset,
    leftX,
    rightX,
    groundY,
    roofTopY: floor2CeilingY - 3,
    changedTiles: Array.from(changedMap.values()),
    chestKeys,
    furnaceKeys,
    doorwayX: leftX - 1,
    doorwayY: groundY,
  };
}

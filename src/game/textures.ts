import { BlockId, WallId } from './types';

function hash(x: number, y: number, s = 1): number {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function makeCanvas(size = 16): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function fillNoise(
  ctx: CanvasRenderingContext2D,
  palette: string[],
  seed: number,
  x0 = 0,
  y0 = 0,
  w = 16,
  h = 16
) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const idx = Math.floor(hash(x, y, seed) * palette.length);
      ctx.fillStyle = palette[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawOreSpecks(
  ctx: CanvasRenderingContext2D,
  primary: string,
  highlight: string,
  shadow: string,
  seed: number,
  crystalline = false
) {
  fillNoise(ctx, ['#7f8082', '#747578', '#898a8d', '#6b6c70', '#838488'], seed, 0, 0, 32, 32);
  // Subtle stratified stone rock seams in 32x32
  for (let i = 0; i < 6; i++) {
    const sx = Math.floor(hash(i, 4, seed) * 20);
    const sy = Math.floor(hash(i, 7, seed) * 28);
    ctx.fillStyle = 'rgba(20, 22, 26, 0.16)';
    ctx.fillRect(sx, sy, 8, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(sx, sy - 1, 6, 1);
  }
  const spots: [number, number, number][] = [
    [5, 5, 5],
    [18, 6, 6],
    [11, 14, 5],
    [22, 19, 5],
    [5, 22, 6],
    [17, 25, 4],
  ];
  for (let i = 0; i < spots.length; i++) {
    const [bx, by, sz] = spots[i];
    const ox = bx + (hash(i, 1, seed) > 0.5 ? 1 : -1);
    const oy = by + (hash(i, 2, seed) > 0.5 ? 1 : -1);
    // Deep recessed socket shadow
    ctx.fillStyle = 'rgba(18, 20, 24, 0.48)';
    ctx.fillRect(ox - 1, oy - 1, sz + 2, sz + 1);
    ctx.fillStyle = shadow;
    ctx.fillRect(ox, oy, sz, sz - 1);
    // Faceted crystal body
    ctx.fillStyle = primary;
    ctx.fillRect(ox, oy, sz - 1, sz - 2);
    if (crystalline) {
      ctx.fillRect(ox + 1, oy - 1, sz - 2, sz);
    } else {
      ctx.fillRect(ox + 1, oy + 1, sz - 1, sz - 2);
    }
    // Crisp specular crystal glint
    ctx.fillStyle = highlight;
    ctx.fillRect(ox + 1, oy, Math.max(2, Math.floor(sz * 0.45)), 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 1, oy, 1, 1);
  }
}

export interface AtlasRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class TextureAtlas {
  blocks = new Map<BlockId, HTMLCanvasElement>();
  walls = new Map<WallId, HTMLCanvasElement>();
  items = new Map<string, HTMLCanvasElement>();
  private blockAtlasRects = new Map<BlockId, AtlasRect>();
  private wallAtlasRects = new Map<WallId, AtlasRect>();
  private atlasImg: HTMLImageElement | null = null;
  private atlasReady = false;
  private initialized = false;

  init() {
    if (this.initialized || typeof document === 'undefined') return;
    this.initialized = true;
    this.buildBlocks();
    this.buildWalls();
    this.buildItems();
    this.buildSpriteAtlasImage();
  }

  /** Rebuilds textures & PNG sprite atlas if Android Chrome evicted offscreen canvas backing stores. */
  rebuild() {
    if (typeof document === 'undefined') return;
    this.blocks.clear();
    this.walls.clear();
    this.items.clear();
    this.blockAtlasRects.clear();
    this.wallAtlasRects.clear();
    this.atlasImg = null;
    this.atlasReady = false;
    this.initialized = true;
    this.buildBlocks();
    this.buildWalls();
    this.buildItems();
    this.buildSpriteAtlasImage();
  }

  private buildSpriteAtlasImage() {
    if (typeof document === 'undefined') return;
    try {
      const cell = 32;
      const entries: Array<{ kind: 'b'; id: BlockId; canvas: HTMLCanvasElement } | { kind: 'w'; id: WallId; canvas: HTMLCanvasElement }> = [];
      for (const [id, canvas] of this.blocks.entries()) {
        entries.push({ kind: 'b', id, canvas });
      }
      for (const [id, canvas] of this.walls.entries()) {
        entries.push({ kind: 'w', id, canvas });
      }
      if (entries.length === 0) return;
      const cols = 16;
      const rows = Math.ceil(entries.length / cols);
      const sheet = document.createElement('canvas');
      sheet.width = cols * cell;
      sheet.height = rows * cell;
      const sctx = sheet.getContext('2d');
      if (!sctx) return;
      sctx.imageSmoothingEnabled = false;
      for (let i = 0; i < entries.length; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const rx = col * cell;
        const ry = row * cell;
        const ent = entries[i];
        sctx.drawImage(ent.canvas, rx, ry, cell, cell);
        if (ent.kind === 'b') {
          this.blockAtlasRects.set(ent.id, { x: rx, y: ry, w: cell, h: cell });
        } else {
          this.wallAtlasRects.set(ent.id, { x: rx, y: ry, w: cell, h: cell });
        }
      }
      const dataUrl = sheet.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        this.atlasReady = img.naturalWidth > 0;
      };
      img.src = dataUrl;
      if (img.complete && img.naturalWidth > 0) {
        this.atlasReady = true;
      }
      this.atlasImg = img;
    } catch {
      this.atlasImg = null;
      this.atlasReady = false;
    }
  }

  private buildBlocks() {
    const set = (id: BlockId, draw: (ctx: CanvasRenderingContext2D) => void) => {
      const [c, ctx] = makeCanvas(16);
      draw(ctx);
      this.blocks.set(id, c);
    };

    const setHD = (id: BlockId, draw: (ctx: CanvasRenderingContext2D) => void) => {
      const [c, ctx] = makeCanvas(32);
      draw(ctx);
      this.blocks.set(id, c);
    };

    // Dirt (32x32 HD layered soil, roots, micro-pebbles & depth shading)
    setHD(BlockId.DIRT, (ctx) => {
      fillNoise(ctx, ['#7c5436', '#6f4a2f', '#885f3f', '#64422a', '#916745'], 2, 0, 0, 32, 32);
      // Warm clay pockets & shaded clods
      const clods: [number, number, number, number, string][] = [
        [2, 4, 6, 4, '#5a3a23'], [14, 9, 7, 3, '#9c714e'], [22, 16, 6, 5, '#54351f'],
        [6, 20, 8, 4, '#966b47'], [17, 25, 6, 4, '#5c3c24'], [3, 27, 5, 3, '#70492e'],
      ];
      for (const [cx, cy, cw, ch, col] of clods) {
        ctx.fillStyle = col;
        ctx.fillRect(cx, cy, cw, ch);
        ctx.fillStyle = 'rgba(255,220,180,0.09)';
        ctx.fillRect(cx, cy, cw - 1, 1);
      }
      // Tiny quartz/stone pebbles embedded in soil
      const pebbles: [number, number][] = [[10, 6], [24, 8], [8, 15], [19, 20], [12, 27], [27, 26]];
      for (const [px, py] of pebbles) {
        ctx.fillStyle = '#5a5049';
        ctx.fillRect(px, py + 1, 3, 2);
        ctx.fillStyle = '#9c9085';
        ctx.fillRect(px, py, 2, 1);
      }
      // Subtle top/bottom ambient occlusion
      ctx.fillStyle = 'rgba(28,16,8,0.14)';
      ctx.fillRect(0, 30, 32, 2);
    });

    // Grass block (32x32 HD soil + overhanging lush multi-tone turf with root shadow)
    setHD(BlockId.GRASS, (ctx) => {
      fillNoise(ctx, ['#7c5436', '#6f4a2f', '#885f3f', '#64422a', '#916745'], 3, 0, 0, 32, 32);
      const pebbles: [number, number][] = [[5, 16], [18, 22], [25, 15], [11, 26]];
      for (const [px, py] of pebbles) {
        ctx.fillStyle = '#5a4e46';
        ctx.fillRect(px, py + 1, 3, 2);
        ctx.fillStyle = '#9b8f84';
        ctx.fillRect(px, py, 2, 1);
      }
      // Deep drop shadow directly beneath grass turf overhang
      for (let x = 0; x < 32; x++) {
        const len = 6 + Math.floor(hash(x >> 1, 9, 5) * 6);
        ctx.fillStyle = 'rgba(30, 20, 10, 0.36)';
        ctx.fillRect(x, len, 1, 2);
        // Layered grass blades
        ctx.fillStyle = hash(x, 1, 7) > 0.5 ? '#3e7a24' : '#4b8f2c';
        ctx.fillRect(x, 0, 1, len);
        ctx.fillStyle = hash(x, 2, 8) > 0.45 ? '#5da838' : '#6cbd42';
        ctx.fillRect(x, 0, 1, Math.max(3, len - 3));
        // Sunlit top rim
        ctx.fillStyle = x % 3 === 0 ? '#9be063' : '#80cf4a';
        ctx.fillRect(x, 0, 1, 2);
      }
      // Tiny subtle meadow clover highlights
      ctx.fillStyle = '#b4f07a';
      ctx.fillRect(4, 1, 2, 1);
      ctx.fillRect(19, 2, 2, 1);
      ctx.fillRect(26, 1, 2, 1);
    });

    // Snow grass (32x32 HD frosty turf with powdery drift overhang & icy blue underside)
    setHD(BlockId.SNOW_GRASS, (ctx) => {
      fillNoise(ctx, ['#735036', '#67462e', '#7f593c', '#5c3f29'], 31, 0, 0, 32, 32);
      for (let x = 0; x < 32; x++) {
        const len = 7 + Math.floor(hash(x >> 1, 3, 32) * 5);
        ctx.fillStyle = 'rgba(28, 36, 48, 0.28)';
        ctx.fillRect(x, len, 1, 2);
        ctx.fillStyle = '#b7cfde';
        ctx.fillRect(x, len - 2, 1, 2);
        ctx.fillStyle = hash(x, 4, 33) > 0.45 ? '#e4eff5' : '#d5e4ee';
        ctx.fillRect(x, 0, 1, Math.max(3, len - 2));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, 0, 1, 3);
      }
      // Sparkly frost specks
      ctx.fillStyle = '#e8f7ff';
      ctx.fillRect(6, 4, 2, 1);
      ctx.fillRect(21, 5, 2, 1);
    });

    // Stone (32x32 HD stratified rock with organic fissures, highlights & grain)
    setHD(BlockId.STONE, (ctx) => {
      fillNoise(ctx, ['#7d8084', '#727579', '#888b90', '#696c70', '#818489'], 6, 0, 0, 32, 32);
      const strata: [number, number, number, number][] = [
        [2, 5, 11, 2], [16, 8, 12, 2], [0, 14, 15, 2], [19, 18, 11, 2], [4, 23, 14, 2], [14, 28, 15, 2],
      ];
      for (const [sx, sy, sw, sh] of strata) {
        ctx.fillStyle = 'rgba(42, 44, 50, 0.34)';
        ctx.fillRect(sx, sy + 1, sw, sh);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(sx, sy, sw - 2, 1);
      }
      // Micro rock cracks
      ctx.fillStyle = '#53565c';
      ctx.fillRect(10, 6, 1, 6);
      ctx.fillRect(11, 11, 3, 1);
      ctx.fillRect(22, 19, 1, 5);
      ctx.fillRect(23, 23, 3, 1);
      // Soft top/edge mineral speckles
      ctx.fillStyle = '#a6a9b0';
      ctx.fillRect(5, 3, 2, 1);
      ctx.fillRect(25, 11, 2, 1);
      ctx.fillRect(14, 21, 2, 1);
    });

    // Cobblestone (32x32 HD beveled masonry blocks)
    setHD(BlockId.COBBLESTONE, (ctx) => {
      ctx.fillStyle = '#47484c';
      ctx.fillRect(0, 0, 32, 32);
      const stones: [number, number, number, number][] = [
        [1, 1, 13, 8], [16, 1, 15, 10],
        [0, 11, 10, 9], [12, 13, 10, 9], [24, 13, 8, 9],
        [1, 22, 15, 9], [18, 24, 13, 7],
      ];
      stones.forEach(([x, y, w, h], i) => {
        ctx.fillStyle = i % 3 === 0 ? '#8c8d92' : i % 2 === 0 ? '#7d7e83' : '#6f7075';
        ctx.fillRect(x, y, w, h);
        // Inner stone grain
        fillNoise(
          ctx,
          ['rgba(255,255,255,0.06)', 'rgba(0,0,0,0.07)', 'rgba(255,255,255,0.02)'],
          80 + i,
          x,
          y,
          w,
          h
        );
        ctx.fillStyle = '#a5a6ac';
        ctx.fillRect(x, y, w - 1, 2);
        ctx.fillRect(x, y, 1, h - 1);
        ctx.fillStyle = '#57585d';
        ctx.fillRect(x, y + h - 2, w, 2);
      });
    });

    // Bedrock
    set(BlockId.BEDROCK, (ctx) => {
      fillNoise(ctx, ['#262626', '#3d3d3d', '#171717', '#4f4f4f', '#2f2f2f'], 9);
    });

    // Sand & Sandstone (32x32 HD wind-rippled desert grain & carved strata)
    setHD(BlockId.SAND, (ctx) => {
      fillNoise(ctx, ['#e2d3a0', '#d8c78f', '#eadcb0', '#cdb980', '#efe4bc'], 10, 0, 0, 32, 32);
      for (let ry = 4; ry < 32; ry += 8) {
        ctx.fillStyle = 'rgba(182, 152, 92, 0.28)';
        ctx.fillRect(0, ry + 1, 32, 2);
        ctx.fillStyle = 'rgba(255, 250, 224, 0.32)';
        ctx.fillRect(0, ry, 32, 1);
      }
      // Sunlit silica glints
      ctx.fillStyle = '#fff9de';
      ctx.fillRect(6, 3, 1, 1);
      ctx.fillRect(21, 11, 1, 1);
      ctx.fillRect(13, 22, 1, 1);
      ctx.fillRect(27, 27, 1, 1);
    });
    setHD(BlockId.SANDSTONE, (ctx) => {
      fillNoise(ctx, ['#d8c78d', '#cbb87b', '#e2d29e', '#c2ad70'], 11, 0, 0, 32, 32);
      for (const y of [8, 17, 25]) {
        ctx.fillStyle = '#a89056';
        ctx.fillRect(0, y, 32, 2);
        ctx.fillStyle = '#efe1b1';
        ctx.fillRect(0, y + 2, 32, 1);
      }
      ctx.fillStyle = 'rgba(255, 248, 220, 0.22)';
      ctx.fillRect(0, 0, 32, 2);
    });

    // Gravel (32x32 HD rounded layered pebbles)
    setHD(BlockId.GRAVEL, (ctx) => {
      fillNoise(ctx, ['#726e6a', '#66625e', '#7e7a76'], 44, 0, 0, 32, 32);
      const rocks: [number, number, number, number, string][] = [
        [2, 2, 6, 5, '#99948f'], [10, 1, 7, 6, '#5c5854'], [20, 3, 9, 5, '#8c8782'],
        [1, 10, 8, 6, '#696561'], [12, 11, 7, 5, '#a8a29c'], [22, 11, 8, 7, '#75716c'],
        [3, 19, 9, 6, '#87827d'], [14, 19, 6, 7, '#575350'], [23, 21, 7, 6, '#9c9690'],
        [2, 26, 7, 5, '#5e5a56'], [12, 27, 8, 4, '#8f8a84'],
      ];
      for (const [rx, ry, rw, rh, col] of rocks) {
        ctx.fillStyle = '#3f3c39';
        ctx.fillRect(rx, ry + rh - 1, rw, 1);
        ctx.fillStyle = col;
        ctx.fillRect(rx, ry, rw, rh - 1);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(rx + 1, ry, Math.max(2, rw - 3), 1);
      }
    });

    // Water
    set(BlockId.WATER, (ctx) => {
      ctx.fillStyle = 'rgba(46, 126, 214, 0.78)';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = 'rgba(105, 180, 245, 0.65)';
      ctx.fillRect(0, 2, 7, 2);
      ctx.fillRect(9, 7, 6, 2);
      ctx.fillRect(2, 12, 8, 2);
    });

    // Lava
    set(BlockId.LAVA, (ctx) => {
      fillNoise(ctx, ['#e85b17', '#f5841f', '#cc3f0c', '#ffbb29'], 99);
      ctx.fillStyle = '#ffe169';
      ctx.fillRect(2, 3, 4, 2);
      ctx.fillRect(10, 9, 4, 2);
    });

    // Oak Log (32x32 HD richly furrowed oak bark with natural moss & depth)
    setHD(BlockId.OAK_LOG, (ctx) => {
      fillNoise(ctx, ['#6b4d2e', '#5d4226', '#775634', '#4f371e', '#624628'], 12, 0, 0, 32, 32);
      for (let x = 2; x < 32; x += 6) {
        ctx.fillStyle = '#3b2714';
        ctx.fillRect(x, 0, 2, 32);
        ctx.fillStyle = '#87633e';
        ctx.fillRect(x + 2, 0, 2, 32);
        ctx.fillStyle = '#997349';
        ctx.fillRect(x + 2, 0, 1, 32);
      }
      // Subtle bark cross-knots & ambient edge darkening
      ctx.fillStyle = '#362211';
      ctx.fillRect(8, 7, 6, 2);
      ctx.fillRect(20, 19, 6, 2);
      ctx.fillRect(0, 0, 2, 32);
      ctx.fillRect(30, 0, 2, 32);
      ctx.fillStyle = 'rgba(72, 118, 42, 0.35)';
      ctx.fillRect(10, 25, 4, 3);
    });

    // Oak Leaves (32x32 HD dappled sunlit leaf clusters with realistic gaps)
    setHD(BlockId.OAK_LEAVES, (ctx) => {
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash(x, y, 13);
          if (r < 0.12) continue;
          ctx.fillStyle =
            r < 0.32 ? '#235418' :
            r < 0.56 ? '#337022' :
            r < 0.80 ? '#46912e' :
            '#60b340';
          ctx.fillRect(x, y, 2, 2);
          if (r > 0.84) {
            ctx.fillStyle = '#88d65e';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    });

    // Birch Log (32x32 HD creamy white bark with crisp dark horizontal lenticels)
    setHD(BlockId.BIRCH_LOG, (ctx) => {
      fillNoise(ctx, ['#ebe6da', '#e0dbd0', '#f5f1e6', '#d6d0c4'], 56, 0, 0, 32, 32);
      const knots: [number, number, number, number][] = [
        [3, 5, 9, 2], [18, 8, 11, 2], [6, 15, 7, 2],
        [20, 19, 8, 3], [2, 24, 10, 2], [14, 28, 9, 2],
      ];
      for (const [kx, ky, kw, kh] of knots) {
        ctx.fillStyle = '#36332e';
        ctx.fillRect(kx, ky, kw, kh);
        ctx.fillStyle = '#635e54';
        ctx.fillRect(kx + 1, ky, Math.max(2, kw - 3), 1);
      }
      ctx.fillStyle = 'rgba(130, 124, 112, 0.25)';
      ctx.fillRect(0, 0, 2, 32);
      ctx.fillRect(30, 0, 2, 32);
    });

    // Birch Leaves (32x32 HD vibrant sunlit lime-emerald foliage)
    setHD(BlockId.BIRCH_LEAVES, (ctx) => {
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash(x, y, 57);
          if (r < 0.1) continue;
          ctx.fillStyle = r < 0.36 ? '#49852b' : r < 0.7 ? '#63ab38' : '#80c44b';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    });

    // Spruce Log (32x32 HD deep rich pine bark with vertical ridges)
    setHD(BlockId.SPRUCE_LOG, (ctx) => {
      fillNoise(ctx, ['#47301c', '#3d2817', '#523822', '#332012'], 58, 0, 0, 32, 32);
      for (let x = 2; x < 32; x += 6) {
        ctx.fillStyle = '#26170c';
        ctx.fillRect(x, 0, 2, 32);
        ctx.fillStyle = '#5e4229';
        ctx.fillRect(x + 2, 0, 1, 32);
      }
      ctx.fillStyle = '#2e1d10';
      ctx.fillRect(0, 10, 12, 2);
      ctx.fillRect(16, 22, 14, 2);
    });

    // Spruce Leaves (32x32 HD cool evergreen pine needles)
    setHD(BlockId.SPRUCE_LEAVES, (ctx) => {
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash(x, y, 59);
          if (r < 0.08) continue;
          ctx.fillStyle = r < 0.38 ? '#1b4728' : r < 0.72 ? '#275c36' : '#357344';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    });

    // Acacia Log (32x32 HD warm grey-brown outer bark with subtle orange inner cracks)
    setHD(BlockId.ACACIA_LOG, (ctx) => {
      fillNoise(ctx, ['#6b655c', '#5e5850', '#787168', '#524c44'], 60, 0, 0, 32, 32);
      for (let x = 3; x < 32; x += 7) {
        ctx.fillStyle = '#403b34';
        ctx.fillRect(x, 0, 2, 32);
        ctx.fillStyle = '#877f75';
        ctx.fillRect(x + 2, 0, 1, 32);
      }
      ctx.fillStyle = '#a85a2c';
      ctx.fillRect(10, 6, 2, 6);
      ctx.fillRect(22, 18, 2, 7);
    });

    // Acacia Leaves (32x32 HD warm golden-olive savanna canopy)
    setHD(BlockId.ACACIA_LEAVES, (ctx) => {
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash(x, y, 61);
          if (r < 0.12) continue;
          ctx.fillStyle = r < 0.38 ? '#557d24' : r < 0.72 ? '#6e992f' : '#85b33d';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    });

    // Oak Planks (32x32 HD beveled timber boards & subtle wood grain)
    setHD(BlockId.OAK_PLANKS, (ctx) => {
      fillNoise(ctx, ['#b98c52', '#af834a', '#c3975d', '#a67a42'], 14, 0, 0, 32, 32);
      for (const y of [0, 8, 16, 24]) {
        ctx.fillStyle = '#73512a';
        ctx.fillRect(0, y, 32, 2);
        ctx.fillStyle = '#d4a76a';
        ctx.fillRect(0, y + 2, 32, 1);
        ctx.fillStyle = 'rgba(255,236,198,0.12)';
        ctx.fillRect(0, y + 4, 32, 1);
      }
      ctx.fillStyle = '#73512a';
      ctx.fillRect(14, 0, 2, 8);
      ctx.fillRect(26, 8, 2, 8);
      ctx.fillRect(8, 16, 2, 8);
      ctx.fillRect(22, 24, 2, 8);
    });

    // Crafting Table (32x32 HD grid top + tool rack)
    setHD(BlockId.CRAFTING_TABLE, (ctx) => {
      fillNoise(ctx, ['#a67441', '#996838', '#b5824d'], 15, 0, 0, 32, 32);
      // Top checkered table edge
      ctx.fillStyle = '#cb965b';
      ctx.fillRect(0, 0, 32, 8);
      ctx.fillStyle = '#5c3c1e';
      ctx.fillRect(0, 8, 32, 2);
      ctx.fillRect(10, 0, 2, 8);
      ctx.fillRect(20, 0, 2, 8);
      ctx.fillRect(0, 4, 32, 1);
      // Hammer & saw silhouettes on side
      ctx.fillStyle = '#4e555e';
      ctx.fillRect(6, 13, 6, 4);
      ctx.fillStyle = '#d8dee6';
      ctx.fillRect(6, 13, 6, 1);
      ctx.fillStyle = '#3b2614';
      ctx.fillRect(8, 17, 2, 10);
      ctx.fillStyle = '#727b87';
      ctx.fillRect(20, 12, 4, 12);
      ctx.fillStyle = '#825529';
      ctx.fillRect(18, 22, 8, 4);
      // Outer trim frame
      ctx.strokeStyle = '#54371b';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 30, 30);
    });

    // Furnace (32x32 HD stone oven with glowing embers)
    setHD(BlockId.FURNACE, (ctx) => {
      fillNoise(ctx, ['#7f8084', '#717276', '#8a8b90'], 16, 0, 0, 32, 32);
      ctx.fillStyle = '#4f5054';
      ctx.fillRect(0, 0, 32, 2);
      ctx.fillRect(0, 30, 32, 2);
      ctx.fillRect(0, 0, 2, 32);
      ctx.fillRect(30, 0, 2, 32);
      ctx.fillStyle = '#5d5e63';
      ctx.fillRect(2, 14, 28, 2);
      // Upper grill opening
      ctx.fillStyle = '#1e2024';
      ctx.fillRect(7, 6, 18, 6);
      ctx.fillStyle = '#383a40';
      ctx.fillRect(7, 6, 18, 1);
      // Glowing hearth firebox
      ctx.fillStyle = '#1b1817';
      ctx.fillRect(7, 18, 18, 10);
      ctx.fillStyle = '#e86f1c';
      ctx.fillRect(9, 23, 14, 4);
      ctx.fillStyle = '#ffd24d';
      ctx.fillRect(11, 24, 10, 2);
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(14, 24, 4, 1);
    });

    // Chest (32x32 HD iron-banded treasure chest)
    setHD(BlockId.CHEST, (ctx) => {
      fillNoise(ctx, ['#a6712e', '#996525', '#b57e38'], 17, 2, 4, 28, 26);
      ctx.fillStyle = '#3b250c';
      ctx.fillRect(2, 4, 28, 2);
      ctx.fillRect(2, 13, 28, 2);
      ctx.fillRect(2, 29, 28, 2);
      ctx.fillRect(2, 4, 2, 27);
      ctx.fillRect(28, 4, 2, 27);
      // Highlight bevel on lid
      ctx.fillStyle = '#cf964a';
      ctx.fillRect(4, 6, 24, 2);
      // Latch plate & keyhole
      ctx.fillStyle = '#eef2f5';
      ctx.fillRect(14, 11, 4, 8);
      ctx.fillStyle = '#d4a635';
      ctx.fillRect(14, 11, 4, 6);
      ctx.fillStyle = '#261b0c';
      ctx.fillRect(15, 14, 2, 2);
    });

    // Torch (32x32 HD carved wooden sconce & multi-tone flame)
    setHD(BlockId.TORCH, (ctx) => {
      ctx.fillStyle = '#6b4723';
      ctx.fillRect(14, 12, 4, 20);
      ctx.fillStyle = '#875c31';
      ctx.fillRect(14, 12, 2, 20);
      ctx.fillStyle = '#472d14';
      ctx.fillRect(14, 24, 4, 8);
      // Outer orange flame
      ctx.fillStyle = '#e86814';
      ctx.fillRect(12, 6, 8, 6);
      // Mid golden flame
      ctx.fillStyle = '#ffcb30';
      ctx.fillRect(13, 4, 6, 7);
      // Bright white-hot core
      ctx.fillStyle = '#fff6c2';
      ctx.fillRect(14, 7, 4, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(15, 8, 2, 2);
    });

    // All 8 Ores (32x32 HD crystalline veins)
    setHD(BlockId.COAL_ORE, (ctx) => drawOreSpecks(ctx, '#222326', '#46484e', '#0d0d0f', 101, false));
    setHD(BlockId.COPPER_ORE, (ctx) => drawOreSpecks(ctx, '#d47440', '#f5ab76', '#3d7d69', 102, false));
    setHD(BlockId.IRON_ORE, (ctx) => drawOreSpecks(ctx, '#d6b392', '#f2dec9', '#785a42', 103, false));
    setHD(BlockId.GOLD_ORE, (ctx) => drawOreSpecks(ctx, '#f5c52b', '#fff18c', '#9c6e0e', 104, true));
    setHD(BlockId.REDSTONE_ORE, (ctx) => drawOreSpecks(ctx, '#df2222', '#ff6e5e', '#750a0a', 105, true));
    setHD(BlockId.LAPIS_ORE, (ctx) => drawOreSpecks(ctx, '#2554bd', '#72a2ff', '#10275e', 106, true));
    setHD(BlockId.EMERALD_ORE, (ctx) => drawOreSpecks(ctx, '#18bd5b', '#7affb0', '#0a632e', 107, true));
    setHD(BlockId.DIAMOND_ORE, (ctx) => drawOreSpecks(ctx, '#28dce6', '#a8fcff', '#0f7980', 108, true));

    // Obsidian (32x32 HD glossy volcanic glass facets & deep purple sheen)
    setHD(BlockId.OBSIDIAN, (ctx) => {
      fillNoise(ctx, ['#181226', '#100b1a', '#241a38', '#0d0914', '#33234d'], 109, 0, 0, 32, 32);
      // Crystalline diagonal sheen facets
      ctx.fillStyle = 'rgba(130, 92, 194, 0.25)';
      ctx.fillRect(4, 3, 7, 4);
      ctx.fillRect(19, 12, 8, 5);
      ctx.fillRect(6, 22, 9, 4);
      ctx.fillStyle = 'rgba(205, 175, 255, 0.35)';
      ctx.fillRect(5, 4, 3, 1);
      ctx.fillRect(21, 13, 4, 1);
      ctx.fillStyle = '#08050d';
      ctx.fillRect(0, 0, 32, 1);
      ctx.fillRect(0, 31, 32, 1);
    });

    // Glass (32x32 HD crisp framed window pane with diagonal sky reflections)
    setHD(BlockId.GLASS, (ctx) => {
      ctx.fillStyle = 'rgba(195, 236, 252, 0.24)';
      ctx.fillRect(0, 0, 32, 32);
      // Outer metallic/painted frame bevel
      ctx.fillStyle = '#b4e3f5';
      ctx.fillRect(0, 0, 32, 2);
      ctx.fillRect(0, 30, 32, 2);
      ctx.fillRect(0, 0, 2, 32);
      ctx.fillRect(30, 0, 2, 32);
      ctx.fillStyle = '#7bbad1';
      ctx.fillRect(2, 29, 28, 1);
      ctx.fillRect(29, 2, 1, 28);
      // Diagonal sunlit specular streaks
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(5 + i, 10 - i, 2, 2);
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(20 + i, 24 - i, 2, 1);
      }
    });

    // Door closed & open (32x32 HD oak door with crisp panes & brass knob)
    setHD(BlockId.DOOR_CLOSED, (ctx) => {
      ctx.fillStyle = '#523417';
      ctx.fillRect(0, 0, 32, 32);
      fillNoise(ctx, ['#946230', '#875728', '#a16d38'], 27, 2, 2, 28, 28);
      // Top window panes with sky sheen
      ctx.fillStyle = '#b9dceb';
      ctx.fillRect(6, 5, 8, 8);
      ctx.fillRect(18, 5, 8, 8);
      ctx.fillStyle = '#eaf7fc';
      ctx.fillRect(7, 6, 3, 3);
      ctx.fillRect(19, 6, 3, 3);
      // Lower recessed panels
      ctx.fillStyle = '#523417';
      ctx.fillRect(6, 18, 8, 10);
      ctx.fillRect(18, 18, 8, 10);
      ctx.fillStyle = '#734a22';
      ctx.fillRect(8, 20, 4, 6);
      ctx.fillRect(20, 20, 4, 6);
      // Brass doorknob
      ctx.fillStyle = '#f0cc4f';
      ctx.fillRect(24, 15, 4, 4);
      ctx.fillStyle = '#b38a1b';
      ctx.fillRect(24, 18, 4, 1);
    });
    setHD(BlockId.DOOR_OPEN, (ctx) => {
      ctx.fillStyle = '#875728';
      ctx.fillRect(0, 0, 6, 32);
      ctx.fillStyle = '#523417';
      ctx.fillRect(4, 0, 2, 32);
      ctx.fillStyle = '#f0cc4f';
      ctx.fillRect(4, 15, 2, 4);
    });

    // Bed (32x32 HD wooden frame, quilted red blanket & plump white pillow)
    setHD(BlockId.BED, (ctx) => {
      ctx.fillStyle = '#6e4720';
      ctx.fillRect(0, 24, 32, 4);
      ctx.fillRect(0, 28, 4, 4);
      ctx.fillRect(28, 28, 4, 4);
      ctx.fillStyle = '#8c5d2c';
      ctx.fillRect(2, 24, 28, 2);
      // Red blanket
      ctx.fillStyle = '#b02626';
      ctx.fillRect(9, 16, 23, 8);
      ctx.fillStyle = '#d63b3b';
      ctx.fillRect(9, 16, 23, 4);
      ctx.fillStyle = '#eb5959';
      ctx.fillRect(10, 16, 20, 1);
      // Plump pillow
      ctx.fillStyle = '#f5f2ea';
      ctx.fillRect(0, 14, 10, 10);
      ctx.fillStyle = '#dad4c5';
      ctx.fillRect(0, 21, 10, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 15, 6, 2);
    });

    // Ladder
    set(BlockId.LADDER, (ctx) => {
      ctx.fillStyle = '#9e723b';
      ctx.fillRect(2, 0, 2, 16);
      ctx.fillRect(12, 0, 2, 16);
      for (const y of [2, 6, 10, 14]) {
        ctx.fillStyle = '#b8884b';
        ctx.fillRect(2, y, 12, 2);
      }
    });

    // Farmland
    set(BlockId.FARMLAND, (ctx) => {
      fillNoise(ctx, ['#523621', '#452c1a', '#5e3e27'], 31);
      ctx.fillStyle = '#332012';
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(2, 1, 3, 1);
      ctx.fillRect(10, 1, 4, 1);
    });

    // Wheat stages (32x32 HD lush soil ridge, translucent foliage & braided golden wheat ears)
    const drawWheatHD = (
      ctx: CanvasRenderingContext2D,
      stage: 0 | 1 | 2 | 3
    ) => {
      // Rich moist soil bed peeking at the root crown
      ctx.fillStyle = '#3b2414';
      ctx.beginPath();
      ctx.ellipse(16, 30.5, 14, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      const stalkHeights = [9, 16, 23, 29][stage];
      const stemDark = ['#2f6b14', '#397a19', '#5a8019', '#8a6412'][stage];
      const stemColor = ['#4b9e22', '#5cb52d', '#86ad26', '#c99c22'][stage];
      const stemLight = ['#84e050', '#96e356', '#bdd147', '#ebd059'][stage];
      const headColor = ['#72db44', '#94de49', '#dfc843', '#f5cb31'][stage];
      const headHi = ['#c1fa8e', '#c9f27e', '#fcf088', '#fff5ab'][stage];
      const xs = [4.5, 10, 15.5, 21.5, 26.5];
      xs.forEach((sx, i) => {
        const sh = Math.max(5, stalkHeights - (i % 2) * 3 - (i === 2 ? 0 : 1));
        const topY = 31 - sh;
        ctx.fillStyle = stemDark;
        ctx.fillRect(sx - 0.5, topY + 2, 2.8, sh - 2);
        ctx.fillStyle = stemColor;
        ctx.fillRect(sx, topY + 2, 2, sh - 2);
        ctx.fillStyle = stemLight;
        ctx.fillRect(sx, topY + 3, 1, Math.max(1, sh - 4));
        // Graceful arching grass blades
        if (sh >= 10) {
          ctx.fillStyle = stemColor;
          ctx.beginPath();
          ctx.ellipse(sx - 2.2, topY + sh * 0.58, 2.5, 1.1, -0.45, 0, Math.PI * 2);
          ctx.ellipse(sx + 3.2, topY + sh * 0.68, 2.5, 1.1, 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        // Plump braided wheat spikelets with delicate golden awns
        if (stage >= 1) {
          const earH = stage === 1 ? 6 : stage === 2 ? 9 : 12;
          for (let ey = 0; ey < earH; ey += 2) {
            ctx.fillStyle = stemDark;
            ctx.beginPath();
            ctx.ellipse(sx + 0.8 + (ey % 4 === 0 ? -0.8 : 0.8), topY + ey + 1, 2.1, 1.4, ey % 4 === 0 ? -0.35 : 0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = ey % 4 === 0 ? headColor : headHi;
            ctx.beginPath();
            ctx.ellipse(sx + 0.8 + (ey % 4 === 0 ? -0.6 : 0.6), topY + ey + 0.6, 1.7, 1.1, ey % 4 === 0 ? -0.35 : 0.35, 0, Math.PI * 2);
            ctx.fill();
          }
          if (stage >= 2) {
            ctx.fillStyle = '#fff9cc';
            ctx.fillRect(sx + 0.5, Math.max(0, topY - 2.5), 1, 3);
            ctx.fillRect(sx - 1.2, Math.max(0, topY - 1.5), 0.9, 2);
            ctx.fillRect(sx + 2.2, Math.max(0, topY - 1.5), 0.9, 2);
          }
        } else {
          // Stage 0 sprouted cotyledon leaves + seed coat speck
          ctx.fillStyle = '#c4a668';
          ctx.fillRect(sx - 0.5, 29, 2, 1.5);
          ctx.fillStyle = headHi;
          ctx.beginPath();
          ctx.ellipse(sx - 1.2, topY + 2, 2.1, 1.2, -0.45, 0, Math.PI * 2);
          ctx.ellipse(sx + 2.2, topY + 2, 2.1, 1.2, 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    };
    setHD(BlockId.WHEAT_0, (ctx) => drawWheatHD(ctx, 0));
    setHD(BlockId.WHEAT_1, (ctx) => drawWheatHD(ctx, 1));
    setHD(BlockId.WHEAT_2, (ctx) => drawWheatHD(ctx, 2));
    setHD(BlockId.WHEAT_3, (ctx) => drawWheatHD(ctx, 3));

    // Cactus
    set(BlockId.CACTUS, (ctx) => {
      fillNoise(ctx, ['#2e7828', '#256620', '#398c32'], 36, 2, 0, 12, 16);
      ctx.fillStyle = '#1b4717';
      ctx.fillRect(4, 0, 1, 16);
      ctx.fillRect(11, 0, 1, 16);
      ctx.fillStyle = '#dbe3c8';
      ctx.fillRect(1, 3, 1, 1);
      ctx.fillRect(14, 6, 1, 1);
      ctx.fillRect(1, 11, 1, 1);
      ctx.fillRect(14, 13, 1, 1);
    });

    // Wool
    set(BlockId.WOOL, (ctx) => {
      fillNoise(ctx, ['#eae6dc', '#f5f2eb', '#ded9cd', '#e3dfd3'], 38);
    });

    // Brick (32x32 HD kiln-fired clay masonry with beveled edges & textured mortar)
    setHD(BlockId.BRICK, (ctx) => {
      fillNoise(ctx, ['#cbc1b2', '#bfb4a4', '#d4cbbd'], 42, 0, 0, 32, 32);
      for (let row = 0; row < 4; row++) {
        const y = row * 8;
        const off = row % 2 === 0 ? 0 : -8;
        for (let bx = off; bx < 32; bx += 16) {
          const tone = (row + (bx >> 4)) % 2 === 0 ? '#a84432' : '#943928';
          ctx.fillStyle = tone;
          ctx.fillRect(bx + 1, y + 1, 14, 6);
          fillNoise(ctx, ['rgba(255,210,180,0.08)', 'rgba(30,10,5,0.12)'], 120 + row * 10 + bx, bx + 1, y + 1, 14, 6);
          ctx.fillStyle = '#c95e47';
          ctx.fillRect(bx + 1, y + 1, 14, 1);
          ctx.fillStyle = '#6e271a';
          ctx.fillRect(bx + 1, y + 6, 14, 1);
        }
      }
    });

    // Bookshelf
    set(BlockId.BOOKSHELF, (ctx) => {
      ctx.fillStyle = '#a87c47';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#3d2814';
      ctx.fillRect(1, 2, 14, 5);
      ctx.fillRect(1, 9, 14, 5);
      const cols = ['#b83228', '#2a5ea8', '#338c40', '#d19e2e', '#7e3da3'];
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(1 + i * 2 + (i > 2 ? 1 : 0), 2, 2, 5);
        ctx.fillStyle = cols[(i + 2) % cols.length];
        ctx.fillRect(1 + i * 2 + (i > 2 ? 1 : 0), 9, 2, 5);
      }
    });

    // Flowers, Grass, Sapling
    set(BlockId.FLOWER_RED, (ctx) => {
      ctx.fillStyle = '#3f8a2b';
      ctx.fillRect(7, 8, 2, 8);
      ctx.fillRect(5, 11, 2, 2);
      ctx.fillRect(9, 10, 2, 2);
      ctx.fillStyle = '#d92727';
      ctx.fillRect(5, 4, 6, 4);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(6, 5, 2, 2);
      ctx.fillStyle = '#ffd036';
      ctx.fillRect(7, 6, 2, 1);
    });
    set(BlockId.FLOWER_YELLOW, (ctx) => {
      ctx.fillStyle = '#3f8a2b';
      ctx.fillRect(7, 8, 2, 8);
      ctx.fillStyle = '#f5c22b';
      ctx.fillRect(5, 4, 6, 4);
      ctx.fillStyle = '#fff080';
      ctx.fillRect(6, 4, 4, 2);
      ctx.fillStyle = '#b57412';
      ctx.fillRect(7, 6, 2, 1);
    });
    set(BlockId.TALL_GRASS, (ctx) => {
      for (const [x, h] of [[2, 7], [5, 10], [8, 8], [11, 11], [13, 6]]) {
        ctx.fillStyle = x % 2 === 0 ? '#4e8f2f' : '#63ab3e';
        ctx.fillRect(x, 16 - h, 1, h);
        ctx.fillRect(x + 1, 16 - Math.max(2, h - 2), 1, Math.max(2, h - 2));
      }
    });
    setHD(BlockId.SAPLING, (ctx) => {
      // Shaded woody stem & layered leafy sapling crown
      ctx.fillStyle = '#5c3c1e';
      ctx.fillRect(14, 18, 4, 14);
      ctx.fillStyle = '#85582e';
      ctx.fillRect(15, 19, 2, 13);
      ctx.fillStyle = '#2d6e22';
      ctx.beginPath();
      ctx.arc(16, 14, 9, 0, Math.PI * 2);
      ctx.arc(10, 17, 6, 0, Math.PI * 2);
      ctx.arc(22, 17, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4ca638';
      ctx.beginPath();
      ctx.arc(16, 12, 7.5, 0, Math.PI * 2);
      ctx.arc(11, 15, 4.5, 0, Math.PI * 2);
      ctx.arc(21, 15, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#85e05e';
      ctx.beginPath();
      ctx.arc(15, 10, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Fence
    set(BlockId.FENCE, (ctx) => {
      ctx.fillStyle = '#8c6233';
      ctx.fillRect(6, 2, 4, 14);
      ctx.fillRect(0, 4, 16, 3);
      ctx.fillRect(0, 10, 16, 3);
      ctx.fillStyle = '#ad7c44';
      ctx.fillRect(6, 2, 2, 14);
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 10, 16, 1);
    });

    // TNT
    set(BlockId.TNT, (ctx) => {
      ctx.fillStyle = '#b82a20';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#d43d32';
      for (let x = 0; x < 16; x += 4) ctx.fillRect(x, 0, 2, 16);
      ctx.fillStyle = '#f2ede4';
      ctx.fillRect(0, 5, 16, 6);
      ctx.fillStyle = '#241f1c';
      // T N T pixel letters
      ctx.fillRect(2, 6, 3, 1); ctx.fillRect(3, 6, 1, 4);
      ctx.fillRect(6, 6, 1, 4); ctx.fillRect(9, 6, 1, 4); ctx.fillRect(7, 7, 1, 1); ctx.fillRect(8, 8, 1, 1);
      ctx.fillRect(11, 6, 3, 1); ctx.fillRect(12, 6, 1, 4);
    });

    // Mineral blocks
    const drawMineralBlock = (base: string, light: string, dark: string, mid: string) => (ctx: CanvasRenderingContext2D) => {
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = base;
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = light;
      ctx.fillRect(1, 1, 14, 2);
      ctx.fillRect(1, 1, 2, 14);
      ctx.fillStyle = mid;
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = light;
      ctx.fillRect(4, 4, 4, 2);
      ctx.fillRect(4, 4, 2, 4);
    };
    set(BlockId.COAL_BLOCK, drawMineralBlock('#26282b', '#43464c', '#121314', '#1d1f21'));
    set(BlockId.COPPER_BLOCK, drawMineralBlock('#c96b38', '#f09e69', '#7d3a18', '#b55c2e'));
    set(BlockId.IRON_BLOCK, drawMineralBlock('#d8dce0', '#ffffff', '#8a9096', '#cfd4d8'));
    set(BlockId.GOLD_BLOCK, drawMineralBlock('#f5c52b', '#fff59c', '#9e6f0c', '#e6b41e'));
    set(BlockId.LAPIS_BLOCK, drawMineralBlock('#244cb5', '#6894ff', '#122966', '#1e429e'));
    set(BlockId.REDSTONE_BLOCK, drawMineralBlock('#cf1f1f', '#ff6e63', '#6e0d0d', '#b81818'));
    set(BlockId.EMERALD_BLOCK, drawMineralBlock('#1bb859', '#7affae', '#0b662f', '#149e4b'));
    set(BlockId.DIAMOND_BLOCK, drawMineralBlock('#35d9e3', '#c4fdff', '#117e85', '#27c5cf'));

    // Harvestable Foods (32x32 HD Berry Bush, Carrot, Potato, Melon Block)
    setHD(BlockId.BERRY_BUSH, (ctx) => {
      ctx.fillStyle = '#472c14';
      ctx.fillRect(14, 24, 4, 8);
      ctx.fillStyle = '#184214';
      ctx.beginPath(); ctx.arc(16, 18, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#25611e';
      ctx.beginPath(); ctx.arc(10, 20.5, 7.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(22, 20.5, 7.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#388a2c';
      ctx.beginPath(); ctx.arc(16, 13, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6ad152';
      ctx.beginPath(); ctx.arc(14.5, 10, 4.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(20.5, 14, 3.2, 0, Math.PI * 2); ctx.fill();
      // Tiny white berry flowers
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(11, 10, 2, 2);
      ctx.fillRect(23, 15, 2, 2);
      const berries: [number, number][] = [[9.5, 16], [18.5, 11.5], [22.5, 21.5], [12.5, 23.5], [16, 17.5]];
      for (const [bx, by] of berries) {
        ctx.fillStyle = '#660917';
        ctx.beginPath(); ctx.arc(bx, by + 0.6, 3.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e11d48';
        ctx.beginPath(); ctx.arc(bx, by, 2.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fecdd3';
        ctx.beginPath(); ctx.arc(bx - 0.9, by - 0.9, 0.9, 0, Math.PI * 2); ctx.fill();
      }
    });

    setHD(BlockId.CARROT_CROP, (ctx) => {
      // Rich dark garden loam mound along bottom
      ctx.fillStyle = '#382212';
      ctx.beginPath(); ctx.ellipse(16, 30.2, 14.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      for (const [cx, scale] of [[6.5, 0.92], [16, 1.08], [25.5, 0.92]] as [number, number][]) {
        // Feathery pinnate layered green carrot plumes
        ctx.fillStyle = '#1f5916';
        ctx.fillRect(cx - 1, 12, 2, 12);
        ctx.fillStyle = '#3c9629';
        ctx.beginPath();
        ctx.ellipse(cx - 2.8, 12, 3.2, 1.8, -0.5, 0, Math.PI * 2);
        ctx.ellipse(cx + 2.8, 13, 3.2, 1.8, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#75db53';
        ctx.beginPath();
        ctx.ellipse(cx - 2.2, 8.2, 2.5, 1.5, -0.3, 0, Math.PI * 2);
        ctx.ellipse(cx + 2.2, 9.2, 2.5, 1.5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        // Plump glossy orange carrot shoulder peeking cleanly from loam
        const w = Math.round(6.6 * scale);
        ctx.fillStyle = '#9c3605';
        ctx.beginPath();
        ctx.ellipse(cx, 27.5, w * 0.55, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f27216';
        ctx.beginPath();
        ctx.ellipse(cx - 0.3, 27, w * 0.45, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffc069';
        ctx.fillRect(cx - 1.4, 24.5, 1.8, 4.5);
      }
    });

    setHD(BlockId.POTATO_CROP, (ctx) => {
      ctx.fillStyle = '#3b2413';
      ctx.beginPath(); ctx.ellipse(16, 30.2, 14.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      for (const [px, py] of [[6.8, 16.5], [16, 13.5], [24.8, 17.2]]) {
        ctx.fillStyle = '#1f5916';
        ctx.fillRect(px - 1, py, 2, 11);
        ctx.fillStyle = '#3f962b';
        ctx.beginPath(); ctx.arc(px, py, 5.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#79db53';
        ctx.beginPath(); ctx.arc(px - 1.2, py - 1.8, 2.8, 0, Math.PI * 2); ctx.fill();
        // Delicate lavender/cream potato flower
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.arc(px + 2.4, py - 2.6, 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(px + 1.9, py - 3.1, 1, 1);
        // Golden-russet tubers speckled neatly at the base
        ctx.fillStyle = '#785124';
        ctx.beginPath(); ctx.ellipse(px, 28, 4.6, 3.4, 0.08, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#d4a359';
        ctx.beginPath(); ctx.ellipse(px - 0.5, 27.3, 3.6, 2.5, 0.08, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fce0a2';
        ctx.beginPath(); ctx.ellipse(px - 1.2, 26.5, 1.8, 0.9, 0.1, 0, Math.PI * 2); ctx.fill();
      }
    });

    setHD(BlockId.MELON_BLOCK, (ctx) => {
      const grad = ctx.createRadialGradient(11, 11, 3, 16, 16, 20);
      grad.addColorStop(0, '#85d94a');
      grad.addColorStop(0.55, '#59ad2b');
      grad.addColorStop(1, '#316b14');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
      // Irregular organic dark green watermelon stripes
      for (const sx of [2, 9, 16, 23, 29]) {
        ctx.fillStyle = '#1d470d';
        ctx.fillRect(sx, 0, 3, 32);
        ctx.fillStyle = '#2d6b14';
        ctx.fillRect(sx + 1, 2, 1, 28);
        ctx.fillStyle = '#3b821b';
        ctx.fillRect(sx - 1, 4, 1, 6);
        ctx.fillRect(sx + 3, 18, 1, 6);
      }
      ctx.fillStyle = 'rgba(235, 255, 205, 0.36)';
      ctx.beginPath(); ctx.ellipse(11, 7, 8, 3, -0.2, 0, Math.PI * 2); ctx.fill();
      // Woody curly top peduncle stem
      ctx.fillStyle = '#473018';
      ctx.fillRect(14, 0, 4, 3);
      ctx.fillStyle = '#2e6e18';
      ctx.fillRect(11, 0, 10, 2);
    });

    // Nether & End blocks (32x32 HD volcanic depth, glowing veins & marble elegance)
    setHD(BlockId.NETHER_PORTAL, (ctx) => {
      fillNoise(ctx, ['#571094', '#751bc4', '#410a70', '#962ee8'], 66, 0, 0, 32, 32);
      ctx.fillStyle = 'rgba(224, 150, 255, 0.52)';
      ctx.fillRect(4, 4, 4, 18);
      ctx.fillRect(14, 2, 4, 24);
      ctx.fillRect(24, 8, 4, 16);
      ctx.fillStyle = '#f6cbff';
      ctx.fillRect(15, 9, 2, 8);
      ctx.fillRect(5, 13, 2, 4);
      ctx.fillRect(25, 14, 2, 4);
    });

    setHD(BlockId.NETHERRACK, (ctx) => {
      fillNoise(ctx, ['#6b2727', '#5a1f1f', '#7a3131', '#4a1717', '#823838'], 67, 0, 0, 32, 32);
      // Craggy dark volcanic crevices & bright red highlights
      const ridges: [number, number, number, number][] = [
        [3, 5, 9, 3], [18, 9, 10, 3], [6, 17, 11, 3], [19, 23, 9, 4],
      ];
      for (const [rx, ry, rw, rh] of ridges) {
        ctx.fillStyle = '#361010';
        ctx.fillRect(rx, ry + rh, rw, 2);
        ctx.fillStyle = '#944040';
        ctx.fillRect(rx, ry, rw, 1);
      }
    });

    setHD(BlockId.SOUL_SAND, (ctx) => {
      fillNoise(ctx, ['#4b392c', '#594436', '#3d2d22', '#644d3e'], 68, 0, 0, 32, 32);
      // Haunting sculpted hollow faces
      const faces: [number, number][] = [[6, 7], [20, 10], [11, 20]];
      for (const [fx, fy] of faces) {
        ctx.fillStyle = '#241912';
        ctx.fillRect(fx, fy, 3, 3);
        ctx.fillRect(fx + 5, fy, 3, 3);
        ctx.fillRect(fx + 1, fy + 5, 6, 3);
        ctx.fillStyle = '#6e5645';
        ctx.fillRect(fx, fy - 1, 8, 1);
      }
    });

    setHD(BlockId.GLOWSTONE, (ctx) => {
      fillNoise(ctx, ['#d9a23f', '#f0c862', '#ad7222', '#ffeba0'], 69, 0, 0, 32, 32);
      // Dark amber crystalline mortar frame
      ctx.fillStyle = '#6e440f';
      ctx.fillRect(0, 0, 32, 2);
      ctx.fillRect(0, 30, 32, 2);
      ctx.fillRect(0, 0, 2, 32);
      ctx.fillRect(30, 0, 2, 32);
      ctx.fillRect(8, 10, 4, 8);
      ctx.fillRect(20, 15, 6, 4);
      // Bright incandescent core crystals
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(4, 4, 6, 6);
      ctx.fillRect(16, 4, 6, 4);
      ctx.fillRect(12, 20, 7, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 5, 3, 3);
      ctx.fillRect(14, 21, 3, 3);
    });

    setHD(BlockId.CRYING_OBSIDIAN, (ctx) => {
      fillNoise(ctx, ['#14111f', '#1d172b', '#0d0b14', '#2b1e42'], 70, 0, 0, 32, 32);
      // Glowing lavender tears running down obsidian facets
      const tears: [number, number, number][] = [[6, 4, 12], [22, 8, 11], [12, 17, 11]];
      for (const [tx, ty, th] of tears) {
        ctx.fillStyle = '#8b2cf5';
        ctx.fillRect(tx, ty, 4, th);
        ctx.fillStyle = '#c47dff';
        ctx.fillRect(tx + 1, ty + 2, 2, th - 3);
        ctx.fillStyle = '#f3d9ff';
        ctx.fillRect(tx + 1, ty + th - 3, 2, 2);
      }
    });

    setHD(BlockId.MAGMA_BLOCK, (ctx) => {
      fillNoise(ctx, ['#381c18', '#47221b', '#2b1411'], 71, 0, 0, 32, 32);
      // Molten lava veins beneath cooled crust
      ctx.fillStyle = '#e84f10';
      ctx.fillRect(3, 6, 10, 4);
      ctx.fillRect(17, 11, 9, 6);
      ctx.fillRect(5, 20, 12, 4);
      ctx.fillRect(20, 24, 8, 4);
      ctx.fillStyle = '#ffbc30';
      ctx.fillRect(5, 7, 5, 2);
      ctx.fillRect(19, 13, 5, 2);
      ctx.fillRect(8, 21, 6, 2);
      ctx.fillStyle = '#fff199';
      ctx.fillRect(7, 7, 2, 1);
      ctx.fillRect(21, 13, 2, 1);
    });

    setHD(BlockId.NETHER_BRICK, (ctx) => {
      ctx.fillStyle = '#180d10';
      ctx.fillRect(0, 0, 32, 32);
      for (let row = 0; row < 4; row++) {
        const y = row * 8;
        const off = row % 2 === 0 ? 0 : -8;
        for (let bx = off; bx < 32; bx += 16) {
          ctx.fillStyle = row % 2 === 0 ? '#3b2025' : '#301a1e';
          ctx.fillRect(bx + 1, y + 1, 14, 6);
          ctx.fillStyle = '#522c33';
          ctx.fillRect(bx + 1, y + 1, 14, 1);
          ctx.fillStyle = '#211114';
          ctx.fillRect(bx + 1, y + 6, 14, 1);
        }
      }
    });

    setHD(BlockId.QUARTZ_BLOCK, (ctx) => {
      fillNoise(ctx, ['#f0ece4', '#e6e0d6', '#f7f4ee', '#dcd5c9'], 73, 0, 0, 32, 32);
      // Delicate diagonal marble veining
      ctx.fillStyle = 'rgba(180, 170, 158, 0.32)';
      for (let i = 0; i < 12; i++) {
        ctx.fillRect(4 + i * 2, 6 + i, 2, 1);
      }
      ctx.fillStyle = '#c4bbb0';
      ctx.fillRect(0, 30, 32, 2);
      ctx.fillRect(30, 0, 2, 32);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 32, 2);
      ctx.fillRect(0, 0, 2, 32);
    });

    set(BlockId.END_STONE, (ctx) => {
      fillNoise(ctx, ['#dbdca6', '#cdce95', '#e4e5b5', '#bcbd84'], 74);
      ctx.fillStyle = '#a5a66f';
      ctx.fillRect(3, 5, 3, 2);
      ctx.fillRect(10, 9, 3, 3);
      ctx.fillRect(2, 12, 4, 2);
    });

    set(BlockId.END_PORTAL_FRAME, (ctx) => {
      fillNoise(ctx, ['#dbdca6', '#cfcf97', '#c2c286'], 75);
      ctx.fillStyle = '#2d6e61';
      ctx.fillRect(0, 0, 16, 5);
      ctx.fillStyle = '#3c9481';
      ctx.fillRect(2, 1, 12, 3);
      ctx.fillStyle = '#183b34';
      ctx.fillRect(6, 1, 4, 3);
      // Glowing eye of ender inset
      ctx.fillStyle = '#39e0a6';
      ctx.fillRect(6, 1, 4, 2);
      ctx.fillStyle = '#092420';
      ctx.fillRect(7, 1, 2, 2);
    });

    set(BlockId.END_PORTAL, (ctx) => {
      fillNoise(ctx, ['#05080f', '#0a1220', '#020408'], 76);
      ctx.fillStyle = '#3be8c8';
      ctx.fillRect(3, 4, 1, 1);
      ctx.fillRect(11, 2, 1, 1);
      ctx.fillRect(7, 10, 1, 1);
      ctx.fillStyle = '#9b59ff';
      ctx.fillRect(12, 12, 1, 1);
      ctx.fillRect(4, 13, 1, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, 5, 1, 1);
    });

    // Cherry, Dark Oak, Mangrove woods & leaves
    set(BlockId.CHERRY_LOG, (ctx) => {
      fillNoise(ctx, ['#472834', '#3b202b', '#52303d'], 77);
      ctx.fillStyle = '#2b161f';
      ctx.fillRect(3, 0, 2, 16);
      ctx.fillRect(10, 0, 2, 16);
      ctx.fillStyle = '#6b3e4f';
      ctx.fillRect(6, 2, 2, 5);
      ctx.fillRect(13, 8, 2, 4);
    });

    set(BlockId.CHERRY_LEAVES, (ctx) => {
      ctx.fillStyle = '#f29bc1';
      ctx.fillRect(0, 0, 16, 16);
      fillNoise(ctx, ['#f7b2d0', '#e882ae', '#ffd4e6', '#d96a9a'], 78);
      ctx.fillStyle = '#ffeaf3';
      ctx.fillRect(3, 2, 2, 2);
      ctx.fillRect(10, 5, 3, 2);
      ctx.fillRect(4, 11, 2, 2);
    });

    set(BlockId.DARK_OAK_LOG, (ctx) => {
      fillNoise(ctx, ['#3b2714', '#2e1d0d', '#47301a'], 79);
      ctx.fillStyle = '#1f1308';
      ctx.fillRect(2, 0, 2, 16);
      ctx.fillRect(8, 0, 2, 16);
      ctx.fillRect(13, 0, 2, 16);
    });

    set(BlockId.DARK_OAK_LEAVES, (ctx) => {
      fillNoise(ctx, ['#2d571e', '#234516', '#386b26', '#1b3610'], 80);
      ctx.fillStyle = '#478231';
      ctx.fillRect(2, 2, 3, 2);
      ctx.fillRect(10, 9, 3, 2);
    });

    set(BlockId.MANGROVE_LOG, (ctx) => {
      fillNoise(ctx, ['#5e3828', '#4d2d20', '#6e4331'], 81);
      ctx.fillStyle = '#7c2e2e';
      ctx.fillRect(3, 0, 2, 16);
      ctx.fillRect(10, 0, 2, 16);
      ctx.fillStyle = '#3b2016';
      ctx.fillRect(6, 0, 1, 16);
    });

    set(BlockId.MANGROVE_LEAVES, (ctx) => {
      fillNoise(ctx, ['#477829', '#3b6621', '#5a8f34', '#2f5219'], 82);
      ctx.fillStyle = '#6da641';
      ctx.fillRect(3, 3, 3, 2);
      ctx.fillRect(9, 10, 2, 3);
    });

    // Terracotta & Red Sand
    set(BlockId.TERRACOTTA, (ctx) => fillNoise(ctx, ['#995e43', '#8f553c', '#a1664b'], 83));
    set(BlockId.RED_TERRACOTTA, (ctx) => fillNoise(ctx, ['#8f3d2e', '#7d3427', '#9e4737'], 84));
    set(BlockId.ORANGE_TERRACOTTA, (ctx) => fillNoise(ctx, ['#a65428', '#944921', '#b56032'], 85));
    set(BlockId.YELLOW_TERRACOTTA, (ctx) => fillNoise(ctx, ['#b8892a', '#a67923', '#c79734'], 86));
    set(BlockId.BLUE_TERRACOTTA, (ctx) => fillNoise(ctx, ['#4a527a', '#3d4569', '#57608c'], 87));
    set(BlockId.RED_SAND, (ctx) => fillNoise(ctx, ['#be6621', '#a85719', '#cc742d', '#9e4f16'], 88));

    // Mushroom Fields
    set(BlockId.MYCELIUM, (ctx) => {
      fillNoise(ctx, ['#866043', '#7a5539', '#6f4c32'], 89);
      fillNoise(ctx, ['#6f626e', '#7d6e7b', '#615460'], 90, 0, 0, 16, 4);
      ctx.fillStyle = '#8d7d8b';
      ctx.fillRect(2, 4, 2, 1);
      ctx.fillRect(8, 4, 3, 1);
      ctx.fillRect(13, 4, 2, 1);
    });

    set(BlockId.MUSHROOM_STEM, (ctx) => {
      fillNoise(ctx, ['#cdc6b8', '#c2baac', '#d6d0c3'], 90);
      ctx.fillStyle = '#b0a797';
      ctx.fillRect(4, 3, 2, 3);
      ctx.fillRect(10, 9, 2, 4);
    });

    set(BlockId.RED_MUSHROOM_BLOCK, (ctx) => {
      fillNoise(ctx, ['#c42f29', '#b32722', '#d43a33'], 91);
      ctx.fillStyle = '#f2ede4';
      ctx.fillRect(2, 2, 3, 3);
      ctx.fillRect(10, 4, 3, 2);
      ctx.fillRect(5, 10, 4, 3);
      ctx.fillRect(12, 11, 2, 2);
    });

    set(BlockId.BROWN_MUSHROOM_BLOCK, (ctx) => {
      fillNoise(ctx, ['#8f6948', '#7d5b3d', '#9e7653'], 92);
      ctx.fillStyle = '#69492f';
      ctx.fillRect(3, 5, 2, 2);
      ctx.fillRect(10, 9, 3, 2);
    });

    // Ice & Snow
    set(BlockId.PACKED_ICE, (ctx) => {
      fillNoise(ctx, ['#8bb8ed', '#7baae3', '#9ec7f5', '#6e9cd6'], 93);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(2, 2, 5, 2);
      ctx.fillRect(8, 8, 6, 2);
      ctx.fillRect(4, 12, 4, 1);
    });

    set(BlockId.SNOW_BLOCK, (ctx) => {
      fillNoise(ctx, ['#f2f6fa', '#e5edf5', '#ffffff', '#dce6f0'], 94);
    });

    // Ocean Monument & Coral
    set(BlockId.PRISMARINE, (ctx) => {
      fillNoise(ctx, ['#55948c', '#4a857e', '#62a39b', '#3f736d'], 95);
      ctx.fillStyle = '#2d5752';
      ctx.fillRect(2, 4, 4, 2);
      ctx.fillRect(9, 8, 5, 2);
      ctx.fillStyle = '#85d1c6';
      ctx.fillRect(3, 2, 3, 1);
      ctx.fillRect(10, 12, 4, 1);
    });

    set(BlockId.SEA_LANTERN, (ctx) => {
      fillNoise(ctx, ['#a3dbd5', '#b8ebe6', '#8ec4be'], 96);
      ctx.fillStyle = '#e8ffff';
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#5e9c96';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
    });

    // Dungeon / Stronghold / Ancient City / Geode
    set(BlockId.MOSSY_COBBLESTONE, (ctx) => {
      fillNoise(ctx, ['#7a7a7a', '#696969', '#8c8c8c', '#595959'], 97);
      ctx.fillStyle = '#3f6e28';
      ctx.fillRect(1, 2, 4, 3);
      ctx.fillRect(9, 6, 4, 4);
      ctx.fillRect(3, 10, 5, 3);
      ctx.fillStyle = '#5b9439';
      ctx.fillRect(2, 2, 2, 2);
      ctx.fillRect(10, 7, 2, 2);
    });

    set(BlockId.STONE_BRICKS, (ctx) => {
      ctx.fillStyle = '#505254';
      ctx.fillRect(0, 0, 16, 16);
      fillNoise(ctx, ['#808285', '#76787a', '#8c8e91'], 98, 0, 0, 15, 7);
      fillNoise(ctx, ['#808285', '#76787a', '#8c8e91'], 99, 0, 8, 7, 7);
      fillNoise(ctx, ['#808285', '#76787a', '#8c8e91'], 100, 8, 8, 8, 7);
      ctx.fillStyle = '#404244';
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(7, 8, 1, 7);
      ctx.fillRect(15, 0, 1, 7);
    });

    set(BlockId.DEEPSLATE, (ctx) => {
      fillNoise(ctx, ['#3d4045', '#33363b', '#494c52', '#2b2e33'], 99);
      ctx.fillStyle = '#545861';
      ctx.fillRect(1, 3, 6, 1);
      ctx.fillRect(8, 9, 6, 1);
    });

    set(BlockId.SCULK, (ctx) => {
      fillNoise(ctx, ['#07191d', '#0b2226', '#041012'], 100);
      ctx.fillStyle = '#0e7c86';
      ctx.fillRect(2, 3, 2, 2);
      ctx.fillRect(10, 6, 2, 2);
      ctx.fillRect(5, 11, 3, 2);
      ctx.fillStyle = '#29e3df';
      ctx.fillRect(3, 3, 1, 1);
      ctx.fillRect(11, 7, 1, 1);
      ctx.fillRect(6, 12, 1, 1);
    });

    set(BlockId.AMETHYST_BLOCK, (ctx) => {
      fillNoise(ctx, ['#8655c7', '#7344b0', '#9c68e0', '#5e3494'], 101);
      ctx.fillStyle = '#d3a8ff';
      ctx.fillRect(2, 2, 4, 2);
      ctx.fillRect(9, 6, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(3, 2, 2, 1);
      ctx.fillRect(10, 7, 1, 2);
    });

    // Bamboo, Mud, Coral, Podzol, Cauldron, Rail, Melon Stem
    set(BlockId.BAMBOO, (ctx) => {
      ctx.fillStyle = '#4e7d20';
      ctx.fillRect(6, 0, 4, 16);
      ctx.fillStyle = '#73ab32';
      ctx.fillRect(7, 0, 2, 16);
      ctx.fillStyle = '#335412';
      ctx.fillRect(5, 4, 6, 1);
      ctx.fillRect(5, 10, 6, 1);
      ctx.fillStyle = '#89c43f';
      ctx.fillRect(10, 2, 4, 2);
      ctx.fillRect(2, 8, 4, 2);
    });

    set(BlockId.MUD, (ctx) => fillNoise(ctx, ['#3b3636', '#332e2e', '#454040', '#2e2929'], 103));

    set(BlockId.CORAL_BLOCK, (ctx) => {
      fillNoise(ctx, ['#e05380', '#d14370', '#f06c96', '#b83560'], 104);
      ctx.fillStyle = '#ff99ba';
      ctx.fillRect(2, 3, 3, 2);
      ctx.fillRect(9, 8, 3, 3);
      ctx.fillStyle = '#7d1e3d';
      ctx.fillRect(6, 5, 2, 2);
      ctx.fillRect(3, 11, 2, 2);
    });

    set(BlockId.PODZOL, (ctx) => {
      fillNoise(ctx, ['#866043', '#7a5539', '#6f4c32'], 105);
      fillNoise(ctx, ['#5c3b1e', '#4a2e16', '#6e4724'], 106, 0, 0, 16, 4);
      ctx.fillStyle = '#3b2410';
      ctx.fillRect(3, 4, 2, 1);
      ctx.fillRect(10, 4, 3, 1);
    });

    set(BlockId.CAULDRON, (ctx) => {
      ctx.fillStyle = '#3a3d40';
      ctx.fillRect(2, 3, 12, 11);
      ctx.fillStyle = '#525659';
      ctx.fillRect(2, 3, 12, 2);
      ctx.fillRect(3, 14, 3, 2);
      ctx.fillRect(10, 14, 3, 2);
      ctx.fillStyle = '#252729';
      ctx.fillRect(4, 5, 8, 4);
      // Bubbling witch potion surface inside cauldron
      ctx.fillStyle = '#68d43b';
      ctx.fillRect(4, 5, 8, 2);
      ctx.fillStyle = '#a8ff78';
      ctx.fillRect(6, 5, 2, 1);
    });

    set(BlockId.RAIL, (ctx) => {
      // Wooden sleepers
      ctx.fillStyle = '#7a522a';
      ctx.fillRect(2, 13, 3, 2);
      ctx.fillRect(7, 13, 3, 2);
      ctx.fillRect(12, 13, 3, 2);
      // Iron rail bar
      ctx.fillStyle = '#c4c9cf';
      ctx.fillRect(0, 11, 16, 2);
      ctx.fillStyle = '#eef2f5';
      ctx.fillRect(0, 11, 16, 1);
    });

    setHD(BlockId.MELON_STEM, (ctx) => {
      ctx.fillStyle = '#3b2413';
      ctx.beginPath(); ctx.ellipse(16, 30.2, 11, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#276b17';
      ctx.fillRect(14.5, 15, 3, 16);
      // Curled tendril vine
      ctx.strokeStyle = '#65c940';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(20, 18, 3, Math.PI, Math.PI * 0.4);
      ctx.stroke();
      ctx.fillStyle = '#45a12b';
      ctx.beginPath();
      ctx.ellipse(9.5, 19, 5.2, 3.6, -0.35, 0, Math.PI * 2);
      ctx.ellipse(22.5, 17, 5.2, 3.6, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#84e858';
      ctx.beginPath();
      ctx.arc(15.5, 14, 4.2, 0, Math.PI * 2);
      ctx.fill();
      // Five-petal golden melon blossom
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(13, 9.5, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(12, 8.5, 2, 2);
    });

    set(BlockId.CHAIR, (ctx) => {
      // Backrest & cushion wooden chair
      ctx.fillStyle = '#5c3b1e';
      ctx.fillRect(3, 2, 2, 14);
      ctx.fillRect(11, 9, 2, 7);
      ctx.fillStyle = '#9c6b38';
      ctx.fillRect(3, 3, 2, 6);
      ctx.fillRect(4, 9, 9, 2);
      ctx.fillStyle = '#d94848';
      ctx.fillRect(5, 8, 7, 2);
      ctx.fillStyle = '#b03434';
      ctx.fillRect(5, 9, 7, 1);
    });

    set(BlockId.TABLE, (ctx) => {
      // Oak banquet table
      ctx.fillStyle = '#6b4723';
      ctx.fillRect(1, 5, 14, 3);
      ctx.fillRect(2, 8, 2, 8);
      ctx.fillRect(12, 8, 2, 8);
      ctx.fillStyle = '#b5844a';
      ctx.fillRect(1, 5, 14, 2);
      ctx.fillStyle = '#d4a366';
      ctx.fillRect(2, 5, 12, 1);
      // Centerpiece coaster
      ctx.fillStyle = '#e8e4dc';
      ctx.fillRect(6, 4, 4, 1);
    });

    set(BlockId.LANTERN, (ctx) => {
      // Hanging iron lantern with warm amber core
      ctx.fillStyle = '#333740';
      ctx.fillRect(7, 0, 2, 3);
      ctx.fillRect(4, 3, 8, 2);
      ctx.fillRect(4, 13, 8, 2);
      ctx.fillRect(4, 5, 1, 8);
      ctx.fillRect(11, 5, 1, 8);
      ctx.fillStyle = '#ffb32e';
      ctx.fillRect(5, 5, 6, 8);
      ctx.fillStyle = '#ffe98a';
      ctx.fillRect(6, 6, 4, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(7, 7, 2, 3);
    });

    setHD(BlockId.FLOWER_POT, (ctx) => {
      // Ornate glazed terracotta pot with rim, saucer, soil & blooming crimson rose
      ctx.fillStyle = '#7c381f';
      ctx.fillRect(8, 28, 16, 2); // saucer base
      ctx.fillStyle = '#b45a34';
      ctx.fillRect(10, 20, 12, 8); // pot body
      ctx.fillStyle = '#cc7044';
      ctx.fillRect(11, 20, 4, 7); // warm ceramic highlight
      ctx.fillStyle = '#994726';
      ctx.fillRect(19, 20, 3, 7); // shade
      ctx.fillStyle = '#d47c4f';
      ctx.fillRect(8, 17, 16, 3); // rolled rim
      ctx.fillStyle = '#4e2e1b';
      ctx.fillRect(10, 18, 12, 2); // dark soil
      // Decorative gold band
      ctx.fillStyle = '#f5d08a';
      ctx.fillRect(10, 23, 12, 1);
      // Lush stem & leaves
      ctx.fillStyle = '#2d7a2c';
      ctx.fillRect(15, 9, 2, 9);
      ctx.fillRect(11, 12, 4, 2);
      ctx.fillRect(17, 13, 4, 2);
      ctx.fillStyle = '#4caf50';
      ctx.fillRect(11, 11, 3, 2);
      ctx.fillRect(18, 12, 3, 2);
      // Rose bloom
      ctx.fillStyle = '#c81e3f';
      ctx.fillRect(11, 3, 10, 7);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(12, 2, 8, 7);
      ctx.fillStyle = '#fda4af';
      ctx.fillRect(13, 3, 4, 3);
    });

    set(BlockId.PAINTING, (ctx) => {
      // Gold/oak frame with landscape art
      ctx.fillStyle = '#6e4720';
      ctx.fillRect(1, 2, 14, 12);
      ctx.fillStyle = '#b8833e';
      ctx.fillRect(2, 3, 12, 10);
      ctx.fillStyle = '#7ec8f2';
      ctx.fillRect(3, 4, 10, 5);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(10, 5, 2, 2);
      ctx.fillStyle = '#3e8a38';
      ctx.fillRect(3, 9, 10, 3);
      ctx.fillStyle = '#613c1a';
      ctx.fillRect(4, 7, 2, 3);
    });

    set(BlockId.FIREPLACE, (ctx) => {
      // Brick hearth with warm flames
      fillNoise(ctx, ['#8c3c31', '#783026', '#9e483c'], 114);
      ctx.fillStyle = '#524e4b';
      ctx.fillRect(1, 1, 14, 2);
      ctx.fillStyle = '#1b1817';
      ctx.fillRect(3, 5, 10, 10);
      ctx.fillStyle = '#5e3c1e';
      ctx.fillRect(4, 13, 8, 2);
      ctx.fillStyle = '#ff6a1a';
      ctx.fillRect(4, 9, 8, 4);
      ctx.fillStyle = '#ffbd2e';
      ctx.fillRect(5, 7, 6, 5);
      ctx.fillStyle = '#fff59c';
      ctx.fillRect(7, 9, 2, 3);
    });

    set(BlockId.BARREL, (ctx) => {
      // Oak barrel with iron hoops
      fillNoise(ctx, ['#946936', '#825a2b', '#a87a42'], 115);
      ctx.fillStyle = '#4f3518';
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillStyle = '#494e54';
      ctx.fillRect(0, 3, 16, 2);
      ctx.fillRect(0, 11, 16, 2);
      ctx.fillStyle = '#7b828c';
      ctx.fillRect(2, 3, 12, 1);
      ctx.fillRect(2, 11, 12, 1);
    });

    set(BlockId.JUKEBOX, (ctx) => {
      // Mahogany jukebox with glowing slot
      fillNoise(ctx, ['#733a24', '#63301c', '#85452c'], 116);
      ctx.fillStyle = '#4a2214';
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(0, 0, 2, 16);
      ctx.fillRect(14, 0, 2, 16);
      ctx.fillStyle = '#242933';
      ctx.fillRect(4, 3, 8, 2);
      ctx.fillStyle = '#38d9a9';
      ctx.fillRect(5, 3, 6, 1);
      ctx.fillStyle = '#f59f00';
      ctx.fillRect(4, 7, 8, 5);
      ctx.fillStyle = '#3d1d10';
      ctx.fillRect(5, 8, 6, 3);
    });

    set(BlockId.CAMPFIRE, (ctx) => {
      // Crossed wooden logs
      ctx.fillStyle = '#5c3a1e';
      ctx.fillRect(1, 12, 14, 3);
      ctx.fillStyle = '#472a14';
      ctx.fillRect(2, 10, 12, 2);
      ctx.fillStyle = '#754c29';
      ctx.fillRect(2, 13, 5, 1);
      ctx.fillRect(9, 13, 5, 1);
      // Glowing ember coals
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(4, 11, 8, 2);
      ctx.fillStyle = '#ff6b1a';
      ctx.fillRect(5, 11, 2, 1);
      ctx.fillRect(9, 11, 2, 1);
      // Animated flame silhouette
      ctx.fillStyle = '#ff7b1a';
      ctx.fillRect(4, 7, 8, 4);
      ctx.fillRect(5, 4, 6, 4);
      ctx.fillRect(7, 2, 2, 3);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(6, 7, 4, 4);
      ctx.fillRect(7, 5, 2, 3);
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(7, 8, 2, 2);
    });

    set(BlockId.FIRE, (ctx) => {
      // Lively dancing ground flame
      ctx.fillStyle = '#d9480f';
      ctx.fillRect(2, 11, 12, 5);
      ctx.fillRect(3, 7, 10, 5);
      ctx.fillRect(5, 4, 6, 4);
      ctx.fillStyle = '#ff922b';
      ctx.fillRect(3, 10, 10, 5);
      ctx.fillRect(4, 6, 8, 5);
      ctx.fillRect(6, 2, 4, 5);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(5, 10, 6, 5);
      ctx.fillRect(6, 6, 4, 5);
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(7, 11, 2, 4);
    });

    set(BlockId.CHIMNEY, (ctx) => {
      // Cozy brick chimney shaft with dark flue cap
      fillNoise(ctx, ['#943f33', '#7e3329', '#a64d3f'], 119);
      ctx.fillStyle = '#d1ccc0';
      for (const y of [4, 8, 12]) ctx.fillRect(0, y, 16, 1);
      ctx.fillRect(7, 0, 1, 4); ctx.fillRect(3, 4, 1, 4); ctx.fillRect(11, 4, 1, 4);
      ctx.fillRect(8, 8, 1, 4); ctx.fillRect(4, 12, 1, 4); ctx.fillRect(12, 12, 1, 4);
      ctx.fillStyle = '#474340';
      ctx.fillRect(0, 0, 16, 3);
      ctx.fillStyle = '#1b1817';
      ctx.fillRect(3, 0, 10, 2);
    });

    set(BlockId.SOFA, (ctx) => {
      // Cozy plush living-room sofa
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(1, 13, 2, 3);
      ctx.fillRect(13, 13, 2, 3);
      ctx.fillStyle = '#d6c7b2';
      ctx.fillRect(1, 6, 14, 7);
      ctx.fillStyle = '#b8a68e';
      ctx.fillRect(1, 5, 3, 8);
      ctx.fillRect(12, 5, 3, 8);
      ctx.fillStyle = '#efe5d6';
      ctx.fillRect(3, 8, 10, 4);
      ctx.fillRect(4, 6, 8, 2);
    });

    set(BlockId.TELEVISION, (ctx) => {
      // Flatscreen TV on oak console
      ctx.fillStyle = '#6e4c2d';
      ctx.fillRect(1, 12, 14, 4);
      ctx.fillStyle = '#4a321d';
      ctx.fillRect(2, 13, 5, 2);
      ctx.fillRect(9, 13, 5, 2);
      ctx.fillStyle = '#1e2228';
      ctx.fillRect(1, 2, 14, 9);
      ctx.fillStyle = '#334155';
      ctx.fillRect(2, 3, 12, 7);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(7, 11, 2, 1);
    });

    set(BlockId.FRIDGE, (ctx) => {
      // Clean pearl-white refrigerator with chrome handles
      ctx.fillStyle = '#d9e3ec';
      ctx.fillRect(2, 1, 12, 15);
      ctx.fillStyle = '#f2f7fb';
      ctx.fillRect(3, 2, 10, 5);
      ctx.fillRect(3, 8, 10, 7);
      ctx.fillStyle = '#8fa0b0';
      ctx.fillRect(2, 7, 12, 1);
      ctx.fillStyle = '#5f6f7e';
      ctx.fillRect(10, 4, 1, 2);
      ctx.fillRect(10, 10, 1, 3);
    });

    set(BlockId.FLOOR_LAMP, (ctx) => {
      // Tall warm living room floor lamp
      ctx.fillStyle = '#5c4128';
      ctx.fillRect(5, 14, 6, 2);
      ctx.fillRect(7, 7, 2, 7);
      ctx.fillStyle = '#f6dfb0';
      ctx.fillRect(4, 2, 8, 5);
      ctx.fillStyle = '#fff5d1';
      ctx.fillRect(5, 3, 6, 3);
      ctx.fillStyle = '#d4aa60';
      ctx.fillRect(4, 2, 8, 1);
      ctx.fillRect(4, 6, 8, 1);
    });

    set(BlockId.STOVE, (ctx) => {
      // Kitchen gas/iron stove with soup pot
      ctx.fillStyle = '#474c54';
      ctx.fillRect(1, 5, 14, 11);
      ctx.fillStyle = '#2d3138';
      ctx.fillRect(3, 8, 10, 6);
      ctx.fillStyle = '#7c8594';
      ctx.fillRect(3, 6, 2, 1);
      ctx.fillRect(7, 6, 2, 1);
      ctx.fillRect(11, 6, 2, 1);
      // Little pot on top
      ctx.fillStyle = '#b45309';
      ctx.fillRect(4, 1, 8, 4);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(5, 2, 6, 1);
    });

    set(BlockId.WALL_CLOCK, (ctx) => {
      // Round cozy wall clock
      ctx.fillStyle = '#6e4626';
      ctx.fillRect(3, 2, 10, 12);
      ctx.fillRect(2, 3, 12, 10);
      ctx.fillStyle = '#faf6ee';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#1f1c17';
      ctx.fillRect(7, 5, 1, 3);
      ctx.fillRect(7, 8, 3, 1);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(7, 7, 2, 2);
    });

    set(BlockId.SINK, (ctx) => {
      // Porcelain sink with silver faucet
      ctx.fillStyle = '#6b4d31';
      ctx.fillRect(1, 9, 14, 7);
      ctx.fillStyle = '#e6eef5';
      ctx.fillRect(1, 6, 14, 4);
      ctx.fillStyle = '#9cc9eb';
      ctx.fillRect(3, 7, 10, 2);
      ctx.fillStyle = '#8d99a6';
      ctx.fillRect(7, 2, 2, 4);
      ctx.fillRect(5, 2, 4, 1);
    });

    set(BlockId.BATHTUB, (ctx) => {
      // Sleek claw-foot porcelain bathtub with chrome faucet
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(2, 13, 2, 3);
      ctx.fillRect(12, 13, 2, 3);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 7, 16, 6);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 6, 16, 2);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(2, 8, 12, 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(1, 12, 14, 1);
      // Chrome faucet on left rim
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(1, 3, 2, 4);
      ctx.fillRect(1, 3, 4, 1);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(4, 4, 1, 2);
    });

    set(BlockId.SHOWER, (ctx) => {
      // Tall chrome rainfall showerhead pipe
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(2, 1, 2, 15);
      ctx.fillRect(2, 1, 9, 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(3, 1, 7, 1);
      // Wide flat shower head
      ctx.fillStyle = '#64748b';
      ctx.fillRect(7, 3, 6, 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(8, 3, 4, 1);
      // Mixer dial on wall pipe
      ctx.fillStyle = '#475569';
      ctx.fillRect(4, 9, 2, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(4, 9, 1, 1);
      ctx.fillStyle = '#f87171';
      ctx.fillRect(5, 9, 1, 1);
      // Subtle tile base tray
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(1, 14, 14, 2);
    });

    set(BlockId.TOILET, (ctx) => {
      // Cozy rounded white ceramic toilet
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(1, 3, 5, 7);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(1, 2, 5, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(2, 1, 2, 1); // flush button
      // Bowl & pedestal
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(4, 9, 10, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(3, 8, 11, 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(5, 12, 6, 3);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(4, 14, 8, 2);
    });

    set(BlockId.BATH_MIRROR, (ctx) => {
      // Rounded vanity mirror with soft glass shine
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(3, 1, 10, 14);
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(4, 3, 8, 10);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(4, 3, 3, 7);
      ctx.fillRect(7, 4, 2, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 4, 1, 4);
    });

    set(BlockId.TOWEL_RACK, (ctx) => {
      // Wall bar with folded soft white towel
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(1, 4, 14, 2);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(1, 4, 2, 3);
      ctx.fillRect(13, 4, 2, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(4, 5, 8, 9);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(4, 12, 8, 2);
      ctx.fillRect(4, 10, 8, 1);
      ctx.fillStyle = '#f9a8d4';
      ctx.fillRect(4, 8, 8, 1);
    });

    set(BlockId.LAUNDRY_BASKET, (ctx) => {
      // Woven rattan bathroom basket with folded pastel towels
      ctx.fillStyle = '#c29563';
      ctx.fillRect(2, 6, 12, 10);
      ctx.fillStyle = '#a47545';
      for (let y = 8; y < 16; y += 3) ctx.fillRect(2, y, 12, 1);
      for (let x = 4; x < 14; x += 3) ctx.fillRect(x, 6, 1, 10);
      ctx.fillStyle = '#d9b382';
      ctx.fillRect(1, 5, 14, 2);
      // Soft folded cloth peeking out
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(4, 3, 5, 2);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(8, 2, 4, 3);
    });

    setHD(BlockId.ELECTRIC_KETTLE, (ctx) => {
      // Sleek stainless steel & ivory Electric Kettle on dark heating base (32x32 HD)
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(6, 26, 20, 4); // power base
      ctx.fillStyle = '#475569';
      ctx.fillRect(7, 25, 18, 2);
      // Curved handle on right
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(23, 10, 4, 13);
      ctx.fillRect(20, 9, 6, 3);
      ctx.fillRect(20, 21, 5, 3);
      ctx.fillStyle = '#475569';
      ctx.fillRect(24, 11, 2, 10);
      // Spout on left
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(9, 10);
      ctx.lineTo(3, 8);
      ctx.lineTo(6, 15);
      ctx.lineTo(9, 16);
      ctx.closePath();
      ctx.fill();
      // Main brushed-steel kettle body
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(8, 8, 14, 18);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(9, 8, 12, 17);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(10, 9, 4, 15);
      // Lid & chrome flip cap
      ctx.fillStyle = '#334155';
      ctx.fillRect(8, 6, 14, 3);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(12, 4, 6, 2);
      // Translucent water level gauge window
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(16, 11, 3, 11);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(17, 12, 1, 9);
      // Subtle standby LED indicator
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(10, 27, 3, 2);
    });

    setHD(BlockId.WATER_CUP, (ctx) => {
      // Crystal clear glass drinking cup (32x32 HD)
      ctx.fillStyle = 'rgba(148, 203, 235, 0.35)';
      ctx.fillRect(10, 10, 12, 17);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(9, 9, 14, 2); // top glass rim
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(10, 9, 12, 1);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(10, 26, 12, 3); // thick glass base
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(11, 26, 10, 2);
      // Glass vertical reflections
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.fillRect(11, 11, 2, 14);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.fillRect(19, 12, 1, 12);
    });

    setHD(BlockId.BONSAI_POT, (ctx) => {
      // Glazed celadon ceramic bowl with mossy soil & sculptural jade bonsai
      ctx.fillStyle = '#1f5a5c';
      ctx.fillRect(6, 23, 20, 6);
      ctx.fillRect(8, 29, 4, 2);
      ctx.fillRect(20, 29, 4, 2);
      ctx.fillStyle = '#2d8b8c';
      ctx.fillRect(5, 21, 22, 3);
      ctx.fillStyle = '#7bd3cf';
      ctx.fillRect(7, 24, 6, 3);
      ctx.fillStyle = '#538d39';
      ctx.fillRect(7, 20, 18, 2); // moss pad
      // Twisted woody trunk
      ctx.fillStyle = '#5e3c23';
      ctx.fillRect(14, 13, 3, 8);
      ctx.fillRect(12, 11, 3, 3);
      ctx.fillRect(16, 10, 4, 2);
      ctx.fillStyle = '#855834';
      ctx.fillRect(14, 13, 1, 7);
      // Layered foliage clouds
      ctx.fillStyle = '#2b6e3f';
      ctx.fillRect(6, 8, 10, 5);
      ctx.fillRect(15, 6, 11, 5);
      ctx.fillRect(10, 3, 11, 5);
      ctx.fillStyle = '#4ea859';
      ctx.fillRect(7, 7, 8, 3);
      ctx.fillRect(16, 5, 9, 3);
      ctx.fillRect(11, 3, 9, 2);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(12, 3, 4, 1);
      ctx.fillRect(18, 5, 3, 1);
    });

    setHD(BlockId.SUCCULENT_POT, (ctx) => {
      // Minimalist white geometric ceramic pot with pastel rosette succulent
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(7, 20, 18, 10);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(7, 19, 12, 10);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(7, 25, 18, 1); // gold trim stripe
      ctx.fillStyle = '#6b4c35';
      ctx.fillRect(8, 18, 16, 2); // pebble soil
      // Pastel teal & blush rosette petals
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(8, 13, 16, 5);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(10, 10, 12, 6);
      ctx.fillStyle = '#99f6e4';
      ctx.fillRect(12, 8, 8, 5);
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(14, 9, 4, 3);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(20, 14, 4, 4);
      ctx.fillRect(7, 14, 4, 4);
    });

    setHD(BlockId.FERN_PLANTER, (ctx) => {
      // Warm slatted oak planter box overflowing with lush arching fern fronds
      ctx.fillStyle = '#6b4226';
      ctx.fillRect(4, 21, 24, 9);
      ctx.fillStyle = '#9a653c';
      ctx.fillRect(5, 22, 22, 2);
      ctx.fillRect(5, 25, 22, 2);
      ctx.fillStyle = '#b88254';
      ctx.fillRect(3, 19, 26, 2);
      ctx.fillStyle = '#3f2818';
      ctx.fillRect(5, 20, 22, 1);
      // Cascading fern fronds
      ctx.fillStyle = '#1d6f3b';
      ctx.fillRect(14, 5, 4, 15);
      ctx.fillRect(6, 9, 10, 3);
      ctx.fillRect(16, 8, 10, 3);
      ctx.fillRect(3, 14, 10, 3);
      ctx.fillRect(19, 14, 10, 3);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(15, 4, 2, 12);
      ctx.fillRect(7, 8, 7, 2);
      ctx.fillRect(18, 7, 7, 2);
      ctx.fillRect(4, 13, 6, 2);
      ctx.fillRect(22, 13, 6, 2);
      ctx.fillStyle = '#bbf7d0';
      ctx.fillRect(15, 4, 2, 2);
      ctx.fillRect(8, 8, 2, 1);
      ctx.fillRect(22, 7, 2, 1);
    });

    setHD(BlockId.TULIP_POT, (ctx) => {
      // Fluted cream ceramic vase with trio of vibrant tulips
      ctx.fillStyle = '#d6cfc2';
      ctx.fillRect(9, 20, 14, 10);
      ctx.fillStyle = '#fef9ef';
      ctx.fillRect(10, 19, 9, 10);
      ctx.fillStyle = '#b8afa0';
      ctx.fillRect(13, 20, 1, 9);
      ctx.fillRect(18, 20, 1, 9);
      ctx.fillStyle = '#ede3d2';
      ctx.fillRect(8, 18, 16, 2);
      // Stems & slender leaves
      ctx.fillStyle = '#2f8539';
      ctx.fillRect(11, 10, 2, 9);
      ctx.fillRect(15, 7, 2, 12);
      ctx.fillRect(19, 10, 2, 9);
      ctx.fillRect(8, 13, 3, 5);
      ctx.fillRect(21, 12, 3, 6);
      // Pink, yellow & coral tulip cups
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(9, 6, 5, 5);
      ctx.fillStyle = '#f9a8d4';
      ctx.fillRect(10, 5, 2, 3);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(13.5, 3, 5, 5);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(15, 2, 2, 3);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(18, 6, 5, 5);
      ctx.fillStyle = '#fecdd3';
      ctx.fillRect(19, 5, 2, 3);
    });

    setHD(BlockId.ROSE_BUSH_POT, (ctx) => {
      // Classic royal terracotta urn brimming with lush roses
      ctx.fillStyle = '#8a3c22';
      ctx.fillRect(10, 27, 12, 3);
      ctx.fillRect(8, 20, 16, 7);
      ctx.fillStyle = '#c4633e';
      ctx.fillRect(9, 20, 8, 6);
      ctx.fillRect(7, 18, 18, 3);
      ctx.fillStyle = '#f5d08a';
      ctx.fillRect(8, 22, 16, 1);
      // Deep leafy dome
      ctx.fillStyle = '#1e5b2f';
      ctx.fillRect(6, 7, 20, 12);
      ctx.fillRect(9, 4, 14, 4);
      ctx.fillStyle = '#338d42';
      ctx.fillRect(7, 8, 18, 9);
      // Clustered roses
      const roses = [
        [9, 7, '#e11d48', '#fda4af'],
        [15, 5, '#be123c', '#fb7185'],
        [19, 9, '#f43f5e', '#fecdd3'],
        [11, 13, '#e11d48', '#fda4af'],
        [16, 12, '#be123c', '#fda4af'],
      ] as const;
      for (const [rx, ry, dark, light] of roses) {
        ctx.fillStyle = dark;
        ctx.fillRect(rx, ry, 4, 4);
        ctx.fillStyle = light;
        ctx.fillRect(rx + 1, ry + 1, 2, 2);
      }
    });

    setHD(BlockId.LAVENDER_POT, (ctx) => {
      // Pastel sky porcelain pot with tall fragrant purple lavender spikes
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(9, 20, 14, 10);
      ctx.fillStyle = '#bfdbfe';
      ctx.fillRect(10, 20, 7, 9);
      ctx.fillStyle = '#eff6ff';
      ctx.fillRect(8, 18, 16, 2);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(9, 24, 14, 1);
      // Silvery-green stalks
      ctx.fillStyle = '#4f8f5b';
      ctx.fillRect(10, 11, 2, 8);
      ctx.fillRect(15, 8, 2, 11);
      ctx.fillRect(20, 11, 2, 8);
      ctx.fillRect(13, 12, 1, 7);
      ctx.fillRect(18, 12, 1, 7);
      // Violet & lavender flower spikes
      ctx.fillStyle = '#7c3aed';
      ctx.fillRect(9, 5, 4, 7);
      ctx.fillRect(14, 2, 4, 8);
      ctx.fillRect(19, 5, 4, 7);
      ctx.fillStyle = '#c4b5fd';
      ctx.fillRect(10, 4, 2, 5);
      ctx.fillRect(15, 2, 2, 5);
      ctx.fillRect(20, 4, 2, 5);
      ctx.fillStyle = '#ede9fe';
      ctx.fillRect(15, 2, 1, 2);
    });

    setHD(BlockId.CHRISTMAS_TREE, (ctx) => {
      // Wooden base stand
      ctx.fillStyle = '#6d4c2f';
      ctx.fillRect(13, 25, 6, 6);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(10, 29, 12, 3);
      // Lush layered spruce tiers
      ctx.fillStyle = '#14532d';
      ctx.fillRect(4, 21, 24, 5);
      ctx.fillRect(7, 15, 18, 6);
      ctx.fillRect(10, 9, 12, 6);
      ctx.fillRect(13, 5, 6, 4);
      ctx.fillStyle = '#166534';
      ctx.fillRect(5, 21, 14, 4);
      ctx.fillRect(8, 15, 11, 5);
      ctx.fillRect(11, 9, 8, 5);
      ctx.fillRect(14, 5, 4, 3);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(6, 21, 6, 2);
      ctx.fillRect(9, 15, 5, 2);
      ctx.fillRect(12, 9, 4, 2);
      // Gold garland ribbon
      ctx.fillStyle = '#facc15';
      ctx.fillRect(8, 19, 16, 1);
      ctx.fillRect(10, 13, 12, 1);
      // Ornaments (red, gold, blue)
      const bulbs = [
        [7, 23, '#ef4444'], [13, 22, '#facc15'], [19, 23, '#38bdf8'], [24, 22, '#ef4444'],
        [10, 17, '#38bdf8'], [16, 16, '#f472b6'], [21, 17, '#facc15'],
        [13, 11, '#ef4444'], [18, 11, '#facc15'],
      ] as const;
      for (const [bx, by, col] of bulbs) {
        ctx.fillStyle = col;
        ctx.fillRect(bx, by, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx, by, 1, 1);
      }
      // Shining golden star topper
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(13, 1, 6, 4);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(14, 0, 4, 6);
      ctx.fillRect(12, 2, 8, 2);
    });

    setHD(BlockId.CHRISTMAS_WREATH, (ctx) => {
      // Rich pine circular wreath with bright red bow & golden berries
      ctx.fillStyle = '#14532d';
      ctx.fillRect(8, 6, 16, 20);
      ctx.fillRect(6, 8, 20, 16);
      ctx.clearRect(11, 11, 10, 10);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(9, 7, 14, 3);
      ctx.fillRect(7, 10, 3, 12);
      ctx.fillRect(22, 10, 3, 12);
      ctx.fillRect(9, 22, 14, 3);
      // Red ribbon bow on top
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(10, 4, 5, 4);
      ctx.fillRect(17, 4, 5, 4);
      ctx.fillRect(14, 5, 4, 4);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(11, 5, 2, 1);
      ctx.fillRect(18, 5, 2, 1);
      // Hanging bow tails
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(13, 8, 2, 4);
      ctx.fillRect(17, 8, 2, 4);
      // Festive gold & red holly berries
      ctx.fillStyle = '#facc15';
      ctx.fillRect(7, 15, 2, 2);
      ctx.fillRect(23, 15, 2, 2);
      ctx.fillRect(15, 23, 2, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(10, 21, 2, 2);
      ctx.fillRect(20, 21, 2, 2);
    });

    setHD(BlockId.GIFT_BOX, (ctx) => {
      // Cozy red gift box wrapped with gleaming gold ribbon & bow
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(6, 14, 20, 16);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(7, 15, 18, 14);
      // Box lid
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(4, 11, 24, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(5, 11, 22, 3);
      // Vertical & horizontal gold ribbon
      ctx.fillStyle = '#eab308';
      ctx.fillRect(14, 11, 4, 19);
      ctx.fillRect(6, 20, 20, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(15, 11, 2, 19);
      // Big fluffy bow on top
      ctx.fillStyle = '#facc15';
      ctx.fillRect(9, 5, 6, 6);
      ctx.fillRect(17, 5, 6, 6);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(10, 6, 4, 3);
      ctx.fillRect(18, 6, 4, 3);
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(14, 7, 4, 4);
    });

    setHD(BlockId.SNOWMAN_DECOR, (ctx) => {
      // Plump bottom snowball
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(7, 20, 18, 11);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(8, 20, 16, 10);
      // Middle snowball + coal buttons
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(9, 13, 14, 9);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(10, 13, 12, 8);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(15, 16, 2, 2);
      ctx.fillRect(15, 22, 2, 2);
      // Stick arms
      ctx.fillStyle = '#78350f';
      ctx.fillRect(3, 16, 6, 2);
      ctx.fillRect(23, 15, 6, 2);
      // Festive red scarf
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(10, 12, 12, 3);
      ctx.fillRect(19, 14, 3, 6);
      // Head
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(10, 5, 12, 8);
      // Eyes & carrot nose
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(12, 7, 2, 2);
      ctx.fillRect(18, 7, 2, 2);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(15, 9, 6, 2);
      // Dapper black top hat with red band
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(8, 4, 16, 2);
      ctx.fillRect(11, 0, 10, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(11, 3, 10, 1);
    });

    setHD(BlockId.CHRISTMAS_LIGHTS, (ctx) => {
      // Draped green wire along upper half
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, 6, 8, 2);
      ctx.fillRect(8, 8, 16, 2);
      ctx.fillRect(24, 6, 8, 2);
      // Warm multicolored glowing bulbs
      const lights = [
        [3, 8, '#ef4444', '#fecaca'],
        [10, 10, '#facc15', '#fef9c3'],
        [16, 10, '#22c55e', '#bbf7d0'],
        [22, 10, '#38bdf8', '#bae6fd'],
        [28, 8, '#f472b6', '#fbcfe8'],
      ] as const;
      for (const [lx, ly, col, hi] of lights) {
        ctx.fillStyle = col;
        ctx.fillRect(lx - 1, ly, 4, 5);
        ctx.fillStyle = hi;
        ctx.fillRect(lx, ly + 1, 2, 2);
      }
    });

    setHD(BlockId.CHESS_TABLE, (ctx) => {
      // Warm walnut legs and tabletop apron
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(4, 15, 4, 17);
      ctx.fillRect(24, 15, 4, 17);
      ctx.fillStyle = '#7c4e2d';
      ctx.fillRect(2, 11, 28, 5);
      ctx.fillStyle = '#3f2614';
      ctx.fillRect(6, 16, 20, 2);
      // Inlaid alternating ivory & charcoal chessboard surface
      ctx.fillStyle = '#d4a373';
      ctx.fillRect(3, 9, 26, 3);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#f5efe6' : '#2b2623';
        ctx.fillRect(4 + i * 4, 9, 4, 3);
      }
      // Subtle default white & black chess pieces on top
      ctx.fillStyle = '#faf8f5';
      ctx.fillRect(6, 4, 3, 5);
      ctx.fillRect(10, 5, 2, 4);
      ctx.fillStyle = '#1f1b18';
      ctx.fillRect(23, 4, 3, 5);
      ctx.fillRect(20, 5, 2, 4);
    });

    set(BlockId.HAY_BALE, (ctx) => {
      // Golden bundled wheat hay bale with red binding straps
      fillNoise(ctx, ['#d9a834', '#c99728', '#e6b843', '#b8861d'], 127);
      ctx.fillStyle = '#f2cc5c';
      for (let x = 1; x < 16; x += 3) {
        ctx.fillRect(x, 0, 1, 16);
      }
      ctx.fillStyle = '#9c6c14';
      for (let x = 2; x < 16; x += 4) {
        ctx.fillRect(x, 1, 1, 14);
      }
      // Twin red binding bands
      ctx.fillStyle = '#b82824';
      ctx.fillRect(0, 4, 16, 2);
      ctx.fillRect(0, 11, 16, 2);
      ctx.fillStyle = '#e0423d';
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
    });
  }

  private buildWalls() {
    const set = (id: WallId, draw: (ctx: CanvasRenderingContext2D) => void) => {
      const [c, ctx] = makeCanvas(16);
      draw(ctx);
      this.walls.set(id, c);
    };
    set(WallId.DIRT, (ctx) => {
      fillNoise(ctx, ['#473324', '#3f2c1f', '#4f3928'], 51);
    });
    set(WallId.STONE, (ctx) => {
      fillNoise(ctx, ['#3b3c40', '#343538', '#424347'], 52);
    });
    set(WallId.PLANKS, (ctx) => {
      fillNoise(ctx, ['#6b4f2e', '#614628', '#755632'], 53);
      for (const y of [0, 4, 8, 12]) {
        ctx.fillStyle = '#47331c';
        ctx.fillRect(0, y, 16, 1);
      }
    });
    set(WallId.COBBLESTONE, (ctx) => {
      fillNoise(ctx, ['#47484d', '#3e3f44', '#525359'], 54);
    });
    set(WallId.SANDSTONE, (ctx) => {
      fillNoise(ctx, ['#7a6e4a', '#6e6342', '#877a53'], 55);
    });
    set(WallId.BRICKS, (ctx) => {
      fillNoise(ctx, ['#7d3a30', '#6e3229', '#8a4237'], 56);
      ctx.fillStyle = '#a89f94';
      for (const y of [0, 4, 8, 12]) ctx.fillRect(0, y, 16, 1);
      ctx.fillRect(6, 0, 1, 4); ctx.fillRect(14, 0, 1, 4);
      ctx.fillRect(2, 4, 1, 4); ctx.fillRect(10, 4, 1, 4);
      ctx.fillRect(7, 8, 1, 4); ctx.fillRect(15, 8, 1, 4);
      ctx.fillRect(3, 12, 1, 4); ctx.fillRect(11, 12, 1, 4);
    });
    set(WallId.STONE_BRICKS, (ctx) => {
      fillNoise(ctx, ['#53575e', '#484c52', '#5f636b'], 57);
      ctx.fillStyle = '#2d3036';
      for (const y of [0, 8]) ctx.fillRect(0, y, 16, 1);
      ctx.fillRect(7, 0, 1, 8);
      ctx.fillRect(15, 8, 1, 8);
      ctx.fillRect(3, 8, 1, 8);
    });
    set(WallId.BIRCH_PLANKS, (ctx) => {
      fillNoise(ctx, ['#dcc892', '#d2bc84', '#e5d4a3'], 58);
      ctx.fillStyle = '#ecdcb2';
      ctx.fillRect(2, 2, 5, 1);
      ctx.fillRect(9, 6, 4, 1);
      ctx.fillRect(4, 10, 6, 1);
      ctx.fillRect(10, 14, 4, 1);
      for (const y of [0, 4, 8, 12]) {
        ctx.fillStyle = '#ab9259';
        ctx.fillRect(0, y, 16, 1);
      }
      ctx.fillStyle = '#bfa66d';
      ctx.fillRect(7, 1, 1, 3);
      ctx.fillRect(13, 5, 1, 3);
      ctx.fillRect(3, 9, 1, 3);
      ctx.fillRect(10, 13, 1, 3);
    });
    set(WallId.SPRUCE_PLANKS, (ctx) => {
      fillNoise(ctx, ['#8a5c34', '#7a502c', '#98663b'], 59);
      ctx.fillStyle = '#a67448';
      ctx.fillRect(1, 2, 4, 1);
      ctx.fillRect(8, 6, 5, 1);
      ctx.fillRect(3, 10, 5, 1);
      ctx.fillRect(11, 14, 4, 1);
      for (const y of [0, 4, 8, 12]) {
        ctx.fillStyle = '#523218';
        ctx.fillRect(0, y, 16, 1);
      }
      ctx.fillStyle = '#684020';
      ctx.fillRect(6, 1, 1, 3);
      ctx.fillRect(14, 5, 1, 3);
      ctx.fillRect(4, 9, 1, 3);
      ctx.fillRect(10, 13, 1, 3);
    });
  }

  private buildItems() {
    const set = (id: string, draw: (ctx: CanvasRenderingContext2D) => void) => {
      const [c, ctx] = makeCanvas(16);
      draw(ctx);
      this.items.set(id, c);
    };
    const setItemHD = (id: string, draw: (ctx: CanvasRenderingContext2D) => void) => {
      const [c, ctx] = makeCanvas(32);
      draw(ctx);
      this.items.set(id, c);
    };

    const drawIngot = (ctx: CanvasRenderingContext2D, base: string, light: string, dark: string) => {
      ctx.fillStyle = dark;
      ctx.fillRect(2, 6, 12, 6);
      ctx.fillStyle = base;
      ctx.fillRect(3, 5, 10, 5);
      ctx.fillStyle = light;
      ctx.fillRect(4, 5, 8, 2);
      ctx.fillStyle = '#1f1c18';
      ctx.fillRect(2, 12, 12, 1);
    };

    const drawGem = (ctx: CanvasRenderingContext2D, base: string, light: string, dark: string) => {
      ctx.fillStyle = dark;
      ctx.fillRect(5, 2, 6, 12);
      ctx.fillRect(3, 5, 10, 6);
      ctx.fillStyle = base;
      ctx.fillRect(5, 3, 6, 10);
      ctx.fillRect(4, 5, 8, 6);
      ctx.fillStyle = light;
      ctx.fillRect(5, 4, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 5, 1, 2);
    };

    const drawDust = (ctx: CanvasRenderingContext2D, base: string, light: string) => {
      ctx.fillStyle = base;
      ctx.fillRect(5, 5, 6, 6);
      ctx.fillRect(3, 7, 10, 4);
      ctx.fillRect(4, 11, 8, 2);
      ctx.fillStyle = light;
      ctx.fillRect(6, 6, 3, 2);
      ctx.fillRect(8, 9, 2, 2);
    };

    const drawRawOre = (ctx: CanvasRenderingContext2D, base: string, light: string, dark: string) => {
      ctx.fillStyle = dark;
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillRect(3, 6, 10, 5);
      ctx.fillStyle = base;
      ctx.fillRect(5, 4, 6, 6);
      ctx.fillRect(4, 7, 8, 3);
      ctx.fillStyle = light;
      ctx.fillRect(5, 5, 2, 2);
      ctx.fillRect(9, 7, 2, 1);
    };

    const drawTool = (
      kind: 'pickaxe' | 'axe' | 'shovel' | 'hoe' | 'sword',
      head: string,
      hi: string,
      dark: string
    ) => (ctx: CanvasRenderingContext2D) => {
      if (kind === 'pickaxe') {
        // Diagonal stick
        ctx.fillStyle = '#6b4723';
        for (let i = 0; i < 9; i++) ctx.fillRect(3 + i, 12 - i, 2, 2);
        // Curved head
        ctx.fillStyle = dark;
        ctx.fillRect(4, 2, 9, 3);
        ctx.fillRect(11, 4, 3, 8);
        ctx.fillStyle = head;
        ctx.fillRect(5, 2, 7, 2);
        ctx.fillRect(11, 4, 2, 7);
        ctx.fillStyle = hi;
        ctx.fillRect(6, 2, 5, 1);
        ctx.fillRect(11, 4, 1, 5);
      } else if (kind === 'axe') {
        ctx.fillStyle = '#6b4723';
        for (let i = 0; i < 10; i++) ctx.fillRect(3 + i, 12 - i, 2, 2);
        ctx.fillStyle = dark;
        ctx.fillRect(5, 2, 7, 6);
        ctx.fillStyle = head;
        ctx.fillRect(6, 2, 6, 5);
        ctx.fillStyle = hi;
        ctx.fillRect(6, 2, 5, 2);
      } else if (kind === 'shovel') {
        ctx.fillStyle = '#6b4723';
        for (let i = 0; i < 8; i++) ctx.fillRect(3 + i, 12 - i, 2, 2);
        ctx.fillStyle = dark;
        ctx.fillRect(9, 2, 5, 5);
        ctx.fillStyle = head;
        ctx.fillRect(10, 2, 4, 4);
        ctx.fillStyle = hi;
        ctx.fillRect(10, 2, 2, 2);
      } else if (kind === 'hoe') {
        ctx.fillStyle = '#6b4723';
        for (let i = 0; i < 9; i++) ctx.fillRect(3 + i, 12 - i, 2, 2);
        ctx.fillStyle = dark;
        ctx.fillRect(5, 2, 7, 3);
        ctx.fillRect(5, 3, 3, 3);
        ctx.fillStyle = head;
        ctx.fillRect(6, 2, 6, 2);
        ctx.fillRect(6, 3, 2, 2);
        ctx.fillStyle = hi;
        ctx.fillRect(6, 2, 5, 1);
      } else {
        // Sword
        ctx.fillStyle = '#6b4723';
        ctx.fillRect(2, 12, 3, 2);
        ctx.fillRect(3, 11, 2, 2);
        ctx.fillStyle = dark;
        ctx.fillRect(3, 8, 5, 2);
        ctx.fillRect(5, 9, 2, 4);
        ctx.fillStyle = head;
        for (let i = 0; i < 8; i++) ctx.fillRect(6 + i, 9 - i, 2, 2);
        ctx.fillStyle = hi;
        for (let i = 0; i < 7; i++) ctx.fillRect(6 + i, 8 - i, 1, 1);
      }
    };

    const drawArmor = (
      slot: 'helmet' | 'chestplate' | 'leggings' | 'boots',
      base: string,
      hi: string,
      dark: string
    ) => (ctx: CanvasRenderingContext2D) => {
      ctx.fillStyle = dark;
      if (slot === 'helmet') {
        ctx.fillRect(3, 4, 10, 8);
        ctx.fillStyle = base;
        ctx.fillRect(4, 5, 8, 6);
        ctx.fillStyle = '#1f1c18';
        ctx.fillRect(5, 9, 6, 3);
        ctx.fillStyle = hi;
        ctx.fillRect(4, 5, 6, 2);
      } else if (slot === 'chestplate') {
        ctx.fillRect(2, 3, 12, 11);
        ctx.fillStyle = base;
        ctx.fillRect(3, 4, 10, 9);
        ctx.fillStyle = '#1f1c18';
        ctx.fillRect(6, 3, 4, 2);
        ctx.fillStyle = hi;
        ctx.fillRect(4, 4, 3, 5);
      } else if (slot === 'leggings') {
        ctx.fillRect(3, 2, 10, 12);
        ctx.fillStyle = base;
        ctx.fillRect(4, 3, 8, 10);
        ctx.fillStyle = '#1f1c18';
        ctx.fillRect(7, 7, 2, 7);
        ctx.fillStyle = hi;
        ctx.fillRect(4, 3, 2, 8);
      } else {
        ctx.fillRect(2, 7, 5, 7);
        ctx.fillRect(9, 7, 5, 7);
        ctx.fillStyle = base;
        ctx.fillRect(3, 8, 3, 5);
        ctx.fillRect(10, 8, 3, 5);
        ctx.fillStyle = hi;
        ctx.fillRect(3, 8, 2, 2);
        ctx.fillRect(10, 8, 2, 2);
      }
    };

    // Stick
    set('stick', (ctx) => {
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#7c552d' : '#966838';
        ctx.fillRect(3 + i, 12 - i, 2, 2);
      }
    });

    // Minerals
    set('coal', (ctx) => drawRawOre(ctx, '#2b2d30', '#4f5259', '#121314'));
    set('raw_copper', (ctx) => drawRawOre(ctx, '#cf6f3e', '#f0a26c', '#3c806c'));
    set('copper_ingot', (ctx) => drawIngot(ctx, '#d47440', '#f5a973', '#8c441e'));
    set('raw_iron', (ctx) => drawRawOre(ctx, '#c9a684', '#ebd2b7', '#75583f'));
    set('iron_ingot', (ctx) => drawIngot(ctx, '#d6d9db', '#ffffff', '#8b9096'));
    set('raw_gold', (ctx) => drawRawOre(ctx, '#e8b623', '#ffeb7a', '#8c620a'));
    set('gold_ingot', (ctx) => drawIngot(ctx, '#f5c52b', '#fff59c', '#9c6e0e'));
    set('redstone', (ctx) => drawDust(ctx, '#d91e1e', '#ff7066'));
    set('lapis', (ctx) => drawGem(ctx, '#2552b8', '#75a3ff', '#122963'));
    set('emerald', (ctx) => drawGem(ctx, '#19b859', '#7dffb3', '#0b662f'));
    set('diamond', (ctx) => drawGem(ctx, '#28d7e0', '#b8fdff', '#117b82'));
    set('ender_pearl', (ctx) => {
      ctx.fillStyle = '#0d3d35';
      ctx.fillRect(4, 3, 8, 10);
      ctx.fillRect(3, 4, 10, 8);
      ctx.fillStyle = '#187564';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#4be0c3';
      ctx.fillRect(5, 5, 3, 3);
    });
    set('ender_eye', (ctx) => {
      ctx.fillStyle = '#114d3d';
      ctx.fillRect(4, 3, 8, 10);
      ctx.fillRect(3, 4, 10, 8);
      ctx.fillStyle = '#2dc98a';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#a8ff6e';
      ctx.fillRect(5, 5, 6, 6);
      ctx.fillStyle = '#13211a';
      ctx.fillRect(7, 5, 2, 6);
      ctx.fillStyle = '#f8ffd1';
      ctx.fillRect(5, 5, 2, 2);
    });
    set('blaze_rod', (ctx) => {
      ctx.fillStyle = '#b45309';
      for (let i = 0; i < 9; i++) ctx.fillRect(3 + i, 11 - i, 3, 3);
      ctx.fillStyle = '#f59e0b';
      for (let i = 0; i < 8; i++) ctx.fillRect(4 + i, 10 - i, 2, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(10, 3, 3, 3);
      ctx.fillRect(6, 7, 2, 2);
    });
    set('ghast_tear', (ctx) => {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(6, 3, 4, 10);
      ctx.fillRect(5, 6, 6, 6);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(6, 5, 4, 7);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 6, 2, 3);
    });

    // Organic, Seeds & Drops (32x32 HD crisp botanical & realistic detail!)
    setItemHD('wheat_seeds', (ctx) => {
      const seeds: [number, number, number][] = [
        [8.5, 13.5, -0.45],
        [18.5, 8.5, 0.35],
        [22.5, 19.5, -0.2],
        [12.5, 22.5, 0.45],
        [16, 15.5, 0.08],
      ];
      for (const [sx, sy, rot] of seeds) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.fillStyle = '#3d2c11';
        ctx.beginPath();
        ctx.ellipse(0, 0.3, 4.5, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#97ba43';
        ctx.beginPath();
        ctx.ellipse(0, -0.2, 3.6, 2.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d9f27e';
        ctx.fillRect(-1.8, -1.1, 3.2, 1.1);
        ctx.fillStyle = '#5c4119';
        ctx.fillRect(-0.5, 0.4, 2.2, 0.7);
        ctx.restore();
      }
    });
    setItemHD('wheat', (ctx) => {
      // Bound golden harvested wheat sheaf with warm crimson twine ribbon
      ctx.save();
      for (const off of [-5, 0, 5]) {
        ctx.fillStyle = '#9e7414';
        ctx.fillRect(15 + off, 7, 2.4, 20);
        ctx.fillStyle = '#edd053';
        ctx.fillRect(15 + off, 6, 1.4, 18);
        for (let y = 5; y <= 14; y += 3) {
          ctx.fillStyle = '#f5dc6e';
          ctx.beginPath();
          ctx.ellipse(16 + off, y + 0.8, 2.3, 1.4, 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff8c4';
          ctx.fillRect(15 + off, y, 2, 1);
        }
      }
      ctx.fillStyle = '#8c3c16';
      ctx.beginPath(); ctx.roundRect(9, 19, 14, 3.6, 1.2); ctx.fill();
      ctx.fillStyle = '#d97a36';
      ctx.fillRect(10, 20, 12, 1.3);
      ctx.restore();
    });
    set('leather', (ctx) => {
      ctx.fillStyle = '#854c24';
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#a86534';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#633414';
      ctx.fillRect(6, 6, 4, 4);
    });
    set('string', (ctx) => {
      ctx.fillStyle = '#e8e8e8';
      ctx.fillRect(3, 4, 2, 8);
      ctx.fillRect(5, 10, 6, 2);
      ctx.fillRect(9, 4, 2, 6);
      ctx.fillRect(6, 4, 4, 2);
    });
    set('feather', (ctx) => {
      ctx.fillStyle = '#d9d9d9';
      ctx.fillRect(7, 2, 5, 6);
      ctx.fillRect(5, 5, 5, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, 3, 3, 4);
      ctx.fillStyle = '#807058';
      ctx.fillRect(3, 11, 4, 2);
    });
    set('bone', (ctx) => {
      ctx.fillStyle = '#e8e4d5';
      ctx.fillRect(3, 3, 3, 3);
      ctx.fillRect(10, 10, 3, 3);
      for (let i = 0; i < 8; i++) ctx.fillRect(4 + i, 5 + i, 2, 2);
    });
    set('gunpowder', (ctx) => drawDust(ctx, '#4f5254', '#8f9396'));

    // Food: 32x32 HD Realistic Fruits, Berries, Root Vegetables & Tubers
    setItemHD('apple', (ctx) => {
      ctx.fillStyle = '#5c3818';
      ctx.fillRect(15, 4, 2, 5);
      ctx.fillStyle = '#338520';
      ctx.beginPath(); ctx.ellipse(20.5, 6, 4.8, 2.4, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#85e356';
      ctx.fillRect(18.5, 5, 3, 1.4);
      const grad = ctx.createRadialGradient(13, 13, 2, 16, 17, 11.5);
      grad.addColorStop(0, '#ff6e6e');
      grad.addColorStop(0.55, '#db212b');
      grad.addColorStop(1, '#7a0d14');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(16, 17.5, 10.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd9d9';
      ctx.beginPath(); ctx.ellipse(11.5, 12.5, 2.1, 3.6, -0.35, 0, Math.PI * 2); ctx.fill();
    });
    setItemHD('sweet_berries', (ctx) => {
      // Fresh forest sprig + dewy glossy crimson berry cluster
      ctx.fillStyle = '#245e17';
      ctx.fillRect(14.5, 4, 3, 6);
      ctx.fillStyle = '#40962b';
      ctx.beginPath();
      ctx.ellipse(9.5, 9, 5.2, 2.6, -0.4, 0, Math.PI * 2);
      ctx.ellipse(22.5, 9, 5.2, 2.6, 0.4, 0, Math.PI * 2);
      ctx.fill();
      const berries: [number, number, number][] = [[10.8, 16.2, 5.3], [21.2, 17, 5.1], [16, 22.5, 5.5], [16, 14, 4.4]];
      for (const [bx, by, br] of berries) {
        ctx.fillStyle = '#6e0817';
        ctx.beginPath(); ctx.arc(bx, by + 0.6, br, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e11d48';
        ctx.beginPath(); ctx.arc(bx, by, br - 0.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffc2ce';
        ctx.beginPath(); ctx.arc(bx - 1.5, by - 1.5, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    });
    setItemHD('carrot', (ctx) => {
      // Feathery leafy plume
      ctx.fillStyle = '#277019';
      ctx.fillRect(20, 4, 3, 6);
      ctx.fillStyle = '#4eb533';
      ctx.fillRect(19, 3, 7, 3);
      ctx.fillRect(22, 5, 6, 4);
      ctx.fillStyle = '#90ed68';
      ctx.fillRect(21, 4, 4, 2);
      // Tapered diagonal vibrant orange carrot with ring creases
      ctx.save();
      ctx.translate(15, 17);
      ctx.rotate(-0.75);
      ctx.fillStyle = '#a33a05';
      ctx.beginPath();
      ctx.moveTo(-11.5, 0);
      ctx.lineTo(9, -5.2);
      ctx.quadraticCurveTo(12.5, 0, 9, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f57816';
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(8, -4);
      ctx.quadraticCurveTo(11, 0, 8, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffbe66';
      ctx.fillRect(-3, -2, 10, 2);
      ctx.fillStyle = '#ad3e07';
      ctx.fillRect(3, -3.5, 1, 5.5);
      ctx.fillRect(-2, -2.5, 1, 4);
      ctx.fillRect(-6, -1.5, 1, 2.5);
      ctx.restore();
    });
    setItemHD('potato', (ctx) => {
      ctx.save();
      ctx.translate(16, 16);
      ctx.rotate(-0.2);
      ctx.fillStyle = '#755022';
      ctx.beginPath(); ctx.ellipse(0, 0.5, 11.8, 8.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c99754';
      ctx.beginPath(); ctx.ellipse(0, 0, 10.5, 7.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2d08f';
      ctx.beginPath(); ctx.ellipse(-2.6, -2.6, 5.6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5c3c16';
      ctx.fillRect(4.5, 1, 2, 1.8);
      ctx.fillRect(-5, 2, 2, 1.5);
      ctx.fillRect(1, -4, 1.5, 1.5);
      ctx.restore();
    });
    setItemHD('baked_potato', (ctx) => {
      ctx.save();
      ctx.translate(16, 16);
      ctx.rotate(-0.2);
      ctx.fillStyle = '#542e0f';
      ctx.beginPath(); ctx.ellipse(0, 0.6, 11.8, 8.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#995b22';
      ctx.beginPath(); ctx.ellipse(0, 0, 10.5, 7.4, 0, 0, Math.PI * 2); ctx.fill();
      // Melted golden butter cross-slice + crispy baked skin highlights
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.ellipse(-1, -1.5, 6.4, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(-4, -3, 6, 2);
      ctx.fillStyle = '#47250b';
      ctx.fillRect(5, 2, 2, 1.5);
      ctx.restore();
    });
    setItemHD('melon_slice', (ctx) => {
      ctx.beginPath(); ctx.arc(16, 14, 12.2, 0.2 * Math.PI, 0.8 * Math.PI); ctx.lineWidth = 4.2; ctx.strokeStyle = '#1f5c17'; ctx.stroke();
      ctx.beginPath(); ctx.arc(16, 14, 10, 0.22 * Math.PI, 0.78 * Math.PI); ctx.lineWidth = 2.6; ctx.strokeStyle = '#b4f272'; ctx.stroke();
      ctx.fillStyle = '#eb3142';
      ctx.beginPath();
      ctx.moveTo(6.8, 17);
      ctx.lineTo(16, 6.5);
      ctx.lineTo(25.2, 17);
      ctx.quadraticCurveTo(16, 24.5, 6.8, 17);
      ctx.fill();
      ctx.fillStyle = '#ff8a96';
      ctx.fillRect(14, 9.5, 3, 5);
      ctx.fillStyle = '#241c1a';
      ctx.fillRect(12, 16, 2, 2);
      ctx.fillRect(18, 16, 2, 2);
      ctx.fillRect(15, 13, 2, 2);
    });
    setItemHD('bread', (ctx) => {
      // Warm artisan golden-baked loaf with scored wheat-flour crust
      ctx.save();
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath(); ctx.ellipse(16, 18.5, 12.5, 7.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9862c';
      ctx.beginPath(); ctx.ellipse(16, 16.5, 11.8, 6.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2bc5a';
      ctx.beginPath(); ctx.ellipse(15.5, 14.2, 9.5, 3.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8f5212';
      ctx.fillRect(9, 13, 2, 4);
      ctx.fillRect(15, 12.5, 2, 4.5);
      ctx.fillRect(21, 13, 2, 4);
      ctx.fillStyle = '#fff5cc';
      ctx.fillRect(11, 12.5, 3, 1.5);
      ctx.fillRect(17, 12.2, 3, 1.5);
      ctx.restore();
    });
    const drawMeat = (id: string, body: string, hi: string, bone: string) =>
      set(id, (ctx) => {
        ctx.fillStyle = body;
        ctx.fillRect(3, 5, 10, 7);
        ctx.fillRect(4, 4, 8, 9);
        ctx.fillStyle = hi;
        ctx.fillRect(5, 6, 5, 3);
        ctx.fillStyle = bone;
        ctx.fillRect(9, 8, 3, 2);
      });
    drawMeat('raw_beef', '#bd2b2b', '#e66363', '#f2e8e8');
    drawMeat('cooked_beef', '#5e3319', '#8a502c', '#d1aa88');
    drawMeat('raw_pork', '#e88b8b', '#f7b5b5', '#ffdcdc');
    drawMeat('cooked_pork', '#8f5932', '#bd8053', '#e8c4a0');
    drawMeat('raw_chicken', '#ebbfa7', '#ffdcc9', '#ffffff');
    drawMeat('cooked_chicken', '#a86728', '#d48d44', '#f0dec9');
    drawMeat('rotten_flesh', '#5f7333', '#8c533e', '#a39d82');

    // Bow & Arrow
    set('bow', (ctx) => {
      ctx.fillStyle = '#7a4d22';
      ctx.fillRect(10, 2, 2, 3);
      ctx.fillRect(11, 5, 2, 6);
      ctx.fillRect(10, 11, 2, 3);
      ctx.fillRect(8, 2, 2, 2);
      ctx.fillRect(8, 12, 2, 2);
      ctx.fillStyle = '#dedede';
      ctx.fillRect(7, 3, 1, 10);
    });
    set('arrow', (ctx) => {
      ctx.fillStyle = '#7c552d';
      for (let i = 0; i < 9; i++) ctx.fillRect(3 + i, 12 - i, 1, 1);
      ctx.fillStyle = '#a8aeb5';
      ctx.fillRect(10, 2, 4, 2);
      ctx.fillRect(12, 2, 2, 4);
      ctx.fillStyle = '#f5f5f5';
      ctx.fillRect(2, 11, 3, 3);
    });

    // Tools by tier
    const tiers: { id: string; base: string; hi: string; dark: string }[] = [
      { id: 'wood', base: '#a3713a', hi: '#c99357', dark: '#5e3c18' },
      { id: 'stone', base: '#8c8d91', hi: '#babbc0', dark: '#4d4e52' },
      { id: 'iron', base: '#d4d8dc', hi: '#ffffff', dark: '#757a80' },
      { id: 'gold', base: '#f5c52b', hi: '#fff494', dark: '#9c6e0e' },
      { id: 'diamond', base: '#28d7e0', hi: '#b5fdff', dark: '#0e7880' },
    ];
    for (const t of tiers) {
      set(`${t.id}_pickaxe`, drawTool('pickaxe', t.base, t.hi, t.dark));
      set(`${t.id}_axe`, drawTool('axe', t.base, t.hi, t.dark));
      set(`${t.id}_shovel`, drawTool('shovel', t.base, t.hi, t.dark));
      set(`${t.id}_hoe`, drawTool('hoe', t.base, t.hi, t.dark));
      set(`${t.id}_sword`, drawTool('sword', t.base, t.hi, t.dark));
    }

    // Utility items & new basic recipes
    set('paper', (ctx) => {
      ctx.fillStyle = '#dedad0';
      ctx.fillRect(3, 4, 10, 9);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, 3, 9, 9);
      ctx.fillStyle = '#c4bfb3';
      ctx.fillRect(5, 6, 6, 1);
      ctx.fillRect(5, 8, 5, 1);
    });
    set('book', (ctx) => {
      ctx.fillStyle = '#733b19';
      ctx.fillRect(3, 3, 10, 11);
      ctx.fillStyle = '#995328';
      ctx.fillRect(4, 2, 9, 10);
      ctx.fillStyle = '#f2ede4';
      ctx.fillRect(5, 11, 8, 2);
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(4, 2, 1, 10);
    });
    set('bone_meal', (ctx) => drawDust(ctx, '#e8e4da', '#ffffff'));
    setItemHD('melon_seeds', (ctx) => {
      const seeds: [number, number, number][] = [
        [8.5, 12.5, -0.4],
        [18.5, 9, 0.3],
        [22.5, 20, -0.35],
        [11, 22.5, 0.45],
        [16, 16, 0.1],
      ];
      for (const [sx, sy, rot] of seeds) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.fillStyle = '#140e08';
        ctx.beginPath(); ctx.ellipse(0, 0.2, 4.1, 2.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#4f3a25';
        ctx.beginPath(); ctx.ellipse(-0.2, -0.2, 2.8, 1.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#a38768';
        ctx.fillRect(-1.5, -1, 2.2, 1);
        ctx.restore();
      }
    });
    setItemHD('golden_apple', (ctx) => {
      ctx.fillStyle = '#6b4723';
      ctx.fillRect(15, 4, 2, 5);
      ctx.fillStyle = '#d99e14';
      ctx.beginPath(); ctx.ellipse(20.5, 6, 4.8, 2.2, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(18.5, 5, 3, 1.3);
      const grad = ctx.createRadialGradient(12.5, 13, 2, 16, 17, 11.5);
      grad.addColorStop(0, '#fff7ad');
      grad.addColorStop(0.45, '#facc15');
      grad.addColorStop(1, '#9c6808');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(16, 17.5, 10.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(11.5, 12.5, 2.2, 3.6, -0.35, 0, Math.PI * 2); ctx.fill();
    });
    set('shears', (ctx) => {
      ctx.fillStyle = '#a3a8ad';
      ctx.fillRect(3, 9, 4, 4);
      ctx.fillRect(9, 9, 4, 4);
      ctx.fillStyle = '#d6d9db';
      ctx.fillRect(4, 5, 3, 5);
      ctx.fillRect(9, 5, 3, 5);
      ctx.fillRect(6, 3, 4, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 4, 2, 1);
    });
    set('bucket', (ctx) => {
      ctx.fillStyle = '#6e7378';
      ctx.fillRect(3, 4, 10, 9);
      ctx.fillRect(4, 13, 8, 2);
      ctx.fillStyle = '#cfd4d8';
      ctx.fillRect(4, 5, 8, 8);
      ctx.fillStyle = '#2b2d30';
      ctx.fillRect(4, 5, 8, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 7, 2, 5);
    });
    set('milk_bucket', (ctx) => {
      ctx.fillStyle = '#6e7378';
      ctx.fillRect(3, 4, 10, 9);
      ctx.fillRect(4, 13, 8, 2);
      ctx.fillStyle = '#cfd4d8';
      ctx.fillRect(4, 5, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, 5, 8, 3);
      ctx.fillRect(5, 8, 2, 4);
    });
    set('water_bucket', (ctx) => {
      ctx.fillStyle = '#6e7378';
      ctx.fillRect(3, 4, 10, 9);
      ctx.fillRect(4, 13, 8, 2);
      ctx.fillStyle = '#cfd4d8';
      ctx.fillRect(4, 5, 8, 8);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(4, 5, 8, 3);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(4, 5, 8, 2);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(5, 5, 4, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 8, 2, 4);
    });
    setItemHD('boiled_water_cup', (ctx) => {
      // Crystal clear glass cup filled with warm boiled sparkling water + gentle steam curls
      ctx.fillStyle = 'rgba(186, 230, 253, 0.4)';
      ctx.fillRect(9, 10, 14, 17);
      // Clean boiled sky-blue water fill
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(10, 15, 12, 11);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(10, 15, 12, 3);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(11, 15, 9, 1);
      // Glass rim & heavy bottom
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(9, 9, 14, 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(10, 26, 12, 3);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.fillRect(11, 11, 2, 14);
      // Gentle warm steam wisps above rim
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.fillRect(12, 4, 2, 4);
      ctx.fillRect(18, 3, 2, 5);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.6)';
      ctx.fillRect(15, 6, 2, 3);
    });
    set('compass', (ctx) => {
      ctx.fillStyle = '#5c6166';
      ctx.fillRect(3, 4, 10, 8);
      ctx.fillRect(4, 3, 8, 10);
      ctx.fillStyle = '#d8dce0';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#1f2224';
      ctx.fillRect(5, 5, 6, 6);
      ctx.fillStyle = '#e02828';
      ctx.fillRect(7, 5, 2, 3);
      ctx.fillStyle = '#f2ede4';
      ctx.fillRect(7, 8, 2, 3);
    });
    set('clock', (ctx) => {
      ctx.fillStyle = '#9c6e0e';
      ctx.fillRect(3, 4, 10, 8);
      ctx.fillRect(4, 3, 8, 10);
      ctx.fillStyle = '#f5c52b';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#2e64b8';
      ctx.fillRect(5, 5, 6, 3);
      ctx.fillStyle = '#1c1d24';
      ctx.fillRect(5, 8, 6, 3);
      ctx.fillStyle = '#ffdf4d';
      ctx.fillRect(7, 5, 2, 2);
    });
    set('flint', (ctx) => {
      ctx.fillStyle = '#1b1d22';
      ctx.fillRect(4, 5, 8, 8);
      ctx.fillRect(6, 3, 5, 10);
      ctx.fillStyle = '#383c45';
      ctx.fillRect(5, 5, 6, 7);
      ctx.fillRect(7, 4, 3, 8);
      ctx.fillStyle = '#626875';
      ctx.fillRect(7, 4, 2, 4);
      ctx.fillRect(5, 7, 2, 3);
    });
    set('flint_and_steel', (ctx) => {
      // Curved iron striker (C-shape)
      ctx.fillStyle = '#5c626b';
      ctx.fillRect(7, 3, 6, 2);
      ctx.fillRect(11, 5, 2, 6);
      ctx.fillRect(8, 11, 5, 2);
      ctx.fillStyle = '#d8dee6';
      ctx.fillRect(8, 3, 4, 2);
      ctx.fillRect(11, 5, 2, 5);
      ctx.fillRect(9, 11, 3, 1);
      // Dark flint piece on left
      ctx.fillStyle = '#252830';
      ctx.fillRect(3, 6, 4, 6);
      ctx.fillRect(4, 5, 3, 7);
      ctx.fillStyle = '#575d69';
      ctx.fillRect(4, 6, 2, 4);
      // Warm orange spark highlight
      ctx.fillStyle = '#ff8c24';
      ctx.fillRect(7, 7, 2, 2);
      ctx.fillStyle = '#ffe56b';
      ctx.fillRect(7, 7, 1, 1);
    });
    setItemHD('magic_hammer', (ctx) => {
      // Enchanted Golden-Diamond Architect's Magic Hammer (32x32 HD)
      // Golden wood handle with diamond pommel
      ctx.fillStyle = '#593315';
      for (let i = 0; i < 16; i++) ctx.fillRect(6 + i, 24 - i, 3.5, 3.5);
      ctx.fillStyle = '#8f5928';
      for (let i = 0; i < 15; i++) ctx.fillRect(7 + i, 23 - i, 2, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(4, 25, 4, 4);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(5, 25, 2, 2);
      // Ornate heavy hammer head with gold trim & glowing cyan star core
      ctx.save();
      ctx.translate(21, 11);
      ctx.rotate(-0.78);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-10, -6, 20, 11);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-9, -5, 18, 9);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-9, -5, 3, 9);
      ctx.fillRect(6, -5, 3, 9);
      ctx.fillRect(-4, -6, 8, 2);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(-3, -3, 6, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, -2, 3, 3);
      ctx.restore();
      // Magical sparkles around the hammer
      ctx.fillStyle = '#fde047';
      ctx.fillRect(6, 7, 2, 2);
      ctx.fillRect(26, 20, 2, 2);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(26, 4, 2, 3);
      ctx.fillRect(25, 5, 4, 1);
    });
    set('fishing_rod', (ctx) => {
      // Diagonal wooden rod
      ctx.fillStyle = '#5c3a1e';
      ctx.fillRect(2, 12, 3, 3);
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(4, 10, 3, 3);
      ctx.fillRect(6, 8, 3, 3);
      ctx.fillRect(8, 6, 3, 3);
      ctx.fillStyle = '#b07b48';
      ctx.fillRect(10, 4, 3, 3);
      ctx.fillRect(12, 2, 2, 2);
      // Fishing line & cute red/white bobber
      ctx.fillStyle = '#e6eef5';
      ctx.fillRect(13, 4, 1, 7);
      ctx.fillStyle = '#e03131';
      ctx.fillRect(12, 10, 3, 2);
      ctx.fillStyle = '#f8f9fa';
      ctx.fillRect(12, 12, 3, 2);
    });
    set('kite', (ctx) => {
      // Wooden cross frame
      ctx.fillStyle = '#785028';
      ctx.fillRect(7, 1, 2, 11);
      ctx.fillRect(2, 5, 12, 2);
      // Colorful 4-panel diamond kite
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(5, 2, 3, 3);
      ctx.fillRect(6, 1, 2, 1);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(8, 2, 3, 3);
      ctx.fillRect(8, 1, 2, 1);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(4, 6, 4, 3);
      ctx.fillRect(6, 9, 2, 2);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(8, 6, 4, 3);
      ctx.fillRect(8, 9, 2, 2);
      // Specular center knot
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(7, 5, 2, 2);
      // Fluttering string & colorful tail bows
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(7, 11, 1, 2);
      ctx.fillRect(6, 13, 1, 2);
      ctx.fillRect(8, 14, 1, 2);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(5, 12, 2, 1);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(8, 13, 2, 1);
    });
    set('headphones', (ctx) => {
      // Sleek dark headband arch
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(4, 2, 8, 2);
      ctx.fillRect(3, 3, 2, 6);
      ctx.fillRect(11, 3, 2, 6);
      // Soft top cushion highlight
      ctx.fillStyle = '#475569';
      ctx.fillRect(5, 2, 6, 1);
      // Left & right earcup housings
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(2, 7, 3, 6);
      ctx.fillRect(11, 7, 3, 6);
      // Vibrant cyan outer LED rings
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(2, 8, 1, 4);
      ctx.fillRect(13, 8, 1, 4);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(2, 9, 1, 1);
      ctx.fillRect(13, 9, 1, 1);
      // Soft ear cushions
      ctx.fillStyle = '#64748b';
      ctx.fillRect(4, 8, 1, 4);
      ctx.fillRect(11, 8, 1, 4);
    });
    set('phone', (ctx) => {
      // Outer metallic smartphone chassis
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(4, 1, 8, 14);
      ctx.fillStyle = '#475569';
      ctx.fillRect(5, 1, 6, 1);
      // Illuminated music app screen
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(5, 3, 6, 10);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(5, 3, 6, 3);
      // Cute white music note icon on screen
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(7, 5, 1, 5);
      ctx.fillRect(7, 5, 3, 1);
      ctx.fillRect(9, 5, 1, 4);
      ctx.fillRect(6, 9, 2, 2);
      ctx.fillRect(8, 8, 2, 2);
      // Home bar & tiny speaker slot
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(7, 2, 2, 1);
      ctx.fillRect(6, 13, 4, 1);
    });
    set('fishing_bait', (ctx) => {
      // Cute pink earthworm bait
      ctx.fillStyle = '#f783ac';
      ctx.fillRect(3, 9, 4, 3);
      ctx.fillRect(6, 6, 4, 4);
      ctx.fillRect(9, 4, 4, 4);
      ctx.fillStyle = '#fcc2d7';
      ctx.fillRect(4, 9, 2, 1);
      ctx.fillRect(7, 6, 2, 1);
      ctx.fillRect(10, 4, 2, 1);
      ctx.fillStyle = '#c2255c';
      ctx.fillRect(11, 5, 1, 1);
      ctx.fillRect(5, 10, 2, 1);
    });
    set('pinecone', (ctx) => {
      // Cute layered brown spruce pinecone
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(6, 2, 4, 2);
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillRect(5, 12, 6, 2);
      ctx.fillStyle = '#8c5a2b';
      ctx.fillRect(5, 4, 3, 2);
      ctx.fillRect(9, 4, 2, 2);
      ctx.fillRect(4, 7, 3, 2);
      ctx.fillRect(8, 7, 3, 2);
      ctx.fillRect(5, 10, 3, 2);
      ctx.fillRect(9, 10, 2, 2);
      ctx.fillStyle = '#b07d4f';
      ctx.fillRect(6, 4, 2, 1);
      ctx.fillRect(5, 7, 2, 1);
      ctx.fillRect(9, 7, 1, 1);
      ctx.fillRect(6, 10, 2, 1);
    });
    set('raw_fish', (ctx) => {
      // Fresh cyan chibi fish
      ctx.fillStyle = '#0c8599';
      ctx.fillRect(4, 5, 8, 6);
      ctx.fillRect(11, 4, 3, 8);
      ctx.fillRect(2, 7, 3, 3);
      ctx.fillStyle = '#22b8cf';
      ctx.fillRect(5, 6, 6, 4);
      ctx.fillRect(12, 5, 1, 6);
      ctx.fillStyle = '#99e9f2';
      ctx.fillRect(6, 6, 4, 2);
      ctx.fillStyle = '#1f2224';
      ctx.fillRect(5, 7, 1, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 6, 1, 1);
    });
    set('cooked_fish', (ctx) => {
      // Golden crispy roasted fish
      ctx.fillStyle = '#8c4414';
      ctx.fillRect(4, 5, 8, 6);
      ctx.fillRect(11, 4, 3, 8);
      ctx.fillRect(2, 7, 3, 3);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(5, 6, 6, 4);
      ctx.fillRect(12, 5, 1, 6);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(6, 6, 4, 2);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(7, 6, 1, 4);
      ctx.fillRect(9, 6, 1, 4);
      ctx.fillStyle = '#1f2224';
      ctx.fillRect(5, 7, 1, 1);
    });

    // Armor by tier
    const armors: { id: string; base: string; hi: string; dark: string }[] = [
      { id: 'leather', base: '#9e5c2c', hi: '#c47b43', dark: '#542d12' },
      { id: 'iron', base: '#d4d8dc', hi: '#ffffff', dark: '#70757a' },
      { id: 'gold', base: '#f5c52b', hi: '#fff59c', dark: '#96680a' },
      { id: 'diamond', base: '#28d7e0', hi: '#b0fcff', dark: '#0f737a' },
    ];
    for (const a of armors) {
      set(`${a.id}_helmet`, drawArmor('helmet', a.base, a.hi, a.dark));
      set(`${a.id}_chestplate`, drawArmor('chestplate', a.base, a.hi, a.dark));
      set(`${a.id}_leggings`, drawArmor('leggings', a.base, a.hi, a.dark));
      set(`${a.id}_boots`, drawArmor('boots', a.base, a.hi, a.dark));
    }

    // Raincoat (bright yellow hooded waterproof poncho)
    set('raincoat', (ctx) => {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(4, 2, 8, 3);
      ctx.fillRect(2, 4, 12, 9);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(5, 2, 6, 3);
      ctx.fillRect(3, 5, 10, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(4, 5, 4, 6);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(3, 11, 10, 2);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(7, 6, 2, 1);
      ctx.fillRect(7, 9, 2, 1);
    });

    // Warm winter coat (cozy red parka with fluffy white fur trim)
    set('warm_coat', (ctx) => {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(2, 3, 12, 11);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(3, 4, 10, 9);
      ctx.fillStyle = '#f87171';
      ctx.fillRect(4, 5, 4, 6);
      // Fluffy white fur collar & bottom hem
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(4, 2, 8, 3);
      ctx.fillRect(3, 12, 10, 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(7, 6, 2, 5);
    });

    // Cooling coat (icy cyan-white breathable vest with blue cooling vents)
    set('cooling_coat', (ctx) => {
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(2, 3, 12, 11);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(3, 4, 10, 9);
      ctx.fillStyle = '#f0f9ff';
      ctx.fillRect(4, 2, 8, 3);
      ctx.fillRect(7, 5, 2, 8);
      // Side cooling vent packs
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(4, 6, 2, 5);
      ctx.fillRect(10, 6, 2, 5);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(3, 12, 10, 2);
    });
  }

  getBlock(id: BlockId): HTMLCanvasElement | undefined {
    return this.blocks.get(id);
  }

  getWall(id: WallId): HTMLCanvasElement | undefined {
    return this.walls.get(id);
  }

  /** Returns the decoded PNG sprite-sheet image & rect for immune-to-eviction rendering on mobile GPUs. */
  getBlockAtlasSprite(id: BlockId): { img: HTMLImageElement; rect: AtlasRect } | null {
    if (!this.atlasReady || !this.atlasImg || !this.atlasImg.complete || this.atlasImg.naturalWidth === 0) return null;
    const rect = this.blockAtlasRects.get(id);
    if (!rect) return null;
    return { img: this.atlasImg, rect };
  }

  getWallAtlasSprite(id: WallId): { img: HTMLImageElement; rect: AtlasRect } | null {
    if (!this.atlasReady || !this.atlasImg || !this.atlasImg.complete || this.atlasImg.naturalWidth === 0) return null;
    const rect = this.wallAtlasRects.get(id);
    if (!rect) return null;
    return { img: this.atlasImg, rect };
  }

  getItemCanvas(itemId: string, blockId?: BlockId): HTMLCanvasElement | undefined {
    const custom = this.items.get(itemId);
    if (custom) return custom;
    if (blockId !== undefined) return this.blocks.get(blockId);
    return undefined;
  }
}

export const textures = new TextureAtlas();

import { audio } from './audio';
import { BLOCK_DEFS, ITEM_DEFS, VILLAGER_PROFESSION_LABELS } from './data';
import { getHousePresetMeta } from './houseBuilder';
import {
  getBabyAnimalRenderScale,
  getFireflyDensityForBiome,
  getMobDisplayName,
  getSkyCloudProfile,
  getWeatherWindVector,
  isAuroraNight,
  isSpringTetActive,
  LAND_ANIMAL_KINDS,
  shouldRenderStarryNightSky,
  shouldSpawnNightFireflies,
  shouldVillagerWearWarmCoat,
  TAME_CONFIG,
} from './rules';
import { textures } from './textures';
import { WeatherParticleSystem } from './weather';
import {
  BearCacheEntry,
  AiBotState,
  BiomeType,
  BlockId,
  CharacterAppearance,
  CharacterEmote,
  CharacterExpression,
  DEFAULT_CHARACTER_APPEARANCE,
  DimensionId,
  DroppedItem,
  FallingTreeEntity,
  FishingMinigameState,
  FloatingText,
  HousePresetId,
  MobEntity,
  normalizeCharacterAppearance,
  Particle,
  PlayerState,
  Projectile,
  RegionalWeatherKind,
  RemotePlayerState,
  Season,
  TILE_SIZE,
  WallId,
  WORLD_H,
  WORLD_W,
  WorldData,
} from './types';

export interface RenderContextState {
  world: WorldData;
  player: PlayerState;
  mobs: MobEntity[];
  drops: DroppedItem[];
  projectiles: Projectile[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  camX: number; // world tile center
  camY: number;
  shakeX: number;
  shakeY: number;
  day?: number;
  timeOfDay: number; // 0..1
  season: Season;
  weather: RegionalWeatherKind;
  regionalWeather?: RegionalWeatherKind;
  lightningFlash: number;
  elapsed: number;
  dt?: number;
  shelterFactor?: number;
  targetTile: { x: number; y: number; inRange: boolean; inMineRange?: boolean } | null;
  miningTile: { x: number; y: number; progress: number } | null;
  showHudReticle: boolean;
  nearbyVillagerId: number | null;
  isDeepPit: boolean;
  eatProgress?: number;
  drinkProgress?: number;
  sleepOverlay?: number; // 0..1 active sleep progress (keeps sky transition visible)
  fallingTrees?: FallingTreeEntity[];
  dimension?: DimensionId;
  remotePlayers?: RemotePlayerState[];
  fishing?: FishingMinigameState | null;
  bowAim?: { active: boolean; charge: number; angle: number; originX: number; originY: number } | null;
  ignitedTnts?: Array<{ id: number; x: number; y: number; timer: number }>;
  selectedHousePreset?: HousePresetId;
  aiBot?: AiBotState | null;
  postRainRainbowTimer?: number;
  ridingMobId?: number | null;
  kiteFlying?: boolean;
  kiteHeight?: number;
  springFireworks?: Array<{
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
  }>;
}

const ARMOR_COLORS: Record<string, { main: string; hi: string }> = {
  leather: { main: '#9e5c2c', hi: '#c98249' },
  iron: { main: '#ced4d9', hi: '#f2f6f7' },
  gold: { main: '#f2be22', hi: '#fff18c' },
  diamond: { main: '#2ad6de', hi: '#a6fcff' },
  raincoat: { main: '#facc15', hi: '#fef08a' },
  warm_coat: { main: '#dc2626', hi: '#f8fafc' },
  cooling_coat: { main: '#38bdf8', hi: '#e0f2fe' },
  headphones: { main: '#1e293b', hi: '#38bdf8' },
};

const DARK_SHADES = Array.from({ length: 17 }, (_, i) => `rgba(14, 12, 22, ${(i / 16 * 0.78).toFixed(2)})`);

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(lerp(c1[0], c2[0], k));
  const g = Math.round(lerp(c1[1], c2[1], k));
  const b = Math.round(lerp(c1[2], c2[2], k));
  return `rgb(${r},${g},${b})`;
}

export function getDaylightLevel(timeOfDay: number): number {
  // 0.0 = dawn (0.4), 0.25 = noon (1.0), 0.5 = dusk (0.45), 0.75 = midnight (0.14)
  const wave = Math.sin(timeOfDay * Math.PI * 2);
  if (wave >= 0) {
    return 0.42 + wave * 0.58;
  }
  return Math.max(0.14, 0.42 + wave * 0.28);
}

export class WorldRenderer {
  private lightBuf = new Float32Array(0);
  private torchGlow: HTMLCanvasElement | null = null;
  private netherGlow: HTMLCanvasElement | null = null;
  private endGlow: HTMLCanvasElement | null = null;
  private fireflyGlow: HTMLCanvasElement | null = null;
  private fireflySurfCache = new Map<number, number>();
  private fireflyCacheWorldRef: WorldData | null = null;
  private fireflyCacheWorldW = 0;
  private roundedLeafCache = new Map<BlockId, HTMLCanvasElement>();
  private weatherFx = new WeatherParticleSystem();
  private moonCanvas: HTMLCanvasElement | null = null;
  private cloudCanvases: HTMLCanvasElement[] | null = null;

  /** Pre-renders a realistic cratered lunar sphere texture once for photographic rendering. */
  private getMoonCanvas(): HTMLCanvasElement {
    if (this.moonCanvas) return this.moonCanvas;
    const size = 192;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d')!;
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.44;

    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.clip();

    // Base pearlescent lunar regolith sphere with soft limb darkening
    const baseGrad = g.createRadialGradient(cx - r * 0.28, cy - r * 0.26, r * 0.08, cx, cy, r * 1.06);
    baseGrad.addColorStop(0, '#fcfdff');
    baseGrad.addColorStop(0.45, '#e8eef5');
    baseGrad.addColorStop(0.78, '#c5cfdd');
    baseGrad.addColorStop(1, '#8c99ad');
    g.fillStyle = baseGrad;
    g.fillRect(0, 0, size, size);

    // Lunar maria (soft dark basaltic plains for unmistakable real-moon silhouette)
    const maria: [number, number, number, number, number, number][] = [
      [-0.28, -0.18, 0.34, 0.28, -0.35, 0.26], // Oceanus Procellarum
      [-0.08, -0.26, 0.24, 0.20, 0.2, 0.22],   // Mare Imbrium
      [0.24, -0.18, 0.19, 0.17, 0.15, 0.24],   // Mare Serenitatis
      [0.32, 0.06, 0.21, 0.16, -0.2, 0.27],    // Mare Tranquillitatis
      [0.12, 0.22, 0.17, 0.12, 0.4, 0.18],     // Mare Nectaris
      [-0.22, 0.22, 0.20, 0.14, 0.1, 0.20],    // Mare Humorum
      [0.02, -0.02, 0.16, 0.14, -0.1, 0.14],   // Sinus Aestuum
      [0.48, -0.04, 0.10, 0.11, 0.3, 0.22],    // Mare Crisium
    ];
    for (const [mx, my, rx, ry, rot, alpha] of maria) {
      g.save();
      g.translate(cx + mx * r, cy + my * r);
      g.rotate(rot);
      g.scale(1, ry / rx);
      const mg = g.createRadialGradient(0, 0, 0, 0, 0, rx * r);
      mg.addColorStop(0, `rgba(104, 114, 134, ${alpha})`);
      mg.addColorStop(0.55, `rgba(118, 128, 148, ${(alpha * 0.65).toFixed(2)})`);
      mg.addColorStop(1, 'rgba(130, 140, 160, 0)');
      g.fillStyle = mg;
      g.beginPath();
      g.arc(0, 0, rx * r, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // Subtle organic craters with shadow bowl & sunlit rim highlight
    let seed = 4219;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 48; i++) {
      const a = rnd() * Math.PI * 2;
      const dist = Math.sqrt(rnd()) * r * 0.86;
      const px = cx + Math.cos(a) * dist;
      const py = cy + Math.sin(a) * dist;
      const cr = 1.6 + rnd() * rnd() * 10.5;
      // Soft dark bowl shifted slightly toward top-left
      const cg = g.createRadialGradient(px - cr * 0.22, py - cr * 0.22, cr * 0.1, px, py, cr);
      cg.addColorStop(0, 'rgba(90, 98, 116, 0.28)');
      cg.addColorStop(0.72, 'rgba(110, 120, 138, 0.14)');
      cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = cg;
      g.beginPath();
      g.arc(px, py, cr, 0, Math.PI * 2);
      g.fill();
      // Delicate sunlit rim on opposite side
      if (cr > 3.2) {
        g.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        g.lineWidth = Math.max(0.7, cr * 0.11);
        g.beginPath();
        g.arc(px, py, cr * 0.88, -0.3, Math.PI * 0.72);
        g.stroke();
      }
    }

    // Ray crater (Tycho-like soft bright rays near southern hemisphere)
    const tx = cx - r * 0.1;
    const ty = cy + r * 0.56;
    const tyGlow = g.createRadialGradient(tx, ty, 0, tx, ty, r * 0.34);
    tyGlow.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
    tyGlow.addColorStop(0.25, 'rgba(240, 245, 255, 0.14)');
    tyGlow.addColorStop(1, 'rgba(240, 245, 255, 0)');
    g.fillStyle = tyGlow;
    g.beginPath();
    g.arc(tx, ty, r * 0.34, 0, Math.PI * 2);
    g.fill();

    // Very fine dusty micro-grain texture
    for (let i = 0; i < 420; i++) {
      const gx = cx + (rnd() * 2 - 1) * r;
      const gy = cy + (rnd() * 2 - 1) * r;
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(65,75,95,0.05)';
      g.fillRect(gx, gy, 1.4, 1.4);
    }

    // Soft feathered limb edge for natural atmospheric integration
    g.restore();
    this.moonCanvas = c;
    return c;
  }

  /** Pre-renders soft, misty photorealistic cloud sprites with feathered radial puffs. */
  private getCloudCanvases(): HTMLCanvasElement[] {
    if (this.cloudCanvases) return this.cloudCanvases;
    const list: HTMLCanvasElement[] = [];
    const shapes: Array<{ w: number; h: number; puffs: Array<[number, number, number]> }> = [
      {
        w: 360, h: 140,
        puffs: [
          [92, 86, 46], [134, 66, 56], [186, 54, 64], [236, 70, 52], [278, 86, 42],
          [160, 88, 50], [212, 88, 48], [62, 96, 32], [306, 94, 28],
        ],
      },
      {
        w: 320, h: 120,
        puffs: [
          [80, 74, 38], [126, 56, 48], [174, 52, 54], [220, 64, 46], [260, 78, 34],
          [148, 78, 44], [198, 78, 42],
        ],
      },
      {
        w: 420, h: 130,
        puffs: [
          [74, 82, 34], [122, 72, 44], [168, 60, 50], [214, 56, 56], [262, 64, 48],
          [312, 76, 38], [352, 84, 28], [192, 84, 44], [242, 84, 42],
        ],
      },
      {
        w: 280, h: 92, // Silky wispy high-altitude cloud
        puffs: [
          [60, 50, 26], [104, 44, 34], [148, 46, 38], [192, 48, 32], [230, 54, 22],
        ],
      },
    ];
    for (const s of shapes) {
      const c = document.createElement('canvas');
      c.width = s.w;
      c.height = s.h;
      const g = c.getContext('2d')!;
      // Cool mist underside
      for (const [px, py, pr] of s.puffs) {
        const ug = g.createRadialGradient(px, py + pr * 0.24, pr * 0.08, px, py + pr * 0.16, pr * 1.18);
        ug.addColorStop(0, 'rgba(196, 210, 232, 0.30)');
        ug.addColorStop(0.6, 'rgba(205, 218, 236, 0.14)');
        ug.addColorStop(1, 'rgba(210, 220, 238, 0)');
        g.fillStyle = ug;
        g.beginPath();
        g.ellipse(px, py + pr * 0.18, pr * 1.24, pr * 0.72, 0, 0, Math.PI * 2);
        g.fill();
      }
      // Billowing luminous sunlit cream-white top puffs
      for (const [px, py, pr] of s.puffs) {
        const tg = g.createRadialGradient(px - pr * 0.14, py - pr * 0.22, pr * 0.05, px, py, pr * 1.12);
        tg.addColorStop(0, 'rgba(255, 254, 252, 0.62)');
        tg.addColorStop(0.45, 'rgba(252, 250, 248, 0.34)');
        tg.addColorStop(0.78, 'rgba(244, 246, 252, 0.10)');
        tg.addColorStop(1, 'rgba(244, 246, 252, 0)');
        g.fillStyle = tg;
        g.beginPath();
        g.ellipse(px, py, pr * 1.15, pr * 0.78, 0, 0, Math.PI * 2);
        g.fill();
      }
      list.push(c);
    }
    this.cloudCanvases = list;
    return list;
  }

  private getRoundedLeaf(blockId: BlockId, tex: HTMLCanvasElement): HTMLCanvasElement {
    const cached = this.roundedLeafCache.get(blockId);
    if (cached) return cached;
    const size = TILE_SIZE + 3;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const lctx = c.getContext('2d')!;
    lctx.imageSmoothingEnabled = false;
    lctx.beginPath();
    lctx.roundRect(0, 0, size, size, TILE_SIZE * 0.34);
    lctx.clip();
    lctx.drawImage(tex, 0, 0, size, size);
    this.roundedLeafCache.set(blockId, c);
    return c;
  }

  private getPortalGlow(kind: 'nether' | 'end'): HTMLCanvasElement {
    const existing = kind === 'nether' ? this.netherGlow : this.endGlow;
    if (existing) return existing;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const gctx = c.getContext('2d')!;
    const grad = gctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    if (kind === 'nether') {
      grad.addColorStop(0, 'rgba(180, 60, 255, 0.28)');
      grad.addColorStop(1, 'rgba(180, 60, 255, 0)');
    } else {
      grad.addColorStop(0, 'rgba(69, 245, 210, 0.22)');
      grad.addColorStop(1, 'rgba(69, 245, 210, 0)');
    }
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 128, 128);
    if (kind === 'nether') this.netherGlow = c;
    else this.endGlow = c;
    return c;
  }

  private getTorchGlow(): HTMLCanvasElement {
    if (!this.torchGlow) {
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 160;
      const gctx = c.getContext('2d')!;
      const grad = gctx.createRadialGradient(80, 80, 4, 80, 80, 80);
      grad.addColorStop(0, 'rgba(255, 205, 95, 0.34)');
      grad.addColorStop(0.5, 'rgba(255, 170, 50, 0.14)');
      grad.addColorStop(1, 'rgba(255, 160, 40, 0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 160, 160);
      this.torchGlow = c;
    }
    return this.torchGlow;
  }

  private getFireflyGlow(): HTMLCanvasElement {
    if (!this.fireflyGlow) {
      const c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      const gctx = c.getContext('2d')!;
      const grad = gctx.createRadialGradient(24, 24, 1, 24, 24, 24);
      grad.addColorStop(0, 'rgba(255, 252, 170, 0.95)');
      grad.addColorStop(0.28, 'rgba(205, 255, 92, 0.48)');
      grad.addColorStop(0.65, 'rgba(134, 239, 172, 0.16)');
      grad.addColorStop(1, 'rgba(134, 239, 172, 0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 48, 48);
      this.fireflyGlow = c;
    }
    return this.fireflyGlow;
  }

  /** Clears derived offscreen canvas caches (called after Android Chrome fullscreen/background resume). */
  resetCaches() {
    this.roundedLeafCache.clear();
    this.torchGlow = null;
    this.netherGlow = null;
    this.endGlow = null;
    this.fireflyGlow = null;
    this.moonCanvas = null;
    this.cloudCanvases = null;
  }

  private drawBlockSprite(ctx: CanvasRenderingContext2D, tile: BlockId, dx: number, dy: number, dw: number, dh: number): boolean {
    const atlas = textures.getBlockAtlasSprite(tile);
    if (atlas) {
      ctx.drawImage(atlas.img, atlas.rect.x, atlas.rect.y, atlas.rect.w, atlas.rect.h, dx, dy, dw, dh);
      return true;
    }
    const tex = textures.getBlock(tile);
    if (tex) {
      ctx.drawImage(tex, dx, dy, dw, dh);
      return true;
    }
    return false;
  }

  private drawWallSprite(ctx: CanvasRenderingContext2D, wall: WallId, dx: number, dy: number, dw: number, dh: number): boolean {
    const atlas = textures.getWallAtlasSprite(wall);
    if (atlas) {
      ctx.drawImage(atlas.img, atlas.rect.x, atlas.rect.y, atlas.rect.w, atlas.rect.h, dx, dy, dw, dh);
      return true;
    }
    const wtex = textures.getWall(wall);
    if (wtex) {
      ctx.drawImage(wtex, dx, dy, dw, dh);
      return true;
    }
    return false;
  }

  render(ctx: CanvasRenderingContext2D, w: number, h: number, state: RenderContextState) {
    textures.init();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;

    const isNether = state.dimension === 'nether';
    const daylight = isNether ? 0.58 : getDaylightLevel(state.timeOfDay);
    const camTileX = Math.max(0, Math.min(state.world.width - 1, Math.floor(state.camX)));
    const camBiome = state.world.biomes[camTileX];
    const activeWeather: RegionalWeatherKind = isNether ? 'clear' : (state.regionalWeather ?? state.weather);
    this.drawSky(ctx, w, h, state.timeOfDay, daylight, state.camX, state.elapsed, state.season, activeWeather, isNether, camBiome, state.day ?? 1);

    const ts = TILE_SIZE;
    const ox = Math.round(w / 2 - state.camX * ts + state.shakeX);
    const oy = Math.round(h / 2 - state.camY * ts + state.shakeY);

    const worldW = state.world.width || WORLD_W;
    const worldH = state.world.height || WORLD_H;
    const minX = Math.max(0, Math.floor(-ox / ts) - 1);
    const maxX = Math.min(worldW - 1, Math.ceil((w - ox) / ts) + 1);
    const minY = Math.max(0, Math.floor(-oy / ts) - 1);
    const maxY = Math.min(worldH - 1, Math.ceil((h - oy) / ts) + 1);

    // Compute fast viewport light grid
    const pad = 6;
    const lMinX = Math.max(0, minX - pad);
    const lMaxX = Math.min(worldW - 1, maxX + pad);
    const lMinY = Math.max(0, minY - pad);
    const lMaxY = Math.min(worldH - 1, maxY + pad);
    const lw = lMaxX - lMinX + 1;
    const lh = lMaxY - lMinY + 1;
    if (this.lightBuf.length < lw * lh) {
      this.lightBuf = new Float32Array(lw * lh);
    }
    this.computeLight(state.world, lMinX, lMaxX, lMinY, lMaxY, lw, lh, daylight);

    // Parallax curved scenic mountain ranges (behind underground & trees)
    this.drawParallaxHills(ctx, w, h, state.camX, oy, daylight, isNether, camBiome, activeWeather);

    // Explicitly reset blend state before terrain tile pass
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;

    // Draw background walls + foreground tiles
    for (let y = minY; y <= maxY; y++) {
      const sy = oy + y * ts;
      const rowOffset = y * worldW;
      for (let x = minX; x <= maxX; x++) {
        const sx = ox + x * ts;
        const idx = rowOffset + x;
        const tile = (state.world.tiles[idx] ?? BlockId.AIR) as BlockId;
        const wall = (state.world.walls[idx] ?? WallId.NONE) as WallId;
        const light = this.lightBuf[(y - lMinY) * lw + (x - lMinX)];

        if (wall !== WallId.NONE && (tile === BlockId.AIR || (BLOCK_DEFS[tile]?.transparent ?? true))) {
          this.drawWallSprite(ctx, wall, sx, sy, ts, ts);
        }

        if (tile !== BlockId.AIR) {
          const tex = textures.getBlock(tile);
          const atlas = textures.getBlockAtlasSprite(tile);
          if (tex || atlas) {
            if (tile === BlockId.WATER) {
              const t = state.elapsed;
              const aboveSame = y > 0 && state.world.tiles[(y - 1) * worldW + x] === BlockId.WATER;
              const belowSame = y < state.world.height - 1 && state.world.tiles[(y + 1) * worldW + x] === BlockId.WATER;
              if (aboveSame) {
                // Underwater volume with subtle depth tint & gentle moving caustic shimmer ribbons
                ctx.save();
                ctx.globalAlpha = 0.88;
                this.drawBlockSprite(ctx, tile, sx, sy, ts, ts);
                ctx.fillStyle = belowSame ? 'rgba(12, 54, 112, 0.28)' : 'rgba(14, 74, 138, 0.16)';
                ctx.fillRect(sx, sy, ts, ts);
                const shA = 0.08 + 0.08 * Math.sin(t * 2.2 + x * 0.9 + y * 1.3);
                const shX = sx + ((x * 11 + t * 14) % Math.max(4, ts - 6));
                const shY = sy + Math.floor(ts * 0.25 + Math.sin(t * 1.9 + x + y) * 3);
                ctx.fillStyle = `rgba(186, 238, 255, ${shA.toFixed(3)})`;
                ctx.fillRect(shX, shY, Math.min(ts - (shX - sx), 8), 2);
                const ripY = sy + Math.floor(ts * 0.68 + Math.cos(t * 2.5 + x * 1.1) * 2.5);
                ctx.fillStyle = `rgba(125, 211, 252, ${(shA * 0.85).toFixed(3)})`;
                ctx.fillRect(sx + 2, ripY, ts - 4, 1.5);
                ctx.restore();
              } else {
                // Seamless multi-frequency undulating surface wave crest across neighboring water tiles
                const sampleWave = (wx: number) =>
                  Math.sin(t * 3.1 + wx * 1.05) * 2.3 +
                  Math.sin(t * 4.7 - wx * 1.85) * 1.05 +
                  Math.cos(t * 1.9 + wx * 0.55) * 0.85;
                const yL = sy + 4 + sampleWave(x);
                const yM = sy + 4 + sampleWave(x + 0.5);
                const yR = sy + 4 + sampleWave(x + 1);
                const topMin = Math.min(yL, yM, yR);

                ctx.save();
                ctx.beginPath();
                ctx.moveTo(sx, sy + ts + 0.5);
                ctx.lineTo(sx, yL);
                ctx.quadraticCurveTo(sx + ts * 0.5, yM + (yM - (yL + yR) * 0.5) * 0.8, sx + ts + 0.5, yR);
                ctx.lineTo(sx + ts + 0.5, sy + ts + 0.5);
                ctx.closePath();
                ctx.clip();

                ctx.globalAlpha = 0.9;
                this.drawBlockSprite(ctx, tile, sx, topMin, ts, ts - (topMin - sy) + 2);
                const wg = ctx.createLinearGradient(0, topMin, 0, sy + ts);
                wg.addColorStop(0, 'rgba(125, 226, 255, 0.36)');
                wg.addColorStop(0.35, 'rgba(34, 152, 224, 0.14)');
                wg.addColorStop(1, 'rgba(12, 68, 130, 0.32)');
                ctx.fillStyle = wg;
                ctx.fillRect(sx, topMin, ts + 0.5, sy + ts - topMin + 1);

                // Animated sparkling sunlight highlight streaks just under the wave crest
                const sp = 0.5 + 0.5 * Math.sin(t * 4.1 + x * 1.7);
                if (sp > 0.32) {
                  ctx.fillStyle = `rgba(240, 251, 255, ${(sp * 0.52).toFixed(3)})`;
                  const spW = ts * (0.28 + sp * 0.22);
                  const spX = sx + ((x * 7 + t * 18) % Math.max(4, ts - spW));
                  ctx.fillRect(spX, yM + 3, spW, 2);
                }
                ctx.restore();

                // Crisp translucent white foam crest riding the exact wave contour
                ctx.save();
                ctx.strokeStyle = 'rgba(232, 249, 255, 0.88)';
                ctx.lineWidth = Math.max(1.8, ts * 0.085);
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(sx, yL + 0.5);
                ctx.quadraticCurveTo(sx + ts * 0.5, yM + (yM - (yL + yR) * 0.5) * 0.8 + 0.5, sx + ts, yR + 0.5);
                ctx.stroke();

                // Secondary subtle seafoam glint trailing behind crest
                ctx.strokeStyle = 'rgba(186, 238, 255, 0.45)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(sx + 2, yL + 4);
                ctx.quadraticCurveTo(sx + ts * 0.5, yM + 3.5, sx + ts - 2, yR + 4);
                ctx.stroke();
                ctx.restore();
              }
            } else if (tile === BlockId.LAVA) {
              const wave = Math.sin(state.elapsed * 2.4 + x * 0.85) * 1.6;
              const aboveSame = y > 0 && state.world.tiles[(y - 1) * worldW + x] === BlockId.LAVA;
              const lavaY = aboveSame ? sy : sy + wave + 2;
              const lavaH = aboveSame ? ts : ts - wave - 2;
              this.drawBlockSprite(ctx, tile, sx, lavaY, ts, lavaH);
            } else {
              if (tile === BlockId.DOOR_CLOSED || tile === BlockId.DOOR_OPEN) {
                // Draw tall 2-block Minecraft door spanning cleanly up into the doorway
                this.drawBlockSprite(ctx, tile, sx, sy - ts * 0.9, ts, ts * 1.9);
              } else if (tile === BlockId.NETHER_PORTAL) {
                // Swirling animated Nether Portal membrane
                const swirl = Math.sin(state.elapsed * 5.2 + x * 1.1 + y * 0.7);
                const pulse = 0.72 + 0.24 * Math.sin(state.elapsed * 3.8 + y * 0.6);
                ctx.save();
                ctx.globalAlpha = pulse;
                this.drawBlockSprite(ctx, tile, sx, sy, ts, ts);
                ctx.fillStyle = `rgba(186, 68, 255, ${(0.28 + 0.16 * swirl).toFixed(2)})`;
                ctx.fillRect(sx, sy, ts, ts);
                const bandY = sy + ((state.elapsed * 26 + y * 9 + x * 5) % ts);
                ctx.fillStyle = 'rgba(248, 198, 255, 0.55)';
                ctx.fillRect(sx + 2, bandY, ts - 4, 3);
                ctx.restore();
                const gr = ts * 1.5;
                ctx.drawImage(this.getPortalGlow('nether'), sx + ts * 0.5 - gr, sy + ts * 0.5 - gr, gr * 2, gr * 2);
              } else if (tile === BlockId.END_PORTAL) {
                // Deep cosmic shimmering End Portal
                ctx.fillStyle = '#050812';
                ctx.fillRect(sx, sy, ts, ts);
                const t = state.elapsed;
                for (let si = 0; si < 5; si++) {
                  const px = sx + ((x * 13 + si * 9 + t * (10 + si * 3)) % (ts - 2));
                  const py = sy + ((y * 17 + si * 11 + Math.sin(t * 2 + si + x) * 4 + ts) % (ts - 2));
                  ctx.fillStyle = si % 2 === 0 ? '#45f5d2' : si === 3 ? '#ffffff' : '#b270ff';
                  ctx.fillRect(px, py, 2, 2);
                }
                const gr = ts * 1.4;
                ctx.drawImage(this.getPortalGlow('end'), sx + ts * 0.5 - gr, sy + ts * 0.5 - gr, gr * 2, gr * 2);
              } else if (
                tile === BlockId.OAK_LEAVES ||
                tile === BlockId.BIRCH_LEAVES ||
                tile === BlockId.SPRUCE_LEAVES ||
                tile === BlockId.ACACIA_LEAVES ||
                tile === BlockId.CHERRY_LEAVES ||
                tile === BlockId.DARK_OAK_LEAVES ||
                tile === BlockId.MANGROVE_LEAVES
              ) {
                // Fast cached rounded wind-swaying leaf cluster (no per-tile clip path allocations!)
                const stormBoost =
                  activeWeather === 'thunder' || activeWeather === 'monsoon' || activeWeather === 'blizzard'
                    ? 2.4
                    : activeWeather === 'sandstorm'
                      ? 2.2
                      : activeWeather === 'rain' || activeWeather === 'rainbow_shower'
                        ? 1.65
                        : activeWeather === 'snow' || activeWeather === 'blossom_breeze'
                          ? 1.3
                          : 1;
                const swayX =
                  Math.sin(state.elapsed * (2.1 * stormBoost) + x * 0.65 + y * 0.35) * (1.8 * stormBoost) +
                  (activeWeather === 'thunder' || activeWeather === 'monsoon' || activeWeather === 'blizzard'
                    ? -2.2
                    : activeWeather === 'sandstorm'
                      ? 2.0
                      : activeWeather === 'rain'
                        ? -1.0
                        : 0);
                const swayY = Math.cos(state.elapsed * (1.5 * stormBoost) + x * 0.5) * (0.7 * stormBoost);
                if (atlas) {
                  ctx.save();
                  ctx.beginPath();
                  ctx.roundRect(sx + swayX - 1.5, sy + swayY - 1.5, ts + 3, ts + 3, ts * 0.34);
                  ctx.clip();
                  ctx.drawImage(atlas.img, atlas.rect.x, atlas.rect.y, atlas.rect.w, atlas.rect.h, sx + swayX - 1.5, sy + swayY - 1.5, ts + 3, ts + 3);
                  ctx.restore();
                } else if (tex) {
                  ctx.drawImage(this.getRoundedLeaf(tile, tex), sx + swayX - 1.5, sy + swayY - 1.5, ts + 3, ts + 3);
                }
              } else if (
                tile === BlockId.TALL_GRASS ||
                tile === BlockId.FLOWER_RED ||
                tile === BlockId.FLOWER_YELLOW ||
                tile === BlockId.WHEAT_0 ||
                tile === BlockId.WHEAT_1 ||
                tile === BlockId.WHEAT_2 ||
                tile === BlockId.WHEAT_3 ||
                tile === BlockId.CARROT_CROP ||
                tile === BlockId.POTATO_CROP ||
                (tile === BlockId.SAPLING && (state.world.saplingGrowth?.[`${x},${y}`]?.stage ?? 0) === 0)
              ) {
                if (wall === WallId.NONE) {
                  const biomeAtX = state.world.biomes[x];
                  const windBoost =
                    activeWeather === 'thunder' || activeWeather === 'monsoon' || activeWeather === 'blizzard'
                      ? 1.85
                      : activeWeather === 'sandstorm'
                        ? 1.75
                        : activeWeather === 'rain' || activeWeather === 'rainbow_shower'
                          ? 1.4
                          : activeWeather === 'snow' || activeWeather === 'blossom_breeze'
                            ? 1.25
                            : biomeAtX === 'mountains' || biomeAtX === 'snowy_plains' || biomeAtX === 'ice_spikes' || biomeAtX === 'taiga'
                              ? 1.45
                              : 1.0;
                  const shear =
                    Math.sin(state.elapsed * (2.6 * windBoost) + x * 0.85 + y * 0.4) * (0.095 * windBoost) +
                    (activeWeather === 'thunder' || activeWeather === 'monsoon' || activeWeather === 'blizzard'
                      ? -0.06
                      : activeWeather === 'sandstorm'
                        ? 0.055
                        : activeWeather === 'rain'
                          ? -0.03
                          : 0);
                  ctx.save();
                  ctx.translate(sx + ts * 0.5, sy + ts);
                  ctx.transform(1, 0, shear, 1, 0, 0);
                  this.drawBlockSprite(ctx, tile, -ts * 0.5, -ts, ts, ts);
                  ctx.restore();
                } else {
                  this.drawBlockSprite(ctx, tile, sx, sy, ts, ts);
                }
              } else {
                this.drawBlockSprite(ctx, tile, sx, sy, ts, ts);
              }
              // Seasonal foliage & winter snow cap overlay on exposed blocks
              if (
                state.season === 'autumn' &&
                (tile === BlockId.OAK_LEAVES ||
                  tile === BlockId.BIRCH_LEAVES ||
                  tile === BlockId.DARK_OAK_LEAVES ||
                  tile === BlockId.ACACIA_LEAVES ||
                  tile === BlockId.MANGROVE_LEAVES ||
                  tile === BlockId.GRASS ||
                  tile === BlockId.TALL_GRASS)
              ) {
                const leafHash = (x * 37 + y * 17) & 3;
                if (tile === BlockId.GRASS) {
                  ctx.fillStyle = leafHash === 0 ? 'rgba(220, 148, 38, 0.34)' : 'rgba(202, 126, 36, 0.28)';
                  ctx.fillRect(sx, sy, ts, 10);
                } else {
                  ctx.fillStyle =
                    leafHash === 0
                      ? 'rgba(234, 88, 12, 0.50)'   // burnt maple orange
                      : leafHash === 1
                        ? 'rgba(245, 158, 11, 0.48)' // golden amber
                        : leafHash === 2
                          ? 'rgba(185, 28, 28, 0.42)' // crimson red maple
                          : 'rgba(250, 204, 21, 0.40)'; // warm sunlight yellow
                  ctx.fillRect(sx, sy, ts, ts);
                }
              } else if (state.season === 'winter') {
                const aboveAir = y > 0 && state.world.tiles[(y - 1) * worldW + x] === BlockId.AIR;
                if (
                  aboveAir &&
                  (tile === BlockId.GRASS ||
                    tile === BlockId.OAK_LEAVES ||
                    tile === BlockId.OAK_PLANKS ||
                    tile === BlockId.COBBLESTONE ||
                    tile === BlockId.BRICK ||
                    tile === BlockId.OAK_LOG)
                ) {
                  ctx.fillStyle = '#eef6fc';
                  ctx.fillRect(sx, sy, ts, 6);
                  ctx.fillStyle = '#d2e4f0';
                  ctx.fillRect(sx, sy + 6, ts, 2);
                }
              } else if (state.season === 'spring' && tile === BlockId.OAK_LEAVES && (x + y) % 3 === 0) {
                ctx.fillStyle = 'rgba(255, 190, 212, 0.34)';
                ctx.fillRect(sx, sy, ts, ts);
              }
              // Interactive furniture state-driven visuals (flowers, paintings, table props, hearth flame, lantern glow, jukebox)
              const fState = state.world.furnitureStates?.[`${x},${y}`] ?? 0;
              if (tile === BlockId.LANTERN) {
                if (fState === 0) {
                  const flick = 0.65 + Math.sin(state.elapsed * 9 + x * 2.1 + y) * 0.14;
                  const glow = this.getTorchGlow();
                  const gs = ts * 4.5;
                  ctx.globalAlpha = flick;
                  ctx.drawImage(glow, sx + ts / 2 - gs / 2, sy + ts * 0.52 - gs / 2, gs, gs);
                  ctx.globalAlpha = 1;
                  ctx.fillStyle = '#fff5b8';
                  ctx.fillRect(sx + ts * 0.38, sy + ts * 0.42, ts * 0.24, ts * 0.24);
                } else {
                  ctx.fillStyle = 'rgba(20, 24, 34, 0.58)';
                  ctx.fillRect(sx + ts * 0.28, sy + ts * 0.32, ts * 0.44, ts * 0.44);
                }
              } else if (tile === BlockId.FIREPLACE) {
                if (fState === 0) {
                  const flicker = Math.sin(state.elapsed * 16 + x * 3) * 2.5;
                  ctx.fillStyle = 'rgba(255, 132, 32, 0.22)';
                  ctx.fillRect(sx - 4, sy - 4, ts + 8, ts + 8);
                  ctx.fillStyle = '#ff6b1a';
                  ctx.fillRect(sx + 8, sy + ts - 15 + flicker * 0.3, 6, 9);
                  ctx.fillRect(sx + 16, sy + ts - 18 - flicker * 0.4, 7, 12);
                  ctx.fillRect(sx + 25, sy + ts - 14 + flicker * 0.2, 5, 8);
                  ctx.fillStyle = '#ffe566';
                  ctx.fillRect(sx + 12, sy + ts - 12 + flicker * 0.2, 4, 6);
                  ctx.fillRect(sx + 19, sy + ts - 14 - flicker * 0.3, 4, 8);
                } else {
                  ctx.fillStyle = 'rgba(26, 26, 30, 0.72)';
                  ctx.fillRect(sx + 7, sy + ts - 18, ts - 14, 13);
                }
              } else if (tile === BlockId.FLOWER_POT) {
                // Draw 8 lush flower variants above the ornate terracotta pot
                ctx.fillStyle = '#3f8f2d';
                ctx.fillRect(sx + ts * 0.46, sy + ts * 0.22, 3, ts * 0.32);
                ctx.fillRect(sx + ts * 0.34, sy + ts * 0.36, 4, 3);
                ctx.fillRect(sx + ts * 0.54, sy + ts * 0.38, 4, 3);
                if (fState === 0) {
                  // 0: Red rose
                  ctx.fillStyle = '#e11d48';
                  ctx.fillRect(sx + ts * 0.35, sy + ts * 0.08, 10, 8);
                  ctx.fillStyle = '#fda4af';
                  ctx.fillRect(sx + ts * 0.4, sy + ts * 0.1, 4, 4);
                } else if (fState === 1) {
                  // 1: Sunflower
                  ctx.fillStyle = '#ffd52e';
                  ctx.fillRect(sx + ts * 0.31, sy + ts * 0.06, 14, 11);
                  ctx.fillStyle = '#5c3b1e';
                  ctx.fillRect(sx + ts * 0.41, sy + ts * 0.13, 6, 5);
                } else if (fState === 2) {
                  // 2: Blue orchid
                  ctx.fillStyle = '#38bdf8';
                  ctx.fillRect(sx + ts * 0.34, sy + ts * 0.07, 11, 9);
                  ctx.fillStyle = '#e0f2fe';
                  ctx.fillRect(sx + ts * 0.42, sy + ts * 0.12, 4, 4);
                } else if (fState === 3) {
                  // 3: Orange tulip
                  ctx.fillStyle = '#fb923c';
                  ctx.fillRect(sx + ts * 0.37, sy + ts * 0.08, 9, 9);
                  ctx.fillStyle = '#fed7aa';
                  ctx.fillRect(sx + ts * 0.4, sy + ts * 0.08, 3, 4);
                } else if (fState === 4) {
                  // 4: Sakura blossom
                  ctx.fillStyle = '#f472b6';
                  ctx.fillRect(sx + ts * 0.28, sy + ts * 0.06, 14, 10);
                  ctx.fillStyle = '#fbcfe8';
                  ctx.fillRect(sx + ts * 0.34, sy + ts * 0.08, 8, 5);
                } else if (fState === 5) {
                  // 5: White daisy
                  ctx.fillStyle = '#f8fafc';
                  ctx.fillRect(sx + ts * 0.32, sy + ts * 0.08, 12, 10);
                  ctx.fillStyle = '#facc15';
                  ctx.fillRect(sx + ts * 0.44, sy + ts * 0.14, 4, 4);
                } else if (fState === 6) {
                  // 6: Golden lotus
                  ctx.fillStyle = '#f59e0b';
                  ctx.fillRect(sx + ts * 0.31, sy + ts * 0.1, 13, 8);
                  ctx.fillStyle = '#fef08a';
                  ctx.fillRect(sx + ts * 0.39, sy + ts * 0.07, 7, 7);
                } else {
                  // 7: Lavender sprig
                  ctx.fillStyle = '#7c3aed';
                  ctx.fillRect(sx + ts * 0.36, sy + ts * 0.04, 4, 11);
                  ctx.fillRect(sx + ts * 0.5, sy + ts * 0.06, 4, 10);
                  ctx.fillStyle = '#ddd6fe';
                  ctx.fillRect(sx + ts * 0.39, sy + ts * 0.05, 2, 5);
                  ctx.fillRect(sx + ts * 0.52, sy + ts * 0.07, 2, 4);
                }
              } else if (tile === BlockId.BONSAI_POT && fState >= 1) {
                // Alternate canopy colors: 1=cherry sakura, 2=autumn maple
                const darkC = fState === 1 ? '#db2777' : '#c2410c';
                const lightC = fState === 1 ? '#fbcfe8' : '#fdba74';
                ctx.fillStyle = darkC;
                ctx.fillRect(sx + ts * 0.18, sy + ts * 0.24, ts * 0.32, ts * 0.16);
                ctx.fillRect(sx + ts * 0.46, sy + ts * 0.18, ts * 0.34, ts * 0.16);
                ctx.fillRect(sx + ts * 0.31, sy + ts * 0.09, ts * 0.35, ts * 0.16);
                ctx.fillStyle = lightC;
                ctx.fillRect(sx + ts * 0.21, sy + ts * 0.22, ts * 0.24, ts * 0.09);
                ctx.fillRect(sx + ts * 0.5, sy + ts * 0.16, ts * 0.26, ts * 0.09);
                ctx.fillRect(sx + ts * 0.35, sy + ts * 0.08, ts * 0.26, ts * 0.07);
              } else if (tile === BlockId.SUCCULENT_POT && fState >= 1) {
                ctx.fillStyle = fState === 1 ? '#ec4899' : '#a3e635';
                ctx.fillRect(sx + ts * 0.31, sy + ts * 0.31, ts * 0.38, ts * 0.18);
                ctx.fillStyle = fState === 1 ? '#fbcfe8' : '#ecfccb';
                ctx.fillRect(sx + ts * 0.38, sy + ts * 0.26, ts * 0.24, ts * 0.14);
              } else if (tile === BlockId.TULIP_POT && fState >= 1) {
                const c1 = fState === 1 ? '#facc15' : '#a855f7';
                const c2 = fState === 1 ? '#fef08a' : '#e9d5ff';
                ctx.fillStyle = c1;
                ctx.fillRect(sx + ts * 0.28, sy + ts * 0.18, 5, 6);
                ctx.fillRect(sx + ts * 0.43, sy + ts * 0.1, 5, 6);
                ctx.fillRect(sx + ts * 0.57, sy + ts * 0.18, 5, 6);
                ctx.fillStyle = c2;
                ctx.fillRect(sx + ts * 0.31, sy + ts * 0.16, 2, 3);
                ctx.fillRect(sx + ts * 0.46, sy + ts * 0.08, 2, 3);
              } else if (tile === BlockId.ROSE_BUSH_POT && fState >= 1) {
                const rc = fState === 1 ? '#f472b6' : '#fef3c7';
                const rh = fState === 1 ? '#fce7f3' : '#ffffff';
                const pts = [[0.28, 0.22], [0.47, 0.16], [0.6, 0.28], [0.35, 0.4], [0.51, 0.37]];
                for (const [px, py] of pts) {
                  ctx.fillStyle = rc;
                  ctx.fillRect(sx + ts * px, sy + ts * py, 5, 5);
                  ctx.fillStyle = rh;
                  ctx.fillRect(sx + ts * px + 1, sy + ts * py + 1, 2, 2);
                }
              } else if (tile === BlockId.CHRISTMAS_TREE) {
                const pulse = Math.sin(state.elapsed * 4.5 + x * 1.7 + y * 0.9);
                const warmOnly = fState === 1;
                const colors = warmOnly
                  ? ['#fef08a', '#fdba74', '#fde047']
                  : ['#ef4444', '#facc15', '#38bdf8', '#f472b6', '#4ade80'];
                const spots = [
                  [0.24, 0.72], [0.46, 0.68], [0.72, 0.72],
                  [0.34, 0.54], [0.58, 0.52],
                  [0.42, 0.36], [0.56, 0.36],
                ];
                spots.forEach(([ox, oy], idx) => {
                  const twinkle = Math.sin(state.elapsed * 5.2 + idx * 1.9 + x) > -0.15;
                  if (!twinkle) return;
                  ctx.fillStyle = colors[idx % colors.length];
                  ctx.fillRect(sx + ts * ox, sy + ts * oy, 3, 3);
                  ctx.fillStyle = '#ffffff';
                  ctx.fillRect(sx + ts * ox, sy + ts * oy, 1, 1);
                });
                ctx.save();
                ctx.globalAlpha = 0.28 + Math.max(0, pulse) * 0.22;
                ctx.fillStyle = '#fef08a';
                ctx.beginPath();
                ctx.arc(sx + ts * 0.5, sy + ts * 0.11, ts * 0.18, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              } else if (tile === BlockId.GIFT_BOX && fState >= 1) {
                const pal: Record<number, [string, string]> = {
                  1: ['#15803d', '#ef4444'],
                  2: ['#0284c7', '#e2e8f0'],
                  3: ['#db2777', '#fef3c7'],
                };
                const [boxCol, ribCol] = pal[fState] ?? ['#dc2626', '#facc15'];
                ctx.fillStyle = boxCol;
                ctx.fillRect(sx + ts * 0.21, sy + ts * 0.44, ts * 0.58, ts * 0.48);
                ctx.fillRect(sx + ts * 0.15, sy + ts * 0.34, ts * 0.7, ts * 0.15);
                ctx.fillStyle = ribCol;
                ctx.fillRect(sx + ts * 0.44, sy + ts * 0.34, ts * 0.12, ts * 0.58);
                ctx.fillRect(sx + ts * 0.2, sy + ts * 0.62, ts * 0.6, ts * 0.1);
                ctx.fillRect(sx + ts * 0.3, sy + ts * 0.18, ts * 0.18, ts * 0.16);
                ctx.fillRect(sx + ts * 0.52, sy + ts * 0.18, ts * 0.18, ts * 0.16);
              } else if (tile === BlockId.CHRISTMAS_LIGHTS) {
                const lCols = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f472b6'];
                const xs = [0.1, 0.32, 0.5, 0.68, 0.88];
                xs.forEach((ox, idx) => {
                  const glow = 0.25 + 0.3 * Math.max(0, Math.sin(state.elapsed * 4.8 + idx * 1.4 + x));
                  ctx.save();
                  ctx.globalAlpha = glow;
                  ctx.fillStyle = lCols[idx];
                  ctx.beginPath();
                  ctx.arc(sx + ts * ox, sy + ts * 0.36, ts * 0.12, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.restore();
                });
              } else if (tile === BlockId.CHESS_TABLE) {
                // Live piece positions according to match stage (0: opening, 1: midgame, 2: check, 3: checkmate!)
                const whitePositions =
                  fState === 0
                    ? [0.18, 0.30, 0.40]
                    : fState === 1
                      ? [0.22, 0.42, 0.52]
                      : fState === 2
                        ? [0.26, 0.54, 0.66]
                        : [0.30, 0.58, 0.72];
                const blackPositions =
                  fState === 0
                    ? [0.60, 0.70, 0.82]
                    : fState === 1
                      ? [0.56, 0.68, 0.80]
                      : fState === 2
                        ? [0.72, 0.80]
                        : [0.76];
                for (const px of whitePositions) {
                  ctx.fillStyle = '#fffdf7';
                  ctx.fillRect(sx + ts * px, sy + ts * 0.14, 3, 5);
                  ctx.fillStyle = '#cbd5e1';
                  ctx.fillRect(sx + ts * px, sy + ts * 0.11, 3, 2);
                }
                for (const px of blackPositions) {
                  ctx.fillStyle = '#1e293b';
                  ctx.fillRect(sx + ts * px, sy + ts * 0.14, 3, 5);
                  ctx.fillStyle = '#475569';
                  ctx.fillRect(sx + ts * px, sy + ts * 0.11, 3, 2);
                }
                if (fState === 2) {
                  // Golden check pulse above board
                  const pulse = 0.5 + 0.4 * Math.sin(state.elapsed * 6);
                  ctx.fillStyle = `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
                  ctx.fillRect(sx + ts * 0.64, sy + ts * 0.04, 4, 4);
                } else if (fState === 3) {
                  // Tipped black king + golden victory crown
                  ctx.fillStyle = '#1e293b';
                  ctx.fillRect(sx + ts * 0.74, sy + ts * 0.22, 6, 3);
                  ctx.fillStyle = '#facc15';
                  ctx.fillRect(sx + ts * 0.46, sy + ts * 0.02, 5, 4);
                }
              } else if (tile === BlockId.PAINTING) {
                const ix = sx + 5;
                const iy = sy + 5;
                const iw = ts - 10;
                const ih = ts - 10;
                if (fState === 0) {
                  // 0: Đồng cỏ xanh nắng sớm (Meadow morning)
                  ctx.fillStyle = '#60a5fa';
                  ctx.fillRect(ix, iy, iw, ih * 0.52);
                  ctx.fillStyle = '#93c5fd';
                  ctx.fillRect(ix, iy + ih * 0.34, iw, ih * 0.2);
                  ctx.fillStyle = '#fffbeb';
                  ctx.fillRect(ix + 4, iy + 4, 8, 3);
                  ctx.fillStyle = '#fde047';
                  ctx.beginPath();
                  ctx.arc(ix + iw - 7, iy + 6, 3.2, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.fillStyle = '#4ade80';
                  ctx.fillRect(ix, iy + ih * 0.52, iw, ih * 0.48);
                  ctx.fillStyle = '#16a34a';
                  ctx.fillRect(ix, iy + ih * 0.72, iw, ih * 0.28);
                  ctx.fillStyle = '#fef08a';
                  ctx.fillRect(ix + 5, iy + ih * 0.68, 2, 2);
                  ctx.fillStyle = '#f43f5e';
                  ctx.fillRect(ix + iw - 9, iy + ih * 0.66, 2, 2);
                } else if (fState === 1) {
                  // 1: Hoàng hôn núi tím (Purple mountain sunset)
                  const sg = ctx.createLinearGradient(ix, iy, ix, iy + ih * 0.65);
                  sg.addColorStop(0, '#c026d3');
                  sg.addColorStop(0.55, '#fb923c');
                  sg.addColorStop(1, '#fde047');
                  ctx.fillStyle = sg;
                  ctx.fillRect(ix, iy, iw, ih);
                  ctx.fillStyle = '#fef9c3';
                  ctx.beginPath();
                  ctx.arc(ix + iw * 0.5, iy + ih * 0.48, 4.5, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.fillStyle = '#4c1d95';
                  ctx.beginPath();
                  ctx.moveTo(ix, iy + ih);
                  ctx.lineTo(ix, iy + ih * 0.65);
                  ctx.lineTo(ix + iw * 0.3, iy + ih * 0.42);
                  ctx.lineTo(ix + iw * 0.62, iy + ih * 0.68);
                  ctx.lineTo(ix + iw * 0.85, iy + ih * 0.48);
                  ctx.lineTo(ix + iw, iy + ih * 0.66);
                  ctx.lineTo(ix + iw, iy + ih);
                  ctx.closePath();
                  ctx.fill();
                } else if (fState === 2) {
                  // 2: Hoa anh đào Nhật Bản (Cherry blossom lane)
                  ctx.fillStyle = '#bae6fd';
                  ctx.fillRect(ix, iy, iw, ih * 0.65);
                  ctx.fillStyle = '#86efac';
                  ctx.fillRect(ix, iy + ih * 0.65, iw, ih * 0.35);
                  // Trunk
                  ctx.fillStyle = '#5c4033';
                  ctx.fillRect(ix + iw * 0.62, iy + ih * 0.38, 3.5, ih * 0.38);
                  // Pink canopy
                  ctx.fillStyle = '#f472b6';
                  ctx.beginPath();
                  ctx.arc(ix + iw * 0.64, iy + ih * 0.34, 8, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.fillStyle = '#fbcfe8';
                  ctx.beginPath();
                  ctx.arc(ix + iw * 0.56, iy + ih * 0.28, 5, 0, Math.PI * 2);
                  ctx.fill();
                  // Falling petals
                  ctx.fillStyle = '#fce7f3';
                  ctx.fillRect(ix + 5, iy + 8, 2, 2);
                  ctx.fillRect(ix + 10, iy + ih * 0.52, 2, 2);
                  ctx.fillRect(ix + 4, iy + ih * 0.78, 3, 2);
                } else if (fState === 3) {
                  // 3: Rừng đom đóm đêm hè (Firefly summer forest)
                  ctx.fillStyle = '#0c1a2e';
                  ctx.fillRect(ix, iy, iw, ih);
                  ctx.fillStyle = '#134e4a';
                  ctx.fillRect(ix, iy + ih * 0.68, iw, ih * 0.32);
                  ctx.fillStyle = '#042f2e';
                  ctx.fillRect(ix + 3, iy + ih * 0.22, 3.5, ih * 0.54);
                  ctx.fillRect(ix + iw - 7, iy + ih * 0.18, 3.5, ih * 0.58);
                  ctx.fillStyle = '#064e3b';
                  ctx.beginPath();
                  ctx.arc(ix + 5, iy + ih * 0.22, 6, 0, Math.PI * 2);
                  ctx.arc(ix + iw - 5, iy + ih * 0.18, 6.5, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.fillStyle = '#fef08a';
                  for (const [fx, fy] of [[0.3, 0.44], [0.52, 0.6], [0.7, 0.38], [0.42, 0.78], [0.64, 0.72]]) {
                    ctx.fillRect(ix + iw * fx, iy + ih * fy, 2.2, 2.2);
                  }
                } else if (fState === 4) {
                  // 4: Cánh đồng hướng dương (Sunflower field)
                  ctx.fillStyle = '#38bdf8';
                  ctx.fillRect(ix, iy, iw, ih * 0.48);
                  ctx.fillStyle = '#e0f2fe';
                  ctx.fillRect(ix + 3, iy + 3, 9, 3);
                  ctx.fillStyle = '#22c55e';
                  ctx.fillRect(ix, iy + ih * 0.48, iw, ih * 0.52);
                  for (const [sxOff, syOff] of [[0.2, 0.62], [0.5, 0.54], [0.8, 0.68], [0.36, 0.8], [0.68, 0.82]]) {
                    ctx.fillStyle = '#facc15';
                    ctx.beginPath();
                    ctx.arc(ix + iw * sxOff, iy + ih * syOff, 3.2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#78350f';
                    ctx.fillRect(ix + iw * sxOff - 1.2, iy + ih * syOff - 1.2, 2.4, 2.4);
                  }
                } else if (fState === 5) {
                  // 5: Thác nước thần tiên (Emerald waterfall)
                  ctx.fillStyle = '#7dd3fc';
                  ctx.fillRect(ix, iy, iw, ih * 0.42);
                  ctx.fillStyle = '#475569';
                  ctx.fillRect(ix, iy + ih * 0.32, iw * 0.36, ih * 0.46);
                  ctx.fillRect(ix + iw * 0.64, iy + ih * 0.3, iw * 0.36, ih * 0.48);
                  ctx.fillStyle = '#15803d';
                  ctx.fillRect(ix, iy + ih * 0.28, iw * 0.38, 4);
                  ctx.fillRect(ix + iw * 0.62, iy + ih * 0.26, iw * 0.38, 4);
                  // Waterfall stream
                  ctx.fillStyle = '#38bdf8';
                  ctx.fillRect(ix + iw * 0.36, iy + ih * 0.32, iw * 0.28, ih * 0.48);
                  ctx.fillStyle = '#e0f2fe';
                  ctx.fillRect(ix + iw * 0.44, iy + ih * 0.34, 2.2, ih * 0.42);
                  ctx.fillStyle = '#0284c7';
                  ctx.fillRect(ix, iy + ih * 0.74, iw, ih * 0.26);
                  ctx.fillStyle = '#f0f9ff';
                  ctx.fillRect(ix + iw * 0.28, iy + ih * 0.73, iw * 0.44, 3);
                } else if (fState === 6) {
                  // 6: Làng mùa thu lá đỏ (Autumn maple hill)
                  ctx.fillStyle = '#fed7aa';
                  ctx.fillRect(ix, iy, iw, ih * 0.56);
                  ctx.fillStyle = '#d97706';
                  ctx.fillRect(ix, iy + ih * 0.56, iw, ih * 0.44);
                  ctx.fillStyle = '#b45309';
                  ctx.fillRect(ix, iy + ih * 0.76, iw, ih * 0.24);
                  ctx.fillStyle = '#451a03';
                  ctx.fillRect(ix + iw * 0.24, iy + ih * 0.4, 3, ih * 0.32);
                  ctx.fillStyle = '#dc2626';
                  ctx.beginPath();
                  ctx.arc(ix + iw * 0.25, iy + ih * 0.34, 6.5, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.fillStyle = '#f97316';
                  ctx.beginPath();
                  ctx.arc(ix + iw * 0.76, iy + ih * 0.42, 5.5, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.fillStyle = '#fef3c7';
                  ctx.fillRect(ix + iw * 0.52, iy + ih * 0.54, 7, 5);
                  ctx.fillStyle = '#991b1b';
                  ctx.fillRect(ix + iw * 0.5, iy + ih * 0.5, 11, 4);
                } else {
                  // 7: Cực quang Bắc cực & đêm sao (Aurora night sky)
                  ctx.fillStyle = '#090d24';
                  ctx.fillRect(ix, iy, iw, ih);
                  // Aurora ribbons
                  ctx.fillStyle = 'rgba(52, 211, 153, 0.75)';
                  ctx.beginPath();
                  ctx.moveTo(ix, iy + ih * 0.42);
                  ctx.quadraticCurveTo(ix + iw * 0.35, iy + ih * 0.12, ix + iw * 0.7, iy + ih * 0.36);
                  ctx.quadraticCurveTo(ix + iw * 0.9, iy + ih * 0.24, ix + iw, iy + ih * 0.28);
                  ctx.lineTo(ix + iw, iy + ih * 0.46);
                  ctx.quadraticCurveTo(ix + iw * 0.7, iy + ih * 0.52, ix + iw * 0.35, iy + ih * 0.32);
                  ctx.quadraticCurveTo(ix + iw * 0.15, iy + ih * 0.48, ix, iy + ih * 0.54);
                  ctx.closePath();
                  ctx.fill();
                  ctx.fillStyle = 'rgba(192, 132, 252, 0.55)';
                  ctx.fillRect(ix + iw * 0.22, iy + ih * 0.18, iw * 0.52, 3.5);
                  // Snow mountains + stars
                  ctx.fillStyle = '#fef08a';
                  ctx.fillRect(ix + 4, iy + 3, 2, 2);
                  ctx.fillRect(ix + iw - 7, iy + 5, 2, 2);
                  ctx.fillStyle = '#e2e8f0';
                  ctx.beginPath();
                  ctx.moveTo(ix, iy + ih);
                  ctx.lineTo(ix + iw * 0.32, iy + ih * 0.64);
                  ctx.lineTo(ix + iw * 0.58, iy + ih * 0.8);
                  ctx.lineTo(ix + iw * 0.84, iy + ih * 0.58);
                  ctx.lineTo(ix + iw, iy + ih * 0.74);
                  ctx.lineTo(ix + iw, iy + ih);
                  ctx.closePath();
                  ctx.fill();
                }
              } else if (tile === BlockId.TABLE) {
                if (fState === 1) {
                  // Steaming tea cup
                  ctx.fillStyle = '#f8fafc';
                  ctx.fillRect(sx + ts * 0.4, sy + ts * 0.12, 8, 7);
                  ctx.fillStyle = '#92400e';
                  ctx.fillRect(sx + ts * 0.42, sy + ts * 0.12, 5, 2);
                } else if (fState === 2) {
                  // Warm candle
                  ctx.fillStyle = '#fef3c7';
                  ctx.fillRect(sx + ts * 0.44, sy + ts * 0.08, 5, 11);
                  ctx.fillStyle = '#ff942e';
                  ctx.fillRect(sx + ts * 0.46, sy + ts * 0.01, 3, 5);
                } else if (fState === 3) {
                  // Fruit bowl
                  ctx.fillStyle = '#78350f';
                  ctx.fillRect(sx + ts * 0.3, sy + ts * 0.16, 15, 5);
                  ctx.fillStyle = '#ef4444';
                  ctx.fillRect(sx + ts * 0.34, sy + ts * 0.08, 5, 5);
                  ctx.fillStyle = '#facc15';
                  ctx.fillRect(sx + ts * 0.48, sy + ts * 0.09, 5, 5);
                }
              } else if (tile === BlockId.CHIMNEY) {
                // Cozy rising smoke puffs from chimney cap
                for (let sp = 0; sp < 3; sp++) {
                  const phase = ((state.elapsed * 0.55 + x * 0.37 + sp * 0.33) % 1);
                  const puffX = sx + ts * 0.5 + Math.sin(phase * 6 + x) * (6 + phase * 6) + phase * 10;
                  const puffY = sy - phase * 28;
                  const r = 4 + phase * 6;
                  ctx.fillStyle = `rgba(225, 224, 220, ${(1 - phase) * 0.58})`;
                  ctx.beginPath();
                  ctx.arc(puffX, puffY, r, 0, Math.PI * 2);
                  ctx.fill();
                }
              } else if (tile === BlockId.SOFA) {
                const cushionColors = ['#efe5d6', '#e05757', '#63b3ed', '#52c48c'];
                const sideColors = ['#c9b79f', '#a83232', '#3182ce', '#2f855a'];
                const ci = fState % cushionColors.length;
                ctx.fillStyle = sideColors[ci];
                ctx.fillRect(sx + 3, sy + ts * 0.32, ts - 6, ts * 0.46);
                ctx.fillStyle = cushionColors[ci];
                ctx.fillRect(sx + 8, sy + ts * 0.46, ts - 16, ts * 0.3);
                ctx.fillRect(sx + 10, sy + ts * 0.34, ts - 20, ts * 0.16);
              } else if (tile === BlockId.TELEVISION) {
                if (fState > 0) {
                  ctx.fillStyle =
                    fState === 1 ? 'rgba(84, 196, 128, 0.25)' : fState === 2 ? 'rgba(255, 190, 92, 0.28)' : 'rgba(104, 160, 255, 0.28)';
                  ctx.fillRect(sx + 2, sy + 2, ts - 4, ts * 0.65);
                  if (fState === 1) {
                    ctx.fillStyle = '#5bb8ff';
                    ctx.fillRect(sx + 5, sy + 6, ts - 10, 9);
                    ctx.fillStyle = '#48a84b';
                    ctx.fillRect(sx + 5, sy + 15, ts - 10, 8);
                  } else if (fState === 2) {
                    ctx.fillStyle = '#f97316';
                    ctx.fillRect(sx + 5, sy + 6, ts - 10, 17);
                    ctx.fillStyle = '#fde047';
                    ctx.fillRect(sx + 10 + Math.sin(state.elapsed * 4) * 5, sy + 11, 8, 8);
                  } else {
                    ctx.fillStyle = '#1e293b';
                    ctx.fillRect(sx + 5, sy + 6, ts - 10, 17);
                    ctx.fillStyle = '#fef08a';
                    ctx.fillRect(sx + 9, sy + 9, 3, 3);
                    ctx.fillRect(sx + 20, sy + 13, 3, 3);
                    ctx.fillRect(sx + 14, sy + 18, 2, 2);
                  }
                }
              } else if (tile === BlockId.FRIDGE && fState === 1) {
                ctx.fillStyle = 'rgba(224, 246, 255, 0.9)';
                ctx.fillRect(sx + 8, sy + 6, ts - 16, ts - 10);
                ctx.fillStyle = '#8ecae6';
                ctx.fillRect(sx + 10, sy + 14, ts - 20, 2);
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(sx + 11, sy + 10, 5, 4);
                ctx.fillStyle = '#fde047';
                ctx.fillRect(sx + 18, sy + 10, 4, 4);
                ctx.fillStyle = '#4ade80';
                ctx.fillRect(sx + 12, sy + 18, 7, 4);
              } else if (tile === BlockId.FLOOR_LAMP) {
                if (fState === 0) {
                  const glow = this.getTorchGlow();
                  const gs = ts * 4.2;
                  ctx.globalAlpha = 0.55;
                  ctx.drawImage(glow, sx + ts / 2 - gs / 2, sy + ts * 0.25 - gs / 2, gs, gs);
                  ctx.globalAlpha = 1;
                  ctx.fillStyle = '#fff5be';
                  ctx.fillRect(sx + ts * 0.31, sy + ts * 0.16, ts * 0.38, ts * 0.22);
                } else {
                  ctx.fillStyle = 'rgba(30, 32, 38, 0.55)';
                  ctx.fillRect(sx + ts * 0.25, sy + ts * 0.12, ts * 0.5, ts * 0.3);
                }
              } else if (tile === BlockId.STOVE && fState === 0) {
                const flick = Math.sin(state.elapsed * 15 + x) * 1.6;
                ctx.fillStyle = '#ff6b1a';
                ctx.fillRect(sx + 10, sy + 10 + flick * 0.3, 14, 4);
                ctx.fillStyle = '#ffe066';
                ctx.fillRect(sx + 13, sy + 11, 8, 2);
                const steamY = sy - 2 - ((state.elapsed * 12 + x * 4) % 10);
                ctx.fillStyle = 'rgba(245, 245, 245, 0.65)';
                ctx.fillRect(sx + 13, steamY, 3, 3);
                ctx.fillRect(sx + 19, steamY - 3, 2, 2);
              } else if (tile === BlockId.WALL_CLOCK) {
                const rimColors = ['#6e4626', '#eab308', '#60a5fa'];
                ctx.strokeStyle = rimColors[fState % rimColors.length];
                ctx.lineWidth = 3;
                ctx.strokeRect(sx + 6, sy + 5, ts - 12, ts - 10);
                const ang = state.timeOfDay * Math.PI * 2;
                ctx.strokeStyle = '#1f1c17';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(sx + ts / 2, sy + ts / 2);
                ctx.lineTo(sx + ts / 2 + Math.cos(ang - Math.PI / 2) * 7, sy + ts / 2 + Math.sin(ang - Math.PI / 2) * 7);
                ctx.stroke();
              } else if (tile === BlockId.SINK && fState === 1) {
                const dropOff = (state.elapsed * 22) % 8;
                ctx.fillStyle = '#60c8ff';
                ctx.fillRect(sx + ts * 0.45, sy + ts * 0.22 + dropOff * 0.5, 4, 9);
                ctx.fillStyle = 'rgba(186, 234, 255, 0.75)';
                ctx.fillRect(sx + ts * 0.25, sy + ts * 0.44, ts * 0.5, 4);
              } else if (tile === BlockId.BATHTUB) {
                if (fState >= 1) {
                  // Warm shimmering bathwater surface
                  ctx.fillStyle = fState === 2 ? 'rgba(224, 247, 255, 0.92)' : 'rgba(96, 198, 250, 0.82)';
                  ctx.fillRect(sx + 3, sy + ts * 0.48, ts - 6, 5);
                  // Rising soft warm steam wisps
                  for (let st = 0; st < 2; st++) {
                    const ph = (state.elapsed * 0.7 + x * 0.31 + st * 0.5) % 1;
                    const stx = sx + ts * (0.32 + st * 0.36) + Math.sin(ph * 5 + x) * 3;
                    const sty = sy + ts * 0.38 - ph * 18;
                    ctx.fillStyle = `rgba(255, 255, 255, ${(1 - ph) * 0.52})`;
                    ctx.beginPath();
                    ctx.arc(stx, sty, 2.5 + ph * 3, 0, Math.PI * 2);
                    ctx.fill();
                  }
                }
                if (fState === 2) {
                  // Floating fluffy soap bubbles!
                  for (let bi = 0; bi < 4; bi++) {
                    const bx = sx + 6 + bi * 6 + Math.sin(state.elapsed * 2.4 + bi + x) * 1.4;
                    const by = sy + ts * 0.46 - Math.abs(Math.sin(state.elapsed * 3 + bi * 1.7)) * 3;
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
                    ctx.beginPath();
                    ctx.arc(bx, by, 2.6 + (bi % 2) * 1.1, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
                    ctx.beginPath();
                    ctx.arc(bx + 0.8, by + 0.6, 1.0, 0, Math.PI * 2);
                    ctx.fill();
                  }
                }
              } else if (tile === BlockId.SHOWER && fState === 1) {
                // Realistic falling rainfall spray & misty splash at base
                ctx.fillStyle = 'rgba(165, 224, 255, 0.78)';
                for (let si = 0; si < 4; si++) {
                  const dropY = (state.elapsed * 64 + si * 9 + x * 5) % (ts * 0.62);
                  const dropX = sx + ts * 0.46 + si * 3.8;
                  ctx.fillRect(dropX, sy + ts * 0.28 + dropY, 1.8, 6);
                }
                ctx.fillStyle = 'rgba(224, 247, 255, 0.58)';
                ctx.beginPath();
                ctx.ellipse(sx + ts * 0.58, sy + ts * 0.89, 9 + Math.sin(state.elapsed * 12) * 2, 2.6, 0, 0, Math.PI * 2);
                ctx.fill();
              } else if (tile === BlockId.TOILET && fState === 1) {
                // Open lid + sparkling fresh swirl water shimmer
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(sx + ts * 0.34, sy + ts * 0.22, 3, ts * 0.28);
                ctx.fillStyle = '#7dd3fc';
                ctx.beginPath();
                ctx.arc(sx + ts * 0.58, sy + ts * 0.54, 3.2, 0, Math.PI * 2);
                ctx.fill();
                const sp = (Math.sin(state.elapsed * 6 + x) * 0.5 + 0.5) * 0.85;
                ctx.fillStyle = `rgba(255,255,255,${sp.toFixed(2)})`;
                ctx.fillRect(sx + ts * 0.62, sy + ts * 0.38, 2.5, 2.5);
              } else if (tile === BlockId.BATH_MIRROR) {
                if (fState === 1) {
                  // Warm glowing LED vanity backlight
                  ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
                  ctx.lineWidth = 2.5;
                  ctx.strokeRect(sx + 5, sy + 3, ts - 10, ts - 6);
                } else if (fState === 2) {
                  // Misty steamy glass with a tiny cute heart drawn on it
                  ctx.fillStyle = 'rgba(241, 245, 249, 0.62)';
                  ctx.fillRect(sx + 8, sy + 6, ts - 16, ts - 12);
                  ctx.fillStyle = 'rgba(251, 113, 133, 0.72)';
                  ctx.fillRect(sx + ts * 0.44, sy + ts * 0.42, 2.5, 2.5);
                  ctx.fillRect(sx + ts * 0.51, sy + ts * 0.42, 2.5, 2.5);
                  ctx.fillRect(sx + ts * 0.47, sy + ts * 0.47, 3, 2.5);
                }
              } else if (tile === BlockId.TOWEL_RACK) {
                const tColors = ['#f8fafc', '#f9a8d4', '#7dd3fc', '#fde68a'];
                const sColors = ['#cbd5e1', '#f472b6', '#38bdf8', '#facc15'];
                const ci = fState % tColors.length;
                ctx.fillStyle = tColors[ci];
                ctx.fillRect(sx + ts * 0.26, sy + ts * 0.32, ts * 0.48, ts * 0.52);
                ctx.fillStyle = sColors[ci];
                ctx.fillRect(sx + ts * 0.26, sy + ts * 0.56, ts * 0.48, 3);
                ctx.fillRect(sx + ts * 0.26, sy + ts * 0.78, ts * 0.48, 2);
              } else if (tile === BlockId.LAUNDRY_BASKET && fState === 1) {
                ctx.fillStyle = '#f8fafc';
                ctx.fillRect(sx + ts * 0.22, sy + ts * 0.16, 10, 6);
                ctx.fillStyle = '#fbcfe8';
                ctx.fillRect(sx + ts * 0.46, sy + ts * 0.12, 9, 7);
              } else if (tile === BlockId.ELECTRIC_KETTLE) {
                if (fState >= 1) {
                  // Water level inside glass gauge window
                  ctx.fillStyle = fState === 2 ? '#38bdf8' : fState === 3 ? '#7dd3fc' : '#0ea5e9';
                  ctx.fillRect(sx + ts * 0.5, sy + ts * 0.4, 3, ts * 0.28);
                }
                if (fState === 2) {
                  // Active boiling LED + bubbling + rising white steam wisps!
                  ctx.fillStyle = '#f97316';
                  ctx.fillRect(sx + ts * 0.3, sy + ts * 0.84, 5, 2.5);
                  const pulse = (Math.sin(state.elapsed * 16 + x) * 0.5 + 0.5) * 0.7;
                  ctx.fillStyle = `rgba(251, 146, 60, ${(0.25 + pulse * 0.3).toFixed(2)})`;
                  ctx.beginPath();
                  ctx.arc(sx + ts * 0.46, sy + ts * 0.65, 11, 0, Math.PI * 2);
                  ctx.fill();
                  for (let bi = 0; bi < 3; bi++) {
                    const ph = (state.elapsed * 1.4 + bi * 0.33 + x * 0.2) % 1;
                    ctx.fillStyle = `rgba(255,255,255,${(1 - ph) * 0.72})`;
                    ctx.beginPath();
                    ctx.arc(sx + ts * (0.28 + bi * 0.14) + Math.sin(ph * 6) * 2.5, sy + ts * 0.2 - ph * 16, 2 + ph * 2.8, 0, Math.PI * 2);
                    ctx.fill();
                  }
                } else if (fState === 3) {
                  // Boiled & ready green glow + warm gentle steam
                  ctx.fillStyle = '#22c55e';
                  ctx.fillRect(sx + ts * 0.3, sy + ts * 0.84, 5, 2.5);
                  const ph = (state.elapsed * 0.8 + x * 0.3) % 1;
                  ctx.fillStyle = `rgba(224, 242, 254, ${(1 - ph) * 0.55})`;
                  ctx.beginPath();
                  ctx.arc(sx + ts * 0.22, sy + ts * 0.2 - ph * 13, 2 + ph * 2.2, 0, Math.PI * 2);
                  ctx.fill();
                }
              } else if (tile === BlockId.WATER_CUP && fState >= 1) {
                // Crystal clear warm boiled water inside cup + soft steam curl
                ctx.fillStyle = '#38bdf8';
                ctx.fillRect(sx + ts * 0.33, sy + ts * 0.48, ts * 0.34, ts * 0.31);
                ctx.fillStyle = '#bae6fd';
                ctx.fillRect(sx + ts * 0.33, sy + ts * 0.48, ts * 0.34, 2);
                const ph = (state.elapsed * 0.75 + x * 0.2) % 1;
                ctx.fillStyle = `rgba(255,255,255,${(1 - ph) * 0.5})`;
                ctx.beginPath();
                ctx.arc(sx + ts * 0.5 + Math.sin(ph * 5) * 1.8, sy + ts * 0.28 - ph * 10, 1.8 + ph * 1.6, 0, Math.PI * 2);
                ctx.fill();
              } else if (tile === BlockId.SAPLING) {
                const sg = state.world.saplingGrowth?.[`${x},${y}`];
                if (sg && sg.stage === 1) {
                  // Stage 1: Cây trung (taller young tree between sapling and mature tree)
                  const leafColor =
                    sg.style === 'cherry'
                      ? '#f6a8c6'
                      : sg.style === 'birch'
                        ? '#73b848'
                        : sg.style === 'spruce'
                          ? '#2f6341'
                          : sg.style === 'acacia'
                            ? '#7da638'
                            : sg.style === 'dark_oak'
                              ? '#2d5c24'
                              : '#499832';
                  const trunkColor = sg.style === 'birch' ? '#ded8c8' : sg.style === 'cherry' ? '#6d4a46' : '#6c482a';
                  // Clear subtle taller stem & draw ~2-tile young canopy
                  ctx.fillStyle = trunkColor;
                  ctx.fillRect(sx + ts * 0.4, sy - ts * 0.48, ts * 0.2, ts * 1.48);
                  ctx.fillStyle = leafColor;
                  ctx.fillRect(sx - ts * 0.18, sy - ts * 1.12, ts * 1.36, ts * 0.72);
                  ctx.fillRect(sx + ts * 0.04, sy - ts * 1.56, ts * 0.92, ts * 0.48);
                  ctx.fillStyle = 'rgba(255,255,255,0.16)';
                  ctx.fillRect(sx + ts * 0.08, sy - ts * 1.52, ts * 0.42, ts * 0.2);
                }
              } else if (
                tile === BlockId.JUKEBOX &&
                ((() => {
                  const mb = audio.getMusicBoxState();
                  if (mb.playing) {
                    if (mb.posX === null || mb.posY === null) return true;
                    return Math.floor(mb.posX) === x && Math.floor(mb.posY) === y;
                  }
                  return audio.getMusicState().playing;
                })())
              ) {
                const disc = Math.floor(state.elapsed * 3) % 3;
                ctx.fillStyle = disc === 0 ? '#67e8f9' : disc === 1 ? '#f472b6' : '#facc15';
                ctx.fillRect(sx + ts * 0.3, sy + 4, ts * 0.4, 3);
                const noteY = sy - 4 - ((state.elapsed * 16 + x * 5) % 14);
                ctx.fillStyle = '#ffe566';
                ctx.fillRect(sx + ts * 0.45, noteY, 4, 4);
                ctx.fillRect(sx + ts * 0.45 + 3, noteY - 2, 3, 2);
              } else if (tile === BlockId.CAMPFIRE) {
                const flick = Math.sin(state.elapsed * 14 + x * 2.1) * 2;
                const glow = this.getTorchGlow();
                const gs = ts * 4.8;
                ctx.globalAlpha = 0.78 + Math.sin(state.elapsed * 11 + x) * 0.14;
                ctx.drawImage(glow, sx + ts / 2 - gs / 2, sy + ts * 0.45 - gs / 2, gs, gs);
                ctx.globalAlpha = 1;
                // Animated flickering flame tongues
                ctx.fillStyle = 'rgba(255, 136, 20, 0.85)';
                ctx.fillRect(sx + ts * 0.28, sy + ts * 0.25 + flick * 0.4, ts * 0.44, ts * 0.36);
                ctx.fillStyle = 'rgba(255, 224, 92, 0.9)';
                ctx.fillRect(sx + ts * 0.37, sy + ts * 0.36 - flick * 0.3, ts * 0.26, ts * 0.24);
                // Render fish roasting on wooden rack if campfire is active
                const cf = state.world.campfires?.[`${x},${y}`];
                if (cf && (cf.cooking || cf.ready)) {
                  ctx.fillStyle = '#5c3a1e';
                  ctx.fillRect(sx + ts * 0.08, sy + ts * 0.14, ts * 0.84, 3);
                  ctx.fillStyle = cf.ready ? '#fbbf24' : '#38d9a9';
                  ctx.beginPath();
                  ctx.roundRect(sx + ts * 0.28, sy + ts * 0.02, ts * 0.44, ts * 0.22, 4);
                  ctx.fill();
                  ctx.fillStyle = cf.ready ? '#d97706' : '#0c8599';
                  ctx.fillRect(sx + ts * 0.68, sy + ts * 0.06, ts * 0.14, ts * 0.14);
                  if (cf.ready) {
                    const sparkY = sy - 6 - ((state.elapsed * 14) % 10);
                    ctx.fillStyle = '#fff3bf';
                    ctx.fillRect(sx + ts * 0.45, sparkY, 4, 4);
                  }
                }
              } else if (tile === BlockId.FIRE) {
                const flick = Math.sin(state.elapsed * 16 + x * 2.7 + y) * 3;
                const glow = this.getTorchGlow();
                const gs = ts * 4.2;
                ctx.globalAlpha = 0.72 + Math.sin(state.elapsed * 13 + x) * 0.16;
                ctx.drawImage(glow, sx + ts / 2 - gs / 2, sy + ts * 0.55 - gs / 2, gs, gs);
                ctx.globalAlpha = 1;
                ctx.fillStyle = 'rgba(255, 118, 22, 0.88)';
                ctx.fillRect(sx + ts * 0.18, sy + ts * 0.34 + flick * 0.35, ts * 0.64, ts * 0.64);
                ctx.fillStyle = 'rgba(255, 214, 62, 0.92)';
                ctx.fillRect(sx + ts * 0.3, sy + ts * 0.46 - flick * 0.35, ts * 0.4, ts * 0.5);
              }
              // Subtle torch / emissive block glow
              if (tile === BlockId.TORCH) {
                const flick = 0.72 + Math.sin(state.elapsed * 12 + x * 3) * 0.18;
                const glow = this.getTorchGlow();
                const gs = ts * 4.2;
                ctx.globalAlpha = flick;
                ctx.drawImage(glow, sx + ts / 2 - gs / 2, sy + ts * 0.28 - gs / 2, gs, gs);
                ctx.globalAlpha = 1;
              } else if (tile === BlockId.GLOWSTONE || tile === BlockId.SEA_LANTERN || tile === BlockId.AMETHYST_BLOCK) {
                const tint =
                  tile === BlockId.SEA_LANTERN ? 'rgba(130, 245, 235, 0.16)' :
                  tile === BlockId.AMETHYST_BLOCK ? 'rgba(190, 115, 255, 0.14)' :
                  'rgba(255, 224, 125, 0.18)';
                ctx.fillStyle = tint;
                ctx.fillRect(sx - 4, sy - 4, ts + 8, ts + 8);
              }
            }
          }
        }

        // Apply atmospheric lighting shade over dark underground or night tiles (never mask a missing texture as black silhouette)
        const hasVisibleTex = tile === BlockId.AIR ? wall !== WallId.NONE : Boolean(textures.getBlock(tile));
        if (light < 0.94 && hasVisibleTex) {
          const step = Math.min(16, Math.max(0, Math.round((1 - light) * 16)));
          if (step > 0) {
            ctx.fillStyle = DARK_SHADES[step];
            ctx.fillRect(sx, sy, ts, ts);
          }
        }
      }
    }

    // Mining crack overlay + crisp progress bar
    if (state.miningTile && state.miningTile.progress > 0) {
      const mx = ox + state.miningTile.x * ts;
      const my = oy + state.miningTile.y * ts;
      this.drawCracks(ctx, mx, my, ts, state.miningTile.progress);
      ctx.fillStyle = 'rgba(20, 16, 14, 0.8)';
      ctx.fillRect(mx + 2, my + ts - 7, ts - 4, 5);
      ctx.fillStyle = '#ffe052';
      ctx.fillRect(mx + 3, my + ts - 6, Math.round((ts - 6) * Math.min(1, state.miningTile.progress)), 3);
    }

    // Poetic ground-to-ground rainbow arch appears STRICTLY after a rain shower ends!
    if (!isNether && daylight >= 0.30 && (state.postRainRainbowTimer ?? 0) > 0 && activeWeather === 'clear') {
      const fadeAlpha = Math.max(0.15, Math.min(1, (state.postRainRainbowTimer ?? 0) / 18));
      ctx.save();
      ctx.globalAlpha = fadeAlpha;
      this.drawGroundRainbow(ctx, state.world, ox, oy, ts, minX, maxX, daylight, state.elapsed);
      ctx.restore();
    }

    // Target tile outline + translucent 360° block placement preview
    if (state.showHudReticle && state.targetTile && state.targetTile.inRange) {
      const ttx = state.targetTile.x;
      const tty = state.targetTile.y;
      const tx = ox + ttx * ts;
      const ty = oy + tty * ts;
      let canPreviewPlace = false;
      const targetInBounds = ttx >= 0 && ttx < worldW && tty >= 0 && tty < worldH;
      if (targetInBounds) {
        const curBlock = (state.world.tiles[tty * worldW + ttx] ?? BlockId.AIR) as BlockId;
        const held = state.player.inventory[state.player.selectedSlot];
        const heldDef = held ? ITEM_DEFS[held.id] : undefined;
        if (
          heldDef?.blockId !== undefined &&
          (curBlock === BlockId.AIR || BLOCK_DEFS[curBlock]?.replaceable)
        ) {
          const pOverlap =
            Boolean(BLOCK_DEFS[heldDef.blockId]?.solid) &&
            ttx + 1 > state.player.x - state.player.w / 2 &&
            ttx < state.player.x + state.player.w / 2 &&
            tty + 1 > state.player.y - state.player.h &&
            tty < state.player.y;
          if (!pOverlap) {
            const pTex = textures.getBlock(heldDef.blockId);
            if (pTex) {
              canPreviewPlace = true;
              ctx.globalAlpha = 0.48;
              if (heldDef.blockId === BlockId.DOOR_CLOSED) {
                ctx.drawImage(pTex, tx, ty - ts * 0.9, ts, ts * 1.9);
              } else {
                ctx.drawImage(pTex, tx, ty, ts, ts);
              }
              ctx.globalAlpha = 1;
            }
          }
        }
      }
      const curTargetTile = targetInBounds ? ((state.world.tiles[tty * worldW + ttx] ?? BlockId.AIR) as BlockId) : BlockId.AIR;
      const curIsSolid =
        targetInBounds &&
        curTargetTile !== BlockId.AIR &&
        curTargetTile !== BlockId.WATER &&
        curTargetTile !== BlockId.LAVA &&
        !BLOCK_DEFS[curTargetTile]?.replaceable;
      const outOfMineReach = curIsSolid && state.targetTile.inMineRange === false;
      const heldForHammer = state.player.inventory[state.player.selectedSlot];
      if (heldForHammer?.id === 'magic_hammer') {
        const meta = getHousePresetMeta(state.selectedHousePreset ?? 'cozy_cottage');
        const halfW = Math.floor(meta.width / 2);
        const bpLeft = ox + (ttx - halfW) * ts;
        const bpTop = oy + (tty - (meta.height - 1)) * ts;
        const bpW = meta.width * ts;
        const bpH = meta.height * ts;
        const pulse = 0.55 + Math.sin(state.elapsed * 5) * 0.2;
        ctx.save();
        ctx.fillStyle = `rgba(56, 189, 248, ${(0.12 * pulse).toFixed(2)})`;
        ctx.fillRect(bpLeft, bpTop, bpW, bpH);
        ctx.strokeStyle = meta.swatchAccent;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(bpLeft, bpTop, bpW, bpH);
        ctx.setLineDash([]);
        ctx.font = 'bold 12px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        const tagText = `★ ${meta.name} (${meta.width}×${meta.height}) — Nhấn để xây!`;
        const tw = ctx.measureText(tagText).width + 16;
        const cxTag = ox + (ttx + 0.5) * ts;
        const cyTag = bpTop - 10;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.beginPath();
        ctx.roundRect(cxTag - tw / 2, cyTag - 16, tw, 20, 6);
        ctx.fill();
        ctx.strokeStyle = meta.swatchAccent;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#fef9c3';
        ctx.fillText(tagText, cxTag, cyTag - 2);
        ctx.restore();
      } else {
        ctx.strokeStyle = canPreviewPlace
          ? 'rgba(205, 255, 168, 0.92)'
          : outOfMineReach
            ? 'rgba(255, 118, 92, 0.85)'
            : 'rgba(255, 250, 224, 0.85)';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 1, ty + 1, ts - 2, ts - 2);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(tx + 3, ty + 3, ts - 6, ts - 6);
      }
    }

    // Primed TNT entities (lit by Flint & Steel or chain-reaction)
    if (state.ignitedTnts && state.ignitedTnts.length > 0) {
      const tntTex = textures.getBlock(BlockId.TNT);
      for (const t of state.ignitedTnts) {
        const tx = ox + t.x * ts;
        const ty = oy + t.y * ts;
        if (tx < -ts * 2 || tx > w + ts * 2 || ty < -ts * 2 || ty > h + ts * 2) continue;
        const elapsedFuse = Math.max(0, 4.0 - t.timer);
        const flashWhite = Math.sin(elapsedFuse * (9 + elapsedFuse * 4.5)) > 0.15;
        const hop = Math.abs(Math.sin(state.elapsed * 11 + t.id)) * 3.5;
        const pulse = t.timer < 0.7 ? 1 + (0.7 - t.timer) * 0.22 : 1;
        ctx.save();
        ctx.translate(tx + ts * 0.5, ty + ts - hop);
        ctx.scale(pulse, pulse);
        if (tntTex) {
          ctx.drawImage(tntTex, -ts * 0.5, -ts, ts, ts);
        } else {
          ctx.fillStyle = '#c43227';
          ctx.fillRect(-ts * 0.5, -ts, ts, ts);
        }
        if (flashWhite) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.fillRect(-ts * 0.5, -ts, ts, ts);
        }
        // Sparking top fuse
        ctx.fillStyle = Math.floor(state.elapsed * 18) % 2 === 0 ? '#ffe066' : '#ff7b24';
        ctx.fillRect(-2, -ts - 5, 4, 5);
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(-1 + Math.sin(state.elapsed * 32) * 3, -ts - 8, 3, 3);
        ctx.restore();

        // Crisp countdown tag above primed TNT
        ctx.save();
        ctx.font = 'bold 11px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        const secLabel = `${Math.max(1, Math.ceil(t.timer))}s`;
        ctx.fillStyle = 'rgba(24, 14, 12, 0.8)';
        ctx.fillRect(tx + ts * 0.5 - 12, ty - hop - 22, 24, 14);
        ctx.fillStyle = t.timer <= 1.2 ? '#ff6b6b' : '#ffe066';
        ctx.fillText(secLabel, tx + ts * 0.5, ty - hop - 11);
        ctx.restore();
      }
    }

    // Dropped items (bobbing + gentle 3D horizontal spin)
    for (const d of state.drops) {
      const sx = ox + d.x * ts;
      const sy = oy + d.y * ts + Math.sin(state.elapsed * 4.5 + d.id) * 4 - 8;
      if (sx < -ts || sx > w + ts || sy < -ts || sy > h + ts) continue;
      const def = ITEM_DEFS[d.item.id];
      const tex = textures.getItemCanvas(d.item.id, def?.blockId);
      if (tex) {
        const spin = Math.cos(state.elapsed * 3.1 + d.id);
        const wScale = Math.max(0.22, Math.abs(spin));
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(sx - 6 * wScale, oy + d.y * ts - 2, 12 * wScale, 3);
        ctx.save();
        ctx.translate(Math.round(sx), Math.round(sy));
        ctx.scale(wScale, 1);
        ctx.drawImage(tex, -10, -10, 20, 20);
        ctx.restore();
      }
    }

    // Falling trees physics render (pivoting logs + rounded canopy)
    if (state.fallingTrees && state.fallingTrees.length > 0) {
      for (const ft of state.fallingTrees) {
        const px = ox + (ft.pivotX + 0.5) * ts;
        const py = oy + (ft.pivotY + 1) * ts;
        const fade = ft.fallenTime > 0 ? Math.max(0, 1 - ft.fallenTime / 0.45) : 1;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(px, py);
        ctx.rotate(ft.angle);
        for (const blk of ft.blocks) {
          const tex = textures.getBlock(blk.block);
          if (!tex) continue;
          const bx = blk.dx * ts - ts * 0.5;
          const by = blk.dy * ts - ts;
          const isLeaf =
            blk.block === BlockId.OAK_LEAVES ||
            blk.block === BlockId.BIRCH_LEAVES ||
            blk.block === BlockId.SPRUCE_LEAVES ||
            blk.block === BlockId.ACACIA_LEAVES ||
            blk.block === BlockId.CHERRY_LEAVES ||
            blk.block === BlockId.DARK_OAK_LEAVES ||
            blk.block === BlockId.MANGROVE_LEAVES;
          if (isLeaf) {
            ctx.drawImage(this.getRoundedLeaf(blk.block, tex), bx - 1, by - 1, ts + 2, ts + 2);
          } else {
            ctx.drawImage(tex, bx, by, ts, ts);
          }
        }
        ctx.restore();
      }
    }

    // Polar bear winter food stockpiles next to snowy dens
    if (!isNether && state.world.bearCaches && state.world.bearCaches.length > 0) {
      this.drawBearFoodCaches(ctx, state.world.bearCaches, ox, oy, ts, w, h, state.elapsed);
    }

    // Mobs & Villagers
    for (const m of state.mobs) {
      const sx = ox + m.x * ts;
      const sy = oy + m.y * ts;
      if (sx < -ts * 3 || sx > w + ts * 3 || sy < -ts * 3 || sy > h + ts * 3) continue;
      const ltx = Math.max(lMinX, Math.min(lMaxX, Math.floor(m.x)));
      const lty = Math.max(lMinY, Math.min(lMaxY, Math.floor(m.y - 0.5)));
      const light = this.lightBuf[(lty - lMinY) * lw + (ltx - lMinX)] ?? 1;
      const isNearTame =
        Boolean(TAME_CONFIG[m.kind]) &&
        m.deadTimer <= 0 &&
        Math.hypot(m.x - state.player.x, m.y - state.player.y) <= 4.0;
      const mobCol = Math.max(0, Math.min(state.world.biomes.length - 1, Math.floor(m.x)));
      const mobBiome = (state.world.biomes[mobCol] ?? 'plains') as BiomeType;
      this.drawMob(ctx, m, sx, sy, ts, light, state.elapsed, m.id === state.nearbyVillagerId, isNearTame, state.ridingMobId === m.id, state.season, mobBiome);
    }

    // Poetic warm-night fireflies dancing around forest trees, blossoms & grass
    if (shouldSpawnNightFireflies({ dimension: state.dimension, season: state.season, weather: activeWeather, daylight })) {
      this.drawWorldNightFireflies(ctx, state.world, ox, oy, ts, minX, maxX, daylight, state.season, state.elapsed, state.shelterFactor ?? 0);
    }

    // Remote multiplayer peers in same dimension
    if (state.remotePlayers && state.remotePlayers.length > 0) {
      for (const rp of state.remotePlayers) {
        const rsx = ox + rp.x * ts;
        const rsy = oy + rp.y * ts;
        if (rsx < -ts * 3 || rsx > w + ts * 3 || rsy < -ts * 3 || rsy > h + ts * 3) continue;
        this.drawRemotePlayer(ctx, rp, rsx, rsy, ts, state.elapsed);
      }
    }

    // Customizable AI Companion Bot
    if (state.aiBot && state.aiBot.enabled) {
      const bsx = ox + state.aiBot.x * ts;
      const bsy = oy + state.aiBot.y * ts;
      if (bsx >= -ts * 4 && bsx <= w + ts * 4 && bsy >= -ts * 4 && bsy <= h + ts * 4) {
        this.drawAiBot(ctx, state.aiBot, state.world, ox, oy, ts, state.elapsed);
      }
    }

    // Non-destructive Spring Tết village decorations (lantern strings, banners, câu đối, hoa mai/đào)
    if (isSpringTetActive(state.season, state.dimension ?? 'overworld')) {
      this.drawSpringTetVillageDecorations(ctx, state.world, ox, oy, ts, w, state.elapsed);
    }

    // Active Bot AI tea table (teapot, teacups, steam, pouring stream, and waiting chevron prompt)
    if (state.aiBot && state.aiBot.enabled && state.aiBot.activity === 'tea_together') {
      this.drawTeaTableOverlay(ctx, state.aiBot, ox, oy, ts, state.elapsed);
    }

    // Player
    this.drawPlayer(
      ctx,
      state.player,
      ox + state.player.x * ts,
      oy + state.player.y * ts,
      ts,
      state.elapsed,
      state.eatProgress ?? 0,
      state.drinkProgress ?? 0
    );
    // Tethered kites tied anywhere in the world
    if (state.world.tetheredKites && state.world.tetheredKites.length > 0) {
      const kitePalettes = [
        ['#ef4444', '#facc15', '#38bdf8', '#4ade80'],
        ['#f472b6', '#fde047', '#38bdf8', '#a78bfa'],
        ['#fb923c', '#facc15', '#a3e635', '#f43f5e'],
      ];
      for (const tk of state.world.tetheredKites) {
        const ax = ox + tk.x * ts;
        const ay = oy + tk.y * ts;
        if (ax < -ts * 6 || ax > w + ts * 6 || ay < -ts * 10 || ay > h + ts * 6) continue;
        // Little wooden peg / knot where the kite string is tied
        ctx.save();
        ctx.fillStyle = '#78350f';
        ctx.fillRect(ax - 3, ay - 6, 6, 10);
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(ax, ay - 4, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
        this.drawFlyingKite(
          ctx,
          ax,
          ay - 4,
          tk.facing ?? 1,
          state.elapsed,
          tk.id * 1.7,
          kitePalettes[Math.abs(tk.colorSet ?? tk.id) % kitePalettes.length],
          tk.height ?? 1.0
        );
      }
    }

    const pHeld = state.player.inventory[state.player.selectedSlot];
    if (state.kiteFlying !== false && pHeld?.id === 'kite' && !state.player.sleeping && !state.player.crawling) {
      this.drawFlyingKite(
        ctx,
        ox + (state.player.x + state.player.facing * 0.34) * ts,
        oy + (state.player.y - 1.15) * ts,
        state.player.facing,
        state.elapsed,
        1,
        ['#ef4444', '#facc15', '#38bdf8', '#4ade80'],
        state.kiteHeight ?? 1.0
      );
    }

    // Colorful Spring Tết sky fireworks bursting over villages
    if (state.springFireworks && state.springFireworks.length > 0 && isSpringTetActive(state.season, state.dimension ?? 'overworld')) {
      this.drawSpringFireworks(ctx, state.springFireworks, ox, oy, ts);
    }

    // Fishing rod casting whip animation, parabolic flying bobber, line, ripple & real hooked fish
    if (state.fishing) {
      const f = state.fishing;
      const facing = state.player.facing;
      const castT = f.phase === 'casting' ? Math.max(0, Math.min(1, f.castProgress ?? 1)) : 1;
      const whip = f.phase === 'casting' ? Math.sin(castT * Math.PI) : 0;
      const rodX = ox + (state.player.x + facing * 0.56) * ts;
      const rodY = oy + (state.player.y - (state.player.crawling ? 0.55 : 1.05)) * ts;
      const bobDip = f.phase === 'bite' ? Math.sin(state.elapsed * 22) * 5 : Math.sin(state.elapsed * 3.5) * 2;
      const startBx = ox + (f.castStartX ?? state.player.x + facing * 0.9) * ts;
      const startBy = oy + (f.castStartY ?? state.player.y - 1.35) * ts;
      const endBx = ox + f.bobberX * ts;
      const endBy = oy + f.bobberY * ts + bobDip;
      const bx = f.phase === 'casting' ? startBx + (endBx - startBx) * castT : endBx;
      const by =
        f.phase === 'casting'
          ? startBy + (endBy - startBy) * castT - Math.sin(castT * Math.PI) * 74
          : endBy;

      ctx.save();
      // Animated curved rod whip-back -> forward flick -> bent under bite tension
      const tipX = rodX + facing * (20 - whip * 12 + (f.phase === 'bite' ? 6 : 0));
      const tipY = rodY - 19 - whip * 16 + (f.phase === 'bite' ? 9 : 0);
      ctx.strokeStyle = '#8b5a2b';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rodX - facing * 8, rodY + 10);
      ctx.quadraticCurveTo(rodX + facing * (6 - whip * 8), rodY - 11 - whip * 8, tipX, tipY);
      ctx.stroke();

      // Clip visual fishing line to first solid block so it never draws through walls/ground
      const tipWorldX = (tipX - ox) / ts;
      const tipWorldY = (tipY - oy) / ts;
      const bobWorldX = (bx - ox) / ts;
      const bobWorldY = (by - oy) / ts;
      let drawBx = bx;
      let drawBy = by;
      let lineBlocked = false;
      const distW = Math.hypot(bobWorldX - tipWorldX, bobWorldY - tipWorldY);
      if (distW >= 0.25) {
        const steps = Math.max(6, Math.ceil(distW * 6));
        const endTx = Math.floor(bobWorldX);
        const endTy = Math.floor(bobWorldY);
        for (let si = 1; si < steps; si++) {
          const t = si / steps;
          if (t < 0.08) continue;
          const wx = tipWorldX + (bobWorldX - tipWorldX) * t;
          const wy = tipWorldY + (bobWorldY - tipWorldY) * t;
          const tx = Math.floor(wx);
          const ty = Math.floor(wy);
          if (tx === endTx && ty === endTy) continue;
          if (
            tx >= 0 &&
            tx < state.world.width &&
            ty >= 0 &&
            ty < state.world.height &&
            BLOCK_DEFS[state.world.tiles[ty * state.world.width + tx] as BlockId]?.solid
          ) {
            drawBx = ox + wx * ts;
            drawBy = oy + wy * ts;
            lineBlocked = true;
            break;
          }
        }
      }

      // Baited hook glint near bobber while waiting
      ctx.strokeStyle = f.phase === 'bite' ? 'rgba(255,255,255,0.95)' : 'rgba(235,244,255,0.84)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      const midX = (tipX + drawBx) * 0.5;
      const midY = (tipY + drawBy) * 0.5 + (lineBlocked ? 0 : f.phase === 'bite' ? -4 : f.phase === 'casting' ? -14 : 18);
      ctx.quadraticCurveTo(midX, midY, drawBx, drawBy);
      ctx.stroke();

      // Water ripple rings & gentle glowing catch aura while fishing
      if (!lineBlocked && f.phase !== 'casting') {
        const rippleR = 6 + ((state.elapsed * (f.phase === 'bite' ? 30 : 11)) % (f.phase === 'bite' ? 22 : 14));
        ctx.strokeStyle = f.phase === 'bite' ? 'rgba(134,239,172,0.88)' : 'rgba(200,240,255,0.62)';
        ctx.lineWidth = f.phase === 'bite' ? 2.4 : 1.8;
        ctx.beginPath();
        ctx.ellipse(bx, by + 3, rippleR, rippleR * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
        const rippleR2 = 3 + (((state.elapsed * 11) + 7) % 14);
        ctx.strokeStyle = 'rgba(224,242,254,0.34)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(bx, by + 3, rippleR2, rippleR2 * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Smooth bobber + bait pellet underneath while waiting
      const bobFloat = f.phase === 'bite' ? Math.sin(state.elapsed * 14) * 3.5 : Math.sin(state.elapsed * 3.4) * 1.4;
      ctx.fillStyle = '#e03131';
      ctx.beginPath();
      ctx.arc(bx, by - 2 + bobFloat, 5.2, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by - 2 + bobFloat, 5.2, 0, Math.PI);
      ctx.fill();
      if (f.phase === 'waiting') {
        ctx.strokeStyle = 'rgba(220,240,255,0.75)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(bx, by + 3 + bobFloat);
        ctx.lineTo(bx, by + 11 + bobFloat * 0.7);
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(bx, by + 12 + bobFloat * 0.7, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Exclamation mark & hooked species leaping smoothly when a real fish bites!
      if (f.phase === 'bite') {
        const jumpY = by - 14 - Math.abs(Math.sin(state.elapsed * 7.5)) * 12;
        const fishColor =
          f.hookedMobKind === 'salmon'
            ? '#e86f51'
            : f.hookedMobKind === 'tropical_fish'
              ? '#ffbe0b'
              : '#7dd3fc';
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 17px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', bx, by - 24 + bobFloat * 0.4);
        ctx.save();
        ctx.translate(bx + Math.sin(state.elapsed * 6.5) * 10, jumpY);
        ctx.rotate(Math.cos(state.elapsed * 6.5) * 0.35);
        ctx.fillStyle = fishColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, 7.5, 4.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(-11, -3.5);
        ctx.lineTo(-11, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // Projectiles (arrows, ender eyes, fireballs)
    for (const p of state.projectiles) {
      const sx = ox + p.x * ts;
      const sy = oy + p.y * ts;
      ctx.save();
      ctx.translate(sx, sy);
      if (p.kind === 'ender_eye') {
        ctx.fillStyle = 'rgba(110, 231, 183, 0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#065f46';
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ecfdf5';
        ctx.fillRect(-1.5, -2.5, 3, 5);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(-1, -1.5, 2, 3);
      } else if (p.kind === 'blaze_fireball') {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ghast_fireball') {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.38)';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(-1.5, -1.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'witch_poison') {
        ctx.fillStyle = 'rgba(132, 204, 22, 0.36)';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(p.angle * 0.6 + state.elapsed * 7);
        ctx.fillStyle = '#d8b4fe';
        ctx.fillRect(-3.5, -5.5, 7, 3);
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(0, 1.5, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7e22ce';
        ctx.fillRect(-2, -1.5, 4, 2);
        ctx.fillStyle = '#ecfccb';
        ctx.fillRect(-2, 0.5, 2, 2.5);
      } else if (p.kind === 'evoker_orb') {
        const pulse = 1 + Math.sin(state.elapsed * 16) * 0.16;
        ctx.fillStyle = 'rgba(168, 85, 247, 0.34)';
        ctx.beginPath();
        ctx.arc(0, 0, 11 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1.5, -1.5, 2.5, 2.5);
      } else {
        ctx.rotate(p.angle);
        ctx.fillStyle = '#754e27';
        ctx.fillRect(-10, -1, 18, 2);
        ctx.fillStyle = '#d4dbe0';
        ctx.fillRect(7, -3, 5, 6);
        ctx.fillStyle = '#f5f5f5';
        ctx.fillRect(-12, -3, 4, 6);
      }
      ctx.restore();
    }

    // Free-direction hold-to-draw bow trajectory preview & charge ring
    if (state.bowAim && state.bowAim.active) {
      const { charge, angle, originX, originY } = state.bowAim;
      const speed = 12 + charge * 16;
      const grav = 11.5 - charge * 2.5;
      const vx0 = Math.cos(angle) * speed;
      const vy0 = Math.sin(angle) * speed;
      ctx.save();
      for (let step = 1; step <= 11; step++) {
        const t = step * 0.085;
        const px = originX + vx0 * t;
        const py = originY + vy0 * t + 0.5 * grav * t * t;
        const sx = ox + px * ts;
        const sy = oy + py * ts;
        ctx.globalAlpha = Math.max(0.18, 0.92 - step * 0.068);
        ctx.fillStyle = charge >= 0.95 ? '#fde047' : '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, step === 1 ? 3.5 : Math.max(1.8, 3.2 - step * 0.12), 0, Math.PI * 2);
        ctx.fill();
      }
      const pSx = ox + originX * ts;
      const pSy = oy + originY * ts;
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = charge >= 0.95 ? '#facc15' : '#9be870';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pSx, pSy, 18, angle - Math.PI * 0.35 * Math.max(0.15, charge), angle + Math.PI * 0.35 * Math.max(0.15, charge));
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const pt of state.particles) {
      if (!pt.active) continue;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.fillRect(
        Math.round(ox + pt.x * ts - pt.size / 2),
        Math.round(oy + pt.y * ts - pt.size / 2),
        pt.size,
        pt.size
      );
    }
    ctx.globalAlpha = 1;

    // Floating damage/pickup texts
    ctx.font = 'bold 14px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    for (const ft of state.floatingTexts) {
      if (!ft.active) continue;
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.globalAlpha = alpha;
      const fx = ox + ft.x * ts;
      const fy = oy + ft.y * ts;
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#181410';
      ctx.strokeText(ft.text, fx, fy);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, fx, fy);
    }
    ctx.globalAlpha = 1;

    // Weather & seasonal ambient effects (Overworld only; Nether uses ember motes in sky/world)
    const getWorldBlock = (tx: number, ty: number): BlockId => {
      if (tx < 0 || tx >= worldW || ty < 0 || ty >= worldH) return ty < 0 ? BlockId.AIR : BlockId.BEDROCK;
      return (state.world.tiles[ty * worldW + tx] ?? BlockId.AIR) as BlockId;
    };
    const shelterFactor = isNether ? 1 : (state.shelterFactor ?? 0);
    if (!isNether) {
      this.weatherFx.update({
        weather: activeWeather,
        dt: state.dt ?? 0.016,
        elapsed: state.elapsed,
        camMinX: minX,
        camMaxX: maxX,
        camMinY: minY,
        camMaxY: maxY,
        shelterFactor,
        getBlock: getWorldBlock,
      });
      this.weatherFx.render(ctx, ox, oy, ts, activeWeather, state.elapsed, getWorldBlock);
      this.drawWeatherAndSeasonFx(
        ctx,
        w,
        h,
        state.season,
        activeWeather,
        daylight,
        state.elapsed,
        state.lightningFlash,
        shelterFactor
      );
    }

    // Subtle deep-cave / night edge vignette
    if (daylight < 0.5 || state.player.y > 46) {
      const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      const strength = state.player.y > 46 ? 0.42 : 0.26;
      vig.addColorStop(1, `rgba(8, 10, 18, ${strength})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    // Critical HP red edge flash
    if (state.player.hp <= 6 && state.showHudReticle) {
      const pulse = 0.14 + Math.sin(state.elapsed * 6) * 0.08;
      const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(180,0,0,0)');
      vig.addColorStop(1, `rgba(185, 25, 25, ${pulse})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    // Dreamy translucent sleep vignette keeping night->dawn->morning sky clearly visible!
    if (state.sleepOverlay !== undefined && state.sleepOverlay > 0) {
      const sp = state.sleepOverlay;
      const edgeAlpha = Math.sin(sp * Math.PI) * 0.34;
      const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(12, 16, 36, 0)');
      vig.addColorStop(1, `rgba(10, 14, 30, ${edgeAlpha.toFixed(2)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Gentle golden sunrise sheen as dawn nears
      if (sp > 0.55) {
        const sunGlow = Math.sin(((sp - 0.55) / 0.45) * Math.PI) * 0.16;
        ctx.fillStyle = `rgba(255, 206, 122, ${sunGlow.toFixed(2)})`;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.save();
      ctx.font = 'bold 20px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20, 16, 14, 0.85)';
      const label = sp < 0.78 ? 'Đang ngủ qua đêm...' : 'Chào buổi sáng!';
      const floatY = h * 0.22 + Math.sin(state.elapsed * 2.5) * 3;
      ctx.strokeText(label, w / 2, floatY);
      ctx.fillStyle = sp < 0.78 ? '#dce6ff' : '#ffe88a';
      ctx.fillText(label, w / 2, floatY);
      ctx.restore();
    }
  }

  private drawSky(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    timeOfDay: number,
    daylight: number,
    camX: number,
    elapsed: number,
    season: Season,
    weather: RegionalWeatherKind,
    isNether = false,
    currentBiome?: string,
    day = 1
  ) {
    if (isNether) {
      const nGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (currentBiome === 'warped_forest') {
        nGrad.addColorStop(0, '#0e2830');
        nGrad.addColorStop(0.55, '#194954');
        nGrad.addColorStop(1, '#266b75');
      } else if (currentBiome === 'soul_sand_valley') {
        nGrad.addColorStop(0, '#10202e');
        nGrad.addColorStop(0.55, '#203b52');
        nGrad.addColorStop(1, '#31546b');
      } else if (currentBiome === 'crimson_forest') {
        nGrad.addColorStop(0, '#330816');
        nGrad.addColorStop(0.55, '#66152c');
        nGrad.addColorStop(1, '#942838');
      } else if (currentBiome === 'basalt_deltas') {
        nGrad.addColorStop(0, '#1e1b24');
        nGrad.addColorStop(0.55, '#3b3442');
        nGrad.addColorStop(1, '#574c5e');
      } else if (currentBiome === 'magma_caverns') {
        nGrad.addColorStop(0, '#2e0804');
        nGrad.addColorStop(0.55, '#6b1808');
        nGrad.addColorStop(1, '#a8320e');
      } else if (currentBiome === 'glowstone_groves') {
        nGrad.addColorStop(0, '#291c08');
        nGrad.addColorStop(0.55, '#593d12');
        nGrad.addColorStop(1, '#8c621c');
      } else if (currentBiome === 'quartz_spires') {
        nGrad.addColorStop(0, '#241821');
        nGrad.addColorStop(0.55, '#4d3646');
        nGrad.addColorStop(1, '#785a6e');
      } else {
        nGrad.addColorStop(0, '#1c0508');
        nGrad.addColorStop(0.55, '#420c10');
        nGrad.addColorStop(1, '#631710');
      }
      ctx.fillStyle = nGrad;
      ctx.fillRect(0, 0, w, h);

      // Warm lava-lake glow near horizon & rising ember motes
      const emberGlow = ctx.createLinearGradient(0, h * 0.55, 0, h);
      emberGlow.addColorStop(0, 'rgba(255, 92, 24, 0)');
      emberGlow.addColorStop(
        1,
        currentBiome === 'warped_forest' || currentBiome === 'soul_sand_valley'
          ? 'rgba(86, 224, 245, 0.22)'
          : 'rgba(255, 98, 28, 0.24)'
      );
      ctx.fillStyle = emberGlow;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);

      for (let i = 0; i < 34; i++) {
        const ex = (((i * 191.7 - camX * 12 + Math.sin(elapsed * 1.4 + i) * 26) % w) + w) % w;
        const ey = (((h - ((elapsed * (22 + (i % 4) * 7) + i * 73) % (h + 30))) % (h + 30)) + (h + 30)) % (h + 30);
        const flick = 0.4 + 0.6 * Math.abs(Math.sin(elapsed * 3.5 + i * 1.7));
        ctx.fillStyle = i % 3 === 0 ? `rgba(255, 224, 120, ${flick.toFixed(2)})` : `rgba(255, 118, 46, ${(flick * 0.85).toFixed(2)})`;
        ctx.fillRect(ex, ey, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
      }
      return;
    }

    // === POETIC, ROMANTIC MULTI-STOP DAY & NIGHT SKY ===
    const angle = timeOfDay * Math.PI * 2;
    const sunSin = Math.sin(angle);
    const sunCos = Math.cos(angle);
    const isDawnSide = sunCos > 0;

    const cloudProfile = getSkyCloudProfile(weather, daylight);
    const clearBoost = cloudProfile.clearBlueBoost;

    const dayTop: [number, number, number] =
      clearBoost > 0
        ? (season === 'autumn' ? [34, 118, 232] :
           season === 'winter' ? [46, 138, 238] :
           season === 'summer' ? [14, 108, 240] : [20, 122, 244])
        : (season === 'autumn' ? [76, 118, 192] :
           season === 'winter' ? [94, 146, 210] :
           season === 'summer' ? [38, 118, 224] : [58, 136, 228]);
    const dayMid: [number, number, number] =
      clearBoost > 0
        ? (season === 'autumn' ? [112, 184, 248] :
           season === 'winter' ? [132, 204, 252] :
           season === 'summer' ? [82, 186, 255] : [96, 198, 255])
        : (season === 'autumn' ? [168, 182, 222] :
           season === 'winter' ? [174, 212, 240] :
           season === 'summer' ? [124, 194, 252] : [142, 206, 250]);
    const dayBot: [number, number, number] =
      clearBoost > 0
        ? (season === 'autumn' ? [216, 238, 255] :
           season === 'winter' ? [212, 240, 255] :
           season === 'summer' ? [190, 236, 255] : [204, 242, 255])
        : (season === 'autumn' ? [252, 222, 188] :
           season === 'winter' ? [232, 244, 255] :
           season === 'summer' ? [222, 246, 255] : [244, 232, 244]);

    const twilightTop: [number, number, number] = isDawnSide ? [68, 72, 138] : [48, 38, 96];
    const twilightMid: [number, number, number] = isDawnSide ? [198, 132, 178] : [174, 96, 148];
    const twilightBot: [number, number, number] = isDawnSide ? [255, 206, 168] : [255, 146, 98];

    const nightTop: [number, number, number] = [6, 10, 28];
    const nightMid: [number, number, number] = [16, 26, 62];
    const nightBot: [number, number, number] = [38, 42, 86];

    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.82);
    if (daylight > 0.62) {
      const t = (daylight - 0.62) / 0.38;
      grad.addColorStop(0, lerpColor(twilightTop, dayTop, t));
      grad.addColorStop(0.52, lerpColor(twilightMid, dayMid, t));
      grad.addColorStop(1, lerpColor(twilightBot, dayBot, t));
    } else if (daylight > 0.28) {
      const t = (daylight - 0.28) / 0.34;
      grad.addColorStop(0, lerpColor(nightTop, twilightTop, t));
      grad.addColorStop(0.52, lerpColor(nightMid, twilightMid, t));
      grad.addColorStop(1, lerpColor(nightBot, twilightBot, t));
    } else {
      grad.addColorStop(0, lerpColor(nightTop, nightTop, 1));
      grad.addColorStop(0.58, lerpColor(nightMid, nightMid, 1));
      grad.addColorStop(1, lerpColor(nightBot, nightBot, 1));
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle romantic horizon glow band during golden hour (dawn & sunset)
    const goldenAmt = Math.max(0, 1 - Math.abs(daylight - 0.56) / 0.24);
    if (goldenAmt > 0.04) {
      const hg = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.82);
      hg.addColorStop(0, 'rgba(255, 190, 150, 0)');
      hg.addColorStop(0.68, isDawnSide
        ? `rgba(255, 198, 214, ${(0.24 * goldenAmt).toFixed(3)})`
        : `rgba(255, 142, 92, ${(0.28 * goldenAmt).toFixed(3)})`);
      hg.addColorStop(1, isDawnSide
        ? `rgba(255, 224, 178, ${(0.34 * goldenAmt).toFixed(3)})`
        : `rgba(255, 186, 112, ${(0.38 * goldenAmt).toFixed(3)})`);
      ctx.fillStyle = hg;
      ctx.fillRect(0, h * 0.42, w, h * 0.42);
    }

    // Overcast & regional atmospheric sky tint
    if (weather === 'rain' || weather === 'thunder' || weather === 'monsoon') {
      ctx.fillStyle =
        weather === 'thunder'
          ? 'rgba(24, 32, 48, 0.44)'
          : weather === 'monsoon'
            ? 'rgba(20, 46, 66, 0.36)'
            : 'rgba(54, 68, 92, 0.26)';
      ctx.fillRect(0, 0, w, h);
    } else if (weather === 'snow' || weather === 'blizzard') {
      ctx.fillStyle = weather === 'blizzard' ? 'rgba(195, 222, 248, 0.34)' : 'rgba(206, 222, 240, 0.2)';
      ctx.fillRect(0, 0, w, h);
    } else if (weather === 'sandstorm') {
      ctx.fillStyle = 'rgba(214, 164, 86, 0.32)';
      ctx.fillRect(0, 0, w, h);
    } else if (weather === 'heatwave') {
      ctx.fillStyle = 'rgba(255, 194, 88, 0.14)';
      ctx.fillRect(0, 0, w, h);
    } else if (weather === 'swamp_mist') {
      ctx.fillStyle = 'rgba(128, 174, 162, 0.2)';
      ctx.fillRect(0, 0, w, h);
    } else if (weather === 'rainbow_shower') {
      ctx.fillStyle = 'rgba(90, 134, 174, 0.14)';
      ctx.fillRect(0, 0, w, h);
    } else if (weather === 'blossom_breeze' || weather === 'petal_storm') {
      ctx.fillStyle = weather === 'petal_storm' ? 'rgba(255, 196, 224, 0.18)' : 'rgba(255, 206, 224, 0.11)';
      ctx.fillRect(0, 0, w, h);
    } else if (weather === 'meteor_shower') {
      ctx.fillStyle = 'rgba(16, 20, 56, 0.36)';
      ctx.fillRect(0, 0, w, h);
    } else if (weather === 'golden_mist') {
      ctx.fillStyle = 'rgba(255, 214, 118, 0.18)';
      ctx.fillRect(0, 0, w, h);
    } else if (weather === 'diamond_frost') {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
      ctx.fillRect(0, 0, w, h);
    }

    // === ROMANTIC DRY-NIGHT STARRY SKY, MILKY WAY & CONSTELLATIONS (hidden during rain/storm/snow) ===
    if (!isNether && shouldRenderStarryNightSky(daylight, weather)) {
      const starAlpha = Math.min(1, Math.max(0.15, (0.62 - daylight) / 0.36));

      // Dreamy rose-violet Milky Way celestial nebula sweeping diagonally across the sky
      ctx.save();
      ctx.translate(w * 0.52, h * 0.23);
      ctx.rotate(-0.24);
      const mw = ctx.createLinearGradient(0, -145, 0, 145);
      mw.addColorStop(0, 'rgba(99, 102, 241, 0)');
      mw.addColorStop(0.24, `rgba(129, 140, 248, ${(0.09 * starAlpha).toFixed(3)})`);
      mw.addColorStop(0.44, `rgba(216, 180, 254, ${(0.18 * starAlpha).toFixed(3)})`);
      mw.addColorStop(0.56, `rgba(249, 168, 212, ${(0.15 * starAlpha).toFixed(3)})`);
      mw.addColorStop(0.76, `rgba(125, 211, 252, ${(0.1 * starAlpha).toFixed(3)})`);
      mw.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = mw;
      ctx.fillRect(-w * 0.9, -145, w * 1.8, 290);
      ctx.restore();

      // Delicate glowing celestial constellations (Heart, Crown & Northern Dipper silhouettes)
      const constellations: Array<Array<[number, number]>> = [
        [
          [0.18, 0.22],
          [0.21, 0.16],
          [0.25, 0.21],
          [0.29, 0.16],
          [0.32, 0.22],
          [0.25, 0.31],
          [0.18, 0.22],
        ],
        [
          [0.54, 0.15],
          [0.59, 0.18],
          [0.64, 0.16],
          [0.68, 0.21],
          [0.74, 0.2],
          [0.76, 0.26],
          [0.69, 0.27],
        ],
        [
          [0.82, 0.14],
          [0.86, 0.11],
          [0.9, 0.14],
          [0.88, 0.19],
        ],
      ];
      ctx.save();
      for (const line of constellations) {
        ctx.strokeStyle = `rgba(224, 231, 255, ${(0.24 * starAlpha).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 0; k < line.length; k++) {
          const cxp = (((line[k][0] * w - camX * 0.65) % w) + w) % w;
          const cyp = line[k][1] * h;
          if (k === 0) ctx.moveTo(cxp, cyp);
          else ctx.lineTo(cxp, cyp);
        }
        ctx.stroke();
        for (let k = 0; k < line.length; k++) {
          const cxp = (((line[k][0] * w - camX * 0.65) % w) + w) % w;
          const cyp = line[k][1] * h;
          ctx.fillStyle = `rgba(255, 251, 235, ${(0.85 * starAlpha).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(cxp, cyp, 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Multi-depth jewel-tinted starfield (210 shimmering stars + 18 glowing starlight beacons)
      const starPalette = ['#fffdf5', '#dbeafe', '#fde68a', '#fbcfe8', '#bae6fd', '#ddd6fe'];
      for (let i = 0; i < 210; i++) {
        const sx = (((i * 179.7 + (i % 11) * 31 - camX * (i % 3 === 0 ? 1.4 : 0.85)) % w) + w) % w;
        const bandH = i < 120 ? h * 0.64 : h * 0.42;
        const sy = ((i * 83.3 + (i % 7) * 23) % bandH);
        const tw = 0.45 + 0.55 * Math.sin(elapsed * (1.1 + (i % 6) * 0.42) + i * 1.97);
        const isBeacon = i % 12 === 0;
        const isMedium = i % 4 === 0;
        const sa = starAlpha * tw * (isBeacon ? 1 : isMedium ? 0.85 : 0.56);
        ctx.globalAlpha = sa;
        const col = starPalette[i % starPalette.length];
        ctx.fillStyle = col;
        const sr = isBeacon ? 2.25 : isMedium ? 1.45 : 0.9;
        if (isBeacon) {
          const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 7.5);
          glow.addColorStop(0, col);
          glow.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(sx, sy, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
        }
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
        if (isBeacon) {
          const glint = 5.5 + tw * 2.5;
          ctx.fillRect(sx - glint, sy - 0.55, glint * 2, 1.1);
          ctx.fillRect(sx - 0.55, sy - glint, 1.1, glint * 2);
        }
      }
      ctx.globalAlpha = 1;

      // Romantic paired shooting stars with warm rose-gold & celestial-blue tails
      if (weather === 'clear' || weather === 'blossom_breeze' || weather === 'golden_mist') {
        for (let si = 0; si < 2; si++) {
          const shootCycle = (elapsed * (si === 0 ? 0.14 : 0.1) + si * 0.54) % 1;
          if (shootCycle < 0.24) {
            const p = shootCycle / 0.24;
            const shX = w * (si === 0 ? 0.82 : 0.44) - p * w * 0.36;
            const shY = h * (si === 0 ? 0.08 : 0.14) + p * h * 0.24;
            const sa = Math.sin(p * Math.PI) * starAlpha * 0.92;
            const sg = ctx.createLinearGradient(shX, shY, shX + 82, shY - 52);
            sg.addColorStop(0, `rgba(255, 252, 240, ${sa.toFixed(2)})`);
            sg.addColorStop(0.4, si === 0 ? `rgba(249, 168, 212, ${(sa * 0.72).toFixed(2)})` : `rgba(186, 230, 253, ${(sa * 0.72).toFixed(2)})`);
            sg.addColorStop(1, 'rgba(200, 220, 255, 0)');
            ctx.save();
            ctx.strokeStyle = sg;
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(shX, shY);
            ctx.lineTo(shX + 82, shY - 52);
            ctx.stroke();
            ctx.fillStyle = `rgba(255, 255, 245, ${sa.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(shX, shY, 2.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    }

    // Poetic & Romantic Aurora Borealis (Seamless Sky-Blending) on Aurora nights
    if (!isNether && isAuroraNight(day, daylight)) {
      const auroraAlpha = Math.min(1, Math.max(0.28, (0.54 - daylight) / 0.28));
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // 1. Deep atmospheric aurora sky wash that melts seamlessly into the starry sky without edges
      const wash1 = ctx.createRadialGradient(w * 0.36, h * 0.14, 10, w * 0.38, h * 0.22, Math.max(w, h) * 0.68);
      wash1.addColorStop(0, `rgba(52, 211, 153, ${(0.18 * auroraAlpha).toFixed(3)})`);
      wash1.addColorStop(0.35, `rgba(45, 212, 191, ${(0.12 * auroraAlpha).toFixed(3)})`);
      wash1.addColorStop(0.68, `rgba(129, 140, 248, ${(0.07 * auroraAlpha).toFixed(3)})`);
      wash1.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = wash1;
      ctx.fillRect(0, 0, w, h);

      const wash2 = ctx.createRadialGradient(w * 0.7, h * 0.22, 10, w * 0.68, h * 0.24, Math.max(w, h) * 0.6);
      wash2.addColorStop(0, `rgba(192, 132, 252, ${(0.15 * auroraAlpha).toFixed(3)})`);
      wash2.addColorStop(0.45, `rgba(244, 114, 182, ${(0.09 * auroraAlpha).toFixed(3)})`);
      wash2.addColorStop(0.78, `rgba(56, 189, 248, ${(0.05 * auroraAlpha).toFixed(3)})`);
      wash2.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = wash2;
      ctx.fillRect(0, 0, w, h);

      // Horizontal zenith-to-horizon soft atmospheric harmonizer
      const skyHarmony = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      skyHarmony.addColorStop(0, `rgba(20, 184, 166, ${(0.09 * auroraAlpha).toFixed(3)})`);
      skyHarmony.addColorStop(0.36, `rgba(139, 92, 246, ${(0.11 * auroraAlpha).toFixed(3)})`);
      skyHarmony.addColorStop(0.7, `rgba(56, 189, 248, ${(0.05 * auroraAlpha).toFixed(3)})`);
      skyHarmony.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = skyHarmony;
      ctx.fillRect(0, 0, w, h * 0.72);

      const curtains = [
        {
          yBase: h * 0.24,
          bandH: 185,
          amp: 34,
          freq: 0.0034,
          speed: 0.36,
          raySeed: 1.3,
          pillarHue: '110, 231, 183',
          coreHue: '167, 243, 208',
          stops: [
            [0, 'rgba(167, 243, 208, 0)'],
            [0.24, `rgba(110, 231, 183, ${(0.22 * auroraAlpha).toFixed(3)})`],
            [0.54, `rgba(20, 184, 166, ${(0.44 * auroraAlpha).toFixed(3)})`],
            [0.8, `rgba(56, 189, 248, ${(0.22 * auroraAlpha).toFixed(3)})`],
            [1, 'rgba(52, 211, 153, 0)'],
          ] as [number, string][],
        },
        {
          yBase: h * 0.17,
          bandH: 192,
          amp: 38,
          freq: 0.0029,
          speed: -0.28,
          raySeed: 2.7,
          pillarHue: '216, 180, 254',
          coreHue: '249, 168, 212',
          stops: [
            [0, 'rgba(216, 180, 254, 0)'],
            [0.26, `rgba(244, 114, 182, ${(0.18 * auroraAlpha).toFixed(3)})`],
            [0.55, `rgba(168, 85, 247, ${(0.34 * auroraAlpha).toFixed(3)})`],
            [0.82, `rgba(56, 189, 248, ${(0.2 * auroraAlpha).toFixed(3)})`],
            [1, 'rgba(56, 189, 248, 0)'],
          ] as [number, string][],
        },
        {
          yBase: h * 0.12,
          bandH: 148,
          amp: 26,
          freq: 0.0046,
          speed: 0.48,
          raySeed: 4.1,
          pillarHue: '103, 232, 249',
          coreHue: '251, 182, 206',
          stops: [
            [0, 'rgba(249, 168, 212, 0)'],
            [0.36, `rgba(244, 114, 182, ${(0.22 * auroraAlpha).toFixed(3)})`],
            [0.68, `rgba(103, 232, 249, ${(0.26 * auroraAlpha).toFixed(3)})`],
            [1, 'rgba(110, 231, 183, 0)'],
          ] as [number, string][],
        },
      ];

      const traceSmoothRibbon = (ptsTop: Array<[number, number]>, ptsBot: Array<[number, number]>) => {
        ctx.beginPath();
        ctx.moveTo(ptsTop[0][0], ptsTop[0][1]);
        for (let i = 1; i < ptsTop.length - 1; i++) {
          const xc = (ptsTop[i][0] + ptsTop[i + 1][0]) * 0.5;
          const yc = (ptsTop[i][1] + ptsTop[i + 1][1]) * 0.5;
          ctx.quadraticCurveTo(ptsTop[i][0], ptsTop[i][1], xc, yc);
        }
        ctx.lineTo(ptsTop[ptsTop.length - 1][0], ptsTop[ptsTop.length - 1][1]);
        ctx.lineTo(ptsBot[ptsBot.length - 1][0], ptsBot[ptsBot.length - 1][1]);
        for (let i = ptsBot.length - 2; i >= 1; i--) {
          const xc = (ptsBot[i][0] + ptsBot[i - 1][0]) * 0.5;
          const yc = (ptsBot[i][1] + ptsBot[i - 1][1]) * 0.5;
          ctx.quadraticCurveTo(ptsBot[i][0], ptsBot[i][1], xc, yc);
        }
        ctx.lineTo(ptsBot[0][0], ptsBot[0][1]);
        ctx.closePath();
      };

      const prevFilter = ctx.filter;
      for (const c of curtains) {
        const grad = ctx.createLinearGradient(0, c.yBase - c.bandH * 0.65, 0, c.yBase + c.bandH * 0.62);
        for (const [stop, color] of c.stops) grad.addColorStop(stop, color);
        const step = 28;
        const ptsTop: Array<[number, number]> = [];
        const ptsBot: Array<[number, number]> = [];
        for (let sx = -step; sx <= w + step * 2; sx += step) {
          const w1 = Math.sin(sx * c.freq + elapsed * c.speed) * c.amp;
          const w2 = Math.cos(sx * c.freq * 1.75 - elapsed * c.speed * 0.62) * (c.amp * 0.45);
          const fold = Math.sin(sx * 0.009 + elapsed * 0.72 + c.raySeed) * 18;
          const topY = c.yBase - c.bandH * 0.52 + w1 + w2;
          const botY = c.yBase + c.bandH * 0.44 + w1 * 0.68 + fold;
          ptsTop.push([sx, topY]);
          ptsBot.push([sx, botY]);
        }

        // Outer soft diffused halo dissolving seamlessly into the sky
        ctx.filter = 'blur(12px)';
        ctx.fillStyle = grad;
        traceSmoothRibbon(ptsTop, ptsBot);
        ctx.fill();

        // Delicate luminous inner shimmer ribbon
        ctx.filter = 'blur(4px)';
        ctx.globalAlpha = 0.72;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.filter = prevFilter || 'none';

        // Silky vertical aurora plasma curtains drifting upward into the zenith
        for (let sx = 18; sx < w; sx += 30) {
          const shimmer = 0.5 + 0.5 * Math.sin(sx * 0.024 + elapsed * 1.15 + c.raySeed * 2.1);
          if (shimmer < 0.3) continue;
          const w1 = Math.sin(sx * c.freq + elapsed * c.speed) * c.amp;
          const w2 = Math.cos(sx * c.freq * 1.75 - elapsed * c.speed * 0.62) * (c.amp * 0.45);
          const drift = Math.sin(elapsed * 0.65 + sx * 0.012) * 11;
          const rTop = c.yBase - c.bandH * 0.72 + w1 + w2;
          const rBot = c.yBase + c.bandH * 0.42 + w1 * 0.68;
          const beam = ctx.createRadialGradient(
            sx + drift * 0.4,
            (rTop + rBot) * 0.55,
            2,
            sx + drift * 0.4,
            (rTop + rBot) * 0.55,
            (rBot - rTop) * 0.6
          );
          beam.addColorStop(0, `rgba(${c.coreHue}, ${(0.22 * shimmer * auroraAlpha).toFixed(3)})`);
          beam.addColorStop(0.5, `rgba(${c.pillarHue}, ${(0.1 * shimmer * auroraAlpha).toFixed(3)})`);
          beam.addColorStop(1, `rgba(${c.pillarHue}, 0)`);
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.ellipse(sx + drift * 0.4, (rTop + rBot) * 0.55, 16, (rBot - rTop) * 0.55, drift * 0.018, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Celestial twinkling aurora stardust & romantic rose-emerald sparkles
      for (let i = 0; i < 32; i++) {
        const px = ((i * 173 + elapsed * (6 + (i % 4) * 2.4)) % (w + 40)) - 20;
        const py = h * (0.05 + ((i * 29) % 30) * 0.01) + Math.sin(elapsed * 1.1 + i) * 12;
        const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(elapsed * 2.8 + i * 1.7));
        const r = 1.3 + (i % 3) * 0.6;
        ctx.fillStyle =
          i % 4 === 0
            ? `rgba(244, 114, 182, ${(0.52 * tw * auroraAlpha).toFixed(2)})`
            : i % 4 === 1
              ? `rgba(253, 224, 71, ${(0.42 * tw * auroraAlpha).toFixed(2)})`
              : `rgba(167, 243, 208, ${(0.58 * tw * auroraAlpha).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Rare meteor shower shooting stars streaking gracefully across the sky!
    if (!isNether && weather === 'meteor_shower') {
      ctx.save();
      ctx.lineCap = 'round';
      for (let mi = 0; mi < 7; mi++) {
        const cycle = (elapsed * (0.48 + (mi % 3) * 0.14) + mi * 0.37) % 1;
        const startX = ((mi * 239 + 140) % (w + 180));
        const startY = ((mi * 71) % Math.max(80, h * 0.28)) - 20;
        const headX = startX - cycle * (w * 0.42);
        const headY = startY + cycle * (h * 0.56);
        const tailLen = 85 + (mi % 3) * 28;
        const alpha = Math.sin(cycle * Math.PI) * 0.92;
        if (alpha <= 0.04) continue;
        const mgrad = ctx.createLinearGradient(headX, headY, headX + tailLen * 0.72, headY - tailLen * 0.72);
        mgrad.addColorStop(0, `rgba(255, 252, 224, ${alpha.toFixed(2)})`);
        mgrad.addColorStop(0.35, `rgba(251, 191, 36, ${(alpha * 0.72).toFixed(2)})`);
        mgrad.addColorStop(1, 'rgba(167, 139, 250, 0)');
        ctx.strokeStyle = mgrad;
        ctx.lineWidth = mi % 2 === 0 ? 3.2 : 2.2;
        ctx.beginPath();
        ctx.moveTo(headX, headY);
        ctx.lineTo(headX + tailLen * 0.72, headY - tailLen * 0.72);
        ctx.stroke();
        ctx.fillStyle = `rgba(255, 255, 235, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(headX, headY, mi % 2 === 0 ? 3.4 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // === PHOTOREALISTIC SUN (soft corona, atmospheric scattering, crepuscular rays) ===
    const sunX = w * 0.5 - sunCos * (w * 0.44);
    const sunY = h * 0.58 - sunSin * (h * 0.46);
    if (sunSin > -0.18) {
      const sunVis = Math.max(0, Math.min(1, (sunSin + 0.18) / 0.35));
      const warmLow = Math.max(0, 1 - Math.max(0, sunSin) / 0.45);
      const stormDim = weather === 'rain' || weather === 'thunder' || weather === 'monsoon' ? 0.35 : 1;
      const effVis = sunVis * stormDim;

      ctx.save();
      // Wide Rayleigh atmospheric scatter halo
      const scatter = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 260);
      scatter.addColorStop(0, warmLow > 0.3
        ? `rgba(255, 214, 152, ${(0.55 * effVis).toFixed(3)})`
        : `rgba(255, 248, 224, ${(0.45 * effVis).toFixed(3)})`);
      scatter.addColorStop(0.22, warmLow > 0.3
        ? `rgba(255, 166, 110, ${(0.26 * effVis).toFixed(3)})`
        : `rgba(255, 238, 186, ${(0.20 * effVis).toFixed(3)})`);
      scatter.addColorStop(0.55, `rgba(255, 222, 178, ${(0.07 * effVis).toFixed(3)})`);
      scatter.addColorStop(1, 'rgba(255, 222, 178, 0)');
      ctx.fillStyle = scatter;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 260, 0, Math.PI * 2);
      ctx.fill();

      // Delicate rotating diagonal sunbeams / god-rays
      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.rotate(elapsed * 0.015);
      ctx.globalCompositeOperation = 'screen';
      for (let ri = 0; ri < 6; ri++) {
        const ang = (ri * Math.PI) / 3;
        ctx.save();
        ctx.rotate(ang);
        const rg = ctx.createLinearGradient(0, -14, 0, 210);
        rg.addColorStop(0, `rgba(255, 248, 216, ${(0.12 * effVis).toFixed(3)})`);
        rg.addColorStop(1, 'rgba(255, 248, 216, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(-28, 210);
        ctx.lineTo(28, 210);
        ctx.lineTo(6, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Blazing incandescent solar disc (smooth realistic spherical falloff)
      const discR = 32 + warmLow * 6;
      const core = ctx.createRadialGradient(sunX, sunY, discR * 0.1, sunX, sunY, discR * 1.45);
      core.addColorStop(0, `rgba(255, 255, 252, ${effVis.toFixed(3)})`);
      core.addColorStop(0.54, warmLow > 0.35
        ? `rgba(255, 232, 168, ${(0.96 * effVis).toFixed(3)})`
        : `rgba(255, 252, 226, ${(0.96 * effVis).toFixed(3)})`);
      core.addColorStop(0.76, warmLow > 0.35
        ? `rgba(255, 178, 102, ${(0.55 * effVis).toFixed(3)})`
        : `rgba(255, 226, 152, ${(0.45 * effVis).toFixed(3)})`);
      core.addColorStop(1, 'rgba(255, 210, 130, 0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(sunX, sunY, discR * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // === PHOTOREALISTIC CRATERED MOON (pearlescent glow & real lunar maria texture) ===
    const moonX = w * 0.5 + sunCos * (w * 0.44);
    const moonY = h * 0.58 + sunSin * (h * 0.46);
    if (sunSin < 0.18) {
      const moonVis = Math.max(0, Math.min(1, (0.18 - sunSin) / 0.34));
      const moonImg = this.getMoonCanvas();
      ctx.save();
      // Multi-layered soft silver-blue atmospheric moon halo
      const halo = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 148);
      halo.addColorStop(0, `rgba(220, 236, 255, ${(0.34 * moonVis).toFixed(3)})`);
      halo.addColorStop(0.35, `rgba(182, 206, 248, ${(0.14 * moonVis).toFixed(3)})`);
      halo.addColorStop(0.7, `rgba(148, 172, 228, ${(0.05 * moonVis).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(130, 156, 220, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 148, 0, Math.PI * 2);
      ctx.fill();

      // Photorealistic cratered moon sphere
      const drawSize = 72;
      ctx.globalAlpha = moonVis;
      ctx.drawImage(moonImg, moonX - drawSize / 2, moonY - drawSize / 2, drawSize, drawSize);
      ctx.restore();
    }

    // === SOFT, MISTY, PHOTOREALISTIC LAYERED CLOUDS (sparse on clear dry days) ===
    const cloudSprites = this.getCloudCanvases();
    const isStormy = cloudProfile.isStormy;
    const baseCloudAlpha = cloudProfile.baseAlpha;

    ctx.save();
    // Layer 1: distant wispy silky clouds drifting slowly
    for (let i = 0; i < cloudProfile.wispyCount; i++) {
      const sp = cloudSprites[3];
      const scale = (cloudProfile.isPrecip ? 0.72 : 0.48) + (i % 3) * 0.14;
      const cw = sp.width * scale;
      const ch = sp.height * scale;
      const wrap = w + cw + 220;
      const raw = (i * 520 + elapsed * (4 + (i % 3) * 1.4) - camX * 3.5) % wrap;
      const cx = raw < -cw ? raw + wrap : raw - cw * 0.5;
      const cy = 22 + (i % 3) * 30;
      ctx.globalAlpha = baseCloudAlpha * cloudProfile.wispyAlphaScale;
      ctx.drawImage(sp, cx, cy, cw, ch);
    }

    // Layer 2: billowing soft sunlit cumulus clouds
    for (let i = 0; i < cloudProfile.cumulusCount; i++) {
      const sp = cloudSprites[i % 3];
      const scale = (cloudProfile.isPrecip ? 0.72 : 0.44) + (i % 3) * 0.12;
      const cw = sp.width * scale;
      const ch = sp.height * scale;
      const wrap = w + cw + 260;
      const raw = (i * 640 + 140 + elapsed * (8 + (i % 3) * 2.1) - camX * 7.5) % wrap;
      const cx = raw < -cw ? raw + wrap : raw - cw * 0.5;
      const cy = 36 + (i % 3) * 28;
      ctx.globalAlpha = baseCloudAlpha * cloudProfile.cumulusAlphaScale;
      ctx.drawImage(sp, cx, cy, cw, ch);

      // Golden/rose sunset/sunrise rim blush or cool stormy/moonlit wash over cloud
      if (goldenAmt > 0.1 && !isStormy) {
        const rg = ctx.createRadialGradient(cx + cw * 0.5, cy + ch * 0.52, cw * 0.05, cx + cw * 0.5, cy + ch * 0.52, cw * 0.48);
        rg.addColorStop(0, isDawnSide
          ? `rgba(255, 204, 218, ${(goldenAmt * 0.24).toFixed(3)})`
          : `rgba(255, 168, 120, ${(goldenAmt * 0.28).toFixed(3)})`);
        rg.addColorStop(1, 'rgba(255, 168, 120, 0)');
        ctx.fillStyle = rg;
        ctx.fillRect(cx, cy, cw, ch);
      } else if (isStormy) {
        const sg = ctx.createRadialGradient(cx + cw * 0.5, cy + ch * 0.58, cw * 0.05, cx + cw * 0.5, cy + ch * 0.58, cw * 0.48);
        sg.addColorStop(0, 'rgba(54, 68, 88, 0.34)');
        sg.addColorStop(1, 'rgba(54, 68, 88, 0)');
        ctx.fillStyle = sg;
        ctx.fillRect(cx, cy, cw, ch);
      } else if (daylight < 0.36) {
        const ng = ctx.createRadialGradient(cx + cw * 0.5, cy + ch * 0.52, cw * 0.05, cx + cw * 0.5, cy + ch * 0.52, cw * 0.46);
        ng.addColorStop(0, 'rgba(72, 92, 146, 0.26)');
        ng.addColorStop(1, 'rgba(72, 92, 146, 0)');
        ctx.fillStyle = ng;
        ctx.fillRect(cx, cy, cw, ch);
      }
    }
    ctx.restore();
  }

  /**
   * Renders poetic rainbow arches anchored directly into real ground tiles at both ends,
   * rising smoothly over the terrain with misty clouds and twinkling sparkles at both feet.
   */
  private drawGroundRainbow(
    ctx: CanvasRenderingContext2D,
    world: WorldData,
    ox: number,
    oy: number,
    ts: number,
    minX: number,
    maxX: number,
    daylight: number,
    elapsed: number
  ) {
    const worldW = world.width;
    const worldH = WORLD_H;
    const spacing = 140;
    const halfSpan = 17;
    const findSurfaceY = (tileX: number): number => {
      const x = Math.max(0, Math.min(worldW - 1, Math.floor(tileX)));
      for (let y = 8; y < Math.min(worldH - 4, 82); y++) {
        const b = world.tiles[y * worldW + x];
        if (b !== BlockId.AIR && b !== BlockId.TALL_GRASS && b !== BlockId.FLOWER_RED && b !== BlockId.FLOWER_YELLOW) {
          return y;
        }
      }
      return 44;
    };

    const fade = Math.min(1, Math.max(0, (daylight - 0.30) / 0.28));
    if (fade <= 0.02) return;

    const firstCenter = Math.max(halfSpan + 8, Math.floor(minX / spacing) * spacing + Math.floor(spacing * 0.5));
    const bands = [
      [252, 118, 128],
      [253, 168, 92],
      [253, 224, 96],
      [110, 231, 160],
      [96, 198, 250],
      [165, 132, 252],
      [232, 145, 248],
    ] as const;

    ctx.save();
    for (let centerX = firstCenter; centerX <= maxX + halfSpan + spacing; centerX += spacing) {
      if (centerX >= worldW - halfSpan - 4) break;
      const xL = centerX - halfSpan;
      const xR = centerX + halfSpan;
      if (xR < minX - 4 || xL > maxX + 4) continue;

      const yL = findSurfaceY(xL);
      const yR = findSurfaceY(xR);
      const sxL = ox + (xL + 0.5) * ts;
      const syL = oy + (yL + 0.15) * ts;
      const sxR = ox + (xR + 0.5) * ts;
      const syR = oy + (yR + 0.15) * ts;
      const peakX = (sxL + sxR) * 0.5;
      const archH = Math.max(ts * 12, Math.abs(sxR - sxL) * 0.44);
      const ctrlY = Math.min(syL, syR) - archH * 1.18;

      // Translucent multi-band curved rainbow connecting both ground endpoints
      ctx.lineCap = 'round';
      for (let bi = 0; bi < bands.length; bi++) {
        const [r, g, b] = bands[bi];
        const bandOff = (bi - (bands.length - 1) * 0.5) * 7.5;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.28 * fade + Math.sin(elapsed * 1.2 + bi) * 0.03).toFixed(3)})`;
        ctx.lineWidth = 7.6;
        ctx.beginPath();
        ctx.moveTo(sxL, syL + bandOff * 0.12);
        ctx.quadraticCurveTo(peakX, ctrlY + bandOff, sxR, syR + bandOff * 0.12);
        ctx.stroke();
      }

      // Soft dreamy prism shimmer drifting across the rainbow arch
      const sparkT = (elapsed * 0.16 + centerX * 0.01) % 1;
      const invT = 1 - sparkT;
      const spX = invT * invT * sxL + 2 * invT * sparkT * peakX + sparkT * sparkT * sxR;
      const spY = invT * invT * syL + 2 * invT * sparkT * ctrlY + sparkT * sparkT * syR;
      const spGlow = ctx.createRadialGradient(spX, spY, 2, spX, spY, 28);
      spGlow.addColorStop(0, `rgba(255, 255, 255, ${(0.55 * fade).toFixed(2)})`);
      spGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = spGlow;
      ctx.beginPath();
      ctx.arc(spX, spY, 28, 0, Math.PI * 2);
      ctx.fill();

      // Misty glowing clouds & sparkling dewdrops where BOTH feet touch the ground!
      for (const [fx, fy] of [[sxL, syL], [sxR, syR]] as const) {
        const mistGrad = ctx.createRadialGradient(fx, fy - 4, 4, fx, fy - 4, 42);
        mistGrad.addColorStop(0, `rgba(255, 252, 245, ${(0.58 * fade).toFixed(2)})`);
        mistGrad.addColorStop(0.55, `rgba(224, 242, 254, ${(0.28 * fade).toFixed(2)})`);
        mistGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.ellipse(fx, fy - 2, 42, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        for (let s = 0; s < 5; s++) {
          const sxp = fx + Math.sin(elapsed * 2.1 + s * 1.9 + fx) * 20;
          const syp = fy - 8 - ((elapsed * 14 + s * 11) % 24);
          const sa = Math.max(0, 1 - ((elapsed * 14 + s * 11) % 24) / 24) * fade;
          ctx.fillStyle = `rgba(255, 255, 230, ${(sa * 0.85).toFixed(2)})`;
          ctx.fillRect(sxp - 1.5, syp - 1.5, 3, 3);
        }
      }
    }
    ctx.restore();
  }

  private drawParallaxHills(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    camX: number,
    oy: number,
    daylight: number,
    isNether = false,
    biome?: string,
    weather?: RegionalWeatherKind
  ) {
    const horizonY = oy + 42 * TILE_SIZE;
    if (horizonY < -140) return;

    const isDesert = !isNether && (biome === 'desert' || biome === 'badlands');
    const isSnowy =
      !isNether &&
      (biome === 'snowy_plains' || biome === 'ice_spikes' || biome === 'mountains' || weather === 'snow' || weather === 'blizzard');
    const isCherry = !isNether && (biome === 'cherry_grove' || biome === 'flower_forest');
    const isSwamp = !isNether && (biome === 'swamp' || biome === 'mangrove_swamp' || biome === 'jungle');

    const farTopRgb: [number, number, number] = isNether
      ? [64, 18, 26]
      : isDesert
        ? [214, 166, 110]
        : isSnowy
          ? [144, 174, 212]
          : isCherry
            ? [196, 162, 198]
            : isSwamp
              ? [76, 118, 108]
              : [98, 142, 168];
    const farBotRgb: [number, number, number] = isNether
      ? [36, 9, 14]
      : isDesert
        ? [172, 124, 76]
        : isSnowy
          ? [96, 124, 158]
          : isCherry
            ? [132, 112, 148]
            : isSwamp
              ? [48, 82, 74]
              : [68, 106, 118];
    const midTopRgb: [number, number, number] = isNether
      ? [54, 14, 18]
      : isDesert
        ? [188, 138, 84]
        : isSnowy
          ? [102, 134, 162]
          : isCherry
            ? [134, 148, 128]
            : isSwamp
              ? [58, 102, 78]
              : [76, 128, 92];
    const nearTopRgb: [number, number, number] = isNether
      ? [38, 10, 12]
      : isDesert
        ? [156, 108, 62]
        : isSnowy
          ? [78, 108, 128]
          : isCherry
            ? [104, 132, 98]
            : isSwamp
              ? [42, 78, 56]
              : [58, 104, 68];

    const nightFar: [number, number, number] = [20, 28, 46];
    const nightMid: [number, number, number] = [16, 24, 38];
    const nightNear: [number, number, number] = [12, 19, 30];

    const farTop = lerpColor(nightFar, farTopRgb, daylight);
    const farBot = lerpColor([14, 20, 34], farBotRgb, daylight);
    const midCol = lerpColor(nightMid, midTopRgb, daylight);
    const nearCol = lerpColor(nightNear, nearTopRgb, daylight);
    const ridgeHi = isNether
      ? 'rgba(255, 138, 92, 0.16)'
      : isSnowy
        ? `rgba(244, 250, 255, ${(0.22 + daylight * 0.45).toFixed(2)})`
        : isDesert
          ? `rgba(255, 232, 186, ${(0.18 + daylight * 0.30).toFixed(2)})`
          : `rgba(220, 242, 255, ${(0.12 + daylight * 0.24).toFixed(2)})`;

    const drawCurvedLayer = (
      speed: number,
      baseElev: number,
      evalHeight: (wx: number) => number,
      fillStyle: string | CanvasGradient,
      ridgeStroke?: string,
      snowCapHeight?: number
    ) => {
      const step = 18;
      const pts: { x: number; y: number }[] = [];
      for (let sx = -step; sx <= w + step * 2; sx += step) {
        const wx = sx + camX * speed;
        const hh = evalHeight(wx);
        const py = Math.min(h + 40, horizonY - baseElev - hh);
        pts.push({ x: sx, y: py });
      }
      if (pts.length < 2) return;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, h + 80);
      ctx.lineTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.lineTo(last.x, h + 80);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();

      // Optional snow caps clinging smoothly along high curved alpine peaks
      if (snowCapHeight !== undefined && !isDesert && !isNether) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = isCherry
          ? `rgba(255, 224, 236, ${(0.45 + daylight * 0.42).toFixed(2)})`
          : `rgba(244, 250, 255, ${(0.42 + daylight * 0.50).toFixed(2)})`;
        ctx.beginPath();
        const capCutoff = horizonY - baseElev - snowCapHeight;
        ctx.rect(0, Math.min(h, capCutoff - 140), w, 140);
        ctx.fill();
        ctx.restore();
      }

      if (ridgeStroke) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i].x + pts[i + 1].x) * 0.5;
          const my = (pts[i].y + pts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
        }
        ctx.lineTo(last.x, last.y);
        ctx.strokeStyle = ridgeStroke;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.restore();
    };

    // Layer 1: Tall sweeping alpine peaks with gradient & curved snow ridges
    const farGrad = ctx.createLinearGradient(0, Math.max(0, horizonY - 220), 0, Math.min(h, horizonY + 80));
    farGrad.addColorStop(0, farTop);
    farGrad.addColorStop(1, farBot);
    drawCurvedLayer(
      4.8,
      78,
      (wx) => {
        const ridge = Math.pow(Math.abs(Math.sin(wx * 0.0038 + 0.6)), 1.35) * 98;
        const shoulder = Math.sin(wx * 0.0085 - 1.2) * 28 + Math.cos(wx * 0.017) * 10;
        return ridge + shoulder;
      },
      farGrad,
      ridgeHi,
      isSnowy ? 58 : isCherry ? 72 : 82
    );

    // Subtle atmospheric mist ribbon separating far mountains from mid hills
    if (!isNether) {
      const mist = ctx.createLinearGradient(0, horizonY - 120, 0, horizonY + 20);
      mist.addColorStop(0, 'rgba(220, 238, 255, 0)');
      mist.addColorStop(0.55, `rgba(220, 238, 255, ${(0.08 + daylight * 0.14).toFixed(2)})`);
      mist.addColorStop(1, 'rgba(220, 238, 255, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, horizonY - 120, w, 140);
    }

    // Layer 2: Rolling sculptural mid-range curved mountains
    drawCurvedLayer(
      10.5,
      36,
      (wx) => {
        const s1 = Math.sin(wx * 0.0062 + 2.1) * 44;
        const s2 = Math.cos(wx * 0.013 + 0.4) * 18;
        return 26 + s1 + s2;
      },
      midCol,
      isNether ? 'rgba(255, 110, 62, 0.14)' : `rgba(210, 238, 224, ${(0.08 + daylight * 0.15).toFixed(2)})`
    );

    // Layer 3: Gentle curved foothills close to the playable horizon
    drawCurvedLayer(
      17.5,
      8,
      (wx) => 18 + Math.sin(wx * 0.0105 + 4.3) * 20 + Math.cos(wx * 0.022) * 8,
      nearCol
    );
  }

  private computeLight(
    world: WorldData,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    lw: number,
    lh: number,
    daylight: number
  ) {
    const worldW = world.width || WORLD_W;
    const worldH = world.height || WORLD_H;
    const safeMaxY = Math.min(maxY, worldH - 1);
    const safeMaxX = Math.min(maxX, worldW - 1);
    // 1. Seed sunlight columns & glowing blocks
    for (let x = Math.max(0, minX); x <= safeMaxX; x++) {
      let sun = daylight;
      for (let y = 0; y < minY; y++) {
        const idx = y * worldW + x;
        const b = (world.tiles[idx] ?? BlockId.AIR) as BlockId;
        const def = BLOCK_DEFS[b];
        if (def && !def.transparent) {
          sun = 0.14;
          break;
        }
      }
      for (let y = Math.max(0, minY); y <= safeMaxY; y++) {
        const idx = y * worldW + x;
        const b = (world.tiles[idx] ?? BlockId.AIR) as BlockId;
        const w = (world.walls[idx] ?? WallId.NONE) as WallId;
        const def = BLOCK_DEFS[b];
        if (b !== BlockId.AIR && def && !def.transparent) {
          sun = Math.max(0.14, sun * 0.66);
        } else if (w !== WallId.NONE && y > 41) {
          sun = Math.max(0.14, Math.min(sun, daylight * 0.72));
        }
        // Keep man-made house interiors & wood/stone structures softly lit instead of dreary black shadows
        const isHouseWall =
          w === WallId.PLANKS ||
          w === WallId.BIRCH_PLANKS ||
          w === WallId.SPRUCE_PLANKS ||
          w === WallId.COBBLESTONE ||
          w === WallId.SANDSTONE ||
          w === WallId.BRICKS ||
          w === WallId.STONE_BRICKS;
        const houseBounce = isHouseWall && y <= 52 ? daylight * 0.62 : 0;
        let emit = def?.light ? def.light / 11 : 0;
        if (
          b === BlockId.LANTERN ||
          b === BlockId.FIREPLACE ||
          b === BlockId.FLOOR_LAMP ||
          b === BlockId.STOVE
        ) {
          const fState = world.furnitureStates?.[`${x},${y}`] ?? 0;
          if (fState !== 0) emit = 0;
        } else if (b === BlockId.TELEVISION) {
          const fState = world.furnitureStates?.[`${x},${y}`] ?? 0;
          if (fState === 0) emit = 0;
        }
        this.lightBuf[(y - minY) * lw + (x - minX)] = Math.max(sun, emit, houseBounce);
      }
    }

    // 2. Two-pass horizontal/vertical light diffusion (fast & cozy cave lighting)
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 1; y < lh - 1; y++) {
        const wy = minY + y;
        if (wy < 0 || wy >= worldH) continue;
        for (let x = 1; x < lw - 1; x++) {
          const wx = minX + x;
          if (wx < 0 || wx >= worldW) continue;
          const i = y * lw + x;
          const b = (world.tiles[wy * worldW + wx] ?? BlockId.AIR) as BlockId;
          const drop = (BLOCK_DEFS[b]?.transparent ?? true) ? 0.14 : 0.24;
          const n = Math.max(
            this.lightBuf[i - 1],
            this.lightBuf[i + 1],
            this.lightBuf[i - lw],
            this.lightBuf[i + lw]
          );
          if (n - drop > this.lightBuf[i]) {
            this.lightBuf[i] = n - drop;
          }
        }
      }
      for (let y = lh - 2; y >= 1; y--) {
        const wy = minY + y;
        if (wy < 0 || wy >= worldH) continue;
        for (let x = lw - 2; x >= 1; x--) {
          const wx = minX + x;
          if (wx < 0 || wx >= worldW) continue;
          const i = y * lw + x;
          const b = (world.tiles[wy * worldW + wx] ?? BlockId.AIR) as BlockId;
          const drop = (BLOCK_DEFS[b]?.transparent ?? true) ? 0.14 : 0.24;
          const n = Math.max(
            this.lightBuf[i - 1],
            this.lightBuf[i + 1],
            this.lightBuf[i - lw],
            this.lightBuf[i + lw]
          );
          if (n - drop > this.lightBuf[i]) {
            this.lightBuf[i] = n - drop;
          }
        }
      }
    }
  }

  private drawCracks(ctx: CanvasRenderingContext2D, sx: number, sy: number, ts: number, progress: number) {
    const stage = Math.min(5, Math.max(1, Math.ceil(progress * 5)));
    ctx.strokeStyle = 'rgba(20, 16, 14, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const cx = sx + ts / 2;
    const cy = sy + ts / 2;
    if (stage >= 1) {
      ctx.moveTo(cx - 4, cy - 3);
      ctx.lineTo(cx + 5, cy + 4);
    }
    if (stage >= 2) {
      ctx.moveTo(cx + 5, cy + 4);
      ctx.lineTo(cx + 12, cy - 4);
      ctx.moveTo(cx - 4, cy - 3);
      ctx.lineTo(cx - 12, cy + 6);
    }
    if (stage >= 3) {
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 6, cy - 14);
      ctx.moveTo(cx + 3, cy + 3);
      ctx.lineTo(cx + 8, cy + 15);
    }
    if (stage >= 4) {
      ctx.moveTo(cx - 12, cy - 10);
      ctx.lineTo(cx + 10, cy + 12);
      ctx.moveTo(cx + 14, cy + 2);
      ctx.lineTo(cx - 14, cy - 2);
    }
    if (stage >= 5) {
      ctx.moveTo(sx + 2, sy + 2);
      ctx.lineTo(sx + ts - 2, sy + ts - 2);
      ctx.moveTo(sx + ts - 2, sy + 2);
      ctx.lineTo(sx + 2, sy + ts - 2);
    }
    ctx.stroke();
  }

  private drawChibiBox(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string,
    outline = 'rgba(26, 20, 18, 0.72)',
    lw = 1.25
  ) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.fillStyle = fill;
    ctx.fill();
    if (lw > 0) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }

  private drawCuteEye(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    iris: string,
    blinking: boolean,
    sparkle = true
  ) {
    if (blinking) {
      ctx.fillStyle = '#362318';
      ctx.fillRect(x, y + Math.max(1, h * 0.45), w, 2);
      return;
    }
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(2, w / 2, h / 2));
    ctx.fill();
    if (sparkle) {
      ctx.fillStyle = '#ffffff';
      const sw = Math.max(1.5, Math.min(2.2, w * 0.45));
      ctx.fillRect(x + 0.5, y + 0.6, sw, sw);
      if (w >= 4 && h >= 4) {
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(x + w - 1.6, y + h - 1.6, 1.2, 1.2);
      }
    }
  }

  private drawBlush(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w = 4.5,
    h = 2.5,
    color = 'rgba(255, 128, 158, 0.55)'
  ) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 1.5);
    ctx.fill();
  }

  private drawArticulatedLimb(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    upperRot: number,
    lowerRot: number,
    w: number,
    upperH: number,
    lowerH: number,
    upperColor: string,
    lowerColor: string,
    ox = -w / 2
  ) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(upperRot);
    this.drawChibiBox(ctx, ox, 0, w, upperH + 1, 2.2, upperColor, 'rgba(26, 20, 18, 0.58)', 1.1);
    ctx.translate(0, upperH);
    ctx.rotate(lowerRot);
    this.drawChibiBox(ctx, ox, 0, w, lowerH, 2.4, lowerColor, 'rgba(26, 20, 18, 0.62)', 1.1);
    ctx.restore();
  }

  private drawAppearanceFlowingHair(
    ctx: CanvasRenderingContext2D,
    app: CharacterAppearance,
    flash: boolean,
    elapsed: number,
    moving: boolean,
    isCrawling = false
  ) {
    if (flash) return;
    ctx.fillStyle = app.hairColor;
    if (app.hairStyle === 'long') {
      if (isCrawling) {
        const trailSway = Math.sin(elapsed * (moving ? 8.5 : 2.4)) * (moving ? 0.14 : 0.04);
        ctx.save();
        ctx.translate(-10.5, -15);
        ctx.rotate(1.12 + trailSway);
        ctx.beginPath();
        ctx.roundRect(-4, 0, 7, 22, [2, 2, 3.5, 3.5]);
        ctx.fill();
        ctx.restore();
        ctx.fillRect(-7, -15, 5, 10);
      } else {
        ctx.beginPath();
        ctx.roundRect(-12.5, -17, 6.8, 25, [2, 2, 3.5, 3.5]);
        ctx.fill();
        ctx.fillRect(-6.5, -15, 4.8, 11);
      }
    } else if (app.hairStyle === 'ponytail') {
      const sway = Math.sin(elapsed * (moving ? 9 : 2.6)) * (moving ? 0.25 : 0.08);
      ctx.save();
      ctx.translate(-11, -15);
      ctx.rotate((isCrawling ? 1.05 : 0.28) + sway);
      ctx.beginPath();
      ctx.roundRect(-4.5, 0, 5.8, 16.5, 2.8);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = app.shirtColor;
      ctx.fillRect(-12.2, -16, 3.2, 3.2);
    } else if (app.hairStyle === 'bob') {
      if (isCrawling) {
        ctx.save();
        ctx.translate(-10.5, -15);
        ctx.rotate(0.65);
        ctx.beginPath();
        ctx.roundRect(-3.5, 0, 6.5, 14, [1.5, 1.5, 3, 3]);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.roundRect(-12, -17, 6.8, 15, [1.5, 1.5, 3, 3]);
        ctx.fill();
      }
    } else if (app.hairStyle === 'twintails') {
      const sway = Math.sin(elapsed * (moving ? 9 : 2.6)) * (moving ? 0.22 : 0.08);
      ctx.save();
      ctx.translate(-11, -14.5);
      ctx.rotate((isCrawling ? 0.95 : 0.36) + sway);
      ctx.beginPath();
      ctx.roundRect(-4.2, 0, 5.4, 17, 2.5);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(-5.5, -14.5);
      ctx.rotate((isCrawling ? 0.85 : 0.16) - sway * 0.7);
      ctx.beginPath();
      ctx.roundRect(-3, 0, 4.8, 15, 2.2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = app.shirtColor;
      ctx.fillRect(-12.2, -16, 3.2, 3.2);
    } else if (app.hairStyle === 'wavy') {
      const sway = Math.sin(elapsed * (moving ? 7 : 2.2)) * 1.4;
      ctx.beginPath();
      ctx.roundRect(-12.8, -17, 7.2, 21, [2, 2, 4, 4]);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-9.2 + sway * 0.3, -1, 4.4, 0, Math.PI * 2);
      ctx.arc(-10.2 - sway * 0.3, 4.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (app.hairStyle === 'braid') {
      const sway = Math.sin(elapsed * (moving ? 8.5 : 2.4)) * (moving ? 0.18 : 0.05);
      ctx.save();
      ctx.translate(-10.5, -14.5);
      ctx.rotate((isCrawling ? 1.0 : 0.15) + sway);
      for (let bi = 0; bi < 4; bi++) {
        ctx.beginPath();
        ctx.arc(0, bi * 5 + 2, 3.2 - bi * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-2.5, 19, 5, 2.8);
      ctx.restore();
    } else if (app.gender === 'female') {
      // Feminine classic side locks so female characters keep visible hair even with classic style
      if (isCrawling) {
        ctx.save();
        ctx.translate(-10.5, -15);
        ctx.rotate(0.55);
        ctx.beginPath();
        ctx.roundRect(-3, 0, 5.8, 12, 2.5);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.roundRect(-11.8, -16, 6.2, 13, [1.5, 1.5, 2.8, 2.8]);
        ctx.fill();
        ctx.fillRect(-6, -15, 4, 6.5);
      }
    }
  }

  private drawAppearanceHairAndAcc(
    ctx: CanvasRenderingContext2D,
    app: CharacterAppearance,
    flash: boolean,
    blink: boolean,
    elapsed: number,
    moving: boolean,
    isCrawling = false,
    isShivering = false,
    expression?: CharacterExpression,
    isFatigued = false,
    isStomachSick = false
  ) {
    if (!flash) {
      const expr: CharacterExpression = expression ?? app.expression ?? 'normal';
      // Expressive eyes, cheeks, and mouth based on chosen facial expression
      if (expr === 'happy') {
        ctx.strokeStyle = '#2d1c14';
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(4.5, -8.5, 2.8, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else if (expr === 'giggle') {
        ctx.strokeStyle = '#2d1c14';
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(1.8, -11);
        ctx.lineTo(6.2, -9.0);
        ctx.lineTo(1.8, -7.0);
        ctx.stroke();
      } else if (expr === 'heart') {
        const pulse = 1 + Math.sin(elapsed * 8) * 0.1;
        ctx.save();
        ctx.translate(4.5, -8.8);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = '#ff4d8d';
        ctx.beginPath();
        ctx.arc(-1.5, -1.2, 2.0, 0, Math.PI * 2);
        ctx.arc(1.5, -1.2, 2.0, 0, Math.PI * 2);
        ctx.moveTo(-3.4, -0.3);
        ctx.lineTo(0, 3.3);
        ctx.lineTo(3.4, -0.3);
        ctx.fill();
        ctx.fillStyle = '#ffe4ee';
        ctx.fillRect(-2.1, -2.0, 1.3, 1.3);
        ctx.restore();
      } else if (expr === 'surprised') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(4.5, -9.2, 3.3, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = app.eyeColor || '#222b38';
        ctx.beginPath();
        ctx.arc(5.0, -9.2, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(4.3, -10.4, 1.2, 1.2);
      } else if (expr === 'pout') {
        this.drawCuteEye(ctx, 2, -10.5, 5, 4.2, app.eyeColor || '#222b38', blink);
        ctx.strokeStyle = '#3b2418';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(1.2, -13.6);
        ctx.lineTo(7.4, -11.4);
        ctx.stroke();
      } else if (expr === 'sleepy') {
        ctx.fillStyle = '#3b2418';
        ctx.fillRect(1.8, -9.0, 5.4, 1.8);
        ctx.fillStyle = app.eyeColor || '#222b38';
        ctx.fillRect(2.4, -7.2, 4.2, 1.4);
      } else if (expr === 'blush') {
        this.drawCuteEye(ctx, 2.5, -11.2, 4.8, 5.2, app.eyeColor || '#222b38', blink);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
        ctx.lineWidth = 1.0;
        for (let bi = 0; bi < 3; bi++) {
          ctx.beginPath();
          ctx.moveTo(0.2 + bi * 2.0, -4.4);
          ctx.lineTo(1.4 + bi * 2.0, -6.4);
          ctx.stroke();
        }
      } else if (expr === 'cry') {
        this.drawCuteEye(ctx, 2, -10.8, 5, 4.5, app.eyeColor || '#222b38', false);
        ctx.fillStyle = '#7dd3fc';
        const tearOff = (elapsed * 16) % 7;
        ctx.fillRect(2.5, -6.2 + tearOff * 0.65, 2.2, 3.2);
        ctx.fillRect(5.2, -5.6 + ((tearOff + 3) % 7) * 0.55, 1.8, 2.6);
      } else if (expr === 'cool') {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(0.2, -12.6, 8.6, 5.6, 1.5);
        ctx.fill();
        ctx.fillRect(-10.5, -11.2, 11.2, 1.8);
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(1.6, -11.6, 2.2, 3.6);
      } else {
        this.drawCuteEye(ctx, 2, -11.5, 5, 5.5, app.eyeColor || '#222b38', blink);
      }

      if (isFatigued && expr !== 'cool') {
        // Distinct tired dark under-eye circles ("quầng thâm mắt") when 2+ days without sleeping
        ctx.fillStyle = 'rgba(42, 30, 62, 0.8)';
        ctx.beginPath();
        ctx.ellipse(4.5, -5.2, 3.6, 1.5, 0, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = 'rgba(58, 43, 82, 0.42)';
        ctx.fillRect(1.5, -12.6, 5.6, 1.3);
      }

      if (app.gender === 'female' && !blink && (expr === 'normal' || expr === 'blush' || expr === 'pout')) {
        ctx.fillStyle = '#1f1612';
        ctx.fillRect(1.2, -12.3, 6.2, 1.4);
        ctx.fillRect(6.4, -13.2, 1.6, 1.2);
      }

      this.drawBlush(
        ctx,
        0.5,
        -5.5,
        expr === 'blush' || expr === 'heart' ? 6.2 : 4.5,
        expr === 'blush' || expr === 'heart' ? 3.2 : 2.5,
        isStomachSick
          ? 'rgba(132, 214, 118, 0.74)'
          : isShivering
            ? 'rgba(135, 206, 250, 0.72)'
            : expr === 'blush' || expr === 'heart'
              ? 'rgba(255, 86, 138, 0.78)'
              : app.gender === 'female'
                ? 'rgba(255, 110, 152, 0.68)'
                : 'rgba(255, 128, 158, 0.50)'
      );

      if (isStomachSick && !blink) {
        ctx.strokeStyle = '#3f6212';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(4.6, -3.1);
        ctx.quadraticCurveTo(5.8, -4.1, 6.8, -2.9);
        ctx.quadraticCurveTo(7.8, -1.9, 8.9, -3.1);
        ctx.stroke();
      } else if (isShivering && !blink) {
        const chatter = Math.floor(elapsed * 22) % 2;
        ctx.fillStyle = '#4a231c';
        ctx.fillRect(5.2, -4.2, 3.6, 2.2 + chatter * 0.8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(5.6, -4.0, 2.8, 1.0);
        if (chatter === 1) ctx.fillRect(5.6, -2.5, 2.8, 0.9);
      } else if (expr === 'surprised' || expr === 'sleepy') {
        ctx.fillStyle = '#9c4146';
        ctx.beginPath();
        ctx.ellipse(6.8, -3.0, expr === 'sleepy' ? 1.5 : 1.7, expr === 'sleepy' ? 1.8 : 2.0, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (expr === 'happy' || expr === 'giggle' || expr === 'heart') {
        ctx.fillStyle = '#b03e4d';
        ctx.beginPath();
        ctx.arc(6.8, -3.6, 2.3, 0, Math.PI);
        ctx.fill();
      } else if (expr === 'pout' || expr === 'cry') {
        ctx.strokeStyle = '#7c3230';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(6.8, -1.8, 2.1, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (expr === 'cool') {
        ctx.strokeStyle = '#7c3d2a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(4.8, -3.0);
        ctx.lineTo(8.8, -4.0);
        ctx.stroke();
      } else if (expr === 'blush') {
        ctx.strokeStyle = '#b85060';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(4.8, -3.2);
        ctx.quadraticCurveTo(6.2, -2.1, 7.2, -3.2);
        ctx.quadraticCurveTo(8.1, -4.0, 8.9, -3.0);
        ctx.stroke();
      } else if (!blink) {
        ctx.fillStyle = '#9c5d48';
        ctx.fillRect(6, -3.5, 2.5, 1.3);
      }

      // Glasses accessory
      if (app.accessory === 'glasses') {
        ctx.fillStyle = 'rgba(205, 240, 255, 0.35)';
        ctx.fillRect(0.5, -13, 8, 7.5);
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(0.5, -13, 8, 7.5);
        ctx.beginPath();
        ctx.moveTo(0.5, -10.5);
        ctx.lineTo(-10.5, -11);
        ctx.stroke();
      }

      // Hair crown & bangs
      ctx.fillStyle = app.hairColor;
      ctx.beginPath();
      ctx.roundRect(-11, -22, 22, 7.5, [5, 5, 1.5, 1.5]);
      ctx.fill();
      if (app.hairStyle === 'spiky') {
        ctx.fillRect(-9, -25.5, 4, 4);
        ctx.fillRect(-3, -26.5, 5, 5);
        ctx.fillRect(4, -25, 4, 3.5);
        ctx.fillRect(-11, -16, 4.5, 6);
        ctx.fillRect(4, -16.5, 6, 3);
      } else if (app.hairStyle === 'long') {
        ctx.fillRect(3, -17, 7, 3.5);
      } else if (app.hairStyle === 'ponytail') {
        ctx.fillRect(-11, -16, 5.5, 7);
        ctx.fillRect(3, -17, 7, 3.5);
      } else if (app.hairStyle === 'bob') {
        ctx.fillRect(3, -17, 7, 4);
      } else {
        ctx.fillRect(-11, -16, 5.5, 7);
        ctx.fillRect(3, -17, 7, 3.5);
        ctx.fillRect(-3, -24.5, 6, 3);
      }

      this.drawAppearanceFlowingHair(ctx, app, flash, elapsed, moving, isCrawling);

      // Headband / Ribbon / Crown accessories
      if (app.accessory === 'headband') {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-11.3, -17.5, 22.6, 2.8);
      } else if (app.accessory === 'ribbon') {
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-7, -25.5, 4.5, 4);
        ctx.fillRect(-1.5, -25.5, 4.5, 4);
        ctx.fillStyle = '#ffe4e6';
        ctx.fillRect(-3, -24.5, 2.5, 2.5);
      } else if (app.accessory === 'crown') {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-8, -26.5, 16, 4.5);
        ctx.fillRect(-8, -29.5, 3, 3.5);
        ctx.fillRect(-1.5, -30.5, 3, 4.5);
        ctx.fillRect(5, -29.5, 3, 3.5);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-1, -25.5, 2.5, 2.5);
      } else if (app.accessory === 'cat_ears') {
        ctx.fillStyle = app.hairColor;
        ctx.beginPath();
        ctx.moveTo(-9, -20.5); ctx.lineTo(-6.5, -29); ctx.lineTo(-2.5, -21); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(2.5, -21); ctx.lineTo(6.5, -29); ctx.lineTo(9, -20.5); ctx.fill();
        ctx.fillStyle = '#fda4af';
        ctx.beginPath();
        ctx.moveTo(-7.5, -21.5); ctx.lineTo(-6.2, -26.5); ctx.lineTo(-4, -21.5); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(4, -21.5); ctx.lineTo(6.2, -26.5); ctx.lineTo(7.5, -21.5); ctx.fill();
      } else if (app.accessory === 'bunny_ears') {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.roundRect(-8, -33, 5, 13, 2.5);
        ctx.roundRect(2, -33, 5, 13, 2.5);
        ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.roundRect(-6.8, -31.5, 2.6, 10, 1.3);
        ctx.roundRect(3.2, -31.5, 2.6, 10, 1.3);
        ctx.fill();
      } else if (app.accessory === 'flower_crown') {
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(-11, -20.5, 22, 2.5);
        const fCols = ['#f43f5e', '#fde047', '#f9a8d4', '#38bdf8', '#fb923c'];
        for (let fi = 0; fi < 5; fi++) {
          ctx.fillStyle = fCols[fi];
          ctx.beginPath();
          ctx.arc(-8 + fi * 4, -20.5, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (app.accessory === 'headphones') {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-11.5, -24, 23, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.roundRect(-12, -13, 5, 8, 2);
        ctx.fill();
      } else if (app.accessory === 'witch_hat') {
        ctx.fillStyle = '#2e1065';
        ctx.fillRect(-14, -22, 28, 3.5);
        ctx.beginPath();
        ctx.moveTo(-9, -21.5);
        ctx.lineTo(1, -37);
        ctx.lineTo(9, -21.5);
        ctx.fill();
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(-8.5, -24, 17, 2.5);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-1.5, -24.5, 3, 3.5);
      } else if (app.accessory === 'halo') {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, -28 + Math.sin(elapsed * 3) * 1.2, 8.5, 2.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  public drawCharacterPreview(
    ctx: CanvasRenderingContext2D,
    appearance: CharacterAppearance,
    w: number,
    h: number,
    elapsed: number
  ) {
    const pseudoPlayer: PlayerState = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      w: 0.68,
      h: 1.8,
      facing: 1,
      onGround: true,
      inWater: false,
      inLava: false,
      onLadder: false,
      hp: 20,
      maxHp: 20,
      hunger: 20,
      maxHunger: 20,
      thirst: 20,
      maxThirst: 20,
      oxygen: 10,
      maxOxygen: 10,
      saturation: 5,
      walkCycle: elapsed * 0.4,
      swingTimer: 0,
      swingDuration: 0.25,
      hitFlash: 0,
      invulnTimer: 0,
      fallStartY: null,
      coyoteTimer: 0,
      jumpBuffer: 0,
      squashX: 1,
      squashY: 1,
      spawnX: 0,
      spawnY: 0,
      inventory: new Array(9).fill(null),
      armor: { helmet: null, chestplate: null, leggings: null, boots: null },
      selectedSlot: 0,
      isFlying: false,
      appearance: normalizeCharacterAppearance(appearance),
    };
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    const scale = Math.min(w / 92, h / 118);
    ctx.translate(w / 2, h * 0.85);
    ctx.scale(scale, scale);
    this.drawPlayer(ctx, pseudoPlayer, 0, 0, TILE_SIZE, elapsed, 0, 0);
    ctx.restore();
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    p: PlayerState,
    sx: number,
    sy: number,
    ts: number,
    elapsed: number,
    eatProgress = 0,
    drinkProgress = 0,
    palette?: { tunicMain: string; tunicHi: string; tunicDark: string; hair: string; scarfMain: string; scarfHi: string }
  ) {
    ctx.save();
    const app = normalizeCharacterAppearance(p.appearance ?? DEFAULT_CHARACTER_APPEARANCE);
    const pal = palette ?? {
      tunicMain: app.shirtColor,
      tunicHi: app.shirtColor,
      tunicDark: app.shirtColor,
      hair: app.hairColor,
      scarfMain: app.accessory === 'scarf' ? '#d94848' : app.outfitStyle === 'royal' ? '#eab308' : '#a63434',
      scarfHi: app.accessory === 'scarf' ? '#f87171' : app.outfitStyle === 'royal' ? '#fde047' : '#cf4844',
    };
    const isSwimming = p.inWater && !p.isFlying && !p.sleeping;
    const isSwimmingMove = isSwimming && (Math.abs(p.vx) > 0.16 || Math.abs(p.vy) > 0.4);
    const isCrawling = Boolean(p.crawling && !isSwimming && !p.isFlying && !p.sleeping);
    const isSitting = Boolean(p.sitting && !isSwimming && !isCrawling && !p.sleeping);
    const moving = !isSitting && Math.abs(p.vx) > 0.18;
    const sprinting = Boolean(p.isSprinting && moving && !isSwimming && !isCrawling && !isSitting);
    const airborne = !p.onGround && !isSwimming && !p.sleeping && !p.onLadder && !isSitting;
    const speedRatio = Math.min(1.5, Math.abs(p.vx) / 5.2);

    const swimBob = isSwimming ? Math.sin(elapsed * (isSwimmingMove ? 7.5 : 4.2)) * (isSwimmingMove ? 2.2 : 3.2) : 0;
    const swimCycle = elapsed * (isSwimmingMove ? 11.5 : 4.8);
    const crawlCycle = p.walkCycle * 10.5;
    const walkPhase = p.walkCycle * (sprinting ? 10.8 : 9.4);
    const walkBob =
      moving && p.onGround && !isSwimming && !isCrawling && !p.sleeping
        ? -Math.abs(Math.sin(walkPhase)) * (sprinting ? 4.2 : 2.6)
        : 0;
    const idleBreathe = !p.sleeping && !moving ? Math.sin(elapsed * 2.6) * 0.95 : 0;

    // Ground contact shadow (shrinks softly while jumping)
    if (!p.inWater && !p.sleeping) {
      const shW = isCrawling ? 24 : p.onGround ? 14 : 10;
      ctx.fillStyle = p.onGround ? 'rgba(0,0,0,0.30)' : 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1, shW, isCrawling ? 3.5 : 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const helm = p.armor.helmet ? ARMOR_COLORS[ITEM_DEFS[p.armor.helmet.id]?.armorTier ?? ''] : null;
    const chest = p.armor.chestplate ? ARMOR_COLORS[ITEM_DEFS[p.armor.chestplate.id]?.armorTier ?? ''] : null;
    const legs = p.armor.leggings ? ARMOR_COLORS[ITEM_DEFS[p.armor.leggings.id]?.armorTier ?? ''] : null;
    const boots = p.armor.boots ? ARMOR_COLORS[ITEM_DEFS[p.armor.boots.id]?.armorTier ?? ''] : null;
    const flash = p.hitFlash > 0;
    const blink = !p.sleeping && Math.sin(elapsed * 0.9) > 0.985;
    const held = p.inventory[p.selectedSlot];
    const shiverX = p.isShivering && !p.sleeping ? Math.sin(elapsed * 48) * 1.65 : 0;
    const shiverY = p.isShivering && !p.sleeping ? Math.cos(elapsed * 38) * 0.6 : 0;

    // === DEDICATED PRONE CRAWLING ANIMATION ===
    if (isCrawling) {
      ctx.translate(Math.round(sx + shiverX), Math.round(sy - 3 + shiverY));
      ctx.scale(p.squashX * p.facing, p.squashY);

      const wiggle = moving ? Math.sin(crawlCycle) * 1.4 : Math.sin(elapsed * 2.2) * 0.35;
      const reachFront = moving ? Math.sin(crawlCycle) * 0.52 - 1.38 : -1.25;
      const reachBack = moving ? Math.sin(crawlCycle + Math.PI) * 0.52 - 1.38 : -1.35;
      const elbowFront = moving ? -0.35 - Math.max(0, Math.cos(crawlCycle)) * 0.45 : -0.3;
      const elbowBack = moving ? -0.35 - Math.max(0, Math.cos(crawlCycle + Math.PI)) * 0.45 : -0.3;
      const legKickA = moving ? Math.sin(crawlCycle + Math.PI) * 0.28 + 1.48 : 1.54;
      const legKickB = moving ? Math.sin(crawlCycle) * 0.28 + 1.48 : 1.52;
      const kneeBendA = moving ? -Math.max(0, Math.sin(crawlCycle)) * 0.48 : -0.15;
      const kneeBendB = moving ? -Math.max(0, Math.sin(crawlCycle + Math.PI)) * 0.48 : -0.12;

      // Back arm pulling forward along the floor
      this.drawArticulatedLimb(
        ctx,
        7,
        -9 + wiggle * 0.4,
        reachBack,
        elbowBack,
        7,
        9.5,
        9.5,
        flash ? '#fff' : chest ? chest.main : pal.tunicDark,
        flash ? '#fff' : app.skinTone
      );

      // Trailing legs pushing off the ground
      this.drawArticulatedLimb(
        ctx,
        -12,
        -7 + wiggle * 0.3,
        legKickB,
        kneeBendB,
        8,
        10.5,
        9.5,
        flash ? '#fff' : legs ? legs.main : app.pantsColor,
        flash ? '#fff' : boots ? boots.main : '#5c4330'
      );
      this.drawArticulatedLimb(
        ctx,
        -10,
        -6 - wiggle * 0.25,
        legKickA,
        kneeBendA,
        8,
        10.5,
        9.5,
        flash ? '#fff' : legs ? legs.hi : app.pantsColor,
        flash ? '#fff' : boots ? boots.hi : '#785a43'
      );

      // Horizontal rounded torso resting low on belly
      ctx.save();
      ctx.translate(-1, -10 + wiggle * 0.25);
      ctx.rotate(-0.08 + (moving ? Math.sin(crawlCycle * 2) * 0.04 : 0));
      this.drawChibiBox(ctx, -12, -7, 22, 14, 3.5, flash ? '#fff' : chest ? chest.main : pal.tunicMain);
      if (chest && !flash) {
        ctx.fillStyle = chest.hi;
        ctx.fillRect(-8, -5, 11, 4);
      }
      ctx.restore();

      // Cute lifted chibi head with full hair, lashes & accessories preserved
      ctx.save();
      ctx.translate(12, -13 + wiggle * 0.2 + Math.sin(elapsed * 2.5) * 0.4);
      ctx.rotate(Math.max(-0.42, Math.min(0.28, (p.headPitch ?? 0) * 0.65 - 0.08)));
      ctx.save();
      ctx.translate(1, 3);
      ctx.scale(0.9, 0.9);
      this.drawChibiBox(ctx, -11, -22, 22, 22, 5.2, flash ? '#fff' : app.skinTone, '#241a15', 1.45);
      this.drawAppearanceHairAndAcc(
        ctx,
        app,
        flash,
        blink,
        elapsed,
        moving,
        true,
        Boolean(p.isShivering),
        p.expression ?? app.expression,
        Boolean(p.isFatigued),
        (p.stomachSickTimer ?? 0) > 0
      );
      if (helm && !flash) {
        if (p.armor.helmet?.id === 'headphones') {
          const connected = held?.id === 'phone';
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-11.5, -24.5, 23, 3.2);
          ctx.fillStyle = '#475569';
          ctx.fillRect(-8, -24.5, 16, 1.3);
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.roundRect(-13, -16, 6, 9, 2.2);
          ctx.fill();
          ctx.fillStyle = connected ? '#38bdf8' : '#0284c7';
          ctx.beginPath();
          ctx.roundRect(-12, -14.5, 3.2, 6, 1.2);
          ctx.fill();
          if (connected) {
            ctx.fillStyle = `rgba(186,230,253,${0.65 + Math.sin(elapsed * 8) * 0.35})`;
            ctx.fillRect(-11.5, -13.5, 2.2, 2.2);
          }
          this.drawAppearanceFlowingHair(ctx, app, flash, elapsed, moving, true);
        } else {
          this.drawChibiBox(ctx, -12, -24, 24, 9.5, 3.5, helm.main);
          ctx.fillStyle = helm.main;
          ctx.fillRect(-12, -16, 5.5, 9);
          ctx.fillStyle = helm.hi;
          ctx.fillRect(-9.5, -22.5, 13, 3);
          this.drawAppearanceFlowingHair(ctx, app, flash, elapsed, moving, true);
        }
      }
      ctx.restore();
      ctx.restore();

      // Front pulling arm + held item
      const swing = p.swingTimer > 0 ? Math.sin((1 - p.swingTimer / p.swingDuration) * Math.PI) * 1.1 : 0;
      ctx.save();
      ctx.translate(8, -8);
      ctx.rotate(reachFront - swing);
      this.drawChibiBox(ctx, -3.5, 0, 7, 10, 2.5, flash ? '#fff' : chest ? chest.main : pal.tunicMain);
      ctx.translate(0, 9.5);
      ctx.rotate(elbowFront);
      this.drawChibiBox(ctx, -3.5, 0, 7, 9.5, 2.5, flash ? '#fff' : app.skinTone);
      if (held) {
        const def = ITEM_DEFS[held.id];
        const tex = textures.getItemCanvas(held.id, def?.blockId);
        if (tex) ctx.drawImage(tex, 0, 2, def?.toolKind ? 18 : 13, def?.toolKind ? 18 : 13);
      }
      ctx.restore();

      ctx.restore();
      if (p.chatBubble && (p.chatTimer ?? 1) > 0) {
        this.drawThoughtBubble(ctx, p.chatBubble, sx, sy - 46, p.chatTimer ?? 2);
      }
      return;
    }

    // === STANDING, WALKING, SPRINTING, JUMPING, SWIMMING, SLEEPING, SITTING, EMOTES ===
    const activeEmote: CharacterEmote | null = !p.sleeping && (p.emoteTimer ?? 0) > 0 ? (p.emote ?? null) : null;
    const emoteBob =
      activeEmote === 'dance' ? -Math.abs(Math.sin(elapsed * 10.5)) * 6.5 :
      activeEmote === 'cheer' ? -Math.abs(Math.sin(elapsed * 9.5)) * 8.5 :
      activeEmote === 'wave' ? -Math.abs(Math.sin(elapsed * 5.2)) * 2.2 :
      activeEmote === 'heart' ? Math.sin(elapsed * 5.0) * 1.6 :
      activeEmote === 'sparkle' ? -Math.abs(Math.sin(elapsed * 4.2)) * 3.0 :
      activeEmote === 'sleepy' ? Math.sin(elapsed * 2.2) * 1.2 : 0;
    const sitDrop = isSitting ? 8 : 0;
    const sitBreathe = isSitting ? Math.sin(elapsed * 3.1) * 1.1 : 0;
    ctx.translate(Math.round(sx + shiverX), Math.round(sy + swimBob + walkBob + sitDrop + sitBreathe * 0.35 + emoteBob + shiverY));
    if (p.sleeping) {
      // Supine sleeping pose ("nằm ngửa"): head on left pillow (-16..-4), face looking straight up (-Y), body tucked onto mattress
      ctx.translate(18, -20);
      ctx.rotate(-Math.PI / 2);
      ctx.scale(0.53, 0.53);
    } else if (isSwimming && isSwimmingMove) {
      const vySlope = Math.max(-0.42, Math.min(0.42, p.vy * 0.08));
      const bodyPitch = (1.36 + vySlope + Math.sin(swimCycle * 0.5) * 0.05) * p.facing;
      ctx.translate(0, -ts * 0.78);
      ctx.rotate(bodyPitch);
      ctx.translate(0, ts * 0.92);
    } else if (isSwimming) {
      ctx.translate(0, -ts * 0.75);
      ctx.rotate(0.14 * p.facing + Math.sin(swimCycle * 0.7) * 0.04);
      ctx.translate(0, ts * 0.75);
    } else if (isSitting) {
      ctx.rotate(0.05 * p.facing + Math.sin(elapsed * 2.2) * 0.025);
    } else if (activeEmote === 'dance') {
      ctx.rotate(Math.sin(elapsed * 5.2) * 0.14);
    } else if (activeEmote === 'bow') {
      ctx.rotate(0.32 * p.facing);
    } else if (activeEmote === 'shy') {
      ctx.rotate(Math.sin(elapsed * 3.4) * 0.09);
    } else {
      ctx.rotate((p.leanAngle ?? 0) + (airborne ? Math.max(-0.12, Math.min(0.12, p.vy * 0.012)) * p.facing : 0));
    }
    const spinScale = activeEmote === 'spin' ? Math.cos(elapsed * 12) : 1;
    const renderFacing = p.sleeping ? 1 : p.facing;
    ctx.scale(p.squashX * renderFacing * (Math.abs(spinScale) < 0.18 ? (spinScale >= 0 ? 0.18 : -0.18) : spinScale), p.squashY);

    const swing = p.sleeping
      ? 0
      : p.swingTimer > 0
        ? Math.sin((1 - p.swingTimer / p.swingDuration) * Math.PI) * 1.55
        : 0;
    const eatBob = eatProgress > 0 || drinkProgress > 0 ? Math.sin(elapsed * 18) * 0.18 : 0;
    const sitKick = isSitting ? Math.sin(elapsed * 3.8) * 0.1 : 0;

    const isClimbing = Boolean(p.onLadder && !p.sleeping && !isSitting && !isCrawling && !isSwimming);
    const climbMove = isClimbing && (Math.abs(p.vy) > 0.2 || Math.abs(p.vx) > 0.2);
    const climbPhase = climbMove ? p.y * 5.6 : 0.6;
    const stride = p.sleeping
      ? 0
      : isSitting
        ? -1.36 + sitKick
        : isClimbing
          ? Math.sin(climbPhase) * 0.42
          : isSwimming
            ? Math.sin(swimCycle) * (isSwimmingMove ? 0.52 : 0.25)
            : airborne
              ? Math.max(-0.45, Math.min(0.48, -p.vy * 0.05))
              : Math.sin(walkPhase) * (moving ? (sprinting ? 0.68 : 0.48) : 0);

    const kneeA = p.sleeping
      ? 0
      : isSitting
        ? 1.18 - sitKick * 0.7
        : isClimbing
          ? 0.42 + Math.max(0, Math.cos(climbPhase)) * 0.46
          : isSwimming
            ? Math.max(0, -Math.cos(swimCycle)) * 0.38
            : airborne
              ? 0.42
              : moving
                ? Math.max(0, Math.cos(walkPhase)) * (sprinting ? 0.52 : 0.32)
                : 0;
    const kneeB = p.sleeping
      ? 0
      : isSitting
        ? 1.24 + sitKick * 0.7
        : isClimbing
          ? 0.42 + Math.max(0, -Math.cos(climbPhase)) * 0.46
          : isSwimming
            ? Math.max(0, Math.cos(swimCycle)) * 0.38
            : airborne
              ? 0.22
              : moving
                ? Math.max(0, -Math.cos(walkPhase)) * (sprinting ? 0.52 : 0.32)
                : 0;

    const isHuggingSelf = Boolean(p.isShivering && !p.sleeping && !isSwimming && !isSitting && !moving && swing === 0);
    const armBackHip = p.sleeping
      ? 0
      : activeEmote === 'cheer' || activeEmote === 'sparkle'
        ? -2.55 + Math.sin(elapsed * 9) * 0.25
        : activeEmote === 'dance'
          ? -1.4 + Math.sin(elapsed * 10.5) * 1.15
          : activeEmote === 'heart'
            ? -2.05 + Math.sin(elapsed * 6) * 0.1
            : activeEmote === 'shy'
              ? -0.62 + Math.sin(elapsed * 4) * 0.08
              : activeEmote === 'bow'
                ? 0.45
                : isSitting
                  ? -0.45 + Math.sin(elapsed * 2.8) * 0.06
                  : isClimbing
                    ? -2.08 + Math.sin(climbPhase + Math.PI) * 0.48
                    : isSwimmingMove
                      ? Math.sin(swimCycle + Math.PI) * 1.35 - 1.3
                      : isSwimming
                        ? -0.9 + Math.sin(swimCycle) * 0.42
                        : isHuggingSelf
                          ? -0.72 + Math.sin(elapsed * 30) * 0.06
                          : airborne
                            ? -0.35 + Math.max(-0.3, Math.min(0.3, p.vy * 0.04))
                            : -stride * 0.85;
    const armBackElbow =
      activeEmote === 'heart' ? -0.95 :
      activeEmote === 'cheer' ? -0.25 :
      isSitting
        ? -0.52
        : isClimbing
          ? -0.68 - Math.max(0, Math.cos(climbPhase + Math.PI)) * 0.35
          : isSwimmingMove
            ? -0.45 - Math.max(0, Math.cos(swimCycle + Math.PI)) * 0.55
            : isHuggingSelf
              ? -1.28
              : moving || airborne
                ? -0.22 - Math.abs(stride) * 0.28
                : -0.06;

    const swimArmFront = isSwimmingMove
      ? Math.sin(swimCycle) * 1.35 - 1.3
      : isSwimming
        ? -0.9 + Math.sin(swimCycle + Math.PI) * 0.42
        : 0;
    const headPitch = p.sleeping
      ? 0
      : isSwimmingMove
        ? -0.98
        : eatProgress > 0 || drinkProgress > 0
          ? 0.14 + eatBob * 0.5
          : isSitting
            ? (p.headPitch ?? 0) + 0.05 + Math.sin(elapsed * 2.6) * 0.045
            : (p.headPitch ?? 0) + (moving ? Math.sin(walkPhase * 2) * 0.025 : Math.sin(elapsed * 1.9) * 0.02);

    // Cute cozy adventurer scarf/cape
    if (!p.sleeping && (app.accessory === 'scarf' || app.outfitStyle === 'royal' || palette)) {
      const windPush = Math.sin(elapsed * 4.5) * 2.5;
      const capeTail = Math.min(18, 6 + speedRatio * 9 + (airborne ? Math.abs(p.vy) * 0.6 : 0));
      ctx.save();
      ctx.translate(-7, -42 + idleBreathe * 0.4);
      ctx.rotate((airborne ? -0.35 : moving ? -0.2 - speedRatio * 0.3 : -0.08) + Math.sin(elapsed * 6.5) * 0.06);
      ctx.fillStyle = flash ? '#fff' : pal.scarfMain;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-capeTail, 9 + windPush * 0.35);
      ctx.lineTo(-capeTail + 2, 20 + windPush * 0.5);
      ctx.lineTo(0, 17);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = flash ? '#fff' : pal.scarfHi;
      ctx.beginPath();
      ctx.roundRect(-3, 0, 5, 16, 2);
      ctx.fill();
      ctx.restore();
    }

    // Back articulated arm
    if (!p.sleeping) {
      this.drawArticulatedLimb(
        ctx,
        -2,
        -41 + idleBreathe * 0.4,
        armBackHip,
        armBackElbow,
        7.5,
        9.5,
        9.5,
        flash ? '#fff' : chest ? chest.main : pal.tunicDark,
        flash ? '#fff' : app.skinTone
      );
    }

    // Back & front chibi legs
    this.drawArticulatedLimb(
      ctx,
      -1,
      -ts * 0.59,
      isSitting ? -1.36 - sitKick : -stride,
      kneeB,
      8.5,
      10.5,
      10.5,
      flash ? '#fff' : legs ? legs.main : app.pantsColor,
      flash ? '#fff' : boots ? boots.main : '#5c4330'
    );
    this.drawArticulatedLimb(
      ctx,
      1,
      -ts * 0.59,
      stride,
      kneeA,
      8.5,
      10.5,
      10.5,
      flash ? '#fff' : legs ? legs.hi : app.pantsColor,
      flash ? '#fff' : boots ? boots.hi : '#785a43'
    );

    // Cute compact rounded torso with selected Outfit Style & Gender tailoring
    const twist = swing > 0 ? Math.sin(swing) * 0.08 : 0;
    ctx.save();
    ctx.translate(0, -32 + idleBreathe * 0.45);
    ctx.rotate(twist);
    this.drawChibiBox(ctx, -8.5, -12, 17, 22, 3.5, flash ? '#fff' : chest ? chest.main : pal.tunicMain);
    if (!flash && !chest) {
      if (app.outfitStyle === 'overall') {
        ctx.fillStyle = app.pantsColor;
        ctx.fillRect(-7.5, -2, 15, 11);
        ctx.fillRect(-6, -12, 3, 10);
        ctx.fillRect(3, -12, 3, 10);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-5.5, -3, 2, 2);
        ctx.fillRect(3.5, -3, 2, 2);
      } else if (app.outfitStyle === 'hoodie') {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.roundRect(-6, 1, 12, 7.5, 2.5);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-2.5, -10, 1.5, 5);
        ctx.fillRect(2, -10, 1.5, 5);
      } else if (app.outfitStyle === 'royal') {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-8.5, -12, 17, 4);
        ctx.fillRect(-2, -12, 4, 21);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-1.5, -6, 3, 3);
      } else if (app.outfitStyle === 'tunic') {
        ctx.fillStyle = '#5c4028';
        ctx.fillRect(-8.5, 4, 17, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(1, 4.5, 4, 3);
      } else if (app.outfitStyle === 'dress') {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(-8.5, 1, 17, 3);
        ctx.fillStyle = pal.tunicMain;
        ctx.beginPath();
        ctx.moveTo(-8.5, 3);
        ctx.lineTo(-13, 14);
        ctx.lineTo(13, 14);
        ctx.lineTo(8.5, 3);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-1, -1, 2, 4);
      } else if (app.outfitStyle === 'knight') {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-8.5, -12, 17, 22);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-8.5, -2, 17, 3);
        ctx.fillRect(-2, -12, 4, 22);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-1.5, -8, 3, 6);
      } else if (app.outfitStyle === 'kimono') {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(-5, -12); ctx.lineTo(0, -4); ctx.lineTo(5, -12); ctx.fill();
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(-8.5, 1, 17, 5);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-2, 2, 4, 3);
      } else if (app.outfitStyle === 'adventurer') {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-8.5, 3, 17, 3.5);
        ctx.beginPath();
        ctx.moveTo(-8.5, -11); ctx.lineTo(8.5, 5); ctx.lineTo(8.5, 8); ctx.lineTo(-8.5, -8); ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(0, 3.5, 3, 2.5);
      } else if (app.outfitStyle === 'sweater') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-8.5, -12, 17, 3.5);
        ctx.fillRect(-8.5, 6, 17, 3.5);
        ctx.fillRect(-6, -3, 3, 3);
        ctx.fillRect(0, -5, 3, 3);
        ctx.fillRect(4, -2, 3, 3);
      } else if (app.outfitStyle === 'sailor') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-8.5, -12, 17, 6);
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(-8.5, -11, 17, 2);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-2, -6, 4, 5);
      } else if (app.outfitStyle === 'witch_robe') {
        ctx.fillStyle = '#3b0764';
        ctx.fillRect(-8.5, -12, 17, 23);
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(-2, -12, 4, 23);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-8.5, 2, 17, 3);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.roundRect(-6.5, -10, 6, 13, 2);
        ctx.fill();
      }
      if (app.accessory === 'scarf') {
        ctx.fillStyle = pal.scarfHi;
        ctx.beginPath();
        ctx.roundRect(-8.5, -12, 17, 4.5, 2);
        ctx.fill();
      }
      if (app.gender === 'female' && app.outfitStyle !== 'dress' && app.outfitStyle !== 'witch_robe') {
        // Soft flared skirt/tunic hem accent
        ctx.fillStyle = pal.tunicMain;
        ctx.beginPath();
        ctx.roundRect(-10, 6, 20, 6, 2.5);
        ctx.fill();
      }
    } else if (!flash && chest) {
      const chestId = p.armor.chestplate?.id;
      if (chestId === 'warm_coat') {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.roundRect(-9.2, -12.5, 18.4, 5, 2);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(-9.2, 6, 18.4, 4.5, 2);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-1, -7, 2, 12);
      } else if (chestId === 'raincoat') {
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-8.5, 5, 17, 4);
        ctx.fillStyle = chest.hi;
        ctx.beginPath();
        ctx.roundRect(-6.5, -10, 6, 13, 2);
        ctx.fill();
      } else if (chestId === 'cooling_coat') {
        // Icy breathable cooling vest with white collar trim & glowing cyan cooling vents
        ctx.fillStyle = '#f0f9ff';
        ctx.beginPath();
        ctx.roundRect(-9.2, -12.5, 18.4, 4.2, 2);
        ctx.fill();
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-6.5, -5.5, 4.5, 8.5);
        ctx.fillRect(2, -5.5, 4.5, 8.5);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(-5.5, -3.5, 2.5, 4.5);
        ctx.fillRect(3, -3.5, 2.5, 4.5);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(-1, -7.5, 2, 13);
      } else {
        ctx.fillStyle = chest.hi;
        ctx.beginPath();
        ctx.roundRect(-6.5, -10, 6, 13, 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Cute large chibi head with customizable hair, eye color, eyelashes & accessories
    const isPetting = !p.sleeping && (p.petAnimTimer ?? 0) > 0;
    const petPat = isPetting ? Math.sin(elapsed * 24) * 0.28 : 0;
    ctx.save();
    ctx.translate(0, -45 + idleBreathe);
    ctx.rotate(headPitch + (isPetting ? 0.14 : 0));
    this.drawChibiBox(ctx, -11, -22, 22, 22, 5.2, flash ? '#fff' : app.skinTone, '#241a15', 1.45);
    const activeExpr: CharacterExpression = p.expression ?? app.expression ?? 'normal';
    this.drawAppearanceHairAndAcc(
      ctx,
      app,
      flash,
      p.sleeping || blink,
      elapsed,
      moving,
      false,
      Boolean(p.isShivering),
      activeExpr,
      Boolean(p.isFatigued),
      (p.stomachSickTimer ?? 0) > 0
    );
    if ((isSitting || isPetting) && !flash) {
      // Extra rosy happy sitting/petting blush & cozy sparkle
      ctx.fillStyle = 'rgba(255, 118, 160, 0.65)';
      ctx.fillRect(-8, -7, 4, 2);
      ctx.fillRect(5, -7, 4, 2);
    }
    if (helm && !flash) {
      if (p.armor.helmet?.id === 'headphones') {
        const connected = held?.id === 'phone';
        // Sleek over-ear headphones headband & glowing earcup
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-11.5, -24.5, 23, 3.2);
        ctx.fillStyle = '#475569';
        ctx.fillRect(-8, -24.5, 16, 1.3);
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(-13, -16, 6, 9, 2.2);
        ctx.fill();
        ctx.fillStyle = connected ? '#38bdf8' : '#0284c7';
        ctx.beginPath();
        ctx.roundRect(-12, -14.5, 3.2, 6, 1.2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(-11.5, -13.5, 1.6, 1.6);
        if (connected) {
          ctx.fillStyle = `rgba(56,189,248,${0.35 + Math.sin(elapsed * 7) * 0.25})`;
          ctx.beginPath();
          ctx.arc(-10.4, -11.5, 5.2, 0, Math.PI * 2);
          ctx.fill();
        }
        this.drawAppearanceFlowingHair(ctx, app, flash, elapsed, moving, false);
      } else {
        this.drawChibiBox(ctx, -12, -24, 24, 9.5, 3.5, helm.main);
        ctx.fillStyle = helm.main;
        ctx.fillRect(-12, -16, 5.5, 9);
        ctx.fillStyle = helm.hi;
        ctx.fillRect(-9.5, -22.5, 13, 3);
        // Keep long/ponytail/bob/female locks flowing visibly below the helmet
        this.drawAppearanceFlowingHair(ctx, app, flash, elapsed, moving, false);
      }
    }
    ctx.restore();

    const kettlePhase = !p.sleeping && (p.kettleAnimTimer ?? 0) > 0 ? (p.kettleAnimPhase ?? null) : null;
    const isPouring = kettlePhase === 'pour';
    const isScooping = kettlePhase === 'scoop';
    const isKettleBoilingAnim = kettlePhase === 'boil' || ((p.kettleBoilProgress ?? 0) > 0 && held?.id === 'electric_kettle');
    const isConsuming = eatProgress > 0 || drinkProgress > 0 || kettlePhase === 'drink';
    const armFrontHip = p.sleeping
      ? 0.04
      : isSwimming
      ? swimArmFront - swing
      : isPouring
        ? -1.45 + Math.sin(elapsed * 8) * 0.08
        : isScooping
          ? -0.35 + Math.sin(elapsed * 14) * 0.28
          : isKettleBoilingAnim
            ? -0.85
            : activeEmote === 'wave'
        ? -2.35 + Math.sin(elapsed * 14) * 0.42
        : activeEmote === 'cheer' || activeEmote === 'sparkle'
          ? -2.55 - Math.sin(elapsed * 9) * 0.25
          : activeEmote === 'dance'
            ? -1.4 - Math.sin(elapsed * 10.5) * 1.15
            : activeEmote === 'heart'
              ? -2.05 - Math.sin(elapsed * 6) * 0.1
              : activeEmote === 'flower'
                ? -1.25 + Math.sin(elapsed * 3.5) * 0.08
                : activeEmote === 'sleepy'
                  ? -1.9 + Math.sin(elapsed * 4.5) * 0.18
                  : activeEmote === 'shy'
                    ? -0.78 - Math.sin(elapsed * 4) * 0.08
                    : activeEmote === 'bow'
                      ? -0.85
                      : isPetting
                        ? -1.08 + petPat
                        : isSitting
                          ? -0.4 - swing
                          : isConsuming
                            ? -1.65 + eatBob
                            : isHuggingSelf
                              ? -0.78 - Math.sin(elapsed * 30) * 0.06
                              : isClimbing
                                ? -2.08 + Math.sin(climbPhase) * 0.48 - swing
                                : -stride * 0.8 + headPitch * 0.65 - swing;
    const armFrontElbow =
      p.sleeping
        ? -0.06
        : isPouring
        ? -0.55
        : isScooping
          ? 0.25
          : activeEmote === 'wave'
        ? -0.35 + Math.sin(elapsed * 14) * 0.32
        : activeEmote === 'heart'
          ? -0.95
          : activeEmote === 'sleepy'
            ? -1.1
            : isPetting
              ? -0.24 - petPat * 0.4
              : isSitting
                ? -0.45
                : isClimbing
                  ? -0.68 - Math.max(0, Math.cos(climbPhase)) * 0.35
                  : isSwimmingMove
                    ? -0.45 - Math.max(0, Math.cos(swimCycle)) * 0.55
                    : isConsuming
                      ? -0.95 + eatBob * 0.7
                      : isHuggingSelf
                        ? -1.32
                        : swing > 0
                          ? -0.22
                          : -0.18 - Math.abs(stride) * 0.25;

    ctx.save();
    ctx.translate(2, -41 + idleBreathe * 0.45);
    ctx.rotate(armFrontHip);
    this.drawChibiBox(ctx, -3.8, 0, 8, 10, 2.5, flash ? '#fff' : chest ? chest.main : pal.tunicMain);
    ctx.translate(0, 9.5);
    ctx.rotate(armFrontElbow);
    this.drawChibiBox(ctx, -3.8, 0, 8, 10, 2.5, flash ? '#fff' : app.skinTone);

    if (p.sleeping && !flash) {
      // Cozy red quilted bed blanket tucked over torso & legs while lying face-up
      ctx.restore();
      ctx.save();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(-10.5, -36, 21, 35, 3);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-10.5, -37.5, 21, 4.5);
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(-10.5, -18, 21, 4);
      ctx.restore();
      ctx.save();
      ctx.translate(0, 0);
    }

    if (activeEmote === 'flower' && !flash) {
      // Adorable offered blooming pastel flower in hand!
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(3, 5, 2.2, 10);
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(4, 3, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(4, 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isPetting && !flash) {
      // Gentle pink affection sparkle around patting hand
      ctx.fillStyle = 'rgba(255, 138, 180, 0.9)';
      ctx.fillRect(5, 3 + Math.sin(elapsed * 20) * 2, 3, 3);
      ctx.fillRect(9, 7 - Math.cos(elapsed * 18) * 2, 2.5, 2.5);
    }

    if (held && !p.sleeping) {
      const def = ITEM_DEFS[held.id];
      const tex = textures.getItemCanvas(held.id, def?.blockId);
      if (tex) {
        if (def?.toolKind) {
          ctx.drawImage(tex, 1, -4, 21, 21);
        } else {
          ctx.drawImage(tex, 1, 5, 15, 15);
        }
      }
      if (isKettleBoilingAnim && held.id === 'electric_kettle' && !flash) {
        // Warm orange LED + rising steam wisps while kettle boils in hand
        ctx.fillStyle = '#f97316';
        ctx.fillRect(5, 17, 4, 2);
        for (let si = 0; si < 3; si++) {
          const ph = (elapsed * 1.5 + si * 0.33) % 1;
          ctx.fillStyle = `rgba(255,255,255,${(1 - ph) * 0.8})`;
          ctx.beginPath();
          ctx.arc(4 + Math.sin(ph * 6) * 2, 4 - ph * 14, 1.8 + ph * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Animated water pouring arc from tilted Electric Kettle into a held Water Cup!
    if (isPouring && !p.sleeping && !flash) {
      ctx.save();
      const cupTex = textures.getItemCanvas('water_cup', BlockId.WATER_CUP);
      if (cupTex) {
        ctx.drawImage(cupTex, 14, -22, 13, 13);
      } else {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
        ctx.fillRect(16, -20, 8, 10);
      }
      // Shimmering pouring water stream + splash droplets into cup
      const flow = (elapsed * 14) % 1;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(15, -43);
      ctx.quadraticCurveTo(21, -34, 20, -18);
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(20, -41 + flow * 22, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.fillRect(17, -17, 7, 5);
      ctx.restore();
    }

    // Crisp melee/mining slash smear arc
    if (p.swingTimer > 0 && !p.sleeping) {
      const progress = 1 - p.swingTimer / p.swingDuration;
      ctx.save();
      ctx.translate(2, -40);
      ctx.rotate(headPitch * 0.78);
      ctx.strokeStyle = `rgba(255, 248, 212, ${(1 - progress) * 0.9})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(12, 2, 28, -1.25 + progress * 0.45, 0.75 + progress * 0.45);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Cute icy breath & frost sparkles while shivering in the cold
    if (p.isShivering && !p.sleeping) {
      ctx.save();
      const puffPhase = (elapsed * 1.45) % 1;
      const puffX = sx + p.facing * (11 + puffPhase * 14);
      const puffY = sy - (isSitting ? 42 : 50) - puffPhase * 10;
      ctx.globalAlpha = (1 - puffPhase) * 0.78;
      ctx.fillStyle = '#e0f7ff';
      ctx.beginPath();
      ctx.arc(puffX, puffY, 3 + puffPhase * 3.5, 0, Math.PI * 2);
      ctx.arc(puffX + p.facing * 4, puffY - 2, 2.2 + puffPhase * 2, 0, Math.PI * 2);
      ctx.fill();
      // Tiny ice-flake glint beside shoulders
      const flakeY = sy - 58 - Math.sin(elapsed * 5) * 4;
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(sx - 18, flakeY, 3, 3);
      ctx.fillRect(sx + 16, flakeY + 5, 3, 3);
      ctx.restore();
    }

    // Stomachache & nausea dizzy swirl cue when drinking raw unboiled water
    if ((p.stomachSickTimer ?? 0) > 0 && !p.sleeping) {
      ctx.save();
      for (let ni = 0; ni < 3; ni++) {
        const ang = elapsed * 4.2 + (ni * Math.PI * 2) / 3;
        const nx = sx + Math.cos(ang) * 14;
        const ny = sy - 70 + Math.sin(ang) * 3.5;
        ctx.fillStyle = ni % 2 === 0 ? 'rgba(132, 204, 22, 0.85)' : 'rgba(250, 204, 21, 0.8)';
        ctx.beginPath();
        ctx.arc(nx, ny, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating dreamy "Zzz" above the sleeping player (or sleepy emote or 2-day sleepless fatigue!)
    if (p.sleeping || activeEmote === 'sleepy' || p.isFatigued) {
      ctx.save();
      ctx.font = 'bold 14px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.isFatigued && !p.sleeping ? '#c4b5fd' : '#dce6ff';
      const drift = (elapsed * 18) % 24;
      ctx.globalAlpha = Math.max(0.25, 1 - drift / 24) * (p.isFatigued && !p.sleeping && activeEmote !== 'sleepy' ? 0.68 : 1);
      ctx.fillText('Z', sx - 8 + Math.sin(elapsed * 3) * 4, sy - (p.sleeping ? 38 : 66) - drift);
      ctx.fillText('z', sx + 4 + Math.cos(elapsed * 2.5) * 4, sy - (p.sleeping ? 48 : 76) - ((drift + 10) % 24));
      ctx.restore();
    }

    // Floating adorable Emote FX around character!
    if (activeEmote && !p.sleeping) {
      ctx.save();
      ctx.textAlign = 'center';
      if (activeEmote === 'heart') {
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#ff5d9e';
        for (let hi = 0; hi < 3; hi++) {
          const rise = (elapsed * 28 + hi * 14) % 42;
          ctx.globalAlpha = Math.max(0, 1 - rise / 42);
          ctx.fillText('♥', sx + (hi - 1) * 14 + Math.sin(elapsed * 4 + hi) * 5, sy - 58 - rise);
        }
      } else if (activeEmote === 'dance') {
        ctx.font = 'bold 15px sans-serif';
        ctx.fillStyle = '#fde047';
        const noteRise = (elapsed * 26) % 36;
        ctx.globalAlpha = Math.max(0, 1 - noteRise / 36);
        ctx.fillText('♪', sx - 18 + Math.sin(elapsed * 6) * 4, sy - 60 - noteRise);
        ctx.fillStyle = '#67e8f9';
        ctx.fillText('♫', sx + 18 - Math.sin(elapsed * 5) * 4, sy - 52 - ((noteRise + 18) % 36));
      } else if (activeEmote === 'sparkle' || activeEmote === 'cheer' || activeEmote === 'spin') {
        ctx.fillStyle = activeEmote === 'spin' ? '#e879f9' : '#fef08a';
        for (let si = 0; si < 5; si++) {
          const ang = elapsed * 3.5 + (si * Math.PI * 2) / 5;
          const rx = sx + Math.cos(ang) * 24;
          const ry = sy - 38 + Math.sin(ang) * 16;
          ctx.globalAlpha = 0.65 + 0.35 * Math.sin(elapsed * 10 + si);
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText('✦', rx, ry);
        }
      }
      ctx.restore();
    }

    // Water surface wake & trailing freestyle bubbles while swimming
    if (isSwimming) {
      ctx.save();
      ctx.strokeStyle = 'rgba(204, 244, 255, 0.78)';
      ctx.lineWidth = 2;
      if (isSwimmingMove) {
        for (let wi = 0; wi < 3; wi++) {
          const trail = (elapsed * 38 + wi * 14) % 44;
          const wx = sx - p.facing * (12 + trail);
          const wy = sy - 26 + Math.sin(elapsed * 9 + wi) * 6;
          ctx.globalAlpha = Math.max(0, 1 - trail / 44) * 0.8;
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx - p.facing * 8, wy);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else {
        const rw = 16 + Math.sin(elapsed * 6) * 4;
        ctx.beginPath();
        ctx.moveTo(sx - rw, sy - 26 + swimBob * 0.5);
        ctx.lineTo(sx + rw, sy - 26 + swimBob * 0.5);
        ctx.stroke();
      }
      for (let i = 0; i < 4; i++) {
        const rise = (elapsed * 28 + i * 12) % 40;
        const bx = sx - p.facing * (isSwimmingMove ? 14 + i * 7 : 0) + Math.sin(elapsed * 4 + i * 2.1) * 9;
        const by = sy - 30 - rise;
        ctx.fillStyle = 'rgba(208, 246, 255, 0.84)';
        ctx.fillRect(bx - 2, by - 2, 4, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx - 1, by - 1, 1, 1);
      }
      ctx.restore();
    }

    // Raised ceramic teacup + warm steam wisps when enjoying tea together
    if (!p.sleeping && (p.kettleAnimTimer ?? 0) > 0 && p.kettleAnimPhase === 'drink') {
      const sipBob = Math.sin(elapsed * 5.2) * 3;
      const cupX = sx + p.facing * (ts * 0.24);
      const cupY = sy - (isSitting ? ts * 0.88 : ts * 1.16) + sipBob;
      ctx.save();
      ctx.fillStyle = '#fffaf0';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(cupX - 5, cupY - 4, 10, 9, [2, 2, 4, 4]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(cupX - 4, cupY - 3, 8, 2.5);
      // Little handle
      ctx.beginPath();
      ctx.arc(cupX + p.facing * 5.5, cupY, 2.6, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      // Rising steam curl
      ctx.strokeStyle = 'rgba(255, 250, 235, 0.72)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      const sOff = Math.sin(elapsed * 6.5) * 2;
      ctx.moveTo(cupX, cupY - 6);
      ctx.quadraticCurveTo(cupX + sOff, cupY - 12, cupX - sOff, cupY - 18);
      ctx.stroke();
      ctx.restore();
    }

    // Thought-cloud bubble above head for player chat messages
    if (p.chatBubble && (p.chatTimer ?? 1) > 0) {
      const topY = isSitting ? sy - 68 : p.sleeping ? sy - 54 : sy - 86;
      this.drawThoughtBubble(ctx, p.chatBubble, sx, topY, p.chatTimer ?? 2);
    }
  }

  private drawThoughtBubble(
    ctx: CanvasRenderingContext2D,
    text: string,
    sx: number,
    baseY: number,
    timer: number
  ) {
    ctx.save();
    ctx.font = '600 11px "Be Vietnam Pro", sans-serif';
    const maxW = 190;
    const padX = 12;
    const bw = Math.min(maxW, Math.max(54, Math.ceil(ctx.measureText(text).width) + padX * 2));
    const bh = 25;
    const fade = Math.min(1, Math.max(0, timer / 0.45));
    const cx = Math.round(sx);
    const cy = Math.round(baseY - 22);
    const bx = Math.round(cx - bw / 2);

    ctx.globalAlpha = fade;

    // 2 cute thought-bubble trail dots connecting head to the thought cloud
    ctx.fillStyle = 'rgba(255, 252, 245, 0.96)';
    ctx.strokeStyle = '#534538';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx - 2, baseY - 2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx + 2, baseY - 9, 4.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft puffy cloud shape for thought bubble
    ctx.fillStyle = 'rgba(255, 252, 245, 0.97)';
    ctx.beginPath();
    ctx.roundRect(bx, cy - bh, bw, bh, 12);
    ctx.fill();
    ctx.strokeStyle = '#534538';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Subtle top cloud bumps
    ctx.beginPath();
    ctx.arc(bx + bw * 0.28, cy - bh + 2, 6, Math.PI, 0);
    ctx.arc(bx + bw * 0.54, cy - bh + 1, 7.5, Math.PI, 0);
    ctx.arc(bx + bw * 0.76, cy - bh + 3, 5.5, Math.PI, 0);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#231b14';
    ctx.fillText(text, cx, cy - 8.5, bw - 14);
    ctx.restore();
  }

  private drawRemotePlayer(
    ctx: CanvasRenderingContext2D,
    rp: RemotePlayerState,
    sx: number,
    sy: number,
    ts: number,
    elapsed: number
  ) {
    const peerPalettes = [
      { tunicMain: '#e06d53', tunicHi: '#f58c73', tunicDark: '#b34b34', hair: '#3b2820', scarfMain: '#2d7a9c', scarfHi: '#429fc7' },
      { tunicMain: '#50b565', tunicHi: '#72d487', tunicDark: '#368a47', hair: '#6b3e26', scarfMain: '#d99826', scarfHi: '#f5b842' },
      { tunicMain: '#8c62d6', tunicHi: '#ad85f2', tunicDark: '#6743a8', hair: '#2a222e', scarfMain: '#e05a8e', scarfHi: '#f77eb0' },
      { tunicMain: '#d99c38', tunicHi: '#f2ba5a', tunicDark: '#a6721f', hair: '#543822', scarfMain: '#479c6e', scarfHi: '#62bf8d' },
    ];
    let hash = 0;
    for (let i = 0; i < rp.id.length; i++) hash = (hash * 31 + rp.id.charCodeAt(i)) | 0;
    const pal = peerPalettes[Math.abs(hash) % peerPalettes.length];
    const pseudoInv = new Array(9).fill(null);
    if (rp.heldItemId) pseudoInv[0] = { id: rp.heldItemId, count: 1 };

    const pseudoPlayer: PlayerState = {
      x: rp.x,
      y: rp.y,
      vx: rp.vx,
      vy: rp.vy,
      w: 0.68,
      h: rp.crawling ? 0.92 : 1.72,
      facing: rp.facing,
      onGround: true,
      inWater: rp.inWater,
      headInWater: false,
      inLava: false,
      onLadder: false,
      crawling: rp.crawling,
      sitting: Boolean(rp.sitting),
      sleeping: rp.sleeping,
      hp: rp.hp,
      maxHp: rp.maxHp,
      hunger: 20,
      maxHunger: 20,
      oxygen: 10,
      maxOxygen: 10,
      thirst: 20,
      maxThirst: 20,
      saturation: 5,
      selectedSlot: 0,
      inventory: pseudoInv,
      armor: rp.armor ?? { helmet: null, chestplate: null, leggings: null, boots: null },
      swingTimer: rp.swingTimer ?? 0,
      swingDuration: 0.25,
      walkCycle: rp.walkCycle,
      hitFlash: 0,
      invulnTimer: 0,
      fallStartY: null,
      coyoteTimer: 0,
      jumpBuffer: 0,
      squashX: 1,
      squashY: 1,
      spawnX: rp.x,
      spawnY: rp.y,
      isFlying: false,
      appearance: rp.appearance,
      chatBubble: rp.chatBubble,
      chatTimer: rp.chatTimer,
    };

    this.drawPlayer(ctx, pseudoPlayer, sx, sy, ts, elapsed, 0, 0, rp.appearance ? undefined : pal);

    // Floating multiplayer nametag badge
    ctx.save();
    ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    const label = rp.isHost ? `★ ${rp.name}` : rp.name;
    const tw = Math.max(44, Math.ceil(ctx.measureText(label).width) + 12);
    const ty = rp.crawling ? sy - 42 : rp.sleeping ? sy - 50 : sy - 78;
    ctx.fillStyle = 'rgba(20, 18, 22, 0.78)';
    ctx.beginPath();
    ctx.roundRect(sx - tw / 2, ty, tw, 18, 5);
    ctx.fill();
    ctx.strokeStyle = rp.isHost ? '#ffd659' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = rp.isHost ? '#ffe885' : '#f4f8ff';
    ctx.fillText(label, sx, ty + 12.5);
    ctx.restore();
  }

  private drawAiBot(
    ctx: CanvasRenderingContext2D,
    bot: AiBotState,
    world: { width: number; height: number; tiles: Uint8Array },
    ox: number,
    oy: number,
    ts: number,
    elapsed: number
  ) {
    const sx = ox + bot.x * ts;
    const sy = oy + bot.y * ts;
    const isPouringTea = bot.teaPhase === 'pouring' || bot.teaPhase === 'waiting_player';
    const isDrinkingTea = bot.teaPhase === 'sipping' || (bot.teaTimer ?? 0) > 0;
    const pseudoInv = new Array(9).fill(null);
    if (isPouringTea) pseudoInv[0] = { id: 'electric_kettle', count: 1 };
    else if (isDrinkingTea) pseudoInv[0] = { id: 'boiled_water_cup', count: 1 };
    else if (bot.heldItemId) pseudoInv[0] = { id: bot.heldItemId, count: 1 };

    // Fishing line & bobber when AI bot is actively fishing (aligned whether standing or sitting on pond bank)
    if (bot.fishingActive) {
      const handOffsetY = bot.sitting ? 0.62 : 0.85;
      const tipOffsetY = bot.sitting ? 0.78 : 1.05;
      const rodWorldX = bot.x + bot.facing * 0.62;
      const rodWorldY = bot.y - tipOffsetY;
      const rodX = ox + rodWorldX * ts;
      const rodY = oy + rodWorldY * ts;
      const bobDip = bot.fishingHasBite ? Math.sin(elapsed * 24) * 5 : Math.sin(elapsed * 3.5) * 2;
      const bx = ox + bot.fishingBobberX * ts;
      const by = oy + bot.fishingBobberY * ts + bobDip;

      // Clip bot fishing line against solid blocks so it never visually pierces terrain
      let drawBx = bx;
      let drawBy = by;
      let lineBlocked = false;
      const distW = Math.hypot(bot.fishingBobberX - rodWorldX, bot.fishingBobberY - rodWorldY);
      if (distW >= 0.25) {
        const steps = Math.max(6, Math.ceil(distW * 6));
        const endTx = Math.floor(bot.fishingBobberX);
        const endTy = Math.floor(bot.fishingBobberY);
        for (let si = 1; si < steps; si++) {
          const t = si / steps;
          if (t < 0.08) continue;
          const wx = rodWorldX + (bot.fishingBobberX - rodWorldX) * t;
          const wy = rodWorldY + (bot.fishingBobberY - rodWorldY) * t;
          const tx = Math.floor(wx);
          const ty = Math.floor(wy);
          if (tx === endTx && ty === endTy) continue;
          if (
            tx >= 0 &&
            tx < world.width &&
            ty >= 0 &&
            ty < world.height &&
            BLOCK_DEFS[world.tiles[ty * world.width + tx] as BlockId]?.solid
          ) {
            drawBx = ox + wx * ts;
            drawBy = oy + wy * ts;
            lineBlocked = true;
            break;
          }
        }
      }

      ctx.save();
      ctx.strokeStyle = '#6e4726';
      ctx.lineWidth = Math.max(2, ts * 0.08);
      ctx.beginPath();
      ctx.moveTo(sx + bot.facing * ts * 0.16, sy - ts * handOffsetY);
      ctx.lineTo(rodX, rodY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(240, 249, 255, 0.82)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rodX, rodY);
      ctx.quadraticCurveTo((rodX + drawBx) * 0.5, (rodY + drawBy) * 0.5 + (lineBlocked ? 0 : 14), drawBx, drawBy);
      ctx.stroke();

      if (!lineBlocked) {
        // Bobber ripple
        const rip = 4 + ((elapsed * 14) % 9);
        ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.65 - rip / 16).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(bx, by + 2, rip, rip * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Red-white bobber float
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(bx, by, 3.6, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(bx, by, 3.6, 0, Math.PI);
        ctx.fill();
      }
      ctx.restore();
    }

    const absVx = Math.abs(bot.vx);
    const isRunning =
      !bot.sitting &&
      !bot.sleeping &&
      !bot.crawling &&
      (Boolean(bot.isSprinting) || absVx > 2.4);
    const isMoving = absVx > 0.22 && !bot.sitting && !bot.sleeping;
    const runRatio = Math.min(1.2, absVx / 4.8);
    const isShivering = Boolean(bot.isShivering) && !bot.sleeping;
    const isDizzyBot = Boolean(bot.isDizzy) && !bot.sleeping;
    const isCryingBot = (bot.cryTimer ?? 0) > 0 || bot.expression === 'cry';
    const isSulkingBot = bot.affection <= 0;
    const shiverX = isShivering ? Math.sin(elapsed * 48) * 1.9 + Math.cos(elapsed * 63) * 0.7 : 0;
    const shiverY = isShivering ? Math.abs(Math.sin(elapsed * 34)) * 1.15 : 0;
    const strideBounce = 0;
    const dynamicSquashX = bot.squashX;
    const dynamicSquashY = bot.squashY;

    // Cute soft anime running pastel cloud puffs, starlight sparkles & mini heart trail behind heels
    if (isRunning && bot.onGround) {
      ctx.save();
      for (let d = 0; d < 4; d++) {
        const cycle = (elapsed * 7.2 + d * 0.25) % 1;
        const px = sx - bot.facing * (7 + cycle * 28 + d * 4);
        const py = sy - 2 - cycle * 12 - Math.sin(cycle * Math.PI) * 5;
        const pr = (1 - cycle) * 4.5 + 1.3;
        ctx.globalAlpha = (1 - cycle) * 0.55;
        if (d === 2) {
          // Tiny twinkling 4-point pastel star behind bot
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.moveTo(px, py - pr);
          ctx.lineTo(px + pr * 0.35, py - pr * 0.35);
          ctx.lineTo(px + pr, py);
          ctx.lineTo(px + pr * 0.35, py + pr * 0.35);
          ctx.lineTo(px, py + pr);
          ctx.lineTo(px - pr * 0.35, py + pr * 0.35);
          ctx.lineTo(px - pr, py);
          ctx.lineTo(px - pr * 0.35, py - pr * 0.35);
          ctx.closePath();
          ctx.fill();
        } else if (d === 3 && !isCryingBot && !isSulkingBot) {
          // Mini pastel pink heart puff when running happily
          ctx.fillStyle = '#f472b6';
          ctx.beginPath();
          ctx.arc(px - 1.5, py, 2.0, 0, Math.PI * 2);
          ctx.arc(px + 1.5, py, 2.0, 0, Math.PI * 2);
          ctx.lineTo(px, py + 4.2);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = d === 0 ? '#fce7f3' : '#fff1f2';
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    const isListeningMusic = bot.activity === 'listen_music' && bot.sitting && !bot.sleeping;
    const musicHeadSway = isListeningMusic
      ? Math.sin(elapsed * 5.6) * 0.34 + Math.cos(elapsed * 2.8) * 0.12
      : 0;
    const musicGrooveBob = isListeningMusic ? -Math.abs(Math.sin(elapsed * 5.6)) * 2.1 : 0;

    const pseudoPlayer: PlayerState = {
      x: bot.x,
      y: bot.y,
      vx: bot.vx,
      vy: bot.vy,
      w: 0.68,
      h: bot.crawling ? 0.92 : 1.72,
      facing: bot.facing,
      onGround: bot.onGround,
      inWater: bot.inWater,
      headInWater: Boolean(bot.headInWater),
      inLava: false,
      onLadder: Boolean(bot.onLadder),
      crawling: bot.crawling,
      sitting: bot.sitting,
      sleeping: bot.sleeping,
      isSprinting: isRunning,
      hp: bot.hp,
      maxHp: bot.maxHp,
      hunger: 20,
      maxHunger: 20,
      oxygen: bot.oxygen ?? 10,
      maxOxygen: bot.maxOxygen ?? 10,
      thirst: 20,
      maxThirst: 20,
      saturation: 5,
      selectedSlot: 0,
      inventory: pseudoInv,
      armor: bot.armor
        ? {
            helmet: bot.armor.helmet ?? null,
            chestplate: bot.armor.chestplate ?? null,
            leggings: bot.armor.leggings ?? null,
            boots: bot.armor.boots ?? null,
          }
        : { helmet: null, chestplate: null, leggings: null, boots: null },
      swingTimer: bot.swingTimer,
      swingDuration: 0.25,
      walkCycle: bot.walkCycle,
      hitFlash: bot.hitFlash,
      invulnTimer: 0,
      fallStartY: null,
      coyoteTimer: 0,
      jumpBuffer: 0,
      squashX: dynamicSquashX,
      squashY: dynamicSquashY,
      spawnX: bot.x,
      spawnY: bot.y,
      isFlying: false,
      headPitch: isListeningMusic ? musicHeadSway : isPouringTea ? 0.14 : 0,
      appearance: bot.appearance,
      expression: isListeningMusic ? 'happy' : bot.expression,
      emote: bot.emote,
      emoteTimer: bot.emoteTimer,
      chatBubble: bot.chatTimer > 0 ? bot.chatBubble ?? undefined : undefined,
      chatTimer: bot.chatTimer,
      kettleAnimPhase: isPouringTea ? 'pour' : isDrinkingTea ? 'drink' : null,
      kettleAnimTimer: isPouringTea ? 1.0 : isDrinkingTea ? Math.max(0.5, bot.teaTimer ?? 0) : 0,
    };

    ctx.save();
    const leanAngle = isRunning
      ? bot.facing * Math.min(0.055, runRatio * 0.045)
      : isMoving
        ? bot.facing * 0.018
        : isListeningMusic
          ? Math.sin(elapsed * 2.8) * 0.085
          : 0;
    ctx.translate(sx + shiverX, sy + strideBounce + musicGrooveBob + shiverY);
    if (leanAngle !== 0) ctx.rotate(leanAngle);
    if (isShivering) {
      ctx.rotate(Math.sin(elapsed * 39) * 0.045);
    }
    this.drawPlayer(ctx, pseudoPlayer, 0, 0, ts, elapsed, 0, 0);
    if (isShivering && !bot.sleeping) {
      ctx.fillStyle = 'rgba(125, 211, 252, 0.28)';
      ctx.beginPath();
      ctx.roundRect(-13, -62, 26, 46, 8);
      ctx.fill();
    }
    if (isRunning && !isCryingBot && !isShivering && !bot.sleeping) {
      ctx.fillStyle = 'rgba(255, 132, 178, 0.28)';
      ctx.beginPath();
      ctx.ellipse(bot.facing * 4.5, -51, 3.4, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (isListeningMusic) {
      ctx.save();
      ctx.font = 'bold 12px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      const notePalette = ['#f472b6', '#fde047', '#38bdf8'];
      const noteSymbols = ['♪', '♫', '🎵'];
      for (let n = 0; n < 3; n++) {
        const phase = (elapsed * 1.15 + n * 0.33) % 1;
        const nx = sx + (n - 1) * 14 + Math.sin(elapsed * 3.6 + n * 1.8) * 5;
        const ny = sy - 58 - phase * 22;
        ctx.globalAlpha = Math.max(0, 1 - phase * 0.9);
        ctx.fillStyle = notePalette[n % notePalette.length];
        ctx.fillText(noteSymbols[n % noteSymbols.length], nx, ny);
      }
      ctx.restore();
    }

    if (bot.heldItemId === 'kite' && !bot.sleeping && !bot.crawling) {
      this.drawFlyingKite(
        ctx,
        sx + bot.facing * 14,
        sy - 44,
        bot.facing,
        elapsed,
        7,
        ['#f472b6', '#fde047', '#38bdf8', '#a78bfa']
      );
    }

    if ((isPouringTea || isDrinkingTea) && !bot.sleeping) {
      ctx.save();
      const seatBaseY = bot.sitting ? sy - 20 : sy - 26;
      const cupX = sx + bot.facing * (isPouringTea ? 26 : 16);
      const cupY = isPouringTea ? seatBaseY + 2 : seatBaseY - 12;
      if (isPouringTea) {
        const spoutX = sx + bot.facing * 17;
        const spoutY = seatBaseY - 15 + Math.sin(elapsed * 5) * 1.1;
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.88)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(spoutX, spoutY);
        ctx.quadraticCurveTo(spoutX + bot.facing * 7, spoutY + 4, cupX, cupY - 2);
        ctx.stroke();
        for (let d = 0; d < 3; d++) {
          const t = (elapsed * 3.8 + d * 0.33) % 1;
          const dx = (1 - t) * (1 - t) * spoutX + 2 * (1 - t) * t * (spoutX + bot.facing * 7) + t * t * cupX;
          const dy = (1 - t) * (1 - t) * spoutY + 2 * (1 - t) * t * (spoutY + 4) + t * t * (cupY - 2);
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.roundRect(cupX - 6, cupY - 5, 12, 9, [2, 2, 5, 5]);
        ctx.fill();
        ctx.fillStyle = '#b45309';
        ctx.fillRect(cupX - 4.5, cupY - 3.5, 9, 2.5);
        ctx.strokeStyle = '#d6d3d1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cupX + bot.facing * 6, cupY - 1, 2.6, -Math.PI * 0.5, Math.PI * 0.5, bot.facing < 0);
        ctx.stroke();
      }
      for (let w = 0; w < 3; w++) {
        const sp = (elapsed * 1.1 + w * 0.33) % 1;
        const wx = cupX + Math.sin(elapsed * 3.2 + w * 2.1) * 3.2;
        const wy = cupY - 6 - sp * 16;
        ctx.globalAlpha = (1 - sp) * 0.62;
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(wx, wy, 2.0 + sp * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Cold frost breath wisps & crisp snowflake shiver sparks when bot is shivering outdoors
    if (isShivering) {
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const p = (elapsed * 1.45 + i * 0.33) % 1;
        ctx.globalAlpha = (1 - p) * 0.65;
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(
          sx + shiverX + bot.facing * (10 + p * 14),
          sy - 41 - p * 9 + strideBounce,
          2.2 + p * 2.6,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      // Subtle twinkling frost crystals around shoulders
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.4;
      for (let c = 0; c < 2; c++) {
        const side = c === 0 ? -1 : 1;
        const fx = sx + shiverX + side * (16 + Math.sin(elapsed * 22 + c) * 2.5);
        const fy = sy - 34 + Math.cos(elapsed * 16 + c) * 4 + strideBounce;
        const r = 3.2;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(fx - r, fy);
        ctx.lineTo(fx + r, fy);
        ctx.moveTo(fx, fy - r);
        ctx.lineTo(fx, fy + r);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Heat-dizzy swirling sparks & warm sweat shimmer when bot is overheated
    if (isDizzyBot) {
      ctx.save();
      for (let d = 0; d < 3; d++) {
        const ang = elapsed * 3.8 + d * ((Math.PI * 2) / 3);
        const dx = sx + Math.cos(ang) * 14;
        const dy = sy - 60 + Math.sin(ang * 2) * 3.5 + strideBounce;
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = d % 2 === 0 ? '#fb923c' : '#fde047';
        ctx.beginPath();
        ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Animated falling tear drops when bot is crying for an animal or feeling sad
    if (isCryingBot && !bot.sleeping) {
      ctx.save();
      for (let i = 0; i < 2; i++) {
        const dropCycle = (elapsed * 2.1 + i * 0.5) % 1;
        const tearX = sx + bot.facing * (3.5 + i * 4.2) - 2;
        const tearY = sy - 43 + dropCycle * 11 + strideBounce;
        ctx.globalAlpha = 1 - dropCycle * 0.7;
        ctx.fillStyle = '#60a5fa';
        ctx.beginPath();
        ctx.arc(tearX, tearY, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Cute anime sulking pout puff & grumpy symbol when affection is depleted
    if (isSulkingBot && !isCryingBot && !bot.sleeping) {
      ctx.save();
      const pulse = 1 + Math.sin(elapsed * 5.2) * 0.1;
      const gx = sx - bot.facing * 12;
      const gy = sy - 58 + strideBounce;
      ctx.translate(gx, gy);
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.quadraticCurveTo(-1, -1, -2, -4);
      ctx.moveTo(4, -2);
      ctx.quadraticCurveTo(1, -1, 2, -4);
      ctx.moveTo(-4, 2);
      ctx.quadraticCurveTo(-1, 1, -2, 4);
      ctx.moveTo(4, 2);
      ctx.quadraticCurveTo(1, 1, 2, 4);
      ctx.stroke();
      ctx.restore();
    }

    // Floating AI Companion nametag + affection heart badge + crisp HP health bar
    ctx.save();
    ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    const pct = Math.round(bot.affection);
    const moodBadge = isShivering
      ? ' 🥶'
      : isDizzyBot
        ? ' 🥵'
        : isCryingBot
          ? ' 😢'
          : isSulkingBot
            ? ' 😤 Giận'
            : isListeningMusic
              ? ' 🎶'
              : '';
    const label = `${bot.name} ♥${pct}${moodBadge}`;
    const tw = Math.max(58, Math.ceil(ctx.measureText(label).width) + 14);
    const ty = (bot.chatTimer > 0 ? sy - 108 : sy - 84) + strideBounce * 0.7;
    ctx.fillStyle = 'rgba(28, 18, 28, 0.80)';
    ctx.beginPath();
    ctx.roundRect(sx - tw / 2, ty, tw, 18, 5);
    ctx.fill();
    ctx.strokeStyle = isShivering
      ? '#7dd3fc'
      : isDizzyBot
        ? '#fb923c'
        : isSulkingBot
          ? '#fb7185'
          : pct >= 70
            ? '#f472b6'
            : '#f9a8d4';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = isSulkingBot ? '#fecdd3' : '#ffe4f1';
    ctx.fillText(label, sx, ty + 12.5);

    // Bot AI HP Health Bar right below the nametag
    const maxHp = Math.max(1, bot.maxHp || 20);
    const hpRatio = Math.max(0, Math.min(1, bot.hp / maxHp));
    const barW = Math.max(52, tw - 4);
    const barH = 5.5;
    const barX = sx - barW / 2;
    const barY = ty + 20;
    ctx.fillStyle = 'rgba(15, 10, 14, 0.92)';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
    ctx.fillStyle = '#3f1d28';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = hpRatio > 0.55 ? '#22c55e' : hpRatio > 0.25 ? '#facc15' : '#ef4444';
    ctx.fillRect(barX, barY, Math.max(0, barW * hpRatio), barH);
    if (hpRatio > 0.05) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(barX, barY, Math.max(0, barW * hpRatio), 1.5);
    }

    // Minecraft-style blue oxygen bubbles above AI Bot when diving underwater or recovering breath
    const maxBotOx = Math.max(1, bot.maxOxygen ?? 10);
    const botOx = Math.max(0, Math.min(maxBotOx, bot.oxygen ?? maxBotOx));
    if (bot.headInWater || botOx < maxBotOx - 0.1) {
      const pips = 5;
      const filled = Math.ceil((botOx / maxBotOx) * pips);
      const totalOxW = pips * 7 - 1;
      const oxY = ty - 9;
      for (let pi = 0; pi < pips; pi++) {
        const px = sx - totalOxW / 2 + pi * 7;
        ctx.fillStyle = pi < filled ? '#1b4f78' : 'rgba(20, 26, 36, 0.55)';
        ctx.fillRect(px, oxY, 6, 6);
        if (pi < filled) {
          ctx.fillStyle = '#6bd8ff';
          ctx.fillRect(px + 1, oxY + 1, 4, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px + 1, oxY + 1, 2, 2);
        }
      }
    }
    ctx.restore();
  }

  private drawWeatherAndSeasonFx(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    season: Season,
    weather: RegionalWeatherKind,
    daylight: number,
    elapsed: number,
    lightningFlash: number,
    shelterFactor = 0
  ) {
    const outdoor = Math.max(0, 1 - shelterFactor);

    // Regional & global outdoor weather veils (all fade smoothly indoors)
    if (outdoor > 0.04) {
      if (weather === 'rain' || weather === 'thunder' || weather === 'monsoon') {
        ctx.save();
        ctx.fillStyle =
          weather === 'thunder'
            ? `rgba(22, 36, 56, ${(0.22 * outdoor).toFixed(3)})`
            : weather === 'monsoon'
              ? `rgba(24, 52, 74, ${(0.26 * outdoor).toFixed(3)})`
              : `rgba(38, 62, 88, ${(0.14 * outdoor).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);

        const mistY = h * 0.62;
        const grad = ctx.createLinearGradient(0, mistY, 0, h);
        grad.addColorStop(0, 'rgba(185, 212, 238, 0)');
        grad.addColorStop(1, `rgba(185, 212, 238, ${((weather === 'monsoon' ? 0.18 : 0.12) * outdoor).toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, mistY, w, h - mistY);
        ctx.restore();
      } else if (weather === 'sandstorm') {
        ctx.save();
        const dust = ctx.createLinearGradient(0, 0, 0, h);
        dust.addColorStop(0, `rgba(214, 162, 84, ${(0.20 * outdoor).toFixed(3)})`);
        dust.addColorStop(1, `rgba(188, 126, 48, ${(0.32 * outdoor).toFixed(3)})`);
        ctx.fillStyle = dust;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      } else if (weather === 'blizzard') {
        ctx.save();
        ctx.fillStyle = `rgba(210, 234, 255, ${(0.28 * outdoor).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
        const frost = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
        frost.addColorStop(0, 'rgba(224, 244, 255, 0)');
        frost.addColorStop(1, `rgba(196, 232, 255, ${(0.34 * outdoor).toFixed(3)})`);
        ctx.fillStyle = frost;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      } else if (weather === 'swamp_mist') {
        ctx.save();
        const mist = ctx.createLinearGradient(0, h * 0.45, 0, h);
        mist.addColorStop(0, 'rgba(138, 192, 174, 0)');
        mist.addColorStop(1, `rgba(148, 204, 184, ${(0.26 * outdoor).toFixed(3)})`);
        ctx.fillStyle = mist;
        ctx.fillRect(0, h * 0.45, w, h * 0.55);
        ctx.restore();
      } else if (weather === 'heatwave') {
        ctx.save();
        const heat = ctx.createLinearGradient(0, 0, 0, h * 0.72);
        heat.addColorStop(0, `rgba(255, 196, 74, ${(0.24 * outdoor).toFixed(3)})`);
        heat.addColorStop(1, 'rgba(255, 140, 42, 0)');
        ctx.fillStyle = heat;
        ctx.fillRect(0, 0, w, h * 0.72);
        ctx.fillStyle = `rgba(255, 224, 130, ${(0.38 * outdoor).toFixed(3)})`;
        for (let hi = 0; hi < 14; hi++) {
          const hx = ((hi * 179 + Math.sin(elapsed * 2.1 + hi) * 30) % w + w) % w;
          const hy = h - ((elapsed * (32 + (hi % 3) * 10) + hi * 53) % (h * 0.75));
          ctx.fillRect(hx, hy, 22 + (hi % 3) * 8, 2);
        }
        ctx.restore();
      } else if (weather === 'petal_storm') {
        ctx.save();
        const blush = ctx.createLinearGradient(0, 0, 0, h);
        blush.addColorStop(0, `rgba(251, 207, 232, ${(0.18 * outdoor).toFixed(3)})`);
        blush.addColorStop(1, `rgba(244, 114, 182, ${(0.10 * outdoor).toFixed(3)})`);
        ctx.fillStyle = blush;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      } else if (weather === 'golden_mist') {
        ctx.save();
        const gold = ctx.createLinearGradient(0, h * 0.25, 0, h);
        gold.addColorStop(0, `rgba(253, 224, 71, ${(0.12 * outdoor).toFixed(3)})`);
        gold.addColorStop(1, `rgba(251, 191, 36, ${(0.24 * outdoor).toFixed(3)})`);
        ctx.fillStyle = gold;
        ctx.fillRect(0, h * 0.25, w, h * 0.75);
        ctx.restore();
      } else if (weather === 'diamond_frost') {
        ctx.save();
        const frost = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.74);
        frost.addColorStop(0, 'rgba(224, 242, 254, 0)');
        frost.addColorStop(1, `rgba(125, 211, 252, ${(0.28 * outdoor).toFixed(3)})`);
        ctx.fillStyle = frost;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      } else if (weather === 'meteor_shower') {
        ctx.save();
        const cosmic = ctx.createLinearGradient(0, 0, 0, h * 0.7);
        cosmic.addColorStop(0, `rgba(49, 46, 129, ${(0.22 * outdoor).toFixed(3)})`);
        cosmic.addColorStop(1, 'rgba(30, 27, 75, 0)');
        ctx.fillStyle = cosmic;
        ctx.fillRect(0, 0, w, h * 0.7);
        ctx.restore();
      }
    }

    // Lightning flash for storms & monsoon squalls
    if ((weather === 'rain' || weather === 'thunder' || weather === 'monsoon') && lightningFlash > 0) {
      const flashMult = Math.max(0.22, 1 - shelterFactor * 0.72);
      ctx.fillStyle = `rgba(240, 248, 255, ${(lightningFlash * 0.45 * flashMult).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Seasonal floating ambience (fades smoothly indoors)
    if (shelterFactor > 0.85) return;
    ctx.save();
    ctx.globalAlpha = outdoor;
    if ((season === 'spring' && weather === 'clear') || weather === 'blossom_breeze') {
      const count = weather === 'blossom_breeze' ? 30 : 20;
      ctx.fillStyle = weather === 'blossom_breeze' ? 'rgba(255, 174, 206, 0.9)' : 'rgba(255, 182, 208, 0.84)';
      for (let i = 0; i < count; i++) {
        const px = ((i * 211 + elapsed * (38 + (i % 3) * 10) + Math.sin(elapsed * 2 + i) * 24) % (w + 40)) - 20;
        const py = ((i * 131 + elapsed * (28 + (i % 3) * 6)) % (h + 30)) - 15;
        ctx.fillRect(px, py, 5, 3);
      }
      if (daylight >= 0.32) {
        ctx.font = 'bold 13px sans-serif';
        for (let bi = 0; bi < 4; bi++) {
          const bx = ((bi * 290 + elapsed * (54 + bi * 9)) % (w + 80)) - 40;
          const by = h * (0.14 + (bi % 3) * 0.08) + Math.sin(elapsed * 3.2 + bi * 2) * 10;
          const flap = Math.sin(elapsed * 12 + bi * 1.9) * 4;
          ctx.strokeStyle = bi % 2 === 0 ? '#3b82f6' : '#f472b6';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(bx - 7, by - flap);
          ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
          ctx.quadraticCurveTo(bx + 3, by - 4, bx + 7, by - flap);
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.fillText(bi % 2 === 0 ? '♪' : '♫', bx + 8, by - 8 - ((elapsed * 14 + bi * 7) % 10));
        }
      }
    } else if (season === 'autumn' && (weather === 'clear' || weather === 'golden_mist')) {
      // Warm pleasant autumn breeze with poetic drifting gold/orange/crimson leaves!
      const leafPalette = ['rgba(234, 88, 12, 0.90)', 'rgba(245, 158, 11, 0.88)', 'rgba(190, 24, 93, 0.78)', 'rgba(220, 38, 38, 0.84)', 'rgba(250, 204, 21, 0.86)'];
      for (let i = 0; i < 34; i++) {
        const ax = ((i * 211 + elapsed * (32 + (i % 4) * 9) + Math.sin(elapsed * 1.6 + i * 0.9) * 32) % (w + 60)) - 30;
        const ay = ((i * 107 + elapsed * (28 + (i % 3) * 8) + Math.cos(elapsed * 2.1 + i) * 10) % (h + 40)) - 20;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(Math.sin(elapsed * 2.2 + i) * 0.9 + elapsed * 0.6);
        ctx.fillStyle = leafPalette[i % leafPalette.length];
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.2 + (i % 2) * 1.6, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (season === 'summer') {
      if (daylight >= 0.45 && weather === 'clear') {
        const heatGrad = ctx.createLinearGradient(0, 0, 0, h * 0.65);
        heatGrad.addColorStop(0, 'rgba(255, 208, 72, 0.22)');
        heatGrad.addColorStop(1, 'rgba(255, 145, 32, 0)');
        ctx.fillStyle = heatGrad;
        ctx.fillRect(0, 0, w, h * 0.65);

        ctx.fillStyle = 'rgba(255, 224, 128, 0.45)';
        for (let hi = 0; hi < 14; hi++) {
          const hx = ((hi * 173 + Math.sin(elapsed * 1.6 + hi) * 28) % w + w) % w;
          const hy = h - ((elapsed * (26 + (hi % 3) * 8) + hi * 53) % (h * 0.72));
          ctx.fillRect(hx, hy, 18 + (hi % 3) * 8, 2);
        }
      } else if (daylight < 0.46 && weather !== 'thunder' && weather !== 'monsoon') {
        // Stationary warm amber air firefly glints pulsing softly in evening air
        const glow = this.getFireflyGlow();
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 24; i++) {
          const fx = ((i * 173 + 37) % Math.max(1, w) + w) % Math.max(1, w);
          const fy = h * 0.34 + ((i * 59 + 19) % Math.max(1, Math.floor(h * 0.48)));
          const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(elapsed * 2.6 + i * 2.3));
          if (pulse < 0.36) continue;
          ctx.globalAlpha = pulse * outdoor * 0.85;
          ctx.drawImage(glow, fx - 12, fy - 12, 24, 24);
          ctx.fillStyle = '#fff9b0';
          ctx.fillRect(fx - 1.5, fy - 1.5, 3, 3);
        }
        ctx.restore();
      }
    }
    ctx.restore();
    void getWeatherWindVector;
  }

  private drawMob(
    ctx: CanvasRenderingContext2D,
    m: MobEntity,
    sx: number,
    sy: number,
    ts: number,
    light: number,
    elapsed: number,
    isNearbyVillager: boolean,
    isNearbyTame = false,
    isRidden = false,
    season?: Season,
    biome?: BiomeType
  ) {
    ctx.save();
    const isMobSwimming = Boolean(m.inWater && m.deadTimer <= 0 && !m.sleeping);
    const isPetHappy = Boolean(!m.sleeping && m.deadTimer <= 0 && (m.petHappyTimer ?? 0) > 0);
    const isAnimalSleeping = Boolean(m.sleeping && m.deadTimer <= 0 && LAND_ANIMAL_KINDS.has(m.kind));
    const isVillagerShiver = Boolean(m.isShivering && !m.sleeping && m.deadTimer <= 0 && m.kind === 'villager');
    const shiverOffsetX = isVillagerShiver ? Math.sin(elapsed * 42 + m.id) * 1.6 : 0;
    const swimPhase = m.swimCycle ?? elapsed * 5;
    const swimBob = isMobSwimming ? Math.sin(swimPhase * 1.1) * 3.5 : 0;
    const petHop = isPetHappy ? -Math.abs(Math.sin(elapsed * 14 + m.id)) * 3.2 : 0;
    const sleepCurledY = isAnimalSleeping ? 2 : 0;
    ctx.translate(Math.round(sx + shiverOffsetX), Math.round(sy + swimBob + petHop + sleepCurledY));

    // KO topple animation
    if (m.deadTimer > 0) {
      const t = Math.min(1, 1 - m.deadTimer / 0.42);
      ctx.rotate(t * 1.45 * m.facing);
      ctx.globalAlpha = Math.max(0.15, 1 - t * 0.85);
    } else if (isMobSwimming) {
      const movingInWater = Math.abs(m.vx) > 0.12;
      const tilt = movingInWater
        ? (m.kind === 'cow' || m.kind === 'pig' || m.kind === 'sheep' || m.kind === 'spider' ? 0.24 : 0.34)
        : 0.08;
      ctx.rotate((tilt + Math.sin(swimPhase * 1.8) * 0.06) * m.facing);
    } else if (isPetHappy) {
      ctx.rotate(Math.sin(elapsed * 18 + m.id) * 0.065);
    }

    const babyScale = getBabyAnimalRenderScale(m);
    ctx.scale(m.squashX * m.facing * babyScale, m.squashY * babyScale);
    const flash = m.hitFlash > 0 || (m.kind === 'creeper' && m.telegraphTimer > 0 && Math.floor(elapsed * 18) % 2 === 0);

    // Cozy ground shadow + mossy/grass shelter nest beneath sleeping or rain-huddled animals
    if (m.onGround && m.deadTimer <= 0 && !isMobSwimming) {
      if (m.rainActivity === 'shelter' || isAnimalSleeping) {
        ctx.fillStyle = m.rainActivity === 'shelter' ? 'rgba(62, 118, 42, 0.58)' : 'rgba(92, 128, 72, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, -1, m.w * ts * 0.56, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(-m.w * ts * 0.42, -2, m.w * ts * 0.84, 4);
    }

    // Rich organic animation drivers shared across all mobs
    const speedRatio = m.sleeping ? 0 : Math.min(1, Math.abs(m.vx) / 2.2);
    const gaitPhase = isMobSwimming ? swimPhase * 2.2 : m.walkCycle * 8.5;
    const stride = isMobSwimming
      ? Math.sin(gaitPhase) * (speedRatio > 0.08 ? 0.58 : 0.25)
      : Math.sin(gaitPhase) * speedRatio * 0.56;
    const stepBounce = isMobSwimming ? 0 : Math.abs(Math.sin(gaitPhase)) * speedRatio * 2.6;
    const mobBreathe = m.deadTimer <= 0
      ? Math.sin(elapsed * (m.sleeping ? 1.5 : 2.6) + m.id * 1.7) * (m.sleeping ? 0.45 : 0.65 + (1 - speedRatio) * 0.45)
      : 0;
    const headBob = m.sleeping
      ? Math.sin(elapsed * 1.4 + m.id) * 0.02
      : Math.sin(elapsed * 2.1 + m.id * 2.3) * 0.035 + speedRatio * Math.sin(gaitPhase * 2) * 0.045;
    const isBlinking = (m.sleeping && m.deadTimer <= 0) || (!m.sleeping && m.deadTimer <= 0 && ((elapsed + m.id * 1.37) % 4.35) > 4.18);
    const earTwitch = !m.sleeping && ((elapsed * 1.65 + m.id * 0.93) % 5.1) > 4.84 ? 0.24 : 0;

    // Tiny zero-alloc helper for hip/shoulder/tail/ear pivoted shapes
    const pivotRect = (
      px: number,
      py: number,
      rot: number,
      rx: number,
      ry: number,
      w: number,
      h: number,
      color: string
    ) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.fillRect(rx, ry, w, h);
      ctx.restore();
    };

    if (m.kind === 'villager') {
      const profColors: Record<string, { robe: string; sash: string; hat?: string }> = {
        farmer: { robe: '#8c6642', sash: '#5c4128', hat: '#ebd06a' },
        blacksmith: { robe: '#75583d', sash: '#2d3036' },
        librarian: { robe: '#f5f1e6', sash: '#ad352d', hat: '#b8322a' },
        butcher: { robe: '#7d5b3b', sash: '#f2eee6' },
        cleric: { robe: '#6d3b8c', sash: '#3e2154' },
        cartographer: { robe: '#856544', sash: '#32788a' },
        fletcher: { robe: '#73573b', sash: '#4a7a38' },
        mason: { robe: '#825d42', sash: '#6e7378' },
        shepherd: { robe: '#785a3d', sash: '#d9d4c7' },
        miner: { robe: '#3d5066', sash: '#252e3a', hat: '#eab308' },
      };
      const pc = profColors[m.profession ?? 'farmer'] ?? profColors.farmer;
      const pajamaSets = [
        { top: '#6fa8e8', stripe: '#dcecff', bottom: '#4d7ec0', cap: '#6fa8e8', pom: '#ffffff' },
        { top: '#a78bfa', stripe: '#efe8ff', bottom: '#7c5cd6', cap: '#a78bfa', pom: '#fff5c8' },
        { top: '#66c9a5', stripe: '#e2fff5', bottom: '#3f9c7c', cap: '#66c9a5', pom: '#ffffff' },
      ];
      const pj = m.sleeping ? pajamaSets[m.id % pajamaSets.length] : null;
      const winterSets = [
        { coat: '#9b2c2c', trim: '#f8fafc', scarf: '#fbbf24', beanie: '#7f1d1d', pom: '#fef3c7', boot: '#3b2416' },
        { coat: '#1e4d3b', trim: '#f1f5f9', scarf: '#ef4444', beanie: '#14532d', pom: '#f8fafc', boot: '#3d2817' },
        { coat: '#1e3a5f', trim: '#e2e8f0', scarf: '#f97316', beanie: '#172554', pom: '#fde68a', boot: '#2e1f14' },
        { coat: '#6b3fa0', trim: '#faf5ff', scarf: '#f472b6', beanie: '#4c1d95', pom: '#fce7f3', boot: '#332018' },
      ];
      const wc = !m.sleeping && shouldVillagerWearWarmCoat(season ?? 'spring', biome ?? 'plains')
        ? winterSets[Math.abs(m.id) % winterSets.length]
        : null;
      const vSitDrop = !m.sleeping && m.sitting ? 9 : 0;

      if (m.sleeping) {
        ctx.translate(-8, -14);
        ctx.rotate(-Math.PI / 2);
        ctx.translate(0, 34);
      } else {
        ctx.translate(0, -stepBounce * 0.75 + mobBreathe * 0.45 + vSitDrop);
      }
      if (!m.sleeping && !m.sitting) {
        ctx.rotate(stride * 0.08 + speedRatio * 0.04);
      }
      if (!m.sleeping) {
        if (m.sitting) {
          // Relaxed seated villager legs tucked forward
          this.drawChibiBox(ctx, -2, -10, 12, 6, 2.2, flash ? '#fff' : wc ? wc.boot : '#4f3928');
          this.drawChibiBox(ctx, 2, -10, 11, 6, 2.2, flash ? '#fff' : wc ? wc.boot : '#654832');
        } else {
          pivotRect(-3, -12, -stride * 0.7, -3.5, 0, 7, 12, flash ? '#fff' : wc ? wc.boot : '#523b29');
          pivotRect(3, -12, stride * 0.7, -3.5, 0, 7, 12, flash ? '#fff' : wc ? wc.boot : '#694b34');
        }
      }
      // Cute rounded villager robe, winter fur-trimmed parka coat, OR striped nighttime pajamas!
      ctx.save();
      ctx.translate(0, -45);
      this.drawChibiBox(ctx, -10, 0, 20, 31, 3.5, flash ? '#fff' : pj ? pj.top : wc ? wc.coat : pc.robe);
      if (pj && !flash) {
        ctx.fillStyle = pj.stripe;
        ctx.fillRect(-6, 3, 2, 20);
        ctx.fillRect(0, 3, 2, 20);
        ctx.fillRect(6, 3, 2, 20);
      } else if (wc && !flash) {
        // Quilted winter coat buttons, cozy fur collar, and bright knitted scarf
        ctx.fillStyle = wc.trim;
        ctx.beginPath();
        ctx.roundRect(-10.8, -0.5, 21.6, 5.5, 2.2);
        ctx.fill();
        ctx.fillRect(-1.5, 6, 3, 18);
        ctx.fillStyle = wc.scarf;
        ctx.beginPath();
        ctx.roundRect(-10.5, 1.5, 21, 5.2, 2);
        ctx.fill();
        ctx.fillRect(4, 5.5, 4.5, 10);
      }
      ctx.save();
      ctx.translate(0, 27);
      ctx.rotate(m.sitting || m.sleeping ? 0 : -stride * 0.14);
      this.drawChibiBox(ctx, -10.5, 0, 21, 15, 3, flash ? '#fff' : pj ? pj.bottom : wc ? wc.coat : pc.sash);
      if (wc && !flash) {
        ctx.fillStyle = wc.trim;
        ctx.beginPath();
        ctx.roundRect(-10.8, 10.5, 21.6, 4.5, 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
      const jobAnim = m.attackAnim ?? 0;
      if (!m.sleeping && m.rainActivity === 'tea') {
        // Seated / indoors enjoying a steaming hot cup of tea!
        const sipLift = Math.sin(elapsed * 2.2 + m.id) * 0.12;
        ctx.save();
        ctx.translate(3, -33 + mobBreathe * 0.25);
        ctx.rotate(-0.35 + sipLift);
        this.drawChibiBox(ctx, -3, -3.5, 16, 7.5, 2.5, flash ? '#fff' : '#946e4c');
        // Porcelain teacup + warm golden tea + rising steam wisps
        ctx.fillStyle = '#faf6ee';
        ctx.strokeStyle = '#6e5c4d';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(11, -5, 8, 7, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#8ac952';
        ctx.fillRect(12.5, -4, 5, 2);
        const steam = (elapsed * 12 + m.id * 5) % 10;
        ctx.fillStyle = `rgba(255, 250, 240, ${Math.max(0.18, 0.72 - steam * 0.06)})`;
        ctx.fillRect(14, -8 - steam, 2, 3);
        ctx.fillRect(16, -10 - ((steam + 4) % 10), 2, 2);
        ctx.restore();
      } else if (!m.sleeping && m.rainActivity === 'tet_festival') {
        // Festive Tết night lantern / celebratory cheer arm sway!
        const cheerSwing = Math.sin(elapsed * 5.2 + m.id * 1.4) * 0.36;
        ctx.save();
        ctx.translate(4, -34 + mobBreathe * 0.25);
        ctx.rotate(-0.65 + cheerSwing);
        this.drawChibiBox(ctx, -3, -3.5, 16, 7.5, 2.5, flash ? '#fff' : '#946e4c');
        // Red & gold traditional Tết lantern held warmly
        ctx.fillStyle = '#d97706';
        ctx.fillRect(12, -2, 1.5, 5);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.roundRect(8.5, 2, 9, 10, 3);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(10.5, 2.5, 5, 1.5);
        ctx.fillRect(10.5, 10, 5, 1.5);
        ctx.fillRect(12, 12, 2, 3);
        ctx.restore();
      } else if (!m.sleeping && m.rainActivity === 'fly_kite') {
        // Joyful Summer baby villager raising one arm & flying a colorful kite!
        const tug = Math.sin(elapsed * 4.5 + m.id) * 0.14;
        ctx.save();
        ctx.translate(4, -33 + mobBreathe * 0.25);
        ctx.rotate(-0.85 + tug);
        this.drawChibiBox(ctx, -3, -3.5, 16, 7, 2.4, flash ? '#fff' : '#946e4c');
        ctx.restore();
        const kitePalettes = [
          ['#ef4444', '#fde047', '#38bdf8', '#4ade80'],
          ['#f472b6', '#c084fc', '#facc15', '#22d3ee'],
          ['#fb923c', '#facc15', '#a3e635', '#f43f5e'],
        ];
        this.drawFlyingKite(
          ctx,
          12,
          -44,
          1,
          elapsed,
          m.id * 3,
          kitePalettes[Math.abs(m.id) % kitePalettes.length]
        );
      } else if (jobAnim > 0 && !m.sleeping) {
        const phase = Math.sin((jobAnim / 0.45) * Math.PI);
        ctx.save();
        ctx.translate(4, -34 + mobBreathe * 0.3);
        ctx.rotate(-0.95 + phase * 1.7);
        this.drawChibiBox(ctx, -3, -3, 18, 7, 2.5, flash ? '#fff' : '#8f6946');
        if (m.jobTool === 'pickaxe') {
          ctx.fillStyle = '#754e27';
          ctx.fillRect(11, -18, 4, 24);
          ctx.fillStyle = '#cfd6db';
          ctx.fillRect(4, -20, 18, 5);
          ctx.fillStyle = '#eff5f7';
          ctx.fillRect(6, -20, 12, 2);
        } else if (m.jobTool === 'hammer') {
          ctx.fillStyle = '#754e27';
          ctx.fillRect(11, -16, 4, 22);
          ctx.fillStyle = '#8b939c';
          ctx.fillRect(6, -20, 14, 7);
        } else if (m.jobTool === 'hoe') {
          ctx.fillStyle = '#754e27';
          ctx.fillRect(11, -18, 4, 24);
          ctx.fillStyle = '#d9b543';
          ctx.fillRect(11, -20, 12, 5);
        } else if (m.jobTool === 'book') {
          ctx.fillStyle = '#8f2920';
          ctx.fillRect(10, -10, 10, 13);
          ctx.fillStyle = '#f5efd6';
          ctx.fillRect(12, -8, 6, 9);
        }
        ctx.restore();
      } else if (m.isBaby && !m.sleeping && (m.playRole === 'wave' || m.playRole === 'giggle' || m.playRole === 'chaser' || m.playRole === 'runner')) {
        // Playful excited waving & reaching arms for baby villagers playing tag or giggling together!
        const waveRot =
          m.playRole === 'wave'
            ? -1.25 + Math.sin(elapsed * 14 + m.id) * 0.52
            : m.playRole === 'chaser'
              ? -0.75 + Math.sin(elapsed * 12 + m.id) * 0.28
              : m.playRole === 'runner'
                ? -1.05 + Math.cos(elapsed * 13 + m.id) * 0.35
                : -0.45 + Math.sin(elapsed * 9 + m.id) * 0.2;
        ctx.save();
        ctx.translate(4, -33 + mobBreathe * 0.25);
        ctx.rotate(waveRot);
        this.drawChibiBox(ctx, -3, -3.5, 16, 7.5, 2.5, flash ? '#fff' : '#946e4c');
        ctx.restore();
      } else if (isVillagerShiver) {
        // Arms folded tightly across chest hugging self in the cold
        ctx.save();
        ctx.translate(1, -33 + mobBreathe * 0.25);
        ctx.rotate(-0.18 + Math.sin(elapsed * 32 + m.id) * 0.08);
        this.drawChibiBox(ctx, -12, -3.5, 22, 8, 3, flash ? '#fff' : pc.robe);
        ctx.fillStyle = '#93c5fd';
        ctx.fillRect(6, -1, 4, 2);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(0, -33 + mobBreathe * 0.25);
        ctx.rotate(m.sleeping || m.sitting ? 0 : Math.sin(gaitPhase) * speedRatio * 0.08);
        this.drawChibiBox(ctx, -11.5, -4, 23, 8.5, 3, flash ? '#fff' : pj ? pj.top : '#946e4c');
        ctx.restore();
      }
      // Cute rounded chibi villager head with sparkling emerald eyes, blush & cute nose
      ctx.save();
      ctx.translate(0, -45);
      ctx.rotate(m.sleeping ? 0 : headBob);
      this.drawChibiBox(ctx, -11, -22, 22, 22, 5, flash ? '#fff' : isVillagerShiver ? '#e0b7a6' : '#e8bb94', '#261c15', 1.4);
      if (!flash) {
        ctx.fillStyle = '#5c3c26';
        ctx.beginPath();
        ctx.roundRect(-7, -14.5, 15, 2.5, 1.2);
        ctx.fill();
        this.drawCuteEye(ctx, 2, -11, 5, 5, '#1e8a47', m.sleeping || isBlinking);
        this.drawBlush(
          ctx,
          -2,
          -5.5,
          4.5,
          2.5,
          isVillagerShiver ? 'rgba(244, 114, 142, 0.78)' : undefined
        );
        this.drawChibiBox(ctx, 7.5, -8, 5.5, 7, 2.2, isVillagerShiver ? '#e88b9b' : '#d49d74', '#261c15', 1.1);
        if (isVillagerShiver) {
          // Chattering tiny mouth + cold frost breath puff
          const chatter = Math.sin(elapsed * 38 + m.id) > 0 ? 1 : 0;
          ctx.fillStyle = '#3b2420';
          ctx.fillRect(3, -3.2, 4, 1.6 + chatter * 0.8);
          const puffCycle = (elapsed * 1.1 + m.id * 0.7) % 1.4;
          if (puffCycle < 1.0) {
            ctx.fillStyle = `rgba(224, 242, 254, ${(0.72 * (1 - puffCycle)).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(13 + puffCycle * 10, -4 - puffCycle * 6, 3.2 + puffCycle * 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      if (pj && !flash) {
        // Cute sleeping nightcap + pom-pom when sleeping in pajamas
        this.drawChibiBox(ctx, -12, -25, 24, 5, 2, pj.cap);
        this.drawChibiBox(ctx, -9, -31, 16, 7, 2.5, pj.cap);
        ctx.fillStyle = pj.pom;
        ctx.beginPath();
        ctx.arc(-11, -30, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (wc && !flash) {
        // Warm knitted winter beanie with fluffy fur cuff & pom-pom
        this.drawChibiBox(ctx, -12.5, -24.5, 25, 5.5, 2.2, wc.trim);
        this.drawChibiBox(ctx, -10.5, -31.5, 21, 8, 3.5, wc.beanie);
        ctx.fillStyle = wc.pom;
        ctx.beginPath();
        ctx.arc(0, -34, 4.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (pc.hat && !flash) {
        this.drawChibiBox(ctx, -14, -24, 28, 4.5, 2, pc.hat);
        this.drawChibiBox(ctx, -10, -29, 20, 6.5, 2.5, pc.hat);
        if (m.profession === 'miner') {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(6, -28, 5, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(8, -27, 2, 2);
        }
      }
      ctx.restore();
      ctx.restore();

      // Sleeping Zzz animation above bed
      if (m.deadTimer <= 0 && m.sleeping) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = 'bold 12px "Chakra Petch", sans-serif';
        const drift = (elapsed * 14 + m.id * 9) % 24;
        ctx.fillStyle = `rgba(210, 232, 255, ${Math.max(0.25, 1 - drift / 24)})`;
        ctx.fillText('Zzz', sx + Math.sin(elapsed * 2 + m.id) * 5, sy - 38 - drift);
        ctx.restore();
      }

      // Damaged villager HP bar
      if (m.deadTimer <= 0 && m.hp < m.maxHp) {
        const bw = 32;
        const bh = 5;
        const by = m.sleeping ? sy - 46 : sy - m.h * ts - 12;
        ctx.fillStyle = '#1c1814';
        ctx.fillRect(sx - bw / 2 - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = '#d9382e';
        ctx.fillRect(sx - bw / 2, by, Math.round(bw * Math.max(0, m.hp / m.maxHp)), bh);
      }

      // Villager speech bubble (chatting with player or fellow villagers!)
      const hasBubble = Boolean(m.deadTimer <= 0 && !m.sleeping && m.chatBubble && (m.chatTimer ?? 0) > 0);
      if (hasBubble && m.chatBubble) {
        ctx.save();
        ctx.font = '600 11px "Be Vietnam Pro", sans-serif';
        const text = m.chatBubble;
        const padX = 8;
        const bw = Math.min(200, Math.ceil(ctx.measureText(text).width) + padX * 2);
        const bh = 22;
        const fade = Math.min(1, (m.chatTimer ?? 1) / 0.38);
        const bx = Math.round(sx - bw / 2);
        const by = Math.round(isNearbyVillager ? sy - 134 : sy - 108);
        ctx.globalAlpha = fade;
        ctx.fillStyle = 'rgba(252, 248, 232, 0.96)';
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 5);
        ctx.fill();
        ctx.strokeStyle = '#5c4932';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = 'rgba(252, 248, 232, 0.96)';
        ctx.beginPath();
        ctx.moveTo(sx - 4, by + bh - 1);
        ctx.lineTo(sx + 4, by + bh - 1);
        ctx.lineTo(sx, by + bh + 5);
        ctx.closePath();
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#241b12';
        ctx.fillText(text, sx, by + 14.5, bw - 8);
        ctx.restore();
      }

      // Name & trade prompt above villager
      if (m.deadTimer <= 0 && (isNearbyVillager || light > 0.35)) {
        ctx.save();
        ctx.textAlign = 'center';
        const label = m.villagerName ?? (m.isBaby ? 'Bé dân làng' : 'Dân làng');
        ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
        if (isNearbyVillager && !m.isBaby) {
          const prof = m.profession ? VILLAGER_PROFESSION_LABELS[m.profession] : '';
          ctx.fillStyle = 'rgba(28, 23, 18, 0.9)';
          const py = m.sleeping ? sy - 76 : sy - 108;
          ctx.fillRect(sx - 64, py, 128, 24);
          ctx.strokeStyle = '#d4af37';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx - 64, py, 128, 24);
          ctx.fillStyle = '#ffe680';
          ctx.fillText(m.sleeping ? `[F] Đánh thức` : `[F] ${prof}`, sx, py + 16);
        } else if (!m.sleeping && !hasBubble) {
          ctx.fillStyle = m.isBaby ? 'rgba(255, 224, 240, 0.95)' : 'rgba(255, 250, 230, 0.85)';
          ctx.fillText(label, sx, m.isBaby ? sy - 58 : sy - 82);
        }
        ctx.restore();
      }
      return;
    }

    if (m.kind === 'iron_golem') {
      const gAtk = m.attackAnim ?? 0;
      const slamP = gAtk > 0 ? 1 - gAtk / 0.52 : 0;
      const isGolemSit = Boolean(m.sitting && gAtk <= 0);
      const sitDrop = isGolemSit ? 12 : 0;
      if (isGolemSit) {
        // Legs tucked comfortably forward on the ground while chilling!
        this.drawChibiBox(ctx, -2, -11, 22, 11, 4.5, flash ? '#fff' : '#b0b8bf');
        this.drawChibiBox(ctx, 2, -9, 22, 9, 4, flash ? '#fff' : '#cdd4db');
      } else {
        pivotRect(-6, -26, -stride * 0.65, -5, 0, 10, 26, flash ? '#fff' : '#b0b8bf');
        pivotRect(6, -26, stride * 0.65, -5, 0, 10, 26, flash ? '#fff' : '#cdd4db');
      }
      if (!isGolemSit) {
        pivotRect(-11, -56 + mobBreathe * 0.5, stride * 0.85, -4.5, 0, 9, 40, flash ? '#fff' : '#b9c0c7');
      }
      ctx.save();
      ctx.translate(0, -stepBounce * 0.65 + mobBreathe * 0.6 + sitDrop);
      ctx.rotate(isGolemSit ? -0.05 : stride * 0.06 + (gAtk > 0 ? Math.sin(slamP * Math.PI) * 0.14 : 0));
      this.drawChibiBox(ctx, -17, -62, 34, 38, 6, flash ? '#fff' : '#e0e5eb', '#2a2e33', 1.5);
      if (!flash) {
        ctx.fillStyle = '#5ba339';
        ctx.beginPath();
        ctx.roundRect(-13, -58, 6, 15, 2);
        ctx.roundRect(7, -41, 6, 13, 2);
        ctx.fill();
      }
      // Cute friendly gentle-giant chibi head with little sprout!
      ctx.save();
      ctx.translate(0, -62);
      ctx.rotate(isGolemSit ? headBob * 0.4 + 0.06 : headBob * 0.7);
      this.drawChibiBox(ctx, -11, -21, 22, 22, 5, flash ? '#fff' : '#e9edf2', '#2a2e33', 1.5);
      if (!flash) {
        ctx.fillStyle = '#5ba339';
        ctx.fillRect(-3, -25, 2, 4);
        ctx.fillStyle = '#ffd94d';
        ctx.fillRect(-4, -27, 4, 3);
        this.drawChibiBox(ctx, 8, -8, 5, 8, 2, '#aeb5bd', '#2a2e33', 1);
        this.drawCuteEye(ctx, 2, -13, 4.5, 4.5, '#d14334', isBlinking || (isGolemSit && Math.sin(elapsed * 1.4 + m.id) > 0.45));
        this.drawBlush(ctx, -1, -7, 4.5, 2.4);
      }
      ctx.restore();
      if (gAtk > 0) {
        const armAngle = -2.35 + Math.sin(slamP * Math.PI) * 2.75;
        ctx.save();
        ctx.translate(10, -56);
        ctx.rotate(armAngle);
        this.drawChibiBox(ctx, -4.5, 0, 10, 42, 3.5, flash ? '#fff' : '#d2d8de');
        if (!flash) {
          ctx.fillStyle = '#eb3636';
          ctx.fillRect(1, 38, 5, 4);
        }
        ctx.restore();
        ctx.strokeStyle = `rgba(240, 248, 255, ${(1 - slamP) * 0.9})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(16, -42, 36, -1.5, 0.55);
        ctx.stroke();
      } else if (isGolemSit) {
        // Gentle resting arms holding a tiny poppy flower peacefully on its lap
        pivotRect(-11, -55, -0.35, -4, 0, 9, 32, flash ? '#fff' : '#b9c0c7');
        ctx.save();
        ctx.translate(11, -55);
        ctx.rotate(-0.42 + Math.sin(elapsed * 1.8 + m.id) * 0.04);
        this.drawChibiBox(ctx, -4.5, 0, 9.5, 32, 3.5, flash ? '#fff' : '#d2d8de');
        if (!flash) {
          ctx.fillStyle = '#409128';
          ctx.fillRect(4, 24, 2.5, 11);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(5.5, 22, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.fillRect(4.5, 21, 2, 2);
        }
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(12, -58);
        ctx.rotate(-stride * 0.85 + Math.sin(elapsed * 2 + m.id) * 0.04);
        this.drawChibiBox(ctx, -4.5, 0, 9.5, 40, 3.5, flash ? '#fff' : '#d2d8de');
        if (!flash) {
          ctx.fillStyle = '#eb3636';
          ctx.beginPath();
          ctx.roundRect(0, 36, 5, 5, 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (isGolemSit && !flash) {
        // Soft serene relaxing heart & floating petal sparkle above sitting Iron Golem
        const hLift = (elapsed * 10 + m.id * 3) % 16;
        const ha = Math.max(0.2, 0.88 - hLift / 18);
        ctx.fillStyle = `rgba(255, 130, 165, ${ha.toFixed(2)})`;
        ctx.fillRect(-3, -94 - hLift, 2.5, 2.5);
        ctx.fillRect(0.5, -94 - hLift, 2.5, 2.5);
        ctx.fillRect(-2, -92.5 - hLift, 4, 2.5);
      }
      ctx.restore();
    } else if (m.kind === 'cow') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 11 : m.sitting ? 6 : 0;
      const graze = speedRatio < 0.08 && !m.sitting && !curl && Math.sin(elapsed * 0.9 + m.id) > 0.65 ? 0.34 : 0;
      if (!curl && sit < 10) {
        pivotRect(-11, -13 + sit, stride * 0.72, -3.5, 0, 7, 13 - sit, flash ? '#fff' : '#4a3324');
        pivotRect(10, -13 + sit, -stride * 0.72, -3.5, 0, 7, 13 - sit, flash ? '#fff' : '#4a3324');
      }
      pivotRect(-17, -27 + sit - stepBounce * 0.5, curl ? 0.45 : 0.25 + Math.sin(elapsed * 4.2 + m.id) * 0.24, -2, 0, 3, 11, flash ? '#fff' : '#5e432e');
      ctx.save();
      ctx.translate(0, -stepBounce * 0.5 + mobBreathe * 0.5);
      ctx.rotate(curl ? 0.04 : m.sitting ? -0.06 : stride * 0.04);
      this.drawChibiBox(ctx, -17, -31 + sit, 32, 19, 5, flash ? '#fff' : '#73533a');
      if (!flash) {
        ctx.fillStyle = '#f5f0e6';
        ctx.beginPath();
        ctx.roundRect(-10, -27 + sit, 11, 9, 3);
        ctx.roundRect(5, -31 + sit, 8, 7, 2.5);
        ctx.fill();
        ctx.fillStyle = '#f5aeb6';
        ctx.beginPath();
        ctx.roundRect(-8, -14 + sit, 9, 3.5, 1.5);
        ctx.fill();
      }
      if (!curl) {
        pivotRect(-12, -13 + sit + stepBounce * 0.4, -stride * 0.72, -3.5, 0, 7, 13 - sit, flash ? '#fff' : '#5e432e');
        pivotRect(8, -13 + sit + stepBounce * 0.4, stride * 0.72, -3.5, 0, 7, 13 - sit, flash ? '#fff' : '#5e432e');
      } else {
        this.drawChibiBox(ctx, -12, -6, 9, 5, 2.2, flash ? '#fff' : '#5e432e');
        this.drawChibiBox(ctx, 6, -6, 9, 5, 2.2, flash ? '#fff' : '#5e432e');
      }
      ctx.save();
      ctx.translate(12, curl ? -25 + sit : -29 + sit);
      ctx.rotate(curl ? 0.24 : headBob + graze);
      this.drawChibiBox(ctx, -3, -12, 16, 17, 4.5, flash ? '#fff' : '#73533a');
      if (!flash) {
        this.drawChibiBox(ctx, 6, -3, 8, 7.5, 3, '#f2c4ca', '#2b1d16', 1);
        this.drawCuteEye(ctx, 5, -9.5, 4, 4, '#1f1c18', curl || isBlinking);
        this.drawBlush(ctx, 2, -4, 3.5, 2);
        this.drawChibiBox(ctx, -1, -15, 3.5, 4.5, 1.5, '#f0e6d2', '#2b1d16', 0.9);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'pig') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 8 : m.sitting ? 5 : 0;
      if (!curl && sit < 8) {
        pivotRect(-9, -10 + sit, stride * 0.78, -3, 0, 6, 10 - sit, flash ? '#fff' : '#d6858a');
        pivotRect(8, -10 + sit, -stride * 0.78, -3, 0, 6, 10 - sit, flash ? '#fff' : '#d6858a');
      }
      pivotRect(-15, -20 + sit - stepBounce * 0.4, curl ? 0.1 : Math.sin(elapsed * 9 + m.id) * 0.35, -4, -2, 5, 4, flash ? '#fff' : '#f29ea3');
      ctx.save();
      ctx.translate(0, -stepBounce * 0.55 + mobBreathe * 0.45);
      ctx.rotate(curl ? 0.03 : m.sitting ? -0.06 : stride * 0.05);
      this.drawChibiBox(ctx, -15, -26 + sit, 29, 17, 6, flash ? '#fff' : '#ffadb2');
      if (!curl) {
        pivotRect(-11, -10 + sit + stepBounce * 0.45, -stride * 0.78, -3, 0, 6, 10 - sit, flash ? '#fff' : '#f29ea3');
        pivotRect(6, -10 + sit + stepBounce * 0.45, stride * 0.78, -3, 0, 6, 10 - sit, flash ? '#fff' : '#f29ea3');
      } else {
        this.drawChibiBox(ctx, -10, -5, 8, 4.5, 2, flash ? '#fff' : '#f29ea3');
        this.drawChibiBox(ctx, 5, -5, 8, 4.5, 2, flash ? '#fff' : '#f29ea3');
      }
      ctx.save();
      ctx.translate(10, curl ? -20 + sit : -23 + sit);
      ctx.rotate(curl ? 0.22 : headBob * 1.2);
      this.drawChibiBox(ctx, -2, -10, 15, 15, 5, flash ? '#fff' : '#ffadb2');
      if (!flash) {
        this.drawChibiBox(ctx, 10, -3 + Math.sin(elapsed * 7 + m.id) * (curl ? 0.2 : 0.6), 6, 7, 2.5, '#e87d84', '#2e1a1c', 1);
        this.drawCuteEye(ctx, 6, -7.5, 4, 4, '#241b1c', curl || isBlinking);
        this.drawBlush(ctx, 3, -2, 4, 2.2, 'rgba(255, 105, 138, 0.55)');
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'sheep') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 10 : m.sitting ? 6 : 0;
      const graze = speedRatio < 0.08 && !m.sitting && !curl && Math.sin(elapsed * 0.8 + m.id * 2) > 0.62 ? 0.38 : 0;
      if (!curl && sit < 10) {
        pivotRect(-9, -12 + sit, stride * 0.65, -3, 0, 6, 12 - sit, flash ? '#fff' : '#c2ad95');
        pivotRect(8, -12 + sit, -stride * 0.65, -3, 0, 6, 12 - sit, flash ? '#fff' : '#c2ad95');
      }
      ctx.save();
      ctx.translate(0, -stepBounce * 0.55 + mobBreathe * 0.5);
      ctx.rotate(curl ? 0.03 : m.sitting ? -0.05 : stride * 0.045);
      pivotRect(-17, -25 + sit, curl ? 0 : Math.sin(elapsed * 5 + m.id) * 0.25, -4, -3, 6, 7, flash ? '#fff' : (m.sheared ? '#e5d0ba' : '#f5f1e8'));
      if (m.sheared) {
        // Adorable slim freshly sheared sheep body!
        this.drawChibiBox(ctx, -14, -29 + sit, 28, 17, 6, flash ? '#fff' : '#e8d4bf', '#6e5a48', 1.3);
      } else {
        this.drawChibiBox(ctx, -17, -33 + sit, 34, 23, 8, flash ? '#fff' : '#fbf8f2', '#4d453b', 1.4);
        if (!flash) {
          ctx.fillStyle = '#ebe5d8';
          ctx.beginPath();
          ctx.roundRect(-12, -26 + sit, 10, 11, 4);
          ctx.fill();
        }
      }
      if (!curl) {
        pivotRect(-11, -12 + sit + stepBounce * 0.45, -stride * 0.65, -3, 0, 6, 12 - sit, flash ? '#fff' : '#d9c5ae');
        pivotRect(6, -12 + sit + stepBounce * 0.45, stride * 0.65, -3, 0, 6, 12 - sit, flash ? '#fff' : '#d9c5ae');
      }
      ctx.save();
      ctx.translate(12, curl ? -23 + sit : -27 + sit);
      ctx.rotate(curl ? 0.22 : headBob + graze);
      this.drawChibiBox(ctx, -2, -9, 14, 15, 5, flash ? '#fff' : '#ebd4c0');
      if (!flash) {
        ctx.fillStyle = '#fbf8f2';
        ctx.beginPath();
        ctx.roundRect(-3, -12, 12, 6, 3);
        ctx.fill();
        this.drawCuteEye(ctx, 6, -5, 4, 4, '#241e1b', curl || isBlinking);
        this.drawBlush(ctx, 3, -0.5, 4, 2.2);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'chicken') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 6 : m.sitting ? 4 : 0;
      const peck = speedRatio < 0.08 && !m.sitting && !curl && Math.sin(elapsed * 2.2 + m.id) > 0.72 ? 0.52 : 0;
      const wingFlap = curl || m.sitting ? 0.05 : !m.onGround || isMobSwimming ? Math.sin(elapsed * 28 + m.id) * 0.85 - 0.35 : Math.sin(gaitPhase) * speedRatio * 0.16;
      if (!curl && sit < 6) {
        pivotRect(-1, -8 + sit, -stride * 0.9, -1.5, 0, 3, 8 - sit, '#cf9c23');
        pivotRect(3, -8 + sit, stride * 0.9, -1.5, 0, 3, 8 - sit, '#e8b32c');
      }
      ctx.save();
      ctx.translate(0, sit - stepBounce * 0.7 + mobBreathe * 0.4);
      pivotRect(-8, -17, -0.35 + (curl ? 0 : Math.sin(elapsed * 6 + m.id) * 0.15), -4, -3, 6, 5, flash ? '#fff' : '#ede9de');
      this.drawChibiBox(ctx, -9, -20, 18, 14, 5.5, flash ? '#fff' : '#fcfaf5');
      pivotRect(-2, -16, wingFlap, -5, -1, 10, 7, flash ? '#fff' : '#ebe6dc');
      ctx.save();
      ctx.translate(6, curl ? -15 : -18);
      ctx.rotate(curl ? 0.28 : headBob * 1.4 + peck);
      this.drawChibiBox(ctx, -4, -10, 12, 12, 4.5, flash ? '#fff' : '#fcfaf5');
      if (!flash) {
        this.drawChibiBox(ctx, 6, -5, 5.5, 4, 1.5, '#f2b830', '#402c0a', 0.9);
        ctx.fillStyle = '#e03636';
        ctx.beginPath();
        ctx.roundRect(4, -1, 3.5, 4, 1.5);
        ctx.roundRect(0, -13, 4, 3.5, 1.5);
        ctx.fill();
        this.drawCuteEye(ctx, 2, -7.5, 3.2, 3.2, '#1f1c18', curl || isBlinking);
        this.drawBlush(ctx, 0, -4, 3, 1.8);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'wolf') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 10 : m.sitting ? 5 : 0;
      const collar = m.tamed ? (TAME_CONFIG.wolf?.collar ?? '#e02f2f') : null;
      const wagSpeed = curl ? 1.5 : m.tamed ? 14 : m.angry ? 10 : 4.2;
      const wagAmp = curl ? 0.08 : m.tamed ? 0.52 : 0.25;
      pivotRect(-13, curl ? -9 : -20 + sit, (curl ? 0.55 : -0.25) + Math.sin(elapsed * wagSpeed + m.id) * wagAmp, -9, -2, 10, 4.5, flash ? '#fff' : '#c9c6be');
      if (!curl) {
        pivotRect(-9, -12 + sit, stride * 0.78, -2.5, 0, 5, 12 - sit, flash ? '#fff' : '#9c998f');
        pivotRect(8, -12 + sit, -stride * 0.78, -2.5, 0, 5, 12 - sit, flash ? '#fff' : '#9c998f');
      }
      ctx.save();
      ctx.translate(0, -stepBounce * 0.6 + mobBreathe * 0.45);
      ctx.rotate(curl ? 0.02 : m.sitting ? -0.18 : stride * 0.045);
      this.drawChibiBox(ctx, -13, -25 + sit, 25, 14, 5, flash ? '#fff' : '#e3e0d8');
      this.drawChibiBox(ctx, 3, -27 + sit, 12, 16, 5, flash ? '#fff' : '#f5f3ee');
      if (collar && !flash) {
        ctx.fillStyle = collar;
        ctx.fillRect(9, -26 + sit, 4, 14);
      }
      if (!curl) {
        pivotRect(-11, -12 + sit + stepBounce * 0.45, -stride * 0.78, -2.5, 0, 5, 12 - sit, flash ? '#fff' : '#b5b2a8');
        pivotRect(6, -12 + sit + stepBounce * 0.45, stride * 0.78, -2.5, 0, 5, 12 - sit, flash ? '#fff' : '#b5b2a8');
      } else {
        this.drawChibiBox(ctx, 9, -6, 8, 4.5, 2, flash ? '#fff' : '#ebe8e1');
      }
      ctx.save();
      ctx.translate(11, curl ? -20 + sit : -26 + sit);
      ctx.rotate(curl ? 0.28 : headBob + (m.tamed && speedRatio < 0.08 ? Math.sin(elapsed * 1.4 + m.id) * 0.14 : 0));
      this.drawChibiBox(ctx, -2, -9, 15, 14, 5, flash ? '#fff' : '#ebe8e1');
      pivotRect(1, -9, curl ? -0.25 : -earTwitch, -1.5, -5.5, 4.5, 6, flash ? '#fff' : '#dedbd3');
      pivotRect(8, -9, curl ? 0.25 : earTwitch, -1.5, -5.5, 4.5, 6, flash ? '#fff' : '#dedbd3');
      if (!flash) {
        this.drawChibiBox(ctx, 10, -2, 6, 5.5, 2, '#f5f3ee', '#2b2623', 1);
        ctx.fillStyle = '#24211e';
        ctx.fillRect(14, -2, 2.5, 2.5);
        this.drawCuteEye(ctx, 6, -6, 3.8, 3.8, m.angry ? '#d92626' : '#1f1c18', curl || isBlinking);
        this.drawBlush(ctx, 3, -1.5, 3.8, 2);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'fox') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 8 : m.sitting ? 4 : 0;
      const collar = m.tamed ? (TAME_CONFIG.fox?.collar ?? '#2db84e') : null;
      ctx.save();
      ctx.translate(curl ? -3 : -12, curl ? -7 : -16 + sit);
      ctx.rotate(curl ? 0.42 : 0.12 + Math.sin(elapsed * 5.2 + m.id) * 0.28);
      this.drawChibiBox(ctx, -11, -3.5, 12, 7, 3, flash ? '#fff' : '#eb762d');
      ctx.fillStyle = '#faf6ee';
      ctx.beginPath();
      ctx.roundRect(-14, -3, 6, 6, 2.5);
      ctx.fill();
      ctx.restore();
      if (!curl) {
        pivotRect(-8, -10 + sit, stride * 0.72, -2.5, 0, 5, 10 - sit, '#241c19');
        pivotRect(8, -10 + sit, -stride * 0.72, -2.5, 0, 5, 10 - sit, '#241c19');
      }
      ctx.save();
      ctx.translate(0, -stepBounce * 0.65 + mobBreathe * 0.4);
      this.drawChibiBox(ctx, -12, -21 + sit, 24, 12, 5, flash ? '#fff' : '#f07e35');
      if (collar && !flash) {
        ctx.fillStyle = collar;
        ctx.fillRect(7, -21 + sit, 4, 12);
      }
      if (!curl) {
        pivotRect(-10, -10 + sit + stepBounce * 0.45, -stride * 0.72, -2.5, 0, 5, 10 - sit, '#302622');
        pivotRect(6, -10 + sit + stepBounce * 0.45, stride * 0.72, -2.5, 0, 5, 10 - sit, '#302622');
      }
      ctx.save();
      ctx.translate(10, curl ? -17 + sit : -21 + sit);
      ctx.rotate(curl ? 0.3 : headBob * 1.2);
      this.drawChibiBox(ctx, -2, -9, 15, 13.5, 5, flash ? '#fff' : '#f07e35');
      pivotRect(1, -9, curl ? -0.22 : -earTwitch * 1.1, -1.5, -5.5, 4.5, 6, flash ? '#fff' : '#f07e35');
      pivotRect(8, -9, curl ? 0.22 : earTwitch * 1.1, -1.5, -5.5, 4.5, 6, flash ? '#fff' : '#f07e35');
      if (!flash) {
        ctx.fillStyle = '#faf6ee';
        ctx.beginPath();
        ctx.roundRect(3, -1.5, 11, 5.5, 2.5);
        ctx.fill();
        ctx.fillStyle = '#1f1a18';
        ctx.fillRect(12, -1.5, 3, 3);
        this.drawCuteEye(ctx, 6, -6, 3.8, 3.8, '#1f1a18', curl || isBlinking);
        this.drawBlush(ctx, 2.5, -2, 3.8, 2);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'ocelot') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 8 : m.sitting ? 4 : 0;
      const collar = m.tamed ? (TAME_CONFIG.ocelot?.collar ?? '#2f82e6') : null;
      ctx.save();
      ctx.translate(curl ? -4 : -11, curl ? -8 : -16 + sit);
      ctx.rotate(curl ? 0.45 : -0.2 + Math.sin(elapsed * 6.2 + m.id) * 0.34);
      this.drawChibiBox(ctx, -10, -2, 11, 3.5, 1.5, flash ? '#fff' : '#f2c355');
      if (!curl) {
        pivotRect(-10, -1, Math.sin(elapsed * 6.2 + m.id - 0.8) * 0.35, -5, -1.5, 6, 3, flash ? '#fff' : '#d9a136');
      }
      ctx.restore();
      if (!curl) {
        pivotRect(-7, -10 + sit, stride * 0.72, -2, 0, 4, 10 - sit, flash ? '#fff' : '#d4a640');
        pivotRect(7, -10 + sit, -stride * 0.72, -2, 0, 4, 10 - sit, flash ? '#fff' : '#d4a640');
      }
      ctx.save();
      ctx.translate(0, -stepBounce * 0.5 + mobBreathe * 0.4);
      this.drawChibiBox(ctx, -11, -20 + sit, 21, 11, 4.5, flash ? '#fff' : '#f2c355');
      if (!flash) {
        ctx.fillStyle = '#96651f';
        ctx.fillRect(-6, -18 + sit, 3, 3);
        ctx.fillRect(2, -16 + sit, 3, 3);
      }
      if (collar && !flash) {
        ctx.fillStyle = collar;
        ctx.fillRect(6, -20 + sit, 3, 11);
      }
      if (!curl) {
        pivotRect(-9, -10 + sit + stepBounce * 0.35, -stride * 0.72, -2, 0, 4, 10 - sit, flash ? '#fff' : '#f2c355');
        pivotRect(5, -10 + sit + stepBounce * 0.35, stride * 0.72, -2, 0, 4, 10 - sit, flash ? '#fff' : '#f2c355');
      }
      ctx.save();
      ctx.translate(9, curl ? -16 + sit : -20 + sit);
      ctx.rotate(curl ? 0.25 : headBob);
      this.drawChibiBox(ctx, -2, -9, 13, 11.5, 4.5, flash ? '#fff' : '#f7ca5e');
      pivotRect(1, -9, curl ? -0.15 : -earTwitch, -1, -4.5, 3.5, 5, flash ? '#fff' : '#f7ca5e');
      pivotRect(7, -9, curl ? 0.15 : earTwitch, -1, -4.5, 3.5, 5, flash ? '#fff' : '#f7ca5e');
      if (!flash) {
        this.drawCuteEye(ctx, 5, -5.5, 3.8, 3.4, '#2dad42', curl || isBlinking);
        this.drawBlush(ctx, 2, -1.5, 3.5, 1.8);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'rabbit') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 3 : m.sitting ? 2 : 0;
      const hopPhase = Math.sin(m.walkCycle * 10);
      const hop = curl || m.sitting ? 0 : Math.abs(hopPhase) * speedRatio * 7;
      const hopTilt = curl || m.sitting ? 0 : Math.cos(m.walkCycle * 10) * speedRatio * 0.24;
      const collar = m.tamed ? (TAME_CONFIG.rabbit?.collar ?? '#f279b6') : null;
      ctx.save();
      ctx.translate(0, sit - hop + mobBreathe * 0.3);
      ctx.rotate(hopTilt);
      ctx.fillStyle = '#faf8f2';
      ctx.beginPath();
      ctx.arc(-10, -8 + Math.sin(elapsed * 8 + m.id) * (curl ? 0.1 : 0.6), 3, 0, Math.PI * 2);
      ctx.fill();
      this.drawChibiBox(ctx, -8, -14, 15, 11.5, 5, flash ? '#fff' : '#e6d0b3');
      if (collar && !flash) {
        ctx.fillStyle = collar;
        ctx.fillRect(4, -14, 5, 3);
      }
      ctx.save();
      ctx.translate(6, curl ? -11 : -13);
      ctx.rotate(curl ? 0.22 : headBob);
      this.drawChibiBox(ctx, -3, -9.5, 12, 11.5, 5, flash ? '#fff' : '#ebd7bc');
      pivotRect(0, -9, curl ? -1.1 : -0.18 - hopTilt * 1.4 - earTwitch, -1.5, -10, 3.5, 10, flash ? '#fff' : '#dbc3a4');
      pivotRect(5, -9, curl ? -0.9 : -0.08 - hopTilt * 1.2 + earTwitch, -1.5, -9, 3.5, 9, flash ? '#fff' : '#ebd7bc');
      if (!flash) {
        ctx.fillStyle = '#f58ca6';
        ctx.fillRect(7.5, -3 + Math.sin(elapsed * 12 + m.id) * (curl ? 0.1 : 0.4), 2.5, 2.5);
        this.drawCuteEye(ctx, 4, -6.5, 3.2, 3.2, '#241e1b', curl || isBlinking);
        this.drawBlush(ctx, 1.5, -2.5, 3.2, 1.8);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'panda') {
      const curl = Boolean(m.sleeping);
      const isEatingBamboo = !curl && ((m.eatingTimer ?? 0) > 0 || m.eatingFood === 'bamboo');
      const sit = curl ? 11 : m.sitting || isEatingBamboo ? 7 : 0;
      const munch = isEatingBamboo ? Math.sin(elapsed * 12 + m.id) : 0;
      const happySway = curl ? 0 : isEatingBamboo ? Math.sin(elapsed * 4.5 + m.id) * 0.045 : stride * 0.05;
      const collar = m.tamed ? (TAME_CONFIG.panda?.collar ?? '#5ec936') : null;
      if (curl) {
        this.drawChibiBox(ctx, -16, -7, 8, 7, 3.5, flash ? '#fff' : '#1d1c21');
        this.drawChibiBox(ctx, 8, -7, 8, 7, 3.5, flash ? '#fff' : '#1d1c21');
      } else if (sit > 0) {
        // Cute tucked hind legs while sitting & munching bamboo
        this.drawChibiBox(ctx, -14, -9, 9, 9, 4, flash ? '#fff' : '#1d1c21');
        this.drawChibiBox(ctx, 5, -9, 9, 9, 4, flash ? '#fff' : '#1d1c21');
        if (!flash) {
          ctx.fillStyle = '#f2b8c6';
          ctx.beginPath();
          ctx.arc(10, -4.5, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        pivotRect(-10, -12, stride * 0.55, -4, 0, 8, 12, '#1d1c21');
        pivotRect(10, -12, -stride * 0.55, -4, 0, 8, 12, '#1d1c21');
      }
      ctx.save();
      ctx.translate(0, curl ? mobBreathe * 0.7 : -stepBounce * 0.5 + mobBreathe * 0.65);
      ctx.rotate(happySway);
      this.drawChibiBox(ctx, -17, -32 + sit, 34, 22, 7.5, flash ? '#fff' : '#faf8f2');
      if (!flash) {
        ctx.fillStyle = '#242229';
        ctx.beginPath();
        ctx.roundRect(-17, -32 + sit, 11, 22, [7, 2, 2, 7]);
        ctx.roundRect(8, -32 + sit, 9, 10, 3);
        ctx.fill();
      }
      if (collar && !flash) {
        ctx.fillStyle = collar;
        ctx.fillRect(9, -26 + sit, 5, 14);
      }
      if (!isEatingBamboo && !curl) {
        pivotRect(-12, -12 + sit + stepBounce * 0.35, -stride * 0.55, -4, 0, 8, 12 - sit, '#242229');
        pivotRect(8, -12 + sit + stepBounce * 0.35, stride * 0.55, -4, 0, 8, 12 - sit, '#242229');
      }
      // Head with delighted munching nod or peaceful sleeping curl
      ctx.save();
      ctx.translate(11, (curl ? -24 : -30) + sit + munch * 0.9);
      ctx.rotate(curl ? 0.16 : headBob * 0.9 + munch * 0.08);
      this.drawChibiBox(ctx, -2, -13, 18, 16, 6, flash ? '#fff' : '#faf8f2');
      if (!flash) {
        const earWiggle = curl ? 0 : isEatingBamboo ? Math.sin(elapsed * 14 + m.id) * 1.4 : earTwitch * 2;
        ctx.fillStyle = '#242229';
        ctx.beginPath();
        ctx.roundRect(-2, -17 + earWiggle, 5.5, 5.5, 2.5);
        ctx.roundRect(11, -17 - earWiggle * 0.6, 5.5, 5.5, 2.5);
        ctx.roundRect(5, -9.5, 6, 5.5, 2.2);
        ctx.fill();
        if (curl) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(8, -7, 2.0, 0.15, Math.PI - 0.15);
          ctx.stroke();
          ctx.fillStyle = '#242229';
          ctx.fillRect(12, -3, 4.5, 3.2);
          this.drawBlush(ctx, 3, -3, 4.5, 2.2);
        } else if (isEatingBamboo) {
          // Delighted ^_^ crescent eyes + extra warm pink blush + happy chewing mouth!
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(8, -6.2, 2.1, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
          // Extra glowing pink delighted blush
          ctx.fillStyle = 'rgba(255, 118, 160, 0.72)';
          ctx.beginPath();
          ctx.ellipse(4.2, -2.6, 4.2, 2.4, 0, 0, Math.PI * 2);
          ctx.fill();
          // Cute chewing mouth
          ctx.fillStyle = '#242229';
          ctx.fillRect(12, -3.4, 4.2, 2.8);
          ctx.fillStyle = '#ff7b9c';
          ctx.beginPath();
          ctx.ellipse(13.8, -0.3 + Math.abs(munch) * 0.9, 2.2, 1.5 + Math.abs(munch) * 0.7, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(7.5, -8, 1.8, 1.8);
          ctx.fillStyle = '#242229';
          ctx.fillRect(12, -3, 4.5, 3.5);
          this.drawBlush(ctx, 3, -3, 4.5, 2.4);
        }
      }
      ctx.restore();

      // Bamboo stalk held cutely in front paws when gnawing bamboo!
      if (isEatingBamboo && !flash) {
        ctx.save();
        ctx.translate(15, -18 + sit + munch * 1.5);
        ctx.rotate(-0.32 + munch * 0.12);
        // 3-segment fresh green bamboo stalk
        ctx.fillStyle = '#2f8a1e';
        ctx.beginPath();
        ctx.roundRect(-1.5, -13, 4.6, 20, 2);
        ctx.fill();
        ctx.fillStyle = '#64db44';
        ctx.fillRect(-0.5, -12, 2.4, 18);
        // Bamboo segment node rings
        ctx.fillStyle = '#1c5c10';
        ctx.fillRect(-2, -6.5, 5.4, 1.5);
        ctx.fillRect(-2, 0.5, 5.4, 1.5);
        // Fresh sprouting bamboo leaf
        ctx.fillStyle = '#8ef05a';
        ctx.beginPath();
        ctx.ellipse(3.6, -11, 3.8, 1.6, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Chubby front paws hugging the bamboo!
        ctx.save();
        ctx.translate(9, -18 + sit + munch * 1.2);
        ctx.rotate(-0.3 + munch * 0.08);
        this.drawChibiBox(ctx, -3, -3.5, 10, 6.5, 3, '#242229');
        ctx.restore();
      }
      ctx.restore();
    } else if (m.kind === 'polar_bear') {
      const curl = Boolean(m.sleeping);
      const isEatingFish = !curl && ((m.eatingTimer ?? 0) > 0 || m.eatingFood === 'fish');
      const isSittingBear = Boolean(curl || m.sitting || isEatingFish);
      const sit = curl ? 14 : isSittingBear ? 7 : 0;
      const nibble = isEatingFish ? Math.sin(elapsed * 11 + m.id) : 0;
      const sway = curl ? 0 : isEatingFish ? Math.sin(elapsed * 4 + m.id) * 0.035 : stride * 0.04;
      const collar = m.tamed ? (TAME_CONFIG.polar_bear?.collar ?? '#29d4e0') : null;
      if (isSittingBear) {
        // Fluffy seated or tucked hibernating paws
        this.drawChibiBox(ctx, -16, -9, 10, 9, 4.5, flash ? '#fff' : '#dce5f0');
        this.drawChibiBox(ctx, 6, -9, 10, 9, 4.5, flash ? '#fff' : '#dce5f0');
        if (!flash && !curl) {
          ctx.fillStyle = '#f5c2d1';
          ctx.beginPath();
          ctx.arc(11.5, -4.5, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        pivotRect(-11, -16, stride * 0.52, -4.5, 0, 9, 16, flash ? '#fff' : '#dce5f0');
        pivotRect(11, -16, -stride * 0.52, -4.5, 0, 9, 16, flash ? '#fff' : '#dce5f0');
      }
      ctx.save();
      ctx.translate(0, curl ? mobBreathe * 0.72 : -stepBounce * 0.5 + mobBreathe * 0.65);
      ctx.rotate(sway);
      this.drawChibiBox(ctx, -20, -38 + sit, 40, 24, 8, flash ? '#fff' : '#f7faff');
      // Soft round tummy highlight when sitting or sleeping
      if (isSittingBear && !flash) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(2, -23 + sit, 12, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f7faff';
      ctx.beginPath();
      ctx.arc(-21, -31 + sit, 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (collar && !flash) {
        ctx.fillStyle = collar;
        ctx.fillRect(11, -36 + sit, 5, 20);
      }
      if (!isEatingFish && !curl) {
        pivotRect(-13, -16 + sit + stepBounce * 0.35, -stride * 0.52, -4.5, 0, 9, 16 - sit, flash ? '#fff' : '#eef4fa');
        pivotRect(9, -16 + sit + stepBounce * 0.35, stride * 0.52, -4.5, 0, 9, 16 - sit, flash ? '#fff' : '#eef4fa');
      }
      ctx.save();
      ctx.translate(13, (curl ? -26 : -34) + sit + nibble * 0.85);
      ctx.rotate(curl ? 0.16 : headBob * 0.8 + nibble * 0.08);
      this.drawChibiBox(ctx, -2, -12, 18, 16, 6, flash ? '#fff' : '#f7faff');
      if (!flash) {
        const earBob = isEatingFish ? Math.sin(elapsed * 12 + m.id) * 1.1 : 0;
        this.drawChibiBox(ctx, 0, -16 + earBob, 5, 5, 2.5, '#f7faff');
        this.drawChibiBox(ctx, 10, -16 - earBob * 0.5, 5, 5, 2.5, '#f7faff');
        ctx.fillStyle = '#242933';
        ctx.beginPath();
        ctx.roundRect(12, -3, 5, 4, 1.5);
        ctx.fill();
        if (isEatingFish) {
          // Happy curved content eyes + blushing cheeks + nibbling mouth
          ctx.strokeStyle = '#1f2329';
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(8, -7.2, 2.1, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 132, 168, 0.65)';
          ctx.beginPath();
          ctx.ellipse(4.5, -2.5, 4.4, 2.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff85a8';
          ctx.beginPath();
          ctx.ellipse(13.5, 1.2 + Math.abs(nibble) * 0.8, 2.0, 1.3 + Math.abs(nibble) * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          this.drawCuteEye(ctx, 8, -8, 3.8, 3.8, '#1f2329', curl || isBlinking);
          this.drawBlush(ctx, 4, -3, 4.5, 2.2);
        }
      }
      ctx.restore();

      // Fish cradled in front paws when sitting & munching fish!
      if (isEatingFish && !flash) {
        ctx.save();
        ctx.translate(18, -22 + sit + nibble * 1.5);
        ctx.rotate(-0.25 + nibble * 0.12);
        // Cute shiny silver-blue fish body & tail fin
        ctx.fillStyle = '#58b4e6';
        ctx.beginPath();
        ctx.ellipse(1, 0, 6.2, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cfefff';
        ctx.beginPath();
        ctx.ellipse(1.4, 1.1, 4.4, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
        // Tail fin
        ctx.fillStyle = '#3f8fc2';
        ctx.beginPath();
        ctx.moveTo(6.4, 0);
        ctx.lineTo(10.2, -3.2);
        ctx.lineTo(10.2, 3.2);
        ctx.closePath();
        ctx.fill();
        // Fish eye
        ctx.fillStyle = '#1b2632';
        ctx.beginPath();
        ctx.arc(-2.6, -0.7, 1.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Cute fluffy front paws hugging the fish!
        ctx.save();
        ctx.translate(11, -21 + sit + nibble * 1.2);
        ctx.rotate(-0.35 + nibble * 0.08);
        this.drawChibiBox(ctx, -3, -3.5, 11, 7, 3.5, '#eef4fa');
        ctx.restore();
      }
      ctx.restore();
    } else if (m.kind === 'camel') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 20 : m.sitting ? 10 : 0;
      const collar = m.tamed || isRidden ? (TAME_CONFIG.camel?.collar ?? '#e6a82e') : null;
      if (!curl) {
        pivotRect(-11, -22 + sit, stride * 0.62, -3, 0, 6, 22 - sit, flash ? '#fff' : '#b38646');
        pivotRect(10, -22 + sit, -stride * 0.62, -3, 0, 6, 22 - sit, flash ? '#fff' : '#b38646');
      }
      ctx.save();
      ctx.translate(0, curl ? mobBreathe * 0.55 : -stepBounce * 0.55 + mobBreathe * 0.5);
      this.drawChibiBox(ctx, -18, -38 + sit, 34, 18, 5.5, flash ? '#fff' : '#dbab61');
      this.drawChibiBox(ctx, -9, -46 + sit, 16, 10, 4.5, flash ? '#fff' : '#dbab61');
      if (collar && !flash) {
        // Ornate crimson & gold riding saddle carpet on the camel's hump
        this.drawChibiBox(ctx, -10, -40 + sit, 18, 12, 3, collar);
        ctx.fillStyle = '#cf3229';
        ctx.fillRect(-8, -38 + sit, 14, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-8, -33 + sit, 14, 2);
      }
      if (!curl) {
        pivotRect(-13, -22 + sit + stepBounce * 0.4, -stride * 0.62, -3, 0, 6, 22 - sit, flash ? '#fff' : '#c99851');
        pivotRect(8, -22 + sit + stepBounce * 0.4, stride * 0.62, -3, 0, 6, 22 - sit, flash ? '#fff' : '#c99851');
      }
      ctx.save();
      ctx.translate(12, (curl ? -24 : -34) + sit);
      ctx.rotate(curl ? 0.55 : -stride * 0.16 + Math.sin(elapsed * 2 + m.id) * 0.05);
      this.drawChibiBox(ctx, -2, -22, 9, 24, 3, flash ? '#fff' : '#e3b366');
      ctx.save();
      ctx.translate(2, -22);
      ctx.rotate(curl ? -0.35 : headBob + stride * 0.14);
      this.drawChibiBox(ctx, -2, -7, 17, 11.5, 4.5, flash ? '#fff' : '#e3b366');
      if (!flash) {
        this.drawCuteEye(ctx, 8, -4.5, 3.8, 3.8, '#1f1a15', curl || isBlinking);
        this.drawBlush(ctx, 5, 0.5, 4, 2);
      }
      ctx.restore();
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'frog') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 2.5 : m.sitting ? 2 : 0;
      const hopPhase = Math.sin(m.walkCycle * 10);
      const hop = curl || m.sitting ? 0 : Math.abs(hopPhase) * speedRatio * 9;
      const croak = curl ? 0.5 : Math.max(0, Math.sin(elapsed * 2.8 + m.id * 3)) * 2.2;
      const collar = m.tamed ? (TAME_CONFIG.frog?.collar ?? '#ffd93d') : null;
      ctx.save();
      ctx.translate(0, sit - hop + (curl ? mobBreathe * 0.35 : 0));
      ctx.rotate(curl || m.sitting ? 0 : -Math.cos(m.walkCycle * 10) * speedRatio * 0.25);
      pivotRect(-8, -3, hop > 1 ? 0.8 : -0.25, -5, -2, 7, 5, flash ? '#fff' : '#408a33');
      this.drawChibiBox(ctx, -10.5, -12, 21, 11, 5, flash ? '#fff' : '#58b347');
      ctx.fillStyle = '#f5e487';
      ctx.beginPath();
      ctx.roundRect(-6, -4 - croak * 0.25, 14 + croak * 0.8, 3.5 + croak, 2);
      ctx.fill();
      if (collar && !flash) {
        ctx.fillStyle = collar;
        ctx.fillRect(-3, -12, 4, 4);
      }
      this.drawChibiBox(ctx, -9, -16.5, 6, 6, 3, '#4aa13a');
      this.drawChibiBox(ctx, 3, -16.5, 6, 6, 3, '#4aa13a');
      if (!flash) {
        this.drawCuteEye(ctx, 5, -15, 3, 3, '#181f16', curl || isBlinking);
        this.drawBlush(ctx, 2, -7.5, 4, 2);
      }
      ctx.restore();
    } else if (m.kind === 'horse') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 17 : m.sitting ? 6 : 0;
      const collar = m.tamed || isRidden ? (TAME_CONFIG.horse?.collar ?? '#b85c28') : null;
      const coatVariants = ['#9c623b', '#d4b087', '#523a2a', '#e8e2d8'];
      const coat = coatVariants[m.id % coatVariants.length];
      const maneCol = m.id % 4 === 3 ? '#cfc9bd' : '#302219';
      pivotRect(-18, -31 + sit, curl ? 0.55 : 0.28 + Math.sin(elapsed * 4.5 + m.id) * 0.26 + stride * 0.2, -3, 0, 5, curl ? 14 : 18, flash ? '#fff' : maneCol);
      if (!curl) {
        pivotRect(-12, -20 + sit, stride * 0.85, -3, 0, 6, 20 - sit, flash ? '#fff' : '#422c1e');
        pivotRect(10, -20 + sit, -stride * 0.85, -3, 0, 6, 20 - sit, flash ? '#fff' : '#422c1e');
      }
      ctx.save();
      ctx.translate(0, curl ? mobBreathe * 0.55 : -stepBounce * 0.75 + mobBreathe * 0.5);
      ctx.rotate(curl ? 0 : stride * 0.06);
      this.drawChibiBox(ctx, -18, -38 + sit, 36, 19, 5.5, flash ? '#fff' : coat);
      if (collar && !flash) {
        this.drawChibiBox(ctx, -8, -39.5 + sit, 16, 10, 3, '#69391d');
        ctx.fillStyle = collar;
        ctx.fillRect(-6, -38.5 + sit, 12, 4);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-1.5, -33 + sit, 3, 7);
      }
      if (!curl) {
        pivotRect(-14, -20 + sit + stepBounce * 0.45, -stride * 0.85, -3, 0, 6, 20 - sit, flash ? '#fff' : coat);
        pivotRect(8, -20 + sit + stepBounce * 0.45, stride * 0.85, -3, 0, 6, 20 - sit, flash ? '#fff' : coat);
        ctx.fillStyle = '#241c17';
        ctx.fillRect(-17, -4, 6, 4);
        ctx.fillRect(5, -4, 6, 4);
      }
      ctx.save();
      ctx.translate(12, (curl ? -25 : -34) + sit);
      ctx.rotate(curl ? 0.42 : -stride * 0.14 + headBob * 0.7);
      this.drawChibiBox(ctx, -3, -22, 11, 24, 3.5, flash ? '#fff' : coat);
      ctx.fillStyle = flash ? '#fff' : maneCol;
      ctx.fillRect(-6, -22, 4, 20);
      ctx.save();
      ctx.translate(2, -21);
      ctx.rotate(curl ? -0.25 : headBob * 0.6);
      this.drawChibiBox(ctx, -2, -7, 18, 11.5, 4.5, flash ? '#fff' : coat);
      ctx.fillRect(0, -11, 3.5, 6);
      if (!flash) {
        this.drawCuteEye(ctx, 7, -4.5, 3.8, 3.8, '#1b1612', curl || isBlinking);
        this.drawBlush(ctx, 4, 0.5, 4, 2);
      }
      ctx.restore();
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'donkey') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 15 : m.sitting ? 5 : 0;
      const collar = m.tamed ? (TAME_CONFIG.donkey?.collar ?? '#8a8275') : null;
      pivotRect(-16, -28 + sit, curl ? 0.55 : 0.25 + Math.sin(elapsed * 4.2 + m.id) * 0.2, -2, 0, 4, curl ? 12 : 15, flash ? '#fff' : '#4a4541');
      if (!curl) {
        pivotRect(-11, -18 + sit, stride * 0.76, -3, 0, 6, 18 - sit, flash ? '#fff' : '#69625b');
        pivotRect(9, -18 + sit, -stride * 0.76, -3, 0, 6, 18 - sit, flash ? '#fff' : '#69625b');
      }
      ctx.save();
      ctx.translate(0, curl ? mobBreathe * 0.5 : -stepBounce * 0.65 + mobBreathe * 0.45);
      this.drawChibiBox(ctx, -16, -34 + sit, 32, 17, 5, flash ? '#fff' : '#8a8279');
      if (collar && !flash) {
        this.drawChibiBox(ctx, -9, -32 + sit, 14, 11, 3, '#ad763b');
      }
      if (!curl) {
        pivotRect(-13, -18 + sit + stepBounce * 0.4, -stride * 0.76, -3, 0, 6, 18 - sit, flash ? '#fff' : '#8a8279');
        pivotRect(7, -18 + sit + stepBounce * 0.4, stride * 0.76, -3, 0, 6, 18 - sit, flash ? '#fff' : '#8a8279');
      }
      ctx.save();
      ctx.translate(11, (curl ? -23 : -31) + sit);
      ctx.rotate(curl ? 0.35 : -stride * 0.12 + headBob * 0.8);
      this.drawChibiBox(ctx, -2, -19, 10, 21, 3, flash ? '#fff' : '#8a8279');
      ctx.fillStyle = '#383430';
      ctx.fillRect(-5, -19, 4, 17);
      this.drawChibiBox(ctx, 0, -25, 16, 10.5, 4, flash ? '#fff' : '#948c83');
      if (!flash) {
        ctx.fillStyle = '#ebe4d8';
        ctx.beginPath();
        ctx.roundRect(10, -21, 6, 6, 2);
        ctx.fill();
        this.drawCuteEye(ctx, 6.5, -22.5, 3.6, 3.2, '#1f1c19', curl || isBlinking);
        this.drawBlush(ctx, 4, -18, 3.5, 2);
      }
      pivotRect(1, -24, curl ? -0.75 : -0.25 - earTwitch, -1.5, -11, 3.5, 11, flash ? '#fff' : '#736c64');
      pivotRect(5, -24, curl ? -0.45 : 0.08 + earTwitch, -1.5, -11, 3.5, 11, flash ? '#fff' : '#8a8279');
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'llama') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 17 : m.sitting ? 6 : 0;
      const collar = m.tamed ? (TAME_CONFIG.llama?.collar ?? '#e0527b') : null;
      const fleece = m.id % 2 === 0 ? '#f2eadc' : '#cfb897';
      if (!curl) {
        pivotRect(-11, -20 + sit, stride * 0.65, -3, 0, 6, 20 - sit, flash ? '#fff' : '#d6cbb9');
        pivotRect(9, -20 + sit, -stride * 0.65, -3, 0, 6, 20 - sit, flash ? '#fff' : '#d6cbb9');
      }
      ctx.save();
      ctx.translate(0, curl ? mobBreathe * 0.55 : -stepBounce * 0.6 + mobBreathe * 0.5);
      this.drawChibiBox(ctx, -16, -38 + sit, 31, 20, 6, flash ? '#fff' : fleece);
      if (collar && !flash) {
        this.drawChibiBox(ctx, -9, -39 + sit, 16, 13, 3, collar);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(-7, -34 + sit, 12, 3);
      }
      if (!curl) {
        pivotRect(-13, -20 + sit + stepBounce * 0.4, -stride * 0.65, -3, 0, 6, 20 - sit, flash ? '#fff' : fleece);
        pivotRect(7, -20 + sit + stepBounce * 0.4, stride * 0.65, -3, 0, 6, 20 - sit, flash ? '#fff' : fleece);
      }
      ctx.save();
      ctx.translate(10, (curl ? -25 : -34) + sit);
      ctx.rotate(curl ? 0.48 : -stride * 0.1 + Math.sin(elapsed * 2 + m.id) * 0.04);
      this.drawChibiBox(ctx, -2, -24, 10, 26, 3.5, flash ? '#fff' : fleece);
      this.drawChibiBox(ctx, 0, -30, 14, 11.5, 4.5, flash ? '#fff' : fleece);
      if (!flash) {
        ctx.fillStyle = '#b3977f';
        ctx.beginPath();
        ctx.roundRect(9, -24, 5.5, 5, 2);
        ctx.fill();
        this.drawCuteEye(ctx, 7, -27.5, 3.4, 3.4, '#1f1a16', curl || isBlinking);
        this.drawBlush(ctx, 4, -23, 3.5, 2);
      }
      pivotRect(1, -29, curl ? -0.4 : -earTwitch, -1, -7, 3.5, 7, flash ? '#fff' : fleece);
      pivotRect(5, -29, curl ? -0.2 : earTwitch, -1, -7, 3.5, 7, flash ? '#fff' : fleece);
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'goat') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 12 : m.sitting ? 5 : 0;
      if (!curl) {
        pivotRect(-10, -14 + sit, stride * 0.8, -2.5, 0, 5, 14 - sit, flash ? '#fff' : '#e6dfd3');
        pivotRect(8, -14 + sit, -stride * 0.8, -2.5, 0, 5, 14 - sit, flash ? '#fff' : '#e6dfd3');
      }
      ctx.save();
      ctx.translate(0, curl ? mobBreathe * 0.5 : -stepBounce * 0.7 + mobBreathe * 0.45);
      ctx.rotate(curl || m.sitting ? -0.05 : stride * 0.06);
      this.drawChibiBox(ctx, -14, -29 + sit, 28, 16, 5, flash ? '#fff' : '#f5f0e6');
      if (!curl) {
        pivotRect(-12, -14 + sit + stepBounce * 0.45, -stride * 0.8, -2.5, 0, 5, 14 - sit, flash ? '#fff' : '#faf6ed');
        pivotRect(6, -14 + sit + stepBounce * 0.45, stride * 0.8, -2.5, 0, 5, 14 - sit, flash ? '#fff' : '#faf6ed');
      }
      ctx.save();
      ctx.translate(10, (curl ? -21 : -27) + sit);
      ctx.rotate(curl ? 0.25 : headBob * 1.1);
      this.drawChibiBox(ctx, -2, -11, 15, 14, 4.5, flash ? '#fff' : '#f5f0e6');
      if (!flash) {
        ctx.fillStyle = '#5c534b';
        ctx.fillRect(0, -17, 3, 7);
        ctx.fillRect(4, -18, 3, 8);
        ctx.fillStyle = '#cfc6ba';
        ctx.fillRect(6, 2, 4, 5);
        this.drawCuteEye(ctx, 8, -7.5, 3.6, 3.2, '#1d1a16', curl || isBlinking);
        this.drawBlush(ctx, 4, -3, 3.5, 2);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'cat') {
      const catSleeping = Boolean(m.sleeping);
      const sit = catSleeping ? 7 : m.sitting ? 4 : 0;
      const collar = m.tamed ? (TAME_CONFIG.cat?.collar ?? '#f59e0b') : null;
      const catPalettes = ['#f09948', '#423f3b', '#f7f3eb', '#a38f7a'];
      const coat = catPalettes[m.id % catPalettes.length];
      ctx.save();
      if (catSleeping) {
        ctx.translate(-9, -8);
        ctx.rotate(0.45 + Math.sin(elapsed * 1.4 + m.id) * 0.08);
        this.drawChibiBox(ctx, -6, -1.5, 11, 3.5, 1.8, flash ? '#fff' : coat);
      } else {
        ctx.translate(-10, -15 + sit);
        ctx.rotate(-0.35 + Math.sin(elapsed * 5.8 + m.id) * 0.36);
        this.drawChibiBox(ctx, -10, -2, 11, 3.5, 1.5, flash ? '#fff' : coat);
      }
      ctx.restore();
      if (!catSleeping) {
        pivotRect(-7, -9 + sit, stride * 0.78, -2, 0, 4, 9 - sit, flash ? '#fff' : coat);
        pivotRect(7, -9 + sit, -stride * 0.78, -2, 0, 4, 9 - sit, flash ? '#fff' : coat);
      }
      ctx.save();
      ctx.translate(0, catSleeping ? mobBreathe * 0.65 : -stepBounce * 0.5 + mobBreathe * 0.38);
      this.drawChibiBox(ctx, catSleeping ? -11 : -10, -18 + sit, catSleeping ? 22 : 20, catSleeping ? 11 : 10, 5.2, flash ? '#fff' : coat);
      if (collar && !flash) {
        ctx.fillStyle = collar;
        ctx.fillRect(6, -18 + sit, 3, catSleeping ? 11 : 10);
      }
      if (!catSleeping) {
        pivotRect(-8, -9 + sit + stepBounce * 0.35, -stride * 0.78, -2, 0, 4, 9 - sit, flash ? '#fff' : coat);
        pivotRect(5, -9 + sit + stepBounce * 0.35, stride * 0.78, -2, 0, 4, 9 - sit, flash ? '#fff' : coat);
      }
      ctx.save();
      ctx.translate(8, catSleeping ? -10 : -18 + sit);
      ctx.rotate(catSleeping ? 0.14 : headBob * 1.1);
      this.drawChibiBox(ctx, -2, -9.5, 13, 11.5, 5, flash ? '#fff' : coat);
      pivotRect(1, -9, catSleeping ? -0.15 : -earTwitch, -1, -4.5, 3.5, 5, flash ? '#fff' : coat);
      pivotRect(7, -9, catSleeping ? 0.15 : earTwitch, -1, -4.5, 3.5, 5, flash ? '#fff' : coat);
      if (!flash) {
        this.drawCuteEye(ctx, 5.5, -6, 3.8, 3.5, '#3fc960', catSleeping || isBlinking);
        this.drawBlush(ctx, 2, -2, 3.5, 2);
      }
      ctx.restore();
      if (catSleeping && !flash) {
        const zFloat = (elapsed * 1.2 + m.id) % 1;
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0, 1 - zFloat) * 0.9})`;
        ctx.font = 'bold 7px monospace';
        ctx.fillText('z', 14 + Math.sin(elapsed * 2) * 1.5, -18 - zFloat * 9);
      }
      ctx.restore();
    } else if (m.kind === 'mooshroom') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 11 : m.sitting ? 5 : 0;
      const graze = curl ? 0.25 : speedRatio < 0.08 && !m.sitting && Math.sin(elapsed * 0.9 + m.id) > 0.65 ? 0.34 : 0;
      if (!curl) {
        pivotRect(-11, -13 + sit, stride * 0.72, -3.5, 0, 7, 13 - sit, flash ? '#fff' : '#802020');
        pivotRect(10, -13 + sit, -stride * 0.72, -3.5, 0, 7, 13 - sit, flash ? '#fff' : '#802020');
      }
      pivotRect(-17, -27 + sit - (curl ? 0 : stepBounce * 0.5), curl ? 0.48 : 0.25 + Math.sin(elapsed * 4.2 + m.id) * 0.24, -2, 0, 3, 11, flash ? '#fff' : '#a12626');
      ctx.save();
      ctx.translate(0, curl ? mobBreathe * 0.55 : -stepBounce * 0.5 + mobBreathe * 0.5);
      ctx.rotate(curl || m.sitting ? -0.05 : stride * 0.04);
      this.drawChibiBox(ctx, -18, -32 + sit, 34, 20, 5.5, flash ? '#fff' : '#bd3131');
      if (!flash) {
        ctx.fillStyle = '#f5f0e8';
        ctx.beginPath();
        ctx.roundRect(-10, -28 + sit, 10, 9, 3);
        ctx.roundRect(5, -31 + sit, 8, 7, 2.5);
        ctx.fill();
        ctx.fillStyle = '#e0d6c8';
        ctx.fillRect(-6, -37 + sit, 3, 6);
        this.drawChibiBox(ctx, -9, -42 + sit, 9, 5.5, 2.5, '#eb3b3b');
        ctx.fillStyle = '#faf6ee';
        ctx.fillRect(-7, -40 + sit, 2, 2);
        ctx.fillRect(-3, -39 + sit, 2, 2);
      }
      if (!curl) {
        pivotRect(-13, -13 + sit + stepBounce * 0.4, -stride * 0.72, -3.5, 0, 7, 13 - sit, flash ? '#fff' : '#a12626');
        pivotRect(8, -13 + sit + stepBounce * 0.4, stride * 0.72, -3.5, 0, 7, 13 - sit, flash ? '#fff' : '#a12626');
      }
      ctx.save();
      ctx.translate(12, (curl ? -21 : -30) + sit);
      ctx.rotate(curl ? 0.25 : headBob + graze);
      this.drawChibiBox(ctx, -3, -11, 15, 16, 4.5, flash ? '#fff' : '#bd3131');
      if (!flash) {
        this.drawChibiBox(ctx, 6, -2, 7.5, 7, 2.5, '#f0d5d5', '#3d1717', 0.9);
        this.drawCuteEye(ctx, 5.5, -8.5, 3.8, 3.8, '#1f1c18', curl || isBlinking);
        this.drawBlush(ctx, 2, -3.5, 3.5, 2);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'parrot') {
      const curl = Boolean(m.sleeping);
      const flap = curl || m.sitting ? 0 : Math.sin(elapsed * 24 + m.id) * 0.95 - 0.25;
      const bodyCols = ['#f24444', '#38aaf7', '#4fd167', '#ffd13b'];
      const bodyCol = bodyCols[m.id % bodyCols.length];
      ctx.save();
      ctx.translate(0, curl ? 2 + mobBreathe * 0.25 : m.sitting ? 0 : -4 + Math.sin(elapsed * 6 + m.id) * 2.5);
      if (curl) ctx.rotate(-0.18);
      pivotRect(-5, -8, curl ? -0.15 : -0.35 + Math.sin(elapsed * 5 + m.id) * 0.15, -3, 0, 5, 10, '#367bc7');
      this.drawChibiBox(ctx, -6.5, -19, 13, 15, 5, flash ? '#fff' : bodyCol);
      pivotRect(0, -14, flap, -5, -1, 10, 6, flash ? '#fff' : '#ffe052');
      if (!flash) {
        ctx.fillStyle = '#faf6ee';
        ctx.beginPath();
        ctx.roundRect(0, -22, 6, 4.5, 2);
        ctx.fill();
        this.drawChibiBox(ctx, 6, -17, 4.5, 4.5, 2, '#2b2724', '#1a1614', 0.8);
        this.drawCuteEye(ctx, 2.5, -18.5, 3.2, 3.2, '#181614', curl || isBlinking);
        this.drawBlush(ctx, 0.5, -14.5, 3, 1.8);
      }
      ctx.restore();
    } else if (m.kind === 'songbird') {
      // Draw a cozy tiny twig nest on the bird's home tree branch (once per nest)
      if (m.nestX !== undefined && m.nestY !== undefined && (!m.mateId || m.id < m.mateId)) {
        const nestDx = (m.nestX - m.x) * TILE_SIZE * m.facing;
        const nestDy = (m.nestY - m.y) * TILE_SIZE;
        ctx.save();
        ctx.translate(nestDx, nestDy);
        ctx.fillStyle = '#6b4226';
        ctx.beginPath();
        ctx.ellipse(0, 2, 12, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9c6644';
        ctx.beginPath();
        ctx.ellipse(0, 0, 9.5, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b08968';
        ctx.fillRect(-9, -1, 5, 2);
        ctx.fillRect(3, 1, 6, 2);
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.ellipse(-2.5, -1, 2.5, 3.2, -0.15, 0, Math.PI * 2);
        ctx.ellipse(2.5, -0.5, 2.4, 3.0, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const perched = (m.perchTimer ?? 0) > 0 && Math.abs(m.vx) < 0.2;
      const flap = perched ? 0.1 : Math.sin(elapsed * 26 + m.id * 1.9) * 1.05 - 0.2;
      const palettes: [string, string, string][] = [
        ['#38bdf8', '#e0f2fe', '#0284c7'], // Bluebird
        ['#fb7185', '#ffe4e6', '#e11d48'], // Robin/cardinal pastel
        ['#facc15', '#fef9c3', '#ca8a04'], // Canary
      ];
      const [bodyCol, bellyCol, wingCol] = palettes[(m.birdVariant ?? (m.id % 3)) % 3];
      ctx.save();
      ctx.translate(0, perched ? -1 : -3 + Math.sin(elapsed * 6 + m.id) * 2.2);
      // Cute tail feathers
      pivotRect(-8, -7, perched ? -0.12 : -0.3 + Math.sin(elapsed * 8 + m.id) * 0.15, -5, 0, 7, 3.5, wingCol);
      // Plump little body
      this.drawChibiBox(ctx, -6, -13, 12, 10, 5, flash ? '#fff' : bodyCol);
      if (!flash) {
        ctx.fillStyle = bellyCol;
        ctx.beginPath();
        ctx.ellipse(1.5, -6, 4.2, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Tiny golden beak
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(5.5, -10.5);
        ctx.lineTo(10, -9);
        ctx.lineTo(5.5, -7.5);
        ctx.closePath();
        ctx.fill();
        this.drawCuteEye(ctx, 2.8, -10.5, 2.5, 2.5, '#181614', isBlinking);
        this.drawBlush(ctx, 0.5, -8, 2.2, 1.3);
      }
      // Flapping wing
      pivotRect(-1, -10, flap, -4, -1, 8, 4.5, flash ? '#fff' : wingCol);
      ctx.restore();
    } else if (m.kind === 'squirrel') {
      const eating = (m.eatTimer ?? 0) > 0;
      const bounce = eating ? Math.sin(elapsed * 16) * 0.8 : Math.abs(Math.sin(gaitPhase * 1.4)) * -2.2;
      const legSwing = eating ? 0 : Math.sin(gaitPhase * 1.6) * 0.48;
      ctx.save();
      ctx.translate(0, bounce);
      // Big fluffy curled tail
      ctx.save();
      ctx.translate(-8, -10);
      ctx.rotate(Math.sin(elapsed * 4.5 + m.id) * 0.12 - 0.18);
      this.drawChibiBox(ctx, -8, -14, 10, 15, 5, flash ? '#fff' : '#b45309');
      if (!flash) {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.roundRect(-6, -12, 5.5, 10, 3);
        ctx.fill();
      }
      ctx.restore();
      // Little scampering paws
      pivotRect(-4, -5, -legSwing, -2, 0, 4.5, 5.5, flash ? '#fff' : '#92400e');
      pivotRect(4, -5, legSwing, -2, 0, 4.5, 5.5, flash ? '#fff' : '#92400e');
      // Body & head
      this.drawChibiBox(ctx, -8, -13, 15, 10, 5, flash ? '#fff' : '#d97706');
      this.drawChibiBox(ctx, 1, -21, 12, 11, 5, flash ? '#fff' : '#d97706');
      if (!flash) {
        // Creamy belly
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.ellipse(2, -7.5, 4.5, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Perked cute ears
        this.drawChibiBox(ctx, 2, -25, 3.8, 5.5, 1.8, '#b45309');
        this.drawChibiBox(ctx, 7.5, -24.5, 3.8, 5, 1.8, '#b45309');
        this.drawCuteEye(ctx, 8.2, -16.2, 3.0, 3.0, '#181614', isBlinking);
        this.drawBlush(ctx, 6.2, -13.2, 2.5, 1.5);
        // Tiny dark nose
        ctx.fillStyle = '#292524';
        ctx.fillRect(11.5, -14.5, 2.4, 2);
        // Tiny pinecone held in paws when foraging or munching!
        if (m.carryingPinecone || eating) {
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.ellipse(10.5, eating ? -11.5 + Math.sin(elapsed * 22) * 0.9 : -9.5, 3.2, 4.2, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#a16207';
          ctx.fillRect(9.2, eating ? -13 : -11, 2.5, 1.5);
          ctx.fillRect(9.5, eating ? -10 : -8, 2.2, 1.5);
        }
      }
      ctx.restore();
    } else if (m.kind === 'bee') {
      const curl = Boolean(m.sleeping);
      const buzz = curl ? 0 : m.sitting ? Math.sin(elapsed * 12 + m.id) * 0.14 : Math.sin(elapsed * 42 + m.id) * 0.85;
      ctx.save();
      ctx.translate(0, curl ? 3 + mobBreathe * 0.3 : m.sitting ? 0 : -6 + Math.sin(elapsed * 5.2 + m.id) * 3.5);
      ctx.rotate(curl || m.sitting ? 0 : Math.sin(elapsed * 3.1 + m.id) * 0.1);
      pivotRect(-3, -10, curl ? -0.1 : -0.35 + buzz, -6, -8, 10, 8, 'rgba(225, 245, 255, 0.82)');
      pivotRect(2, -10, curl ? 0.1 : 0.35 - buzz, -4, -8, 9, 8, 'rgba(215, 240, 255, 0.75)');
      this.drawChibiBox(ctx, -10, -12, 20, 14, 6, flash ? '#fff' : '#ffd147');
      if (!flash) {
        ctx.fillStyle = '#332922';
        ctx.fillRect(-6, -11.5, 3, 13);
        ctx.fillRect(0, -11.5, 3, 13);
        ctx.fillRect(-13, -6, 3, 2);
        this.drawCuteEye(ctx, 5, -9, 4.2, 4.2, '#34b5e5', curl || isBlinking);
        this.drawBlush(ctx, 2, -4, 3.5, 2);
        ctx.fillStyle = '#332922';
        ctx.fillRect(6, -15, 2, 4);
      }
      ctx.restore();
    } else if (m.kind === 'turtle') {
      const curl = Boolean(m.sleeping);
      const sit = curl ? 3.5 : m.sitting ? 2 : 0;
      const flipAngle = curl ? 0.02 : m.sitting ? 0.08 : Math.sin(gaitPhase * 0.9 + (isMobSwimming ? swimPhase : 0)) * (isMobSwimming ? 0.55 : 0.25);
      pivotRect(-11, -4 + sit, flipAngle, -3, 0, 8, Math.max(2.5, 5 - sit * 0.5), flash ? '#fff' : '#4ea662');
      pivotRect(10, -4 + sit, -flipAngle, -3, 0, 8, Math.max(2.5, 5 - sit * 0.5), flash ? '#fff' : '#4ea662');
      ctx.save();
      ctx.translate(0, sit + mobBreathe * 0.4);
      this.drawChibiBox(ctx, -15, -15, 30, 11, 5, flash ? '#fff' : '#3a874a');
      this.drawChibiBox(ctx, -12, -18, 24, 6, 3, flash ? '#fff' : '#4dab60');
      ctx.fillStyle = '#e8d7a2';
      ctx.fillRect(-13, -5, 26, 3);
      this.drawChibiBox(ctx, curl ? 10 : 13, curl ? -9.5 : -11, 11, 8.5, 4, flash ? '#fff' : '#58ba6b');
      if (!flash) {
        this.drawCuteEye(ctx, curl ? 16 : 19, curl ? -8 : -9.5, 3.2, 3.2, '#182419', curl || isBlinking);
        this.drawBlush(ctx, curl ? 12.5 : 15.5, curl ? -4 : -5.5, 3.2, 1.8);
      }
      ctx.restore();
    } else if (m.kind === 'dolphin') {
      const swimTilt = m.sitting ? 0 : isMobSwimming ? Math.max(-0.45, Math.min(0.45, m.vy * 0.08)) : 0;
      const tailWave = Math.sin(elapsed * (m.sitting ? 3 : 8) + m.id) * (m.sitting ? 0.12 : 0.35);
      ctx.save();
      ctx.translate(0, (m.sitting ? -5 : -10) + Math.sin(elapsed * 3.5 + m.id) * (m.sitting ? 0.8 : 2.2));
      ctx.rotate(swimTilt);
      pivotRect(-17, -1, tailWave, -9, -3, 10, 6, flash ? '#fff' : '#a4b9d1');
      this.drawChibiBox(ctx, -16, -7, 32, 14, 6.5, flash ? '#fff' : '#b7cbe0');
      if (!flash) {
        ctx.fillStyle = '#e6eff7';
        ctx.beginPath();
        ctx.roundRect(-12, 2, 24, 4.5, 2);
        ctx.fill();
        this.drawChibiBox(ctx, -3, -15, 7, 9, 3, '#9bb2cc');
      }
      this.drawChibiBox(ctx, 14, -2.5, 9, 5.5, 2.5, flash ? '#fff' : '#b7cbe0');
      pivotRect(4, 2, Math.sin(elapsed * 6 + m.id) * (m.sitting ? 0.08 : 0.3), -3, 0, 8, 5, '#9bb2cc');
      if (!flash) {
        this.drawCuteEye(ctx, 10, -4, 3.4, 3.4, '#18212b', isBlinking);
        this.drawBlush(ctx, 6.5, 0, 3.5, 2);
      }
      ctx.restore();
    } else if (m.kind === 'axolotl') {
      const wag = Math.sin(elapsed * (m.sitting ? 3 : 9) + m.id) * (m.sitting ? 0.1 : 0.32);
      const collar = m.tamed ? (TAME_CONFIG.axolotl?.collar ?? '#ff85c0') : null;
      ctx.save();
      ctx.translate(0, (m.sitting ? -1 : -4) + (isMobSwimming && !m.sitting ? Math.sin(elapsed * 3.2 + m.id) * 1.8 : 0));
      pivotRect(-10, -4, wag, -11, -2.5, 12, 5, flash ? '#fff' : '#ffabd4');
      pivotRect(-6, -1, m.sitting ? 0.3 : stride * 0.6, -1.5, 0, 3, 4, '#f78ec0');
      pivotRect(5, -1, m.sitting ? -0.3 : -stride * 0.6, -1.5, 0, 3, 4, '#f78ec0');
      this.drawChibiBox(ctx, -10, -9, 20, 9.5, 4.5, flash ? '#fff' : '#ffc4e2');
      if (collar && !flash) {
        ctx.fillStyle = collar;
        ctx.fillRect(5, -9, 3, 9);
      }
      this.drawChibiBox(ctx, 7, -12.5, 12.5, 11.5, 5, flash ? '#fff' : '#ffd1e8');
      if (!flash) {
        ctx.fillStyle = '#ed559f';
        ctx.beginPath();
        ctx.roundRect(4, -12, 4, 3, 1.5);
        ctx.roundRect(4, -7, 4, 3, 1.5);
        ctx.roundRect(9, -15, 7, 3, 1.5);
        ctx.fill();
        this.drawCuteEye(ctx, 14, -8.5, 3.2, 3.2, '#24151e', isBlinking);
        this.drawBlush(ctx, 10, -4.5, 3.5, 2, 'rgba(255, 92, 155, 0.62)');
      }
      ctx.restore();
    } else if (m.kind === 'cod' || m.kind === 'salmon' || m.kind === 'tropical_fish') {
      const swimTilt = isMobSwimming ? Math.max(-0.38, Math.min(0.38, m.vy * 0.08)) : 0;
      const tailWag = Math.sin(elapsed * 11 + m.id) * 0.36;
      const bob = Math.sin(elapsed * 3.4 + m.id) * 1.8;
      const isTropical = m.kind === 'tropical_fish';
      const isSalmon = m.kind === 'salmon';
      const bodyCol = isTropical ? '#ff7b29' : isSalmon ? '#e86a4a' : '#d6b47a';
      const bellyCol = isTropical ? '#ffffff' : isSalmon ? '#ffd4c2' : '#f2dfc0';
      const finCol = isTropical ? '#ff9f43' : isSalmon ? '#3b7375' : '#9c7c48';
      const bodyW = isSalmon ? 22 : isTropical ? 16 : 19;
      const bodyH = isTropical ? 11 : 9.5;
      ctx.save();
      ctx.translate(0, -8 + bob);
      ctx.rotate(swimTilt);
      // Tail fin
      pivotRect(-bodyW * 0.5, 0, tailWag, -6.5, -4, 7, 8, flash ? '#fff' : finCol);
      // Dorsal fin
      if (!flash) {
        ctx.fillStyle = finCol;
        ctx.beginPath();
        ctx.roundRect(-4, -bodyH * 0.5 - 3.5, 8, 4.5, 2);
        ctx.fill();
      }
      // Chibi rounded body
      this.drawChibiBox(ctx, -bodyW * 0.5, -bodyH * 0.5, bodyW, bodyH, 4.5, flash ? '#fff' : bodyCol);
      if (!flash) {
        if (isTropical) {
          // Clownfish white vertical stripes
          ctx.fillStyle = '#334155';
          ctx.fillRect(-3, -bodyH * 0.5 + 0.5, 5, bodyH - 1);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-2, -bodyH * 0.5 + 1, 3, bodyH - 2);
        } else if (isSalmon) {
          // Teal salmon head & spots
          ctx.fillStyle = '#3d7d7a';
          ctx.beginPath();
          ctx.roundRect(bodyW * 0.14, -bodyH * 0.5, bodyW * 0.36, bodyH, [1, 4, 4, 1]);
          ctx.fill();
        } else {
          // Cod olive back & pale belly
          ctx.fillStyle = '#a18652';
          ctx.fillRect(-bodyW * 0.38, -bodyH * 0.5 + 1, bodyW * 0.65, 3);
        }
        ctx.fillStyle = bellyCol;
        ctx.fillRect(-bodyW * 0.32, bodyH * 0.16, bodyW * 0.58, 2.2);
        // Cute pectoral fin
        pivotRect(1, 1, Math.sin(elapsed * 8 + m.id) * 0.25, -2, 0, 5, 3.5, finCol);
        this.drawCuteEye(ctx, bodyW * 0.24, -2.5, 3.0, 3.0, '#18212b', isBlinking);
        this.drawBlush(ctx, bodyW * 0.12, 1, 2.8, 1.6);
      }
      ctx.restore();
    } else if (m.kind === 'bat') {
      const flap = m.sitting ? 0.72 : Math.sin(elapsed * 26 + m.id) * 0.9;
      ctx.save();
      ctx.translate(0, m.sitting ? 0 : -10 + Math.sin(elapsed * 6.5 + m.id) * 3.2);
      pivotRect(-4, -3, -0.25 + flap, -12, -3, 13, 8, flash ? '#fff' : '#5e4f47');
      pivotRect(4, -3, 0.25 - flap, -1, -3, 13, 8, flash ? '#fff' : '#6e5c52');
      this.drawChibiBox(ctx, -6, -9, 12, 13, 5, flash ? '#fff' : '#806c60');
      if (!flash) {
        this.drawChibiBox(ctx, -5, -13, 3.5, 5, 1.5, '#5e4f47');
        this.drawChibiBox(ctx, 1.5, -13, 3.5, 5, 1.5, '#5e4f47');
        this.drawCuteEye(ctx, -3.5, -6, 2.8, 2.8, '#211915', isBlinking);
        this.drawCuteEye(ctx, 1, -6, 2.8, 2.8, '#211915', isBlinking);
        this.drawBlush(ctx, -4, -2.5, 2.5, 1.5);
        this.drawBlush(ctx, 1.5, -2.5, 2.5, 1.5);
      }
      ctx.restore();
    } else if (m.kind === 'zombie') {
      // Cute pastel chibi zombie!
      const zAtk = m.attackAnim ?? 0;
      const lunge = zAtk > 0 ? Math.sin((zAtk / 0.42) * Math.PI) : 0;
      pivotRect(-2, -22, stride * 0.72, -4.5, 0, 8.5, 22, flash ? '#fff' : '#3a4982');
      pivotRect(1, -22, -stride * 0.72, -4.5, 0, 8.5, 22, flash ? '#fff' : '#4a5ca1');
      ctx.save();
      ctx.translate(0, -stepBounce * 0.7 + mobBreathe * 0.4);
      ctx.rotate(0.06 + lunge * 0.16 + Math.sin(elapsed * 2.5 + m.id) * 0.03);
      pivotRect(2, -38, -0.15 - lunge * 0.8 + Math.sin(elapsed * 3.1 + m.id) * 0.08, 0, -3.5, 18, 7, flash ? '#fff' : '#659e58');
      this.drawChibiBox(ctx, -8.5, -43, 17, 22, 4, flash ? '#fff' : '#46a8ad');
      // Larger cute rounded chibi zombie head
      ctx.save();
      ctx.translate(0, -43);
      ctx.rotate(headBob + 0.05);
      this.drawChibiBox(ctx, -11, -22, 22, 22, 5.5, flash ? '#fff' : '#7ac26b', '#22381d', 1.4);
      if (!flash) {
        ctx.fillStyle = '#5c9c4e';
        ctx.beginPath();
        ctx.roundRect(-11, -22, 22, 6, [5, 5, 1, 1]);
        ctx.fill();
        this.drawCuteEye(ctx, 2, -12, 5, 5, '#1d2b18', isBlinking);
        this.drawBlush(ctx, -1, -6, 4.5, 2.5, 'rgba(255, 140, 150, 0.5)');
        ctx.fillStyle = '#3d6b34';
        ctx.fillRect(5, -4, 4, 1.8);
      }
      ctx.restore();
      ctx.save();
      ctx.translate(4, -38);
      ctx.rotate(-lunge * 0.95 - Math.sin(elapsed * 3.1 + m.id) * 0.08);
      this.drawChibiBox(ctx, 0, -4, 19 + lunge * 4, 7.5, 3, flash ? '#fff' : '#7ac26b');
      ctx.restore();
      if (lunge > 0.15) {
        ctx.strokeStyle = `rgba(255, 220, 180, ${lunge * 0.85})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(16, -34, 20, -1.1, 0.7);
        ctx.stroke();
      }
      ctx.restore();
    } else if (m.kind === 'skeleton') {
      // Cute ivory chibi skeleton!
      const skAtk = m.attackAnim ?? 0;
      const recoil = skAtk > 0 ? Math.sin((skAtk / 0.35) * Math.PI) * 5 : 0;
      const rattle = Math.sin(elapsed * 9 + m.id) * 0.02;
      pivotRect(-2, -22, stride * 0.75, -3, 0, 6, 22, flash ? '#fff' : '#dad7cd');
      pivotRect(2, -22, -stride * 0.75, -3, 0, 6, 22, flash ? '#fff' : '#ebe8df');
      ctx.save();
      ctx.translate(0, -stepBounce * 0.65 + mobBreathe * 0.35);
      ctx.rotate(rattle);
      this.drawChibiBox(ctx, -7, -43, 14, 21, 4, flash ? '#fff' : '#ebe8df', '#4d4a44', 1.3);
      if (!flash) {
        ctx.fillStyle = '#75726a';
        ctx.fillRect(-4.5, -37, 9, 2);
        ctx.fillRect(-4.5, -32, 9, 2);
      }
      ctx.save();
      ctx.translate(0, -43);
      ctx.rotate(headBob);
      this.drawChibiBox(ctx, -10.5, -21, 21, 21, 5.5, flash ? '#fff' : '#f5f2ea', '#45423c', 1.4);
      if (!flash) {
        this.drawCuteEye(ctx, 2, -12, 5.2, 5.2, '#2b2926', isBlinking);
        this.drawBlush(ctx, -1, -6, 4.2, 2.2, 'rgba(255, 145, 165, 0.45)');
        ctx.fillStyle = '#59564e';
        ctx.fillRect(5, -4, 3, 2);
      }
      ctx.restore();
      const pull = m.telegraphTimer > 0 ? Math.min(1, (0.65 - m.telegraphTimer) / 0.65) : 0;
      ctx.save();
      ctx.translate(4, -37);
      ctx.rotate(-pull * 0.08 - recoil * 0.04);
      this.drawChibiBox(ctx, -2, -2, 12 - recoil * 0.4, 4.5, 2, flash ? '#fff' : '#ebe8df');
      ctx.fillStyle = '#754e27';
      ctx.fillRect(6 - recoil, -11, 3, 22);
      ctx.fillStyle = '#dedede';
      ctx.fillRect(4 - recoil - pull * 6, -9, 1, 18);
      if (pull > 0) {
        ctx.fillStyle = '#754e27';
        ctx.fillRect(2 - pull * 6, -1, 14, 2);
        ctx.fillStyle = '#e5edf2';
        ctx.fillRect(14 - pull * 6, -3, 4, 6);
      }
      ctx.restore();
      if (m.telegraphTimer > 0 && m.deadTimer <= 0) {
        ctx.strokeStyle = 'rgba(255, 90, 70, 0.72)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(12, -37);
        ctx.lineTo(130, -37);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    } else if (m.kind === 'creeper') {
      // Cute chubby pastel-lime Creeper (supports both 1.2s proximity fuse and 4s Flint & Steel fuse)!
      const maxFuse = m.flintIgnited ? 4.0 : 1.2;
      const fuseNorm = m.telegraphTimer > 0 ? Math.max(0, Math.min(1.25, (maxFuse - m.telegraphTimer) / Math.max(0.8, maxFuse * 0.55))) : 0;
      const fuseFlash = Boolean(m.flintIgnited && m.telegraphTimer > 0 && Math.sin(elapsed * (10 + fuseNorm * 16)) > 0.25);
      const creeperFlash = flash || fuseFlash;
      const swell = 1 + fuseNorm * 0.24 + Math.sin(elapsed * 3.1 + m.id) * 0.02;
      const jitter = m.telegraphTimer > 0 ? Math.sin(elapsed * 46) * (2 + fuseNorm * 2) : 0;
      ctx.save();
      ctx.translate(jitter, 0);
      ctx.scale(swell, 2 - (2 - swell) * 0.8);
      pivotRect(-5, -9, stride * 0.8, -4.5, 0, 9, 9, creeperFlash ? '#ffffff' : '#4fa640');
      pivotRect(5, -9, -stride * 0.8, -4.5, 0, 9, 9, creeperFlash ? '#ffffff' : '#65c454');
      ctx.translate(0, -stepBounce * 0.45);
      this.drawChibiBox(ctx, -8.5, -29, 17, 20, 4.8, creeperFlash ? '#ffffff' : '#65c454', '#22471b', 1.4);
      if (!creeperFlash) {
        ctx.fillStyle = '#48993b';
        ctx.beginPath();
        ctx.roundRect(-6.5, -24, 5.5, 6, 2);
        ctx.roundRect(2.5, -16, 4.5, 5.5, 2);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(0, -28);
      ctx.rotate(headBob * 1.1);
      this.drawChibiBox(ctx, -10.5, -20, 21, 20, 5.2, creeperFlash ? '#ffffff' : '#70cf5f', '#22471b', 1.4);
      if (!creeperFlash) {
        this.drawCuteEye(ctx, -5.5, -13.5, 4.2, 4.2, '#192916', isBlinking);
        this.drawCuteEye(ctx, 2.2, -13.5, 4.2, 4.2, '#192916', isBlinking);
        this.drawBlush(ctx, -7.5, -8, 3.2, 1.8, 'rgba(255, 130, 150, 0.5)');
        this.drawBlush(ctx, 5.2, -8, 3.2, 1.8, 'rgba(255, 130, 150, 0.5)');
        ctx.fillStyle = '#192916';
        ctx.fillRect(-1, -9, 3.8, 3.8);
        ctx.fillRect(-3.8, -7, 2.8, 4.6);
        ctx.fillRect(2.8, -7, 2.8, 4.6);
      }
      if (m.flintIgnited && m.telegraphTimer > 0) {
        ctx.fillStyle = Math.floor(elapsed * 20) % 2 === 0 ? '#ffe066' : '#ff7b24';
        ctx.fillRect(-2, -25, 4, 5);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'spider') {
      // Cute plush-chibi spider with big sparkling ruby eyes!
      const spAtk = m.attackAnim ?? 0;
      const rear = spAtk > 0 ? Math.sin((spAtk / 0.4) * Math.PI) : 0;
      ctx.save();
      if (rear > 0) ctx.rotate(-rear * 0.28);
      const legAnchors = [-11, -4, 3, 10];
      for (let i = 0; i < legAnchors.length; i++) {
        const lx = legAnchors[i];
        const wave = Math.sin(gaitPhase * 1.45 + i * 1.35 + (isMobSwimming ? swimPhase : 0)) * (speedRatio > 0.08 ? 0.34 : 0.08);
        const lift = i === 3 ? -rear * 0.85 : 0;
        pivotRect(lx, -13, -0.35 - wave + lift * 0.6, -2, -2, 4, 15, flash ? '#fff' : '#2a2429');
      }
      ctx.save();
      ctx.translate(-6, -17 + Math.sin(elapsed * 5 + m.id) * 0.8);
      ctx.rotate(Math.sin(elapsed * 4.5 + m.id) * 0.05);
      this.drawChibiBox(ctx, -11, -9, 21, 15, 7, flash ? '#fff' : '#4a4146');
      ctx.restore();
      this.drawChibiBox(ctx, 3, -23, 15, 13, 6, flash ? '#fff' : '#3d363a');
      for (let i = 0; i < legAnchors.length; i++) {
        const lx = legAnchors[i];
        const wave = Math.sin(gaitPhase * 1.45 + i * 1.35 + Math.PI) * (speedRatio > 0.08 ? 0.36 : 0.08);
        const lift = i === 3 ? -rear * 0.9 : 0;
        pivotRect(lx, -12, 0.28 + wave + lift, -2, 0, 4, 14, flash ? '#fff' : '#3a3236');
      }
      if (!flash) {
        this.drawCuteEye(ctx, 10.5, -20.5, 4, 4, '#f03e5f', isBlinking);
        this.drawCuteEye(ctx, 14.5, -17, 2.8, 2.8, '#ff6b8b', isBlinking);
        this.drawBlush(ctx, 6.5, -15, 3.8, 2);
      }
      if (rear > 0.2) {
        ctx.fillStyle = '#ff859d';
        ctx.fillRect(16, -13, 4.5, 3);
      }
      ctx.restore();
    } else if (m.kind === 'enderman') {
      // Cute tall chibi Enderman with big glowing lavender sparkle eyes!
      const eAtk = m.attackAnim ?? 0;
      const lunge = eAtk > 0 ? Math.sin((eAtk / 0.42) * Math.PI) : 0;
      const tremor = lunge > 0 || m.angry ? Math.sin(elapsed * 52) * 1.5 : 0;
      pivotRect(-2, -44, stride * 0.48, -3, 0, 5.5, 44, flash ? '#fff' : '#211929');
      pivotRect(2, -44, -stride * 0.48, -3, 0, 5.5, 44, flash ? '#fff' : '#2d2238');
      ctx.save();
      ctx.translate(tremor, -stepBounce * 0.55 + Math.sin(elapsed * 2.2 + m.id) * 1.2);
      if (lunge > 0) ctx.rotate(lunge * 0.14);
      pivotRect(-5, -66, stride * 0.4 - lunge * 1.2, -2.5, 0, 5, 35, flash ? '#fff' : '#211929');
      this.drawChibiBox(ctx, -8, -72, 16, 29, 5, flash ? '#fff' : '#2a2033');
      ctx.save();
      ctx.translate(0, -72 - lunge * 3);
      ctx.rotate(headBob * 0.8);
      this.drawChibiBox(ctx, -10.5, -21, 21, 21, 5.5, flash ? '#fff' : '#2a2033', '#140e1a', 1.4);
      if (!flash) {
        const eyePulse = 0.85 + Math.sin(elapsed * 8 + m.id) * 0.15;
        ctx.fillStyle = `rgba(222, 118, 255, ${eyePulse})`;
        ctx.beginPath();
        ctx.roundRect(1, -13, 8, 4.5 + lunge * 1.5, 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(2, -12.5, 2.2, 2.2);
        this.drawBlush(ctx, -2, -6.5, 4.5, 2.4, 'rgba(222, 130, 255, 0.45)');
      }
      ctx.restore();
      pivotRect(6, -66, -stride * 0.4 - lunge * 1.5, -2, 0, 5.5, 36, flash ? '#fff' : '#2d2238');
      if (!flash) {
        ctx.fillStyle = 'rgba(218, 116, 255, 0.78)';
        const m1x = Math.sin(elapsed * 2.4 + m.id) * 15;
        const m1y = -48 - ((elapsed * 18 + m.id * 7) % 36);
        ctx.fillRect(m1x, m1y, 3, 3);
        const m2x = Math.cos(elapsed * 1.9 + m.id * 2) * 14;
        const m2y = -32 - ((elapsed * 14 + m.id * 11) % 30);
        ctx.fillRect(m2x, m2y, 2.5, 2.5);
      }
      if (lunge > 0.15) {
        ctx.strokeStyle = `rgba(218, 110, 255, ${lunge * 0.85})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(14, -54, 28, -1.2, 0.75);
        ctx.stroke();
      }
      ctx.restore();
    } else if (m.kind === 'witch') {
      // Cute chibi witch with oversized pointy hat, blushing face, purple cape & glowing potion!
      const bob = Math.sin(elapsed * 3.8 + m.id) * 1.4;
      pivotRect(-3.5, -14, stride * 0.4, -2, 0, 5.5, 14, flash ? '#fff' : '#321c47');
      pivotRect(2.5, -14, -stride * 0.4, -2, 0, 5.5, 14, flash ? '#fff' : '#40245c');
      ctx.save();
      ctx.translate(0, -stepBounce * 0.45 + bob);
      // Purple robe & cute cape hem
      this.drawChibiBox(ctx, -10.5, -34, 21, 22, 6, flash ? '#fff' : '#6c2bd9', '#2e1065', 1.4);
      if (!flash) {
        ctx.fillStyle = '#9333ea';
        ctx.fillRect(-9, -20, 18, 5);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-2, -26, 4, 4);
      }
      // Cute glowing potion bottle held in front
      const pGlow = 0.8 + Math.sin(elapsed * 6 + m.id) * 0.2;
      ctx.save();
      ctx.translate(10, -24 + Math.sin(elapsed * 5 + m.id) * 1.2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-3, -6, 6, 3);
      ctx.fillStyle = flash ? '#fff' : `rgba(244, 114, 182, ${pGlow})`;
      ctx.beginPath();
      ctx.arc(0, 1, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fdf2f8';
      ctx.fillRect(-2, -1, 2, 2);
      ctx.restore();
      // Chibi round head
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(headBob * 0.65);
      // Dark plum hair locks
      this.drawChibiBox(ctx, -11.5, -16, 23, 18, 6, flash ? '#fff' : '#3b1d5e', '#1e0e33', 1.3);
      // Cute peach face
      this.drawChibiBox(ctx, -9, -15, 19, 15, 5, flash ? '#fff' : '#ffe0cc');
      if (!flash) {
        // Big sparkling violet eyes
        ctx.fillStyle = '#1f1135';
        ctx.beginPath();
        ctx.roundRect(1, -10, 4.6, 5.4, 2);
        ctx.fill();
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(2, -7.2, 2.5, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(2.2, -9.2, 1.8, 1.8);
        // Rosy blush & sweet smile
        this.drawBlush(ctx, -1, -4.5, 4.2, 2.2, 'rgba(255, 125, 165, 0.55)');
        ctx.strokeStyle = '#7e22ce';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(3.5, -4.2, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
      // Iconic oversized cute pointy witch hat with gold buckle!
      ctx.fillStyle = flash ? '#fff' : '#2e1065';
      ctx.beginPath();
      ctx.ellipse(0, -15, 16.5, 4.8, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#fff' : '#4c1d95';
      ctx.beginPath();
      ctx.moveTo(-10, -15);
      ctx.quadraticCurveTo(-2, -31, 4, -36);
      ctx.lineTo(10, -15);
      ctx.closePath();
      ctx.fill();
      if (!flash) {
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(-9, -18.5, 18, 3.2);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(2, -19.2, 4.6, 4.6);
        ctx.fillStyle = '#4c1d95';
        ctx.fillRect(3.4, -17.8, 1.8, 1.8);
        // Little floating star sparkle near hat tip
        ctx.fillStyle = `rgba(254, 240, 138, ${0.55 + Math.sin(elapsed * 7 + m.id) * 0.35})`;
        ctx.fillRect(6, -37 + Math.sin(elapsed * 4) * 2, 3, 3);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'piglin') {
      // Cute chibi Piglin with floppy pig ears, golden bracer, and sword
      const pAtk = m.attackAnim ?? 0;
      const swing = pAtk > 0 ? Math.sin((pAtk / 0.4) * Math.PI) * 1.15 : 0;
      pivotRect(-2, -18, stride * 0.78, -4, 0, 7.5, 18, flash ? '#fff' : '#6e4532');
      pivotRect(1, -18, -stride * 0.78, -4, 0, 7.5, 18, flash ? '#fff' : '#7d4f3a');
      ctx.save();
      ctx.translate(0, -stepBounce * 0.7 + mobBreathe * 0.45);
      this.drawChibiBox(ctx, -9.5, -36, 19, 19, 5, flash ? '#fff' : '#854c3b');
      if (!flash) {
        // Golden belt buckle & chest sash
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-9, -22, 18, 3.5);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-2.5, -22.5, 5, 4.5);
      }
      // Arm holding cute golden sword
      ctx.save();
      ctx.translate(3, -33);
      ctx.rotate(-0.45 + swing - stride * 0.35);
      this.drawChibiBox(ctx, -3, 0, 6.5, 15, 2.5, flash ? '#fff' : '#f2ad9d');
      if (!flash) {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(-3, 8, 6.5, 3);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, 12, 3, 6);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(2, 10, 14, 4);
      }
      ctx.restore();
      ctx.save();
      ctx.translate(0, -35);
      ctx.rotate(headBob * 0.9);
      // Cute floppy piglin ears
      pivotRect(-11, -11, -0.32 + Math.sin(elapsed * 4 + m.id) * 0.14, -4, 0, 5, 9, flash ? '#fff' : '#e69b8d');
      pivotRect(10, -11, 0.32 - Math.sin(elapsed * 4 + m.id) * 0.14, -1, 0, 5, 9, flash ? '#fff' : '#e69b8d');
      this.drawChibiBox(ctx, -11.5, -18, 23, 19, 6, flash ? '#fff' : '#f5b3a4');
      if (!flash) {
        this.drawChibiBox(ctx, -4, -6.5, 9, 6, 2.5, '#e88b7d', '#5c2f27', 1);
        ctx.fillStyle = '#faf5ef';
        ctx.fillRect(-3.5, -2.5, 2, 3.2);
        ctx.fillRect(2.5, -2.5, 2, 3.2);
        this.drawCuteEye(ctx, -5.5, -11, 3.6, 3.6, '#261816', isBlinking);
        this.drawCuteEye(ctx, 3.5, -11, 3.6, 3.6, '#261816', isBlinking);
        this.drawBlush(ctx, -8, -7, 3.5, 1.8);
        this.drawBlush(ctx, 5, -7, 3.5, 1.8);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'wither_skeleton') {
      // Cute chibi Wither Skeleton (charred bone + stone sword)
      const wAtk = m.attackAnim ?? 0;
      const swing = wAtk > 0 ? Math.sin((wAtk / 0.45) * Math.PI) * 1.1 : 0;
      pivotRect(-2, -23, stride * 0.8, -3, 0, 6, 23, flash ? '#fff' : '#2f2d33');
      pivotRect(1, -23, -stride * 0.8, -3, 0, 6, 23, flash ? '#fff' : '#3d3a42');
      ctx.save();
      ctx.translate(0, -stepBounce * 0.7 + mobBreathe * 0.4);
      this.drawChibiBox(ctx, -8.5, -42, 17, 20, 4.5, flash ? '#fff' : '#38353d');
      if (!flash) {
        ctx.fillStyle = '#524e59';
        ctx.fillRect(-6, -39, 12, 2.2);
        ctx.fillRect(-6, -34, 12, 2.2);
        ctx.fillRect(-6, -29, 12, 2.2);
      }
      ctx.save();
      ctx.translate(3, -39);
      ctx.rotate(-0.4 + swing);
      this.drawChibiBox(ctx, -2.5, 0, 5.5, 16, 2.5, flash ? '#fff' : '#4a4752');
      if (!flash) {
        ctx.fillStyle = '#573b22';
        ctx.fillRect(0, 12, 3, 6);
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(2, 10, 15, 4);
      }
      ctx.restore();
      ctx.save();
      ctx.translate(0, -41);
      ctx.rotate(headBob);
      this.drawChibiBox(ctx, -11, -18, 22, 19, 5.5, flash ? '#fff' : '#45424d');
      if (!flash) {
        this.drawCuteEye(ctx, -6, -11, 4, 3.6, '#d1d5db', isBlinking);
        this.drawCuteEye(ctx, 2.5, -11, 4, 3.6, '#d1d5db', isBlinking);
        this.drawBlush(ctx, -7, -6.5, 3, 1.5, 'rgba(244, 114, 182, 0.35)');
        this.drawBlush(ctx, 4.5, -6.5, 3, 1.5, 'rgba(244, 114, 182, 0.35)');
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'blaze') {
      // Cute chibi Blaze with orbiting fiery rods
      const hover = Math.sin(elapsed * 4.5 + m.id) * 4;
      ctx.save();
      ctx.translate(0, -14 + hover);
      for (let ri = 0; ri < 4; ri++) {
        const ang = elapsed * 3.4 + (ri * Math.PI) / 2;
        const rx = Math.cos(ang) * 14;
        const ry = Math.sin(ang) * 4;
        this.drawChibiBox(ctx, rx - 2.5, -6 + ry, 5, 14, 2, flash ? '#fff' : '#facc15', '#9a3412', 1);
      }
      this.drawChibiBox(ctx, -10.5, -24, 21, 19, 6, flash ? '#fff' : '#f59e0b', '#7c2d12', 1.4);
      if (!flash) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-6, -21, 12, 4);
        this.drawCuteEye(ctx, -5.5, -15, 3.6, 3.6, '#7c2d12', isBlinking);
        this.drawCuteEye(ctx, 2.5, -15, 3.6, 3.6, '#7c2d12', isBlinking);
        this.drawBlush(ctx, -7.5, -11, 3.2, 1.8, 'rgba(239, 68, 68, 0.55)');
        this.drawBlush(ctx, 4.5, -11, 3.2, 1.8, 'rgba(239, 68, 68, 0.55)');
      }
      ctx.restore();
    } else if (m.kind === 'ghast') {
      // Cute chibi floating marshmallow Ghast
      const floatY = -14 + Math.sin(elapsed * 2.8 + m.id) * 4.5;
      const shooting = (m.attackAnim ?? 0) > 0;
      ctx.save();
      ctx.translate(0, floatY);
      for (let ti = -2; ti <= 2; ti++) {
        const sway = Math.sin(elapsed * 4.5 + ti * 1.1 + m.id) * 0.25;
        pivotRect(ti * 6.5, -4, sway, -2, 0, 4, 13, flash ? '#fff' : '#e2e8f0');
      }
      this.drawChibiBox(ctx, -18, -32, 36, 30, 8, flash ? '#fff' : '#f8fafc', '#64748b', 1.4);
      if (!flash) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-14, -28, 28, 5);
        this.drawCuteEye(ctx, -9, -18, 4.5, shooting ? 5 : 3.2, shooting ? '#ef4444' : '#334155', isBlinking);
        this.drawCuteEye(ctx, 4.5, -18, 4.5, shooting ? 5 : 3.2, shooting ? '#ef4444' : '#334155', isBlinking);
        this.drawBlush(ctx, -11.5, -12, 4, 2);
        this.drawBlush(ctx, 7.5, -12, 4, 2);
        // Cute mouth (O-shape when firing)
        ctx.fillStyle = shooting ? '#dc2626' : '#64748b';
        ctx.beginPath();
        ctx.roundRect(-3, shooting ? -12 : -11, 6, shooting ? 6 : 3, 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (m.kind === 'strider') {
      // Cute chibi lava-striding Strider with floppy purple hair tendrils
      pivotRect(-6, -15, stride * 0.8, -3, 0, 5.5, 15, flash ? '#fff' : '#3a2d36');
      pivotRect(5, -15, -stride * 0.8, -3, 0, 5.5, 15, flash ? '#fff' : '#4a3a45');
      ctx.save();
      ctx.translate(0, -14 + mobBreathe * 0.6 - stepBounce * 0.5);
      this.drawChibiBox(ctx, -13, -18, 26, 20, 6.5, flash ? '#fff' : '#d65a6e', '#591c27', 1.3);
      if (!flash) {
        // White hair tufts on sides
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-15, -14, 4, 7);
        ctx.fillRect(11, -14, 4, 7);
        this.drawCuteEye(ctx, -7, -10, 4, 4, '#24151a', isBlinking);
        this.drawCuteEye(ctx, 3, -10, 4, 4, '#24151a', isBlinking);
        this.drawBlush(ctx, -9.5, -5.5, 3.5, 1.8);
        this.drawBlush(ctx, 6, -5.5, 3.5, 1.8);
      }
      ctx.restore();
    } else if (m.kind === 'magma_cube') {
      // Cute bouncy molten Magma Cube with glowing ember core
      const hopStretch = !m.onGround ? 1.16 : 1;
      ctx.save();
      ctx.scale(1 / hopStretch, hopStretch);
      this.drawChibiBox(ctx, -14, -26, 28, 26, 5.5, flash ? '#fff' : '#3b1510', '#1c0806', 1.5);
      if (!flash) {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-11, -18, 22, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-9, -12, 18, 3);
        this.drawCuteEye(ctx, -7.5, -20, 4.2, 4.2, '#fde047', isBlinking);
        this.drawCuteEye(ctx, 3.5, -20, 4.2, 4.2, '#fde047', isBlinking);
        this.drawBlush(ctx, -10, -15, 3.2, 1.8, 'rgba(255, 160, 40, 0.6)');
        this.drawBlush(ctx, 6.8, -15, 3.2, 1.8, 'rgba(255, 160, 40, 0.6)');
      }
      ctx.restore();
    } else if (m.kind === 'hoglin') {
      // Cute sturdy chibi Hoglin with curved ivory tusks & spiky mohawk
      pivotRect(-11, -13, stride * 0.75, -3, 0, 6.5, 13, flash ? '#fff' : '#9c4c3e');
      pivotRect(9, -13, -stride * 0.75, -3, 0, 6.5, 13, flash ? '#fff' : '#b85c4c');
      ctx.save();
      ctx.translate(0, -stepBounce * 0.6 + mobBreathe * 0.4);
      this.drawChibiBox(ctx, -17, -30, 34, 20, 6, flash ? '#fff' : '#c96857', '#4a1d17', 1.4);
      if (!flash) {
        // Fluffy dark mane
        ctx.fillStyle = '#47251f';
        ctx.fillRect(-10, -34, 20, 5);
        // Snout & curved tusks
        this.drawChibiBox(ctx, 10, -24, 11, 12, 4, '#e08979', '#4a1d17', 1.2);
        ctx.fillStyle = '#fefce8';
        ctx.fillRect(18, -28, 3, 6);
        ctx.fillRect(14, -27, 3, 5);
        this.drawCuteEye(ctx, 4, -25, 3.6, 3.6, '#fef08a', isBlinking);
        this.drawBlush(ctx, 3, -19, 3.6, 2);
      }
      ctx.restore();
    } else if (m.kind === 'zombified_piglin') {
      // Cute chibi Zombified Piglin with mossy green patches & golden sword
      const zpAtk = m.attackAnim ?? 0;
      const swing = zpAtk > 0 ? Math.sin((zpAtk / 0.4) * Math.PI) * 1.15 : 0;
      pivotRect(-2, -18, stride * 0.78, -4, 0, 7.5, 18, flash ? '#fff' : '#7a5248');
      pivotRect(1, -18, -stride * 0.78, -4, 0, 7.5, 18, flash ? '#fff' : '#8c5e52');
      ctx.save();
      ctx.translate(0, -stepBounce * 0.7 + mobBreathe * 0.45);
      this.drawChibiBox(ctx, -9.5, -36, 19, 19, 5, flash ? '#fff' : '#b8857d');
      if (!flash) {
        ctx.fillStyle = '#5c9442';
        ctx.fillRect(-7, -33, 6, 8);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-9, -22, 18, 3);
      }
      ctx.save();
      ctx.translate(3, -33);
      ctx.rotate(-0.45 + swing - stride * 0.35);
      this.drawChibiBox(ctx, -3, 0, 6.5, 15, 2.5, flash ? '#fff' : '#d6978f');
      if (!flash) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, 12, 3, 6);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(2, 10, 14, 4);
      }
      ctx.restore();
      ctx.save();
      ctx.translate(0, -35);
      ctx.rotate(headBob * 0.9);
      pivotRect(-11, -11, -0.3, -4, 0, 5, 9, flash ? '#fff' : '#d99a91');
      this.drawChibiBox(ctx, -11.5, -18, 23, 19, 6, flash ? '#fff' : '#ebb0a7');
      if (!flash) {
        ctx.fillStyle = '#65a349';
        ctx.fillRect(2, -17, 8, 9);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(4, -15, 4, 4);
        this.drawCuteEye(ctx, -5.5, -11, 3.6, 3.6, '#1c1917', isBlinking);
        this.drawCuteEye(ctx, 3.5, -11, 3.6, 3.6, m.angry ? '#ef4444' : '#365314', isBlinking);
        this.drawBlush(ctx, -8, -7, 3.2, 1.6);
      }
      ctx.restore();
      ctx.restore();
    } else if (m.kind === 'pillager' || m.kind === 'vindicator' || m.kind === 'evoker') {
      const atkSwing = (m.attackAnim ?? 0) > 0 ? Math.sin(((m.attackAnim ?? 0) / 0.36) * Math.PI) * 0.92 : 0;
      const isPillager = m.kind === 'pillager';
      const isVindicator = m.kind === 'vindicator';
      const coatMain = isPillager ? '#3f323b' : isVindicator ? '#2d465e' : '#2f1a45';
      const coatDark = isPillager ? '#291f26' : isVindicator ? '#1d2f40' : '#1d0f2d';
      const trimColor = isPillager ? '#a3283d' : isVindicator ? '#64748b' : '#f5c542';
      const accentColor = isPillager ? '#7c3f2c' : isVindicator ? '#94a3b8' : '#34d399';
      ctx.save();
      ctx.translate(0, mobBreathe - stepBounce * 0.58);

      // Flowing back cape / robe tail for richer silhouette
      if (!flash) {
        const capeWave = Math.sin(elapsed * 5.2 + m.id) * 2.2 - stride * 3;
        ctx.fillStyle = coatDark;
        ctx.beginPath();
        ctx.moveTo(-7, -36);
        ctx.lineTo(5, -36);
        ctx.lineTo(9 + capeWave * 0.6, -12);
        ctx.lineTo(-12 + capeWave, -11);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = trimColor;
        ctx.fillRect(-10 + capeWave * 0.85, -14, 17, 2.5);
      }

      // Articulated cuffed boots / legs
      this.drawArticulatedLimb(ctx, -2.5, -15, -stride * 0.78, 0.14, 6.4, 7.8, 7.6, '#272326', '#181517');
      this.drawArticulatedLimb(ctx, 2.5, -15, stride * 0.78, 0.14, 6.4, 7.8, 7.6, '#3f3a3d', '#242022');
      if (!flash) {
        ctx.fillStyle = '#52494d';
        ctx.fillRect(-6, -10.5, 6.5, 2.2);
        ctx.fillRect(0.5, -10.5, 6.5, 2.2);
      }

      // Back arm
      if (m.kind === 'evoker') {
        const castRaise = (m.attackAnim ?? 0) > 0 ? -2.35 + Math.sin(elapsed * 20) * 0.25 : -0.35;
        this.drawArticulatedLimb(ctx, -4, -33, castRaise, -0.35, 5.8, 7.5, 7, coatMain, '#b6bec4');
      } else {
        this.drawArticulatedLimb(ctx, -4, -33, -stride * 0.45, -0.25, 5.8, 7.5, 7, coatMain, '#b6bec4');
      }

      // Layered Illager tunic / mantle with flared lower coat hem & shoulder pauldrons
      this.drawChibiBox(ctx, -10, -37, 20, 23, 4.5, flash ? '#fff' : coatMain);
      if (!flash) {
        // Vertical waistcoat & ornate front lapels
        ctx.fillStyle = trimColor;
        ctx.fillRect(-4, -36, 8, 21);
        ctx.fillStyle = coatDark;
        ctx.fillRect(-1.5, -36, 3, 21);
        // Shoulder mantle / scarf collar
        ctx.fillStyle = isPillager ? '#5c2635' : isVindicator ? '#3d5a78' : '#4a2370';
        ctx.beginPath();
        ctx.roundRect(-12, -39, 24, 7.5, 3);
        ctx.fill();
        ctx.fillStyle = isPillager ? '#b57b47' : isVindicator ? '#cbd5e1' : '#facc15';
        ctx.fillRect(-10.5, -32.8, 21, 1.8);
        // Detailed belt + gleaming buckle
        ctx.fillStyle = '#29201a';
        ctx.fillRect(-10, -22, 20, 3.6);
        ctx.fillStyle = isPillager ? '#d4a359' : isVindicator ? '#e2e8f0' : '#facc15';
        ctx.fillRect(-3.2, -22.5, 6.4, 4.6);
        ctx.fillStyle = accentColor;
        ctx.fillRect(-1.2, -21.2, 2.4, 2.2);
      }

      // Front arm + detailed weapons (crossbow / iron battle axe / glowing evoker staff)
      ctx.save();
      ctx.translate(4.5, -32.5);
      if (isPillager) {
        ctx.rotate(-0.92 - atkSwing * 0.2);
        this.drawChibiBox(ctx, -3, 0, 6.2, 11.5, 2.5, flash ? '#fff' : coatMain);
        if (!flash) {
          // Detailed timber & steel Illager crossbow with loaded iron bolt
          ctx.fillStyle = '#6b4226';
          ctx.beginPath();
          ctx.roundRect(-1, 6.5, 16, 4.2, 1.5);
          ctx.fill();
          ctx.fillStyle = '#925e34';
          ctx.fillRect(0, 7.2, 12, 1.5);
          ctx.strokeStyle = '#d1d5db';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(9, 8.6, 7.5, -Math.PI * 0.44, Math.PI * 0.44);
          ctx.stroke();
          // Bowstring & bolt tip
          ctx.strokeStyle = '#f1f5f9';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(11, 1.5);
          ctx.lineTo(2.5, 8.6);
          ctx.lineTo(11, 15.7);
          ctx.stroke();
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(3, 7.9, 14, 1.5);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(15.5, 7.2, 3, 3);
        }
      } else if (isVindicator) {
        ctx.rotate(-0.72 - atkSwing * 1.25);
        this.drawChibiBox(ctx, -3, 0, 6.2, 11.5, 2.5, flash ? '#fff' : coatMain);
        if (!flash) {
          // Polished bearded iron battle-axe
          ctx.fillStyle = '#6b4226';
          ctx.fillRect(0.5, 5, 3.6, 16);
          ctx.fillStyle = '#d4a359';
          ctx.fillRect(0, 5.5, 4.6, 2);
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(3.5, 12);
          ctx.lineTo(12, 10);
          ctx.lineTo(13, 21);
          ctx.lineTo(3.5, 18.5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(10.5, 11, 2.4, 9.5);
        }
      } else {
        const castRaise = (m.attackAnim ?? 0) > 0 ? -2.25 - Math.sin(elapsed * 20) * 0.22 : -0.58;
        ctx.rotate(castRaise);
        this.drawChibiBox(ctx, -3, 0, 6.2, 11.5, 2.5, flash ? '#fff' : coatMain);
        if (!flash) {
          // Ornate golden-trimmed dark oak magic staff with floating emerald orb
          ctx.fillStyle = '#3b1f4f';
          ctx.fillRect(0.5, 4, 3.2, 18);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-1, 18.5, 6.2, 2.2);
          const orbPulse = 4.2 + Math.sin(elapsed * 6 + m.id) * 0.8 + ((m.attackAnim ?? 0) > 0 ? 1.8 : 0);
          ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
          ctx.beginPath();
          ctx.arc(2.1, 24.5, orbPulse + 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#34d399';
          ctx.beginPath();
          ctx.arc(2.1, 24.5, orbPulse * 0.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#e9d5ff';
          ctx.beginPath();
          ctx.arc(1.2, 23.4, orbPulse * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Detailed lavender-gray chibi Illager head + layered hood/hat/gold brow band
      ctx.save();
      ctx.translate(0, -39);
      ctx.rotate(headBob * 0.82);
      this.drawChibiBox(ctx, -11.5, -21.5, 23, 21.5, 5.5, flash ? '#fff' : '#b7c1c9');
      if (!flash) {
        if (isPillager) {
          // Layered Pillager bandit cowl & crimson trim
          ctx.fillStyle = '#3b2e37';
          ctx.beginPath();
          ctx.roundRect(-13, -24.5, 26, 10.5, 4.5);
          ctx.fill();
          ctx.fillStyle = '#a3283d';
          ctx.fillRect(-12, -16.5, 24, 2.2);
          ctx.fillStyle = '#52404c';
          ctx.fillRect(-13, -22, 4, 11);
          ctx.fillRect(9, -22, 4, 11);
        } else if (m.kind === 'evoker') {
          // Regal deep-violet hood with gold diadem & amethyst jewel
          ctx.fillStyle = '#3b1566';
          ctx.beginPath();
          ctx.roundRect(-12.5, -25, 25, 10, 4);
          ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-11.8, -17.5, 23.6, 2.5);
          ctx.fillStyle = '#34d399';
          ctx.beginPath();
          ctx.arc(0, -16.3, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Vindicator stern brow band & brushed iron clasp
          ctx.fillStyle = '#23384d';
          ctx.beginPath();
          ctx.roundRect(-12, -23.5, 24, 8, 3.5);
          ctx.fill();
          ctx.fillStyle = '#64748b';
          ctx.fillRect(-11.5, -17.2, 23, 2);
        }

        // Angled expressive unibrow & glowing emerald/sky chibi eyes
        this.drawCuteEye(ctx, -5, -11.5, 3.7, 3.9, isVindicator ? '#0ea5e9' : '#10b981', isBlinking);
        this.drawCuteEye(ctx, 4.8, -11.5, 3.7, 3.9, isVindicator ? '#0ea5e9' : '#10b981', isBlinking);
        ctx.fillStyle = '#27303a';
        ctx.save();
        ctx.translate(-5.2, -15.2);
        ctx.rotate(0.22);
        ctx.fillRect(-3.6, -1.2, 7.2, 2.4);
        ctx.restore();
        ctx.save();
        ctx.translate(5.0, -15.2);
        ctx.rotate(-0.22);
        ctx.fillRect(-3.6, -1.2, 7.2, 2.4);
        ctx.restore();

        // Characteristic sculpted Illager nose + subtle cheek blush & smirk
        ctx.fillStyle = '#9aa4ad';
        ctx.beginPath();
        ctx.roundRect(-2.1, -10.5, 4.4, 6.2, 1.5);
        ctx.fill();
        ctx.fillStyle = '#7c8691';
        ctx.fillRect(-1.5, -6, 3.2, 1.6);
        ctx.fillStyle = '#475569';
        ctx.fillRect(-4.2, -4, 8.4, 1.3);
        this.drawBlush(ctx, -7.5, -6.5, 2.6, 1.3);
        this.drawBlush(ctx, 7.5, -6.5, 2.6, 1.3);
      }
      ctx.restore();
      ctx.restore();
    }

    // Burning flame overlay at dawn
    if (m.burning && m.deadTimer <= 0) {
      ctx.fillStyle = 'rgba(255, 130, 20, 0.78)';
      ctx.fillRect(-10, -40 - Math.sin(elapsed * 20) * 6, 20, 14);
      ctx.fillStyle = 'rgba(255, 225, 80, 0.85)';
      ctx.fillRect(-6, -34 - Math.cos(elapsed * 24) * 5, 12, 10);
    }

    ctx.restore();

    // Hostile/injured mob HP bar & underwater ripple/bubbles/oxygen pips
    if (m.deadTimer <= 0 && m.inWater) {
      ctx.save();
      ctx.strokeStyle = 'rgba(176, 232, 255, 0.7)';
      ctx.lineWidth = 2;
      const rw = Math.max(12, m.w * ts * 0.55) + Math.sin(elapsed * 6 + m.id) * 3;
      const ry = sy - Math.min(20, m.h * ts * 0.35);
      ctx.beginPath();
      ctx.moveTo(sx - rw, ry);
      ctx.lineTo(sx + rw, ry);
      ctx.stroke();
      if (m.headInWater) {
        for (let bi = 0; bi < 2; bi++) {
          const rise = (elapsed * 22 + m.id * 7 + bi * 14) % 30;
          const bx = sx + Math.sin(elapsed * 4 + m.id + bi * 2) * 9;
          const by = sy - m.h * ts * 0.68 - rise;
          ctx.fillStyle = 'rgba(198, 242, 255, 0.82)';
          ctx.fillRect(bx - 2, by - 2, 4, 4);
        }
      }
      ctx.restore();
    }

    if (m.deadTimer <= 0 && m.hp < m.maxHp) {
      const bw = 32;
      const bh = 5;
      const by = sy - m.h * ts - 12;
      ctx.fillStyle = '#1c1814';
      ctx.fillRect(sx - bw / 2 - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = m.kind === 'iron_golem' ? '#58c96b' : '#d9382e';
      ctx.fillRect(sx - bw / 2, by, Math.round(bw * Math.max(0, m.hp / m.maxHp)), bh);
    }

    // Minecraft-style blue oxygen bubbles above any mob losing breath underwater (skip aquatic species & golems)
    const maxOx = m.maxOxygen ?? 10;
    const ox = m.oxygen ?? maxOx;
    const canDrownKind =
      m.kind !== 'iron_golem' &&
      m.kind !== 'dolphin' &&
      m.kind !== 'axolotl' &&
      m.kind !== 'turtle' &&
      m.kind !== 'cod' &&
      m.kind !== 'salmon' &&
      m.kind !== 'tropical_fish';
    if (canDrownKind && m.deadTimer <= 0 && (m.headInWater || ox < maxOx - 0.1)) {
      const pips = 5;
      const filled = Math.ceil((ox / maxOx) * pips);
      const totalW = pips * 7 - 1;
      const by = sy - m.h * ts - (m.hp < m.maxHp ? 22 : 13);
      for (let pi = 0; pi < pips; pi++) {
        const px = sx - totalW / 2 + pi * 7;
        ctx.fillStyle = pi < filled ? '#1b4f78' : 'rgba(20, 26, 36, 0.55)';
        ctx.fillRect(px, by, 6, 6);
        if (pi < filled) {
          ctx.fillStyle = '#6bd8ff';
          ctx.fillRect(px + 1, by + 1, 4, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px + 1, by + 1, 2, 2);
        }
      }
    }

    // Love-mode floating hearts for breeding animals
    if (m.deadTimer <= 0 && (m.loveTimer ?? 0) > 0) {
      const floatUp = ((elapsed * 18 + m.id * 5) % 16);
      const hy = sy - m.h * ts - 16 - floatUp;
      const hx = sx + Math.sin(elapsed * 4 + m.id) * 6;
      ctx.fillStyle = '#ff3b78';
      ctx.fillRect(hx - 4, hy, 3, 3);
      ctx.fillRect(hx + 1, hy, 3, 3);
      ctx.fillRect(hx - 3, hy + 2, 6, 3);
      ctx.fillRect(hx - 1, hy + 5, 2, 2);
    }

    // Joyful petting reaction: happy "^ ◡ ^" & floating pink hearts above mob!
    if (isPetHappy) {
      ctx.save();
      const floatUp = ((elapsed * 24 + m.id * 3) % 18);
      const hx = sx + Math.sin(elapsed * 7 + m.id) * 8;
      const hy = sy - m.h * ts - 22 - floatUp;
      ctx.fillStyle = '#ff4d79';
      ctx.fillRect(hx - 5, hy, 3.5, 3.5);
      ctx.fillRect(hx + 1.5, hy, 3.5, 3.5);
      ctx.fillRect(hx - 3.5, hy + 2, 7, 3.5);
      ctx.fillRect(hx - 1, hy + 5.5, 2, 2);

      const hx2 = sx - Math.cos(elapsed * 6 + m.id) * 11;
      const hy2 = sy - m.h * ts - 14 - ((floatUp + 9) % 18);
      ctx.fillStyle = '#ff9ebb';
      ctx.fillRect(hx2 - 3, hy2, 2.5, 2.5);
      ctx.fillRect(hx2 + 0.5, hy2, 2.5, 2.5);
      ctx.fillRect(hx2 - 2, hy2 + 1.5, 4, 2.5);

      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe4ef';
      ctx.fillText('^ ◡ ^', sx, sy - m.h * ts - 10);
      ctx.restore();
    }

    // Universal floating sleepy "z Z" above all sleeping animals (villagers handle Zzz separately)
    if (m.deadTimer <= 0 && m.sleeping) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px "Chakra Petch", sans-serif';
      const drift = (elapsed * 12 + m.id * 7) % 20;
      const alpha = Math.max(0.25, 1 - drift / 20);
      ctx.fillStyle = `rgba(219, 234, 254, ${alpha.toFixed(2)})`;
      ctx.fillText('z Z', sx + Math.sin(elapsed * 2.1 + m.id) * 5, sy - m.h * ts - 6 - drift);
      ctx.restore();
    }

    // Tamed pet heart badge & nearby [F] interact/tame prompt
    if (m.deadTimer <= 0 && TAME_CONFIG[m.kind]) {
      if (m.tamed) {
        const hy = sy - m.h * ts - (m.hp < m.maxHp ? 24 : 16);
        ctx.fillStyle = '#ff4d79';
        ctx.fillRect(sx - 4, hy, 3, 3);
        ctx.fillRect(sx + 1, hy, 3, 3);
        ctx.fillRect(sx - 3, hy + 2, 6, 3);
        ctx.fillRect(sx - 1, hy + 5, 2, 2);
      }
      if (isNearbyTame) {
        ctx.save();
        ctx.font = 'bold 10px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        const cfg = TAME_CONFIG[m.kind]!;
        const favNames = cfg.items
          .slice(0, 2)
          .map((id) => ITEM_DEFS[id]?.name ?? id)
          .join(' / ');
        const txt = m.tamed
          ? `Chạm / [F] ${m.sitting ? 'Đi theo' : 'Ngồi chờ'}`
          : `[F] / Chạm (${favNames}) thuần hoá ${getMobDisplayName(m.kind)}`;
        const tw = Math.max(96, Math.ceil(ctx.measureText(txt).width) + 14);
        const py = sy - m.h * ts - (m.tamed ? 38 : 26);
        ctx.fillStyle = 'rgba(24, 19, 15, 0.88)';
        ctx.fillRect(sx - tw / 2, py, tw, 18);
        ctx.strokeStyle = cfg.collar;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx - tw / 2, py, tw, 18);
        ctx.fillStyle = '#fff5cc';
        ctx.fillText(txt, sx, py + 12.5);
        ctx.restore();
      }
    }
  }

  renderMinimap(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    world: WorldData,
    player: PlayerState,
    mobs: MobEntity[],
    dimension: DimensionId = 'overworld'
  ) {
    ctx.fillStyle = dimension === 'nether' ? '#24090d' : '#161b26';
    ctx.fillRect(0, 0, w, h);

    const viewRangeX = 56;
    const viewRangeY = 30;
    const startX = Math.max(0, Math.min(world.width - viewRangeX * 2, Math.floor(player.x) - viewRangeX));
    const startY = Math.max(0, Math.min(WORLD_H - viewRangeY * 2, Math.floor(player.y) - viewRangeY));
    const sx = w / (viewRangeX * 2);
    const sy = h / (viewRangeY * 2);

    const tileColors: Partial<Record<BlockId, string>> = {
      [BlockId.GRASS]: '#5d9c3b',
      [BlockId.SNOW_GRASS]: '#dce6eb',
      [BlockId.FENCE]: '#9e723d',
      [BlockId.TNT]: '#c43227',
      [BlockId.IRON_BLOCK]: '#d4d8dc',
      [BlockId.GOLD_BLOCK]: '#f5c52b',
      [BlockId.DIAMOND_BLOCK]: '#35d9e3',
      [BlockId.EMERALD_BLOCK]: '#1bb859',
      [BlockId.COAL_BLOCK]: '#242629',
      [BlockId.COPPER_BLOCK]: '#c96b38',
      [BlockId.LAPIS_BLOCK]: '#244cb5',
      [BlockId.REDSTONE_BLOCK]: '#cf1f1f',
      [BlockId.DIRT]: '#7a5539',
      [BlockId.STONE]: '#757678',
      [BlockId.COBBLESTONE]: '#636468',
      [BlockId.BEDROCK]: '#1f1f1f',
      [BlockId.SAND]: '#d6c58f',
      [BlockId.WATER]: '#327ed1',
      [BlockId.LAVA]: '#eb6317',
      [BlockId.OAK_LOG]: '#694a2c',
      [BlockId.OAK_LEAVES]: '#3c7a26',
      [BlockId.BIRCH_LOG]: '#e6e2d5',
      [BlockId.BIRCH_LEAVES]: '#59a130',
      [BlockId.SPRUCE_LOG]: '#3d2714',
      [BlockId.SPRUCE_LEAVES]: '#1e4f2d',
      [BlockId.ACACIA_LOG]: '#69645d',
      [BlockId.ACACIA_LEAVES]: '#5c8526',
      [BlockId.BERRY_BUSH]: '#b82538',
      [BlockId.CARROT_CROP]: '#e6781c',
      [BlockId.POTATO_CROP]: '#82b546',
      [BlockId.MELON_BLOCK]: '#5ca82e',
      [BlockId.OAK_PLANKS]: '#b3864b',
      [BlockId.COAL_ORE]: '#2b2d30',
      [BlockId.IRON_ORE]: '#d4b292',
      [BlockId.GOLD_ORE]: '#f5c52b',
      [BlockId.DIAMOND_ORE]: '#28d7e0',
      [BlockId.EMERALD_ORE]: '#19b859',
      [BlockId.REDSTONE_ORE]: '#d91e1e',
      [BlockId.LAPIS_ORE]: '#2552b8',
      [BlockId.NETHER_PORTAL]: '#9b34eb',
      [BlockId.NETHERRACK]: '#6b2929',
      [BlockId.SOUL_SAND]: '#4a382c',
      [BlockId.GLOWSTONE]: '#f0c967',
      [BlockId.CRYING_OBSIDIAN]: '#6f29c7',
      [BlockId.MAGMA_BLOCK]: '#c44212',
      [BlockId.NETHER_BRICK]: '#3b2126',
      [BlockId.QUARTZ_BLOCK]: '#ede9e1',
      [BlockId.END_STONE]: '#dbdca6',
      [BlockId.END_PORTAL_FRAME]: '#2d6e61',
      [BlockId.END_PORTAL]: '#27d9b8',
      [BlockId.CHERRY_LOG]: '#472834',
      [BlockId.CHERRY_LEAVES]: '#f29bc1',
      [BlockId.DARK_OAK_LOG]: '#3b2714',
      [BlockId.DARK_OAK_LEAVES]: '#2d571e',
      [BlockId.MANGROVE_LOG]: '#5e3828',
      [BlockId.MANGROVE_LEAVES]: '#477829',
      [BlockId.TERRACOTTA]: '#995e43',
      [BlockId.RED_TERRACOTTA]: '#8f3d2e',
      [BlockId.ORANGE_TERRACOTTA]: '#a65428',
      [BlockId.YELLOW_TERRACOTTA]: '#b8892a',
      [BlockId.BLUE_TERRACOTTA]: '#4a527a',
      [BlockId.RED_SAND]: '#be6621',
      [BlockId.MYCELIUM]: '#6f626e',
      [BlockId.MUSHROOM_STEM]: '#cdc6b8',
      [BlockId.RED_MUSHROOM_BLOCK]: '#c42f29',
      [BlockId.BROWN_MUSHROOM_BLOCK]: '#8f6948',
      [BlockId.PACKED_ICE]: '#8bb8ed',
      [BlockId.SNOW_BLOCK]: '#edf4fa',
      [BlockId.PRISMARINE]: '#55948c',
      [BlockId.SEA_LANTERN]: '#b8ebe6',
      [BlockId.MOSSY_COBBLESTONE]: '#566948',
      [BlockId.STONE_BRICKS]: '#7d8082',
      [BlockId.DEEPSLATE]: '#383b40',
      [BlockId.SCULK]: '#0c3036',
      [BlockId.AMETHYST_BLOCK]: '#8655c7',
      [BlockId.BAMBOO]: '#6ca62e',
      [BlockId.MUD]: '#3b3636',
      [BlockId.CORAL_BLOCK]: '#e05380',
      [BlockId.PODZOL]: '#5c3b1e',
      [BlockId.CAULDRON]: '#3a3d40',
      [BlockId.RAIL]: '#9aa0a6',
      [BlockId.MELON_STEM]: '#6cd442',
      [BlockId.HAY_BALE]: '#d9a834',
    };

    const worldW = world.width || WORLD_W;
    const worldH = world.height || WORLD_H;
    for (let ty = startY; ty < startY + viewRangeY * 2; ty += 2) {
      if (ty < 0 || ty >= worldH) continue;
      for (let tx = startX; tx < startX + viewRangeX * 2; tx += 2) {
        if (tx < 0 || tx >= worldW) continue;
        const b = (world.tiles[ty * worldW + tx] ?? BlockId.AIR) as BlockId;
        const col = tileColors[b];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect((tx - startX) * sx, (ty - startY) * sy, sx * 2 + 0.5, sy * 2 + 0.5);
      }
    }

    // Villagers (green), hostiles (red)
    for (const m of mobs) {
      if (m.deadTimer > 0) continue;
      const mx = (m.x - startX) * sx;
      const my = (m.y - startY) * sy;
      if (mx < 0 || mx > w || my < 0 || my > h) continue;
      if (m.kind === 'villager') {
        ctx.fillStyle = '#4ef58e';
        ctx.fillRect(mx - 1.5, my - 2, 3, 3);
      } else if (m.kind === 'iron_golem') {
        ctx.fillStyle = '#e6eef5';
        ctx.fillRect(mx - 2, my - 3, 4, 4);
      } else if (m.hostile) {
        ctx.fillStyle = '#ff5247';
        ctx.fillRect(mx - 1.5, my - 2, 3, 3);
      }
    }

    // Village beacon in Overworld
    if (dimension === 'overworld') {
      const vx = Math.max(4, Math.min(w - 4, (world.villageX - startX) * sx));
      const vy = Math.max(4, Math.min(h - 4, (world.villageY - startY) * sy));
      ctx.strokeStyle = '#ffd659';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(vx - 3, vy - 3, 6, 6);
    }

    // Player marker
    const px = (player.x - startX) * sx;
    const py = (player.y - startY) * sy;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
    ctx.fillStyle = '#25878f';
    ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
  }

  private drawBearFoodCaches(
    ctx: CanvasRenderingContext2D,
    caches: BearCacheEntry[],
    ox: number,
    oy: number,
    ts: number,
    w: number,
    h: number,
    elapsed: number
  ) {
    for (const cache of caches) {
      const sx = ox + cache.x * ts;
      const sy = oy + cache.y * ts;
      if (sx < -ts * 4 || sx > w + ts * 4 || sy < -ts * 4 || sy > h + ts * 4) continue;

      ctx.save();
      // Cozy frosted snow cavern arch & icy rim behind the polar bear's food cache
      const archW = ts * 1.65;
      const archH = ts * 1.22;
      ctx.fillStyle = 'rgba(205, 232, 255, 0.92)';
      ctx.beginPath();
      ctx.ellipse(sx, sy - archH * 0.1, archW * 0.64, archH * 0.58, 0, Math.PI, 0);
      ctx.lineTo(sx + archW * 0.64, sy);
      ctx.lineTo(sx - archW * 0.64, sy);
      ctx.closePath();
      ctx.fill();

      // Frosted snow lip highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy - archH * 0.1, archW * 0.62, archH * 0.56, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();

      // Deep sheltered den interior
      ctx.fillStyle = 'rgba(30, 54, 82, 0.82)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, archW * 0.38, archH * 0.44, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      // Stockpiled winter foods stacked neatly next to the den
      const count = Math.max(0, Math.min(8, cache.count));
      if (count > 0) {
        // Snowy cushion rim under winter food pile
        ctx.fillStyle = 'rgba(235, 247, 255, 0.94)';
        ctx.beginPath();
        ctx.ellipse(sx + ts * 0.62, sy - 2, ts * 0.62, ts * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < count; i++) {
          const row = Math.floor(i / 3);
          const col = i % 3;
          const fx = sx + ts * (0.28 + col * 0.26 + (row % 2) * 0.09);
          const fy = sy - 5.5 - row * 5.2;
          const foodKind = i % 3;
          if (foodKind === 0 || (cache.foodId === 'raw_fish' && foodKind === 1)) {
            // Plump frosted salmon / arctic cod
            ctx.fillStyle = foodKind === 0 ? '#7fc9ed' : '#f29c7c';
            ctx.beginPath();
            ctx.ellipse(fx, fy, 5.2, 2.6, -0.14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = foodKind === 0 ? '#4d92bd' : '#c96244';
            ctx.beginPath();
            ctx.moveTo(fx - 4.8, fy);
            ctx.lineTo(fx - 7.8, fy - 2.3);
            ctx.lineTo(fx - 7.8, fy + 2.3);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#f0faff';
            ctx.fillRect(fx, fy - 1.1, 2.8, 1.2);
            ctx.fillStyle = '#1d2b38';
            ctx.fillRect(fx + 2.6, fy - 0.7, 1.1, 1.1);
          } else {
            // Crimson winter berries & golden honeycomb bites
            ctx.fillStyle = '#be123c';
            ctx.beginPath();
            ctx.arc(fx, fy + 0.5, 3.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fb7185';
            ctx.beginPath();
            ctx.arc(fx - 0.4, fy - 0.2, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff1f2';
            ctx.fillRect(fx - 1.2, fy - 1.5, 1.3, 1.3);
          }
        }

        // Subtle icy sparkle over the bear's winter food cache
        const tw = 0.45 + Math.sin(elapsed * 2.4 + cache.x) * 0.4;
        ctx.fillStyle = `rgba(224, 247, 255, ${tw.toFixed(2)})`;
        ctx.fillRect(sx + ts * 0.56, sy - 17 - (count > 3 ? 5 : 0), 2.5, 2.5);
      }
      ctx.restore();
    }
  }

  private getCachedFireflySurfaceY(world: WorldData, tx: number): number {
    const worldW = world.width || WORLD_W;
    const worldH = world.height || WORLD_H;
    const clampedX = Math.max(0, Math.min(worldW - 1, tx));
    const cached = this.fireflySurfCache.get(clampedX);
    if (cached !== undefined) return cached;
    let surfY = 48;
    for (let ty = 14; ty < worldH - 4; ty++) {
      const b = world.tiles[ty * worldW + clampedX] as BlockId;
      if (b !== BlockId.AIR && !BLOCK_DEFS[b]?.replaceable) {
        surfY = ty;
        break;
      }
    }
    this.fireflySurfCache.set(clampedX, surfY);
    return surfY;
  }

  private drawWorldNightFireflies(
    ctx: CanvasRenderingContext2D,
    world: WorldData,
    ox: number,
    oy: number,
    ts: number,
    minX: number,
    maxX: number,
    daylight: number,
    season: Season,
    elapsed: number,
    shelterFactor: number
  ) {
    const nightWeight = Math.max(0, Math.min(1, (0.48 - daylight) / 0.28));
    if (nightWeight <= 0.02) return;
    const outdoorFade = Math.max(0.28, 1 - shelterFactor * 0.62);
    const glow = this.getFireflyGlow();
    const worldW = world.width || WORLD_W;

    // Reset cache only when switching world or resizing chunk edge
    if (this.fireflyCacheWorldRef !== world || this.fireflyCacheWorldW !== worldW) {
      this.fireflyCacheWorldRef = world;
      this.fireflyCacheWorldW = worldW;
      this.fireflySurfCache.clear();
    }

    const startTx = Math.max(1, Math.floor(minX) - 2);
    const endTx = Math.min(worldW - 2, Math.ceil(maxX) + 2);
    const rand01 = (seed: number) => {
      const v = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
      return v - Math.floor(v);
    };

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Stationary world-anchored fireflies: fixed (wx, wy) per column, twinkling smoothly in place
    for (let tx = startTx; tx <= endTx; tx++) {
      const biome = world.biomes[tx] ?? 'plains';
      const density = getFireflyDensityForBiome(biome, season);
      if (density <= 0) continue;

      const surfY = this.getCachedFireflySurfaceY(world, tx);
      for (let sub = 0; sub < 2; sub++) {
        const seedBase = tx * 131 + sub * 977;
        const spawnRoll = rand01(seedBase + 1);
        if (spawnRoll > density * 0.55) continue;

        // Completely stationary world coordinates (no elapsed/dt drift or oscillation!)
        const fx = tx + 0.12 + rand01(seedBase + 2) * 0.76;
        const fy = surfY - (0.9 + rand01(seedBase + 3) * 6.2);
        const sx = ox + fx * ts;
        const sy = oy + fy * ts;

        const phase = rand01(seedBase + 4) * Math.PI * 2;
        const twinkleFreq = 1.6 + rand01(seedBase + 5) * 2.1;
        const twinkle = 0.45 + 0.55 * Math.sin(elapsed * twinkleFreq + phase);
        const alpha = (0.34 + twinkle * 0.66) * nightWeight * outdoorFade;
        if (alpha <= 0.04) continue;

        const sizeScale = 0.85 + rand01(seedBase + 6) * 0.65;
        const palette = (tx + sub) % 3;
        const glowSize = (12 + twinkle * 10) * sizeScale * (ts / 32);
        ctx.globalAlpha = alpha * 0.82;
        ctx.drawImage(glow, sx - glowSize * 0.5, sy - glowSize * 0.5, glowSize, glowSize);

        ctx.globalAlpha = Math.min(1, alpha * 1.15);
        ctx.fillStyle = palette === 0 ? '#fde68a' : palette === 1 ? '#d9f99d' : '#fef08a';
        ctx.beginPath();
        ctx.arc(sx, sy, (1.25 + twinkle * 0.95) * sizeScale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawTeaTableOverlay(
    ctx: CanvasRenderingContext2D,
    bot: AiBotState,
    ox: number,
    oy: number,
    ts: number,
    elapsed: number
  ) {
    const tableX = bot.teaTableX ?? ((bot.teaSeatX ?? bot.x) + (bot.teaPlayerSeatX ?? bot.x)) * 0.5;
    const tableY = bot.teaTableY ?? ((bot.teaSeatY ?? bot.y) + (bot.teaPlayerSeatY ?? bot.y)) * 0.5;
    const tx = ox + tableX * ts;
    const ty = oy + (tableY - 0.88) * ts;

    ctx.save();
    // Tiny porcelain teapot centered on table
    ctx.fillStyle = '#fff9eb';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(tx, ty - 4, 7.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(tx, ty - 9.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Two ceramic teacups flanking the teapot
    for (const side of [-1, 1]) {
      const cx = tx + side * 12;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(cx - 3.5, ty - 4, 7, 6, [1, 1, 3, 3]);
      ctx.fill();
      ctx.stroke();
      if (bot.teaPhase === 'pouring' || bot.teaPhase === 'sipping') {
        ctx.fillStyle = '#a3e635';
        ctx.fillRect(cx - 2.6, ty - 3.2, 5.2, 1.8);
      }
      if (bot.teaPhase === 'sipping') {
        const sOff = Math.sin(elapsed * 5 + side) * 2;
        ctx.strokeStyle = 'rgba(255,250,235,0.68)';
        ctx.beginPath();
        ctx.moveTo(cx, ty - 6);
        ctx.quadraticCurveTo(cx + sOff, ty - 11, cx - sOff, ty - 16);
        ctx.stroke();
      }
    }

    // Golden pouring tea stream arc during pouring phase
    if (bot.teaPhase === 'pouring') {
      const bx = ox + bot.x * ts;
      const by = oy + (bot.y - 0.92) * ts;
      const streamDir = tx >= bx ? 1 : -1;
      const spoutX = bx + streamDir * ts * 0.42;
      const spoutY = by - ts * 0.14;
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(spoutX, spoutY);
      ctx.quadraticCurveTo((spoutX + tx) * 0.5, Math.min(spoutY, ty) - 8, tx + streamDir * 10, ty - 3);
      ctx.stroke();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // Friendly bobbing chevron invite prompt above the player's empty chair while bot waits
    if (bot.teaPhase === 'waiting_player' && bot.teaPlayerSeatX !== null && bot.teaPlayerSeatX !== undefined) {
      const px = ox + bot.teaPlayerSeatX * ts;
      const py = oy + ((bot.teaPlayerSeatY ?? tableY) - 1.55) * ts + Math.sin(elapsed * 4.5) * 5;
      ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      const label = 'Ngồi đây nè 🍵';
      const bw = Math.max(82, ctx.measureText(label).width + 14);
      ctx.fillStyle = 'rgba(255, 248, 224, 0.95)';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(px - bw / 2, py - 18, bw, 20, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.fillText(label, px, py - 4);
      // Downward chevron arrow
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(px - 6, py + 5);
      ctx.lineTo(px + 6, py + 5);
      ctx.lineTo(px, py + 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSpringTetVillageDecorations(
    ctx: CanvasRenderingContext2D,
    world: WorldData,
    ox: number,
    oy: number,
    ts: number,
    viewW: number,
    elapsed: number
  ) {
    const villages: Array<{ x: number; y: number }> = (world.structures ?? [])
      .filter((s) => s.kind === 'village')
      .map((s) => ({ x: s.x, y: s.y }));
    if (villages.length === 0 && typeof world.villageX === 'number') {
      villages.push({ x: world.villageX, y: world.villageY });
    }

    for (const v of villages) {
      const cx = ox + v.x * ts;
      const halfSpan = 14 * ts;
      if (cx + halfSpan < -80 || cx - halfSpan > viewW + 80) continue;

      const baseY = oy + v.y * ts;
      const poleTopY = baseY - ts * 4.4;
      const leftX = cx - halfSpan * 0.72;
      const rightX = cx + halfSpan * 0.72;

      ctx.save();

      // Bamboo festival poles at village entrance
      for (const px of [leftX, rightX]) {
        ctx.fillStyle = '#4d7c0f';
        ctx.fillRect(px - 3, poleTopY, 6, baseY - poleTopY);
        ctx.fillStyle = '#a3e635';
        ctx.fillRect(px - 1, poleTopY, 2, baseY - poleTopY);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(px, poleTopY - 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Red festive lantern cord sagging softly between bamboo poles
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftX, poleTopY + 6);
      ctx.quadraticCurveTo(cx, poleTopY + ts * 1.15, rightX, poleTopY + 6);
      ctx.stroke();

      // Swaying glowing red & gold Tết lanterns hanging along the cord
      const lanternCount = 7;
      for (let i = 0; i < lanternCount; i++) {
        const u = (i + 0.5) / lanternCount;
        const lx = leftX + (rightX - leftX) * u;
        const sag = 4 * u * (1 - u) * ts * 1.08;
        const ly = poleTopY + 6 + sag;
        const sway = Math.sin(elapsed * 2.4 + i * 0.9) * 3;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(sway * 0.03);
        ctx.fillStyle = 'rgba(255, 190, 90, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 10, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#ef4444';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 10, 8, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-4, 0, 8, 3);
        ctx.fillRect(-3.5, 18.5, 7, 2.5);
        // Gold tassel
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-1, 21, 2, 7);
        ctx.restore();
      }

      // Festive red & gold "CHÚC MỪNG NĂM MỚI" archway banner
      const bannerW = Math.min(220, Math.max(138, halfSpan * 0.95));
      const bannerY = poleTopY - 26;
      ctx.fillStyle = '#b91c1c';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(cx - bannerW / 2, bannerY, bannerW, 24, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🧧 CHÚC MỪNG NĂM MỚI 🧧', cx, bannerY + 15.5);

      // Vertical red Câu Đối scrolls on both poles
      for (const side of [-1, 1]) {
        const sx = side < 0 ? leftX - 18 : rightX + 18;
        ctx.fillStyle = '#b91c1c';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.4;
        ctx.fillRect(sx - 7, poleTopY + 18, 14, ts * 2.2);
        ctx.strokeRect(sx - 7, poleTopY + 18, 14, ts * 2.2);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(sx - 2, poleTopY + 26, 4, 4);
        ctx.fillRect(sx - 2, poleTopY + 38, 4, 4);
        ctx.fillRect(sx - 2, poleTopY + 50, 4, 4);
      }

      // Potted golden Hoa Mai (left) & pink Hoa Đào (right) blossom trees
      const drawPottedBlossom = (px: number, blossom: string, hi: string) => {
        ctx.fillStyle = '#9a3412';
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px - 10, baseY - 16);
        ctx.lineTo(px + 10, baseY - 16);
        ctx.lineTo(px + 7, baseY);
        ctx.lineTo(px - 7, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#5c3a21';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px, baseY - 15);
        ctx.quadraticCurveTo(px - 4, baseY - 34, px + 2, baseY - 52);
        ctx.stroke();
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px - 2, baseY - 34);
        ctx.lineTo(px - 14, baseY - 46);
        ctx.moveTo(px + 1, baseY - 38);
        ctx.lineTo(px + 15, baseY - 48);
        ctx.stroke();

        const pts = [
          [0, -54],
          [-13, -46],
          [14, -48],
          [-8, -36],
          [9, -38],
          [-18, -40],
          [18, -42],
        ];
        for (const [dx, dy] of pts) {
          ctx.fillStyle = blossom;
          ctx.beginPath();
          ctx.arc(px + dx, baseY + dy, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = hi;
          ctx.beginPath();
          ctx.arc(px + dx - 1.5, baseY + dy - 1.5, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      drawPottedBlossom(leftX + ts * 0.85, '#facc15', '#fef9c3');
      drawPottedBlossom(rightX - ts * 0.85, '#f472b6', '#fce7f3');

      ctx.restore();
    }
  }

  private drawSpringFireworks(
    ctx: CanvasRenderingContext2D,
    fireworks: NonNullable<RenderContextState['springFireworks']>,
    ox: number,
    oy: number,
    ts: number
  ) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const fw of fireworks) {
      if (!fw.burst) {
        const rx = ox + fw.x * ts;
        const ry = oy + fw.y * ts;
        ctx.fillStyle = '#fff9db';
        ctx.beginPath();
        ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = fw.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - fw.vx * 2.2, ry + 18);
        ctx.stroke();
      } else {
        const fade = Math.max(0, 1 - fw.age / Math.max(0.01, fw.maxAge));
        ctx.globalAlpha = fade;
        const bx = ox + fw.x * ts;
        const by = oy + fw.y * ts;
        if (fw.age < 0.25) {
          const glowR = (1 - fw.age / 0.25) * 44;
          ctx.fillStyle = fw.color;
          ctx.beginPath();
          ctx.arc(bx, by, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const spk of fw.sparks) {
          const sx = ox + spk.x * ts;
          const sy = oy + spk.y * ts;
          ctx.fillStyle = spk.color;
          ctx.beginPath();
          ctx.arc(sx, sy, spk.size * (0.4 + 0.6 * fade), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = spk.color;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - spk.vx * 2.4, sy - spk.vy * 2.4);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  private drawFlyingKite(
    ctx: CanvasRenderingContext2D,
    anchorX: number,
    anchorY: number,
    facing: 1 | -1,
    elapsed: number,
    seed: number,
    colors: string[],
    heightScale = 1.0
  ) {
    const hs = Math.max(0.35, Math.min(2.4, heightScale));
    const swayX = Math.sin(elapsed * 1.9 + seed) * (10 + hs * 5);
    const swayY = Math.cos(elapsed * 2.5 + seed * 1.3) * (5 + hs * 3);
    const kx = anchorX + facing * (46 + hs * 30) + swayX;
    const ky = anchorY - (56 + hs * 68) + swayY;
    const tilt = facing * 0.24 + Math.sin(elapsed * 2.4 + seed) * 0.14;

    ctx.save();
    // Sagging kite string curved gently by the breeze
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY);
    const midX = (anchorX + kx) * 0.5 - facing * (8 + hs * 6);
    const midY = (anchorY + ky) * 0.5 + (12 + hs * 8) + Math.sin(elapsed * 3.1 + seed) * 4;
    ctx.quadraticCurveTo(midX, midY, kx, ky + 6);
    ctx.stroke();

    // Diamond kite body
    ctx.translate(kx, ky);
    ctx.rotate(tilt);
    const c0 = colors[0] ?? '#ef4444';
    const c1 = colors[1] ?? '#facc15';
    const c2 = colors[2] ?? '#38bdf8';
    const c3 = colors[3] ?? '#4ade80';

    // 4 colorful quadrants
    ctx.fillStyle = c0;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(-14, -2);
    ctx.lineTo(0, -2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(14, -2);
    ctx.lineTo(0, -2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(-14, -2);
    ctx.lineTo(0, -2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = c3;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(14, -2);
    ctx.lineTo(0, -2);
    ctx.closePath();
    ctx.fill();

    // Crisp outline & wooden cross spars
    ctx.strokeStyle = '#1f1620';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(14, -2);
    ctx.lineTo(0, 18);
    ctx.lineTo(-14, -2);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = '#785028';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 18);
    ctx.moveTo(-14, -2);
    ctx.lineTo(14, -2);
    ctx.stroke();

    // Flowing animated ribbon tail with little bows
    ctx.strokeStyle = '#fff7ed';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    const tailPoints: Array<{ x: number; y: number }> = [];
    for (let i = 1; i <= 5; i++) {
      const tx = Math.sin(elapsed * 6.2 + seed + i * 0.9) * (4 + i * 2.1);
      const ty = 18 + i * 8;
      tailPoints.push({ x: tx, y: ty });
      ctx.lineTo(tx, ty);
    }
    ctx.stroke();

    for (let i = 0; i < tailPoints.length; i++) {
      const pt = tailPoints[i];
      ctx.fillStyle = colors[i % colors.length] ?? '#f472b6';
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - 4.5, pt.y - 2.6);
      ctx.lineTo(pt.x - 4.5, pt.y + 2.6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x + 4.5, pt.y - 2.6);
      ctx.lineTo(pt.x + 4.5, pt.y + 2.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

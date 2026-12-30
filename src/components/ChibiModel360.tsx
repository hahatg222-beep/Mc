import { useEffect, useRef, useState } from 'react';
import { RotateCcw, RotateCw } from 'lucide-react';
import { CharacterAppearance, normalizeCharacterAppearance } from '../game/types';
import { BoxFaceName, computeDragYawDelta, normalizeYawDeg, rotatePointX, rotatePointY, Vec3 } from '../game/uiModels';

interface ChibiModel360Props {
  appearance: CharacterAppearance;
  label?: string;
}

interface BoxColors {
  front: string;
  back: string;
  left: string;
  right: string;
  top: string;
  bottom: string;
}

interface FaceQuad {
  face: BoxFaceName;
  pts: Array<{ x: number; y: number }>;
  depth: number;
  color: string;
  uAxis: Vec3;
  vAxis: Vec3;
  origin: Vec3;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((num & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

function makeBoxColors(base: string): BoxColors {
  return {
    front: base,
    back: shadeHex(base, 0.86),
    left: shadeHex(base, 0.78),
    right: shadeHex(base, 0.92),
    top: shadeHex(base, 1.08),
    bottom: shadeHex(base, 0.65),
  };
}

function buildRotatedBoxFaces(
  center: Vec3,
  size: Vec3,
  yawRad: number,
  pitchRad: number,
  colors: BoxColors,
  pivot?: Vec3,
  localRotX = 0,
  localRotZ = 0
): FaceQuad[] {
  const hx = size.x / 2;
  const hy = size.y / 2;
  const hz = size.z / 2;

  const xf = (p: Vec3): Vec3 => {
    let v = { x: p.x, y: p.y, z: p.z };
    if (localRotX !== 0) v = rotatePointX(v, localRotX);
    if (localRotZ !== 0) {
      const c = Math.cos(localRotZ);
      const s = Math.sin(localRotZ);
      v = { x: v.x * c - v.y * s, y: v.x * s + v.y * c, z: v.z };
    }
    const world = {
      x: v.x + center.x + (pivot ? pivot.x : 0),
      y: v.y + center.y + (pivot ? pivot.y : 0),
      z: v.z + center.z + (pivot ? pivot.z : 0),
    };
    return rotatePointX(rotatePointY(world, yawRad), pitchRad);
  };

  const corners: Vec3[] = [
    xf({ x: -hx, y: -hy, z: hz }), // 0: front-top-left
    xf({ x: hx, y: -hy, z: hz }), // 1: front-top-right
    xf({ x: hx, y: hy, z: hz }), // 2: front-bottom-right
    xf({ x: -hx, y: hy, z: hz }), // 3: front-bottom-left
    xf({ x: -hx, y: -hy, z: -hz }), // 4: back-top-left
    xf({ x: hx, y: -hy, z: -hz }), // 5: back-top-right
    xf({ x: hx, y: hy, z: -hz }), // 6: back-bottom-right
    xf({ x: -hx, y: hy, z: -hz }), // 7: back-bottom-left
  ];

  const defs: Array<{ face: BoxFaceName; idx: [number, number, number, number]; color: string }> = [
    { face: 'front', idx: [0, 1, 2, 3], color: colors.front },
    { face: 'back', idx: [5, 4, 7, 6], color: colors.back },
    { face: 'right', idx: [1, 5, 6, 2], color: colors.right },
    { face: 'left', idx: [4, 0, 3, 7], color: colors.left },
    { face: 'top', idx: [4, 5, 1, 0], color: colors.top },
    { face: 'bottom', idx: [3, 2, 6, 7], color: colors.bottom },
  ];

  const quads: FaceQuad[] = [];
  for (const d of defs) {
    const p0 = corners[d.idx[0]];
    const p1 = corners[d.idx[1]];
    const p2 = corners[d.idx[2]];
    const p3 = corners[d.idx[3]];
    const ux = p1.x - p0.x;
    const uy = p1.y - p0.y;
    const vx = p3.x - p0.x;
    const vy = p3.y - p0.y;
    // Screen-space cross product (y points down -> clockwise winding has cross < 0 when facing viewer)
    const crossZ = ux * vy - uy * vx;
    if (crossZ <= 0.01) continue;
    const depth = (p0.z + p1.z + p2.z + p3.z) / 4;
    quads.push({
      face: d.face,
      pts: [p0, p1, p2, p3].map((p) => ({ x: p.x, y: p.y })),
      depth,
      color: d.color,
      origin: p0,
      uAxis: { x: p1.x - p0.x, y: p1.y - p0.y, z: p1.z - p0.z },
      vAxis: { x: p3.x - p0.x, y: p3.y - p0.y, z: p3.z - p0.z },
    });
  }
  return quads;
}

function drawQuad(
  ctx: CanvasRenderingContext2D,
  q: FaceQuad,
  cx: number,
  cy: number,
  scale: number,
  stroke = '#181414'
) {
  ctx.beginPath();
  ctx.moveTo(cx + q.pts[0].x * scale, cy + q.pts[0].y * scale);
  for (let i = 1; i < q.pts.length; i++) {
    ctx.lineTo(cx + q.pts[i].x * scale, cy + q.pts[i].y * scale);
  }
  ctx.closePath();
  ctx.fillStyle = q.color;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function drawSubRectOnQuad(
  ctx: CanvasRenderingContext2D,
  q: FaceQuad,
  cx: number,
  cy: number,
  scale: number,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  color: string
) {
  const pt = (u: number, v: number) => ({
    x: cx + (q.origin.x + q.uAxis.x * u + q.vAxis.x * v) * scale,
    y: cy + (q.origin.y + q.uAxis.y * u + q.vAxis.y * v) * scale,
  });
  const a = pt(u0, v0);
  const b = pt(u1, v0);
  const c = pt(u1, v1);
  const d = pt(u0, v1);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function ChibiModel360({ appearance, label }: ChibiModel360Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [yawDeg, setYawDeg] = useState(22);
  const yawRef = useRef(22);
  const velRef = useRef(0);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const appearanceRef = useRef(normalizeCharacterAppearance(appearance));
  appearanceRef.current = normalizeCharacterAppearance(appearance);

  useEffect(() => {
    let raf = 0;
    let lastNow = performance.now();

    const renderLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      if (!draggingRef.current && Math.abs(velRef.current) > 0.4) {
        yawRef.current = normalizeYawDeg(yawRef.current + velRef.current * dt);
        velRef.current *= Math.pow(0.03, dt);
        if (Math.abs(velRef.current) <= 0.4) velRef.current = 0;
        setYawDeg(Math.round(yawRef.current));
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const app = appearanceRef.current;
          const t = now / 1000;
          const yawRad = (yawRef.current * Math.PI) / 180;
          const pitchRad = (-10 * Math.PI) / 180;
          const breathe = Math.sin(t * 2.5) * 0.34;
          const armIdle = Math.sin(t * 2.5) * 0.14;
          const headTilt = Math.sin(t * 1.85) * 0.055;
          const blinkPhase = t % 3.4;
          const isBlinking = blinkPhase > 3.22;

          const cx = w / 2;
          const cy = h * 0.56;
          const scale = Math.min(w, h) * 0.032;

          // Soft pastel ground aura & pedestal shadow
          ctx.save();
          const shadowGrad = ctx.createRadialGradient(
            cx,
            cy + 19.2 * scale,
            2 * scale,
            cx,
            cy + 19.2 * scale,
            11.5 * scale
          );
          shadowGrad.addColorStop(0, 'rgba(253, 224, 71, 0.25)');
          shadowGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.34)');
          shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = shadowGrad;
          ctx.beginPath();
          ctx.ellipse(cx, cy + 19.2 * scale, 11.4 * scale, 3.6 * scale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          interface DrawPart {
            quads: FaceQuad[];
            depth: number;
            decorate?: (q: FaceQuad) => void;
          }
          const parts: DrawPart[] = [];

          const pushBox = (
            center: Vec3,
            size: Vec3,
            colors: BoxColors,
            localRotX = 0,
            localRotZ = 0,
            decorate?: (q: FaceQuad) => void
          ) => {
            const quads = buildRotatedBoxFaces(center, size, yawRad, pitchRad, colors, undefined, localRotX, localRotZ);
            for (const q of quads) {
              parts.push({ quads: [q], depth: q.depth, decorate });
            }
          };

          const quadPt = (q: FaceQuad, u: number, v: number) => ({
            x: cx + (q.origin.x + q.uAxis.x * u + q.vAxis.x * v) * scale,
            y: cy + (q.origin.y + q.uAxis.y * u + q.vAxis.y * v) * scale,
          });

          const fillQuadEllipse = (
            q: FaceQuad,
            cu: number,
            cv: number,
            ru: number,
            rv: number,
            color: string
          ) => {
            ctx.beginPath();
            for (let s = 0; s <= 14; s++) {
              const ang = (s / 14) * Math.PI * 2;
              const p = quadPt(q, cu + Math.cos(ang) * ru, cv + Math.sin(ang) * rv);
              if (s === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            }
            ctx.closePath();
            ctx.fillStyle = color;
            ctx.fill();
          };

          // Cute compact chibi boots & legs
          const legCol = makeBoxColors(app.pantsColor);
          const bootCol = makeBoxColors('#664631');
          pushBox({ x: -2.25, y: 12.2, z: 0 }, { x: 4.0, y: 7.0, z: 4.2 }, legCol);
          pushBox({ x: 2.25, y: 12.2, z: 0 }, { x: 4.0, y: 7.0, z: 4.2 }, legCol);
          pushBox({ x: -2.25, y: 16.6, z: 0.1 }, { x: 4.4, y: 2.5, z: 4.8 }, bootCol);
          pushBox({ x: 2.25, y: 16.6, z: 0.1 }, { x: 4.4, y: 2.5, z: 4.8 }, bootCol);

          // Torso (snug cute chibi silhouette)
          const shirtCol = makeBoxColors(app.shirtColor);
          pushBox({ x: 0, y: 4.0 + breathe * 0.4, z: 0 }, { x: 8.6, y: 9.4, z: 5.0 }, shirtCol, 0, 0, (q) => {
            if (app.outfitStyle === 'overall' && (q.face === 'front' || q.face === 'back')) {
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.08, 0.48, 0.92, 0.98, app.pantsColor);
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.14, 0.02, 0.3, 0.5, app.pantsColor);
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.7, 0.02, 0.86, 0.5, app.pantsColor);
              if (q.face === 'front') {
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.17, 0.44, 0.27, 0.54, '#fbbf24');
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.73, 0.44, 0.83, 0.54, '#fbbf24');
              }
            } else if (app.outfitStyle === 'tunic' && q.face !== 'top' && q.face !== 'bottom') {
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0, 0.68, 1, 0.86, '#5c4028');
              if (q.face === 'front') {
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.42, 0.66, 0.58, 0.88, '#fde047');
              }
            } else if (app.outfitStyle === 'hoodie') {
              if (q.face === 'front') {
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.22, 0.58, 0.78, 0.9, 'rgba(255,255,255,0.22)');
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.36, 0.08, 0.43, 0.35, '#f8fafc');
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.57, 0.08, 0.64, 0.35, '#f8fafc');
              } else if (q.face === 'back') {
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.15, 0.02, 0.85, 0.32, shadeHex(app.shirtColor, 0.72));
              }
            } else if (app.outfitStyle === 'royal' && q.face !== 'top' && q.face !== 'bottom') {
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0, 0.02, 1, 0.2, '#fbbf24');
              if (q.face === 'front') {
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.42, 0.18, 0.58, 0.95, '#fbbf24');
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.45, 0.3, 0.55, 0.44, '#38bdf8');
              }
            } else if (app.outfitStyle === 'sailor' && (q.face === 'front' || q.face === 'back')) {
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.05, 0.02, 0.95, 0.34, '#f8fafc');
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.05, 0.06, 0.95, 0.14, '#1e3a8a');
              if (q.face === 'front') {
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.42, 0.28, 0.58, 0.56, '#ef4444');
              }
            } else if (app.outfitStyle === 'kimono' && q.face !== 'top' && q.face !== 'bottom') {
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0, 0.54, 1, 0.78, '#e11d48');
              if (q.face === 'back') {
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.3, 0.48, 0.7, 0.84, '#be123c');
              }
            }
            if (app.accessory === 'scarf' && q.face !== 'top' && q.face !== 'bottom') {
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0, 0, 1, 0.2, '#ef4444');
            }
          });

          // Royal / Adventurer / Scarf trailing cape on the back (-z)
          if (app.accessory === 'scarf' || app.outfitStyle === 'royal') {
            const capeCol = makeBoxColors(app.outfitStyle === 'royal' ? '#991b1b' : '#dc2626');
            pushBox({ x: 0, y: 4.8 + breathe * 0.4, z: -3.1 }, { x: 7.4, y: 8.8, z: 0.9 }, capeCol, 0.12);
          }

          // Expressive cute chibi arms (gentle joyful sway)
          const sleeveCol = makeBoxColors(app.shirtColor);
          const handCol = makeBoxColors(app.skinTone);
          pushBox({ x: -6.1, y: 1.5 + breathe * 0.4, z: 0 }, { x: 3.3, y: 4.5, z: 3.7 }, sleeveCol, armIdle, -0.11);
          pushBox({ x: -6.3, y: 5.9 + breathe * 0.4, z: 0.2 }, { x: 3.1, y: 4.4, z: 3.5 }, handCol, armIdle, -0.11);
          pushBox({ x: 6.1, y: 1.5 + breathe * 0.4, z: 0 }, { x: 3.3, y: 4.5, z: 3.7 }, sleeveCol, -armIdle, 0.11);
          pushBox({ x: 6.3, y: 5.9 + breathe * 0.4, z: 0.2 }, { x: 3.1, y: 4.4, z: 3.5 }, handCol, -armIdle, 0.11);

          // Big Adorable Chibi Head with soft tilt
          const skinCol = makeBoxColors(app.skinTone);
          const hairCol = makeBoxColors(app.hairColor);
          const headY = -7.3 + breathe;
          pushBox({ x: 0, y: headY, z: 0 }, { x: 12.2, y: 11.8, z: 11.2 }, skinCol, 0, headTilt, (q) => {
            if (q.face === 'top') {
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0, 0, 1, 1, app.hairColor);
            } else if (q.face === 'back') {
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0, 0, 1, 0.88, hairCol.back);
            } else if (q.face === 'left' || q.face === 'right') {
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0, 0, 1, 0.34, hairCol.left);
              if (app.gender === 'female' || app.hairStyle === 'long' || app.hairStyle === 'bob') {
                const sideBack0 = q.face === 'left' ? 0 : 0.42;
                const sideBack1 = q.face === 'left' ? 0.58 : 1;
                drawSubRectOnQuad(ctx, q, cx, cy, scale, sideBack0, 0.3, sideBack1, 0.96, hairCol.left);
              }
            } else if (q.face === 'front') {
              // Layered soft fringe bangs
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0, 0, 1, 0.25, app.hairColor);
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.08, 0.22, 0.28, 0.31, app.hairColor);
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.4, 0.22, 0.6, 0.3, app.hairColor);
              drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.72, 0.22, 0.92, 0.31, app.hairColor);
              if (app.gender === 'female') {
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0, 0.24, 0.13, 0.84, app.hairColor);
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.87, 0.24, 1, 0.84, app.hairColor);
              }
              // Sparkling kawaii eyes or happy ^^ blink arcs
              if (isBlinking) {
                for (const ex of [0.27, 0.73]) {
                  const p0 = quadPt(q, ex - 0.09, 0.55);
                  const pm = quadPt(q, ex, 0.49);
                  const p1 = quadPt(q, ex + 0.09, 0.55);
                  ctx.save();
                  ctx.strokeStyle = '#231624';
                  ctx.lineWidth = Math.max(1.8, scale * 0.46);
                  ctx.lineCap = 'round';
                  ctx.beginPath();
                  ctx.moveTo(p0.x, p0.y);
                  ctx.quadraticCurveTo(pm.x, pm.y, p1.x, p1.y);
                  ctx.stroke();
                  ctx.restore();
                }
              } else {
                for (const ex of [0.275, 0.725]) {
                  fillQuadEllipse(q, ex, 0.535, 0.105, 0.125, '#ffffff');
                  fillQuadEllipse(q, ex, 0.545, 0.078, 0.105, app.eyeColor);
                  fillQuadEllipse(q, ex, 0.555, 0.048, 0.068, '#17101f');
                  // Dual starry white eye catchlights
                  fillQuadEllipse(q, ex - 0.032, 0.495, 0.028, 0.034, '#ffffff');
                  fillQuadEllipse(q, ex + 0.026, 0.585, 0.014, 0.018, '#ffffff');
                  // Delicate curved upper lash line
                  const l0 = quadPt(q, ex - 0.105, 0.465);
                  const lm = quadPt(q, ex, 0.405);
                  const l1 = quadPt(q, ex + 0.105, 0.465);
                  ctx.save();
                  ctx.strokeStyle = '#1d1424';
                  ctx.lineWidth = Math.max(1.5, scale * 0.36);
                  ctx.lineCap = 'round';
                  ctx.beginPath();
                  ctx.moveTo(l0.x, l0.y);
                  ctx.quadraticCurveTo(lm.x, lm.y, l1.x, l1.y);
                  ctx.stroke();
                  ctx.restore();
                }
              }
              // Soft pastel oval rosy cheek blushes
              fillQuadEllipse(q, 0.18, 0.695, 0.085, 0.045, 'rgba(255, 114, 159, 0.68)');
              fillQuadEllipse(q, 0.82, 0.695, 0.085, 0.045, 'rgba(255, 114, 159, 0.68)');
              // Cute warm sweet smile arc
              const m0 = quadPt(q, 0.43, 0.745);
              const mm = quadPt(q, 0.5, 0.815);
              const m1 = quadPt(q, 0.57, 0.745);
              ctx.save();
              ctx.strokeStyle = '#8c423b';
              ctx.lineWidth = Math.max(1.5, scale * 0.36);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(m0.x, m0.y);
              ctx.quadraticCurveTo(mm.x, mm.y, m1.x, m1.y);
              ctx.stroke();
              ctx.restore();

              if (app.accessory === 'glasses') {
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.14, 0.4, 0.41, 0.44, '#1f2937');
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.59, 0.4, 0.86, 0.44, '#1f2937');
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.41, 0.48, 0.59, 0.52, '#1f2937');
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.16, 0.43, 0.39, 0.65, 'rgba(186,230,253,0.28)');
                drawSubRectOnQuad(ctx, q, cx, cy, scale, 0.61, 0.43, 0.84, 0.65, 'rgba(186,230,253,0.28)');
              }
            }
          });

          // 3D Hair Volume (ponytail / braid / long hair / twintails / spiky)
          if (app.hairStyle === 'ponytail' || app.hairStyle === 'braid') {
            pushBox({ x: 0, y: headY + 1.2, z: -7.1 }, { x: 3.6, y: 8.8, z: 3.4 }, hairCol, 0.18, headTilt);
          } else if (app.hairStyle === 'long' || app.hairStyle === 'wavy') {
            pushBox({ x: 0, y: headY + 5.2, z: -5.7 }, { x: 11.8, y: 9.4, z: 2.3 }, hairCol, 0, headTilt);
          } else if (app.hairStyle === 'twintails') {
            pushBox({ x: -7.5, y: headY + 2.4, z: -0.6 }, { x: 2.8, y: 8.8, z: 3.0 }, hairCol, 0, 0.14 + headTilt);
            pushBox({ x: 7.5, y: headY + 2.4, z: -0.6 }, { x: 2.8, y: 8.8, z: 3.0 }, hairCol, 0, -0.14 + headTilt);
          } else if (app.hairStyle === 'spiky') {
            pushBox({ x: -2.6, y: headY - 6.8, z: 0 }, { x: 3.0, y: 2.4, z: 4.5 }, hairCol, 0, headTilt);
            pushBox({ x: 2.4, y: headY - 7.0, z: 0.5 }, { x: 3.0, y: 2.6, z: 4.5 }, hairCol, 0, headTilt);
          }

          // 3D Accessories around/above head
          if (app.accessory === 'crown') {
            const goldCol = makeBoxColors('#facc15');
            pushBox({ x: 0, y: headY - 6.9, z: 0 }, { x: 8.4, y: 2.2, z: 8.4 }, goldCol, 0, headTilt);
          } else if (app.accessory === 'flower_crown') {
            pushBox({ x: 0, y: headY - 6.5, z: 0 }, { x: 12.6, y: 1.6, z: 11.6 }, makeBoxColors('#4ade80'), 0, headTilt);
            pushBox({ x: -3.4, y: headY - 6.9, z: 5.8 }, { x: 2.2, y: 2.0, z: 1.2 }, makeBoxColors('#f472b6'), 0, headTilt);
            pushBox({ x: 0.4, y: headY - 6.9, z: 5.8 }, { x: 2.2, y: 2.0, z: 1.2 }, makeBoxColors('#fde047'), 0, headTilt);
            pushBox({ x: 3.8, y: headY - 6.9, z: 5.8 }, { x: 2.2, y: 2.0, z: 1.2 }, makeBoxColors('#f472b6'), 0, headTilt);
          } else if (app.accessory === 'cat_ears') {
            pushBox({ x: -3.8, y: headY - 7.3, z: 0.8 }, { x: 2.8, y: 2.9, z: 2.2 }, hairCol, 0, headTilt);
            pushBox({ x: 3.8, y: headY - 7.3, z: 0.8 }, { x: 2.8, y: 2.9, z: 2.2 }, hairCol, 0, headTilt);
          } else if (app.accessory === 'bunny_ears') {
            const earCol = makeBoxColors('#f8fafc');
            pushBox({ x: -3.2, y: headY - 9.1, z: 0.2 }, { x: 2.4, y: 6.4, z: 2.0 }, earCol, 0, headTilt);
            pushBox({ x: 3.2, y: headY - 9.1, z: 0.2 }, { x: 2.4, y: 6.4, z: 2.0 }, earCol, 0, headTilt);
          } else if (app.accessory === 'witch_hat') {
            const hatCol = makeBoxColors('#581c87');
            pushBox({ x: 0, y: headY - 6.3, z: 0 }, { x: 15.8, y: 1.4, z: 15.2 }, hatCol, 0, headTilt);
            pushBox({ x: 0, y: headY - 8.7, z: 0 }, { x: 9.6, y: 3.8, z: 9.4 }, makeBoxColors('#a855f7'), 0, headTilt);
            pushBox({ x: 0, y: headY - 11.7, z: -0.6 }, { x: 5.6, y: 3.6, z: 5.6 }, hatCol, 0, headTilt);
          } else if (app.accessory === 'headphones') {
            const hpCol = makeBoxColors('#0284c7');
            pushBox({ x: -6.8, y: headY + 0.5, z: 0 }, { x: 1.6, y: 4.8, z: 4.6 }, hpCol, 0, headTilt);
            pushBox({ x: 6.8, y: headY + 0.5, z: 0 }, { x: 1.6, y: 4.8, z: 4.6 }, hpCol, 0, headTilt);
            pushBox({ x: 0, y: headY - 6.4, z: 0 }, { x: 13.2, y: 1.2, z: 2.4 }, hpCol, 0, headTilt);
          } else if (app.accessory === 'halo') {
            pushBox({ x: 0, y: headY - 9.5, z: 0 }, { x: 8.8, y: 1.1, z: 8.8 }, makeBoxColors('#fde047'), 0, headTilt);
          } else if (app.accessory === 'ribbon') {
            pushBox({ x: 3.6, y: headY - 6.7, z: 2.4 }, { x: 4.4, y: 2.2, z: 2.0 }, makeBoxColors('#f43f5e'), 0, headTilt);
          } else if (app.accessory === 'headband') {
            pushBox({ x: 0, y: headY - 3.9, z: 0 }, { x: 12.6, y: 1.5, z: 11.6 }, makeBoxColors('#ef4444'), 0, headTilt);
          }

          // Painter's depth sort (back-to-front: smallest z first)
          parts.sort((a, b) => a.depth - b.depth);
          for (const part of parts) {
            for (const q of part.quads) {
              drawQuad(ctx, q, cx, cy, scale);
              part.decorate?.(q);
            }
          }

          // Floating cute pastel starlight sparkles around the chibi figure
          ctx.save();
          const sparkles = [
            { ox: -14, oy: -12, col: '#fef08a', phase: 0.4 },
            { ox: 15, oy: -8, col: '#f9a8d4', phase: 2.1 },
            { ox: 12, oy: 7, col: '#bae6fd', phase: 3.8 },
          ];
          for (const sp of sparkles) {
            const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.8 + sp.phase));
            const sx = cx + sp.ox * scale;
            const sy = cy + (sp.oy + Math.sin(t * 2.0 + sp.phase) * 1.1) * scale;
            ctx.globalAlpha = tw;
            ctx.fillStyle = sp.col;
            const arm = 1.6 * scale * tw;
            ctx.fillRect(sx - arm, sy - 0.6, arm * 2, 1.2);
            ctx.fillRect(sx - 0.6, sy - arm, 1.2, arm * 2);
          }
          ctx.restore();
        }
      }
      raf = requestAnimationFrame(renderLoop);
    };

    raf = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const rotateBy = (delta: number) => {
    velRef.current = 0;
    yawRef.current = normalizeYawDeg(yawRef.current + delta);
    setYawDeg(Math.round(yawRef.current));
  };

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      {label && (
        <span className="font-display text-xs font-bold text-white hud-text-shadow">
          {label}
        </span>
      )}
      <canvas
        ref={canvasRef}
        width={132}
        height={164}
        tabIndex={0}
        role="slider"
        aria-label="Xoay mô hình nhân vật 360 độ"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={yawDeg}
        data-testid="title-character-model-360"
        data-yaw={yawDeg}
        onPointerDown={(e) => {
          draggingRef.current = true;
          lastXRef.current = e.clientX;
          velRef.current = 0;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          const dx = e.clientX - lastXRef.current;
          lastXRef.current = e.clientX;
          const delta = computeDragYawDelta(dx);
          yawRef.current = normalizeYawDeg(yawRef.current + delta);
          velRef.current = delta * 18;
          setYawDeg(Math.round(yawRef.current));
        }}
        onPointerUp={(e) => {
          if (!draggingRef.current) return;
          draggingRef.current = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            rotateBy(-30);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            rotateBy(30);
          }
        }}
        className="w-[104px] h-[132px] sm:w-[122px] sm:h-[152px] cursor-grab active:cursor-grabbing touch-none drop-shadow-[0_8px_14px_rgba(0,0,0,0.55)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fde047]"
      />
      <div className="text-[11px] font-bold text-[#fef3c7] hud-text-shadow">
        {label || 'Xoay 360°'}
      </div>
    </div>
  );
}

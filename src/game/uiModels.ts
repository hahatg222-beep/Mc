export function normalizeYawDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const mod = ((deg % 360) + 360) % 360;
  return mod >= 359.999 ? 0 : mod;
}

export function computeDragYawDelta(dxPx: number, sensitivityDegPerPx = 1.65): number {
  if (!Number.isFinite(dxPx)) return 0;
  return dxPx * sensitivityDegPerPx;
}

export interface ChibiIntroRunnerPose {
  xPct: number;
  stridePhase: number;
  legSwingRad: number;
  armSwingRad: number;
  bobPx: number;
  leanDeg: number;
}

export function computeChibiIntroRunnerPose(progressPct: number, timeSec: number): ChibiIntroRunnerPose {
  const clampedPct = Number.isFinite(progressPct) ? Math.max(0, Math.min(100, progressPct)) : 0;
  const xPct = Math.max(4, Math.min(96, clampedPct));
  const stridePhase = (Number.isFinite(timeSec) ? timeSec : 0) * 14;
  const s = Math.sin(stridePhase);
  return {
    xPct,
    stridePhase,
    legSwingRad: s * 0.72,
    armSwingRad: -s * 0.68,
    bobPx: Math.abs(s) * 3.8,
    leanDeg: 8 + Math.sin(stridePhase * 2) * 2.2,
  };
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export function rotatePointY(v: Vec3, yawRad: number): Vec3 {
  const c = Math.cos(yawRad);
  const s = Math.sin(yawRad);
  return {
    x: v.x * c + v.z * s,
    y: v.y,
    z: -v.x * s + v.z * c,
  };
}

export function rotatePointX(v: Vec3, pitchRad: number): Vec3 {
  const c = Math.cos(pitchRad);
  const s = Math.sin(pitchRad);
  return {
    x: v.x,
    y: v.y * c - v.z * s,
    z: v.y * s + v.z * c,
  };
}

export type BoxFaceName = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';

export function getVisibleBoxFaces(yawDeg: number, pitchDeg = -8): BoxFaceName[] {
  const yawRad = (normalizeYawDeg(yawDeg) * Math.PI) / 180;
  const pitchRad = (pitchDeg * Math.PI) / 180;
  const normals: Array<{ face: BoxFaceName; n: Vec3 }> = [
    { face: 'front', n: { x: 0, y: 0, z: 1 } },
    { face: 'back', n: { x: 0, y: 0, z: -1 } },
    { face: 'right', n: { x: 1, y: 0, z: 0 } },
    { face: 'left', n: { x: -1, y: 0, z: 0 } },
    { face: 'top', n: { x: 0, y: -1, z: 0 } },
    { face: 'bottom', n: { x: 0, y: 1, z: 0 } },
  ];
  const visible: BoxFaceName[] = [];
  for (const item of normals) {
    const ry = rotatePointY(item.n, yawRad);
    const rx = rotatePointX(ry, pitchRad);
    if (rx.z > 0.001) visible.push(item.face);
  }
  return visible;
}

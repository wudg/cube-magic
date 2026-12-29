/**
 * 魔方几何契约（对应 docs/TECH_ARCHITECTURE.md §5）
 * 纯数学，无 React / Three / DOM 依赖。
 *
 * 世界坐标（Three.js 右手系）：+X=R, +Y=U, +Z=F
 * 每面按「从该面正外侧直视」行优先编号；面序 URFDLB。
 */
import type { Axis, Face, FaceletSlot, Vec3 } from '@/types/cube';
import { FACE_ORDER } from '@/types/cube';

export const FACE_NORMALS: Record<Face, Vec3> = {
  U: [0, 1, 0],
  R: [1, 0, 0],
  F: [0, 0, 1],
  D: [0, -1, 0],
  L: [-1, 0, 0],
  B: [0, 0, -1],
};

export const FACE_AXIS: Record<Face, Axis> = {
  U: 1,
  D: 1,
  R: 0,
  L: 0,
  F: 2,
  B: 2,
};

export const FACE_LAYER: Record<Face, -1 | 1> = {
  U: 1,
  D: -1,
  R: 1,
  L: -1,
  F: 1,
  B: -1,
};

/**
 * 无后缀「顺时针」= 绕正轴 +90° 的四分之一圈数（已用 cube.js 实测）。
 * 外法线为正轴的面取 -1，外法线为负轴的面取 +1。
 */
export const BASE_QUARTER: Record<Face, -1 | 1> = {
  U: -1,
  R: -1,
  F: -1,
  D: 1,
  L: 1,
  B: 1,
};

export const AXIS_NAME: readonly ['x', 'y', 'z'] = ['x', 'y', 'z'];

/** facelet 索引 → 3D 坐标与贴纸法向 */
export function faceletPos(face: Face, r: number, c: number): Vec3 {
  switch (face) {
    case 'U':
      return [c - 1, 1, r - 1];
    case 'R':
      return [1, 1 - r, 1 - c];
    case 'F':
      return [c - 1, 1 - r, 1];
    case 'D':
      return [c - 1, -1, 1 - r];
    case 'L':
      return [-1, 1 - r, c - 1];
    case 'B':
      return [1 - c, 1 - r, -1];
  }
}

/** 54 项 facelet ↔ (pos, normal) 双射表 */
export function buildFaceletSlots(): FaceletSlot[] {
  const slots: FaceletSlot[] = [];
  for (let fi = 0; fi < FACE_ORDER.length; fi++) {
    const face = FACE_ORDER[fi];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        slots.push({
          index: fi * 9 + r * 3 + c,
          face,
          row: r,
          col: c,
          pos: faceletPos(face, r, c),
          normal: FACE_NORMALS[face],
        });
      }
    }
  }
  return slots;
}

export const FACELET_SLOTS: readonly FaceletSlot[] = buildFaceletSlots();

export function slotKey(pos: Vec3, normal: Vec3): string {
  return `${pos[0]},${pos[1]},${pos[2]}|${normal[0]},${normal[1]},${normal[2]}`;
}

export const SLOT_BY_KEY: ReadonlyMap<string, FaceletSlot> = new Map(
  FACELET_SLOTS.map((s) => [slotKey(s.pos, s.normal), s]),
);

/**
 * 绕正轴旋转 q 个 +90°（右手定则），与 Three.js rotation.x/y/z 正方向一致。
 * q 可为负，内部归一化到 0..3。
 */
export function rotateVec(v: Vec3, axis: Axis, q: number): Vec3 {
  const turns = ((q % 4) + 4) % 4;
  let [x, y, z] = v;
  for (let i = 0; i < turns; i++) {
    if (axis === 0) {
      const ny = -z;
      const nz = y;
      y = ny;
      z = nz;
    } else if (axis === 1) {
      const nx = z;
      const nz = -x;
      x = nx;
      z = nz;
    } else {
      const nx = -y;
      const ny = x;
      x = nx;
      y = ny;
    }
  }
  const norm = (n: number) => (n === 0 ? 0 : n);
  return [norm(x), norm(y), norm(z)];
}

export const CENTER_INDICES: readonly number[] = FACE_ORDER.map((_, i) => i * 9 + 4);

/** 面内 1..9 编号标签，如 index 8 → "U9"（与 Kociemba 文献一致） */
export function faceletLabel(index: number): string {
  const face = FACE_ORDER[Math.floor(index / 9)];
  return `${face}${(index % 9) + 1}`;
}

export function cubieId(pos: Vec3): string {
  return `c_${pos[0]}_${pos[1]}_${pos[2]}`;
}

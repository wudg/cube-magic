/**
 * 六面展开图 / 求解器 facelet 串 / 3D RenderState 之间的唯一转换器。
 * 对应关系由 CubeGeometry 的 54 项双射表保证，禁止另建映射。
 */
import type { Axis, Cubie, CubieId, Face, FaceletColor, Facelets, RenderState, Vec3 } from '@/types/cube';
import { FACE_ORDER } from '@/types/cube';
import { cubieId, FACELET_SLOTS, rotateVec, slotKey, SLOT_BY_KEY } from './CubeGeometry';

const FACE_SET = new Set<string>(FACE_ORDER);

export function faceletsToSolverString(f: Facelets): string {
  if (f.length !== 54) throw new Error(`facelets 长度必须为 54，当前 ${f.length}`);
  const missing: number[] = [];
  f.forEach((c, i) => {
    if (c === null) missing.push(i);
  });
  if (missing.length) throw new Error(`存在未录入色块：${missing.join(', ')}`);
  return f.join('');
}

export function solverStringToFacelets(s: string): Facelets {
  if (s.length !== 54) throw new Error(`求解串长度必须为 54，当前 ${s.length}`);
  return s.split('').map((ch, i) => {
    if (!FACE_SET.has(ch)) throw new Error(`第 ${i} 位非法颜色字符：${ch}`);
    return ch as Face;
  });
}

/** 把 54 个颜色挂到 26 个可见 cubie 的对应法向贴纸上 */
export function faceletsToRenderState(f: Facelets): RenderState {
  if (f.length !== 54) throw new Error(`facelets 长度必须为 54，当前 ${f.length}`);
  const byCubie = new Map<CubieId, Cubie>();
  for (const slot of FACELET_SLOTS) {
    const color = f[slot.index];
    if (color === null) continue;
    const id = cubieId(slot.pos);
    let cubie = byCubie.get(id);
    if (!cubie) {
      cubie = { id, pos: slot.pos, stickers: [] };
      byCubie.set(id, cubie);
    }
    cubie.stickers.push({ normal: slot.normal, color });
  }
  return { cubies: [...byCubie.values()] };
}

/** 逆向：用于动画提交后的一致性断言 */
export function renderStateToFacelets(rs: RenderState): Facelets {
  const out: FaceletColor[] = Array.from({ length: 54 }, () => null);
  for (const cubie of rs.cubies) {
    for (const sticker of cubie.stickers) {
      const slot = SLOT_BY_KEY.get(slotKey(cubie.pos, sticker.normal));
      if (!slot) throw new Error(`找不到贴纸对应的 facelet 槽位：${cubie.id}`);
      out[slot.index] = sticker.color;
    }
  }
  return out;
}

/** 27 个小立方体的完整坐标（含无贴纸的内核），用于渲染骨架 */
export function allCubiePositions(): Vec3[] {
  const out: Vec3[] = [];
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) out.push([x, y, z]);
    }
  }
  return out;
}

/**
 * 按动画指令几何旋转 RenderState（视觉末态）。
 * 用于动画提交前的断言：其反推的 facelets 必须等于 applyMove(facelets, move)。
 */
export function rotateRenderState(rs: RenderState, axis: Axis, layer: -1 | 1, q: number): RenderState {
  return {
    cubies: rs.cubies.map((cubie) => {
      if (cubie.pos[axis] !== layer) return cubie;
      return {
        ...cubie,
        pos: rotateVec(cubie.pos, axis, q),
        stickers: cubie.stickers.map((s) => ({ ...s, normal: rotateVec(s.normal, axis, q) })),
      };
    }),
  };
}

/** 取某一层的 9 个 cubie id（含该层中心块） */
export function layerCubieIds(rs: RenderState, axis: Axis, layer: -1 | 1): CubieId[] {
  return rs.cubies.filter((c) => c.pos[axis] === layer).map((c) => c.id);
}

/** 每个面中心块的颜色（用面符号编码，Phase 3 录入时用于支持非标准配色） */
export function getCenterColors(f: Facelets): Partial<Record<Face, Face>> {
  const out: Partial<Record<Face, Face>> = {};
  FACE_ORDER.forEach((face, i) => {
    const center = f[i * 9 + 4];
    if (center) out[face] = center;
  });
  return out;
}

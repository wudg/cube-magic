/**
 * 逻辑层魔方转动：在 Facelets 上真实搬运 54 个色块。
 * 与 3D 动画共用 CubeGeometry 的旋转矩阵，保证渲染与逻辑一致。
 */
import type { FaceletColor, Facelets, Move } from '@/types/cube';
import { FACELET_SLOTS, FACE_AXIS, FACE_LAYER, rotateVec, slotKey, SLOT_BY_KEY } from './CubeGeometry';
import { quarterTurnsOf } from './CubeNotation';

export function applyMove(facelets: Facelets, move: Move): Facelets {
  if (facelets.length !== 54) throw new Error(`facelets 长度必须为 54，当前 ${facelets.length}`);
  const axis = FACE_AXIS[move.face];
  const layer = FACE_LAYER[move.face];
  const q = quarterTurnsOf(move);
  const next: FaceletColor[] = Array.from({ length: 54 }, () => null);

  for (const slot of FACELET_SLOTS) {
    const color = facelets[slot.index];
    if (slot.pos[axis] === layer) {
      const pos = rotateVec(slot.pos, axis, q);
      const normal = rotateVec(slot.normal, axis, q);
      const target = SLOT_BY_KEY.get(slotKey(pos, normal));
      if (!target) throw new Error(`旋转后找不到 facelet 槽位：${move.notation}`);
      next[target.index] = color;
    } else {
      next[slot.index] = color;
    }
  }
  return next;
}

export function applyAlgorithm(facelets: Facelets, moves: readonly Move[]): Facelets {
  return moves.reduce<Facelets>((state, move) => applyMove(state, move), facelets);
}

/** 从初始状态重放到第 k 步（不含 k），用于教学跳转 */
export function replay(facelets: Facelets, moves: readonly Move[], k: number): Facelets {
  return applyAlgorithm(facelets, moves.slice(0, Math.max(0, Math.min(k, moves.length))));
}

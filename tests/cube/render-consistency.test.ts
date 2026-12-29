import { describe, expect, it } from 'vitest';
import { ALL_MOVES, moveToSpec } from '@/core/cube/CubeNotation';
import { faceletsToRenderState, renderStateToFacelets, rotateRenderState } from '@/core/cube/CubeMapper';
import { applyMove } from '@/core/cube/CubeSimulator';
import { SOLVED_FACELETS } from '@/core/cube/CubeState';
import type { Facelets } from '@/types/cube';

/** 复刻 CubeRenderer 动画提交时的断言：视觉末态必须等于逻辑末态 */
function animationEndEqualsLogic(state: Facelets, index: number): boolean {
  const move = ALL_MOVES[index];
  const spec = moveToSpec(move);
  const visual = renderStateToFacelets(
    rotateRenderState(faceletsToRenderState(state), spec.axis, spec.layer, spec.quarterTurns),
  );
  const logic = applyMove(state, move);
  return visual.every((c, i) => c === logic[i]);
}

describe('3D 动画末态与逻辑状态一致性', () => {
  it('完成态下 18 种转动全部一致', () => {
    for (let i = 0; i < ALL_MOVES.length; i++) {
      expect(animationEndEqualsLogic(SOLVED_FACELETS, i), ALL_MOVES[i].notation).toBe(true);
    }
  });

  it('300 组「随机状态 × 随机转动」全部一致', () => {
    let state = SOLVED_FACELETS;
    for (let t = 0; t < 300; t++) {
      const i = Math.floor(Math.random() * 18);
      expect(animationEndEqualsLogic(state, i)).toBe(true);
      state = applyMove(state, ALL_MOVES[i]);
    }
  });

  it('旋转组恰好包含该层 9 个小立方体', () => {
    for (const move of ALL_MOVES) {
      const spec = moveToSpec(move);
      const rs = faceletsToRenderState(SOLVED_FACELETS);
      const inLayer = rs.cubies.filter((c) => c.pos[spec.axis] === spec.layer);
      expect(inLayer, `${move.notation} 的旋转层`).toHaveLength(9);
    }
  });
});

/**
 * TeachingEngine —— 由求解公式机械派生教学步骤（对应 docs/TECH_ARCHITECTURE.md §6.3）。
 *
 * 纯派生，不持有第二套魔方状态；每步说明只来自 MoveSpec / 标准记法，
 * 第一阶段不虚构 CFOP 等分层教学过程。
 */
import type { Face, Move, StepState, TeachingStep } from '@/types/cube';
import { describeMove, FACE_LABELS, moveToSpec } from '@/core/cube/CubeNotation';

/** 观察方向提示：避免前后/左右面的镜像误读 */
export const OBSERVE_HINTS: Record<Face, string> = {
  U: '从正上方俯视上面',
  D: '从正下方仰视下面',
  F: '从正前方直视前面',
  B: '走到魔方背后，从正后方直视后面',
  L: '从正左方直视左面',
  R: '从正右方直视右面',
};

export function observeHintOf(move: Move): string {
  return `观察方向：${OBSERVE_HINTS[move.face]}（正对${FACE_LABELS[move.face]}看顺时针）`;
}

export function degreesOf(move: Move): 90 | 180 {
  return move.suffix === '2' ? 180 : 90;
}

export function buildTeachingSteps(moves: readonly Move[]): TeachingStep[] {
  return moves.map((move, index) => {
    const spec = moveToSpec(move);
    return {
      index,
      move,
      state: 'pending' as StepState,
      degrees: degreesOf(move),
      description: describeMove(move),
      observeHint: `${observeHintOf(move)}；绕 ${['+X', '+Y', '+Z'][spec.axis]} 轴 ${spec.quarterTurns > 0 ? '+' : ''}${spec.quarterTurns} × 90°`,
    };
  });
}

/** cursor = 已执行步数（0..total），当前步 = moves[cursor] */
export function stepStateAt(cursor: number, index: number): StepState {
  if (index < cursor) return 'done';
  if (index === cursor) return 'current';
  return 'pending';
}

export function clampCursor(cursor: number, total: number): number {
  return Math.max(0, Math.min(cursor, total));
}

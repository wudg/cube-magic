/**
 * 求解结果验证闸门（纯函数，对应 docs/TECH_ARCHITECTURE.md §6.2）
 *
 * 求解器返回公式后，必须在逻辑层用 CubeSimulator 逐步回放全部公式；
 * 只有末态确实等于 SOLVED_FACELETS（六面九格各自同色）才允许进入教学页。
 * 绝不编造/兜底随机公式，也绝不因「求解器返回了字符串」就直接放行。
 */
import type { Facelets, Move, SolveResult } from '@/types/cube';
import { applyAlgorithm } from '@/core/cube/CubeSimulator';
import { isSolvedFacelets } from '@/core/cube/CubeState';
import { moveToSpec, parseAlgorithm } from '@/core/cube/CubeNotation';

export interface VerifyOutcome extends SolveResult {
  /** 逻辑层回放后的末态 */
  finalFacelets: Facelets;
  /** 未通过时的具体原因；通过为 null */
  reason: string | null;
}

const emptyOutcome = (initial: Facelets, algorithm: string, reason: string): VerifyOutcome => ({
  algorithm,
  moves: [],
  totalSteps: 0,
  verified: false,
  finalFacelets: initial,
  reason,
});

export function verifySolution(initial: Facelets, algorithm: string): VerifyOutcome {
  if (initial.length !== 54 || initial.some((c) => c === null)) {
    return emptyOutcome(initial, algorithm, '初始魔方状态不完整，无法回放验证');
  }

  const text = algorithm.trim();
  let moves: Move[];
  try {
    moves = parseAlgorithm(text);
  } catch (err) {
    return emptyOutcome(
      initial,
      algorithm,
      `公式解析失败：${err instanceof Error ? err.message : String(err)}`,
    );
  }

  // 每个公式必须能转成统一动画指令（18 种基础转动之一）
  for (const move of moves) {
    const spec = moveToSpec(move);
    if (Math.abs(spec.angleRad - (spec.quarterTurns * Math.PI) / 2) > 1e-9) {
      return emptyOutcome(initial, algorithm, `公式 ${move.notation} 无法转换为动画指令`);
    }
  }

  const finalFacelets = applyAlgorithm(initial, moves);
  const verified = isSolvedFacelets(finalFacelets);
  return {
    algorithm: text,
    moves,
    totalSteps: moves.length,
    verified,
    finalFacelets,
    reason: verified
      ? null
      : '回放全部公式后未达到标准完成态（六个面未各自全部同色），禁止进入教学',
  };
}

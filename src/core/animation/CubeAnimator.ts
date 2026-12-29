/**
 * 动作队列状态机（纯函数，可单测）。
 * 同一时刻只允许一个 active 动画，其余指令 FIFO 排队；动画过程中禁止冲突操作。
 */
import type { Move, MoveSpec } from '@/types/cube';
import { moveToSpec } from '@/core/cube/CubeNotation';

export interface AnimatorState {
  active: MoveSpec | null;
  queue: readonly Move[];
}

export const IDLE_ANIMATOR: AnimatorState = { active: null, queue: [] };

export function enqueue(state: AnimatorState, moves: readonly Move[], speed: number): AnimatorState {
  const list = [...moves];
  if (!list.length) return state;
  if (state.active) return { active: state.active, queue: [...state.queue, ...list] };
  return {
    active: moveToSpec(list[0], speed),
    queue: list.slice(1),
  };
}

/** 动画结束提交后，取出下一条指令（或回到 idle） */
export function advance(state: AnimatorState, speed: number): AnimatorState {
  if (!state.queue.length) return IDLE_ANIMATOR;
  return {
    active: moveToSpec(state.queue[0], speed),
    queue: state.queue.slice(1),
  };
}

/** 清空队列并取消当前动画（不提交，视觉回到已提交的 facelets 状态） */
export function clear(): AnimatorState {
  return IDLE_ANIMATOR;
}

export function isBusy(state: AnimatorState): boolean {
  return state.active !== null;
}

/** 90° 默认 400ms；播放速度倍率越大越快 */
export function durationForSpeed(speedMultiplier: number): number {
  return Math.round(400 / speedMultiplier);
}

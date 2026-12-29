/**
 * PlaybackEngine —— 教学播放的纯派生层（对应 docs/TECH_ARCHITECTURE.md §6.2 / §6.3）。
 *
 * 不持有第二套魔方状态：任意进度对应的状态都由「求解输入 + 前 N 步公式」机械派生。
 * 3D 渲染、步骤列表、播放进度共用 cubeStore.facelets 与 solverStore.cursor。
 */
import type { Facelets, Move, PlaybackStatus } from '@/types/cube';
import { replay } from '@/core/cube/CubeSimulator';
import { clampCursor } from './TeachingEngine';

/** 第 cursor 步执行前（已执行 cursor 步）应有的魔方状态 */
export function faceletsAtCursor(
  source: Facelets,
  moves: readonly Move[],
  cursor: number,
): Facelets {
  return replay(source, moves, clampCursor(cursor, moves.length));
}

/** 从当前进度到完成的剩余动画指令 */
export function remainingMoves(moves: readonly Move[], cursor: number): Move[] {
  return moves.slice(clampCursor(cursor, moves.length));
}

export type PlaybackAction = 'play' | 'pause' | 'finish' | 'replay' | 'reset';

/** 播放状态转移（纯函数，供状态机与测试共用） */
export function nextStatus(
  current: PlaybackStatus,
  action: PlaybackAction,
  cursor: number,
  total: number,
): PlaybackStatus {
  switch (action) {
    case 'play':
      return cursor >= total && total > 0 ? 'done' : 'playing';
    case 'pause':
      return 'paused';
    case 'finish':
      return 'done';
    case 'replay':
      return total > 0 ? 'playing' : 'idle';
    case 'reset':
      return 'idle';
    default:
      return current;
  }
}

export const PLAYBACK_SPEEDS = [0.5, 1, 1.5, 2] as const;

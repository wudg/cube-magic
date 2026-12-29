import { describe, expect, it } from 'vitest';
import { advance, clear, durationForSpeed, enqueue, IDLE_ANIMATOR, isBusy } from '@/core/animation/CubeAnimator';
import { easeInOutCubic } from '@/core/animation/easing';
import { ALL_MOVES, parseAlgorithm, quarterTurnsOf } from '@/core/cube/CubeNotation';
import { applyAlgorithm } from '@/core/cube/CubeSimulator';
import { faceletsToSolverString } from '@/core/cube/CubeMapper';
import { SOLVED_FACELETS } from '@/core/cube/CubeState';
import { simulateQueue } from '@/stores/cubeStore';

describe('动作队列', () => {
  it('FIFO 顺序执行且同一时刻只有一个 active', () => {
    const moves = parseAlgorithm("R U R' F2");
    let s = enqueue(IDLE_ANIMATOR, moves, 400);
    expect(s.active?.move.notation).toBe('R');
    expect(s.queue).toHaveLength(3);
    expect(isBusy(s)).toBe(true);
    const order: string[] = [];
    let guard = 0;
    while (s.active && guard++ < 20) {
      order.push(s.active.move.notation);
      s = advance(s, 400);
    }
    expect(order).toEqual(["R", 'U', "R'", 'F2']);
    expect(isBusy(s)).toBe(false);
  });

  it('动画进行中入队只追加，不抢占 active', () => {
    const s1 = enqueue(IDLE_ANIMATOR, [ALL_MOVES[0]], 400);
    const s2 = enqueue(s1, parseAlgorithm("U F'"), 400);
    expect(s2.active?.move.notation).toBe(ALL_MOVES[0].notation);
    expect(s2.queue.map((m) => m.notation)).toEqual(['U', "F'"]);
  });

  it('clear 取消当前动画与队列', () => {
    const s = enqueue(IDLE_ANIMATOR, parseAlgorithm('R U F2'), 400);
    expect(clear()).toEqual(IDLE_ANIMATOR);
    expect(isBusy(s)).toBe(true);
  });

  it('simulateQueue 与直接 applyAlgorithm 完全等价', () => {
    for (let t = 0; t < 30; t++) {
      const moves = Array.from({ length: 20 }, () => ALL_MOVES[Math.floor(Math.random() * 18)]);
      expect(faceletsToSolverString(simulateQueue(moves))).toBe(
        faceletsToSolverString(applyAlgorithm(SOLVED_FACELETS, moves)),
      );
    }
  });

  it('速度倍率只影响时长，不影响转动角度', () => {
    expect(durationForSpeed(2)).toBe(200);
    expect(durationForSpeed(0.5)).toBe(800);
    const slow = enqueue(IDLE_ANIMATOR, [ALL_MOVES[0]], 800);
    const fast = enqueue(IDLE_ANIMATOR, [ALL_MOVES[0]], 200);
    expect(slow.active?.angleRad).toBe(fast.active?.angleRad);
    expect(quarterTurnsOf(ALL_MOVES[0])).toBe(-1);
  });

  it('缓动函数在 0/1 处精确且单调', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.5)).toBe(0.5);
    let prev = -1;
    for (let i = 0; i <= 20; i++) {
      const v = easeInOutCubic(i / 20);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });
});

/**
 * 播放状态机：把 Phase 4 已验证的公式，按步骤交给 Phase 2 的真实转层动画队列执行。
 *
 * 唯一的魔方状态仍是 cubeStore.facelets；solverStore.cursor 是唯一教学游标。
 * 这里只保存播放的瞬时意图：状态、错误、以及「本次动画提交应对应哪几步」。
 *
 * 关键机制：订阅 cubeStore.commitSeq。每完成一次转层动画（commitMove 提交逻辑状态后），
 * 才把游标推进一格，并校验提交的转动与公式一致；自动播放结束时断言六面同色。
 */
import { create } from 'zustand';
import type { Facelets, Move, PlaybackStatus } from '@/types/cube';
import { inverseMove } from '@/core/cube/CubeNotation';
import { isSolvedFacelets } from '@/core/cube/CubeState';
import { clampCursor } from '@/core/teaching/TeachingEngine';
import { faceletsAtCursor, remainingMoves } from '@/core/teaching/PlaybackEngine';
import { getCubeSnapshot, useCubeStore } from './cubeStore';
import { useSolverStore } from './solverStore';

interface Plan {
  /** true = 连续自动播放；false = 单步（含逆向单步） */
  auto: boolean;
  delta: 1 | -1;
  /** 尚未提交的公式记法，按 FIFO 消费 */
  expected: string[];
}

/** 当前播放意图，模块级瞬时变量，不进入 React 状态 */
let plan: Plan | null = null;

const sameFacelets = (a: Facelets, b: Facelets) =>
  a.length === b.length && a.every((c, i) => c === b[i]);

function stopQueue() {
  plan = null;
  getCubeSnapshot().cancelAnimation();
}

function solverContext() {
  const s = useSolverStore.getState();
  return {
    solver: s,
    source: s.sourceFacelets,
    moves: s.result?.moves ?? [],
    total: s.steps.length,
  };
}

/** 自动播放结束：末态必须与「公式全部回放」的派生状态一致，且六面同色 */
function finishAutoPlay(cursor: number) {
  const { source, moves, total } = solverContext();
  const cube = getCubeSnapshot();
  const expected = source ? faceletsAtCursor(source, moves, total) : cube.facelets;
  const ok =
    cursor === total &&
    isSolvedFacelets(cube.facelets) &&
    sameFacelets(cube.facelets, expected) &&
    cube.consistencyError === null;

  usePlaybackStore.setState({
    status: ok ? 'done' : 'paused',
    error: ok ? null : '自动还原结束但未达到完成态，请重新求解后再试',
  });
}

/** 每次转层动画提交后调用：精确推进游标 */
function onCommitted(move: Move | null) {
  if (!plan || !move) return;
  const current = usePlaybackStore.getState();
  if (current.status !== 'playing' && current.status !== 'animating') return;

  const expected = plan.expected[0];
  if (expected !== move.notation) {
    const wanted = expected ?? '（无）';
    plan = null;
    getCubeSnapshot().cancelAnimation();
    usePlaybackStore.setState({
      status: 'paused',
      error: `动画提交 ${move.notation} 与教学步骤 ${wanted} 不一致，播放已暂停`,
    });
    return;
  }

  const { auto, delta } = plan;
  plan.expected.shift();
  const solver = useSolverStore.getState();
  const cursor = clampCursor(solver.cursor + delta, solver.steps.length);
  solver.setCursor(cursor);

  if (plan.expected.length > 0) return;

  plan = null;
  if (auto) finishAutoPlay(cursor);
  else usePlaybackStore.setState({ status: 'paused', error: null });
}

export interface PlaybackStore {
  status: PlaybackStatus;
  error: string | null;
  /** 挂载时绑定动画提交订阅，返回解绑函数 */
  bind: () => () => void;
  /** 一键自动还原：从当前进度连续播放到完成 */
  play: () => void;
  pause: () => void;
  stepNext: () => void;
  stepPrev: () => void;
  /** 跳转到第 k 步之前的状态（瞬时对齐，无动画） */
  jumpTo: (cursor: number) => void;
  replay: () => void;
  reset: () => void;
  clearError: () => void;
}

export const usePlaybackStore = create<PlaybackStore>((set, get) => {
  const setStatus = (status: PlaybackStatus) => set({ status });

  const alignToCursor = (cursor: number) => {
    const { source, moves, total, solver } = solverContext();
    const k = clampCursor(cursor, total);
    stopQueue();
    if (source) {
      const target = faceletsAtCursor(source, moves, k);
      if (!sameFacelets(getCubeSnapshot().facelets, target)) {
        getCubeSnapshot().loadFacelets(target);
      }
    }
    solver.setCursor(k);
    return k;
  };

  return {
    status: 'idle',
    error: null,

    bind: () => {
      const unsub = useCubeStore.subscribe((s, prev) => {
        if (s.commitSeq !== prev.commitSeq) onCommitted(s.lastCommittedMove);
      });
      return () => {
        stopQueue();
        set({ status: 'idle', error: null });
        unsub();
      };
    },

    play: () => {
      const { solver, source, moves, total } = solverContext();
      if (!solver.result?.verified || !total || !moves.length || !source) return;

      stopQueue();
      const k = alignToCursor(solver.cursor);
      const remaining = remainingMoves(moves, k);
      if (!remaining.length) {
        finishAutoPlay(k);
        return;
      }

      plan = {
        auto: true,
        delta: 1,
        expected: remaining.map((m) => m.notation),
      };
      set({ status: 'playing', error: null });
      getCubeSnapshot().enqueueMoves(remaining);
    },

    pause: () => {
      stopQueue();
      setStatus('paused');
    },

    stepNext: () => {
      const { solver, source, moves, total } = solverContext();
      if (!solver.result?.verified || !total || !source) return;
      const k = alignToCursor(solver.cursor);
      const move = moves[k];
      if (!move) {
        set({ status: 'done', error: null });
        return;
      }
      plan = { auto: false, delta: 1, expected: [move.notation] };
      set({ status: 'animating', error: null });
      getCubeSnapshot().enqueueMoves(move);
    },

    stepPrev: () => {
      const { solver, source, moves } = solverContext();
      if (!solver.result?.verified || !source) return;
      const k = alignToCursor(solver.cursor);
      if (k <= 0) return;
      const inverse = inverseMove(moves[k - 1]);
      plan = { auto: false, delta: -1, expected: [inverse.notation] };
      set({ status: 'animating', error: null });
      getCubeSnapshot().enqueueMoves(inverse);
    },

    jumpTo: (cursor) => {
      const { total } = solverContext();
      const k = alignToCursor(cursor);
      set({ status: k >= total && total > 0 ? 'done' : 'paused', error: null });
    },

    replay: () => {
      get().reset();
      get().play();
    },

    reset: () => {
      const k = alignToCursor(0);
      void k;
      set({ status: 'idle', error: null });
    },

    clearError: () => set({ error: null }),
  };
});

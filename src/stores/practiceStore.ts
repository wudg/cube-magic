/**
 * 练习中心状态机（Phase 6）：只保存「一次练习」的业务瞬时数据。
 *
 * 魔方状态仍唯一归属 cubeStore.facelets：打乱与手动转动都通过真实 3D 引擎执行，
 * 成绩里的步数直接取 cubeStore.moveCount（每次转层动画提交才 +1）。
 */
import { create } from 'zustand';
import type { Move } from '@/types/cube';
import { SOLVED_FACELETS, isSolvedFacelets } from '@/core/cube/CubeState';
import { applyAlgorithm } from '@/core/cube/CubeSimulator';
import { getCubeSnapshot, useCubeStore } from './cubeStore';
import {
  appendRecord,
  clearRecords,
  DEFAULT_SCRAMBLE_STEPS,
  generateScramble,
  loadRecords,
  makeRecord,
  outcomeOf,
  saveRecords,
  scrambleToString,
} from '@/core/practice/PracticeEngine';
import type { PracticeRecord } from '@/core/practice/PracticeEngine';

export type PracticeStatus = 'idle' | 'ready' | 'running' | 'finished';

export interface PracticeStore {
  status: PracticeStatus;
  /** 当前打乱公式（空格分隔的 18 种记法） */
  scramble: string;
  scrambleMoves: Move[];
  startedAt: number | null;
  elapsedMs: number;
  records: PracticeRecord[];
  lastResult: PracticeRecord['result'] | null;
  error: string | null;

  /** 生成新打乱并把 3D 瞬时对齐到打乱态（无动画，保证状态精确） */
  newScramble: (steps?: number) => void;
  start: () => void;
  /** 运行中刷新计时显示 */
  tick: () => void;
  /** 结束并按当前魔方是否六面同色判定成绩 */
  stop: () => void;
  abort: () => void;
  /** 练习中把魔方重新对齐到本轮打乱态 */
  realign: () => void;
  clearHistory: () => void;
  /** 挂载时订阅动画提交：一旦还原完成自动结算 */
  bind: () => () => void;
}

const scrambleFacelets = (moves: readonly Move[]) => applyAlgorithm(SOLVED_FACELETS, moves);

export const usePracticeStore = create<PracticeStore>((set, get) => {
  const finish = (result: PracticeRecord['result']) => {
    const s = get();
    if (s.status !== 'running' || s.startedAt === null) return;
    const durationMs = Math.max(0, Date.now() - s.startedAt);
    const moves = getCubeSnapshot().moveCount;
    const record = makeRecord(s.scramble, durationMs, moves, result);
    const records = appendRecord(s.records, record);
    saveRecords(records);
    set({
      status: 'finished',
      startedAt: null,
      elapsedMs: durationMs,
      records,
      lastResult: result,
      error: null,
    });
  };

  return {
    status: 'idle',
    scramble: '',
    scrambleMoves: [],
    startedAt: null,
    elapsedMs: 0,
    records: loadRecords(),
    lastResult: null,
    error: null,

    newScramble: (steps = DEFAULT_SCRAMBLE_STEPS) => {
      const moves = generateScramble(steps);
      getCubeSnapshot().loadFacelets(scrambleFacelets(moves), true);
      set({
        status: 'ready',
        scramble: scrambleToString(moves),
        scrambleMoves: moves,
        startedAt: null,
        elapsedMs: 0,
        lastResult: null,
        error: null,
      });
    },

    start: () => {
      const s = get();
      if (!s.scrambleMoves.length) {
        get().newScramble();
        return;
      }
      const target = scrambleFacelets(s.scrambleMoves);
      if (isSolvedFacelets(target)) {
        get().newScramble();
        return;
      }
      // 从干净的打乱态开始计时，避免开始前的误触计入步数
      getCubeSnapshot().loadFacelets(target, true);
      set({
        status: 'running',
        startedAt: Date.now(),
        elapsedMs: 0,
        lastResult: null,
        error: null,
      });
    },

    tick: () => {
      const s = get();
      if (s.status === 'running' && s.startedAt !== null) {
        set({ elapsedMs: Math.max(0, Date.now() - s.startedAt) });
      }
    },

    stop: () => {
      if (get().status !== 'running') return;
      finish(outcomeOf(isSolvedFacelets(getCubeSnapshot().facelets)));
    },

    abort: () => finish('aborted'),

    realign: () => {
      const s = get();
      if (!s.scrambleMoves.length) return;
      getCubeSnapshot().loadFacelets(scrambleFacelets(s.scrambleMoves), true);
    },

    clearHistory: () => {
      clearRecords();
      set({ records: [] });
    },

    bind: () =>
      useCubeStore.subscribe((cube, prev) => {
        if (cube.commitSeq === prev.commitSeq) return;
        if (get().status !== 'running') return;
        if (isSolvedFacelets(cube.facelets)) finish('solved');
      }),
  };
});

/**
 * 全局魔方状态：facelets 是唯一事实源。
 * 3D RenderState 由它派生；动画状态（active + queue）是瞬时状态，动画结束即提交回 facelets。
 *
 * Phase 3 录入层：inputFacelets 是「编辑缓冲」，用颜色编码（ColorCode）；
 * 每次编辑都通过 inputToFacelets 单向派生回 facelets，因此 3D / 校验 / 求解
 * 始终只有一个魔方状态，不存在第二套独立状态。
 */
import { create } from 'zustand';
import type {
  ColorCode,
  ColorScheme,
  Face,
  Facelets,
  InputColor,
  InputFacelets,
  Move,
  ValidationReport,
} from '@/types/cube';
import { FACE_ORDER } from '@/types/cube';
import { CENTER_INDICES } from '@/core/cube/CubeGeometry';
import { SOLVED_FACELETS } from '@/core/cube/CubeState';
import { applyAlgorithm, applyMove } from '@/core/cube/CubeSimulator';
import { ALL_MOVES } from '@/core/cube/CubeNotation';
import { validateFacelets } from '@/core/cube/CubeValidator';
import {
  emptyInput,
  faceIndices,
  faceletsToInput,
  inputToFacelets,
  schemeFromInput,
  solvedInput,
  STANDARD_SCHEME,
} from '@/core/input/InputMapper';
import { loadPersistedInput, persistInput } from '@/core/input/persistence';
import { advance, clear, durationForSpeed, enqueue, IDLE_ANIMATOR } from '@/core/animation/CubeAnimator';
import type { AnimatorState } from '@/core/animation/CubeAnimator';

export interface CubeStore extends AnimatorState {
  facelets: Facelets;
  /** 播放速度倍率：0.5 / 1 / 1.5 / 2 */
  speedMultiplier: number;
  autoRotate: boolean;
  moveCount: number;
  consistencyError: string | null;
  /** 单调递增的「一步动画已提交」序号，供教学播放层精确推进游标 */
  commitSeq: number;
  /** 最近一次提交的逻辑转动 */
  lastCommittedMove: Move | null;
  /** 教学时高亮当前待旋转的几何面（null = 不高亮） */
  highlightFace: Face | null;

  /* ---- Phase 3 录入 ---- */
  inputFacelets: InputFacelets;
  /** 由六个中心块确定的配色方案，决定 3D 贴纸的实际显示颜色 */
  colorScheme: ColorScheme;
  /** 当前画笔颜色，null = 擦除 */
  selectedColor: ColorCode | null;
  activeFace: Face;
  centersLocked: boolean;
  validation: ValidationReport | null;

  enqueueMoves: (moves: readonly Move[] | Move) => void;
  /** 动画播放完毕时由渲染层调用：提交逻辑状态并出队下一条 */
  commitMove: () => void;
  cancelAnimation: () => void;
  resetCube: () => void;
  scramble: (steps?: number) => void;
  setSpeedMultiplier: (v: number) => void;
  setAutoRotate: (v: boolean) => void;
  setHighlightFace: (face: Face | null) => void;
  /** 瞬时对齐到指定状态；resetCounter=true 时同时清零手动步数（练习中心新一轮使用） */
  loadFacelets: (f: Facelets, resetCounter?: boolean) => void;
  /** 动画末态断言：渲染状态反推的 facelets 必须等于 store.facelets */
  checkConsistency: (renderFacelets: Facelets) => void;

  setInputColor: (index: number, color: InputColor) => void;
  setActiveFace: (face: Face) => void;
  setSelectedColor: (code: ColorCode | null) => void;
  setCentersLocked: (v: boolean) => void;
  clearCurrentFace: () => void;
  resetInput: () => void;
  fillSolved: () => void;
  /** 自动填充测试魔方：真实随机合法打乱，不是硬编码答案 */
  fillRandomLegalCube: (steps?: number) => void;
  runValidation: () => ValidationReport;
  /** 录入页挂载时把 3D 状态与录入态对齐（清除跨页残留的动画） */
  syncInputToCube: () => void;
  loadInput: (input: InputFacelets) => void;
}

const sameFacelets = (a: Facelets, b: Facelets) =>
  a.length === b.length && a.every((c, i) => c === b[i]);

/** 初始录入态：六个中心块已按标准配色锁定，其余 48 格待录入 */
export function initialInput(): InputFacelets {
  const input = [...emptyInput()];
  FACE_ORDER.forEach((face, i) => (input[CENTER_INDICES[i]] = STANDARD_SCHEME[face]));
  return input;
}

const persisted = loadPersistedInput();
const initialInputFacelets = persisted?.input ?? initialInput();
const initialScheme = persisted?.scheme ?? STANDARD_SCHEME;

const randomMoves = (n: number): Move[] => {
  const out: Move[] = [];
  let prev = '';
  for (let i = 0; i < n; i++) {
    let m: Move = ALL_MOVES[Math.floor(Math.random() * ALL_MOVES.length)];
    while (m.face === prev) m = ALL_MOVES[Math.floor(Math.random() * ALL_MOVES.length)];
    prev = m.face;
    out.push(m);
  }
  return out;
};

export const useCubeStore = create<CubeStore>((set, get) => {
  /** 所有录入编辑的唯一出口：更新录入态并立即派生回 facelets（3D 实时同步） */
  const commitInput = (input: InputFacelets) => {
    const scheme = schemeFromInput(input) ?? get().colorScheme;
    set({
      inputFacelets: input,
      colorScheme: scheme,
      facelets: inputToFacelets(input, scheme),
      validation: null,
      consistencyError: null,
      ...clear(),
    });
    persistInput({
      input: get().inputFacelets,
      scheme: get().colorScheme,
      activeFace: get().activeFace,
      centersLocked: get().centersLocked,
    });
  };

  return {
    facelets: SOLVED_FACELETS,
    active: null,
    queue: [],
    speedMultiplier: 1,
    autoRotate: false,
    moveCount: 0,
    consistencyError: null,
    commitSeq: 0,
    lastCommittedMove: null,
    highlightFace: null,

    inputFacelets: initialInputFacelets,
    colorScheme: initialScheme,
    selectedColor: 'W',
    activeFace: persisted?.activeFace ?? 'F',
    centersLocked: persisted?.centersLocked ?? true,
    validation: null,

    enqueueMoves: (moves) => {
      const list = Array.isArray(moves) ? moves : [moves];
      const s = get();
      const next = enqueue({ active: s.active, queue: s.queue }, list, durationForSpeed(s.speedMultiplier));
      set(next);
    },

    commitMove: () => {
      const s = get();
      if (!s.active) return;
      const facelets = applyMove(s.facelets, s.active.move);
      const next = advance({ active: s.active, queue: s.queue }, durationForSpeed(s.speedMultiplier));
      set({
        facelets,
        moveCount: s.moveCount + 1,
        commitSeq: s.commitSeq + 1,
        lastCommittedMove: s.active.move,
        ...next,
      });
    },

    cancelAnimation: () => set(clear()),

    resetCube: () =>
      set({
        facelets: SOLVED_FACELETS,
        moveCount: 0,
        consistencyError: null,
        ...clear(),
      }),

    scramble: (steps = 16) => get().enqueueMoves(randomMoves(steps)),

    setSpeedMultiplier: (v) => set({ speedMultiplier: v }),
    setAutoRotate: (v) => set({ autoRotate: v }),
    setHighlightFace: (face) => set({ highlightFace: face }),
    loadFacelets: (f, resetCounter = false) =>
      set({
        facelets: f,
        consistencyError: null,
        ...(resetCounter ? { moveCount: 0 } : {}),
        ...clear(),
      }),

    checkConsistency: (renderFacelets) => {
      const ok = sameFacelets(renderFacelets, get().facelets);
      const msg = ok ? null : '渲染状态与逻辑状态不一致';
      if (!ok) {
        console.error('[Cube] 渲染状态与逻辑状态不一致', renderFacelets.join(''), get().facelets.join(''));
      }
      if (get().consistencyError !== msg) set({ consistencyError: msg });
    },

    /* ---------------- Phase 3 录入动作 ---------------- */

    setInputColor: (index, color) => {
      const s = get();
      if (index < 0 || index >= 54) return;
      if (s.centersLocked && CENTER_INDICES.includes(index)) return;
      if (s.inputFacelets[index] === color) return;
      const next = [...s.inputFacelets];
      next[index] = color;
      commitInput(next);
    },

    setActiveFace: (face) => {
      set({ activeFace: face });
      persistInput({
        input: get().inputFacelets,
        scheme: get().colorScheme,
        activeFace: face,
        centersLocked: get().centersLocked,
      });
    },

    setSelectedColor: (code) => set({ selectedColor: code }),

    setCentersLocked: (v) => {
      set({ centersLocked: v });
      persistInput({
        input: get().inputFacelets,
        scheme: get().colorScheme,
        activeFace: get().activeFace,
        centersLocked: v,
      });
    },

    clearCurrentFace: () => {
      const s = get();
      const next = [...s.inputFacelets];
      // 中心块保留：它决定该面的归属与配色方案
      for (const i of faceIndices(s.activeFace)) {
        if (!CENTER_INDICES.includes(i)) next[i] = null;
      }
      commitInput(next);
    },

    resetInput: () => commitInput(initialInput()),

    fillSolved: () => commitInput(solvedInput(get().colorScheme)),

    fillRandomLegalCube: (steps = 20) => {
      const s = get();
      // 真实随机合法状态：由 18 种基础转动作用在完成态上，再按当前配色转回录入态
      const facelets = applyAlgorithm(SOLVED_FACELETS, randomMoves(steps));
      commitInput(faceletsToInput(facelets, s.colorScheme));
    },

    runValidation: () => {
      const s = get();
      const report = validateFacelets(inputToFacelets(s.inputFacelets, s.colorScheme), s.colorScheme);
      set({ validation: report });
      return report;
    },

    syncInputToCube: () => {
      const s = get();
      set({
        facelets: inputToFacelets(s.inputFacelets, s.colorScheme),
        consistencyError: null,
        ...clear(),
      });
    },

    loadInput: (input) => commitInput(input),
  };
});

/** 供测试与非 React 环境读取当前快照 */
export function getCubeSnapshot(): CubeStore {
  return useCubeStore.getState();
}

/** 纯函数版本的状态推进，供动作队列单测使用 */
export function simulateQueue(moves: readonly Move[], speed = 1): Facelets {
  const speedMs = durationForSpeed(speed);
  let state: AnimatorState = enqueue(IDLE_ANIMATOR, moves, speedMs);
  let facelets: Facelets = SOLVED_FACELETS;
  let guard = 0;
  while (state.active && guard++ < 10000) {
    facelets = applyMove(facelets, state.active.move);
    state = advance(state, speedMs);
  }
  return facelets;
}

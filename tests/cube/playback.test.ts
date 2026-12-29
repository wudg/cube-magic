import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import type { Facelets, Move } from '@/types/cube';
import { applyAlgorithm } from '@/core/cube/CubeSimulator';
import { parseAlgorithm, parseMove } from '@/core/cube/CubeNotation';
import { isSolvedFacelets, SOLVED_FACELETS } from '@/core/cube/CubeState';
import { solverStringToFacelets } from '@/core/cube/CubeMapper';
import { buildTeachingSteps } from '@/core/teaching/TeachingEngine';
import { faceletsAtCursor, PLAYBACK_SPEEDS, remainingMoves } from '@/core/teaching/PlaybackEngine';
import { durationForSpeed } from '@/core/animation/CubeAnimator';
import { getCubeSnapshot, useCubeStore } from '@/stores/cubeStore';
import { usePlaybackStore } from '@/stores/playbackStore';
import { useSolverStore } from '@/stores/solverStore';

const require = createRequire(import.meta.url);
interface CubeOracle {
  asString(): string;
  move(a: string): void;
  solve(maxDepth?: number): string;
  isSolved(): boolean;
}
interface CubeCtor {
  new (): CubeOracle;
  fromString(s: string): CubeOracle;
  random(): CubeOracle;
  initSolver(): void;
}
const Cube = require('cubejs') as CubeCtor;

/** 用 cube.js 生成真实合法状态与真实求解公式（不是硬编码答案） */
function realCase(scramble?: string): { source: Facelets; moves: Move[]; algorithm: string } {
  const c = scramble ? ((() => { const x = new Cube(); x.move(scramble); return x; })()) : Cube.random();
  if (c.isSolved()) return realCase('R U F2');
  const source = solverStringToFacelets(c.asString());
  const algorithm = c.solve();
  return { source, moves: parseAlgorithm(algorithm), algorithm };
}

/** 注入一份「已通过验证闸门」的求解结果，跳过 Worker（Worker 本身由 solver.test.ts 覆盖） */
function setup({ source, moves, algorithm }: ReturnType<typeof realCase>) {
  useCubeStore.getState().loadFacelets(source);
  useCubeStore.getState().setHighlightFace(null);
  useSolverStore.setState({
    status: 'success',
    stage: '求解完成',
    result: {
      algorithm,
      moves: [...moves],
      totalSteps: moves.length,
      verified: true,
    },
    steps: buildTeachingSteps(moves),
    sourceFacelets: [...source],
    cursor: 0,
    error: null,
  });
  usePlaybackStore.setState({ status: 'idle', error: null });
}

/** 模拟 3D 渲染层逐帧推进：每次动画结束调用一次 commitMove */
function drain(max = 500): number {
  let n = 0;
  while (getCubeSnapshot().active && n++ < max) getCubeSnapshot().commitMove();
  return n;
}

const same = (a: Facelets, b: Facelets) => a.length === b.length && a.every((c, i) => c === b[i]);

let unbind: () => void;
beforeAll(() => {
  Cube.initSolver();
});
beforeEach(() => {
  unbind = usePlaybackStore.getState().bind();
});
afterEach(() => unbind());

describe('PlaybackEngine 纯派生', () => {
  it('faceletsAtCursor 等于从输入回放前 N 步', () => {
    const c = realCase('R U F2 L\' D2 B');
    for (let k = 0; k <= c.moves.length; k++) {
      expect(faceletsAtCursor(c.source, c.moves, k)).toEqual(
        applyAlgorithm(c.source, c.moves.slice(0, k)),
      );
    }
  });

  it('remainingMoves 与钳位后的游标一致', () => {
    const c = realCase('U2 R F\' B2');
    expect(remainingMoves(c.moves, 3)).toEqual(c.moves.slice(3));
    expect(remainingMoves(c.moves, -5)).toEqual(c.moves);
    expect(remainingMoves(c.moves, 999)).toEqual([]);
  });

  it('播放速度档位与动画时长映射一致', () => {
    expect(PLAYBACK_SPEEDS).toEqual([0.5, 1, 1.5, 2]);
    expect(durationForSpeed(1)).toBe(400);
    expect(durationForSpeed(2)).toBe(200);
    expect(durationForSpeed(0.5)).toBe(800);
  });
});

describe('一键自动还原（真实公式 + 真实转层队列）', () => {
  it('多组随机合法状态：一键播放后六面同色、游标到底、状态一致', () => {
    const cases = [
      realCase('R U F2 L\' D2 B'),
      realCase('U R2 F B\' L D\' U2'),
      realCase(),
      realCase(),
    ];
    for (const c of cases) {
      setup(c);
      const seqBefore = getCubeSnapshot().commitSeq;

      usePlaybackStore.getState().play();
      expect(usePlaybackStore.getState().status).toBe('playing');
      const committed = drain();

      expect(committed).toBe(c.moves.length);
      expect(getCubeSnapshot().commitSeq - seqBefore).toBe(c.moves.length);
      expect(useSolverStore.getState().cursor).toBe(c.moves.length);
      expect(usePlaybackStore.getState().status).toBe('done');
      expect(usePlaybackStore.getState().error).toBeNull();
      expect(isSolvedFacelets(getCubeSnapshot().facelets)).toBe(true);
      expect(same(getCubeSnapshot().facelets, SOLVED_FACELETS)).toBe(true);
      expect(getCubeSnapshot().consistencyError).toBeNull();
    }
  });

  it('播放途中暂停：保持当前准确状态，继续播放能接着还原', () => {
    const c = realCase('R U F2 L\' D2 B U2 R');
    setup(c);
    usePlaybackStore.getState().play();

    // 先让前 3 步动画提交完成
    for (let i = 0; i < 3; i++) getCubeSnapshot().commitMove();
    const pausedCursor = useSolverStore.getState().cursor;
    usePlaybackStore.getState().pause();

    expect(pausedCursor).toBe(3);
    expect(usePlaybackStore.getState().status).toBe('paused');
    expect(getCubeSnapshot().active).toBeNull();
    expect(getCubeSnapshot().queue).toHaveLength(0);
    expect(same(getCubeSnapshot().facelets, faceletsAtCursor(c.source, c.moves, 3))).toBe(true);

    usePlaybackStore.getState().play();
    drain();
    expect(useSolverStore.getState().cursor).toBe(c.moves.length);
    expect(usePlaybackStore.getState().status).toBe('done');
    expect(isSolvedFacelets(getCubeSnapshot().facelets)).toBe(true);
  });

  it('下一步只执行一个公式，并与派生状态一致', () => {
    const c = realCase('R U F2 L\' D2 B');
    setup(c);
    for (let k = 1; k <= 3; k++) {
      usePlaybackStore.getState().stepNext();
      expect(usePlaybackStore.getState().status).toBe('animating');
      expect(drain()).toBe(1);
      expect(useSolverStore.getState().cursor).toBe(k);
      expect(usePlaybackStore.getState().status).toBe('paused');
      expect(same(getCubeSnapshot().facelets, faceletsAtCursor(c.source, c.moves, k))).toBe(true);
    }
  });

  it('上一步执行逆操作，状态精确回退', () => {
    const c = realCase('R U F2 L\' D2 B');
    setup(c);
    usePlaybackStore.getState().stepNext();
    drain();
    usePlaybackStore.getState().stepNext();
    drain();

    const seq = getCubeSnapshot().commitSeq;
    usePlaybackStore.getState().stepPrev();
    expect(getCubeSnapshot().active?.move.notation).toBe(
      c.moves[1].suffix === '' ? `${c.moves[1].face}'` : c.moves[1].suffix === "'" ? c.moves[1].face : c.moves[1].notation,
    );
    drain();
    expect(getCubeSnapshot().commitSeq - seq).toBe(1);
    expect(useSolverStore.getState().cursor).toBe(1);
    expect(usePlaybackStore.getState().status).toBe('paused');
    expect(same(getCubeSnapshot().facelets, faceletsAtCursor(c.source, c.moves, 1))).toBe(true);
  });

  it('跳转到任意步骤：瞬时对齐魔方状态，无残留动画', () => {
    const c = realCase('R U F2 L\' D2 B U2 R\' F');
    setup(c);
    for (const k of [0, 3, 7, c.moves.length, 1]) {
      usePlaybackStore.getState().jumpTo(k);
      expect(useSolverStore.getState().cursor).toBe(k);
      expect(getCubeSnapshot().active).toBeNull();
      expect(same(getCubeSnapshot().facelets, faceletsAtCursor(c.source, c.moves, k))).toBe(true);
    }
    usePlaybackStore.getState().jumpTo(c.moves.length);
    expect(usePlaybackStore.getState().status).toBe('done');
    expect(isSolvedFacelets(getCubeSnapshot().facelets)).toBe(true);
  });

  it('重新播放与回到第一步', () => {
    const c = realCase('R U F2 L\' D2 B');
    setup(c);
    usePlaybackStore.getState().replay();
    expect(useSolverStore.getState().cursor).toBe(0);
    expect(usePlaybackStore.getState().status).toBe('playing');
    drain();
    expect(usePlaybackStore.getState().status).toBe('done');

    usePlaybackStore.getState().reset();
    expect(usePlaybackStore.getState().status).toBe('idle');
    expect(useSolverStore.getState().cursor).toBe(0);
    expect(same(getCubeSnapshot().facelets, c.source)).toBe(true);
  });

  it('播放速度影响动画时长，180° 按 1.4 倍', () => {
    const c = realCase('R U F2 L\' D2 B');
    setup(c);
    useCubeStore.getState().setSpeedMultiplier(2);
    usePlaybackStore.getState().play();
    expect(getCubeSnapshot().active?.durationMs).toBe(
      Math.round((400 / 2) * (c.moves[0].suffix === '2' ? 1.4 : 1)),
    );
    useCubeStore.getState().setSpeedMultiplier(1);
  });

  it('动画提交与公式不一致时报错并暂停，绝不静默推进游标', () => {
    const c = realCase('R U F2 L\' D2 B');
    setup(c);
    usePlaybackStore.getState().play();
    const before = useSolverStore.getState().cursor;

    // 伪造一次不属于公式的动画提交
    useCubeStore.setState({
      commitSeq: getCubeSnapshot().commitSeq + 1,
      lastCommittedMove: parseMove('B2'),
    });

    expect(usePlaybackStore.getState().status).toBe('paused');
    expect(usePlaybackStore.getState().error).toContain('不一致');
    expect(useSolverStore.getState().cursor).toBe(before);
    expect(getCubeSnapshot().active).toBeNull();
  });
});

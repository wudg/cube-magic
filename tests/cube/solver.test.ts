import { describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';
import type { Facelets } from '@/types/cube';
import type { SolverRequest, SolverResponse } from '@/types/worker';
import { SolverClient, type SolverWorkerLike } from '@/core/cube/CubeSolver';
import { verifySolution } from '@/core/solver/SolveVerifier';
import { buildTeachingSteps, clampCursor, stepStateAt } from '@/core/teaching/TeachingEngine';
import { applyMove } from '@/core/cube/CubeSimulator';
import { faceletsToSolverString, solverStringToFacelets } from '@/core/cube/CubeMapper';
import { parseAlgorithm, moveToSpec, ALL_MOVES } from '@/core/cube/CubeNotation';
import { emptyFacelets, SOLVED_FACELETS, SOLVED_STRING } from '@/core/cube/CubeState';

const require = createRequire(import.meta.url);
interface CubeOracle {
  asString(): string;
  move(a: string): void;
  clone(): CubeOracle;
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

/** 固定的合法打乱序列（只用来构造状态，还原公式始终由求解器计算，不是硬编码答案） */
const KNOWN_SCRAMBLES = [
  "R U R' U'",
  "F2 L D B2 R' U",
  "B L2 D' R F2 U' B2 L D",
  "U R2 F' L D2 B U' R2 F L' D",
];

const faceletsOf = (scramble: string): Facelets => {
  const c = new Cube();
  c.move(scramble);
  return solverStringToFacelets(c.asString());
};

describe('求解结果验证闸门（与 cube.js 端到端交叉验证）', () => {
  it('预热 initSolver 后可求解', () => {
    Cube.initSolver();
    expect(typeof new Cube().solve).toBe('function');
  }, 60_000);

  it('4 组已知合法打乱：求解公式回放后必须到达完成态', () => {
    for (const scramble of KNOWN_SCRAMBLES) {
      const initial = faceletsOf(scramble);
      const oracle = Cube.fromString(faceletsToSolverString(initial));
      const algorithm = oracle.solve(22);
      const outcome = verifySolution(initial, algorithm);
      expect(outcome.verified, `${scramble} → ${algorithm}`).toBe(true);
      expect(outcome.finalFacelets.join('')).toBe(SOLVED_STRING);
      expect(outcome.totalSteps).toBe(algorithm.trim().split(/\s+/).filter(Boolean).length);
      expect(outcome.reason).toBeNull();
    }
  }, 60_000);

  it('12 组随机合法状态：公式解析 → 逐步回放 → 六面同色', () => {
    for (let t = 0; t < 12; t++) {
      const oracle = Cube.random();
      const str = oracle.asString();
      const algorithm = oracle.solve(22);
      const outcome = verifySolution(solverStringToFacelets(str), algorithm);
      expect(outcome.verified, `第 ${t} 组 ${str} → ${algorithm}`).toBe(true);
      expect(outcome.finalFacelets.join('')).toBe(SOLVED_STRING);
    }
  }, 60_000);

  it('回放每一步都与 cube.js 的 facelet 串逐字符一致', () => {
    for (const scramble of KNOWN_SCRAMBLES.slice(0, 3)) {
      const initial = faceletsOf(scramble);
      const algorithm = Cube.fromString(faceletsToSolverString(initial)).solve(22);
      const moves = parseAlgorithm(algorithm);
      let simulated = initial;
      const oracle = Cube.fromString(faceletsToSolverString(initial));
      for (const move of moves) {
        simulated = applyMove(simulated, move);
        oracle.move(move.notation);
        expect(faceletsToSolverString(simulated)).toBe(oracle.asString());
      }
      expect(oracle.isSolved()).toBe(true);
    }
  }, 60_000);

  it('非法公式 / 合法但未还原的公式一律不放行', () => {
    const scrambled = faceletsOf("R U F2 L' D2 B");
    const cases = ['X', '', 'R', 'R U M', "R U R' U'"];
    for (const algorithm of cases) {
      const outcome = verifySolution(scrambled, algorithm);
      expect(outcome.verified, `公式 ${algorithm}`).toBe(false);
      expect(outcome.reason).toBeTruthy();
      expect(outcome.finalFacelets.join('')).not.toBe(SOLVED_STRING);
    }
    expect(verifySolution(scrambled, 'X').reason).toContain('非法转动记法');
    expect(verifySolution(scrambled, 'R').reason).toContain('未达到标准完成态');
  });

  it('完成态 + 空公式 = 0 步且通过；不完整状态被拒绝', () => {
    const ok = verifySolution(SOLVED_FACELETS, '');
    expect(ok.verified).toBe(true);
    expect(ok.totalSteps).toBe(0);
    expect(verifySolution(emptyFacelets(), 'R').verified).toBe(false);
    expect(verifySolution(emptyFacelets(), 'R').reason).toContain('不完整');
  });

  it('18 种基础公式全部可解析为统一动画指令', () => {
    for (const move of ALL_MOVES) {
      const spec = moveToSpec(move);
      expect(spec.angleRad).toBeCloseTo((spec.quarterTurns * Math.PI) / 2);
      expect([0, 1, 2]).toContain(spec.axis);
      expect([-1, 1]).toContain(spec.layer);
    }
  });
});

describe('TeachingEngine 步骤派生', () => {
  it('步骤说明机械来自标准记法，不虚构分层教学', () => {
    const steps = buildTeachingSteps(parseAlgorithm("R U' F2"));
    expect(steps).toHaveLength(3);
    expect(steps.map((s) => s.move.notation)).toEqual(['R', "U'", 'F2']);
    expect(steps.map((s) => s.degrees)).toEqual([90, 90, 180]);
    expect(steps[0].description).toContain('右面');
    expect(steps[1].description).toContain('逆时针');
    expect(steps[2].description).toContain('180');
    expect(steps.every((s) => s.state === 'pending')).toBe(true);
    expect(steps[0].observeHint).toContain('正对右面');
  });

  it('cursor 边界与步骤状态', () => {
    expect(stepStateAt(0, 0)).toBe('current');
    expect(stepStateAt(2, 1)).toBe('done');
    expect(stepStateAt(2, 3)).toBe('pending');
    expect(clampCursor(-1, 5)).toBe(0);
    expect(clampCursor(99, 5)).toBe(5);
  });
});

/** 可注入的 Worker 替身：完整实现协议，用于测试代理而不启动真实浏览器 Worker */
class MockWorker implements SolverWorkerLike {
  onmessage: ((event: MessageEvent<SolverResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  readonly sent: SolverRequest[] = [];
  terminated = false;

  constructor(private readonly handler?: (req: SolverRequest, worker: MockWorker) => void) {}

  postMessage(message: SolverRequest): void {
    this.sent.push(message);
    if (this.handler) {
      this.handler(message, this);
    } else if (message.type === 'INIT') {
      this.emit({ type: 'READY' });
    } else {
      this.emit({ type: 'RESULT', id: message.id, algorithm: "R U R' U'" });
    }
  }

  terminate(): void {
    this.terminated = true;
  }

  emit(response: SolverResponse): void {
    this.onmessage?.({ data: response } as MessageEvent<SolverResponse>);
  }
}

const FACELET_STR = 'U'.repeat(54);

describe('CubeSolver 消息协议代理', () => {
  it('INIT → READY → SOLVE → RESULT，id 与 maxDepth 正确', async () => {
    const worker = new MockWorker();
    const onProgress = vi.fn();
    const client = new SolverClient({ createWorker: () => worker, onProgress });
    expect(client.isReady).toBe(false);
    await client.init();
    expect(client.isReady).toBe(true);
    const algorithm = await client.solve(FACELET_STR);
    expect(algorithm).toBe("R U R' U'");
    expect(worker.sent).toEqual([
      { type: 'INIT' },
      { type: 'SOLVE', id: 's1', facelets: FACELET_STR, maxDepth: 22 },
    ]);
  });

  it('PROGRESS 阶段提示传给主线程', async () => {
    const worker = new MockWorker((req, w) => {
      w.emit({ type: 'PROGRESS', stage: '正在预计算…' });
      if (req.type === 'INIT') w.emit({ type: 'READY' });
      else w.emit({ type: 'RESULT', id: req.id, algorithm: 'R' });
    });
    const onProgress = vi.fn();
    const client = new SolverClient({ createWorker: () => worker, onProgress });
    await client.solve(FACELET_STR);
    expect(onProgress).toHaveBeenCalledWith('正在预计算…');
  });

  it('过期 id 的 RESULT 被丢弃，超时后 reject', async () => {
    const worker = new MockWorker((req, w) => {
      if (req.type === 'INIT') w.emit({ type: 'READY' });
      else w.emit({ type: 'RESULT', id: 'wrong-id', algorithm: 'R' });
    });
    const client = new SolverClient({ createWorker: () => worker, solveTimeoutMs: 30 });
    await expect(client.solve(FACELET_STR)).rejects.toThrow('求解超时');
  });

  it('ERROR 按 id 传给对应请求；INIT 全局错误传给预热', async () => {
    const w1 = new MockWorker((req, w) => {
      if (req.type === 'INIT') w.emit({ type: 'READY' });
      else w.emit({ type: 'ERROR', id: req.id, message: 'Cube not solvable' });
    });
    await expect(new SolverClient({ createWorker: () => w1 }).solve(FACELET_STR)).rejects.toThrow(
      'Cube not solvable',
    );

    const w2 = new MockWorker((req, w) => {
      if (req.type === 'INIT') w.emit({ type: 'ERROR', id: '', message: '预热失败' });
    });
    await expect(new SolverClient({ createWorker: () => w2 }).init()).rejects.toThrow('预热失败');
  });

  it('dispose 终止旧 Worker 并让重试重新走 INIT + SOLVE', async () => {
    const workers: MockWorker[] = [];
    const client = new SolverClient({
      createWorker: () => {
        const w = new MockWorker();
        workers.push(w);
        return w;
      },
    });
    await client.solve(FACELET_STR);
    expect(workers[0].sent[0].type).toBe('INIT');
    client.dispose();
    expect(workers[0].terminated).toBe(true);
    expect(client.isReady).toBe(false);
    await client.solve(FACELET_STR);
    expect(workers).toHaveLength(2);
    expect(workers[1].sent.map((m) => m.type)).toEqual(['INIT', 'SOLVE']);
  });
});

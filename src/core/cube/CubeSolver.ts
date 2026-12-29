/**
 * CubeSolver —— 主线程侧的 Worker 消息代理（对应 docs/TECH_ARCHITECTURE.md §6.2）。
 *
 * 这里不 import cubejs，保证 Core 在 Node/Vitest 环境可直接测试；
 * 求解算法只存在于 workers/solver.worker.ts。
 */
import { INIT_TIMEOUT_MS, SOLVE_TIMEOUT_MS } from '@/types/worker';
import type { SolverRequest, SolverResponse } from '@/types/worker';

export type SolverWorkerLike = Pick<Worker, 'postMessage' | 'terminate' | 'onmessage' | 'onerror'>;

export interface SolverClientOptions {
  /** 可注入 Worker 工厂：真实环境用默认实现，测试用 mock */
  createWorker?: () => SolverWorkerLike;
  initTimeoutMs?: number;
  solveTimeoutMs?: number;
  onProgress?: (stage: string) => void;
}

interface Waiter<T> {
  resolve: (value: T) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

const defaultCreateWorker = (): SolverWorkerLike =>
  new Worker(new URL('../../workers/solver.worker.ts', import.meta.url), {
    type: 'module',
  }) as SolverWorkerLike;

export class SolverClient {
  private readonly createWorker: () => SolverWorkerLike;
  private readonly initTimeoutMs: number;
  private readonly solveTimeoutMs: number;
  private readonly onProgress?: (stage: string) => void;

  private worker: SolverWorkerLike | null = null;
  private ready = false;
  private seq = 0;
  private readyWaiters: Waiter<void>[] = [];
  private readonly pending = new Map<string, Waiter<string>>();

  constructor(options: SolverClientOptions = {}) {
    this.createWorker = options.createWorker ?? defaultCreateWorker;
    this.initTimeoutMs = options.initTimeoutMs ?? INIT_TIMEOUT_MS;
    this.solveTimeoutMs = options.solveTimeoutMs ?? SOLVE_TIMEOUT_MS;
    this.onProgress = options.onProgress;
  }

  get isReady(): boolean {
    return this.ready;
  }

  private ensureWorker(): SolverWorkerLike {
    if (this.worker) return this.worker;
    const worker = this.createWorker();
    worker.onmessage = (event: MessageEvent<SolverResponse>) => this.handle(event.data);
    worker.onerror = () => this.failAll(new Error('求解 Worker 加载或运行失败'));
    this.worker = worker;
    return worker;
  }

  /** 预热：触发 Cube.initSolver()（约 4-5s），READY 后 resolve */
  async init(): Promise<void> {
    if (this.ready) return;
    const worker = this.ensureWorker();
    return new Promise<void>((resolve, reject) => {
      const waiter: Waiter<void> = {
        resolve,
        reject,
        timer: setTimeout(() => {
          this.readyWaiters = this.readyWaiters.filter((w) => w !== waiter);
          reject(new Error('求解器预热超时，请重试'));
        }, this.initTimeoutMs),
      };
      this.readyWaiters.push(waiter);
      worker.postMessage({ type: 'INIT' } satisfies SolverRequest);
    });
  }

  /** 求解：返回还原公式字符串；不负责验证，验证由 SolveVerifier 闸门完成 */
  async solve(facelets: string, maxDepth = 22): Promise<string> {
    await this.init();
    const worker = this.ensureWorker();
    const id = `s${++this.seq}`;
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('求解超时，请重试'));
      }, this.solveTimeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      worker.postMessage({ type: 'SOLVE', id, facelets, maxDepth } satisfies SolverRequest);
    });
  }

  /** 终止当前 Worker 并清空等待者，用于失败后的「重新 INIT + SOLVE」重试 */
  dispose(): void {
    this.failAll(new Error('求解器已重置'));
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
  }

  private handle(message: SolverResponse): void {
    switch (message.type) {
      case 'READY': {
        this.ready = true;
        const waiters = this.readyWaiters.splice(0);
        for (const waiter of waiters) {
          clearTimeout(waiter.timer);
          waiter.resolve();
        }
        break;
      }
      case 'PROGRESS':
        this.onProgress?.(message.stage);
        break;
      case 'RESULT': {
        const waiter = this.pending.get(message.id);
        if (!waiter) return; // 超时或重试后的过期结果，直接丢弃
        this.pending.delete(message.id);
        clearTimeout(waiter.timer);
        waiter.resolve(message.algorithm);
        break;
      }
      case 'ERROR': {
        if (message.id === '') {
          const waiters = this.readyWaiters.splice(0);
          for (const waiter of waiters) {
            clearTimeout(waiter.timer);
            waiter.reject(new Error(message.message));
          }
          return;
        }
        const waiter = this.pending.get(message.id);
        if (!waiter) return;
        this.pending.delete(message.id);
        clearTimeout(waiter.timer);
        waiter.reject(new Error(message.message));
        break;
      }
    }
  }

  private failAll(error: Error): void {
    for (const waiter of this.readyWaiters.splice(0)) {
      clearTimeout(waiter.timer);
      waiter.reject(error);
    }
    for (const waiter of this.pending.values()) {
      clearTimeout(waiter.timer);
      waiter.reject(error);
    }
    this.pending.clear();
  }
}

/**
 * 求解 Worker —— 全项目唯一允许 import cubejs 的地方。
 *
 * cubejs@1.3.2 是 CoffeeScript 编译的 CommonJS（无 .d.ts、带 npm@6 遗留依赖），
 * 通过 Vite 的 worker 模块打包 + CJS 互操作加载；主线程只经消息协议与之通信。
 */
import Cube from 'cubejs';
import type { SolverRequest, SolverResponse } from '@/types/worker';

/** DOM lib 下 self 被推断为 Window，这里收敛成 Worker 需要的最小接口 */
type WorkerScope = {
  onmessage: ((event: MessageEvent<SolverRequest>) => void) | null;
  postMessage: (message: SolverResponse) => void;
};

const ctx = self as unknown as WorkerScope;
const post = (message: SolverResponse) => ctx.postMessage(message);
const messageOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

let ready = false;

function ensureReady() {
  // 重复 INIT 必须回 READY，否则客户端重试时会一直等不到确认
  if (ready) {
    post({ type: 'READY' });
    return;
  }
  // initSolver = computeMoveTables + computePruningTables，约 4-5s，重复调用幂等
  post({ type: 'PROGRESS', stage: '正在预计算移动表与剪枝表（约 4-5 秒）…' });
  Cube.initSolver();
  ready = true;
  post({ type: 'READY' });
}

function solve(id: string, facelets: string, maxDepth = 22) {
  if (!ready) ensureReady();
  if (facelets.length !== 54) throw new Error(`facelet 串长度必须为 54，当前 ${facelets.length}`);

  post({ type: 'PROGRESS', stage: '正在搜索两阶段还原公式…' });
  const cube = Cube.fromString(facelets);
  // cube.js 的 fromString 对非法串会静默回退，这里做一次回读自检（主线程另有 10 项校验）
  if (cube.asString() !== facelets) {
    throw new Error('facelet 串无法被求解器解析，可能是非法魔方状态');
  }
  const algorithm = cube.solve(maxDepth);
  post({ type: 'RESULT', id, algorithm });
}

ctx.onmessage = (event: MessageEvent<SolverRequest>) => {
  const request = event.data;
  try {
    if (request.type === 'INIT') {
      ensureReady();
    } else if (request.type === 'SOLVE') {
      solve(request.id, request.facelets, request.maxDepth);
    }
  } catch (err) {
    post({
      type: 'ERROR',
      id: request.type === 'SOLVE' ? request.id : '',
      message: messageOf(err),
    });
  }
};

/**
 * 求解流程状态：加载态 / 阶段进度 / 结果 / 验证闸门 / 失败重试 / 教学进度初始化。
 *
 * 唯一的魔方状态仍是 cubeStore.facelets；这里只保存「求解任务」的瞬时数据与派生结果。
 * 求解公式必须经 SolveVerifier 回放验证（verified=true）才会写入 result 并放行教学。
 */
import { create } from 'zustand';
import type { Facelets, SolveResult, TeachingStep } from '@/types/cube';
import { SolverClient } from '@/core/cube/CubeSolver';
import { faceletsToSolverString } from '@/core/cube/CubeMapper';
import { verifySolution } from '@/core/solver/SolveVerifier';
import { buildTeachingSteps, clampCursor } from '@/core/teaching/TeachingEngine';
import { inputToFacelets } from '@/core/input/InputMapper';
import { getCubeSnapshot } from './cubeStore';

export type SolverStatus =
  | 'idle'
  | 'initializing'
  | 'ready'
  | 'solving'
  | 'verifying'
  | 'success'
  | 'error';

export interface SolverStore {
  status: SolverStatus;
  stage: string;
  result: SolveResult | null;
  steps: TeachingStep[];
  error: string | null;
  attempts: number;
  /** 本次求解的输入状态快照，用于检测求解期间录入是否被改动 */
  sourceFacelets: Facelets | null;
  /** 教学进度游标，Phase 5 播放控制消费；求解成功时初始化为 0 */
  cursor: number;

  init: () => Promise<void>;
  solve: (facelets: Facelets) => Promise<SolveResult | null>;
  retry: () => Promise<SolveResult | null>;
  /** 教学游标（已执行步数）；只允许播放层在动画提交时推进 */
  setCursor: (cursor: number) => void;
  reset: () => void;
}

const sameFacelets = (a: Facelets | null, b: Facelets | null) =>
  !!a && !!b && a.length === b.length && a.every((c, i) => c === b[i]);

let client: SolverClient | null = null;

function getClient(): SolverClient {
  if (!client) {
    client = new SolverClient({
      onProgress: (stage) => useSolverStore.setState({ stage }),
    });
  }
  return client;
}

export const useSolverStore = create<SolverStore>((set, get) => ({
  status: 'idle',
  stage: '求解器尚未启动',
  result: null,
  steps: [],
  error: null,
  attempts: 0,
  sourceFacelets: null,
  cursor: 0,

  /** 预热（Cube.initSolver 约 4-5s），在录入页空闲时或进入还原页即刻发起 */
  init: async () => {
    const status = get().status;
    if (status === 'initializing' || status === 'solving' || status === 'verifying') return;
    if (getClient().isReady) {
      if (status === 'idle' || status === 'error') set({ status: 'ready', stage: '求解器已就绪' });
      return;
    }
    set({ status: 'initializing', stage: '正在启动求解 Worker…', error: null });
    try {
      await getClient().init();
      if (get().status === 'initializing') set({ status: 'ready', stage: '求解器已就绪' });
    } catch (err) {
      set({
        status: 'error',
        stage: '预热失败',
        error: err instanceof Error ? err.message : String(err),
      });
    }
  },

  solve: async (facelets) => {
    const status = get().status;
    if (status === 'initializing' || status === 'solving' || status === 'verifying') return null;
    const snapshot: Facelets = [...facelets];
    set({
      status: getClient().isReady ? 'solving' : 'initializing',
      stage: getClient().isReady ? '正在转换魔方状态…' : '正在预热求解器…',
      error: null,
      result: null,
      steps: [],
      sourceFacelets: snapshot,
      cursor: 0,
      attempts: get().attempts + 1,
    });

    try {
      const solver = getClient();
      if (!solver.isReady) {
        set({ status: 'initializing', stage: '正在预计算求解查表…' });
        await solver.init();
      }
      set({ status: 'solving', stage: '正在把六面状态转换为 54 字符 facelet 串…' });
      const str = faceletsToSolverString(snapshot);
      const algorithm = await solver.solve(str);

      // 验证闸门：解析公式 → 逻辑层逐步回放 → 末态必须等于标准完成态
      set({ status: 'verifying', stage: '正在逻辑层回放全部公式以验证还原结果…' });
      const outcome = verifySolution(snapshot, algorithm);
      if (!outcome.verified) {
        set({
          status: 'error',
          stage: '验证失败',
          error: `求解结果未通过验证闸门：${outcome.reason ?? '未知原因'}`,
          result: null,
          steps: [],
        });
        return null;
      }

      // 求解期间「录入状态」被改动 → 结果作废（不能用 3D 播放状态判断，回放时它本就会变化）
      const live = getCubeSnapshot();
      if (!sameFacelets(inputToFacelets(live.inputFacelets, live.colorScheme), snapshot)) {
        set({
          status: 'error',
          stage: '状态已变更',
          error: '求解期间魔方录入状态发生了改变，请重新求解',
          result: null,
          steps: [],
        });
        return null;
      }

      const result: SolveResult = {
        algorithm: outcome.algorithm,
        moves: outcome.moves,
        totalSteps: outcome.totalSteps,
        verified: true,
      };
      set({
        status: 'success',
        stage: `求解完成，共 ${result.totalSteps} 步，回放验证通过`,
        result,
        steps: buildTeachingSteps(result.moves),
        cursor: 0,
      });
      return result;
    } catch (err) {
      set({
        status: 'error',
        stage: '求解失败',
        error: err instanceof Error ? err.message : String(err),
        result: null,
        steps: [],
      });
      return null;
    }
  },

  /** 失败重试：重新 INIT + SOLVE（终止旧 Worker，避免过期结果干扰） */
  retry: async () => {
    client?.dispose();
    client = null;
    const live = getCubeSnapshot();
    const source = get().sourceFacelets ?? inputToFacelets(live.inputFacelets, live.colorScheme);
    return get().solve(source);
  },

  setCursor: (cursor) => set({ cursor: clampCursor(cursor, get().steps.length) }),

  reset: () => {
    client?.dispose();
    client = null;
    set({
      status: 'idle',
      stage: '求解器尚未启动',
      result: null,
      steps: [],
      error: null,
      attempts: 0,
      sourceFacelets: null,
      cursor: 0,
    });
  },
}));

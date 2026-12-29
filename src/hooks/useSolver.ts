/** 求解流程 React 封装：空闲预热 + 进入还原页后自动求解 */
import { useEffect, useMemo } from 'react';
import type { Facelets } from '@/types/cube';
import { inputToFacelets } from '@/core/input/InputMapper';
import { useCubeStore } from '@/stores/cubeStore';
import { useSolverStore } from '@/stores/solverStore';

/** 求解目标：录入态派生的 facelets，与 3D 播放进度无关 */
export function useInputFacelets(): Facelets {
  const inputFacelets = useCubeStore((s) => s.inputFacelets);
  const colorScheme = useCubeStore((s) => s.colorScheme);
  return useMemo(
    () => inputToFacelets(inputFacelets, colorScheme),
    [inputFacelets, colorScheme],
  );
}

/** 在录入页挂载时利用空闲时间预热 initSolver，避免求解时干等 4-5 秒 */
export function useSolverWarmup(): void {
  const init = useSolverStore((s) => s.init);
  useEffect(() => {
    const run = () => void init();
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(run, { timeout: 2000 });
      return () => cancelIdleCallback(id);
    }
    const id = window.setTimeout(run, 300);
    return () => window.clearTimeout(id);
  }, [init]);
}

/**
 * 自动求解：求解目标恒为「录入态派生的 facelets」，与 3D 教学播放进度解耦。
 * 这样播放过程中 facelets 逐步变化也不会被误判为「换了魔方」而重新求解。
 * 失败状态不会自动重试，必须由用户点击「重新求解」。
 */
export function useAutoSolve(enabled: boolean): void {
  const solve = useSolverStore((s) => s.solve);
  const status = useSolverStore((s) => s.status);
  const result = useSolverStore((s) => s.result);
  const sourceFacelets: Facelets | null = useSolverStore((s) => s.sourceFacelets);
  const attempts = useSolverStore((s) => s.attempts);
  const target = useInputFacelets();

  const key = target.join('');
  const sourceKey = sourceFacelets?.join('') ?? '';

  useEffect(() => {
    if (!enabled) return;
    if (status === 'initializing' || status === 'solving' || status === 'verifying') return;
    if (status === 'success' && result?.verified && sourceKey === key) return;
    // 预热超时（attempts=0，尚未真正发起过求解）自动补齐一次；之后的失败交给用户手动重试
    if (status === 'error' && attempts >= 1) return;
    void solve(target);
  }, [enabled, key, sourceKey, status, result, solve, target, attempts]);
}

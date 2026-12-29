import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { buttonStyles } from '@/components/common/ui/buttonStyles';
import { CubeViewport } from '@/components/cube/CubeViewport';
import { PlaybackControls } from '@/components/teaching/PlaybackControls';
import { SolutionPanel } from '@/components/solver/SolutionPanel';
import { SolverStatusCard } from '@/components/solver/SolverStatusCard';
import { StepList } from '@/components/solver/StepList';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';
import { ROUTES } from '@/constants/config';
import { useAutoSolve, useInputFacelets } from '@/hooks/useSolver';
import { useCubeStore } from '@/stores/cubeStore';
import { usePlaybackStore } from '@/stores/playbackStore';
import { useSolverStore } from '@/stores/solverStore';

export function CubeSolver() {
  const navigate = useNavigate();
  const facelets = useCubeStore((s) => s.facelets);
  const validation = useCubeStore((s) => s.validation);
  const runValidation = useCubeStore((s) => s.runValidation);
  const syncInputToCube = useCubeStore((s) => s.syncInputToCube);

  const status = useSolverStore((s) => s.status);
  const stage = useSolverStore((s) => s.stage);
  const error = useSolverStore((s) => s.error);
  const attempts = useSolverStore((s) => s.attempts);
  const result = useSolverStore((s) => s.result);
  const steps = useSolverStore((s) => s.steps);
  const cursor = useSolverStore((s) => s.cursor);
  const solve = useSolverStore((s) => s.solve);
  const retry = useSolverStore((s) => s.retry);

  const jumpTo = usePlaybackStore((s) => s.jumpTo);
  const playbackReset = usePlaybackStore((s) => s.reset);

  // 进入还原页时：对齐 3D 与录入态，并重新确认 10 项合法性检查（刷新后也不会丢失闸门）
  useEffect(() => {
    syncInputToCube();
    runValidation();
  }, [syncInputToCube, runValidation]);

  // 求解公式更新后，把播放进度与 3D 状态重置到该公式的第一步
  const algorithm = result?.algorithm ?? '';
  useEffect(() => {
    if (algorithm) playbackReset();
  }, [algorithm, playbackReset]);

  const valid = validation?.valid === true;
  const solveTarget = useInputFacelets();
  useAutoSolve(valid);

  const busy = status === 'initializing' || status === 'solving' || status === 'verifying';
  const verified = result?.verified === true;
  const selectedIndex = Math.min(cursor, Math.max(0, steps.length - 1));
  const selectedStep = steps[selectedIndex] ?? null;
  const faceletString = facelets.map((c) => c ?? '-').join('');

  return (
    <PageContainer className="py-10">
      <PageHeader
        eyebrow="Solver, verification & playback"
        title="智能还原"
        description="Kociemba 两阶段算法在 Web Worker 中求解，公式回放到完成态才放行；随后按步骤驱动真实 3D 转层动画，可一键自动还原、暂停、单步与任意跳转。"
        phase="Phase 5"
      />

      {!valid && (
        <Card className="mb-5 border-danger/30 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[14px] font-medium text-danger">
              <ShieldAlert size={16} /> 录入状态未通过合法性检查，求解已暂停
            </h2>
            <Badge tone="danger">闸门未放行</Badge>
          </div>
          <ul className="mt-3 space-y-1 text-[12px] leading-relaxed text-muted-foreground">
            {(validation?.issues ?? [{ message: '正在检查录入状态…' }]).slice(0, 5).map((issue, i) => (
              <li key={i}>· {issue.message}</li>
            ))}
          </ul>
          <button
            className={`${buttonStyles('outline', 'sm')} mt-4`}
            onClick={() => navigate(ROUTES.input)}
          >
            <ArrowLeft size={14} /> 返回录入页
          </button>
        </Card>
      )}

      <div className="grid min-w-0 gap-4 lg:grid-cols-[250px_minmax(0,1fr)_280px]">
        <StepList
          steps={steps}
          cursor={cursor}
          selectedIndex={selectedIndex}
          onSelect={jumpTo}
          loading={busy}
        />

        <div className="order-first flex min-w-0 flex-col gap-4 lg:order-none">
          <CubeViewport
            showControls
            className="h-[360px] overflow-hidden rounded-[var(--radius-card)] border border-border sm:h-[500px]"
          />
          <SolverStatusCard
            status={status}
            stage={stage}
            error={error}
            attempts={attempts}
            verified={verified}
            onRetry={() => void retry()}
            onSolveAgain={() => void solve(solveTarget)}
          />
        </div>

        <SolutionPanel result={result} selectedStep={selectedStep} faceletString={faceletString} />
      </div>

      <PlaybackControls />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          当前公式每一步都来自求解器并返回统一的动画指令；动画结束会断言 3D 视觉末态等于逻辑层
          applyMove 的结果。
        </p>
        <button className={buttonStyles('outline', 'sm')} onClick={() => navigate(ROUTES.input)}>
          <ArrowLeft size={14} /> 返回录入
        </button>
      </div>
    </PageContainer>
  );
}

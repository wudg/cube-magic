import { useEffect } from 'react';
import { CubeViewport } from '@/components/cube/CubeViewport';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';
import { MovePad } from '@/components/practice/MovePad';
import { RecordPanel } from '@/components/practice/RecordPanel';
import { TimerPanel } from '@/components/practice/TimerPanel';
import { StatusBar } from '@/components/cube/StatusBar';
import { usePracticeStore } from '@/stores/practiceStore';
import { useCubeStore } from '@/stores/cubeStore';
import { isSolvedFacelets } from '@/core/cube/CubeState';

export function Practice() {
  const bind = usePracticeStore((s) => s.bind);
  const newScramble = usePracticeStore((s) => s.newScramble);
  const scramble = usePracticeStore((s) => s.scramble);
  const status = usePracticeStore((s) => s.status);

  // 首次进入生成一组随机合法打乱，并订阅动画提交以自动结算六面同色
  useEffect(() => {
    if (!scramble || status === 'idle') newScramble();
  }, [scramble, status, newScramble]);
  useEffect(() => bind(), [bind]);

  const facelets = useCubeStore((s) => s.facelets);
  const solved = isSolvedFacelets(facelets);

  return (
    <PageContainer className="py-10">
      <PageHeader
        eyebrow="Practice"
        title="练习中心"
        description="随机合法打乱、真实 3D 手动还原、计时与步数统计；六面同色自动结算，成绩保存在浏览器 localStorage。"
        phase="Phase 6"
      />

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="order-first flex min-w-0 flex-col gap-4 lg:order-none">
          <CubeViewport
            showControls
            className="h-[340px] overflow-hidden rounded-[var(--radius-card)] border border-border sm:h-[440px]"
          />
          <TimerPanel />
          <StatusBar />
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <MovePad />
          <RecordPanel />
          <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">
            打乱公式由 18 种基础转动随机生成（相邻不同面），作用到完成态后即为合法的练习起点；
            成绩中的步数只统计你在计时期间真实执行的转层动画。
            {solved && ' 当前魔方为完成态。'}
          </p>
        </div>
      </div>
    </PageContainer>
  );
}

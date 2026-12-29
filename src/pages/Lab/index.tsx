import { ControlPanel } from '@/components/cube/ControlPanel';
import { CubeViewport } from '@/components/cube/CubeViewport';
import { StatusBar } from '@/components/cube/StatusBar';
import { PageHeader } from '@/components/layout/PageContainer';
import { PageContainer } from '@/components/layout/PageContainer';

export function Lab() {
  return (
    <PageContainer className="py-10">
      <PageHeader
        eyebrow="3D engine lab"
        title="3D 魔方引擎"
        description="27 个独立小立方体、真实转层动画与 18 种基础转动。拖动旋转视角、滚轮缩放，视角操作不会改变魔方状态。"
        phase="Phase 2"
      />

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <ControlPanel />
        <div className="flex flex-col gap-4">
          <CubeViewport
            showControls
            className="h-[420px] overflow-hidden rounded-[var(--radius-card)] border border-border sm:h-[560px]"
          />
          <StatusBar />
        </div>
      </div>
    </PageContainer>
  );
}

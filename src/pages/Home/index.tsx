import { ArrowRight, Box, Cpu, LayoutGrid, PlayCircle, Timer, Sparkles } from 'lucide-react';
import { Badge } from '@/components/common/ui/Badge';
import { ButtonLink } from '@/components/common/ui/Button';
import { Card } from '@/components/common/ui/Card';
import { CubeViewport } from '@/components/cube/CubeViewport';
import { PageContainer } from '@/components/layout/PageContainer';
import { FEATURES, FLOW_STEPS, ROUTES, SITE } from '@/constants/config';
import type { FeatureItem } from '@/constants/config';

const ICONS: Record<FeatureItem['icon'], typeof LayoutGrid> = {
  grid: LayoutGrid,
  cpu: Cpu,
  play: PlayCircle,
  timer: Timer,
};

export function Home() {
  return (
    <PageContainer>
      <section className="grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-20">
        <div>
          <Badge tone="primary" className="mb-6">
            <Sparkles size={12} className="mr-1.5" /> 3D 交互式魔方教学
          </Badge>
          <h1 className="text-4xl leading-tight font-medium tracking-tight sm:text-5xl lg:text-[56px]">
            {SITE.name}
          </h1>
          <p className="mt-4 text-lg text-gradient sm:text-xl">{SITE.slogan}</p>
          <p className="mt-5 max-w-lg text-sm leading-7 text-muted-foreground sm:text-[15px]">
            {SITE.description}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to={ROUTES.input} size="lg">
              开始还原 <ArrowRight size={17} />
            </ButtonLink>
            <ButtonLink to={ROUTES.basics} size="lg" variant="secondary">
              <Box size={17} /> 魔方教学
            </ButtonLink>
            <ButtonLink to={ROUTES.practice} size="lg" variant="outline">
              随机练习
            </ButtonLink>
          </div>

          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-border/70 pt-6 text-[13px]">
            {['真实 3D 转层', 'Kociemba 自动求解', '逐步公式讲解'].map((t) => (
              <span key={t} className="flex items-center gap-2 text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {t}
              </span>
            ))}
          </div>
        </div>

        <Card className="relative overflow-hidden p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-[11px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
              Cube preview
            </span>
            <span className="flex gap-1.5">
              <i className="h-2 w-2 rounded-full bg-success/70" />
              <i className="h-2 w-2 rounded-full bg-warning/70" />
              <i className="h-2 w-2 rounded-full bg-border-strong" />
            </span>
          </div>
          <CubeViewport
            autoRotate
            className="aspect-[4/3] w-full overflow-hidden rounded-[10px] border border-border/60"
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4">
            <Badge tone="success">实时 3D</Badge>
            <span className="text-xs text-muted-foreground">
              27 个小立方体 · 可拖动观察与缩放
            </span>
          </div>
        </Card>
      </section>

      <section className="pb-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-medium tracking-[0.2em] text-primary-soft uppercase">
              Features
            </span>
            <h2 className="mt-2 text-xl font-medium sm:text-2xl">核心功能</h2>
          </div>
          <span className="hidden text-xs text-muted-foreground sm:block">按阶段逐步上线</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => {
            const Icon = ICONS[f.icon];
            return (
              <Card key={f.title} glass className="p-5 transition-colors duration-200 hover:border-primary/40">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-[10px] border border-primary/25 bg-primary/10 text-primary-soft">
                  <Icon size={19} />
                </div>
                <h3 className="text-[15px] font-medium">{f.title}</h3>
                <p className="mt-2 text-[13px] leading-6 text-muted-foreground">{f.description}</p>
                <Badge tone="neutral" className="mt-4">{f.phase}</Badge>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="pb-16">
        <div className="mb-6">
          <span className="text-[11px] font-medium tracking-[0.2em] text-primary-soft uppercase">
            How it works
          </span>
          <h2 className="mt-2 text-xl font-medium sm:text-2xl">还原流程</h2>
        </div>
        <Card className="p-6 sm:p-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FLOW_STEPS.map((s) => (
              <div key={s.order} className="relative">
                <div className="mb-3 flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-primary/40 bg-primary/10 font-mono text-[13px] text-primary-soft">
                    {s.order}
                  </span>
                  {s.order < FLOW_STEPS.length && (
                    <span className="hidden h-px flex-1 bg-border lg:block" />
                  )}
                </div>
                <h3 className="text-[14px] font-medium">{s.title}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-muted-foreground">{s.description}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <Card glass className="mb-4 flex flex-col items-start justify-between gap-5 p-7 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-medium">准备好还原你的魔方了吗？</h2>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            从录入六个面开始，剩下的交给 3D 动画和求解算法。
          </p>
        </div>
        <ButtonLink to={ROUTES.input} size="lg">
          录入魔方 <ArrowRight size={17} />
        </ButtonLink>
      </Card>
    </PageContainer>
  );
}

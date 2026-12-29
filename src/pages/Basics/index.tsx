import { useState } from 'react';
import { Box, Eye, LayoutGrid, Move3D, Route, ArrowRight, CircleCheck } from 'lucide-react';
import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { ButtonLink } from '@/components/common/ui/Button';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';
import { FaceGuide } from '@/components/basics/FaceGuide';
import { MoveDemo } from '@/components/basics/MoveDemo';
import { BASICS_FACTS, FACE_ROWS, LESSONS } from '@/constants/basics';
import type { LessonIcon, LessonId } from '@/constants/basics';
import { FLOW_STEPS, ROUTES } from '@/constants/config';

const ICONS: Record<LessonIcon, typeof Box> = {
  box: Box,
  grid: LayoutGrid,
  moves: Move3D,
  eye: Eye,
  route: Route,
};

function FactGrid() {
  const facts: { label: string; value: string | number; note: string }[] = [
    { label: '建模位置', value: BASICS_FACTS.cubiePositions, note: '3×3×3 坐标' },
    { label: '可见小块', value: BASICS_FACTS.visibleCubies, note: '去掉内核' },
    { label: '中心块', value: BASICS_FACTS.centers, note: '各 1 张贴纸' },
    { label: '角块', value: BASICS_FACTS.corners, note: '各 3 张贴纸' },
    { label: '棱块', value: BASICS_FACTS.edges, note: '各 2 张贴纸' },
    { label: '贴纸总数', value: BASICS_FACTS.stickers, note: 'facelet 串长度' },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {facts.map((f) => (
        <div key={f.label} className="rounded-[10px] border border-border/70 bg-background-soft/60 p-4">
          <div className="font-mono text-2xl font-medium text-primary-soft">{f.value}</div>
          <div className="mt-1 text-[12px] font-medium">{f.label}</div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">{f.note}</div>
        </div>
      ))}
    </div>
  );
}

function PointsList({ points }: { points: readonly string[] }) {
  return (
    <ul className="mt-4 grid gap-3">
      {points.map((p, i) => (
        <li key={i} className="flex items-start gap-2.5 text-[13px] leading-6 text-muted-foreground">
          <CircleCheck size={15} className="mt-1 shrink-0 text-success" />
          <span>{p}</span>
        </li>
      ))}
    </ul>
  );
}

function LessonBody({ id }: { id: LessonId }) {
  switch (id) {
    case 'anatomy':
      return (
        <Card className="p-5">
          <h2 className="text-[15px] font-medium">结构事实</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            本站的 3D 引擎与数据结构与下面这些数字一一对应，不是示意图。
          </p>
          <div className="mt-4">
            <FactGrid />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone="neutral">面序 {BASICS_FACTS.faceOrder}</Badge>
            <Badge tone="neutral">基础转动 {BASICS_FACTS.moveCount} 种</Badge>
            <Badge tone="neutral">流程 {BASICS_FACTS.flowSteps} 步</Badge>
          </div>
          <PointsList points={LESSONS[0].points} />
        </Card>
      );
    case 'faces':
      return (
        <>
          <FaceGuide />
          <Card className="p-5">
            <PointsList points={LESSONS[1].points} />
          </Card>
        </>
      );
    case 'notation':
      return (
        <>
          <MoveDemo />
          <Card className="p-5">
            <h2 className="text-[15px] font-medium">记法规则</h2>
            <PointsList points={LESSONS[2].points} />
          </Card>
        </>
      );
    case 'view':
      return (
        <>
          <FaceGuide />
          <Card className="p-5">
            <h2 className="text-[15px] font-medium">为什么镜像会错</h2>
            <PointsList points={LESSONS[3].points} />
            <div className="mt-4 flex flex-wrap gap-2">
              {FACE_ROWS.map((r) => (
                <Badge key={r.face} tone="neutral">
                  {r.face} · {r.up} / {r.right}
                </Badge>
              ))}
            </div>
            <p className="mt-4 text-[12px] leading-relaxed text-muted-foreground">
              录入页为每一面固定显示观察位置与易错点；若填反了，10 项合法性检查会给出具体错误，不会把错误状态送进求解器。
            </p>
          </Card>
        </>
      );
    case 'workflow':
      return (
        <>
          <Card className="p-6 sm:p-8">
            <h2 className="text-[15px] font-medium">四步还原流程</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {FLOW_STEPS.map((s) => (
                <div key={s.order}>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-primary/40 bg-primary/10 font-mono text-[13px] text-primary-soft">
                    {s.order}
                  </span>
                  <h3 className="mt-3 text-[14px] font-medium">{s.title}</h3>
                  <p className="mt-1.5 text-[12px] leading-6 text-muted-foreground">{s.description}</p>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <PointsList points={LESSONS[4].points} />
            <div className="mt-5 flex flex-wrap gap-3 border-t border-border/70 pt-5">
              <ButtonLink to={ROUTES.input} size="md">
                去录入魔方 <ArrowRight size={16} />
              </ButtonLink>
              <ButtonLink to={ROUTES.practice} size="md" variant="secondary">
                去练习中心
              </ButtonLink>
            </div>
          </Card>
        </>
      );
  }
}

export function Basics() {
  const [active, setActive] = useState<LessonId>('anatomy');
  const lesson = LESSONS.find((l) => l.id === active)!;

  return (
    <PageContainer className="py-10">
      <PageHeader
        eyebrow="Basics"
        title="魔方基础教学"
        description="从结构、面与颜色、转动记法、观察方向到完整还原流程。内容全部由本站真实数据与算法派生，可直接在 3D 模型上验证。"
        phase="Phase 6"
      />

      <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0" aria-label="教学章节">
          {LESSONS.map((l) => {
            const Icon = ICONS[l.icon];
            const on = l.id === active;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setActive(l.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-[var(--radius-control)] border px-3 py-2.5 text-left text-[13px] transition-colors duration-200 lg:w-full ${
                  on
                    ? 'border-primary/45 bg-primary/10 text-primary-soft'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className="font-mono text-[11px] opacity-70">0{l.order}</span>
                <Icon size={15} />
                <span className="whitespace-nowrap">{l.title}</span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0">
          <div className="mb-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-medium tracking-[0.2em] text-primary-soft uppercase">
                {lesson.eyebrow}
              </span>
              <Badge tone="neutral">第 {lesson.order} / {LESSONS.length} 章</Badge>
            </div>
            <h2 className="mt-2 text-xl font-medium">{lesson.title}</h2>
            <p className="mt-2 max-w-3xl text-[13px] leading-6 text-muted-foreground">{lesson.summary}</p>
          </div>

          <div className="flex flex-col gap-4">
            <LessonBody id={active} />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}

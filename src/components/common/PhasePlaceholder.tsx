import { Check, CircleDashed } from 'lucide-react';
import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';

interface PhasePlaceholderProps {
  eyebrow: string;
  title: string;
  description: string;
  phase: string;
  features: string[];
  /** 该页面最终布局的栏数，Phase 1 先给出对应骨架 */
  columns?: 1 | 2 | 3;
  columnLabels?: string[];
}

export function PhasePlaceholder({
  eyebrow,
  title,
  description,
  phase,
  features,
  columns = 2,
  columnLabels,
}: PhasePlaceholderProps) {
  const labels = columnLabels ?? Array.from({ length: columns }, (_, i) => `区域 ${i + 1}`);
  return (
    <PageContainer className="py-10">
      <PageHeader eyebrow={eyebrow} title={title} description={description} phase={phase} />

      <div
        className={`grid gap-4 ${
          columns === 3
            ? 'lg:grid-cols-[240px_1fr_260px]'
            : columns === 2
              ? 'lg:grid-cols-[1fr_1fr]'
              : 'grid-cols-1'
        }`}
      >
        {labels.slice(0, columns).map((label) => (
          <Card key={label} className="flex min-h-[280px] flex-col p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
              <Badge tone="neutral">骨架</Badge>
            </div>
            <div className="mt-4 flex flex-1 items-center justify-center rounded-[10px] border border-dashed border-border-strong/70 bg-background-soft/50">
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <CircleDashed size={22} />
                <span className="text-xs">功能将在 {phase} 实现</span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card glass className="mt-5 p-6">
        <h2 className="text-[15px] font-medium">该页面计划实现</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-2.5 text-[13px] leading-6 text-muted-foreground">
              <Check size={15} className="mt-1 shrink-0 text-success" />
              {f}
            </li>
          ))}
        </ul>
      </Card>
    </PageContainer>
  );
}

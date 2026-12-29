import { ListOrdered } from 'lucide-react';
import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { stepStateAt } from '@/core/teaching/TeachingEngine';
import type { TeachingStep } from '@/types/cube';

interface StepListProps {
  steps: TeachingStep[];
  cursor: number;
  selectedIndex: number;
  onSelect: (index: number) => void;
  loading: boolean;
}

const STATE_STYLE: Record<string, string> = {
  done: 'text-success bg-success/10 border-success/30',
  current: 'text-primary-soft bg-primary/10 border-primary/40',
  pending: 'text-muted-foreground bg-muted border-border',
};

export function StepList({ steps, cursor, selectedIndex, onSelect, loading }: StepListProps) {
  return (
    <Card className="flex min-h-[320px] flex-col p-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[14px] font-medium">
          <ListOrdered size={15} className="text-primary-soft" /> 还原步骤
        </h2>
        <Badge tone={steps.length ? 'primary' : 'neutral'}>
          {steps.length ? `${steps.length} 步` : '待求解'}
        </Badge>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        公式由求解器返回，经逻辑层回放验证后逐步拆解；点击任一步可跳转到对应魔方状态。
      </p>

      <div className="mt-4 max-h-[540px] flex-1 space-y-1.5 overflow-y-auto pr-1">
        {!steps.length && (
          <div className="flex h-32 items-center justify-center rounded-[10px] border border-dashed border-border-strong/70 bg-background-soft/50 text-xs text-muted-foreground">
            {loading ? '正在计算还原公式…' : '尚无还原公式'}
          </div>
        )}
        {steps.map((step) => {
          const state = stepStateAt(cursor, step.index);
          const selected = step.index === selectedIndex;
          return (
            <button
              key={step.index}
              type="button"
              onClick={() => onSelect(step.index)}
              className={`flex w-full items-center gap-2.5 rounded-[9px] border px-2.5 py-2 text-left transition-colors duration-200 ${
                selected
                  ? 'border-primary/55 bg-primary/10'
                  : 'border-border/70 bg-background-soft/40 hover:border-border-strong'
              }`}
            >
              <span className="w-6 shrink-0 font-mono text-[11px] text-muted-foreground">
                {String(step.index + 1).padStart(2, '0')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-[15px] font-medium text-foreground">
                  {step.move.notation}
                </span>
                <span className="block truncate text-[10px] text-muted-foreground">
                  {step.description}
                </span>
              </span>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] leading-none ${STATE_STYLE[state]}`}
              >
                {state === 'done' ? '已完成' : state === 'current' ? '当前' : '未执行'}
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

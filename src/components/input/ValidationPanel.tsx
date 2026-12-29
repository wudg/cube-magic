import { Check, CircleDashed, Minus, X } from 'lucide-react';
import { Card } from '@/components/common/ui/Card';
import { Badge } from '@/components/common/ui/Badge';
import { VALIDATION_CHECK_META } from '@/core/cube/CubeValidator';
import { useCubeStore } from '@/stores/cubeStore';

const STATUS_ICON = {
  pass: <Check size={12} />,
  fail: <X size={12} />,
  skip: <Minus size={12} />,
} as const;

const STATUS_CLASS = {
  pass: 'text-success bg-success/10 border-success/30',
  fail: 'text-danger bg-danger/10 border-danger/30',
  skip: 'text-muted-foreground bg-muted border-border',
} as const;

/** 10 项合法性检查清单 + 具体错误列表 + cubie 模型摘要 */
export function ValidationPanel() {
  const validation = useCubeStore((s) => s.validation);

  const issues = validation?.issues ?? [];
  const cubie = validation?.cubie;
  const coSum = cubie?.co.reduce((a, b) => a + b, 0) ?? 0;
  const eoSum = cubie?.eo.reduce((a, b) => a + b, 0) ?? 0;

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[14px] font-medium">状态合法性检查</h2>
        {!validation && <Badge tone="neutral">尚未检查</Badge>}
        {validation?.valid && <Badge tone="success">10 项全部通过</Badge>}
        {validation && !validation.valid && (
          <Badge tone="danger">{issues.length} 项问题</Badge>
        )}
      </div>

      {!validation && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <CircleDashed size={13} />
          录入完成后点击「检查魔方状态」，将按 Kociemba cubie 模型执行以下 10 项检查。
        </p>
      )}

      <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
        {VALIDATION_CHECK_META.map((meta, i) => {
          const status = validation?.checks[i]?.status ?? 'skip';
          return (
            <div
              key={meta.code}
              className="flex items-center gap-2 rounded-[8px] border border-border/70 bg-background-soft/50 px-2.5 py-2"
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${STATUS_CLASS[status]}`}
              >
                {STATUS_ICON[status]}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12px] text-foreground">
                  {i + 1}. {meta.label}
                </span>
                <span className="block truncate text-[10px] text-muted-foreground">{meta.description}</span>
              </span>
            </div>
          );
        })}
      </div>

      {issues.length > 0 && (
        <div className="mt-4 border-t border-border/70 pt-4">
          <h3 className="text-[13px] font-medium text-danger">具体问题</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {issues.map((issue, i) => (
              <li
                key={`${issue.code}-${i}`}
                className="rounded-[8px] border border-danger/30 bg-danger/10 px-3 py-2 text-[12px] leading-relaxed text-foreground"
              >
                <span className="mr-2 font-mono text-[10px] text-danger">{issue.code}</span>
                {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {validation?.valid && cubie && (
        <div className="mt-4 border-t border-border/70 pt-4">
          <h3 className="text-[13px] font-medium text-success">状态合法，可进入还原</h3>
          <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px] sm:grid-cols-4">
            <span className="rounded-[8px] border border-border bg-background-soft/60 px-2 py-1.5 text-muted-foreground">
              Σco = {coSum} (mod 3 = {coSum % 3})
            </span>
            <span className="rounded-[8px] border border-border bg-background-soft/60 px-2 py-1.5 text-muted-foreground">
              Σeo = {eoSum} (mod 2 = {eoSum % 2})
            </span>
            <span className="rounded-[8px] border border-border bg-background-soft/60 px-2 py-1.5 text-muted-foreground">
              cp = [{cubie.cp.slice(0, 4).join(',')}…]
            </span>
            <span className="rounded-[8px] border border-border bg-background-soft/60 px-2 py-1.5 text-muted-foreground">
              ep = [{cubie.ep.slice(0, 4).join(',')}…]
            </span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            已按 Kociemba cubie 模型解析出 cp/co/ep/eo，且与标准配色、中心块、置换奇偶性逐项吻合。
            求解器将在 Phase 4 接入并回放验证还原公式。
          </p>
        </div>
      )}
    </Card>
  );
}

import { AlertCircle, CheckCircle2, Cpu, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { buttonStyles } from '@/components/common/ui/buttonStyles';
import type { SolverStatus } from '@/stores/solverStore';

interface SolverStatusCardProps {
  status: SolverStatus;
  stage: string;
  error: string | null;
  attempts: number;
  verified: boolean;
  onRetry: () => void;
  onSolveAgain: () => void;
}

const LABELS: Record<SolverStatus, { text: string; tone: 'neutral' | 'primary' | 'success' | 'warning' | 'danger'; percent: number }> = {
  idle: { text: '未启动', tone: 'neutral', percent: 0 },
  initializing: { text: '预热中', tone: 'warning', percent: 25 },
  ready: { text: '求解器就绪', tone: 'primary', percent: 40 },
  solving: { text: '求解中', tone: 'primary', percent: 65 },
  verifying: { text: '回放验证中', tone: 'warning', percent: 85 },
  success: { text: '求解完成', tone: 'success', percent: 100 },
  error: { text: '失败 / 未放行', tone: 'danger', percent: 100 },
};

export function SolverStatusCard({
  status,
  stage,
  error,
  attempts,
  verified,
  onRetry,
  onSolveAgain,
}: SolverStatusCardProps) {
  const meta = LABELS[status];
  const busy = status === 'initializing' || status === 'solving' || status === 'verifying';

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[14px] font-medium">
          <Cpu size={15} className="text-primary-soft" /> 求解状态
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={meta.tone}>{meta.text}</Badge>
          <Badge tone={verified ? 'success' : 'neutral'}>
            {verified ? '验证闸门通过' : '尚未验证'}
          </Badge>
        </div>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${status === 'error' ? 'bg-danger' : 'bg-primary'}`}
          style={{ width: `${meta.percent}%` }}
        />
      </div>

      <p className="mt-3 flex items-center gap-2 text-[12px] text-foreground">
        {busy && <Loader2 size={13} className="animate-spin text-primary-soft" />}
        {status === 'success' && <CheckCircle2 size={13} className="text-success" />}
        {status === 'error' && <AlertCircle size={13} className="text-danger" />}
        {stage}
      </p>

      {error && (
        <div className="mt-3 rounded-[9px] border border-danger/35 bg-danger/10 px-3 py-2.5 text-[12px] leading-relaxed text-danger">
          {error}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">
        <button
          className={buttonStyles(status === 'error' ? 'primary' : 'secondary', 'sm')}
          disabled={busy}
          onClick={onRetry}
        >
          <RefreshCw size={13} /> {status === 'error' ? '重新求解（重建 Worker）' : '重新预热并求解'}
        </button>
        <button
          className={buttonStyles('ghost', 'sm')}
          disabled={busy || !verified}
          onClick={onSolveAgain}
        >
          复用预热再次求解
        </button>
        <span className="ml-auto text-[11px] text-muted-foreground">请求次数 {attempts}</span>
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
        <ShieldCheck size={12} className="mt-0.5 shrink-0" />
        Kociemba 两阶段算法在 Web Worker 中运行（maxDepth=22），主线程只负责状态转换与结果验证，
        不阻塞 3D 渲染与视角交互。
      </p>
    </Card>
  );
}

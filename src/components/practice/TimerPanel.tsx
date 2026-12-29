/** 计时与打乱面板：所有动作落到 practiceStore，组件只负责显示与 50ms 刷新计时 */
import { useEffect } from 'react';
import { CircleCheck, CircleX, Dices, Play, RotateCcw, Square, Timer } from 'lucide-react';
import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { buttonStyles } from '@/components/common/ui/buttonStyles';
import { formatDuration, summarize } from '@/core/practice/PracticeEngine';
import { useCubeStore } from '@/stores/cubeStore';
import { usePracticeStore } from '@/stores/practiceStore';
import type { PracticeStatus } from '@/stores/practiceStore';

const STATUS_META: Record<PracticeStatus, { text: string; tone: 'neutral' | 'primary' | 'success' | 'warning' }> = {
  idle: { text: '尚未打乱', tone: 'neutral' },
  ready: { text: '准备就绪', tone: 'primary' },
  running: { text: '计时中', tone: 'primary' },
  finished: { text: '本轮结束', tone: 'success' },
};

export function TimerPanel() {
  const status = usePracticeStore((s) => s.status);
  const scramble = usePracticeStore((s) => s.scramble);
  const elapsedMs = usePracticeStore((s) => s.elapsedMs);
  const lastResult = usePracticeStore((s) => s.lastResult);
  const records = usePracticeStore((s) => s.records);
  const newScramble = usePracticeStore((s) => s.newScramble);
  const start = usePracticeStore((s) => s.start);
  const stop = usePracticeStore((s) => s.stop);
  const abort = usePracticeStore((s) => s.abort);
  const realign = usePracticeStore((s) => s.realign);
  const tick = usePracticeStore((s) => s.tick);

  const moveCount = useCubeStore((s) => s.moveCount);
  const active = useCubeStore((s) => s.active);
  const queue = useCubeStore((s) => s.queue);
  const stats = summarize(records);
  const meta = STATUS_META[status];

  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(tick, 50);
    return () => window.clearInterval(id);
  }, [status, tick]);

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-medium">
          <Timer size={16} className="text-primary-soft" /> 计时与打乱
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={meta.tone}>{meta.text}</Badge>
          {active && <Badge tone="primary">转动中 {active.move.notation}</Badge>}
          {queue.length > 0 && <Badge tone="neutral">队列 {queue.length}</Badge>}
        </div>
      </div>

      <div className="mt-4 rounded-[10px] border border-border/70 bg-background-soft/60 p-5 text-center">
        <div className="font-mono text-5xl font-medium tracking-tight text-primary-soft tabular-nums sm:text-6xl">
          {formatDuration(elapsedMs)}
        </div>
        <div className="mt-2 text-[11px] text-muted-foreground">
          本轮手动步数 <span className="font-mono text-foreground">{moveCount}</span> · 历史最佳{' '}
          <span className="font-mono text-foreground">
            {stats.bestMs === null ? '—' : formatDuration(stats.bestMs)}
          </span>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>本轮打乱公式（{scramble ? scramble.split(' ').length : 0} 步）</span>
          <span>随机合法打乱</span>
        </div>
        <div className="min-h-[64px] rounded-[10px] border border-border/70 bg-background-soft/60 p-3 font-mono text-[12px] leading-6 break-words text-foreground">
          {scramble || '点击「新打乱」生成一组随机公式'}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {status === 'running' ? (
          <button className={`${buttonStyles('primary', 'md')} min-w-[150px]`} onClick={stop}>
            <Square size={15} /> 结束并结算
          </button>
        ) : (
          <button className={`${buttonStyles('primary', 'md')} min-w-[150px]`} onClick={start}>
            <Play size={15} /> 开始计时
          </button>
        )}
        <button className={buttonStyles('secondary', 'md')} onClick={() => newScramble()}>
          <Dices size={15} /> 新打乱
        </button>
        <button
          className={buttonStyles('ghost', 'md')}
          onClick={realign}
          disabled={!scramble}
          title="把魔方恢复到本轮打乱后的状态（步数清零）"
        >
          <RotateCcw size={14} /> 重来本轮
        </button>
        {status === 'running' && (
          <button className={buttonStyles('outline', 'md')} onClick={abort}>
            放弃本轮
          </button>
        )}
      </div>

      {status === 'finished' && (
        <div
          className={`mt-4 flex items-start gap-2 rounded-[10px] border p-3 text-[12px] leading-5 ${
            lastResult === 'solved'
              ? 'border-success/30 bg-success/10 text-success'
              : 'border-warning/30 bg-warning/10 text-warning'
          }`}
        >
          {lastResult === 'solved' ? <CircleCheck size={15} /> : <CircleX size={15} />}
          <span>
            {lastResult === 'solved'
              ? '六面同色，本轮还原成功，用时与步数已写入本地练习记录。'
              : '本轮未完成还原，已记为「放弃」，用时与步数同样写入记录。'}
          </span>
        </div>
      )}

      <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
        打乱会把公式作用到完成态并瞬时对齐 3D；之后用右侧的转动按钮手动还原，每次转层动画提交才计一步。
        一旦六个面同色，计时会自动结束并结算。
      </p>
    </Card>
  );
}

/** 练习历史与最佳成绩：localStorage 持久化，统计由纯函数 summarize 派生 */
import { useState } from 'react';
import { Trophy, Trash2 } from 'lucide-react';
import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { buttonStyles } from '@/components/common/ui/buttonStyles';
import { formatDuration, summarize } from '@/core/practice/PracticeEngine';
import { usePracticeStore } from '@/stores/practiceStore';

export function RecordPanel() {
  const records = usePracticeStore((s) => s.records);
  const clearHistory = usePracticeStore((s) => s.clearHistory);
  const [confirming, setConfirming] = useState(false);
  const stats = summarize(records);

  const cells = [
    { label: '总练习', value: String(stats.total), note: '轮' },
    { label: '成功还原', value: String(stats.solved), note: '轮' },
    {
      label: '最佳用时',
      value: stats.bestMs === null ? '—' : formatDuration(stats.bestMs),
      note: '最快',
    },
    { label: '最少步数', value: stats.bestMoves === null ? '—' : String(stats.bestMoves), note: '步' },
    {
      label: '平均用时',
      value: stats.averageMs === null ? '—' : formatDuration(stats.averageMs),
      note: '成功轮次',
    },
  ];

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-medium">
          <Trophy size={16} className="text-primary-soft" /> 成绩与练习历史
        </h2>
        <Badge tone="neutral">本地保存 · 最多 100 条</Badge>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {cells.map((c) => (
          <div key={c.label} className="rounded-[10px] border border-border/70 bg-background-soft/60 p-3">
            <div className="text-[11px] text-muted-foreground">{c.label}</div>
            <div className="mt-1 font-mono text-lg text-primary-soft tabular-nums">{c.value}</div>
            <div className="text-[10px] text-muted-foreground">{c.note}</div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-border/70 pt-4">
        <h3 className="text-[13px] font-medium">最近记录</h3>
        {records.length > 0 &&
          (confirming ? (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-warning">确认清空全部记录？</span>
              <button
                className={`${buttonStyles('outline', 'sm')} h-8`}
                onClick={() => {
                  clearHistory();
                  setConfirming(false);
                }}
              >
                确认
              </button>
              <button className={`${buttonStyles('ghost', 'sm')} h-8`} onClick={() => setConfirming(false)}>
                取消
              </button>
            </div>
          ) : (
            <button className={`${buttonStyles('ghost', 'sm')} h-8`} onClick={() => setConfirming(true)}>
              <Trash2 size={13} /> 清空记录
            </button>
          ))}
      </div>

      {records.length === 0 ? (
        <div className="mt-3 rounded-[10px] border border-dashed border-border-strong/70 bg-background-soft/50 p-6 text-center text-xs text-muted-foreground">
          还没有练习记录。开始一轮计时并还原魔方后，成绩会自动出现在这里。
        </div>
      ) : (
        <ul className="mt-3 flex max-h-[340px] flex-col gap-2 overflow-y-auto pr-1">
          {records.map((r) => (
            <li key={r.id} className="rounded-[10px] border border-border/70 bg-background-soft/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[15px] text-foreground tabular-nums">
                  {formatDuration(r.durationMs)}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground">{r.moves} 步</span>
                  <Badge tone={r.result === 'solved' ? 'success' : 'warning'}>
                    {r.result === 'solved' ? '已还原' : '未完成'}
                  </Badge>
                </div>
              </div>
              <div className="mt-1.5 text-[10px] text-muted-foreground">
                {new Date(r.date).toLocaleString('zh-CN', { hour12: false })}
              </div>
              <div className="mt-1.5 font-mono text-[10px] leading-4 break-words text-muted-foreground/80">
                打乱：{r.scramble}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

import { Braces, Info, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { describeMove, FACE_LABELS, moveToSpec } from '@/core/cube/CubeNotation';
import { observeHintOf } from '@/core/teaching/TeachingEngine';
import { FACE_ORDER } from '@/types/cube';
import type { SolveResult, TeachingStep } from '@/types/cube';

interface SolutionPanelProps {
  result: SolveResult | null;
  selectedStep: TeachingStep | null;
  faceletString: string;
}

function directionText(suffix: string): string {
  if (suffix === '2') return '180°';
  return suffix === "'" ? '逆时针 90°' : '顺时针 90°';
}

export function SolutionPanel({ result, selectedStep, faceletString }: SolutionPanelProps) {
  const spec = selectedStep ? moveToSpec(selectedStep.move) : null;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[14px] font-medium">
            <Braces size={15} className="text-primary-soft" /> 还原公式
          </h2>
          <Badge tone={result ? 'success' : 'neutral'}>{result ? `${result.totalSteps} 步` : '待求解'}</Badge>
        </div>
        <div className="mt-3 max-h-[120px] overflow-y-auto rounded-[9px] border border-border/70 bg-background-soft/60 p-2.5 font-mono text-[12px] leading-6 break-all text-foreground">
          {result?.algorithm || '—'}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          标准记法：面字母 U/D/L/R/F/B，后缀「'」为逆时针、「2」为 180°，无后缀为顺时针 90°。
        </p>

        <div className="mt-3 border-t border-border/70 pt-3">
          <div className="mb-2 text-[11px] text-muted-foreground">
            当前魔方状态 · 54 字符 facelet 串（URFDLB）
          </div>
          <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
            {FACE_ORDER.map((face, i) => (
              <div key={face} className="rounded-[7px] border border-border/70 bg-background-soft/60 p-1.5">
                <span className="block text-muted-foreground">{face}</span>
                <span className="block tracking-[0.06em] text-foreground">
                  {faceletString.slice(i * 9, i * 9 + 9)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="text-[14px] font-medium">公式说明</h2>
        {!selectedStep || !spec ? (
          <p className="mt-3 text-[12px] text-muted-foreground">求解完成后点击左侧步骤查看逐步说明。</p>
        ) : (
          <>
            <div className="mt-3 flex items-center gap-3">
              <span className="font-mono text-3xl font-medium text-primary-soft">
                {selectedStep.move.notation}
              </span>
              <div className="text-[11px] leading-5 text-muted-foreground">
                <div>第 {selectedStep.index + 1} / {result?.totalSteps ?? 0} 步</div>
                <div>旋转面：{FACE_LABELS[selectedStep.move.face]}（{selectedStep.move.face}）</div>
              </div>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-[8px] border border-border/70 bg-background-soft/50 p-2">
                <dt className="text-muted-foreground">旋转方向</dt>
                <dd className="mt-0.5 text-foreground">{directionText(selectedStep.move.suffix)}</dd>
              </div>
              <div className="rounded-[8px] border border-border/70 bg-background-soft/50 p-2">
                <dt className="text-muted-foreground">旋转角度</dt>
                <dd className="mt-0.5 text-foreground">{selectedStep.degrees}°</dd>
              </div>
              <div className="rounded-[8px] border border-border/70 bg-background-soft/50 p-2">
                <dt className="text-muted-foreground">统一动画指令</dt>
                <dd className="mt-0.5 font-mono text-foreground">
                  {['+X', '+Y', '+Z'][spec.axis]} · {spec.quarterTurns > 0 ? '+' : ''}{spec.quarterTurns} × 90°
                </dd>
              </div>
              <div className="rounded-[8px] border border-border/70 bg-background-soft/50 p-2">
                <dt className="text-muted-foreground">层 / 时长</dt>
                <dd className="mt-0.5 font-mono text-foreground">
                  {spec.layer > 0 ? '+' : ''}{spec.layer} · {Math.round(spec.durationMs)}ms
                </dd>
              </div>
            </dl>

            <p className="mt-3 text-[12px] font-medium text-foreground">
              操作说明：{describeMove(selectedStep.move)}。
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              {observeHintOf(selectedStep.move)}
            </p>
          </>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="flex items-center gap-2 text-[13px] font-medium">
          <ShieldCheck size={14} className="text-success" /> 验证闸门
        </h2>
        <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
          <Info size={12} className="mt-0.5 shrink-0" />
          公式返回后会在逻辑层逐步回放：末态必须六个面各自全部同色才放行教学页。
          未通过时不显示「进入教学」，也绝不生成或兜底随机公式。
        </p>
      </Card>
    </div>
  );
}

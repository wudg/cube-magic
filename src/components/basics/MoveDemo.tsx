/**
 * 记法交互演示：点击任意一种真实转动，用既有 3D 转层动画队列演示。
 * 不另建魔方状态，只调用 cubeStore 的 enqueueMoves / resetCube。
 */
import { useEffect, useState } from 'react';
import { RotateCcw, Square } from 'lucide-react';
import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { buttonStyles } from '@/components/common/ui/buttonStyles';
import { CubeViewport } from '@/components/cube/CubeViewport';
import { ALL_MOVES, describeMove, FACE_LABELS, moveToSpec, SUFFIXES } from '@/core/cube/CubeNotation';
import { AXIS_NAME } from '@/core/cube/CubeGeometry';
import { FACE_ORDER } from '@/types/cube';
import type { Move } from '@/types/cube';
import { useCubeStore } from '@/stores/cubeStore';

export function MoveDemo() {
  const enqueueMoves = useCubeStore((s) => s.enqueueMoves);
  const resetCube = useCubeStore((s) => s.resetCube);
  const cancelAnimation = useCubeStore((s) => s.cancelAnimation);
  const active = useCubeStore((s) => s.active);
  const queue = useCubeStore((s) => s.queue);
  const moveCount = useCubeStore((s) => s.moveCount);
  const [selected, setSelected] = useState<Move | null>(null);

  // 演示区独立使用完成态作为起点，避免把其他页面的打乱状态带进来
  useEffect(() => {
    resetCube();
    return () => cancelAnimation();
  }, [resetCube, cancelAnimation]);

  const spec = selected ? moveToSpec(selected) : null;

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-medium">18 种转动 · 3D 交互演示</h2>
        <div className="flex flex-wrap items-center gap-2">
          {active && <Badge tone="primary">转动中 {active.move.notation}</Badge>}
          {queue.length > 0 && <Badge tone="neutral">队列 {queue.length}</Badge>}
          <Badge tone="neutral">已演示 {moveCount} 步</Badge>
        </div>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        点击记法即可看到它旋转哪一层、往哪个方向转。每步都由真实动画队列执行，结束后与逻辑状态一致。
      </p>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <CubeViewport
          showControls
          className="aspect-[4/3] w-full overflow-hidden rounded-[10px] border border-border/60"
        />
        <div className="flex flex-col gap-3">
          <div className="rounded-[10px] border border-border/70 bg-background-soft/60 p-4">
            <div className="text-[11px] text-muted-foreground">当前记法</div>
            <div className="mt-1 font-mono text-3xl font-medium text-primary-soft">
              {selected?.notation ?? '—'}
            </div>
            {selected && spec ? (
              <div className="mt-3 space-y-1 text-[12px] leading-5 text-muted-foreground">
                <p className="text-foreground">{describeMove(selected)}</p>
                <p>旋转面：{FACE_LABELS[selected.face]}（{selected.face}）</p>
                <p>
                  动画指令：绕 {AXIS_NAME[spec.axis].toUpperCase()} 轴 · 层 {spec.layer} ·{' '}
                  {spec.quarterTurns} × 90°
                </p>
                <p>后缀含义：{selected.suffix === '2' ? '180°' : selected.suffix === "'" ? '逆时针 90°' : '顺时针 90°'}</p>
              </div>
            ) : (
              <p className="mt-3 text-[12px] leading-5 text-muted-foreground">
                选择右侧任意一种转动开始演示。
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button className={`${buttonStyles('secondary', 'sm')} flex-1`} onClick={resetCube}>
              <RotateCcw size={14} /> 复位
            </button>
            <button className={buttonStyles('ghost', 'sm')} onClick={cancelAnimation} title="取消动画与队列">
              <Square size={13} />
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {FACE_ORDER.map((face) => (
          <div key={face} className="grid grid-cols-[86px_1fr] items-center gap-2">
            <span className="text-xs text-muted-foreground">
              <span className="font-mono text-primary-soft">{face}</span> · {FACE_LABELS[face]}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {SUFFIXES.map((suffix) => {
                const move = ALL_MOVES.find((m) => m.face === face && m.suffix === suffix)!;
                return (
                  <button
                    key={suffix}
                    type="button"
                    title={describeMove(move)}
                    onClick={() => {
                      setSelected(move);
                      enqueueMoves(move);
                    }}
                    className={`${buttonStyles(selected?.notation === move.notation ? 'primary' : 'secondary', 'sm')} h-9 w-full font-mono text-[13px]`}
                  >
                    {move.notation}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

import { Dices, RotateCcw, Square } from 'lucide-react';
import { ALL_MOVES, describeMove, FACE_LABELS, SUFFIXES } from '@/core/cube/CubeNotation';
import { FACE_ORDER } from '@/types/cube';
import type { Move } from '@/types/cube';
import { useCubeStore } from '@/stores/cubeStore';
import { buttonStyles } from '@/components/common/ui/buttonStyles';
import { Card } from '@/components/common/ui/Card';

const SPEEDS = [0.5, 1, 1.5, 2] as const;

export function ControlPanel() {
  const enqueueMoves = useCubeStore((s) => s.enqueueMoves);
  const scramble = useCubeStore((s) => s.scramble);
  const resetCube = useCubeStore((s) => s.resetCube);
  const cancelAnimation = useCubeStore((s) => s.cancelAnimation);
  const speedMultiplier = useCubeStore((s) => s.speedMultiplier);
  const setSpeedMultiplier = useCubeStore((s) => s.setSpeedMultiplier);
  const active = useCubeStore((s) => s.active);
  const queue = useCubeStore((s) => s.queue);

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-5">
        <h2 className="text-[14px] font-medium">18 种基础转动</h2>
        <p className="mt-1 text-xs text-muted-foreground">点击后进入动作队列，依次播放转层动画</p>
        <div className="mt-4 flex flex-col gap-2">
          {FACE_ORDER.map((face) => (
            <div key={face} className="grid grid-cols-[86px_1fr] items-center gap-2">
              <span className="text-xs text-muted-foreground">
                <span className="font-mono text-primary-soft">{face}</span> · {FACE_LABELS[face]}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {SUFFIXES.map((suffix) => {
                  const move: Move = { face, suffix, notation: `${face}${suffix}` };
                  return (
                    <button
                      key={suffix}
                      type="button"
                      title={describeMove(move)}
                      onClick={() => enqueueMoves(move)}
                      className={`${buttonStyles('secondary', 'sm')} h-9 w-full font-mono text-[13px]`}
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

      <Card className="p-5">
        <h2 className="text-[14px] font-medium">快捷操作</h2>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className={buttonStyles('outline', 'sm')} onClick={() => scramble(16)}>
            <Dices size={14} /> 随机打乱
          </button>
          <button className={buttonStyles('secondary', 'sm')} onClick={resetCube}>
            <RotateCcw size={14} /> 复位魔方
          </button>
          <button
            className={`${buttonStyles('ghost', 'sm')} col-span-2`}
            onClick={cancelAnimation}
          >
            <Square size={13} /> 取消当前动画与队列
          </button>
        </div>

        <h3 className="mt-5 text-[13px] font-medium">播放速度</h3>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {SPEEDS.map((v) => (
            <button
              key={v}
              onClick={() => setSpeedMultiplier(v)}
              className={`${buttonStyles(speedMultiplier === v ? 'primary' : 'secondary', 'sm')} h-9 w-full px-0 text-xs`}
            >
              {v}×
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-1.5 border-t border-border/70 pt-4 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">当前转动</span>
            <span className="font-mono text-foreground">{active?.move.notation ?? '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">队列待执行</span>
            <span className="font-mono text-foreground">{queue.length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">基础转动总数</span>
            <span className="font-mono text-foreground">{ALL_MOVES.length}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}

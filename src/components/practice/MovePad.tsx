/** 手动还原操作台：把 18 种真实转动送入 cubeStore 的转层动画队列 */
import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { buttonStyles } from '@/components/common/ui/buttonStyles';
import { ALL_MOVES, describeMove, FACE_LABELS, SUFFIXES } from '@/core/cube/CubeNotation';
import { PLAYBACK_SPEEDS } from '@/core/teaching/PlaybackEngine';
import { FACE_ORDER } from '@/types/cube';
import type { Move } from '@/types/cube';
import { useCubeStore } from '@/stores/cubeStore';
import { usePracticeStore } from '@/stores/practiceStore';

export function MovePad() {
  const enqueueMoves = useCubeStore((s) => s.enqueueMoves);
  const speedMultiplier = useCubeStore((s) => s.speedMultiplier);
  const setSpeedMultiplier = useCubeStore((s) => s.setSpeedMultiplier);
  const moveCount = useCubeStore((s) => s.moveCount);
  const status = usePracticeStore((s) => s.status);
  const running = status === 'running';

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-medium">手动还原操作台</h2>
        <Badge tone={running ? 'primary' : 'neutral'}>{running ? '可以转动' : '等待开始计时'}</Badge>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        按下记法即在 3D 模型上真实转层；每完成一次动画提交，本轮步数 +1。
        {!running && ' 先点击「开始计时」再操作。'}
      </p>

      <div className="mt-4 flex flex-col gap-2">
        {FACE_ORDER.map((face) => (
          <div key={face} className="grid grid-cols-[74px_1fr] items-center gap-2">
            <span className="text-[11px] text-muted-foreground">
              <span className="font-mono text-primary-soft">{face}</span> · {FACE_LABELS[face]}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {SUFFIXES.map((suffix) => {
                const move: Move = ALL_MOVES.find((m) => m.face === face && m.suffix === suffix)!;
                return (
                  <button
                    key={suffix}
                    type="button"
                    title={describeMove(move)}
                    disabled={!running}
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

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
        <span className="text-[11px] text-muted-foreground">
          播放速度 · 本轮已走 <span className="font-mono text-foreground">{moveCount}</span> 步
        </span>
        <div className="flex items-center gap-1.5">
          {PLAYBACK_SPEEDS.map((v) => (
            <button
              key={v}
              className={`${buttonStyles(speedMultiplier === v ? 'primary' : 'secondary', 'sm')} h-8 w-10 px-0 text-[11px]`}
              onClick={() => setSpeedMultiplier(v)}
            >
              {v}×
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}

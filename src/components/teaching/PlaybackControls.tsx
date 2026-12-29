/**
 * 底部动画控制栏（架构 §6.3）：一键按步骤自动还原 + 播放/暂停/单步/跳转/速度/进度。
 *
 * 所有动作都落到 playbackStore，再由它驱动 cubeStore 的真实转层动画队列；
 * 组件本身不维护任何魔方状态或播放计时器。
 */
import { useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { buttonStyles } from '@/components/common/ui/buttonStyles';
import { isSolvedFacelets } from '@/core/cube/CubeState';
import { FACE_LABELS } from '@/core/cube/CubeNotation';
import { observeHintOf } from '@/core/teaching/TeachingEngine';
import { PLAYBACK_SPEEDS } from '@/core/teaching/PlaybackEngine';
import { useCubeStore } from '@/stores/cubeStore';
import { usePlaybackStore } from '@/stores/playbackStore';
import { useSolverStore } from '@/stores/solverStore';

const STATUS_META: Record<string, { text: string; tone: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' }> = {
  idle: { text: '待播放', tone: 'neutral' },
  playing: { text: '自动还原中', tone: 'primary' },
  animating: { text: '单步执行中', tone: 'primary' },
  paused: { text: '已暂停', tone: 'warning' },
  done: { text: '还原完成', tone: 'success' },
};

export function PlaybackControls() {
  const bind = usePlaybackStore((s) => s.bind);
  const status = usePlaybackStore((s) => s.status);
  const error = usePlaybackStore((s) => s.error);
  const play = usePlaybackStore((s) => s.play);
  const pause = usePlaybackStore((s) => s.pause);
  const stepNext = usePlaybackStore((s) => s.stepNext);
  const stepPrev = usePlaybackStore((s) => s.stepPrev);
  const replay = usePlaybackStore((s) => s.replay);
  const reset = usePlaybackStore((s) => s.reset);

  const result = useSolverStore((s) => s.result);
  const steps = useSolverStore((s) => s.steps);
  const cursor = useSolverStore((s) => s.cursor);

  const speedMultiplier = useCubeStore((s) => s.speedMultiplier);
  const setSpeedMultiplier = useCubeStore((s) => s.setSpeedMultiplier);
  const setHighlightFace = useCubeStore((s) => s.setHighlightFace);
  const active = useCubeStore((s) => s.active);
  const queue = useCubeStore((s) => s.queue);
  const facelets = useCubeStore((s) => s.facelets);
  const consistencyError = useCubeStore((s) => s.consistencyError);

  useEffect(() => bind(), [bind]);

  const moves = result?.moves ?? [];
  const total = steps.length;
  const ready = result?.verified === true && total > 0;
  const currentMove = moves[cursor] ?? null;
  const solved = isSolvedFacelets(facelets);

  // 在 3D 模型上突出显示当前需要旋转的面（几何面，不是贴纸颜色）
  useEffect(() => {
    setHighlightFace(currentMove?.face ?? null);
    return () => setHighlightFace(null);
  }, [currentMove, setHighlightFace]);

  const meta = STATUS_META[status] ?? STATUS_META.idle;
  const percent = total ? Math.round((cursor / total) * 100) : 0;

  const primaryLabel =
    status === 'playing' ? '暂停播放' : status === 'done' ? '再播放一次' : '一键自动还原';
  const PrimaryIcon = status === 'playing' ? Pause : status === 'done' ? RotateCcw : Sparkles;

  return (
    <Card glass className="mt-5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-medium">
          <Play size={16} className="text-primary-soft" /> 动画控制 · 按步骤自动还原
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={meta.tone}>{meta.text}</Badge>
          {active && <Badge tone="primary">转动中 {active.move.notation}</Badge>}
          {status === 'playing' && queue.length > 0 && (
            <Badge tone="neutral">队列 {queue.length}</Badge>
          )}
          <Badge tone={solved ? 'success' : 'neutral'}>
            {solved ? '六面同色' : '还原进度'}
          </Badge>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>
            当前进度：第 <span className="font-mono text-foreground">{cursor}</span> /{' '}
            <span className="font-mono text-foreground">{total}</span> 步
          </span>
          <span className="font-mono text-foreground">{percent}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${status === 'done' ? 'bg-success' : 'bg-primary'}`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          className={`${buttonStyles('primary', 'md')} min-w-[176px]`}
          disabled={!ready}
          onClick={() => (status === 'playing' ? pause() : status === 'done' ? replay() : play())}
        >
          <PrimaryIcon size={16} /> {primaryLabel}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            className={buttonStyles('secondary', 'md')}
            disabled={!ready || cursor <= 0}
            onClick={stepPrev}
            title="上一步：逆向转动一次"
          >
            <ChevronLeft size={15} /> 上一步
          </button>
          <button
            className={buttonStyles('secondary', 'md')}
            disabled={!ready || cursor >= total}
            onClick={stepNext}
            title="下一步：只执行一个公式"
          >
            下一步 <ChevronRight size={15} />
          </button>
          <button
            className={buttonStyles('ghost', 'md')}
            disabled={!ready}
            onClick={reset}
            title="回到第一步（不播放）"
          >
            回到第一步
          </button>
          <button
            className={buttonStyles('ghost', 'md')}
            disabled={!ready}
            onClick={replay}
            title="从第一步重新播放全部公式"
          >
            <RotateCcw size={14} /> 重新播放
          </button>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <span className="mr-1 text-[11px] text-muted-foreground">播放速度</span>
          {PLAYBACK_SPEEDS.map((v) => (
            <button
              key={v}
              className={`${buttonStyles(speedMultiplier === v ? 'primary' : 'secondary', 'sm')} h-9 w-12 px-0 text-xs`}
              onClick={() => setSpeedMultiplier(v)}
            >
              {v}×
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-start gap-4 border-t border-border/70 pt-4">
        <div className="min-w-[220px] flex-1">
          {currentMove ? (
            <>
              <div className="flex items-center gap-3">
                <span className="font-mono text-3xl font-medium text-primary-soft">
                  {currentMove.notation}
                </span>
                <div className="text-[11px] leading-5 text-muted-foreground">
                  <div>第 {cursor + 1} / {total} 步 · 当前待执行</div>
                  <div>
                    旋转面：{FACE_LABELS[currentMove.face]}（{currentMove.face}）· 3D 模型已高亮
                  </div>
                </div>
              </div>
              <p className="mt-2 text-[12px] text-foreground">
                {steps[cursor]?.description}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                {observeHintOf(currentMove)}
              </p>
            </>
          ) : (
            <p className="text-[12px] text-muted-foreground">
              {status === 'done'
                ? '公式已全部执行完毕。'
                : '求解完成后，这里会显示当前步骤的操作说明。'}
            </p>
          )}
        </div>

        <div className="min-w-[200px] text-[11px] leading-relaxed text-muted-foreground">
          <p>
            一键自动还原会把已验证的公式按顺序送入 3D 转层动画队列；每完成一步动画，
            教学游标才前进一步。播放/暂停、单步与任意跳转都保持 3D 与逻辑状态一致。
          </p>
          {status === 'done' && (
            <p className="mt-2 flex items-center gap-1.5 text-success">
              <CircleCheck size={13} /> 六个面已全部同色，还原完成
            </p>
          )}
          {consistencyError && (
            <p className="mt-2 text-danger">状态一致性检查：{consistencyError}</p>
          )}
          {error && (
            <p className="mt-2 text-danger">{error}</p>
          )}
        </div>
      </div>
    </Card>
  );
}

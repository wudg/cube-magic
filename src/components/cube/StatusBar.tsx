import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { faceletsToRenderState, faceletsToSolverString, renderStateToFacelets } from '@/core/cube/CubeMapper';
import { isSolvedFacelets } from '@/core/cube/CubeState';
import { useCubeStore } from '@/stores/cubeStore';
import { FACE_ORDER } from '@/types/cube';

export function StatusBar() {
  const facelets = useCubeStore((s) => s.facelets);
  const moveCount = useCubeStore((s) => s.moveCount);
  const consistencyError = useCubeStore((s) => s.consistencyError);
  const active = useCubeStore((s) => s.active);

  const str = faceletsToSolverString(facelets);
  const derived = renderStateToFacelets(faceletsToRenderState(facelets));
  const consistent = derived.every((c, i) => c === facelets[i]) && !consistencyError;
  const solved = isSolvedFacelets(facelets);

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={consistent ? 'success' : 'danger'}>
          {consistent ? '渲染状态 = 逻辑状态' : '状态不一致'}
        </Badge>
        <Badge tone={solved ? 'success' : 'neutral'}>{solved ? '已完成态' : '打乱中'}</Badge>
        <Badge tone="neutral">已执行 {moveCount} 步</Badge>
        {active && <Badge tone="primary">动画中 {active.move.notation}</Badge>}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs sm:grid-cols-3 lg:grid-cols-6">
        {FACE_ORDER.map((face, i) => (
          <div key={face} className="rounded-[8px] border border-border/70 bg-background-soft/60 p-2">
            <div className="text-[10px] text-muted-foreground">{face}</div>
            <div className="tracking-[0.18em] text-foreground">{str.slice(i * 9, i * 9 + 9)}</div>
          </div>
        ))}
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        54 字符 facelet 串（面序 URFDLB）。每次转层动画结束时都会断言：按 3D 旋转矩阵得到的视觉末态，
        必须等于逻辑层 applyMove 的结果。
      </p>
    </Card>
  );
}

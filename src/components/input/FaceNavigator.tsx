import { AlertTriangle, Compass, Eye } from 'lucide-react';
import { Card } from '@/components/common/ui/Card';
import { Badge } from '@/components/common/ui/Badge';
import { FACE_VIEW_HINTS, NET_LAYOUT, faceIndices } from '@/core/input/InputMapper';
import { FACE_LABELS } from '@/core/cube/CubeNotation';
import { INPUT_FACE_ORDER } from '@/constants/input';
import type { Face, InputFacelets } from '@/types/cube';

interface FaceNavigatorProps {
  activeFace: Face;
  input: InputFacelets;
  onSelectFace: (face: Face) => void;
}

function filledOf(input: InputFacelets, face: Face): number {
  return faceIndices(face).filter((i) => input[i] !== null).length;
}

/** 展开图：L F R B 横带，U 在 F 上，D 在 F 下；点击可切换录入面 */
function NetDiagram({ activeFace, onSelectFace }: Pick<FaceNavigatorProps, 'activeFace' | 'onSelectFace'>) {
  return (
    <div className="grid w-[152px] grid-cols-4 grid-rows-3 gap-1">
      {Array.from({ length: 12 }, (_, k) => {
        const row = Math.floor(k / 4);
        const col = k % 4;
        const cell = NET_LAYOUT.find((x) => x.row === row && x.col === col);
        if (!cell) return <span key={k} />;
        const active = cell.face === activeFace;
        return (
          <button
            key={cell.face}
            type="button"
            onClick={() => onSelectFace(cell.face)}
            title={`录入 ${cell.face} ${FACE_LABELS[cell.face]}`}
            className={`flex h-8 items-center justify-center rounded-[6px] border font-mono text-[11px] transition-colors duration-150 ${
              active
                ? 'border-primary/60 bg-primary/20 text-primary-soft'
                : 'border-border bg-background-soft/60 text-muted-foreground hover:border-border-strong hover:text-foreground'
            }`}
          >
            {cell.face}
          </button>
        );
      })}
    </div>
  );
}

export function FaceNavigator({ activeFace, input, onSelectFace }: FaceNavigatorProps) {
  const hint = FACE_VIEW_HINTS[activeFace];
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[14px] font-medium">选择录入面</h2>
        <Badge tone="neutral">面序 URFDLB · 展开图 L F R B</Badge>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {INPUT_FACE_ORDER.map((face) => {
          const active = face === activeFace;
          const filled = filledOf(input, face);
          return (
            <button
              key={face}
              type="button"
              onClick={() => onSelectFace(face)}
              aria-pressed={active}
              className={`rounded-[var(--radius-control)] border px-2 py-2 text-center transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] ${
                active
                  ? 'border-primary/60 bg-primary/10 text-foreground'
                  : 'border-border bg-background-soft/50 hover:border-border-strong'
              }`}
            >
              <span className={`block font-mono text-sm ${active ? 'text-primary-soft' : ''}`}>{face}</span>
              <span className="block text-[10px] text-muted-foreground">{FACE_LABELS[face]}</span>
              <span className={`block font-mono text-[10px] ${filled === 9 ? 'text-success' : 'text-muted-foreground'}`}>
                {filled}/9
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="shrink-0">
          <p className="mb-2 text-[11px] text-muted-foreground">展开图 · 点击切换</p>
          <NetDiagram activeFace={activeFace} onSelectFace={onSelectFace} />
        </div>

        <div className="min-w-0 flex-1 rounded-[var(--radius-control)] border border-border bg-background-soft/50 p-3.5">
          <div className="mb-2 flex items-center gap-2 text-[13px] font-medium text-foreground">
            <Eye size={14} className="text-primary-soft" />
            {activeFace} · {hint.label}观察方向
          </div>
          <p className="text-xs leading-relaxed text-foreground">{hint.observe}</p>
          <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
            <span className="rounded-[6px] border border-border bg-card px-2 py-1 text-muted-foreground">
              <Compass size={11} className="mr-1 inline" />九宫格上方 {hint.up}
            </span>
            <span className="rounded-[6px] border border-border bg-card px-2 py-1 text-muted-foreground">
              右侧 {hint.right}
            </span>
          </div>
          <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-warning">
            <AlertTriangle size={12} className="mt-0.5 shrink-0" />
            <span>{hint.caution}</span>
          </p>
        </div>
      </div>
    </Card>
  );
}

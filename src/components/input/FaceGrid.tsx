import { Lock } from 'lucide-react';
import { COLOR_BY_KEY } from '@/constants/colors';
import { CENTER_INDICES, faceletLabel } from '@/core/cube/CubeGeometry';
import { faceIndices } from '@/core/input/InputMapper';
import type { Face, InputFacelets } from '@/types/cube';

interface FaceGridProps {
  face: Face;
  input: InputFacelets;
  centersLocked: boolean;
  onCellClick: (index: number) => void;
}

/** 当前录入面的 3×3 九宫格；格子顺序 = faceIdx*9 + row*3 + col（URFDLB） */
export function FaceGrid({ face, input, centersLocked, onCellClick }: FaceGridProps) {
  const indices = faceIndices(face);

  return (
    <div className="grid w-full max-w-[330px] grid-cols-3 gap-2.5">
      {indices.map((index) => {
        const code = input[index];
        const isCenter = CENTER_INDICES.includes(index);
        const locked = isCenter && centersLocked;
        const hex = code ? COLOR_BY_KEY[code].hex : null;
        return (
          <button
            key={index}
            type="button"
            disabled={locked}
            title={locked ? '中心块已锁定（决定面归属）' : `${faceletLabel(index)} · 点击涂为当前画笔颜色`}
            aria-label={`${faceletLabel(index)}${code ? ` 当前${COLOR_BY_KEY[code].label}` : ' 未录入'}`}
            onClick={() => onCellClick(index)}
            className={`relative aspect-square rounded-[10px] border transition-[transform,border-color,box-shadow] duration-150 ${
              locked
                ? 'cursor-default border-primary/40'
                : 'cursor-pointer border-border-strong hover:-translate-y-0.5 hover:border-primary-soft active:scale-[0.97]'
            }`}
            style={{
              backgroundColor: hex ?? 'var(--color-background-soft)',
              boxShadow: hex ? 'inset 0 1px 0 rgba(255,255,255,0.22)' : undefined,
            }}
          >
            {!hex && (
              <span className="absolute inset-0 flex items-center justify-center rounded-[9px] border border-dashed border-border-strong text-lg text-muted-foreground/60">
                ?
              </span>
            )}
            <span
              className={`absolute right-1 bottom-0.5 font-mono text-[9px] leading-none ${
                hex ? 'text-black/45' : 'text-muted-foreground/70'
              }`}
            >
              {faceletLabel(index)}
            </span>
            {isCenter && (
              <span
                className={`absolute top-1 left-1 flex h-4 w-4 items-center justify-center rounded-full ${
                  locked ? 'bg-black/35 text-white/85' : 'bg-black/30 text-white/70'
                }`}
              >
                <Lock size={9} />
              </span>
            )}
            {locked && (
              <span className="pointer-events-none absolute inset-0 rounded-[10px] ring-1 ring-primary/30" />
            )}
          </button>
        );
      })}
    </div>
  );
}

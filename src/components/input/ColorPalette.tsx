import { Eraser } from 'lucide-react';
import { COLOR_BY_KEY, COLORS } from '@/constants/colors';
import { colorCodeToFace } from '@/core/input/InputMapper';
import type { ColorCode, ColorScheme } from '@/types/cube';

interface ColorPaletteProps {
  /** null = 擦除画笔 */
  selected: ColorCode | null;
  onSelect: (code: ColorCode | null) => void;
  colorScheme: ColorScheme;
}

/** 六种标准颜色 + 擦除；颜色值与中文名均来自 constants/colors.ts 的集中配置 */
export function ColorPalette({ selected, onSelect, colorScheme }: ColorPaletteProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium">颜色画笔</span>
        <span className="text-[11px] text-muted-foreground">先选颜色，再点击色块或 3D 贴纸</span>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-2">
        {COLORS.map((color) => {
          const active = selected === color.key;
          return (
            <button
              key={color.key}
              type="button"
              onClick={() => onSelect(color.key)}
              aria-pressed={active}
              className={`flex items-center gap-2 rounded-[var(--radius-control)] border px-2.5 py-2 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] ${
                active
                  ? 'border-primary/60 bg-primary/10'
                  : 'border-border bg-background-soft/60 hover:border-border-strong'
              }`}
            >
              <span
                className="h-6 w-6 shrink-0 rounded-[7px] border border-black/20"
                style={{ backgroundColor: color.hex, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25)' }}
              />
              <span className="min-w-0">
                <span className="block text-xs leading-tight text-foreground">{color.label}</span>
                <span className="block font-mono text-[10px] leading-tight text-muted-foreground">
                  {colorCodeToFace(color.key, colorScheme)} 面中心
                </span>
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onSelect(null)}
          aria-pressed={selected === null}
          className={`flex items-center gap-2 rounded-[var(--radius-control)] border px-2.5 py-2 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] ${
            selected === null
              ? 'border-primary/60 bg-primary/10'
              : 'border-border bg-background-soft/60 hover:border-border-strong'
          }`}
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border border-dashed border-border-strong text-muted-foreground">
            <Eraser size={13} />
          </span>
          <span className="text-xs leading-tight text-foreground">擦除</span>
        </button>
      </div>
      <p className="text-[11px] text-muted-foreground">
        当前画笔：
        <span className="font-medium text-foreground">
          {selected === null ? '擦除（清空色块）' : COLOR_BY_KEY[selected].label}
        </span>
      </p>
    </div>
  );
}

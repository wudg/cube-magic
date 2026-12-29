/** 六面事实表 + 展开图 + 观察方向提示：数据全部来自真实常量 */
import { Badge } from '@/components/common/ui/Badge';
import { Card } from '@/components/common/ui/Card';
import { FACE_ROWS } from '@/constants/basics';
import { NET_LAYOUT } from '@/core/input/InputMapper';
import { FACE_LABELS } from '@/core/cube/CubeNotation';

const ROW_BY_FACE = Object.fromEntries(FACE_ROWS.map((r) => [r.face, r]));

export function FaceGuide() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <Card className="p-5">
        <h2 className="text-[15px] font-medium">六个面 · 标准配色与观察方向</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          面的名字是空间方位；实际颜色由中心块决定，下表为默认标准配色。
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-[12px]">
            <thead>
              <tr className="border-b border-border/70 text-left text-muted-foreground">
                <th className="py-2 pr-3 font-medium">面</th>
                <th className="py-2 pr-3 font-medium">名称</th>
                <th className="py-2 pr-3 font-medium">中心色</th>
                <th className="py-2 pr-3 font-medium">观察位置</th>
                <th className="py-2 pr-3 font-medium">上 / 右</th>
              </tr>
            </thead>
            <tbody>
              {FACE_ROWS.map((row) => (
                <tr key={row.face} className="border-b border-border/50 last:border-0">
                  <td className="py-2.5 pr-3 font-mono text-primary-soft">{row.face}</td>
                  <td className="py-2.5 pr-3">{row.label}</td>
                  <td className="py-2.5 pr-3">
                    <span className="inline-flex items-center gap-2">
                      <i
                        className="h-3.5 w-3.5 rounded-[3px] border border-border-strong"
                        style={{ backgroundColor: row.hex }}
                      />
                      {row.colorLabel}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{row.observe}</td>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-muted-foreground">
                    {row.up} / {row.right}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {FACE_ROWS.filter((r) => r.face === 'B' || r.face === 'R' || r.face === 'L' || r.face === 'U').map(
            (row) => (
              <div key={row.face} className="rounded-[10px] border border-border/70 bg-background-soft/60 p-3">
                <div className="flex items-center gap-2">
                  <Badge tone="warning">{row.face}</Badge>
                  <span className="text-[12px] font-medium">易错点</span>
                </div>
                <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{row.caution}</p>
              </div>
            ),
          )}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="text-[15px] font-medium">展开图</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          L F R B 横带，U 在 F 上，D 在 F 下；录入时按各面自己的观察方向读取。
        </p>
        <div className="mt-4 grid grid-cols-4 gap-1.5">
          {Array.from({ length: 12 }, (_, i) => {
            const row = Math.floor(i / 4);
            const col = i % 4;
            const item = NET_LAYOUT.find((n) => n.row === row && n.col === col);
            if (!item) return <div key={i} />;
            const cfg = ROW_BY_FACE[item.face];
            return (
              <div
                key={item.face}
                className="flex aspect-square flex-col items-center justify-center rounded-[8px] border border-border/70 bg-background-soft/60"
                title={`${cfg.label} · ${cfg.colorLabel}`}
              >
                <span className="font-mono text-lg text-primary-soft">{item.face}</span>
                <span className="mt-0.5 text-[10px] text-muted-foreground">{FACE_LABELS[item.face]}</span>
                <i
                  className="mt-1.5 h-3.5 w-3.5 rounded-[3px] border border-border-strong"
                  style={{ backgroundColor: cfg.hex }}
                />
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
          注意：展开图只表示面的相邻关系，不等于「从前面看所有面」。B、R、L 面必须走到对应侧面直视。
        </p>
      </Card>
    </div>
  );
}

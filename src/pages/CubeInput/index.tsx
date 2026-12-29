import { useEffect } from 'react';
import { Info, Lock, Unlock } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';
import { Card } from '@/components/common/ui/Card';
import { Badge } from '@/components/common/ui/Badge';
import { buttonStyles } from '@/components/common/ui/buttonStyles';
import { CubeViewport } from '@/components/cube/CubeViewport';
import { FaceGrid } from '@/components/input/FaceGrid';
import { ColorPalette } from '@/components/input/ColorPalette';
import { FaceNavigator } from '@/components/input/FaceNavigator';
import { InputToolbar } from '@/components/input/InputToolbar';
import { ValidationPanel } from '@/components/input/ValidationPanel';
import { COLOR_BY_KEY } from '@/constants/colors';
import { FACE_ORDER } from '@/types/cube';
import { useSolverWarmup } from '@/hooks/useSolver';
import { useCubeStore } from '@/stores/cubeStore';

export function CubeInput() {
  const syncInputToCube = useCubeStore((s) => s.syncInputToCube);
  const input = useCubeStore((s) => s.inputFacelets);
  const facelets = useCubeStore((s) => s.facelets);
  const colorScheme = useCubeStore((s) => s.colorScheme);
  const activeFace = useCubeStore((s) => s.activeFace);
  const centersLocked = useCubeStore((s) => s.centersLocked);
  const selectedColor = useCubeStore((s) => s.selectedColor);
  const consistencyError = useCubeStore((s) => s.consistencyError);
  const setActiveFace = useCubeStore((s) => s.setActiveFace);
  const setCentersLocked = useCubeStore((s) => s.setCentersLocked);
  const setSelectedColor = useCubeStore((s) => s.setSelectedColor);
  const setInputColor = useCubeStore((s) => s.setInputColor);

  // 进入录入页时，把 3D 状态与录入态对齐（清除其它页面残留的动画/状态）
  useEffect(() => {
    syncInputToCube();
  }, [syncInputToCube]);

  // 空闲时预热求解器（Cube.initSolver 约 4-5s），用户录入完成前通常已就绪
  useSolverWarmup();

  const handlePaint = (index: number) => setInputColor(index, selectedColor);
  const displayString = facelets.map((c) => c ?? '-').join('');

  return (
    <PageContainer className="py-10">
      <PageHeader
        eyebrow="Cube input"
        title="魔方录入"
        description="按标准观察方向录入六个面的 54 个色块，右侧 3D 模型实时同步；完成后按 Kociemba cubie 模型执行 10 项合法性检查。"
        phase="Phase 3"
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        {/* 左：颜色录入区 */}
        <div className="flex min-w-0 flex-col gap-4">
          <FaceNavigator activeFace={activeFace} input={input} onSelectFace={setActiveFace} />

          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-medium">
                  {activeFace} 面 · 3×3 九宫格
                </h2>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  格子右下角标注面内编号（如 {activeFace}1…{activeFace}9），与求解器 facelet 串一一对应
                </p>
              </div>
              <button
                className={buttonStyles(centersLocked ? 'secondary' : 'outline', 'sm')}
                onClick={() => setCentersLocked(!centersLocked)}
              >
                {centersLocked ? <Lock size={13} /> : <Unlock size={13} />}
                中心块{centersLocked ? '已锁定' : '可编辑'}
              </button>
            </div>

            <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
              <FaceGrid
                face={activeFace}
                input={input}
                centersLocked={centersLocked}
                onCellClick={handlePaint}
              />
              <div className="min-w-0 flex-1">
                <ColorPalette
                  selected={selectedColor}
                  onSelect={setSelectedColor}
                  colorScheme={colorScheme}
                />
                <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
                  解锁中心块后可改变配色方案：六个中心色互异时，系统会自动推断每个面符号对应的实际颜色，
                  3D 贴纸显示随之更新，但内部 facelet 编码与求解逻辑不变。
                </p>
              </div>
            </div>
          </Card>

          <InputToolbar />
          <ValidationPanel />
        </div>

        {/* 右：3D 实时预览区 */}
        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <CubeViewport
            showControls
            onStickerClick={handlePaint}
            className="h-[380px] overflow-hidden rounded-[var(--radius-card)] border border-border sm:h-[500px]"
          />

          <Card className="p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={consistencyError ? 'danger' : 'success'}>
                {consistencyError ? '状态不一致' : '3D = 录入状态'}
              </Badge>
              <Badge tone="neutral">
                画笔：{selectedColor === null ? '擦除' : COLOR_BY_KEY[selectedColor].label}
              </Badge>
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
              <Info size={12} className="mt-0.5 shrink-0" />
              每改一个色块，3D 模型对应贴纸立即变化（两者共用 URFDLB 54 项双射表）。
              也可直接点击 3D 贴纸涂色；拖动旋转视角与滚轮缩放不会改变魔方状态。
            </p>
            <div className="mt-3 grid grid-cols-3 gap-1.5 font-mono text-[10px] sm:grid-cols-6">
              {FACE_ORDER.map((face, i) => (
                <div key={face} className="rounded-[7px] border border-border/70 bg-background-soft/60 p-1.5">
                  <span className="block text-muted-foreground">{face}</span>
                  <span className="block tracking-[0.08em] text-foreground">
                    {displayString.slice(i * 9, i * 9 + 9)}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">54 字符 facelet 串（URFDLB），「-」表示未录入</p>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}

import { useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Maximize2, Orbit, RotateCcw } from 'lucide-react';
import { useCubeStore } from '@/stores/cubeStore';
import { CubeRenderer } from './CubeRenderer';
import { OrbitRig } from './OrbitRig';

function ViewportButton({
  onClick,
  icon,
  label,
  active = false,
}: {
  onClick: () => void;
  icon: ReactNode;
  label: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border transition-colors duration-200 ${
        active
          ? 'border-primary/50 bg-primary/15 text-primary-soft'
          : 'border-border bg-card/85 text-muted-foreground hover:text-foreground'
      }`}
    >
      {icon}
    </button>
  );
}

interface CubeViewportProps {
  className?: string;
  /** 显示视角控制按钮（默认视角 / 自动旋转 / 全屏） */
  showControls?: boolean;
  /** 覆盖 store 的自动旋转设置；不传则由 store 控制 */
  autoRotate?: boolean;
  /** 传入时启用「点击 3D 贴纸改色」，参数为 facelet 全局索引 */
  onStickerClick?: (index: number) => void;
}

export function CubeViewport({
  className = '',
  showControls = false,
  autoRotate,
  onStickerClick,
}: CubeViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [resetToken, setResetToken] = useState(0);
  const storeAutoRotate = useCubeStore((s) => s.autoRotate);
  const setAutoRotate = useCubeStore((s) => s.setAutoRotate);
  const effectiveAutoRotate = autoRotate ?? storeAutoRotate;

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  return (
    <div ref={containerRef} className={`relative bg-background-soft/40 ${className}`}>
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [4.8, 4.2, 5.6], fov: 38, near: 0.1, far: 100 }}
      >
        <ambientLight intensity={1.15} />
        <directionalLight
          position={[7, 9, 6]}
          intensity={2.3}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
        />
        <directionalLight position={[-6, -4, -6]} intensity={0.55} />
        <CubeRenderer onStickerClick={onStickerClick} />
        <OrbitRig autoRotate={effectiveAutoRotate} resetToken={resetToken} />
      </Canvas>

      {showControls && (
        <div className="absolute right-3 bottom-3 flex gap-2">
          <ViewportButton
            onClick={() => setResetToken((t) => t + 1)}
            icon={<RotateCcw size={15} />}
            label="恢复默认视角"
          />
          <ViewportButton
            onClick={() => setAutoRotate(!storeAutoRotate)}
            icon={<Orbit size={15} />}
            label={effectiveAutoRotate ? '停止自动旋转' : '开启自动旋转'}
            active={effectiveAutoRotate}
          />
          <ViewportButton
            onClick={toggleFullscreen}
            icon={<Maximize2 size={15} />}
            label="全屏展示"
          />
        </div>
      )}
    </div>
  );
}

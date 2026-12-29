import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { AXIS_NAME } from '@/core/cube/CubeGeometry';
import {
  faceletsToRenderState,
  layerCubieIds,
  renderStateToFacelets,
  rotateRenderState,
} from '@/core/cube/CubeMapper';
import { easeInOutCubic } from '@/core/animation/easing';
import { useCubeStore } from '@/stores/cubeStore';
import { Cubie } from './Cubie';

/**
 * 3D 魔方渲染 + 真实转层动画。
 *
 * - RenderState 完全由 store.facelets 派生（唯一事实源）
 * - 动画期间把该层 9 个 cubie 放进临时旋转组，只旋转这个 group
 * - 动画结束提交 applyMove 到 facelets，React 重新派生 RenderState，天然对齐
 * - 提交时断言「视觉末态反推的 facelets === 提交后的逻辑 facelets」
 */
export function CubeRenderer({
  onStickerClick,
}: { onStickerClick?: (index: number) => void } = {}) {
  const facelets = useCubeStore((s) => s.facelets);
  const active = useCubeStore((s) => s.active);
  const commitMove = useCubeStore((s) => s.commitMove);
  const checkConsistency = useCubeStore((s) => s.checkConsistency);

  const renderState = useMemo(() => faceletsToRenderState(facelets), [facelets]);

  const targetIds = useMemo(
    () => (active ? new Set(layerCubieIds(renderState, active.axis, active.layer)) : null),
    [active, renderState],
  );

  const rotatingRef = useRef<Group>(null);
  const elapsed = useRef(0);
  const completed = useRef(false);

  useEffect(() => {
    elapsed.current = 0;
    completed.current = false;
    rotatingRef.current?.rotation.set(0, 0, 0);
  }, [active]);

  useEffect(() => {
    checkConsistency(renderStateToFacelets(renderState));
  }, [renderState, checkConsistency]);

  useFrame((_, delta) => {
    const group = rotatingRef.current;
    if (!active || !group || completed.current) return;

    elapsed.current += delta * 1000;
    const t = Math.min(elapsed.current / active.durationMs, 1);
    group.rotation.set(0, 0, 0);
    group.rotation[AXIS_NAME[active.axis]] = easeInOutCubic(t) * active.angleRad;

    if (t >= 1) {
      completed.current = true;
      // 视觉末态（按动画旋转矩阵旋转后的 RenderState）反推 facelets
      const visualFacelets = renderStateToFacelets(
        rotateRenderState(renderState, active.axis, active.layer, active.quarterTurns),
      );
      commitMove();
      checkConsistency(visualFacelets);
    }
  });

  const staticCubies = renderState.cubies.filter((c) => !targetIds?.has(c.id));
  const rotatingCubies = targetIds ? renderState.cubies.filter((c) => targetIds.has(c.id)) : [];

  return (
    <group>
      {staticCubies.map((cubie) => (
        <Cubie key={cubie.id} cubie={cubie} onStickerClick={onStickerClick} />
      ))}
      <group ref={rotatingRef}>
        {rotatingCubies.map((cubie) => (
          <Cubie key={cubie.id} cubie={cubie} onStickerClick={onStickerClick} />
        ))}
      </group>
    </group>
  );
}

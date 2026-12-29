import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { Cubie as CubieType } from '@/types/cube';
import { colorHexForFace } from '@/constants/colors';
import { SLOT_BY_KEY, slotKey } from '@/core/cube/CubeGeometry';
import { useCubeStore } from '@/stores/cubeStore';

const FRONT = new THREE.Vector3(0, 0, 1);

interface CubieProps {
  cubie: CubieType;
  /** 传入时启用「点击 3D 贴纸改色」，参数为 facelet 全局索引 */
  onStickerClick?: (index: number) => void;
}

/** 27 个独立小立方体之一：深色圆角塑料本体 + 六向贴纸 */
export function Cubie({ cubie, onStickerClick }: CubieProps) {
  const scheme = useCubeStore((s) => s.colorScheme);
  const highlightFace = useCubeStore((s) => s.highlightFace);

  const stickers = useMemo(
    () =>
      cubie.stickers.map((s) => ({
        key: s.normal.join(','),
        color: colorHexForFace(s.color, scheme),
        // (cubie 坐标, 贴纸法向) 通过几何双射表反查 facelet 索引与几何面，不另建映射
        index: SLOT_BY_KEY.get(slotKey(cubie.pos, s.normal))?.index ?? -1,
        face: SLOT_BY_KEY.get(slotKey(cubie.pos, s.normal))?.face ?? null,
        position: [s.normal[0] * 0.485, s.normal[1] * 0.485, s.normal[2] * 0.485] as [
          number,
          number,
          number,
        ],
        quaternion: new THREE.Quaternion().setFromUnitVectors(
          FRONT,
          new THREE.Vector3(s.normal[0], s.normal[1], s.normal[2]),
        ),
      })),
    [cubie.stickers, cubie.pos, scheme],
  );

  const handleClick = (e: ThreeEvent<MouseEvent>, index: number) => {
    e.stopPropagation();
    // R3F 的 delta 是 pointerdown→up 的像素位移，用它区分「拖动视角」与「点击贴纸」
    if (onStickerClick && index >= 0 && e.delta <= 4) onStickerClick(index);
  };

  return (
    <group position={[cubie.pos[0], cubie.pos[1], cubie.pos[2]]}>
      <RoundedBox args={[0.96, 0.96, 0.96]} radius={0.09} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial color="#0b1020" roughness={0.5} metalness={0.12} />
      </RoundedBox>
      {stickers.map((s) => (
        <RoundedBox
          key={s.key}
          args={[0.8, 0.8, 0.035]}
          radius={0.055}
          smoothness={4}
          position={s.position}
          quaternion={s.quaternion}
          castShadow
          onClick={(e) => handleClick(e, s.index)}
        >
          <meshStandardMaterial
            color={s.color}
            emissive={s.color}
            emissiveIntensity={highlightFace && s.face === highlightFace ? 0.42 : 0}
            roughness={0.34}
            metalness={0.04}
          />
        </RoundedBox>
      ))}
    </group>
  );
}

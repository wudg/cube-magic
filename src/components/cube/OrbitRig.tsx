import { useEffect } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';

/** 视角控制：只改相机，绝不改魔方状态 */
export function OrbitRig({ autoRotate, resetToken }: { autoRotate: boolean; resetToken: number }) {
  const controls = useThree((s) => s.controls) as unknown as { reset?: () => void } | null;

  useEffect(() => {
    if (resetToken > 0) controls?.reset?.();
  }, [resetToken, controls]);

  return (
    <OrbitControls
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={4.5}
      maxDistance={16}
      autoRotate={autoRotate}
      autoRotateSpeed={0.75}
    />
  );
}

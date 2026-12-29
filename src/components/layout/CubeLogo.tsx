/** 站点标识：3×3 贴纸阵列的简化方块图形 */
export function CubeLogo({ size = 32 }: { size?: number }) {
  const cells = [
    '#f5f6f8', '#f7d548', '#e0443e',
    '#2f6fe0', '#3b82f6', '#2faf63',
    '#f08a34', '#a855f7', '#f7d548',
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" role="img" aria-label="魔方魔法学院标识">
      <rect x="1" y="1" width="34" height="34" rx="8" fill="#0f1628" stroke="#33436b" strokeWidth="1" />
      {cells.map((c, i) => (
        <rect
          key={i}
          x={5 + (i % 3) * 9}
          y={5 + Math.floor(i / 3) * 9}
          width="7.5"
          height="7.5"
          rx="1.8"
          fill={c}
        />
      ))}
    </svg>
  );
}

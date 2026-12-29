/** 六种标准颜色：全站颜色值唯一来源，后续可集中调整 */

import type { ColorCode, ColorScheme, Face } from '@/types/cube';

export type ColorKey = ColorCode;

export interface ColorConfig {
  key: ColorKey;
  label: string;
  hex: string;
  /** 标准配色下该颜色所属的中心面；非标准配色时由录入中心块动态推断 */
  defaultFace: Face;
}

export const COLORS: readonly ColorConfig[] = [
  { key: 'W', label: '白色', hex: '#f5f6f8', defaultFace: 'U' },
  { key: 'Y', label: '黄色', hex: '#f7d548', defaultFace: 'D' },
  { key: 'R', label: '红色', hex: '#e0443e', defaultFace: 'R' },
  { key: 'O', label: '橙色', hex: '#f08a34', defaultFace: 'L' },
  { key: 'B', label: '蓝色', hex: '#2f6fe0', defaultFace: 'B' },
  { key: 'G', label: '绿色', hex: '#2faf63', defaultFace: 'F' },
] as const;

export const COLOR_BY_KEY: Record<ColorKey, ColorConfig> = Object.fromEntries(
  COLORS.map((c) => [c.key, c]),
) as Record<ColorKey, ColorConfig>;

/** 标准配色：中心块颜色 → 面符号（W→U, Y→D, R→R, O→L, G→F, B→B） */
export const STANDARD_SCHEME: ColorScheme = {
  U: 'W',
  R: 'R',
  F: 'G',
  D: 'Y',
  L: 'O',
  B: 'B',
};

/**
 * 面符号编码的颜色 → 实际显示 hex。
 * 传入配色方案后，非标准配色（中心块互换）也能在 3D 模型上正确显示。
 */
export function colorHexForFace(face: Face, scheme: ColorScheme = STANDARD_SCHEME): string {
  return COLOR_BY_KEY[scheme[face]]?.hex ?? '#3b82f6';
}

/** 颜色编码 → 中文名 */
export function colorLabel(code: ColorCode): string {
  return COLOR_BY_KEY[code]?.label ?? code;
}

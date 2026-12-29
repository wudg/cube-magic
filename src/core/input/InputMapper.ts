/**
 * 录入层 ↔ 唯一事实源 Facelets 的桥接（对应 docs/TECH_ARCHITECTURE.md §5.2 / §5.4）。
 *
 * 录入界面让用户选「看到的颜色」(ColorCode)，而 Facelets 用「中心块所属面符号」(Face)
 * 编码颜色。二者由六个中心块确定的 ColorScheme 唯一桥接，不建立第二套魔方状态。
 *
 * 坐标方向、面内编号、面序 URFDLB 全部沿用 CubeGeometry 契约，本模块不另建映射。
 */
import type { ColorCode, ColorScheme, Face, Facelets, InputColor, InputFacelets } from '@/types/cube';
import { FACE_ORDER } from '@/types/cube';
import { CENTER_INDICES } from '@/core/cube/CubeGeometry';
import { faceletsToSolverString, solverStringToFacelets } from '@/core/cube/CubeMapper';
import { COLOR_BY_KEY, STANDARD_SCHEME } from '@/constants/colors';
import { FACE_LABELS } from '@/core/cube/CubeNotation';

export { STANDARD_SCHEME };

/** 每个面的观察方向说明（录入页必须显式展示，避免前后面/左右面镜像错误） */
export interface FaceViewHint {
  face: Face;
  label: string;
  observe: string;
  up: string;
  right: string;
  caution: string;
}

export const FACE_VIEW_HINTS: Record<Face, FaceViewHint> = {
  U: {
    face: 'U',
    label: FACE_LABELS.U,
    observe: '从魔方正上方俯视，F 面朝向自己',
    up: '朝 B（后面）',
    right: '朝 R（右面）',
    caution: '俯视时 F 面在九宫格的下方，不要按 F 面的方向去填',
  },
  D: {
    face: 'D',
    label: FACE_LABELS.D,
    observe: '从魔方正下方仰视，F 面朝向自己',
    up: '朝 F（前面）',
    right: '朝 R（右面）',
    caution: '与 U 面的前后方向相反，别把 D 面当成 U 面翻转来填',
  },
  F: {
    face: 'F',
    label: FACE_LABELS.F,
    observe: '从正前方直视前面',
    up: '朝 U（上面）',
    right: '朝 R（右面）',
    caution: '基准面，无镜像；保持魔方不要整体转动',
  },
  B: {
    face: 'B',
    label: FACE_LABELS.B,
    observe: '走到魔方背后，从正后方直视后面',
    up: '朝 U（上面）',
    right: '朝 L（左面）',
    caution: 'B 面左右相对 F 面是镜像的，绝不能「从前面看穿背面」来填',
  },
  R: {
    face: 'R',
    label: FACE_LABELS.R,
    observe: '从正右方直视右面',
    up: '朝 U（上面）',
    right: '朝 B（后面）',
    caution: 'R 面列方向从左(F)到右(B)',
  },
  L: {
    face: 'L',
    label: FACE_LABELS.L,
    observe: '从正左方直视左面',
    up: '朝 U（上面）',
    right: '朝 F（前面）',
    caution: 'L 面列方向从左(B)到右(F)',
  },
};

/** 展开图位置：L F R B 横带，U 在 F 上，D 在 F 下（4 列 × 3 行） */
export const NET_LAYOUT: readonly { face: Face; row: number; col: number }[] = [
  { face: 'U', row: 0, col: 1 },
  { face: 'L', row: 1, col: 0 },
  { face: 'F', row: 1, col: 1 },
  { face: 'R', row: 1, col: 2 },
  { face: 'B', row: 1, col: 3 },
  { face: 'D', row: 2, col: 1 },
];

export function emptyInput(): InputFacelets {
  return Array.from({ length: 54 }, () => null);
}

/** 完成态录入：每个面 9 格都是该面中心块颜色 */
export function solvedInput(scheme: ColorScheme = STANDARD_SCHEME): InputFacelets {
  return FACE_ORDER.flatMap((face) => Array.from({ length: 9 }, () => scheme[face] as InputColor));
}

/** 由六个中心块推断配色方案；中心缺失或颜色重复时返回 null */
export function schemeFromInput(input: InputFacelets): ColorScheme | null {
  if (input.length !== 54) return null;
  const codes = CENTER_INDICES.map((i) => input[i]);
  if (codes.some((c) => c === null)) return null;
  if (new Set(codes).size !== 6) return null;
  const out = {} as ColorScheme;
  FACE_ORDER.forEach((face, i) => (out[face] = codes[i] as ColorCode));
  return out;
}

/** ColorCode → Face 反查（中心重复时按面序取第一个，缺失色回退到标准配色） */
export function colorCodeToFace(code: ColorCode, scheme: ColorScheme = STANDARD_SCHEME): Face {
  const hit = FACE_ORDER.find((face) => scheme[face] === code);
  return hit ?? COLOR_BY_KEY[code].defaultFace;
}

/**
 * 录入态 → Facelets。中心配色无效时退化为标准配色反查，保证始终产出 54 长度状态；
 * 具体错误由 CubeValidator 的 CENTER_DUPLICATE / COLOR_COUNT 报出。
 */
export function inputToFacelets(input: InputFacelets, scheme?: ColorScheme): Facelets {
  if (input.length !== 54) throw new Error(`录入状态长度必须为 54，当前 ${input.length}`);
  const effective = scheme ?? schemeFromInput(input) ?? STANDARD_SCHEME;
  return input.map((c) => (c === null ? null : colorCodeToFace(c, effective)));
}

export function faceletsToInput(f: Facelets, scheme: ColorScheme = STANDARD_SCHEME): InputFacelets {
  return f.map((c) => (c === null ? null : scheme[c]));
}

export function solverStringToInput(s: string, scheme: ColorScheme = STANDARD_SCHEME): InputFacelets {
  return faceletsToInput(solverStringToFacelets(s), scheme);
}

export function inputToSolverString(input: InputFacelets, scheme?: ColorScheme): string {
  return faceletsToSolverString(inputToFacelets(input, scheme));
}

export function countInputFilled(input: InputFacelets): number {
  return input.reduce<number>((n, c) => n + (c === null ? 0 : 1), 0);
}

/** 某一面的 9 个全局索引（行优先） */
export function faceIndices(face: Face): number[] {
  const i = FACE_ORDER.indexOf(face);
  return Array.from({ length: 9 }, (_, k) => i * 9 + k);
}

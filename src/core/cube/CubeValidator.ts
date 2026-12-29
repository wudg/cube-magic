/**
 * 魔方状态合法性检查（对应 docs/TECH_ARCHITECTURE.md §6.1）。
 *
 * 纯函数，无 React / Three / cube.js 依赖。
 * facelet → cubie 转换严格照搬 Kociemba/cube.js 的 cornerFacelet / edgeFacelet /
 * cornerColor / edgeColor 表（面序 URFDLB，面内 1..9），因此产出的
 * CubieModel {cp, co, ep, eo} 与 cube.js 的 toJSON() 结构逐项一致，可交叉验证。
 *
 * 注意：cube.js 的 Cube.fromString() 对非法串会静默回退，不能当作合法性判据，
 * 必须自建这套检查。
 */
import type {
  CubieModel,
  Face,
  FaceletColor,
  Facelets,
  ValidationCheck,
  ValidationCode,
  ValidationIssue,
  ValidationReport,
  ColorScheme,
} from '@/types/cube';
import { FACE_ORDER } from '@/types/cube';
import { CENTER_INDICES, faceletLabel } from './CubeGeometry';
import { colorLabel, STANDARD_SCHEME } from '@/constants/colors';

/** 面内 1..9 → 全局 0..53 */
const fl = (faceIdx: number, n: number): number => faceIdx * 9 + (n - 1);
const U = (n: number) => fl(0, n);
const R = (n: number) => fl(1, n);
const F = (n: number) => fl(2, n);
const D = (n: number) => fl(3, n);
const L = (n: number) => fl(4, n);
const B = (n: number) => fl(5, n);

/** 8 个角块位置的三个 facelet 索引（照 cube.js lib/cube.js 顺序） */
export const CORNER_FACELET: readonly (readonly [number, number, number])[] = [
  [U(9), R(1), F(3)],
  [U(7), F(1), L(3)],
  [U(1), L(1), B(3)],
  [U(3), B(1), R(3)],
  [D(3), F(9), R(7)],
  [D(1), L(9), F(7)],
  [D(7), B(9), L(7)],
  [D(9), R(9), B(7)],
];

/** 12 个棱块位置的两个 facelet 索引 */
export const EDGE_FACELET: readonly (readonly [number, number])[] = [
  [U(6), R(2)],
  [U(8), F(2)],
  [U(4), L(2)],
  [U(2), B(2)],
  [D(6), R(8)],
  [D(2), F(8)],
  [D(4), L(8)],
  [D(8), B(8)],
  [F(6), R(4)],
  [F(4), L(6)],
  [B(6), L(4)],
  [B(4), R(6)],
];

/** 8 组标准角块配色（顺序与 CORNER_FACELET / URFDLB 对应） */
export const CORNER_COLOR: readonly (readonly [Face, Face, Face])[] = [
  ['U', 'R', 'F'],
  ['U', 'F', 'L'],
  ['U', 'L', 'B'],
  ['U', 'B', 'R'],
  ['D', 'F', 'R'],
  ['D', 'L', 'F'],
  ['D', 'B', 'L'],
  ['D', 'R', 'B'],
];

/** 12 组标准棱块配色 */
export const EDGE_COLOR: readonly (readonly [Face, Face])[] = [
  ['U', 'R'],
  ['U', 'F'],
  ['U', 'L'],
  ['U', 'B'],
  ['D', 'R'],
  ['D', 'F'],
  ['D', 'L'],
  ['D', 'B'],
  ['F', 'R'],
  ['F', 'L'],
  ['B', 'L'],
  ['B', 'R'],
];

/** 角/棱位置的标准名称，仅用于报错定位 */
export const CORNER_NAMES = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'] as const;
export const EDGE_NAMES = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'] as const;

/** 10 项检查的展示元数据（顺序固定） */
export const VALIDATION_CHECK_META: readonly {
  code: ValidationCode;
  label: string;
  description: string;
}[] = [
  { code: 'NOT_54', label: '共录入 54 个色块', description: '六个面 × 九宫格' },
  { code: 'EMPTY_FACELET', label: '没有未录入的空格', description: '每个色块都有颜色' },
  { code: 'COLOR_COUNT', label: '每种颜色恰好 9 次', description: '六色各 9 块，共 54 块' },
  { code: 'CENTER_DUPLICATE', label: '六个中心块颜色互异', description: '中心块决定每面的归属' },
  { code: 'CORNER_SET', label: '8 个角块组合合法', description: '组合存在且互不重复' },
  { code: 'EDGE_SET', label: '12 个棱块组合合法', description: '组合存在且互不重复' },
  { code: 'CORNER_TWIST', label: '角块方向合法', description: 'Σco mod 3 = 0' },
  { code: 'EDGE_FLIP', label: '棱块方向合法', description: 'Σeo mod 2 = 0' },
  { code: 'PARITY', label: '角/棱置换奇偶一致', description: 'parity(cp) = parity(ep)' },
  { code: 'UNREACHABLE', label: '状态可达', description: '可由完成态正常转动得到' },
];

export interface CubieAnalysis {
  model: CubieModel;
  /** 无法匹配标准配色的角块位置索引 */
  unknownCorners: number[];
  /** 无法匹配标准配色的棱块位置索引 */
  unknownEdges: number[];
  cornerSum: number;
  edgeSum: number;
  cornerParity: number;
  edgeParity: number;
}

/** 排列逆序数奇偶（0 偶 / 1 奇），要求数组是 0..n-1 的排列 */
export function permutationParity(perm: readonly number[]): number {
  let inv = 0;
  for (let i = 0; i < perm.length; i++) {
    for (let j = i + 1; j < perm.length; j++) if (perm[i] > perm[j]) inv++;
  }
  return ((inv % 2) + 2) % 2;
}

function duplicates(perm: readonly number[]): number[] {
  const seen = new Map<number, number>();
  const dup: number[] = [];
  perm.forEach((v, i) => {
    if (v < 0) return;
    if (seen.has(v)) dup.push(i);
    else seen.set(v, i);
  });
  return dup;
}

/**
 * facelets → Kociemba cubie 模型。
 *
 * 算法与 cube.js Cube.fromString 一致，但做两处强化：
 * 1) 用 -1 标记「组合不存在」，而不是静默保持 identity（cube.js 会吞掉非法输入）；
 * 2) 匹配角块后追加标准 CubieCube.verify() 的整组三贴纸校验
 *    （f[cornerFacelet[i][(n+co)%3]] === cornerColor[cp[i]][n]）。
 *    否则「某贴纸被换成别的颜色但仍能匹配 col1/col2」的非法组合会被漏检。
 * 对合法状态，产出与 cube.js toJSON() 完全一致。
 */
export function analyzeCubies(f: Facelets): CubieAnalysis {
  const cp: number[] = Array.from({ length: 8 }, () => -1);
  const co: number[] = Array.from({ length: 8 }, () => 0);
  const ep: number[] = Array.from({ length: 12 }, () => -1);
  const eo: number[] = Array.from({ length: 12 }, () => 0);

  for (let i = 0; i < 8; i++) {
    const facelets = CORNER_FACELET[i];
    let ori = 0;
    while (ori < 3 && f[facelets[ori]] !== 'U' && f[facelets[ori]] !== 'D') ori++;
    // ori === 3 表示该角块三个贴纸里没有 U/D 颜色，组合必然非法
    if (ori >= 3) continue;
    const col1 = f[facelets[(ori + 1) % 3]];
    const col2 = f[facelets[(ori + 2) % 3]];
    for (let j = 0; j < 8; j++) {
      if (col1 !== CORNER_COLOR[j][1] || col2 !== CORNER_COLOR[j][2]) continue;
      const consistent = CORNER_COLOR[j].every(
        (color, n) => f[facelets[(n + ori) % 3]] === color,
      );
      if (consistent) {
        cp[i] = j;
        co[i] = ori % 3;
      }
      break;
    }
  }

  for (let i = 0; i < 12; i++) {
    const a = f[EDGE_FACELET[i][0]];
    const b = f[EDGE_FACELET[i][1]];
    for (let j = 0; j < 12; j++) {
      if (a === EDGE_COLOR[j][0] && b === EDGE_COLOR[j][1]) {
        ep[i] = j;
        eo[i] = 0;
        break;
      }
      if (a === EDGE_COLOR[j][1] && b === EDGE_COLOR[j][0]) {
        ep[i] = j;
        eo[i] = 1;
        break;
      }
    }
  }

  const model: CubieModel = { cp, co, ep, eo };
  return {
    model,
    unknownCorners: cp.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0),
    unknownEdges: ep.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0),
    cornerSum: co.reduce((s, v, i) => s + (cp[i] < 0 ? 0 : v), 0),
    edgeSum: eo.reduce((s, v, i) => s + (ep[i] < 0 ? 0 : v), 0),
    cornerParity: cp.some((v) => v < 0) ? -1 : permutationParity(cp),
    edgeParity: ep.some((v) => v < 0) ? -1 : permutationParity(ep),
  };
}

const colorName = (c: FaceletColor, scheme: ColorScheme): string =>
  c === null ? '未录入' : colorLabel(scheme[c]);

function labelList(indices: readonly number[], limit = 8): string {
  const head = indices.slice(0, limit).map(faceletLabel).join('、');
  return indices.length > limit ? `${head} 等 ${indices.length} 处` : head;
}

/** 执行 10 项检查，短路并累积具体错误；scheme 仅用于把面符号翻译成中文颜色名 */
export function validateFacelets(f: Facelets, scheme: ColorScheme = STANDARD_SCHEME): ValidationReport {
  const issues: ValidationIssue[] = [];
  const status: Record<ValidationCode, ValidationCheck['status']> = {
    NOT_54: 'skip',
    EMPTY_FACELET: 'skip',
    COLOR_COUNT: 'skip',
    CENTER_DUPLICATE: 'skip',
    CORNER_SET: 'skip',
    EDGE_SET: 'skip',
    CORNER_TWIST: 'skip',
    EDGE_FLIP: 'skip',
    PARITY: 'skip',
    UNREACHABLE: 'skip',
  };
  const fail = (code: ValidationCode, message: string, detail?: unknown) => {
    status[code] = 'fail';
    issues.push({ code, message, detail });
  };
  const pass = (code: ValidationCode) => {
    if (status[code] !== 'fail') status[code] = 'pass';
  };

  // 1. 长度与录入数
  if (f.length !== 54) fail('NOT_54', `状态长度应为 54 个色块，当前 ${f.length} 个`);
  else pass('NOT_54');
  const hasLength = f.length === 54;

  // 2. 未录入位置
  let empty: number[] = [];
  if (hasLength) {
    empty = f.map((c, i) => (c === null ? i : -1)).filter((i) => i >= 0);
    if (empty.length) {
      fail('EMPTY_FACELET', `还有 ${empty.length} 个色块未录入：${labelList(empty)}`, empty);
    } else pass('EMPTY_FACELET');
  }
  const complete = hasLength && empty.length === 0;

  // 3. 每色恰好 9 次
  if (complete) {
    const counts = {} as Record<Face, number>;
    FACE_ORDER.forEach((face) => (counts[face] = 0));
    f.forEach((c) => {
      if (c !== null) counts[c]++;
    });
    const wrong = FACE_ORDER.filter((face) => counts[face] !== 9);
    if (wrong.length) {
      const desc = wrong
        .map((face) => `${colorLabel(scheme[face])}（${face} 面中心色）出现 ${counts[face]} 次`)
        .join('，');
      fail('COLOR_COUNT', `颜色数量不正确：${desc}；每种颜色应恰好出现 9 次`, counts);
    } else pass('COLOR_COUNT');
  }

  // 4. 中心块互异
  if (complete) {
    const centers = CENTER_INDICES.map((i) => f[i]);
    const seen = new Map<FaceletColor, Face>();
    const dup: { face: Face; color: FaceletColor; first: Face }[] = [];
    FACE_ORDER.forEach((face, i) => {
      const c = centers[i];
      if (seen.has(c)) dup.push({ face, color: c, first: seen.get(c)! });
      else seen.set(c, face);
    });
    if (dup.length) {
      const desc = dup
        .map((d) => `${d.face} 面与 ${d.first} 面中心同为${colorName(d.color, scheme)}`)
        .join('，');
      fail('CENTER_DUPLICATE', `六个中心块颜色必须互异：${desc}`, dup);
    } else pass('CENTER_DUPLICATE');
  }

  const structuralReady =
    status.NOT_54 === 'pass' &&
    status.EMPTY_FACELET === 'pass' &&
    status.COLOR_COUNT === 'pass' &&
    status.CENTER_DUPLICATE === 'pass';

  let analysis: CubieAnalysis | null = null;
  if (structuralReady) {
    analysis = analyzeCubies(f);

    // 5. 角块组合
    const cornerDup = duplicates(analysis.model.cp);
    if (analysis.unknownCorners.length || cornerDup.length) {
      const parts: string[] = [];
      for (const i of analysis.unknownCorners) {
        const colors = CORNER_FACELET[i].map((idx) => colorName(f[idx], scheme));
        parts.push(
          `${CORNER_NAMES[i]} 位置（${CORNER_FACELET[i].map(faceletLabel).join('/')}）颜色组合 [${colors.join(', ')}] 不存在于 8 组标准角块`,
        );
      }
      if (cornerDup.length) {
        parts.push(`重复角块出现在 ${cornerDup.map((i) => CORNER_NAMES[i]).join('、')} 位置`);
      }
      fail('CORNER_SET', `角块组合不合法：${parts.join('；')}`, {
        unknownCorners: analysis.unknownCorners,
        duplicates: cornerDup,
      });
    } else pass('CORNER_SET');

    // 6. 棱块组合
    const edgeDup = duplicates(analysis.model.ep);
    if (analysis.unknownEdges.length || edgeDup.length) {
      const parts: string[] = [];
      for (const i of analysis.unknownEdges) {
        const colors = EDGE_FACELET[i].map((idx) => colorName(f[idx], scheme));
        parts.push(
          `${EDGE_NAMES[i]} 位置（${EDGE_FACELET[i].map(faceletLabel).join('/')}）颜色组合 [${colors.join(', ')}] 不存在于 12 组标准棱块`,
        );
      }
      if (edgeDup.length) parts.push(`重复棱块出现在 ${edgeDup.map((i) => EDGE_NAMES[i]).join('、')} 位置`);
      fail('EDGE_SET', `棱块组合不合法：${parts.join('；')}`, {
        unknownEdges: analysis.unknownEdges,
        duplicates: edgeDup,
      });
    } else pass('EDGE_SET');

    const cubieReady = status.CORNER_SET === 'pass' && status.EDGE_SET === 'pass';

    // 7. 角块翻转
    if (cubieReady) {
      if (analysis.cornerSum % 3 !== 0) {
        fail(
          'CORNER_TWIST',
          `角块翻转错误：Σco = ${analysis.cornerSum}，必须为 3 的倍数（存在一个角块被单独翻转）`,
          analysis.cornerSum,
        );
      } else pass('CORNER_TWIST');
    }

    // 8. 棱块翻转
    if (cubieReady) {
      if (analysis.edgeSum % 2 !== 0) {
        fail(
          'EDGE_FLIP',
          `棱块翻转错误：Σeo = ${analysis.edgeSum}，必须为偶数（存在奇数个棱块被翻转）`,
          analysis.edgeSum,
        );
      } else pass('EDGE_FLIP');
    }

    // 9. 奇偶性
    if (cubieReady) {
      if (analysis.cornerParity !== analysis.edgeParity) {
        fail(
          'PARITY',
          `奇偶性不合法：角块置换为${analysis.cornerParity === 1 ? '奇' : '偶'}、棱块置换为${analysis.edgeParity === 1 ? '奇' : '偶'}，二者必须相同（存在单独交换两块的情况）`,
          { corner: analysis.cornerParity, edge: analysis.edgeParity },
        );
      } else pass('PARITY');
    }

    // 10. 综合可达性判定
    const reachabilityChecks: ValidationCode[] = [
      'CORNER_SET',
      'EDGE_SET',
      'CORNER_TWIST',
      'EDGE_FLIP',
      'PARITY',
    ];
    const bad = reachabilityChecks.filter((c) => status[c] !== 'pass');
    if (bad.length === 0) {
      pass('UNREACHABLE');
    } else {
      fail(
        'UNREACHABLE',
        `当前魔方不可能通过正常转动得到：${bad.length} 项可达性条件未通过，请按上方具体错误修正录入`,
        bad,
      );
    }
  }

  const checks: ValidationCheck[] = VALIDATION_CHECK_META.map((m) => ({
    code: m.code,
    label: m.label,
    status: status[m.code],
  }));

  return {
    valid: issues.length === 0,
    issues,
    checks,
    cubie: analysis && analysis.unknownCorners.length === 0 && analysis.unknownEdges.length === 0
      ? analysis.model
      : undefined,
  };
}

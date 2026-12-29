import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import {
  colorCodeToFace,
  countInputFilled,
  emptyInput,
  faceIndices,
  faceletsToInput,
  FACE_VIEW_HINTS,
  inputToFacelets,
  inputToSolverString,
  NET_LAYOUT,
  schemeFromInput,
  solvedInput,
  solverStringToInput,
  STANDARD_SCHEME,
} from '@/core/input/InputMapper';
import { colorHexForFace, COLORS } from '@/constants/colors';
import { applyAlgorithm } from '@/core/cube/CubeSimulator';
import { ALL_MOVES } from '@/core/cube/CubeNotation';
import { faceletsToSolverString, solverStringToFacelets } from '@/core/cube/CubeMapper';
import { SOLVED_FACELETS, SOLVED_STRING } from '@/core/cube/CubeState';
import { FACELET_SLOTS } from '@/core/cube/CubeGeometry';
import { validateFacelets } from '@/core/cube/CubeValidator';
import { FACE_ORDER } from '@/types/cube';
import type { ColorScheme, Facelets, Move } from '@/types/cube';

const require = createRequire(import.meta.url);
interface CubeOracle {
  asString(): string;
  move(a: string): void;
}
interface CubeCtor {
  new (): CubeOracle;
}
const Cube = require('cubejs') as CubeCtor;

const randomMoves = (n: number): Move[] =>
  Array.from({ length: n }, () => ALL_MOVES[Math.floor(Math.random() * 18)]);

describe('录入态 ↔ Facelets 桥接', () => {
  it('emptyInput / solvedInput 长度与默认值正确', () => {
    expect(emptyInput()).toHaveLength(54);
    expect(countInputFilled(emptyInput())).toBe(0);
    expect(countInputFilled(solvedInput())).toBe(54);
    expect(inputToFacelets(solvedInput())).toEqual([...SOLVED_FACELETS]);
    expect(inputToSolverString(solvedInput())).toBe(SOLVED_STRING);
  });

  it('faceIndices 与几何双射表的面索引一致', () => {
    for (const face of FACE_ORDER) {
      expect(faceIndices(face)).toEqual(
        FACELET_SLOTS.filter((s) => s.face === face).map((s) => s.index),
      );
    }
  });

  it('50 组随机合法状态：录入态↔Facelets↔求解串往返无损', () => {
    for (let t = 0; t < 50; t++) {
      const f = applyAlgorithm(SOLVED_FACELETS, randomMoves(24));
      const str = faceletsToSolverString(f);
      const input = faceletsToInput(f);
      expect(inputToFacelets(input), `第 ${t} 组`).toEqual([...f]);
      expect(inputToSolverString(input)).toBe(str);
      expect(solverStringToInput(str)).toEqual(input);
      expect(solverStringToFacelets(str)).toEqual([...f]);
    }
  });

  it('录入态生成的求解串被 cube.js 逐字符接受', () => {
    for (let t = 0; t < 30; t++) {
      const moves = randomMoves(20);
      const f = applyAlgorithm(SOLVED_FACELETS, moves);
      const oracle = new Cube();
      oracle.move(moves.map((m) => m.notation).join(' '));
      expect(inputToSolverString(faceletsToInput(f))).toBe(oracle.asString());
    }
  });
});

describe('中心块配色方案', () => {
  it('schemeFromInput 由六个中心推断配色', () => {
    expect(schemeFromInput(solvedInput())).toEqual(STANDARD_SCHEME);
    expect(schemeFromInput(emptyInput())).toBeNull();
  });

  it('中心重复或缺失时返回 null，且校验器报 CENTER_DUPLICATE', () => {
    const dup = [...solvedInput()];
    dup[13] = 'W'; // R 面中心被改成白色
    expect(schemeFromInput(dup as never)).toBeNull();
    const report = validateFacelets(inputToFacelets(dup as never));
    expect(report.issues.some((i) => i.code === 'CENTER_DUPLICATE')).toBe(true);
  });

  it('非标准配色：改变中心颜色，facelet 编码与求解串不变，仅显示色变化', () => {
    const swapped: ColorScheme = { ...STANDARD_SCHEME, U: 'Y', D: 'W' };
    const input = solvedInput(swapped);
    expect(schemeFromInput(input)).toEqual(swapped);
    expect(inputToFacelets(input, swapped)).toEqual([...SOLVED_FACELETS]);
    expect(inputToSolverString(input, swapped)).toBe(SOLVED_STRING);
    expect(colorHexForFace('U', swapped)).toBe('#f7d548');
    expect(colorCodeToFace('Y', swapped)).toBe('U');
  });

  it('六种颜色集中配置且 defaultFace 与标准配色一致', () => {
    expect(COLORS).toHaveLength(6);
    expect(new Set(COLORS.map((c) => c.key)).size).toBe(6);
    for (const c of COLORS) expect(STANDARD_SCHEME[c.defaultFace]).toBe(c.key);
  });

  it('非法配色（中心重复）也不会让 inputToFacelets 抛异常', () => {
    const dup = [...solvedInput()];
    dup[13] = 'W';
    expect(inputToFacelets(dup as never)).toHaveLength(54);
  });
});

describe('六面观察方向契约（防镜像）', () => {
  it('六个面提示齐全，展开图为 L F R B 横带 + U 上 D 下', () => {
    expect(Object.keys(FACE_VIEW_HINTS)).toHaveLength(6);
    expect(NET_LAYOUT.find((x) => x.face === 'U')).toEqual({ face: 'U', row: 0, col: 1 });
    expect(NET_LAYOUT.find((x) => x.face === 'D')).toEqual({ face: 'D', row: 2, col: 1 });
    expect(NET_LAYOUT.filter((x) => x.row === 1).map((x) => x.face)).toEqual(['L', 'F', 'R', 'B']);
  });

  it('B/R/L 的九宫格「右」方向各不相同，避免填反', () => {
    expect(FACE_VIEW_HINTS.B.right).toContain('L');
    expect(FACE_VIEW_HINTS.R.right).toContain('B');
    expect(FACE_VIEW_HINTS.L.right).toContain('F');
    expect(FACE_VIEW_HINTS.F.right).toContain('R');
    expect(FACE_VIEW_HINTS.U.up).toContain('B');
    expect(FACE_VIEW_HINTS.D.up).toContain('F');
  });

  it('录入的六面顺序与 URFDLB / 求解串一致', () => {
    expect(FACE_ORDER).toEqual(['U', 'R', 'F', 'D', 'L', 'B']);
    expect(faceletsToSolverString(SOLVED_FACELETS as Facelets)).toBe(
      'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB',
    );
  });
});

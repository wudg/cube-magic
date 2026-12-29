import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import {
  analyzeCubies,
  CORNER_FACELET,
  EDGE_FACELET,
  permutationParity,
  VALIDATION_CHECK_META,
  validateFacelets,
} from '@/core/cube/CubeValidator';
import { FACELET_SLOTS, faceletLabel } from '@/core/cube/CubeGeometry';
import { faceletsToSolverString } from '@/core/cube/CubeMapper';
import { applyAlgorithm } from '@/core/cube/CubeSimulator';
import { ALL_MOVES } from '@/core/cube/CubeNotation';
import { SOLVED_FACELETS } from '@/core/cube/CubeState';
import { STANDARD_SCHEME, colorHexForFace } from '@/constants/colors';
import type { Facelets, Move } from '@/types/cube';

const require = createRequire(import.meta.url);
interface CubeOracle {
  asString(): string;
  move(a: string): void;
  toJSON(): { cp: number[]; co: number[]; ep: number[]; eo: number[] };
}
interface CubeCtor {
  new (): CubeOracle;
  fromString(s: string): CubeOracle;
}
const Cube = require('cubejs') as CubeCtor;

const edit = (f: Facelets, changes: Record<number, string | null>): Facelets => {
  const next = [...f];
  Object.entries(changes).forEach(([k, v]) => (next[Number(k)] = v as never));
  return next;
};
const randomLegal = (steps: number): Facelets => {
  const moves: Move[] = [];
  for (let i = 0; i < steps; i++) moves.push(ALL_MOVES[Math.floor(Math.random() * 18)]);
  return applyAlgorithm(SOLVED_FACELETS, moves);
};

describe('CubeValidator：角/棱面片表与几何契约一致', () => {
  it('每组角块 3 个 facelet 与棱块 2 个 facelet 落在同一个小立方体上', () => {
    for (const group of CORNER_FACELET) {
      const positions = group.map((i) => FACELET_SLOTS[i].pos.join(','));
      expect(new Set(positions).size, `角块 ${group.map(faceletLabel).join('/')}`).toBe(1);
    }
    for (const group of EDGE_FACELET) {
      const positions = group.map((i) => FACELET_SLOTS[i].pos.join(','));
      expect(new Set(positions).size, `棱块 ${group.map(faceletLabel).join('/')}`).toBe(1);
    }
    expect(CORNER_FACELET).toHaveLength(8);
    expect(EDGE_FACELET).toHaveLength(12);
    expect(new Set(CORNER_FACELET.flat()).size + new Set(EDGE_FACELET.flat()).size).toBe(48);
  });
});

describe('CubeValidator：cubie 模型与 cube.js toJSON 交叉验证', () => {
  it('完成态模型为恒等排列且全 0 方向', () => {
    const a = analyzeCubies(SOLVED_FACELETS);
    expect(a.model.cp).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(a.model.ep).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(a.model.co.every((v) => v === 0)).toBe(true);
    expect(a.model.eo.every((v) => v === 0)).toBe(true);
  });

  it('120 组随机合法状态：cp/co/ep/eo 与 cube.js 完全一致', () => {
    for (let t = 0; t < 120; t++) {
      const f = randomLegal(25);
      const str = faceletsToSolverString(f);
      const oracle = Cube.fromString(str).toJSON();
      const ours = analyzeCubies(f).model;
      expect(ours.cp, `第 ${t} 组 cp`).toEqual(oracle.cp);
      expect(ours.co, `第 ${t} 组 co`).toEqual(oracle.co);
      expect(ours.ep, `第 ${t} 组 ep`).toEqual(oracle.ep);
      expect(ours.eo, `第 ${t} 组 eo`).toEqual(oracle.eo);
      // cube.js 对合法串的回读应与原串一致
      expect(Cube.fromString(str).asString()).toBe(str);
    }
  });

  it('120 组随机合法状态全部判定为合法，10 项检查全通过', () => {
    for (let t = 0; t < 120; t++) {
      const report = validateFacelets(randomLegal(20));
      expect(report.valid, `第 ${t} 组 ${JSON.stringify(report.issues)}`).toBe(true);
      expect(report.checks.every((c) => c.status === 'pass')).toBe(true);
    }
  });
});

describe('CubeValidator：10 项具体错误', () => {
  it('完成态：10 项检查清单齐全且全通过', () => {
    const r = validateFacelets(SOLVED_FACELETS);
    expect(r.checks).toHaveLength(10);
    expect(r.checks.map((c) => c.code)).toEqual(VALIDATION_CHECK_META.map((m) => m.code));
    expect(r.valid).toBe(true);
    expect(r.issues).toHaveLength(0);
    expect(r.cubie).toBeDefined();
  });

  it('EMPTY_FACELET 报出具体格子位置', () => {
    const r = validateFacelets(edit(SOLVED_FACELETS, { 2: null, 30: null }));
    expect(r.valid).toBe(false);
    expect(r.issues[0].code).toBe('EMPTY_FACELET');
    expect(r.issues[0].message).toContain('U3');
    expect(r.issues[0].message).toContain('D4');
  });

  it('COLOR_COUNT 报出「某色 10 次、某色 8 次」这类具体差异', () => {
    const f = edit(SOLVED_FACELETS, { 0: 'R' });
    const r = validateFacelets(f);
    expect(r.issues.some((i) => i.code === 'COLOR_COUNT')).toBe(true);
    const msg = r.issues.find((i) => i.code === 'COLOR_COUNT')!.message;
    expect(msg).toContain('红色');
    expect(msg).toContain('10 次');
    expect(msg).toContain('白色');
    expect(msg).toContain('8 次');
  });

  it('CENTER_DUPLICATE 报出哪两个面中心同色', () => {
    const r = validateFacelets(edit(SOLVED_FACELETS, { 13: 'U' }));
    expect(r.issues.some((i) => i.code === 'CENTER_DUPLICATE')).toBe(true);
    expect(r.issues.find((i) => i.code === 'CENTER_DUPLICATE')!.message).toContain('互异');
  });

  it('CORNER_SET 报出角块组合不存在及其位置', () => {
    // 交换 U1 与 D3（保持六色各 9 次）：ULB 得 [D,L,B]、DFR 得 [U,F,R]，均非标准角块
    const r = validateFacelets(edit(SOLVED_FACELETS, { 0: 'D', 29: 'U' }));
    expect(r.issues.some((i) => i.code === 'CORNER_SET')).toBe(true);
    expect(r.issues.find((i) => i.code === 'CORNER_SET')!.message).toContain('不存在');
    expect(r.issues.find((i) => i.code === 'CORNER_SET')!.message).toContain('U1');
  });

  it('EDGE_SET 报出棱块组合不存在', () => {
    // 交换 R2 与 U8（保持计数）：UR 棱得 [U,U]，是不存在的棱块组合
    const r = validateFacelets(edit(SOLVED_FACELETS, { 10: 'U', 7: 'R' }));
    expect(r.issues.some((i) => i.code === 'EDGE_SET')).toBe(true);
    expect(r.issues.find((i) => i.code === 'EDGE_SET')!.message).toContain('不存在');
  });

  it('严格三贴纸校验：颜色计数正确但角块贴纸被偷换也要报错', () => {
    // U1 换 D、D3 换 U 后，若只按 col1/col2 匹配会误判为合法恒等模型
    const f = edit(SOLVED_FACELETS, { 0: 'D', 29: 'U' });
    expect(validateFacelets(f).valid).toBe(false);
    expect(analyzeCubies(f).unknownCorners.length).toBeGreaterThan(0);
  });

  it('CORNER_TWIST：单独扭转一个角块（Σco=1）', () => {
    // URF 角 facelet [8,9,20] 由 [U,R,F] 变为 [F,U,R]
    const r = validateFacelets(edit(SOLVED_FACELETS, { 8: 'F', 9: 'U', 20: 'R' }));
    expect(r.issues.map((i) => i.code)).toEqual(['CORNER_TWIST', 'UNREACHABLE']);
    expect(r.issues[0].message).toContain('Σco = 1');
  });

  it('EDGE_FLIP：单独翻转一个棱块（Σeo=1）', () => {
    // UR 棱 [U6,R2] 由 [U,R] 变为 [R,U]
    const r = validateFacelets(edit(SOLVED_FACELETS, { 5: 'R', 10: 'U' }));
    expect(r.issues.map((i) => i.code)).toEqual(['EDGE_FLIP', 'UNREACHABLE']);
    expect(r.issues[0].message).toContain('Σeo = 1');
  });

  it('PARITY：交换两个棱块而方向不变', () => {
    // UR [U6,R2]=[U,R] 与 UF [U8,F2]=[U,F] 互换，eo 不变，ep 奇偶翻转
    const r = validateFacelets(edit(SOLVED_FACELETS, { 10: 'F', 19: 'R' }));
    expect(r.issues.map((i) => i.code)).toEqual(['PARITY', 'UNREACHABLE']);
    expect(r.issues.find((i) => i.code === 'PARITY')!.message).toContain('奇偶');
  });

  it('UNREACHABLE 汇总说明「不可能通过正常转动得到」', () => {
    const r = validateFacelets(edit(SOLVED_FACELETS, { 5: 'R', 10: 'U' }));
    const msg = r.issues.find((i) => i.code === 'UNREACHABLE')!.message;
    expect(msg).toContain('不可能通过正常转动得到');
    expect(r.checks.find((c) => c.code === 'UNREACHABLE')!.status).toBe('fail');
  });

  it('非法状态下 cubie 模型不予输出，避免被误用', () => {
    expect(validateFacelets(edit(SOLVED_FACELETS, { 0: 'D' })).cubie).toBeUndefined();
  });
});

describe('工具函数', () => {
  it('permutationParity 奇偶正确', () => {
    expect(permutationParity([0, 1, 2, 3])).toBe(0);
    expect(permutationParity([1, 0, 2, 3])).toBe(1);
    expect(permutationParity([0, 1, 3, 2])).toBe(1);
    expect(permutationParity([1, 0, 3, 2])).toBe(0);
  });

  it('配色方案影响显示颜色，但不影响 facelet 编码', () => {
    expect(colorHexForFace('U', STANDARD_SCHEME)).toBe('#f5f6f8');
    const swapped = { ...STANDARD_SCHEME, U: 'Y' as const, D: 'W' as const };
    expect(colorHexForFace('U', swapped)).toBe('#f7d548');
    expect(colorHexForFace('U')).toBe('#f5f6f8');
  });
});

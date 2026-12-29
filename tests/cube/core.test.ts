import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { ALL_MOVES, inverseAlgorithm, moveToSpec, parseAlgorithm, parseMove, quarterTurnsOf } from '@/core/cube/CubeNotation';
import { faceletsToRenderState, faceletsToSolverString, renderStateToFacelets, solverStringToFacelets } from '@/core/cube/CubeMapper';
import { applyAlgorithm, applyMove } from '@/core/cube/CubeSimulator';
import { isSolvedFacelets, SOLVED_FACELETS, SOLVED_STRING } from '@/core/cube/CubeState';
import { BASE_QUARTER, FACELET_SLOTS, rotateVec, SLOT_BY_KEY } from '@/core/cube/CubeGeometry';
import type { Facelets, Move } from '@/types/cube';

const require = createRequire(import.meta.url);
interface CubeOracle {
  asString(): string;
  move(a: string): void;
  isSolved(): boolean;
  toJSON(): { cp: number[]; co: number[]; ep: number[]; eo: number[] };
}
interface CubeCtor {
  new (): CubeOracle;
  fromString(s: string): CubeOracle;
  inverse(a: string): string;
}
const Cube = require('cubejs') as CubeCtor;

const asString = (f: Facelets) => faceletsToSolverString(f);

describe('几何契约', () => {
  it('54 项 facelet ↔ (pos, normal) 是双射', () => {
    expect(FACELET_SLOTS).toHaveLength(54);
    expect(SLOT_BY_KEY.size).toBe(54);
    expect(FACELET_SLOTS.every((s, i) => s.index === i)).toBe(true);
  });

  it('旋转矩阵符合右手定则（与 Three.js 一致）', () => {
    expect(rotateVec([1, 0, 0], 2, 1)).toEqual([0, 1, 0]);
    expect(rotateVec([0, 1, 0], 0, 1)).toEqual([0, 0, 1]);
    expect(rotateVec([1, 0, 0], 1, 1)).toEqual([0, 0, -1]);
    expect(rotateVec([1, 0, 0], 2, -1)).toEqual([0, -1, 0]);
  });

  it('完成态与 cube.js 一致', () => {
    expect(SOLVED_STRING).toBe(new Cube().asString());
    expect(isSolvedFacelets(SOLVED_FACELETS)).toBe(true);
  });

  it('BASE 旋转符号符合实测契约', () => {
    expect(BASE_QUARTER).toEqual({ U: -1, R: -1, F: -1, D: 1, L: 1, B: 1 });
    expect(quarterTurnsOf(parseMove("R'"))).toBe(1);
    expect(quarterTurnsOf(parseMove('R2'))).toBe(-2);
  });
});

describe('公式解析', () => {
  it('18 种基础转动可解析并往返', () => {
    expect(ALL_MOVES).toHaveLength(18);
    for (const m of ALL_MOVES) expect(parseMove(m.notation)).toEqual(m);
  });

  it('MoveSpec 的轴、层、角度一致', () => {
    for (const m of ALL_MOVES) {
      const spec = moveToSpec(m, 400);
      expect(spec.axis).toBeTypeOf('number');
      expect(Math.abs(spec.angleRad)).toBeGreaterThan(0);
      expect(spec.durationMs).toBe(m.suffix === '2' ? 560 : 400);
    }
  });

  it('求逆与 cube.js Cube.inverse 一致', () => {
    for (const m of ALL_MOVES) {
      expect(inverseAlgorithm([m])[0].notation).toBe(Cube.inverse(m.notation));
    }
  });
});

describe('状态转换与 cube.js 逐字符比对', () => {
  it('18 种转动全部匹配', () => {
    for (const m of ALL_MOVES) {
      const oracle = new Cube();
      oracle.move(m.notation);
      expect(asString(applyMove(SOLVED_FACELETS, m)), `转动 ${m.notation}`).toBe(oracle.asString());
    }
  });

  it('群性质：4×90 / 2×180 / 逆操作恢复原状态', () => {
    for (const m of ALL_MOVES) {
      const plain = parseMove(m.face);
      const p2 = parseMove(`${m.face}2`);
      expect(asString(applyAlgorithm(SOLVED_FACELETS, Array(4).fill(plain)))).toBe(SOLVED_STRING);
      expect(asString(applyAlgorithm(SOLVED_FACELETS, [p2, p2]))).toBe(SOLVED_STRING);
      expect(asString(applyAlgorithm(SOLVED_FACELETS, [m, ...inverseAlgorithm([m])]))).toBe(SOLVED_STRING);
    }
  });

  it('200 条 ×30 步随机序列与 cube.js 完全一致', () => {
    let checked = 0;
    for (let t = 0; t < 200; t++) {
      const moves: Move[] = [];
      for (let i = 0; i < 30; i++) moves.push(ALL_MOVES[Math.floor(Math.random() * 18)]);
      const alg = moves.map((m) => m.notation).join(' ');
      let sim = SOLVED_FACELETS;
      for (const m of moves) sim = applyMove(sim, m);
      const oracle = new Cube();
      oracle.move(alg);
      expect(asString(sim)).toBe(oracle.asString());
      checked++;
    }
    expect(checked).toBe(200);
  });

  it('CubeMapper 的 RenderState 往返无损', () => {
    let sim = SOLVED_FACELETS;
    for (let i = 0; i < 40; i++) sim = applyMove(sim, ALL_MOVES[Math.floor(Math.random() * 18)]);
    const rs = faceletsToRenderState(sim);
    expect(rs.cubies).toHaveLength(26);
    expect(renderStateToFacelets(rs)).toEqual([...sim]);
    expect(solverStringToFacelets(asString(sim))).toEqual([...sim]);
  });

  it('从 cube.js 字符串还原的 facelet 状态与求解器一致', () => {
    const oracle = new Cube();
    oracle.move(parseAlgorithm('R U R\' U2 F2 L D\'').map((m) => m.notation).join(' '));
    const ours = solverStringToFacelets(oracle.asString());
    expect(asString(ours)).toBe(oracle.asString());
    expect(faceletsToRenderState(ours).cubies).toHaveLength(26);
  });
});

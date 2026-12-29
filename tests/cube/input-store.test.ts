import { beforeEach, describe, expect, it } from 'vitest';
import { initialInput, useCubeStore } from '@/stores/cubeStore';
import { countInputFilled, inputToFacelets, faceIndices } from '@/core/input/InputMapper';
import { faceletsToRenderState, renderStateToFacelets } from '@/core/cube/CubeMapper';
import { faceletsToSolverString } from '@/core/cube/CubeMapper';
import { SOLVED_STRING } from '@/core/cube/CubeState';
import { CENTER_INDICES } from '@/core/cube/CubeGeometry';

const snap = () => useCubeStore.getState();

beforeEach(() => {
  snap().setCentersLocked(true);
  snap().setSelectedColor('W');
  snap().setActiveFace('F');
  snap().resetInput();
  snap().syncInputToCube();
});

/** 每次编辑后都必须满足：facelets === inputToFacelets(录入态, 配色) === 3D 反推 */
function expectSingleSource() {
  const s = snap();
  expect(s.facelets).toEqual(inputToFacelets(s.inputFacelets, s.colorScheme));
  expect(renderStateToFacelets(faceletsToRenderState(s.facelets))).toEqual([...s.facelets]);
}

describe('录入 store：唯一事实源与 3D 实时同步', () => {
  it('初始录入态：六个中心已按标准配色锁定，其余 48 格待录入', () => {
    expect(countInputFilled(snap().inputFacelets)).toBe(6);
    expect(snap().colorScheme).toEqual({ U: 'W', R: 'R', F: 'G', D: 'Y', L: 'O', B: 'B' });
    expect(CENTER_INDICES.every((i) => snap().inputFacelets[i] !== null)).toBe(true);
    expectSingleSource();
  });

  it('setInputColor 立即派生回 facelets（3D 贴纸同步）', () => {
    snap().setInputColor(18, 'R'); // F1
    expect(snap().inputFacelets[18]).toBe('R');
    expect(snap().facelets[18]).toBe('R');
    expectSingleSource();
    snap().setInputColor(18, null); // 擦除
    expect(snap().facelets[18]).toBeNull();
    expectSingleSource();
  });

  it('中心块锁定时无法修改，解锁后可改配色', () => {
    snap().setInputColor(4, 'Y');
    expect(snap().inputFacelets[4]).toBe('W');
    snap().setCentersLocked(false);
    snap().setInputColor(4, 'Y');
    snap().setInputColor(31, 'W');
    expect(snap().colorScheme.U).toBe('Y');
    expect(snap().colorScheme.D).toBe('W');
    expectSingleSource();
  });

  it('非标准配色下填入完成态：求解串仍是标准完成串', () => {
    snap().setCentersLocked(false);
    snap().setInputColor(4, 'Y');
    snap().setInputColor(31, 'W');
    snap().fillSolved();
    expect(faceletsToSolverString(snap().facelets)).toBe(SOLVED_STRING);
    expect(snap().runValidation().valid).toBe(true);
    expectSingleSource();
  });

  it('自动填充测试魔方：20 次随机合法状态全部通过 10 项校验', () => {
    for (let t = 0; t < 20; t++) {
      snap().fillRandomLegalCube(20);
      expect(countInputFilled(snap().inputFacelets), `第 ${t} 次`).toBe(54);
      expect(snap().runValidation().valid, `第 ${t} 次 ${JSON.stringify(snap().validation?.issues)}`).toBe(true);
      expectSingleSource();
    }
  });

  it('填入完成态后校验合法，可放行还原', () => {
    snap().fillSolved();
    const report = snap().runValidation();
    expect(report.valid).toBe(true);
    expect(report.checks.every((c) => c.status === 'pass')).toBe(true);
    expect(faceletsToSolverString(snap().facelets)).toBe(SOLVED_STRING);
  });

  it('清空当前面保留中心块，重置全部回到 6/54', () => {
    snap().fillSolved();
    snap().clearCurrentFace();
    const fIndices = faceIndices('F');
    expect(fIndices.filter((i) => snap().inputFacelets[i] !== null)).toEqual([CENTER_INDICES[2]]);
    expect(countInputFilled(snap().inputFacelets)).toBe(46);
    expectSingleSource();
    snap().resetInput();
    expect(snap().inputFacelets).toEqual(initialInput());
    expect(countInputFilled(snap().inputFacelets)).toBe(6);
    expectSingleSource();
  });

  it('编辑后旧的校验结果被清除，避免展示过期结论', () => {
    snap().fillSolved();
    expect(snap().runValidation().valid).toBe(true);
    expect(snap().validation).not.toBeNull();
    snap().setInputColor(18, 'W');
    expect(snap().validation).toBeNull();
  });

  it('一致性断言：3D 反推的 facelets 与 store 一致时不报错', () => {
    snap().fillRandomLegalCube(12);
    snap().checkConsistency(renderStateToFacelets(faceletsToRenderState(snap().facelets)));
    expect(snap().consistencyError).toBeNull();
  });
});

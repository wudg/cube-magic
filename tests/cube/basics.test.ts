import { describe, expect, it } from 'vitest';
import { FACE_ORDER } from '@/types/cube';
import { COLOR_BY_KEY, STANDARD_SCHEME } from '@/constants/colors';
import { ALL_MOVES, FACE_LABELS, moveToSpec, quarterTurnsOf } from '@/core/cube/CubeNotation';
import { FACE_VIEW_HINTS, NET_LAYOUT } from '@/core/input/InputMapper';
import { FLOW_STEPS } from '@/constants/config';
import { BASICS_FACTS, FACE_ROWS, LESSONS } from '@/constants/basics';

describe('基础教学内容与真实常量一致', () => {
  it('章节完整、编号连续、每章有要点', () => {
    expect(LESSONS).toHaveLength(5);
    expect(LESSONS.map((l) => l.order)).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    LESSONS.forEach((l) => {
      expect(l.title.length).toBeGreaterThan(0);
      expect(l.summary.length).toBeGreaterThan(10);
      expect(l.points.length).toBeGreaterThanOrEqual(4);
    });
  });

  it('六面事实表按 URFDLB 排列，字段全部来自真实常量', () => {
    expect(FACE_ROWS.map((r) => r.face)).toEqual([...FACE_ORDER]);
    FACE_ROWS.forEach((row) => {
      const hint = FACE_VIEW_HINTS[row.face];
      expect(row.label).toBe(FACE_LABELS[row.face]);
      expect(row.color).toBe(STANDARD_SCHEME[row.face]);
      expect(row.colorLabel).toBe(COLOR_BY_KEY[row.color].label);
      expect(row.hex).toBe(COLOR_BY_KEY[row.color].hex);
      expect(row.observe).toBe(hint.observe);
      expect(row.up).toBe(hint.up);
      expect(row.right).toBe(hint.right);
      expect(row.caution).toBe(hint.caution);
    });
  });

  it('展开图覆盖六个面且行列表与配置一致', () => {
    expect(NET_LAYOUT).toHaveLength(6);
    expect(new Set(NET_LAYOUT.map((n) => n.face))).toEqual(new Set(FACE_ORDER));
    expect(NET_LAYOUT.find((n) => n.face === 'F')).toEqual({ face: 'F', row: 1, col: 1 });
    expect(NET_LAYOUT.find((n) => n.face === 'B')).toEqual({ face: 'B', row: 1, col: 3 });
  });

  it('结构计数与 54 张贴纸自洽', () => {
    expect(BASICS_FACTS.faceOrder).toBe(FACE_ORDER.join(''));
    expect(BASICS_FACTS.moveCount).toBe(ALL_MOVES.length);
    expect(BASICS_FACTS.flowSteps).toBe(FLOW_STEPS.length);
    expect(BASICS_FACTS.stickers).toBe(54);
    expect(BASICS_FACTS.centers + BASICS_FACTS.corners + BASICS_FACTS.edges).toBe(
      BASICS_FACTS.visibleCubies,
    );
    expect(
      BASICS_FACTS.centers +
        BASICS_FACTS.corners * 3 +
        BASICS_FACTS.edges * 2,
    ).toBe(BASICS_FACTS.stickers);
    expect(BASICS_FACTS.cubiePositions).toBe(BASICS_FACTS.visibleCubies + 1);
  });

  it('教学演示使用的 18 种记法动画指令方向正确', () => {
    expect(ALL_MOVES).toHaveLength(18);
    ALL_MOVES.forEach((move) => {
      const spec = moveToSpec(move);
      expect(spec.quarterTurns).toBe(quarterTurnsOf(move));
      expect(spec.angleRad).toBeCloseTo((spec.quarterTurns * Math.PI) / 2);
      expect(Math.abs(spec.layer)).toBe(1);
      expect([0, 1, 2]).toContain(spec.axis);
    });
  });
});

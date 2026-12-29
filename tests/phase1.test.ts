import { describe, expect, it } from 'vitest';
import { COLORS, COLOR_BY_KEY } from '@/constants/colors';
import { FEATURES, FLOW_STEPS, NAV_ITEMS, ROUTES, SITE } from '@/constants/config';
import { FACE_ORDER } from '@/types/cube';
import type { Face } from '@/types/cube';

describe('Phase 1 基础契约', () => {
  it('内部面序固定为 URFDLB', () => {
    expect(FACE_ORDER.join('')).toBe('URFDLB');
    expect(FACE_ORDER).toHaveLength(6);
  });

  it('六种标准颜色唯一且覆盖六个中心面', () => {
    expect(COLORS).toHaveLength(6);
    expect(new Set(COLORS.map((c) => c.key)).size).toBe(6);
    expect(new Set(COLORS.map((c) => c.hex)).size).toBe(6);
    const faces = COLORS.map((c) => c.defaultFace);
    expect(new Set(faces).size).toBe(6);
    expect(new Set(faces)).toEqual(new Set<Face>([...FACE_ORDER]));
    expect(Object.keys(COLOR_BY_KEY)).toHaveLength(6);
  });

  it('导航项全部指向已定义路由', () => {
    const paths = Object.values(ROUTES);
    for (const item of NAV_ITEMS) {
      expect(paths).toContain(item.path);
    }
    expect(NAV_ITEMS[0].path).toBe(ROUTES.home);
  });

  it('首页内容数据完整', () => {
    expect(SITE.name).toBe('魔方魔法学院');
    expect(FEATURES).toHaveLength(4);
    expect(new Set(FEATURES.map((f) => f.icon))).toEqual(
      new Set(['grid', 'cpu', 'play', 'timer']),
    );
    expect(FLOW_STEPS.map((s) => s.order)).toEqual([1, 2, 3, 4]);
  });
});

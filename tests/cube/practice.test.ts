import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Move } from '@/types/cube';
import { ALL_MOVES, inverseAlgorithm, parseAlgorithm } from '@/core/cube/CubeNotation';
import { applyAlgorithm } from '@/core/cube/CubeSimulator';
import { isSolvedFacelets, SOLVED_FACELETS } from '@/core/cube/CubeState';
import {
  appendRecord,
  clearRecords,
  formatDuration,
  generateScramble,
  loadRecords,
  makeRecord,
  MAX_RECORDS,
  outcomeOf,
  parseScramble,
  PRACTICE_STORAGE_KEY,
  saveRecords,
  scrambleToString,
  summarize,
} from '@/core/practice/PracticeEngine';
import type { PracticeRecord } from '@/core/practice/PracticeEngine';

/** 可注入的 localStorage 替身 */
function stubStorage() {
  const map = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  });
  return map;
}

/** 确定性伪随机序列：每次调用返回不同值，避免常数随机源产生周期性抵消 */
function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x1_0000_0000;
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('随机合法打乱', () => {
  it('默认生成 20 步，全部属于 18 种基础转动，相邻不同面', () => {
    const moves = generateScramble();
    expect(moves).toHaveLength(20);
    moves.forEach((m, i) => {
      expect(ALL_MOVES.some((a) => a.notation === m.notation)).toBe(true);
      if (i > 0) expect(m.face).not.toBe(moves[i - 1].face);
    });
  });

  it('确定性随机源下结果可复现且仍满足相邻不同面', () => {
    const a = generateScramble(30, () => 0);
    const b = generateScramble(30, () => 0);
    expect(a.map((m) => m.notation)).toEqual(b.map((m) => m.notation));
    expect(a).toHaveLength(30);
    a.forEach((m, i) => {
      if (i > 0) expect(m.face).not.toBe(a[i - 1].face);
    });
  });

  it('步数边界收敛到 1..50', () => {
    expect(generateScramble(0)).toHaveLength(1);
    expect(generateScramble(100)).toHaveLength(50);
  });

  it('公式串与 parseScramble 往返一致，空串返回空数组', () => {
    for (let seed = 0; seed < 12; seed++) {
      const moves = generateScramble(18, seededRandom(seed + 1));
      const str = scrambleToString(moves);
      expect(parseScramble(str).map((m: Move) => m.notation)).toEqual(moves.map((m) => m.notation));
    }
    expect(parseScramble('')).toEqual([]);
    expect(() => parseScramble('X')).toThrow();
  });

  it('打乱作用到完成态后，逆公式可还原为六面同色', () => {
    for (let seed = 0; seed < 12; seed++) {
      const moves = generateScramble(24, seededRandom(seed + 101));
      const scrambled = applyAlgorithm(SOLVED_FACELETS, moves);
      expect(isSolvedFacelets(scrambled)).toBe(false);
      expect(isSolvedFacelets(applyAlgorithm(scrambled, inverseAlgorithm(moves)))).toBe(true);
    }
    expect(parseAlgorithm('R U R\' U\'')).toHaveLength(4);
  });
});

describe('计时格式化与成绩统计', () => {
  it('formatDuration 输出 ss.cc / m:ss.cc', () => {
    expect(formatDuration(0)).toBe('00.00');
    expect(formatDuration(850)).toBe('00.85');
    expect(formatDuration(1234)).toBe('01.23');
    expect(formatDuration(65_310)).toBe('1:05.31');
    expect(formatDuration(-5)).toBe('00.00');
  });

  it('summarize 只把成功记录计入最佳与平均', () => {
    const records: PracticeRecord[] = [
      makeRecord('R U', 8000, 30, 'solved', 1),
      makeRecord('F2', 12000, 40, 'aborted', 2),
      makeRecord('L D', 5000, 20, 'solved', 3),
      makeRecord('B', 9000, 25, 'solved', 4),
    ];
    const s = summarize(records);
    expect(s.total).toBe(4);
    expect(s.solved).toBe(3);
    expect(s.bestMs).toBe(5000);
    expect(s.bestMoves).toBe(20);
    expect(s.averageMs).toBe(Math.round((8000 + 5000 + 9000) / 3));
    expect(summarize([])).toEqual({
      total: 0,
      solved: 0,
      bestMs: null,
      bestMoves: null,
      averageMs: null,
    });
  });

  it('appendRecord 最新在前并限制 100 条', () => {
    const records = Array.from({ length: MAX_RECORDS + 5 }, (_, i) =>
      makeRecord('R', 1000 + i, i, 'solved', 1000 + i),
    );
    let acc: PracticeRecord[] = [];
    for (const r of records) acc = appendRecord(acc, r);
    expect(acc).toHaveLength(MAX_RECORDS);
    expect(acc[0].id).toBe(records[records.length - 1].id);
  });

  it('outcomeOf 与 makeRecord 结构', () => {
    expect(outcomeOf(true)).toBe('solved');
    expect(outcomeOf(false)).toBe('aborted');
    const r = makeRecord('R U', 1234.6, 7.4, 'solved', 1_700_000_000_000);
    expect(r.date).toBe(new Date(1_700_000_000_000).toISOString());
    expect(r.durationMs).toBe(1235);
    expect(r.moves).toBe(7);
    expect(r.scramble).toBe('R U');
  });
});

describe('localStorage 持久化', () => {
  it('保存后可读回，clearRecords 后为空', () => {
    const map = stubStorage();
    const records = [makeRecord('R U', 3000, 12, 'solved', 1000)];
    saveRecords(records);
    expect(map.has(PRACTICE_STORAGE_KEY)).toBe(true);
    expect(loadRecords()).toEqual(records);
    clearRecords();
    expect(loadRecords()).toEqual([]);
  });

  it('损坏 / 版本不符 / 字段非法的数据被拒绝', () => {
    const map = stubStorage();
    map.set(PRACTICE_STORAGE_KEY, '{ not json');
    expect(loadRecords()).toEqual([]);
    map.set(PRACTICE_STORAGE_KEY, JSON.stringify({ version: 2, records: [] }));
    expect(loadRecords()).toEqual([]);
    map.set(
      PRACTICE_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        records: [
          makeRecord('R', 100, 1, 'solved', 1),
          { id: 'x', date: 'd', scramble: 'R', durationMs: -1, moves: 1, result: 'solved' },
          { id: 'y', date: 'd', scramble: 'R', durationMs: 100, moves: 1, result: 'unknown' },
          null,
        ],
      }),
    );
    const loaded = loadRecords();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].durationMs).toBe(100);
  });

  it('无 localStorage 环境安全降级', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(loadRecords()).toEqual([]);
    expect(() => saveRecords([makeRecord('R', 1, 1, 'solved', 1)])).not.toThrow();
    expect(() => clearRecords()).not.toThrow();
  });
});

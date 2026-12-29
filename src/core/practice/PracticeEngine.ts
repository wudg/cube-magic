/**
 * 练习中心的纯函数层（Phase 6）：随机合法打乱、计时格式化、成绩统计与本地持久化。
 *
 * 不持有魔方状态：打乱公式只是 18 种基础转动的序列，作用到唯一事实源时由
 * CubeSimulator.applyAlgorithm 完成；练习记录只存业务数据（公式、用时、步数、结果）。
 */
import type { Face, Move } from '@/types/cube';
import { ALL_MOVES } from '@/core/cube/CubeNotation';
import { parseAlgorithm } from '@/core/cube/CubeNotation';

export interface PracticeRecord {
  id: string;
  /** ISO 时间字符串 */
  date: string;
  /** 随机打乱公式（18 种记法，空格分隔） */
  scramble: string;
  durationMs: number;
  /** 用户为还原手动执行的转动步数 */
  moves: number;
  result: 'solved' | 'aborted';
}

export const PRACTICE_STORAGE_KEY = 'cma.practice.v1';
export const MAX_RECORDS = 100;
export const DEFAULT_SCRAMBLE_STEPS = 20;

interface PersistedPractice {
  version: 1;
  records: PracticeRecord[];
  savedAt: number;
}

/** 生成随机合法打乱：相邻两步不同面，避免可约简的连续同面转动 */
export function generateScramble(steps = DEFAULT_SCRAMBLE_STEPS, random: () => number = Math.random): Move[] {
  const n = Math.max(1, Math.min(50, Math.floor(steps)));
  const out: Move[] = [];
  let prevFace: Face | null = null;
  for (let i = 0; i < n; i++) {
    const pool: readonly Move[] =
      prevFace === null ? ALL_MOVES : ALL_MOVES.filter((m) => m.face !== prevFace);
    const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(random() * pool.length)));
    const move: Move = pool[idx];
    out.push(move);
    prevFace = move.face;
  }
  return out;
}

export function scrambleToString(moves: readonly Move[]): string {
  return moves.map((m) => m.notation).join(' ');
}

/** 读取公式串（复用统一的记法解析器，非法记法直接抛错） */
export function parseScramble(scramble: string): Move[] {
  return scramble.trim() ? parseAlgorithm(scramble) : [];
}

/** 计时显示：小于 1 分钟为 ss.cc，超过为 m:ss.cc */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms));
  const centis = Math.floor(total / 10);
  const seconds = Math.floor(centis / 100);
  const cs = centis % 100;
  if (seconds < 60) return `${String(seconds).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export interface PracticeStats {
  total: number;
  solved: number;
  /** 最快还原用时（仅成功记录），无记录为 null */
  bestMs: number | null;
  /** 最少还原步数（仅成功记录） */
  bestMoves: number | null;
  /** 成功记录平均用时 */
  averageMs: number | null;
}

export function summarize(records: readonly PracticeRecord[]): PracticeStats {
  const done = records.filter((r) => r.result === 'solved' && r.durationMs >= 0);
  return {
    total: records.length,
    solved: done.length,
    bestMs: done.length ? Math.min(...done.map((r) => r.durationMs)) : null,
    bestMoves: done.length ? Math.min(...done.map((r) => r.moves)) : null,
    averageMs: done.length
      ? Math.round(done.reduce((sum, r) => sum + r.durationMs, 0) / done.length)
      : null,
  };
}

/** 最新记录在前，并限制条数防止 localStorage 无限增长 */
export function appendRecord(
  records: readonly PracticeRecord[],
  record: PracticeRecord,
): PracticeRecord[] {
  return [record, ...records].slice(0, MAX_RECORDS);
}

export function outcomeOf(solved: boolean): PracticeRecord['result'] {
  return solved ? 'solved' : 'aborted';
}

const isRecord = (v: unknown): v is PracticeRecord => {
  if (!v || typeof v !== 'object') return false;
  const r = v as Partial<PracticeRecord>;
  return (
    typeof r.id === 'string' &&
    typeof r.date === 'string' &&
    typeof r.scramble === 'string' &&
    typeof r.durationMs === 'number' &&
    Number.isFinite(r.durationMs) &&
    r.durationMs >= 0 &&
    typeof r.moves === 'number' &&
    Number.isFinite(r.moves) &&
    r.moves >= 0 &&
    (r.result === 'solved' || r.result === 'aborted')
  );
};

/** 结构校验后读取；损坏 / 隐私模式 / 非浏览器环境一律返回空数组 */
export function loadRecords(): PracticeRecord[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(PRACTICE_STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw) as Partial<PersistedPractice>;
    if (data.version !== 1 || !Array.isArray(data.records)) return [];
    return data.records.filter(isRecord).slice(0, MAX_RECORDS);
  } catch {
    return [];
  }
}

export function saveRecords(records: readonly PracticeRecord[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const payload: PersistedPractice = {
      version: 1,
      records: records.slice(0, MAX_RECORDS),
      savedAt: Date.now(),
    };
    localStorage.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // 隐私模式 / 配额不足时静默降级，不影响本次练习
  }
}

export function clearRecords(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(PRACTICE_STORAGE_KEY);
  } catch {
    // 同上
  }
}

/** 生成一条记录（id / date 可注入以便测试） */
export function makeRecord(
  scramble: string,
  durationMs: number,
  moves: number,
  result: PracticeRecord['result'],
  now = Date.now(),
): PracticeRecord {
  return {
    id: `p_${now}_${Math.random().toString(36).slice(2, 8)}`,
    date: new Date(now).toISOString(),
    scramble,
    durationMs: Math.max(0, Math.round(durationMs)),
    moves: Math.max(0, Math.round(moves)),
    result,
  };
}

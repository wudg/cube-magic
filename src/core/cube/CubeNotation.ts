/** 魔方公式解析：18 种基础转动 ↔ 统一动画指令 MoveSpec */
import type { Face, Move, MoveSpec, MoveSuffix } from '@/types/cube';
import { FACE_ORDER } from '@/types/cube';
import { BASE_QUARTER, FACE_AXIS, FACE_LAYER } from './CubeGeometry';

export const SUFFIXES: readonly MoveSuffix[] = ['', "'", '2'];

export const ALL_MOVES: readonly Move[] = FACE_ORDER.flatMap((face) =>
  SUFFIXES.map((suffix) => ({ face, suffix, notation: `${face}${suffix}` })),
);

export const FACE_LABELS: Record<Face, string> = {
  U: '上面',
  D: '下面',
  F: '前面',
  B: '后面',
  L: '左面',
  R: '右面',
};

const SUFFIX_FACTOR: Record<MoveSuffix, 1 | -1 | 2> = { '': 1, "'": -1, '2': 2 };

export function parseMove(token: string): Move {
  const t = token.trim();
  const face = t[0] as Face;
  const rest = t.slice(1);
  if (!FACE_ORDER.includes(face) || (rest !== '' && rest !== "'" && rest !== '2')) {
    throw new Error(`非法转动记法：${token}`);
  }
  return { face, suffix: rest as MoveSuffix, notation: `${face}${rest}` };
}

export function parseAlgorithm(algorithm: string): Move[] {
  return algorithm
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(parseMove);
}

export function moveToString(move: Move): string {
  return `${move.face}${move.suffix}`;
}

/** 绕正轴 +90° 的四分之一圈数 */
export function quarterTurnsOf(move: Move): -2 | -1 | 1 | 2 {
  return (BASE_QUARTER[move.face] * SUFFIX_FACTOR[move.suffix]) as -2 | -1 | 1 | 2;
}

export function moveToSpec(move: Move, durationMs = 400): MoveSpec {
  const quarterTurns = quarterTurnsOf(move);
  return {
    move,
    axis: FACE_AXIS[move.face],
    layer: FACE_LAYER[move.face],
    quarterTurns,
    angleRad: (quarterTurns * Math.PI) / 2,
    durationMs: durationMs * (move.suffix === '2' ? 1.4 : 1),
    targetCubieIds: [],
  };
}

export function inverseMove(move: Move): Move {
  const suffix: MoveSuffix = move.suffix === '' ? "'" : move.suffix === "'" ? '' : '2';
  return { face: move.face, suffix, notation: `${move.face}${suffix}` };
}

export function inverseAlgorithm(moves: Move[]): Move[] {
  return [...moves].reverse().map(inverseMove);
}

export function describeMove(move: Move): string {
  const dir = move.suffix === '2' ? '旋转 180°' : move.suffix === "'" ? '逆时针旋转 90°' : '顺时针旋转 90°';
  return `将${FACE_LABELS[move.face]}${dir}`;
}

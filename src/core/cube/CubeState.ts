/** 魔方状态常量与不可变更新（唯一事实源 Facelets 的基础操作） */
import type { Face, FaceletColor, Facelets } from '@/types/cube';
import { FACE_ORDER } from '@/types/cube';

export const SOLVED_FACELETS: Facelets = FACE_ORDER.flatMap((f) =>
  Array.from({ length: 9 }, () => f as Face),
);

export const SOLVED_STRING = FACE_ORDER.map((f) => f.repeat(9)).join('');

export function emptyFacelets(): Facelets {
  return Array.from({ length: 54 }, () => null);
}

export function isSolvedFacelets(f: Facelets): boolean {
  return f.length === 54 && f.every((c, i) => c === SOLVED_FACELETS[i]);
}

export function countFilled(f: Facelets): number {
  return f.filter((c) => c !== null).length;
}

export function setFacelet(f: Facelets, index: number, color: FaceletColor): Facelets {
  const next = f.slice();
  next[index] = color;
  return next;
}

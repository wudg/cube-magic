/** 录入状态的 localStorage 持久化：刷新后可恢复录入进度（第十阶段验收项 12） */
import type { ColorScheme, Face, InputColor, InputFacelets } from '@/types/cube';
import { FACE_ORDER } from '@/types/cube';
import { COLOR_BY_KEY, STANDARD_SCHEME } from '@/constants/colors';

export const INPUT_STORAGE_KEY = 'cma.input.v1';

export interface PersistedInput {
  version: 1;
  input: InputFacelets;
  scheme: ColorScheme;
  activeFace: Face;
  centersLocked: boolean;
  savedAt: number;
}

const isColorCode = (v: unknown): v is InputColor =>
  v === null || (typeof v === 'string' && Object.prototype.hasOwnProperty.call(COLOR_BY_KEY, v));

export function loadPersistedInput(): PersistedInput | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(INPUT_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<PersistedInput>;
    if (data.version !== 1 || !Array.isArray(data.input) || data.input.length !== 54) return null;
    if (!data.input.every(isColorCode)) return null;
    const scheme = data.scheme;
    if (!scheme || !FACE_ORDER.every((face) => isColorCode(scheme[face]) && scheme[face] !== null)) {
      return null;
    }
    const activeFace = FACE_ORDER.includes(data.activeFace as Face)
      ? (data.activeFace as Face)
      : 'F';
    return {
      version: 1,
      input: data.input as InputFacelets,
      scheme: scheme as ColorScheme,
      activeFace,
      centersLocked: data.centersLocked !== false,
      savedAt: typeof data.savedAt === 'number' ? data.savedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function persistInput(data: Omit<PersistedInput, 'version' | 'savedAt'>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const payload: PersistedInput = { version: 1, ...data, savedAt: Date.now() };
    localStorage.setItem(INPUT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // 隐私模式 / 配额不足时静默降级，不影响录入功能
  }
}

export function clearPersistedInput(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(INPUT_STORAGE_KEY);
  } catch {
    // 同上
  }
}

export const DEFAULT_PERSISTED: PersistedInput = {
  version: 1,
  input: Array.from({ length: 54 }, () => null),
  scheme: STANDARD_SCHEME,
  activeFace: 'F',
  centersLocked: true,
  savedAt: 0,
};

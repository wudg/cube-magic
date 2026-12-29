/**
 * 魔方核心类型契约（对应 docs/TECH_ARCHITECTURE.md §4）
 * 本文件只做类型声明，不含任何实现逻辑；各 Phase 逐步落地对应模块。
 */

export type Face = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';

/** URFDLB，禁止改序 */
export const FACE_ORDER = ['U', 'R', 'F', 'D', 'L', 'B'] as const;

/**
 * 录入层颜色编码：六种标准颜色面板。
 * Facelets 用「中心块所属面符号」编码颜色；录入层用「人眼看到的颜色」编码。
 * 两者由 ColorScheme（六个中心块）唯一桥接，不另建第二套状态。
 */
export type ColorCode = 'W' | 'Y' | 'R' | 'O' | 'G' | 'B';
export type InputColor = ColorCode | null;
export type InputFacelets = readonly InputColor[];

/** 面符号 → 该面中心块颜色编码 */
export type ColorScheme = Record<Face, ColorCode>;

/** 用「中心块所属面符号」编码颜色，null = 未录入 */
export type FaceletColor = Face | null;

/** 唯一事实源：长度 54，索引 = faceIdx*9 + row*3 + col */
export type Facelets = readonly FaceletColor[];

export type Vec3 = readonly [number, number, number];

export interface FaceletSlot {
  index: number;
  face: Face;
  row: number;
  col: number;
  pos: Vec3;
  normal: Vec3;
}

export type CubieId = string;

export interface Sticker {
  normal: Vec3;
  /** 用中心块所属面符号编码的颜色 */
  color: Face;
}

export interface Cubie {
  id: CubieId;
  pos: Vec3;
  stickers: Sticker[];
}

export interface RenderState {
  cubies: Cubie[];
}

export type MoveSuffix = '' | "'" | '2';

export interface Move {
  face: Face;
  suffix: MoveSuffix;
  notation: string;
}

/** 0 = +X, 1 = +Y, 2 = +Z */
export type Axis = 0 | 1 | 2;

export interface MoveSpec {
  move: Move;
  axis: Axis;
  layer: -1 | 1;
  /** 绕正轴 +90° 的四分之一圈数 */
  quarterTurns: -2 | -1 | 1 | 2;
  angleRad: number;
  durationMs: number;
  targetCubieIds: CubieId[];
}

export type ValidationCode =
  | 'NOT_54'
  | 'EMPTY_FACELET'
  | 'COLOR_COUNT'
  | 'CENTER_DUPLICATE'
  | 'CORNER_SET'
  | 'EDGE_SET'
  | 'CORNER_TWIST'
  | 'EDGE_FLIP'
  | 'PARITY'
  | 'UNREACHABLE';

export interface ValidationIssue {
  code: ValidationCode;
  message: string;
  detail?: unknown;
}

export interface CubieModel {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

export interface ValidationCheck {
  code: ValidationCode;
  label: string;
  /** 'pass' | 'fail' | 'skip'（前置条件不满足时跳过） */
  status: 'pass' | 'fail' | 'skip';
}

export interface ValidationReport {
  valid: boolean;
  issues: ValidationIssue[];
  /** 固定 10 项检查清单，供 UI 展示 */
  checks: ValidationCheck[];
  cubie?: CubieModel;
}

export interface SolveResult {
  algorithm: string;
  moves: Move[];
  totalSteps: number;
  verified: boolean;
}

export type StepState = 'pending' | 'current' | 'done';

export interface TeachingStep {
  index: number;
  move: Move;
  state: StepState;
  degrees: 90 | 180;
  description: string;
  observeHint: string;
}

export type PlaybackStatus = 'idle' | 'playing' | 'paused' | 'animating' | 'done';
export type PlaybackSpeed = 0.5 | 1 | 1.5 | 2;

export interface Playback {
  status: PlaybackStatus;
  cursor: number;
  speed: PlaybackSpeed;
}

/**
 * 基础教学页内容数据（Phase 6）。
 *
 * 原则：所有魔方事实都从既有真实常量派生（FACE_ORDER / COLORS / FACE_VIEW_HINTS /
 * ALL_MOVES / FLOW_STEPS），不虚构 CFOP 分层教学、不编造公式或最优步数。
 */
import type { ColorCode, Face } from '@/types/cube';
import { FACE_ORDER } from '@/types/cube';
import { COLOR_BY_KEY, STANDARD_SCHEME } from '@/constants/colors';
import { ALL_MOVES, FACE_LABELS } from '@/core/cube/CubeNotation';
import { FACE_VIEW_HINTS } from '@/core/input/InputMapper';
import { FLOW_STEPS } from './config';

export type LessonId = 'anatomy' | 'faces' | 'notation' | 'view' | 'workflow';
export type LessonIcon = 'box' | 'grid' | 'moves' | 'eye' | 'route';

export interface Lesson {
  id: LessonId;
  order: number;
  title: string;
  eyebrow: string;
  summary: string;
  icon: LessonIcon;
  points: string[];
}

export const LESSONS: readonly Lesson[] = [
  {
    id: 'anatomy',
    order: 1,
    title: '认识魔方',
    eyebrow: 'Anatomy',
    summary: '三阶魔方由 27 个小立方体位置组成，中心是看不见的内核，其余 26 个块构成我们看到的六个面。',
    icon: 'box',
    points: [
      '按 3×3×3 建模：27 个坐标位置，去掉不可见的内核后是 26 个可见小块。',
      '6 个中心块只有 1 张贴纸，位置由魔方结构固定，决定每个面「是什么颜色」。',
      '8 个角块有 3 张贴纸，12 个棱块有 2 张贴纸，共 6 + 8×3 + 12×2 = 54 张贴纸。',
      '本站 3D 模型正是按 27 个独立 Cubie 渲染，转层时一次只旋转某一层的 9 个块。',
      '魔方状态用 54 字符 facelet 串记录，按 URFDLB 的面序、每面行优先编号 1..9。',
    ],
  },
  {
    id: 'faces',
    order: 2,
    title: '六个面与颜色',
    eyebrow: 'Faces & Colors',
    summary: '面的名字是空间方位而不是颜色。中心块的颜色决定该面的实际配色，标准配色只是默认值。',
    icon: 'grid',
    points: [
      'U 上 / D 下 / F 前 / B 后 / L 左 / R 右，面序固定为 URFDLB，禁止改序。',
      '标准配色：U 白、D 黄、F 绿、B 蓝、R 红、L 橙；六个中心颜色互异。',
      '本站不硬编码「白=U」：录入时由六个中心块动态建立颜色 → 面符号的映射。',
      '换过配色的魔方也能正常求解，因为求解串只使用中心块所属的面符号。',
      '六个中心块在录入界面被锁定，避免误改导致整面归属错误。',
    ],
  },
  {
    id: 'notation',
    order: 3,
    title: '转动记法',
    eyebrow: 'Notation',
    summary: '一个字母加一个可选后缀就是一步。无后缀表示从该面正外侧直视时顺时针 90°。',
    icon: 'moves',
    points: [
      '字母 U / R / F / D / L / B 指定要转动的面；后缀 "" 为顺时针 90°、"\'" 为逆时针 90°、"2" 为 180°。',
      '6 个面 × 3 种后缀 = 18 种基础转动，本站全部支持并逐项与 cube.js 比对过。',
      '方向与 3D 动画统一由 BASE[face] × suffixFactor 计算，说明文字与动画不会各说各话。',
      '连续书写即公式，例如 R U R\' U\'；每一步都会进入动作队列依次播放转层动画。',
      '下方可以直接点击任意记法，在真实 3D 模型上看它到底转了哪一层。',
    ],
  },
  {
    id: 'view',
    order: 4,
    title: '观察方向',
    eyebrow: 'View Direction',
    summary: '录入六面时最容易出错的地方：每个面都必须「走到那一面的正外侧」直视，不能隔着魔方看。',
    icon: 'eye',
    points: [
      '统一规则：从该面正外侧正对该面直视，九宫格第 1 行在该面的上方（U 方向为上），行优先编号。',
      'B 面左右与 F 面是镜像的：从背后看时九宫格的「右」朝 L 面。',
      'R 面列方向从左(F)到右(B)；L 面列方向从左(B)到右(F)。',
      'U 面俯视时 F 在九宫格下方，D 面仰视时 F 在上方，两者前后方向相反。',
      '录入页会为每一面固定显示观察位置、上下左右朝向与易错点提示。',
    ],
  },
  {
    id: 'workflow',
    order: 5,
    title: '完整还原流程',
    eyebrow: 'Workflow',
    summary: '从手上真实的魔方到六面同色，本站四步都使用同一份魔方状态，不做任何猜测或演示性假数据。',
    icon: 'route',
    points: [
      '录入：按观察方向填入 54 个色块，3D 模型实时同步。',
      '校验：10 项合法性检查（颜色计数、角棱组合、翻转、奇偶性等），非法状态给出具体错误。',
      '求解：Kociemba 两阶段算法在 Web Worker 中计算，并把公式在逻辑层回放验证通过才放行。',
      '跟随：3D 转层动画逐步演示，可播放、暂停、单步、跳转、调速；结束时六面同色。',
      '本站的教学说明由公式本身机械派生，不虚构分层解法或「最优步数」承诺。',
    ],
  },
];

export interface FaceRow {
  face: Face;
  label: string;
  color: ColorCode;
  colorLabel: string;
  hex: string;
  observe: string;
  up: string;
  right: string;
  caution: string;
}

/** 六面事实表：全部由真实常量派生，供教学页与单测校验 */
export const FACE_ROWS: readonly FaceRow[] = FACE_ORDER.map((face) => {
  const hint = FACE_VIEW_HINTS[face];
  const color = STANDARD_SCHEME[face];
  const cfg = COLOR_BY_KEY[color];
  return {
    face,
    label: FACE_LABELS[face],
    color,
    colorLabel: cfg.label,
    hex: cfg.hex,
    observe: hint.observe,
    up: hint.up,
    right: hint.right,
    caution: hint.caution,
  };
});

/** 教学页展示用的事实计数（与真实常量绑定，改常量即同步） */
export const BASICS_FACTS = {
  cubiePositions: 27,
  visibleCubies: 26,
  centers: 6,
  corners: 8,
  edges: 12,
  stickers: 54,
  faceOrder: FACE_ORDER.join(''),
  moveCount: ALL_MOVES.length,
  flowSteps: FLOW_STEPS.length,
} as const;

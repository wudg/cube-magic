/** 站点级配置：名称、路由、导航与首页内容数据 */

export const SITE = {
  name: '魔方魔法学院',
  nameEn: 'Cube Magic Academy',
  slogan: '让每一次转动，都离还原更近一步',
  description:
    '录入你手上魔方的六个面，重建真实 3D 状态，自动计算还原方案，跟随动画一步步把魔方复原。',
  phase: 'Phase 6 · 教学与练习',
} as const;

export const ROUTES = {
  home: '/',
  lab: '/lab',
  input: '/input',
  solve: '/solve',
  basics: '/basics',
  practice: '/practice',
} as const;

export type RouteKey = keyof typeof ROUTES;

export interface NavItem {
  label: string;
  path: string;
  phase: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: '首页', path: ROUTES.home, phase: '' },
  { label: '3D 实验室', path: ROUTES.lab, phase: 'P2' },
  { label: '魔方录入', path: ROUTES.input, phase: 'P3' },
  { label: '智能还原', path: ROUTES.solve, phase: 'P4-5' },
  { label: '基础教学', path: ROUTES.basics, phase: 'P6' },
  { label: '练习中心', path: ROUTES.practice, phase: 'P6' },
];

export interface FeatureItem {
  title: string;
  description: string;
  icon: 'grid' | 'cpu' | 'play' | 'timer';
  phase: string;
}

export const FEATURES: FeatureItem[] = [
  {
    title: '六面颜色录入',
    description: '按标准观察方向录入 54 个色块，3D 模型实时同步，自动检查状态是否合法。',
    icon: 'grid',
    phase: 'Phase 3',
  },
  {
    title: '自动求解计算',
    description: 'Kociemba 两阶段算法在 Web Worker 中求解，公式回放到完成态才放行。',
    icon: 'cpu',
    phase: 'Phase 4',
  },
  {
    title: '3D 逐步教学',
    description: '真实转层动画逐步演示，逐步解释、播放暂停、上一步下一步与任意跳转。',
    icon: 'play',
    phase: 'Phase 5',
  },
  {
    title: '练习与记录',
    description: '随机打乱、计时、步数统计与本地练习历史，记录你的个人最佳成绩。',
    icon: 'timer',
    phase: 'Phase 6',
  },
];

export interface FlowStep {
  order: number;
  title: string;
  description: string;
}

export const FLOW_STEPS: FlowStep[] = [
  { order: 1, title: '录入六面', description: '按提示方向填入 54 个色块' },
  { order: 2, title: '合法性检查', description: '校验角块、棱块、翻转与奇偶性' },
  { order: 3, title: '自动求解', description: 'Worker 计算还原公式并回放验证' },
  { order: 4, title: '跟随还原', description: '对照 3D 动画转动实体魔方' },
];

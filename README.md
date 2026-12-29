# 魔方魔法学院 · Cube Magic Academy

纯前端 3D Web 魔方教学与还原网站：录入手上魔方六面的 54 个色块 → 重建真实 3D 状态 →
Kociemba 两阶段算法自动求解 → 3D 转层动画逐步教学 → 练习中心计时与成绩记录。

**无需后端、无需注册、不依赖商业 API**，所有计算在浏览器本地完成。

---

## 快速开始

环境要求：Node.js >= 22.12（本项目实测 Node v22.23.4 / npm 10.9.9）。

```bash
npm install
npm run dev        # 开发服务器 http://127.0.0.1:5173
```

其他命令：

```bash
npm run build      # tsc -b + vite build，产物在 dist/
npm run preview    # 预览生产构建
npm run test       # Vitest 全量单元测试
npm run test:watch # 监听模式
npm run lint       # ESLint 9
npm run format     # Prettier 格式化 src/
```

## 技术栈

| 层 | 选型 |
|---|---|
| 框架 | React 19.3.1 + TypeScript 5.9.3 + Vite 8.4.6 |
| 样式 | Tailwind CSS v4（CSS-first `@theme`）+ 自写 shadcn 风格 UI + Lucide |
| 状态 | Zustand 5（`cubeStore` 唯一事实源） |
| 3D | Three.js 0.188 + @react-three/fiber 9 + @react-three/drei 10 |
| 求解 | cubejs 1.3.2（Kociemba 两阶段）置于自建 TypeScript Web Worker |
| 路由 | react-router-dom 7（路由级 `lazy` 代码分割） |
| 测试 | Vitest 5 + ESLint 9 + Prettier 3 |

## 核心契约（改动前请先读架构文档）

1. **单一事实源**：全站只维护一份 `Facelets`（54 字符，面序 **URFDLB**）。3D 渲染、校验、求解、教学进度、练习全部由它派生；`CubeRenderer` 不维护第二套累计四元数状态。
2. **坐标映射**：右手系 `+X=R, +Y=U, +Z=F`；`faceletPos` 六面公式表见 `docs/TECH_ARCHITECTURE.md` §5.3，与 cube.js 的 `cornerFacelet / edgeFacelet` 双射一致。
3. **转动方向**：`quarterTurns = BASE[face] × suffixFactor`，`BASE = {U:-1,R:-1,F:-1,D:1,L:1,B:1}`，`suffixFactor = {'':1, "'":-1, '2':2}`；18 种转动逐字符与 cube.js 比对通过。
4. **两道闸门**：求解前 `CubeValidator` 做 10 项合法性检查；求解后 `SolveVerifier` 在逻辑层回放公式，末态必须等于 `SOLVED_FACELETS` 才放行教学。不编造公式、不用随机公式冒充解。
5. **动画末态断言**：每次转层动画提交后，`renderStateToFacelets(rotateRenderState(...)) === applyMove(facelets, move)`，不一致立即报错。
6. **教学说明机械派生**：`TeachingStep` 由 `MoveSpec` 生成，不虚构 CFOP 分层解法或「最优步数」承诺。

## 页面与功能

| 路由 | 页面 | 内容 |
|---|---|---|
| `/` | 首页 | 实时 3D 预览、核心功能、还原流程 |
| `/lab` | 3D 引擎实验室 | 18 种转动、随机打乱、复位、速度、视角控制、状态栏 |
| `/input` | 魔方录入 | 六面九宫格、颜色面板、观察方向提示、3D 贴纸点击、10 项校验、刷新恢复 |
| `/solve` | 智能还原 | Worker 求解、回放验证闸门、步骤列表、公式说明、**一键按步骤自动还原**、暂停/单步/跳转/调速 |
| `/basics` | 基础教学 | 结构/六面与配色/18 种记法/观察方向/完整流程；记法可在真实 3D 上演示 |
| `/practice` | 练习中心 | 随机合法打乱、计时、手动还原、步数统计、个人最佳、localStorage 历史 |

## 界面预览

> 以下均为系统真实运行画面的浏览器实测截图（Edge headless + WebGL / CDP），非示意图。

| 首页 | 魔方录入 |
| :---: | :---: |
| ![首页 3D 预览](docs/screenshots/home.png) | ![魔方录入与合法性检查](docs/screenshots/input.png) |
| *实时 3D 预览、核心功能与还原流程* | *六面九宫格、3D 同步与 10 项校验* |

| 智能还原 | 练习中心 |
| :---: | :---: |
| ![智能还原页](docs/screenshots/solve.png) | ![练习中心结算](docs/screenshots/practice.png) |
| *Worker 求解、回放验证闸门与步骤列表* | *计时、手动还原、六面同色自动结算与成绩* |

完整六页界面与功能汇总见 [界面与功能汇总海报](posters/cube-magic-academy-poster.png)，更多实测截图与验收记录见 `docs/TEST_REPORT.md`。

## 目录结构（摘要）

```
src/
├── core/          纯函数，无 React / Three / DOM：cube、animation、solver、teaching、input、practice
├── workers/       solver.worker.ts —— 唯一 import cubejs 的位置
├── stores/        cubeStore（唯一事实源）、solverStore、playbackStore、practiceStore
├── components/    layout / cube / input / solver / teaching / basics / practice / common
├── pages/         6 个路由页面（lazy 加载）
├── constants/     颜色、录入、站点、教学内容数据
├── types/         类型契约 + cubejs 最小声明 + Worker 协议
└── styles/        theme.css（设计 token）、globals.css
tests/             Vitest 单元测试（11 个文件 / 106 个用例）
docs/              架构、求解、动画、测试报告、后续路线
docs/screenshots/  README 引用的界面实测截图
posters/           界面与功能汇总海报（HTML 源 + PNG）
```

## 文档索引

- `docs/TECH_ARCHITECTURE.md` — 完整技术架构、数据结构、六面坐标映射、开发路线图
- `docs/SOLVER.md` — 求解算法集成说明与测试报告
- `docs/ANIMATION.md` — 3D 转层动画与播放状态机实现说明
- `docs/TEST_REPORT.md` — 全量测试报告与人工验收清单
- `docs/ROADMAP_NEXT.md` — 后续扩展建议

## 已知事项

- `three-core` 单包约 752 kB min / 189 kB gzip，是 Three.js 本身，已通过路由懒加载 + `codeSplitting.groups` 拆为独立缓存 chunk；首屏入口约 260 kB / gzip 84 kB。
- cubejs 是 CommonJS 且无 `.d.ts`：用自写最小声明 + `optimizeDeps.include` + ESM Worker 解决；其历史遗留依赖 `npm@^6` 只影响 node_modules 体积，不影响产物。
- 练习记录、录入进度保存在浏览器 localStorage；清除浏览器数据会一并清空。

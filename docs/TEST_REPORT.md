# 测试报告与验收清单

> 对应 Phase 1–6 全部完成态。所有数字均来自本机实际执行结果，不含估计值。

## 1. 环境与命令

| 项 | 值 |
|---|---|
| OS / Node | Windows / Node v22.23.4，npm 10.9.9 |
| 框架 | React 19.3.1、TypeScript 5.9.3、Vite 8.4.6、Vitest 5 |
| 验收浏览器 | Microsoft Edge 147 headless（CDP 9226，`--enable-unsafe-swiftshader --use-angle=swiftshader`） |
| 开发服务器 | `npm run dev -- --host 127.0.0.1 --port 5173` |

```bash
npm run test    # Vitest 全量单元测试
npm run lint    # ESLint 9
npm run build   # tsc -b + vite build
```

## 2. 自动化结果（最终态）

| 命令 | 结果 |
|---|---|
| `npm run test` | **11 个测试文件 / 106 个用例全部通过**，耗时 18.63s |
| `npm run lint` | 通过，0 error / 0 warning |
| `npm run build` | 成功，14.19s，无 chunk 体积告警 |

生产构建主要 chunk（路由级 lazy + `codeSplitting.groups` 拆分）：

| chunk | 体积 | gzip |
|---|---|---|
| `three-core` | 752.37 kB | 189.32 kB |
| `index`（入口） | 260.27 kB | 83.97 kB |
| `react-three` | 201.47 kB | 63.28 kB |
| `CubeSolver` / `CubeViewport` | 21.73 / 21.59 kB | 7.20 / 9.14 kB |
| `Basics` / `Practice` / `CubeInput` | 16.96 / 14.45 / 18.63 kB | 6.49 / 5.19 / 6.06 kB |

首屏入口约 260 kB（gzip 84 kB）；Three.js 与 R3F 拆为独立长缓存 chunk，不再出现单一 1MB+ 主包。

## 3. 测试分层与关键不变量

| 文件 | 覆盖 |
|---|---|
| `tests/phase1.test.ts` | 站点配置、路由与导航契约 |
| `tests/cube/core.test.ts` | 六面坐标映射、18 种转动与 cube.js 逐字符比对、群性质、200 条随机序列 |
| `tests/cube/animator.test.ts` | 缓动、转层动画状态推进 |
| `tests/cube/render-consistency.test.ts` | **渲染反推 == 逻辑 `applyMove()`**，300 组随机序列、旋转层 9 cubie |
| `tests/cube/validator.test.ts` | `CubeValidator` 10 项检查，非法样例精确命中 `COLOR_COUNT` / `CORNER_SET` / `EDGE_FLIP` / `CORNER_TWIST` / `PARITY`；120 组随机合法状态 `cp/co/ep/eo` 与 cube.js `toJSON()` 交叉验证 |
| `tests/cube/input-mapper.test.ts` / `input-store.test.ts` | 录入映射、中心块配色推断、localStorage 持久化与刷新恢复 |
| `tests/cube/solver.test.ts` | `Cube.initSolver()` 预热、真实求解、12 组公式逐步回放到六面同色、7 组验证闸门 |
| `tests/cube/playback.test.ts` | 播放引擎、游标/暂停/单步/跳转/重播、真实公式播放后六面同色 |
| `tests/cube/practice.test.ts` | 打乱生成（相邻不同面）、时间格式化、记录追加/上限/统计、localStorage 读写校验、逆序公式回放 |
| `tests/cube/basics.test.ts` | 教学内容常量与真实数据一致性（章节、事实数字、面序、记法规则） |

贯穿全链路的三条铁律均有断言：

1. `Facelets`（54 字符、URFDLB）是唯一事实源，3D / 校验 / 求解 / 教学 / 练习全部派生。
2. 求解结果必须经 `SolveVerifier` 在逻辑层回放至完成态才放行教学；不使用随机公式或虚构解法。
3. 动画末态 `renderStateToFacelets(rotateRenderState(...)) === applyMove(facelets, move)`，不一致即报错。

## 4. 真实浏览器验收（CDP）

自动化单测无法覆盖 WebGL 渲染、动画时序、响应式与 console 错误，因此每阶段都追加了
Edge headless + CDP 的端到端实测（`Emulation.setDeviceMetricsOverride` 精确控制视口，
避免 `--window-size` 在 Windows 上的 layout viewport 偏差）。

### 已完成的人工验收项

- [x] 首页 3D 预览、路由跳转、暗色主题与导航高亮
- [x] `/lab` 18 种转动、`R U F2` 序列、随机打乱、复位、速度、视角；3D 末态与逻辑状态一致
- [x] `/input` 六面录入、3D 贴纸点击拾取、B/R/L 观察方向、10 项校验、刷新恢复
- [x] `/solve` Worker 求解（约 1.6–4.8s）、22 步验证闸门、未录入时拦截、步骤列表
- [x] 一键自动还原 22 步约 9–10s 完成，结束六面同色、100%、暂停/单步/上一步/跳转/重播/继续/调速准确
- [x] `/basics` 章节切换与 18 种记法在真实 3D 上的演示（见 §5）
- [x] `/practice` 打乱 → 开始计时 → 手动逆序还原 → 六面同色自动结算 → 写入记录 → 刷新后仍在（见 §5）
- [x] 390px 视口无横向溢出、页面 console / runtime 错误为空
- [x] 生产构建可直接 `npm run preview` 打开

### Phase 6 端到端实测记录

脚本 `AppData/Local/Temp/p6_verify.cjs`（临时验收工具，不属于产品代码）通过 CDP 驱动真实页面：

- **A. 基础教学**：`/basics` 切到「转动记法」章节，18 个记法按钮与 3D canvas 就绪；点击 `R'` 后
  「已演示 1 步」、当前记法 `R'`、动画指令实测为「绕 X 轴 · 层 1 · 1 × 90°」；「复位」后已演示步数归零。
- **B. 练习闭环**：清空 localStorage 后进入 `/practice`，自动生成 20 步随机合法打乱（实测
  `D' R' U2 F L' F D L2 U2 R' F' U2 B D2 U D2 U L' B' U'`）→ 「开始计时」→
  按打乱公式的**逆序逆操作**逐个点击手动操作台按钮（20 步全部命中、每步都是真实转层动画提交，
  进度 5/10/15/20 与「本轮手动步数」同步）→ 六面同色时 `practiceStore.bind()` 自动结算 →
  出现「六面同色，本轮还原成功」、状态「本轮结束」，成绩与练习历史新增一条「已还原」记录，
  实测用时 15.73s / 20 步，统计「总练习 1 / 成功还原 1 / 最佳用时 15.73 / 最少步数 20」同步更新。
- **C. 持久化**：`Page.reload` 后历史记录与统计仍在。
- **D. 响应式**：390×844 下 `/basics` 与 `/practice` 的 `document.documentElement.scrollWidth` 均为 380（≤390），无横向溢出。
- **E. 错误**：`Runtime.exceptionThrown` / `console.error` / `Log.entryAdded(error)` 均为空，脚本判定 `P6_ACCEPT=PASS`。

## 5. 已知事项与边界

- `three-core` 是 Three.js 单包，按源码无法再细分；已把告警线设为 800 kB 以免掩盖真实回归，其余 chunk 均 < 260 kB。
- cubejs 为 CommonJS 且无类型声明：自写 `cubejs.d.ts`、仅在 Worker 内 import、`optimizeDeps.include` + ESM worker；其历史依赖 `npm@^6` 只影响 node_modules 体积。
- 练习记录与录入进度存于浏览器 localStorage，清除站点数据会一并清空。
- 教学说明由公式机械派生，不虚构 CFOP / 最优步数；打乱为「相邻不同面」的随机合法序列，非 WCA 官方打乱。
- 后续可扩展方向见 `docs/ROADMAP_NEXT.md`。

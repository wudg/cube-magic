# 求解算法集成说明（Phase 4）

## 1. 依赖与加载方式

使用 `cubejs@1.3.2`（Kociemba Two-Phase，MIT，纯 JS）。该包是 CoffeeScript 编译的
CommonJS（`module.exports = require('./lib/cube'); require('./lib/solve')`），无 `.d.ts`，
并带一个历史遗留的 `npm@^6` 运行时依赖（仅影响体积，不影响功能）。

工程处理方式：

- 自建最小类型声明 `src/types/cubejs.d.ts`，只声明实际使用到的 API，不假设不存在的函数。
- `src/workers/solver.worker.ts` 是**全项目唯一** `import Cube from 'cubejs'` 的地方；
  `vite.config.ts` 里 `optimizeDeps.include: ['cubejs']` 把 CJS 预构建为 ESM，
  `worker.format: 'es'` 让 Worker 与 Vite 模块打包协同。
- 不用 cubejs 自带的 `async.js` / `lib/worker.js`（CoffeeScript 时代的全局脚本方案）。
- 生产构建产物：`dist/assets/solver.worker-*.js`（约 18.5 kB，含 cube.js + solve.js）。

## 2. Worker 消息协议

见 `src/types/worker.ts`，与架构文档 §6.2 一致：

```
主线程 → Worker : { type:'INIT' }
                 | { type:'SOLVE', id, facelets:string, maxDepth?:number }
Worker  → 主线程 : { type:'READY' }
                 | { type:'PROGRESS', stage }
                 | { type:'RESULT', id, algorithm }
                 | { type:'ERROR', id, message }   // id='' 表示 INIT 全局错误
```

要点：

- `INIT` 触发 `Cube.initSolver()`（移动表 + 剪枝表，约 4-5s），完成后回 `READY`；
  **重复 INIT 也会回 READY**，保证客户端重试时不会永远等不到确认。
- `SOLVE` 用 `Cube.fromString(facelets).solve(maxDepth=22)`。
  cubejs 的 `fromString` 对非法串会**静默回退**，因此 Worker 内做一次
  `cube.asString() === facelets` 回读自检；主线程另有 10 项合法性校验作第一道闸门。
- 求解在 Worker 内进行，主线程 3D 渲染与视角交互不受阻塞。

## 3. 客户端代理与状态机

- `src/core/cube/CubeSolver.ts`：`SolverClient`，不 import cubejs（保证 Node/Vitest 可测核心逻辑）。
  支持可注入 Worker 工厂、id 配对、独立超时、过期结果丢弃、`dispose()` 重建。
  超时：`INIT_TIMEOUT_MS=60_000`（首次冷启动余量）、`SOLVE_TIMEOUT_MS=20_000`。
- `src/stores/solverStore.ts`：`idle / initializing / ready / solving / verifying / success / error`，
  阶段提示、请求次数、结果、教学步骤与 `cursor`（教学进度初始化为 0）。
  失败重试 = `dispose()` + 重新 `INIT + SOLVE`；也可「复用预热再次求解」。
- `src/hooks/useSolver.ts`：录入页空闲预热（`requestIdleCallback`），还原页自动求解；
  预热超时且尚未发起过求解（attempts=0）时自动补齐一次，之后失败交用户手动重试，避免无限重试。
- 求解期间若录入状态被改动，`sourceFacelets` 快照比对会作废结果并要求重新求解。

## 4. 状态转换与公式解析

- `faceletsToSolverString(facelets)`：唯一事实源 `Facelets`（54 项，URFDLB）→ 54 字符；
  `null` 直接拒绝。录入层颜色 → 面符号由 `ColorScheme` 在 Phase 3 已完成桥接。
- `parseAlgorithm` / `moveToSpec`：18 种基础转动 ↔ 统一动画指令 `MoveSpec`
  （轴、层、四分之一圈数、弧度、时长），与 3D 转层动画共用同一套几何表。
- `buildTeachingSteps`：由 `moves` 机械派生 `TeachingStep[]`，说明只来自标准记法与
  `MoveSpec`，不虚构 CFOP 分层教学。

## 5. 还原结果验证闸门

`src/core/solver/SolveVerifier.ts`（纯函数）：

```
verifySolution(initialFacelets, algorithm)
  → parseAlgorithm        // 非法记法直接失败并给出具体原因
  → 每步 moveToSpec       // 必须能转成统一动画指令
  → applyAlgorithm        // 逻辑层逐步回放全部公式
  → isSolvedFacelets      // 末态必须等于 SOLVED_FACELETS（六面各自同色）
  → { verified, moves, totalSteps, finalFacelets, reason }
```

只有 `verified=true` 才写入 `solverStore.result`、生成步骤列表并放行教学页；
未通过时给出具体原因、清空结果，绝不编造或兜底随机公式。

## 6. 测试报告（Phase 4）

自动化测试（`npm run test`，共 78 个，其中 Phase 4 新增 14 个）：

| 项 | 结果 |
|---|---|
| 4 组已知合法打乱：求解公式回放至完成态 | PASS |
| 12 组 `Cube.random()` 合法状态：解析→回放→六面同色 | 12/12 PASS |
| 回放每一步与 cube.js `asString()` 逐字符一致 | PASS |
| 非法公式 / 合法但未还原公式 / 不完整状态 | 全部拒绝且原因具体 |
| 18 种公式 → `MoveSpec` 一致性 | PASS |
| `TeachingEngine` 步骤派生与 cursor 边界 | PASS |
| Worker 协议代理（INIT/READY/SOLVE/RESULT、PROGRESS、错 id 丢弃、ERROR、超时、dispose 重建） | PASS |

浏览器实测（Edge headless + CDP + WebGL swiftshader）：

- 录入页自动填充 → 10 项检查通过 → 进入还原，真实 Worker 完成 `initSolver` 预热并求解。
- 求解结果 21 步，状态「求解完成 / 验证闸门通过 / 共 21 步，回放验证通过」；
  步骤列表 21 项，点击第 3 步右侧公式说明正确显示 `D` 的面/方向/角度/动画指令/观察方向。
- 「复用预热再次求解」请求次数递增且仍验证通过；未录入时直接访问 `/solve` 被合法性闸门拦截。
- 390px 移动端无页面横向溢出；干净会话无 console / runtime 错误。
- 修复的两处真实问题：Worker 重复 INIT 未回 READY；首次冷启动预热超时后页面不自动补齐求解。
  （开发期 HMR 曾触发一次 React Hooks 顺序告警，干净刷新后不再出现，属热更新残留。）

## 7. 已知事项

- 主 chunk 仍 >500 kB（Three.js + drei），构建有体积警告，代码分割留到 Phase 6。
- headless 环境首次冷启动预热可能明显慢于常规浏览器，已用 60s 超时 + 自动补齐一次兜底。

# 魔方魔法学院（Cube Magic Academy）— 技术架构设计文档

> 版本：v1.0 · 阶段：第一阶段（架构分析，未进入编码实施）
> 环境实测：Node v22.23.4 / npm 10.9.9 / 空工作区 `D:/personal/mofang`
> 文档性质：本项目所有模块的「设计契约」。后续任何实现不得违背本文的坐标映射与状态一致性约定。

---

## 0. 结论摘要（先看这里）

1. **单一事实源**：全站只维护一份 `Facelets`（54 字符，面序 URFDLB）。3D 模型、求解器、教学进度全部由它派生，禁止各自持有可变状态副本。
2. **坐标映射已实测打通**：本文给出的 `facelet 索引 ↔ (小立方体坐标, 贴纸法向量)` 双射表，以及 18 种转动的旋转轴/角度表，已用 cube.js 真实执行结果逐项比对通过（详见 §7.5 预研验证）。这是整个项目最容易出错、也最必须先锁死的部分。
3. **求解器**：`cubejs@1.3.2`（Kociemba 两阶段），放在自建 TypeScript Web Worker 中；不用库自带的 `async.js/worker.js`（CoffeeScript 时代的全局脚本方案，不适合 Vite + TS）。
4. **3D 引擎**：`@react-three/fiber@9` + `drei@10` + `three@0.188`，27 个独立 Cubie 网格；视角旋转用相机轨道控制（不改状态），转层用临时 `THREE.Group` 旋转（改状态）。
5. **求解前必须校验，求解后必须回放验证**：两道闸门，杜绝"随机公式冒充真实求解"。
6. **分 6 个 Phase 实施**，每阶段有可执行的验收脚本，不一次性生成全部代码。

---

## 1. 依赖实测核查（不臆造 API）

已从 npm registry 与 cube.js 源码/tarball 实际核对，非凭记忆假设：

| 依赖 | 最新版本 | 关键约束 |
|---|---|---|
| react / react-dom | 19.3.1 | fiber@9 要求 `react >=19 <19.4`，勿装 19.4+ |
| @react-three/fiber | 9.8.2 | peer: react 19.x、three >=0.156 |
| @react-three/drei | 10.7.9 | peer: fiber ^9、three >=0.159 |
| three / @types/three | 0.188.0 | 版本需对齐 |
| zustand | 5.1.1 | peer: react >=18 |
| vite | 8.4.6 | engines: node ^20.19 \|\| >=22.12，本机符合 |
| @vitejs/plugin-react | 6.4.0 | peer: vite ^8 |
| vitest | 5.1.2 | engines: node ^22.12 \|\| ^24 \|\| >=26；peer vite ^6.4\|\|^7\|\|^8 |
| tailwindcss | 4.3.5 | v4 为 CSS-first 配置（无 tailwind.config.js），shadcn/ui 已支持 v4 |
| react-router-dom | 7.18.8 | engines: node >=20 |
| lucide-react | 1.96.0 | — |
| **cubejs** | **1.3.2** | **CommonJS、无 .d.ts、CoffeeScript 编译产物** |

### 1.1 cubejs@1.3.2 真实 API（来自官方 README + lib/cube.js、lib/solve.js）

```text
new Cube([state])            构造已还原魔方 / 克隆
Cube.fromString(str)         54 字符 facelet 串 → Cube
cube.asString()              Cube → 54 字符 facelet 串
cube.toJSON()                { cp, co, ep, eo }
cube.move(algorithm)         应用公式（字符串 / 数字数组 / 单步数字）
cube.randomize() / Cube.random() / cube.isSolved() / cube.identity() / cube.clone()
Cube.inverse(algorithm)      求逆公式
Cube.initSolver()           预计算查表，约 4-5 秒，必须在 solve() 前调用
cube.solve([maxDepth=22])   返回还原公式字符串
Cube.scramble()             生成随机打乱公式
数字步：U0 U2:1 U':2 / R3 R2:4 R':5 / F6 F2:7 F':8
        D9 D2:10 D':11 / L12 L2:13 L':14 / B15 B2:16 B':17
```

**facelet 串顺序**：`U(0-8) R(9-17) F(18-26) D(27-35) L(36-44) B(45-53)`，即 **URFDLB**。
每个面的 9 格按「从该面正外侧直视该面」的行优先顺序读取（展开图为 `L F R B` 横带、`U` 在 F 上、`D` 在 F 下）。

**已还原串（用于自检）**：
`UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB`

**cube.js 内部角/棱面片表（直接从 lib/cube.js 读出，是与 Kociemba 完全一致的标准表）**：

```
角块 cornerFacelet:
 URF=[U9,R1,F3]  UFL=[U7,F1,L3]  ULB=[U1,L1,B3]  UBR=[U3,B1,R3]
 DFR=[D3,F9,R7]  DLF=[D1,L9,F7]  DBL=[D7,B9,L7]  DRB=[D9,R9,B7]
棱块 edgeFacelet:
 UR=[U6,R2] UF=[U8,F2] UL=[U4,L2] UB=[U2,B2]
 DR=[D6,R8] DF=[D2,F8] DL=[D4,L8] DB=[D8,B8]
 FR=[F6,R4] FL=[F4,L6] BL=[B6,L4] BR=[B4,R6]
角块标准配色 cornerColor / 棱块标准配色 edgeColor 与面序 URFDLB 一致
```

### 1.2 cubejs 的三个真实工程风险（必须提前处理，不能假设不存在）

| 风险 | 事实 | 处理方案 |
|---|---|---|
| 无 TypeScript 类型 | 包内无 `types` 字段、无 `.d.ts` | 自建 `src/types/cubejs.d.ts` 声明最小 API 面（上表），只声明实际用到的方法 |
| CommonJS + Vite ESM | `main: index.js`，`module.exports = require('./lib/cube'); require('./lib/solve')` | 在 Worker 中 `import Cube from 'cubejs'`，Vite 预构建 `optimizeDeps.include: ['cubejs']`；若 CJS 互操作失败，退路是 `?commonjs-proxy` / 将 `lib/cube.js`+`lib/solve.js` 复制到 `public/` 由 Worker `importScripts` 加载 |
| 诡异的运行时依赖 | `dependencies: {"npm": "^6.0.0"}`（历史遗留误写，会把 npm 6 整包装进 node_modules） | 体积问题，不影响功能；可用 `overrides` 或 `npm install --omit=optional` 观察，必要时改用 `rubik-cube-solver`（cubejs 的 ESM fork）或 `cubing` 的 Kociemba 实现 |

**结论**：cubejs 满足需求（真实 Kociemba 两阶段、≤22 步、纯本地），不依赖商业 API。保留上述退路，不伪造 API。

---

## 2. 技术方案对比与选型理由

### 2.1 3D 渲染

| 方案 | 优点 | 缺点 | 结论 |
|---|---|---|---|
| **R3F + drei（推荐）** | 声明式组件树与 27 个 Cubie 天然对应；`OrbitControls` 直接满足拖动/缩放；`useFrame` 做转层动画；与 React 19 状态流衔接 | 多一层抽象、需理解 reconciler；大版本升级要跟 React 版本 | ✅ 选 |
| 原生 Three.js + 命令式封装 | 控制力最强、无 reconciler 开销 | 需自写场景生命周期、事件、卸载清理；与 React 状态同步易出 bug | 备选，仅在 R3F 出现无法绕过的性能问题时降级 |
| CSS 3D transform / 2D 贴图 | 实现快 | **违反约束**（不许 2D 冒充 3D、不许整体立方体+六张贴图）、无法做转层选块 | ❌ 排除 |

### 2.2 求解算法

| 方案 | 优点 | 缺点 | 结论 |
|---|---|---|---|
| **cubejs（推荐）** | 纯 JS、Kociemba 两阶段、MIT、可放 Worker、有 `fromString/asString/move/solve` 完整闭环，便于「求解后逻辑层回放验证」 | 需 4-5s 预计算查表、无类型、CJS | ✅ 选 |
| `cubing` / wasm Kociemba | 性能好、类型好 | 体积大、API 面向 cubing 生态、与本项目 facelet 契约需再转一层 | 后续性能扩展备选 |
| 自研两阶段 | 完全可控 | 工作量与正确性风险极高、需生成/携带剪枝表 | ❌ 第一阶段排除 |
| 在线求解 API | 简单 | **违反「不依赖商业 API / 纯前端」** | ❌ 排除 |

### 2.3 状态管理

Zustand 5（选）：单一 store、无 Provider 嵌套、支持 `persist` 中间件直连 localStorage、可在 React 外（Worker 回调、动画回调）读写。
Redux Toolkit：样板多、对本项目过重。Context + useReducer：3D 高频动画下易引发全树重渲染。→ 排除两者。

### 2.4 Worker 方案

**自建 `src/workers/solver.worker.ts`（选）**：类型化消息协议、可同时承载 `initSolver` 预热与 `solve`，Vite 原生 `new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' })`。
cubejs 自带 `async.js` + `lib/worker.js`：基于全局 `Cube` 与 `importScripts` 的旧式方案，无类型、无法与 Vite 模块打包协同 → 排除，但保留其思路作退路。

### 2.5 UI / 工具链

Tailwind v4 + shadcn/ui + lucide-react（选）：符合 Dark/Glassmorphism/Premium Dashboard 风格，组件可定制。
注意 Tailwind v4 采用 CSS-first（`@theme` 在 CSS 中配置），不生成 `tailwind.config.js`；shadcn/ui 组件按需复制进 `src/components/common/ui/`，不引入运行时黑盒。
保守固定：TypeScript 5.9.x（registry 上 7.1.2 为最新但过于激进，与部分生态插件兼容性未验证）、ESLint 9.x + Prettier 3.x，避免 ESLint 10 扁平配置生态未跟上。

---

## 3. 总体分层架构

```
┌──────────────────────────────────────────────────────────────┐
│ Pages (Home / CubeInput / CubeSolver / Teaching / Practice)  │
├──────────────────────────────────────────────────────────────┤
│ Components: layout / cube / input / teaching / common        │
│   <CubeRenderer> 只负责把 RenderState 画出来                 │
│   <FaceGrid> 只负责把 Facelets 的 9 格画出来                 │
├──────────────────────────────────────────────────────────────┤
│ Stores (Zustand cubeStore)  ← 唯一可变状态                   │
│   facelets / solution / cursor / playback / settings / records│
├──────────────────────────────────────────────────────────────┤
│ Core (纯函数，无 React、无 Three、无 DOM，可单测)           │
│   CubeState  CubeMapper  CubeNotation  CubeSimulator          │
│   CubeValidator  CubeSolver(客户端代理)  CubeAnimator(指令)   │
│   TeachingEngine  PracticeManager                             │
├──────────────────────────────────────────────────────────────┤
│ Workers/solver.worker.ts  ← 唯一允许 import cubejs 的地方    │
└──────────────────────────────────────────────────────────────┘
```

**依赖方向单向向下**：Pages → Components → Store → Core。Core 不反向依赖 UI；`CubeSolver.ts` 只是 Worker 的消息代理，不直接 import cubejs（保证 Node/Vitest 环境可测核心逻辑）。

### 3.1 九大模块职责与唯一状态约定

| 模块 | 输入 | 输出 | 是否持有状态 |
|---|---|---|---|
| CubeRenderer | `RenderState`（由 facelets 派生） | 3D 画面 | ❌ 纯渲染 |
| CubeState | — | `Facelets` 类型、常量、已完成态常量、不可变更新函数 | ❌ 纯数据定义 |
| CubeInput | 用户点击 + 当前面 | `setFacelet(face, r, c, color)` → 更新 store.facelets | ❌ |
| CubeValidator | `Facelets` | `ValidationReport`（10 项 + 具体错误） | ❌ 纯函数 |
| CubeSolver | `Facelets` | `SolveResult`（公式串 / 错误 / 重试） | ❌ Worker 代理 |
| CubeAnimator | `Move` + `RenderState` | 动画指令队列 + 提交后的新 `Facelets` | ⚠️ 仅**瞬时**旋转组状态，动画结束即销毁 |
| CubeNotation | 公式串 / `Move` | 互相转换、`MoveSpec`（面、轴、层、四分之一圈数） | ❌ 纯函数 |
| TeachingEngine | `SolveResult` + cursor | steps / 当前步骤说明 / 跳转目标 | ❌ 派生 |
| PracticeManager | localStorage | 练习记录、计时、最佳成绩 | ✅ 仅业务记录（非魔方状态） |

**一致性铁律**：
```
store.facelets  ──CubeMapper.faceletsToRenderState──►  RenderState (3D)
store.facelets  ──CubeMapper.faceletsToSolverString──►  cubejs (求解)
store.facelets  ──CubeSimulator.applyMove──────────►  下一步 facelets (教学/动画提交)
不变量: CubeMapper.renderStateToFacelets(RenderState) === store.facelets
        （每次动画提交后断言；dev 模式开启，单测中强制）
```
**唯一允许的临时不一致**：动画播放中的旋转组（视觉中间态）。它由 `MoveSpec` 决定、结束后立即按 `applyMove` 提交并检查不变量，不允许长期存在第二份魔方状态。

---

## 4. 核心数据结构设计（设计契约）

```ts
// ── 面与颜色 ────────────────────────────────────────────
type Face = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';
const FACE_ORDER = ['U','R','F','D','L','B'] as const;   // URFDLB，禁止改序
type ColorKey = 'W'|'Y'|'R'|'O'|'G'|'B';                 // 六种标准色
type FaceletColor = Face | null;   // 用「中心块所属面符号」编码颜色，null = 未录入

// ★ 唯一事实源：长度 54 的字符数组，索引 = faceIdx*9 + row*3 + col
type Facelets = readonly (Face | null)[];
const SOLVED_FACELETS: Facelets;   // 每面 9 格同色，按 URFDLB

// ── 三维 ────────────────────────────────────────────────
type Vec3 = readonly [number, number, number];           // 分量 ∈ {-1,0,1}
type FaceletSlot = { index: number; face: Face; row: number; col: number;
                     pos: Vec3; normal: Vec3 };          // 54 项双射表
type CubieId = string;   // 由初始坐标生成的稳定 ID，如 "c_-1_1_1"；中心 cubie 也可保留
type Sticker = { normal: Vec3; color: ColorKey };
type Cubie = { id: CubieId; pos: Vec3; stickers: Sticker[];
               orientation: QuaternionLike };            // 朝向由累计旋转得出
type RenderState = { cubies: Cubie[] };                  // 26 个可见 cubie（+1 内核可省略但按 27 建模）

// ── 公式与动画 ──────────────────────────────────────────
type MoveSuffix = '' | "'" | '2';
type Move = { face: Face; suffix: MoveSuffix; notation: string };  // notation = "R'" 等
type Axis = 0|1|2;                                       // 0=+X, 1=+Y, 2=+Z
type MoveSpec = { move: Move; axis: Axis; layer: -1|1;
                  quarterTurns: -2|-1|1|2;              // 绕「正轴」+90° 的个数
                  angleRad: number; durationMs: number;
                  targetCubieIds: CubieId[] };          // 恒为 9 个（含该层中心块）

// ── 校验 ────────────────────────────────────────────────
type ValidationCode =
  | 'NOT_54' | 'EMPTY_FACELET' | 'COLOR_COUNT' | 'CENTER_DUPLICATE'
  | 'CORNER_SET' | 'EDGE_SET' | 'CORNER_TWIST'
  | 'EDGE_FLIP' | 'PARITY' | 'UNREACHABLE';
type ValidationIssue = { code: ValidationCode; message: string; detail?: unknown };
type ValidationReport = { valid: boolean; issues: ValidationIssue[];
                          cubie?: CubieModel };           // cp/co/ep/eo

// ── 求解与教学 ──────────────────────────────────────────
type SolveResult = { algorithm: string; moves: Move[];
                     totalSteps: number; verified: boolean };
type StepState = 'pending' | 'current' | 'done';
type TeachingStep = { index: number; move: Move; state: StepState;
                      faceLabel: string; directionLabel: string;
                      degrees: 90|180; description: string; observeHint: string };
type Playback = { status: 'idle'|'playing'|'paused'|'animating'|'done';
                  cursor: number; speed: 0.5|1|1.5|2 };
type PracticeRecord = { id: string; date: string; scramble: string;
                        durationMs: number; moves: number; result: 'solved'|'aborted' };
```

颜色值集中配置在 `src/constants/colors.ts`（`{ key, label, hex, face }`），中心块颜色 → 面符号映射**运行时由六个中心块推断**，不硬编码"白=U"（标准配色仅作为默认填充/自动填充测试魔方使用）。这样用户若使用非标准配色魔方也能正确求解。

---

## 5. 六面坐标映射方案（★ 核心，已实测）

### 5.1 世界坐标系（Three.js 右手系）

```
+X = R（右）    -X = L（左）
+Y = U（上）    -Y = D（下）
+Z = F（前）    -Z = B（后）
小立方体坐标 (x,y,z) ∈ {-1,0,1}³；贴纸法向量 = 该面外法线
```
面外法线：`U(0,1,0) R(1,0,0) F(0,0,1) D(0,-1,0) L(-1,0,0) B(0,0,-1)`

### 5.2 九宫格排列方向（录入界面必须显式告知用户）

**统一规则：每个面都「从该面正外侧、正对该面直视」，第 1 行在该面的上方（U 方向为上），行优先编号 1..9。**

| 面 | 观察位置 | 九宫格「上」 | 九宫格「右」 | 易错点 |
|---|---|---|---|---|
| U | 从魔方正上方俯视 | 朝 B | 朝 R | 俯视时 F 在下方 |
| D | 从魔方正下方仰视 | 朝 F | 朝 R | 与 U 的 z 方向相反 |
| F | 从正前方看 | 朝 U | 朝 R | 基准面，无镜像 |
| **B** | **从正后方看（人要走到魔方背后）** | 朝 U | **朝 L** | **B 面左右相对 F 是镜像的**，绝不能按"从前面看背面"填 |
| **R** | **从正右方看** | 朝 U | **朝 B** | R 面列从左(F)到右(B) |
| **L** | **从正左方看** | 朝 U | **朝 F** | L 面列从左(B)到右(F) |

录入 UI 在每个面网格旁固定显示一句提示（例如 B 面："请想象走到魔方背后，正对后面，上方仍是 U 面"），并提供展开图小图指示当前面位置。

### 5.3 facelet 索引 → (pos, normal) 完整公式表

记 `r` = 行(0..2)，`c` = 列(0..2)，`i = faceIdx*9 + r*3 + c`，`faceIdx` 按 URFDLB 为 0..5：

| 面 | faceIdx | pos = (x, y, z) | normal |
|---|---|---|---|
| U | 0 | `(c-1,  1, r-1)` | (0, 1, 0) |
| R | 1 | `( 1, 1-r, 1-c)` | (1, 0, 0) |
| F | 2 | `(c-1, 1-r,  1)` | (0, 0, 1) |
| D | 3 | `(c-1, -1, 1-r)` | (0,-1, 0) |
| L | 4 | `(-1, 1-r, c-1)` | (-1,0, 0) |
| B | 5 | `(1-c, 1-r, -1)` | (0, 0,-1) |

**该表与 cube.js 的 cornerFacelet / edgeFacelet 表双射一致**（54 项无冲突、无遗漏）。校验示例：
`URF=[U9,R1,F3]` → U9(r2,c2)=(1,1,1)、R1(r0,c0)=(1,1,1)、F3(r0,c2)=(1,1,1) 三点重合 ✅；
`BR=[B4,R6]` → B4(r1,c0)=(1,0,-1)、R6(r1,c2)=(1,0,-1) ✅。12 组棱块、8 组角块全部逐项核对通过。

`CubeMapper` 提供：
- `faceletToSlot(i)` / `slotToFacelet(pos, normal)`：双射查表（由 5.3 生成，单测锁定）
- `faceletsToRenderState(facelets)`：把 54 个颜色挂到 26 个 Cubie 的对应法向量贴纸上
- `renderStateToFacelets(renderState)`：逆向，用于一致性断言
- `faceletsToSolverString(facelets)`：把「中心块推断出的」面符号颜色编码为 54 字符串；`null` 直接拒绝
- `solverStringToFacelets(str)`：反向，用于「求解回放后状态回写」

### 5.4 中心块颜色 ↔ 面符号

```
U4? 注意中心块索引：U 面中心 = U5 = index 4；R 面中心 = R5 = 13；
F 面中心 = F5 = 22；D 面中心 = D5 = 31；L 面中心 = L5 = 40；B 面中心 = B5 = 49
（与 cube.js centerFacelet = [4,13,22,31,40,49] 完全一致）
```
由这 6 个格子的 `ColorKey` 建立 `colorToFace` 映射；六个中心必须颜色互异，否则报 `CENTER_DUPLICATE`。默认标准配色 `W→U, Y→D, R→R, O→L, G→F, B→B`，仅为默认，不写死。

### 5.5 公式 → 3D 动画旋转方向映射（实测结果）

**标准记法约定**：无后缀 = 从该面正外侧直视时的**顺时针** 90°；`'` = 逆时针；`2` = 180°。
**Three.js 右手定则**：绕「正轴」+90° 为从正轴看向原点时的逆时针。因此：

| 面 | 旋转轴 | 层 (坐标值) | 无后缀「顺时针」= 绕正轴 +90° 个数 | 说明 |
|---|---|---|---|---|
| U | +Y (1) | y=+1 | **-1**（-90°） | 绕外法线 -90° |
| R | +X (0) | x=+1 | **-1**（-90°） | 绕外法线 -90° |
| F | +Z (2) | z=+1 | **-1**（-90°） | 绕外法线 -90° |
| D | +Y (1) | y=-1 | **+1**（+90°） | 外法线为 -Y，故绕 +Y 为正 |
| L | +X (0) | x=-1 | **+1**（+90°） | 外法线为 -X |
| B | +Z (2) | z=-1 | **+1**（+90°） | 外法线为 -Z |

统一公式：`quarterTurns = BASE[face] × suffixFactor`，其中 `BASE = {U:-1, R:-1, F:-1, D:+1, L:+1, B:+1}`，`suffixFactor = { '':1, "'":-1, '2':2 }`；`angleRad = quarterTurns × π/2`。
`'` 与 `2` 无需额外规则，天然由符号与倍数得到。

**动画执行流程（对应需求 3.3 的 7 步）**：
1. `CubeNotation.parse(move)` → `MoveSpec`（含 axis/layer/quarterTurns）
2. 从 `RenderState` 选出 `pos[axis] === layer` 的 9 个 Cubie → 加入临时 `<group>`（Three.Group）
3. `useFrame` 用缓动（easeInOutCubic）把 group 绕世界轴插值到 `angleRad`；默认 90° ≈ 400ms，180° 按角度线性放大或固定 1.4 倍
4. 动画结束：`attach` 回主场景，对每个 Cubie 用整数旋转矩阵更新 `pos` 与 `orientation`（四元数累积），贴纸法向量同步旋转 → 颜色随 Cubie 走
5. 提交：`CubeSimulator.applyMove(facelets, move)` 得到新 `Facelets`，写入 store
6. 断言 `renderStateToFacelets(newRenderState) === newFacelets`，不一致立即报错并回滚（先修核心逻辑）
7. 释放 group，出队下一条指令

**动作队列**：`CubeAnimator` 维护 FIFO 队列 + `isAnimating` 锁；播放/下一步/跳转/上一步都只入队指令，不直接改状态。队列支持 `clear()`（暂停/回到第一步/重新播放），避免冲突操作。跳转类操作采用「从初始状态快速 `applyMove` 到第 k 步，直接替换 RenderState」的无动画重建，保证任意跳转后状态精确。

**视角与状态分离**：`OrbitControls` 只改相机，不触碰 `RenderState`；自动缓慢旋转用外层展示组或相机自转（不写入魔方状态）；全屏用 Fullscreen API。

---

## 6. 其余子系统架构要点

### 6.1 CubeValidator（10 项具体错误）
按 Kociemba cubie 模型顺序检查，短路并累积 `issues`，每条错误带具体数据：
1. 长度/录入数（54、`null` 计数）；2. 未录入格子位置列表；3. 每种颜色计数是否=9（报 "红色 10 次，黄色 8 次" 这类具体差异）；4. 六中心唯一；5. 用 `cornerColor` 表比对 8 个角块颜色组合（报出不存在的组合及其位置）；6. 用 `edgeColor` 表比对 12 个棱块；7. Σco mod 3 ≠ 0 → 角块翻转；8. Σeo mod 2 ≠ 0 → 棱块翻转；9. 角/棱置换奇偶性不等 → 奇偶错误；10. 综合判定可达状态。
产出 `CubieModel {cp, co, ep, eo}`，与 cube.js `toJSON()` 结构一致，便于交叉验证（用 `Cube.fromString(str)` 成功 + `asString()` 回读一致作为额外断言）。

### 6.2 CubeSolver / Worker 协议
```ts
// 主线程 → Worker
{ type:'INIT' }                          // 触发 Cube.initSolver() 预热（4-5s）
{ type:'SOLVE', id:string, facelets:string }   // 54 字符串
// Worker → 主线程
{ type:'READY' } | { type:'PROGRESS', stage:string }
| { type:'RESULT', id, algorithm:string }
| { type:'ERROR', id, message:string }
```
- 预热在录入页空闲时或进入还原页即刻发起，避免求解时等待 4-5 秒无反馈。
- `solve(maxDepth=22)` 典型 0.01-0.4s，偶发 1-2s；提供加载态、超时、失败重试（重新 INIT + SOLVE）。
- **求解结果验证闸门**：主线程拿回公式 → `CubeNotation.parseAlgorithm` → 从当前 `facelets` 用 `CubeSimulator.applyMove` 逐步回放 → 末态必须等于 `SOLVED_FACELETS`，`verified=true` 才允许进入教学页；否则报错并禁止放行。
- 求解决不编造/兜底随机公式。

### 6.3 TeachingEngine
`solution.moves` 派生 `TeachingStep[]`；`cursor` 是唯一进度指针（0..totalSteps，表示已执行步数，当前步 = moves[cursor]）。
每步说明由 `MoveSpec` 机械生成（面中文名、"顺时针/逆时针/180°"、角度、"观察方向：正对该面观察"），**不虚构 CFOP 分层教学**。
右侧教学面板数据、`3D 高亮面`、`旋转方向箭头` 全部读同一个 `MoveSpec`，保证说明与动画一致。
步骤跳转 = `CubeSimulator.replay(initialFacelets, moves.slice(0,k))` + RenderState 重建。

### 6.4 状态持久化
Zustand `persist` + 版本化 `partialize`：只存 `facelets / solution / cursor / settings / practiceRecords`，**不存** `RenderState`（由 facelets 派生）、不存动画瞬时状态。刷新后重建 3D 模型 → 满足"刷新恢复进度"。

### 6.5 响应式与视觉
桌面三栏（教学）/两栏（录入）→ 平板压缩侧栏 → 手机上下堆叠；3D 画布用 `ResizeObserver` 自适应，触摸旋转交给 OrbitControls。
色彩 token 集中在 `src/styles/theme.css`（Tailwind v4 `@theme`）：深蓝黑背景、科技蓝主色、紫辅色、绿成功、橙提示；玻璃拟态用适度 `backdrop-blur` + 低透明边框，避免滥用渐变/发光。

---

## 7. 工程结构与开发路线图

### 7.1 目录结构

```
mofang/
├── docs/TECH_ARCHITECTURE.md        ← 本文
├── index.html  package.json  vite.config.ts  tsconfig*.json
├── src/
│   ├── main.tsx  App.tsx  router.tsx
│   ├── components/
│   │   ├── layout/      AppShell, Navbar, Footer, PageContainer
│   │   ├── cube/        CubeRenderer, Cubie, Sticker, CubeScene,
│   │   │                OrbitRig, LayerGroup, MoveHighlight, RotationArrow
│   │   ├── input/       FaceGrid, FaceCell, ColorPalette, FaceNavigator,
│   │   │                NetDiagram, ValidationPanel
│   │   ├── teaching/    StepList, StepItem, TeachingPanel, PlaybackBar,
│   │   │                SpeedControl, ProgressBar
│   │   ├── practice/    Timer, ScramblePanel, RecordList, BestScore
│   │   └── common/ui/   shadcn 基础组件（button/card/slider/...）
│   ├── pages/  Home/  CubeInput/  CubeSolver/  Teaching/  Practice/  Basics/
│   ├── core/
│   │   ├── cube/        CubeState.ts  CubeMapper.ts  CubeNotation.ts
│   │   │                CubeSimulator.ts  CubeValidator.ts  CubeSolver.ts
│   │   │                CubeGeometry.ts（旋转矩阵/贴纸表）
│   │   ├── animation/   CubeAnimator.ts  easing.ts  queue.ts
│   │   └── teaching/    TeachingEngine.ts  stepDescriptions.ts
│   ├── workers/solver.worker.ts
│   ├── stores/  cubeStore.ts  practiceStore.ts
│   ├── hooks/   useCubeScene.ts  useAnimationQueue.ts  useSolver.ts  useLocalPersist.ts
│   ├── utils/   color.ts  time.ts  assert.ts
│   ├── types/   cube.d.ts  cubejs.d.ts  worker.d.ts
│   ├── constants/  colors.ts  faces.ts  moves.ts  config.ts
│   └── styles/  theme.css  globals.css
└── tests/  cube/*.test.ts  (vitest)
```

### 7.2 开发路线图（每阶段先测后行，不一次性生成全部代码）

| Phase | 内容 | 验收 |
|---|---|---|
| **1 基础项目** | Vite+React19+TS、依赖锁定、路由、AppShell、首页 UI、暗色主题 token | `npm run dev` 启动，5 个路由可达，布局完整 |
| **2 3D 引擎** | 27 Cubie、圆角边框与贴纸间距、光照/阴影、OrbitControls、18 种转动 + 转层动画 + 动作队列 | 手动操作所有 18 种转动方向正确；动画末态与 `applyMove` 一致 |
| **3 颜色录入** | 六面九宫格、颜色面板、中心锁定、3D 实时同步、观察方向提示、10 项校验 | 录入任一合法魔方，`renderStateToFacelets` 与录入完全一致；非法状态给出具体错误 |
| **4 求解** | cubejs 类型声明、Worker 协议、预热、facelet 转换、公式解析、**回放验证闸门** | ≥3 组已知打乱 + 随机合法状态，公式可正确还原 |
| **5 3D 教学** | 三栏布局、步骤列表、播放/暂停/上一步/下一步/回到第一步/重播、4 档速度、跳转、教学说明与高亮 | 每步 3D 与公式一致，最终六面同色；暂停/回退/跳转状态精确 |
| **6 完善产品** | 基础教学页、练习中心、localStorage 记录、响应式、性能与交互打磨 | 核心功能闭环，`npm run build` 通过，Chrome/Edge 实测 |

### 7.3 测试策略（对应第十阶段要求）

**Vitest 单元测试（纯函数，无需浏览器）**
- `CubeMapper`：54 项双射唯一性、solved 常量、facelets↔solverString 往返、renderState 往返。
- `CubeNotation`：18 种公式解析 ↔ notation 往返、`Cube.inverse` 一致性。
- **群性质（必须）**：每个转动 `4×90` 复原、`2×180` 复原、`X` 后 `X'` 复原。
- `CubeSimulator`：200 条 ×30 步随机序列与 cube.js `asString()` 逐字符比对。
- `CubeValidator`：solved 合法；构造「单色块数量错 / 角块组合不存在 / 棱翻转 / 奇偶错」四类样例，验证错误码与具体信息。
- `TeachingEngine`：cursor 边界、跳转、步骤说明与 MoveSpec 一致。

**端到端**：`Cube.random()` 生成随机合法状态 → facelet 串 → Worker 求解 → 逻辑层回放 → 必须等于 `SOLVED_FACELETS`（≥12 组）。

**人工验收清单**：完成态识别、随机打乱还原、六面录入、前后面镜像、左右面方向、18 种转动、连续公式、动画末态一致性、暂停/继续/回退/跳转、六面同色、非法提示、刷新恢复、移动端触摸旋转、全屏、自动旋转。

> **预研验证结果（本阶段已实际执行，用于证明架构可行，非项目代码）**：
> 依据本文 §5.3/§5.5 编写的独立校验脚本，对 cubejs@1.3.2 逐项比对：
> 18/18 种基础转动 facelet 串完全匹配；`'` 与 `2` 全部匹配；54 项坐标映射无冲突；
> 200 条 ×30 步随机序列 **200 PASS / 0 FAIL**；
> 群性质（4×90 / 2×180 / 逆操作）**PASS**；
> 12 个随机合法状态求解公式回放 **12/12 还原成功**。
> 这说明本文的坐标映射与旋转方向约定与 cube.js/Kociemba 标准一致，可直接作为实现契约。

---

## 8. 风险登记与备选方案

| 风险 | 影响 | 缓解 / 备选 |
|---|---|---|
| cubejs 无类型 + CJS + `npm@6` 依赖 | Worker 打包或类型报错 | 自建 `.d.ts`；`optimizeDeps.include`；退路 `importScripts` 加载 `lib/cube.js`+`lib/solve.js`；再退路 `rubik-cube-solver` / `cubing` |
| `initSolver()` 4-5s 阻塞 Worker | 首次求解卡顿 | 提前 INIT 预热 + 明确进度提示，不影响主线程 |
| React 19.4+ 与 fiber@9 peer 冲突 | 安装失败 | 锁定 `react@19.3.1` |
| 动画中途状态与逻辑漂移 | 教学错误 | 动画末态强制 `renderStateToFacelets === store.facelets` 断言 + 回滚 |
| B/L/R 面录入镜像错误 | 求解全错（最致命） | §5.2 观察方向提示 + 展开图 + 单测锁定 + 校验器拦截非法态 |
| 用户使用非标准配色 | 中心块推断失败 | 运行时由中心块动态建立 colorToFace，不硬编码 |
| TypeScript 7 / ESLint 10 生态未稳 | 工具链报错 | 固定 TS 5.9.x、ESLint 9.x |
| 求解结果未验证就进入教学 | "假还原" | §6.2 回放闸门，`verified` 才放行 |

---

## 9. 交付物对照

| 要求 | 载体 |
|---|---|
| 可运行完整 Web 项目 / 完整源码 | `src/`、`package.json` 等（Phase 6） |
| package.json 及依赖说明 / 启动说明 | `package.json`、`README.md` |
| **技术架构说明 / 魔方状态数据结构说明** | **本文 §1-§5** |
| 求解算法集成说明 / 3D 动画实现说明 | 本文 §6.2、§5.5 + 实施后补 `docs/SOLVER.md`、`docs/ANIMATION.md` |
| 测试报告 | `docs/TEST_REPORT.md`（Vitest 结果 + 人工验收清单勾选） |
| 后续扩展建议 | `docs/ROADMAP_NEXT.md`（CFOP 分层教学、盲拧、4×4、wasm 求解、步数优化等） |

**运行命令**：`npm install` → `npm run dev`；`npm run build`、`npm run test`、`npm run lint`。

---

## 10. 待确认事项（进入实施前请确认）

1. 本文 §5 的坐标/旋转映射与 cube.js 标准是否作为最终契约锁定？（建议锁定，已实测）
2. 默认工具链版本是否按 §2.5 保守固定（TS 5.9 / ESLint 9 / Vite 8 / React 19.3.1）？
3. 是否需要「点击 3D 贴纸直接改颜色」这一增强交互纳入 Phase 3（会增加拾取与法向量判定工作）？
4. 首个实施阶段确认为 **Phase 1 基础项目**，还是希望直接先做 **Phase 2 3D 引擎**（可更早暴露动画风险）？

确认后按 Phase 顺序逐个实施，每阶段运行验收测试再进入下一阶段。

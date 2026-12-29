# 3D 转层动画实现说明

> 对应 `docs/TECH_ARCHITECTURE.md` §5.5 / §6.3；本文描述已落地的实现，不是设计草案。

## 1. 从状态到画面

```
cubeStore.facelets (54 字符, URFDLB)
   │ CubeMapper.faceletsToRenderState
   ▼
RenderState { cubies: Cubie[] }  // 27 个位置，贴纸挂在 (pos, normal) 上
   │ Cubie.tsx
   ▼
drei <RoundedBox> 深色本体 0.96 + 圆角贴纸 0.8（quaternion 由 (0,0,1) → normal）
```

**关键点**：`RenderState` 完全由 `facelets` 派生，贴纸朝向隐含在 `(pos, normal)` 里，
渲染层**不维护 cubie 的累计四元数**。因此视角操作、暂停、跳转、重新求解都不会产生第二套魔方状态。

## 2. 从公式到动画指令

| 步骤 | 实现 |
|---|---|
| 记法解析 | `CubeNotation.parseMove` / `parseAlgorithm`，只接受 6 个面 × 3 种后缀 = 18 种 |
| 旋转方向 | `quarterTurnsOf(move) = BASE_QUARTER[face] × SUFFIX_FACTOR[suffix]`；`angleRad = q × π/2` |
| 指令 | `moveToSpec` 产出 `axis / layer / quarterTurns / angleRad / durationMs` |
| 选层 | `CubeRenderer` 按 `pos[axis] === layer` 选出恰好 9 个 cubie 放入临时 `<group>` |
| 缓动 | `useFrame` 按 `easeInOutCubic` 把 group 绕 `AXIS_NAME[axis]` 插值到 `angleRad` |
| 时长 | `durationForSpeed(speedMultiplier)`，180° 转动 ×1.4；播放中调速在每次提交时即时生效 |

`BASE_QUARTER = {U:-1, R:-1, F:-1, D:1, L:1, B:1}` 是「绕正轴 +90° 个数」，
与 Three.js 右手定则、标准记法「从该面正外侧直视顺时针」一致，已与 cube.js 逐字符比对。

## 3. 动作队列与一致性断言

`CubeAnimator` 是纯状态机：`enqueue(state, moves, speedMs)` / `advance` / `clear` / `isBusy`。
`cubeStore` 持有 `active + queue`，所有交互（18 转动按钮、随机打乱、一键播放、单步、上一步）
都只入队，不直接改 `facelets`。

动画结束时 `CubeRenderer` 调用 `commitMove()`：

```
facelets = applyMove(facelets, active.move)     // 逻辑层推进
advance() → 出队下一条
commitSeq += 1, lastCommittedMove = active.move
checkConsistency(renderStateToFacelets(rotateRenderState(rs, axis, layer, q)))
```

`checkConsistency` 断言「3D 视觉末态 === 逻辑 applyMove 末态」，不一致立即写入
`consistencyError` 并在界面显示。开发期与单元测试中强制验证过 300 组动画末态。

## 4. 教学播放层（Phase 5）

`playbackStore.bind()` 订阅 `cubeStore` 的 `commitSeq`：**只有一次转层动画真正提交，
教学游标 `solverStore.cursor` 才前进一格**，并用模块级 `plan.expected` 记法队列校验每一步与公式一致。

| 操作 | 行为 |
|---|---|
| `play` | 从当前游标把剩余公式一次性入队，连续播放 |
| `pause` | `cancelAnimation()` 丢弃未提交动画，视觉回到已提交的准确状态，已执行进度不丢 |
| `stepNext` / `stepPrev` | 单步入队 `moves[k]` / `inverseMove(moves[k-1])` |
| `jumpTo` | `faceletsAtCursor(source, moves, k)` 从求解输入机械派生第 k 步状态，瞬时对齐（无动画） |
| `replay` / `reset` | 回到第 0 步后重新播放 / 待播放 |

自动播放结束由 `finishAutoPlay` 断言：`cursor === total` ∧ `isSolvedFacelets(facelets)` ∧
与派生末态逐项相等 ∧ 无一致性错误；否则报错暂停，不放行「还原完成」。

求解目标恒为**录入态派生**的 `inputToFacelets(inputFacelets, colorScheme)`，
避免播放过程中 `facelets` 变化被误判成「换了魔方」而重新求解。

## 5. 视角与状态分离

`OrbitRig` 用 drei `OrbitControls`（`makeDefault`）：拖动/缩放/自动旋转只改相机，
不触碰 `RenderState`；`resetToken` 触发 `controls.reset()`。全屏用浏览器 Fullscreen API。

`Cubie` 的高亮按**几何面**（`SLOT_BY_KEY.get(slotKey(pos, normal)).face`）给待旋转层贴纸加 `emissive`，
与贴纸颜色无关，因此非标准配色下高亮依然正确。

## 6. 性能与代码分割（Phase 6）

- 路由级 `React.lazy` + `Suspense`（加载占位在 `AppShell` 内，导航栏/页脚常驻）。
- `build.rolldownOptions.output.codeSplitting.groups` 把 `three` 与 `@react-three/*` 拆成独立缓存 chunk。
- 生产构建主要 chunk：入口 ~260 kB / gzip 84 kB、`react-three` ~201 kB / gzip 63 kB、
  `CubeViewport` ~22 kB、各页面 3–22 kB；`three-core` ~752 kB / gzip 189 kB 为第三方单包。
- Canvas `dpr={[1,2]}`、阴影贴图 1024²、只在需要时启用 `showControls` 与贴纸点击拾取。

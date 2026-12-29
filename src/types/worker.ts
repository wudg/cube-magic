/**
 * 求解 Worker 消息协议（对应 docs/TECH_ARCHITECTURE.md §6.2）
 * 主线程 ↔ Worker 之间只传递字符串与 id，不传递可变魔方状态对象。
 */

export interface InitRequest {
  type: 'INIT';
}

export interface SolveRequest {
  type: 'SOLVE';
  /** 请求 id，用于把异步结果与具体请求配对（重试/超时后丢弃旧结果） */
  id: string;
  /** 54 字符 facelet 串，面序 URFDLB */
  facelets: string;
  maxDepth?: number;
}

export type SolverRequest = InitRequest | SolveRequest;

export interface ReadyResponse {
  type: 'READY';
}

export interface ProgressResponse {
  type: 'PROGRESS';
  stage: string;
}

export interface ResultResponse {
  type: 'RESULT';
  id: string;
  algorithm: string;
}

export interface ErrorResponse {
  type: 'ERROR';
  /** INIT 阶段的全局错误用空串 */
  id: string;
  message: string;
}

export type SolverResponse = ReadyResponse | ProgressResponse | ResultResponse | ErrorResponse;

/** INIT 预热的默认超时（cube.js initSolver 约 4-5s；首次冷启动 / 低性能设备留足余量） */
export const INIT_TIMEOUT_MS = 60_000;
/** 单次求解的超时（含偶发 1-2s 长搜索） */
export const SOLVE_TIMEOUT_MS = 20_000;

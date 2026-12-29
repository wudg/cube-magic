/**
 * cubejs@1.3.2 的最小类型声明（官方包为 CoffeeScript 编译的 CommonJS，无 .d.ts）。
 * 只声明项目实际会用到的 API，不假设不存在的功能。
 */
declare module 'cubejs' {
  export interface CubeJSON {
    cp: number[];
    co: number[];
    ep: number[];
    eo: number[];
  }

  export default class Cube {
    constructor(other?: Cube | CubeJSON);

    static fromString(str: string): Cube;
    static random(): Cube;
    static inverse(algorithm: string | number[] | number): string | number[] | number;
    static initSolver(): void;
    static scramble(): string;

    init(state: Cube | CubeJSON): void;
    identity(): void;
    toJSON(): CubeJSON;
    asString(): string;
    clone(): Cube;
    randomize(): void;
    isSolved(): boolean;
    move(algorithm: string | number[] | number): void;
    solve(maxDepth?: number): string;
  }
}

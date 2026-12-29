import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // cubejs 是 CommonJS，且只在 Worker / 测试里被 import，不会被入口扫描发现，需显式预构建
  optimizeDeps: {
    include: ['cubejs'],
  },
  worker: {
    format: 'es',
  },
  build: {
    // three-core 是 Three.js 单包（约 752 kB min / 189 kB gzip），已无法按源码再细分；
    // 其余 chunk 均在 260 kB 以下，故把告警线设到 800 kB 以免掩盖真实回归。
    chunkSizeWarningLimit: 800,
    // Phase 6 性能：把 Three.js 与 R3F/drei 拆成独立缓存 chunk，避免单一 1MB+ 大包
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /node_modules[\\/]three[\\/]/ },
            { name: 'react-three', test: /node_modules[\\/]@react-three[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Cube.initSolver() 预计算约 4-5s，端到端求解测试需要更长超时
    testTimeout: 60_000,
  },
});

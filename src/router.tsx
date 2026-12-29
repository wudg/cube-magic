import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ROUTES } from '@/constants/config';
import { NotFound } from '@/pages/NotFound';

/**
 * 路由级代码分割（Phase 6）：页面按需加载，Three.js / drei 等重依赖
 * 由构建工具自动落到共享异步 chunk，首屏只需 React + 布局壳。
 */
const Home = lazy(() => import('@/pages/Home').then((m) => ({ default: m.Home })));
const Lab = lazy(() => import('@/pages/Lab').then((m) => ({ default: m.Lab })));
const CubeInput = lazy(() => import('@/pages/CubeInput').then((m) => ({ default: m.CubeInput })));
const CubeSolver = lazy(() => import('@/pages/CubeSolver').then((m) => ({ default: m.CubeSolver })));
const Basics = lazy(() => import('@/pages/Basics').then((m) => ({ default: m.Basics })));
const Practice = lazy(() => import('@/pages/Practice').then((m) => ({ default: m.Practice })));

const path = (p: string) => p.replace(/^\//, '');

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Home />} />
          <Route path={path(ROUTES.lab)} element={<Lab />} />
          <Route path={path(ROUTES.input)} element={<CubeInput />} />
          <Route path={path(ROUTES.solve)} element={<CubeSolver />} />
          <Route path={path(ROUTES.basics)} element={<Basics />} />
          <Route path={path(ROUTES.practice)} element={<Practice />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { PageLoading } from '@/components/common/PageLoading';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

export function AppShell() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div aria-hidden className="app-backdrop pointer-events-none absolute inset-0" />
      <Navbar />
      <main className="relative flex-1">
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

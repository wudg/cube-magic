import { Link } from 'react-router-dom';
import { NAV_ITEMS, ROUTES, SITE } from '@/constants/config';
import { CubeLogo } from './CubeLogo';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border/70 bg-background-soft/60">
      <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-5 py-10 sm:px-8 md:grid-cols-[1fr_auto]">
        <div>
          <Link to={ROUTES.home} className="flex items-center gap-3">
            <CubeLogo size={28} />
            <span className="text-sm font-medium">{SITE.name}</span>
          </Link>
          <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted-foreground">
            {SITE.slogan} 纯前端运行，不需要注册，不需要后端服务。
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 self-start text-[13px]" aria-label="页脚导航">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="text-muted-foreground transition-colors hover:text-primary-soft"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-border/60 py-4 text-center text-[11px] text-muted-foreground">
        {SITE.phase} · 六个阶段核心功能已全部实现，所有计算均在本地浏览器完成
      </div>
    </footer>
  );
}

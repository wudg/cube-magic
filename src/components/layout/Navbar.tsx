import { NavLink, Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { NAV_ITEMS, ROUTES, SITE } from '@/constants/config';
import { Badge } from '@/components/common/ui/Badge';
import { ButtonLink } from '@/components/common/ui/Button';
import { CubeLogo } from './CubeLogo';

export function Navbar() {
  return (
    <header className="glass sticky top-0 z-30 border-b border-border/80">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-6 px-5 sm:px-8">
        <Link to={ROUTES.home} className="flex shrink-0 items-center gap-3">
          <CubeLogo />
          <span className="flex flex-col leading-tight">
            <span className="text-[15px] font-medium tracking-wide text-foreground">{SITE.name}</span>
            <span className="hidden text-[10px] tracking-[0.18em] text-muted-foreground uppercase sm:block">
              {SITE.nameEn}
            </span>
          </span>
        </Link>

        <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="主导航">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === ROUTES.home}
              className={({ isActive }) =>
                [
                  'rounded-[var(--radius-control)] px-3.5 py-2 text-[13px] transition-colors duration-200',
                  isActive
                    ? 'bg-primary/10 font-medium text-primary-soft'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                ].join(' ')
              }
            >
              {item.label}
              {item.phase && <span className="ml-1.5 text-[10px] opacity-60">{item.phase}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3 md:ml-0">
          <div className="hidden lg:block">
            <Badge tone="primary">{SITE.phase}</Badge>
          </div>
          <ButtonLink to={ROUTES.input} size="sm">
            开始还原 <ArrowUpRight size={15} />
          </ButtonLink>
        </div>
      </div>

      <nav
        className="flex gap-1 overflow-x-auto border-t border-border/60 px-4 py-2 md:hidden"
        aria-label="移动端导航"
      >
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === ROUTES.home}
            className={({ isActive }) =>
              [
                'shrink-0 rounded-[var(--radius-control)] px-3 py-1.5 text-xs transition-colors duration-200',
                isActive
                  ? 'bg-primary/10 font-medium text-primary-soft'
                  : 'text-muted-foreground',
              ].join(' ')
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

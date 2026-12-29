import type { ReactNode } from 'react';
import { Badge } from '@/components/common/ui/Badge';

export function PageContainer({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-[1200px] px-5 sm:px-8 ${className}`}>{children}</div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  phase,
}: {
  eyebrow: string;
  title: string;
  description: string;
  phase?: string;
}) {
  return (
    <div className="mb-8 border-b border-border/70 pb-7">
      <div className="mb-3 flex items-center gap-3">
        <span className="text-[11px] font-medium tracking-[0.2em] text-primary-soft uppercase">
          {eyebrow}
        </span>
        {phase && <Badge tone="primary">{phase}</Badge>}
      </div>
      <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}

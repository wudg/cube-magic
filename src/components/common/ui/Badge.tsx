import type { ReactNode } from 'react';

type Tone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

const TONES: Record<Tone, string> = {
  primary: 'text-primary-soft bg-primary/10 border-primary/30',
  accent: 'text-accent bg-accent/10 border-accent/30',
  success: 'text-success bg-success/10 border-success/30',
  warning: 'text-warning bg-warning/10 border-warning/30',
  danger: 'text-danger bg-danger/10 border-danger/30',
  neutral: 'text-muted-foreground bg-muted border-border',
};

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none tracking-wide ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-foreground hover:bg-primary-soft border border-primary/60 shadow-[0_4px_18px_-8px_var(--color-primary)]',
  secondary: 'bg-card-raised text-foreground hover:bg-muted border border-border',
  outline: 'bg-transparent text-primary-soft hover:bg-primary/10 border border-primary/45',
  ghost:
    'bg-transparent text-muted-foreground hover:text-foreground hover:bg-muted border border-transparent',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-[15px] gap-2.5',
};

export function buttonStyles(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  return [
    'inline-flex items-center justify-center rounded-[var(--radius-control)] font-medium',
    'transition-[background-color,color,border-color,transform] duration-200',
    'active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45',
    'cursor-pointer select-none whitespace-nowrap',
    VARIANTS[variant],
    SIZES[size],
  ].join(' ');
}

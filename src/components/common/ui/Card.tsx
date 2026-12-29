import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  glass?: boolean;
}

export function Card({ children, glass = false, className = '', ...props }: CardProps) {
  return (
    <div
      className={`rounded-[var(--radius-card)] ${glass ? 'glass' : 'panel'} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

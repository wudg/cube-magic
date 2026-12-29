import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { buttonStyles } from './buttonStyles';
import type { ButtonSize, ButtonVariant } from './buttonStyles';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({ variant, size, className = '', children, ...props }: ButtonProps) {
  return (
    <button className={`${buttonStyles(variant, size)} ${className}`} {...props}>
      {children}
    </button>
  );
}

interface ButtonLinkProps {
  to: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

export function ButtonLink({ to, variant, size, className = '', children }: ButtonLinkProps) {
  return (
    <Link to={to} className={`${buttonStyles(variant, size)} ${className}`}>
      {children}
    </Link>
  );
}

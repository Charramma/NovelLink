import { clsx } from 'clsx';
import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  iconOnly?: boolean;
};

const variants: Record<Variant, string> = {
  primary:
    'bg-[#1d1d1f] text-white shadow-[0_1px_2px_rgba(15,23,42,0.14)] hover:bg-[#3a3a3c]',
  secondary:
    'border border-[#d6d6dc] bg-white text-[#3a3a3c] hover:border-[#c9c9d0] hover:bg-[#f6f6f8]',
  ghost: 'text-[#5f6368] hover:bg-black/[0.05] hover:text-[#1d1d1f]',
  danger: 'bg-[#d92d20] text-white shadow-[0_1px_2px_rgba(15,23,42,0.14)] hover:bg-[#b42318]',
};

const sizes: Record<Size, string> = {
  sm: 'h-8 gap-1.5 rounded-[8px] px-3 text-[13px]',
  md: 'h-9 gap-2 rounded-[9px] px-3.5 text-[13px]',
};

const iconSizes: Record<Size, string> = {
  sm: 'h-8 w-8',
  md: 'h-9 w-9',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  iconOnly = false,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      aria-label={props['aria-label'] ?? (iconOnly ? props.title : undefined)}
      className={clsx(
        'inline-flex select-none items-center justify-center whitespace-nowrap font-medium transition-[background-color,box-shadow,color,border-color] duration-150',
        'active:brightness-[0.97]',
        'disabled:pointer-events-none disabled:opacity-40',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d1d1f]/25 focus-visible:ring-offset-1',
        iconOnly ? clsx(iconSizes[size], 'px-0') : sizes[size],
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

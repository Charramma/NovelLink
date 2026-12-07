import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from './Button';

export type MenuItem = {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
};

type MenuProps = {
  label: string;
  icon?: ReactNode;
  items: MenuItem[];
  align?: 'left' | 'right';
  variant?: 'primary' | 'secondary';
};

export function Menu({ label, icon, items, align = 'right', variant = 'secondary' }: MenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <Button
        variant={variant}
        size="sm"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {icon}
        {label}
        <ChevronDown
          className={clsx(
            'h-3.5 w-3.5 text-[#8a8f98] transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </Button>
      {open ? (
        <div
          className={clsx(
            'menu-in absolute z-40 mt-2 min-w-48 rounded-[10px] border border-[#e5e5ea] bg-white p-1',
            'shadow-[0_12px_34px_-12px_rgba(15,23,42,0.32)]',
            align === 'right' ? 'right-0' : 'left-0',
          )}
          role="menu"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
              className={clsx(
                'flex h-8 w-full items-center gap-2 rounded-[6px] px-2.5 text-left text-[13px] transition-colors',
                'focus-visible:outline-none focus-visible:bg-[#f0f0f3]',
                'disabled:pointer-events-none disabled:opacity-40',
                item.danger
                  ? 'text-[#d92d20] hover:bg-[#fef2f2]'
                  : 'text-[#3a3a3c] hover:bg-[#f5f5f7]',
              )}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

'use client';

import * as React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

// ============== PixelButton ==============
type PixelButtonProps = Omit<HTMLMotionProps<'button'>, 'ref'> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  pixelShadow?: boolean;
};

const variantClasses: Record<string, string> = {
  primary: 'bg-primary text-primary-foreground',
  secondary: 'bg-secondary text-secondary-foreground',
  ghost: 'bg-transparent hover:bg-secondary/60 text-foreground border-2 border-transparent hover:border-foreground/40',
  accent: 'bg-accent text-accent-foreground',
  danger: 'bg-destructive text-destructive-foreground',
  success: 'bg-success text-success-foreground',
};

const sizeClasses: Record<string, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
  icon: 'h-10 w-10',
};

export const PixelButton = React.forwardRef<HTMLButtonElement, PixelButtonProps>(
  (
    { className, variant = 'primary', size = 'md', pixelShadow = true, children, style, ...props },
    ref,
  ) => {
    return (
      <motion.button
        ref={ref}
        whileHover={{ y: -2 }}
        whileTap={{ y: 1, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 600, damping: 20 }}
        className={cn(
          'font-btn font-semibold rounded-md inline-flex items-center justify-center gap-2 select-none cursor-pointer',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
          'transition-colors',
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        style={{
          boxShadow: pixelShadow
            ? '3px 3px 0 0 hsl(var(--shadow-color) / 0.5)'
            : undefined,
          border: '2px solid hsl(var(--foreground))',
          ...style,
        }}
        {...props}
      >
        {children}
      </motion.button>
    );
  },
);
PixelButton.displayName = 'PixelButton';

// ============== PixelCard ==============
type PixelCardProps = Omit<HTMLMotionProps<'div'>, 'ref'> & {
  hoverable?: boolean;
};

export const PixelCard = React.forwardRef<HTMLDivElement, PixelCardProps>(
  ({ className, hoverable = false, children, style, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        whileHover={hoverable ? { y: -4 } : undefined}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        className={cn(
          'bg-card text-card-foreground relative rounded-md',
          className,
        )}
        style={{
          border: '2px solid hsl(var(--foreground))',
          boxShadow: '4px 4px 0 0 hsl(var(--shadow-color) / 0.45)',
          ...style,
        }}
        {...props}
      >
        {children}
      </motion.div>
    );
  },
);
PixelCard.displayName = 'PixelCard';

// ============== InventoryPanel ==============
type InventoryPanelProps = Omit<HTMLMotionProps<'div'>, 'ref'> & {
  title?: string;
  icon?: React.ReactNode;
  subtitle?: string;
};

export const InventoryPanel = React.forwardRef<HTMLDivElement, InventoryPanelProps>(
  ({ className, title, icon, subtitle, children, style, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        className={cn('inventory-panel relative rounded-md', className)}
        style={style}
        {...props}
      >
        {(title || icon) && (
          <div
            className="flex items-center justify-between gap-2 px-3 py-2 border-b-2"
            style={{ borderColor: 'hsl(var(--foreground))' }}
          >
            <div className="flex items-center gap-2">
              {icon}
              {title && (
                <span className="font-pixel text-sm uppercase tracking-wide">
                  {title}
                </span>
              )}
            </div>
            {subtitle && (
              <span className="text-xs text-muted-foreground font-pixel">
                {subtitle}
              </span>
            )}
          </div>
        )}
        <div className="p-3">{children as React.ReactNode}</div>
      </motion.div>
    );
  },
);
InventoryPanel.displayName = 'InventoryPanel';

// ============== SlotGrid ==============
export function SlotGrid({
  children,
  cols = 5,
  className,
}: {
  children?: React.ReactNode;
  cols?: number;
  className?: string;
}) {
  return (
    <div
      className={cn('grid gap-2', className)}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {children}
    </div>
  );
}

export function Slot({
  children,
  active,
  onClick,
  className,
  title,
}: {
  children?: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  className?: string;
  title?: string;
}) {
  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      title={title}
      className={cn(
        'slot relative flex items-center justify-center text-foreground',
        active && 'ring-2 ring-primary',
        className,
      )}
    >
      {children}
    </motion.button>
  );
}

// ============== Badge ==============
export function PixelBadge({
  children,
  color = 'bg-secondary text-secondary-foreground',
  className,
  size = 'sm',
}: {
  children: React.ReactNode;
  color?: string;
  className?: string;
  size?: 'xs' | 'sm' | 'md';
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-pixel rounded',
        size === 'xs' && 'px-1.5 py-0.5 text-[10px]',
        size === 'sm' && 'px-2 py-0.5 text-xs',
        size === 'md' && 'px-3 py-1 text-sm',
        color,
        className,
      )}
      style={{ border: '1.5px solid hsl(var(--foreground))' }}
    >
      {children}
    </span>
  );
}

// ============== Modal ==============
type ModalProps = {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  icon?: React.ReactNode;
  className?: string;
};

export function PixelModal({
  open,
  onClose,
  children,
  title,
  icon,
  className,
}: ModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        className="absolute inset-0 bg-black/50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        initial={{ scale: 0.8, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 10 }}
        transition={{ type: 'spring', stiffness: 400, damping: 22 }}
        className={cn(
          'relative bg-card text-card-foreground rounded-md max-w-lg w-full max-h-[85vh] overflow-hidden',
          className,
        )}
        style={{
          border: '3px solid hsl(var(--foreground))',
          boxShadow: '6px 6px 0 0 hsl(var(--shadow-color) / 0.6)',
        }}
      >
        {(title || icon) && (
          <div
            className="flex items-center justify-between gap-2 px-4 py-3 border-b-2"
            style={{ borderColor: 'hsl(var(--foreground))' }}
          >
            <div className="flex items-center gap-2">
              {icon}
              {title && (
                <span className="font-heading font-semibold text-lg">
                  {title}
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              className="hover:bg-muted rounded p-1 font-pixel text-xs"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        )}
        <div className="p-4 overflow-y-auto pixel-scroll max-h-[80vh]">
          {children}
        </div>
      </motion.div>
    </div>
  );
}

// ============== Drawer ==============
export function PixelDrawer({
  open,
  onClose,
  children,
  title,
  side = 'right',
  width = 'max-w-md',
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  side?: 'left' | 'right';
  width?: string;
}) {
  if (!open) return null;
  const x = side === 'right' ? '100%' : '-100%';
  return (
    <div className="fixed inset-0 z-50">
      <motion.div
        className="absolute inset-0 bg-black/50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        initial={{ x }}
        animate={{ x: 0 }}
        exit={{ x }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className={cn(
          'absolute top-0 bottom-0 bg-card text-card-foreground flex flex-col',
          side === 'right' ? 'right-0' : 'left-0',
          width,
        )}
        style={{
          border: '3px solid hsl(var(--foreground))',
        }}
      >
        {title && (
          <div
            className="flex items-center justify-between px-4 py-3 border-b-2"
            style={{ borderColor: 'hsl(var(--foreground))' }}
          >
            <span className="font-heading font-semibold text-lg">{title}</span>
            <button
              onClick={onClose}
              className="hover:bg-muted rounded p-1 font-pixel"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        )}
        <div className="overflow-y-auto pixel-scroll flex-1 p-4">{children}</div>
      </motion.div>
    </div>
  );
}

// ============== Empty state ==============
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'flex flex-col items-center justify-center text-center py-12 px-6 rounded-md',
        className,
      )}
    >
      {icon && (
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          className="mb-4 opacity-70"
        >
          {icon}
        </motion.div>
      )}
      <h3 className="font-heading font-semibold text-lg mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-muted-foreground max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
}

// ============== Progress bar ==============
export function PixelProgress({
  value,
  max = 100,
  color = 'bg-primary',
  height = 'h-3',
  className,
  showValue = false,
}: {
  value: number;
  max?: number;
  color?: string;
  height?: string;
  className?: string;
  showValue?: boolean;
}) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div
      className={cn('relative w-full bg-secondary', height, className)}
      style={{ border: '2px solid hsl(var(--foreground))', borderRadius: 4 }}
    >
      <motion.div
        initial={{ width: 0 }}
        whileInView={{ width: `${pct}%` }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className={cn('h-full', color)}
        style={{ borderRadius: 2 }}
      />
      {showValue && (
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-pixel text-primary-foreground">
          {Math.round(pct)}%
        </span>
      )}
    </div>
  );
}

// ============== Scroll reveal wrapper ==============
export function Reveal({
  children,
  delay = 0,
  className,
  y = 24,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, delay, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

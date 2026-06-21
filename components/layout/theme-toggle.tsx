'use client';

import { useTheme } from 'next-themes';
import { PixelIcon, type PixelIconName } from '@/components/icons/pixel-icon';
import { PixelButton } from '@/components/ui/pixel';
import { cn } from '@/lib/utils';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <PixelButton
      variant="secondary"
      size="icon"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      title={isDark ? 'Switch to day mode' : 'Switch to night mode'}
      className={cn('overflow-hidden', className)}
    >
      <div className="relative w-full h-full flex items-center justify-center">
        <PixelIcon
          name={isDark ? 'sun' : 'moon'}
          size={18}
          className={cn(
            'transition-transform duration-500',
            isDark ? 'rotate-0' : '-rotate-90 rotate-0',
          )}
        />
      </div>
    </PixelButton>
  );
}

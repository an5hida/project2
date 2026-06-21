'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { PixelIcon, type PixelIconName } from '@/components/icons/pixel-icon';
import { PixelBadge, PixelButton } from '@/components/ui/pixel';
import { ThemeToggle } from './theme-toggle';
import { useBurrow } from '@/components/providers/burrow-provider';
import { useAuth } from '@/components/providers/auth-provider';
import { BurrowPet } from '@/components/burrow/pet';
import { cn } from '@/lib/utils';

type NavItem = {
  href: string;
  label: string;
  icon: PixelIconName;
  badge?: string;
};

const NAV: NavItem[] = [
  { href: '/home', label: 'Home', icon: 'home' },
  { href: '/snaps', label: 'Snap Wall', icon: 'snap' },
  { href: '/rooms', label: 'Rooms', icon: 'rooms' },
  { href: '/chat', label: 'Chat', icon: 'chat' },
  { href: '/memories', label: 'Memory Vault', icon: 'memory' },
  { href: '/profile', label: 'Profile', icon: 'profile' },
];

// Routes that don't require auth: the public landing page, the auth page, join, onboarding
const PUBLIC_ROUTES = ['/', '/auth', '/join', '/onboarding'];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, profile, loading: authLoading, signOut } = useAuth();
  const { burrow, pet, notifications } = useBurrow() ?? { burrow: null, pet: null, notifications: [] };

  const isLanding = pathname === '/';

  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);
  const showAuthGate = !isPublicRoute && !authLoading && !user;

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Public routes get the raw content
  if (isPublicRoute) {
    return <div className="min-h-screen">{children}</div>;
  }

  // Auth gate for protected routes
  if (showAuthGate) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="mx-auto mb-4"
          >
            <BurrowPet mood="sleepy" size={64} ambient={false} />
          </motion.div>
          <h2 className="font-heading text-xl font-bold mb-2">Log in to enter</h2>
          <p className="text-sm text-muted-foreground mb-4">You need an account to dig in.</p>
          <Link href="/auth">
            <PixelButton size="md">Go to login</PixelButton>
          </Link>
        </motion.div>
      </div>
    );
  }

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}>
          <BurrowPet mood="happy" size={56} ambient={false} />
        </motion.div>
      </div>
    );
  }

  const isOnboarded = !!burrow;
  const unreadCount = notifications?.filter((n) => !n.read).length ?? 0;

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r-2 border-foreground/60 bg-card/40 backdrop-blur sticky top-0 h-screen">
        <div className="p-4 border-b-2 border-foreground/60">
          <Link href="/" className="flex items-center gap-2 group">
            <motion.div whileHover={{ rotate: -8 }} className="text-2xl">
              {pet ? <BurrowPet mood={pet.mood} size={36} ambient={false} /> : <BurrowPet mood="sleepy" size={36} ambient={false} />}
            </motion.div>
            <div className="flex flex-col">
              <span className="font-heading text-xl font-bold leading-none">Burrow</span>
              <span className="font-pixel text-[10px] text-muted-foreground leading-tight">
                {burrow?.name ?? 'unsettled'}
              </span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto pixel-scroll">
          {(isOnboarded ? NAV : []).map((item) => {
            const active = pathname.startsWith(item.href);
            return <NavItemLink key={item.href} item={item} active={active} />;
          })}
          {!isOnboarded && (
            <div className="p-3 text-center">
              <p className="text-xs text-muted-foreground mb-3">Create or join a burrow to start.</p>
              <Link href="/onboarding">
                <PixelButton size="sm" className="w-full">
                  <PixelIcon name="plus" size={14} /> Start
                </PixelButton>
              </Link>
            </div>
          )}
        </nav>

        {isOnboarded && pet && (
          <div className="p-3 border-t-2 border-foreground/60">
            <Link href="/home" className="flex items-center gap-3 p-2 rounded-md hover:bg-secondary/60 transition-colors">
              <BurrowPet mood={pet.mood} size={42} ambient={false} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{pet.name}</p>
                <p className="font-pixel text-[10px] text-muted-foreground">Lv. {pet.level}</p>
              </div>
            </Link>
          </div>
        )}

        {/* Invite + logout */}
        <div className="p-3 border-t-2 border-foreground/60 space-y-2">
          {isOnboarded && burrow && (
            <Link href="/invite">
              <PixelButton variant="secondary" size="sm" className="w-full">
                <PixelIcon name="gift" size={14} /> Invite friends
              </PixelButton>
            </Link>
          )}
          <button
            onClick={() => signOut()}
            className="w-full text-left px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/40 rounded-md font-pixel flex items-center gap-2"
            style={{ border: '2px solid transparent' }}
          >
            <PixelIcon name="logout" size={14} /> Log out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-40 bg-card border-b-2 border-foreground/60 px-4 h-14 flex items-center justify-between">
        <button onClick={() => setMobileOpen(true)} className="p-2 hover:bg-secondary rounded-md" aria-label="Open menu">
          <PixelIcon name="home" size={20} />
        </button>
        <Link href="/" className="flex items-center gap-2">
          {pet ? <BurrowPet mood={pet.mood} size={28} ambient={false} /> : <BurrowPet mood="sleepy" size={28} ambient={false} />}
          <span className="font-heading font-bold text-lg">Burrow</span>
        </Link>
        <ThemeToggle />
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-50">
            <motion.div className="absolute inset-0 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="absolute left-0 top-0 bottom-0 w-72 bg-card border-r-2 border-foreground flex flex-col"
            >
              <div className="p-4 border-b-2 border-foreground/60 flex items-center justify-between">
                <span className="font-heading font-bold text-lg">Menu</span>
                <button onClick={() => setMobileOpen(false)} className="p-2 hover:bg-secondary rounded-md">
                  <PixelIcon name="close" size={16} />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto pixel-scroll">
                {(isOnboarded ? NAV : []).map((item) => {
                  const active = pathname.startsWith(item.href);
                  return <NavItemLink key={item.href} item={item} active={active} />;
                })}
                {!isOnboarded && (
                  <Link href="/onboarding">
                    <PixelButton size="sm" className="w-full mt-4">Start a burrow</PixelButton>
                  </Link>
                )}
              </nav>
              <div className="p-3 border-t-2 border-foreground/60 space-y-2">
                {isOnboarded && burrow && (
                  <Link href="/invite">
                    <PixelButton variant="secondary" size="sm" className="w-full">
                      <PixelIcon name="gift" size={14} /> Invite friends
                    </PixelButton>
                  </Link>
                )}
                <PixelButton variant="ghost" size="sm" className="w-full" onClick={() => signOut()}>
                  <PixelIcon name="logout" size={14} /> Log out
                </PixelButton>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop top bar */}
        <header className="hidden lg:flex items-center justify-between px-6 h-16 border-b-2 border-foreground/60 bg-card/40 backdrop-blur sticky top-0 z-30">
          <div className="flex items-center gap-3">
            {pathname !== '/home' && isOnboarded && (
              <Link href="/home" className="text-sm font-pixel text-muted-foreground hover:text-foreground flex items-center gap-1">
                <PixelIcon name="arrow" size={14} className="-rotate-180" /> Back
              </Link>
            )}
            <span className="font-heading text-base font-semibold capitalize">
              {pathname.split('/').pop() || 'home'}
            </span>
            {profile && (
              <PixelBadge color="bg-secondary" size="xs">
                @{profile.username}
              </PixelBadge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <PixelButton variant="secondary" size="icon" title="Search">
              <PixelIcon name="search" size={18} />
            </PixelButton>
            <Link href="/notifications">
              <PixelButton variant="secondary" size="icon" className="relative" title="Notifications">
                <PixelIcon name="bell" size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full w-4 h-4 flex items-center justify-center font-pixel text-[9px]">
                    {unreadCount}
                  </span>
                )}
              </PixelButton>
            </Link>
            <ThemeToggle />
            <div className="w-px h-6 bg-foreground/30 mx-1" />
            <Link href="/profile" className="flex items-center gap-2 hover:bg-secondary/50 px-2 py-1 rounded-md">
              {profile ? (
                <div className={cn('w-8 h-8 rounded-md border-2 border-foreground flex items-center justify-center text-xs font-pixel', `bg-${profile.color}`)}>
                  {(profile.display_name ?? profile.username ?? 'Y').charAt(0)}
                </div>
              ) : (
                <div className="w-8 h-8 rounded-md bg-p-mint border-2 border-foreground flex items-center justify-center text-xs font-pixel">You</div>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 pt-18 lg:pt-6 overflow-x-hidden">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

function NavItemLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors font-btn font-semibold text-sm group',
        active ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary/70 text-foreground',
      )}
    >
      <motion.span whileHover={{ rotate: 8 }} whileTap={{ scale: 0.85 }}>
        <PixelIcon name={item.icon} size={20} />
      </motion.span>
      <span className="flex-1">{item.label}</span>
    </Link>
  );
}

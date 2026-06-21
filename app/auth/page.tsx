'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { PixelButton } from '@/components/ui/pixel';
import { PixelIcon } from '@/components/icons/pixel-icon';
import { BurrowPet } from '@/components/burrow/pet';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';

export default function AuthPage() {
  const { signIn, signUp, user, profile } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingInvite, setPendingInvite] = useState<string | null>(null);

  useEffect(() => {
    const invite = searchParams.get('invite');
    if (invite) setPendingInvite(invite);
  }, [searchParams]);

  // If already logged in, redirect based on burrow membership
  useEffect(() => {
    if (user && profile) {
      (async () => {
        const { data: memberRow } = await supabase
          .from('burrow_members')
          .select('burrow_id')
          .eq('user_id', user.id)
          .maybeSingle();
        if (memberRow) {
          router.push('/home');
        } else if (pendingInvite) {
          router.push(`/join?invite=${pendingInvite}`);
        } else {
          router.push('/onboarding');
        }
      })();
    }
  }, [user, profile, router, pendingInvite]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    if (mode === 'signup') {
      if (!email || !password || !username) {
        setError('Fill in username, email, and password.');
        setBusy(false);
        return;
      }
      if (password.length < 6) {
        setError('Password needs at least 6 characters.');
        setBusy(false);
        return;
      }
      const { error } = await signUp(email, password, username);
      if (error) {
        setError(error);
        setBusy(false);
        return;
      }
      // After signup, onAuthStateChange will fire and redirect logic in the effect handles routing
    } else {
      const { error } = await signIn(email, password);
      if (error) {
        setError(error);
        setBusy(false);
      }
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-4">
      {/* Floating shapes */}
      <FloatingShapes />

      {/* Top bar */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="relative z-10 w-full max-w-md"
      >
        <div
          className="bg-card rounded-md p-6"
          style={{ border: '3px solid hsl(var(--foreground))', boxShadow: '6px 6px 0 0 hsl(var(--shadow-color) / 0.6)' }}
        >
          {/* Header */}
          <div className="flex flex-col items-center mb-6">
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="mb-2"
            >
              <BurrowPet mood="happy" size={72} ambient={false} />
            </motion.div>
            <h1 className="font-heading text-2xl font-bold">Burrow</h1>
            <p className="font-pixel text-[10px] text-muted-foreground mt-1">
              {mode === 'login' ? 'welcome back to the den' : 'dig your first burrow'}
            </p>
          </div>

          {/* Invite banner */}
          {pendingInvite && (
            <div className="mb-4 p-3 bg-p-pink/60 rounded-md border-2 border-foreground flex items-center gap-2 text-xs">
              <PixelIcon name="gift" size={14} />
              <span>You have an invite waiting — sign up or log in to join!</span>
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-2 mb-4">
            {(['login', 'signup'] as const).map((m) => (
              <motion.button
                key={m}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => { setMode(m); setError(null); }}
                className={cn(
                  'flex-1 py-2 font-btn font-semibold text-sm rounded-md capitalize',
                  mode === m ? 'bg-primary text-primary-foreground' : 'bg-secondary',
                )}
                style={{ border: '2px solid hsl(var(--foreground))' }}
              >
                {m === 'login' ? 'Log in' : 'Sign up'}
              </motion.button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={submit} className="space-y-3">
            <AnimatePresence mode="popLayout">
              {mode === 'signup' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <Field
                    label="username"
                    icon="profile"
                    value={username}
                    onChange={setUsername}
                    placeholder="sprout"
                    autoComplete="username"
                  />
                </motion.div>
              )}
            </AnimatePresence>
            <Field
              label="email"
              icon="mail"
              value={email}
              onChange={setEmail}
              placeholder="you@burrow.co"
              type="email"
              autoComplete="email"
            />
            <Field
              label="password"
              icon="shield"
              value={password}
              onChange={setPassword}
              placeholder="••••••"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-2.5 bg-destructive/20 rounded-md border-2 border-destructive text-xs text-destructive flex items-center gap-2"
              >
                <PixelIcon name="close" size={14} />
                {error}
              </motion.div>
            )}

            <PixelButton type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? (
                <>
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="inline-block"
                  >
                    <PixelIcon name="spark" size={14} />
                  </motion.span>
                  digging in...
                </>
              ) : mode === 'login' ? (
                <>Enter Burrow <PixelIcon name="arrow" size={14} className="rotate-90" /></>
              ) : (
                <>Create Account <PixelIcon name="plus" size={14} /></>
              )}
            </PixelButton>
          </form>

          <p className="mt-4 text-center font-pixel text-[10px] text-muted-foreground">
            {mode === 'login' ? "don't have a burrow? " : 'already part of the crew? '}
            <button
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              className="text-primary underline"
            >
              {mode === 'login' ? 'sign up' : 'log in'}
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

function Field({
  label,
  icon,
  value,
  onChange,
  placeholder,
  type = 'text',
  autoComplete,
}: {
  label: string;
  icon: any;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <label className="font-pixel text-[10px] uppercase text-muted-foreground">{label}</label>
      <div className="relative mt-1">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
          <PixelIcon name={icon} size={16} />
        </div>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full h-10 bg-secondary/40 rounded-md pl-10 pr-3 text-sm outline-none focus:ring-2 ring-primary font-body"
          style={{ border: '2px solid hsl(var(--foreground))' }}
        />
      </div>
    </div>
  );
}

function FloatingShapes() {
  const shapes = [
    { icon: 'star' as const, top: '15%', left: '8%', delay: 0, size: 24, color: '#FFD86B' },
    { icon: 'heart' as const, top: '70%', left: '88%', delay: 0.5, size: 20, color: '#FF6B95' },
    { icon: 'spark' as const, top: '40%', left: '92%', delay: 1, size: 18, color: '#B0B0FF' },
    { icon: 'cloud' as const, top: '78%', left: '6%', delay: 1.5, size: 28, color: '#FFFFFF' },
    { icon: 'diamond' as const, top: '20%', left: '85%', delay: 0.8, size: 18, color: '#FFB3C6' },
    { icon: 'leaf' as const, top: '55%', left: '4%', delay: 2, size: 22, color: '#8FD8A8' },
  ];
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {shapes.map((s, i) => (
        <motion.div
          key={i}
          className="absolute opacity-30"
          style={{ top: s.top, left: s.left }}
          animate={{ y: [0, -14, 0], rotate: [0, 12, -12, 0] }}
          transition={{ duration: 6 + i, repeat: Infinity, ease: 'easeInOut', delay: s.delay }}
        >
          <PixelIcon name={s.icon} size={s.size} color={s.color} />
        </motion.div>
      ))}
    </div>
  );
}

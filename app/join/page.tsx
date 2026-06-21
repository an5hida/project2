'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { PixelButton } from '@/components/ui/pixel';
import { PixelIcon } from '@/components/icons/pixel-icon';
import { BurrowPet } from '@/components/burrow/pet';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase } from '@/lib/supabase';

export default function JoinPage() {
  const router = useRouter();
  const params = useSearchParams();
  const invite = params.get('invite');
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [burrowName, setBurrowName] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push(invite ? `/auth?invite=${invite}` : '/auth');
      return;
    }
    // If already a member of any burrow, redirect to home
    (async () => {
      const { data: member } = await supabase
        .from('burrow_members')
        .select('burrow_id, burrows:burrow_id(name)')
        .eq('user_id', user.id)
        .maybeSingle();
      if (member) {
        router.push('/home');
      }
    })();
  }, [user, loading, router, invite]);

  useEffect(() => {
    if (!invite) return;
    // Pre-fetch the burrow name from invite code for preview
    (async () => {
      const { data } = await supabase
        .from('burrows')
        .select('name')
        .eq('invite_code', invite.toLowerCase())
        .maybeSingle();
      if (data) setBurrowName((data as any).name);
    })();
  }, [invite]);

  const join = async () => {
    if (!user || !invite) return;
    setError(null);
    setBusy(true);
    const code = invite.toLowerCase();
    const { data: burrow, error: bErr } = await supabase
      .from('burrows')
      .select('*')
      .eq('invite_code', code)
      .maybeSingle();
    if (bErr || !burrow) {
      setError('This invite is no longer valid.');
      setBusy(false);
      return;
    }
    const { error: mErr } = await supabase.from('burrow_members').insert({
      burrow_id: burrow.id,
      user_id: user.id,
      role: 'member',
    });
    if (mErr) {
      if (mErr.message.includes('duplicate') || mErr.message.includes('unique')) {
        router.push('/home');
        return;
      }
      setError(mErr.message);
      setBusy(false);
      return;
    }
    setBusy(false);
    router.push('/home');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}>
          <BurrowPet mood="happy" size={64} ambient={false} />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div
          className="bg-card rounded-md p-6"
          style={{ border: '3px solid hsl(var(--foreground))', boxShadow: '6px 6px 0 0 hsl(var(--shadow-color) / 0.6)' }}
        >
          <div className="flex flex-col items-center mb-5">
            <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 2, repeat: Infinity }}>
              <BurrowPet mood="playful" size={64} />
            </motion.div>
            <h1 className="font-heading text-2xl font-bold mt-2">You're invited!</h1>
            <p className="text-sm text-muted-foreground text-center mt-1">
              {burrowName ? (
                <>Join <span className="font-semibold text-foreground">{burrowName}</span> and its crew.</>
              ) : (
                <>A cozy burrow is waiting for you.</>
              )}
            </p>
          </div>

          {error && (
            <div className="mb-3 p-2.5 bg-destructive/20 rounded-md border-2 border-destructive text-xs text-destructive flex items-center gap-2">
              <PixelIcon name="close" size={14} /> {error}
            </div>
          )}

          <PixelButton className="w-full" size="lg" onClick={join} disabled={busy}>
            <PixelIcon name="gift" size={16} /> Join Burrow
          </PixelButton>
        </div>
      </motion.div>
    </div>
  );
}

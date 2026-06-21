'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { PixelButton, PixelCard } from '@/components/ui/pixel';
import { PixelIcon } from '@/components/icons/pixel-icon';
import { BurrowPet } from '@/components/burrow/pet';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';

function makeInviteCode() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let code = '';
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export default function OnboardingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [burrowName, setBurrowName] = useState('The Hollow');
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createBurrow = async () => {
    if (!user) return;
    setError(null);
    setBusy(true);
    const code = makeInviteCode();
    // 1. Create burrow
    const { data: burrow, error: bErr } = await supabase
      .from('burrows')
      .insert({ name: burrowName, owner_id: user.id, invite_code: code })
      .select('*')
      .single();
    if (bErr || !burrow) {
      setError(bErr?.message ?? 'Failed to create burrow');
      setBusy(false);
      return;
    }
    // 2. Add owner membership
    const { error: mErr } = await supabase.from('burrow_members').insert({
      burrow_id: burrow.id,
      user_id: user.id,
      role: 'owner',
    });
    if (mErr) {
      setError(mErr.message);
      setBusy(false);
      return;
    }
    // 3. Create pet
    const { error: petErr } = await supabase.from('pets').insert({
      burrow_id: burrow.id,
      name: 'Mochi',
      species: 'Pixel Bun',
    });
    if (petErr) {
      // non-fatal
      console.warn('pet creation failed', petErr.message);
    }
    // 4. Seed a few starter room items
    const starterItems = [
      { icon: 'bed', label: 'Cozy Bed', x: 20, y: 40, w: 1, h: 2, color: 'p-pink' },
      { icon: 'plant', label: 'Leafy Friend', x: 70, y: 12, w: 1, h: 2, color: 'p-mint' },
      { icon: 'rug', label: 'Fluffy Rug', x: 40, y: 78, w: 3, h: 1, color: 'p-cream' },
    ];
    await supabase.from('room_items').insert(
      starterItems.map((it) => ({ ...it, burrow_id: burrow.id, room_id: 'r-1' })),
    );
    setBusy(false);
    router.push('/home');
  };

  const joinBurrow = async () => {
    if (!user) return;
    setError(null);
    setBusy(true);
    const code = inviteCode.trim().toLowerCase();
    // Find the burrow by invite code (SELECT policy lets us read any burrow including
    // ones we own or are already a member of; we look it up by code).
    const { data: burrow, error: bErr } = await supabase
      .from('burrows')
      .select('*')
      .eq('invite_code', code)
      .maybeSingle();
    if (bErr || !burrow) {
      setError('Invite code not found. Double-check with whoever invited you.');
      setBusy(false);
      return;
    }
    // Insert self membership
    const { error: mErr } = await supabase.from('burrow_members').insert({
      burrow_id: burrow.id,
      user_id: user.id,
      role: 'member',
    });
    if (mErr) {
      if (mErr.message.includes('duplicate') || mErr.message.includes('unique')) {
        // Already a member — just navigate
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

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <BackgroundShapes />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-lg"
      >
        <div
          className="bg-card rounded-md p-6"
          style={{ border: '3px solid hsl(var(--foreground))', boxShadow: '6px 6px 0 0 hsl(var(--shadow-color) / 0.6)' }}
        >
          <div className="flex flex-col items-center mb-5">
            <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 2, repeat: Infinity }}>
              <BurrowPet mood="playful" size={64} ambient={false} />
            </motion.div>
            <h1 className="font-heading text-2xl font-bold mt-2">Start your burrow</h1>
            <p className="text-sm text-muted-foreground text-center mt-1">
              Create a shared den for your closest friends, or join one with an invite code.
            </p>
          </div>

          <div className="flex gap-2 mb-4">
            {(['create', 'join'] as const).map((m) => (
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
                {m === 'create' ? 'Create a burrow' : 'Join with code'}
              </motion.button>
            ))}
          </div>

          {mode === 'create' ? (
            <div className="space-y-4">
              <div>
                <label className="font-pixel text-[10px] uppercase text-muted-foreground">burrow name</label>
                <input
                  value={burrowName}
                  onChange={(e) => setBurrowName(e.target.value)}
                  className="mt-1 w-full h-10 bg-secondary/40 rounded-md px-3 text-sm outline-none focus:ring-2 ring-primary font-body"
                  style={{ border: '2px solid hsl(var(--foreground))' }}
                />
              </div>
              <PixelButton className="w-full" size="lg" onClick={createBurrow} disabled={busy || !burrowName}>
                <PixelIcon name="plus" size={16} /> Create Burrow
              </PixelButton>
              <p className="text-center font-pixel text-[10px] text-muted-foreground">
                we'll generate an invite link you can share
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="font-pixel text-[10px] uppercase text-muted-foreground">invite code</label>
                <input
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="paste code here"
                  className="mt-1 w-full h-10 bg-secondary/40 rounded-md px-3 text-sm outline-none focus:ring-2 ring-primary font-pixel"
                  style={{ border: '2px solid hsl(var(--foreground))' }}
                />
              </div>
              <PixelButton className="w-full" size="lg" onClick={joinBurrow} disabled={busy || !inviteCode}>
                <PixelIcon name="gift" size={16} /> Join Burrow
              </PixelButton>
              <p className="text-center font-pixel text-[10px] text-muted-foreground">
                ask whoever invited you for the 8-character code
              </p>
            </div>
          )}

          {error && (
            <div className="mt-4 p-2.5 bg-destructive/20 rounded-md border-2 border-destructive text-xs text-destructive flex items-center gap-2">
              <PixelIcon name="close" size={14} /> {error}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function BackgroundShapes() {
  const shapes = [
    { icon: 'star' as const, top: '15%', left: '8%', size: 26, color: '#FFD86B' },
    { icon: 'heart' as const, top: '70%', left: '88%', size: 22, color: '#FF6B95' },
    { icon: 'cloud' as const, top: '40%', left: '92%', size: 30, color: '#FFFFFF' },
    { icon: 'leaf' as const, top: '80%', left: '6%', size: 24, color: '#8FD8A8' },
  ];
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {shapes.map((s, i) => (
        <motion.div
          key={i}
          className="absolute opacity-25"
          style={{ top: s.top, left: s.left }}
          animate={{ y: [0, -12, 0], rotate: [0, 10, -10, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: i * 0.5 }}
        >
          <PixelIcon name={s.icon} size={s.size} color={s.color} />
        </motion.div>
      ))}
    </div>
  );
}

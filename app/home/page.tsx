'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  InventoryPanel,
  PixelButton,
  PixelCard,
  PixelBadge,
  PixelProgress,
  Reveal,
  EmptyState,
} from '@/components/ui/pixel';
import { PixelIcon } from '@/components/icons/pixel-icon';
import { BurrowPet } from '@/components/burrow/pet';
import { useBurrow } from '@/components/providers/burrow-provider';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase } from '@/lib/supabase';
import { burstConfetti } from '@/lib/confetti';
import { cn } from '@/lib/utils';

export default function HomePage() {
  const { pet, setPet, members, snaps, planner, burrow, loading, error, friend, moodById } = useBurrow();
  const { user } = useAuth();
  const you = members.find((m) => m.id === user?.id);
  const onlineFriends = members.filter((m) => m.is_online);
  const todayPlanner = planner.filter((p) => p.date === '2026-06-21');

  const feed = async () => {
    burstConfetti({ particleCount: 25, spread: 60 });
    if (!pet) return;
    const next = {
      ...pet,
      fullness: Math.min(100, pet.fullness + 15),
      happiness: Math.min(100, pet.happiness + 5),
      mood: 'happy' as const,
      last_fed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setPet(next);
    await supabase.from('pets').update({
      fullness: next.fullness,
      happiness: next.happiness,
      mood: next.mood,
      last_fed_at: next.last_fed_at,
      updated_at: next.updated_at,
    }).eq('id', pet.id);
  };

  const play = async () => {
    burstConfetti({ particleCount: 20, spread: 50 });
    if (!pet) return;
    const next = {
      ...pet,
      energy: Math.max(0, pet.energy - 10),
      happiness: Math.min(100, pet.happiness + 10),
      mood: 'playful' as const,
      updated_at: new Date().toISOString(),
    };
    setPet(next);
    await supabase.from('pets').update({
      energy: next.energy,
      happiness: next.happiness,
      mood: next.mood,
      updated_at: next.updated_at,
    }).eq('id', pet.id);
  };

  const nap = async () => {
    if (!pet) return;
    const next = {
      ...pet,
      mood: 'sleepy' as const,
      energy: Math.min(100, pet.energy + 20),
      updated_at: new Date().toISOString(),
    };
    setPet(next);
    await supabase.from('pets').update({
      mood: next.mood,
      energy: next.energy,
      updated_at: next.updated_at,
    }).eq('id', pet.id);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}>
          <BurrowPet mood="happy" size={56} ambient={false} />
        </motion.div>
        <p className="font-pixel text-xs text-muted-foreground mt-3">digging into your burrow...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4">
        <PixelCard className="p-6 max-w-md text-center">
          <PixelIcon name="bell" size={48} className="text-destructive mx-auto mb-3" />
          <h2 className="font-heading text-lg font-bold mb-2">Couldn't load your burrow</h2>
          <p className="text-sm text-muted-foreground mb-4">{error}</p>
          <PixelButton size="sm" onClick={() => window.location.reload()}>
            <PixelIcon name="play" size={14} /> Try again
          </PixelButton>
        </PixelCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Reveal>
        <div
          className="relative overflow-hidden rounded-md p-6 lg:p-8 bg-gradient-to-r from-p-peach to-p-pink"
          style={{ border: '2px solid hsl(var(--foreground))', boxShadow: '4px 4px 0 0 hsl(var(--shadow-color) / 0.4)' }}
        >
          <div className="relative z-10 max-w-xl">
            <PixelBadge color="bg-background/70" size="xs">
              {burrow?.name ?? 'unsettled'}
            </PixelBadge>
            <h1 className="font-heading text-3xl lg:text-4xl font-bold mt-3 mb-2">
              Welcome back, {you?.display_name ?? you?.username ?? 'friend'}!
            </h1>
            <p className="text-foreground/70">
              {pet ? `${pet.name} missed you today.` : 'No pet yet.'} Your friends {onlineFriends.length > 0 ? `(${onlineFriends.length})` : ''} have been busy digging cozy things.
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              <Link href="/snaps">
                <PixelButton variant="primary" size="sm">
                  <PixelIcon name="snap" size={14} /> New Snap
                </PixelButton>
              </Link>
              <Link href="/rooms">
                <PixelButton variant="secondary" size="sm">
                  <PixelIcon name="rooms" size={14} /> Decorate
                </PixelButton>
              </Link>
            </div>
          </div>
          <motion.div
            className="absolute right-4 lg:right-12 top-1/2 -translate-y-1/2 hidden sm:block"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          >
            {pet ? <BurrowPet mood={pet.mood} size={120} /> : <BurrowPet mood="sleepy" size={120} />}
          </motion.div>
        </div>
      </Reveal>

      <div className="grid lg:grid-cols-3 gap-6">
        <Reveal className="lg:col-span-1">
          <InventoryPanel
            title={`Pet — ${pet?.name ?? 'Mochi'}`}
            icon={<PixelIcon name="carrot" size={16} />}
            subtitle={pet ? `Lv. ${pet.level}` : undefined}
          >
            {pet ? (
              <>
                <div className="flex justify-center mb-4">
                  <BurrowPet mood={pet.mood} size={140} showStats happiness={pet.happiness} fullness={pet.fullness} energy={pet.energy} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <PixelButton variant="primary" size="sm" onClick={feed}>
                    <PixelIcon name="carrot" size={14} /> Feed
                  </PixelButton>
                  <PixelButton variant="accent" size="sm" onClick={play}>
                    <PixelIcon name="heart" size={14} /> Play
                  </PixelButton>
                  <PixelButton variant="secondary" size="sm" onClick={nap}>
                    <PixelIcon name="moon" size={14} /> Nap
                  </PixelButton>
                  <PixelButton variant="secondary" size="sm">
                    <PixelIcon name="diamond" size={14} /> Treats
                  </PixelButton>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs font-pixel text-muted-foreground">
                  <span>XP</span>
                  <span>{pet.xp} / {pet.xp_to_next}</span>
                </div>
                <PixelProgress value={pet.xp} max={pet.xp_to_next} color="bg-primary" height="h-2" className="mt-1" />
              </>
            ) : (
              <EmptyState
                icon={<PixelIcon name="carrot" size={48} className="text-muted-foreground" />}
                title="No pet yet"
                description="Your shared pet will appear here once your burrow is set up."
              />
            )}
          </InventoryPanel>
        </Reveal>

        <Reveal delay={0.1} className="lg:col-span-2">
          <InventoryPanel
            title="Mood Wall"
            icon={<PixelIcon name="heart" size={16} />}
            subtitle="now"
          >
            {members.length === 0 ? (
              <EmptyState
                icon={<PixelIcon name="heart" size={48} className="text-muted-foreground" />}
                title="No one here yet"
                description="Invite friends to your burrow to see their moods."
                action={<Link href="/invite"><PixelButton size="sm">Invite friends</PixelButton></Link>}
              />
            ) : (
              <div className="grid gap-3">
                {members.map((f, i) => {
                  const mood = f.mood_id ? moodById(f.mood_id) : undefined;
                  return (
                    <motion.div
                      key={f.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      whileHover={{ y: -2 }}
                      className="flex items-center gap-3 p-3 rounded-md bg-secondary/40 border-2 border-foreground/40"
                    >
                      <div className={cn('w-9 h-9 rounded-md border-2 border-foreground flex items-center justify-center text-xs font-pixel', `bg-${f.color}`)}>
                        {(f.display_name ?? f.username ?? 'F').charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-sm">{f.display_name ?? f.username}</p>
                          {f.is_online && <span className="w-1.5 h-1.5 rounded-full bg-success" />}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{f.status}</p>
                      </div>
                      {mood && (
                        <PixelBadge color={`bg-${mood.color}`} size="sm" className="text-foreground">
                          {mood.emoji} {mood.label}
                        </PixelBadge>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </InventoryPanel>
        </Reveal>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Reveal delay={0.05} className="lg:col-span-2">
          <InventoryPanel title="Fresh Snaps" icon={<PixelIcon name="snap" size={16} />} subtitle="24h">
            {snaps.length === 0 ? (
              <EmptyState
                icon={<PixelIcon name="snap" size={56} className="text-muted-foreground" />}
                title="No snaps today"
                description="Open the camera and be the first to drop a snap!"
                action={<Link href="/snaps"><PixelButton size="sm">Open camera</PixelButton></Link>}
              />
            ) : (
              <div className="grid sm:grid-cols-3 gap-3">
                {snaps.slice(0, 3).map((s, i) => {
                  const author = friend(s.author_id);
                  return (
                    <motion.div
                      key={s.id}
                      whileHover={{ y: -4 }}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.1 }}
                      className="bg-card rounded-md overflow-hidden border-2 border-foreground"
                      style={{ boxShadow: '3px 3px 0 0 hsl(var(--shadow-color) / 0.4)' }}
                    >
                      <div className="relative aspect-square bg-secondary">
                        {s.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={s.image_url} alt={s.caption ?? 'snap'} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                            <PixelIcon name="snap" size={32} />
                          </div>
                        )}
                        <div className="absolute bottom-2 left-2 text-2xl">{s.sticker}</div>
                      </div>
                      <div className="p-2">
                        <p className="text-xs text-muted-foreground font-pixel mb-1">{author?.display_name ?? author?.username ?? 'friend'}</p>
                        <p className="text-xs line-clamp-2">{s.caption ?? 'a cozy moment'}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
            <div className="mt-3">
              <Link href="/snaps">
                <PixelButton variant="ghost" size="sm" className="w-full">
                  See full wall <PixelIcon name="arrow" size={14} className="rotate-90" />
                </PixelButton>
              </Link>
            </div>
          </InventoryPanel>
        </Reveal>

        <Reveal delay={0.1}>
          <InventoryPanel title="Today" icon={<PixelIcon name="calendar" size={16} />} subtitle={new Date().toLocaleDateString('en', { month: 'short', day: 'numeric' })}>
            {todayPlanner.length === 0 ? (
              <EmptyState
                icon={<PixelIcon name="calendar" size={48} className="text-muted-foreground" />}
                title="Nothing planned"
                description="A cozy empty day."
              />
            ) : (
              <div className="space-y-2">
                {todayPlanner.map((p) => (
                  <motion.div
                    key={p.id}
                    whileHover={{ x: 4 }}
                    className="flex items-center gap-3 p-2 rounded-md bg-secondary/40 border-2 border-foreground/30"
                  >
                    <div className={cn('w-8 h-8 rounded-md flex items-center justify-center border-2 border-foreground', `bg-${p.color}`)}>
                      <PixelIcon name={p.icon as any} size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn('text-sm font-semibold truncate', p.done && 'line-through opacity-50')}>{p.title}</p>
                      <p className="font-pixel text-[10px] text-muted-foreground">{p.time}</p>
                    </div>
                    {p.done && <PixelIcon name="check" size={14} className="text-success" />}
                  </motion.div>
                ))}
              </div>
            )}
            <Link href="/profile">
              <PixelButton variant="ghost" size="sm" className="w-full mt-3">Open planner</PixelButton>
            </Link>
          </InventoryPanel>
        </Reveal>
      </div>

      <Reveal delay={0.15}>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatTile icon="rooms" label="Friends" value={members.length} color="p-pink" />
          <StatTile icon="memory" label="Memories" value={members.length} color="p-lavender" />
          <StatTile icon="heart" label="Online" value={onlineFriends.length} color="p-mint" />
        </div>
      </Reveal>
    </div>
  );
}

function StatTile({ icon, label, value, color }: { icon: any; label: string; value: number; color: string }) {
  return (
    <PixelCard hoverable className="p-4 flex items-center gap-3">
      <div className={cn('w-10 h-10 rounded-md flex items-center justify-center border-2 border-foreground', `bg-${color}`)}>
        <PixelIcon name={icon} size={20} />
      </div>
      <div>
        <div className="font-heading text-2xl font-bold leading-none">{value}</div>
        <div className="font-pixel text-[10px] text-muted-foreground uppercase mt-1">{label}</div>
      </div>
    </PixelCard>
  );
}

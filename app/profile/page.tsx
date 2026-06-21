'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  InventoryPanel,
  PixelButton,
  PixelCard,
  PixelBadge,
  PixelProgress,
  EmptyState,
  Reveal,
  PixelModal,
} from '@/components/ui/pixel';
import { PixelIcon, type PixelIconName } from '@/components/icons/pixel-icon';
import { BurrowPet } from '@/components/burrow/pet';
import { useBurrow } from '@/components/providers/burrow-provider';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase, COLORS, AVATAR_TOKENS } from '@/lib/supabase';
import type { PlannerItem } from '@/components/providers/burrow-provider';
import { burstBirthday, burstConfetti, burstHearts } from '@/lib/confetti';
import { cn } from '@/lib/utils';

const COLORS_FALLBACK: string[] = ['p-mint', 'p-pink', 'p-sky', 'p-lavender', 'p-peach', 'p-yellow'];
const AVATARS_FALLBACK: string[] = ['avatar-sprout', 'avatar-cleo', 'avatar-max', 'avatar-suki', 'avatar-ben'];

const TABS = ['profile', 'planner', 'expenses', 'safety'] as const;
type Tab = (typeof TABS)[number];

export default function ProfilePage() {
  const [tab, setTab] = useState<Tab>('profile');
  const { profile, signOut } = useAuth();
  const { members, pet, planner, expenses, loading } = useBurrow();
  const [birthdayOpen, setBirthdayOpen] = useState(false);
  const [celebrated, setCelebrated] = useState(false);
  const [checkedIn, setCheckedIn] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftProfile, setDraftProfile] = useState({
    display_name: profile?.display_name ?? '',
    username: profile?.username ?? '',
    status: profile?.status ?? '',
    color: profile?.color ?? 'p-mint',
    mood_id: profile?.mood_id ?? 'm-1',
  });

  const friends = members;
  const you = profile;

  const updateProfile = async () => {
    if (!profile) return;
    await supabase.from('profiles').update({
      display_name: draftProfile.display_name,
      username: draftProfile.username,
      status: draftProfile.status,
      color: draftProfile.color,
      mood_id: draftProfile.mood_id,
    }).eq('id', profile.id);
    setEditingProfile(false);
    burstConfetti({ particleCount: 20, spread: 50 });
  };

  if (loading && !profile) {
    return (
      <div className="flex items-center justify-center py-20">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}>
          <PixelIcon name="profile" size={40} className="text-muted-foreground" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl font-bold">Profile & Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Your burrow identity, plans, coins, and safety.
          </p>
        </div>
        <PixelButton variant="ghost" size="sm" onClick={() => signOut()}>
          <PixelIcon name="logout" size={14} /> Log out
        </PixelButton>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {TABS.map((t) => (
          <motion.button
            key={t}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setTab(t)}
            className={cn(
              'px-4 py-2 rounded-md font-btn font-semibold text-sm capitalize',
              tab === t ? 'bg-primary text-primary-foreground' : 'bg-secondary',
            )}
            style={{ border: '2px solid hsl(var(--foreground))' }}
          >
            {t}
          </motion.button>
        ))}
        <PixelButton variant="accent" size="md" onClick={() => { setBirthdayOpen(true); setCelebrated(false); }}>
          <PixelIcon name="cake" size={14} /> Birthday
        </PixelButton>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >
          {tab === 'profile' && (
            <ProfileTab
              you={you}
              pet={pet}
              friends={friends}
              onEdit={() => { setEditingProfile(true); setDraftProfile({ display_name: profile?.display_name ?? '', username: profile?.username ?? '', status: profile?.status ?? '', color: profile?.color ?? 'p-mint', mood_id: profile?.mood_id ?? 'm-1' }); }}
            />
          )}
          {tab === 'planner' && <PlannerTab events={planner} />}
          {tab === 'expenses' && <ExpensesTab expenses={expenses} />}
          {tab === 'safety' && (
            <SafetyTab
              friends={friends}
              you={you}
              checkedIn={checkedIn}
              onCheckIn={() => { setCheckedIn(true); burstHearts(); }}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Edit profile modal */}
      <PixelModal open={editingProfile} onClose={() => setEditingProfile(false)} title="Edit profile" icon={<PixelIcon name="edit" size={20} />}>
        <div className="space-y-3">
          <div>
            <label className="font-pixel text-[10px] uppercase text-muted-foreground">display name</label>
            <input
              value={draftProfile.display_name}
              onChange={(e) => setDraftProfile({ ...draftProfile, display_name: e.target.value })}
              className="mt-1 w-full h-10 bg-secondary/40 rounded-md px-3 text-sm outline-none focus:ring-2 ring-primary"
              style={{ border: '2px solid hsl(var(--foreground))' }}
            />
          </div>
          <div>
            <label className="font-pixel text-[10px] uppercase text-muted-foreground">username</label>
            <input
              value={draftProfile.username}
              onChange={(e) => setDraftProfile({ ...draftProfile, username: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '') })}
              className="mt-1 w-full h-10 bg-secondary/40 rounded-md px-3 text-sm outline-none focus:ring-2 ring-primary font-pixel"
              style={{ border: '2px solid hsl(var(--foreground))' }}
            />
          </div>
          <div>
            <label className="font-pixel text-[10px] uppercase text-muted-foreground">status</label>
            <input
              value={draftProfile.status}
              onChange={(e) => setDraftProfile({ ...draftProfile, status: e.target.value })}
              className="mt-1 w-full h-10 bg-secondary/40 rounded-md px-3 text-sm outline-none focus:ring-2 ring-primary"
              style={{ border: '2px solid hsl(var(--foreground))' }}
            />
          </div>
          <div>
            <label className="font-pixel text-[10px] uppercase text-muted-foreground">color</label>
            <div className="mt-1 flex flex-wrap gap-2">
              {COLORS_FALLBACK.map((c) => (
                <button
                  key={c}
                  onClick={() => setDraftProfile({ ...draftProfile, color: c })}
                  className={cn('w-8 h-8 rounded-md border-2 border-foreground', `bg-${c}`, draftProfile.color === c && 'ring-2 ring-primary')}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <PixelButton variant="ghost" size="sm" onClick={() => setEditingProfile(false)}>Cancel</PixelButton>
            <PixelButton size="sm" onClick={updateProfile}><PixelIcon name="check" size={14} /> Save</PixelButton>
          </div>
        </div>
      </PixelModal>

      {/* Birthday modal */}
      <PixelModal
        open={birthdayOpen}
        onClose={() => setBirthdayOpen(false)}
        title="Happy Birthday Ben!"
        icon={<PixelIcon name="cake" size={20} />}
      >
        <BirthdayScreen celebrated={celebrated} onCelebrate={() => { burstBirthday(); setCelebrated(true); }} />
      </PixelModal>
    </div>
  );
}

// ============== Profile Tab ==============
function ProfileTab({ you, pet, friends, onEdit }: { you: any; pet: any; friends: any[]; onEdit: () => void }) {
  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <Reveal className="lg:col-span-1">
        <InventoryPanel title="You" icon={<PixelIcon name="profile" size={16} />}>
          {you ? (
            <div className="flex flex-col items-center">
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                className={cn('w-24 h-24 rounded-md border-2 border-foreground flex items-center justify-center text-3xl font-pixel mb-3', `bg-${you.color}`)}
              >
                {(you.display_name ?? you.username ?? 'Y').charAt(0)}
              </motion.div>
              <h2 className="font-heading text-xl font-bold">{you.display_name ?? you.username ?? 'friend'}</h2>
              <p className="font-pixel text-xs text-muted-foreground">@{you.username}</p>
              <p className="text-sm text-muted-foreground mt-2 text-center">{you.status}</p>
              <div className="mt-4">
                <PixelButton variant="secondary" size="sm" onClick={onEdit}>
                  <PixelIcon name="edit" size={14} /> Edit profile
                </PixelButton>
              </div>
            </div>
          ) : (
            <EmptyState icon={<PixelIcon name="profile" size={48} className="text-muted-foreground" />} title="No profile" />
          )}
        </InventoryPanel>
      </Reveal>

      <Reveal delay={0.1} className="lg:col-span-2">
        <InventoryPanel title="Stats" icon={<PixelIcon name="star" size={16} />} subtitle="your cozy record">
          <div className="grid sm:grid-cols-2 gap-4">
            {pet && (
              <div className="bg-secondary/40 rounded-md p-4 border-2 border-foreground/40">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-pixel text-[10px] uppercase text-muted-foreground">Pet bond with {pet.name}</span>
                  <PixelIcon name="heart" size={16} className="text-pink-500" />
                </div>
                <PixelProgress value={pet.happiness} color="bg-p-pink" height="h-3" showValue />
                <p className="font-pixel text-[10px] mt-2 text-muted-foreground">Level {pet.level} · {pet.xp} XP</p>
              </div>
            )}
            <div className="bg-secondary/40 rounded-md p-4 border-2 border-foreground/40">
              <div className="flex items-center justify-between mb-3">
                <span className="font-pixel text-[10px] uppercase text-muted-foreground">Friends</span>
                <PixelIcon name="heart" size={16} className="text-pink-500" />
              </div>
              <div className="flex -space-x-2">
                {friends.slice(0, 5).map((f) => (
                  <div key={f.id} className={cn('w-8 h-8 rounded-md border-2 border-foreground flex items-center justify-center text-[10px] font-pixel', `bg-${f.color}`)}>
                    {(f.display_name ?? f.username ?? 'F').charAt(0)}
                  </div>
                ))}
              </div>
              <p className="font-pixel text-[10px] mt-2 text-muted-foreground">{friends.length} in your burrow</p>
            </div>
          </div>
        </InventoryPanel>
      </Reveal>

      <Reveal delay={0.15} className="lg:col-span-3">
        <InventoryPanel title="Your Crew" icon={<PixelIcon name="heart" size={16} />} subtitle={`${friends.length} friends`}>
          {friends.length === 0 ? (
            <EmptyState icon={<PixelIcon name="heart" size={48} className="text-muted-foreground" />} title="No friends yet" description="Invite your closest friends to the burrow." action={<PixelButton size="sm">Invite friends</PixelButton>} />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {friends.map((f) => (
                <motion.div
                  key={f.id}
                  whileHover={{ y: -3 }}
                  className="flex items-center gap-3 p-3 rounded-md bg-secondary/40 border-2 border-foreground/40"
                >
                  <div className={cn('relative w-10 h-10 rounded-md border-2 border-foreground flex items-center justify-center text-sm font-pixel', `bg-${f.color}`)}>
                    {(f.display_name ?? f.username ?? 'F').charAt(0)}
                    {f.is_online && <span className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-success border border-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">{f.display_name ?? f.username}</p>
                    <p className="text-xs text-muted-foreground truncate">{f.status}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </InventoryPanel>
      </Reveal>
    </div>
  );
}

// ============== Planner Tab ==============
function PlannerTab({ events }: { events: PlannerItem[] }) {
  const grouped = events.reduce((acc, e) => {
    const day = e.date;
    if (!acc[day]) acc[day] = [];
    acc[day].push(e);
    return acc;
  }, {} as Record<string, PlannerItem[]>);
  const days = Object.keys(grouped).sort();

  return (
    <div className="space-y-4">
      <PixelBadge color="bg-primary text-primary-foreground">{events.length} planned</PixelBadge>
      {days.length === 0 ? (
        <PixelCard className="p-6">
          <EmptyState
            icon={<PixelIcon name="calendar" size={56} className="text-muted-foreground" />}
            title="No upcoming plans"
            description="Schedule hangouts, pet care, and birthdays here."
          />
        </PixelCard>
      ) : (
        days.map((day) => (
          <Reveal key={day}>
            <InventoryPanel
              title={new Date(day).toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' })}
              icon={<PixelIcon name="calendar" size={14} />}
              subtitle={`${grouped[day].length} item${grouped[day].length > 1 ? 's' : ''}`}
            >
              <div className="space-y-2">
                {grouped[day].map((e) => (
                  <motion.div key={e.id} whileHover={{ x: 4 }} className={cn('flex items-center gap-3 p-3 rounded-md bg-secondary/40 border-2 border-foreground/40', e.done && 'opacity-50')}>
                    <div className={cn('w-6 h-6 rounded flex items-center justify-center', e.done ? 'bg-success' : 'bg-background')} style={{ border: '2px solid hsl(var(--foreground))' }}>
                      {e.done && <PixelIcon name="check" size={12} className="text-white" />}
                    </div>
                    <div className={cn('w-8 h-8 rounded-md flex items-center justify-center border-2 border-foreground', `bg-${e.color}`)}>
                      <PixelIcon name={e.icon as PixelIconName} size={16} />
                    </div>
                    <div className="flex-1">
                      <p className={cn('text-sm font-semibold', e.done && 'line-through')}>{e.title}</p>
                      <p className="font-pixel text-[10px] text-muted-foreground">{e.time} · {e.category}</p>
                    </div>
                    <PixelBadge color={`bg-${e.color} text-foreground`} size="xs">{e.category}</PixelBadge>
                  </motion.div>
                ))}
              </div>
            </InventoryPanel>
          </Reveal>
        ))
      )}
    </div>
  );
}

// ============== Expenses Tab ==============
function ExpensesTab({ expenses }: { expenses: any[] }) {
  const total = expenses.reduce((acc, e) => acc + e.amount, 0);
  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3">
        <SummaryTile icon="coin" label="Total spent" value={`$${total.toFixed(2)}`} color="p-yellow" />
        <SummaryTile icon="arrow" label="Your share" value={`$${(total / 5).toFixed(2)}`} color="p-sky" />
        <SummaryTile icon="heart" label="Owed to you" value="$0.00" color="p-mint" />
      </div>
      <Reveal>
        <InventoryPanel title="Expense Log" icon={<PixelIcon name="coin" size={16} />}>
          {expenses.length === 0 ? (
            <EmptyState icon={<PixelIcon name="coin" size={48} className="text-muted-foreground" />} title="No expenses yet" description="Track shared burrow expenses here — pizza, decor, pet treats, and more." action={<PixelButton size="sm">Add expense</PixelButton>} />
          ) : (
            <div className="space-y-2">
              {expenses.map((e) => (
                <motion.div key={e.id} whileHover={{ x: 4 }} className="flex items-center gap-3 p-3 rounded-md bg-secondary/40 border-2 border-foreground/40">
                  <div className="w-9 h-9 rounded-md bg-p-peach border-2 border-foreground flex items-center justify-center">
                    <PixelIcon name="coin" size={18} className="text-yellow-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold">{e.title}</p>
                    <p className="font-pixel text-[10px] text-muted-foreground">{e.paidBy} paid · {e.splitBetween.length} split · {e.category}</p>
                  </div>
                  <p className="font-heading font-bold">${e.amount.toFixed(2)}</p>
                </motion.div>
              ))}
            </div>
          )}
        </InventoryPanel>
      </Reveal>
    </div>
  );
}

// ============== Safety Check-in Tab ==============
function SafetyTab({ friends, you, checkedIn, onCheckIn }: { friends: any[]; you: any; checkedIn: boolean; onCheckIn: () => void }) {
  const checkIns = friends.map((f) => ({
    friend: f,
    status: f.is_online ? 'safe' : 'pending',
    lastCheck: f.is_online ? 'just now' : '2h ago',
  }));

  return (
    <div className="space-y-4">
      <Reveal>
        <PixelCard className="p-6 bg-p-mint/40">
          <div className="flex items-center gap-4">
            <motion.div
              animate={{ scale: checkedIn ? [1, 1.2, 1] : 1 }}
              transition={{ duration: 0.5 }}
              className="w-14 h-14 rounded-md bg-success border-2 border-foreground flex items-center justify-center"
            >
              <PixelIcon name="shield" size={28} className="text-white" />
            </motion.div>
            <div className="flex-1">
              <h2 className="font-heading text-xl font-bold">Safety Check-in</h2>
              <p className="text-sm text-muted-foreground">Let your burrow know you're safe. We'll send a soft nudge to your friends.</p>
            </div>
            <PixelButton variant={checkedIn ? 'secondary' : 'success'} size="md" onClick={onCheckIn}>
              {checkedIn ? <><PixelIcon name="check" size={16} /> Checked in</> : <><PixelIcon name="shield" size={16} /> I'm safe</>}
            </PixelButton>
          </div>
        </PixelCard>
      </Reveal>

      <Reveal delay={0.1}>
        <InventoryPanel title="Crew Status" icon={<PixelIcon name="shield" size={16} />}>
          {friends.length === 0 ? (
            <EmptyState icon={<PixelIcon name="shield" size={48} className="text-muted-foreground" />} title="No crew yet" description="Invite friends to see their safety status." />
          ) : (
            <div className="space-y-2">
              {checkIns.map(({ friend, status, lastCheck }) => (
                <motion.div key={friend.id} whileHover={{ x: 4 }} className="flex items-center gap-3 p-3 rounded-md bg-secondary/40 border-2 border-foreground/40">
                  <div className={cn('relative w-9 h-9 rounded-md border-2 border-foreground flex items-center justify-center text-xs font-pixel', `bg-${friend.color}`)}>
                    {(friend.display_name ?? friend.username ?? 'F').charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold">{friend.display_name ?? friend.username}</p>
                    <p className="text-xs text-muted-foreground">last check · {lastCheck}</p>
                  </div>
                  <PixelBadge color={status === 'safe' ? 'bg-success text-white' : 'bg-warning'}>
                    <PixelIcon name={status === 'safe' ? 'check' : 'bell'} size={12} />
                    {status}
                  </PixelBadge>
                </motion.div>
              ))}
            </div>
          )}
        </InventoryPanel>
      </Reveal>
    </div>
  );
}

// ============== Birthday Celebration Screen ==============
function BirthdayScreen({ celebrated, onCelebrate }: { celebrated: boolean; onCelebrate: () => void }) {
  return (
    <div className="text-center py-6">
      <motion.div
        animate={{ y: [0, -10, 0], rotate: [-3, 3, -3] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="text-7xl mb-4"
      >
        🎂
      </motion.div>
      <h3 className="font-heading text-2xl font-bold mb-2">Happy Birthday, Ben!</h3>
      <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
        The whole burrow chipped in for a pixel cake. Tap below to release the confetti and celebrate together.
      </p>

      {!celebrated ? (
        <PixelButton size="lg" onClick={onCelebrate}>
          <PixelIcon name="spark" size={18} /> Celebrate!
        </PixelButton>
      ) : (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.3, 1] }}
          className="bg-p-pink/60 rounded-md p-4 border-2 border-foreground inline-block"
        >
          <p className="font-heading text-lg font-bold">You celebrated with Ben!</p>
          <p className="font-pixel text-[10px] text-muted-foreground mt-1">+10 friendship XP</p>
        </motion.div>
      )}
    </div>
  );
}

function SummaryTile({ icon, label, value, color }: { icon: PixelIconName; label: string; value: string; color: string }) {
  return (
    <PixelCard hoverable className="p-4 flex items-center gap-3">
      <div className={cn('w-10 h-10 rounded-md flex items-center justify-center border-2 border-foreground', `bg-${color}`)}>
        <PixelIcon name={icon} size={20} />
      </div>
      <div>
        <div className="font-heading text-xl font-bold leading-none">{value}</div>
        <div className="font-pixel text-[10px] text-muted-foreground uppercase mt-1">{label}</div>
      </div>
    </PixelCard>
  );
}

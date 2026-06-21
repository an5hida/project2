'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  InventoryPanel,
  PixelButton,
  PixelCard,
  PixelBadge,
  EmptyState,
  Reveal,
} from '@/components/ui/pixel';
import { PixelIcon, type PixelIconName } from '@/components/icons/pixel-icon';
import { useBurrow } from '@/components/providers/burrow-provider';
import { supabase, type Memory } from '@/lib/supabase';
import { burstConfetti } from '@/lib/confetti';
import { cn } from '@/lib/utils';

const CATEGORY_META = {
  photo: { color: 'p-sky', icon: 'snap' as PixelIconName, label: 'Photo' },
  milestone: { color: 'p-mint', icon: 'star' as PixelIconName, label: 'Milestone' },
  achievement: { color: 'p-yellow', icon: 'diamond' as PixelIconName, label: 'Achievement' },
  celebration: { color: 'p-pink', icon: 'cake' as PixelIconName, label: 'Celebration' },
};

const FILTERS = ['all', 'photo', 'milestone', 'achievement', 'celebration'] as const;

export default function MemoryVaultPage() {
  const { memories, setMemories, friend, loading, burrow } = useBurrow();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [selected, setSelected] = useState<Memory | null>(null);
  const [composer, setComposer] = useState(false);
  const [draft, setDraft] = useState({ title: '', description: '', category: 'photo' as Memory['category'], date: new Date().toISOString().slice(0, 10) });

  const filtered = filter === 'all' ? memories : memories.filter((m) => m.category === filter);

  const togglePin = async (id: string) => {
    const m = memories.find((x) => x.id === id);
    if (!m) return;
    const pinned = !m.pinned;
    setMemories((mem) => mem.map((x) => (x.id === id ? { ...x, pinned } : x)));
    await supabase.from('memories').update({ pinned }).eq('id', id);
    burstConfetti({ particleCount: 15, spread: 40, origin: { y: 0.5 } });
  };

  const saveMemory = async () => {
    if (!burrow) return;
    const { data, error } = await supabase
      .from('memories')
      .insert({
        burrow_id: burrow.id,
        title: draft.title,
        description: draft.description || null,
        category: draft.category,
        date: draft.date,
      })
      .select('*')
      .single();
    if (error) return;
    setMemories((prev) => [data as Memory, ...prev]);
    setComposer(false);
    setDraft({ title: '', description: '', category: 'photo', date: new Date().toISOString().slice(0, 10) });
    burstConfetti({ particleCount: 30, spread: 60 });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}>
          <PixelIcon name="memory" size={40} className="text-muted-foreground" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-bold">Memory Vault</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Collectible pixel cards of your shared moments.
          </p>
        </div>
        <PixelButton size="md" onClick={() => setComposer(true)}>
          <PixelIcon name="plus" size={16} /> Save Memory
        </PixelButton>
      </div>

      <Reveal>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <SummaryTile label="Memories" value={memories.length} icon="memory" color="p-lavender" />
          <SummaryTile label="Pinned" value={memories.filter((m) => m.pinned).length} icon="star" color="p-yellow" />
          <SummaryTile label="Celebrations" value={memories.filter((m) => m.category === 'celebration').length} icon="cake" color="p-pink" />
          <SummaryTile label="Achievements" value={memories.filter((m) => m.category === 'achievement').length} icon="diamond" color="p-mint" />
        </div>
      </Reveal>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {FILTERS.map((f) => (
          <motion.button
            key={f}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setFilter(f)}
            className={cn(
              'px-3 py-1.5 rounded-md font-pixel text-xs uppercase capitalize',
              filter === f ? 'bg-primary text-primary-foreground' : 'bg-secondary',
            )}
            style={{ border: '2px solid hsl(var(--foreground))' }}
          >
            {f}
          </motion.button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <PixelCard className="p-6">
          <EmptyState
            icon={<PixelIcon name="memory" size={64} className="text-muted-foreground" />}
            title={filter === 'all' ? 'No memories yet' : `No ${filter} memories`}
            description="Save your favorite shared moments — they'll appear as collectible cards."
            action={<PixelButton onClick={() => setComposer(true)}>Save a memory</PixelButton>}
          />
        </PixelCard>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((m, i) => {
            const meta = CATEGORY_META[m.category];
            return (
              <Reveal key={m.id} delay={i * 0.06}>
                <MemoryCard
                  memory={m}
                  onClick={() => setSelected(m)}
                  onPin={() => togglePin(m.id)}
                  friend={(id: string) => friend(id)}
                  meta={meta}
                />
              </Reveal>
            );
          })}
        </div>
      )}

      {/* Detail modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/60" onClick={() => setSelected(null)} />
            <motion.div
              initial={{ scale: 0.85, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 22 }}
              className="relative bg-card rounded-md w-full max-w-md"
              style={{ border: '3px solid hsl(var(--foreground))', boxShadow: '6px 6px 0 0 hsl(var(--shadow-color) / 0.6)' }}
            >
              {selected.image_url ? (
                <div className="relative aspect-video bg-secondary">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={selected.image_url} alt={selected.title} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className={cn('aspect-video rounded-t-sm flex items-center justify-center border-b-2 border-foreground', `bg-${CATEGORY_META[selected.category].color}`)}>
                  <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 2, repeat: Infinity }}>
                    <PixelIcon name={CATEGORY_META[selected.category].icon} size={72} />
                  </motion.div>
                </div>
              )}
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-heading text-xl font-bold">{selected.title}</h2>
                  <button onClick={() => togglePin(selected.id)} className="p-1 hover:bg-muted rounded">
                    <PixelIcon name="star" size={18} className={selected.pinned ? 'text-yellow-500' : 'text-muted-foreground'} />
                  </button>
                </div>
                <p className="font-pixel text-[10px] text-muted-foreground mb-2">
                  {new Date(selected.date).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
                {selected.description && <p className="text-sm text-muted-foreground mb-3">{selected.description}</p>}
                <div className="flex items-center justify-between mt-4 border-t-2 border-foreground pt-3">
                  <PixelBadge color={`bg-${CATEGORY_META[selected.category].color} text-foreground`} size="sm">
                    {CATEGORY_META[selected.category].label}
                  </PixelBadge>
                  <PixelButton variant="ghost" size="sm" onClick={() => setSelected(null)}>Close</PixelButton>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Composer */}
      <AnimatePresence>
        {composer && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/50" onClick={() => setComposer(false)} />
            <motion.div
              initial={{ scale: 0.85, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 22 }}
              className="relative bg-card rounded-md w-full max-w-lg"
              style={{ border: '3px solid hsl(var(--foreground))', boxShadow: '6px 6px 0 0 hsl(var(--shadow-color) / 0.6)' }}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b-2 border-foreground">
                <span className="font-heading font-semibold text-lg">Save a memory</span>
                <button onClick={() => setComposer(false)} className="p-1.5 hover:bg-muted rounded-md">
                  <PixelIcon name="close" size={16} />
                </button>
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <label className="font-pixel text-[10px] uppercase text-muted-foreground">title</label>
                  <input
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    className="mt-1 w-full h-10 bg-secondary/40 rounded-md px-3 text-sm outline-none focus:ring-2 ring-primary"
                    style={{ border: '2px solid hsl(var(--foreground))' }}
                  />
                </div>
                <div>
                  <label className="font-pixel text-[10px] uppercase text-muted-foreground">description</label>
                  <textarea
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    rows={3}
                    className="mt-1 w-full bg-secondary/40 rounded-md p-2 text-sm outline-none focus:ring-2 ring-primary resize-none"
                    style={{ border: '2px solid hsl(var(--foreground))' }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-pixel text-[10px] uppercase text-muted-foreground">date</label>
                    <input
                      type="date"
                      value={draft.date}
                      onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                      className="mt-1 w-full h-10 bg-secondary/40 rounded-md px-3 text-sm outline-none focus:ring-2 ring-primary font-body"
                      style={{ border: '2px solid hsl(var(--foreground))' }}
                    />
                  </div>
                  <div>
                    <label className="font-pixel text-[10px] uppercase text-muted-foreground">category</label>
                    <select
                      value={draft.category}
                      onChange={(e) => setDraft({ ...draft, category: e.target.value as Memory['category'] })}
                      className="mt-1 w-full h-10 bg-secondary/40 rounded-md px-3 text-sm outline-none focus:ring-2 ring-primary font-body"
                      style={{ border: '2px solid hsl(var(--foreground))' }}
                    >
                      {Object.entries(CATEGORY_META).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <span className="font-pixel text-[10px] text-muted-foreground">photo upload coming soon</span>
                  <PixelButton onClick={saveMemory} disabled={!draft.title}>
                    <PixelIcon name="check" size={14} /> Save
                  </PixelButton>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MemoryCard({ memory, onClick, onPin, friend, meta }: { memory: Memory; onClick: () => void; onPin: () => void; friend: (id: string) => any; meta: typeof CATEGORY_META[keyof typeof CATEGORY_META] }) {
  return (
    <motion.div
      whileHover={{ y: -6, rotate: -1 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="bg-card rounded-md overflow-hidden cursor-pointer"
      style={{ border: '2px solid hsl(var(--foreground))', boxShadow: '4px 4px 0 0 hsl(var(--shadow-color) / 0.4)' }}
    >
      <div className="relative aspect-video bg-secondary">
        {memory.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={memory.image_url} alt={memory.title} className="w-full h-full object-cover" />
        ) : (
          <div className={cn('w-full h-full flex items-center justify-center', `bg-${meta.color}`)}>
            <PixelIcon name={meta.icon} size={56} />
          </div>
        )}
        <PixelBadge color={`bg-${meta.color} text-foreground`} size="xs" className="absolute top-2 left-2">
          {meta.label}
        </PixelBadge>
        {memory.pinned && (
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="absolute top-2 right-2 text-yellow-500"
          >
            <PixelIcon name="star" size={20} />
          </motion.div>
        )}
      </div>
      <div className="p-3">
        <h3 className="font-heading font-semibold text-base mb-0.5">{memory.title}</h3>
        <p className="font-pixel text-[10px] text-muted-foreground">
          {new Date(memory.date).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
        <div className="flex items-center justify-end mt-2">
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.85 }}
            onClick={(e) => { e.stopPropagation(); onPin(); }}
            className="hover:bg-secondary p-1 rounded"
          >
            <PixelIcon name="star" size={14} className={memory.pinned ? 'text-yellow-500' : 'text-muted-foreground'} />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

function SummaryTile({ label, value, icon, color }: { label: string; value: number; icon: PixelIconName; color: string }) {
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

'use client';

import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  InventoryPanel,
  PixelButton,
  EmptyState,
  Reveal,
} from '@/components/ui/pixel';
import { PixelIcon, type PixelIconName } from '@/components/icons/pixel-icon';
import { useBurrow } from '@/components/providers/burrow-provider';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase } from '@/lib/supabase';
import { burstConfetti } from '@/lib/confetti';
import { cn } from '@/lib/utils';
import { ROOMS, SHOP_CATALOG } from '@/components/providers/burrow-provider';

export default function RoomsPage() {
  const { roomItems, setRoomItems, burrow, loading } = useBurrow();
  const { user } = useAuth();
  const [activeRoom, setActiveRoom] = useState(ROOMS[0]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const place = async (item: (typeof SHOP_CATALOG)[number]) => {
    if (!burrow) return;
    const { data, error } = await supabase
      .from('room_items')
      .insert({
        burrow_id: burrow.id,
        room_id: activeRoom.id,
        icon: item.icon,
        label: item.label,
        x: 40,
        y: 40,
        w: item.w,
        h: item.h,
        color: item.color,
      })
      .select('*')
      .single();
    if (!error && data) {
      // Realtime will fire, but optimistic add is safe (dedup by id)
      setRoomItems((prev) => (prev.some((r) => r.id === data.id) ? prev : [...prev, data as any]));
      burstConfetti({ particleCount: 25, spread: 50, origin: { y: 0.5 } });
    }
  };

  const updatePos = async (id: string, x: number, y: number) => {
    setRoomItems((items) =>
      items.map((it) => (it.id === id ? { ...it, x, y } : it)),
    );
    // Persist (debounced implicitly — single update per drag end)
    await supabase
      .from('room_items')
      .update({ x, y })
      .eq('id', id);
  };

  const removeSelected = async () => {
    if (!selectedId) return;
    await supabase.from('room_items').delete().eq('id', selectedId);
    setRoomItems((items) => items.filter((it) => it.id !== selectedId));
    setSelectedId(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}>
          <PixelIcon name="rooms" size={40} className="text-muted-foreground" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-bold">Decorate Your Burrow</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Drag items around the room. Changes sync live for everyone.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {ROOMS.map((r) => (
          <motion.button
            key={r.id}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveRoom(r)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-md font-btn font-semibold text-sm',
              activeRoom.id === r.id ? 'bg-primary text-primary-foreground' : 'bg-secondary',
            )}
            style={{ border: '2px solid hsl(var(--foreground))' }}
          >
            <PixelIcon name="rooms" size={14} />
            {r.name}
          </motion.button>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1fr_280px] gap-5">
        <Reveal>
          <div
            ref={gridRef}
            className="relative bg-p-cream rounded-md overflow-hidden aspect-[16/10]"
            style={{ border: '3px solid hsl(var(--foreground))', boxShadow: '6px 6px 0 0 hsl(var(--shadow-color) / 0.5)' }}
          >
            <div
              className="absolute inset-0 opacity-50"
              style={{
                backgroundImage: `
                  linear-gradient(45deg, hsl(var(--foreground) / 0.06) 25%, transparent 25%),
                  linear-gradient(-45deg, hsl(var(--foreground) / 0.06) 25%, transparent 25%),
                  linear-gradient(45deg, transparent 75%, hsl(var(--foreground) / 0.06) 75%),
                  linear-gradient(-45deg, transparent 75%, hsl(var(--foreground) / 0.06) 75%)
                `,
                backgroundSize: '32px 32px',
                backgroundPosition: '0 0, 0 16px, 16px -16px, -16px 0px',
              }}
            />
            <div className="absolute top-0 inset-x-0 h-12 bg-p-lavender/40 border-b-2 border-foreground" />
            <div className="absolute top-3 left-4">
              <motion.div
                animate={{ x: [0, 60, 0] }}
                transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
              >
                <PixelIcon name="cloud" size={32} color="#FFFFFF" />
              </motion.div>
            </div>

            {roomItems
              .filter((it) => it.room_id === activeRoom.id)
              .map((item) => (
                <motion.div
                  key={item.id}
                  drag
                  dragMomentum={false}
                  onDragStart={() => setDraggingId(item.id)}
                  onDragEnd={(_e, info) => {
                    const rect = gridRef.current?.getBoundingClientRect();
                    if (!rect) return;
                    const xPct = Math.max(0, Math.min(85, ((info.point.x - rect.left) / rect.width) * 100 - 5));
                    const yPct = Math.max(0, Math.min(85, ((info.point.y - rect.top) / rect.height) * 100 - 5));
                    updatePos(item.id, xPct, yPct);
                    setDraggingId(null);
                  }}
                  onClick={() => setSelectedId(item.id)}
                  whileHover={{ cursor: 'grab', scale: 1.05 }}
                  whileDrag={{ cursor: 'grabbing', scale: 1.1, zIndex: 50 }}
                  className={cn(
                    'absolute flex flex-col items-center gap-1 p-2 rounded-md',
                    selectedId === item.id && 'ring-2 ring-primary',
                  )}
                  style={{ left: `${item.x}%`, top: `${item.y}%`, zIndex: draggingId === item.id ? 50 : 10 }}
                >
                  <div
                    className={cn('rounded-md flex items-center justify-center border-2 border-foreground', `bg-${item.color}`)}
                    style={{ width: 48, height: 48, boxShadow: '2px 2px 0 0 hsl(var(--shadow-color) / 0.4)' }}
                  >
                    <PixelIcon name={item.icon as PixelIconName} size={28} />
                  </div>
                  <span className="font-pixel text-[9px] bg-card/80 rounded px-1.5 py-0.5">{item.label}</span>
                </motion.div>
              ))}

            {roomItems.filter((it) => it.room_id === activeRoom.id).length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center text-center pointer-events-none">
                <div className="text-muted-foreground">
                  <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 2.5, repeat: Infinity }}
                    className="mx-auto mb-2"
                  >
                    <PixelIcon name="bed" size={48} className="opacity-50" />
                  </motion.div>
                  <p className="font-pixel text-xs">drag items from the shop →</p>
                </div>
              </div>
            )}

            {selectedId && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-card rounded-md flex items-center gap-2 p-1"
                style={{ border: '2px solid hsl(var(--foreground))' }}
              >
                <PixelButton variant="ghost" size="sm" onClick={removeSelected}>
                  <PixelIcon name="trash" size={14} />
                </PixelButton>
                <span className="font-pixel text-[10px] px-1 text-muted-foreground">
                  {roomItems.find((i) => i.id === selectedId)?.label}
                </span>
              </motion.div>
            )}
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <InventoryPanel title="Decor Shop" icon={<PixelIcon name="coin" size={16} />} subtitle="coins earned from pet care">
            <div className="grid grid-cols-3 gap-2">
              {SHOP_CATALOG.map((item) => (
                <motion.button
                  key={`${item.label}-${item.price}`}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => place(item)}
                  className="bg-secondary/40 rounded-md p-2 flex flex-col items-center gap-1 hover:bg-accent/30 transition-colors"
                  style={{ border: '2px solid hsl(var(--foreground))' }}
                >
                  <div className={cn('w-10 h-10 rounded-md flex items-center justify-center border-2 border-foreground', `bg-${item.color}`)}>
                    <PixelIcon name={item.icon as PixelIconName} size={22} />
                  </div>
                  <span className="font-pixel text-[9px] text-center leading-tight">{item.label}</span>
                  <div className="flex items-center gap-0.5 text-[10px] font-pixel text-yellow-600">
                    <PixelIcon name="coin" size={10} />
                    {item.price}
                  </div>
                </motion.button>
              ))}
            </div>
            <div className="mt-3 bg-p-yellow/40 rounded-md p-2 border-2 border-foreground flex items-center gap-2 text-xs">
              <PixelIcon name="spark" size={14} className="text-yellow-600" />
              <span className="font-pixel">earn coins feeding {burrow ? 'the pet' : 'Mochi'}</span>
            </div>
          </InventoryPanel>
        </Reveal>
      </div>
    </div>
  );
}

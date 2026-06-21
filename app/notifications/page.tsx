'use client';

import { motion } from 'framer-motion';
import { InventoryPanel, PixelBadge, EmptyState } from '@/components/ui/pixel';
import { PixelIcon, type PixelIconName } from '@/components/icons/pixel-icon';
import { useBurrow } from '@/components/providers/burrow-provider';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import { useAuth } from '@/components/providers/auth-provider';

const ICON_BY_TYPE: Record<string, PixelIconName> = {
  invite: 'gift',
  message: 'chat',
  snap: 'snap',
  pet: 'carrot',
  birthday: 'cake',
  system: 'bell',
};

export default function NotificationsPage() {
  const { notifications } = useBurrow();
  const { user } = useAuth();

  const markRead = async (id: string) => {
    await supabase.from('notifications').update({ read: true }).eq('id', id);
  };

  const markAllRead = async () => {
    if (!user) return;
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', user.id)
      .eq('read', false);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl font-bold">Notifications</h1>
          <p className="text-sm text-muted-foreground mt-1">gentle nudges from your burrow</p>
        </div>
        {notifications.some((n) => !n.read) && (
          <button
            onClick={markAllRead}
            className="font-pixel text-[10px] uppercase text-muted-foreground hover:text-foreground"
          >
            mark all read
          </button>
        )}
      </div>

      <InventoryPanel title="Inbox" icon={<PixelIcon name="bell" size={16} />}>
        {notifications.length === 0 ? (
          <EmptyState
            icon={<PixelIcon name="bell" size={48} className="text-muted-foreground" />}
            title="All caught up"
            description="No new notifications right now. Enjoy the cozy silence."
          />
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => (
              <motion.button
                key={n.id}
                whileHover={{ x: 4 }}
                onClick={() => !n.read && markRead(n.id)}
                className={cn(
                  'flex items-start gap-3 p-3 rounded-md border-2 text-left w-full',
                  n.read ? 'bg-secondary/20 border-foreground/30 opacity-70' : 'bg-secondary/40 border-foreground/60',
                )}
              >
                <div className={`w-8 h-8 rounded-md flex items-center justify-center border-2 border-foreground bg-p-${(['mint', 'pink', 'sky', 'lavender', 'peach', 'yellow'] as const)[Math.floor(Math.random() * 6)]}`}>
                  <PixelIcon name={ICON_BY_TYPE[n.type] ?? 'bell'} size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">{n.title}</p>
                  {n.body && <p className="text-xs text-muted-foreground mt-0.5">{n.body}</p>}
                </div>
                {!n.read && <PixelBadge color="bg-primary text-primary-foreground" size="xs">new</PixelBadge>}
              </motion.button>
            ))}
          </div>
        )}
      </InventoryPanel>
    </div>
  );
}

'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, MOODS, type Profile, type Burrow, type Pet, type Snap, type Message, type Reaction, type RoomItem, type Memory, type Notification } from '@/lib/supabase';
import { useAuth } from '@/components/providers/auth-provider';

export type Mood = { id: string; label: string; emoji: string; color: string };
const moods: Mood[] = MOODS.map((m) => ({ ...m } as Mood));

export type RoomItemData = RoomItem & { authorColor?: string };
export const SHOP_CATALOG = [
  { icon: 'bed', label: 'Cozy Bed', price: 120, color: 'p-pink', w: 1, h: 2 },
  { icon: 'plant', label: 'Leafy Friend', price: 60, color: 'p-mint', w: 1, h: 2 },
  { icon: 'lamp', label: 'Glow Lamp', price: 80, color: 'p-yellow', w: 1, h: 3 },
  { icon: 'rug', label: 'Fluffy Rug', price: 150, color: 'p-cream', w: 3, h: 1 },
  { icon: 'shelf', label: 'Book Shelf', price: 200, color: 'p-peach', w: 1, h: 3 },
  { icon: 'bed', label: 'Cloud Bed', price: 240, color: 'p-lavender', w: 1, h: 2 },
  { icon: 'plant', label: 'Cactus Pal', price: 70, color: 'p-mint', w: 1, h: 2 },
  { icon: 'lamp', label: 'Moon Lamp', price: 95, color: 'p-sky', w: 1, h: 3 },
  { icon: 'rug', label: 'Star Rug', price: 180, color: 'p-yellow', w: 3, h: 1 },
  { icon: 'shelf', label: 'Trophy Shelf', price: 220, color: 'p-peach', w: 1, h: 3 },
];

export const ROOMS = [
  { id: 'r-1', name: 'Cozy Den', color: 'p-pink' },
  { id: 'r-2', name: 'Reading Nook', color: 'p-lavender' },
  { id: 'r-3', name: 'Sun Room', color: 'p-mint' },
];

// Hardcoded planner/expenses live client-side initially to keep scope contained;
// they are not part of realtime sync but can be persisted to memories later.
export type PlannerItem = {
  id: string;
  title: string;
  date: string;
  time: string;
  category: 'event' | 'hangout' | 'pet' | 'reminder' | 'birthday';
  icon: string;
  color: string;
  done?: boolean;
};

export type ExpenseItem = {
  id: string;
  title: string;
  amount: number;
  paidBy: string;
  date: string;
  category: string;
  splitBetween: string[];
};

interface BurrowContextValue {
  loading: boolean;
  error: string | null;
  burrow: Burrow | null;
  members: Profile[];
  pet: Pet | null;
  snaps: Snap[];
  messages: Message[];
  reactions: Reaction[];
  roomItems: RoomItem[];
  memories: Memory[];
  notifications: Notification[];
  moods: Mood[];
  moodById: (id: string | null | undefined) => Mood | undefined;
  friend: (id: string) => Profile | undefined;
  // mutators
  setPet: React.Dispatch<React.SetStateAction<Pet | null>>;
  setSnaps: React.Dispatch<React.SetStateAction<Snap[]>>;
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  setRoomItems: React.Dispatch<React.SetStateAction<RoomItem[]>>;
  setMemories: React.Dispatch<React.SetStateAction<Memory[]>>;
  refreshAll: () => Promise<void>;
  // static demo data (kept for planner/expenses tabs)
  planner: PlannerItem[];
  expenses: ExpenseItem[];
}

const BurrowContext = createContext<BurrowContextValue | null>(null);

// Demo planner data kept client-side to avoid over-scoping the migration
const DEMO_PLANNER: PlannerItem[] = [
  { id: 'pl-1', title: 'Movie marathon', date: '2026-06-21', time: '19:00', category: 'hangout', icon: 'film', color: 'p-sky' },
  { id: 'pl-2', title: 'Feed Mochi', date: '2026-06-21', time: '08:00', category: 'pet', icon: 'carrot', color: 'p-mint', done: true },
  { id: 'pl-3', title: 'Ben birthday bash', date: '2026-06-30', time: '17:30', category: 'birthday', icon: 'cake', color: 'p-pink' },
  { id: 'pl-4', title: 'Rooftop picnic', date: '2026-06-24', time: '12:00', category: 'hangout', icon: 'basket', color: 'p-peach' },
  { id: 'pl-5', title: 'Pet grooming', date: '2026-06-23', time: '15:00', category: 'pet', icon: 'brush', color: 'p-lavender' },
];
const DEMO_EXPENSES: ExpenseItem[] = [];

export function BurrowProvider({ children }: { children: React.ReactNode }) {
  const { user, session, burrow: authBurrow } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [burrow, setBurrow] = useState<Burrow | null>(null);
  const [members, setMembers] = useState<Profile[]>([]);
  const [pet, setPet] = useState<Pet | null>(null);
  const [snaps, setSnaps] = useState<Snap[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [roomItems, setRoomItems] = useState<RoomItem[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [channels, setChannels] = useState<RealtimeChannel[]>([]);

  const loadAll = useCallback(async (burrowId: string) => {
    setError(null);
    try {
      const [
        membersRes,
        petRes,
        snapsRes,
        messagesRes,
        roomItemsRes,
        memoriesRes,
        reactionsRes,
        notificationsRes,
      ] = await Promise.all([
        supabase.from('burrow_members').select('profiles(*)').eq('burrow_id', burrowId).order('joined_at', { ascending: true }),
        supabase.from('pets').select('*').eq('burrow_id', burrowId).maybeSingle(),
        supabase.from('snaps').select('*').eq('burrow_id', burrowId).order('created_at', { ascending: false }).limit(50),
        supabase.from('messages').select('*').eq('burrow_id', burrowId).order('created_at', { ascending: true }).limit(200),
        supabase.from('room_items').select('*').eq('burrow_id', burrowId).order('created_at', { ascending: true }),
        supabase.from('memories').select('*').eq('burrow_id', burrowId).order('created_at', { ascending: false }),
        supabase.from('reactions').select('*, message:messages(burrow_id)').order('created_at', { ascending: true }),
        supabase.from('notifications').select('*').or(`user_id.eq.${user?.id},user_id.is.null`).order('created_at', { ascending: false }).limit(30),
      ]);
      // filter reactions to this burrow (the join returns message.burrow_id)
      const burrowReactions = (reactionsRes.data ?? []).filter((r: any) => r.message?.burrow_id === burrowId) as any[];
      const memberProfiles = (membersRes.data ?? [])
        .map((m: any) => m.profiles)
        .filter(Boolean) as Profile[];
      setMembers(memberProfiles);
      setPet((petRes.data as Pet | null) ?? null);
      setSnaps((snapsRes.data as Snap[]) ?? []);
      setMessages((messagesRes.data as Message[]) ?? []);
      setRoomItems((roomItemsRes.data as RoomItem[]) ?? []);
      setMemories((memoriesRes.data as Memory[]) ?? []);
      setReactions((burrowReactions as Reaction[]) ?? []);
      setNotifications((notificationsRes.data as Notification[]) ?? []);
    } catch (e: any) {
      setError(e.message ?? 'Failed to load burrow');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Load whenever the auth burrow changes
  useEffect(() => {
    if (!authBurrow) {
      setBurrow(null);
      setMembers([]);
      setPet(null);
      setSnaps([]);
      setMessages([]);
      setReactions([]);
      setRoomItems([]);
      setMemories([]);
      setNotifications([]);
      setLoading(false);
      return;
    }
    setBurrow(authBurrow);
    setLoading(true);
    loadAll(authBurrow.id);
  }, [authBurrow?.id]);

  // Realtime subscriptions
  useEffect(() => {
    if (!burrow) {
      return;
    }
    // Tear down old channels
    channels.forEach((c) => supabase.removeChannel(c));

    const bid = burrow.id;
    const newChannels: RealtimeChannel[] = [];

    // Messages
    newChannels.push(
      supabase
        .channel(`messages-${bid}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `burrow_id=eq.${bid}` }, (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        })
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages', filter: `burrow_id=eq.${bid}` }, (payload) => {
          setMessages((prev) => prev.filter((m) => m.id !== (payload.old as any).id));
        })
        .subscribe(),
    );

    // Snaps
    newChannels.push(
      supabase
        .channel(`snaps-${bid}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'snaps', filter: `burrow_id=eq.${bid}` }, (payload) => {
          setSnaps((prev) => [payload.new as Snap, ...prev]);
        })
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'snaps', filter: `burrow_id=eq.${bid}` }, (payload) => {
          setSnaps((prev) => prev.filter((s) => s.id !== (payload.old as any).id));
        })
        .subscribe(),
    );

    // Pet updates
    newChannels.push(
      supabase
        .channel(`pet-${bid}`)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'pets', filter: `burrow_id=eq.${bid}` }, (payload) => {
          setPet(payload.new as Pet);
        })
        .subscribe(),
    );

    // Room items
    newChannels.push(
      supabase
        .channel(`room_items-${bid}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'room_items', filter: `burrow_id=eq.${bid}` }, (payload) => {
          setRoomItems((prev) => prev.some((r) => r.id === (payload.new as RoomItem).id) ? prev : [...prev, payload.new as RoomItem]);
        })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'room_items', filter: `burrow_id=eq.${bid}` }, (payload) => {
          setRoomItems((prev) => prev.map((r) => (r.id === (payload.new as RoomItem).id ? payload.new as RoomItem : r)));
        })
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'room_items', filter: `burrow_id=eq.${bid}` }, (payload) => {
          setRoomItems((prev) => prev.filter((r) => r.id !== (payload.old as any).id));
        })
        .subscribe(),
    );

    // Memories
    newChannels.push(
      supabase
        .channel(`memories-${bid}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'memories', filter: `burrow_id=eq.${bid}` }, (payload) => {
          setMemories((prev) => [payload.new as Memory, ...prev]);
        })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'memories', filter: `burrow_id=eq.${bid}` }, (payload) => {
          setMemories((prev) => prev.map((m) => (m.id === (payload.new as Memory).id ? payload.new as Memory : m)));
        })
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'memories', filter: `burrow_id=eq.${bid}` }, (payload) => {
          setMemories((prev) => prev.filter((m) => m.id !== (payload.old as any).id));
        })
        .subscribe(),
    );

    // Reactions
    newChannels.push(
      supabase
        .channel(`reactions-${bid}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reactions' }, (payload) => {
          const r = payload.new as Reaction;
          // Re-check filtering client-side because reactions table doesn't have burrow_id
          setMessages((prev) => {
            const msg = prev.find((m) => m.id === r.message_id);
            if (!msg) return prev; // ignore reactions for messages not in this burrow
            return prev;
          });
          // Add reaction if its message is ours
          setMessages((prevMsgs) => {
            const exists = prevMsgs.some((m) => m.id === r.message_id);
            if (exists) setReactions((prev) => [...prev, r]);
            return prevMsgs;
          });
        })
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'reactions' }, (payload) => {
          const r = payload.old as Reaction;
          setReactions((prev) => prev.filter((re) => re.id !== r.id));
        })
        .subscribe(),
    );

    // Members / profiles
    newChannels.push(
      supabase
        .channel(`members-${bid}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'burrow_members', filter: `burrow_id=eq.${bid}` }, () => {
          // Reload members
          (async () => {
            const { data } = await supabase
              .from('burrow_members')
              .select('profiles(*)')
              .eq('burrow_id', bid)
              .order('joined_at', { ascending: true });
            setMembers((data ?? []).map((m: any) => m.profiles).filter(Boolean));
          })();
        })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, (payload) => {
          setMembers((prev) => prev.map((m) => (m.id === (payload.new as Profile).id ? payload.new as Profile : m)));
        })
        .subscribe(),
    );

    // Notifications
    newChannels.push(
      supabase
        .channel(`notifications-${bid}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
          const n = payload.new as Notification;
          if (n.user_id && n.user_id !== user?.id && n.user_id !== null) return;
          setNotifications((prev) => [n, ...prev]);
        })
        .subscribe(),
    );

    setChannels(newChannels);

    return () => {
      newChannels.forEach((c) => supabase.removeChannel(c));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [burrow?.id]);

  const friend = (id: string) => members.find((f) => f.id === id);
  const moodById = (id: string | null | undefined) => moods.find((m) => m.id === id);

  return (
    <BurrowContext.Provider
      value={{
        loading,
        error,
        burrow,
        members,
        pet,
        snaps,
        messages,
        reactions,
        roomItems,
        memories,
        notifications,
        moods,
        moodById,
        friend,
        setPet,
        setSnaps,
        setMessages,
        setRoomItems,
        setMemories,
        refreshAll: () => (burrow ? loadAll(burrow.id) : Promise.resolve()),
        planner: DEMO_PLANNER,
        expenses: DEMO_EXPENSES,
      }}
    >
      {children}
    </BurrowContext.Provider>
  );
}

export function useBurrow() {
  const ctx = useContext(BurrowContext);
  if (!ctx) throw new Error('useBurrow must be used inside BurrowProvider');
  return ctx;
}

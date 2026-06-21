import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase env vars. Expected NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// ============== Types ==============
export type Profile = {
  id: string;
  email: string;
  username: string | null;
  display_name: string | null;
  avatar_token: string;
  color: string;
  status: string;
  mood_id: string | null;
  is_online: boolean;
  created_at: string;
  updated_at: string;
};

export type Burrow = {
  id: string;
  name: string;
  owner_id: string;
  invite_code: string;
  founded_at: string;
  created_at: string;
};

export type BurrowMember = {
  id: string;
  burrow_id: string;
  user_id: string;
  role: string;
  pet_role: string | null;
  joined_at: string;
};

export type Pet = {
  id: string;
  burrow_id: string;
  name: string;
  species: string;
  mood: 'happy' | 'sleepy' | 'hungry' | 'playful' | 'sick';
  level: number;
  xp: number;
  xp_to_next: number;
  happiness: number;
  fullness: number;
  energy: number;
  cleanliness: number;
  last_fed_at: string | null;
  updated_at: string;
};

export type Snap = {
  id: string;
  burrow_id: string;
  author_id: string;
  caption: string | null;
  image_url: string | null;
  sticker: string;
  mood_id: string | null;
  expires_in_min: number;
  created_at: string;
};

export type Message = {
  id: string;
  burrow_id: string;
  author_id: string;
  text: string | null;
  type: 'text' | 'sticker' | 'gif' | 'voice' | 'image';
  media: string | null;
  duration: string | null;
  created_at: string;
};

export type Reaction = {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
};

export type RoomItem = {
  id: string;
  burrow_id: string;
  room_id: string;
  icon: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  created_by: string;
  created_at: string;
};

export type Memory = {
  id: string;
  burrow_id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  category: 'photo' | 'milestone' | 'achievement' | 'celebration';
  date: string;
  pinned: boolean;
  created_by: string;
  created_at: string;
};

export type Notification = {
  id: string;
  burrow_id: string | null;
  user_id: string | null;
  type: string;
  title: string;
  body: string | null;
  read: boolean;
  created_at: string;
};

export const MOODS = [
  { id: 'm-1', label: 'Cozy', emoji: '☕', color: 'p-peach' },
  { id: 'm-2', label: 'Sparkly', emoji: '✨', color: 'p-yellow' },
  { id: 'm-3', label: 'Dreamy', emoji: '🌙', color: 'p-lavender' },
  { id: 'm-4', label: 'Bubbly', emoji: '🫧', color: 'p-sky' },
  { id: 'm-5', label: 'Bouncy', emoji: '🧸', color: 'p-pink' },
  { id: 'm-6', label: 'Leafy', emoji: '🌿', color: 'p-mint' },
  { id: 'm-7', label: 'Sleepy', emoji: '😴', color: 'p-cream' },
  { id: 'm-8', label: 'Giggly', emoji: '🍓', color: 'p-pink' },
] as const;

export const COLORS = ['p-mint', 'p-pink', 'p-sky', 'p-lavender', 'p-peach', 'p-yellow'] as const;
export const AVATAR_TOKENS = ['avatar-sprout', 'avatar-cleo', 'avatar-max', 'avatar-suki', 'avatar-ben'] as const;

export function moodById(id: string | null | undefined) {
  return MOODS.find((m) => m.id === id);
}

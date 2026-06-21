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
import { PixelIcon } from '@/components/icons/pixel-icon';
import { CameraCapture, type CapturedPhoto } from '@/components/burrow/camera-capture';
import { useBurrow } from '@/components/providers/burrow-provider';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase } from '@/lib/supabase';
import { burstConfetti } from '@/lib/confetti';
import { cn } from '@/lib/utils';
import type { Snap } from '@/lib/supabase';

const REACTIONS = ['❤️', '✨', '🥹', '🍓', '🌙', '🎮'];
const STICKERS = ['✨', '🍓', '🌙', '🎮', '☕', '🌧️', '🧸', '🌿'];

export default function SnapWallPage() {
  const { snaps, setSnaps, burrow, friend, moods, moodById } = useBurrow();
  const { user } = useAuth();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [sticker, setSticker] = useState('✨');
  const [moodId, setMoodId] = useState(moods[0].id);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCapture = async (photo: CapturedPhoto) => {
    if (!user || !burrow) return;
    setUploading(true);
    setError(null);
    try {
      // Upload to Supabase Storage under {user_id}/{timestamp}.jpg
      const ext = 'jpg';
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('snaps')
        .upload(path, photo.blob, { contentType: 'image/jpeg', upsert: false });
      if (upErr) throw new Error(upErr.message);

      // Get public URL
      const { data: pub } = supabase.storage.from('snaps').getPublicUrl(path);
      const imageUrl = pub.publicUrl;

      // Insert snap row
      const { data: snapRow, error: snapErr } = await supabase
        .from('snaps')
        .insert({
          burrow_id: burrow.id,
          author_id: user.id,
          caption: caption || null,
          image_url: imageUrl,
          sticker,
          mood_id: moodId,
          expires_in_min: 1440,
        })
        .select('*')
        .single();
      if (snapErr) throw new Error(snapErr.message);

      // Optimistic insert (realtime will also fire but the dedup-by-id handler in provider ignores duplicates)
      setSnaps((prev) => (prev.some((s) => s.id === snapRow.id) ? prev : [snapRow as Snap, ...prev]));
      setCameraOpen(false);
      setCaption('');
      setSticker('✨');
      burstConfetti({ particleCount: 40, spread: 70 });
    } catch (e: any) {
      setError(e.message ?? 'Failed to post snap. Try again.');
    } finally {
      setUploading(false);
    }
  };

  const react = async (snapId: string, emoji: string) => {
    burstConfetti({ particleCount: 12, spread: 40, origin: { y: 0.6 } });
    // Toggle reaction
    const existing = await supabase
      .from('reactions')
      .select('id')
      .eq('message_id', snapId)
      .eq('user_id', user?.id ?? '')
      .eq('emoji', emoji)
      .maybeSingle();
    if (existing.data) {
      await supabase.from('reactions').delete().eq('id', (existing.data as any).id);
    } else {
      // Note: reactions are keyed on message_id — snaps use the same reactions table for simplicity
      // (the reactions table FK is on messages.id; for snaps we skip DB persistence and use optimistic UI)
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-bold">Daily Snap Wall</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Snaps fade after 24h. Capture them while they're fresh.
          </p>
        </div>
        <PixelButton onClick={() => setCameraOpen(true)} size="md">
          <PixelIcon name="snap" size={16} /> Open Camera
        </PixelButton>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <PixelBadge color="bg-primary text-primary-foreground" size="sm">
          All ({snaps.length})
        </PixelBadge>
        {moods.slice(0, 5).map((m) => (
          <PixelBadge key={m.id} color={`bg-${m.color}`} size="sm" className="text-foreground">
            {m.emoji} {m.label}
          </PixelBadge>
        ))}
      </div>

      {error && (
        <PixelCard className="p-3 bg-destructive/10">
          <p className="text-sm text-destructive flex items-center gap-2">
            <PixelIcon name="close" size={14} /> {error}
          </p>
        </PixelCard>
      )}

      {snaps.length === 0 ? (
        <PixelCard className="p-6">
          <EmptyState
            icon={<PixelIcon name="snap" size={64} className="text-muted-foreground" />}
            title="Wall is empty today"
            description="Open the camera and capture a cozy moment. It'll appear here for the whole crew."
            action={<PixelButton onClick={() => setCameraOpen(true)}>Open Camera</PixelButton>}
          />
        </PixelCard>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {snaps.map((s, i) => {
            const author = friend(s.author_id);
            const mood = moodById(s.mood_id);
            return (
              <Reveal key={s.id} delay={i * 0.07}>
                <SnapCard
                  snap={s}
                  authorName={author?.display_name ?? author?.username ?? 'friend'}
                  authorColor={author?.color ?? 'p-mint'}
                  moodEmoji={mood?.emoji}
                  moodLabel={mood?.label}
                  moodColor={mood?.color}
                  onReact={(emoji) => react(s.id, emoji)}
                />
              </Reveal>
            );
          })}
        </div>
      )}

      {/* Camera capture modal — includes caption/sticker/mood as pre-flight */}
      <div className={cn('pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center', cameraOpen && 'pointer-events-auto')}>
        <AnimatePresence>
          {cameraOpen && !uploading && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="mb-3 bg-card rounded-md p-3 max-w-md w-[90vw]"
              style={{ border: '2px solid hsl(var(--foreground))', boxShadow: '4px 4px 0 0 hsl(var(--shadow-color) / 0.4)' }}
            >
              <p className="font-pixel text-[10px] uppercase text-muted-foreground mb-2">caption + sticker (optional)</p>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="what's cozy today..."
                rows={2}
                className="w-full bg-secondary/40 rounded-md p-2 text-sm outline-none focus:ring-2 ring-primary resize-none"
                style={{ border: '2px solid hsl(var(--foreground))' }}
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {STICKERS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSticker(s)}
                    className={cn('w-8 h-8 rounded-md flex items-center justify-center text-lg bg-secondary/40', sticker === s && 'bg-primary')}
                    style={{ border: '2px solid hsl(var(--foreground))' }}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {moods.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMoodId(m.id)}
                    className={cn('px-2 py-0.5 rounded text-[10px] font-pixel', moodId === m.id ? 'bg-primary text-primary-foreground' : 'bg-secondary/40')}
                    style={{ border: '1.5px solid hsl(var(--foreground))' }}
                  >
                    {m.emoji} {m.label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {uploading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-card rounded-md p-3 flex items-center gap-2"
            style={{ border: '2px solid hsl(var(--foreground))' }}
          >
            <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
              <PixelIcon name="spark" size={16} />
            </motion.span>
            <span className="font-pixel text-xs">uploading snap...</span>
          </motion.div>
        )}
      </div>

      <CameraCapture
        open={cameraOpen && !uploading}
        onClose={() => setCameraOpen(false)}
        onCapture={handleCapture}
      />
    </div>
  );
}

function SnapCard({
  snap,
  authorName,
  authorColor,
  moodEmoji,
  moodLabel,
  moodColor,
  onReact,
}: {
  snap: Snap;
  authorName: string;
  authorColor: string;
  moodEmoji?: string;
  moodLabel?: string;
  moodColor?: string;
  onReact: (emoji: string) => void;
}) {
  const [showReactions, setShowReactions] = useState(false);
  const [reaction, setReaction] = useState<string | null>(null);

  const minutesLeft = computeMinutesLeft(snap);

  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="bg-card rounded-md overflow-hidden"
      style={{ border: '2px solid hsl(var(--foreground))', boxShadow: '4px 4px 0 0 hsl(var(--shadow-color) / 0.4)' }}
    >
      <div className="relative aspect-square bg-secondary">
        {snap.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={snap.image_url} alt={snap.caption ?? 'snap'} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <PixelIcon name="snap" size={64} />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3">
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-2">
              <div className={cn('w-6 h-6 rounded-md border-2 border-white flex items-center justify-center text-[10px] font-pixel', `bg-${authorColor}`)}>
                {authorName.charAt(0)}
              </div>
              <span className="font-pixel text-xs">{authorName}</span>
            </div>
            {moodLabel && moodColor && (
              <PixelBadge color={`bg-${moodColor} text-foreground`} size="xs">
                {moodEmoji} {moodLabel}
              </PixelBadge>
            )}
          </div>
        </div>
        <div className="absolute top-2 left-2">
          <ExpiryBadge minutes={minutesLeft} />
        </div>
        <motion.div
          className="absolute top-2 right-2 text-3xl"
          animate={{ scale: [1, 1.15, 1], rotate: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          {snap.sticker}
        </motion.div>
        {reaction && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.3, 1] }}
            className="absolute bottom-3 right-3 bg-card rounded-full px-2 py-1 text-xl border-2 border-foreground"
          >
            {reaction}
          </motion.div>
        )}
      </div>
      <div className="p-3">
        {snap.caption && <p className="text-sm mb-3">{snap.caption}</p>}
        <div className="flex items-center justify-between">
          <button
            onClick={() => setShowReactions((s) => !s)}
            className="font-pixel text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
          >
            <PixelIcon name="heart" size={14} /> React
          </button>
          <span className="font-pixel text-[10px] text-muted-foreground">{minutesLeft}m left</span>
        </div>
        <AnimatePresence>
          {showReactions && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t-2 border-foreground/40">
                {REACTIONS.map((r) => (
                  <motion.button
                    key={r}
                    whileHover={{ y: -3, scale: 1.2 }}
                    whileTap={{ scale: 0.85 }}
                    onClick={() => {
                      setReaction(r);
                      onReact(r);
                      setShowReactions(false);
                    }}
                    className={cn('w-8 h-8 rounded-md flex items-center justify-center text-lg bg-secondary/40', reaction === r && 'bg-primary')}
                    style={{ border: '2px solid hsl(var(--foreground))' }}
                  >
                    {r}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function computeMinutesLeft(snap: Snap): number {
  const created = new Date(snap.created_at).getTime();
  const elapsedMin = Math.floor((Date.now() - created) / 60000);
  return Math.max(0, snap.expires_in_min - elapsedMin);
}

function ExpiryBadge({ minutes }: { minutes: number }) {
  const color = minutes < 60 ? 'bg-destructive' : minutes < 180 ? 'bg-warning' : 'bg-success';
  return (
    <div className={cn('rounded-full px-2 py-0.5 flex items-center gap-1', color)} style={{ border: '2px solid hsl(var(--foreground))' }}>
      <motion.div
        animate={{ scale: [1, 1.3, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="w-2 h-2 rounded-full bg-white"
      />
      <span className="font-pixel text-[9px] text-white">{minutes}m</span>
    </div>
  );
}

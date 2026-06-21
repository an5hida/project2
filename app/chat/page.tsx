'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PixelButton, PixelBadge, EmptyState } from '@/components/ui/pixel';
import { PixelIcon } from '@/components/icons/pixel-icon';
import { useBurrow } from '@/components/providers/burrow-provider';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase, type Message } from '@/lib/supabase';
import { burstConfetti } from '@/lib/confetti';
import { cn } from '@/lib/utils';

const STICKERS = [
  { id: 'pet', emoji: '🐰' },
  { id: 'spark', emoji: '✨' },
  { id: 'heart', emoji: '❤️' },
  { id: 'smile', emoji: '😊' },
  { id: 'sleepy', emoji: '😴' },
  { id: 'carrot', emoji: '🥕' },
];
const REACTIONS = ['❤️', '✨', '😂', '🔥', '🥹', '🌙'];

export default function ChatPage() {
  const [input, setInput] = useState('');
  const [stickersOpen, setStickersOpen] = useState(false);
  const [activeReaction, setActiveReaction] = useState<string | null>(null);

  const [recording, setRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { messages, reactions, burrow, friend, members, loading, error } = useBurrow();
  const { user } = useAuth();
  const [sendError, setSendError] = useState<string | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setRecordTime((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  const sendMessage = async (partial: Partial<Message>) => {
    if (!user || !burrow) return;
    const msg: Partial<Message> = {
      burrow_id: burrow.id,
      author_id: user.id,
      created_at: new Date().toISOString(),
      type: 'text',
      ...partial,
    };
    const { data: inserted, error: insertError } = await supabase.from('messages').insert(msg).select('*').single();
    if (insertError) {
      setSendError(insertError.message);
      setTimeout(() => setSendError(null), 4000);
      return;
    }
    // Realtime subscription will add it to the list; provider dedups by id
    void inserted;
  };

  const sendText = () => {
    if (!input.trim()) return;
    sendMessage({ type: 'text', text: input });
    setInput('');
  };

  const sendSticker = (s: (typeof STICKERS)[number]) => {
    sendMessage({ type: 'sticker', media: s.id, text: s.emoji });
    setStickersOpen(false);
    burstConfetti({ particleCount: 15, spread: 50 });
  };

  const startRecording = () => {
    setRecording(true);
    setRecordTime(0);
  };
  const stopRecording = () => {
    sendMessage({ type: 'voice', duration: `0:${recordTime.toString().padStart(2, '0')}` });
    setRecording(false);
    setRecordTime(0);
  };

  const toggleReaction = async (msgId: string, emoji: string) => {
    if (!user) return;
    burstConfetti({ particleCount: 8, spread: 30 });
    // Check if user has this reaction
    const { data: existing } = await supabase
      .from('reactions')
      .select('id')
      .eq('message_id', msgId)
      .eq('user_id', user.id)
      .eq('emoji', emoji)
      .maybeSingle();
    if (existing) {
      await supabase.from('reactions').delete().eq('id', (existing as any).id);
    } else {
      await supabase.from('reactions').insert({
        message_id: msgId,
        user_id: user.id,
        emoji,
      });
    }
  };

  // Group reactions by message_id and emoji
  const reactionsByMessage = (messageId: string) => {
    const list = reactions.filter((r) => r.message_id === messageId);
    const grouped: { emoji: string; count: number; reactedByYou?: boolean; firstId: string }[] = [];
    for (const r of list) {
      const g = grouped.find((x) => x.emoji === r.emoji);
      if (g) {
        g.count += 1;
        if (r.user_id === user?.id) g.reactedByYou = true;
      } else {
        grouped.push({ emoji: r.emoji, count: 1, reactedByYou: r.user_id === user?.id ? true : undefined, firstId: r.id });
      }
    }
    return grouped;
  };

  const onlineMembers = members ?? [];
  const onlineCount = onlineMembers.filter((m) => m.is_online).length;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}>
          <PixelIcon name="chat" size={40} className="text-muted-foreground" />
        </motion.div>
        <p className="font-pixel text-xs text-muted-foreground mt-3">opening the chat...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {(error || sendError) && (
        <div className="p-3 bg-destructive/10 rounded-md border-2 border-destructive text-xs text-destructive flex items-center gap-2">
          <PixelIcon name="close" size={14} />
          {sendError ? `Couldn't send: ${sendError}` : `Couldn't load chat: ${error}`}
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">Burrow Chat</h1>
          <div className="flex items-center gap-2 mt-1">
            {onlineMembers.slice(0, 5).map((m) => (
              <div key={m.id} className={cn('relative w-7 h-7 rounded-md border-2 border-foreground flex items-center justify-center text-[10px] font-pixel', `bg-${m.color}`)}>
                {(m.display_name ?? m.username ?? 'F').charAt(0)}
                {m.is_online && <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 rounded-full bg-success border border-foreground" />}
              </div>
            ))}
            <span className="font-pixel text-[10px] text-muted-foreground ml-1">{onlineCount} online</span>
          </div>
        </div>
        <PixelButton variant="secondary" size="icon" title="Chat info">
          <PixelIcon name="profile" size={18} />
        </PixelButton>
      </div>

      <div
        className="bg-card rounded-md flex flex-col h-[calc(100vh-260px)] min-h-[400px]"
        style={{ border: '2px solid hsl(var(--foreground))', boxShadow: '4px 4px 0 0 hsl(var(--shadow-color) / 0.4)' }}
      >
        <div ref={scrollRef} className="flex-1 overflow-y-auto pixel-scroll p-4 space-y-3 bg-p-cream/40">
          {messages.length === 0 ? (
            <EmptyState
              icon={<PixelIcon name="chat" size={56} className="text-muted-foreground" />}
              title="Say hi to your burrow!"
              description="Your friends are waiting. Send a message, sticker, or voice note."
            />
          ) : (
            messages.map((m, i) => {
              const author = friend(m.author_id);
              const isMe = m.author_id === user?.id;
              const prevSame = i > 0 && messages[i - 1].author_id === m.author_id;
              const msgReactions = reactionsByMessage(m.id);
              return (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className={cn('flex gap-2', isMe && 'flex-row-reverse')}
                >
                  {!prevSame ? (
                    <div className={cn('w-8 h-8 rounded-md border-2 border-foreground flex items-center justify-center text-[10px] font-pixel shrink-0 mt-auto', `bg-${author?.color ?? 'p-mint'}`)}>
                      {(author?.display_name ?? author?.username ?? 'F').charAt(0)}
                    </div>
                  ) : (
                    <div className="w-8 shrink-0" />
                  )}
                  <div className={cn('group max-w-[75%]', isMe && 'items-end flex flex-col')}>
                    {!prevSame && (
                      <div className={cn('flex items-center gap-2 mb-1', isMe && 'flex-row-reverse')}>
                        <span className="font-pixel text-[10px] text-muted-foreground">{author?.display_name ?? author?.username ?? 'friend'}</span>
                        <span className="font-pixel text-[9px] text-muted-foreground/70">
                          {new Date(m.created_at).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}
                        </span>
                      </div>
                    )}
                    {m.type === 'text' && (
                      <div
                        className={cn('px-3 py-2 rounded-md text-sm break-words', isMe ? 'bg-primary text-primary-foreground' : 'bg-card')}
                        style={{ border: '2px solid hsl(var(--foreground))' }}
                      >
                        {m.text}
                      </div>
                    )}
                    {m.type === 'sticker' && (
                      <motion.div
                        initial={{ scale: 0, rotate: -20 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                        className="text-6xl p-2"
                      >
                        {m.media}
                      </motion.div>
                    )}
                    {m.type === 'gif' && (
                      <div
                        className="bg-p-lavender/60 rounded-md overflow-hidden flex items-center justify-center text-3xl p-6 border-2 border-foreground"
                        style={{ boxShadow: '3px 3px 0 0 hsl(var(--shadow-color) / 0.4)' }}
                      >
                        <motion.div animate={{ rotate: [-3, 3, -3] }} transition={{ duration: 0.5, repeat: Infinity }}>
                          <PixelIcon name="spark" size={56} className="text-primary" />
                        </motion.div>
                      </div>
                    )}
                    {m.type === 'voice' && <VoiceMessage duration={m.duration ?? '0:00'} isMe={isMe} />}

                    {msgReactions.length > 0 && (
                      <div className={cn('flex flex-wrap gap-1 mt-1', isMe && 'justify-end')}>
                        {msgReactions.map((r) => (
                          <motion.button
                            key={r.firstId}
                            whileHover={{ y: -2, scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => toggleReaction(m.id, r.emoji)}
                            className={cn(
                              'flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs bg-card',
                              r.reactedByYou && 'ring-2 ring-primary',
                            )}
                            style={{ border: '1.5px solid hsl(var(--foreground))' }}
                          >
                            {r.emoji}
                            <span className="font-pixel text-[9px]">{r.count}</span>
                          </motion.button>
                        ))}
                      </div>
                    )}

                    <motion.button
                      onClick={() => setActiveReaction(activeReaction === m.id ? null : m.id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-muted-foreground mt-1 font-pixel flex items-center gap-1"
                    >
                      <PixelIcon name="heart" size={12} /> react
                    </motion.button>

                    <AnimatePresence>
                      {activeReaction === m.id && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.8 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.8 }}
                          className={cn('flex gap-1 mt-1 p-1 rounded-md bg-card', isMe && 'flex-row-reverse')}
                          style={{ border: '2px solid hsl(var(--foreground))', boxShadow: '2px 2px 0 0 hsl(var(--shadow-color) / 0.4)' }}
                        >
                          {REACTIONS.map((r) => (
                            <motion.button
                              key={r}
                              whileHover={{ y: -3, scale: 1.3 }}
                              whileTap={{ scale: 0.85 }}
                              onClick={() => {
                                toggleReaction(m.id, r);
                                setActiveReaction(null);
                              }}
                              className="w-7 h-7 rounded flex items-center justify-center text-base hover:bg-accent/30"
                            >
                              {r}
                            </motion.button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {/* Input bar */}
        <div className="border-t-2 border-foreground p-3 bg-card flex items-center gap-2 relative">
          <AnimatePresence>
            {stickersOpen && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                className="absolute bottom-20 left-3 right-3 bg-card rounded-md p-3 z-30"
                style={{ border: '2px solid hsl(var(--foreground))', boxShadow: '4px 4px 0 0 hsl(var(--shadow-color) / 0.5)' }}
              >
                <p className="font-pixel text-[10px] uppercase text-muted-foreground mb-2">Stickers</p>
                <div className="grid grid-cols-6 gap-2">
                  {STICKERS.map((s) => (
                    <motion.button
                      key={s.id}
                      whileHover={{ y: -3, scale: 1.15 }}
                      whileTap={{ scale: 0.85 }}
                      onClick={() => sendSticker(s)}
                      className="aspect-square rounded-md bg-secondary/40 flex items-center justify-center text-2xl hover:bg-accent/30"
                      style={{ border: '2px solid hsl(var(--foreground))' }}
                    >
                      {s.emoji}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <PixelButton variant="secondary" size="icon" onClick={() => setStickersOpen((s) => !s)} title="Stickers">
            <PixelIcon name="sticker" size={18} />
          </PixelButton>
          <PixelButton variant="secondary" size="icon" onClick={() => sendMessage({ type: 'gif', media: 'sparkle' })} title="GIF">
            <PixelIcon name="spark" size={18} />
          </PixelButton>
          {recording ? (
            <motion.div
              className="flex-1 flex items-center gap-2 px-3 h-10 rounded-md bg-destructive/20"
              style={{ border: '2px solid hsl(var(--foreground))' }}
            >
              <motion.div
                animate={{ scale: [1, 1.4, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="w-2 h-2 rounded-full bg-destructive"
              />
              <span className="font-pixel text-xs">recording... 0:{recordTime.toString().padStart(2, '0')}</span>
              <PixelButton variant="secondary" size="sm" className="ml-auto" onClick={stopRecording}>
                <PixelIcon name="send" size={14} /> Send
              </PixelButton>
            </motion.div>
          ) : (
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendText()}
              placeholder="say something cozy..."
              className="flex-1 h-10 bg-secondary/40 rounded-md px-3 text-sm outline-none focus:ring-2 ring-primary font-body"
              style={{ border: '2px solid hsl(var(--foreground))' }}
            />
          )}
          <PixelButton variant="secondary" size="icon" onClick={recording ? stopRecording : startRecording} title="Voice note">
            <motion.div animate={recording ? { scale: [1, 1.3, 1] } : {}} transition={{ duration: 1, repeat: Infinity }}>
              <PixelIcon name="mic" size={18} className={recording ? 'text-destructive' : ''} />
            </motion.div>
          </PixelButton>
          <PixelButton size="icon" onClick={sendText} title="Send" disabled={recording}>
            <PixelIcon name="send" size={18} />
          </PixelButton>
        </div>
      </div>
    </div>
  );
}

function VoiceMessage({ duration, isMe }: { duration: string; isMe: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setPlaying(false);
          return 0;
        }
        return p + 5;
      });
    }, 120);
    return () => clearInterval(t);
  }, [playing]);

  return (
    <div
      className={cn('flex items-center gap-3 px-3 py-2 rounded-md min-w-[180px]', isMe ? 'bg-primary text-primary-foreground' : 'bg-card')}
      style={{ border: '2px solid hsl(var(--foreground))' }}
    >
      <button onClick={() => setPlaying((p) => !p)} className="w-8 h-8 rounded-full bg-background/40 flex items-center justify-center" style={{ border: '2px solid hsl(var(--foreground))' }}>
        <PixelIcon name={playing ? 'arrow' : 'play'} size={14} className={playing ? 'rotate-90' : ''} />
      </button>
      <div className="flex-1">
        <div className="flex items-center gap-0.5 h-6">
          {Array.from({ length: 18 }).map((_, i) => {
            const active = (i / 18) * 100 < progress;
            const h = 6 + Math.abs(Math.sin(i * 1.2)) * 14;
            return (
              <motion.div
                key={i}
                animate={playing ? { scaleY: [1, 1.3, 1] } : {}}
                transition={{ duration: 0.4, repeat: Infinity, delay: i * 0.04 }}
                className={cn('w-1 rounded-sm', active ? 'bg-primary' : 'bg-current opacity-40', isMe && active && 'bg-primary-foreground')}
                style={{ height: h }}
              />
            );
          })}
        </div>
        <div className="flex justify-between font-pixel text-[9px] mt-0.5 opacity-80">
          <span>{playing ? 'playing' : 'voice note'}</span>
          <span>{duration}</span>
        </div>
      </div>
    </div>
  );
}

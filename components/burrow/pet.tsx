'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { PixelProgress } from '@/components/ui/pixel';

// Cute pixel chibi pet — drawn as SVG using small pixel-block body
// Built to look like a soft kawaii "bun" with sparkles around it.
// Animated: idle bob, blink, sleep Z, happy bounce, hearts when fed.

export type PetMood = 'happy' | 'sleepy' | 'hungry' | 'playful' | 'sick';

interface BurrowPetProps {
  mood?: PetMood;
  name?: string;
  size?: number;
  showStats?: boolean;
  happiness?: number;
  fullness?: number;
  energy?: number;
  className?: string;
  /** ambient floating sparkles around pet */
  ambient?: boolean;
}

const moodColors: Record<PetMood, { body: string; ear: string; cheek: string }> = {
  happy: { body: '#FFE0EC', ear: '#FFC2D6', cheek: '#FFB3C6' },
  sleepy: { body: '#E8DDFF', ear: '#D4C5F0', cheek: '#C9B8E8' },
  hungry: { body: '#FFF1D6', ear: '#FFE1A8', cheek: '#FFD080' },
  playful: { body: '#D6F5E0', ear: '#B8E8C8', cheek: '#A0E0B8' },
  sick: { body: '#E0E4E8', ear: '#C8D0D8', cheek: '#B0B8C0' },
};

export function BurrowPet({
  mood = 'happy',
  name = 'Mochi',
  size = 120,
  showStats = false,
  happiness = 80,
  fullness = 60,
  energy = 70,
  className,
  ambient = true,
}: BurrowPetProps) {
  const [blink, setBlink] = useState(false);
  const [hearts, setHearts] = useState<number[]>([]);

  useEffect(() => {
    const t = setInterval(() => {
      setBlink(true);
      setTimeout(() => setBlink(false), 200);
    }, 3200);
    return () => clearInterval(t);
  }, []);

  // Spawn floating hearts when mood is happy/playful
  useEffect(() => {
    if (mood !== 'happy' && mood !== 'playful') return;
    const t = setInterval(() => {
      const id = Date.now();
      setHearts((h) => [...h, id]);
      setTimeout(() => setHearts((h) => h.filter((x) => x !== id)), 2500);
    }, 4000);
    return () => clearInterval(t);
  }, [mood]);

  const c = moodColors[mood];

  return (
    <div className={cn('relative inline-flex flex-col items-center', className)}>
      {ambient && (
        <>
          <motion.div
            className="absolute -top-2 -left-4 text-yellow-400"
            animate={{ scale: [0.5, 1, 0.5], opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            ✦
          </motion.div>
          <motion.div
            className="absolute top-4 -right-2 text-pink-400"
            animate={{ scale: [0.4, 1, 0.4], opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 2.4, repeat: Infinity, delay: 0.5 }}
          >
            ✧
          </motion.div>
        </>
      )}

      <AnimatePresence>
        {hearts.map((h) => (
          <motion.div
            key={h}
            className="absolute left-1/2 top-2 text-pink-500 pointer-events-none"
            initial={{ opacity: 1, y: 0, x: -8, scale: 0.6 }}
            animate={{ opacity: 0, y: -60, x: -8 + (h % 30) - 15, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.5, ease: 'easeOut' }}
          >
            ❤
          </motion.div>
        ))}
      </AnimatePresence>

      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        animate={{
          y: [0, -3, 0],
          rotate: mood === 'playful' ? [-2, 2, -2] : 0,
        }}
        transition={{
          y: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
          rotate: { duration: 0.8, repeat: Infinity, ease: 'easeInOut' },
        }}
        style={{ imageRendering: 'pixelated' }}
        shapeRendering="crispEdges"
      >
        {/* ears */}
        <rect x={4} y={1} width={1} height={3} fill={c.ear} />
        <rect x={5} y={1} width={1} height={2} fill={c.ear} />
        <rect x={10} y={1} width={1} height={3} fill={c.ear} />
        <rect x={11} y={1} width={1} height={2} fill={c.ear} />
        {/* body/round head */}
        <rect x={3} y={3} width={10} height={8} fill={c.body} />
        <rect x={2} y={4} width={1} height={6} fill={c.body} />
        <rect x={13} y={4} width={1} height={6} fill={c.body} />
        <rect x={4} y={2} width={8} height={1} fill={c.body} />
        <rect x={4} y={11} width={8} height={1} fill={c.body} />
        {/* outline */}
        <rect x={4} y={1} width={1} height={1} fill="#7a5d6d" />
        <rect x={11} y={1} width={1} height={1} fill="#7a5d6d" />
        <rect x={2} y={4} width={1} height={1} fill="#7a5d6d" />
        <rect x={13} y={4} width={1} height={1} fill="#7a5d6d" />
        <rect x={3} y={2} width={2} height={1} fill="#7a5d6d" />
        <rect x={10} y={2} width={2} height={1} fill="#7a5d6d" />
        {/* cheeks */}
        <rect x={4} y={7} width={1} height={1} fill={c.cheek} />
        <rect x={11} y={7} width={1} height={1} fill={c.cheek} />
        {/* eyes */}
        {mood === 'sleepy' ? (
          <>
            <path d="M5,6 L7,8 M7,6 L5,8" stroke="#3d2e3a" strokeWidth={0.5} />
            <path d="M9,6 L11,8 M11,6 L9,8" stroke="#3d2e3a" strokeWidth={0.5} />
          </>
        ) : blink ? (
          <>
            <rect x={5} y={7} width={2} height={0.5} fill="#3d2e3a" />
            <rect x={9} y={7} width={2} height={0.5} fill="#3d2e3a" />
          </>
        ) : (
          <>
            <rect x={5} y={6} width={2} height={2} fill="#3d2e3a" />
            <rect x={6} y={6} width={1} height={1} fill="#fff" />
            <rect x={9} y={6} width={2} height={2} fill="#3d2e3a" />
            <rect x={10} y={6} width={1} height={1} fill="#fff" />
          </>
        )}
        {/* mouth */}
        {mood === 'happy' && <rect x={7} y={9} width={2} height={1} fill="#7a5d6d" />}
        {mood === 'hungry' && <rect x={7} y={9} width={2} height={1} fill="#7a5d6d" />}
        {mood === 'sleepy' && <rect x={7} y={9} width={2} height={0.5} fill="#7a5d6d" />}
        {mood === 'playful' && <path d="M6,9 Q8,11 10,9" stroke="#7a5d6d" strokeWidth={0.5} fill="none" />}
      </motion.svg>

      {mood === 'sleepy' && (
        <motion.div
          className="absolute -top-1 right-2 text-sm text-purple-500"
          animate={{ y: [-2, -12], opacity: [0, 1, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          z
        </motion.div>
      )}

      {name && (
        <span className="mt-2 font-pixel text-xs text-foreground/70">{name}</span>
      )}

      {showStats && (
        <div className="mt-3 w-full max-w-[180px] space-y-1">
          <StatBar label="Happy" value={happiness} color="bg-p-pink" icon="♥" />
          <StatBar label="Full" value={fullness} color="bg-p-peach" icon="●" />
          <StatBar label="Energy" value={energy} color="bg-p-sky" icon="⚡" />
        </div>
      )}
    </div>
  );
}

function StatBar({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: number;
  color: string;
  icon: string;
}) {
  return (
    <div className="flex items-center gap-2 text-[10px] font-pixel">
      <span className="w-12">{icon} {label}</span>
      <PixelProgress value={value} color={color} height="h-2" className="flex-1" />
    </div>
  );
}

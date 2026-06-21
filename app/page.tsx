'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { PixelButton, Reveal } from '@/components/ui/pixel';
import { PixelIcon } from '@/components/icons/pixel-icon';
import { BurrowPet } from '@/components/burrow/pet';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { useEffect, useState } from 'react';

const features = [
  {
    icon: 'snap' as const,
    title: 'Daily Snap Wall',
    desc: 'Post snaps that fade in 24h. Capture today before it becomes a memory.',
    color: 'p-pink',
  },
  {
    icon: 'rooms' as const,
    title: 'Decorate Rooms',
    desc: 'Drag-and-drop pixel furniture to build cozy dens together.',
    color: 'p-mint',
  },
  {
    icon: 'chat' as const,
    title: 'Cozy Chat',
    desc: 'Reactions, pixel stickers, GIFs, and tiny voice notes for the squad.',
    color: 'p-sky',
  },
  {
    icon: 'memory' as const,
    title: 'Memory Vault',
    desc: 'Archive your shared moments like collectible pixel cards.',
    color: 'p-lavender',
  },
];

export default function LandingPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const pet = { name: 'Mochi', mood: 'happy', level: 12, happiness: 82, energy: 70 } as const;
  const stats = { memberCount: 5, memoryCount: 12, roomCount: 4 };

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Floating decorative shapes */}
      <FloatingShapes />

      {/* Top nav */}
      <nav className="relative z-20 flex items-center justify-between px-6 lg:px-12 py-5 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <BurrowPet mood="happy" size={40} ambient={false} />
          </motion.div>
          <span className="font-heading text-2xl font-bold">Burrow</span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link href="/auth">
            <PixelButton size="md">Enter Burrow</PixelButton>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 pt-12 lg:pt-20 pb-24 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 mb-6 px-3 py-1.5 bg-p-pink rounded-md border-2 border-foreground">
              <PixelIcon name="spark" size={14} className="text-primary" />
              <span className="font-pixel text-xs uppercase">a cozy pixel world</span>
            </div>
            <h1 className="font-heading font-bold text-5xl lg:text-7xl leading-tight mb-6">
              A tiny world for{' '}
              <span className="relative inline-block text-primary">
                close friends
                <motion.span
                  className="absolute -bottom-1 left-0 h-2 bg-primary/40 w-full rounded"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.4, duration: 0.6 }}
                  style={{ originX: 0 }}
                />
              </span>
              .
            </h1>
            <p className="text-lg text-muted-foreground max-w-md mb-8 leading-relaxed">
              Burrow is your shared digital den. Raise a pet together, post daily snaps, decorate cozy rooms, and keep your memories safe — all wrapped in soft pixel-art charm.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/auth">
                <PixelButton size="lg" className="px-8">
                  <PixelIcon name="arrow" size={18} className="rotate-90" />
                  Dig Your Burrow
                </PixelButton>
              </Link>
              <Link href="/snaps">
                <PixelButton size="lg" variant="secondary">
                  Peek Inside
                </PixelButton>
              </Link>
            </div>

            {/* Stats */}
            <div className="mt-10 flex items-center gap-6">
              <Stat number="4" label="rooms decorated" />
              <div className="w-px h-10 bg-foreground/20" />
              <Stat number={`${stats.memberCount}`} label="close friends" />
              <div className="w-px h-10 bg-foreground/20" />
              <Stat number={`${stats.memoryCount}`} label="memories kept" />
            </div>
          </motion.div>
        </div>

        {/* Hero visual — pet in a framed scene */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="relative"
        >
          <HeroScene />
        </motion.div>
      </section>

      {/* Features grid */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 pb-24">
        <Reveal>
          <div className="text-center mb-12">
            <h2 className="font-heading text-3xl lg:text-4xl font-bold mb-3">
              Everything you need to feel cozy
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Small tools, big warmth. Each feature is built like a collectible pixel card.
            </p>
          </div>
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.1}>
              <motion.div
                whileHover={{ y: -6 }}
                className="bg-card rounded-md p-5 h-full"
                style={{
                  border: '2px solid hsl(var(--foreground))',
                  boxShadow: '4px 4px 0 0 hsl(var(--shadow-color) / 0.45)',
                }}
              >
                <div className={`w-12 h-12 bg-${f.color} rounded-md flex items-center justify-center mb-4 border-2 border-foreground`}>
                  <PixelIcon name={f.icon} size={24} />
                </div>
                <h3 className="font-heading font-semibold text-lg mb-1">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Pet showcase */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 pb-24">
        <div className="bg-card rounded-md p-8 lg:p-12 grid lg:grid-cols-2 gap-10 items-center"
          style={{ border: '2px solid hsl(var(--foreground))', boxShadow: '6px 6px 0 0 hsl(var(--shadow-color) / 0.5)' }}>
          <div>
            <div className="inline-flex items-center gap-2 mb-4 px-2 py-1 bg-p-yellow rounded border-2 border-foreground">
              <PixelIcon name="carrot" size={14} />
              <span className="font-pixel text-[10px] uppercase">meet the pet</span>
            </div>
            <h2 className="font-heading text-3xl lg:text-4xl font-bold mb-4">
              Raise {pet.name} together
            </h2>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              Your crew shares one tiny pixel pet. Feed it, play with it, watch it grow. Everyone contributes to its happiness — a soft reminder that you're all here, together.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <PetStat label="Happiness" value={`${pet.happiness}%`} color="p-pink" />
              <PetStat label="Energy" value={`${pet.energy}%`} color="p-sky" />
              <PetStat label="Level" value={pet.level} color="p-mint" />
              <PetStat label="Mood" value={pet.mood} color="p-peach" />
            </div>
          </div>
          <div className="flex justify-center">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              className="bg-p-cream rounded-md p-8 border-2 border-foreground relative"
              style={{ boxShadow: '4px 4px 0 0 hsl(var(--shadow-color) / 0.45)' }}
            >
              <BurrowPet mood={pet.mood} size={180} showStats />
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 pb-24 text-center">
        <Reveal>
          <div className="bg-gradient-to-br from-p-pink to-p-lavender rounded-md p-12 border-2 border-foreground"
            style={{ boxShadow: '6px 6px 0 0 hsl(var(--shadow-color) / 0.5)' }}>
            <h2 className="font-heading text-3xl lg:text-5xl font-bold mb-4">
              Ready to dig in?
            </h2>
            <p className="text-foreground/80 max-w-md mx-auto mb-8">
              Your burrow is waiting. Gather your closest friends and build something cozy.
            </p>
            <Link href="/auth">
              <PixelButton size="lg" variant="primary" className="px-10">
                Enter Your Burrow
                <PixelIcon name="arrow" size={18} className="rotate-90" />
              </PixelButton>
            </Link>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t-2 border-foreground/30 py-8 px-6 lg:px-12 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <BurrowPet mood="sleepy" size={28} ambient={false} />
            <span className="font-pixel text-xs text-muted-foreground">Burrow · a cozy pixel world</span>
          </div>
          <div className="flex items-center gap-4 font-pixel text-xs text-muted-foreground">
            <span>Made with</span>
            <motion.span
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
              className="text-destructive"
            >
              ♥
            </motion.span>
            <span>for friends</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Stat({ number, label }: { number: string; label: string }) {
  return (
    <div>
      <div className="font-heading text-2xl font-bold">{number}</div>
      <div className="font-pixel text-[10px] text-muted-foreground uppercase">{label}</div>
    </div>
  );
}

function PetStat({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className={`bg-${color} rounded p-3 border-2 border-foreground`}>
      <div className="font-pixel text-[10px] uppercase text-foreground/70">{label}</div>
      <div className="font-heading text-xl font-bold capitalize">{value}</div>
    </div>
  );
}

function HeroScene() {
  return (
    <div className="relative aspect-square max-w-md mx-auto">
      {/* Frame */}
      <div
        className="absolute inset-0 bg-p-cream rounded-md p-6"
        style={{ border: '3px solid hsl(var(--foreground))', boxShadow: '6px 6px 0 0 hsl(var(--shadow-color) / 0.5)' }}
      >
        {/* Pixel sky / ground */}
        <div className="h-1/2 bg-p-sky rounded-t-sm border-2 border-foreground flex items-center justify-center">
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="font-pixel text-xs"
          >
            daytime
          </motion.div>
        </div>
        <div className="h-1/2 bg-p-mint rounded-b-sm border-2 border-t-0 border-foreground flex items-center justify-center relative">
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <BurrowPet mood="playful" size={100} />
          </motion.div>

          {/* Floating pixel items */}
          <motion.div
            className="absolute top-2 left-4"
            animate={{ y: [0, -10, 0], rotate: [0, 10, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
          >
            <PixelIcon name="carrot" size={20} color="#FF8C42" />
          </motion.div>
          <motion.div
            className="absolute top-6 right-6"
            animate={{ y: [0, 8, 0], rotate: [0, -10, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            <PixelIcon name="heart" size={18} color="#FF6B95" />
          </motion.div>
        </div>
      </div>

      {/* Floating badge cards */}
      <motion.div
        className="absolute -top-4 -right-4 bg-card rounded-md p-3"
        style={{ border: '2px solid hsl(var(--foreground))', boxShadow: '3px 3px 0 0 hsl(var(--shadow-color) / 0.4)' }}
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 2.5, repeat: Infinity }}
      >
        <div className="flex items-center gap-2">
          <PixelIcon name="spark" size={14} className="text-yellow-500" />
          <span className="font-pixel text-xs">+10 xp</span>
        </div>
      </motion.div>

      <motion.div
        className="absolute -bottom-4 -left-4 bg-card rounded-md p-3"
        style={{ border: '2px solid hsl(var(--foreground))', boxShadow: '3px 3px 0 0 hsl(var(--shadow-color) / 0.4)' }}
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, delay: 0.5 }}
      >
        <div className="flex items-center gap-2">
          <PixelIcon name="heart" size={14} className="text-pink-500" />
          <span className="font-pixel text-xs">mood: cozy</span>
        </div>
      </motion.div>
    </div>
  );
}

function FloatingShapes() {
  const shapes = [
    { icon: 'star' as const, top: '15%', left: '5%', delay: 0, size: 22, color: '#FFD86B' },
    { icon: 'heart' as const, top: '40%', left: '90%', delay: 0.5, size: 18, color: '#FF6B95' },
    { icon: 'spark' as const, top: '70%', left: '8%', delay: 1, size: 16, color: '#B0B0FF' },
    { icon: 'leaf' as const, top: '85%', left: '88%', delay: 1.5, size: 20, color: '#8FD8A8' },
    { icon: 'cloud' as const, top: '25%', left: '85%', delay: 0.8, size: 26, color: '#FFFFFF' },
    { icon: 'diamond' as const, top: '60%', left: '3%', delay: 2, size: 18, color: '#FFB3C6' },
  ];
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {shapes.map((s, i) => (
        <motion.div
          key={i}
          className="absolute opacity-40"
          style={{ top: s.top, left: s.left }}
          animate={{
            y: [0, -16, 0],
            rotate: [0, 12, -12, 0],
          }}
          transition={{
            duration: 6 + i,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: s.delay,
          }}
        >
          <PixelIcon name={s.icon} size={s.size} color={s.color} />
        </motion.div>
      ))}
    </div>
  );
}

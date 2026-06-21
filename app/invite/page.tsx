'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { InventoryPanel, PixelButton, PixelCard } from '@/components/ui/pixel';
import { PixelIcon } from '@/components/icons/pixel-icon';
import { BurrowPet } from '@/components/burrow/pet';
import { useBurrow } from '@/components/providers/burrow-provider';

export default function InvitePage() {
  const { burrow, members } = useBurrow();
  const [copied, setCopied] = useState(false);

  if (!burrow) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <PixelCard className="p-6 max-w-md text-center">
          <BurrowPet mood="sleepy" size={56} />
          <p className="text-sm text-muted-foreground mt-3">No burrow to invite to yet.</p>
        </PixelCard>
      </div>
    );
  }

  const inviteUrl = typeof window !== 'undefined' ? `${window.location.origin}/join?invite=${burrow.invite_code}` : '';
  const inviteCode = burrow.invite_code;

  const copy = (text: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold">Invite friends</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Share your burrow invite with the people you love best.
        </p>
      </div>

      <InventoryPanel title="Invite Link" icon={<PixelIcon name="gift" size={16} />} subtitle={burrow.name}>
        <div className="space-y-4">
          <div className="bg-p-pink/40 rounded-md p-4 border-2 border-foreground">
            <p className="text-sm mb-2">Anyone with this link can join your burrow:</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-card rounded px-3 py-2 text-xs font-pixel truncate border-2 border-foreground">
                {inviteUrl}
              </code>
              <PixelButton size="sm" onClick={() => copy(inviteUrl)}>
                {copied ? <PixelIcon name="check" size={14} /> : <PixelIcon name="copy" size={14} />}
                {copied ? 'Copied' : 'Copy'}
              </PixelButton>
            </div>
          </div>

          <div>
            <p className="font-pixel text-[10px] uppercase text-muted-foreground mb-2">or share the code</p>
            <div className="flex items-center gap-3 bg-secondary/40 rounded-md p-4 border-2 border-foreground">
              <div className="grid grid-cols-8 gap-1 flex-1">
                {inviteCode.split('').map((c, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="aspect-square bg-card rounded border-2 border-foreground flex items-center justify-center font-heading text-lg font-bold uppercase"
                  >
                    {c}
                  </motion.div>
                ))}
              </div>
              <PixelButton size="icon" onClick={() => copy(inviteCode)} title="Copy code">
                <PixelIcon name="copy" size={16} />
              </PixelButton>
            </div>
          </div>

          <PixelButton variant="secondary" className="w-full" onClick={() => copy(inviteUrl)}>
            <PixelIcon name="gift" size={14} /> Copy full invite link
          </PixelButton>
        </div>
      </InventoryPanel>

      <InventoryPanel title="Crew" icon={<PixelIcon name="heart" size={16} />} subtitle={`${members.length} members`}>
        <div className="space-y-2">
          {members.map((m) => (
            <motion.div
              key={m.id}
              whileHover={{ x: 4 }}
              className="flex items-center gap-3 p-2 rounded-md bg-secondary/40 border-2 border-foreground/30"
            >
              <div className={`w-9 h-9 rounded-md border-2 border-foreground flex items-center justify-center text-xs font-pixel bg-${m.color}`}>
                {(m.display_name ?? m.username ?? 'F').charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">{m.display_name ?? m.username}</p>
                <p className="font-pixel text-[10px] text-muted-foreground">@{m.username}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </InventoryPanel>
    </div>
  );
}

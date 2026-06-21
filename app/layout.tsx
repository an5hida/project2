import type { Metadata } from 'next';
import { Fredoka, Nunito, Quicksand, VT323 } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { AuthProvider } from '@/components/providers/auth-provider';
import { BurrowProvider } from '@/components/providers/burrow-provider';
import { AppShell } from '@/components/layout/app-shell';
import { Toaster } from '@/components/ui/sonner';
import { Suspense } from 'react';

const fredoka = Fredoka({
  subsets: ['latin'],
  variable: '--font-fredoka',
  weight: ['400', '500', '600', '700'],
});
const nunito = Nunito({
  subsets: ['latin'],
  variable: '--font-nunito',
  weight: ['400', '500', '600', '700'],
});
const quicksand = Quicksand({
  subsets: ['latin'],
  variable: '--font-quicksand',
  weight: ['400', '500', '600', '700'],
});
const pixelify = VT323({
  subsets: ['latin'],
  variable: '--font-pixelify',
  weight: ['400'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Burrow — a cozy world for close friends',
  description:
    'Burrow is a shared pixel world for your closest friends. Raise a pet together, post daily snaps, decorate cozy rooms, and keep memories safe.',
  openGraph: {
    title: 'Burrow',
    description: 'A cozy pixel world for close friends.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${fredoka.variable} ${nunito.variable} ${quicksand.variable} ${pixelify.variable} font-body`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
          <AuthProvider>
            <BurrowProvider>
              <AppShell>{children}</AppShell>
              <Toaster />
            </BurrowProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

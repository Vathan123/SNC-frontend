import type { Metadata } from 'next';
import { Noto_Sans_Telugu, Plus_Jakarta_Sans } from 'next/font/google';
import React, { Suspense } from 'react';
import './globals.css';

import { AppShell } from '@/components/AppShell';
import { AppProvider } from '@/context/AppContext';

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const notoTelugu = Noto_Sans_Telugu({
  variable: '--font-telugu',
  subsets: ['telugu'],
  weight: ['400', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Sri Nilaya Catering Services',
  description: 'Catering orders, analytics, printing, and management portal',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="te"
      className={`${plusJakarta.variable} ${notoTelugu.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#FAF7F2] text-[#1F140E]">
        <AppProvider>
          <Suspense fallback={null}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </AppProvider>
      </body>
    </html>
  );
}

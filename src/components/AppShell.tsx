'use client';

import {
  Analytics01Icon,
  CreditCardIcon,
  Invoice01Icon,
  ListViewIcon,
  Settings01Icon,
  Shield01Icon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import Dock, { type DockItemData } from '@/components/Dock';
import { ListRowsSkeleton, PageHeaderSkeleton, Skeleton } from '@/components/Skeleton';
import { StoveKnobToggle } from '@/components/StoveKnobToggle';
import { useApp } from '@/context/AppContext';

const glyph = (icon: typeof Analytics01Icon) => (
  <HugeiconsIcon icon={icon} size="1em" strokeWidth={1.9} />
);

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const router = useRouter();
  const { session, userProfile, loadingAuth, loadingProfile, todayOrdersCount, theme } = useApp();

  const isLoginRoute = pathname === '/login';
  const isReady = !loadingAuth && !(session && loadingProfile);
  const role = userProfile?.role ?? 'staff';

  useEffect(() => {
    if (!isReady) return;
    if (!session && !isLoginRoute) {
      router.replace('/login');
    } else if (session && isLoginRoute) {
      router.replace(role === 'driver' ? '/orders' : '/');
    }
  }, [isReady, session, isLoginRoute, role, router]);

  if (!isReady) {
    if (isLoginRoute) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2]">
          <Skeleton className="w-16 h-16 rounded-2xl" />
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-[#FAF7F2] pb-28">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-5">
          <PageHeaderSkeleton />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
          </div>
          <ListRowsSkeleton rows={5} />
        </div>
      </div>
    );
  }

  if (!session) {
    if (!isLoginRoute) return null;
    return <>{children}</>;
  }

  if (isLoginRoute) return null;

  const dockItems: DockItemData[] = [];

  if (role !== 'driver') {
    dockItems.push({
      icon: glyph(Analytics01Icon),
      label: t('tabs.home'),
      active: pathname === '/',
      onClick: () => router.push('/'),
    });
    dockItems.push({
      icon: glyph(ListViewIcon),
      label: t('analytics.combinedList'),
      active: pathname.startsWith('/combined-list'),
      onClick: () => router.push('/combined-list'),
    });
    dockItems.push({
      icon: glyph(CreditCardIcon),
      label: 'Pending Bills',
      active: pathname.startsWith('/pending-bills'),
      onClick: () => router.push('/pending-bills'),
    });
  }

  dockItems.push({
    icon: glyph(Invoice01Icon),
    label: t('tabs.orders'),
    active: pathname.startsWith('/orders'),
    badge: todayOrdersCount > 0 ? todayOrdersCount : undefined,
    onClick: () => router.push('/orders'),
    menu:
      role === 'admin' || role === 'staff'
        ? [
            { label: t('orders.title'), onClick: () => router.push('/orders') },
            { label: t('orders.createOrder'), onClick: () => router.push('/orders/new') },
          ]
        : undefined,
  });

  if (role === 'admin') {
    dockItems.push({
      icon: glyph(Shield01Icon),
      label: t('tabs.admin'),
      active: pathname.startsWith('/admin'),
      onClick: () => router.push('/admin'),
    });
  }

  dockItems.push({
    icon: glyph(Settings01Icon),
    label: t('tabs.settings'),
    active: pathname.startsWith('/settings'),
    onClick: () => router.push('/settings'),
  });

  dockItems.push({ separator: true });
  dockItems.push({ customNode: <StoveKnobToggle /> });

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F140E] pb-28">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {children}
      </main>
      <Dock
        items={dockItems}
        position="bottom"
        theme={theme}
        baseItemSize={48}
        magnification={64}
        panelHeight={66}
        gap={10}
        roundness={0.5}
        showIndicators={true}
        showLabels={true}
        showBadges={true}
        badgeColor="#7C2D12"
        accentColor="#7C2D12"
      />
    </div>
  );
}

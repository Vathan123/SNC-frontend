'use client';

import {
  Calendar03Icon,
  Invoice01Icon,
  ListViewIcon,
  PrinterIcon,
  UtensilsIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Skeleton } from '@/components/Skeleton';
import { useApp } from '@/context/AppContext';
import { api } from '@/services/api';
import { printCombinedListA4 } from '@/services/printOrder';
import {
  categoryUsesQuantity,
  type AnalyticsSummary,
  type CombinedListResponse,
  type OrderSummary,
} from '@/types/api';
import { formatTime12h, toIsoDate } from '@/utils/format';

export default function DashboardPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { language, userProfile, setTodayOrdersCount } = useApp();
  const isStaff = userProfile?.role === 'staff';
  const isDriver = userProfile?.role === 'driver';

  const [range, setRange] = useState<'today' | '7d' | '30d'>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => toIsoDate(new Date()));
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [upcomingOrders, setUpcomingOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [combinedOpen, setCombinedOpen] = useState(false);
  const [combinedLoading, setCombinedLoading] = useState(false);
  const [combinedData, setCombinedData] = useState<CombinedListResponse | null>(null);
  const [combinedMode, setCombinedMode] = useState<'today' | 'tomorrow' | 'custom'>('today');
  const [combinedDate, setCombinedDate] = useState<string>(() => toIsoDate(new Date()));

  useEffect(() => {
    if (isDriver) {
      router.replace('/orders');
    }
  }, [isDriver, router]);

  const loadDashboard = useCallback(async () => {
    if (isDriver) return;
    setLoading(true);
    try {
      const targetRange = isStaff ? 'today' : range;
      const targetDate = isStaff ? toIsoDate(new Date()) : selectedDate;
      const [summary, orders] = await Promise.all([
        api.getAnalytics(targetRange, targetDate),
        api.listOrders({ date: targetDate, limit: 5 }),
      ]);
      setData(summary);
      setUpcomingOrders(orders);
      if (targetDate === toIsoDate(new Date())) {
        setTodayOrdersCount(orders.length);
      }
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, [isDriver, isStaff, range, selectedDate, setTodayOrdersCount]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const fetchCombined = async (dateStr: string) => {
    setCombinedLoading(true);
    try {
      const res = await api.getCombinedList('today', dateStr);
      setCombinedData(res);
    } catch {
      setCombinedData(null);
    } finally {
      setCombinedLoading(false);
    }
  };

  const openCombinedModal = () => {
    const todayStr = toIsoDate(new Date());
    setCombinedMode('today');
    setCombinedDate(todayStr);
    setCombinedOpen(true);
    fetchCombined(todayStr);
  };

  const selectCombinedDay = (mode: 'today' | 'tomorrow') => {
    const d = new Date();
    if (mode === 'tomorrow') d.setDate(d.getDate() + 1);
    const iso = toIsoDate(d);
    setCombinedMode(mode);
    setCombinedDate(iso);
    fetchCombined(iso);
  };

  if (isDriver) return null;

  const slots = data?.delivery_slots ?? [];
  const maxSlotCount = Math.max(1, ...slots.map((s) => s.count));

  // SVG Volume Trend geometry
  const chartW = 460;
  const chartH = 150;
  const points = data?.volume_trend.slice(-7) ?? [];
  const maxTrend = Math.max(1, ...points.map((p) => p.count));
  const coords = points.map((p, idx) => {
    const x = points.length <= 1 ? chartW / 2 : (idx / (points.length - 1)) * (chartW - 40) + 20;
    const y = chartH - 26 - (p.count / maxTrend) * (chartH - 48);
    return { x, y, label: p.day_label, count: p.count };
  });

  const linePath =
    coords.length > 0
      ? coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ')
      : '';
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${chartH - 26} L ${coords[0].x} ${chartH - 26} Z`
      : '';

  return (
    <div className="space-y-5">
      {/* Top Header Card */}
      <div className="snc-card px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/sri-nilaya-logo.jpg"
            alt={t('appName')}
            className="w-10 h-10 rounded-full object-cover border border-[#E8DFD5] shrink-0"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold text-[#1F140E]">{t('appName')}</h1>
              <span className="text-xs text-[#9A887E]">• {t('brandFull')}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isStaff ? (
            <>
              <button
                type="button"
                onClick={() => setRange('today')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  range === 'today'
                    ? 'bg-[#7C2D12] text-white'
                    : 'bg-[#FAF7F2] text-[#6E5C52] border border-[#E8DFD5] hover:bg-[#F5EFE8]'
                }`}
              >
                {t('analytics.today')}
              </button>
              <button
                type="button"
                onClick={() => setRange('7d')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  range === '7d'
                    ? 'bg-[#7C2D12] text-white'
                    : 'bg-[#FAF7F2] text-[#6E5C52] border border-[#E8DFD5] hover:bg-[#F5EFE8]'
                }`}
              >
                {t('analytics.sevenDays')}
              </button>
              <button
                type="button"
                onClick={() => setRange('30d')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  range === '30d'
                    ? 'bg-[#7C2D12] text-white'
                    : 'bg-[#FAF7F2] text-[#6E5C52] border border-[#E8DFD5] hover:bg-[#F5EFE8]'
                }`}
              >
                {t('analytics.thirtyDays')}
              </button>
              <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FAF7F2] text-[#1F140E] border border-[#E8DFD5] hover:bg-[#F5EFE8] cursor-pointer">
                <HugeiconsIcon icon={Calendar03Icon} size={14} strokeWidth={1.8} />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer"
                />
              </label>
            </>
          ) : null}

          <button
            type="button"
            onClick={openCombinedModal}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F5EFE8] text-[#7C2D12] border border-[#E8DFD5] hover:bg-[#F3D8CC]/50 transition-colors cursor-pointer"
          >
            <HugeiconsIcon icon={ListViewIcon} size={14} strokeWidth={1.8} />
            {t('analytics.combinedList')}
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="snc-card p-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[#6E5C52]">{t('analytics.ordersToday')}</p>
            {loading ? (
              <Skeleton className="h-9 w-20 mt-2" />
            ) : (
              <p className="text-3xl font-extrabold text-[#1F140E] mt-2">
                {data?.orders_today ?? 0}
              </p>
            )}
          </div>
          <div className="w-8 h-8 rounded-lg bg-[#F5EFE8] border border-[#E8DFD5] flex items-center justify-center text-[#7C2D12]">
            <HugeiconsIcon icon={Calendar03Icon} size={16} strokeWidth={1.8} />
          </div>
        </div>

        <div className="snc-card p-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[#6E5C52]">{t('analytics.totalOrders')}</p>
            {loading ? (
              <Skeleton className="h-9 w-24 mt-2" />
            ) : (
              <p className="text-3xl font-extrabold text-[#1F140E] mt-2">
                {data?.total_orders ?? 0}
              </p>
            )}
          </div>
          <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
            <HugeiconsIcon icon={Invoice01Icon} size={16} strokeWidth={1.8} />
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Orders by Delivery Slot */}
        <div className="snc-card p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-bold text-[#1F140E]">{t('analytics.ordersBySlot')}</h2>
            {data?.peak_slot ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F5EFE8] text-[#6E5C52] border border-[#E8DFD5]">
                {t('analytics.peak')} {data.peak_slot}
              </span>
            ) : null}
          </div>

          {loading ? (
            <div className="grid grid-cols-5 gap-3 items-end pt-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-2">
                  <Skeleton className="h-3 w-5" />
                  <Skeleton className="w-full max-w-[54px] h-28 rounded-full" />
                  <Skeleton className="h-3 w-10" />
                </div>
              ))}
            </div>
          ) : slots.length === 0 ? (
            <div className="h-36 flex items-center justify-center text-xs text-[#9A887E]">
              {t('orders.noOrders')}
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-1.5 sm:gap-3 items-end pt-2">
              {slots.slice(0, 5).map((slot) => {
                const ratio = slot.count / maxSlotCount;
                const isPeak = slot.count === maxSlotCount && slot.count > 0;
                const heightPct = Math.max(18, Math.round(ratio * 100));
                return (
                  <div key={slot.slot_label} className="flex flex-col items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#6E5C52]">{slot.count}</span>
                    <div className="w-full max-w-[54px] h-28 rounded-full bg-[#F5EFE8] p-1 flex items-end overflow-hidden">
                      <div
                        className="w-full rounded-full transition-all duration-300"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: isPeak ? 'var(--chart-peak)' : 'var(--chart-bar)',
                        }}
                      />
                    </div>
                    <span className="text-[10px] sm:text-[11px] font-medium text-[#6E5C52] text-center whitespace-nowrap">
                      {slot.slot_label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Order Volume Trend */}
        <div className="snc-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#1F140E]">{t('analytics.volumeTrend')}</h2>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                (data?.trend_percent ?? 0) >= 0
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'bg-[#FEE2E2] text-[#B91C1C]'
              }`}
            >
              {(data?.trend_percent ?? 0) >= 0 ? '+' : ''}
              {data?.trend_percent ?? 0}%
            </span>
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-[#E8DFD5]/70 p-3">
            {loading ? (
              <Skeleton className="h-36 w-full rounded-xl" />
            ) : coords.length === 0 ? (
              <div className="h-36 flex items-center justify-center text-xs text-[#9A887E]">
                {t('orders.noOrders')}
              </div>
            ) : (
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-36 overflow-visible">
                <defs>
                  <linearGradient id="sncTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-stroke)" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="var(--chart-stroke)" stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                <path d={areaPath} fill="url(#sncTrendFill)" />
                <path
                  d={linePath}
                  fill="none"
                  stroke="var(--chart-stroke)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {coords.map((c, idx) => {
                  const isLast = idx === coords.length - 1;
                  return (
                    <g key={idx}>
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={isLast ? 5 : 4}
                        fill={isLast ? '#22C55E' : 'var(--chart-stroke)'}
                        stroke="var(--surface)"
                        strokeWidth="1.5"
                      />
                      <text
                        x={c.x}
                        y={chartH - 6}
                        textAnchor="middle"
                        fontSize="11"
                        fill={isLast ? 'var(--chart-stroke)' : 'currentColor'}
                        opacity={isLast ? 1 : 0.65}
                        fontWeight={isLast ? '700' : '500'}
                      >
                        {c.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </div>
      </div>

      {/* Next Deliveries */}
      <div className="snc-card p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#1F140E]">Next Deliveries</h2>
          <Link
            href="/orders"
            className="px-3 py-1 rounded-full text-xs font-semibold text-[#7C2D12] bg-[#FAF7F2] border border-[#E8DFD5] hover:bg-[#F5EFE8] transition-colors"
          >
            View all orders
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3 py-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-36" />
                <div className="flex items-center gap-3">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : upcomingOrders.length === 0 ? (
          <p className="text-xs text-[#9A887E] py-4">{t('orders.noOrders')}</p>
        ) : (
          <div className="divide-y divide-[#E8DFD5]">
            {upcomingOrders.map((ord) => {
              const custName =
                language === 'te' && ord.customer_name_te
                  ? ord.customer_name_te
                  : ord.customer_name;
              return (
                <Link
                  key={ord.id}
                  href={`/orders/${ord.id}`}
                  className="py-3 flex items-center justify-between gap-4 hover:bg-[#FAF7F2] -mx-2 px-2 rounded-xl transition-colors"
                >
                  <span className="text-sm font-semibold text-[#1F140E]">{custName}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#6E5C52]">
                      {t('orders.deliveryAt', { time: formatTime12h(ord.delivery_time) })}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F5EFE8] text-[#1F140E]">
                      {t('orders.itemsBadge', { count: ord.no_of_items })}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Combined Items List Modal */}
      {combinedOpen ? (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="snc-card w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E8DFD5] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#1F140E]">
                  {t('analytics.combinedListTitle')}
                </h3>
                {combinedData ? (
                  <p className="text-xs text-[#6E5C52] mt-0.5">
                    {t('analytics.combinedSummary', {
                      orders: combinedData.total_orders,
                      members: combinedData.total_members,
                    })}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {combinedData && combinedData.items.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => printCombinedListA4(combinedData, language)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#7C2D12] text-white text-xs font-semibold hover:bg-[#5C1909] cursor-pointer"
                  >
                    <HugeiconsIcon icon={PrinterIcon} size={14} strokeWidth={1.8} />
                    {t('orders.print')}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setCombinedOpen(false)}
                  className="px-3 py-1.5 rounded-full bg-[#F5EFE8] text-[#1F140E] text-xs font-semibold hover:bg-[#E8DFD5] cursor-pointer"
                >
                  {t('analytics.close')}
                </button>
              </div>
            </div>

            <div className="px-5 py-3 border-b border-[#E8DFD5] flex flex-wrap items-center gap-2 bg-[#FAF7F2]">
              <button
                type="button"
                onClick={() => selectCombinedDay('today')}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  combinedMode === 'today'
                    ? 'bg-[#7C2D12] text-white'
                    : 'bg-white border border-[#E8DFD5] text-[#6E5C52]'
                }`}
              >
                {t('analytics.today')}
              </button>
              <button
                type="button"
                onClick={() => selectCombinedDay('tomorrow')}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  combinedMode === 'tomorrow'
                    ? 'bg-[#7C2D12] text-white'
                    : 'bg-white border border-[#E8DFD5] text-[#6E5C52]'
                }`}
              >
                {t('analytics.tomorrow')}
              </button>
              <input
                type="date"
                value={combinedDate}
                onChange={(e) => {
                  if (e.target.value) {
                    setCombinedMode('custom');
                    setCombinedDate(e.target.value);
                    fetchCombined(e.target.value);
                  }
                }}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-white border border-[#E8DFD5] text-[#1F140E]"
              />
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {combinedLoading ? (
                <div className="py-12 text-center text-sm text-[#6E5C52]">Loading...</div>
              ) : !combinedData || combinedData.items.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#9A887E]">
                  {t('analytics.combinedEmpty')}
                </div>
              ) : (
                <div className="divide-y divide-[#E8DFD5]">
                  {combinedData.items.map((item) => {
                    const name = language === 'te' ? item.name_te || item.name_en : item.name_en;
                    const cat =
                      language === 'te'
                        ? item.category_name_te || item.category_name_en
                        : item.category_name_en;
                    const qty =
                      categoryUsesQuantity(item.category_name_en) && item.total_quantity
                        ? `${item.total_quantity} ${item.quantity_type || ''}`.trim()
                        : t('analytics.membersCount', { count: item.total_members });
                    return (
                      <div key={item.item_id} className="py-2.5 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-[#1F140E]">{name}</p>
                          <p className="text-xs text-[#6E5C52]">
                            {cat} • {item.order_count} orders
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#F5EFE8] text-[#7C2D12]">
                          {qty}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

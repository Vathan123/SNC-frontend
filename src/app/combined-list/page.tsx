'use client';

import { Calendar03Icon, PrinterIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ListRowsSkeleton } from '@/components/Skeleton';
import { useApp } from '@/context/AppContext';
import { api } from '@/services/api';
import { printCombinedListA4 } from '@/services/printOrder';
import { categoryUsesQuantity, type CombinedListResponse } from '@/types/api';
import { toIsoDate } from '@/utils/format';

export default function CombinedListPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { language, userProfile } = useApp();
  const isDriver = userProfile?.role === 'driver';

  const [mode, setMode] = useState<'today' | 'tomorrow' | 'custom'>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => toIsoDate(new Date()));
  const [data, setData] = useState<CombinedListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isDriver) {
      router.replace('/orders');
    }
  }, [isDriver, router]);

  const loadCombined = useCallback(async (dateStr: string) => {
    setLoading(true);
    try {
      const res = await api.getCombinedList('today', dateStr);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isDriver) {
      loadCombined(selectedDate);
    }
  }, [isDriver, selectedDate, loadCombined]);

  const selectDay = (nextMode: 'today' | 'tomorrow') => {
    const d = new Date();
    if (nextMode === 'tomorrow') d.setDate(d.getDate() + 1);
    const iso = toIsoDate(d);
    setMode(nextMode);
    setSelectedDate(iso);
  };

  if (isDriver) return null;

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="snc-card px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/sri-nilaya-logo.jpg"
            alt={t('appName')}
            className="w-10 h-10 rounded-full object-cover border border-[#E8DFD5] shrink-0"
          />
          <div>
            <h1 className="text-lg font-bold text-[#1F140E]">
              {t('analytics.combinedListTitle')}
            </h1>
            {data ? (
              <p className="text-xs text-[#6E5C52]">
                {t('analytics.combinedSummary', {
                  orders: data.total_orders,
                  members: data.total_members,
                })}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => selectDay('today')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'today'
                ? 'bg-[#7C2D12] text-white'
                : 'bg-[#FAF7F2] text-[#6E5C52] border border-[#E8DFD5] hover:bg-[#F5EFE8]'
            }`}
          >
            {t('analytics.today')}
          </button>
          <button
            type="button"
            onClick={() => selectDay('tomorrow')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'tomorrow'
                ? 'bg-[#7C2D12] text-white'
                : 'bg-[#FAF7F2] text-[#6E5C52] border border-[#E8DFD5] hover:bg-[#F5EFE8]'
            }`}
          >
            {t('analytics.tomorrow')}
          </button>
          <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FAF7F2] text-[#1F140E] border border-[#E8DFD5] hover:bg-[#F5EFE8] cursor-pointer">
            <HugeiconsIcon icon={Calendar03Icon} size={14} strokeWidth={1.8} />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) {
                  setMode('custom');
                  setSelectedDate(e.target.value);
                }
              }}
              className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer"
            />
          </label>
          {data && data.items.length > 0 ? (
            <button
              type="button"
              onClick={() => printCombinedListA4(data, language)}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#7C2D12] hover:bg-[#5C1909] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <HugeiconsIcon icon={PrinterIcon} size={14} strokeWidth={1.8} />
              {t('orders.print')}
            </button>
          ) : null}
        </div>
      </div>

      {/* Combined Items Card */}
      {loading ? (
        <ListRowsSkeleton rows={7} />
      ) : (
        <div className="snc-card divide-y divide-[#E8DFD5] overflow-hidden">
          {!data || data.items.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#9A887E]">
              {t('analytics.combinedEmpty')}
            </div>
          ) : (
            data.items.map((item, idx) => {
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
                <div
                  key={item.item_id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAF7F2]/70 transition-colors"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-7 h-7 rounded-full bg-[#F5EFE8] text-xs font-bold text-[#6E5C52] flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#1F140E]">{name}</p>
                      <p className="text-xs text-[#6E5C52]">
                        {cat} • {item.order_count} orders •{' '}
                        {t('analytics.membersCount', { count: item.total_members })}
                      </p>
                    </div>
                  </div>
                  <span className="px-3.5 py-1 rounded-full text-xs font-semibold bg-[#F5EFE8] text-[#7C2D12] shrink-0">
                    {qty}
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

'use client';

import {
  Add01Icon,
  ArrowRight01Icon,
  Calendar03Icon,
  Cancel01Icon,
  Search01Icon,
  UtensilsIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import Link from 'next/link';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CustomSelect } from '@/components/CustomSelect';
import { Skeleton } from '@/components/Skeleton';
import { useApp } from '@/context/AppContext';
import { api } from '@/services/api';
import type { OrderSummary } from '@/types/api';
import { formatTime12h, getStatusBadgeClass, toIsoDate } from '@/utils/format';

export default function OrdersPage() {
  const { t } = useTranslation();
  const { userProfile, language, setTodayOrdersCount } = useApp();

  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedDate, setSelectedDate] = useState<string | null>(() => toIsoDate(new Date()));
  const [loading, setLoading] = useState(true);

  const isDriver = userProfile?.role === 'driver';
  const isStaff = userProfile?.role === 'staff';
  const canCreate = userProfile?.role === 'admin' || isStaff;

  const formatOrderAmount = (ord: OrderSummary): string => {
    const raw =
      ord.amount !== undefined && ord.amount !== null
        ? Number(ord.amount)
        : (Number(ord.members ?? 0) || 0) * (Number(ord.rate_per_plate ?? 0) || 0) -
          (Number(ord.advance ?? 0) || 0) +
          (Number(ord.auto_charges ?? 0) || 0);
    if (Number.isNaN(raw)) return '—';
    const hasDecimals = Math.abs(raw % 1) > 0.001;
    return `₹${raw.toLocaleString('en-IN', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    })}`;
  };

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const trimmedSearch = search.trim();
      const params = trimmedSearch
        ? { search: trimmedSearch, status: statusFilter || undefined }
        : {
            date: isStaff ? toIsoDate(new Date()) : selectedDate || undefined,
            status: statusFilter || undefined,
          };
      const list = await api.listOrders(params);
      setOrders(list);
      if (!trimmedSearch && (isStaff || selectedDate === toIsoDate(new Date()))) {
        setTodayOrdersCount(list.length);
      }
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, [isStaff, search, selectedDate, statusFilter, setTodayOrdersCount]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadOrders();
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [loadOrders, search]);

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
          <h1 className="text-xl font-bold text-[#1F140E]">{t('orders.title')}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#FAF7F2] border border-[#E8DFD5] text-[#6E5C52]">
            {t('orders.todayCount', { count: orders.length })}
          </span>
          {canCreate ? (
            <Link
              href="/orders/new"
              className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C2D12] hover:bg-[#5C1909] text-white text-xs font-semibold transition-colors"
            >
              <HugeiconsIcon icon={Add01Icon} size={15} strokeWidth={2} />
              {t('orders.createOrder')}
            </Link>
          ) : null}
        </div>
      </div>

      {/* Search & Date Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="snc-card flex-1 min-w-[240px] px-4 py-2.5 flex items-center gap-2.5">
          <HugeiconsIcon icon={Search01Icon} size={17} className="text-[#9A887E]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('orders.searchPlaceholder')}
            className="w-full bg-transparent text-sm text-[#1F140E] placeholder-[#9A887E] focus:outline-none"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="text-[#9A887E] hover:text-[#1F140E] cursor-pointer"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={16} />
            </button>
          ) : null}
        </div>

        <CustomSelect
          value={statusFilter}
          onChange={setStatusFilter}
          className="w-full sm:w-44"
          options={[
            { value: '', label: t('statuses.all') },
            { value: 'pending', label: t('statuses.pending') },
            { value: 'processing', label: t('statuses.processing') },
            { value: 'preparing', label: t('statuses.preparing') },
            { value: 'ready', label: t('statuses.ready') },
            { value: 'out_for_delivery', label: t('statuses.out_for_delivery') },
            { value: 'completed', label: t('statuses.completed') },
            { value: 'delivered', label: t('statuses.delivered') },
            { value: 'cancelled', label: t('statuses.cancelled') },
          ]}
        />

        {!isStaff ? (
          <div className="flex items-center gap-2">
            <label
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-semibold border cursor-pointer transition-colors ${
                selectedDate
                  ? 'bg-[#7C2D12] text-white border-[#7C2D12]'
                  : 'bg-white text-[#1F140E] border-[#E8DFD5]'
              }`}
            >
              <HugeiconsIcon icon={Calendar03Icon} size={15} />
              <input
                type="date"
                value={selectedDate || ''}
                onChange={(e) => setSelectedDate(e.target.value || null)}
                className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer"
              />
            </label>
            {selectedDate ? (
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="px-3.5 py-2.5 rounded-2xl text-xs font-semibold bg-white border border-[#E8DFD5] text-[#6E5C52] hover:bg-[#F5EFE8] cursor-pointer"
              >
                {t('orders.allDates')}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Orders Mobile Card List (< md) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="snc-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-3 w-48" />
              <div className="flex items-center justify-between pt-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-7 w-20 rounded-full" />
              </div>
            </div>
          ))
        ) : orders.length === 0 ? (
          <div className="snc-card p-10 text-center text-sm text-[#9A887E]">
            {t('orders.noOrders')}
          </div>
        ) : (
          orders.map((ord) => {
            const custName =
              language === 'te' && ord.customer_name_te
                ? ord.customer_name_te
                : ord.customer_name;
            const badgeClass = getStatusBadgeClass(ord.status);
            const isPending = ord.status === 'pending';
            return (
              <div key={ord.id} className="snc-card p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/orders/${ord.id}`}
                      className="text-sm font-bold text-[#1F140E] hover:text-[#7C2D12] block truncate"
                    >
                      {custName}
                    </Link>
                    <p className="text-xs text-[#6E5C52] font-mono mt-0.5">
                      #{ord.order_id}
                      {ord.phone_number ? ` • ${ord.phone_number}` : ''}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badgeClass}`}
                  >
                    {t(`statuses.${ord.status}`, { defaultValue: ord.status })}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5C52]">
                  <span className="font-medium text-[#1F140E]">
                    {formatTime12h(ord.delivery_time)}
                  </span>
                  <span>
                    {ord.no_of_items} items
                    {ord.members ? ` • ${ord.members} members` : ''}
                  </span>
                </div>

                <div className="pt-2.5 border-t border-[#E8DFD5] flex items-center justify-between gap-2">
                  <div>
                    {!isDriver ? (
                      <span className="text-xs font-extrabold text-[#1F140E]">
                        {formatOrderAmount(ord)}
                      </span>
                    ) : null}
                  </div>

                  {isPending && canCreate ? (
                    <Link
                      href={`/orders/${ord.id}`}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#7C2D12] text-white"
                    >
                      Start
                      <HugeiconsIcon icon={ArrowRight01Icon} size={13} strokeWidth={2} />
                    </Link>
                  ) : (
                    <Link
                      href={`/orders/${ord.id}`}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#FAF7F2] border border-[#E8DFD5] text-[#1F140E]"
                    >
                      View
                      <HugeiconsIcon icon={ArrowRight01Icon} size={13} strokeWidth={2} />
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Orders Desktop Table Card (>= md) */}
      <div className="hidden md:block snc-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E8DFD5] bg-[#FAF7F2]/60 text-[11px] font-semibold uppercase tracking-wider text-[#6E5C52]">
                <th className="py-3.5 px-5">Order ID</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Phone</th>
                <th className="py-3.5 px-4">Delivery Time</th>
                <th className="py-3.5 px-4">Items & Members</th>
                {!isDriver ? <th className="py-3.5 px-4">Amount</th> : null}
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8DFD5] text-sm">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td className="py-4 px-5"><Skeleton className="h-4 w-14" /></td>
                    <td className="py-4 px-4"><Skeleton className="h-4 w-32" /></td>
                    <td className="py-4 px-4"><Skeleton className="h-4 w-24" /></td>
                    <td className="py-4 px-4"><Skeleton className="h-4 w-16" /></td>
                    <td className="py-4 px-4"><Skeleton className="h-4 w-28" /></td>
                    {!isDriver ? <td className="py-4 px-4"><Skeleton className="h-4 w-16" /></td> : null}
                    <td className="py-4 px-4"><Skeleton className="h-6 w-20 rounded-full" /></td>
                    <td className="py-4 px-5 text-right"><Skeleton className="h-7 w-16 rounded-full ml-auto" /></td>
                  </tr>
                ))
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={isDriver ? 7 : 8} className="py-12 text-center text-[#9A887E]">
                    {t('orders.noOrders')}
                  </td>
                </tr>
              ) : (
                orders.map((ord) => {
                  const custName =
                    language === 'te' && ord.customer_name_te
                      ? ord.customer_name_te
                      : ord.customer_name;
                  const badgeClass = getStatusBadgeClass(ord.status);
                  const isPending = ord.status === 'pending';
                  return (
                    <tr
                      key={ord.id}
                      className="hover:bg-[#FAF7F2]/80 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-mono text-xs text-[#6E5C52]">
                        #{ord.order_id}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#1F140E]">
                        <Link href={`/orders/${ord.id}`} className="hover:text-[#7C2D12]">
                          {custName}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6E5C52] font-mono">
                        {ord.phone_number || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-[#1F140E]">
                        {formatTime12h(ord.delivery_time)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6E5C52]">
                        {ord.no_of_items} items
                        {ord.members ? ` • ${ord.members} members` : ''}
                      </td>
                      {!isDriver ? (
                        <td className="py-3.5 px-4 text-xs font-bold text-[#1F140E]">
                          {formatOrderAmount(ord)}
                        </td>
                      ) : null}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold ${badgeClass}`}
                        >
                          {t(`statuses.${ord.status}`, { defaultValue: ord.status })}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {isPending && canCreate ? (
                          <Link
                            href={`/orders/${ord.id}`}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#7C2D12] hover:bg-[#5C1909] text-white transition-colors"
                          >
                            Start
                            <HugeiconsIcon icon={ArrowRight01Icon} size={13} strokeWidth={2} />
                          </Link>
                        ) : (
                          <Link
                            href={`/orders/${ord.id}`}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-[#E8DFD5] text-[#1F140E] hover:bg-[#F5EFE8] transition-colors"
                          >
                            View
                            <HugeiconsIcon icon={ArrowRight01Icon} size={13} strokeWidth={2} />
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

'use client';

import {
  ArrowRight01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Skeleton } from '@/components/Skeleton';
import { useApp } from '@/context/AppContext';
import { api } from '@/services/api';
import type { OrderSummary } from '@/types/api';
import { formatTime12h } from '@/utils/format';

const PAGE_SIZE = 20;

function computePendingAmount(ord: OrderSummary): number {
  if (ord.amount !== undefined && ord.amount !== null) {
    const val = Number(ord.amount);
    if (!Number.isNaN(val)) return val;
  }
  if (ord.pending_amount !== undefined && ord.pending_amount !== null) {
    const val = Number(ord.pending_amount);
    if (!Number.isNaN(val)) return val;
  }
  const members = Number(ord.members ?? 0) || 0;
  const rate = Number(ord.rate_per_plate ?? 0) || 0;
  const autoCharges = Number(ord.auto_charges ?? 0) || 0;
  const advance = Number(ord.advance ?? 0) || 0;
  return members * rate - advance + autoCharges;
}

function formatInr(amount: number): string {
  const hasDecimals = Math.abs(amount % 1) > 0.001;
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export default function PendingBillsPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { userProfile, language } = useApp();
  const isDriver = userProfile?.role === 'driver';
  const canMarkPaid = userProfile?.role === 'admin' || userProfile?.role === 'staff';

  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isDriver) {
      router.replace('/orders');
    }
  }, [isDriver, router]);

  const loadPendingBills = useCallback(async () => {
    if (isDriver) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await api.listOrders({
        billing_status: 'pending',
        search: search.trim() || undefined,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      });
      setHasNextPage(list.length === PAGE_SIZE);
      setOrders(list);
    } catch (err: unknown) {
      setOrders([]);
      setHasNextPage(false);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load pending bills');
    } finally {
      setLoading(false);
    }
  }, [isDriver, page, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPendingBills();
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [loadPendingBills, search]);

  const pagePendingAmount = useMemo(
    () => orders.reduce((sum, ord) => sum + computePendingAmount(ord), 0),
    [orders]
  );

  const handleMarkPaid = async (ord: OrderSummary) => {
    setUpdatingId(ord.id);
    setErrorMsg(null);
    try {
      await api.updateOrderBillingStatus(ord.id, 'paid');
      setOrders((prev) => prev.filter((item) => item.id !== ord.id));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update billing status');
    } finally {
      setUpdatingId(null);
    }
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
            <h1 className="text-xl font-bold text-[#1F140E]">Pending Bills</h1>
            <p className="text-xs text-[#6E5C52]">
              Orders awaiting billing settlement
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#F5EFE8] border border-[#E8DFD5] text-[#1F140E]">
            Page Total: {formatInr(pagePendingAmount)}
          </span>
          <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold snc-badge-pending">
            {orders.length} Pending
          </span>
        </div>
      </div>

      {errorMsg ? (
        <div className="rounded-xl bg-[#FEE2E2] border border-[#FECACA] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
          {errorMsg}
        </div>
      ) : null}

      {/* Search Bar */}
      <div className="snc-card px-4 py-2.5 flex items-center gap-2.5">
        <HugeiconsIcon icon={Search01Icon} size={17} className="text-[#9A887E]" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder={t('orders.searchPlaceholder')}
          className="w-full bg-transparent text-sm text-[#1F140E] placeholder-[#9A887E] focus:outline-none"
        />
        {search ? (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setPage(1);
            }}
            className="text-[#9A887E] hover:text-[#1F140E] cursor-pointer"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={16} />
          </button>
        ) : null}
      </div>

      {/* Mobile Card List (< md) */}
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
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-7 w-24 rounded-full" />
              </div>
            </div>
          ))
        ) : orders.length === 0 ? (
          <div className="snc-card p-10 text-center text-sm text-[#9A887E]">
            No pending bills found
          </div>
        ) : (
          orders.map((ord) => {
            const custName =
              language === 'te' && ord.customer_name_te
                ? ord.customer_name_te
                : ord.customer_name;
            const pendingAmount = computePendingAmount(ord);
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
                  <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold snc-badge-pending">
                    Pending
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5C52]">
                  <span className="font-medium text-[#1F140E]">
                    {ord.delivery_date} • {formatTime12h(ord.delivery_time)}
                  </span>
                  <span>
                    {ord.no_of_items} items
                    {ord.members ? ` • ${ord.members} members` : ''}
                  </span>
                </div>

                <div className="pt-2.5 border-t border-[#E8DFD5] flex items-center justify-between gap-2">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#9A887E] font-semibold">
                      Amount
                    </span>
                    <span className="text-sm font-extrabold text-[#7C2D12]">
                      {formatInr(pendingAmount)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/orders/${ord.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FAF7F2] border border-[#E8DFD5] text-[#1F140E]"
                    >
                      View
                      <HugeiconsIcon icon={ArrowRight01Icon} size={13} strokeWidth={2} />
                    </Link>
                    {canMarkPaid ? (
                      <button
                        type="button"
                        disabled={updatingId === ord.id}
                        onClick={() => handleMarkPaid(ord)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#15803D] hover:bg-[#166534] text-white transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <HugeiconsIcon icon={CheckmarkCircle02Icon} size={14} strokeWidth={2} />
                        {updatingId === ord.id ? '...' : 'Paid'}
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Aligned Table (>= md) */}
      <div className="hidden md:block snc-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E8DFD5] bg-[#FAF7F2]/60 text-[11px] font-semibold uppercase tracking-wider text-[#6E5C52]">
                <th className="py-3.5 px-5">Order ID</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Phone</th>
                <th className="py-3.5 px-4">Delivery</th>
                <th className="py-3.5 px-4">Items &amp; Members</th>
                <th className="py-3.5 px-4 text-right">Pending Amount</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8DFD5] text-sm">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td className="py-4 px-5"><Skeleton className="h-4 w-16" /></td>
                    <td className="py-4 px-4"><Skeleton className="h-4 w-36" /></td>
                    <td className="py-4 px-4"><Skeleton className="h-4 w-24" /></td>
                    <td className="py-4 px-4"><Skeleton className="h-4 w-28" /></td>
                    <td className="py-4 px-4"><Skeleton className="h-4 w-28" /></td>
                    <td className="py-4 px-4 text-right"><Skeleton className="h-4 w-20 ml-auto" /></td>
                    <td className="py-4 px-5 text-right"><Skeleton className="h-7 w-28 rounded-full ml-auto" /></td>
                  </tr>
                ))
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#9A887E]">
                    No pending bills found
                  </td>
                </tr>
              ) : (
                orders.map((ord) => {
                  const custName =
                    language === 'te' && ord.customer_name_te
                      ? ord.customer_name_te
                      : ord.customer_name;
                  const pendingAmount = computePendingAmount(ord);
                  return (
                    <tr
                      key={ord.id}
                      className="hover:bg-[#FAF7F2]/80 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-mono text-xs text-[#6E5C52] whitespace-nowrap">
                        #{ord.order_id}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#1F140E]">
                        <Link href={`/orders/${ord.id}`} className="hover:text-[#7C2D12]">
                          {custName}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6E5C52] font-mono whitespace-nowrap">
                        {ord.phone_number || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#1F140E] whitespace-nowrap">
                        <span className="font-medium">{ord.delivery_date}</span>
                        <span className="text-[#6E5C52]"> • {formatTime12h(ord.delivery_time)}</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6E5C52] whitespace-nowrap">
                        {ord.no_of_items} items
                        {ord.members ? ` • ${ord.members} members` : ''}
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-[#7C2D12] whitespace-nowrap">
                        {formatInr(pendingAmount)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Link
                            href={`/orders/${ord.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-[#E8DFD5] text-[#1F140E] hover:bg-[#F5EFE8] transition-colors"
                          >
                            View
                            <HugeiconsIcon icon={ArrowRight01Icon} size={13} strokeWidth={2} />
                          </Link>
                          {canMarkPaid ? (
                            <button
                              type="button"
                              disabled={updatingId === ord.id}
                              onClick={() => handleMarkPaid(ord)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#15803D] hover:bg-[#166534] text-white transition-colors cursor-pointer disabled:opacity-60"
                            >
                              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={14} strokeWidth={2} />
                              {updatingId === ord.id ? '...' : 'Paid'}
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Bar */}
      {(page > 1 || hasNextPage) ? (
        <div className="snc-card px-5 py-3 flex items-center justify-between text-xs">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-1.5 rounded-full bg-[#F5EFE8] border border-[#E8DFD5] font-semibold text-[#1F140E] disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="font-semibold text-[#6E5C52]">Page {page}</span>
          <button
            type="button"
            disabled={!hasNextPage || loading}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-1.5 rounded-full bg-[#F5EFE8] border border-[#E8DFD5] font-semibold text-[#1F140E] disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
}

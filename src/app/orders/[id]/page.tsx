'use client';

import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowUp01Icon,
  Call02Icon,
  CheckmarkCircle02Icon,
  Edit02Icon,
  Location01Icon,
  PrinterIcon,
  Share01Icon,
  UserCheck01Icon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PrintPreviewModal } from '@/components/PrintPreviewModal';
import { ListRowsSkeleton, PageHeaderSkeleton, Skeleton } from '@/components/Skeleton';
import { useApp } from '@/context/AppContext';
import { api } from '@/services/api';
import { printOrderA4 } from '@/services/printOrder';
import { shareOrderToWhatsApp } from '@/services/shareOrder';
import {
  categoryUsesQuantity,
  type OrderDetail,
  type PrintMode,
  type UserProfile,
} from '@/types/api';
import {
  formatTime12h,
  getMapsUrl,
  getStatusBadgeClass,
  hasMapCoordinatesOrLink,
} from '@/utils/format';

const ORDER_STATUSES = [
  'pending',
  'processing',
  'preparing',
  'ready',
  'out_for_delivery',
  'completed',
  'delivered',
  'cancelled',
] as const;

export default function OrderDetailsPage() {
  const { t } = useTranslation();
  const params = useParams();
  const router = useRouter();
  const orderId = Number(params?.id);
  const {
    userProfile,
    language,
    printOffsetXmm,
    printOffsetYmm,
    whatsappMode,
    setPrintOffsets,
  } = useApp();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [drivers, setDrivers] = useState<UserProfile[]>([]);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<PrintMode>('plain');
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [driverModalOpen, setDriverModalOpen] = useState(false);
  const [validateModalOpen, setValidateModalOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  // Driver utensils
  const [spoons, setSpoons] = useState('0');
  const [carriages, setCarriages] = useState('0');
  const [tiffins, setTiffins] = useState('0');
  const [otherUtensils, setOtherUtensils] = useState('');
  const [savingDriver, setSavingDriver] = useState(false);

  const isDriver = userProfile?.role === 'driver';
  const isStaff = userProfile?.role === 'staff';
  const isAdmin = userProfile?.role === 'admin';
  const canPrintAndReorder = isAdmin || isStaff;
  const canEditUtensils = isDriver || isAdmin;

  const loadOrder = useCallback(async () => {
    if (!Number.isFinite(orderId)) return;
    setLoading(true);
    try {
      const detail = await api.getOrderDetail(orderId);
      setOrder(detail);
      setSpoons(String(detail.no_of_spoons ?? 0));
      setCarriages(String(detail.no_of_carriages ?? 0));
      setTiffins(String(detail.no_of_tiffins ?? 0));
      setOtherUtensils(detail.other_utensils ?? '');
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (canPrintAndReorder) {
      api.getDrivers().then(setDrivers).catch(() => {});
    }
  }, [canPrintAndReorder]);

  const openPrintPreview = (mode: PrintMode) => {
    setPrintModalOpen(false);
    setPreviewMode(mode);
    setPreviewOpen(true);
  };

  const handlePrint = (mode: PrintMode) => {
    if (!order) return;
    printOrderA4(order, mode, language, {
      offsetXmm: printOffsetXmm,
      offsetYmm: printOffsetYmm,
      hideRate: isStaff,
    });
  };

  const handleShare = async () => {
    if (!order) return;
    try {
      const result = await shareOrderToWhatsApp(order, language, {
        hideRate: isStaff,
        hideCharges: isStaff || isDriver,
        whatsappMode,
      });
      if (result === 'no_phone') {
        setShareFeedback('Customer phone number is not available');
      } else if (result === 'whatsapp_copied') {
        setShareFeedback('Opening WhatsApp (order image copied & downloaded)');
      } else if (result === 'whatsapp_downloaded') {
        setShareFeedback('Opening WhatsApp (order image downloaded)');
      } else {
        setShareFeedback('Opening WhatsApp');
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setShareFeedback('Unable to share order to WhatsApp');
    } finally {
      setTimeout(() => setShareFeedback(null), 3000);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!order) return;
    try {
      const updated = await api.updateOrderStatus(order.id, newStatus);
      setOrder(updated);
      setStatusModalOpen(false);
    } catch {
      // ignore
    }
  };

  const handleAssignDriver = async (driverId: string | null) => {
    if (!order) return;
    try {
      const updated = await api.assignOrderDriver(order.id, driverId);
      setOrder(updated);
      setDriverModalOpen(false);
    } catch {
      // ignore
    }
  };

  const handleToggleValidate = async (itemId: number, current: boolean) => {
    if (!order) return;
    try {
      const updated = await api.validateOrderItem(order.id, itemId, !current);
      setOrder(updated);
    } catch {
      // ignore
    }
  };

  const handleMoveItem = async (index: number, direction: -1 | 1) => {
    if (!order) return;
    const target = index + direction;
    if (target < 0 || target >= order.items.length) return;
    const nextItems = [...order.items];
    const [moved] = nextItems.splice(index, 1);
    nextItems.splice(target, 0, moved);
    setOrder({ ...order, items: nextItems });
    try {
      const updated = await api.reorderOrderItems(
        order.id,
        nextItems.map((i) => i.id)
      );
      setOrder(updated);
    } catch {
      loadOrder();
    }
  };

  const handleSaveUtensils = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSavingDriver(true);
    try {
      const updated = await api.driverUpdateOrder(order.id, {
        no_of_spoons: Number(spoons) || 0,
        no_of_carriages: Number(carriages) || 0,
        no_of_tiffins: Number(tiffins) || 0,
        other_utensils: otherUtensils.trim() || undefined,
      });
      setOrder(updated);
    } finally {
      setSavingDriver(false);
    }
  };

  const handleToggleBillingStatus = async () => {
    if (!order) return;
    const current = order.billing_status ?? 'pending';
    const next = current === 'paid' ? 'pending' : 'paid';
    const updated = await api.updateOrderBillingStatus(order.id, next);
    setOrder(updated);
  };

  if (loading) {
    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        <PageHeaderSkeleton />
        <div className="snc-card p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-5 w-20" />
            </div>
          ))}
        </div>
        <ListRowsSkeleton rows={5} />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="snc-card p-12 text-center">
        <p className="text-sm text-[#9A887E] mb-4">{t('orders.noOrders')}</p>
        <Link
          href="/orders"
          className="px-4 py-2 rounded-full bg-[#7C2D12] text-white text-xs font-semibold"
        >
          {t('orders.title')}
        </Link>
      </div>
    );
  }

  const customerName =
    language === 'te' && order.customer.customer_name_te
      ? order.customer.customer_name_te
      : order.customer.customer_name;
  const statusBadgeClass = getStatusBadgeClass(order.status);
  const mapsUrl = getMapsUrl(order.customer);
  const validatedCount = order.items.filter((i) => i.is_validated).length;

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Top Header Card */}
      <div className="snc-card px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push('/orders')}
            className="w-9 h-9 rounded-full bg-[#FAF7F2] border border-[#E8DFD5] flex items-center justify-center text-[#1F140E] hover:bg-[#F5EFE8] cursor-pointer"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={18} />
          </button>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-bold text-[#1F140E]">{customerName}</h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusBadgeClass}`}
              >
                {t(`statuses.${order.status}`, { defaultValue: order.status })}
              </span>
            </div>
            <p className="text-xs text-[#6E5C52] mt-0.5">
              Order #{order.order_id}
              {order.customer.phone_number ? ` • ${order.customer.phone_number}` : ''} • Delivery{' '}
              {formatTime12h(order.delivery_time)} ({order.delivery_date})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canPrintAndReorder ? (
            <button
              type="button"
              onClick={() => setPrintModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C2D12] hover:bg-[#5C1909] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <HugeiconsIcon icon={PrinterIcon} size={15} />
              {t('orders.print')}
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF7F2] border border-[#E8DFD5] text-[#1F140E] text-xs font-semibold hover:bg-[#F5EFE8] cursor-pointer"
          >
            <HugeiconsIcon icon={Share01Icon} size={14} />
            {t('orders.share')}
          </button>
          {isAdmin ? (
            <Link
              href={`/orders/${order.id}/edit`}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF7F2] border border-[#E8DFD5] text-[#1F140E] text-xs font-semibold hover:bg-[#F5EFE8]"
            >
              <HugeiconsIcon icon={Edit02Icon} size={14} />
              {t('admin.edit')}
            </Link>
          ) : null}
        </div>
      </div>

      {shareFeedback ? (
        <div className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] px-4 py-2.5 text-xs font-semibold text-[#15803D]">
          {shareFeedback}
        </div>
      ) : null}

      {/* Metadata & Quick Actions */}
      <div className="snc-card p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        <div>
          <span className="text-[#9A887E] block">{t('orders.members')}</span>
          <span className="font-bold text-sm text-[#1F140E]">{order.members ?? '—'}</span>
        </div>
        <div>
          <span className="text-[#9A887E] block">{t('orders.ratePerPlate')}</span>
          <span className="font-bold text-sm text-[#1F140E]">
            {order.rate_per_plate ? `₹${order.rate_per_plate}` : '—'}
          </span>
        </div>
        <div>
          <span className="text-[#9A887E] block">{t('orders.autoCharges')}</span>
          <span className="font-bold text-sm text-[#1F140E]">
            {order.auto_charges ? `₹${order.auto_charges}` : '—'}
          </span>
        </div>
        <div>
          <span className="text-[#9A887E] block">{t('orders.advance')}</span>
          <span className="font-bold text-sm text-[#1F140E]">
            {order.advance ? `₹${order.advance}` : '—'}
          </span>
        </div>
        {order.customer.address ? (
          <div className="col-span-2 sm:col-span-3">
            <span className="text-[#9A887E] block">{t('orders.address')}</span>
            <span className="font-medium text-[#1F140E]">{order.customer.address}</span>
          </div>
        ) : null}
        <div>
          <span className="text-[#9A887E] block">{t('orders.driver')}</span>
          <span className="font-semibold text-[#1F140E]">{order.assigned_driver || 'Unassigned'}</span>
        </div>
        <div>
          <span className="text-[#9A887E] block">Billing Status</span>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                (order.billing_status ?? 'pending') === 'paid'
                  ? 'snc-badge-success'
                  : 'snc-badge-pending'
              }`}
            >
              {(order.billing_status ?? 'pending') === 'paid' ? 'Paid' : 'Pending'}
            </span>
            {canPrintAndReorder ? (
              <button
                type="button"
                onClick={handleToggleBillingStatus}
                className="text-[11px] font-semibold text-[#7C2D12] hover:underline cursor-pointer"
              >
                {(order.billing_status ?? 'pending') === 'paid' ? 'Mark Pending' : 'Mark Paid'}
              </button>
            ) : null}
          </div>
        </div>

        <div className="col-span-2 sm:col-span-4 pt-2 border-t border-[#E8DFD5] flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusModalOpen(true)}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F5EFE8] text-[#1F140E] hover:bg-[#E8DFD5] cursor-pointer"
          >
            {t('orders.changeStatus')}
          </button>
          {canPrintAndReorder ? (
            <button
              type="button"
              onClick={() => setDriverModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F5EFE8] text-[#1F140E] hover:bg-[#E8DFD5] cursor-pointer"
            >
              <HugeiconsIcon icon={UserCheck01Icon} size={14} />
              {t('orders.driver')}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setValidateModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F5EFE8] text-[#7C2D12] hover:bg-[#F3D8CC]/60 cursor-pointer"
          >
            <HugeiconsIcon icon={CheckmarkCircle02Icon} size={14} />
            {t('orders.validate')} ({validatedCount}/{order.items.length})
          </button>
          {order.customer.phone_number ? (
            <a
              href={`tel:${order.customer.phone_number}`}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D]"
            >
              <HugeiconsIcon icon={Call02Icon} size={14} />
              {t('orders.call')}
            </a>
          ) : null}
          {hasMapCoordinatesOrLink(order.customer) && mapsUrl ? (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309]"
            >
              <HugeiconsIcon icon={Location01Icon} size={14} />
              {t('orders.openMap')}
            </a>
          ) : null}
        </div>
      </div>

      {/* Order Items Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold text-[#1F140E]">{t('orders.orderItems')}</h2>
          <span className="text-xs text-[#6E5C52]">
            {order.items.length} items{order.members ? ` • ${order.members} members` : ''}
          </span>
        </div>

        <div className="snc-card divide-y divide-[#E8DFD5]">
          {order.items.map((item, idx) => {
            const name = language === 'te' ? item.name_te || item.name_en : item.name_en;
            const cat =
              language === 'te'
                ? item.category_name_te || item.category_name_en
                : item.category_name_en;
            const showQty = categoryUsesQuantity(item.category_name_en);
            const qtyLabel =
              showQty && item.quantity
                ? `${item.quantity} ${item.quantity_type || ''}`.trim()
                : null;

            return (
              <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {item.is_validated ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#15803D] shrink-0" />
                  ) : null}
                  <div>
                    <p className="text-sm font-semibold text-[#1F140E]">{name}</p>
                    <p className="text-xs text-[#6E5C52]">{cat}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {qtyLabel ? (
                    <span className="px-3 py-1 rounded-xl bg-[#FAF7F2] border border-[#E8DFD5] text-xs font-semibold text-[#1F140E]">
                      {qtyLabel}
                    </span>
                  ) : null}
                  {canPrintAndReorder ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveItem(idx, -1)}
                        className="p-1.5 rounded-lg border border-[#E8DFD5] text-[#6E5C52] hover:bg-[#F5EFE8] disabled:opacity-30 cursor-pointer"
                        title="Move up"
                      >
                        <HugeiconsIcon icon={ArrowUp01Icon} size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === order.items.length - 1}
                        onClick={() => handleMoveItem(idx, 1)}
                        className="p-1.5 rounded-lg border border-[#E8DFD5] text-[#6E5C52] hover:bg-[#F5EFE8] disabled:opacity-30 cursor-pointer"
                        title="Move down"
                      >
                        <HugeiconsIcon icon={ArrowDown01Icon} size={13} />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Driver Utensils Card */}
      {canEditUtensils ? (
        <form onSubmit={handleSaveUtensils} className="snc-card p-5 space-y-4">
          <h3 className="text-sm font-bold text-[#1F140E]">{t('driver.utensilsTitle')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#6E5C52] mb-1">{t('driver.spoons')}</label>
              <input
                type="number"
                value={spoons}
                onChange={(e) => setSpoons(e.target.value)}
                className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6E5C52] mb-1">{t('driver.carriages')}</label>
              <input
                type="number"
                value={carriages}
                onChange={(e) => setCarriages(e.target.value)}
                className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6E5C52] mb-1">{t('driver.tiffins')}</label>
              <input
                type="number"
                value={tiffins}
                onChange={(e) => setTiffins(e.target.value)}
                className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#6E5C52] mb-1">{t('driver.otherUtensils')}</label>
            <input
              type="text"
              value={otherUtensils}
              onChange={(e) => setOtherUtensils(e.target.value)}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingDriver}
            className="px-5 py-2 rounded-full bg-[#7C2D12] text-white text-xs font-semibold hover:bg-[#5C1909] cursor-pointer"
          >
            {savingDriver ? '...' : t('driver.saveUpdate')}
          </button>
        </form>
      ) : null}

      {/* Print Option Modal */}
      {printModalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="snc-card w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-[#1F140E]">{t('print.chooseFormat')}</h3>
            <button
              type="button"
              onClick={() => openPrintPreview('format')}
              className="w-full text-left p-4 rounded-2xl border border-[#E8DFD5] bg-[#FAF7F2] hover:bg-[#F5EFE8] cursor-pointer"
            >
              <p className="text-sm font-bold text-[#7C2D12]">{t('print.printAsFormat')}</p>
              <p className="text-xs text-[#6E5C52] mt-1">{t('print.printAsFormatDesc')}</p>
            </button>
            <button
              type="button"
              onClick={() => openPrintPreview('plain')}
              className="w-full text-left p-4 rounded-2xl border border-[#E8DFD5] bg-[#FAF7F2] hover:bg-[#F5EFE8] cursor-pointer"
            >
              <p className="text-sm font-bold text-[#1F140E]">{t('print.printAsPlain')}</p>
              <p className="text-xs text-[#6E5C52] mt-1">{t('print.printAsPlainDesc')}</p>
            </button>
            <button
              type="button"
              onClick={() => setPrintModalOpen(false)}
              className="w-full py-2.5 rounded-full bg-[#F5EFE8] text-xs font-semibold text-[#1F140E] cursor-pointer"
            >
              {t('print.cancel')}
            </button>
          </div>
        </div>
      ) : null}

      <PrintPreviewModal
        visible={previewOpen}
        order={order}
        initialMode={previewMode}
        language={language}
        hideRate={isStaff}
        offsetXmm={printOffsetXmm}
        offsetYmm={printOffsetYmm}
        onChangeOffsets={setPrintOffsets}
        onPrint={handlePrint}
        onShare={handleShare}
        onClose={() => setPreviewOpen(false)}
      />

      {/* Status Modal */}
      {statusModalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="snc-card w-full max-w-sm p-5 space-y-2">
            <h3 className="text-base font-bold text-[#1F140E] mb-3">{t('orders.changeStatus')}</h3>
            {ORDER_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => handleStatusChange(st)}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  order.status === st
                    ? 'bg-[#7C2D12] text-white'
                    : 'bg-[#FAF7F2] text-[#1F140E] hover:bg-[#F5EFE8]'
                }`}
              >
                {t(`statuses.${st}`, { defaultValue: st })}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setStatusModalOpen(false)}
              className="w-full mt-2 py-2 rounded-full bg-[#F5EFE8] text-xs font-semibold cursor-pointer"
            >
              {t('analytics.close')}
            </button>
          </div>
        </div>
      ) : null}

      {/* Driver Modal */}
      {driverModalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="snc-card w-full max-w-sm p-5 space-y-2">
            <h3 className="text-base font-bold text-[#1F140E] mb-3">{t('createOrder.assignedDriver')}</h3>
            <button
              type="button"
              onClick={() => handleAssignDriver(null)}
              className="w-full text-left px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#FAF7F2] hover:bg-[#F5EFE8] cursor-pointer"
            >
              Unassigned
            </button>
            {drivers.map((drv) => (
              <button
                key={drv.id}
                type="button"
                onClick={() => handleAssignDriver(drv.id)}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  order.assigned_driver_id === drv.id
                    ? 'bg-[#7C2D12] text-white'
                    : 'bg-[#FAF7F2] text-[#1F140E] hover:bg-[#F5EFE8]'
                }`}
              >
                {drv.full_name} {drv.phone ? `(${drv.phone})` : ''}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setDriverModalOpen(false)}
              className="w-full mt-2 py-2 rounded-full bg-[#F5EFE8] text-xs font-semibold cursor-pointer"
            >
              {t('analytics.close')}
            </button>
          </div>
        </div>
      ) : null}

      {/* Validate Items Modal */}
      {validateModalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="snc-card w-full max-w-md max-h-[80vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E8DFD5] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#1F140E]">{t('orders.validateTitle')}</h3>
                <p className="text-xs text-[#6E5C52]">
                  {t('orders.validateProgress', {
                    done: validatedCount,
                    total: order.items.length,
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setValidateModalOpen(false)}
                className="px-3 py-1 rounded-full bg-[#F5EFE8] text-xs font-semibold cursor-pointer"
              >
                {t('analytics.close')}
              </button>
            </div>
            <div className="p-4 overflow-y-auto divide-y divide-[#E8DFD5]">
              {order.items.map((item) => {
                const name = language === 'te' ? item.name_te || item.name_en : item.name_en;
                return (
                  <label
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="text-sm font-medium text-[#1F140E]">{name}</span>
                    <input
                      type="checkbox"
                      checked={item.is_validated}
                      onChange={() => handleToggleValidate(item.id, item.is_validated)}
                      className="w-4 h-4 accent-[#7C2D12] cursor-pointer"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

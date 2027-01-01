'use client';

import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowUp01Icon,
  Delete02Icon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CustomSelect } from '@/components/CustomSelect';
import { ImageFillButton } from '@/components/ImageFillButton';
import { ListRowsSkeleton, PageHeaderSkeleton, Skeleton } from '@/components/Skeleton';
import { VoiceFillButton } from '@/components/VoiceFillButton';
import { useApp } from '@/context/AppContext';
import { api } from '@/services/api';
import {
  categoryUsesKgsDefault,
  categoryUsesQuantity,
  type Category,
  type Customer,
  type MasterItem,
  type OrderItemInputPayload,
  type UserProfile,
  type VoiceFillExtractResponse,
} from '@/types/api';
import { toIsoDate } from '@/utils/format';

interface DraftRow {
  rowKey: string;
  categoryId: number;
  selectedItemId: number | 'OTHERS' | null;
  customNameEn: string;
  customNameTePreview: string;
  customQtyType: string;
  quantity: string;
}

export function OrderForm({ editOrderId }: { editOrderId?: number }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { language, userProfile } = useApp();
  const isEditMode = typeof editOrderId === 'number' && Number.isFinite(editOrderId);
  const isAdmin = userProfile?.role === 'admin';

  const [loadingInit, setLoadingInit] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [allItems, setAllItems] = useState<MasterItem[]>([]);
  const [drivers, setDrivers] = useState<UserProfile[]>([]);

  // Customer
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerResults, setCustomerResults] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');

  // Metadata
  const [deliveryDate, setDeliveryDate] = useState(() => toIsoDate(new Date()));
  const [deliveryTime, setDeliveryTime] = useState('12:00');
  const [members, setMembers] = useState('');
  const [ratePerPlate, setRatePerPlate] = useState('');
  const [autoCharges, setAutoCharges] = useState('');
  const [advance, setAdvance] = useState('');
  const [assignedDriverId, setAssignedDriverId] = useState<string>('');

  const [rows, setRows] = useState<DraftRow[]>([]);
  const [autoFilledRowKeys, setAutoFilledRowKeys] = useState<Set<string>>(() => new Set());
  const [voiceSummary, setVoiceSummary] = useState<{
    type: 'info' | 'warning';
    text: string;
  } | null>(null);
  const voiceSessionRef = useRef(0);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [cats, items, drvs] = await Promise.all([
          api.getCategories(true),
          api.getItems(undefined, true),
          api.getDrivers().catch(() => []),
        ]);
        if (!mounted) return;
        setCategories(cats);
        setAllItems(items);
        setDrivers(drvs);

        if (isEditMode && editOrderId) {
          const order = await api.getOrderDetail(editOrderId);
          if (!mounted) return;
          setSelectedCustomer(order.customer);
          setCustomerSearch(order.customer.customer_name);
          setAddress(order.customer.address || '');
          setPhone(order.customer.phone_number || '');
          setDeliveryDate(order.delivery_date);
          setDeliveryTime(order.delivery_time.slice(0, 5));
          setMembers(order.members ? String(order.members) : '');
          setRatePerPlate(order.rate_per_plate || '');
          setAutoCharges(order.auto_charges || '');
          setAdvance(order.advance || '');
          setAssignedDriverId(order.assigned_driver_id || '');
          setRows(
            order.items.map((it, idx) => ({
              rowKey: `edit-${it.id}-${idx}`,
              categoryId: it.category_id,
              selectedItemId: it.item_id,
              customNameEn: '',
              customNameTePreview: '',
              customQtyType: it.quantity_type || '',
              quantity: it.quantity || '',
            }))
          );
        } else {
          // Seed default rows from default categories
          const defaultCats = cats.filter((c) => c.show_by_default);
          const initialRows: DraftRow[] = [];
          defaultCats.forEach((cat) => {
            const catItems = items.filter((i) => i.category_id === cat.id);
            const defaults = catItems.filter((i) => i.is_default_selected);
            if (defaults.length > 0) {
              defaults.forEach((d, idx) => {
                initialRows.push({
                  rowKey: `def-${cat.id}-${d.id}-${idx}`,
                  categoryId: cat.id,
                  selectedItemId: d.id,
                  customNameEn: '',
                  customNameTePreview: '',
                  customQtyType: d.quantity_type || (categoryUsesKgsDefault(cat.name_en) ? 'KGS' : 'PCS'),
                  quantity: '',
                });
              });
            } else {
              initialRows.push({
                rowKey: `cat-${cat.id}-0`,
                categoryId: cat.id,
                selectedItemId: null,
                customNameEn: '',
                customNameTePreview: '',
                customQtyType: categoryUsesKgsDefault(cat.name_en) ? 'KGS' : 'PCS',
                quantity: '',
              });
            }
          });
          setRows(initialRows);
        }
      } catch (err: unknown) {
        if (mounted) {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to load form data');
        }
      } finally {
        if (mounted) setLoadingInit(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [editOrderId, isEditMode]);

  useEffect(() => {
    const q = customerSearch.trim();
    if (!q || (selectedCustomer && q === selectedCustomer.customer_name)) {
      setCustomerResults([]);
      return;
    }
    const timer = setTimeout(() => {
      api
        .searchCustomers(q, { limit: 10 })
        .then(setCustomerResults)
        .catch(() => setCustomerResults([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [customerSearch, selectedCustomer]);

  const catMap = useMemo(() => {
    const m = new Map<number, Category>();
    categories.forEach((c) => m.set(c.id, c));
    return m;
  }, [categories]);

  const updateRow = (rowKey: string, patch: Partial<DraftRow>) => {
    setRows((prev) => prev.map((r) => (r.rowKey === rowKey ? { ...r, ...patch } : r)));
    setAutoFilledRowKeys((prev) => {
      if (!prev.has(rowKey)) return prev;
      const next = new Set(prev);
      next.delete(rowKey);
      return next;
    });
  };

  const handleVoiceExtractionStart = () => {
    voiceSessionRef.current += 1;
    setErrorMsg(null);
    setVoiceSummary(null);
    return voiceSessionRef.current;
  };

  const handleVoiceExtracted = (sessionId: number, data: VoiceFillExtractResponse) => {
    if (sessionId !== voiceSessionRef.current) return;

    const meta = data.metadata;
    if (meta.customer_name.status === 'matched' && meta.customer_name.value) {
      setCustomerSearch(String(meta.customer_name.value));
      setSelectedCustomer(null);
    }
    if (meta.phone.status === 'matched' && meta.phone.value) {
      setPhone(String(meta.phone.value));
    }
    if (meta.address.status === 'matched' && meta.address.value) {
      setAddress(String(meta.address.value));
    }
    if (meta.delivery_date.status === 'matched' && meta.delivery_date.value) {
      setDeliveryDate(String(meta.delivery_date.value));
    }
    if (meta.delivery_time.status === 'matched' && meta.delivery_time.value) {
      setDeliveryTime(String(meta.delivery_time.value));
    }
    if (meta.members.status === 'matched' && meta.members.value !== null) {
      setMembers(String(meta.members.value));
    }
    if (meta.rate_per_plate.status === 'matched' && meta.rate_per_plate.value !== null) {
      setRatePerPlate(String(meta.rate_per_plate.value));
    }
    if (meta.auto_charges.status === 'matched' && meta.auto_charges.value !== null) {
      setAutoCharges(String(meta.auto_charges.value));
    }
    if (meta.advance.status === 'matched' && meta.advance.value !== null) {
      setAdvance(String(meta.advance.value));
    }
    if (meta.assigned_driver_id.status === 'matched' && meta.assigned_driver_id.value) {
      setAssignedDriverId(String(meta.assigned_driver_id.value));
    }

    const applicableItems = data.items.filter(
      (it) => it.status === 'matched' || it.status === 'custom'
    );

    const newlyFilledKeys = new Set<string>();
    if (applicableItems.length > 0) {
      setRows((prev) => {
        const next = [...prev];
        applicableItems.forEach((match, idx) => {
          const cat = catMap.get(match.category_id);
          if (!cat) return;
          const isCustom = match.status === 'custom';
          const validItem =
            !isCustom && match.item_id !== null
              ? allItems.find((i) => i.id === match.item_id && i.category_id === cat.id)
              : undefined;
          if (!isCustom && !validItem) return;

          const qtyStr =
            match.quantity !== null && match.quantity !== undefined ? String(match.quantity) : '';
          const qtyType =
            match.quantity_type ||
            validItem?.quantity_type ||
            (categoryUsesKgsDefault(cat.name_en) ? 'KGS' : 'PCS');

          const existingIdx = next.findIndex((r) => {
            if (r.categoryId !== cat.id) return false;
            if (isCustom) {
              return (
                r.selectedItemId === 'OTHERS' &&
                r.customNameEn.trim().toLowerCase() === (match.custom_name_en || '').trim().toLowerCase()
              );
            }
            return r.selectedItemId === validItem!.id;
          });

          if (existingIdx !== -1) {
            const targetKey = next[existingIdx].rowKey;
            next[existingIdx] = {
              ...next[existingIdx],
              customQtyType: qtyType,
              quantity: qtyStr || next[existingIdx].quantity,
            };
            newlyFilledKeys.add(targetKey);
            return;
          }

          const emptyIdx = next.findIndex(
            (r) => r.categoryId === cat.id && r.selectedItemId === null
          );

          if (emptyIdx !== -1) {
            const targetKey = next[emptyIdx].rowKey;
            next[emptyIdx] = {
              ...next[emptyIdx],
              selectedItemId: isCustom ? 'OTHERS' : validItem!.id,
              customNameEn: isCustom ? match.custom_name_en || '' : '',
              customNameTePreview: '',
              customQtyType: qtyType,
              quantity: qtyStr || next[emptyIdx].quantity,
            };
            newlyFilledKeys.add(targetKey);
          } else {
            const newKey = `voice-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
            next.push({
              rowKey: newKey,
              categoryId: cat.id,
              selectedItemId: isCustom ? 'OTHERS' : validItem!.id,
              customNameEn: isCustom ? match.custom_name_en || '' : '',
              customNameTePreview: '',
              customQtyType: qtyType,
              quantity: qtyStr,
            });
            newlyFilledKeys.add(newKey);
          }
        });
        return next;
      });
      setAutoFilledRowKeys(newlyFilledKeys);
    }

    if (data.status === 'empty') {
      setVoiceSummary({ type: 'warning', text: t('voiceFill.summaryEmpty') });
    } else {
      const baseText = t('voiceFill.summaryMatched', { count: applicableItems.length });
      const warningText = data.warnings.length > 0 ? ` (${data.warnings.join('; ')})` : '';
      setVoiceSummary({
        type: data.warnings.length > 0 ? 'warning' : 'info',
        text: `${baseText}${warningText}`,
      });
    }
  };

  const handleCustomNameChange = async (rowKey: string, categoryId: number, text: string) => {
    updateRow(rowKey, { customNameEn: text });
    if (!text.trim()) {
      updateRow(rowKey, { customNameTePreview: '' });
      return;
    }
    try {
      const res = await api.translatePreview(text.trim(), categoryId);
      updateRow(rowKey, { customNameTePreview: res.name_te });
    } catch {
      // ignore preview error
    }
  };

  const addRow = (categoryId?: number, afterRowKey?: string) => {
    const fallbackCat = categoryId ?? categories[0]?.id ?? 1;
    const cat = catMap.get(fallbackCat);
    const newRow: DraftRow = {
      rowKey: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      categoryId: fallbackCat,
      selectedItemId: null,
      customNameEn: '',
      customNameTePreview: '',
      customQtyType: categoryUsesKgsDefault(cat?.name_en) ? 'KGS' : 'PCS',
      quantity: '',
    };
    setRows((prev) => {
      if (!afterRowKey) return [...prev, newRow];
      const idx = prev.findIndex((r) => r.rowKey === afterRowKey);
      if (idx === -1) return [...prev, newRow];
      const next = [...prev];
      next.splice(idx + 1, 0, newRow);
      return next;
    });
  };

  const removeRow = (rowKey: string) => {
    setRows((prev) => prev.filter((r) => r.rowKey !== rowKey));
  };

  const moveRow = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= rows.length) return;
    setRows((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!customerSearch.trim()) {
      setErrorMsg('Please enter customer name');
      return;
    }

    const itemsPayload: OrderItemInputPayload[] = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r.selectedItemId) continue;
      const cat = catMap.get(r.categoryId);
      const usesQty = categoryUsesQuantity(cat?.name_en);
      const qtyNum = r.quantity.trim() ? Number(r.quantity) : null;
      if (qtyNum !== null && (Number.isNaN(qtyNum) || qtyNum <= 0)) {
        setErrorMsg(`Quantity must be greater than 0 for ${cat?.name_en || 'item'}`);
        return;
      }

      if (r.selectedItemId === 'OTHERS') {
        if (!r.customNameEn.trim()) {
          setErrorMsg('Please enter custom item name');
          return;
        }
        itemsPayload.push({
          category_id: r.categoryId,
          custom_name_en: r.customNameEn.trim(),
          custom_quantity_type: usesQty ? r.customQtyType || 'PCS' : undefined,
          quantity: usesQty ? qtyNum : null,
          sort_order: i + 1,
        });
      } else {
        itemsPayload.push({
          item_id: r.selectedItemId,
          quantity: usesQty ? qtyNum : null,
          sort_order: i + 1,
        });
      }
    }

    if (itemsPayload.length === 0) {
      setErrorMsg('Please select at least one order item');
      return;
    }

    setSubmitting(true);
    try {
      const timeStr = deliveryTime.length === 5 ? `${deliveryTime}:00` : deliveryTime;
      if (isEditMode && editOrderId) {
        await api.adminUpdateOrder(editOrderId, {
          customer_id: selectedCustomer?.id,
          customer_details: selectedCustomer
            ? {
                customer_name: customerSearch.trim(),
                address: address.trim() || null,
                phone_number: phone.trim() || null,
              }
            : undefined,
          new_customer: !selectedCustomer
            ? {
                customer_name: customerSearch.trim(),
                address: address.trim() || undefined,
                phone_number: phone.trim() || undefined,
              }
            : undefined,
          delivery_date: deliveryDate,
          delivery_time: timeStr,
          members: members ? Number(members) : null,
          rate_per_plate: ratePerPlate ? Number(ratePerPlate) : null,
          auto_charges: autoCharges ? Number(autoCharges) : null,
          advance: advance ? Number(advance) : null,
          assigned_driver_id: assignedDriverId || null,
          items: itemsPayload,
        });
        router.push(`/orders/${editOrderId}`);
      } else {
        const created = await api.createOrder({
          customer_id: selectedCustomer?.id,
          new_customer: !selectedCustomer
            ? {
                customer_name: customerSearch.trim(),
                address: address.trim() || undefined,
                phone_number: phone.trim() || undefined,
              }
            : undefined,
          delivery_date: deliveryDate,
          delivery_time: timeStr,
          members: members ? Number(members) : undefined,
          rate_per_plate: ratePerPlate ? Number(ratePerPlate) : undefined,
          auto_charges: autoCharges ? Number(autoCharges) : undefined,
          advance: advance ? Number(advance) : undefined,
          assigned_driver_id: assignedDriverId || undefined,
          items: itemsPayload,
        });
        router.push(`/orders/${created.id}`);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save order');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        <PageHeaderSkeleton />
        <div className="snc-card p-5 space-y-4">
          <Skeleton className="h-10 w-full" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
        <ListRowsSkeleton rows={4} />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-4xl mx-auto">
      <div className="snc-card px-5 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-full bg-[#FAF7F2] border border-[#E8DFD5] flex items-center justify-center cursor-pointer"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={18} />
          </button>
          <h1 className="text-lg font-bold text-[#1F140E]">
            {isEditMode ? t('createOrder.editTitle') : t('createOrder.title')}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ImageFillButton
            disabled={submitting}
            currentValues={{
              customer_name: customerSearch || null,
              members: members ? Number(members) : null,
              delivery_date: deliveryDate,
              delivery_time: deliveryTime,
              items: rows
                .filter((r) => r.selectedItemId !== null)
                .map((r) => ({
                  category_id: r.categoryId,
                  item_id: r.selectedItemId === 'OTHERS' ? null : r.selectedItemId,
                  custom_name_en: r.selectedItemId === 'OTHERS' ? r.customNameEn : null,
                  quantity: r.quantity ? Number(r.quantity) : null,
                })),
            }}
            onExtractionStart={handleVoiceExtractionStart}
            onExtracted={handleVoiceExtracted}
            onError={(msg) => setVoiceSummary({ type: 'warning', text: msg })}
          />
          <VoiceFillButton
            disabled={submitting}
            currentValues={{
              customer_name: customerSearch || null,
              members: members ? Number(members) : null,
              delivery_date: deliveryDate,
              delivery_time: deliveryTime,
              items: rows
                .filter((r) => r.selectedItemId !== null)
                .map((r) => ({
                  category_id: r.categoryId,
                  item_id: r.selectedItemId === 'OTHERS' ? null : r.selectedItemId,
                  custom_name_en: r.selectedItemId === 'OTHERS' ? r.customNameEn : null,
                  quantity: r.quantity ? Number(r.quantity) : null,
                })),
            }}
            onExtractionStart={handleVoiceExtractionStart}
            onExtracted={handleVoiceExtracted}
            onError={(msg) => setVoiceSummary({ type: 'warning', text: msg })}
          />
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-full bg-[#7C2D12] hover:bg-[#5C1909] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? isEditMode
                ? t('createOrder.savingChanges')
                : t('createOrder.saving')
              : isEditMode
              ? t('createOrder.saveChanges')
              : t('createOrder.submit')}
          </button>
        </div>
      </div>

      {voiceSummary ? (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3 border ${
            voiceSummary.type === 'warning'
              ? 'snc-voice-banner-warn'
              : 'snc-voice-banner-info'
          }`}
        >
          <span>{voiceSummary.text}</span>
          <button
            type="button"
            onClick={() => setVoiceSummary(null)}
            className="underline cursor-pointer shrink-0"
          >
            {t('analytics.close')}
          </button>
        </div>
      ) : null}

      {errorMsg ? (
        <div className="rounded-xl bg-[#FEE2E2] border border-[#FECACA] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
          {errorMsg}
        </div>
      ) : null}

      {/* Customer & Delivery Details */}
      <div className="snc-card p-5 space-y-4">
        <div className="relative">
          <label className="block text-xs font-semibold text-[#6E5C52] mb-1">
            {t('createOrder.customerName')}
          </label>
          <input
            type="text"
            value={customerSearch}
            onFocus={() => setShowDropdown(true)}
            onChange={(e) => {
              setCustomerSearch(e.target.value);
              setSelectedCustomer(null);
              setShowDropdown(true);
            }}
            placeholder={t('createOrder.customerHint')}
            className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-4 py-2.5 text-sm"
          />
          {!selectedCustomer && customerSearch.trim() ? (
            <span className="inline-block mt-1.5 text-[11px] font-semibold text-[#7C2D12]">
              {t('createOrder.newCustomerBadge')}
            </span>
          ) : null}
          {showDropdown && customerResults.length > 0 ? (
            <div className="absolute z-20 left-0 right-0 mt-1 rounded-xl bg-white border border-[#E8DFD5] shadow-lg max-h-48 overflow-y-auto divide-y divide-[#E8DFD5]">
              {customerResults.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCustomer(c);
                    setCustomerSearch(c.customer_name);
                    setAddress(c.address || '');
                    setPhone(c.phone_number || '');
                    setShowDropdown(false);
                  }}
                  className="w-full text-left px-4 py-2.5 text-sm hover:bg-[#FAF7F2] cursor-pointer"
                >
                  <span className="font-semibold text-[#1F140E]">{c.customer_name}</span>
                  {c.phone_number ? (
                    <span className="ml-2 text-xs text-[#6E5C52]">{c.phone_number}</span>
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#6E5C52] mb-1">
              {t('createOrder.phone')}
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-4 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#6E5C52] mb-1">
              {t('createOrder.address')}
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-4 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#6E5C52] mb-1">
              {t('createOrder.deliveryDate')}
            </label>
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-4 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#6E5C52] mb-1">
              {t('createOrder.deliveryTime')}
            </label>
            <input
              type="time"
              value={deliveryTime}
              onChange={(e) => setDeliveryTime(e.target.value)}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-4 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#6E5C52] mb-1">
              {t('createOrder.members')}
            </label>
            <input
              type="number"
              value={members}
              onChange={(e) => setMembers(e.target.value)}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#6E5C52] mb-1">
              {t('createOrder.ratePerPlate')}
            </label>
            <input
              type="number"
              value={ratePerPlate}
              onChange={(e) => setRatePerPlate(e.target.value)}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#6E5C52] mb-1">
              {t('createOrder.autoCharges')}
            </label>
            <input
              type="number"
              value={autoCharges}
              onChange={(e) => setAutoCharges(e.target.value)}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#6E5C52] mb-1">
              {t('createOrder.advance')}
            </label>
            <input
              type="number"
              value={advance}
              onChange={(e) => setAdvance(e.target.value)}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
        </div>

        {(isAdmin || drivers.length > 0) ? (
          <div>
            <label className="block text-xs font-semibold text-[#6E5C52] mb-1">
              {t('createOrder.assignedDriver')}
            </label>
            <CustomSelect
              value={assignedDriverId}
              onChange={setAssignedDriverId}
              placeholder={t('createOrder.selectDriver')}
              options={[
                { value: '', label: t('createOrder.selectDriver') },
                ...drivers.map((d) => ({
                  value: d.id,
                  label: d.full_name,
                  sublabel: d.phone || undefined,
                })),
              ]}
            />
          </div>
        ) : null}
      </div>

      {/* Order Items Builder */}
      <div className="snc-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1F140E]">{t('createOrder.itemsSection')}</h2>
          <button
            type="button"
            onClick={() => addRow()}
            className="flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#F5EFE8] text-[#7C2D12] text-xs font-semibold hover:bg-[#F3D8CC]/60 cursor-pointer"
          >
            <HugeiconsIcon icon={Add01Icon} size={14} />
            {t('createOrder.addItemInCategory')}
          </button>
        </div>

        <div className="space-y-3">
          {rows.map((row, idx) => {
            const cat = catMap.get(row.categoryId);
            const catItems = allItems.filter((i) => i.category_id === row.categoryId);
            const usesQty = categoryUsesQuantity(cat?.name_en);

            return (
              <div
                key={row.rowKey}
                className={`p-3.5 rounded-2xl border space-y-2.5 transition-colors ${
                  autoFilledRowKeys.has(row.rowKey)
                    ? 'snc-voice-filled-row'
                    : 'bg-[#FAF7F2] border-[#E8DFD5]'
                }`}
              >
                {autoFilledRowKeys.has(row.rowKey) ? (
                  <div className="flex items-center justify-end">
                    <span className="snc-badge-pending text-[10px] font-semibold px-2 py-0.5 rounded-full">
                      {t('voiceFill.filledBadge')}
                    </span>
                  </div>
                ) : null}
                <div className="flex flex-wrap items-center gap-2">
                  <CustomSelect
                    value={String(row.categoryId)}
                    onChange={(val) => {
                      const nextCatId = Number(val);
                      const nextCat = catMap.get(nextCatId);
                      updateRow(row.rowKey, {
                        categoryId: nextCatId,
                        selectedItemId: null,
                        customQtyType: categoryUsesKgsDefault(nextCat?.name_en) ? 'KGS' : 'PCS',
                      });
                    }}
                    className="w-full sm:w-auto sm:min-w-[150px]"
                    options={categories.map((c) => ({
                      value: String(c.id),
                      label: language === 'te' ? c.name_te || c.name_en : c.name_en,
                    }))}
                  />

                  <CustomSelect
                    value={row.selectedItemId === null ? '' : String(row.selectedItemId)}
                    onChange={(val) => {
                      updateRow(row.rowKey, {
                        selectedItemId:
                          val === 'OTHERS' ? 'OTHERS' : val ? Number(val) : null,
                      });
                    }}
                    searchable
                    searchPlaceholder={t('createOrder.selectItem')}
                    placeholder={t('createOrder.selectItem')}
                    className="w-full sm:flex-1 sm:min-w-[200px]"
                    options={[
                      ...catItems.map((it) => ({
                        value: String(it.id),
                        label: language === 'te' ? it.name_te || it.name_en : it.name_en,
                        sublabel: language === 'te' ? it.name_en : it.name_te,
                      })),
                      { value: 'OTHERS', label: t('createOrder.othersOption') },
                    ]}
                  />

                  {usesQty ? (
                    <input
                      type="number"
                      step="any"
                      value={row.quantity}
                      onChange={(e) => updateRow(row.rowKey, { quantity: e.target.value })}
                      placeholder={t('createOrder.qty')}
                      className="w-24 rounded-xl border border-[#E8DFD5] bg-white px-3 py-2 text-xs"
                    />
                  ) : null}

                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={() => addRow(row.categoryId, row.rowKey)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5EFE8] text-[#7C2D12] text-xs font-semibold hover:bg-[#F3D8CC]/60 cursor-pointer whitespace-nowrap"
                    >
                      <HugeiconsIcon icon={Add01Icon} size={13} />
                      {t('createOrder.addItemInCategory')}
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveRow(idx, -1)}
                      className="p-1.5 rounded-lg bg-white border border-[#E8DFD5] text-[#6E5C52] disabled:opacity-30 cursor-pointer"
                    >
                      <HugeiconsIcon icon={ArrowUp01Icon} size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === rows.length - 1}
                      onClick={() => moveRow(idx, 1)}
                      className="p-1.5 rounded-lg bg-white border border-[#E8DFD5] text-[#6E5C52] disabled:opacity-30 cursor-pointer"
                    >
                      <HugeiconsIcon icon={ArrowDown01Icon} size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRow(row.rowKey)}
                      className="p-1.5 rounded-lg bg-[#FEE2E2] text-[#B91C1C] cursor-pointer"
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={13} />
                    </button>
                  </div>
                </div>

                {row.selectedItemId === 'OTHERS' ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={row.customNameEn}
                      onChange={(e) =>
                        handleCustomNameChange(row.rowKey, row.categoryId, e.target.value)
                      }
                      placeholder={t('createOrder.otherEnglishPlaceholder')}
                      className="flex-1 min-w-[200px] rounded-xl border border-[#E8DFD5] bg-white px-3 py-2 text-xs"
                    />
                    {usesQty ? (
                      <CustomSelect
                        value={row.customQtyType || 'PCS'}
                        onChange={(val) => updateRow(row.rowKey, { customQtyType: val })}
                        className="w-28"
                        options={[
                          { value: 'KGS', label: 'KGS' },
                          { value: 'PCS', label: 'PCS' },
                          { value: 'CUP', label: 'CUP' },
                          { value: 'TRAYS', label: 'TRAYS' },
                        ]}
                      />
                    ) : null}
                    {row.customNameTePreview ? (
                      <span className="text-xs font-medium text-[#7C2D12]">
                        {t('createOrder.teluguPreview', { text: row.customNameTePreview })}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </form>
  );
}

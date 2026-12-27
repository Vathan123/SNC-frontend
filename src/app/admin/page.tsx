'use client';

import {
  Add01Icon,
  Delete02Icon,
  Edit02Icon,
  Shield01Icon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CustomSelect } from '@/components/CustomSelect';
import { ListRowsSkeleton } from '@/components/Skeleton';
import { useApp } from '@/context/AppContext';
import { api } from '@/services/api';
import type {
  AppLanguage,
  Category,
  Customer,
  MasterItem,
  OrderSummary,
  UserProfile,
  UserRole,
} from '@/types/api';

type AdminTab = 'categories' | 'items' | 'customers' | 'users' | 'orders';

export default function AdminPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { userProfile, language } = useApp();

  const [tab, setTab] = useState<AdminTab>('categories');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MasterItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);

  // Category modal
  const [catModal, setCatModal] = useState<{ open: boolean; editing: Category | null }>({
    open: false,
    editing: null,
  });
  const [catEn, setCatEn] = useState('');
  const [catTe, setCatTe] = useState('');
  const [catSort, setCatSort] = useState('0');
  const [catShowDefault, setCatShowDefault] = useState(true);
  const [catActive, setCatActive] = useState(true);

  // Item modal
  const [itemModal, setItemModal] = useState<{ open: boolean; editing: MasterItem | null }>({
    open: false,
    editing: null,
  });
  const [itemCatId, setItemCatId] = useState<number>(0);
  const [itemEn, setItemEn] = useState('');
  const [itemTe, setItemTe] = useState('');
  const [itemQtyType, setItemQtyType] = useState('');
  const [itemSort, setItemSort] = useState('0');
  const [itemActive, setItemActive] = useState(true);

  // Customer modal
  const [custModal, setCustModal] = useState<{ open: boolean; editing: Customer | null }>({
    open: false,
    editing: null,
  });
  const [custName, setCustName] = useState('');
  const [custNameTe, setCustNameTe] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custLocLink, setCustLocLink] = useState('');

  // User modal
  const [userModal, setUserModal] = useState<{ open: boolean; editing: UserProfile | null }>({
    open: false,
    editing: null,
  });
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userRole, setUserRole] = useState<UserRole>('staff');
  const [userLang, setUserLang] = useState<AppLanguage>('te');
  const [userActive, setUserActive] = useState(true);

  useEffect(() => {
    if (userProfile && userProfile.role !== 'admin') {
      router.replace('/');
    }
  }, [userProfile, router]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, its, custs, usrs, ords] = await Promise.all([
        api.getCategories(false),
        api.getItems(undefined, false),
        api.searchCustomers(undefined, { limit: 100 }),
        api.adminListUsers(),
        api.listOrders({ limit: 50 }),
      ]);
      setCategories(cats);
      setItems(its);
      setCustomers(custs);
      setUsers(usrs);
      setOrders(ords);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userProfile?.role === 'admin') {
      loadAll();
    }
  }, [userProfile, loadAll]);

  if (userProfile?.role !== 'admin') return null;

  const openCatModal = (cat?: Category) => {
    setCatModal({ open: true, editing: cat ?? null });
    setCatEn(cat?.name_en ?? '');
    setCatTe(cat?.name_te ?? '');
    setCatSort(String(cat?.sort_order ?? 0));
    setCatShowDefault(cat?.show_by_default ?? true);
    setCatActive(cat?.is_active ?? true);
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (catModal.editing) {
        await api.adminUpdateCategory(catModal.editing.id, {
          name_en: catEn,
          name_te: catTe,
          sort_order: Number(catSort) || 0,
          show_by_default: catShowDefault,
          is_active: catActive,
        });
      } else {
        await api.adminCreateCategory({
          name_en: catEn,
          name_te: catTe,
          sort_order: Number(catSort) || 0,
          show_by_default: catShowDefault,
          is_active: catActive,
        });
      }
      setCatModal({ open: false, editing: null });
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const openItemModal = (it?: MasterItem) => {
    setItemModal({ open: true, editing: it ?? null });
    setItemCatId(it?.category_id ?? categories[0]?.id ?? 0);
    setItemEn(it?.name_en ?? '');
    setItemTe(it?.name_te ?? '');
    setItemQtyType(it?.quantity_type ?? '');
    setItemSort(String(it?.sort_order ?? 0));
    setItemActive(it?.is_active ?? true);
  };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (itemModal.editing) {
        await api.adminUpdateItem(itemModal.editing.id, {
          category_id: itemCatId,
          name_en: itemEn,
          name_te: itemTe || undefined,
          quantity_type: itemQtyType || null,
          sort_order: Number(itemSort) || 0,
          is_active: itemActive,
        });
      } else {
        await api.adminCreateItem({
          category_id: itemCatId,
          name_en: itemEn,
          name_te: itemTe || undefined,
          quantity_type: itemQtyType || null,
          sort_order: Number(itemSort) || 0,
          is_active: itemActive,
        });
      }
      setItemModal({ open: false, editing: null });
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const openCustModal = (c?: Customer) => {
    setCustModal({ open: true, editing: c ?? null });
    setCustName(c?.customer_name ?? '');
    setCustNameTe(c?.customer_name_te ?? '');
    setCustPhone(c?.phone_number ?? '');
    setCustAddress(c?.address ?? '');
    setCustLocLink(c?.location_link ?? '');
  };

  const saveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (custModal.editing) {
        await api.adminUpdateCustomer(custModal.editing.id, {
          customer_name: custName,
          customer_name_te: custNameTe || null,
          phone_number: custPhone || null,
          address: custAddress || null,
          location_link: custLocLink || null,
        });
      } else {
        await api.adminCreateCustomer({
          customer_name: custName,
          customer_name_te: custNameTe || undefined,
          phone_number: custPhone || undefined,
          address: custAddress || undefined,
          location_link: custLocLink || undefined,
        });
      }
      setCustModal({ open: false, editing: null });
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const openUserModal = (u?: UserProfile) => {
    setUserModal({ open: true, editing: u ?? null });
    setUserName(u?.full_name ?? '');
    setUserEmail(u?.email ?? '');
    setUserPassword('');
    setUserPhone(u?.phone ?? '');
    setUserRole(u?.role ?? 'staff');
    setUserLang(u?.preferred_language ?? 'te');
    setUserActive(u?.is_active ?? true);
  };

  const saveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (userModal.editing) {
        await api.adminUpdateUser(userModal.editing.id, {
          full_name: userName,
          phone: userPhone || undefined,
          role: userRole,
          preferred_language: userLang,
          is_active: userActive,
        });
      } else {
        await api.adminCreateUser({
          full_name: userName,
          email: userEmail,
          password: userPassword,
          phone: userPhone || undefined,
          role: userRole,
          preferred_language: userLang,
        });
      }
      setUserModal({ open: false, editing: null });
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const deleteOrder = async (id: number) => {
    if (!window.confirm('Delete this order?')) return;
    await api.adminDeleteOrder(id);
    await loadAll();
  };

  const tabs: { key: AdminTab; label: string }[] = [
    { key: 'categories', label: t('admin.categories') },
    { key: 'items', label: t('admin.items') },
    { key: 'customers', label: t('admin.customers') },
    { key: 'users', label: t('admin.users') },
    { key: 'orders', label: t('admin.orders') },
  ];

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
          <h1 className="text-xl font-bold text-[#1F140E]">{t('admin.title')}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tb) => (
            <button
              key={tb.key}
              type="button"
              onClick={() => setTab(tb.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                tab === tb.key
                  ? 'bg-[#7C2D12] text-white'
                  : 'bg-[#FAF7F2] text-[#6E5C52] border border-[#E8DFD5] hover:bg-[#F5EFE8]'
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>
      </div>

      {/* Action Bar */}
      {tab !== 'orders' ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              if (tab === 'categories') openCatModal();
              else if (tab === 'items') openItemModal();
              else if (tab === 'customers') openCustModal();
              else if (tab === 'users') openUserModal();
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C2D12] text-white text-xs font-semibold hover:bg-[#5C1909] cursor-pointer"
          >
            <HugeiconsIcon icon={Add01Icon} size={15} />
            {tab === 'categories'
              ? t('admin.addCategory')
              : tab === 'items'
              ? t('admin.addItem')
              : tab === 'customers'
              ? t('admin.addCustomer')
              : t('admin.addUser')}
          </button>
        </div>
      ) : null}

      {/* Content Card */}
      {loading ? (
        <ListRowsSkeleton rows={6} />
      ) : (
        <div className="snc-card divide-y divide-[#E8DFD5] overflow-hidden">
          {tab === 'categories' ? (
          categories.map((cat) => (
            <div key={cat.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#1F140E]">
                  {language === 'te' ? cat.name_te || cat.name_en : cat.name_en}
                </p>
                <p className="text-xs text-[#6E5C52]">
                  {cat.name_en} • {cat.name_te} • Sort #{cat.sort_order}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCatModal(cat)}
                className="px-3 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E8DFD5] text-xs font-semibold hover:bg-[#F5EFE8] cursor-pointer"
              >
                {t('admin.edit')}
              </button>
            </div>
          ))
        ) : tab === 'items' ? (
          items.map((it) => (
            <div key={it.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#1F140E]">
                  {language === 'te' ? it.name_te || it.name_en : it.name_en}
                </p>
                <p className="text-xs text-[#6E5C52]">
                  {it.name_en} • {it.quantity_type || 'No unit'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openItemModal(it)}
                className="px-3 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E8DFD5] text-xs font-semibold hover:bg-[#F5EFE8] cursor-pointer"
              >
                {t('admin.edit')}
              </button>
            </div>
          ))
        ) : tab === 'customers' ? (
          customers.map((c) => (
            <div key={c.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#1F140E]">{c.customer_name}</p>
                <p className="text-xs text-[#6E5C52]">
                  {c.phone_number || '—'} • {c.address || 'No address'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCustModal(c)}
                className="px-3 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E8DFD5] text-xs font-semibold hover:bg-[#F5EFE8] cursor-pointer"
              >
                {t('admin.edit')}
              </button>
            </div>
          ))
        ) : tab === 'users' ? (
          users.map((u) => (
            <div key={u.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#1F140E]">{u.full_name}</p>
                <p className="text-xs text-[#6E5C52]">
                  {u.email} • {u.role.toUpperCase()} • {u.is_active ? t('admin.active') : t('admin.inactive')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openUserModal(u)}
                className="px-3 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E8DFD5] text-xs font-semibold hover:bg-[#F5EFE8] cursor-pointer"
              >
                {t('admin.edit')}
              </button>
            </div>
          ))
        ) : (
          orders.map((o) => (
            <div key={o.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#1F140E]">
                  #{o.order_id} — {o.customer_name}
                </p>
                <p className="text-xs text-[#6E5C52]">
                  {o.delivery_date} • {o.no_of_items} items • {o.status}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/orders/${o.id}/edit`}
                  className="p-2 rounded-full bg-[#FAF7F2] border border-[#E8DFD5] text-[#1F140E] hover:bg-[#F5EFE8]"
                >
                  <HugeiconsIcon icon={Edit02Icon} size={14} />
                </Link>
                <button
                  type="button"
                  onClick={() => deleteOrder(o.id)}
                  className="p-2 rounded-full bg-[#FEE2E2] text-[#B91C1C] cursor-pointer"
                >
                  <HugeiconsIcon icon={Delete02Icon} size={14} />
                </button>
              </div>
            </div>
          ))
        )}
        </div>
      )}

      {/* Category Modal */}
      {catModal.open ? (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={saveCategory} className="snc-card w-full max-w-md p-6 space-y-3">
            <h3 className="text-base font-bold">
              {catModal.editing ? t('admin.editCategory') : t('admin.addCategory')}
            </h3>
            <input
              required
              value={catEn}
              onChange={(e) => setCatEn(e.target.value)}
              placeholder={t('admin.nameEn')}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <input
              required
              value={catTe}
              onChange={(e) => setCatTe(e.target.value)}
              placeholder={t('admin.nameTe')}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <input
              type="number"
              value={catSort}
              onChange={(e) => setCatSort(e.target.value)}
              placeholder={t('admin.sortOrder')}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={catShowDefault}
                onChange={(e) => setCatShowDefault(e.target.checked)}
              />
              Show by default in Create Order
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={catActive}
                onChange={(e) => setCatActive(e.target.checked)}
              />
              {t('admin.active')}
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCatModal({ open: false, editing: null })}
                className="px-4 py-2 rounded-full bg-[#F5EFE8] text-xs font-semibold cursor-pointer"
              >
                {t('admin.cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-full bg-[#7C2D12] text-white text-xs font-semibold cursor-pointer"
              >
                {t('admin.save')}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Item Modal */}
      {itemModal.open ? (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={saveItem} className="snc-card w-full max-w-md p-6 space-y-3">
            <h3 className="text-base font-bold">
              {itemModal.editing ? t('admin.editItem') : t('admin.addItem')}
            </h3>
            <CustomSelect
              value={String(itemCatId)}
              onChange={(val) => setItemCatId(Number(val))}
              searchable
              options={categories.map((c) => ({
                value: String(c.id),
                label: c.name_en,
                sublabel: c.name_te,
              }))}
            />
            <input
              required
              value={itemEn}
              onChange={(e) => setItemEn(e.target.value)}
              placeholder={t('admin.nameEn')}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <input
              value={itemTe}
              onChange={(e) => setItemTe(e.target.value)}
              placeholder={t('admin.nameTe')}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <CustomSelect
              value={itemQtyType}
              onChange={setItemQtyType}
              options={[
                { value: '', label: 'No unit' },
                { value: 'KGS', label: 'KGS' },
                { value: 'PCS', label: 'PCS' },
                { value: 'CUP', label: 'CUP' },
                { value: 'TRAYS', label: 'TRAYS' },
              ]}
            />
            <input
              type="number"
              value={itemSort}
              onChange={(e) => setItemSort(e.target.value)}
              placeholder={t('admin.sortOrder')}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={itemActive}
                onChange={(e) => setItemActive(e.target.checked)}
              />
              {t('admin.active')}
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setItemModal({ open: false, editing: null })}
                className="px-4 py-2 rounded-full bg-[#F5EFE8] text-xs font-semibold cursor-pointer"
              >
                {t('admin.cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-full bg-[#7C2D12] text-white text-xs font-semibold cursor-pointer"
              >
                {t('admin.save')}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Customer Modal */}
      {custModal.open ? (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={saveCustomer} className="snc-card w-full max-w-md p-6 space-y-3">
            <h3 className="text-base font-bold">
              {custModal.editing ? t('admin.editCustomer') : t('admin.addCustomer')}
            </h3>
            <input
              required
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder={t('createOrder.customerName')}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <input
              value={custNameTe}
              onChange={(e) => setCustNameTe(e.target.value)}
              placeholder={t('admin.nameTe')}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <input
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
              placeholder={t('createOrder.phone')}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <input
              value={custAddress}
              onChange={(e) => setCustAddress(e.target.value)}
              placeholder={t('createOrder.address')}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <input
              value={custLocLink}
              onChange={(e) => setCustLocLink(e.target.value)}
              placeholder={t('admin.locationLink')}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCustModal({ open: false, editing: null })}
                className="px-4 py-2 rounded-full bg-[#F5EFE8] text-xs font-semibold cursor-pointer"
              >
                {t('admin.cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-full bg-[#7C2D12] text-white text-xs font-semibold cursor-pointer"
              >
                {t('admin.save')}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* User Modal */}
      {userModal.open ? (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={saveUser} className="snc-card w-full max-w-md p-6 space-y-3">
            <h3 className="text-base font-bold">
              {userModal.editing ? t('admin.editUser') : t('admin.addUser')}
            </h3>
            <input
              required
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Full Name"
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            {!userModal.editing ? (
              <>
                <input
                  required
                  type="email"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  placeholder={t('auth.email')}
                  className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
                />
                <input
                  required
                  type="password"
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder={t('auth.password')}
                  className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
                />
              </>
            ) : null}
            <input
              value={userPhone}
              onChange={(e) => setUserPhone(e.target.value)}
              placeholder={t('createOrder.phone')}
              className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <CustomSelect
              value={userRole}
              onChange={(val) => setUserRole(val as UserRole)}
              options={[
                { value: 'admin', label: 'Admin' },
                { value: 'staff', label: 'Staff' },
                { value: 'driver', label: 'Driver' },
              ]}
            />
            <CustomSelect
              value={userLang}
              onChange={(val) => setUserLang(val as AppLanguage)}
              options={[
                { value: 'te', label: 'తెలుగు' },
                { value: 'en', label: 'English' },
              ]}
            />
            {userModal.editing ? (
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={userActive}
                  onChange={(e) => setUserActive(e.target.checked)}
                />
                {t('admin.active')}
              </label>
            ) : null}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUserModal({ open: false, editing: null })}
                className="px-4 py-2 rounded-full bg-[#F5EFE8] text-xs font-semibold cursor-pointer"
              >
                {t('admin.cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-full bg-[#7C2D12] text-white text-xs font-semibold cursor-pointer"
              >
                {t('admin.save')}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

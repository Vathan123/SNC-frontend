import { supabase } from './supabase';
import type {
  AnalyticsSummary,
  AppLanguage,
  BillingStatus,
  Category,
  CombinedListResponse,
  Customer,
  MasterItem,
  OrderAdminUpdatePayload,
  OrderCreatePayload,
  OrderDetail,
  OrderSummary,
  UserProfile,
  VoiceFillExtractResponse,
} from '@/types/api';

const DEFAULT_API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://snc-lime.vercel.app';
export const API_URL_STORAGE_KEY = 'sri_nilaya_api_url';

let inMemoryAccessToken: string | null = null;

export function setApiAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function normalizeApiUrl(raw: string): string {
  let url = raw.trim().replace(/\/+$/, '');
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) {
    const isLocal = /^(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(url);
    url = `${isLocal ? 'http' : 'https'}://${url}`;
  }
  url = url.replace(/^http:\/\/([^/]+\.vercel\.app)/i, 'https://$1');
  return url.replace(/\/+$/, '');
}

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(API_URL_STORAGE_KEY);
    if (saved && saved.trim()) {
      return normalizeApiUrl(saved);
    }
  }
  return normalizeApiUrl(DEFAULT_API_URL);
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  accessToken?: string
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const token =
    accessToken ??
    inMemoryAccessToken ??
    (await supabase.auth.getSession().then(({ data }) => data.session?.access_token));

  if (!token) {
    throw new Error('Not authenticated');
  }

  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      ...init,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
        Authorization: `Bearer ${token}`,
        ...(init.headers ?? {}),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'fetch failed';
    throw new Error(`Cannot reach backend at ${baseUrl} (${message})`);
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export const api = {
  getMe: (accessToken?: string) =>
    request<UserProfile>('/api/v1/users/me', {}, accessToken),
  updateLanguage: (preferred_language: AppLanguage) =>
    request<UserProfile>('/api/v1/users/me/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ preferred_language }),
    }),
  getDrivers: () => request<UserProfile[]>('/api/v1/users/drivers'),

  getAnalytics: (range: 'today' | '7d' | '30d', date?: string) => {
    const params = new URLSearchParams({ range });
    if (date) params.append('date', date);
    return request<AnalyticsSummary>(`/api/v1/analytics/summary?${params.toString()}`);
  },

  getCombinedList: (range: 'today' | '7d' | '30d', date?: string) => {
    const params = new URLSearchParams({ range });
    if (date) params.append('date', date);
    return request<CombinedListResponse>(`/api/v1/analytics/combined-list?${params.toString()}`);
  },

  listOrders: (params?: {
    date?: string;
    search?: string;
    status?: string;
    billing_status?: BillingStatus;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.date) qs.append('date', params.date);
    if (params?.search) qs.append('search', params.search);
    if (params?.status) qs.append('status', params.status);
    if (params?.billing_status) qs.append('billing_status', params.billing_status);
    if (params?.limit !== undefined) qs.append('limit', String(params.limit));
    if (params?.offset !== undefined) qs.append('offset', String(params.offset));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<OrderSummary[]>(`/api/v1/orders${suffix}`);
  },

  getOrderDetail: (id: number) => request<OrderDetail>(`/api/v1/orders/${id}`),

  createOrder: (payload: OrderCreatePayload) =>
    request<OrderDetail>('/api/v1/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  driverUpdateOrder: (
    id: number,
    payload: {
      no_of_spoons?: number;
      no_of_carriages?: number;
      no_of_tiffins?: number;
      other_utensils?: string;
      status?: string;
    }
  ) =>
    request<OrderDetail>(`/api/v1/orders/${id}/driver-update`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateOrderStatus: (id: number, status: string) =>
    request<OrderDetail>(`/api/v1/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  updateOrderBillingStatus: (id: number, billing_status: BillingStatus) =>
    request<OrderDetail>(`/api/v1/orders/${id}/billing-status`, {
      method: 'PATCH',
      body: JSON.stringify({ billing_status }),
    }),

  reorderOrderItems: (id: number, ordered_item_ids: number[]) =>
    request<OrderDetail>(`/api/v1/orders/${id}/items/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ ordered_item_ids }),
    }),

  assignOrderDriver: (id: number, assigned_driver_id: string | null) =>
    request<OrderDetail>(`/api/v1/orders/${id}/assign-driver`, {
      method: 'PATCH',
      body: JSON.stringify({ assigned_driver_id }),
    }),

  validateOrderItem: (id: number, order_item_id: number, is_validated: boolean) =>
    request<OrderDetail>(`/api/v1/orders/${id}/validate`, {
      method: 'PATCH',
      body: JSON.stringify({ order_item_id, is_validated }),
    }),

  getCategories: (activeOnly = true) =>
    request<Category[]>(`/api/v1/categories?active_only=${activeOnly}`),
  getItems: (categoryId?: number, activeOnly = true) => {
    const params = new URLSearchParams({ active_only: String(activeOnly) });
    if (categoryId !== undefined) params.append('category_id', String(categoryId));
    return request<MasterItem[]>(`/api/v1/items?${params.toString()}`);
  },
  translatePreview: (name_en: string, category_id?: number) =>
    request<{ name_en: string; name_te: string }>('/api/v1/items/translate-preview', {
      method: 'POST',
      body: JSON.stringify({ name_en, category_id }),
    }),
  searchCustomers: (search?: string, options?: { limit?: number; offset?: number }) => {
    const qs = new URLSearchParams();
    if (search) qs.append('search', search);
    if (options?.limit !== undefined) qs.append('limit', String(options.limit));
    if (options?.offset !== undefined) qs.append('offset', String(options.offset));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Customer[]>(`/api/v1/customers${suffix}`);
  },

  // Admin endpoints
  adminCreateCategory: (payload: {
    name_en: string;
    name_te: string;
    sort_order: number;
    show_by_default: boolean;
    is_active?: boolean;
  }) =>
    request<Category>('/api/v1/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminUpdateCategory: (
    id: number,
    payload: {
      name_en?: string;
      name_te?: string;
      sort_order?: number;
      show_by_default?: boolean;
      is_active?: boolean;
    }
  ) =>
    request<Category>(`/api/v1/admin/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  adminCreateItem: (payload: {
    category_id: number;
    name_en: string;
    name_te?: string;
    quantity_type?: string | null;
    sort_order?: number;
    is_default_selected?: boolean;
    is_active?: boolean;
  }) =>
    request<MasterItem>('/api/v1/admin/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminUpdateItem: (
    id: number,
    payload: {
      category_id?: number;
      name_en?: string;
      name_te?: string;
      quantity_type?: string | null;
      sort_order?: number;
      is_default_selected?: boolean;
      is_active?: boolean;
    }
  ) =>
    request<MasterItem>(`/api/v1/admin/items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  adminCreateCustomer: (payload: {
    cust_code?: string;
    customer_name: string;
    customer_name_te?: string;
    address?: string;
    phone_number?: string;
    location_link?: string;
    latitude?: number | null;
    longitude?: number | null;
  }) =>
    request<Customer>('/api/v1/admin/customers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminUpdateCustomer: (
    id: number,
    payload: {
      customer_name?: string;
      customer_name_te?: string | null;
      address?: string | null;
      phone_number?: string | null;
      location_link?: string | null;
      latitude?: number | null;
      longitude?: number | null;
    }
  ) =>
    request<Customer>(`/api/v1/admin/customers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  adminListUsers: () => request<UserProfile[]>('/api/v1/admin/users'),
  adminCreateUser: (payload: {
    full_name: string;
    email: string;
    password: string;
    phone?: string;
    role: 'admin' | 'staff' | 'driver';
    preferred_language: AppLanguage;
  }) =>
    request<UserProfile>('/api/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminUpdateUser: (
    id: string,
    payload: {
      full_name?: string;
      phone?: string;
      role?: 'admin' | 'staff' | 'driver';
      preferred_language?: AppLanguage;
      is_active?: boolean;
    }
  ) =>
    request<UserProfile>(`/api/v1/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  adminUpdateOrder: (id: number, payload: OrderAdminUpdatePayload) =>
    request<OrderDetail>(`/api/v1/admin/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  adminDeleteOrder: (id: number) =>
    request<void>(`/api/v1/admin/orders/${id}`, { method: 'DELETE' }),

  voiceFillExtract: async (
    formData: FormData,
    signal?: AbortSignal
  ): Promise<VoiceFillExtractResponse> => {
    const baseUrl = getApiBaseUrl();
    const token =
      inMemoryAccessToken ??
      (await supabase.auth.getSession().then(({ data }) => data.session?.access_token));

    if (!token) {
      throw new Error('Not authenticated');
    }

    let res: Response;
    try {
      res = await fetch(`${baseUrl}/api/v1/voice-fill/extract`, {
        method: 'POST',
        body: formData,
        signal,
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      const message = err instanceof Error ? err.message : 'fetch failed';
      throw new Error(`Cannot reach backend at ${baseUrl} (${message})`);
    }

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `HTTP ${res.status}`);
    }
    return (await res.json()) as VoiceFillExtractResponse;
  },
};

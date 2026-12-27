export type UserRole = 'admin' | 'staff' | 'driver';
export type AppLanguage = 'te' | 'en';
export type PrintMode = 'format' | 'plain';
export type BillingStatus = 'pending' | 'paid';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  preferred_language: AppLanguage;
  is_active: boolean;
}

export interface Category {
  id: number;
  name_en: string;
  name_te: string;
  sort_order: number;
  show_by_default: boolean;
  is_active: boolean;
}

export interface MasterItem {
  id: number;
  category_id: number;
  name_en: string;
  name_te: string;
  sort_order: number;
  quantity_type: string | null;
  is_default_selected: boolean;
  source: string;
  is_active: boolean;
}

export interface Customer {
  id: number;
  cust_code: string;
  customer_name: string;
  customer_name_te: string | null;
  address: string | null;
  phone_number: string | null;
  location_link: string | null;
  latitude: string | null;
  longitude: string | null;
}

export interface OrderSummary {
  id: number;
  order_id: string;
  customer_id: number;
  customer_name: string;
  customer_name_te: string | null;
  phone_number: string | null;
  delivery_date: string;
  delivery_time: string;
  no_of_items: number;
  members?: number | null;
  rate_per_plate?: string | null;
  auto_charges?: string | null;
  advance?: string | null;
  amount?: string | null;
  pending_amount?: string | null;
  status: string;
  billing_status?: BillingStatus;
  assigned_driver: string | null;
  location_link?: string | null;
  latitude?: string | null;
  longitude?: string | null;
}

export interface OrderItemDetail {
  id: number;
  item_id: number;
  name_en: string;
  name_te: string;
  category_id: number;
  category_name_en: string;
  category_name_te: string;
  quantity_type: string | null;
  quantity: string | null;
  sort_order: number;
  is_validated: boolean;
}

const REQUIRED_QTY_CATEGORIES = new Set(['sweet', 'hot', 'roti']);
const OPTIONAL_KGS_CATEGORIES = new Set(['side dish', 'main course']);
const QTY_CATEGORIES = new Set([
  ...REQUIRED_QTY_CATEGORIES,
  ...OPTIONAL_KGS_CATEGORIES,
]);

export function categoryUsesQuantity(categoryNameEn: string | null | undefined): boolean {
  if (!categoryNameEn) return false;
  return QTY_CATEGORIES.has(categoryNameEn.trim().toLowerCase());
}

export function categoryRequiresQuantity(categoryNameEn: string | null | undefined): boolean {
  if (!categoryNameEn) return false;
  return REQUIRED_QTY_CATEGORIES.has(categoryNameEn.trim().toLowerCase());
}

export function categoryUsesKgsDefault(categoryNameEn: string | null | undefined): boolean {
  if (!categoryNameEn) return false;
  return OPTIONAL_KGS_CATEGORIES.has(categoryNameEn.trim().toLowerCase());
}

export function categoryShowsQtyOnOrderPrint(
  categoryNameEn: string | null | undefined
): boolean {
  return categoryUsesQuantity(categoryNameEn);
}

export interface OrderDetail {
  id: number;
  order_id: string;
  customer: Customer;
  no_of_items: number;
  delivery_date: string;
  delivery_time: string;
  rate_per_plate: string | null;
  auto_charges: string | null;
  advance: string | null;
  members: number | null;
  amount?: string | null;
  assigned_driver_id: string | null;
  assigned_driver: string | null;
  no_of_spoons: number;
  no_of_carriages: number;
  no_of_tiffins: number;
  other_utensils: string | null;
  status: string;
  billing_status?: BillingStatus;
  items: OrderItemDetail[];
}

export interface AnalyticsSummary {
  selected_date: string;
  range: string;
  orders_today: number;
  total_orders: number;
  peak_slot: string | null;
  delivery_slots: { slot_label: string; count: number }[];
  trend_percent: number;
  volume_trend: { day_label: string; date: string; count: number }[];
}

export interface CombinedItemRow {
  item_id: number;
  name_en: string;
  name_te: string;
  category_name_en: string;
  category_name_te: string;
  quantity_type: string | null;
  total_members: number;
  total_quantity: string | null;
  order_count: number;
}

export interface CombinedListResponse {
  start_date: string;
  end_date: string;
  range: string;
  total_orders: number;
  total_members: number;
  items: CombinedItemRow[];
}

export interface OrderItemInputPayload {
  item_id?: number;
  category_id?: number;
  custom_name_en?: string;
  custom_quantity_type?: string;
  quantity?: number | null;
  sort_order?: number;
}

export interface OrderAdminUpdatePayload {
  customer_id?: number;
  new_customer?: {
    customer_name: string;
    address?: string;
    phone_number?: string;
    location_link?: string;
  };
  customer_details?: {
    customer_name?: string;
    customer_name_te?: string | null;
    address?: string | null;
    phone_number?: string | null;
    location_link?: string | null;
  };
  delivery_date?: string;
  delivery_time?: string;
  rate_per_plate?: number | null;
  auto_charges?: number | null;
  advance?: number | null;
  members?: number | null;
  assigned_driver_id?: string | null;
  assigned_driver?: string | null;
  no_of_spoons?: number;
  no_of_carriages?: number;
  no_of_tiffins?: number;
  other_utensils?: string | null;
  status?: string;
  items?: OrderItemInputPayload[];
}

export interface OrderCreatePayload {
  customer_id?: number;
  new_customer?: {
    customer_name: string;
    address?: string;
    phone_number?: string;
    location_link?: string;
  };
  delivery_date: string;
  delivery_time: string;
  rate_per_plate?: number;
  auto_charges?: number;
  advance?: number;
  members?: number;
  assigned_driver_id?: string;
  assigned_driver?: string;
  items: OrderItemInputPayload[];
}

export type VoiceFillStatus = 'matched' | 'not_mentioned' | 'ambiguous' | 'invalid' | 'custom';

export interface VoiceFillItemOut {
  category_id: number;
  category_name_en: string;
  category_name_te: string;
  item_id: number | null;
  label_en: string | null;
  label_te: string | null;
  custom_name_en: string | null;
  quantity: number | null;
  quantity_type: string | null;
  status: VoiceFillStatus;
}

export interface VoiceFillMetadataFieldOut {
  value: string | number | null;
  label: string | null;
  status: VoiceFillStatus;
}

export interface VoiceFillMetadataOut {
  customer_name: VoiceFillMetadataFieldOut;
  phone: VoiceFillMetadataFieldOut;
  address: VoiceFillMetadataFieldOut;
  delivery_date: VoiceFillMetadataFieldOut;
  delivery_time: VoiceFillMetadataFieldOut;
  members: VoiceFillMetadataFieldOut;
  rate_per_plate: VoiceFillMetadataFieldOut;
  auto_charges: VoiceFillMetadataFieldOut;
  advance: VoiceFillMetadataFieldOut;
  assigned_driver_id: VoiceFillMetadataFieldOut;
}

export interface VoiceFillExtractResponse {
  request_id: string;
  status: 'matched' | 'partial' | 'empty';
  items: VoiceFillItemOut[];
  metadata: VoiceFillMetadataOut;
  warnings: string[];
}

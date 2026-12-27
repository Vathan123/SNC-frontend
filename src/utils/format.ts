export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatTime12h(timeStr: string): string {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr ?? 0);
  if (Number.isNaN(h)) return timeStr;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function getStatusBadgeClass(status: string): string {
  const s = (status || '').toLowerCase();
  if (s === 'ready' || s === 'completed' || s === 'delivered') return 'snc-badge-success';
  if (s === 'pending') return 'snc-badge-pending';
  if (s === 'processing') return 'snc-badge-info';
  if (s === 'preparing') return 'snc-badge-warning';
  if (s === 'out_for_delivery') return 'snc-badge-delivery';
  if (s === 'cancelled') return 'snc-badge-danger';
  return 'snc-badge-neutral';
}

export function getStatusBadgeStyle(status: string): {
  bg: string;
  text: string;
  border: string;
} {
  const s = (status || '').toLowerCase();
  if (s === 'ready' || s === 'completed' || s === 'delivered') {
    return { bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' };
  }
  if (s === 'pending') {
    return { bg: '#F3D8CC', text: '#7C2D12', border: '#E8DFD5' };
  }
  if (s === 'cancelled') {
    return { bg: '#FEE2E2', text: '#B91C1C', border: '#FECACA' };
  }
  if (s === 'out_for_delivery' || s === 'processing') {
    return { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' };
  }
  return { bg: '#F5EFE8', text: '#6E5C52', border: '#E8DFD5' };
}

export function hasMapCoordinatesOrLink(data: {
  location_link?: string | null;
  latitude?: string | null;
  longitude?: string | null;
}): boolean {
  return Boolean(data.location_link || (data.latitude && data.longitude));
}

export function getMapsUrl(data: {
  location_link?: string | null;
  latitude?: string | null;
  longitude?: string | null;
}): string | null {
  if (data.latitude && data.longitude) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${data.latitude},${data.longitude}`
    )}`;
  }
  if (data.location_link) return data.location_link;
  return null;
}

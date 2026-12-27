'use client';

import { useParams } from 'next/navigation';
import { OrderForm } from '@/components/OrderForm';

export default function EditOrderPage() {
  const params = useParams();
  const id = Number(params?.id);
  return <OrderForm editOrderId={Number.isFinite(id) ? id : undefined} />;
}

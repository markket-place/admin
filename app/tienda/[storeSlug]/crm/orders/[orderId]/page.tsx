import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Stack } from '@mantine/core';
import TiendaListShell from '@/app/components/ui/tienda.list.shell';
import { findStoreForTienda } from '../../../store.find';
import OrderDetailClient from './order.detail.client';

type OrderPageProps = {
  params: Promise<{ storeSlug: string; orderId: string }>;
};

export async function generateMetadata({ params }: OrderPageProps): Promise<Metadata> {
  const { storeSlug } = await params;
  return { title: `Order · CRM · ${storeSlug}` };
}

export default async function TiendaCrmOrderPage({ params }: OrderPageProps) {
  const { storeSlug, orderId } = await params;
  const store = await findStoreForTienda(storeSlug);

  if (!store) {
    notFound();
  }

  const storeRef = String(store.documentId || store.slug || storeSlug);

  return (
    <TiendaListShell
      breadcrumbs={[
        { label: 'Tienda', href: '/tienda' },
        { label: storeSlug, href: `/tienda/${storeSlug}` },
        { label: 'CRM', href: `/tienda/${storeSlug}/crm` },
        { label: 'Order' },
      ]}
      title="Order"
      subtitle={`Order details for ${store.title || storeSlug}`}
      routePath={`/tienda/${storeSlug}/crm/orders/${orderId}`}
      sectionTitle="Order"
      tone="crm"
    >
      <Stack gap="md">
        <OrderDetailClient
          storeRef={storeRef}
          storeSlug={storeSlug}
          orderId={decodeURIComponent(orderId)}
        />
      </Stack>
    </TiendaListShell>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { ActionIcon, Badge, Box, Button, Card, Group, Loader, NumberInput, Paper, Stack, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { strapiClient } from '@/markket/api.strapi';
import { markketplace } from '@/markket/config';
import { clearOrderUuid, createOrderStripeLink, getOrder, getOrderUuid, updateOrder } from '@/markket/api.orders';
import type { Order, OrderDetail } from '@/markket/order';
import type { Product, Store } from '@/markket';

export default function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const [storeSlug, setStoreSlug] = useState('');
  const [store, setStore] = useState<Store | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [details, setDetails] = useState<OrderDetail[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    params.then(({ slug }) => setStoreSlug(slug));
  }, [params]);

  useEffect(() => {
    if (!storeSlug) return;

    async function load() {
      try {
        setLoading(true);
        const storeResponse = await strapiClient.getStore(storeSlug);
        const [storeItem] = (storeResponse?.data || []) as Store[];
        setStore(storeItem || null);
        if (!storeItem?.documentId) return;

        const uuid = getOrderUuid(storeItem.documentId);
        if (!uuid) return;

        const orderData = await getOrder(uuid);
        setOrder(orderData);
        setDetails(orderData.details || []);

        // fetch thumbnails for all line items in parallel
        const priceIds = (orderData.details || []).map(d => d.stripe_price_id).filter(Boolean);
        const results = await Promise.all(
          priceIds.map(id =>
            strapiClient.fetch<Product>({
              contentType: 'products',
              filters: { prices: { stripe_id: { $eq: id } } },
              populate: 'thumbnail',
            }).then(r => ({ id, product: (r?.data as Product[])?.[0] }))
          )
        );
        const map: Record<string, string> = {};
        results.forEach(({ id, product }) => {
          const thumb = product?.thumbnail?.formats?.small?.url || product?.thumbnail?.url || '';
          if (id && thumb) map[id] = thumb;
        });
        setThumbs(map);
      } catch (error) {
        console.error('Failed to load checkout:', error);
        notifications.show({ title: 'Checkout unavailable', message: 'Could not load your order.', color: 'red' });
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [storeSlug]);

  async function pushUpdate(next: OrderDetail[]) {
    if (!order?.uuid) return;
    setSaving(true);
    try {
      const total = next.reduce((s, d) => s + d.total_price, 0);
      const updated = await updateOrder(
        order.uuid, total,
        order.currency || 'USD',
        order.billing_type || 'one_time',
        next,
      );
      setOrder(updated);
      setDetails(updated.details || next);
      // clear localStorage if cart is now empty so the icon disappears
      if (next.length === 0 && store?.documentId) clearOrderUuid(store.documentId);
    } catch {
      notifications.show({ title: 'Could not update order', message: 'Please try again.', color: 'red' });
    } finally {
      setSaving(false);
    }
  }

  function handleQtyChange(idx: number, qty: number) {
    const next = details.map((d, i) => i !== idx ? d : {
      ...d, quantity: qty, total_price: Number((d.unit_price * qty).toFixed(2)),
    });
    setDetails(next);
    pushUpdate(next);
  }

  function handleRemove(idx: number) {
    const next = details.filter((_, i) => i !== idx);
    setDetails(next);
    pushUpdate(next);
  }

  const onConfirm = async () => {
    if (!order?.uuid || !store) {
      notifications.show({ title: 'No order found', message: 'Please go back and select a product.', color: 'red' });
      return;
    }
    try {
      setCreating(true);
      const redirectUrl = new URL(`/${storeSlug}/receipt`, markketplace.markket_url).toString();
      const url = await createOrderStripeLink(order.uuid, redirectUrl);
      window.location.href = url;
    } catch (error) {
      console.error('Payment link error:', error);
      notifications.show({ title: 'Could not open checkout', message: 'Something went wrong.', color: 'red' });
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return <div className="mx-auto flex max-w-3xl items-center justify-center px-4 py-16"><Loader /></div>;
  }

  if (!store || !order || details.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Paper withBorder radius="xl" p="lg">
          <Stack gap="md">
            <Title order={2}>No order found</Title>
            <Text c="dimmed">Go back and select a product to continue.</Text>
            <Button component="a" href={`/${storeSlug}/products`} variant="light">Back to products</Button>
          </Stack>
        </Paper>
      </div>
    );
  }

  const total = details.reduce((s, d) => s + d.total_price, 0);
  const isTest = details.some(d => d.name?.toLowerCase().includes('test'));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Stack gap="lg">
        <div>
          <Title order={1} mb={8}>Your cart</Title>
          <Text c="dimmed">{store.title || store.slug} · {details.length} item{details.length !== 1 ? 's' : ''}</Text>
        </div>

        <Card withBorder radius="xl" p="lg">
          <Stack gap="md">
            <Group justify="space-between">
              <Text fw={600}>Items</Text>
              <Group gap={6}>
                {isTest && <Badge radius="xl" variant="light" color="yellow">Test</Badge>}
                <Badge radius="xl" variant="light">{details.length} item{details.length !== 1 ? 's' : ''}</Badge>
              </Group>
            </Group>

            <Stack gap="xs">
              {details.map((detail, i) => (
                <Paper key={i} withBorder radius="lg" p="sm">
                  <Group justify="space-between" align="center" wrap="nowrap">
                    <Group gap="sm" wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
                      {thumbs[detail.stripe_price_id] && (
                        <Box style={{ width: 48, height: 48, borderRadius: 10, flexShrink: 0, backgroundImage: `url(${thumbs[detail.stripe_price_id]})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <Text size="sm" fw={500} truncate>{detail.name}</Text>
                        {detail.short_description && <Text size="xs" c="dimmed" truncate>{detail.short_description}</Text>}
                        <Text size="xs" c="dimmed">{detail.currency} {Number(detail.unit_price).toFixed(2)} each</Text>
                      </div>
                    </Group>
                    <Group gap="xs" wrap="nowrap">
                      <NumberInput
                        size="xs"
                        value={detail.quantity}
                        min={1}
                        max={99}
                        style={{ width: 72 }}
                        disabled={saving}
                        onChange={v => handleQtyChange(i, Number(v ?? 1))}
                      />
                      <Text size="sm" fw={600} style={{ width: 72, textAlign: 'right' }}>
                        {detail.currency} {Number(detail.total_price).toFixed(2)}
                      </Text>
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        size="sm"
                        disabled={saving}
                        onClick={() => handleRemove(i)}
                        aria-label="Remove item"
                      >
                        ✕
                      </ActionIcon>
                    </Group>
                  </Group>
                </Paper>
              ))}
            </Stack>

            <Group justify="space-between" align="center">
              <Button component="a" href={`/${storeSlug}/products`} variant="light" size="sm">
                + Add more
              </Button>
              <div style={{ textAlign: 'right' }}>
                <Text size="sm" c="dimmed">Total</Text>
                <Text fw={800} size="xl">{order.currency} {total.toFixed(2)}</Text>
              </div>
            </Group>

            <Button onClick={onConfirm} loading={creating} disabled={saving || details.length === 0} fullWidth>
              Continue to payment
            </Button>
          </Stack>
        </Card>
      </Stack>
    </div>
  );
}

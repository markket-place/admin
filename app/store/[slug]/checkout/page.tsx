'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ActionIcon, Alert, Badge, Box, Button, Card, Group, Loader, Modal, NumberInput, Paper, Stack, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { strapiClient } from '@/markket/api.strapi';
import { markketplace } from '@/markket/config';
import { AvailabilityCheckError, clearOrderUuid, createOrderStripeLink, getOrder, getOrderUuid, updateOrder } from '@/markket/api.orders';
import type { Order, OrderDetail, AvailabilityIssue } from '@/markket/order';
import type { Product, Store } from '@/markket';

async function findProductByPriceId(storeSlug: string, priceId: string) {
  const response = await strapiClient.fetch<Product>({
    contentType: 'products',
    filters: {
      stores: { slug: { $eq: storeSlug } },
      prices: { stripe_id: { $eq: priceId } },
    },
    populate: 'thumbnail,prices',
  });

  return Array.isArray(response.data) ? response.data[0] : undefined;
}

export default function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const router = useRouter();
  const [storeSlug, setStoreSlug] = useState('');
  const [store, setStore] = useState<Store | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [details, setDetails] = useState<OrderDetail[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [upcomingPriceIds, setUpcomingPriceIds] = useState<string[]>([]);
  const [soldOutPriceIds, setSoldOutPriceIds] = useState<string[]>([]);
  const [unverifiedPriceIds, setUnverifiedPriceIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [issues, setIssues] = useState<AvailabilityIssue[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);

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
        const results = await Promise.all(priceIds.map(async (id) => ({
          id,
          product: await findProductByPriceId(storeSlug, id),
        })));
        const map: Record<string, string> = {};
        const upcoming = new Set<string>();
        const soldOut = new Set<string>();
        const unverified = new Set<string>();
        results.forEach(({ id, product }) => {
          const thumb = product?.thumbnail?.formats?.small?.url || product?.thumbnail?.url || '';
          if (id && thumb) map[id] = thumb;
          if (id && product?.ui_options?.is_upcoming) upcoming.add(id);
          if (id && product?.is_sold_out) soldOut.add(id);
          if (id && !product) unverified.add(id);
        });
        setThumbs(map);
        setUpcomingPriceIds([...upcoming]);
        setSoldOutPriceIds([...soldOut]);
        setUnverifiedPriceIds([...unverified]);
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
    setIssues([]);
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
      const savedDetails = updated.details || next;
      setDetails(savedDetails);
      const remainingPriceIds = new Set(savedDetails.map((detail) => detail.stripe_price_id));
      setUpcomingPriceIds((current) => current.filter((id) => remainingPriceIds.has(id)));
      setSoldOutPriceIds((current) => current.filter((id) => remainingPriceIds.has(id)));
      setUnverifiedPriceIds((current) => current.filter((id) => remainingPriceIds.has(id)));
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

  async function handleClearCart() {
    setConfirmClear(false);
    if (order?.uuid) {
      try {
        await updateOrder(order.uuid, 0, order.currency || 'USD', order.billing_type || 'one_time', []);
      } catch {
        // still clear locally so the buyer is never stuck with a stale cart
      }
    }
    if (store?.documentId) clearOrderUuid(store.documentId);
    setOrder(null);
    setDetails([]);
    setIssues([]);
    notifications.show({
      title: 'Cart cleared',
      message: 'Redirecting you to the shop.',
      color: 'gray',
    });
    router.replace(`/${storeSlug}/products`);
  }

  // Match an issue to a cart line: productName may be "<product> <variant>" or just
  // the line name; try exact, then containment either direction, then ui_message
  function issueLineIndex(issue: AvailabilityIssue): number {
    const candidates = [issue.productName, issue.ui_message].filter(Boolean).map(s => s!.toLowerCase());
    for (const text of candidates) {
      const names = details.map(d => ({
        name: (d.name || '').toLowerCase(),
        full: `${d.name || ''} ${d.short_description || ''}`.trim().toLowerCase(),
        short: (d.short_description || '').split(',')[0].trim().toLowerCase(),
      }));
      const exact = names.findIndex(n => n.name === text || n.full === text);
      if (exact >= 0) return exact;
      const contains = names.findIndex(n => n.name && (text.includes(n.name) || n.name.includes(text)));
      if (contains >= 0) return contains;
      // API may send "<line name minus last word> <variant>", e.g. "Elbow Sleeve Medium"
      const fuzzy = names.findIndex(n => {
        if (!n.name) return false;
        const words = n.name.split(/\s+/);
        const stem = words.slice(0, -1).join(' ');
        return (stem.length >= 4 && text.includes(stem)) || (n.short && text.includes(n.short));
      });
      if (fuzzy >= 0) return fuzzy;
    }
    return -1;
  }

  function applyIssueFix(issue: AvailabilityIssue) {
    const idx = issueLineIndex(issue);
    if (idx < 0) return;
    const available = Number(issue.available ?? 0);
    if (available > 0) {
      handleQtyChange(idx, available);
    } else {
      handleRemove(idx);
    }
    setIssues(prev => prev.filter(i => i !== issue));
  }

  const onConfirm = async () => {
    if (!order?.uuid || !store) {
      notifications.show({ title: 'No order found', message: 'Please go back and select a product.', color: 'red' });
      return;
    }
    try {
      setCreating(true);
      setIssues([]);
      const latestOrder = await getOrder(order.uuid);
      const checkoutDetails = latestOrder.details || [];
      setOrder(latestOrder);
      setDetails(checkoutDetails);
      if (checkoutDetails.length === 0) {
        notifications.show({ title: 'No order found', message: 'Please go back and select a product.', color: 'red' });
        return;
      }

      const currentAvailability = await Promise.all(checkoutDetails.map(async (detail) => ({
        priceId: detail.stripe_price_id,
        product: await findProductByPriceId(storeSlug, detail.stripe_price_id),
      })));
      const upcoming = currentAvailability
        .filter(({ product }) => product?.ui_options?.is_upcoming)
        .map(({ priceId }) => priceId);
      const soldOut = currentAvailability
        .filter(({ product }) => product?.is_sold_out)
        .map(({ priceId }) => priceId);
      const unverified = currentAvailability
        .filter(({ product }) => !product)
        .map(({ priceId }) => priceId);
      setUpcomingPriceIds(upcoming);
      setSoldOutPriceIds(soldOut);
      setUnverifiedPriceIds(unverified);
      if (unverified.length > 0) {
        notifications.show({
          title: 'Could not verify availability',
          message: 'Please reload your cart before continuing to payment.',
          color: 'red',
        });
        return;
      }
      if (upcoming.length > 0) {
        notifications.show({
          title: 'This item is coming soon',
          message: 'Remove it from your cart to continue to payment.',
          color: 'yellow',
        });
        return;
      }
      if (soldOut.length > 0) {
        notifications.show({
          title: 'This item is sold out',
          message: 'Remove it from your cart to continue to payment.',
          color: 'orange',
        });
        return;
      }

      const baseUrl = new URL(markketplace.markket_url);
      const redirectUrl = new URL(`${baseUrl.protocol}//${storeSlug}.${baseUrl.host}`).toString();
      const url = await createOrderStripeLink(order.uuid, redirectUrl);
      window.location.href = url;
    } catch (error) {
      if (error instanceof AvailabilityCheckError) {
        setIssues(error.issues);
        return;
      }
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
                        {upcomingPriceIds.includes(detail.stripe_price_id) && (
                          <Text size="xs" c="orange" fw={600}>Coming soon · remove this item before checkout</Text>
                        )}
                        {soldOutPriceIds.includes(detail.stripe_price_id) && (
                          <Text size="xs" c="orange" fw={600}>Sold out · remove this item before checkout</Text>
                        )}
                        {unverifiedPriceIds.includes(detail.stripe_price_id) && (
                          <Text size="xs" c="red" fw={600}>Availability could not be verified</Text>
                        )}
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
              <Group gap="xs">
                <Button component="a" href={`/${storeSlug}/products`} variant="light" size="sm">
                  + Add more
                </Button>
                <Button
                  variant="subtle"
                  color="red"
                  size="sm"
                  disabled={saving}
                  onClick={() => setConfirmClear(true)}
                >
                  Clear cart
                </Button>
              </Group>
              <div style={{ textAlign: 'right' }}>
                <Text size="sm" c="dimmed">Total</Text>
                <Text fw={800} size="xl">{order.currency} {total.toFixed(2)}</Text>
              </div>
            </Group>

            {issues.length > 0 && (
              <Alert color="yellow" radius="lg" title="Some items are no longer available" variant="light">
                <Stack gap="xs">
                  {issues.map((issue, i) => {
                    const idx = issueLineIndex(issue);
                    const available = Number(issue.available ?? 0);
                    const canFix = idx >= 0 && (issue.code === 'INSUFFICIENT_STOCK' || available > 0);
                    return (
                      <Group key={i} justify="space-between" align="center" wrap="nowrap" gap="sm">
                        <Text size="sm">{issue.ui_message}</Text>
                        {idx >= 0 && (
                          <Button
                            size="compact-xs"
                            variant="light"
                            color={canFix && available > 0 ? 'yellow' : 'red'}
                            disabled={saving}
                            onClick={() => {
                              if (canFix) {
                                applyIssueFix(issue);
                              } else {
                                handleRemove(idx);
                                setIssues(prev => prev.filter(i => i !== issue));
                              }
                            }}
                          >
                            {canFix && available > 0 ? `Update to ${available}` : 'Remove'}
                          </Button>
                        )}
                      </Group>
                    );
                  })}
                </Stack>
              </Alert>
            )}

            <Button onClick={onConfirm} loading={creating} disabled={saving || details.length === 0 || upcomingPriceIds.length > 0 || soldOutPriceIds.length > 0 || unverifiedPriceIds.length > 0} fullWidth>
              Continue to payment
            </Button>
          </Stack>
        </Card>
      </Stack>

      <Modal
        opened={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear your cart?"
        centered
        radius="xl"
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">This removes every item from your cart. You can always add them again.</Text>
          <Group justify="flex-end">
            <Button variant="light" onClick={() => setConfirmClear(false)}>Keep items</Button>
            <Button color="red" onClick={handleClearCart}>Clear cart</Button>
          </Group>
        </Stack>
      </Modal>
    </div>
  );
}

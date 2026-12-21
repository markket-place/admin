'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Center,
  Divider,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { IconArrowLeft, IconDots, IconShoppingBag } from '@tabler/icons-react';
import { markketColors } from '@/markket/colors.config';
import { markketplace } from '@/markket/config';
import OrderActionDrawer, { type Shipment } from '../../order.action.drawer';

type CrmOrder = {
  documentId: string;
  uuid?: string;
  id?: number;
  status?: string;
  Status?: string;
  order_status?: string;
  amount?: number;
  Amount?: number;
  currency?: string;
  Currency?: string;
  createdAt?: string;
  details?: Array<{
    name?: string;
    quantity?: number;
    unit_price?: number;
    total_price?: number;
    currency?: string;
    short_description?: string;
  }>;
  Shipping_Address?: { email?: string; name?: string };
  shipping_address?: { email?: string; name?: string };
  buyer_email?: string;
  email?: string;
  shipments?: Shipment[];
};

function readAuthToken() {
  if (typeof window === 'undefined') return '';
  try {
    const raw = localStorage.getItem('markket.auth');
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.jwt || '';
  } catch {
    return '';
  }
}

function orderStatus(order: CrmOrder) {
  return order.Status || order.order_status || order.status || 'unknown';
}

function orderAmount(order: CrmOrder) {
  return order.Amount ?? order.amount;
}

function orderCurrency(order: CrmOrder) {
  return order.Currency || order.currency || 'USD';
}

function orderEmail(order: CrmOrder) {
  return order.Shipping_Address?.email || order.shipping_address?.email || order.buyer_email || order.email || '';
}

const STATUS_COLORS: Record<string, string> = {
  paid: 'green',
  fulfilled: 'teal',
  shipped: 'teal',
  complete: 'gray',
  pending: 'yellow',
  open: 'gray',
  cancelled: 'red',
  refunded: 'gray',
  invalid: 'red',
  suspicious: 'orange',
  refuted: 'red',
};

function statusColor(status: string) {
  return STATUS_COLORS[status.toLowerCase()] || 'blue';
}

function formatDate(value?: string) {
  if (!value) return '-';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleString();
}

interface OrderDetailClientProps {
  storeRef: string;
  storeSlug: string;
  orderId: string;
}

export default function OrderDetailClient({ storeRef, storeSlug, orderId }: OrderDetailClientProps) {
  const [order, setOrder] = useState<CrmOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [token, setToken] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loadTick, setLoadTick] = useState(0);

  useEffect(() => {
    const authToken = readAuthToken();
    setToken(authToken);
    if (!authToken) {
      setError('Sign in required to view this order.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(
          `/api/crm/orders?storeRef=${encodeURIComponent(storeRef)}&page=1&pageSize=100`,
          {
            method: 'GET',
            headers: { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' },
            cache: 'no-store',
          },
        );
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = typeof payload?.error === 'string'
            ? payload.error
            : typeof payload?.message === 'string'
              ? payload.message
              : `Request failed (${res.status})`;
          throw new Error(msg);
        }
        const rows: CrmOrder[] = Array.isArray(payload?.data) ? payload.data : [];
        const found = rows.find(
          (row) => row.uuid === orderId || row.documentId === orderId || String(row.id) === orderId,
        );
        if (!found) throw new Error('Order not found.');

        // CRM listing may omit details — fall back to the order payload for line items
        let enriched: CrmOrder = found;
        if (!Array.isArray(found.details) || found.details.length === 0) {
          try {
            const detailRes = await fetch(
              new URL(`/api/orders/${encodeURIComponent(found.uuid || orderId)}?populate[]=details`, markketplace.api),
              { headers: { 'Content-Type': 'application/json' } },
            );
            if (detailRes.ok) {
              const detailPayload = await detailRes.json().catch(() => null);
              const d = detailPayload?.data;
              if (d) {
                enriched = {
                  ...found,
                  details: Array.isArray(d.details) ? d.details : found.details,
                  amount: found.amount ?? d.amount,
                  currency: found.currency ?? d.currency,
                };
              }
            }
          } catch {
            // keep CRM row as-is
          }
        }

        if (!cancelled) setOrder(enriched);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load order.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [storeRef, orderId, loadTick]);

  if (loading) {
    return (
      <Paper withBorder radius="xl" p="xl" style={{ borderColor: markketColors.neutral.gray }}>
        <Center py="md"><Loader size="sm" /></Center>
      </Paper>
    );
  }

  if (error || !order) {
    return (
      <Paper withBorder radius="xl" p="xl" style={{ borderColor: markketColors.neutral.gray }}>
        <Stack gap="sm">
          <Text c="red" size="sm">{error || 'Order not found.'}</Text>
          <Button component={Link} href={`/tienda/${storeSlug}/crm#crm-orders`} variant="light" size="xs" leftSection={<IconArrowLeft size={14} />} style={{ alignSelf: 'flex-start' }}>
            Back to orders
          </Button>
        </Stack>
      </Paper>
    );
  }

  const status = orderStatus(order);
  const amount = orderAmount(order);
  const currency = orderCurrency(order);
  const email = orderEmail(order);
  const details = Array.isArray(order.details) ? order.details : [];

  return (
    <>
      <Paper withBorder radius="xl" p={{ base: 'md', sm: 'lg' }} style={{ borderColor: markketColors.neutral.gray, background: markketColors.neutral.white }}>
        <Stack gap="md">
          <Group justify="space-between" align="center" wrap="wrap" gap="xs">
            <Stack gap={2}>
              <Title order={2} size="h3" style={{ color: markketColors.neutral.charcoal }}>
                {email || 'Order'}
              </Title>
              <Text size="xs" c="dimmed" ff="monospace">{order.uuid || order.documentId}</Text>
            </Stack>
            <Group gap="xs">
              <Badge radius="xl" variant="light" color={statusColor(status)}>{status}</Badge>
              <Button size="xs" leftSection={<IconDots size={14} />} onClick={() => setDrawerOpen(true)}>
                Order actions
              </Button>
            </Group>
          </Group>

          <Divider />

          <Stack gap={6}>
            <Text size="xs" fw={700} tt="uppercase" c="dimmed" style={{ letterSpacing: '0.08em' }}>
              Items
            </Text>
            {details.length > 0 ? details.map((item, index) => (
              <Group key={index} justify="space-between" align="flex-start" gap="sm">
                <div>
                  <Text size="sm" fw={600} c={markketColors.neutral.charcoal}>{item.name || 'Item'}</Text>
                  {item.short_description && (
                    <Text size="xs" c="dimmed">{item.short_description}</Text>
                  )}
                  <Text size="xs" c="dimmed">
                    Qty {item.quantity ?? 1} × {item.currency || currency} {Number(item.unit_price ?? 0).toFixed(2)}
                  </Text>
                </div>
                <Text size="sm" fw={700} c={markketColors.neutral.charcoal}>
                  {item.currency || currency} {Number(item.total_price ?? 0).toFixed(2)}
                </Text>
              </Group>
            )) : (
              <Text size="sm" c="dimmed">No item details on this order.</Text>
            )}
          </Stack>

          <Divider />

          <Group justify="space-between">
            <Text fw={700} c={markketColors.neutral.charcoal}>Total</Text>
            <Text fw={800} size="lg" c={markketColors.neutral.charcoal}>
              {typeof amount === 'number' && amount > 0
                ? `${amount.toFixed(2)} ${currency.toUpperCase()}`
                : '-'}
            </Text>
          </Group>

          <Text size="xs" c="dimmed">Created {formatDate(order.createdAt)}</Text>
        </Stack>
      </Paper>

      <OrderActionDrawer
        opened={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        orderUuid={order.uuid || order.documentId}
        buyerEmail={email}
        orderStatus={status}
        token={token}
        orderShipments={order.shipments}
        onChanged={() => setLoadTick((n) => n + 1)}
      />
    </>
  );
}

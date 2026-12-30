'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Anchor,
  Badge,
  Button,
  Center,
  Divider,
  Group,
  Loader,
  Paper,
  Stack,
  ThemeIcon,
  Text,
  Title,
} from '@mantine/core';
import { IconArrowLeft, IconDots, IconPackage, IconShoppingBag } from '@tabler/icons-react';
import { markketColors } from '@/markket/colors.config';
import { markketplace } from '@/markket/config';
import OrderActionDrawer, { type OrderActionChange, type Shipment } from '../../order.action.drawer';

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
  const [drawerTab, setDrawerTab] = useState<'message' | 'shipment'>('message');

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
  }, [storeRef, orderId]);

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
  const buyerName = order.Shipping_Address?.name || order.shipping_address?.name || '';
  const latestShipment = order.shipments?.[0];
  const trackingCode = latestShipment?.trackingCode || latestShipment?.tracking_code || '';
  const trackingLink = latestShipment?.trackingLink || latestShipment?.tracking_link || '';
  const shipmentStatus = latestShipment?.shipment_status || '';
  const sentWithoutTracking = Boolean(latestShipment?.sent_without_tracking && !trackingLink);

  return (
    <>
      <Stack gap="md">
        <Paper
          withBorder
          radius="lg"
          p={{ base: 'md', sm: 'xl' }}
          style={{
            borderColor: `${markketColors.sections.shop.main}55`,
            background: `linear-gradient(135deg, ${markketColors.sections.shop.light}, ${markketColors.neutral.white} 70%)`,
          }}
        >
          <Group justify="space-between" align="center" wrap="wrap" gap="lg">
            <Group align="flex-start" wrap="nowrap">
              <ThemeIcon size={48} radius="md" variant="light" color="cyan">
                <IconShoppingBag size={24} />
              </ThemeIcon>
              <Stack gap={4}>
                <Group gap="xs" wrap="wrap">
                  <Title order={2} size="h3" c={markketColors.neutral.charcoal}>
                    {buyerName || 'Order'}
                  </Title>
                  <Badge variant="light" color={statusColor(status)}>{status}</Badge>
                </Group>
                {email && <Text size="sm" c="dimmed">{email}</Text>}
                <Text size="xs" c="dimmed" ff="monospace">{order.uuid || order.documentId}</Text>
                <Text size="xs" c="dimmed">Placed {formatDate(order.createdAt)}</Text>
              </Stack>
            </Group>
            <Stack gap="xs" align="flex-end">
              <Text size="xl" fw={800} c={markketColors.neutral.charcoal}>
                {typeof amount === 'number' && amount > 0
                  ? `${amount.toFixed(2)} ${currency.toUpperCase()}`
                  : '-'}
              </Text>
              <Group gap="xs" wrap="wrap" justify="flex-end">
                <Button
                  size="sm"
                  leftSection={<IconPackage size={15} />}
                  onClick={() => {
                    setDrawerTab('shipment');
                    setDrawerOpen(true);
                  }}
                >
                  Manage shipping
                </Button>
                <Button
                  size="sm"
                  variant="light"
                  leftSection={<IconDots size={15} />}
                  onClick={() => {
                    setDrawerTab('message');
                    setDrawerOpen(true);
                  }}
                >
                  Order actions
                </Button>
              </Group>
            </Stack>
          </Group>
        </Paper>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 12 }}>
          <Paper withBorder radius="md" p="md" style={{ borderColor: markketColors.neutral.gray }}>
            <Stack gap={4}>
              <Text size="xs" fw={700} tt="uppercase" c="dimmed" style={{ letterSpacing: '0.08em' }}>Customer</Text>
              <Text size="sm" fw={600} c={markketColors.neutral.charcoal}>{buyerName || 'Customer'}</Text>
              <Text size="sm" c="dimmed">{email || 'No email on this order'}</Text>
            </Stack>
          </Paper>
          <Paper withBorder radius="md" p="md" style={{ borderColor: markketColors.neutral.gray }}>
            <Stack gap={6}>
              <Group justify="space-between" align="center" wrap="wrap">
                <Text size="xs" fw={700} tt="uppercase" c="dimmed" style={{ letterSpacing: '0.08em' }}>Shipping</Text>
                {sentWithoutTracking && (
                  <Badge size="xs" variant="light" color="violet">Sent without tracking</Badge>
                )}
              </Group>
              {latestShipment ? (
                <>
                  <Group gap="xs">
                    <Badge size="sm" variant="light" color={shipmentStatus === 'delivered' ? 'green' : 'cyan'}>
                      {shipmentStatus.replace(/_/g, ' ') || 'Shipment saved'}
                    </Badge>
                    {latestShipment.carrier && <Text size="sm" fw={600}>{latestShipment.carrier}</Text>}
                  </Group>
                  {trackingLink ? (
                    <Anchor href={trackingLink} target="_blank" rel="noopener noreferrer" size="sm">
                      Track {trackingCode || 'package'}
                    </Anchor>
                  ) : trackingCode ? (
                    <Text size="sm" c="dimmed">Tracking code · {trackingCode}</Text>
                  ) : (
                    <Text size="sm" c="dimmed">
                      {sentWithoutTracking
                        ? 'This shipment went out without a tracking link.'
                        : 'No tracking link added yet.'}
                    </Text>
                  )}
                </>
              ) : (
                <Text size="sm" c="dimmed">No shipping details yet. Add them when the order is on its way.</Text>
              )}
              <Button
                size="xs"
                variant="subtle"
                leftSection={<IconPackage size={14} />}
                onClick={() => {
                  setDrawerTab('shipment');
                  setDrawerOpen(true);
                }}
                style={{ alignSelf: 'flex-start' }}
              >
                {latestShipment ? 'Edit shipping' : 'Add shipping'}
              </Button>
            </Stack>
          </Paper>
        </div>

        <Paper withBorder radius="md" p={{ base: 'md', sm: 'lg' }} style={{ borderColor: markketColors.neutral.gray, background: markketColors.neutral.white }}>
          <Stack gap="md">
            <Group justify="space-between" align="center">
              <Title order={3} size="h5" c={markketColors.neutral.charcoal}>What they ordered</Title>
              <Text size="xs" c="dimmed">{details.length} {details.length === 1 ? 'item' : 'items'}</Text>
            </Group>
            <Divider />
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
        </Paper>
      </Stack>

      <OrderActionDrawer
        opened={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        initialTab={drawerTab}
        orderUuid={order.uuid || order.documentId}
        buyerEmail={email}
        orderStatus={status}
        token={token}
        orderShipments={order.shipments}
        onChanged={(change: OrderActionChange) => {
          setOrder((current) => current ? {
            ...current,
            ...(change.status
              ? { Status: change.status, order_status: change.status, status: change.status }
              : {}),
            ...(change.shipments ? { shipments: change.shipments } : {}),
          } : current);
        }}
      />
    </>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { ActionIcon, Badge, Center, Group, Loader, Paper, ScrollArea, Skeleton, Stack, Table, Text, TextInput, Tooltip } from '@mantine/core';
import { IconDots, IconExternalLink, IconSearch, IconShoppingBag } from '@tabler/icons-react';
import OrderActionDrawer, { type OrderActionChange, type Shipment } from './order.action.drawer';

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
  updatedAt?: string;
  stripe_payment_id?: string;
  STRIPE_PAYMENT_ID?: string;
  extra?: {
    stripe_session_id?: string;
  };
  shipping_address?: {
    email?: string;
    name?: string;
  };
  Shipping_Address?: {
    email?: string;
    name?: string;
  };
  buyer_email?: string;
  email?: string;
  details?: Array<{ name?: string; quantity?: number; total_price?: number; currency?: string; short_description?: string }>;
  tracking?: {
    carrier?: string;
    tracking_code?: string;
    status?: string;
  };
  shipments?: Shipment[];
};

function orderProductNames(order: CrmOrder): string {
  const items = Array.isArray(order.details) ? order.details : [];
  if (!items.length) return '-';
  const names = items.map((d) => {
    const qty = d.quantity && d.quantity > 1 ? ` ×${d.quantity}` : '';
    return `${d.name || 'Item'}${qty}`;
  });
  return names.join(', ');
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

function orderStatusColor(status: string) {
  const key = status.toLowerCase();
  if (key in STATUS_COLORS) return STATUS_COLORS[key];
  return 'blue';
}

type OrdersResponse = {
  data?: CrmOrder[];
  meta?: {
    page?: number;
    pageSize?: number;
    pageCount?: number;
    total?: number;
  };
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

function toLocalDate(value?: string | null) {
  if (!value) return '-';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString();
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

function errorMessage(payload: unknown, fallback: string) {
  if (typeof payload === 'string' && payload.trim()) return payload;
  if (payload && typeof payload === 'object') {
    const obj = payload as { error?: unknown; message?: unknown };
    if (typeof obj.error === 'string' && obj.error.trim()) return obj.error;
    if (obj.error && typeof obj.error === 'object') {
      const nested = (obj.error as { message?: unknown }).message;
      if (typeof nested === 'string' && nested.trim()) return nested;
    }
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message;
  }
  return fallback;
}

export default function CrmOrdersListClient({ storeRef, storeSlug }: { storeRef: string; storeSlug?: string }) {
  const [rows, setRows] = useState<CrmOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [activeOrder, setActiveOrder] = useState<CrmOrder | null>(null);
  const [token, setToken] = useState('');
  const [showOpen, setShowOpen] = useState(false);

  useEffect(() => {
    const authToken = readAuthToken();
    setToken(authToken);

    if (!authToken) {
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const base = `/api/crm/orders?storeRef=${encodeURIComponent(storeRef)}&page=1&pageSize=50`;
        const headers = { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' };

        const request = async (url: string) => {
          const response = await fetch(url, { method: 'GET', headers });
          const body = (await response.json().catch(() => null)) as OrdersResponse | null;
          return { response, body };
        };

        let { response, body } = await request(`${base}&status=paid`);

        // Older/newer CRM backends differ on the status filter key (Status vs status).
        // If the server rejects the filter, retry without it and let the UI badge show the status.
        const message = !response.ok ? errorMessage(body, '') : '';
        if (!response.ok && /invalid key/i.test(message)) {
          ({ response, body } = await request(base));
        }

        if (!response.ok) throw new Error(errorMessage(body, `Request failed (${response.status})`));
        setRows(Array.isArray(body?.data) ? body.data : []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load orders.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [storeRef]);

  // Keep the open drawer's order in sync after the list refreshes
  useEffect(() => {
    if (!activeOrder) return;
    const fresh = rows.find(
      (r) => (r.uuid && r.uuid === activeOrder.uuid)
        || (r.documentId && r.documentId === activeOrder.documentId),
    );
    if (fresh && fresh !== activeOrder) {
      setActiveOrder(fresh);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  // Default view = orders that still need action (paid, in transit). Completed/archived
  // statuses (complete, open carts, cancelled, refunded…) hide behind a toggle.
  const ACTIVE_STATUSES = ['paid', 'shipped'];
  const STATUS_PRIORITY: Record<string, number> = { paid: 0, shipped: 1 };
  const archivedCount = rows.filter((r) => !ACTIVE_STATUSES.includes(orderStatus(r).toLowerCase())).length;
  const visibleRows = (showOpen ? rows : rows.filter((r) => ACTIVE_STATUSES.includes(orderStatus(r).toLowerCase())))
    .slice()
    .sort((a, b) => {
      const pa = STATUS_PRIORITY[orderStatus(a).toLowerCase()] ?? 9;
      const pb = STATUS_PRIORITY[orderStatus(b).toLowerCase()] ?? 9;
      return pa - pb;
    });

  const filtered = search.trim()
    ? visibleRows.filter(
      r => orderEmail(r).toLowerCase().includes(search.toLowerCase())
        || r.documentId?.includes(search)
        || r.uuid?.includes(search)
        || r.extra?.stripe_session_id?.includes(search)
        || (r.STRIPE_PAYMENT_ID || r.stripe_payment_id || '').includes(search)
    )
    : visibleRows;

  if (loading) {
    return (
      <Paper withBorder radius="xl" p="md">
        <Stack gap="sm">
          <Center py={4}><Loader size="sm" /></Center>
          {[1, 2, 3].map(i => <Skeleton key={i} height={44} radius="md" />)}
        </Stack>
      </Paper>
    );
  }


  if (error) {
    return (
      <Paper withBorder radius="xl" p="md">
        <Text c="red" size="sm">{error}</Text>
      </Paper>
    );
  }

  return (
    <Stack gap="sm">
      <Group justify="space-between" wrap="nowrap">
        <Group gap={8} align="center">
          <Text fw={700} size="sm" c="#33373E">Orders</Text>
          <Badge size="xs" variant="light" radius="xl" color="blue">{visibleRows.length}</Badge>
          {archivedCount > 0 && (
            <Badge
              size="xs"
              variant={showOpen ? 'filled' : 'light'}
              radius="xl"
              color="gray"
              style={{ cursor: 'pointer' }}
              onClick={() => setShowOpen((v) => !v)}
              title={showOpen ? 'Hide completed & open orders' : 'Show completed, open & other orders'}
            >
              {showOpen ? 'Hide' : 'Show'} {archivedCount} archived
            </Badge>
          )}
        </Group>
        <TextInput
          size="xs"
          radius="xl"
          placeholder="Search by email or order ID"
          leftSection={<IconSearch size={12} />}
          value={search}
          onChange={e => setSearch(e.currentTarget.value)}
          style={{ width: 220 }}
        />
      </Group>
      {filtered.length === 0 ? (
        <Paper withBorder radius="xl" p="xl" style={{ borderColor: '#E4E3DF', background: '#FAF9F7' }}>
          <Stack gap={4} align="center">
            <IconShoppingBag size={22} color="#8A8F98" />
            <Text c="#5C616A" size="sm" fw={700}>{rows.length === 0 ? 'No orders yet' : 'No matches'}</Text>
            <Text c="#8A8F98" size="xs" ta="center">
              {rows.length === 0
                ? 'Your first paid order will appear here automatically.'
                : 'Try a different email or order ID.'}
            </Text>
          </Stack>
        </Paper>
      ) : (
          <Paper withBorder radius="xl" style={{ overflow: 'hidden', borderColor: '#E4E3DF' }}>
          <ScrollArea>
            <Table verticalSpacing="sm" horizontalSpacing="md">
                <Table.Thead style={{ background: '#FAF9F7' }}>
                <Table.Tr>
                    <Table.Th style={{ color: '#5C616A', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Status</Table.Th>
                    <Table.Th style={{ color: '#5C616A', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Customer</Table.Th>
                    <Table.Th style={{ color: '#5C616A', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Items</Table.Th>
                    <Table.Th style={{ color: '#5C616A', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Amount</Table.Th>
                    <Table.Th style={{ color: '#5C616A', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Date</Table.Th>
                    <Table.Th />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                  {filtered.map((order, i) => {
                    const status = orderStatus(order);
                    const amount = orderAmount(order);
                    const email = orderEmail(order);
                    const tracking = order.tracking?.tracking_code;
                    return (
                      <Table.Tr key={order.documentId || order.uuid || i}>
                        <Table.Td>
                          <Badge
                            size="sm"
                            radius="xl"
                            variant="light"
                            color={orderStatusColor(status)}
                          >
                            {status}
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <Stack gap={0}>
                            <Text size="sm" c="#33373E">{email || '-'}</Text>
                            {tracking && (
                              <Text size="xs" c="#8A8F98">
                                {order.tracking?.carrier || 'Tracking'} · {tracking}
                              </Text>
                            )}
                          </Stack>
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm" c="#33373E" lineClamp={2} style={{ maxWidth: 260 }}>
                            {orderProductNames(order)}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm" fw={700} c="#33373E">
                            {typeof amount === 'number' && amount > 0
                              ? `${amount.toFixed(2)} ${orderCurrency(order).toUpperCase()}`
                              : '-'}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Text size="xs" c="#8A8F98">{toLocalDate(order.createdAt)}</Text>
                        </Table.Td>
                        <Table.Td>
                          <Group gap={4} wrap="nowrap" justify="flex-end">
                            {storeSlug && (order.uuid || order.documentId) && (
                              <Tooltip label="Open order page">
                                <ActionIcon
                                  component="a"
                                  href={`/tienda/${storeSlug}/crm/orders/${encodeURIComponent(order.uuid || order.documentId)}`}
                                  variant="subtle"
                                  color="blue"
                                  radius="xl"
                                  size="sm"
                                  aria-label="Open order page"
                                >
                                  <IconExternalLink size={15} />
                                </ActionIcon>
                              </Tooltip>
                            )}
                            <Tooltip label="Message, shipping & notify">
                              <ActionIcon
                                variant="subtle"
                                color="blue"
                                radius="xl"
                                size="sm"
                                onClick={() => setActiveOrder(order)}
                                aria-label="Order actions"
                              >
                                <IconDots size={16} />
                              </ActionIcon>
                            </Tooltip>
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        </Paper>
      )}
      <OrderActionDrawer
        opened={Boolean(activeOrder)}
        onClose={() => setActiveOrder(null)}
        orderUuid={activeOrder?.uuid || activeOrder?.documentId || ''}
        buyerEmail={activeOrder ? orderEmail(activeOrder) : undefined}
        orderStatus={activeOrder ? orderStatus(activeOrder) : undefined}
        token={token}
        orderShipments={activeOrder?.shipments}
        onChanged={(change: OrderActionChange) => {
          const applyChange = (order: CrmOrder): CrmOrder => ({
            ...order,
            ...(change.status
              ? { Status: change.status, order_status: change.status, status: change.status }
              : {}),
            ...(change.shipments ? { shipments: change.shipments } : {}),
          });
          setRows((current) => current.map((order) => {
            const matchesActiveOrder = Boolean(
              (activeOrder?.uuid && order.uuid === activeOrder.uuid)
              || (activeOrder?.documentId && order.documentId === activeOrder.documentId),
            );
            return matchesActiveOrder ? applyChange(order) : order;
          }));
          setActiveOrder((current) => current ? applyChange(current) : current);
        }}
      />
    </Stack>
  );
}

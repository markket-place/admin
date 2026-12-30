'use client';

import { useEffect, useState } from 'react';
import {
  ActionIcon,
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Checkbox,
  Drawer,
  Group,
  Loader,
  Menu,
  Paper,
  Select,
  Stack,
  Tabs,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { IconBell, IconMessage, IconPackage, IconPaperclip, IconPencil, IconSend } from '@tabler/icons-react';
import { useMediaQuery } from '@mantine/hooks';
import { markketColors } from '@/markket/colors.config';

type OrderActionDrawerProps = {
  opened: boolean;
  onClose: () => void;
  orderUuid: string;
  buyerEmail?: string;
  orderStatus?: string;
  token: string;
  /** Shipments already populated on the CRM order row */
  orderShipments?: Shipment[];
  initialTab?: 'message' | 'shipment';
  onChanged?: (change: OrderActionChange) => void;
};

const SHIPMENT_STATUSES = ['pending', 'label_created', 'in_transit', 'out_for_delivery', 'delivered', 'returned'];
const ORDER_STATUSES = [
  'open', 'pending', 'paid', 'complete', 'refunded', 'shipped', 'invalid', 'suspicious', 'refuted',
];

type OrderInboxMessage = {
  id?: string;
  documentId?: string;
  message?: string;
  direction?: 'incoming' | 'outgoing' | string;
  attachments?: Array<{ id?: string | number; name?: string; url?: string; alternativeText?: string | null }>;
  createdAt?: string;
};

export type Shipment = {
  id?: string | number;
  documentId?: string;
  uuid?: string;
  carrier?: string;
  trackingCode?: string;
  tracking_code?: string;
  trackingLink?: string;
  tracking_link?: string;
  shipment_status?: string;
  shippedDate?: string;
  estimatedDeliveryDate?: string;
  shippingCost?: number | string;
  shipped_at?: string;
  estimated_delivery?: string;
  shipping_cost?: number | string;
  sent_without_tracking?: boolean;
  mark_order_shipped?: boolean;
  attributes?: Shipment;
};

export type OrderActionChange = {
  status?: string;
  shipments?: Shipment[];
};

function hasShipmentData(ship: Shipment): boolean {
  return Boolean(
    ship.carrier
    || ship.trackingCode
    || ship.tracking_code
    || ship.trackingLink
    || ship.tracking_link
    || ship.shipment_status
    || ship.shippedDate
    || ship.estimatedDeliveryDate
    || ship.shippingCost !== undefined
    || ship.shipped_at
    || ship.estimated_delivery
    || ship.sent_without_tracking,
  );
}

function normalizeShipments(list: Shipment[] | undefined | null): Shipment[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === 'object')
    .map((item) => (item.attributes ? item.attributes : item))
    .filter(hasShipmentData);
}

function formatWhen(value?: string) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

function errorMessage(payload: unknown, fallback: string) {
  if (typeof payload === 'string' && payload.trim()) return payload;
  if (payload && typeof payload === 'object') {
    const obj = payload as { error?: unknown; message?: unknown };
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message;
    if (typeof obj.error === 'string' && obj.error.trim()) return obj.error;
    if (obj.error && typeof obj.error === 'object') {
      const nested = (obj.error as { message?: unknown }).message;
      if (typeof nested === 'string' && nested.trim()) return nested;
    }
  }
  return fallback;
}

export default function OrderActionDrawer({
  opened,
  onClose,
  orderUuid,
  buyerEmail,
  orderStatus,
  token,
  orderShipments,
  initialTab = 'message',
  onChanged,
}: OrderActionDrawerProps) {
  const isMobile = useMediaQuery('(max-width: 48em)');
  const [tab, setTab] = useState<string | null>(initialTab);

  // Message state
  const [message, setMessage] = useState('');
  const [draft, setDraft] = useState(false);
  const [sending, setSending] = useState(false);
  const [messageError, setMessageError] = useState('');
  const [messageNotice, setMessageNotice] = useState('');
  const [history, setHistory] = useState<OrderInboxMessage[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadHistory = async () => {
    if (!orderUuid || !token) return;
    setHistoryLoading(true);
    try {
      const res = await fetch(`/api/crm/orders/${encodeURIComponent(orderUuid)}/inbox`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) return;
      const list = Array.isArray(payload?.data?.messages)
        ? (payload.data.messages as OrderInboxMessage[])
        : Array.isArray(payload?.data)
          ? (payload.data as OrderInboxMessage[])
          : [];
      setHistory(list);
    } catch {
      // history is best-effort
    } finally {
      setHistoryLoading(false);
    }
  };

  // Shipment state
  const [carrier, setCarrier] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [trackingLink, setTrackingLink] = useState('');
  const [sentWithoutTracking, setSentWithoutTracking] = useState(false);
  const [shipmentStatus, setShipmentStatus] = useState('in_transit');
  const [markShipped, setMarkShipped] = useState(false);
  const [shippedDate, setShippedDate] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [shippingCost, setShippingCost] = useState('');
  const [savingShipment, setSavingShipment] = useState(false);
  const [shipmentError, setShipmentError] = useState('');
  const [shipmentNotice, setShipmentNotice] = useState('');
  const [shipmentLoaded, setShipmentLoaded] = useState(false);
  const [shipments, setShipments] = useState<Shipment[]>(() => normalizeShipments(orderShipments));

  const resetShipmentForm = () => {
    setCarrier('');
    setTrackingCode('');
    setTrackingLink('');
    setSentWithoutTracking(false);
    setShipmentStatus('in_transit');
    setShippedDate('');
    setEstimatedDelivery('');
    setShippingCost('');
    setMarkShipped(false);
    setShipmentError('');
    setShipmentNotice('');
  };

  const prefillFromShipment = (ship: Shipment | undefined) => {
    if (!ship) return;
    if (ship.carrier) setCarrier(ship.carrier);
    setTrackingCode(ship.trackingCode || ship.tracking_code || '');
    setTrackingLink(ship.trackingLink || ship.tracking_link || '');
    setSentWithoutTracking(Boolean(ship.sent_without_tracking));
    if (ship.shipment_status) setShipmentStatus(ship.shipment_status);
    const savedShippedDate = ship.shippedDate || ship.shipped_at;
    const savedEstimatedDelivery = ship.estimatedDeliveryDate || ship.estimated_delivery;
    const savedShippingCost = ship.shippingCost ?? ship.shipping_cost;
    setShippedDate(savedShippedDate ? String(savedShippedDate).slice(0, 10) : '');
    setEstimatedDelivery(savedEstimatedDelivery ? String(savedEstimatedDelivery).slice(0, 10) : '');
    if (savedShippingCost !== undefined && savedShippingCost !== null) {
      setShippingCost(String(savedShippingCost));
    }
  };

  const openEditShipment = (idx: number) => {
    const ship = shipments[idx];
    if (!ship) return;
    resetShipmentForm();
    prefillFromShipment(ship);
    setEditingIdx(idx);
    setShowShipmentForm(true);
  };

  const openNewShipment = () => {
    resetShipmentForm();
    setEditingIdx(null);
    setShowShipmentForm(true);
  };

  // Fallback fetch only when the CRM row didn't include shipments
  const loadShipment = async () => {
    if (!orderUuid || !token || shipmentLoaded || orderShipments !== undefined) return;
    try {
      const res = await fetch(`/api/crm/orders/${encodeURIComponent(orderUuid)}/shipment`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json().catch(() => null);
      const rawData = payload?.data;
      const rawShipment = rawData?.shipment ?? rawData?.shipments ?? rawData?.attributes ?? rawData;
      const list: Shipment[] = Array.isArray(rawShipment)
        ? (rawShipment as Shipment[])
        : rawShipment && typeof rawShipment === 'object'
          ? [rawShipment as Shipment]
          : [];
      const normalized = normalizeShipments(list);
      setShipments(normalized);
      prefillFromShipment(normalized[0]);
    } catch {
      // no previous shipment; keep the form empty
    } finally {
      setShipmentLoaded(true);
    }
  };

  // Notify state
  const [notifying, setNotifying] = useState(false);
  const [notifyError, setNotifyError] = useState('');
  const [notifyNotice, setNotifyNotice] = useState('');
  const [savedSinceNotify, setSavedSinceNotify] = useState(false);
  const [showShipmentForm, setShowShipmentForm] = useState(false);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [localOrderStatus, setLocalOrderStatus] = useState((orderStatus || '').toLowerCase());
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState('');
  const [completeNotice, setCompleteNotice] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');

  useEffect(() => {
    if (orderShipments === undefined) return;
    const normalized = normalizeShipments(orderShipments);
    setShipments(normalized);
    if (!shipmentLoaded && normalized.length > 0) {
      prefillFromShipment(normalized[0]);
      setShipmentLoaded(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderShipments]);

  useEffect(() => {
    if (!opened || !orderUuid || !token) return;
    void loadHistory();
    void loadShipment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, orderUuid, token]);

  useEffect(() => {
    if (opened) setTab(initialTab);
  }, [opened, initialTab]);

  useEffect(() => {
    setLocalOrderStatus((orderStatus || '').toLowerCase());
  }, [orderStatus]);

  const canMarkShipped = localOrderStatus === 'paid';
  const isCompleted = localOrderStatus === 'complete';
  const latestShipment = shipments[0];
  const isSentWithoutTracking = Boolean(
    latestShipment?.sent_without_tracking
    && !(latestShipment.trackingLink || latestShipment.tracking_link),
  );

  const handleStatusChange = async (nextStatus: string | null) => {
    if (!nextStatus || !orderUuid || !token || nextStatus === localOrderStatus) return;
    setUpdatingStatus(true);
    setStatusError('');
    setCompleteNotice('');
    try {
      const res = await fetch(`/api/crm/orders/${encodeURIComponent(orderUuid)}/status`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(errorMessage(payload, `Request failed (${res.status})`));
      }
      setLocalOrderStatus(nextStatus);
      setCompleteNotice(`Order status set to ${nextStatus}.`);
      setSavedSinceNotify(true);
      onChanged?.({ status: nextStatus });
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Could not update order status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleMarkComplete = async () => {
    if (!orderUuid || !token) return;
    setCompleting(true);
    setCompleteError('');
    setCompleteNotice('');
    try {
      const res = await fetch(`/api/crm/orders/${encodeURIComponent(orderUuid)}/status`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ status: 'complete' }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(errorMessage(payload, `Request failed (${res.status})`));
      }
      setLocalOrderStatus('complete');
      setCompleteNotice('Order marked as complete.');
      setSavedSinceNotify(true);
      onChanged?.({ status: 'complete' });
    } catch (err) {
      setCompleteError(err instanceof Error ? err.message : 'Could not mark order as complete.');
    } finally {
      setCompleting(false);
    }
  };

  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  const handleSendMessage = async () => {
    const text = message.trim();
    if (!text) {
      setMessageError('Write a message first.');
      return;
    }
    setSending(true);
    setMessageError('');
    setMessageNotice('');
    try {
      const res = await fetch(`/api/crm/orders/${encodeURIComponent(orderUuid)}/inbox`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ message: text, draft }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(errorMessage(payload, `Request failed (${res.status})`));
      }
      setMessage('');
      setMessageNotice(draft ? 'Draft saved.' : 'Message sent to the buyer.');
      void loadHistory();
    } catch (err) {
      setMessageError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const handleSaveShipment = async () => {
    setSavingShipment(true);
    setShipmentError('');
    setShipmentNotice('');
    try {
      const res = await fetch(`/api/crm/orders/${encodeURIComponent(orderUuid)}/shipment`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          data: {
            ...(editingIdx !== null && shipments[editingIdx]?.id !== undefined ? { id: shipments[editingIdx]?.id } : {}),
            ...(editingIdx !== null && shipments[editingIdx]?.documentId ? { documentId: shipments[editingIdx]?.documentId } : {}),
            ...(editingIdx !== null && shipments[editingIdx]?.uuid ? { uuid: shipments[editingIdx]?.uuid } : {}),
            carrier,
            trackingCode,
            trackingLink,
            sent_without_tracking: sentWithoutTracking,
            shipment_status: shipmentStatus,
            mark_order_shipped: markShipped,
            shippedDate: shippedDate || undefined,
            estimatedDeliveryDate: estimatedDelivery || undefined,
            shippingCost: shippingCost || undefined,
          },
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(errorMessage(payload, `Request failed (${res.status})`));
      }
      setShipmentNotice(
        markShipped
          ? 'Shipping saved and order marked as shipped.'
          : 'Shipping information saved.'
      );
      // Reflect the saved shipment immediately (switch to the history view)
      const existing = editingIdx !== null ? shipments[editingIdx] : undefined;
      const saved: Shipment = {
        ...(existing || {}),
        carrier,
        trackingCode,
        trackingLink,
        sent_without_tracking: sentWithoutTracking,
        shipment_status: shipmentStatus,
        shippedDate: shippedDate || undefined,
        estimatedDeliveryDate: estimatedDelivery || undefined,
        shippingCost: shippingCost || undefined,
      };
      const nextShipments = (() => {
        if (editingIdx !== null && shipments[editingIdx]) {
          return shipments.map((item, i) => (i === editingIdx ? saved : item));
        }
        return [saved, ...shipments];
      })();
      setShipments(nextShipments);
      setShipmentLoaded(true);
      setShowShipmentForm(false);
      setEditingIdx(null);
      if (markShipped) setLocalOrderStatus('shipped');
      setSavedSinceNotify(true);
      onChanged?.({
        ...(markShipped ? { status: 'shipped' } : {}),
        shipments: nextShipments,
      });
    } catch (err) {
      setShipmentError(err instanceof Error ? err.message : 'Could not save shipping info.');
    } finally {
      setSavingShipment(false);
    }
  };

  const [updatingShipmentIdx, setUpdatingShipmentIdx] = useState<number | null>(null);

  const handleShipmentStatus = async (idx: number, nextStatus: string) => {
    const ship = shipments[idx];
    if (!ship) return;
    setUpdatingShipmentIdx(idx);
    setShipmentError('');
    try {
      const res = await fetch(`/api/crm/orders/${encodeURIComponent(orderUuid)}/shipment`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          data: {
            ...(ship.id !== undefined ? { id: ship.id } : {}),
            ...(ship.documentId ? { documentId: ship.documentId } : {}),
            ...(ship.uuid ? { uuid: ship.uuid } : {}),
            carrier: ship.carrier,
            trackingCode: ship.trackingCode || ship.tracking_code,
            trackingLink: ship.trackingLink || ship.tracking_link,
            sent_without_tracking: ship.sent_without_tracking,
            shipment_status: nextStatus,
            shippedDate: ship.shippedDate || ship.shipped_at,
            estimatedDeliveryDate: ship.estimatedDeliveryDate || ship.estimated_delivery,
            shippingCost: ship.shippingCost ?? ship.shipping_cost,
          },
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(errorMessage(payload, `Request failed (${res.status})`));
      }
      const nextShipments = shipments.map((item, i) => (i === idx ? { ...item, shipment_status: nextStatus } : item));
      setShipments(nextShipments);
      setSavedSinceNotify(true);
      onChanged?.({ shipments: nextShipments });
    } catch (err) {
      setShipmentError(err instanceof Error ? err.message : 'Could not update shipping status.');
    } finally {
      setUpdatingShipmentIdx(null);
    }
  };

  const handleNotify = async () => {
    setNotifying(true);
    setNotifyError('');
    setNotifyNotice('');
    try {
      const res = await fetch(`/api/crm/orders/${encodeURIComponent(orderUuid)}/notify`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sent_without_tracking: isSentWithoutTracking,
          tracking_link: latestShipment?.trackingLink || latestShipment?.tracking_link || '',
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(errorMessage(payload, `Request failed (${res.status})`));
      }
      setNotifyNotice('Buyer notified by email.');
      setSavedSinceNotify(false);
    } catch (err) {
      setNotifyError(err instanceof Error ? err.message : 'Could not notify buyer.');
    } finally {
      setNotifying(false);
    }
  };

  const shipmentFormFields = (
    <>
      <Group grow>
        <TextInput
          label="Carrier"
          placeholder="USPS, UPS, DHL…"
          value={carrier}
          onChange={(e) => setCarrier(e.currentTarget.value)}
        />
        <Select
          label="Tracking state"
          value={shipmentStatus}
          onChange={(value) => setShipmentStatus(value || 'in_transit')}
          data={SHIPMENT_STATUSES.map((s) => ({ value: s, label: s.replace(/_/g, ' ') }))}
          allowDeselect={false}
          comboboxProps={{ withinPortal: true }}
        />
      </Group>
      <TextInput
        label="Tracking code"
        placeholder="9400…"
        value={trackingCode}
        onChange={(e) => setTrackingCode(e.currentTarget.value)}
      />
      <TextInput
        label="Tracking link"
        placeholder="https://…"
        value={trackingLink}
        onChange={(e) => setTrackingLink(e.currentTarget.value)}
      />
      <Group grow>
        <TextInput
          label="Shipped date"
          type="date"
          value={shippedDate}
          onChange={(e) => setShippedDate(e.currentTarget.value)}
        />
        <TextInput
          label="Estimated delivery"
          type="date"
          value={estimatedDelivery}
          onChange={(e) => setEstimatedDelivery(e.currentTarget.value)}
        />
      </Group>
      <TextInput
        label="Shipping cost"
        placeholder="0.00"
        value={shippingCost}
        onChange={(e) => setShippingCost(e.currentTarget.value)}
      />
      <Checkbox
        label={canMarkShipped ? 'Mark order as shipped (paid → shipped)' : 'Mark order as shipped (only available while order is paid)'}
        checked={markShipped}
        disabled={!canMarkShipped}
        onChange={(e) => setMarkShipped(e.currentTarget.checked)}
      />
      <Checkbox
        label="Sent without tracking"
        description="Use this when the parcel went out without a tracking link, so the API can send the right buyer update."
        checked={sentWithoutTracking}
        onChange={(e) => setSentWithoutTracking(e.currentTarget.checked)}
      />
      {shipmentError && <Text size="xs" c="red">{shipmentError}</Text>}
      {shipmentNotice && <Text size="xs" c="teal">{shipmentNotice}</Text>}
      <Group justify="flex-end">
        <Button loading={savingShipment} onClick={handleSaveShipment}>
          Save shipping
        </Button>
      </Group>
    </>
  );

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size={isMobile ? '100%' : 560}
      title={
        <Stack gap={2}>
          <Text fw={700}>Order actions</Text>
          <Text size="xs" c="dimmed">{buyerEmail || orderUuid}</Text>
        </Stack>
      }
      radius={isMobile ? 0 : 'md'}
    >
      <Paper withBorder radius="md" p="sm" mb="md" style={{ borderColor: markketColors.neutral.lightGray }}>
        <Stack gap="xs">
          <Group justify="space-between" align="center">
            <Text size="sm" fw={700}>Order status</Text>
            <Badge variant="light" color={localOrderStatus === 'shipped' ? 'teal' : 'blue'}>
              {localOrderStatus || 'unknown'}
            </Badge>
          </Group>
          <Select
            aria-label="Order status"
            value={localOrderStatus || null}
            onChange={(value) => void handleStatusChange(value)}
            data={ORDER_STATUSES.map((s) => ({ value: s, label: s }))}
            disabled={updatingStatus}
            allowDeselect={false}
            comboboxProps={{ withinPortal: true }}
          />
          {statusError && <Text size="xs" c="red">{statusError}</Text>}
        </Stack>
      </Paper>

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="message" leftSection={<IconMessage size={14} />}>Message</Tabs.Tab>
          <Tabs.Tab value="shipment" leftSection={<IconPackage size={14} />}>Shipping</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="message">
          <Stack gap="sm">
            {historyLoading ? (
              <Group justify="center" py="xs"><Loader size="xs" /></Group>
            ) : history.length > 0 ? (
              <Stack gap="xs">
                {history.map((item, index) => {
                  const outgoing = (item.direction || '').toLowerCase() === 'outgoing';
                  const attachments = Array.isArray(item.attachments) ? item.attachments : [];
                  return (
                    <Paper
                      key={item.id || item.documentId || index}
                      withBorder
                      radius="lg"
                      p="sm"
                      style={{
                        borderColor: markketColors.neutral.lightGray,
                        background: outgoing ? markketColors.sections.shop.light : markketColors.neutral.offWhite,
                      }}
                    >
                      <Stack gap={4}>
                        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                          <Badge size="xs" radius="xl" variant="light" color={outgoing ? 'blue' : 'gray'}>
                            {outgoing ? 'Store' : 'Buyer'}
                          </Badge>
                          <Text size="xs" c="dimmed">{formatWhen(item.createdAt)}</Text>
                        </Group>
                        {item.message && (
                          <Text size="sm" style={{ whiteSpace: 'pre-wrap', color: markketColors.neutral.charcoal }}>
                            {item.message}
                          </Text>
                        )}
                        {attachments.length > 0 && (
                          <Stack gap={2}>
                            {attachments.map((att, i) => att.url ? (
                              <Anchor
                                key={att.id || i}
                                href={att.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                size="xs"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                              >
                                <IconPaperclip size={12} />
                                {att.name || att.alternativeText || 'Attachment'}
                              </Anchor>
                            ) : null)}
                          </Stack>
                        )}
                      </Stack>
                    </Paper>
                  );
                })}
              </Stack>
            ) : (
              <Text size="xs" c="dimmed">No messages for this order yet.</Text>
            )}

            <Box pt="xs" style={{ borderTop: `1px solid ${markketColors.neutral.lightGray}` }}>
              <Text size="sm" c="dimmed" mb="xs">
                Send the buyer a message about this order. Save as a draft to finish later.
              </Text>
            </Box>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.currentTarget.value)}
              placeholder="e.g. USPS 9400… — your order is on its way"
              minRows={4}
              autosize
              disabled={sending}
            />
            {messageError && <Text size="xs" c="red">{messageError}</Text>}
            {messageNotice && <Text size="xs" c="teal">{messageNotice}</Text>}
            <Group justify="space-between">
              <Badge
                variant={draft ? 'filled' : 'light'}
                color="gray"
                style={{ cursor: 'pointer' }}
                onClick={() => setDraft((d) => !d)}
              >
                {draft ? 'Draft — click to send' : 'Send now — click for draft'}
              </Badge>
              <Button
                leftSection={<IconSend size={14} />}
                loading={sending}
                disabled={!message.trim()}
                onClick={handleSendMessage}
              >
                {draft ? 'Save draft' : 'Send message'}
              </Button>
            </Group>
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="shipment">
          <Stack gap="md">
            {shipments.length > 0 ? (
              <>
                <Stack gap="xs">
                  <Text size="xs" fw={700} tt="uppercase" c="dimmed" style={{ letterSpacing: '0.08em' }}>
                    {shipments.length === 1 ? 'Shipping' : `Shipping history (${shipments.length})`}
                  </Text>
                  {shipments.map((ship, idx) => {
                    const sCarrier = ship.carrier || '';
                    const sCode = ship.trackingCode || ship.tracking_code || '';
                    const sLink = ship.trackingLink || ship.tracking_link || '';
                    const sStatus = ship.shipment_status || '';
                    const shippedAt = ship.shippedDate || ship.shipped_at;
                    const estimatedDeliveryAt = ship.estimatedDeliveryDate || ship.estimated_delivery;
                    const sShipped = shippedAt ? String(shippedAt).slice(0, 10) : '';
                    const sEta = estimatedDeliveryAt ? String(estimatedDeliveryAt).slice(0, 10) : '';
                    const sCost = ship.shippingCost ?? ship.shipping_cost;
                    return (
                      <Paper
                        key={idx}
                        withBorder
                        radius="lg"
                        p="sm"
                        style={{ borderColor: markketColors.neutral.lightGray, background: markketColors.neutral.offWhite }}
                      >
                        <Stack gap={2}>
                          <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                            <Menu position="bottom-start" withinPortal>
                              <Menu.Target>
                                <Badge
                                  size="xs"
                                  radius="xl"
                                  variant="light"
                                  color={sStatus === 'delivered' ? 'green' : sStatus === 'returned' ? 'red' : 'blue'}
                                  style={{ cursor: idx === 0 ? 'pointer' : 'default' }}
                                  title={idx === 0 ? 'Change shipment status' : undefined}
                                >
                                  {updatingShipmentIdx === idx ? 'saving…' : (sStatus || 'saved')}
                                </Badge>
                              </Menu.Target>
                              {idx === 0 && (
                                <Menu.Dropdown>
                                  <Menu.Label>Shipment status</Menu.Label>
                                  {SHIPMENT_STATUSES.map((option) => (
                                    <Menu.Item
                                      key={option}
                                      disabled={option === sStatus || updatingShipmentIdx === idx}
                                      onClick={() => void handleShipmentStatus(idx, option)}
                                    >
                                      {option.replace(/_/g, ' ')}
                                    </Menu.Item>
                                  ))}
                                </Menu.Dropdown>
                              )}
                            </Menu>
                            <Group gap={6} wrap="nowrap" align="center">
                              {sShipped && <Text size="xs" c="dimmed">Shipped {sShipped}</Text>}
                              {idx === 0 && (
                                <ActionIcon
                                  variant="subtle"
                                  color="blue"
                                  size="sm"
                                  radius="xl"
                                  aria-label="Edit shipment"
                                  title="Edit shipment"
                                  onClick={() => openEditShipment(0)}
                                >
                                  <IconPencil size={14} />
                                </ActionIcon>
                              )}
                            </Group>
                          </Group>
                          {(sCarrier || sCode) && (
                            <Text size="sm" c="#33373E">
                              <b>{sCarrier}</b>{sCarrier && sCode ? ' · ' : ''}{sCode}
                            </Text>
                          )}
                          {sLink && (
                            <Anchor href={sLink} target="_blank" rel="noopener noreferrer" size="xs">
                              {sLink}
                            </Anchor>
                          )}
                          <Group gap="md">
                            {sEta && <Text size="xs" c="dimmed">ETA {sEta}</Text>}
                            {sCost !== undefined && sCost !== null && sCost !== '' && (
                              <Text size="xs" c="dimmed">Cost {String(sCost)}</Text>
                            )}
                          </Group>
                        </Stack>
                      </Paper>
                    );
                  })}
                </Stack>

                <Stack gap="xs">
                  {savedSinceNotify ? (
                    <Alert color="teal" variant="light" title="Shipping saved">
                      {isSentWithoutTracking
                        ? 'This shipment was sent without tracking. Send the buyer a shipping update?'
                        : 'Order shipping was updated. Let the buyer know about the latest details?'}
                    </Alert>
                  ) : (
                    <Alert color="blue" variant="light" title="No changes since last email">
                      Send the last shipping email again if the buyer says they missed it.
                    </Alert>
                  )}
                  {notifyError && <Text size="xs" c="red">{notifyError}</Text>}
                  {notifyNotice && <Text size="xs" c="teal">{notifyNotice}</Text>}
                  <Button
                    loading={notifying}
                    leftSection={<IconBell size={14} />}
                    variant={savedSinceNotify ? 'filled' : 'light'}
                    onClick={handleNotify}
                  >
                    {savedSinceNotify
                      ? (isSentWithoutTracking ? 'Send shipping update' : 'Notify buyer')
                      : 'Resend last email'}
                  </Button>
                </Stack>

                {!isCompleted && (
                  <Box pt="md" style={{ borderTop: `1px solid ${markketColors.neutral.lightGray}` }}>
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Text size="xs" c="dimmed">Delivered or done? Close this order.</Text>
                      <Button
                        size="xs"
                        variant="light"
                        color="green"
                        loading={completing}
                        onClick={() => void handleMarkComplete()}
                      >
                        Mark order complete
                      </Button>
                    </Group>
                    {completeError && <Text size="xs" c="red" mt={4}>{completeError}</Text>}
                    {completeNotice && <Text size="xs" c="teal" mt={4}>{completeNotice}</Text>}
                  </Box>
                )}

                <Box pt="md" style={{ borderTop: `1px solid ${markketColors.neutral.lightGray}` }}>
                  <Text size="xs" fw={700} tt="uppercase" c="dimmed" mb="xs" style={{ letterSpacing: '0.08em' }}>
                    {showShipmentForm ? (editingIdx !== null ? 'Editing shipment' : 'New shipment') : 'Manage shipments'}
                  </Text>
                  <Group gap="xs" wrap="wrap">
                    <Button
                      variant="subtle"
                      size="xs"
                      leftSection={<IconPackage size={14} />}
                      onClick={() => {
                        if (showShipmentForm && editingIdx === null) {
                          setShowShipmentForm(false);
                        } else {
                          openNewShipment();
                        }
                      }}
                    >
                      {showShipmentForm && editingIdx === null ? 'Close new shipment' : 'Add new shipment'}
                    </Button>
                  </Group>
                  {showShipmentForm && (
                    <Stack gap="sm" mt="sm">
                      {shipmentFormFields}
                    </Stack>
                  )}
                </Box>
              </>
            ) : (
              <>
                {!isCompleted && (
                  <Alert color="blue" variant="light" title="Digital or already handled?">
                    <Stack gap="xs">
                      <Text size="sm">
                        Skip shipping and mark this order as <b>complete</b>.
                      </Text>
                      {completeError && <Text size="xs" c="red">{completeError}</Text>}
                      {completeNotice && <Text size="xs" c="teal">{completeNotice}</Text>}
                      <Button
                        size="xs"
                        variant="filled"
                        loading={completing}
                        onClick={() => void handleMarkComplete()}
                        style={{ alignSelf: 'flex-start' }}
                      >
                        Mark order complete
                      </Button>
                    </Stack>
                  </Alert>
                )}
                {isCompleted ? (
                  <Alert color="green" variant="light" title="Order complete">
                    This order is marked as complete. You can still add shipping details below if needed.
                  </Alert>
                ) : (
                  <Text size="sm" c="dimmed">
                    Or add tracking details. Marking the order as shipped also moves it to <b>shipped</b>.
                  </Text>
                )}
                <Stack gap="sm">
                  {shipmentFormFields}
                </Stack>
              </>
            )}
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </Drawer>
  );
}

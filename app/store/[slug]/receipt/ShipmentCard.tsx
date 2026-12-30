'use client';

import { useEffect, useState } from 'react';
import { Anchor, Badge, Card, Group, Stack, Text, Title } from '@mantine/core';
import { IconPackage, IconTruck } from '@tabler/icons-react';
import { markketplace } from '@/markket/config';
import { markketColors } from '@/markket/colors.config';

type Shipment = {
  carrier?: string;
  trackingCode?: string;
  tracking_code?: string;
  trackingLink?: string;
  tracking_link?: string;
  shipment_status?: string;
  shippedDate?: string;
  estimatedDeliveryDate?: string;
  shippingCost?: number | string;
  sent_without_tracking?: boolean;
  shipped_at?: string;
  estimated_delivery?: string;
  shipping_cost?: number | string;
  attributes?: Shipment;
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
    || ship.sent_without_tracking
    || ship.shipped_at
    || ship.estimated_delivery,
  );
}

function normalize(list: unknown): Shipment[] {
  const raw = Array.isArray(list) ? list : list ? [list] : [];
  return raw
    .filter((item): item is Shipment => Boolean(item) && typeof item === 'object')
    .map((item) => (item.attributes ? item.attributes : item))
    .filter(hasShipmentData);
}

function formatDate(value?: string) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Buyer-facing tracking info for the receipt — public endpoint by order uuid. */
export default function ShipmentCard({ orderUuid }: { orderUuid: string }) {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderUuid) return;
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(new URL(`/api/orders/${encodeURIComponent(orderUuid)}/shipment`, markketplace.api), {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });
        if (!res.ok) return;
        const payload = await res.json().catch(() => null);
        const data = payload?.data;
        const list = data?.shipment ?? data?.shipments ?? data?.attributes ?? data;
        if (!cancelled) setShipments(normalize(list));
      } catch {
        // no shipment yet
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [orderUuid]);

  if (loading || shipments.length === 0) return null;

  // Latest first for the buyer
  const latest = shipments[0];
  const carrier = latest.carrier || '';
  const code = latest.trackingCode || latest.tracking_code || '';
  const link = latest.trackingLink || latest.tracking_link || '';
  const status = latest.shipment_status || '';
  const shipped = formatDate(latest.shippedDate || latest.shipped_at);
  const eta = formatDate(latest.estimatedDeliveryDate || latest.estimated_delivery);

  return (
    <Card withBorder radius="xl" p="lg">
      <Stack gap="sm">
        <Group gap="sm">
          <IconTruck size={20} color={markketColors.sections.shop.main} />
          <Title order={3} size="h4">Shipping</Title>
          {status && (
            <Badge radius="xl" variant="light" color="blue" ml="auto">
              {status.replace(/_/g, ' ')}
            </Badge>
          )}
        </Group>

        <Stack gap={4}>
          {(carrier || code) && (
            <Group gap={6}>
              <IconPackage size={14} color={markketColors.neutral.mediumGray} />
              <Text size="sm" c={markketColors.neutral.charcoal}>
                {carrier}{carrier && code ? ' · ' : ''}{code}
              </Text>
            </Group>
          )}
          {link && (
            <Anchor href={link} target="_blank" rel="noopener noreferrer" size="sm">
              Track shipment
            </Anchor>
          )}
          {!link && latest.sent_without_tracking && (
            <Text size="sm" c="dimmed">
              Your order is on its way; this shipment doesn’t include a tracking link.
            </Text>
          )}
          <Group gap="lg">
            {shipped && <Text size="xs" c="dimmed">Shipped {shipped}</Text>}
            {eta && <Text size="xs" c="dimmed">Estimated delivery {eta}</Text>}
          </Group>
        </Stack>
      </Stack>
    </Card>
  );
}

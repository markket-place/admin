"use client";

import { use, useEffect, useRef, useState } from "react";
import { strapiClient } from "@/markket/api.strapi";
import { Store } from "@/markket/store";
import SubscriptionModal from "./SubscriptionModal";
import InboxMessageCard from "./InboxMessageCard";
import ShipmentCard from "./ShipmentCard";
import DownloadsCard from "./DownloadsCard";
import { markketplace } from "@/markket/config";
import { getOrder, getOrderUuid, clearOrderUuid } from "@/markket/api.orders";
import type { Order } from "@/markket/order";
import { Badge, Button, Card, Divider, Group, Loader, Stack, Text, TextInput, Title } from "@mantine/core";

interface ReceiptPageProps {
  params: Promise<{ slug: string }>;
}

export default function ReceiptPage({ params }: ReceiptPageProps) {
  const { slug } = use(params);
  const [openModal, setOpenModal] = useState(false);
  const [openErrorModal, setOpenErrorModal] = useState(false);
  const [store, setStore] = useState<Store | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasSessionId, setHasSessionId] = useState(false);
  const storeDocIdRef = useRef<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const storeResponse = await strapiClient.getStore(slug);
        const storeItem = storeResponse?.data?.[0] ?? null;
        setStore(storeItem);
        storeDocIdRef.current = storeItem?.documentId ?? null;

        const urlParams = new URLSearchParams(window.location.search);
        const orderUuid = urlParams.get("order_id") || (storeItem?.documentId ? getOrderUuid(storeItem.documentId) : null);
        setHasSessionId(Boolean(urlParams.get("session_id")));

        if (orderUuid) {
          const orderData = await getOrder(orderUuid);
          setOrder(orderData);
        }
      } catch (error) {
        console.error("Error fetching receipt data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [slug]);

  const orderUuid = order?.uuid;
  const orderStatus = (order?.order_status || '').toLowerCase();
  // API statuses: open, pending, paid, complete, refunded, shipped, invalid, suspicious, refuted
  const isSettled = ['paid', 'complete', 'shipped'].includes(orderStatus);
  const isPending = !!orderUuid && (orderStatus === '' || orderStatus === 'open' || orderStatus === 'pending');

  // The Stripe webhook may land after the redirect — poll while payment is still settling.
  // A return with session_id means payment started; no session_id means the buyer backed out.
  useEffect(() => {
    if (!isPending || !orderUuid || !hasSessionId) return;
    let attempts = 0;
    const interval = setInterval(async () => {
      attempts += 1;
      try {
        const fresh = await getOrder(orderUuid);
        setOrder(fresh);
      } catch {
        // keep showing last known state
      }
      if (attempts >= 10) clearInterval(interval);
    }, 3000);
    return () => clearInterval(interval);
  }, [isPending, orderUuid, hasSessionId]);

  // Only forget the cart once payment is confirmed
  useEffect(() => {
    if (isSettled && storeDocIdRef.current) clearOrderUuid(storeDocIdRef.current);
  }, [isSettled]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader />
      </div>
    );
  }

  const details = order?.details || [];
  const total = order?.amount ?? details.reduce((s, d) => s + d.total_price, 0);

  const statusView = orderStatus === 'paid'
    ? { icon: '✓', iconBg: 'bg-green-50', color: 'green', title: 'Order Confirmed', subtitle: 'Thank you for your purchase' }
    : orderStatus === 'shipped'
      ? { icon: '📦', iconBg: 'bg-green-50', color: 'green', title: 'Order Shipped', subtitle: 'Your order is on its way' }
      : orderStatus === 'complete'
        ? { icon: '✓', iconBg: 'bg-green-50', color: 'green', title: 'Order Complete', subtitle: 'Thank you for your purchase' }
        : isPending
          ? { icon: '⏳', iconBg: 'bg-yellow-50', color: 'yellow', title: 'Confirming your payment', subtitle: 'This usually takes a few seconds — this page updates automatically' }
          : orderStatus === 'refunded' || orderStatus === 'refuted'
            ? { icon: '↩', iconBg: 'bg-gray-100', color: 'gray', title: 'Order refunded', subtitle: 'This order has been refunded' }
            : orderStatus === 'invalid' || orderStatus === 'suspicious'
              ? { icon: '✕', iconBg: 'bg-red-50', color: 'red', title: 'Payment not completed', subtitle: 'This order could not be processed' }
              : orderStatus === 'canceled' || orderStatus === 'cancelled'
                ? { icon: '↩', iconBg: 'bg-gray-100', color: 'gray', title: 'Payment canceled', subtitle: 'Your cart is still saved — you can try again anytime' }
                : isPending && !hasSessionId
                  ? { icon: '🧾', iconBg: 'bg-gray-100', color: 'gray', title: 'Payment not started', subtitle: 'Your cart is still saved — you can try again anytime' }
                  : { icon: '🧾', iconBg: 'bg-gray-100', color: 'gray', title: order?.order_status ? `Order ${order.order_status}` : 'Order details', subtitle: 'Here is your order summary' };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Stack gap="xl">

        {/* Hero */}
        <div className="text-center">
          <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${statusView.iconBg} text-3xl`}>
            {statusView.icon}
          </div>
          <Title order={1} mb={4}>{statusView.title}</Title>
          <Text c="dimmed" size="lg">
            {store?.title || store?.slug} · {statusView.subtitle}
          </Text>
        </div>

        {/* Order card */}
        {order && (
          <Card withBorder radius="xl" p="lg" shadow="sm">
            <Stack gap="md">
              <Group justify="space-between" align="center">
                <Text fw={700} size="lg">Order summary</Text>
                <Badge radius="xl" color={statusView.color} variant="light">
                  {order.order_status || 'pending'}
                </Badge>
              </Group>

              <Divider />

              <Stack gap="sm">
                {details.map((d, i) => (
                  <Group key={i} justify="space-between" align="flex-start">
                    <div>
                      <Text size="sm" fw={500}>{d.name}</Text>
                      {d.short_description && (
                        <Text size="xs" c="dimmed">{d.short_description}</Text>
                      )}
                      <Text size="xs" c="dimmed">Qty {d.quantity} × {d.currency} {Number(d.unit_price).toFixed(2)}</Text>
                    </div>
                    <Text size="sm" fw={600}>{d.currency} {Number(d.total_price).toFixed(2)}</Text>
                  </Group>
                ))}
              </Stack>

              <Divider />

              <Group justify="space-between">
                <Text fw={700}>Total</Text>
                <Text fw={800} size="xl">{order.currency} {Number(total).toFixed(2)}</Text>
              </Group>

              <Text size="xs" c="dimmed">
                Order reference: <code>{order.uuid}</code>
              </Text>
            </Stack>
          </Card>
        )}

        {/* Digital downloads / links */}
        {order && Array.isArray(order.downloads) && order.downloads.length > 0 && (
          <DownloadsCard downloads={order.downloads} storeTitle={store?.title || store?.slug} />
        )}

        {/* Shipping / tracking */}
        {order?.uuid && (
          <ShipmentCard orderUuid={order.uuid} />
        )}

        {/* Message the store about this order */}
        {order?.uuid && (
          <InboxMessageCard
            orderUuid={order.uuid}
            storeTitle={store?.title || store?.slug}
          />
        )}

        {/* Platform support */}
        {order?.uuid && (
          <Text size="xs" c="dimmed" ta="center">
            Order issues or platform help? Email{" "}
            <a
              href={`mailto:support@markket.place?subject=${encodeURIComponent(`Order ${order.uuid}`)}&body=${encodeURIComponent(`Order ID: ${order.uuid}\nStore: ${store?.slug || slug}\n\n`)}`}
              style={{ color: "inherit", textDecoration: "underline" }}
            >
              support@markket.place
            </a>{" "}
            with your order ID <code>{order.uuid}</code>.
          </Text>
        )}

        {/* Newsletter */}
        {store && (
          <Card withBorder radius="xl" p="lg">
            <Stack gap="sm">
              <Title order={3} size="h4">Stay in the loop</Title>
              <Text size="sm" c="dimmed">
                Subscribe to {store.title || store.slug}&apos;s newsletter for updates and offers.
              </Text>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const email = (e.currentTarget.elements.namedItem("email") as HTMLInputElement).value;
                  try {
                    const res = await fetch(new URL("/api/subscribers", markketplace.api), {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        data: {
                          email,
                          stores: [store.documentId]
                        }
                      }),
                    });
                    if (!res.ok) throw new Error();
                    (e.target as HTMLFormElement).reset();
                    setOpenModal(true);
                  } catch {
                    setOpenErrorModal(true);
                  }
                }}
              >
                <Group gap="sm" align="flex-end">
                  <TextInput
                    name="email"
                    type="email"
                    required
                    placeholder="your@email.com"
                    style={{ flex: 1 }}
                  />
                  <Button type="submit" variant="filled">Subscribe</Button>
                </Group>
              </form>
            </Stack>
          </Card>
        )}

        <Group justify="center">
          {(orderStatus === 'invalid' || orderStatus === 'suspicious' || ((orderStatus === 'canceled' || orderStatus === 'cancelled') && details.length > 0)) && (
            <Button component="a" href={`/${slug}/checkout`} variant="filled" color="dark">
              Try payment again
            </Button>
          )}
          <Button component="a" href={`/${slug}/products`} variant="light">
            Continue shopping
          </Button>
        </Group>

      </Stack>

      {openModal && (
        <div className="fixed inset-0 bg-gray-800 bg-opacity-70 flex justify-center items-center z-50">
          <SubscriptionModal onClose={() => setOpenModal(false)} />
        </div>
      )}
      {openErrorModal && (
        <div className="fixed inset-0 bg-gray-800 bg-opacity-70 flex justify-center items-center z-50">
          <SubscriptionModal error title="Error" message1="Something went wrong." message2="Please try again later." buttonText="Close" onClose={() => setOpenErrorModal(false)} />
        </div>
      )}
    </div>
  );
}

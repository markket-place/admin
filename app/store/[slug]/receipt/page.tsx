"use client";

import { use, useEffect, useState } from "react";
import { strapiClient } from "@/markket/api.strapi";
import { Store } from "@/markket/store";
import SubscriptionModal from "./SubscriptionModal";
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

  useEffect(() => {
    async function fetchData() {
      try {
        const storeResponse = await strapiClient.getStore(slug);
        const storeItem = storeResponse?.data?.[0] ?? null;
        setStore(storeItem);

        const urlParams = new URLSearchParams(window.location.search);
        const orderUuid = urlParams.get("order_id") || (storeItem?.documentId ? getOrderUuid(storeItem.documentId) : null);

        if (orderUuid) {
          const orderData = await getOrder(orderUuid);
          setOrder(orderData);
          if (storeItem?.documentId) clearOrderUuid(storeItem.documentId);
        }
      } catch (error) {
        console.error("Error fetching receipt data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader />
      </div>
    );
  }

  const details = order?.details || [];
  const total = order?.amount ?? details.reduce((s, d) => s + d.total_price, 0);
  const statusColor = order?.order_status === 'paid' ? 'green' : order?.order_status === 'pending' ? 'yellow' : 'gray';

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Stack gap="xl">

        {/* Hero */}
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-3xl">
            ✓
          </div>
          <Title order={1} mb={4}>
            Order {order?.order_status === 'paid' ? 'Confirmed' : order?.order_status}</Title>
          <Text c="dimmed" size="lg">
            {store?.title || store?.slug} · Thank you for your purchase
          </Text>
        </div>

        {/* Order card */}
        {order && (
          <Card withBorder radius="xl" p="lg" shadow="sm">
            <Stack gap="md">
              <Group justify="space-between" align="center">
                <Text fw={700} size="lg">Order summary</Text>
                <Badge radius="xl" color={statusColor} variant="light">
                  {order.order_status || 'confirmed'}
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
                    const res = await fetch(new URL("/api/subscribers/subscribe", markketplace.api), {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ data: { Email: email, stores: [store.documentId] } }),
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

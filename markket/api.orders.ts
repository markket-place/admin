import { markketplace } from '@/markket/config';
import type { Order, OrderDetail, OrderResponse, AvailabilityIssue } from '@/markket/order';

/** 400 from POST /api/orders/:uuid/stripe-link when items are no longer purchasable */
export class AvailabilityCheckError extends Error {
  issues: AvailabilityIssue[];

  constructor(issues: AvailabilityIssue[]) {
    super(issues.map((i) => i.ui_message).join(' ') || 'Some items are no longer available.');
    this.name = 'AvailabilityCheckError';
    this.issues = issues;
  }
}

function apiUrl(path: string): string {
  return `${markketplace.api}${path}`;
}

export const ORDER_CART_EVENT = 'markket:cart-updated';

function emitCartUpdate(storeDocumentId: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ORDER_CART_EVENT, { detail: { storeDocumentId } }));
}

export function orderStorageKey(storeDocumentId: string): string {
  return `markket:store:${storeDocumentId}:cart`;
}

export function getOrderUuid(storeDocumentId: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(orderStorageKey(storeDocumentId));
  } catch {
    return null;
  }
}

export function setOrderUuid(storeDocumentId: string, uuid: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(orderStorageKey(storeDocumentId), uuid);
  } catch {
    // ignore storage errors
  }
  emitCartUpdate(storeDocumentId);
}

export function clearOrderUuid(storeDocumentId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(orderStorageKey(storeDocumentId));
  } catch {
    // ignore storage errors
  }
  emitCartUpdate(storeDocumentId);
}

/** POST /api/orders — creates an empty order, returns the uuid */
export async function createOrder(storeDocumentId: string, currency = 'USD'): Promise<string> {
  const res = await fetch(apiUrl('/api/orders'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ store: storeDocumentId, currency, amount: 0, details: [] }),
  });

  if (!res.ok) {
    throw new Error(`Failed to create order: ${res.status}`);
  }

  const json: OrderResponse = await res.json();
  const uuid = json?.data?.uuid;

  if (!uuid) {
    throw new Error('Order created but no uuid returned');
  }

  return uuid;
}

/** PUT /api/orders/:uuid — updates order amount, billing_type, and details[] */
export async function updateOrder(
  uuid: string,
  amount: number,
  currency: string,
  billingType: string,
  details: OrderDetail[],
): Promise<Order> {
  const res = await fetch(apiUrl(`/api/orders/${uuid}`), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      data: { amount, currency, billing_type: billingType, details },
    }),
  });

  if (!res.ok) {
    throw new Error(`Failed to update order: ${res.status}`);
  }

  const json: OrderResponse = await res.json();
  return json.data;
}

/** GET /api/orders/:uuid?populate[]=details */
export async function getOrder(uuid: string): Promise<Order> {
  const res = await fetch(apiUrl(`/api/orders/${uuid}?populate[]=details`), {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch order: ${res.status}`);
  }

  const json: OrderResponse = await res.json();
  return json.data;
}

/** POST /api/orders/:uuid/stripe-link — returns a Stripe checkout URL */
export async function createOrderStripeLink(uuid: string, redirectUrl: string): Promise<string> {
  const res = await fetch(apiUrl(`/api/orders/${uuid}/stripe-link`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ redirect_to_url: redirectUrl }),
  });

  if (!res.ok) {
    if (res.status === 400) {
      const body = await res.json().catch(() => null);
      const error = body?.error;
      if (error?.details?.code === 'AVAILABILITY_CHECK_FAILED') {
        throw new AvailabilityCheckError(error.details.issues || []);
      }
      if (error?.message || typeof error === 'string') {
        throw new Error(error?.message || error);
      }
    }
    throw new Error(`Failed to create stripe link: ${res.status}`);
  }

  const json = await res.json();
  const url = json?.url || json?.data?.url || json?.data?.result?.url;

  if (!url) {
    throw new Error('No checkout URL in stripe-link response');
  }

  return url;
}

import { NextRequest, NextResponse } from 'next/server';
import { markketplace } from '@/markket/config';
import { readBearerToken } from '@/app/api/tienda/_helpers';

export const fetchCache = 'force-no-store';

type ShipmentPayload = {
  data?: ShipmentPayload;
  id?: number | string;
  documentId?: string;
  uuid?: string;
  carrier?: string;
  tracking_code?: string;
  trackingCode?: string;
  tracking_link?: string;
  trackingLink?: string;
  status?: string;
  shipment_status?: string;
  shipmentStatus?: string;
  mark_order_shipped?: boolean;
  markOrderShipped?: boolean;
  shipped_at?: string;
  shipped_date?: string;
  shippedDate?: string;
  estimatedDeliveryDate?: string;
  estimated_delivery?: string;
  estimatedDelivery?: string;
  shipping_cost?: number | string;
  shippingCost?: number | string;
  sent_without_tracking?: boolean;
  sentWithoutTracking?: boolean;
};

function toError(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

function readToken(req: NextRequest) {
  return readBearerToken(req);
}

function proxyGet(req: NextRequest, uuid: string, token: string) {
  const upstreamUrl = new URL(`/api/orders/${encodeURIComponent(uuid)}/shipment`, markketplace.api);
  const forwarded = req.nextUrl.searchParams.toString();
  if (forwarded) upstreamUrl.search = forwarded;
  return fetch(upstreamUrl, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    next: { revalidate: 0 },
  });
}

// GET /api/crm/orders/:uuid/shipment — latest shipment for the order
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ uuid: string }> },
) {
  try {
    const token = readToken(req);
    if (!token) {
      return toError('Authorization: Bearer <jwt> is required.', 401);
    }

    const { uuid } = await context.params;
    if (!uuid) {
      return toError('Missing order uuid.', 400);
    }

    const upstreamResponse = await proxyGet(req, uuid, token);
    const contentType = upstreamResponse.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      const json = await upstreamResponse.json();
      return NextResponse.json(json, { status: upstreamResponse.status });
    }

    const text = await upstreamResponse.text();
    return new NextResponse(text, {
      status: upstreamResponse.status,
      headers: { 'Content-Type': contentType || 'text/plain' },
    });
  } catch (error) {
    console.error('[crm/orders/:uuid/shipment] GET failed:', error);
    return toError(error instanceof Error ? error.message : 'Internal error', 500);
  }
}

// POST /api/crm/orders/:uuid/shipment — save tracking/shipping info
// mark_order_shipped: true also flips the order paid -> shipped
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ uuid: string }> },
) {
  try {
    const token = readToken(req);
    if (!token) {
      return toError('Authorization: Bearer <jwt> is required.', 401);
    }

    const { uuid } = await context.params;
    if (!uuid) {
      return toError('Missing order uuid.', 400);
    }

    const raw = (await req.json().catch(() => ({}))) as ShipmentPayload;
    const body: ShipmentPayload = { ...raw, ...(raw.data && typeof raw.data === 'object' ? raw.data : {}) };

    const trackingCode = (body.tracking_code || body.trackingCode || '').trim();
    const trackingLink = (body.tracking_link || body.trackingLink || '').trim();
    const carrier = (body.carrier || '').trim();
    const shipmentStatus = (body.shipment_status || body.shipmentStatus || body.status || '').trim();
    const markOrderShipped = Boolean(body.mark_order_shipped ?? body.markOrderShipped);
    const shippedAt = (body.shippedDate || body.shipped_at || body.shipped_date || '').trim();
    const estimatedDelivery = (body.estimatedDeliveryDate || body.estimated_delivery || body.estimatedDelivery || '').trim();
    const shippingCost = body.shipping_cost ?? body.shippingCost;
    const sentWithoutTracking = body.sent_without_tracking ?? body.sentWithoutTracking;

    if (!carrier && !trackingCode && !trackingLink && !shipmentStatus && !markOrderShipped && sentWithoutTracking !== true) {
      return toError('Provide at least one shipment field (carrier, tracking code, status…).', 400);
    }

    const payload: Record<string, unknown> = {};
    if (body.id !== undefined) payload.id = body.id;
    if (body.documentId) payload.documentId = body.documentId;
    if (body.uuid) payload.uuid = body.uuid;
    if (carrier) payload.carrier = carrier;
    if (trackingCode) payload.trackingCode = trackingCode;
    if (trackingLink) payload.trackingLink = trackingLink;
    if (shipmentStatus) payload.shipment_status = shipmentStatus;
    if (markOrderShipped) payload.mark_order_shipped = true;
    if (shippedAt) payload.shippedDate = shippedAt;
    if (estimatedDelivery) payload.estimatedDeliveryDate = estimatedDelivery;
    if (shippingCost !== undefined && shippingCost !== '') {
      payload.shippingCost = typeof shippingCost === 'string' ? Number(shippingCost) : shippingCost;
    }
    if (typeof sentWithoutTracking === 'boolean') payload.sent_without_tracking = sentWithoutTracking;

    const upstreamUrl = new URL(`/api/orders/${encodeURIComponent(uuid)}/shipment`, markketplace.api);
    const upstreamResponse = await fetch(upstreamUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ data: payload }),
      next: { revalidate: 0 },
    });

    const contentType = upstreamResponse.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = await upstreamResponse.json();
      return NextResponse.json(json, { status: upstreamResponse.status });
    }

    const text = await upstreamResponse.text();
    return new NextResponse(text, {
      status: upstreamResponse.status,
      headers: { 'Content-Type': contentType || 'text/plain' },
    });
  } catch (error) {
    console.error('[crm/orders/:uuid/shipment] POST failed:', error);
    return toError(error instanceof Error ? error.message : 'Internal error', 500);
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { markketplace } from '@/markket/config';
import { readBearerToken } from '@/app/api/tienda/_helpers';

export const fetchCache = 'force-no-store';

const ALLOWED = new Set([
  'open', 'pending', 'paid', 'complete', 'refunded', 'shipped', 'invalid', 'suspicious', 'refuted',
]);

function toError(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

// POST /api/crm/orders/:uuid/status — update the order status (seller action)
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ uuid: string }> },
) {
  try {
    const token = readBearerToken(req);
    if (!token) {
      return toError('Authorization: Bearer <jwt> is required.', 401);
    }

    const { uuid } = await context.params;
    if (!uuid) {
      return toError('Missing order uuid.', 400);
    }

    const body = await req.json().catch(() => ({})) as { status?: string; order_status?: string };
    const status = (body.status || body.order_status || '').trim().toLowerCase();

    if (!status || !ALLOWED.has(status)) {
      return toError(`Invalid status. Allowed: ${Array.from(ALLOWED).join(', ')}`, 400);
    }

    const upstreamUrl = new URL(`/api/orders/${encodeURIComponent(uuid)}`, markketplace.api);
    const upstreamResponse = await fetch(upstreamUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ data: { order_status: status } }),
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
    console.error('[crm/orders/:uuid/status] POST failed:', error);
    return toError(error instanceof Error ? error.message : 'Internal error', 500);
  }
}

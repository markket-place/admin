import { NextRequest, NextResponse } from 'next/server';
import { markketplace } from '@/markket/config';
import { readBearerToken } from '@/app/api/tienda/_helpers';

export const fetchCache = 'force-no-store';

function toError(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

// POST /api/crm/orders/:uuid/notify — email the buyer about order changes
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

    const body = await req.json().catch(() => ({}));

    const upstreamUrl = new URL(`/api/orders/${encodeURIComponent(uuid)}/notify`, markketplace.api);
    const upstreamResponse = await fetch(upstreamUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body && typeof body === 'object' ? body : {}),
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
    console.error('[crm/orders/:uuid/notify] POST failed:', error);
    return toError(error instanceof Error ? error.message : 'Internal error', 500);
  }
}

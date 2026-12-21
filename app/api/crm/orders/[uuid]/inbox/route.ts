import { NextRequest, NextResponse } from 'next/server';
import { markketplace } from '@/markket/config';
import { readBearerToken } from '@/app/api/tienda/_helpers';

export const fetchCache = 'force-no-store';

type InboxPayload = {
  data?: {
    message?: string;
    attachmentIds?: Array<string | number>;
    draft?: boolean;
  };
  message?: string;
  attachmentIds?: Array<string | number>;
  draft?: boolean;
};

function toError(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

// GET /api/crm/orders/:uuid/inbox — message history for the order
export async function GET(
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

    const upstreamUrl = new URL(`/api/orders/${encodeURIComponent(uuid)}/inbox`, markketplace.api);
    const upstreamResponse = await fetch(upstreamUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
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
    console.error('[crm/orders/:uuid/inbox] GET failed:', error);
    return toError(error instanceof Error ? error.message : 'Internal error', 500);
  }
}

// POST /api/crm/orders/:uuid/inbox — send a message to the buyer (or save draft)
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

    const body = (await req.json().catch(() => ({}))) as InboxPayload;
    const source = {
      ...body,
      ...(body.data && typeof body.data === 'object' ? body.data : {}),
    };
    const message = (source.message || '').trim();

    if (!message) {
      return toError('Missing required field: message.', 400);
    }

    const payload: Record<string, unknown> = { message };
    if (Array.isArray(source.attachmentIds) && source.attachmentIds.length > 0) {
      payload.attachmentIds = source.attachmentIds;
    }
    if (typeof source.draft === 'boolean') {
      payload.draft = source.draft;
    }

    const upstreamUrl = new URL(`/api/orders/${encodeURIComponent(uuid)}/inbox`, markketplace.api);
    const upstreamResponse = await fetch(upstreamUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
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
    console.error('[crm/orders/:uuid/inbox] POST failed:', error);
    return toError(error instanceof Error ? error.message : 'Internal error', 500);
  }
}

'use client';

/**
 * Centralized helpers for Tienda client operations
 * Reduces duplication across list clients, editors, and components
 */

/**
 * Read JWT token from localStorage
 * Safe for client-side use only
 */
export function readTiendaAuthToken(): string {
  if (typeof window === 'undefined') return '';

  try {
    const raw = localStorage.getItem('markket.auth');
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.jwt || '';
  } catch {
    return '';
  }
}

/**
 * Parse Tienda API response to extract data array
 * Handles multiple response formats for robustness
 */
export function parseTiendaResponse<T>(response: unknown): T[] | null {
  if (!response || typeof response !== 'object') return null;

  const payload = response as { status?: number; data?: unknown; ok?: boolean } | null;

  // Check for error status
  if (payload?.status && payload.status >= 400) return null;

  // Check for ok: false
  if (payload?.ok === false) return null;

  // Extract data array
  if (Array.isArray(payload?.data)) return payload.data as T[];
  if (Array.isArray(response)) return response as T[];

  return null;
}

/**
 * Extract status from response for error handling
 */
export function getTiendaResponseStatus(response: unknown): number | null {
  if (!response || typeof response !== 'object') return null;
  const payload = response as { status?: number } | null;
  return payload?.status || null;
}

export type TiendaValidationIssue = {
  path: string;
  message: string;
};

export class TiendaRequestError extends Error {
  constructor(
    message: string,
    readonly validationIssues: TiendaValidationIssue[] = [],
  ) {
    super(message);
    this.name = 'TiendaRequestError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function readValidationPath(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map(String).join('.');
  }

  return typeof value === 'string' ? value : '';
}

function normalizeValidationPath(path: string): string {
  const segments = path
    .split('.')
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (segments[0]?.toLowerCase() === 'data') {
    segments.shift();
  }

  if (['product', 'event', 'article', 'page', 'category'].includes(segments[0]?.toLowerCase() || '')) {
    segments.shift();
  }

  return segments.join('.');
}

export function createTiendaRequestError(response: unknown, fallback: string): TiendaRequestError {
  const envelope = isRecord(response) ? response : null;
  const body = isRecord(envelope?.body) ? envelope.body : null;
  const data = isRecord(envelope?.data) ? envelope.data : null;
  const error =
    (isRecord(envelope?.error) && envelope.error) ||
    (isRecord(body?.error) && body.error) ||
    (isRecord(data?.error) && data.error) ||
    null;
  const details = isRecord(error?.details) ? error.details : null;
  const rawIssues = Array.isArray(details?.errors)
    ? details.errors
    : Array.isArray(error?.details)
      ? error.details
      : [];
  const validationIssues = rawIssues.flatMap((rawIssue): TiendaValidationIssue[] => {
    if (!isRecord(rawIssue) || typeof rawIssue.message !== 'string') return [];

    return [{
      path: normalizeValidationPath(readValidationPath(rawIssue.path)),
      message: rawIssue.message,
    }];
  });
  const uniqueIssues = validationIssues.filter((issue, index, issues) =>
    issues.findIndex((candidate) => candidate.path === issue.path && candidate.message === issue.message) === index,
  );
  const issueSummary = uniqueIssues
    .map((issue) => (issue.path ? `${issue.path}: ${issue.message}` : issue.message))
    .join('\n');
  const message =
    issueSummary ||
    (typeof error?.message === 'string' && error.message) ||
    (typeof envelope?.message === 'string' && envelope.message) ||
    fallback;

  return new TiendaRequestError(message, uniqueIssues);
}

export function applyTiendaValidationIssues(
  issues: TiendaValidationIssue[],
  fieldMap: Record<string, string>,
  setFieldError: (field: string, message: string) => void,
): void {
  for (const issue of issues) {
    const path = issue.path.toLowerCase();
    const field = fieldMap[path] || fieldMap[path.split('.').at(-1) || ''];
    if (field) {
      setFieldError(field, issue.message);
    }
  }
}

/**
 * Generate stable key for list items
 * Handles multiple identifier formats
 */
export function getTiendaItemKey(item: { documentId?: string | number; id?: string | number; slug?: string }): string {
  return String(item.documentId || item.id || item.slug || Math.random());
}

/**
 * Slugify free text into tienda-compatible slugs.
 */
export function slugifyTiendaValue(value: string): string {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/**
 * Validate normalized slug format.
 */
export function isValidTiendaSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

/**
 * Optional URL validator used by editor forms.
 */
export function isValidOptionalHttpUrl(value: string): boolean {
  const trimmed = String(value || '').trim();
  if (!trimmed) return true;
  return /^https?:\/\//.test(trimmed);
}


export type OrderDetail = {
  id?: number;
  name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  short_description?: string;
  stripe_price_id: string;
  stripe_product_id: string;
  currency: string;
};

export type Order = {
  id?: number;
  documentId: string;
  uuid: string;
  amount: number;
  currency: string;
  stripe_payment_id?: string;
  billing_type?: string;
  billing_interval?: string | null;
  billing_interval_count?: number;
  extra?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
  order_status?: 'open' | 'pending' | 'paid' | 'complete' | 'refunded' | 'shipped' | 'invalid' | 'suspicious' | 'refuted' | string;
  payment_attempts?: PaymentAttempt[];
  details?: OrderDetail[];
  downloads?: OrderDownload[];
};

export type OrderDownload = {
  id?: string | number;
  documentId?: string;
  name?: string;
  label?: string;
  title?: string;
  url?: string;
  link?: string;
  href?: string;
  file?: { url?: string; name?: string; mime?: string; alternativeText?: string | null };
  media?: { url?: string; name?: string; mime?: string; alternativeText?: string | null };
  mime?: string;
  type?: string;
};

export type PaymentAttempt = {
  id?: number;
  timestamp?: string;
  session_id?: string;
  buyer_email?: string;
  payment_attempt_status?: string;
  reason?: string;
};

export type OrderResponse = {
  data: Order;
  meta?: Record<string, unknown>;
};

export type AvailabilityIssueCode =
  | 'INSUFFICIENT_STOCK'
  | 'PRODUCT_SOLD_OUT'
  | 'PRODUCT_INACTIVE'
  | 'PRICE_HIDDEN'
  | 'DOES_NOT_SHIP_TO_COUNTRY'
  | 'PRODUCT_MISSING';

export type AvailabilityIssue = {
  code: AvailabilityIssueCode;
  ui_message: string;
  available?: number;
  requested?: number;
  productDocumentId?: string;
  productName?: string;
};


/** localStorage key for a store's active order uuid */
export function orderStorageKey(storeDocumentId: string): string {
  return `markket:store:${storeDocumentId}:cart`;
}

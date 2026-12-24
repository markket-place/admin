import { Price, Slide } from "./product";
import { SEO, ImageData } from "./seo";
import { Store } from "./store";
import { Tag } from "./tag";

export interface Address {
  name?: string;
  email?: string;
  street?: string;
  street_2?: string;
  city?: string;
  state?: string;
  country?: string;
  zipcode?: string;
}

export interface RSVP {
  id: number;
  documentId: string;
  name?: string;
  email: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
  locale?: string;
  approved?: boolean | null;
  usd_price?: number | string | null;
  sendgrid_contact_id?: string | null;
  sendgrid_list_id?: string | null;
  last_synced_at?: string | null;
  sync_status?: 'pending' | 'synced' | 'failed';
  user?: {
    id?: number;
    documentId?: string;
    email?: string;
    username?: string;
  };
  event?: Pick<Event, 'id' | 'documentId' | 'Name' | 'slug'>;
  store?: Pick<Store, 'id' | 'documentId' | 'slug' | 'title'>;
}

export interface Event {
  id: number;
  documentId: string;
  name: string;
  usd_price: number;
  prices?: Price[];
  startDate: string;
  slides: Slide[];
  endDate: string;
  timezone?: string;
  locations?: Address[];
  description: string;
  maxCapacity: number | null;
  amountSold: number | null;
  is_active: boolean;
  stripe_product_id: string | null;
  slug: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  tiendaPublication?: { visibleStatus?: 'published' | 'draft' | 'unpublished'; publishedAt?: string | null };
  locale: string;
  seo?: SEO;
  tag?: Tag[];
  category?: { id?: number; documentId?: string; name?: string; slug?: string } | null;
  stores?: Store[];
  thumbnail?: ImageData;
}

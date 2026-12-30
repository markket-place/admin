import { SEO } from './seo';
import { Store } from './store';
import type { Product } from './product';

export interface CategoryContentReference {
  id?: number;
  documentId?: string;
  publishedAt?: string | null;
  tiendaPublication?: {
    visibleStatus?: 'published' | 'draft' | 'unpublished';
    publishedAt?: string | null;
    hasPublished?: boolean;
  };
}

export interface Category {
  id: number;
  documentId: string;
  name: string;
  slug: string;
  description?: string | null;
  is_active?: boolean;
  seo?: SEO;
  stores?: Array<Pick<Store, 'documentId' | 'slug' | 'title'>>;
  articles?: CategoryContentReference[];
  products?: Product[];
  events?: CategoryContentReference[];
  createdAt?: string;
  updatedAt?: string;
}

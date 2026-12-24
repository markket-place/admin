import { SEO } from './seo';
import { Store } from './store';

export interface Category {
  id: number;
  documentId: string;
  name: string;
  slug: string;
  description?: string | null;
  is_active?: boolean;
  seo?: SEO;
  stores?: Array<Pick<Store, 'documentId' | 'slug' | 'title'>>;
  articles?: Array<{ id?: number; documentId?: string }>;
  products?: Array<{ id?: number; documentId?: string }>;
  events?: Array<{ id?: number; documentId?: string }>;
  createdAt?: string;
  updatedAt?: string;
}

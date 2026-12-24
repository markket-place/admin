import type { Category } from '@/markket/category';
import { findTiendaContent } from '../content.find';

export async function findCategory(itemId: string, storeSlug: string, token: string) {
  return findTiendaContent<Category>(storeSlug, 'category', itemId, token);
}

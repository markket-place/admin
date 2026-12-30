import type { Category } from './category';
import { isPublished } from './helpers.publication';

export function categoryHasPublishedContent(category: Category): boolean {
  return [category.products, category.articles, category.events]
    .some((items) => items?.some((item) => isPublished(item)));
}

'use client';

import { useEffect, useState } from 'react';
import { Text } from '@mantine/core';
import TiendaItemSkeleton from '@/app/components/ui/tienda.item.skeleton';
import TiendaDetailShell from '@/app/components/ui/tienda.detail.shell';
import CategoryEditorForm from '../../category.editor.form';
import { findCategory } from '../../categories.find';
import { readTiendaAuthToken } from '../../../content.find';
import type { Category } from '@/markket/category';

type TiendaCategoryEditPageClientProps = {
  storeSlug: string;
  itemId: string;
};

export default function TiendaCategoryEditPageClient({ storeSlug, itemId }: TiendaCategoryEditPageClientProps) {
  const [category, setCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const token = readTiendaAuthToken();

    if (!token) {
      setError('Authentication required to edit this category.');
      setLoading(false);
      return;
    }

    const loadCategory = async () => {
      try {
        const data = await findCategory(itemId, storeSlug, token);
        if (!active) return;
        if (!data) {
          setError('This category could not be found.');
          return;
        }
        setCategory(data);
      } catch (err) {
        console.error('Tienda category edit load error', err);
        if (!active) return;
        setError('Unable to load the category. Please refresh.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadCategory();
    return () => {
      active = false;
    };
  }, [itemId, storeSlug]);

  if (loading) return <TiendaItemSkeleton />;

  if (error || !category) {
    return (
      <TiendaDetailShell
        breadcrumbs={[
          { label: 'Tienda', href: '/tienda' },
          { label: storeSlug, href: `/tienda/${storeSlug}` },
          { label: 'Categories', href: `/tienda/${storeSlug}/categories` },
          { label: itemId },
          { label: 'Edit' },
        ]}
        title="Category not found"
        routePath={`/tienda/${storeSlug}/categories/${itemId}/edit`}
      >
        <Text c="dimmed">{error || 'This category does not exist.'}</Text>
      </TiendaDetailShell>
    );
  }

  return (
    <TiendaDetailShell
      breadcrumbs={[
        { label: 'Tienda', href: '/tienda' },
        { label: storeSlug, href: `/tienda/${storeSlug}` },
        { label: 'Categories', href: `/tienda/${storeSlug}/categories` },
        { label: category.slug || itemId, href: `/tienda/${storeSlug}/categories/${category.documentId || category.slug || itemId}` },
        { label: 'Edit' },
      ]}
      title={`Edit: ${category.name || 'Category'}`}
      routePath={`/tienda/${storeSlug}/categories/${category.documentId || category.slug || itemId}/edit`}
    >
      <CategoryEditorForm
        storeSlug={storeSlug}
        mode="edit"
        itemDocumentId={category.documentId || itemId}
        initial={{
          name: category.name,
          slug: category.slug,
          description: category.description,
          isActive: category.is_active !== false,
          seoTitle: category.seo?.metaTitle,
          seoDescription: category.seo?.metaDescription,
          initialSEO: category.seo as Record<string, unknown> | undefined,
        }}
      />
    </TiendaDetailShell>
  );
}

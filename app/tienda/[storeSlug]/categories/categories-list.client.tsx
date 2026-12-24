'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { SegmentedControl, Stack } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import NavTable from '@/app/components/ui/nav.table';
import type { Category } from '@/markket/category';
import { tiendaClient } from '@/markket/api.tienda';
import { readTiendaAuthToken, parseTiendaResponse, getTiendaItemKey } from '@/markket/helpers.tienda';

type CategoriesListClientProps = {
  storeSlug: string;
};

function sortByRecent(items: Category[]) {
  return [...items].sort((a, b) => {
    const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
    const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
    return bTime - aTime;
  });
}

export default function CategoriesListClient({ storeSlug }: CategoriesListClientProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortMode, setSortMode] = useState<'recent' | 'alpha' | 'alpha-desc'>('recent');

  useEffect(() => {
    let active = true;
    const token = readTiendaAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    const loadCategories = async () => {
      try {
        const response = await tiendaClient.listContent(storeSlug, 'category', {
          token,
          query: { sort: 'updatedAt:desc', pageSize: 200 },
        });
        if (!active) return;
        const items = parseTiendaResponse<Category>(response);
        setCategories(sortByRecent(items || []));
      } catch (error) {
        console.error('[CategoriesListClient] Failed to load categories:', error);
        if (active) setCategories([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadCategories();
    return () => {
      active = false;
    };
  }, [storeSlug]);

  const handleToggleActive = useCallback(async (navItem: { key: string }) => {
    const token = readTiendaAuthToken();
    if (!token) return;
    const category = categories.find((item) => getTiendaItemKey(item) === navItem.key);
    if (!category) return;
    const nextActive = category.is_active === false;
    try {
      await tiendaClient.updateContent(storeSlug, 'category', category.documentId || category.slug || '', {
        is_active: nextActive,
      }, { token });
      setCategories((prev) => prev.map((item) =>
        getTiendaItemKey(item) === navItem.key ? { ...item, is_active: nextActive } : item,
      ));
      notifications.show({
        title: nextActive ? 'Category active' : 'Category hidden',
        message: nextActive ? 'Category is available for content.' : 'Category is hidden from selection.',
        color: nextActive ? 'green' : 'yellow',
      });
    } catch {
      notifications.show({ title: 'Could not save', message: 'Please try again.', color: 'red' });
    }
  }, [categories, storeSlug]);

  const sortedCategories = useMemo(() => {
    if (sortMode === 'alpha') {
      return [...categories].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }
    if (sortMode === 'alpha-desc') {
      return [...categories].sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    }
    return sortByRecent(categories);
  }, [categories, sortMode]);

  const items = useMemo(
    () =>
      sortedCategories.map((category) => {
        const key = getTiendaItemKey(category);
        const active = category.is_active !== false;
        const usage = (category.products?.length || 0) + (category.events?.length || 0) + (category.articles?.length || 0);
        return {
          key,
          title: category.name || 'Untitled category',
          subtitle: `${active ? 'Active' : 'Hidden'} · ${category.slug}${usage > 0 ? ` · ${usage} item${usage === 1 ? '' : 's'}` : ''}`,
          href: `/tienda/${storeSlug}/categories/${category.documentId || category.slug}`,
          icon: 'category' as const,
          status: active ? 'published' as const : 'draft' as const,
        };
      }),
    [sortedCategories, storeSlug],
  );

  return (
    <Stack gap="xs">
      <SegmentedControl
        size="xs"
        value={sortMode}
        onChange={(value) => setSortMode(value as 'recent' | 'alpha' | 'alpha-desc')}
        data={[
          { label: 'Recent', value: 'recent' },
          { label: 'A-Z', value: 'alpha' },
          { label: 'Z-A', value: 'alpha-desc' },
        ]}
      />
      <NavTable
        emptyText="No categories yet. Create your first category to organize products, events, and articles."
        items={items}
        loading={loading}
        onPublishToggle={handleToggleActive}
        searchPlaceholder="Search categories by name"
      />
    </Stack>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Divider, Group, Paper, Stack, Text } from '@mantine/core';
import TiendaItemSkeleton from '@/app/components/ui/tienda.item.skeleton';
import SmartBackButton from '@/app/components/ui/smart.back.button';
import TiendaDetailShell from '@/app/components/ui/tienda.detail.shell';
import { findCategory } from './categories.find';
import { readTiendaAuthToken } from '../content.find';
import type { Category } from '@/markket/category';

type TiendaCategoryItemPageClientProps = {
  storeSlug: string;
  itemId: string;
};

export default function TiendaCategoryItemPageClient({ storeSlug, itemId }: TiendaCategoryItemPageClientProps) {
  const [category, setCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const token = readTiendaAuthToken();

    if (!token) {
      setError('Authentication required to view this category.');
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
        console.error('Tienda category item load error', err);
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
        ]}
        title="Category not found"
        routePath={`/tienda/${storeSlug}/categories/${itemId}`}
      >
        <Stack gap="md">
          <Text c="dimmed">{error || 'This category does not exist.'}</Text>
          <Button component="a" href={`/tienda/${storeSlug}/categories`} variant="outline">
            Back to categories
          </Button>
        </Stack>
      </TiendaDetailShell>
    );
  }

  const editorId = category.documentId || category.slug || itemId;
  const active = category.is_active !== false;
  const usage = [
    { label: 'Products', count: category.products?.length || 0 },
    { label: 'Events', count: category.events?.length || 0 },
    { label: 'Articles', count: category.articles?.length || 0 },
  ];

  return (
    <TiendaDetailShell
      breadcrumbs={[
        { label: 'Tienda', href: '/tienda' },
        { label: storeSlug, href: `/tienda/${storeSlug}` },
        { label: 'Categories', href: `/tienda/${storeSlug}/categories` },
        { label: category.documentId || category.slug || itemId },
      ]}
      title={category.name || 'Untitled category'}
      routePath={`/tienda/${storeSlug}/categories/${category.documentId || category.slug || itemId}`}
      actions={
        <>
          <SmartBackButton fallbackHref={`/tienda/${storeSlug}/categories`} />
          <Button component="a" href={`/tienda/${storeSlug}/categories/${editorId}/edit`} variant="filled">
            Edit
          </Button>
        </>
      }
    >
      <Stack gap="md">
        <Group gap="xs">
          <Badge variant="light" color={active ? 'green' : 'gray'} radius="xl">
            {active ? 'Active' : 'Hidden'}
          </Badge>
          <Text size="sm" c="dimmed" ff="monospace">/{category.slug}</Text>
        </Group>

        <Text c="dimmed">{category.description || 'No description yet.'}</Text>

        <Divider label={<Badge variant="dot" color="gray" size="sm">Usage</Badge>} labelPosition="left" />

        <Group gap="sm" wrap="wrap">
          {usage.map((entry) => (
            <Paper key={entry.label} withBorder radius="lg" p="sm" style={{ minWidth: 110 }}>
              <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }}>
                {entry.label}
              </Text>
              <Text fw={700} size="lg">{entry.count}</Text>
            </Paper>
          ))}
        </Group>

        {category.seo?.metaDescription && (
          <>
            <Divider label={<Badge variant="dot" color="gray" size="sm">SEO</Badge>} labelPosition="left" />
            <Stack gap={4}>
              <Text size="sm" fw={600}>{category.seo.metaTitle || category.name}</Text>
              <Text size="sm" c="dimmed">{category.seo.metaDescription}</Text>
            </Stack>
          </>
        )}
      </Stack>
    </TiendaDetailShell>
  );
}

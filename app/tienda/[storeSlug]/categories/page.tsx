import type { Metadata } from 'next';
import { Button } from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import TiendaListShell from '@/app/components/ui/tienda.list.shell';
import CategoriesListClient from './categories-list.client';

type TiendaCategoriesPageProps = {
  params: Promise<{ storeSlug: string }>;
};

export async function generateMetadata({ params }: TiendaCategoriesPageProps): Promise<Metadata> {
  const { storeSlug } = await params;
  return { title: `Categories · ${storeSlug}` };
}

export default async function TiendaCategoriesPage({ params }: TiendaCategoriesPageProps) {
  const { storeSlug } = await params;

  return (
    <TiendaListShell
      breadcrumbs={[
        { label: 'Tienda', href: '/tienda' },
        { label: storeSlug, href: `/tienda/${storeSlug}` },
        { label: 'Categories' },
      ]}
      title="Categories"
      subtitle={`Organize products, events, and articles for ${storeSlug}`}
      routePath={`/tienda/${storeSlug}/categories`}
      sectionTitle="Categories"
      tone="products"
      actions={
        <Button component="a" href={`/tienda/${storeSlug}/categories/new`} leftSection={<IconPlus size={16} />}>
          New Category
        </Button>
      }
    >
      <CategoriesListClient storeSlug={storeSlug} />
    </TiendaListShell>
  );
}

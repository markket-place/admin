import TiendaDetailShell from '@/app/components/ui/tienda.detail.shell';
import CategoryEditorForm from '../category.editor.form';

type TiendaCategoryNewProps = {
  params: Promise<{ storeSlug: string }>;
};

export default async function TiendaCategoryNewPage({ params }: TiendaCategoryNewProps) {
  const { storeSlug } = await params;

  return (
    <TiendaDetailShell
      breadcrumbs={[
        { label: 'Tienda', href: '/tienda' },
        { label: storeSlug, href: `/tienda/${storeSlug}` },
        { label: 'Categories', href: `/tienda/${storeSlug}/categories` },
        { label: 'New Category' },
      ]}
      title="New Category"
      routePath={`/tienda/${storeSlug}/categories/new`}
    >
      <CategoryEditorForm storeSlug={storeSlug} mode="new" />
    </TiendaDetailShell>
  );
}

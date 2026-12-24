import TiendaCategoryItemPageClient from '../category.item.page.client';

type TiendaCategoryItemPageProps = {
  params: Promise<{ storeSlug: string; itemId: string }>;
};

export const fetchCache = 'force-no-store';
export const revalidate = 0;

export default async function TiendaCategoryItemPage({ params }: TiendaCategoryItemPageProps) {
  const { storeSlug, itemId } = await params;

  return <TiendaCategoryItemPageClient storeSlug={storeSlug} itemId={itemId} />;
}

import TiendaCategoryEditPageClient from './page.client';

type TiendaCategoryEditPageProps = {
  params: Promise<{ storeSlug: string; itemId: string }>;
};

export const fetchCache = 'force-no-store';
export const revalidate = 0;

export default async function TiendaCategoryEditPage({ params }: TiendaCategoryEditPageProps) {
  const { storeSlug, itemId } = await params;

  return <TiendaCategoryEditPageClient storeSlug={storeSlug} itemId={itemId} />;
}

import { strapiClient } from "@/markket/api.strapi";
import { Product } from "@/markket/product";
import ProductDisplay from '@/app/components/ui/product.display';
import { Page } from "@/markket/page";
import { notFound } from "next/navigation";
import StoreCrosslinks from '@/app/components/ui/store.crosslinks';
import RelatedProducts from '@/app/components/ui/related.products';

export default async function ProductDetailView({ slug, product_slug }: { slug: string; product_slug: string }) {
  const [productRes, mainPageRes, pageRes, storeRes] = await Promise.all([
    strapiClient.getProduct(product_slug, slug),
    strapiClient.getPage('product'),
    strapiClient.getPage('product', slug),
    strapiClient.getStore(slug),
  ]);

  const [product] = productRes?.data || [];
  const [mainPage] = mainPageRes?.data || [];
  const [page] = pageRes?.data || [];
  const [store] = storeRes?.data || [];

  if (!(product as Product)?.id) {
    return notFound();
  }

  const relatedResponse = (product as Product).documentId
    ? await strapiClient.getRelated<Product>('products', (product as Product).documentId, { limit: 6 })
    : { data: [] };
  const otherProducts = (relatedResponse?.data || []).filter((item) => item.slug !== product_slug);

  const relatedProducts = otherProducts
    .slice(0, 4)
    .map((item) => ({
      href: `/${slug}/products/${item.slug}`,
      label: item.name || item.slug,
    }));

  return (
    <>
      <ProductDisplay product={product as Product} page={(page || mainPage) as Page} store={store} />
      <RelatedProducts slug={slug} products={otherProducts} />
      <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <StoreCrosslinks
          slug={slug}
          store={store}
          currentSection="products"
          items={relatedProducts}
        />
      </div>
    </>
  );
}

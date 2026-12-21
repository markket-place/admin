import { strapiClient } from "@/markket/api.strapi";
import { Product } from "@/markket/product";
import ProductDisplay from '@/app/components/ui/product.display';
import { Page } from "@/markket/page";
import { Metadata } from "next";
import { generateSEOMetadata } from "@/markket/metadata";
import { notFound } from "next/navigation";
import StoreCrosslinks from '@/app/components/ui/store.crosslinks';
import RelatedProducts from '@/app/components/ui/related.products';
import { richTextToPlainText, stripMarkdown } from '@/markket/richtext.utils';

interface ProductSlugPageProps {
  params: Promise<{ slug: string; product_slug: string }>;
}

export async function generateMetadata({ params }: ProductSlugPageProps): Promise<Metadata> {
  const { slug, product_slug } = await params;
  const { data } = await strapiClient.getProduct(product_slug, slug);
  const product = data?.[0] as Product;
  const productName = product?.name || 'Product';
  const price = typeof product?.usd_price === 'number' && product.usd_price > 0
    ? `$${(product.usd_price / 100).toFixed(2)}`
    : '';
  const plainDescription = stripMarkdown(richTextToPlainText(product?.description as string));
  const description = product?.seo?.metaDescription
    || (plainDescription ? (plainDescription.length > 150 ? `${plainDescription.slice(0, 149)}...` : plainDescription) : '')
    || `${productName}${price ? ' - ' + price : ''}. Available now.`;

  return generateSEOMetadata({
    slug,
    entity: {
      url: `/${slug}/products/${product_slug}`,
      seo: product?.seo,
      id: product?.id?.toString(),
      name: product?.name,  // Pass real value, not fallback
      description,
    },
    type: 'article',
    defaultTitle: 'Product',
    keywords: [
      'product',
      'buy',
      'shop',
      productName,
      ...(product?.tag?.map(t => t.label) || []),
    ],
  });
};

export default async function ProductSlugPage({ params }: ProductSlugPageProps) {
  const { slug, product_slug } = await params;

  const [productRes, mainPageRes, pageRes, storeRes, productsResponse] = await Promise.all([
    strapiClient.getProduct(product_slug, slug),
    strapiClient.getPage('product'),
    strapiClient.getPage('product', slug),
    strapiClient.getStore(slug),
    strapiClient.getProducts({ page: 1, pageSize: 7 }, { filter: '', sort: 'updatedAt:desc' }, slug),
  ]);

  const [product] = productRes?.data || [];
  const [mainPage] = mainPageRes?.data || [];
  const [page] = pageRes?.data || [];
  const [store] = storeRes?.data || [];

  if (!(product as Product)?.id) {
    return notFound();
  }

  const otherProducts = ((productsResponse?.data || []) as Product[])
    .filter((item) => item.slug !== product_slug);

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
};

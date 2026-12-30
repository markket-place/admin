import { strapiClient } from "@/markket/api.strapi";
import { Product } from "@/markket/product";
import { Metadata } from "next";
import { generateSEOMetadata } from "@/markket/metadata";
import { richTextToPlainText, stripMarkdown } from '@/markket/richtext.utils';
import ProductDetailView from './product.detail';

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
    || `${productName}${price ? ' - ' + price : ''}. ${product?.ui_options?.is_upcoming ? 'Coming soon.' : 'Available now.'}`;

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

  return <ProductDetailView slug={slug} product_slug={product_slug} />;
}

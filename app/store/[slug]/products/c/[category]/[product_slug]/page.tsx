import { strapiClient } from "@/markket/api.strapi";
import { Product } from "@/markket/product";
import { Metadata } from "next";
import { generateSEOMetadata } from "@/markket/metadata";
import { notFound } from "next/navigation";
import { richTextToPlainText, stripMarkdown } from '@/markket/richtext.utils';
import ProductDetailView from '../../../[product_slug]/product.detail';

interface CategoryProductPageProps {
  params: Promise<{ slug: string; category: string; product_slug: string }>;
}

export async function generateMetadata({ params }: CategoryProductPageProps): Promise<Metadata> {
  const { slug, category, product_slug } = await params;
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
      url: `/${slug}/products/c/${category}/${product_slug}`,
      seo: product?.seo,
      id: product?.id?.toString(),
      name: product?.name,
      description,
    },
    type: 'article',
    defaultTitle: 'Product',
    keywords: [
      'product',
      'buy',
      'shop',
      category,
      productName,
      ...(product?.tag?.map(t => t.label) || []),
    ],
  });
}

export default async function CategoryProductPage({ params }: CategoryProductPageProps) {
  const { slug, category, product_slug } = await params;

  const [productRes, categoryResponse] = await Promise.all([
    strapiClient.getProduct(product_slug, slug),
    strapiClient.getCategoryBySlug(category, slug),
  ]);

  const product = productRes?.data?.[0] as Product | undefined;
  const categoryRecord = categoryResponse?.data?.[0];

  if (!product?.id || !categoryRecord) {
    notFound();
  }

  const productCategorySlug = product.category?.slug;
  if (productCategorySlug && productCategorySlug !== category) {
    notFound();
  }

  return <ProductDetailView slug={slug} product_slug={product_slug} />;
}

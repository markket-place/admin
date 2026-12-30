import ProductCard from '@/app/components/ui/product.card';
import RelatedContentSection from '@/app/components/ui/related.content.section';
import { markketColors } from '@/markket/colors.config';
import type { Product } from '@/markket/product';

interface RelatedProductsProps {
  slug: string;
  products: Product[];
  category?: Product['category'];
}

export default function RelatedProducts({ slug, products, category }: RelatedProductsProps) {
  if (!products.length) return null;

  return (
    <RelatedContentSection
      slug={slug}
      eyebrow="From the same shelf"
      title="More worth discovering"
      description={category?.name
        ? `A few more finds from ${category.name}, with more of the shop close by.`
        : 'A few more finds from this shop, chosen to keep the good discoveries going.'}
      accent={markketColors.sections.shop.main}
      category={category}
      collectionHref={`/${slug}/products`}
      collectionLabel="See all products"
    >
      {products.slice(0, 3).map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          slug={slug}
          category_slug={product.category?.slug}
        />
      ))}
    </RelatedContentSection>
  );
}

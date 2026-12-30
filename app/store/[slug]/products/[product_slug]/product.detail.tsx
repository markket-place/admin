import { strapiClient } from "@/markket/api.strapi";
import { Product } from "@/markket/product";
import ProductDisplay from '@/app/components/ui/product.display';
import { Page } from "@/markket/page";
import { notFound } from "next/navigation";
import StoreCrosslinks from '@/app/components/ui/store.crosslinks';
import RelatedProducts from '@/app/components/ui/related.products';
import { summarizePrices } from '@/markket/helpers.prices';
import { extractRichTextImageUrl } from '@/markket/richtext.utils';

function hasProductImage(product: Product) {
  return Boolean(
    extractRichTextImageUrl(product.description)
    || product.thumbnail?.url
    || product.seo?.socialImage?.url
    || product.slides?.some((slide) => slide?.formats?.medium?.url || slide?.url)
  );
}

function isUnavailable(product: Product) {
  return Boolean(
    product.ui_options?.is_upcoming
    || product.is_active === false
    || product.quantity === 0
    || summarizePrices(product).allSoldOut
  );
}

function isInCategory(product: Product, category: Product['category']) {
  if (!category) return false;
  if (category.documentId && product.category?.documentId) {
    return product.category.documentId === category.documentId;
  }
  return Boolean(category.slug && product.category?.slug === category.slug);
}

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

  const currentProduct = product as Product;
  const relatedResponse = currentProduct.documentId
    ? await strapiClient.getRelated<Product>('products', currentProduct.documentId, {
        limit: 12,
        storeDocumentId: store?.documentId,
        categoryDocumentId: currentProduct.category?.documentId,
      })
    : { data: [] };
  const otherProducts = (relatedResponse?.data || [])
    .filter((item) => item.slug !== product_slug)
    .sort((left, right) => {
      const availability = Number(isUnavailable(left)) - Number(isUnavailable(right));
      if (availability !== 0) return availability;

      const leftInCategory = isInCategory(left, currentProduct.category);
      const rightInCategory = isInCategory(right, currentProduct.category);
      const categoryMatch = Number(!leftInCategory) - Number(!rightInCategory);
      if (categoryMatch !== 0) return categoryMatch;

      return Number(!hasProductImage(left)) - Number(!hasProductImage(right));
    })
    .slice(0, 6);

  return (
    <>
      <ProductDisplay product={product as Product} page={(page || mainPage) as Page} store={store} />
      <RelatedProducts slug={slug} products={otherProducts} category={currentProduct.category} />
      <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <StoreCrosslinks
          slug={slug}
          store={store}
          currentSection="products"
        />
      </div>
    </>
  );
}

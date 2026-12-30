import { Product } from "@/markket/product";
import Link from "next/link";
import { Badge } from '@mantine/core';
import { markketColors } from '@/markket/colors.config';
import { extractRichTextImageUrl, stripMarkdown } from '@/markket/richtext.utils';
import { formatPriceRange, summarizePrices, variantPreview } from '@/markket/helpers.prices';

function createPicsumImageUrl(seed: string, width: number, height: number) {
  const safeSeed = encodeURIComponent(seed || 'markket');
  return `https://picsum.photos/seed/${safeSeed}/${width}/${height}?grayscale&blur=1`;
}

export default function ProductCard({ product, slug, category_slug }: { product: Product; slug: string, category_slug?: string }) {
  const contentImage = extractRichTextImageUrl(product.description);
  const imageUrl = product.thumbnail?.url || product?.seo?.socialImage?.url || product.slides?.[0]?.formats?.medium?.url || product.slides?.[0]?.url;

  const fallbackImageUrl = createPicsumImageUrl(
    [product.name, product.slug, slug].filter(Boolean).join('-') || product.id?.toString() || 'product',
    1200,
    675,
  );

  const rawDesc = product.seo?.metaDescription || product.description?.split("\n")[0];
  const description = stripMarkdown(rawDesc);

  const summary = summarizePrices(product);
  const priceLabel = formatPriceRange(summary);
  const comingSoon = Boolean(product.ui_options?.is_upcoming) || product.is_active === false;
  const soldOut = summary.allSoldOut || (summary.visible.length === 0 && product.quantity === 0);
  const variantCount = summary.visible.length;
  const options = variantPreview(summary);
  const priceDescriptions = Array.from(new Set(
    summary.visible
      .map((price) => price.description?.trim())
      .filter((description): description is string => Boolean(description)),
  ));
  const priceDescription = [
    ...priceDescriptions.slice(0, 2),
    ...(priceDescriptions.length > 2 ? [`+${priceDescriptions.length - 2} more`] : []),
  ].join(' · ');

  const href = category_slug ? `/store/${slug}/products/c/${category_slug}/${product.slug}` : `/store/${slug}/products/${product.slug}`;

  return (
    <Link href={href} style={{ textDecoration: 'none', display: 'block', height: '100%' }}>
      <div className="group relative flex h-full flex-col bg-white transition-all duration-200 cursor-pointer overflow-hidden" style={{ borderRadius: 20, boxShadow: '0 4px 14px rgba(15, 23, 42, 0.06)', border: `1px solid ${markketColors.neutral.lightGray}` }}>
        <div className="aspect-[16/9] overflow-hidden bg-gray-50">
          {contentImage || imageUrl ? (
            <div className="relative h-full w-full">
              <img
                src={contentImage || imageUrl}
                alt={product.name}
                className="h-full w-full object-cover transform transition-transform duration-500 group-hover:scale-110"
              />
              {(comingSoon || soldOut) && (
                <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center">
                  <Badge
                    size="lg"
                    className="bg-white/10 text-white border-none"
                  >
                    {comingSoon ? 'Coming soon' : 'Sold out'}
                  </Badge>
                </div>
              )}
            </div>
          ) : (
              <div
                className="h-full w-full flex items-center justify-center"
                style={{
                  background: `url(${fallbackImageUrl}) center/cover no-repeat`,
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(180deg, rgba(2, 6, 23, 0.06) 0%, rgba(2, 6, 23, 0.38) 100%)',
                  }}
                />
                {(comingSoon || soldOut) && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Badge size="lg" className="bg-white/10 text-white border-none">
                      {comingSoon ? 'Coming soon' : 'Sold out'}
                    </Badge>
                  </div>
                )}
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-start gap-2 mb-3">
            <h3 className="flex-1 text-lg font-semibold line-clamp-2 transition-colors" style={{ color: markketColors.neutral.charcoal }}>
              {product.name}
            </h3>
            {priceLabel && (
              <Badge
                variant="light"
                className="whitespace-nowrap"
                style={{
                  fontSize: '0.9rem',
                  padding: '6px 12px',
                  background: markketColors.sections.shop.light,
                  color: markketColors.sections.shop.main,
                }}
              >
                {priceLabel}
              </Badge>
            )}
          </div>

          {description && (
            <p className="text-sm line-clamp-2 min-h-[2.5rem] mb-3" style={{ color: markketColors.neutral.mediumGray }}>
              {description}
            </p>
          )}

          {options && (
            <p className="text-xs font-medium mb-2 truncate" title={options} style={{ color: markketColors.sections.shop.main }}>
              {options}
            </p>
          )}

          {priceDescription && (
            <p className="text-xs line-clamp-2 mb-2" title={priceDescription} style={{ color: markketColors.neutral.darkGray }}>
              {priceDescription}
            </p>
          )}

          {(variantCount > 0 || product.quantity !== null) && (
            <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-xs" style={{ color: markketColors.neutral.mediumGray }}>
            <div className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2" style={{ background: markketColors.neutral.lightGray }}>
              <span className="flex items-center">
                <span
                  className="inline-block w-2 h-2 rounded-full mr-2"
                  style={{ background: comingSoon ? markketColors.sections.shop.main : soldOut ? markketColors.status.error : markketColors.status.success }}
                />
                <span className="font-medium">
                  {comingSoon ? 'Coming soon' : soldOut ? 'Sold out' : summary.anySoldOut ? 'Some options sold out' : 'Available'}
                </span>
              </span>
              {variantCount > 1 && (
                <span className="font-medium whitespace-nowrap">
                  {variantCount} options
                </span>
              )}
            </div>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
};

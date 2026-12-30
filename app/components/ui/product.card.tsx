import { Product } from "@/markket/product";
import Link from "next/link";
import { Badge } from '@mantine/core';
import { markketColors } from '@/markket/colors.config';
import { extractRichTextImageUrl, stripMarkdown } from '@/markket/richtext.utils';
import { formatPriceRange, summarizePrices, variantPreview } from '@/markket/helpers.prices';

function getMediaImageUrl(media?: {
  formats?: {
    large?: { url?: string | null };
    medium?: { url?: string | null };
    small?: { url?: string | null };
    thumbnail?: { url?: string | null };
  };
  url?: string | null;
} | null) {
  return media?.formats?.large?.url
    || media?.formats?.medium?.url
    || media?.formats?.small?.url
    || media?.formats?.thumbnail?.url
    || media?.url
    || '';
}

export default function ProductCard({ product, slug, category_slug }: { product: Product; slug: string, category_slug?: string }) {
  const contentImage = extractRichTextImageUrl(product.description);
  const imageCandidates = [
    { src: getMediaImageUrl(product.thumbnail), alt: product.thumbnail?.alternativeText || product.name },
    ...(product.slides || []).map((slide) => ({
      src: getMediaImageUrl(slide),
      alt: slide.alternativeText || slide.caption || product.name,
    })),
    { src: contentImage || '', alt: product.name },
    { src: getMediaImageUrl(product.seo?.socialImage), alt: product.name },
  ];
  const productImages = imageCandidates.reduce<typeof imageCandidates>((images, image) => {
    if (image.src && !images.some((candidate) => candidate.src === image.src)) {
      images.push(image);
    }
    return images;
  }, []);
  const primaryImage = productImages[0];
  const secondaryImage = productImages[1];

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
  const productInitial = product.name?.trim().charAt(0).toUpperCase() || '•';

  return (
    <Link href={href} style={{ textDecoration: 'none', display: 'block', height: '100%' }}>
      <div className="group relative flex h-full flex-col bg-white transition-all duration-200 cursor-pointer overflow-hidden" style={{ borderRadius: 8, boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)', border: `1px solid ${markketColors.neutral.gray}` }}>
        <div className="relative aspect-[16/10] overflow-hidden" style={{ background: markketColors.neutral.lightGray }}>
          {primaryImage ? (
            <div className="relative h-full w-full">
              <img
                src={primaryImage.src}
                alt={primaryImage.alt}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              {secondaryImage && (
                <img
                  src={secondaryImage.src}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                />
              )}
              {productImages.length > 1 && (
                <span
                  className="absolute bottom-3 left-3 border border-white/80 bg-white/95 px-2.5 py-1 text-xs font-semibold"
                  style={{ color: markketColors.neutral.charcoal }}
                >
                  {productImages.length} photos
                </span>
              )}
              {(comingSoon || soldOut) && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/45">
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
              aria-hidden="true"
              className="relative flex h-full w-full items-center justify-center overflow-hidden"
              style={{ background: markketColors.warm.sand }}
            >
              <span
                className="absolute -bottom-12 -right-4 select-none font-black leading-none"
                style={{ color: `${markketColors.warm.terracotta}30`, fontSize: 'clamp(10rem, 24vw, 18rem)' }}
              >
                {productInitial}
              </span>
              <span
                className="relative z-10 font-semibold uppercase tracking-[0.18em]"
                style={{ color: markketColors.neutral.charcoal, fontSize: '0.72rem' }}
              >
                {product.name}
              </span>
              {(comingSoon || soldOut) && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                  <Badge size="lg" className="bg-white/10 text-white border-none">
                    {comingSoon ? 'Coming soon' : 'Sold out'}
                  </Badge>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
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

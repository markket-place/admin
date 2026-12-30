import { strapiClient } from '@/markket/api.strapi';
import { notFound } from 'next/navigation';
import { generateSEOMetadata } from '@/markket/metadata';
import { markketplace } from '@/markket/config';
import { Store } from "@/markket/store.d";
import { Metadata } from "next";
import { extractRichTextImageUrl, richTextToPlainText, } from '@/markket/richtext.utils';
import type { Product } from '@/markket/product';
import type { Article } from '@/markket/article';
import type { Event } from '@/markket/event';
import type { Page } from '@/markket/page';
import type { Category } from '@/markket/category';
import { categoryHasPublishedContent } from '@/markket/helpers.categories';
import { isPublished } from '@/markket/helpers.publication';
import { cache } from 'react';
import './storefront-rails.css';
import StorefrontHome from '@/app/components/storefront.home.page';

const getStoreCached = cache((slug: string) => strapiClient.getStore(slug));
const getHomePageCached = cache((slug: string) => strapiClient.getPage('home', slug));

interface PageProps {
  params: Promise<{ slug: string }>;
}

function compact(value?: string | null, max = 96) {
  if (!value) return '';
  const clean = value.trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}...` : clean;
}

function imageOrFallback(...candidates: Array<string | undefined | null>): string | undefined {
  return candidates.find((item): item is string => typeof item === 'string' && item.length > 0);
}

function mediaImageUrl(media?: {
  formats?: {
    large?: { url?: string | null };
    medium?: { url?: string | null };
    small?: { url?: string | null };
    thumbnail?: { url?: string | null };
  };
  url?: string | null;
} | null): string | undefined {
  if (!media) return undefined;

  return imageOrFallback(
    media.formats?.large?.url,
    media.formats?.medium?.url,
    media.formats?.small?.url,
    media.formats?.thumbnail?.url,
    media.url,
  );
}

function getImageAlt(value: string | null | undefined, fallback: string) {
  const alt = value?.trim();
  if (!alt || /^(add|create)\s+(a\s+)?(new\s+)?slide(?:\s+\d+)?[.!]?$/i.test(alt)) {
    return fallback;
  }
  return alt;
}

function toAbsoluteUrl(path?: string): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  const base = (process.env.NEXT_PUBLIC_MARKKETPLACE_URL || markketplace.markket_url || '').replace(/\/$/, '');
  if (!base) return path;
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  const response = await getStoreCached(slug);
  const store = response?.data?.[0] as Store;
  const slides = store?.slides || [];
  const siteUrl = (process.env.NEXT_PUBLIC_MARKKETPLACE_URL || markketplace.markket_url || '').replace(/\/$/, '');
  const storefrontUrl = siteUrl ? `${siteUrl}/${slug}` : `/${slug}`;
  const homepageUrl = siteUrl || '/';
  const structuredImage = toAbsoluteUrl(imageOrFallback(slides[0]?.url, store?.seo?.socialImage?.url, store?.logo?.url));
  const structuredLogo = toAbsoluteUrl(imageOrFallback(store?.logo?.url, store?.seo?.socialImage?.url));
  const structuredDescription = compact(
    store?.seo?.metaDescription
    || `Discover ${store?.title || slug}`,
    200
  );

  const storefrontJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${storefrontUrl}#webpage`,
        url: storefrontUrl,
        name: store?.title || slug,
        description: structuredDescription,
        isPartOf: {
          '@id': `${homepageUrl}#website`,
        },
        about: {
          '@id': `${storefrontUrl}#store`,
        },
        primaryImageOfPage: structuredImage ? { '@type': 'ImageObject', url: structuredImage } : undefined,
      },
      {
        '@type': 'Store',
        '@id': `${storefrontUrl}#store`,
        name: store?.title || slug,
        url: storefrontUrl,
        description: structuredDescription,
        image: structuredImage,
        logo: structuredLogo,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: homepageUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: store?.title || slug,
            item: storefrontUrl,
          },
        ],
      },
    ],
  };

  const seoMetadata = await generateSEOMetadata({
    slug,
    entity: {
      seo: store?.seo,
      description: store?.description || undefined,
      logo: store?.logo,
      id: store?.id?.toString(),
      url: `/${slug}`,
    },
    type: 'website',
    defaultDescription: `Welcome to ${store?.title || 'our store'}`,
    keywords: ['homepage', 'stores', 'products', 'events', 'marketplace'],
  });

  return {
    ...seoMetadata,
    other: {
      ...seoMetadata.other,
      'jsonld': JSON.stringify(storefrontJsonLd),
    }
  };
}

export default async function StorePage({
  params
}: PageProps) {
  const { slug } = await params;

  if (slug === 'favicon.ico') {
    notFound();
  }

  const [response, pageQuery] = await Promise.all([
    getStoreCached(slug),
    getHomePageCached(slug),
  ]);
  const homePage = pageQuery?.data?.[0];
  const store = response?.data?.[0];

  if (!store) {
    notFound();
  }

  const visibilityRef = String(store.documentId || store.slug || slug);

  const now = new Date();
  const [visibilityResponse, productsResponse, postsResponse, upcomingEventsResponse, pagesResponse, categoriesResponse] = await Promise.all([
    strapiClient.getStoreVisibility(visibilityRef),
    strapiClient.getProducts({ page: 1, pageSize: 100 }, { filter: '', sort: 'updatedAt:desc' }, slug),
    strapiClient.getPosts({ page: 1, pageSize: 6 }, { sort: 'updatedAt:desc' }, slug),
    strapiClient.getEvents(slug, {
      filter: { startDate: { $gte: now.toISOString() } },
      sort: 'startDate:asc',
      paginate: { page: 1, pageSize: 6 },
      status: 'published',
    }),
    strapiClient.getPages(slug),
    strapiClient.getCategories(slug),
  ]);

  const pastEventsResponse = await (async () => {
    const upcoming = (upcomingEventsResponse?.data || []) as Event[];
    if (upcoming.length > 0) {
      return null;
    }

    return await strapiClient.getEvents(slug, {
      filter: { startDate: { $lt: now.toISOString() } },
      sort: 'startDate:desc',
      paginate: { page: 1, pageSize: 6 },
      status: 'published',
    });
  })();

  const visibility = visibilityResponse;
  const visibilityCounts = visibility?.content_summary;
  const showShop = visibility ? visibility.show_shop : true;
  const showBlog = visibility ? visibility.show_blog : true;
  const showEvents = visibility ? visibility.show_events : true;
  const showAbout = visibility ? visibility.show_about : true;
  const products = (productsResponse?.data || []) as Product[];
  const posts = (postsResponse?.data || []) as Article[];
  const upcomingEvents = (upcomingEventsResponse?.data || []) as Event[];
  const pastEvents = (pastEventsResponse?.data || []) as Event[];
  const eventsToDisplay = upcomingEvents.length > 0 ? upcomingEvents : pastEvents;
  const isShowingPastOnly = upcomingEvents.length === 0 && pastEvents.length > 0;
  const pages = (pagesResponse?.data || []) as Page[];
  const categories = ((categoriesResponse?.data || []) as Category[])
    .filter(categoryHasPublishedContent);
  const publishedProducts = products.filter((item) => isPublished(item));
  const publishedPosts = posts.filter((item) => isPublished(item));
  const publishedPages = pages.filter((item) => isPublished(item));
  const slides = (store?.slides || [])
    .map((slide, index) => ({
      src: imageOrFallback(slide?.formats?.large?.url, slide?.formats?.medium?.url, slide?.formats?.small?.url, slide?.url),
      alt: getImageAlt(slide?.alternativeText || slide?.caption, `${store?.title || slug} — image ${index + 1}`),
      key: slide?.documentId || slide?.id || slide?.hash || slide?.url || 'slide',
    }))
    .filter((slide): slide is { src: string; alt: string; key: string | number } => !!slide.src);

  const storeImages = slides.length === 0
    ? ([
      mediaImageUrl(store?.cover)
      && {
        src: mediaImageUrl(store?.cover) as string,
        alt: getImageAlt(store?.cover?.alternativeText || store?.cover?.caption, `${store.title} cover`),
        key: 'cover',
      },
      mediaImageUrl(store?.seo?.socialImage)
      && {
        src: mediaImageUrl(store?.seo?.socialImage) as string,
        alt: getImageAlt(store?.seo?.socialImage?.alternativeText || store?.seo?.socialImage?.caption, store.seo?.metaTitle || store.title),
        key: 'social',
      },
    ].filter(Boolean) as { src: string; alt: string; key: string }[])
    : [];

  const descriptionText = richTextToPlainText(store.description);
  const hasStoreDescription = Boolean(descriptionText?.trim());
  const shouldRenderRichDescription = !homePage?.title && hasStoreDescription;
  const hasHomePageBlocks = Boolean(homePage?.content?.length);

  const aboutPages = publishedPages.filter((page) => !['home', 'about', 'blog', 'products', 'events', 'newsletter'].includes(page.slug || ''));

  const featuredProduct = publishedProducts[0];
  const featuredPost = publishedPosts[0];
  const featuredEvent = eventsToDisplay[0];
  const featuredAbout = aboutPages[0];
  const heroImage = imageOrFallback(
    extractRichTextImageUrl(homePage?.content),
    mediaImageUrl(store?.cover as any),
    mediaImageUrl(store?.seo?.socialImage as any),
    slides[0]?.src,
    slides[1]?.src,
    slides[2]?.src,
    mediaImageUrl(featuredPost?.cover as any),
    mediaImageUrl(featuredEvent?.thumbnail as any),
    mediaImageUrl(featuredAbout?.seo?.socialImage as any),
    mediaImageUrl(featuredProduct?.thumbnail as any),
    storeImages.find((image) => image.key !== 'logo')?.src,
  ) || '';

  const categoryRails = categories
    .map((category) => ({
      category: {
        documentId: category.documentId,
        name: category.name,
        slug: category.slug,
      },
      products: (category.products || [])
        .filter((product) => isPublished(product))
        .filter((product) => {
          const productStoreSlugs = product.stores?.map((productStore) => productStore.slug).filter(Boolean);
          return !productStoreSlugs?.length || productStoreSlugs.includes(slug);
        })
        .sort((a, b) => Date.parse(b.updatedAt || '') - Date.parse(a.updatedAt || '')),
    }))
    .filter((rail) => rail.products.length > 0);
  const uncategorizedProducts = publishedProducts.filter((product) => !product.category);

  return (
    <StorefrontHome
      homePage={homePage}
      store={store}
      slug={slug}
      heroImage={heroImage}
      hasHomePageBlocks={hasHomePageBlocks}
      shouldRenderRichDescription={shouldRenderRichDescription}
      publishedProducts={publishedProducts}
      publishedPosts={publishedPosts}
      eventsToDisplay={eventsToDisplay}
      aboutPages={aboutPages}
      showShop={showShop}
      showBlog={showBlog}
      showEvents={showEvents}
      showAbout={showAbout}
      isShowingPastOnly={isShowingPastOnly}
      slides={slides}
      storeImages={storeImages}
      productsCount={Math.max(visibilityCounts?.products_count || 0, publishedProducts.length)}
      categoryRails={categoryRails}
      uncategorizedProducts={uncategorizedProducts}
    />
  );
};

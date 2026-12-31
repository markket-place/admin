import { cache } from 'react';
import { strapiClient } from '@/markket/api.strapi';
import { generateSEOMetadata } from '@/markket/metadata';
import { markketplace } from '@/markket/config';
import { Metadata } from "next";

export const revalidate = 300;

import HomePageComponent from '@/app/components/ui/markket.home.page';
import type { Article } from '@/markket/article';
import type { Store } from '@/markket/store.d';
import type { Page } from '@/markket/page.d';
import type { Event } from '@/markket/event.d';
import type { Product } from '@/markket/product.d';

// Centralized cache helper so we don't fetch anything twice
const getHomepageData = cache(async () => {
  const [
    storeRes,
    pageRes,
    storesResponse,
    communityPostsResponse,
    communityEventsResponse,
    communityPagesResponse,
    communityProductsResponse
  ] = await Promise.all([
    strapiClient.getStore(),
    strapiClient.getPage('home'),
    strapiClient.getStores(
      {
        page: 1,
        pageSize: 12
      },
      {
        filters: { 'is_active': { $eq: true } },
        sort: 'updatedAt:desc'
      }
    ),
    strapiClient.getCommunityPosts({ page: 1, pageSize: 12 }, { sort: 'publishedAt:desc' }),
    strapiClient.getCommunityEvents({ page: 1, pageSize: 12 }, { sort: 'startDate:asc' }),
    strapiClient.getCommunityPages({ page: 1, pageSize: 12 }, { sort: 'createdAt:desc' }),
    strapiClient.getCommunityProducts({ page: 1, pageSize: 36 }, { sort: 'updatedAt:desc' }),
  ]);

  return {
    store: storeRes?.data?.[0],
    page: pageRes?.data?.[0],
    storesResponse,
    communityPostsResponse,
    communityEventsResponse,
    communityPagesResponse,
    communityProductsResponse
  };
});

// Helper utilities remain the same...
const prioritizeWithImage = <T,>(items: T[], hasImage: (item: T) => boolean): T[] => {
  return items
    .map((item, index) => ({ item, index, imagePriority: hasImage(item) ? 0 : 1 }))
    .sort((a, b) => a.imagePriority - b.imagePriority || a.index - b.index)
    .map(({ item }) => item);
};
const articleHasImage = (article: Article) => Boolean(article?.cover?.formats?.medium?.url || article?.cover?.formats?.small?.url || article?.cover?.url || article?.seo?.socialImage?.url || article?.store?.logo?.url);
const storeHasImage = (store: Store) => Boolean(store?.logo?.url || store?.cover?.url || store?.seo?.socialImage?.url);
const pageHasImage = (page: Page) => Boolean(page?.store?.logo?.url || page?.seo?.socialImage?.url);
const eventHasImage = (event: Event) => Boolean(event?.thumbnail?.formats?.medium?.url || event?.thumbnail?.formats?.small?.url || event?.thumbnail?.url || event?.slides?.[0]?.formats?.medium?.url || event?.slides?.[0]?.formats?.small?.url || event?.slides?.[0]?.url || event?.seo?.socialImage?.url);
const productHasImage = (product: Product) => Boolean(product?.thumbnail?.url || product?.slides?.[0]?.formats?.medium?.url || product?.slides?.[0]?.formats?.small?.url || product?.slides?.[0]?.url || product?.seo?.socialImage?.url);
const getStorefrontKey = <T extends { store?: { slug?: string } }>(item: T, fallback: string) => item?.store?.slug || fallback;
const limitOnePerStorefront = <T extends { store?: { slug?: string }; documentId?: string | number; id?: string | number }>(items: T[]): T[] => {
  const seen = new Set<string>();
  return items.filter((item, index) => {
    const key = getStorefrontKey(item, `${item.documentId || item.id || index}`);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
const toAbsoluteUrl = (path?: string) => {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${markketplace.markket_url.replace(/\/$/, '')}${path.startsWith('/') ? '' : '/'}${path}`;
};

// ----------------------------------------------------
// Generate Metadata and JSON-LD
// ----------------------------------------------------
export async function generateMetadata(): Promise<Metadata> {
  const { page, store, communityProductsResponse, communityEventsResponse } = await getHomepageData();
  const storeSlug = process.env.NEXT_PUBLIC_MARKKET_STORE_SLUG || markketplace.slug;
  const homepageTitle = page?.title || 'Home';
  const homepageDescription = page?.seo?.metaDescription || 'Discover independent stores, products, events, and stories on Markketplace.';

  const communityEvents = prioritizeWithImage((communityEventsResponse?.data || []) as Event[], eventHasImage);

  const communityProducts = [...(communityProductsResponse.data ?? [])];

  const diversifiedProducts = [] as Product[];
  const remaining = [...communityProducts] as any[];

  while (remaining.length) {
    const used = new Set<string>();

    for (let i = 0; i < remaining.length;) {
      const storeId = remaining[i].stores?.[0]?.documentId;

      if (!storeId || !used.has(storeId)) {
        diversifiedProducts.push(remaining.splice(i, 1)[0]);
        if (storeId) used.add(storeId);
      } else {
        i++;
      }
    }
  }

  // Define JSON-LD structures
  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: store?.title || page?.title || 'Markketplace',
    url: markketplace.markket_url,
    description: page?.seo?.metaDescription || store?.seo?.metaDescription,
  };

  const jsonLdSchemas: any[] = [websiteJsonLd];

  if (diversifiedProducts.length > 0) {
    jsonLdSchemas.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Featured Products',
      itemListElement: communityProducts.slice(0, 8).map((_product, index) => {
        const product = _product as Product;
        const storeSlug = product?.stores?.[0]?.slug;
        const image = product?.thumbnail?.url || product?.slides?.[0]?.formats?.medium?.url || product?.slides?.[0]?.formats?.small?.url || product?.slides?.[0]?.url || product?.seo?.socialImage?.url;
        return {
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "Product",
            name: product.name,
            description: product?.seo?.metaDescription || product?.description || undefined,
            image: image ? toAbsoluteUrl(image) : undefined,
            url: storeSlug ? `${markketplace.markket_url}/${storeSlug}/products/${product.slug}` : undefined,
            offers: typeof product.usd_price === 'number' && product.usd_price > 0
              ? {
                "@type": "Offer",
                priceCurrency: 'USD',
                price: (product.usd_price / 100).toFixed(2),
                availability: 'https://schema.org/InStock',
              }
              : undefined,
          }
        };
      }),
    });
  }

  if (communityEvents.length > 0) {
    jsonLdSchemas.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Upcoming Events',
      itemListElement: communityEvents.slice(0, 15).map((event, index) => {
        const storeSlug = (event as any)?.stores?.[0]?.slug;
        const image = event?.thumbnail?.formats?.medium?.url || event?.thumbnail?.formats?.small?.url || event?.thumbnail?.url || event?.slides?.[0]?.formats?.medium?.url || event?.slides?.[0]?.formats?.small?.url || event?.slides?.[0]?.url || event?.seo?.socialImage?.url;
        return {
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "Event",
            name: event.name,
            startDate: event.startDate,
            endDate: event.endDate || undefined,
            eventAttendanceMode: 'https://schema.org/MixedEventAttendanceMode',
            eventStatus: 'https://schema.org/EventScheduled',
            image: image ? toAbsoluteUrl(image) : undefined,
            description: event?.seo?.metaDescription || event?.description || undefined,
            url: storeSlug ? `${markketplace.markket_url}/${storeSlug}/events/${event.slug}` : undefined,
            offers: typeof event.usd_price === 'number' && event.usd_price > 0
              ? {
                "@type": "Offer",
                priceCurrency: 'USD',
                price: (event.usd_price / 100).toFixed(2),
                availability: 'https://schema.org/InStock',
              }
              : undefined,
          }
        };
      }),
    });
  }

  const seoMetadata = await generateSEOMetadata({
    slug: storeSlug,
    entity: {
      seo: page?.seo,
      title: homepageTitle,
      url: `/`,
    },
    type: 'website',
    defaultTitle: homepageTitle,
    defaultDescription: homepageDescription,
    keywords: ['homepage', 'stores', 'products', 'events', 'marketplace'],
  });

  // Next.js maps this directly to <script type="application/ld+json"> inside <head>
  return {
    ...seoMetadata,
    other: {
      ...seoMetadata.other,
      'jsonld': JSON.stringify(jsonLdSchemas),
    }
  };
};

// ----------------------------------------------------
// Render Phase
// ----------------------------------------------------
export default async function Home() {
  const EXCLUDED_PAGE_SLUGS = ['about', 'newsletter', 'products', 'events', 'blog', 'contact'];

  const {
    store,
    page,
    storesResponse,
    communityPostsResponse,
    communityEventsResponse,
    communityPagesResponse,
    communityProductsResponse
  } = await getHomepageData();

  const communityPosts = prioritizeWithImage(
    limitOnePerStorefront((communityPostsResponse?.data || []) as Article[]),
    articleHasImage,
  );
  const featuredStores = prioritizeWithImage((storesResponse?.data || []) as Store[], storeHasImage);
  const allPages = (communityPagesResponse?.data || []) as Page[];
  const communityPages = prioritizeWithImage(
    limitOnePerStorefront(allPages.filter(p => !EXCLUDED_PAGE_SLUGS.includes((p as any)?.slug || ''))),
    pageHasImage,
  );
  const communityEvents = prioritizeWithImage((communityEventsResponse?.data || []) as Event[], eventHasImage);

  const communityProducts = [...(communityProductsResponse.data ?? [])];

  const diversifiedProducts = [] as any[];
  const remaining = [...communityProducts] as any[];

  while (remaining.length) {
    const used = new Set<string>();

    for (let i = 0; i < remaining.length;) {
      const storeId = remaining[i].stores?.[0]?.documentId;

      if (!storeId || !used.has(storeId)) {
        diversifiedProducts.push(remaining.splice(i, 1)[0]);
        if (storeId) used.add(storeId);
      } else {
        i++;
      }
    }
  }


  return (
    <HomePageComponent
      store={store}
      page={page}
      communityPosts={communityPosts}
      featuredStores={featuredStores}
      communityPages={communityPages}
      communityEvents={communityEvents}
      communityProducts={diversifiedProducts}
    />
  );
};

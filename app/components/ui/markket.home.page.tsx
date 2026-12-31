'use client';

import Link from "next/link";
import {
  IconRocket, IconBuildingStore,
  IconSparkles, IconArrowRight,
  IconCalendar,
} from "@tabler/icons-react";
import { Store, Page, Article, Event, Product } from "@/markket";
import PageContent from '@/app/components/ui/page.content';
import { markketColors } from "@/markket/colors.config";
import { extractRichTextImageUrl, richTextToPlainText, stripMarkdown } from '@/markket/richtext.utils';
import { formatPriceRange, summarizePrices, variantPreview } from '@/markket/helpers.prices';
import { StorefrontCarousel } from '@/app/components/ui/storefront.carousel';
import { FeatureCard } from '@/app/components/ui/feature.card';
import { useAuth } from '@/app/providers/auth.provider';
import { useEffect, useState } from 'react';

const features = [
  {
    icon: IconRocket,
    title: "Start selling in minutes",
    description: "No migration needed — list a few things, take payments with Stripe, ship from home or our warehouse",
    color: markketColors.sections.events.main,
  },
  {
    icon: IconBuildingStore,
    title: "Your store, your brand",
    description: "A storefront that looks like you — no invasive trackers, no platform interference",
    color: markketColors.sections.shop.main,
  },
  {
    icon: IconSparkles,
    title: "Open and flexible",
    description: "Built on open standards with dev tools and templates, so you can grow beyond the basics",
    color: markketColors.rosa.main,
  },
];

const pickBestImage = (...values: Array<string | undefined | null>) => {
  return values.find((value): value is string => Boolean(value));
};

const createFallbackCoverUrl = (seed: string, width: number, height: number) => {
  const safeSeed = encodeURIComponent(seed || 'markket');
  return `https://picsum.photos/seed/${safeSeed}/${width}/${height}?grayscale&blur=1`;
};

const hasValidTimeZone = (value?: string) => {
  if (!value) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format(new Date());
    return true;
  } catch {
    return false;
  }
};

const formatEventDate = (value?: string, timeZone?: string) => {
  if (!value) return 'TBD';

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'TBD';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...(hasValidTimeZone(timeZone) ? { timeZone } : {}),
  }).format(parsed);
};

type HomePageProps = {
  store?: Store;
  page?: Page;
  communityPosts?: Article[];
  featuredStores?: Store[];
  communityPages?: Page[];
  communityEvents?: Event[];
  communityProducts?: Product[];
};

const SectionLabel = ({ num, label, color }: { num: string; label: string; color?: string }) => (
  <span
    className="block text-xs font-semibold uppercase tracking-widest font-mono mb-1"
    style={{ color: color || markketColors.neutral.mediumGray }}
  >
    {num} — {label}
  </span>
);

// ** Instance homepage **/
const HomePage = ({
  store,
  page,
  communityPosts = [],
  featuredStores = [],
  communityPages = [],
  communityEvents = [],
  communityProducts = []
}: HomePageProps) => {
  const { maybe } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isLoggedIn = mounted && maybe();

  return (
    <main className="min-h-screen bg-white text-gray-900 selection:bg-rose-100 selection:text-rose-900 antialiased">

      {/* ── 00 — STORES ───────────────────────────────────── */}
      <section className="py-20 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-10">
            <div>
              <SectionLabel num="00" label="The storefronts" color={markketColors.sections.shop.main} />
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-950 mt-1">
                Shop Independent Creators
              </h1>
              <p className="text-gray-500 text-sm mt-1">Real shops by real people — small businesses, artists and digital makers.</p>
            </div>
            <Link
              href="/stores"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-gray-950 transition-colors group"
            >
              All stores <IconArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          {featuredStores.length > 0 ? (
            <StorefrontCarousel stores={featuredStores} />
          ) : (
              <div className="flex flex-col items-center justify-center text-center p-16 border-2 border-dashed border-gray-200 rounded-3xl bg-gray-50/50 backdrop-blur-sm">
                <p className="text-gray-500 mb-4 font-medium text-lg">No stores live yet.</p>
                <Link
                  href="/auth/magic"
                  className="px-6 py-3 text-sm font-bold text-white rounded-xl shadow-md hover:opacity-95 hover:shadow-lg transition-all active:scale-[0.98]"
                  style={{ backgroundColor: markketColors.rosa.main }}
                >
                  Open a store
                </Link>
            </div>
          )}
        </div>
      </section>

      {/* ── 01 — ABOUT THE NETWORK (narrow band) ────────────── */}
      <section
        className="py-10 border-b border-gray-100"
        style={{ backgroundColor: markketColors.neutral.offWhite }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-10">
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-gray-950 whitespace-nowrap">
              {store?.seo?.metaTitle || 'Small stores, big possibilities'}
            </h2>
            <p className="text-gray-500 text-sm leading-relaxed max-w-2xl">
              {store?.seo?.metaDescription ||
                'An indie marketplace for makers and small shops. Browse what people are making, buy direct — no algorithms, just the latest from real stores.'}
            </p>
          </div>
        </div>
      </section>

      {/* ── 02 — SHOP ───────────────────────────────────── */}
      {communityProducts.length > 0 && (
        <section
          className="py-24 border-b border-gray-100"
          style={{ backgroundColor: `${markketColors.sections.shop.light}25` }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-12">
              <div>
                <SectionLabel num="02" label="Shop" color={markketColors.sections.shop.main} />
                <h2 className="text-3xl font-black text-gray-950 mt-1">Latest products</h2>
                <p className="text-gray-500 mt-1">New listings from independent stores — art, goods, downloads and services.</p>
              </div>
              <Link
                href="/stores"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-gray-200 bg-white text-sm font-bold text-gray-700 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all active:scale-[0.98] group"
              >
                All stores <IconArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {communityProducts.slice(0, 6).map((product) => {
                const storeSlug = (product as any)?.stores?.[0]?.slug;
                const contentImage = extractRichTextImageUrl(product?.description as string);
                const productImage = pickBestImage(
                  contentImage,
                  product?.thumbnail?.url,
                  product?.slides?.[0]?.formats?.medium?.url,
                  product?.slides?.[0]?.formats?.small?.url,
                  product?.slides?.[0]?.formats?.thumbnail?.url,
                  product?.slides?.[0]?.url,
                );
                const href = storeSlug ? `/${storeSlug}/products/${product.slug}` : '/stores';
                const summary = summarizePrices(product);
                const price = formatPriceRange(summary);
                const options = variantPreview(summary);
                const soldOut = summary.allSoldOut;
                const storeTitle = (product as any)?.stores?.[0]?.title || storeSlug;

                return (
                  <Link
                    key={product.documentId || product.id}
                    href={href}
                    className="group flex flex-col h-full overflow-hidden bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                    aria-label={`View product: ${product.name}`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-gray-100">
                      {productImage ? (
                        <img
                          src={productImage}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                          loading="lazy"
                        />
                      ) : (
                          <div
                            className="w-full h-full bg-cover bg-center relative"
                            style={{ backgroundImage: `url(${createFallbackCoverUrl([product.name, product.slug, storeSlug].filter(Boolean).join('-') || product.id?.toString() || 'product', 900, 520)})` }}
                          >
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/30 via-transparent to-transparent" />
                        </div>
                      )}
                      {soldOut && (
                        <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px] flex items-center justify-center">
                          <span className="text-xs font-bold uppercase tracking-widest text-white border border-white/40 rounded-full px-4 py-1.5">Sold out</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col flex-1 p-6">
                      <div className="flex items-center gap-2 mb-3">
                        {storeTitle && (
                          <span className="text-xs font-bold text-cyan-700 bg-cyan-50 px-2.5 py-1 rounded-md">{storeTitle}</span>
                        )}
                        {options && (
                          <span className="text-xs text-gray-500 font-medium tracking-wide truncate" title={options}>{options}</span>
                        )}
                      </div>

                      <h3 className="text-lg font-bold text-gray-950 group-hover:text-cyan-600 transition-colors line-clamp-2 leading-snug mb-1">
                        {product.name}
                      </h3>
                      <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed mb-4">
                        {product?.seo?.metaDescription || stripMarkdown(product?.description as string) || `From ${storeTitle || 'an independent store'}.`}
                      </p>

                      <div className="flex items-center justify-between mt-auto pt-3 border-t border-gray-100">
                        <span className="text-base font-black text-gray-950 tracking-tight">{price || 'See options'}</span>
                        <span
                          className="text-sm font-semibold flex items-center gap-1 group-hover:gap-2 transition-all duration-150"
                          style={{ color: markketColors.sections.shop.main }}
                        >
                          {soldOut ? 'View' : 'Shop'} <IconArrowRight size={14} className="stroke-[2.5]" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── 03 — BLOG ───────────────────────────────────────── */}
      {communityPosts.length > 0 && (
        <section className="py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-12">
              <div>
                <SectionLabel num="03" label="Articles" color={markketColors.sections.blog.main} />
                <h2 className="text-3xl font-black text-gray-950 mt-1">Latest stories</h2>
                <p className="text-gray-500 mt-1">Articles and updates from store owners.</p>
              </div>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-gray-200 text-sm font-bold text-gray-700 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all active:scale-[0.98] group"
              >
                All articles <IconArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {communityPosts.slice(0, 6).map((post) => {
                const contentImage = extractRichTextImageUrl(post?.content);
                const coverUrl = pickBestImage(
                  contentImage,
                  post?.cover?.formats?.medium?.url,
                  post?.cover?.formats?.small?.url,
                  post?.cover?.formats?.thumbnail?.url,
                  post?.cover?.url,
                  post?.seo?.socialImage?.formats?.medium?.url,
                  post?.seo?.socialImage?.formats?.small?.url,
                  post?.seo?.socialImage?.formats?.thumbnail?.url,
                  post?.seo?.socialImage?.url,
                  post?.store?.logo?.formats?.small?.url,
                  post?.store?.logo?.formats?.thumbnail?.url,
                  post?.store?.logo?.url,
                );
                const storeSlug = post?.store?.slug;
                const href = storeSlug ? `/${storeSlug}/blog/${post.slug}` : '/docs';
                const fallbackCoverUrl = createFallbackCoverUrl(
                  [post.title, post.slug, post.documentId, storeSlug].filter(Boolean).join('-') || post.id?.toString() || 'blog-post',
                  900,
                  520,
                );

                return (
                  <Link
                    key={post.documentId || post.id}
                    href={href}
                    className="group flex flex-col h-full overflow-hidden bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                    aria-label={`Read article: ${post.title}`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-gray-100">
                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                          loading="lazy"
                        />
                      ) : (
                          <div
                            className="w-full h-full bg-cover bg-center relative"
                            style={{ backgroundImage: `url(${fallbackCoverUrl})` }}
                          >
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 via-transparent to-transparent" />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col flex-1 p-6">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-md">Article</span>
                        {post?.store?.title && (
                          <span className="text-xs text-gray-500 font-medium tracking-wide">{post.store.title}</span>
                        )}
                      </div>

                      <h3 className="text-lg font-bold text-gray-950 group-hover:text-rose-600 transition-colors line-clamp-2 leading-snug mb-2">
                        {post.title}
                      </h3>
                      <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed mb-4">
                        {post?.seo?.metaDescription || richTextToPlainText(post?.content)?.slice(0, 160) || `A story from ${post?.store?.title || 'the community'}.`}
                      </p>

                      <span
                        className="text-sm font-semibold mt-auto flex items-center gap-1 group-hover:gap-2 transition-all duration-150"
                        style={{ color: markketColors.sections.blog.main }}
                      >
                        Read <IconArrowRight size={14} className="stroke-[2.5]" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── 04 — EVENTS ──────────────────────────────────── */}
      {communityEvents.length > 0 && (
        <section
          className="py-24 border-t border-gray-100"
          style={{ backgroundColor: `${markketColors.sections.events.light}25` }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-12">
              <div>
                <SectionLabel num="04" label="Events" color={markketColors.sections.events.main} />
                <h2 className="text-3xl font-black text-gray-950 mt-1">Upcoming events</h2>
                <p className="text-gray-500 mt-1">Workshops, drops and meetups hosted by store owners.</p>
              </div>
              <Link
                href="/events"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-gray-200 bg-white text-sm font-bold text-gray-700 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all active:scale-[0.98] group"
              >
                All events <IconArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {communityEvents.slice(0, 9).map((event: Event) => {
                const thumbnailUrl = pickBestImage(
                  event?.thumbnail?.formats?.medium?.url,
                  event?.thumbnail?.formats?.small?.url,
                  event?.thumbnail?.formats?.thumbnail?.url,
                  event?.thumbnail?.url,
                  event?.slides?.[0]?.formats?.medium?.url,
                  event?.slides?.[0]?.formats?.small?.url,
                  event?.slides?.[0]?.formats?.thumbnail?.url,
                  event?.slides?.[0]?.url,
                  event?.seo?.socialImage?.formats?.medium?.url,
                  event?.seo?.socialImage?.formats?.small?.url,
                  event?.seo?.socialImage?.formats?.thumbnail?.url,
                  event?.seo?.socialImage?.url,
                  (event as any)?.stores?.[0]?.Logo?.formats?.small?.url,
                  (event as any)?.stores?.[0]?.Logo?.formats?.thumbnail?.url,
                  (event as any)?.stores?.[0]?.Logo?.url,
                );
                const storeSlug = (event as any)?.stores?.[0]?.slug;
                const href = storeSlug ? `/${storeSlug}/events/${event.slug}` : '/stores';
                const eventDate = formatEventDate(event.startDate, event.timezone);

                return (
                  <Link
                    key={event.documentId || event.id}
                    href={href}
                    className="group flex flex-col h-full overflow-hidden bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                    aria-label={`View event: ${event.name}`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-gray-50">
                      {thumbnailUrl ? (
                        <img
                          src={thumbnailUrl}
                          alt={event.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                          loading="lazy"
                        />
                      ) : (
                          <div
                            className="w-full h-full flex flex-col items-center justify-center p-6 text-center"
                            style={{ backgroundColor: markketColors.sections.events.light, color: markketColors.sections.events.main }}
                          >
                            <IconCalendar size={32} className="mb-1 animate-pulse" />
                            <span className="text-sm font-bold tracking-wide">Live Stream / Meetup</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col flex-1 p-6">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md inline-flex items-center gap-1">
                          <IconCalendar size={12} /> {eventDate}
                        </span>
                        {(event as any)?.stores?.[0]?.title && (
                          <span className="text-xs text-gray-500 font-medium tracking-wide">{(event as any).stores[0].title}</span>
                        )}
                      </div>

                      <h3 className="text-lg font-bold text-gray-950 group-hover:text-emerald-600 transition-colors line-clamp-2 leading-snug mb-2">
                        {event.name}
                      </h3>
                      <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed mb-4">
                        {event?.seo?.metaDescription || stripMarkdown(event?.description as string)?.slice(0, 160) || `Hosted by ${(event as any)?.stores?.[0]?.title || 'a store'}.`}
                      </p>

                      <span
                        className="text-sm font-semibold mt-auto flex items-center gap-1 group-hover:gap-2 transition-all duration-150"
                        style={{ color: markketColors.sections.events.main }}
                      >
                        Details <IconArrowRight size={14} className="stroke-[2.5]" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── CUSTOM PAGE CONTENT ───────────────────────────── */}
      {page?.content && (
        <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageContent params={{ page }} />
        </section>
      )}

      {/* ── 05 — PAGES ──────────────────────────────────── */}
      {communityPages.length > 0 && (
        <section
          className="py-24 border-t border-gray-100"
          style={{ backgroundColor: markketColors.neutral.offWhite }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-12">
              <SectionLabel num="05" label="Stores" color={markketColors.sections.about.main} />
              <h2 className="text-3xl font-black text-gray-950 mt-1">About the stores</h2>
              <p className="text-gray-500 mt-1">The stories behind the shops.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {communityPages.slice(0, 6).map((p) => {
                const storeSlug = (p as any)?.store?.slug;
                const href = storeSlug ? `/${storeSlug}/about/${p.slug}` : '/stores';
                const logoUrl = pickBestImage(
                  (p as any)?.store?.Logo?.formats?.small?.url,
                  (p as any)?.store?.Logo?.formats?.thumbnail?.url,
                  (p as any)?.store?.Logo?.url,
                );

                return (
                  <Link
                    key={p.documentId || p.id}
                    href={href}
                    className="group flex flex-col p-6 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 h-full"
                    aria-label={`Read: ${p.title}`}
                  >
                    {logoUrl && (
                      <div className="relative h-24 w-full rounded-xl overflow-hidden bg-gray-100 mb-4 border border-gray-50">
                        <img
                          src={logoUrl}
                          alt={(p as any)?.store?.title || storeSlug || 'Creator brand hub logo'}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className="flex flex-col flex-1 gap-2">
                      {storeSlug && (
                        <span className="text-[10px] font-bold tracking-wider uppercase text-gray-400">
                          {(p as any)?.store?.title || storeSlug}
                        </span>
                      )}
                      <h3 className="text-lg font-bold text-gray-950 group-hover:text-indigo-600 transition-colors leading-snug">
                        {p.title}
                      </h3>
                      <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed mb-4">
                        {p.seo?.metaDescription || `More about ${(p as any)?.store?.title || storeSlug || 'this store'}.`}
                      </p>

                      <span
                        className="text-sm font-semibold mt-auto pt-2 inline-flex items-center gap-1 group-hover:gap-2 transition-all duration-150"
                        style={{ color: markketColors.sections.about.main }}
                      >
                        Read more <IconArrowRight size={14} className="stroke-[2.5]" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── 06 — FEATURES ───────────────────────────────── */}
      {communityProducts.length > 0 && (
        <section
          className="py-20 border-b border-gray-100"
          style={{ backgroundColor: markketColors.neutral.offWhite }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10">
              <SectionLabel num="06" label="Selling" color={markketColors.rosa.main} />
              <h2 className="text-3xl font-black text-gray-950 mt-1">Simple to start</h2>
              <p className="text-gray-500 mt-1">List a few things, take payments, and grow at your own pace.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
              {features.map((feature, index) => (
                <FeatureCard
                  key={feature.title}
                  icon={feature.icon}
                  title={feature.title}
                  description={feature.description}
                  color={feature.color}
                  index={index}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── CTA ─────────────────────────────────────────── */}
      <section
        className="py-20 relative overflow-hidden"
        style={{ background: `linear-gradient(135deg, ${markketColors.rosa.main} 0%, ${markketColors.sections.blog.main} 100%)` }}
      >
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-black/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3 pointer-events-none" />

        <div className="max-w-3xl mx-auto px-4 text-center relative z-10">
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight mb-4">
            Sell your work online
          </h2>
          <p className="text-base sm:text-lg text-white/90 font-medium mb-8 max-w-xl mx-auto">
            A simple storefront for physical goods, digital downloads, and events.
          </p>
          <div className="flex flex-wrap justify-center items-center gap-4">
            {isLoggedIn ? (
              <>
                <Link
                  href="/me"
                  className="px-7 py-3.5 bg-white text-base font-bold rounded-2xl shadow-xl shadow-black/10 hover:shadow-2xl hover:bg-gray-50 active:scale-95 transition-all duration-150"
                  style={{ color: markketColors.rosa.main }}
                >
                  Go to your account
                </Link>
                <Link
                  href="/tienda"
                  className="px-7 py-3.5 border border-white/30 text-base font-bold text-white rounded-2xl hover:bg-white/10 hover:border-white/50 active:scale-95 transition-all duration-150 backdrop-blur-sm"
                >
                  View stores
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/auth/magic"
                  className="px-7 py-3.5 bg-white text-base font-bold rounded-2xl shadow-xl shadow-black/10 hover:shadow-2xl hover:bg-gray-50 active:scale-95 transition-all duration-150"
                  style={{ color: markketColors.rosa.main }}
                >
                  Create your store
                </Link>
                <Link
                  href="/about"
                  className="px-7 py-3.5 border border-white/30 text-base font-bold text-white rounded-2xl hover:bg-white/10 hover:border-white/50 active:scale-95 transition-all duration-150 backdrop-blur-sm"
                >
                  About
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

export default HomePage;

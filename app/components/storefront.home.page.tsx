import Link from 'next/link';
import { Container, Title, Text, Stack, Paper, Box, Group, Badge, SimpleGrid } from "@mantine/core";
import { IconArrowRight, } from '@tabler/icons-react';
import StoreLinkButton from '@/app/components/ui/store.link.button';
import PageContent from '@/app/components/ui/page.content';
import RichTextContent from '@/app/components/ui/richtext.content';
import Albums from '@/app/components/ui/albums.grid';
import ProductCard from '@/app/components/ui/product.card';
import { Album } from '@/markket/album';
import { markketColors } from '@/markket/colors.config';
import { type Store, type Page, type Product } from '@/markket';
import type { Article } from '@/markket/article';
import type { Event } from '@/markket/event';
import { extractRichTextImageUrl, richTextToPlainText, stripMarkdown } from '@/markket/richtext.utils';
import { summarizePrices } from '@/markket/helpers.prices';

type StorefrontImage = {
  src: string;
  alt: string;
  key: string | number;
};

function compact(value?: string | null, max = 96) {
  if (!value) return '';
  const clean = value.trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}...` : clean;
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


function compactRich(value: unknown, max = 96) {
  if (!value) return '';
  const plain = stripMarkdown(richTextToPlainText(value as string));
  return compact(plain, max);
}

function imageOrFallback(...candidates: Array<string | undefined | null>): string | undefined {
  return candidates.find((item): item is string => typeof item === 'string' && item.length > 0);
}

function railCardBasis(count: number) {
  if (count <= 2) return '0 0 320px';
  if (count <= 4) return '0 0 292px';
  return '0 0 270px';
}

function formatEventDate(value?: string) {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(parsed);
}

function getMonogram(value?: string) {
  return value?.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('') || 'M';
}

type HomeContentCardProps = {
  href: string;
  title: string;
  description?: string;
  image?: string;
  meta?: string;
  section: 'updates' | 'events';
};

function HomeContentCard({ href, title, description, image, meta, section }: HomeContentCardProps) {
  return (
    <Link href={href} className={`storefront-home-content-card storefront-home-content-card--${section}`}>
      <Paper radius="sm" withBorder className="storefront-home-content-card__paper">
        <Box className={`storefront-home-card-media storefront-home-card-media--${section}`}>
          {image
            ? <img src={image} alt="" aria-hidden="true" loading="lazy" decoding="async" />
            : <span aria-hidden="true">{getMonogram(title)}</span>}
        </Box>
        <Stack gap={6} p="md">
          {meta && (
            <Text size="xs" fw={800} tt="uppercase" className={`storefront-home-content-card__meta storefront-home-content-card__meta--${section}`}>
              {meta}
            </Text>
          )}
          <Text fw={700} lineClamp={2} c={markketColors.neutral.charcoal}>
            {title}
          </Text>
          {description && <Text size="sm" c="dimmed" lineClamp={2}>{description}</Text>}
        </Stack>
      </Paper>
    </Link>
  );
}


type StorefrontHomeProps = {
  homePage?: Page & { albums?: Album[]; Title?: string };
  store: Store & { Description?: any; slug: string };
  slug: string;
  heroImage: string;
  hasHomePageBlocks?: boolean;
  shouldRenderRichDescription?: boolean;
  publishedProducts?: Product[];
  publishedPosts?: Article[];
  eventsToDisplay?: Event[];
  aboutPages?: Page[];
  showShop?: boolean;
  showBlog?: boolean;
  showEvents?: boolean;
  showAbout?: boolean;
  isShowingPastOnly?: boolean;
  slides?: StorefrontImage[];
  storeImages?: StorefrontImage[];
  productsCount?: number;
  categoryRails?: Array<{
    category: { documentId?: string; name?: string; slug?: string };
    products: Product[];
  }>;
  uncategorizedProducts?: Product[];
};

const StorefrontHome = (props: StorefrontHomeProps) => {
  const {
    homePage,
    store,
    slug,
    heroImage,
    hasHomePageBlocks = false,
    shouldRenderRichDescription = false,
    publishedProducts = [],
    publishedPosts = [],
    eventsToDisplay = [],
    aboutPages = [],
    showShop = false,
    showBlog = false,
    showEvents = false,
    showAbout = false,
    isShowingPastOnly = false,
    slides = [],
    storeImages = [],
    productsCount,
    categoryRails = [],
    uncategorizedProducts = [],
  } = props;

  const totalProducts = productsCount ?? publishedProducts.length;
  const heroDescription = homePage?.seo?.metaDescription
    || store?.seo?.metaDescription
    || compactRich(store?.description, 240);
  const contentStats = [
    showShop && publishedProducts.length > 0 ? `${totalProducts} ${totalProducts === 1 ? 'product' : 'products'}` : '',
    showBlog && publishedPosts.length > 0 ? `${publishedPosts.length} ${publishedPosts.length === 1 ? 'update' : 'updates'}` : '',
    showEvents && eventsToDisplay.length > 0 ? `${eventsToDisplay.length} ${eventsToDisplay.length === 1 ? 'date' : 'dates'}` : '',
  ].filter(Boolean);
  const availableActions = [
    showShop && publishedProducts.length > 0 && { href: `/${slug}/products`, label: 'Browse products' },
    showBlog && publishedPosts.length > 0 && { href: `/${slug}/blog`, label: 'Read the latest' },
    showEvents && eventsToDisplay.length > 0 && { href: `/${slug}/events`, label: 'See upcoming dates' },
    showAbout && aboutPages.length > 0 && { href: `/${slug}/about`, label: 'Meet the team' },
  ].filter((action): action is { href: string; label: string } => Boolean(action));
  const primaryAction = availableActions[0];
  const secondaryAction = availableActions[1];
  const heroVisuals = [...slides, ...storeImages].filter((image, index, images) =>
    images.findIndex((candidate) => candidate.src === image.src) === index,
  );
  const mainVisual = heroImage
    ? { src: heroImage, key: 'hero' }
    : heroVisuals[0];
  const secondaryVisuals = heroVisuals
    .filter((image) => image.src !== mainVisual?.src)
    .slice(0, 2);
  const homePosts = publishedPosts.slice(0, 6);
  const homeEvents = eventsToDisplay.slice(0, 6);
  const homeAboutPages = aboutPages.slice(0, 4);
  const storeMonogram = (store.title || store.slug)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

  const featuredProducts = [...publishedProducts]
    .sort((a, b) => {
      const aOut = summarizePrices(a).allSoldOut || a.is_active === false ? 1 : 0;
      const bOut = summarizePrices(b).allSoldOut || b.is_active === false ? 1 : 0;
      if (aOut !== bOut) return aOut - bOut;

      const imageCount = (product: Product) => new Set([
        extractRichTextImageUrl(product.description),
        mediaImageUrl(product.thumbnail),
        mediaImageUrl(product.seo?.socialImage),
        ...(product.slides || []).map((slide) => mediaImageUrl(slide)),
      ].filter(Boolean)).size;

      return imageCount(b) - imageCount(a);
    })
    .slice(0, 6);

  return (
    <>
      <div>
        <Box component="section" className="storefront-home-hero">
          <Container size="lg" className="storefront-home-hero__inner">
            <Stack gap="xl" className="storefront-home-copy">
              <Box>
                {contentStats.length > 0 && (
                  <Text className="storefront-home-kicker">{contentStats.join('  /  ')}</Text>
                )}
                <Title order={1} className="storefront-home-title">
                  {store?.title || store?.seo?.metaTitle}
                </Title>
              </Box>

              {heroDescription && (
                <Text className="storefront-home-description">
                  {heroDescription}
                </Text>
              )}

              {(primaryAction || secondaryAction) && (
                <Group gap="sm" className="storefront-home-actions">
                  {primaryAction && (
                    <Link href={primaryAction.href} className="storefront-home-cta storefront-home-cta--primary">
                      {primaryAction.label}
                      <IconArrowRight size={17} aria-hidden="true" />
                    </Link>
                  )}
                  {secondaryAction && (
                    <Link href={secondaryAction.href} className="storefront-home-cta storefront-home-cta--secondary">
                      {secondaryAction.label}
                    </Link>
                  )}
                </Group>
              )}
            </Stack>

            <Box
              className="storefront-home-visual"
              data-has-photos={mainVisual ? 'true' : 'false'}
              data-detail-count={secondaryVisuals.length}
            >
              <Box className="storefront-home-visual__backplate" aria-hidden="true" />
              <Box className="storefront-home-photo storefront-home-photo--main">
                {mainVisual ? (
                  <img src={mainVisual.src} alt="" aria-hidden="true" decoding="async" />
                ) : store?.logo?.url ? (
                  <img src={store.logo.url} alt="" aria-hidden="true" className="storefront-home-logo" />
                ) : (
                  <span className="storefront-home-monogram" aria-hidden="true">{storeMonogram}</span>
                )}
              </Box>
              {secondaryVisuals.map((image, index) => (
                <Box
                  key={image.key}
                  className={`storefront-home-photo storefront-home-photo--detail storefront-home-photo--detail-${index + 1}`}
                >
                  <img src={image.src} alt="" aria-hidden="true" loading="lazy" decoding="async" />
                </Box>
              ))}
            </Box>
          </Container>
        </Box>

        <Container size="lg" pb="xl">
          <Stack gap="xl">
            {showShop && publishedProducts.length > 0 && (
              <Stack gap="lg">
                <Group justify="space-between" align="flex-end">
                  <Stack gap={2}>
                    <Text size="xs" tt="uppercase" fw={800} style={{ letterSpacing: '0.1em', color: markketColors.sections.shop.main }}>
                      Catalog
                    </Text>
                    <Title order={2} style={{ letterSpacing: '-0.03em' }}>
                      {categoryRails.length > 0 ? 'Browse by category' : 'Featured products'}
                    </Title>
                  </Stack>
                  <StoreLinkButton
                    href={`/${slug}/products`}
                    variant="subtle"
                    radius="xl"
                    rightSection={<IconArrowRight size={16} />}
                    style={{ color: markketColors.sections.shop.main }}
                  >
                    View all
                  </StoreLinkButton>
                </Group>

                {categoryRails.length > 0 ? (
                  <Stack gap="xl">
                    {categoryRails.map(({ category, products }) => (
                      <Stack key={category.documentId || category.slug} gap="sm">
                        <Group justify="space-between" align="center">
                          <Title order={3} size="h4" style={{ letterSpacing: '-0.02em', color: markketColors.neutral.charcoal }}>
                            {category.name || category.slug}
                          </Title>
                          <Link
                            href={`/${slug}/products/c/${category.slug}`}
                            style={{
                              color: markketColors.sections.shop.main,
                              fontSize: 13,
                              fontWeight: 600,
                              textDecoration: 'none',
                            }}
                          >
                            Explore category →
                          </Link>
                        </Group>
                        {products.length <= 3 ? (
                          <SimpleGrid
                            cols={{ base: 1, sm: Math.min(products.length, 2), lg: Math.min(products.length, 3) }}
                            spacing="md"
                            verticalSpacing="md"
                            style={{ maxWidth: products.length === 1 ? 440 : undefined }}
                          >
                            {products.map((product) => (
                              <ProductCard
                                key={product.documentId || product.id || product.slug}
                                product={product}
                                slug={slug}
                                category_slug={category.slug}
                              />
                            ))}
                          </SimpleGrid>
                        ) : (
                            <Group
                              align="flex-start"
                              gap="md"
                              wrap="nowrap"
                              className="storefront-rail"
                              style={{ overflowX: 'auto', paddingTop: 4, paddingBottom: 20, scrollSnapType: 'x mandatory' }}
                            >
                              {products.slice(0, 8).map((product) => (
                                <Box
                                  key={product.documentId || product.id || product.slug}
                                  style={{ flex: railCardBasis(products.length), scrollSnapAlign: 'start' }}
                                >
                                  <ProductCard product={product} slug={slug} category_slug={category.slug} />
                                </Box>
                              ))}
                            </Group>
                        )}
                      </Stack>
                    ))}

                    {uncategorizedProducts.length > 0 && (
                      <Stack gap="sm">
                        <Title order={3} size="h4" style={{ letterSpacing: '-0.02em', color: markketColors.neutral.charcoal }}>
                          More from the catalog
                        </Title>
                        {uncategorizedProducts.length <= 3 ? (
                          <SimpleGrid
                            cols={{ base: 1, sm: Math.min(uncategorizedProducts.length, 2), lg: Math.min(uncategorizedProducts.length, 3) }}
                            spacing="md"
                            verticalSpacing="md"
                            style={{ maxWidth: uncategorizedProducts.length === 1 ? 440 : undefined }}
                          >
                            {uncategorizedProducts.map((product) => (
                              <ProductCard key={product.documentId || product.id || product.slug} product={product} slug={slug} />
                            ))}
                          </SimpleGrid>
                        ) : (
                            <Group
                              align="flex-start"
                              gap="md"
                              wrap="nowrap"
                              className="storefront-rail"
                              style={{ overflowX: 'auto', paddingTop: 4, paddingBottom: 20, scrollSnapType: 'x mandatory' }}
                            >
                              {uncategorizedProducts.slice(0, 8).map((product) => (
                                <Box
                                  key={product.documentId || product.id || product.slug}
                                  style={{ flex: railCardBasis(uncategorizedProducts.length), scrollSnapAlign: 'start' }}
                                >
                                  <ProductCard product={product} slug={slug} />
                                </Box>
                              ))}
                            </Group>
                        )}
                      </Stack>
                    )}
                  </Stack>
                ) : (
                    <SimpleGrid
                      cols={{ base: 1, sm: Math.min(featuredProducts.length, 2), lg: Math.min(featuredProducts.length, 3) }}
                      spacing="lg"
                      verticalSpacing="lg"
                      style={{ maxWidth: featuredProducts.length === 1 ? 440 : undefined }}
                    >
                    {featuredProducts.map((product) => (
                      <ProductCard
                        key={product.documentId || product.id || product.slug}
                        product={product}
                        slug={slug}
                      />
                    ))}
                  </SimpleGrid>
                )}
              </Stack>
            )}

            {(publishedProducts.length > 0 || publishedPosts.length > 0 || eventsToDisplay.length > 0 || aboutPages.length > 0) && (
              <Stack gap="lg">
                {showEvents && eventsToDisplay.length > 0 && (
                  <Stack id="store-events" gap="md">
                    <Group justify="space-between" align="flex-end">
                      <Stack gap={2}>
                        <Text size="xs" tt="uppercase" fw={800} style={{ letterSpacing: '0.1em', color: markketColors.sections.events.main }}>
                          {isShowingPastOnly ? 'Archive' : 'Events'}
                        </Text>
                        <Title order={2} style={{ letterSpacing: '-0.03em' }}>
                          {isShowingPastOnly ? 'Past events' : 'Upcoming dates'}
                        </Title>
                      </Stack>
                      <StoreLinkButton
                        href={`/${slug}/events`}
                        variant="subtle"
                        radius="sm"
                        rightSection={<IconArrowRight size={16} />}
                        style={{ color: markketColors.sections.events.main }}
                      >
                        All events
                      </StoreLinkButton>
                    </Group>
                    <SimpleGrid
                      cols={{ base: 1, sm: Math.min(homeEvents.length, 2), lg: Math.min(homeEvents.length, 3) }}
                      spacing="md"
                      verticalSpacing="md"
                      style={{ maxWidth: homeEvents.length === 1 ? 560 : undefined }}
                    >
                      {homeEvents.map((event) => {
                        const image = imageOrFallback(
                          extractRichTextImageUrl(event?.description),
                          mediaImageUrl(event?.thumbnail),
                          mediaImageUrl(event?.slides?.[0]),
                          mediaImageUrl(event?.seo?.socialImage),
                        );

                        return (
                          <HomeContentCard
                            key={event.documentId || event.id || event.slug}
                            href={`/${slug}/events/${event.slug}`}
                            title={event.name || 'Event'}
                            description={compactRich(event.description, 90)}
                            image={image}
                            meta={formatEventDate(event.startDate)}
                            section="events"
                          />
                        );
                      })}
                    </SimpleGrid>
                  </Stack>
                )}

                {showBlog && publishedPosts.length > 0 && (
                  <Stack id="store-updates" gap="md">
                    <Group justify="space-between" align="flex-end">
                      <Stack gap={2}>
                        <Text size="xs" tt="uppercase" fw={800} style={{ letterSpacing: '0.1em', color: markketColors.sections.blog.main }}>
                          Articles
                        </Text>
                        <Title order={2} style={{ letterSpacing: '-0.03em' }}>
                          Latest from the business
                        </Title>
                      </Stack>
                      <StoreLinkButton
                        href={`/${slug}/blog`}
                        variant="subtle"
                        radius="sm"
                        rightSection={<IconArrowRight size={16} />}
                        style={{ color: markketColors.sections.blog.main }}
                      >
                        All articles
                      </StoreLinkButton>
                    </Group>
                    <SimpleGrid
                      cols={{ base: 1, sm: Math.min(homePosts.length, 2), lg: Math.min(homePosts.length, 3) }}
                      spacing="md"
                      verticalSpacing="md"
                      style={{ maxWidth: homePosts.length === 1 ? 560 : undefined }}
                    >
                      {homePosts.map((post) => {
                        const image = imageOrFallback(
                          extractRichTextImageUrl(post?.content),
                          mediaImageUrl(post?.cover),
                          mediaImageUrl(post?.seo?.socialImage),
                        );

                        return (
                          <HomeContentCard
                            key={post.documentId || post.id || post.slug}
                            href={`/${slug}/blog/${post.slug}`}
                            title={post.title}
                            description={compact(post?.seo?.metaDescription || '') || compactRich(post?.content, 90)}
                            image={image}
                            section="updates"
                          />
                        );
                      })}
                    </SimpleGrid>
                  </Stack>
                )}

                {showAbout && aboutPages.length > 0 && (
                  <Stack id="store-about" gap="md">
                    <Group justify="space-between" align="flex-end">
                      <Stack gap={2}>
                        <Text size="xs" tt="uppercase" fw={800} style={{ letterSpacing: '0.1em', color: markketColors.sections.about.main }}>
                          More information
                        </Text>
                        <Title order={2} style={{ letterSpacing: '-0.03em' }}>
                          About this markkët
                        </Title>
                      </Stack>
                      <StoreLinkButton
                        href={`/${slug}/about`}
                        variant="subtle"
                        radius="sm"
                        rightSection={<IconArrowRight size={16} />}
                        style={{ color: markketColors.sections.about.main }}
                      >
                        All pages
                      </StoreLinkButton>
                    </Group>
                    <SimpleGrid
                      cols={{ base: 1, sm: Math.min(homeAboutPages.length, 2), lg: Math.min(homeAboutPages.length, 3) }}
                      spacing="xs"
                      verticalSpacing="xs"
                    >
                      {homeAboutPages.map((page) => {
                        return (
                          <Link
                            key={page.documentId || page.id || page.slug}
                            href={`/${slug}/about/${page.slug}`}
                            className="storefront-home-page-link"
                          >
                            <Box>
                              <Text fw={700} lineClamp={1} c={markketColors.neutral.charcoal}>{page.title}</Text>
                              <Text size="xs" c="dimmed" lineClamp={1}>
                                {compact(page?.seo?.metaDescription || '', 90)}
                              </Text>
                            </Box>
                            <IconArrowRight size={16} aria-hidden="true" />
                          </Link>
                        );
                      })}
                    </SimpleGrid>
                  </Stack>
                )}
              </Stack>
            )}

            {shouldRenderRichDescription && (
              <Box maw={720} mx="auto" w="100%">
                <RichTextContent content={store.Description} />
              </Box>
            )}

            {hasHomePageBlocks && homePage && (
              <Box>
                <PageContent params={{ page: homePage }} />
              </Box>
            )}

            {!hasHomePageBlocks && homePage && <PageContent params={{ page: homePage }} />}

            {!!homePage?.albums?.length && <Albums albums={homePage.albums as Album[]} store_slug={store.slug} />}
          </Stack>
        </Container>
      </div>
    </>
  )
};

export default StorefrontHome;

import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  Badge,
  Box,
  Container,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { IconArticle, IconCalendar, IconNotebook, IconSearch, IconShoppingBag } from '@tabler/icons-react';
import { strapiClient } from '@/markket/api.strapi';
import type { Store, Product, Page, Event, Article } from '@/markket';
import { generateSEOMetadata } from '@/markket/metadata';
import { markketColors } from '@/markket/colors.config';
import ProductCard from '@/app/components/ui/product.card';
import { BlogPostCard } from '@/app/components/docs/card';
import PageCard from '@/app/components/ui/page.card';
import StoreSearchInput from '@/app/components/ui/store.search.input';
import { extractRichTextImageUrl, richTextToPlainText, stripMarkdown } from '@/markket/richtext.utils';
import { isPublished } from '@/markket/helpers.publication';

const getStoreCached = cache((slug: string) => strapiClient.getStore(slug));
const getVisibilityCached = cache((ref: string) => strapiClient.getStoreVisibility(ref));
const searchProductsCached = cache((slug: string, q: string) =>
  strapiClient.getProducts({ page: 1, pageSize: 24 }, { sort: 'updatedAt:desc', filter: '', search: q }, slug)
);
const searchPostsCached = cache((slug: string, q: string) =>
  strapiClient.getPosts({ page: 1, pageSize: 24 }, { sort: 'publishedAt:desc', search: q }, slug)
);
const searchPagesCached = cache((slug: string, q: string) => strapiClient.getPages(slug, false, q));
const searchEventsCached = cache((slug: string, q: string) =>
  strapiClient.getEvents(slug, { sort: 'startDate:asc', search: q, paginate: { page: 1, pageSize: 12 } })
);

interface SearchPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
}

export async function generateMetadata({ params, searchParams }: SearchPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { q } = await searchParams;
  const query = (q || '').trim();

  return generateSEOMetadata({
    slug,
    entity: { url: `/${slug}/search` },
    type: 'website',
    defaultTitle: query ? `Search: ${query}` : 'Search',
    defaultDescription: query
      ? `Search results for "${query}" in this store.`
      : 'Search products, articles, pages, and events in this store.',
    keywords: ['search', slug, ...(query ? [query] : [])],
  });
}

function sectionCard(children: React.ReactNode) {
  return (
    <Paper
      radius="xl"
      p={{ base: 'md', sm: 'lg' }}
      withBorder
      style={{
        borderColor: markketColors.neutral.gray,
        background: markketColors.neutral.white,
      }}
    >
      {children}
    </Paper>
  );
}

export default async function StoreSearchPage({ params, searchParams }: SearchPageProps) {
  const { slug } = await params;
  const { q } = await searchParams;
  const query = (q || '').trim();

  const store = (await getStoreCached(slug))?.data?.[0] as Store | undefined;
  if (!store) {
    notFound();
  }

  const visibility = await getVisibilityCached(String(store.documentId || store.slug || slug));

  const [productsRes, postsRes, pagesRes, eventsRes] = query
    ? await Promise.all([
        searchProductsCached(slug, query),
        searchPostsCached(slug, query),
        searchPagesCached(slug, query),
        searchEventsCached(slug, query),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const products = ((productsRes?.data || []) as Product[]).filter(
    (p) => !visibility || visibility.show_shop
  );
  const posts = ((postsRes?.data || []) as Article[]).filter(
    (p) => isPublished(p) && (!visibility || visibility.show_blog)
  );
  const systemPages = ['home', 'about', 'blog', 'products', 'events', 'newsletter', 'search'];
  const pages = ((pagesRes?.data || []) as Page[]).filter(
    (p) => !systemPages.includes(p.slug) && isPublished(p) && (!visibility || visibility.show_about)
  );
  const events = ((eventsRes?.data || []) as Event[]).filter(
    (e) => isPublished(e) && (!visibility || visibility.show_events)
  );

  const totalResults = products.length + posts.length + pages.length + events.length;

  const sections = [
    {
      key: 'products',
      label: 'Products',
      icon: <IconShoppingBag size={18} />,
      color: markketColors.sections.shop.main,
      light: markketColors.sections.shop.light,
      count: products.length,
      href: `/${slug}/products`,
      content: (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" verticalSpacing="lg">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} slug={slug} />
          ))}
        </SimpleGrid>
      ),
    },
    {
      key: 'articles',
      label: 'Articles',
      icon: <IconArticle size={18} />,
      color: markketColors.sections.blog.main,
      light: markketColors.sections.blog.light,
      count: posts.length,
      href: `/${slug}/blog`,
      content: (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" verticalSpacing="lg">
          {posts.map((post) => (
            <BlogPostCard key={post.id} post={post} prefix={`${slug}/blog`} />
          ))}
        </SimpleGrid>
      ),
    },
    {
      key: 'pages',
      label: 'Pages',
      icon: <IconNotebook size={18} />,
      color: markketColors.sections.about.main,
      light: markketColors.sections.about.light,
      count: pages.length,
      href: `/${slug}/about`,
      content: (
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg" verticalSpacing="lg">
          {pages.map((page) => (
            <PageCard key={page.id} page={page} href={`/${slug}/about/${page.slug}`} />
          ))}
        </SimpleGrid>
      ),
    },
    {
      key: 'events',
      label: 'Events',
      icon: <IconCalendar size={18} />,
      color: markketColors.sections.events.main,
      light: markketColors.sections.events.light,
      count: events.length,
      href: `/${slug}/events`,
      content: (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" verticalSpacing="lg">
          {events.map((event) => {
            const image = extractRichTextImageUrl(event.description as any)
              || event.thumbnail?.url
              || event.seo?.socialImage?.url
              || event.slides?.[0]?.url;
            const excerpt = stripMarkdown(richTextToPlainText(event.description as any)) || '';
            const date = event.startDate
              ? new Date(event.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
              : '';
            return (
              <Link key={event.id} href={`/${slug}/events/${event.slug}`} style={{ textDecoration: 'none', height: '100%', display: 'block' }}>
                <Paper
                  radius="xl"
                  withBorder
                  p={0}
                  style={{ overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column', borderColor: markketColors.neutral.gray }}
                >
                  <Box style={{ aspectRatio: '16 / 10', background: image ? `url(${image}) center/cover no-repeat` : markketColors.sections.events.light }} />
                  <Stack gap="xs" p="md" style={{ flex: 1 }}>
                    <Text fw={700} size="sm" lineClamp={2} style={{ color: markketColors.neutral.charcoal }}>
                      {event.name}
                    </Text>
                    {excerpt && (
                      <Text size="xs" c="dimmed" lineClamp={2} style={{ lineHeight: 1.6, flex: 1 }}>
                        {excerpt}
                      </Text>
                    )}
                    {date && (
                      <Group gap={6} mt="auto" pt="xs" style={{ borderTop: `1px solid ${markketColors.neutral.lightGray}` }}>
                        <IconCalendar size={12} color={markketColors.neutral.mediumGray} />
                        <Text size="xs" c="dimmed">{date}</Text>
                      </Group>
                    )}
                  </Stack>
                </Paper>
              </Link>
            );
          })}
        </SimpleGrid>
      ),
    },
  ].filter((section) => section.count > 0);

  return (
    <Container size="lg" py="xl">
      <Stack gap="xl">
        <Stack gap="md" align="center" style={{ textAlign: 'center' }}>
          <Group gap="xs" c={markketColors.sections.shop.main}>
            <IconSearch size={20} />
            <Text size="xs" fw={700} tt="uppercase" style={{ letterSpacing: '0.12em' }}>
              Search {store.title || store.slug}
            </Text>
          </Group>
          <Title
            order={1}
            style={{
              color: markketColors.neutral.charcoal,
              fontSize: 'clamp(1.6rem, 4vw, 2.4rem)',
              letterSpacing: '-0.02em',
            }}
          >
            {query ? `Results for “${query}”` : 'Find what you’re looking for'}
          </Title>
          {query && (
            <Text c="dimmed" size="sm">
              {totalResults} {totalResults === 1 ? 'result' : 'results'} across this store.
            </Text>
          )}
          <StoreSearchInput slug={slug} size="lg" />
        </Stack>

        {!query && (
          <Paper
            radius="xl"
            p="xl"
            withBorder
            ta="center"
            style={{ borderColor: markketColors.neutral.gray, background: markketColors.neutral.offWhite }}
          >
            <Text c="dimmed">
              Search products, articles, pages, and events.
            </Text>
          </Paper>
        )}

        {query && totalResults === 0 && (
          <Paper
            radius="xl"
            p="xl"
            withBorder
            ta="center"
            style={{ borderColor: markketColors.neutral.gray, background: markketColors.neutral.offWhite }}
          >
            <Title order={3} size="h4" c={markketColors.neutral.charcoal} mb={6}>
              No matches for “{query}”
            </Title>
            <Text c="dimmed" size="sm">
              Try a shorter keyword, or browse the store sections below.
            </Text>
            <Group justify="center" gap="xs" mt="md">
              <Badge component={Link} href={`/${slug}/products`} radius="xl" variant="light">Shop</Badge>
              <Badge component={Link} href={`/${slug}/blog`} radius="xl" variant="light">Blog</Badge>
              <Badge component={Link} href={`/${slug}/events`} radius="xl" variant="light">Events</Badge>
              <Badge component={Link} href={`/${slug}/about`} radius="xl" variant="light">About</Badge>
            </Group>
          </Paper>
        )}

        {query && sections.map((section) => (
          <Stack key={section.key} gap="md">
            <Group justify="space-between" align="center" wrap="wrap">
              <Group gap="xs" align="center">
                <Box
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: section.light,
                    color: section.color,
                  }}
                >
                  {section.icon}
                </Box>
                <Title order={2} size="h3" style={{ color: markketColors.neutral.charcoal }}>
                  {section.label}
                </Title>
                <Badge radius="xl" variant="light" style={{ background: section.light, color: section.color }}>
                  {section.count}
                </Badge>
              </Group>
              <Link
                href={section.href}
                style={{ color: section.color, fontSize: 13, fontWeight: 600, textDecoration: 'none' }}
              >
                View all →
              </Link>
            </Group>
            {sectionCard(section.content)}
          </Stack>
        ))}
      </Stack>
    </Container>
  );
}

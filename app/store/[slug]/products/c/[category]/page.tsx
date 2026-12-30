import { strapiClient } from "@/markket/api.strapi";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { generateSEOMetadata } from "@/markket/metadata";
import ProductCard from "@/app/components/ui/product.card";
import { BlogPostCard } from "@/app/components/docs/card";
import StorePageHeader from "@/app/components/ui/store.page.header";
import CategoryPill from "@/app/components/ui/category.pill";
import { markketColors } from '@/markket/colors.config';
import { summarizePrices } from '@/markket/helpers.prices';
import type { Product } from '@/markket/product';
import type { Event } from '@/markket/event';
import type { Article } from '@/markket/article';
import type { Category } from '@/markket/category';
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
} from "@mantine/core";
import { IconCalendar, IconTag } from '@tabler/icons-react';
import Link from 'next/link';
import { cache } from 'react';
import { extractRichTextImageUrl, richTextToPlainText, stripMarkdown } from '@/markket/richtext.utils';

const getStoreCached = cache((slug: string) => strapiClient.getStore(slug));

interface CategoryPageProps {
  params: Promise<{ slug: string; category: string }>;
}

function formatEventDate(value?: string) {
  if (!value) return 'Date TBD';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug, category } = await params;
  const categoryResponse = await strapiClient.getCategoryBySlug(category, slug);
  const categoryRecord = categoryResponse?.data?.[0] as Category | undefined;

  return generateSEOMetadata({
    slug,
    entity: {
      url: `/${slug}/products/c/${category}`,
      seo: categoryRecord?.seo,
      title: categoryRecord?.name,
      description: categoryRecord?.description || undefined,
    },
    defaultTitle: categoryRecord?.name || category,
    defaultDescription: categoryRecord?.description || `Browse ${category} products, events, and articles.`,
    keywords: ['category', category, categoryRecord?.name || '', 'products', 'shop'].filter(Boolean),
  });
}

export default async function StoreCategoryPage({ params }: CategoryPageProps) {
  const { slug, category } = await params;

  const [storeResponse, categoryResponse] = await Promise.all([
    getStoreCached(slug),
    strapiClient.getCategoryBySlug(category, slug),
  ]);
  const store = storeResponse?.data?.[0];
  const categoryRecord = categoryResponse?.data?.[0] as Category | undefined;

  if (!store || !categoryRecord) {
    notFound();
  }

  const [productsResponse, eventsResponse, postsResponse] = await Promise.all([
    strapiClient.getProducts({ page: 1, pageSize: 50 }, { sort: 'createdAt:desc', filter: '', categorySlug: category }, slug),
    strapiClient.getEvents(slug, { categorySlug: category, sort: 'startDate:asc', paginate: { page: 1, pageSize: 6 } }),
    strapiClient.getPosts({ page: 1, pageSize: 6 }, { sort: 'publishedAt:desc', categorySlug: category }, slug),
  ]);

  const products = [...((productsResponse?.data || []) as Product[])].sort((a, b) => {
    const aOut = summarizePrices(a).allSoldOut || a.is_active === false ? 1 : 0;
    const bOut = summarizePrices(b).allSoldOut || b.is_active === false ? 1 : 0;
    return aOut - bOut;
  });
  const events = (eventsResponse?.data || []) as Event[];
  const posts = (postsResponse?.data || []) as Article[];

  const title = categoryRecord.name || category;
  const description = categoryRecord.description
    || categoryRecord.seo?.metaDescription
    || `Browse ${title} from ${store.title || slug}.`;

  return (
    <Container size="lg" py="xl">
      <Stack gap="xl">
        <StorePageHeader
          icon={<IconTag size={48} />}
          eyebrow="Collection"
          title={title}
          description={description}
          backgroundImage={categoryRecord.seo?.socialImage?.url || store.seo?.socialImage?.url || store.cover?.url}
          iconColor={markketColors.sections.shop.main}
        />

        <Group gap="xs" wrap="wrap">
          <CategoryPill href={`/${slug}/products`} label="All products" />
          <Badge variant="light" radius="xl" color="gray">
            {products.length} product{products.length === 1 ? '' : 's'}
          </Badge>
          {events.length > 0 && (
            <Badge variant="light" radius="xl" color="gray">
              {events.length} event{events.length === 1 ? '' : 's'}
            </Badge>
          )}
          {posts.length > 0 && (
            <Badge variant="light" radius="xl" color="gray">
              {posts.length} article{posts.length === 1 ? '' : 's'}
            </Badge>
          )}
        </Group>

        <Box>
          {products.length > 0 ? (
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" verticalSpacing="lg" className="product-grid">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  slug={slug}
                  category_slug={category}
                />
              ))}
            </SimpleGrid>
          ) : (
            <Paper p="xl" withBorder radius="xl" ta="center" style={{ borderColor: `${markketColors.sections.shop.main}33` }}>
              <Text size="lg" fw={600} style={{ color: markketColors.neutral.charcoal }}>
                No products in this category yet.
              </Text>
              <Text c="dimmed" mt={6}>
                New items will show up here.
              </Text>
            </Paper>
          )}
        </Box>

        {events.length > 0 && (
          <Stack gap="md">
            <Group gap="xs" align="center">
              <IconCalendar size={20} color={markketColors.sections.events.main} />
              <Title order={2} size="h3" style={{ color: markketColors.neutral.charcoal }}>
                Events in {title}
              </Title>
            </Group>
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" verticalSpacing="lg">
              {events.map((event) => {
                const image = extractRichTextImageUrl(event.description)
                  || event.thumbnail?.url
                  || event.slides?.[0]?.formats?.medium?.url
                  || event.slides?.[0]?.url
                  || event.seo?.socialImage?.url;
                const excerpt = stripMarkdown(richTextToPlainText(event.description)).slice(0, 140);
                return (
                  <Link
                    key={event.documentId || event.id}
                    href={`/${slug}/events/${event.slug}`}
                    style={{ textDecoration: 'none', display: 'block', height: '100%' }}
                  >
                    <Paper withBorder radius="xl" p="md" h="100%" style={{ borderColor: markketColors.neutral.gray }}>
                      <Stack gap="xs">
                        {image && (
                          <Box
                            style={{
                              aspectRatio: '16 / 9',
                              borderRadius: 12,
                              background: `url(${image}) center/cover no-repeat`,
                              backgroundColor: markketColors.sections.events.light,
                            }}
                          />
                        )}
                        <Text size="xs" fw={700} tt="uppercase" style={{ letterSpacing: '0.08em', color: markketColors.sections.events.main }}>
                          {formatEventDate(event.startDate)}
                        </Text>
                        <Text fw={700} size="md" style={{ color: markketColors.neutral.charcoal }}>
                          {event.name || 'Event'}
                        </Text>
                        {excerpt && (
                          <Text size="sm" c="dimmed" lineClamp={2}>
                            {excerpt}
                          </Text>
                        )}
                      </Stack>
                    </Paper>
                  </Link>
                );
              })}
            </SimpleGrid>
          </Stack>
        )}

        {posts.length > 0 && (
          <Stack gap="md">
            <Title order={2} size="h3" style={{ color: markketColors.neutral.charcoal }}>
              Articles in {title}
            </Title>
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" verticalSpacing="lg">
              {posts.map((post) => (
                <BlogPostCard
                  key={post.id}
                  post={post}
                  prefix={`${slug}/blog`}
                  imageLoading="lazy"
                />
              ))}
            </SimpleGrid>
          </Stack>
        )}
      </Stack>
    </Container>
  );
}

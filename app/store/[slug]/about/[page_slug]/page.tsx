import { Box, Container, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { strapiClient } from '@/markket/api.strapi';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import PageContent from '@/app/components/ui/page.content';
import { generateSEOMetadata } from '@/markket/metadata';
import { Page, Album } from "@/markket";
import { Metadata } from "next";
import Albums from '@/app/components/ui/albums.grid';
import StoreCrosslinks from '@/app/components/ui/store.crosslinks';
import StorePageHeader from '@/app/components/ui/store.page.header';
import PageCard from '@/app/components/ui/page.card';
import { IconArrowLeft, IconNotebook } from '@tabler/icons-react';
import { markketColors } from '@/markket/colors.config';

interface PageProps {
  params: Promise<{ page_slug: string, slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, page_slug } = await params;

  const response = await strapiClient.getPage(page_slug, slug);
  const page = response?.data?.[0] as Page;

  return generateSEOMetadata({
    slug,
    entity: {
      url: `/${slug}/about/${page_slug}`,
      seo: page?.seo,
      title: page?.title,  // Use page title from database
    },
    type: 'article',
    defaultTitle: 'About',
  });
};

export default async function AboutPage({ params }: PageProps) {
  const { page_slug, slug } = await params;
  const [response, storeResponse] = await Promise.all([
    strapiClient.getPage(page_slug, slug),
    strapiClient.getStore(slug),
  ]);
  const page = response?.data?.[0];
  const store = storeResponse?.data?.[0];
  const systemPages = ['home', 'about', 'blog', 'products', 'events', 'newsletter', 'search'];

  if (!page) {
    notFound();
  }

  const relatedResponse = page.documentId
    ? await strapiClient.getRelated<Page>('pages', page.documentId, { limit: 6 })
    : { data: [] };
  const otherPages = (relatedResponse?.data || [])
    .filter((p) => p.slug !== page_slug && !systemPages.includes(p.slug || ''));

  return (
    <Container size="md">
      <Stack gap="xl">
        <Link
          href={`/${slug}/about`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            width: 'fit-content',
            color: markketColors.neutral.darkGray,
            fontSize: 14,
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          <IconArrowLeft size={16} /> About
        </Link>

        <StorePageHeader
          icon={<IconNotebook size={48} />}
          title={page.title || 'Page'}
          description={page?.seo?.metaDescription || store?.seo?.metaDescription}
          page={page}
          backgroundImage={page?.seo?.socialImage?.url || store?.seo?.socialImage?.url || store?.cover?.url}
          iconColor={markketColors.sections.about.main}
        />

        <Paper
          withBorder
          radius="xl"
          p={{ base: 'md', sm: 'xl' }}
          style={{
            borderColor: markketColors.neutral.lightGray,
            background: markketColors.neutral.white,
          }}
        >
          <PageContent params={{ page }} />
        </Paper>

        {page?.albums && page.albums.length > 0 && (
          <Stack gap="md">
            <Group gap="xs">
              <Box
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 99,
                  background: markketColors.sections.about.main,
                }}
              />
              <Title order={2} size="h3" ta="left" style={{ color: markketColors.neutral.charcoal }}>
                Gallery
              </Title>
            </Group>
            <Albums albums={page.albums as Album[]} store_slug={slug as ''} />
          </Stack>
        )}

        {otherPages.length > 0 && (
          <Stack gap="md">
            <Stack gap={4}>
              <Text size="xs" fw={700} tt="uppercase" c="dimmed" style={{ letterSpacing: '0.12em' }}>
                More about {store?.title || slug}
              </Text>
              <Title order={2} size="h3" style={{ color: markketColors.neutral.charcoal }}>
                More pages
              </Title>
            </Stack>
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg" verticalSpacing="lg">
              {otherPages.slice(0, 4).map((relatedPage) => (
                <PageCard
                  key={relatedPage.id}
                  page={relatedPage}
                  href={`/${slug}/about/${relatedPage.slug}`}
                />
              ))}
            </SimpleGrid>
          </Stack>
        )}

        <StoreCrosslinks
          slug={slug}
          store={store}
          currentSection="about"
          items={otherPages.map((p) => ({
            href: `/${slug}/about/${p.slug}`,
            label: p.title || p.slug,
          }))}
        />
      </Stack>
    </Container>
  );
};

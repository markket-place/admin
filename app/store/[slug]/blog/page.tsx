import { Container, Text, Stack, SimpleGrid, Paper, Group, Badge, Box, Title } from "@mantine/core";
import { strapiClient } from '@/markket/api.strapi';
import { BlogPostCard } from '@/app/components/docs/card';
import { notFound } from 'next/navigation';
import { Store } from "@/markket/store.d";
import { Article } from "@/markket/article";
import { generateSEOMetadata } from '@/markket/metadata';
import { Page } from "@/markket/page";
import { Metadata } from "next";
import { IconArticle } from '@tabler/icons-react';
import StorePageHeader from "@/app/components/ui/store.page.header";
import PageContent from '@/app/components/ui/page.content';
import { markketColors } from '@/markket/colors.config';
import { cache, } from 'react';
import Link from 'next/link';
import { extractRichTextImageUrl, richTextToPlainText, stripMarkdown } from '@/markket/richtext.utils';

function getMonogram(value?: string) {
  return value?.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('') || 'M';
}

const getStoreCached = cache((slug: string) => strapiClient.getStore(slug));
const getBlogPageCached = cache((slug: string) => strapiClient.getPage('blog', slug));

interface BlogPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BlogPageProps): Promise<Metadata> {
  const { slug } = await params;
  const response = slug ? await getBlogPageCached(slug) : undefined;

  const page = response?.data?.[0] as Page;

  return generateSEOMetadata({
    slug,
    entity: {
      seo: page?.seo,
      title: page?.title,
      id: page?.id?.toString(),
      url: `/${slug}/blog`,
    },
    type: 'website',
    defaultTitle: 'Blog',
    defaultDescription: 'Read recent articles and updates.',
    keywords: ['blog', 'articles', 'stories', 'news', 'insights'],
  });
};

export default async function StoreBlogPage({ params }: BlogPageProps) {
  const { slug } = await params;
  const storeResponse = await getStoreCached(slug);
  const store = storeResponse?.data?.[0] as Store;


  if (!store) {
    notFound();
  }

  const blogResponse = await getBlogPageCached(slug);
  const page = blogResponse?.data?.[0] as Page;
  const postsResponse = await strapiClient.getPosts({
    page: 1,
    pageSize: 50
  }, {
    sort: 'createdAt:desc'
  }, slug);

  const posts = postsResponse?.data || [] as Article[];
  const featuredPost = posts[0] as Article | undefined;
  const remainingPosts = posts.slice(1);
  const featuredContentImage = extractRichTextImageUrl(featuredPost?.content);
  const featuredImage = featuredPost?.cover?.formats?.large?.url
    || featuredPost?.cover?.formats?.medium?.url
    || featuredPost?.cover?.url
    || featuredPost?.seo?.socialImage?.url;
  const featuredExcerpt = featuredPost
    ? (featuredPost?.seo?.metaDescription || stripMarkdown(richTextToPlainText(featuredPost?.content)) || '').slice(0, 240)
    : '';

  const description = page?.seo?.metaDescription || `News, expertise, and updates from ${store.title}.`;

  return (
    <Container size="lg" py="xl">
      <Stack gap="xl">
        <StorePageHeader
          icon={<IconArticle size={48} />}
          eyebrow="Updates"
          title={page?.title || `${store?.title} Blog`}
          description={description}
          page={page}
          backgroundImage={page?.seo?.socialImage?.url || store?.seo?.socialImage?.url || store?.cover?.url}
          iconColor={markketColors.sections.blog.main}
        />

        {posts.length > 0 && (
          <Group justify="flex-end">
            <Badge size="md" radius="xl" variant="light" style={{ background: markketColors.sections.blog.light, color: markketColors.sections.blog.main }}>
              {posts.length} {posts.length === 1 ? 'article' : 'articles'}
            </Badge>
          </Group>
        )}

        {posts.length > 0 ? (
          <Stack gap="xl">
            {featuredPost && (
              <Paper
                radius="xl"
                withBorder
                style={{
                  overflow: 'hidden',
                  borderColor: markketColors.neutral.gray,
                  boxShadow: `0 16px 40px ${markketColors.sections.blog.main}14`,
                }}
              >
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing={0}>
                  <Stack gap="md" p={{ base: 'md', md: 'xl' }} justify="center">
                    <Badge size="sm" radius="sm" variant="light" style={{ width: 'fit-content', background: markketColors.sections.blog.light, color: markketColors.sections.blog.main }}>
                      Featured article
                    </Badge>
                    <Text size="xs" fw={600} c="dimmed">
                      {store.title}
                    </Text>
                    <Title order={2} style={{ color: markketColors.neutral.charcoal, fontSize: 'clamp(1.35rem, 4vw, 2rem)', letterSpacing: '-0.02em' }}>
                      {featuredPost.title}
                    </Title>
                    {featuredExcerpt && (
                      <Text c="dimmed" size="sm" style={{ lineHeight: 1.7 }}>
                        {featuredExcerpt}{featuredExcerpt.length >= 240 ? '...' : ''}
                      </Text>
                    )}
                    <Link
                      href={`/${slug}/blog/${featuredPost.slug}`}
                      style={{
                        color: markketColors.sections.blog.main,
                        width: 'fit-content',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      Read article →
                    </Link>
                  </Stack>
                  <Box
                    style={{
                      minHeight: 220,
                      order: -1,
                      overflow: 'hidden',
                      background: markketColors.sections.blog.light,
                    }}
                  >
                    {featuredContentImage || featuredImage ? (
                      <img
                        src={featuredContentImage || featuredImage}
                        alt={featuredPost.title || ''}
                        loading="eager"
                        decoding="async"
                        style={{ display: 'block', width: '100%', height: '100%', minHeight: 220, objectFit: 'cover' }}
                      />
                    ) : (
                      <Box
                        style={{
                          display: 'grid',
                          minHeight: 220,
                          placeItems: 'center',
                          color: markketColors.sections.blog.main,
                        }}
                      >
                        <Text aria-hidden="true" fw={800} style={{ fontSize: 'clamp(5rem, 12vw, 9rem)', letterSpacing: '-0.08em' }}>
                          {getMonogram(featuredPost.title)}
                        </Text>
                      </Box>
                    )}
                  </Box>
                </SimpleGrid>
              </Paper>
            )}

            {remainingPosts.length > 0 && (
              <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
                {remainingPosts.map((post) => (
                  <BlogPostCard
                    key={(post as Article)?.id}
                    post={post as Article}
                    prefix={`${slug}/blog`}
                    showStore
                    imageLoading="lazy"
                  />
                ))}
              </SimpleGrid>
            )}
          </Stack>
        ) : (
            <Paper
              withBorder
              radius="xl"
              p="xl"
              ta="center"
              style={{ borderColor: `${markketColors.sections.blog.main}33`, background: '#fff' }}
            >
              <Text size="lg" fw={600} style={{ color: markketColors.neutral.charcoal }}>
                No articles are available right now.
              </Text>
            </Paper>
        )}
      </Stack>
      <PageContent params={{ page }} />
    </Container>
  );
};

import { cache } from 'react';
import Link from 'next/link';
import { Badge, Box, Container, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { IconArrowLeft, IconCalendar, IconClock } from '@tabler/icons-react';
import { Metadata } from 'next';
import { strapiClient } from '@/markket/api.strapi';
import { Article } from '@/markket/article';
import { generateSEOMetadata } from '@/markket/metadata';
import PageContent from '@/app/components/ui/page.content';
import StoreCrosslinks from '@/app/components/ui/store.crosslinks';
import RelatedArticles from '@/app/components/ui/related.articles';
import { notFound } from 'next/navigation';
import LightboxImage from '@/app/components/ui/lightbox.image';
import { markketColors } from '@/markket/colors.config';
import { richTextToPlainText } from '@/markket/richtext.utils';
import { isPublished } from '@/markket/helpers.publication';

const getPost = cache((article_slug: string, slug: string) =>
  strapiClient.getPost(article_slug, slug)
);

export interface BlogPageProps {
  params: Promise<{
    slug: string;
    article_slug: string;
  }>;
}

export async function generateMetadata({ params }: BlogPageProps): Promise<Metadata> {
  const { article_slug, slug } = await params;

  const response = await getPost(article_slug, slug);

  const post = response?.data?.[0] as Article;

  const articleTitle = post?.title || 'Blog Post';
  const description = post?.seo?.metaDescription;

  return generateSEOMetadata({
    slug,
    entity: {
      seo: post?.seo,
      title: post?.title,  // Pass real value, not fallback
      description,
      id: post?.id?.toString(),
      url: `/${slug}/blog/${article_slug}`,
    },
    type: 'article',
    defaultTitle: 'Blog Post',
    keywords: [
      'blog',
      'article',
      articleTitle,
      ...(post?.tags?.map(t => t.label) || []),
    ],
  });
};

/**
 * Too much truth puts sadness in your heart and madness in your mind
 *
 * @param param0
 * @returns
 */
export default async function BlogPostPageContainer({
  params
}: BlogPageProps) {
  const { article_slug, slug } = await params;

  const [postResponse, storeResponse, postsResponse] = await Promise.all([
    getPost(article_slug, slug),
    strapiClient.getStore(slug),
    strapiClient.getPosts({ page: 1, pageSize: 12 }, { sort: 'publishedAt:desc' }, slug),
  ]);

  const post = postResponse?.data?.[0] as Article | undefined;
  const store = storeResponse?.data?.[0];

  if (!post) {
    notFound();
  }

  // Prefer shared tags, then newest published articles
  const postTags = new Set((post.tags || []).map((t) => t.label));
  const publishedPosts = ((postsResponse?.data || []) as Article[])
    .filter((item) => item.slug !== article_slug && isPublished(item));
  const relatedPosts = publishedPosts
    .map((item) => ({
      item,
      sharedTags: (item.tags || []).filter((t) => postTags.has(t.label)).length,
    }))
    .sort((a, b) => b.sharedTags - a.sharedTags)
    .slice(0, 3)
    .map(({ item }) => item);

  const publishedDate = post.publishedAt ? new Date(post.publishedAt) : null;
  const publishedDateLabel = publishedDate && !Number.isNaN(publishedDate.getTime())
    ? publishedDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : 'Draft';
  const words = (richTextToPlainText(post.content) || '').trim().split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(words / 200));
  const coverImage = post.cover?.formats?.large?.url || post.cover?.url || post.seo?.socialImage?.url;

  return (
    <>
      <Container size="md" py="xl">
        <Stack gap="lg">
          <Link
            href={`/${slug}/blog`}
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
            <IconArrowLeft size={16} /> All articles
          </Link>

          <Stack gap="sm">
            <Group gap="sm" wrap="wrap">
              <Badge
                radius="xl"
                variant="light"
                style={{ background: markketColors.sections.blog.light, color: markketColors.sections.blog.main }}
              >
                Blog
              </Badge>
              {post.tags?.map((tag) => (
                <Badge key={tag.id} radius="xl" variant="outline" color="gray">
                  #{tag.label}
                </Badge>
              ))}
            </Group>

            <Title
              order={1}
              style={{
                color: markketColors.neutral.charcoal,
                fontSize: 'clamp(1.75rem, 5vw, 2.75rem)',
                lineHeight: 1.15,
                letterSpacing: '-0.025em',
              }}
            >
              {post.title}
            </Title>

            {post.seo?.metaDescription && (
              <Text size="lg" c="dimmed" style={{ lineHeight: 1.6 }}>
                {post.seo.metaDescription}
              </Text>
            )}

            <Group gap="md" c="dimmed">
              <Group gap={6}>
                <IconCalendar size={15} />
                <Text size="sm" c="dimmed">{publishedDateLabel}</Text>
              </Group>
              <Group gap={6}>
                <IconClock size={15} />
                <Text size="sm" c="dimmed">{readingMinutes} min read</Text>
              </Group>
            </Group>
          </Stack>

          {coverImage && (
            <Box style={{ overflow: 'hidden', borderRadius: 20 }}>
              <LightboxImage
                src={coverImage}
                alt={post.title}
                radius="xl"
                className="w-full"
              />
            </Box>
          )}

          <Paper
            radius="xl"
            p={{ base: 'md', sm: 'xl' }}
            style={{
              border: `1px solid ${markketColors.neutral.lightGray}`,
              background: markketColors.neutral.white,
            }}
          >
            <PageContent params={{ post }} />
          </Paper>
        </Stack>
      </Container>

      <RelatedArticles slug={slug} posts={relatedPosts} />

      <Container size="lg" pb="xl">
        <StoreCrosslinks
          slug={slug}
          store={store}
          currentSection="blog"
          items={publishedPosts.slice(0, 4).map((item) => ({
            href: `/${slug}/blog/${item.slug}`,
            label: item.title || item.slug,
          }))}
        />
      </Container>
    </>
  );
};

import { Container, SimpleGrid, Stack, Text } from '@mantine/core';
import { IconArticle } from '@tabler/icons-react';
import { BlogPostCard } from '@/app/components/docs/card';
import { markketColors } from '@/markket/colors.config';
import type { Article } from '@/markket/article';

interface RelatedArticlesProps {
  slug: string;
  posts: Article[];
}

export default function RelatedArticles({ slug, posts }: RelatedArticlesProps) {
  if (!posts.length) return null;

  return (
    <Container size="lg" py="xl">
      <Stack gap="lg">
        <Stack gap={4}>
          <Text
            size="xs"
            fw={700}
            tt="uppercase"
            c="dimmed"
            style={{ letterSpacing: '0.12em' }}
          >
            Keep reading
          </Text>
          <Text
            component="h2"
            fw={800}
            style={{
              fontSize: 'clamp(1.4rem, 3vw, 1.9rem)',
              color: markketColors.neutral.charcoal,
              letterSpacing: '-0.02em',
            }}
          >
            Related articles
          </Text>
        </Stack>

        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" verticalSpacing="lg">
          {posts.slice(0, 3).map((post) => (
            <BlogPostCard
              key={post.id}
              post={post}
              prefix={`${slug}/blog`}
              imageLoading="lazy"
            />
          ))}
        </SimpleGrid>
      </Stack>
    </Container>
  );
}

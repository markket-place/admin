import { BlogPostCard } from '@/app/components/docs/card';
import RelatedContentSection from '@/app/components/ui/related.content.section';
import { markketColors } from '@/markket/colors.config';
import type { Article } from '@/markket/article';

interface RelatedArticlesProps {
  slug: string;
  posts: Article[];
  category?: Article['category'];
}

export default function RelatedArticles({ slug, posts, category }: RelatedArticlesProps) {
  if (!posts.length) return null;

  return (
    <RelatedContentSection
      slug={slug}
      eyebrow="For the curious"
      title="Keep the good ideas going"
      description="More stories from this storefront, selected to keep your reading in good company."
      accent={markketColors.sections.blog.main}
      category={category}
      collectionHref={`/${slug}/blog`}
      collectionLabel="See all stories"
    >
      {posts.slice(0, 3).map((post) => (
        <BlogPostCard
          key={post.id}
          post={post}
          prefix={`${slug}/blog`}
          imageLoading="lazy"
        />
      ))}
    </RelatedContentSection>
  );
}

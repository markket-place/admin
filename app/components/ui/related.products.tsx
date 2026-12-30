import Link from 'next/link';
import { Container, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import ProductCard from '@/app/components/ui/product.card';
import { markketColors } from '@/markket/colors.config';
import type { Product } from '@/markket/product';

interface RelatedProductsProps {
  slug: string;
  products: Product[];
  category?: Product['category'];
}

export default function RelatedProducts({ slug, products, category }: RelatedProductsProps) {
  if (!products.length) return null;

  return (
    <Container size="lg" py="xl">
      <Stack gap="lg">
        <Group justify="space-between" align="flex-end" wrap="wrap">
          <Stack gap={4}>
            <Text
              size="xs"
              fw={700}
              tt="uppercase"
              c="dimmed"
              style={{ letterSpacing: '0.12em' }}
            >
              More from the shop
            </Text>
            <Title
              order={2}
              style={{
                color: markketColors.neutral.charcoal,
                fontSize: 'clamp(1.4rem, 3vw, 1.9rem)',
                letterSpacing: '-0.02em',
              }}
            >
              Related products
            </Title>
          </Stack>
          <Group gap="md">
            {category?.slug && (
              <Link
                href={`/${slug}/products/c/${category.slug}`}
                style={{
                  color: markketColors.sections.shop.main,
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                More in {category.name || category.slug} →
              </Link>
            )}
            <Link
              href={`/${slug}/products`}
              style={{
                color: markketColors.neutral.darkGray,
                fontSize: 13,
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              View all products →
            </Link>
          </Group>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" verticalSpacing="lg">
          {products.slice(0, 3).map((product) => (
            <ProductCard key={product.id} product={product} slug={slug} category_slug={product.category?.slug} />
          ))}
        </SimpleGrid>
      </Stack>
    </Container>
  );
}

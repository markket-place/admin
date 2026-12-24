import Link from 'next/link';
import { Container, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import ProductCard from '@/app/components/ui/product.card';
import { markketColors } from '@/markket/colors.config';
import type { Product } from '@/markket/product';

interface RelatedProductsProps {
  slug: string;
  products: Product[];
}

export default function RelatedProducts({ slug, products }: RelatedProductsProps) {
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
          <Link
            href={`/${slug}/products`}
            style={{
              color: markketColors.sections.shop.main,
              fontSize: 13,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            View all products →
          </Link>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" verticalSpacing="lg">
          {products.slice(0, 3).map((product) => (
            <ProductCard key={product.id} product={product} slug={slug} />
          ))}
        </SimpleGrid>
      </Stack>
    </Container>
  );
}

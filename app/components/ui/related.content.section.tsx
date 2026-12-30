import type { ReactNode } from 'react';
import Link from 'next/link';
import { Box, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { markketColors } from '@/markket/colors.config';

type RelatedContentSectionProps = {
  slug: string;
  eyebrow: string;
  title: string;
  description: string;
  accent: string;
  category?: { name?: string; slug?: string } | null;
  collectionHref: string;
  collectionLabel: string;
  children: ReactNode;
};

export default function RelatedContentSection({
  slug,
  eyebrow,
  title,
  description,
  accent,
  category,
  collectionHref,
  collectionLabel,
  children,
}: RelatedContentSectionProps) {
  return (
    <Box mt="xl" py="xl" style={{ borderTop: `1px solid ${markketColors.neutral.lightGray}` }}>
      <Stack gap="lg">
        <Box
          p={{ base: 'md', sm: 'lg' }}
          style={{
            border: `1px solid ${accent}26`,
            borderRadius: 20,
            background: `linear-gradient(125deg, ${accent}10, ${markketColors.neutral.white} 68%, ${markketColors.neutral.offWhite})`,
          }}
        >
          <Group justify="space-between" align="flex-end" gap="md" wrap="wrap">
            <Stack gap={4} maw={680}>
              <Text size="xs" fw={700} tt="uppercase" style={{ color: accent, letterSpacing: '0.12em' }}>
                {eyebrow}
              </Text>
              <Title
                order={2}
                style={{
                  color: markketColors.neutral.charcoal,
                  fontSize: 'clamp(1.4rem, 3vw, 1.9rem)',
                  letterSpacing: '-0.02em',
                }}
              >
                {title}
              </Title>
              <Text size="sm" c="dimmed" style={{ lineHeight: 1.6 }}>
                {description}
              </Text>
            </Stack>

            <Group gap="md" wrap="wrap">
              {category?.slug && (
                <Link
                  href={`/${slug}/products/c/${category.slug}`}
                  style={{ color: accent, fontSize: 13, fontWeight: 700, textDecoration: 'none' }}
                >
                  Explore {category.name || category.slug} →
                </Link>
              )}
              <Link
                href={collectionHref}
                style={{ color: markketColors.neutral.darkGray, fontSize: 13, fontWeight: 700, textDecoration: 'none' }}
              >
                {collectionLabel} →
              </Link>
            </Group>
          </Group>
        </Box>

        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" verticalSpacing="lg">
          {children}
        </SimpleGrid>
      </Stack>
    </Box>
  );
}

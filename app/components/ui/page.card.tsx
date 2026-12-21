'use client';

import { Badge, Box, Card, CardSection, Group, Stack, Text } from '@mantine/core';
import { IconArrowRight, IconNotebook } from '@tabler/icons-react';
import Link from 'next/link';
import { markketColors } from '@/markket/colors.config';
import type { Page } from '@/markket/page.d';

interface PageCardProps {
  page: Page;
  href: string;
  imageLoading?: 'eager' | 'lazy';
}

export function PageCard({ page, href, imageLoading = 'lazy' }: PageCardProps) {
  const image = page?.seo?.socialImage?.formats?.medium?.url
    || page?.seo?.socialImage?.url
    || page?.seo?.socialImage?.formats?.small?.url;
  const description = page?.seo?.metaDescription;

  return (
    <Link href={href} style={{ textDecoration: 'none', height: '100%', display: 'block' }}>
      <Card
        withBorder
        padding={0}
        radius="xl"
        style={{
          borderColor: markketColors.neutral.gray,
          background: markketColors.neutral.white,
          overflow: 'hidden',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          transition: 'transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease',
        }}
        onMouseEnter={(e) => {
          const el = e.currentTarget as HTMLElement;
          el.style.transform = 'translateY(-3px)';
          el.style.boxShadow = `0 12px 30px ${markketColors.sections.about.main}22`;
          el.style.borderColor = `${markketColors.sections.about.main}55`;
        }}
        onMouseLeave={(e) => {
          const el = e.currentTarget as HTMLElement;
          el.style.transform = '';
          el.style.boxShadow = '';
          el.style.borderColor = markketColors.neutral.gray;
        }}
      >
        <CardSection style={{ aspectRatio: '16 / 10', overflow: 'hidden', flexShrink: 0 }}>
          {image ? (
            <img
              src={image}
              alt={page.title || page.slug}
              loading={imageLoading}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <Box
              style={{
                height: '100%',
                background: `linear-gradient(135deg, ${markketColors.sections.about.light} 0%, ${markketColors.neutral.offWhite} 100%)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconNotebook size={36} color={markketColors.sections.about.main} stroke={1.5} />
            </Box>
          )}
        </CardSection>

        <Stack gap="xs" p="md" style={{ flex: 1 }}>
          <Badge
            variant="light"
            radius="xl"
            size="xs"
            style={{ width: 'fit-content', background: markketColors.sections.about.light, color: markketColors.sections.about.main }}
          >
            Page
          </Badge>

          <Text fw={700} size="sm" lineClamp={2} style={{ lineHeight: 1.4, color: markketColors.neutral.charcoal }}>
            {page.title || 'Untitled Page'}
          </Text>

          {description && (
            <Text size="xs" c="dimmed" lineClamp={3} style={{ lineHeight: 1.6, flex: 1 }}>
              {description}
            </Text>
          )}

          <Group gap={4} mt="auto" pt="xs" style={{ borderTop: `1px solid ${markketColors.neutral.lightGray}` }}>
            <Text size="xs" fw={600} style={{ color: markketColors.sections.about.main }}>
              Read more
            </Text>
            <IconArrowRight size={12} color={markketColors.sections.about.main} />
          </Group>
        </Stack>
      </Card>
    </Link>
  );
}

export default PageCard;

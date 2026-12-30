import { Box, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import type { Page } from '@/markket/page';
import { markketColors } from '@/markket/colors.config';

interface StorePageHeaderProps {
  icon: ReactNode;
  title: string;
  description?: string;
  eyebrow?: string;
  page?: Page;
  backgroundImage?: string;
  iconColor?: string;
}

export default function StorePageHeader({
  icon,
  title,
  description,
  eyebrow,
  backgroundImage,
  iconColor = markketColors.sections.shop.main,
}: StorePageHeaderProps) {
  return (
    <Paper
      radius="sm"
      mb={32}
      withBorder
      style={{
        overflow: 'hidden',
        borderColor: markketColors.neutral.gray,
        borderTop: `4px solid ${iconColor}`,
        background: markketColors.neutral.offWhite,
      }}
    >
      <SimpleGrid cols={{ base: 1, md: backgroundImage ? 2 : 1 }} spacing={0}>
        <Stack
          gap="md"
          justify="center"
          p={{ base: 'lg', md: 36 }}
          style={{ minHeight: 220 }}
        >
          <Group gap="sm" wrap="nowrap">
            <Box
              aria-hidden="true"
              style={{
                width: 48,
                height: 48,
                flex: '0 0 auto',
                display: 'grid',
                placeItems: 'center',
                border: `1px solid ${iconColor}55`,
                background: `${iconColor}14`,
                color: iconColor,
              }}
            >
              {icon}
            </Box>
            {eyebrow && <Text className="store-footer-eyebrow">{eyebrow}</Text>}
          </Group>

          <Title
            order={1}
            c={markketColors.neutral.charcoal}
            style={{
              maxWidth: '18ch',
              fontSize: 'clamp(1.8rem, 4vw, 3rem)',
              fontWeight: 750,
              lineHeight: 1.05,
              letterSpacing: '-0.045em',
            }}
          >
            {title}
          </Title>

          {description && (
            <Text size="md" maw={620} c={markketColors.neutral.darkGray} style={{ lineHeight: 1.7 }}>
              {description}
            </Text>
          )}
        </Stack>

        {backgroundImage && (
          <Box
            style={{
              minHeight: 240,
              borderLeft: `1px solid ${markketColors.neutral.gray}`,
              background: markketColors.warm.sand,
            }}
          >
            <img
              src={backgroundImage}
              alt=""
              loading="lazy"
              decoding="async"
              style={{ display: 'block', width: '100%', height: '100%', minHeight: 240, objectFit: 'cover' }}
            />
          </Box>
        )}
      </SimpleGrid>
    </Paper>
  );
}

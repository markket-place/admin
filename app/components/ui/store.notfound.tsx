'use client';

import Link from 'next/link';
import { Box, Button, Container, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { IconArrowLeft, IconHome } from '@tabler/icons-react';
import { markketColors } from '@/markket/colors.config';
import type { Store } from '@/markket/store.d';
import type { StoreVisibility } from '@/markket/store.visibility.d';
import { useEmbeddedMode } from '@/app/hooks/useEmbeddedMode';

interface StoreNotFoundViewProps {
  store?: Store | null;
  visibility?: StoreVisibility | null;
  slug: string;
  /** Full-page standalone mode (root 404) vs embedded in store layout */
  standalone?: boolean;
}

export default function StoreNotFoundView({ store, visibility, slug, standalone = false }: StoreNotFoundViewProps) {
  const embedded = useEmbeddedMode();
  const storeSlug = store?.slug || slug;
  const storeTitle = store?.title || store?.seo?.metaTitle || storeSlug;
  const storeInitial = (storeTitle || 'S').charAt(0).toUpperCase();
  const logoUrl = store?.logo?.url;

  const links = [
    visibility?.show_shop !== false && { href: `/${storeSlug}/products`, label: 'Shop' },
    visibility?.show_blog !== false && { href: `/${storeSlug}/blog`, label: 'Blog' },
    visibility?.show_events !== false && { href: `/${storeSlug}/events`, label: 'Events' },
    visibility?.show_about !== false && { href: `/${storeSlug}/about`, label: 'About' },
  ].filter(Boolean) as { href: string; label: string }[];

  const content = (
    <Paper
      radius={embedded ? 'md' : 'xl'}
      p={{ base: 'lg', md: embedded ? 'lg' : 'xl' }}
      withBorder
      style={{
        width: '100%',
        maxWidth: 560,
        borderColor: markketColors.neutral.gray,
        boxShadow: standalone ? '0 10px 30px rgba(0, 0, 0, 0.06)' : undefined,
        background: `linear-gradient(160deg, ${markketColors.neutral.white} 0%, ${markketColors.neutral.offWhite} 100%)`,
      }}
    >
      <Stack gap="lg" align="center" style={{ textAlign: 'center' }}>
        <Box
          style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            overflow: 'hidden',
            background: markketColors.gradients.hero,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 26,
            fontWeight: 800,
            flexShrink: 0,
          }}
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={storeTitle}
              style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#fff', padding: 8 }}
            />
          ) : (
            storeInitial
          )}
        </Box>

        <Title
          fw={900}
          style={{
            fontSize: embedded ? 'clamp(56px, 16vw, 92px)' : 'clamp(64px, 18vw, 112px)',
            lineHeight: 0.9,
            letterSpacing: '-0.03em',
            background: markketColors.gradients.fresh,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          404
        </Title>

        <Stack gap={6} maw={480}>
          <Title order={2} size={embedded ? 'h4' : 'h3'} c={markketColors.neutral.charcoal}>
            {store ? `This page is not in ${storeTitle}` : 'This page could not be found'}
          </Title>
          <Text size="sm" c="dimmed" style={{ lineHeight: 1.6 }}>
            {store
              ? 'It may have been moved or unpublished. Try one of the store sections below.'
              : 'The link may be outdated or the store may not exist.'}
          </Text>
        </Stack>

        {store && links.length > 0 && (
          <Group justify="center" gap="xs" wrap="wrap">
            {links.map((link) => (
              <Button key={link.href} component={Link} href={link.href} variant="light" radius="md" size="sm">
                {link.label}
              </Button>
            ))}
          </Group>
        )}

        <Group justify="center" gap="sm">
          <Button
            component={Link}
            href={store ? `/${storeSlug}` : '/'}
            radius="md"
            leftSection={<IconHome size={18} />}
            style={{ background: markketColors.gradients.hero, color: '#fff' }}
          >
            {store ? `${storeTitle} Home` : 'Markkët Home'}
          </Button>
          {!embedded && store && (
            <Button component={Link} href="/" variant="default" radius="md">
              Markkët
            </Button>
          )}
        </Group>

        <Button
          component="button"
          onClick={() => window.history.back()}
          variant="subtle"
          color="gray"
          size="sm"
          radius="md"
          leftSection={<IconArrowLeft size={16} />}
        >
          Go back
        </Button>
      </Stack>
    </Paper>
  );

  if (!standalone) {
    return <Container size="sm" py="xl">{content}</Container>;
  }

  return (
    <Box
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: embedded ? '1rem' : '2rem',
        background: `radial-gradient(1200px 400px at 12% -10%, ${markketColors.sections.shop.light}, transparent 55%), radial-gradient(900px 300px at 90% 0%, ${markketColors.sections.newsletter.light}, transparent 60%), #ffffff`,
      }}
    >
      {content}
    </Box>
  );
}

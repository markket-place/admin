import { Badge, Group, Paper, Stack, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import TinyBreadcrumbs from '@/app/components/ui/tiny.breadcrumbs';
import { markketColors } from '@/markket/colors.config';

type BreadcrumbItem = {
  label: string;
  href?: string;
};

type TiendaListShellProps = {
  breadcrumbs: BreadcrumbItem[];
  title: string;
  subtitle: string;
  routePath?: string;
  actions?: ReactNode;
  sectionTitle: string;
  children: ReactNode;
  tone?: 'blog' | 'products' | 'events' | 'pages' | 'albums' | 'crm';
};

const TONE_STYLES = {
  blog: {
    main: markketColors.sections.blog.main,
    light: markketColors.sections.blog.light,
  },
  products: {
    main: markketColors.sections.shop.main,
    light: markketColors.sections.shop.light,
  },
  events: {
    main: markketColors.sections.events.main,
    light: markketColors.sections.events.light,
  },
  pages: {
    main: markketColors.sections.about.main,
    light: markketColors.sections.about.light,
  },
  albums: {
    main: markketColors.rosa.main,
    light: markketColors.rosa.light,
  },
  crm: {
    main: markketColors.neutral.charcoal,
    light: markketColors.neutral.lightGray,
  },
} as const;

export default function TiendaListShell({
  breadcrumbs,
  title,
  subtitle,
  routePath,
  actions,
  sectionTitle,
  children,
  tone = 'pages',
}: TiendaListShellProps) {
  const toneStyle = TONE_STYLES[tone];

  return (
    <Stack gap="md">
      <TinyBreadcrumbs items={breadcrumbs} />

      <Paper
        withBorder
        radius="xl"
        p={{ base: 'md', sm: 'lg' }}
        style={{
          borderColor: markketColors.neutral.gray,
          background: `linear-gradient(160deg, ${toneStyle.light} 0%, ${markketColors.neutral.white} 46%, ${markketColors.neutral.offWhite} 100%)`,
        }}
      >
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Stack gap={4} style={{ minWidth: 0, flex: 1 }}>
            <Group gap={8} wrap="wrap">
              <Badge size="xs" variant="light" radius="xl" style={{ background: toneStyle.light, color: toneStyle.main }}>
                {sectionTitle}
              </Badge>
              {!!routePath && (
                <Text size="xs" c="dimmed" ff="monospace" style={{ opacity: 0.75 }}>
                  {routePath}
                </Text>
              )}
            </Group>
            <Title order={1} style={{ fontSize: 'clamp(1.5rem, 2.6vw, 1.95rem)', letterSpacing: '-0.03em', color: markketColors.neutral.charcoal }}>
              {title}
            </Title>
            <Text size="sm" c="dimmed" maw={720} style={{ lineHeight: 1.5 }}>
              {subtitle}
            </Text>
          </Stack>
          {!!actions && <Group gap="xs">{actions}</Group>}
        </Group>
      </Paper>

      <Paper
        withBorder
        p={{ base: 'sm', sm: 'md' }}
        radius="xl"
        style={{
          borderColor: markketColors.neutral.gray,
          background: markketColors.neutral.white,
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)',
        }}
      >
        <Stack gap="sm">
          {children}
        </Stack>
      </Paper>
    </Stack>
  );
}

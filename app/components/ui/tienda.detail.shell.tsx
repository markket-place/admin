import { Badge, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { markketColors } from '@/markket/colors.config';
import type { ReactNode } from 'react';
import TinyBreadcrumbs from '@/app/components/ui/tiny.breadcrumbs';

type BreadcrumbItem = {
  label: string;
  href?: string;
};

type TiendaDetailShellProps = {
  breadcrumbs: BreadcrumbItem[];
  title: string;
  routePath: string;
  helperText?: string;
  actions?: ReactNode;
  children: ReactNode;
};

export default function TiendaDetailShell({
  breadcrumbs,
  title,
  routePath,
  helperText = 'Read-only preview',
  actions,
  children,
}: TiendaDetailShellProps) {
  const hasMe = breadcrumbs.some((item) => item.label === 'Me');
  const hasTienda = breadcrumbs.some((item) => item.label === 'Tienda');

  const normalizedBreadcrumbs: BreadcrumbItem[] = [
    ...(hasMe ? [] : [{ label: 'Me', href: '/me' }]),
    ...(hasTienda ? [] : [{ label: 'Tienda', href: '/tienda' }]),
    ...breadcrumbs,
  ];

  return (
    <Stack gap="md">
      <TinyBreadcrumbs items={normalizedBreadcrumbs} />

      <Paper
        withBorder
        radius="xl"
        p={{ base: 'md', sm: 'lg' }}
        style={{
          borderColor: markketColors.neutral.gray,
          background: `linear-gradient(160deg, ${markketColors.sections.shop.light} 0%, ${markketColors.neutral.white} 46%, ${markketColors.neutral.offWhite} 100%)`,
        }}
      >
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Badge size="xs" variant="light" radius="xl" style={{ background: markketColors.sections.shop.light, color: markketColors.sections.shop.main }}>
              {helperText}
            </Badge>
            <Title order={1} style={{ fontSize: 'clamp(1.5rem, 2.6vw, 1.95rem)', letterSpacing: '-0.03em', color: markketColors.neutral.charcoal }}>
              {title}
            </Title>
            <Text size="xs" c="dimmed" ff="monospace" style={{ opacity: 0.75 }}>{routePath}</Text>
          </Stack>
          {!!actions && <Group gap="xs">{actions}</Group>}
        </Group>
      </Paper>

      <Paper
        withBorder
        p={{ base: 'md', sm: 'xl' }}
        radius="xl"
        maw={900}
        style={{
          borderColor: markketColors.neutral.gray,
          background: markketColors.neutral.white,
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)',
        }}
      >
        {children}
      </Paper>
    </Stack>
  );
}

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Button, Container, Group, Paper, ScrollArea, Skeleton, Stack, Text, ThemeIcon, UnstyledButton } from '@mantine/core';
import { IconLock, IconHome, IconNews, IconShoppingCart, IconCalendarEvent, IconUsers, IconSettings } from '@tabler/icons-react';
import CompactBreadcrumbs from './compact-breadcrumbs';
import type { Store } from '@/markket/store';
import { useAuth } from '@/app/providers/auth.provider';

interface StoreLayoutClientProps {
  children: React.ReactNode;
  store: Store;
}

/**
 * StoreLayoutClient
 *
 * Client-side wrapper for the store layout, providing:
 * - Compact breadcrumbs in embedded mode
 * - Responsive spacing
 */
const STORE_NAV = [
  { label: 'Overview', icon: IconHome, path: '' },
  { label: 'Blog', icon: IconNews, path: '/blog' },
  { label: 'Products', icon: IconShoppingCart, path: '/products' },
  { label: 'Events', icon: IconCalendarEvent, path: '/events' },
  { label: 'CRM', icon: IconUsers, path: '/crm' },
  { label: 'Store', icon: IconSettings, path: '/store' },
];

function StoreSectionNav({ storeSlug, pathname }: { storeSlug: string; pathname: string }) {
  const router = useRouter();
  return (
    <Paper
      withBorder
      radius="xl"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'rgba(255,255,255,0.94)',
        backdropFilter: 'blur(10px)',
        borderColor: '#E4E3DF',
      }}
    >
      <ScrollArea scrollbarSize={0} offsetScrollbars={false}>
        <Group gap={4} wrap="nowrap" py={6} px={8}>
          {STORE_NAV.map((item) => {
            const href = `/tienda/${storeSlug}${item.path}`;
            const isActive = item.path === ''
              ? pathname === `/tienda/${storeSlug}`
              : pathname.startsWith(href);
            const Icon = item.icon;
            return (
              <UnstyledButton
                key={item.path}
                onClick={() => router.push(href)}
                aria-current={isActive ? 'page' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 12px',
                  borderRadius: 999,
                  minHeight: 34,
                  background: isActive ? '#E8EEFB' : 'transparent',
                  color: isActive ? '#2547D0' : '#5C616A',
                  fontWeight: isActive ? 700 : 600,
                  fontSize: 13,
                  flexShrink: 0,
                  transition: 'background 120ms ease, color 120ms ease',
                }}
              >
                <Icon size={16} />
                <Text size="xs" fw="inherit" style={{ whiteSpace: 'nowrap' }}>{item.label}</Text>
              </UnstyledButton>
            );
          })}
        </Group>
      </ScrollArea>
    </Paper>
  );
}

export default function StoreLayoutClient({ children, store }: StoreLayoutClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { confirmed, isLoading, stores, fetchStores } = useAuth();
  const [ownershipResolved, setOwnershipResolved] = useState(false);
  const ownershipAttemptRef = useRef<string>('');

  const isConfirmed = confirmed();
  const isAuthorized = useMemo(() => {
    return stores.some((candidate) => candidate.slug === store.slug || candidate.documentId === store.documentId);
  }, [stores, store.documentId, store.slug]);

  const ownershipLoading = isConfirmed && !ownershipResolved && !isAuthorized;
  const shouldShowUnauthorized = isConfirmed && ownershipResolved && stores.length > 0 && !isAuthorized;

  useEffect(() => {
    let active = true;

    if (!isConfirmed) {
      setOwnershipResolved(false);
      ownershipAttemptRef.current = '';
      return () => {
        active = false;
      };
    }

    if (isLoading) {
      return () => {
        active = false;
      };
    }

    if (isAuthorized) {
      setOwnershipResolved(true);
      return () => {
        active = false;
      };
    }

    const storeKey = String(store.documentId || store.slug || '');
    if (ownershipAttemptRef.current === storeKey) {
      return () => {
        active = false;
      };
    }
    ownershipAttemptRef.current = storeKey;

    const resolveOwnership = async () => {
      try {
        await fetchStores({ force: true });
      } finally {
        if (active) setOwnershipResolved(true);
      }
    };

    resolveOwnership();

    return () => {
      active = false;
    };
  }, [fetchStores, isAuthorized, isConfirmed, isLoading, store.documentId, store.slug]);

  useEffect(() => {
    if (isLoading) return;
    if (isConfirmed) return;

    const next = encodeURIComponent(pathname || `/tienda/${store.slug}`);
    router.replace(`/auth/magic?next=${next}`);
  }, [isConfirmed, isLoading, pathname, router, store.slug]);

  if (isLoading || ownershipLoading || !isConfirmed) {
    return (
      <>
        <CompactBreadcrumbs storeSlug={store.slug} />
        <Container size="lg" py="xl" className="tech-vhs-surface">
          <Stack gap="md">
            <Paper withBorder radius="md" p="md" className="tienda-panel">
              <Stack gap="sm">
                <Skeleton height={14} width="38%" radius={0} />
                <Skeleton height={10} width="64%" radius={0} />
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md" className="tienda-panel">
              <Stack gap="sm">
                <Skeleton height={16} width="28%" radius={0} />
                <Skeleton height={11} radius={0} />
                <Skeleton height={11} width="88%" radius={0} />
                <Skeleton height={11} width="62%" radius={0} />
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md" className="tienda-panel">
              <Stack gap="xs">
                <Skeleton height={12} width="22%" radius={0} />
                <Skeleton height={56} radius={0} />
                <Skeleton height={56} radius={0} />
              </Stack>
            </Paper>
          </Stack>
        </Container>
      </>
    );
  }

  if (shouldShowUnauthorized) {
    return (
      <Container size="sm" py="xl" className="tech-vhs-surface">
        <Paper withBorder radius="md" p="xl">
          <Stack align="center" gap="sm">
            <ThemeIcon size={52} radius="xl" variant="light" color="red">
              <IconLock size={24} />
            </ThemeIcon>
            <Text fw={700}>You don&apos;t have access to this store</Text>
            <Text size="sm" c="dimmed" ta="center">
              Sign in with the owner account for {store.title || store.slug}, or open one of your own stores.
            </Text>
            <Button variant="light" onClick={() => router.push('/tienda')}>Go to Tienda</Button>
          </Stack>
        </Paper>
      </Container>
    );
  }

  return (
    <>
      <CompactBreadcrumbs storeSlug={store.slug} />
      <StoreSectionNav storeSlug={store.slug} pathname={pathname || ''} />
      <Container size="lg" py="xl" className="tech-vhs-surface">
        <Stack gap="md">
          {children}
        </Stack>
      </Container>
    </>
  );
}

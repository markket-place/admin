'use client';

import { AppShell, Burger, Container, Group, Button, Text, Stack, Divider, Box, Indicator, ActionIcon } from "@mantine/core";
import Link from "next/link";
import { usePathname } from 'next/navigation';
import { useDisclosure } from '@mantine/hooks';
import { createContext, useContext, useEffect, useState } from 'react';
import { Store } from '@/markket/store.d';
import { StoreVisibility } from '@/markket/store.visibility.d';
import { markketColors } from '@/markket/colors.config';
import { useEmbeddedMode } from '@/app/hooks/useEmbeddedMode';
import AccountButton from '@/app/components/ui/account.button';
import { ORDER_CART_EVENT, orderStorageKey } from '@/markket/api.orders';
import { IconShoppingCart } from '@tabler/icons-react';
import StoreSearchInput from '@/app/components/ui/store.search.input';
import { StoreTabs } from '@/app/components/ui/store.tabs';
import './store-navbar.css';

export type StoreLayoutContextValue = {
  store?: Store;
  visibility?: StoreVisibility | null;
};

export const StoreLayoutContext = createContext<StoreLayoutContextValue>({});

export function useStoreLayout(): StoreLayoutContextValue {
  return useContext(StoreLayoutContext);
}

function CartButton({ store }: { store?: Store }) {
  const [hasCart, setHasCart] = useState(false);

  useEffect(() => {
    if (!store?.documentId) return;
    const check = () => setHasCart(!!window.localStorage.getItem(orderStorageKey(store.documentId)));
    check();
    window.addEventListener('storage', check);
    window.addEventListener(ORDER_CART_EVENT, check);
    return () => {
      window.removeEventListener('storage', check);
      window.removeEventListener(ORDER_CART_EVENT, check);
    };
  }, [store?.documentId]);

  if (!hasCart || !store?.slug) return null;

  return (
    <Indicator color="gray" size={6}>
      <ActionIcon
        component={Link}
        href={`/${store.slug}/checkout`}
        variant="subtle"
        size="lg"
        aria-label="View cart"
        title="View cart"
      >
        <IconShoppingCart size={22} />
      </ActionIcon>
    </Indicator>
  );
}

function StoreNavigation({ slug, visibility, onNavigate }: { slug: string; visibility?: StoreVisibility | null; onNavigate?: () => void }) {
  const pathname = usePathname();
  const hasProducts = visibility ? visibility.content_summary.products_count > 0 : true;
  const hasBlog = visibility ? visibility.content_summary.articles_count > 0 : true;
  const hasEvents = visibility ? visibility.content_summary.events_count > 0 : true;
  const hasAbout = visibility ? visibility.content_summary.pages_count > 0 : true;

  const navLinks = [
    {
      href: `/${slug}/products`,
      label: 'Products',
      show: visibility ? visibility.show_shop && hasProducts : true,
      color: markketColors.sections.shop.main,
    },
    {
      href: `/${slug}/blog`,
      label: 'Blog',
      show: visibility ? visibility.show_blog && hasBlog : true,
      color: markketColors.sections.blog.main,
    },
    {
      href: `/${slug}/events`,
      label: 'Events',
      show: visibility ? visibility.show_events && hasEvents : true,
      color: markketColors.sections.events.main,
    },
    {
      href: `/${slug}/about`,
      label: 'About',
      show: visibility ? visibility.show_about && hasAbout : true,
      color: markketColors.sections.about.main,
    },
    {
      href: `/${slug}/about/newsletter`,
      label: 'Newsletter',
      show: visibility ? visibility.show_newsletter : true,
      color: markketColors.sections.newsletter.main,
    },
  ].filter(link => link.show);

  return (
    <Stack gap="lg" w="100%" h="100%">
      <Stack gap="xs">
        {navLinks.map((link) => (
          <Link key={link.href} href={link.href} onClick={onNavigate}>
            <Button
              variant="subtle"
              fullWidth
              justify="flex-start"
              className="store-nav-btn"
              data-active={pathname === link.href ? 'true' : undefined}
              style={{ color: pathname === link.href ? link.color : markketColors.neutral.charcoal, fontWeight: 600 }}
            >
              {link.label}
            </Button>
          </Link>
        ))}
      </Stack>
      <Box className="mt-auto">
        <Divider my="md" />
        <Stack gap="xs">
          <Link href="/" onClick={onNavigate}>
            <Button
              variant="light"
              fullWidth
              justify="flex-start"
              size="sm"
              className="store-nav-home"
            >
              Markkët
            </Button>
          </Link>
        </Stack>
      </Box>
    </Stack>
  );
}

type ClientLayoutProps = {
  children: React.ReactNode;
  store: Store;
  visibility?: StoreVisibility | null;
};

export function ClientLayout({
  children,
  store,
  visibility,
}: ClientLayoutProps) {
  const [opened, { toggle, close }] = useDisclosure();
  const embedded = useEmbeddedMode();
  const pathname = usePathname();

  const handleNavigation = () => {
    close();
  };

  const storeInitial = (store?.title || store?.seo?.metaTitle || store?.slug || 'S').charAt(0).toUpperCase();
  const logoUrl = store?.logo?.url;
  const hasProducts = visibility ? visibility.content_summary.products_count > 0 : true;
  const hasBlog = visibility ? visibility.content_summary.articles_count > 0 : true;
  const hasEvents = visibility ? visibility.content_summary.events_count > 0 : true;
  const hasAbout = visibility ? visibility.content_summary.pages_count > 0 : true;

  // Generate nav links for header
  const headerNavLinks = [
    {
      href: `/${store?.slug}/products`,
      label: 'Shop',
      show: visibility ? visibility.show_shop && hasProducts : true,
      color: markketColors.sections.shop.main,
    },
    {
      href: `/${store?.slug}/blog`,
      label: 'Blog',
      show: visibility ? visibility.show_blog && hasBlog : true,
      color: markketColors.sections.blog.main,
    },
    {
      href: `/${store?.slug}/events`,
      label: 'Events',
      show: visibility ? visibility.show_events && hasEvents : true,
      color: markketColors.sections.events.main,
    },
    {
      href: `/${store?.slug}/about`,
      label: 'About',
      show: visibility ? visibility.show_about && hasAbout : true,
      color: markketColors.sections.about.main,
    },
  ].filter(link => link.show);

  return (
    <StoreLayoutContext.Provider value={{ store, visibility }}>
    <AppShell
      header={embedded ? undefined : { height: 60 }}
      navbar={{
        width: 300,
        breakpoint: 'sm',
        collapsed: {
          desktop: embedded ? true : !opened,
          mobile: embedded ? true : !opened,
        }
      }}
    >
      {!embedded && (
        <AppShell.Header className="store-shell-header">
          <Container size="lg">
            <Group justify="space-between" h="60px">
              <Group gap="md">
                <Burger
                  opened={opened}
                  onClick={toggle}
                  size="sm"
                  hiddenFrom="md"
                />
                <Link href={`/${store?.slug}`} onClick={handleNavigation} style={{ textDecoration: 'none' }}>
                  <Group gap="sm">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={store?.seo?.metaTitle || store?.title || 'Store logo'}
                        style={{ height: '30px', width: 'auto', objectFit: 'contain' }}
                      />
                    ) : (
                      <Box
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 8,
                          background: markketColors.gradients.hero,
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 14,
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {storeInitial}
                      </Box>
                    )}
                    <Text size="lg" fw={600} visibleFrom="sm" c="dark">
                      {store?.title || store?.seo?.metaTitle}
                    </Text>
                  </Group>
                </Link>
              </Group>

              {/* Desktop Navigation */}
              <Group gap="xs" visibleFrom="md">
                {headerNavLinks.map((link) => (
                  <Button
                    key={link.href}
                    component={Link}
                    href={link.href}
                    variant="subtle"
                    size="sm"
                    className="store-header-link"
                    data-active={pathname === link.href ? 'true' : undefined}
                    style={{ color: pathname === link.href ? link.color : markketColors.neutral.charcoal, fontWeight: 600 }}
                  >
                    {link.label}
                  </Button>
                ))}
              </Group>

              {/* Cart + User Menu */}
              <Group gap="xs">
                {store?.slug && (
                  <Box visibleFrom="sm" style={{ width: 220 }}>
                    <StoreSearchInput slug={store.slug} size="xs" placeholder="Search…" />
                  </Box>
                )}
                <CartButton store={store} />
                <AccountButton />
              </Group>
            </Group>
          </Container>
        </AppShell.Header>
      )}

      {!embedded && (
        <AppShell.Navbar p="md" className="store-shell-navbar">
          <Stack h="100%" gap="md">
            {/* Store Branding */}
            <Box>
              <Link href={`/${store?.slug}`} onClick={handleNavigation} style={{ textDecoration: 'none', color: 'inherit' }}>
                <Group gap="sm" mb="xs" wrap="nowrap">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={store.seo?.metaTitle || store.title}
                      style={{ height: '32px', width: 'auto', objectFit: 'contain' }}
                    />
                  ) : (
                    <Box
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        background: markketColors.gradients.hero,
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 14,
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {storeInitial}
                    </Box>
                  )}
                  <Box style={{ flex: 1, minWidth: 0 }}>
                    <Text size="sm" fw={700} truncate>
                      {store?.title || store?.seo?.metaTitle}
                    </Text>
                    <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts="0.08em">
                      Explore Store
                    </Text>
                  </Box>
                </Group>
              </Link>
            </Box>

            {/* Search */}
            {store?.slug && (
              <Box>
                <StoreSearchInput slug={store.slug} size="sm" placeholder="Search this store…" />
              </Box>
            )}

            {/* Navigation Links */}
            <StoreNavigation
              slug={store?.slug as string}
              visibility={visibility}
              onNavigate={handleNavigation}
            />
          </Stack>
        </AppShell.Navbar>
      )}

      <AppShell.Main p="xs" className="store-page">
        {children}
        {!embedded && (
          <Container size="lg" mt="xl" mb="xl">
              <Box component="footer" className="storefront-footer">
              <Group justify="space-between" align="center" gap="md" wrap="wrap">
                <Box>
                    <Text className="store-footer-eyebrow">Storefront</Text>
                    <Text fw={700} size="lg" mt={4} c={markketColors.neutral.charcoal}>
                      {store?.title || store?.seo?.metaTitle}
                  </Text>
                  </Box>
                  <Box component="nav" className="store-footer-navigation" aria-label="Store pages">
                    <Link
                      href={`/${store?.slug}`}
                      className="store-footer-navigation__link"
                      aria-current={pathname === `/${store?.slug}` ? 'page' : undefined}
                    >
                      Home
                    </Link>
                    {headerNavLinks.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="store-footer-navigation__link"
                        aria-current={pathname === link.href ? 'page' : undefined}
                    >
                        {link.label}
                      </Link>
                    ))}
                  </Box>
              </Group>

                {store?.urls?.length > 0 && (
                  <Box mt="xl">
                    <StoreTabs urls={store.urls} basePath={`/${store.slug}`} storeTitle={store.title} />
                  </Box>
                )}

                <Divider my="lg" color={markketColors.neutral.gray} />
                <Group justify="space-between" align="center" gap="sm" wrap="wrap">
                  <Text size="xs" c="dimmed">A storefront by</Text>
                  <Link href="/" className="store-footer-brand-link">Markkët</Link>
                </Group>
              </Box>
          </Container>
        )}
      </AppShell.Main>
    </AppShell>
    </StoreLayoutContext.Provider>
  );
};

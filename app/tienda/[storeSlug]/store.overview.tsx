'use client';

import { useEffect, useMemo, useState } from 'react';
import { Paper, Stack, Title, Text, Group, Button, Badge, SimpleGrid, ThemeIcon, Box, Tabs, ActionIcon, Tooltip, Menu } from '@mantine/core';
import { IconEdit, IconNews, IconFileText, IconShoppingCart, IconCalendarEvent, IconPlus, IconExternalLink, IconSparkles, IconPhoto, IconWorld, IconWorldOff, IconUsers, IconCreditCard, IconMessageCircle, IconArrowUpRight, IconDots, IconPackage, IconPalette, IconTag } from '@tabler/icons-react';
import StripeConnectBlock from '@/app/components/dashboard/stripe.view';
import Link from 'next/link';
import { useAuth } from '@/app/providers/auth.provider';
import TinyBreadcrumbs from '@/app/components/ui/tiny.breadcrumbs';
import NavTable from '@/app/components/ui/nav.table';
import PublishConfirmModal from '@/app/components/ui/publish.confirm.modal';
import type { Store } from '@/markket/store';
import type { Article } from '@/markket/article';
import type { Page } from '@/markket/page';
import type { Product } from '@/markket/product';
import type { Event } from '@/markket/event';
import { extractRichTextImageUrl, richTextToPlainText } from '@/markket/richtext.utils';
import { tiendaClient } from '@/markket/api.tienda';
import { TIENDA_CONTENT_LIST_QUERY, TIENDA_OVERVIEW_PREVIEW_LIMIT } from './content.list.queries';
import type { StoreVisibility } from '@/markket/store.visibility.d';
import { redirect, useRouter } from 'next/navigation';
import { isPublished as isContentPublished } from '@/markket/helpers.publication';
import { notifications } from '@mantine/notifications';

type StoreOverviewProps = {
  store: Store;
  latestPosts: Article[];
  latestPages: Page[];
  allProducts: Product[];
  upcomingEvents: Event[];
};

type CrmInboxThreadPreview = {
  id?: number;
  documentId?: string;
  threadKey?: string;
  subject?: string;
  Name?: string;
  email?: string;
  from?: string;
  latestMessageAt?: string;
  updatedAt?: string;
  estado?: string;
  publicationState?: string;
  archived?: boolean;
};

function toShortThreadId(value: string): string {
  const source = String(value || '').trim();
  if (!source) return '';

  const segments = source.split('/').filter(Boolean);
  return (segments[segments.length - 1] || source).trim();
}

function isStorePublished(store: Store) {
  const status = String((store as Store & { status?: string }).status || '').toLowerCase();
  if (status === 'published') return true;
  if (status === 'draft') return false;
  return Boolean(store.publishedAt);
}

function pickImage(...candidates: Array<string | undefined | null>): string | undefined {
  const selected = candidates.find((value) => typeof value === 'string' && value.trim().length > 0);
  return typeof selected === 'string' ? selected : undefined;
}

export default function StoreOverview({
  store,
  latestPosts,
  latestPages,
  allProducts,
  upcomingEvents,
}: StoreOverviewProps) {
  const { confirmed, stores, fetchStores, isLoading } = useAuth();
  const router = useRouter();
  const [currentStore, setCurrentStore] = useState(store);
  const [previewPosts, setPreviewPosts] = useState<Article[]>(latestPosts || []);
  const [previewPages, setPreviewPages] = useState<Page[]>(latestPages || []);
  const [previewProducts, setPreviewProducts] = useState<Product[]>(allProducts || []);
  const [previewEvents, setPreviewEvents] = useState<Event[]>(upcomingEvents || []);
  const [visibilitySummary, setVisibilitySummary] = useState<StoreVisibility['content_summary'] | null>(null);
  const [isSavingStatus, setIsSavingStatus] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('latest');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [crmInboxThreads, setCrmInboxThreads] = useState<CrmInboxThreadPreview[]>([]);
  const [crmInboxLoading, setCrmInboxLoading] = useState(false);
  const [crmInboxError, setCrmInboxError] = useState<string | null>(null);
  const [crmOrderPreview, setCrmOrderPreview] = useState<Array<{
    uuid?: string;
    documentId?: string;
    status: string;
    email?: string;
    amount?: number;
    currency?: string;
    items?: string;
    createdAt?: string;
  }>>([]);
  const [crmOrdersLoading, setCrmOrdersLoading] = useState(false);
  const [crmOrdersError, setCrmOrdersError] = useState<string | null>(null);
  const debugEnabled = process.env.NODE_ENV === 'development';
  const isAuthorized = confirmed() && stores.some((s) => s.slug === store.slug);
  const isPublished = useMemo(() => isStorePublished(currentStore), [currentStore]);

  const formatDate = (value?: string) => (value ? new Date(value).toLocaleDateString() : 'No date');
  const descriptionText = richTextToPlainText(currentStore.description);
  const latestUpdatedAt = [
    currentStore.updatedAt,
    previewPosts[0]?.updatedAt,
    previewPages[0]?.updatedAt,
    previewProducts[0]?.updatedAt,
    previewEvents[0]?.updatedAt,
  ].filter(Boolean).sort().reverse()[0];
  const overviewTiles = [
    {
      label: 'Articles',
      value: visibilitySummary?.articles_count ?? previewPosts.length,
      icon: IconNews,
      listHref: `/tienda/${store.slug}/blog`,
      createHref: `/tienda/${store.slug}/blog/new`,
    },
    {
      label: 'Pages',
      value: visibilitySummary?.pages_count ?? previewPages.length,
      icon: IconFileText,
      listHref: `/tienda/${store.slug}/about`,
      createHref: `/tienda/${store.slug}/pages/new`,
    },
    {
      label: 'Products',
      value: visibilitySummary?.products_count ?? previewProducts.length,
      icon: IconShoppingCart,
      listHref: `/tienda/${store.slug}/products`,
      createHref: `/tienda/${store.slug}/products/new`,
    },
    {
      label: 'Events',
      value: visibilitySummary?.events_count ?? previewEvents.length,
      icon: IconCalendarEvent,
      listHref: `/tienda/${store.slug}/events`,
      createHref: `/tienda/${store.slug}/events/new`,
    },
  ];

  const mergedContentItems = useMemo(() => {
    const fromArticles = previewPosts.map((post) => ({
      key: `article-${post.documentId || post.slug}`,
      title: post.title || 'Untitled article',
      subtitle: `${formatDate(post.updatedAt || post.createdAt)} · Article · ${post.slug}`,
      href: `/tienda/${store.slug}/blog/${post.documentId || post.slug}`,
      icon: 'article' as const,
      thumbnailUrl: pickImage(
        extractRichTextImageUrl(post.content),
        post.cover?.formats?.thumbnail?.url,
        post.cover?.formats?.small?.url,
        post.cover?.url,
        post.seo?.socialImage?.formats?.thumbnail?.url,
        post.seo?.socialImage?.formats?.small?.url,
        post.seo?.socialImage?.url,
      ),
      thumbnailAlt: post.title || 'Article image',
      updatedAt: post.updatedAt || post.createdAt || '',
      status: isContentPublished(post) ? 'published' as const : 'draft' as const,
    }));

    const fromPages = previewPages.map((page) => ({
      key: `page-${page.documentId || page.slug}`,
      title: page.title || 'Untitled page',
      subtitle: `${formatDate(page.updatedAt || page.createdAt)} · Page · ${page.slug}`,
      href: `/tienda/${store.slug}/about/${page.documentId || page.slug}`,
      icon: 'page' as const,
      thumbnailUrl: pickImage(
        extractRichTextImageUrl(page.content),
        page.seo?.socialImage?.formats?.thumbnail?.url,
        page.seo?.socialImage?.formats?.small?.url,
        page.seo?.socialImage?.url,
      ),
      thumbnailAlt: page.title || 'Page image',
      updatedAt: page.updatedAt || page.createdAt || '',
      status: isContentPublished(page) ? 'published' as const : 'draft' as const,
    }));

    const fromProducts = previewProducts.map((product) => ({
      key: `product-${product.documentId || product.slug}`,
      title: product.name || 'Untitled product',
      subtitle: `${formatDate(product.updatedAt || product.createdAt)} · Product · ${product.slug}`,
      href: `/tienda/${store.slug}/products/${product.documentId || product.slug}`,
      icon: 'product' as const,
      thumbnailUrl: pickImage(
        extractRichTextImageUrl(product.description),
        product.thumbnail?.url,
        product.slides?.[0]?.formats?.thumbnail?.url,
        product.slides?.[0]?.formats?.small?.url,
        product.slides?.[0]?.url,
        product.seo?.socialImage?.formats?.thumbnail?.url,
        product.seo?.socialImage?.formats?.small?.url,
        product.seo?.socialImage?.url,
      ),
      thumbnailAlt: product.name || 'Product image',
      updatedAt: product.updatedAt || product.createdAt || '',
      status: isContentPublished(product) ? 'published' as const : 'draft' as const,
    }));

    const fromEvents = previewEvents.map((event) => ({
      key: `event-${event.documentId || event.slug}`,
      title: event.name || 'Untitled event',
      subtitle: `${formatDate(event.updatedAt || event.createdAt)} · Event · ${event.slug}`,
      href: `/tienda/${store.slug}/events/${event.documentId || event.slug}`,
      icon: 'event' as const,
      thumbnailUrl: pickImage(
        extractRichTextImageUrl(event.description),
        event.thumbnail?.formats?.thumbnail?.url,
        event.thumbnail?.formats?.small?.url,
        event.thumbnail?.url,
        event.slides?.[0]?.formats?.thumbnail?.url,
        event.slides?.[0]?.formats?.small?.url,
        event.slides?.[0]?.url,
        event.seo?.socialImage?.formats?.thumbnail?.url,
        event.seo?.socialImage?.formats?.small?.url,
        event.seo?.socialImage?.url,
      ),
      thumbnailAlt: event.name || 'Event image',
      updatedAt: event.updatedAt || event.createdAt || '',
      status: isContentPublished(event) ? 'published' as const : 'draft' as const,
    }));

    return [...fromArticles, ...fromPages, ...fromProducts, ...fromEvents]
      .sort((a, b) => +new Date(b.updatedAt || 0) - +new Date(a.updatedAt || 0));
  }, [previewPosts, previewPages, previewProducts, previewEvents, store.slug]);
  const overviewTileColors: Record<string, string> = {
    Articles: 'graphite',
    Pages: 'sand',
    Products: 'cobalt',
    Events: 'babyBlue',
  };
  const overviewTileTones: Record<string, string> = {
    Articles: 'editorial',
    Pages: 'pages',
    Products: 'shop',
    Events: 'events',
  };
  const allMediaThumbs = [
    currentStore.logo?.url && { key: 'logo', src: currentStore.logo.url, alt: currentStore.logo.alternativeText || 'Logo', label: 'Logo' },
    currentStore.cover?.url && { key: 'cover', src: currentStore.cover.url, alt: currentStore.cover.alternativeText || 'Cover', label: 'Cover' },
    currentStore.favicon?.url && { key: 'favicon', src: currentStore.favicon.url, alt: currentStore.favicon.alternativeText || 'Favicon', label: 'Favicon' },
    currentStore.seo?.socialImage?.url && { key: 'social', src: currentStore.seo.socialImage.url, alt: currentStore.seo.socialImage.alternativeText || 'Social', label: 'Social' },
    ...(currentStore.slides || [])?.map((slide, i) => ({
      key: `slide-${slide.documentId || slide.id || i}`,
      src: slide.formats?.thumbnail?.url || slide.formats?.small?.url || slide.url,
      alt: slide.alternativeText || slide.caption || `Slide ${i + 1}`,
      label: `Slide ${i + 1}`,
    })),
  ].filter((item): item is { key: string; src: string; alt: string; label: string } => !!item && !!item.src);

  function readAuthToken() {
    if (typeof window === 'undefined') return '';
    try {
      const raw = localStorage.getItem('markket.auth');
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed?.jwt || '';
    } catch {
      return '';
    }
  }

  const parseContentResponse = <T,>(response: unknown): T[] | null => {
    if (!response || typeof response !== 'object') return null;
    const payload = response as { status?: number; data?: unknown; ok?: boolean } | null;

    // Check for error status
    if (payload?.status && payload.status >= 400) {
      if (debugEnabled) console.warn(`[store.overview] Response error status: ${payload.status}`);
      return null;
    }

    // Handle ok: false
    if (payload?.ok === false) {
      if (debugEnabled) console.warn(`[store.overview] Response ok: false`);
      return null;
    }

    // Extract data array
    if (Array.isArray(payload?.data)) return payload.data as T[];
    if (Array.isArray(response)) return response as T[];
    return null;
  };

  useEffect(() => {
    let isMounted = true;

    const refreshContent = async (reason = 'unknown') => {
      if (isLoading) {
        if (debugEnabled) console.log('[store.overview] refresh skipped: auth loading', { reason });
        return;
      }

      if (isRefreshing) {
        if (debugEnabled) console.log('[store.overview] refresh skipped: already in progress', { reason });
        return;
      }

      const token = readAuthToken();
      if (!token) {
        if (debugEnabled) console.log('[store.overview] refresh skipped: no token', { reason });
        return;
      }

      setIsRefreshing(true);

      try {
        if (debugEnabled) {
          console.log('[store.overview] refresh start', { slug: store.slug, reason });
        }

        const overviewResponse = await tiendaClient.listOverviewContent(store.slug, {
          token,
          queries: {
            article: TIENDA_CONTENT_LIST_QUERY.article,
            page: TIENDA_CONTENT_LIST_QUERY.page,
            product: TIENDA_CONTENT_LIST_QUERY.product,
            event: TIENDA_CONTENT_LIST_QUERY.event,
          },
        });

        const visibilityRef = String(store.documentId || store.slug);
        const visibilityResponse = await fetch(`/api/stores/${encodeURIComponent(visibilityRef)}/visibility`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        });

        if (!isMounted) {
          if (debugEnabled) console.log('[store.overview] refresh completed but component unmounted');
          return;
        }

        const postsArray = parseContentResponse<Article>(overviewResponse?.article);
        const pagesArray = parseContentResponse<Page>(overviewResponse?.page);
        const productsArray = parseContentResponse<Product>(overviewResponse?.product);
        const eventsArray = parseContentResponse<Event>(overviewResponse?.event);
        const visibilityPayload = visibilityResponse.ok ? await visibilityResponse.json() : null;
        const visibility = (visibilityPayload?.data && typeof visibilityPayload.data === 'object')
          ? visibilityPayload.data
          : visibilityPayload;

        if (visibility?.content_summary && typeof visibility.content_summary === 'object') {
          setVisibilitySummary({
            articles_count: Number(visibility.content_summary.articles_count || 0),
            products_count: Number(visibility.content_summary.products_count || 0),
            events_count: Number(visibility.content_summary.events_count || 0),
            upcoming_events_count: Number(visibility.content_summary.upcoming_events_count || 0),
            pages_count: Number(visibility.content_summary.pages_count || 0),
          });
        }

        if (debugEnabled) {
          console.log('[store.overview] refresh parsed', {
            slug: store.slug,
            reason,
            counts: {
              articles: postsArray?.length ?? null,
              pages: pagesArray?.length ?? null,
              products: productsArray?.length ?? null,
              events: eventsArray?.length ?? null,
            },
          });
        }

        if (postsArray) {
          setPreviewPosts(
            [...postsArray]
              .sort((a, b) => +new Date(b.updatedAt || b.createdAt || 0) - +new Date(a.updatedAt || a.createdAt || 0))
              .slice(0, TIENDA_OVERVIEW_PREVIEW_LIMIT),
          );
        }

        if (pagesArray) {
          setPreviewPages(
            [...pagesArray]
              .sort((a, b) => +new Date(b.updatedAt || b.createdAt || 0) - +new Date(a.updatedAt || a.createdAt || 0))
              .slice(0, TIENDA_OVERVIEW_PREVIEW_LIMIT),
          );
        }

        if (productsArray) {
          setPreviewProducts(
            [...productsArray]
              .sort((a, b) => +new Date(b.updatedAt || b.createdAt || 0) - +new Date(a.updatedAt || a.createdAt || 0))
              .slice(0, TIENDA_OVERVIEW_PREVIEW_LIMIT),
          );
        }

        if (eventsArray) {
          setPreviewEvents(
            [...eventsArray]
              .sort((a, b) => +new Date(a.startDate || 0) - +new Date(b.startDate || 0))
              .slice(0, TIENDA_OVERVIEW_PREVIEW_LIMIT),
          );
        }
      } catch (error) {
        console.error('[store.overview] refresh failed', { reason, error: error instanceof Error ? error.message : String(error) });
      } finally {
        if (isMounted) {
          setIsRefreshing(false);
        }
      }
    };

    refreshContent('effect:init');

    const handleVisibilityRefresh = () => {
      if (document.visibilityState !== 'visible') return;
      refreshContent('visibilitychange:visible');
    };

    const handlePageShow = () => {
      // Back/forward navigation restores can bypass normal route lifecycles
      refreshContent('pageshow');
    };

    const handleFocusRefresh = () => refreshContent('window:focus');

    window.addEventListener('focus', handleFocusRefresh);
    document.addEventListener('visibilitychange', handleVisibilityRefresh);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      isMounted = false;
      window.removeEventListener('focus', handleFocusRefresh);
      document.removeEventListener('visibilitychange', handleVisibilityRefresh);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [store.slug, isLoading, debugEnabled]);

  useEffect(() => {
    if (activeTab !== 'crm') return;
    if (crmInboxLoading) return;

    const token = readAuthToken();

    if (!token) {
      setCrmInboxError('Sign in to load inbox previews.');
      return;
    }

    const storeId = String(currentStore.documentId || currentStore.slug || store.slug);
    const storeSlug = String(currentStore.slug || store.slug || '');
    if (!storeId && !storeSlug) return;

    const loadInboxPreview = async () => {
      setCrmInboxLoading(true);
      setCrmInboxError(null);

      try {
        const params = new URLSearchParams();
        params.set('storeId', storeId);
        if (storeSlug) params.set('store', storeSlug);
        params.set('includeMessages', 'false');
        params.set('page', '1');
        params.set('pageSize', '4');
        params.set('sortBy', 'latestMessageAt');
        params.set('sortOrder', 'desc');

        const response = await fetch(`/api/crm/inbox?${params.toString()}`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        });

        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          const message = typeof payload?.error === 'string'
            ? payload.error
            : typeof payload?.message === 'string'
              ? payload.message
              : `Could not load inbox (${response.status})`;
          throw new Error(message);
        }

        const items = Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload?.items)
            ? payload.items
            : Array.isArray(payload?.threads)
              ? payload.threads
              : [];

        setCrmInboxThreads(items.slice(0, 4));
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Could not load inbox preview.';
        setCrmInboxError(message);
      } finally {
        setCrmInboxLoading(false);
      }
    };

    const loadOrdersPreview = async () => {
      setCrmOrdersLoading(true);
      setCrmOrdersError(null);
      try {
        const response = await fetch(`/api/crm/orders?storeRef=${encodeURIComponent(storeSlug || storeId)}&page=1&pageSize=25`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          const message = typeof payload?.error === 'string'
            ? payload.error
            : typeof payload?.message === 'string'
              ? payload.message
              : `Could not load orders (${response.status})`;
          throw new Error(message);
        }
        const rows = Array.isArray(payload?.data) ? payload.data : [];
        const normalized = rows.map((row: any) => {
          const status = String(row?.Status || row?.order_status || row?.status || 'unknown').toLowerCase();
          const details = Array.isArray(row?.details) ? row.details : [];
          const items = details
            .map((d: any) => `${d?.name || 'Item'}${d?.quantity > 1 ? ` ×${d.quantity}` : ''}`)
            .join(', ');
          return {
            uuid: row?.uuid,
            documentId: row?.documentId,
            status,
            email: row?.Shipping_Address?.email || row?.shipping_address?.email || row?.buyer_email || row?.email,
            amount: row?.Amount ?? row?.amount,
            currency: row?.Currency || row?.currency || 'USD',
            items,
            createdAt: row?.createdAt,
          };
        });
        // Only surface real orders (skip 'open' carts created whenever someone starts one)
        const ACTIVE = new Set(['paid', 'shipped', 'complete']);
        const priority: Record<string, number> = { paid: 0, shipped: 1, complete: 2 };
        const active = normalized
          .filter((row: any) => ACTIVE.has(row.status))
          .sort((a: any, b: any) => (priority[a.status] ?? 9) - (priority[b.status] ?? 9));
        setCrmOrderPreview(active.slice(0, 5));
      } catch (error) {
        setCrmOrdersError(error instanceof Error ? error.message : 'Could not load orders preview.');
      } finally {
        setCrmOrdersLoading(false);
      }
    };

    loadInboxPreview();
    loadOrdersPreview();
  }, [activeTab, currentStore.documentId, currentStore.slug, store.slug]);

  const handleTogglePublish = async () => {
    if (!isAuthorized || isSavingStatus) return;
    setPublishModalOpen(false);

    const nextAction = isPublished ? 'unpublish' : 'publish';
    setIsSavingStatus(true);
    setStatusNotice(null);

    try {
      const token = readAuthToken();
      if (!token) throw new Error('Session expired. Please sign in again.');

      const storeRef = currentStore.documentId || currentStore.slug;
      const updated = await tiendaClient.storeAction(storeRef, nextAction, { token });

      if (updated?.status && updated.status >= 400) {
        throw new Error(updated?.message || `Unable to ${nextAction} store right now.`);
      }

      const next = (updated?.data || {}) as Partial<Store>;
      setCurrentStore((previous) => ({
        ...previous,
        ...next,
        status: (nextAction === 'publish' ? 'published' : 'draft') as any,
        publishedAt: nextAction === 'publish'
          ? ((next as any)?.publishedAt || previous.publishedAt || new Date().toISOString())
          : null,
        seo: {
          ...previous.seo,
          ...(next.seo || {}),
        },
      }));

      setStatusNotice(nextAction === 'publish' ? 'Store published. It can now appear in public store listings.' : 'Store unpublished. It is now hidden from public listings.');
      await fetchStores({ force: true });
    } catch (error) {
      console.error('store.overview.publish.error', error);
      setStatusNotice(error instanceof Error ? error.message : 'Unable to change publish status right now.');
    } finally {
      setIsSavingStatus(false);
    }
  };

  const handleContentPublishToggle = async (item: { key: string; status?: string }) => {
    const token = readAuthToken();
    if (!token) {
      notifications.show({ title: 'Session expired', message: 'Please sign in again.', color: 'red' });
      return;
    }

    const [type, ...rest] = item.key.split('-');
    const docId = rest.join('-');
    if (!docId || !type) return;

    const contentType = type === 'article' ? 'article' : type as 'page' | 'product' | 'event';
    const published = item.status === 'published';
    const payload = published ? { unpublishNow: true, saveAsDraft: true } : { publishNow: true };

    try {
      const response = await tiendaClient.updateContent(
        currentStore.documentId || currentStore.slug || store.slug,
        contentType,
        docId,
        payload,
        { token },
      );
      if (response?.status && response.status >= 400) {
        throw new Error(response?.message || 'Could not update publish state.');
      }
      const nextPublished = !published;
      const markPublished = <T extends { publishedAt?: string | null }>(entry: T): T => ({
        ...entry,
        publishedAt: nextPublished ? new Date().toISOString() : null,
      });
      if (contentType === 'article') setPreviewPosts((prev) => prev.map((p) => (p.documentId === docId || p.slug === docId) ? markPublished(p) : p));
      if (contentType === 'page') setPreviewPages((prev) => prev.map((p) => (p.documentId === docId || p.slug === docId) ? markPublished(p) : p));
      if (contentType === 'product') setPreviewProducts((prev) => prev.map((p) => (p.documentId === docId || p.slug === docId) ? markPublished(p) : p));
      if (contentType === 'event') setPreviewEvents((prev) => prev.map((e) => (e.documentId === docId || e.slug === docId) ? markPublished(e) : e));

      notifications.show({
        title: nextPublished ? 'Published' : 'Hidden',
        message: nextPublished ? 'Now visible on your storefront.' : 'Hidden from public view.',
        color: nextPublished ? 'green' : 'yellow',
      });
    } catch (error) {
      notifications.show({
        title: 'Could not update',
        message: error instanceof Error ? error.message : 'Please try again.',
        color: 'red',
      });
    }
  };

  return (
    <Stack gap="sm" className="tech-vhs-surface tienda-dashboard tienda-fade-in">
      <TinyBreadcrumbs
        items={[
          { label: 'Me', href: '/me' },
          { label: 'Tienda', href: '/tienda' },
          { label: currentStore.slug, href: `/tienda/${currentStore.slug}` },
        ]}
      />

      <Paper
        withBorder
        radius="lg"
        p={{ base: 'md', sm: 'xl' }}
        className="tienda-overview-hero"
      >
        <Box className="tienda-overview-hero-content">
          <Group justify="space-between" align="center" wrap="wrap" gap="lg">
            <Stack gap="xs" style={{ minWidth: 0, flex: 1 }}>
              <Text className="tienda-overview-eyebrow">YOUR STOREFRONT · OVERVIEW</Text>
              <Group gap="sm" wrap="wrap" align="center">
                <Title order={1} className="tienda-overview-title">
                  {currentStore.title || currentStore.slug}
                </Title>
                <Badge variant="light" className="tienda-overview-status" color={isPublished ? 'green' : 'gray'} size="sm">
                  {isPublished ? 'Published' : 'Draft'}
                </Badge>
              </Group>
              <Group gap="sm" wrap="wrap" className="tienda-overview-meta">
                <Text size="sm">/{currentStore.slug}</Text>
                <Text size="sm">Updated {formatDate(latestUpdatedAt)}</Text>
              </Group>
            </Stack>

            <Group gap="xs" wrap="wrap" className="tienda-overview-actions">
              <Button
                component="a"
                href={`/${currentStore.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                leftSection={<IconExternalLink size={16} />}
                variant="white"
                className="tienda-overview-visit"
              >
                Visit storefront
              </Button>
              {isAuthorized && (
                <>
                  <PublishConfirmModal
                    opened={publishModalOpen}
                    onClose={() => setPublishModalOpen(false)}
                    onConfirm={handleTogglePublish}
                    loading={isSavingStatus}
                    isPublishing={!isPublished}
                    contentType="store"
                  />
                  <Menu position="bottom-end" withinPortal>
                    <Menu.Target>
                      <Button variant="default" leftSection={<IconDots size={16} />} className="tienda-overview-manage">
                        Manage store
                      </Button>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Label>Store</Menu.Label>
                      <Menu.Item leftSection={<IconEdit size={15} />} onClick={() => router.push(`/tienda/${currentStore.slug}/store`)}>
                        Edit store details
                      </Menu.Item>
                      <Menu.Item leftSection={<IconPalette size={15} />} onClick={() => router.push(`/tienda/${currentStore.slug}/snapshot`)}>
                        Media snapshot
                      </Menu.Item>
                      <Menu.Item leftSection={<IconTag size={15} />} onClick={() => router.push(`/tienda/${currentStore.slug}/categories`)}>
                        Categories
                      </Menu.Item>
                      <Menu.Divider />
                      <Menu.Label>Team &amp; visibility</Menu.Label>
                      <Menu.Item leftSection={<IconUsers size={15} />} onClick={() => router.push(`/tienda/${currentStore.slug}/team`)}>
                        Team
                      </Menu.Item>
                      <Menu.Item
                        leftSection={isPublished ? <IconWorldOff size={15} /> : <IconWorld size={15} />}
                        onClick={() => setPublishModalOpen(true)}
                        disabled={isSavingStatus}
                      >
                        {isPublished ? 'Unpublish store' : 'Publish store'}
                      </Menu.Item>
                      <Menu.Divider />
                      <Menu.Label>Commerce</Menu.Label>
                      <Menu.Item leftSection={<IconMessageCircle size={15} />} onClick={() => router.push(`/tienda/${currentStore.slug}/crm`)}>
                        Orders &amp; CRM
                      </Menu.Item>
                      <Menu.Item leftSection={<IconCreditCard size={15} />} onClick={() => router.push(`/tienda/${currentStore.slug}/payouts`)}>
                        Payouts
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                </>
              )}
            </Group>
          </Group>
        </Box>
      </Paper>

      {statusNotice && (
        <Paper withBorder radius="md" p="md" className="tienda-panel">
          <Text size="sm" c={statusNotice.startsWith('Unable') ? 'red' : 'blue.8'}>{statusNotice}</Text>
        </Paper>
      )}

      <Paper withBorder radius="lg" p={{ base: 'sm', sm: 'md' }} className="tienda-panel tienda-overview-snapshot">
        <Stack gap="xs">
          <Group justify="space-between" align="center" wrap="wrap" gap="xs">
            <Text fw={700} className="tienda-section-heading">Your storefront, at a glance</Text>
            <Badge variant="light" radius="sm" color="cobalt" leftSection={<IconSparkles size={12} />}>
              Quick look
            </Badge>
          </Group>
          {descriptionText ? (
            <Text c="dimmed" size="sm" lh={1.6} lineClamp={4}>
              {descriptionText}
            </Text>
          ) : (
            <Text c="dimmed">Add a short introduction to help visitors feel at home.</Text>
          )}
          <SimpleGrid cols={{ base: 2, md: 4 }} spacing="sm">
            {overviewTiles.map((tile) => {
              const isEmpty = tile.value === 0;
              const routesToCreate = isAuthorized && isEmpty;
              const tileHref = routesToCreate ? tile.createHref : tile.listHref;

              return (
                <Paper
                  key={tile.label}
                  withBorder
                  radius="md"
                  p={{ base: 'sm', sm: 'md' }}
                  className="tienda-kpi-tile"
                  component="a"
                  href={tileHref}
                  aria-label={`${routesToCreate ? 'Create' : 'Browse'} ${tile.label}`}
                  data-tone={overviewTileTones[tile.label]}
                  style={{
                    textDecoration: 'none',
                    opacity: 1,
                    cursor: 'pointer',
                    minHeight: 112,
                  }}
                >
                  <Group gap="xs" wrap="nowrap" justify="space-between" align="flex-start">
                    <Stack gap={0}>
                      <Text fw={800} className="tienda-kpi-count">{tile.value}</Text>
                      <Text size="sm" fw={600}>{tile.label}</Text>
                      <Text size="xs" c="dimmed" className="tienda-kpi-action">
                        {routesToCreate ? 'Create the first one' : 'Open collection'}
                      </Text>
                    </Stack>
                    <ThemeIcon variant="light" radius="sm" color={overviewTileColors[tile.label] || 'gray'} className="tienda-kpi-icon">
                      <tile.icon size={16} />
                    </ThemeIcon>
                  </Group>
                </Paper>
              );
            })}
          </SimpleGrid>
          <Stack gap={6}>
            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
              <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.08em' }}>
                Media assets ({allMediaThumbs.length})
              </Text>
              <Button
                component={Link}
                variant="light"
                color="cobalt"
                href={`/tienda/${store.slug}/snapshot`}
                leftSection={<IconPhoto size={14} />}
                size="xs"
              >
                Manage
              </Button>
            </Group>
            {allMediaThumbs.length > 0 ? (
              <Box
                style={{
                  overflowX: 'auto',
                  paddingBottom: 4,
                  WebkitOverflowScrolling: 'touch',
                }}
              >
                <Group gap="xs" wrap="nowrap" style={{ minWidth: 'max-content' }}>
                  {allMediaThumbs.map((item) => (
                    <Box
                      key={item.key}
                      component={Link}
                      href={`/tienda/${store.slug}/snapshot`}
                      style={{
                        width: 92,
                        height: 68,
                        borderRadius: 0,
                        backgroundImage: `url(${item.src})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        border: '1px solid rgba(15, 23, 42, 0.14)',
                        display: 'block',
                        flex: '0 0 auto',
                        position: 'relative',
                        boxShadow: '0 1px 0 rgba(255,255,255,0.4) inset',
                      }}
                      title={item.label}
                    >
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'linear-gradient(to top, rgba(7, 10, 18, 0.56), rgba(7, 10, 18, 0.04))',
                        }}
                      />
                      <Text
                        size="9px"
                        fw={700}
                        c="white"
                        style={{
                          position: 'absolute',
                          bottom: 4,
                          left: 5,
                          right: 5,
                          textShadow: '0 1px 3px rgba(0,0,0,0.8)',
                        }}
                      >
                        {item.label}
                      </Text>
                    </Box>
                  ))}
                </Group>
              </Box>
            ) : (
                <Text size="xs" c="dimmed">Add a few images in Media Snapshot to bring your storefront to life.</Text>
            )}
          </Stack>

          <Stack gap={6}>
            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
              <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.08em' }}>
                Social Links ({currentStore.urls?.length || 0})
              </Text>
            </Group>
            {currentStore.urls?.length > 0 ? (
              <Group gap="xs" wrap="wrap">
                {currentStore.urls.map((link) => (
                  <Button
                    key={link.id}
                    component="a"
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="light"
                    size="xs"
                    color="babyBlue"
                    leftSection={<IconExternalLink size={11} />}
                  >
                    {link.label || link.url}
                  </Button>
                ))}
              </Group>
            ) : (
                <Text size="xs" c="dimmed">Add a website or social profile so visitors can find you elsewhere.</Text>
            )}
          </Stack>
        </Stack>
      </Paper>

      <Tabs value={activeTab} onChange={(value) => setActiveTab(value || 'latest')} keepMounted={false} className="tienda-overview-tabs">
        <Tabs.List>
          <Tabs.Tab value="latest" data-accent="cobalt" style={{ flex: '0 0 auto', paddingInline: 14, paddingBlock: 11 }}>
            Latest content
          </Tabs.Tab>
          <Tabs.Tab value="crm" data-accent="sky" style={{ flex: '0 0 auto', paddingInline: 14, paddingBlock: 11 }}>
            Inbox
          </Tabs.Tab>
          <Tabs.Tab value="payouts" data-accent="graphite" style={{ flex: '0 0 auto', paddingInline: 14, paddingBlock: 11 }}>
            Payouts
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="latest" pt="md">
          <Paper withBorder radius="lg" p="md" className="tienda-panel">
            <Stack gap="sm">
              <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                <Text fw={700} className="tienda-section-heading">Recent work</Text>
                <Group gap="xs" wrap="wrap">
                  {isAuthorized && (
                    <>
                      <Button component="a" href={`/tienda/${store.slug}/blog/new`} leftSection={<IconPlus size={14} />} size="sm" variant="subtle">Article</Button>
                      <Button component="a" href={`/tienda/${store.slug}/pages/new`} leftSection={<IconPlus size={14} />} size="sm" variant="subtle">Page</Button>
                      <Button component="a" href={`/tienda/${store.slug}/products/new`} leftSection={<IconPlus size={14} />} size="sm" variant="subtle">Product</Button>
                      <Button component="a" href={`/tienda/${store.slug}/events/new`} leftSection={<IconPlus size={14} />} size="sm" variant="subtle">Event</Button>
                    </>
                  )}
                </Group>
              </Group>

              {mergedContentItems.length > 0 ? (
                <NavTable
                  items={mergedContentItems}
                  onPublishToggle={handleContentPublishToggle}
                  searchPlaceholder="Search content by title"
                  emptyText="No content yet."
                />
              ) : (
                <Text size="sm" c="dimmed">
                  Your next story, page, product, or event can start here.
                </Text>
              )}
            </Stack>
          </Paper>
        </Tabs.Panel>

        <Tabs.Panel value="crm" pt="md">
          <Paper withBorder radius="lg" p="md" className="tienda-panel">
            <Stack gap="sm">
              <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                <Text fw={600}><span className="accent-orange">CRM</span></Text>
                <Tooltip label="Open CRM workspace" withArrow>
                  <ActionIcon
                    component="a"
                    href={`/tienda/${store.slug}/crm`}
                    variant="light"
                    color="orange"
                    size="lg"
                    aria-label="Open CRM workspace"
                  >
                    <IconArrowUpRight size={16} />
                  </ActionIcon>
                </Tooltip>
              </Group>

              <Group gap="xs" wrap="wrap">
                <Badge variant="light" color="orange" leftSection={<IconMessageCircle size={12} />}>
                  Inbox {crmInboxThreads.length}
                </Badge>
                <Badge variant="light" color="green" leftSection={<IconShoppingCart size={12} />}>
                  Orders {crmOrderPreview.filter((o) => o.status === 'paid' || o.status === 'shipped').length} to action
                </Badge>
                <Badge variant="light" color="pink" leftSection={<IconUsers size={12} />}>
                  Subscribers
                </Badge>
              </Group>

              {/* Orders needing action */}
              {(crmOrdersLoading || crmOrdersError || crmOrderPreview.length > 0) && (
                <Stack gap={6}>
                  <Group justify="space-between" align="center">
                    <Text size="xs" fw={700} tt="uppercase" c="dimmed" style={{ letterSpacing: '0.08em' }}>
                      Orders
                    </Text>
                    <Button component={Link} href={`/tienda/${store.slug}/crm#crm-orders`} size="compact-xs" variant="subtle">
                      Open orders
                    </Button>
                  </Group>
                  {crmOrdersLoading ? (
                    <Text size="sm" c="dimmed">Loading orders preview...</Text>
                  ) : crmOrdersError ? (
                    <Text size="sm" c="red">{crmOrdersError}</Text>
                  ) : (
                    crmOrderPreview.map((order, index) => {
                      const status = order.status || 'unknown';
                      const needsAction = status === 'paid' || status === 'shipped';
                      const statusColor = status === 'paid' ? 'green' : status === 'shipped' ? 'teal' : status === 'complete' ? 'gray' : 'gray';
                      return (
                        <Paper
                          key={order.uuid || order.documentId || index}
                          withBorder
                          radius="md"
                          p="xs"
                          component={Link}
                          href={`/tienda/${store.slug}/crm/orders/${encodeURIComponent(order.uuid || order.documentId || '')}`}
                          style={{
                            background: needsAction ? 'rgba(232, 238, 251, 0.5)' : 'rgba(255,255,255,0.74)',
                            textDecoration: 'none',
                            color: 'inherit',
                          }}
                        >
                          <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
                            <div style={{ minWidth: 0 }}>
                              <Group gap={6} wrap="wrap">
                                <Badge size="xs" variant="light" color={statusColor}>{status}</Badge>
                                <Text size="sm" fw={600} lineClamp={1}>{order.email || 'Customer'}</Text>
                              </Group>
                              {order.items && (
                                <Text size="xs" c="dimmed" lineClamp={1} mt={2}>{order.items}</Text>
                              )}
                            </div>
                            <Stack gap={0} align="flex-end" style={{ flexShrink: 0 }}>
                              {typeof order.amount === 'number' && order.amount > 0 && (
                                <Text size="xs" fw={700} c="#33373E">
                                  {order.amount.toFixed(2)} {order.currency?.toUpperCase()}
                                </Text>
                              )}
                              {order.createdAt && (
                                <Text size="xs" c="dimmed">{new Date(order.createdAt).toLocaleDateString()}</Text>
                              )}
                            </Stack>
                          </Group>
                        </Paper>
                      );
                    })
                  )}
                </Stack>
              )}

              {crmInboxLoading ? (
                <Text size="sm" c="dimmed">Loading inbox preview...</Text>
              ) : crmInboxError ? (
                <Text size="sm" c="red">{crmInboxError}</Text>
              ) : crmInboxThreads.length > 0 ? (
                <Stack gap={6}>
                  {crmInboxThreads.map((thread, index) => {
                    const subject = (thread.subject || thread.Name || '').trim() || 'No subject';
                    const sender = (thread.email || thread.from || '').trim() || 'Customer';
                    const dateValue = thread.latestMessageAt || thread.updatedAt;
                    const dateLabel = dateValue ? new Date(dateValue).toLocaleDateString() : 'No date';
                    const threadId = toShortThreadId(String(thread.documentId || thread.id || '').trim());
                    const estado = (thread.estado || '').toLowerCase().trim();
                    const estadoLabel = !estado || estado === 'open' || estado === 'new' || estado === 'unread'
                      ? 'New'
                      : estado.charAt(0).toUpperCase() + estado.slice(1);
                    const threadHref = threadId
                      ? `/tienda/${store.slug}/crm/inbox/${encodeURIComponent(threadId)}`
                      : `/tienda/${store.slug}/crm#crm-inbox`;

                    return (
                      <Paper
                        key={thread.documentId || thread.id || index}
                        withBorder
                        radius="md"
                        p="xs"
                        component={Link}
                        href={threadHref}
                        style={{
                          background: 'rgba(255,255,255,0.74)',
                          textDecoration: 'none',
                          color: 'inherit',
                          cursor: 'pointer',
                        }}
                      >
                        <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
                          <div style={{ minWidth: 0 }}>
                            <Text size="sm" fw={600} lineClamp={1}>{subject}</Text>
                            <Group gap={6} wrap="wrap">
                              <Text size="xs" c="dimmed" lineClamp={1}>{sender}</Text>
                              <Badge size="xs" variant="light" color={estadoLabel === 'New' ? 'orange' : 'gray'}>
                                {estadoLabel}
                              </Badge>
                            </Group>
                          </div>
                          <Text size="xs" c="dimmed" style={{ flexShrink: 0 }}>{dateLabel}</Text>
                        </Group>
                      </Paper>
                    );
                  })}
                    </Stack>
                  ) : (
                      <Text size="sm" c="dimmed">
                        No inbox messages yet. New conversations will appear here.
                      </Text>
              )}
            </Stack>
          </Paper>
        </Tabs.Panel>

        <Tabs.Panel value="payouts" pt="md">
          <Paper withBorder radius="lg" p="md" className="tienda-panel">
            <Stack gap="sm">
              <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                <Text fw={600}><span className="accent-cyan">Payouts</span></Text>
                <Badge variant="light" color="cyan" leftSection={<IconCreditCard size={12} />}>
                  Stripe Connect
                </Badge>
              </Group>

              <StripeConnectBlock
                store={currentStore}
                variant="compact"
                storeSlug={store.slug}
                onAction={() => redirect(`/tienda/${store?.slug}/payouts`)}
              />

              <StripeConnectBlock
                store={currentStore}
                variant="full"
                storeSlug={store.slug}
              />
            </Stack>
          </Paper>
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Anchor, Badge, Button, Collapse, Divider, Group, Paper, Stack, Switch, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import TiendaItemSkeleton from '@/app/components/ui/tienda.item.skeleton';
import { IconChevronDown, IconChevronUp, IconExternalLink } from '@tabler/icons-react';
import SmartBackButton from '@/app/components/ui/smart.back.button';
import TiendaDetailShell from '@/app/components/ui/tienda.detail.shell';
import CategoryBadge from '../categories/category.badge';
import RichTextContent from '@/app/components/ui/richtext.content';
import ContentMediaPreview from '@/app/components/ui/content.media.preview';
import PublicLinkActions from '@/app/components/ui/public.link.actions';
import PricesEditor from '@/app/components/ui/prices.editor';
import { tiendaClient } from '@/markket/api.tienda';
import { markketColors } from '@/markket/colors.config';
import { summarizePrices } from '@/markket/helpers.prices';
import ProductItemActions from './product.item.actions';
import { findProduct } from './products.find';
import { getPublishLabel, isPublished } from '@/markket/helpers.publication';
import { readTiendaAuthToken } from '../content.find';
import type { Product } from '@/markket/product';

type TiendaProductItemPageClientProps = {
  storeSlug: string;
  itemId: string;
};

function externalHostLabel(value?: string) {
  if (!value) return 'external link';
  try {
    return new URL(value).hostname;
  } catch {
    return 'external link';
  }
}

export default function TiendaProductItemPageClient({ storeSlug, itemId }: TiendaProductItemPageClientProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUpcoming, setIsUpcoming] = useState(false);
  const [isSoldOut, setIsSoldOut] = useState(false);
  const [availabilityExpanded, setAvailabilityExpanded] = useState(false);
  const [savingAvailability, setSavingAvailability] = useState(false);

  useEffect(() => {
    let active = true;
    const token = readTiendaAuthToken();

    if (!token) {
      setError('Authentication required to view this product.');
      setLoading(false);
      return;
    }

    const loadProduct = async () => {
      try {
        const data = await findProduct(itemId, storeSlug, token);
        if (!active) return;

        if (!data) {
          setError('This product could not be found.');
          return;
        }

        setProduct(data);
        setIsUpcoming(Boolean(data.ui_options?.is_upcoming));
        setIsSoldOut(Boolean(data.is_sold_out) && !data.ui_options?.is_upcoming);
      } catch (err) {
        console.error('Tienda product item load error', err);
        if (!active) return;
        setError('Unable to load the product. Please refresh.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProduct();

    return () => {
      active = false;
    };
  }, [itemId, storeSlug]);

  if (loading) return <TiendaItemSkeleton />;

  if (error || !product) {
    return (
      <TiendaDetailShell
        breadcrumbs={[
          { label: 'Tienda', href: '/tienda' },
          { label: storeSlug, href: `/tienda/${storeSlug}` },
          { label: 'Products', href: `/tienda/${storeSlug}/products` },
          { label: itemId },
        ]}
        title="Product not found"
        routePath={`/tienda/${storeSlug}/products/${itemId}`}
      >
        <Stack gap="md">
          <Text c="dimmed">{error || 'This product does not exist.'}</Text>
          <Button component="a" href={`/tienda/${storeSlug}/products`} variant="outline">
            Back to products
          </Button>
        </Stack>
      </TiendaDetailShell>
    );
  }

  const editorId = product.documentId || product.slug || itemId;
  const itemDocumentId = product.documentId || itemId;
  const productIsPublished = isPublished(product);
  const externalHost = externalHostLabel(product.seo?.metaUrl);
  const refreshProductAfterUpload = async () => {
    const token = readTiendaAuthToken();
    if (!token) return;

    try {
      const nextProduct = await findProduct(itemId, storeSlug, token);
      if (nextProduct) {
        setProduct(nextProduct);
        setIsUpcoming(Boolean(nextProduct.ui_options?.is_upcoming));
        setIsSoldOut(Boolean(nextProduct.is_sold_out) && !nextProduct.ui_options?.is_upcoming);
      }
    } catch (err) {
      console.error('Tienda product media refresh error', err);
    }
  };
  const saveAvailability = async () => {
    const token = readTiendaAuthToken();
    if (!token) {
      notifications.show({ title: 'Session expired', message: 'Please sign in again to save this setting.', color: 'red' });
      return;
    }

    setSavingAvailability(true);
    try {
      const uiOptions = {
        ...product.ui_options,
        is_upcoming: isUpcoming,
      };
      const response = await tiendaClient.updateContent(
        storeSlug,
        'product',
        itemDocumentId,
        { ui_options: uiOptions, is_sold_out: isSoldOut },
        { token },
      );

      if (!response || (response?.status && response.status >= 400)) {
        throw new Error(response?.message || 'Could not save product availability.');
      }

      setProduct({ ...product, ui_options: uiOptions, is_sold_out: isSoldOut });
      notifications.show({
        title: 'Availability saved',
        message: isUpcoming
          ? 'Buyers will see that this product is coming soon.'
          : isSoldOut
            ? 'Buyers will see that this product is sold out.'
            : 'The coming-soon and product-wide sold-out flags are cleared.',
        color: 'green',
      });
      await refreshProductAfterUpload();
    } catch (saveError) {
      notifications.show({
        title: 'Save failed',
        message: saveError instanceof Error ? saveError.message : 'Could not save product availability.',
        color: 'red',
      });
    } finally {
      setSavingAvailability(false);
    }
  };
  const hasAvailabilityChanges = isUpcoming !== Boolean(product.ui_options?.is_upcoming)
    || isSoldOut !== Boolean(product.is_sold_out);
  const allPricesSoldOut = summarizePrices(product).allSoldOut;
  const availabilityLabel = isUpcoming
    ? 'Coming soon'
    : isSoldOut || allPricesSoldOut
      ? 'Sold out'
      : 'Available';
  const slideSlots = (product.slides || []).map((slide, index) => ({
    label: `Slide ${index + 1}`,
    field: 'Slides',
    src: slide?.formats?.small?.url || slide?.url,
    alt: slide?.alternativeText || product.name || '',
  }));

  return (
    <TiendaDetailShell
      breadcrumbs={[
        { label: 'Tienda', href: '/tienda' },
        { label: storeSlug, href: `/tienda/${storeSlug}` },
        { label: 'Products', href: `/tienda/${storeSlug}/products` },
        { label: product.slug || itemId },
      ]}
      title={product.name || 'Untitled product'}
      routePath={`/tienda/${storeSlug}/products/${product.slug || itemId}`}
      actions={
        <>
          <SmartBackButton fallbackHref={`/tienda/${storeSlug}/products`} />
          <ProductItemActions
            storeSlug={storeSlug}
            itemDocumentId={itemDocumentId}
            editorId={editorId}
            isPublished={isPublished(product)}
            publishLabel={getPublishLabel(product)}
          />
        </>
      }
    >
      <Stack gap="md">
        <Group gap="xs" wrap="wrap">
          <CategoryBadge category={product.category} />
        </Group>
        <Text c="dimmed">{product.seo?.metaDescription || 'No summary yet.'}</Text>

        <ContentMediaPreview
          storeRef={storeSlug}
          contentType="product"
          itemDocumentId={itemDocumentId}
          onUpload={() => {
            void refreshProductAfterUpload();
          }}
          slots={[
            {
              label: 'Thumbnail',
              field: 'thumbnail',
              src: product.thumbnail?.url,
              alt: product.thumbnail?.alternativeText || product.name,
            },
            {
              label: 'Cover / Social',
              field: 'SEO.socialImage',
              src: product.seo?.socialImage?.url,
              alt: product.seo?.socialImage?.alternativeText || product.name,
            },
            ...slideSlots,
            {
              label: 'Add Slide',
              field: 'Slides',
              alt: product.name || '',
            },
          ]}
        />

        <PricesEditor
          storeRef={storeSlug}
          contentType="product"
          itemDocumentId={itemDocumentId}
          value={product.prices || []}
          onSaved={() => {
            void refreshProductAfterUpload();
          }}
        />

        <Paper
          withBorder
          p="md"
          radius="md"
          style={{ borderColor: `${markketColors.sections.shop.main}55` }}
        >
          <Stack gap="sm">
            <Group justify="space-between" align="center" wrap="wrap">
              <div>
                <Group gap="xs">
                  <Text fw={700}>Availability</Text>
                  <Badge
                    variant="light"
                    color={isUpcoming ? 'cyan' : isSoldOut || allPricesSoldOut ? 'orange' : 'green'}
                  >
                    {availabilityLabel}
                  </Badge>
                  {hasAvailabilityChanges && (
                    <Badge variant="outline" color="orange">Unsaved</Badge>
                  )}
                </Group>
                <Text size="sm" c="dimmed">
                  Manage launch and stock status.
                </Text>
              </div>
              <Button
                variant="subtle"
                size="xs"
                color="dark"
                rightSection={availabilityExpanded ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}
                aria-expanded={availabilityExpanded}
                aria-controls="product-availability-settings"
                onClick={() => setAvailabilityExpanded((expanded) => !expanded)}
              >
                {availabilityExpanded ? 'Hide' : 'Edit'}
              </Button>
            </Group>
            <Collapse expanded={availabilityExpanded} id="product-availability-settings">
              <Stack gap="sm" pt="sm">
                <Stack gap="xs">
                  <Paper withBorder p="sm" radius="sm">
                    <Switch
                      label="Coming soon"
                      description="The product is announced, but not ready to buy yet."
                      checked={isUpcoming}
                      disabled={savingAvailability}
                      onChange={(event) => {
                        const checked = event.currentTarget.checked;
                        setIsUpcoming(checked);
                        if (checked) setIsSoldOut(false);
                      }}
                    />
                  </Paper>
                  <Paper withBorder p="sm" radius="sm">
                    <Switch
                      label="Sold out"
                      description="Keep the product visible, but let shoppers know it's no longer available. Price-level inventory stays unchanged."
                      checked={isSoldOut}
                      disabled={savingAvailability}
                      onChange={(event) => {
                        const checked = event.currentTarget.checked;
                        setIsSoldOut(checked);
                        if (checked) setIsUpcoming(false);
                      }}
                    />
                  </Paper>
                </Stack>
                {allPricesSoldOut && !isSoldOut && (
                  <Text size="sm" c="orange">
                    Every visible price option is out of stock. Adjust inventory in Prices to make an option available again.
                  </Text>
                )}
                <Group justify="flex-end">
                  <Button
                    size="xs"
                    onClick={saveAvailability}
                    loading={savingAvailability}
                    disabled={!hasAvailabilityChanges}
                  >
                    Save availability
                  </Button>
                </Group>
              </Stack>
            </Collapse>
          </Stack>
        </Paper>

        <Divider label={<Badge variant="dot" color="gray" size="sm">Description</Badge>} labelPosition="left" />

        {product.description && (
          <Paper withBorder p="lg" radius="md" className="prose dark:prose-dark max-w-none">
            <RichTextContent content={product.description} />
          </Paper>
        )}
        {!product.description && product.seo?.metaDescription && (
          <Paper withBorder p="lg" radius="md">
            {product.seo.metaDescription}
          </Paper>
        )}
        {!product.description && !product.seo?.metaDescription && (
          <Paper withBorder p="lg" radius="md" bg="var(--mantine-color-gray-0)">
            Description coming soon.
          </Paper>
        )}

        <PublicLinkActions
          path={`/${storeSlug}/products/${product.slug || product.documentId || itemId}`}
          openLabel="View live product"
          isPublicEnabled={productIsPublished}
        />

        {product.seo?.metaUrl && (
          <>
            <Divider />
            <Anchor
              component="a"
              href={product.seo.metaUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ alignSelf: 'flex-start', fontWeight: 600 }}
            >
              View on {externalHost} <IconExternalLink size={14} style={{ marginLeft: 6, verticalAlign: 'middle' }} />
            </Anchor>
          </>
        )}
      </Stack>
    </TiendaDetailShell>
  );
}

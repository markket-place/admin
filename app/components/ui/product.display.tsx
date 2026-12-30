"use client";

import { useEffect, useState } from "react";
import { Price, Product, Slide } from "@/markket/product";
import { Store } from "@/markket";
import RichTextContent from '@/app/components/ui/richtext.content';
import { motion } from 'framer-motion';
import { Page } from "@/markket/page";
import PageContent from '@/app/components/ui/page.content';
import { Badge, Box, Button, Group, Modal, NumberInput, Paper, Select, Stack, Text, Title, UnstyledButton } from "@mantine/core";
import { createOrder, updateOrder, getOrder, getOrderUuid, setOrderUuid } from '@/markket/api.orders';
import type { OrderDetail } from '@/markket/order';
import { formatMoney, isPriceSoldOut, summarizePrices, variantLabel } from '@/markket/helpers.prices';
import { markketColors } from '@/markket/colors.config';

type GalleryImage = {
  id: string | number;
  url: string;
  alternativeText?: string | null;
  formats?: Slide['formats'];
};

function buildProductGallery(product: Product): GalleryImage[] {
  const gallery: GalleryImage[] = [];
  const seen = new Set<string>();

  const push = (candidate?: Partial<GalleryImage> | null, fallbackId?: string) => {
    const url = candidate?.url;
    if (!url || seen.has(url)) return;
    seen.add(url);
    gallery.push({
      id: candidate?.id || fallbackId || url,
      url,
      alternativeText: candidate?.alternativeText,
      formats: candidate?.formats,
    });
  };

  push(product?.thumbnail ? {
    id: 'thumbnail',
    url: product.thumbnail.url,
    alternativeText: product.thumbnail.alternativeText,
    formats: undefined,
  } : null, 'thumbnail');

  push(product?.seo?.socialImage ? {
    id: 'social',
    url: product.seo.socialImage.url,
    alternativeText: product.seo.socialImage.alternativeText,
    formats: product.seo.socialImage.formats as Slide['formats'],
  } : null, 'social');

  (product?.slides || []).forEach((slide, index) => {
    push(slide, `slide-${index}`);
  });

  return gallery;
}

function externalHostLabel(value?: string) {
  if (!value) return 'external site';
  try {
    return new URL(value).hostname;
  } catch {
    return 'external site';
  }
}


/**
 * ProductDisplay Component
 * Displays a product with image gallery, description, and checkout options
 * Features:
 * - Image gallery with thumbnails
 * - Responsive layout
 * - Animated transitions
 * - Markdown support for descriptions
 */
export default function ProductDisplay({ product, page, store }: { product: Product, page?: Page, store?: Store }) {
  const gallery = buildProductGallery(product);
  const [selectedImage, setSelectedImage] = useState<GalleryImage | undefined>(gallery[0]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedPriceId, setSelectedPriceId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [tip, setTip] = useState<number>(0);
  const [orderLoading, setOrderLoading] = useState(false);
  const prices: Price[] = (product.prices?.map((price) => ({
    ...price,
    currency: price.currency || "USD",
  })) || []).filter((price) => !price.hidden && !!price.stripe_id);
  const isUpcoming = product.ui_options?.is_upcoming === true;
  const hasExternalPurchaseUrl = Boolean(product?.seo?.metaUrl);
  const externalHost = externalHostLabel(product?.seo?.metaUrl);

  const tippingEnabled = Boolean((product.extras || []).find((e: any) => e.key == 'markket:product:tipping')?.content?.enabled);

  const summary = summarizePrices(product);
  const selectedPrice = prices.find((price) => price.stripe_id === selectedPriceId) || prices[0];
  const selectedInventory = typeof selectedPrice?.inventory === 'number' ? selectedPrice.inventory : undefined;
  const selectedSoldOut = Boolean(selectedPrice && isPriceSoldOut(selectedPrice)) || Boolean(product.is_sold_out);
  const lowStock = typeof selectedInventory === 'number' && selectedInventory > 0 && selectedInventory <= 5;

  const maxQuantity = typeof selectedInventory === 'number' && selectedInventory > -1 ? selectedInventory : 99;
  const checkoutHref = `/store/${store?.slug}/checkout`;

  const handleContinueToCheckout = async () => {
    if (isUpcoming) return;
    if (!selectedPrice || !store?.documentId || !store?.slug) return;

    setOrderLoading(true);
    try {
      let uuid = getOrderUuid(store.documentId);

      if (!uuid) {
        uuid = await createOrder(store.documentId, selectedPrice.currency || 'USD');
        setOrderUuid(store.documentId, uuid);
      }

      // GET existing order to merge details
      const existing = await getOrder(uuid);
      const existingDetails: OrderDetail[] = existing.details || [];

      const unitPrice = Number(selectedPrice.price || 0);
      const newDetail: OrderDetail = {
        name: product.name,
        quantity,
        unit_price: unitPrice,
        total_price: unitPrice * quantity,
        short_description: [
          selectedPrice.name?.trim(),
          selectedPrice.description?.trim(),
        ].filter(Boolean).join(' · '),
        stripe_price_id: selectedPrice.stripe_id,
        stripe_product_id: product.sku || '',
        currency: selectedPrice.currency || 'USD',
      };

      // If same price already in order, replace it; otherwise append
      const idx = existingDetails.findIndex(d => d.stripe_price_id === newDetail.stripe_price_id);
      const mergedDetails = idx >= 0
        ? existingDetails.map((d, i) => i === idx ? newDetail : d)
        : [...existingDetails, newDetail];

      const total = mergedDetails.reduce((sum, d) => sum + d.total_price, 0) + tip;

      await updateOrder(
        uuid,
        total,
        selectedPrice.currency || 'USD',
        selectedPrice.billing_type || 'one_time',
        mergedDetails,
      );

      window.location.href = checkoutHref;
    } catch (error) {
      console.error('Could not create order:', error);
    } finally {
      setOrderLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedPriceId && prices.length > 0) {
      const firstAvailable = prices.find((p) => !isPriceSoldOut(p)) || prices[0];
      setSelectedPriceId(firstAvailable.stripe_id || '');
    }
  }, [selectedPriceId, prices]);

  // Keep quantity within the selected variant's stock when switching variants
  useEffect(() => {
    if (typeof selectedInventory === 'number' && selectedInventory > 0 && quantity > selectedInventory) {
      setQuantity(selectedInventory);
    }
  }, [selectedInventory, quantity]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
    >
      <motion.div
        className="block lg:hidden mb-6"
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          {product.name}
        </h1>
      </motion.div>

      <div className="lg:grid lg:grid-cols-2 lg:gap-x-8 lg:items-start">
        <div className="flex flex-col">
          <motion.div
            layoutId="main-image"
            className="aspect-square rounded-lg overflow-hidden bg-gray-100"
          >
            <UnstyledButton
              component="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Open product image"
              style={{ display: 'block', width: '100%', height: '100%', cursor: 'zoom-in' }}
            >
              <MainImage title={product.name} image={selectedImage} />
            </UnstyledButton>
          </motion.div>

          {gallery.length > 1 && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mt-4 grid grid-cols-6 gap-2"
            >
              {gallery.map((slide) => (
                <SlideImage
                  key={slide.id}
                  slide={slide}
                  onClick={() => setSelectedImage(slide)}
                  isSelected={selectedImage?.id === slide.id}
                />
              ))}
            </motion.div>
          )}
        </div>

        <div className="mt-8 lg:mt-0 lg:ml-8">
          <motion.div
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="lg:col-start-2 lg:pl-8"
          >
            <div className="hidden lg:block mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-4">
                {product.name}
              </h1>
            </div>

            <div className="mt-6 prose prose-sm max-w-none">
              <ProductPrice prices={prices} summary={summary} />
              <Title order={2} size="h3" mb={40}>
                Product Description
              </Title>
              <RichTextContent content={product?.description as string} />
            </div>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="mt-8"
            >
              {isUpcoming ? (
                <Paper withBorder radius="lg" p="md" style={{ borderColor: `${markketColors.sections.shop.main}55`, background: markketColors.sections.shop.light }}>
                  <Stack gap="xs">
                    <Badge color="cyan" variant="light" w="fit-content">Coming soon</Badge>
                    <Text fw={600}>This one is on its way.</Text>
                    <Text size="sm" c="dimmed">Check back soon for availability.</Text>
                  </Stack>
                </Paper>
              ) : (
                <div className="space-y-3">
                {hasExternalPurchaseUrl && (
                  <a
                    href={product.seo?.metaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-sm font-medium text-sky-600 underline-offset-2 transition hover:text-sky-700 hover:underline"
                  >
                    Preview on {externalHost}
                  </a>
                )}
                {!!(prices?.length > 0) ? (
                  <Paper withBorder radius="xl" p="md" className="border-gray-200 bg-white/90 shadow-sm">
                    <Stack gap="md">
                      <Group justify="space-between" align="center">
                        <div>
                          <Text fw={700}>Purchase options</Text>
                          <Text size="sm" c="dimmed">Choose your option and continue to checkout.</Text>
                        </div>
                        <Badge variant="light" radius="xl" color="blue">
                          {prices.length} option{prices.length === 1 ? '' : 's'}
                        </Badge>
                      </Group>

                      <Select
                        label="Choose an option"
                        placeholder="Pick a size / color..."
                        value={selectedPrice?.stripe_id || ''}
                        onChange={(value) => setSelectedPriceId(value || '')}
                        data={prices.map((price) => ({
                          value: price.stripe_id || '',
                          label: [
                            variantLabel(price),
                            formatMoney(Number(price.price), price.currency),
                            isPriceSoldOut(price) ? 'Sold out' : '',
                          ].filter(Boolean).join(' · '),
                          disabled: isPriceSoldOut(price),
                        }))}
                        required
                        clearable={false}
                        searchable={false}
                      />
                      {selectedPrice?.description?.trim() && (
                        <Text size="sm" c="dimmed">{selectedPrice.description}</Text>
                      )}
                      <Group grow align="end">
                        <NumberInput
                          label="Quantity"
                          value={quantity}
                          min={1}
                          max={maxQuantity}
                          onChange={(value) => setQuantity(Number(value ?? 1))}
                        />

                        {tippingEnabled && (
                          <NumberInput
                            label="Tip (optional)"
                            value={tip}
                            min={0}
                            onChange={(value) => setTip(Number(value ?? 0))}
                            prefix="$"
                          />
                        )}
                      </Group>

                      {selectedSoldOut ? (
                        <Text size="sm" c="red" fw={600}>Sold out</Text>
                      ) : lowStock ? (
                        <Text size="sm" c="orange" fw={600}>Only {selectedInventory} left</Text>
                      ) : null}

                      <Group justify="space-between" align="center">
                        <Text size="sm" c="dimmed">
                          {selectedPrice ? formatMoney(Number(selectedPrice.price || 0), selectedPrice.currency) : 'Select an option to continue'}
                        </Text>
                        <Button
                          onClick={handleContinueToCheckout}
                          disabled={!selectedPrice || selectedSoldOut || product.is_active === false}
                          loading={orderLoading}
                          variant="filled"
                          color="blue"
                        >
                          {selectedSoldOut ? 'Sold out' : 'Add to cart'}
                        </Button>
                      </Group>
                    </Stack>
                  </Paper>
                ) : (
                  <p className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-600">
                    Purchase options are not available yet for this product.
                  </p>
                )}
                </div>
              )}
            </motion.div>
          </motion.div>
        </div>
      </div>

      {page && (
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-16 bg-white rounded-2xl shadow-sm border border-gray-100"
        >
          <div className="p-6">
            <PageContent params={{ page }} />
          </div>
        </motion.div>
      )}

      <Modal
        opened={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        centered
        size="90vw"
        title={selectedImage?.alternativeText || product.name}
        styles={{
          content: { background: '#05080f' },
          header: { background: '#05080f' },
          title: { color: '#ffffff' },
          close: { color: '#ffffff' },
        }}
      >
        <Box
          style={{
            width: '100%',
            height: 'min(80vh, 860px)',
            backgroundImage: `url(${selectedImage?.formats?.large?.url || selectedImage?.url || ''})`,
            backgroundPosition: 'center',
            backgroundSize: 'contain',
            backgroundRepeat: 'no-repeat',
            borderRadius: 12,
            backgroundColor: '#0b1220',
          }}
        />
      </Modal>
    </motion.div>
  );
};

function ProductPrice({ prices, summary }: { prices: Price[]; summary: ReturnType<typeof summarizePrices> }) {
  if (!prices.length || summary.min === null) return null;
  const samePrice = summary.min === summary.max;
  const formatted = samePrice
    ? formatMoney(summary.min, summary.currency)
    : `${formatMoney(summary.min, summary.currency)} – ${formatMoney(summary.max!, summary.currency)}`;

  return (
    <div className="flex items-center gap-2">
      <span className="text-2xl font-bold text-blue-600">
        {formatted}
      </span>
      {prices.length > 1 && (
        <span className="text-sm text-gray-500">
          {prices.length} sizes / colors
        </span>
      )}
      {summary.allSoldOut && (
        <Badge color="red" variant="light" radius="xl">Sold out</Badge>
      )}
    </div>
  );
};

function SlideImage({ slide, onClick, isSelected }: {
  slide: GalleryImage;
  onClick: () => void;
  isSelected: boolean;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`
        relative aspect-square rounded-md overflow-hidden
        ${isSelected ? 'ring-2 ring-blue-500' : 'ring-1 ring-gray-200'}
        transition duration-200 ease-in-out
      `}
    >
      <img
        src={slide?.formats?.thumbnail?.url || slide?.url}
        alt={slide?.alternativeText || ""}
        className="object-cover w-full h-full"
      />
    </motion.button>
  );
}

export const MainImage = ({ image, title }: { image?: GalleryImage; title: string }) => {
  return (
    <div className="relative h-full w-full">
      {image?.url ? (
        <img
          src={image?.formats?.large?.url || image?.url}
          alt={image?.alternativeText || title}
          className="absolute inset-0 w-full h-full object-cover"
          loading="eager"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gray-100">
          <span className="text-gray-400">No image available</span>
        </div>
      )}
    </div>
  );
};

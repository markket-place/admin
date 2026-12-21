'use client';

import { useState } from 'react';
import { Button } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useRouter } from 'next/navigation';
import { tiendaClient } from '@/markket/api.tienda';
import { useStore } from '../store.provider';
import PublishConfirmModal from '@/app/components/ui/publish.confirm.modal';

type ProductItemActionsProps = {
  storeSlug: string;
  itemDocumentId: string;
  editorId: string;
  isPublished?: boolean;
  publishLabel?: string;
  isSoldOut?: boolean;
  prices?: Array<{ id: number; price: number; currency: string; stripe_id?: string; description?: string; inventory?: number; name?: string; hidden?: boolean; ships_to?: string[] }>;
  onPricesChangedAction?: () => void;
};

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

export default function ProductItemActions({
  storeSlug,
  itemDocumentId,
  editorId,
  isPublished = false,
  publishLabel = 'Publish',
  isSoldOut = false,
  prices = [],
  onPricesChangedAction,
}: ProductItemActionsProps) {
  const router = useRouter();
  const store = useStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [pendingPublish, setPendingPublish] = useState(true);
  const [loading, setLoading] = useState(false);
  const [optimisticPublished, setOptimisticPublished] = useState<boolean | null>(null);
  const [optimisticSoldOut, setOptimisticSoldOut] = useState<boolean | null>(null);
  const [soldOutLoading, setSoldOutLoading] = useState(false);

  const currentlyPublished = optimisticPublished !== null ? optimisticPublished : isPublished;

  const openModal = (nextPublished: boolean) => {
    setPendingPublish(nextPublished);
    setModalOpen(true);
  };

  const showPublishAction = !currentlyPublished;
  const showUnpublishAction = currentlyPublished;

  const onSetPublished = async () => {
    const token = readAuthToken();

    if (!token) {
      notifications.show({ title: 'Session expired', message: 'Please sign in again.', color: 'red' });
      setModalOpen(false);
      return;
    }

    const storeRef = store.documentId || store.slug || storeSlug;
    const publishPayload = pendingPublish
      ? { publishNow: true }
      : { saveAsDraft: true, unpublishNow: true };
    setLoading(true);

    try {
      const response = await tiendaClient.updateContent(
        storeRef,
        'product',
        itemDocumentId,
        publishPayload,
        { token },
      );

      if (response?.status && response.status >= 400) {
        throw new Error(response?.message || `Failed to ${pendingPublish ? 'publish' : 'unpublish'} product`);
      }

      notifications.show({
        title: pendingPublish ? 'Published' : 'Hidden',
        message: pendingPublish
          ? 'Product is now publicly visible.'
          : 'Product is now hidden from public view.',
        color: pendingPublish ? 'green' : 'orange',
        autoClose: 3000,
      });

      setOptimisticPublished(pendingPublish);
      setModalOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Publish toggle product failed', error);
      notifications.show({
        title: 'Error',
        message: error instanceof Error
          ? error.message
          : `Could not ${pendingPublish ? 'publish' : 'unpublish'} product.`,
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  const currentlySoldOut = optimisticSoldOut !== null ? optimisticSoldOut : isSoldOut;

  const toggleSoldOut = async () => {
    const token = readAuthToken();
    if (!token) {
      notifications.show({ title: 'Session expired', message: 'Please sign in again.', color: 'red' });
      return;
    }

    const nextSoldOut = !currentlySoldOut;
    const storeRef = store.documentId || store.slug || storeSlug;
    setSoldOutLoading(true);

    try {
      if (prices.length > 0) {
        const nextPrices = prices.map((price) => ({
          ...(price.id > 0 ? { id: price.id } : {}),
          price: Number(price.price || 0),
          currency: (price.currency || 'USD').toUpperCase(),
          ...(price.stripe_id?.trim() ? { stripe_id: price.stripe_id.trim() } : {}),
          description: price.description || '',
          inventory: nextSoldOut ? 0 : 1,
          name: price.name || '',
          hidden: Boolean(price.hidden),
          ships_to: Array.isArray(price.ships_to) ? price.ships_to : [],
        }));
        const response = await tiendaClient.updateContent(storeRef, 'product', itemDocumentId, { prices: nextPrices }, { token });
        if (response?.status && response.status >= 400) {
          throw new Error(response?.message || 'Could not update availability.');
        }
      } else {
        const response = await tiendaClient.updateContent(storeRef, 'product', itemDocumentId, { is_sold_out: nextSoldOut }, { token });
        if (response?.status && response.status >= 400) {
          throw new Error(response?.message || 'Could not update availability.');
        }
      }

      notifications.show({
        title: nextSoldOut ? 'Marked sold out' : 'Back in stock',
        message: nextSoldOut ? 'Buyers now see this product as sold out.' : 'Buyers can purchase this product again.',
        color: nextSoldOut ? 'orange' : 'green',
      });
      setOptimisticSoldOut(nextSoldOut);
      onPricesChangedAction?.();
      router.refresh();
    } catch (error) {
      notifications.show({
        title: 'Could not update',
        message: error instanceof Error ? error.message : 'Please try again.',
        color: 'red',
      });
    } finally {
      setSoldOutLoading(false);
    }
  };

  return (
    <>
      <PublishConfirmModal
        opened={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={onSetPublished}
        loading={loading}
        isPublishing={pendingPublish}
        contentType="product"
      />
      {showPublishAction && (
        <Button color="green" variant="light" size="sm" onClick={() => openModal(true)}>
          {publishLabel}
        </Button>
      )}
      {showUnpublishAction && (
        <Button color="orange" variant="light" size="sm" onClick={() => openModal(false)}>
          Hide
        </Button>
      )}
      <Button
        color={currentlySoldOut ? 'green' : 'orange'}
        variant="light"
        size="sm"
        loading={soldOutLoading}
        onClick={() => void toggleSoldOut()}
      >
        {currentlySoldOut ? 'Back in stock' : 'Mark sold out'}
      </Button>
      <Button component="a" href={`/tienda/${storeSlug}/products/${editorId}/edit`} variant="filled">
        Edit
      </Button>
    </>
  );
}

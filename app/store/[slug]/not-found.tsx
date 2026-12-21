'use client';

import { usePathname } from 'next/navigation';
import StoreNotFoundView from '@/app/components/ui/store.notfound';
import { useStoreLayout } from '@/app/components/layout/store.layout';

export default function StoreNotFound() {
  const pathname = usePathname();
  const { store, visibility } = useStoreLayout();

  const slug = store?.slug || pathname.split('/').filter(Boolean)[0] || '';

  return <StoreNotFoundView store={store} visibility={visibility} slug={slug} />;
}

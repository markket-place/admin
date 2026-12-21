import StoreNotFoundView from '@/app/components/ui/store.notfound';
import { strapiClient } from '@/markket/api.strapi';
import { markketplace } from '@/markket/config';
import type { Store } from '@/markket/store.d';
import type { StoreVisibility } from '@/markket/store.visibility.d';

export default async function NotFound() {
  let store: Store | undefined;
  let visibility: StoreVisibility | null = null;

  try {
    const response = await strapiClient.getStore();
    store = response?.data?.[0] as Store | undefined;
    if (store) {
      visibility = await strapiClient.getStoreVisibility(String(store.documentId || store.slug || markketplace.slug));
    }
  } catch {
    // fall back to a plain 404 if the default store can't be loaded
  }

  return (
    <StoreNotFoundView
      store={store}
      visibility={visibility}
      slug={store?.slug || markketplace.slug}
      standalone
    />
  );
}


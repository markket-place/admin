
const MAX_STORES: number = parseInt(process.env.NEXT_PUBLIC_MAX_STORES_PER_USER || '3', 10);
const DEFAULT_POSTHOG_HOST = 'https://us.i.posthog.com';

const readPublicEnv = (value?: string) => {
  const normalized = value?.trim();

  if (!normalized || normalized === 'undefined' || normalized === 'null') {
    return '';
  }

  return normalized;
};

const normalizePostHogHost = (value?: string) => {
  const normalized = readPublicEnv(value);

  if (!normalized) {
    return DEFAULT_POSTHOG_HOST;
  }

  try {
    const withProtocol = /^https?:\/\//i.test(normalized) ? normalized : `https://${normalized}`;
    const url = new URL(withProtocol);

    if (url.hostname === 'us.posthog.com' || url.hostname === 'app.posthog.com') {
      return DEFAULT_POSTHOG_HOST;
    }

    if (url.hostname === 'eu.posthog.com') {
      return 'https://eu.i.posthog.com';
    }

    return url.toString().replace(/\/$/, '');
  } catch {
    return DEFAULT_POSTHOG_HOST;
  }
};

/**
 * Runtime configuration for the Markket app
 * // @TODO : better defaults
 */
export const markketplace = {
  /**MAX_STORES_PER_USER | artificial limit in the instance for store owners */
  max_stores_per_user: MAX_STORES,
  max_pages_per_store: 50,
  max_articles_per_store: 100,
  max_products_per_store: 20,
  max_albums_per_store: 100,
  max_tracks_per_album: 25,
  max_events_per_store: 50,
  max_images_per_slide: 6,
  blank_image_url: "https://objects.markket.place/uploads/platanal_1797576643553_url_image_edited_8f9d318adb.webp",
  blank_favicon_url: "https://objects.markket.place/uploads/platanal_1797576559011_url_image_edited_2114e870e5.png",
  blank_logo_url: "https://objects.markket.place/uploads/platanal_1797567647020_platanal_product_ukjldfqsyty3l1w2o7aro5kf_slides_1797567645974_url_image_edited_559db7009d.png",
  blank_cover_url: "https://objects.markket.place/uploads/platanal_1797567611018_platanal_product_ukjldfqsyty3l1w2o7aro5kf_seo_socialimage_1797567608517_url_image_edited_9ecf5cdc1c.png",
  empty_gradients: [
    'linear-gradient(135deg, #2547D0 0%, #33373E 100%)',
    'linear-gradient(135deg, #5E97C4 0%, #3E9B63 100%)',
    'linear-gradient(135deg, #33373E 0%, #E08A72 100%)',
    'linear-gradient(135deg, #3E9B63 0%, #5E97C4 100%)',
    'linear-gradient(135deg, #E08A72 0%, #2547D0 100%)',
    'linear-gradient(135deg, #FFB703 0%, #2547D0 100%)',
    'linear-gradient(135deg, #5E97C4 0%, #2547D0 100%)',
    'linear-gradient(135deg, #3E9B63 0%, #FFB703 100%)',
    'linear-gradient(135deg, #33373E 0%, #5E97C4 100%)',
  ],
  /** NEXT_PUBLIC_ MARKKET_API : markket-strapi api url || api.markket.place */
  api: process.env.NEXT_PUBLIC_MARKKET_API || "https://api.markket.place",
  /** NEXT_PUBLIC_MARKKET_URL : markket-next base url || markket.place */
  markket_url: process.env.NEXT_PUBLIC_MARKKET_URL || "https://markket.place",
  /** MARKKET_APP_URL : internal app origin for server-side same-app API fetches */
  app_url: process.env.MARKKET_APP_URL || process.env.NEXT_PUBLIC_MARKKET_URL || 'http://localhost:3000',
  /** NEXT_PUBLIC_MARKKET_STORE_SLUG */
  slug: process.env.NEXT_PUBLIC_MARKKET_STORE_SLUG || 'admin',
  /** NEXT_PUBLIC_MARKKET_DESIGN_SYSTEM_STORE_SLUG */
  design_system_demo_slug: process.env.NEXT_PUBLIC_MARKKET_DESIGN_SYSTEM_STORE_SLUG || 'dev',
  extensions: {
    unsplash_access_key: process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY || '',
    pexels_access_key: process.env.PEXELS_API_KEY || process.env.NEXT_PUBLIC_PEXELS_KEY || '',
    posthog: {
      api_key: readPublicEnv(process.env.NEXT_PUBLIC_POSTHOG_KEY),
      host: normalizePostHogHost(process.env.NEXT_PUBLIC_POSTHOG_HOST)
    }
  }
};

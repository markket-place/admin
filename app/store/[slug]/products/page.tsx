import { Product } from "@/markket/product.d";
import { strapiClient } from "@/markket/api.strapi";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { generateSEOMetadata } from "@/markket/metadata";
import { markketplace } from "@/markket/config";
import ProductCard from "@/app/components/ui/product.card";
import PageContent from '@/app/components/ui/page.content';
import {
  Container,
  Text,
  Paper,
  SimpleGrid,
  Box,
  Group,
  Button,
} from "@mantine/core";
import { IconShoppingBag, IconMail, IconBuildingWarehouse } from '@tabler/icons-react';
import StorePageHeader from "@/app/components/ui/store.page.header";
import CategoryPill from "@/app/components/ui/category.pill";
import { markketColors } from '@/markket/colors.config';
import { summarizePrices } from '@/markket/helpers.prices';
import type { Category } from '@/markket/category';
import { cache } from 'react';
import './product-list.css';
import './product-page-effects.css';

const getStoreCached = cache((slug: string) => strapiClient.getStore(slug));
const getProductsPageCached = cache((slug: string) => strapiClient.getPage('products', slug));

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;

  const { data: [StoreProductPage] } = await getProductsPageCached(slug);
  const { data: products } = await strapiClient.getProducts({ page: 1, pageSize: 100 }, { filter: '', sort: '' }, slug);

  let page = StoreProductPage;
  if (!page) {
    const { data } = await strapiClient.getPage('products', markketplace.slug);
    page = data?.[0];
  }

  const productCount = products?.length || 0;
  const productNames = (products as Product[])?.slice(0, 5).map(p => p.name).filter(Boolean) || [];

  return generateSEOMetadata({
    slug,
    entity: {
      url: `/${slug}/products`,
      seo: page?.seo,
      id: page?.id?.toString(),
    },
    defaultTitle: `Shop`,
    defaultDescription: productCount > 0
      ? `Browse ${productCount} products. ${productNames.slice(0, 3).join(', ')}${productNames.length > 3 ? ' and more' : ''}.`
      : `Products from ${slug} on Markkët.`,
    keywords: ['products', 'shop', 'buy', 'ecommerce', ...productNames.slice(0, 5)],
  });
}; export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const storeResponse = await getStoreCached(slug);
  const store = storeResponse?.data?.[0];

  const { data: [StoreProductPage] } = await getProductsPageCached(slug);

  let page = StoreProductPage;
  if (!page) {
    const { data } = await strapiClient.getPage('products', markketplace.slug);
    page = data?.[0];
  }

  if (!store) {
    notFound();
  }

  const productsResponse = await strapiClient.getProducts(
    { page: 1, pageSize: 50 },
    { sort: "createdAt:desc", filter: "" },
    slug
  );
  const categoriesResponse = await strapiClient.getCategories(slug);
  const categories = (categoriesResponse?.data || []) as Category[];
  const products = [...(productsResponse?.data || [])].sort((a, b) => {
    // Available products first; sold-out stay visible (scarcity signal) but sink down
    const aOut = summarizePrices(a as Product).allSoldOut || (a as Product).is_active === false ? 1 : 0;
    const bOut = summarizePrices(b as Product).allSoldOut || (b as Product).is_active === false ? 1 : 0;
    return aOut - bOut;
  });

  const title = StoreProductPage?.title || `${store?.title} Products`;
  const description =
    page?.seo?.metaDescription ||
    store?.seo?.metaDescription ||
    `Products from ${store?.title || 'this store'} — sizes, colors and availability.`;

  return (
    <Container size="lg" py="xl">
      <StorePageHeader
        icon={<IconShoppingBag size={48} />}
        title={title}
        description={description}
        page={page}
        backgroundImage={page?.seo?.socialImage?.url || store?.seo?.socialImage?.url || store?.cover?.url}
        iconColor={markketColors.sections.shop.main}
      />

      <Container  >
        {categories.length > 0 && (
          <Group gap="xs" mb="lg" wrap="wrap">
            <CategoryPill href={`/${slug}/products`} label="All" active />
            {categories.map((category) => (
              <CategoryPill
                key={category.documentId || category.slug}
                href={`/${slug}/products/c/${category.slug}`}
                label={category.name || category.slug}
              />
            ))}
          </Group>
        )}
      </Container>

      {products.length > 0 && (
        <Group justify="flex-end" mb="sm">
          {/* <Button
            component="a"
            href={`/${slug}/bodega`}
            variant="subtle"
            radius="xl"
            size="xs"
            leftSection={<IconBuildingWarehouse size={14} />}
            style={{ color: markketColors.neutral.darkGray }}
          >
            Bodega view — scan all sizes &amp; stock
          </Button> */}
        </Group>
      )}

      <Box mb={40}>
        {products.length > 0 ? (
          <SimpleGrid
            cols={{ base: 1, sm: 2, lg: 3 }}
            spacing="lg"
            verticalSpacing="lg"
            className="product-grid"
          >
            {products.map((product) => (
              <ProductCard
                key={(product as Product).id}
                product={product as Product}
                slug={slug}
              />
            ))}
          </SimpleGrid>
        ) : (
            <Paper p="xl" withBorder radius="xl" ta="center" style={{ borderColor: `${markketColors.sections.shop.main}33` }}>
              <Text size="lg" fw={600} style={{ color: markketColors.neutral.charcoal }}>
                No products yet.
              </Text>
              <Text c="dimmed" mt={6}>
                New items will show up here.
            </Text>
          </Paper>
        )}
      </Box>

      <PageContent params={{ page }} />

      <Group justify="center" mt="xl">
        <Button
          component="a"
          href={`/${slug}/about/newsletter`}
          variant="subtle"
          radius="xl"
          size="sm"
          leftSection={<IconMail size={16} />}
          style={{ color: markketColors.sections.newsletter.main }}
        >
          Subscribe for updates
        </Button>
      </Group>
    </Container>
  );
};

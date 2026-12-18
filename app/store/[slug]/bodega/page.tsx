import { strapiClient } from "@/markket/api.strapi";
import type { Product } from "@/markket/product";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import Link from "next/link";
import { Container, Group, Text, Badge } from "@mantine/core";
import { IconBuildingWarehouse, IconLayoutGrid } from "@tabler/icons-react";
import StorePageHeader from "@/app/components/ui/store.page.header";
import { markketColors } from "@/markket/colors.config";
import { generateSEOMetadata } from "@/markket/metadata";
import { formatMoney, isPriceSoldOut, summarizePrices, variantLabel } from "@/markket/helpers.prices";
import type { Price } from "@/markket/product";
import { stripMarkdown } from "@/markket/richtext.utils";
import BodegaSearch from "@/app/components/ui/bodega.search";

const getStoreCached = cache((slug: string) => strapiClient.getStore(slug));
const getProductsCached = cache((slug: string, search: string) =>
  strapiClient.getProducts({ page: 1, pageSize: 100 }, { sort: "createdAt:desc", filter: "", search }, slug)
);

interface BodegaPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
}

export async function generateMetadata({ params }: BodegaPageProps): Promise<Metadata> {
  const { slug } = await params;
  const store = (await getStoreCached(slug))?.data?.[0];
  const response = await getProductsCached(slug, "");
  const total = response?.meta?.pagination?.total ?? response?.data?.length ?? 0;

  return generateSEOMetadata({
    slug,
    entity: { url: `/${slug}/bodega`, id: store?.documentId },
    defaultTitle: "Bodega",
    defaultDescription: `Full catalog and stock list for ${store?.title || slug}: ${total} products with sizes, colors, prices and availability at a glance.`,
    keywords: ["bodega", "catalog", "inventory", "wholesale", store?.title || slug],
  });
}

/** Fuzzy stock buckets — shoppers see scarcity, not the warehouse's exact counts. */
function stockLabel(inventory?: number): { text: string; color: string } {
  if (typeof inventory !== "number" || inventory < 0) return { text: "Available", color: markketColors.status.success };
  if (inventory === 0) return { text: "Sold out", color: markketColors.status.error };
  if (inventory <= 3) return { text: "Only a few left", color: markketColors.status.warning };
  if (inventory <= 12) return { text: "A dozen or so", color: markketColors.status.success };
  if (inventory <= 100) return { text: "Dozens in stock", color: markketColors.status.success };
  if (inventory <= 1000) return { text: "Hundreds in stock", color: markketColors.status.success };
  return { text: "Plenty in stock", color: markketColors.status.success };
}

export default async function BodegaPage({ params, searchParams }: BodegaPageProps) {
  const { slug } = await params;
  const { q } = await searchParams;
  const query = (q || "").trim();
  const store = (await getStoreCached(slug))?.data?.[0];
  if (!store) notFound();

  const response = await getProductsCached(slug, query);
  const products = (response?.data || []) as Product[];
  const totalMatching = response?.meta?.pagination?.total ?? products.length;
  const truncated = totalMatching > products.length;
  type BodegaRow = { product: Product; price: Price | null; soldOut: boolean };
  const rows: BodegaRow[] = products.flatMap((product): BodegaRow[] => {
    const summary = summarizePrices(product);
    const productOut = summary.allSoldOut || product.is_active === false;
    if (!summary.visible.length) {
      return [{ product, price: null, soldOut: productOut }];
    }
    return summary.visible.map((price) => ({ product, price, soldOut: productOut || isPriceSoldOut(price) }));
  });
  // In-stock rows first, sold-out sink but stay listed
  rows.sort((a, b) => Number(a.soldOut) - Number(b.soldOut));

  const inStock = rows.filter((r) => !r.soldOut).length;

  return (
    <Container size="xl" py="xl">
      <StorePageHeader
        icon={<IconBuildingWarehouse size={48} />}
        title={`${store.title || slug} · Bodega`}
        description={`Everything in the "warehouse", products with sizes, colors, prices and stock. ${totalMatching} product${totalMatching === 1 ? "" : "s"}${query ? ` matching “${query}”` : ""} · ${inStock} option${inStock === 1 ? "" : "s"} available.`}
        iconColor={markketColors.sections.shop.main}
      />

      <Group justify="space-between" mb="md" gap="sm" wrap="wrap">
        <Suspense fallback={null}>
          <BodegaSearch slug={slug} />
        </Suspense>
        <Link href={`/${slug}/products`} style={{ textDecoration: "none", fontSize: "0.875rem", fontWeight: 600, color: markketColors.sections.shop.main }}>
          <Group gap={6}>
            <IconLayoutGrid size={16} /> Gallery view
          </Group>
        </Link>
      </Group>

      {query && (
        <Text size="sm" c="dimmed" mb="sm">
          {rows.length > 0
            ? `${totalMatching} product${totalMatching === 1 ? "" : "s"} · ${rows.length} option${rows.length === 1 ? "" : "s"} matching “${query}”`
            : `Nothing in the bodega matches “${query}”.`}{" "}
          <Link href={`/${slug}/bodega`} style={{ fontSize: "0.875rem", color: markketColors.sections.shop.main }}>
            Clear
          </Link>
        </Text>
      )}

      {truncated && (
        <Text size="sm" c="dimmed" mb="sm">
          Showing the first {products.length} of {totalMatching} products — search to narrow it down.
        </Text>
      )}

      <div style={{ overflowX: "auto", border: `1px solid ${markketColors.neutral.lightGray}`, borderRadius: 12 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
          <thead>
            <tr style={{ background: markketColors.neutral.offWhite, textAlign: "left" }}>
              {["Product", "Option", "Price", "Stock", ""].map((h, i) => (
                <th
                  key={i}
                  style={{
                    padding: "10px 14px",
                    fontWeight: 700,
                    fontSize: "0.75rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    color: markketColors.neutral.darkGray,
                    borderBottom: `1px solid ${markketColors.neutral.lightGray}`,
                    whiteSpace: "nowrap",
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ product, price, soldOut }, i) => {
              const stock = stockLabel(price?.inventory);
              const href = `/${slug}/products/${product.slug}`;
              const desc = stripMarkdown(product.seo?.metaDescription || product.description?.split("\n")[0]);
              return (
                <tr
                  key={`${product.documentId || product.id}-${price?.id ?? "base"}`}
                  style={{
                    borderBottom: `1px solid ${markketColors.neutral.lightGray}`,
                    background: i % 2 ? markketColors.neutral.offWhite : "#fff",
                    opacity: soldOut ? 0.55 : 1,
                  }}
                >
                  <td style={{ padding: "8px 14px", minWidth: 200 }}>
                    <Link href={href} style={{ textDecoration: "none", fontWeight: 600, color: markketColors.neutral.charcoal }}>
                      {product.name}
                    </Link>
                    {desc && (
                      <Text size="xs" c="dimmed" lineClamp={1} maw={340}>
                        {desc}
                      </Text>
                    )}
                  </td>
                  <td style={{ padding: "8px 14px", whiteSpace: "nowrap" }}>
                    {price ? variantLabel(price) : <Text span size="sm" c="dimmed">Standard</Text>}
                  </td>
                  <td style={{ padding: "8px 14px", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                    {price ? formatMoney(Number(price.price), price.currency) : "—"}
                  </td>
                  <td style={{ padding: "8px 14px", whiteSpace: "nowrap" }}>
                    <Text span size="sm" fw={600} style={{ color: soldOut ? markketColors.status.error : stock.color }}>
                      {soldOut ? "Sold out" : stock.text}
                    </Text>
                  </td>
                  <td style={{ padding: "8px 14px", whiteSpace: "nowrap", textAlign: "right" }}>
                    {soldOut ? (
                      <Badge size="sm" variant="light" color="gray">Sold out</Badge>
                    ) : (
                      <Link href={href} style={{ fontSize: "0.875rem", fontWeight: 700, textDecoration: "none", color: markketColors.sections.shop.main }}>
                        View →
                      </Link>
                    )}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} style={{ padding: 24, textAlign: "center", color: markketColors.neutral.mediumGray }}>
                  {query ? "No matches — try a different word, size or color." : "No products yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Container>
  );
}
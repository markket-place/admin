import type { Price, Product } from './product';

export type PriceSummary = {
  /** Purchasable variants: not hidden and with a stripe id */
  visible: Price[];
  min: number | null;
  max: number | null;
  currency: string;
  /** Sum of tracked inventory across visible variants; null when nothing is tracked */
  totalInventory: number | null;
  /** Every visible variant is explicitly sold out (flag or zero inventory) */
  allSoldOut: boolean;
  anySoldOut: boolean;
};

export function isPriceSoldOut(price: Price): boolean {
  return price.inventory === 0;
}

export function summarizePrices(product: Product): PriceSummary {
  const visible = (product.prices || []).filter((p) => !p.hidden && !!p.stripe_id);
  const amounts = visible.map((p) => Number(p.price)).filter((n) => Number.isFinite(n));
  const tracked = visible
    .map((p) => (typeof p.inventory === 'number' && p.inventory >= 0 ? p.inventory : null))
    .filter((n): n is number => n !== null);
  const productSoldOut = Boolean(product.is_sold_out);

  return {
    visible,
    min: amounts.length ? Math.min(...amounts) : null,
    max: amounts.length ? Math.max(...amounts) : null,
    currency: visible[0]?.currency || 'USD',
    totalInventory: tracked.length ? tracked.reduce((s, n) => s + n, 0) : null,
    allSoldOut: productSoldOut || (visible.length > 0 && visible.every(isPriceSoldOut)),
    anySoldOut: productSoldOut || visible.some(isPriceSoldOut),
  };
}

export function formatMoney(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

/** "$15" or "From $15" when variants have different prices */
export function formatPriceRange(summary: PriceSummary): string | null {
  if (summary.min === null || summary.max === null) return null;
  const min = formatMoney(summary.min, summary.currency);
  if (summary.min === summary.max) return min;
  return `From ${min}`;
}

/** Clean variant label: " Black Grey Small " -> "Black Grey Small" */
export function variantLabel(price: Price): string {
  return (price.name || '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim() || 'Standard';
}

const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '4XL', 'XXXL'];
const SIZE_WORDS: Record<string, string> = {
  'EXTRA SMALL': 'XS', 'SMALL': 'S', 'MEDIUM': 'M', 'LARGE': 'L',
  'EXTRA LARGE': 'XL', 'X LARGE': 'XL', 'XX LARGE': 'XXL', '2X LARGE': '2XL',
};

/** Split a variant name into color/style words and a size token: "Black Grey Medium" -> { style: "Black Grey", size: "M" } */
export function splitVariant(label: string): { style: string; size: string | null } {
  const tokens = label.split(' ').filter(Boolean);
  const upper = tokens.map((t) => t.toUpperCase());

  // Two-word size names first ("Extra Large")
  for (let i = 0; i < upper.length - 1; i++) {
    const pair = `${upper[i]} ${upper[i + 1]}`;
    if (SIZE_WORDS[pair]) {
      return { style: tokens.filter((_, j) => j !== i && j !== i + 1).join(' '), size: SIZE_WORDS[pair] };
    }
  }
  for (let i = upper.length - 1; i >= 0; i--) {
    const size = SIZE_ORDER.includes(upper[i]) ? upper[i] : SIZE_WORDS[upper[i]];
    if (size) {
      return { style: tokens.filter((_, j) => j !== i).join(' '), size };
    }
  }
  return { style: label, size: null };
}

/**
 * Compact options preview for cards: "Black / Grey · XS–XL" or "Black · S, M, L".
 * Lets shoppers see sizes/colors before clicking. Null when there's nothing meaningful to show.
 */
export function variantPreview(summary: PriceSummary, maxStyles = 3): string | null {
  const labels = summary.visible.map(variantLabel).filter((l) => l && l !== 'Standard');
  if (!labels.length) return null;

  const styles: string[] = [];
  const sizes: string[] = [];
  for (const label of labels) {
    const { style, size } = splitVariant(label);
    if (style && !styles.includes(style)) styles.push(style);
    if (size && !sizes.includes(size)) sizes.push(size);
  }

  const parts: string[] = [];
  if (styles.length) {
    const shown = styles.slice(0, maxStyles).join(' / ');
    parts.push(styles.length > maxStyles ? `${shown} +${styles.length - maxStyles}` : shown);
  }
  if (sizes.length) {
    const sorted = [...sizes].sort((a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b));
    const contiguous =
      sorted.length > 2 &&
      sorted.every((s, i) => i === 0 || SIZE_ORDER.indexOf(s) === SIZE_ORDER.indexOf(sorted[i - 1]) + 1);
    parts.push(contiguous ? `${sorted[0]}–${sorted[sorted.length - 1]}` : sorted.join(', '));
  }
  return parts.length ? parts.join(' · ') : null;
}
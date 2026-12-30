import { Box, SimpleGrid, Text } from '@mantine/core';
import { IconArrowUpRight } from '@tabler/icons-react';
import type { URL as StoreURL } from '@/markket';

interface StoreTabProps {
  urls?: StoreURL[];
  basePath?: string;
  storeTitle?: string;
}

function resolveStoreHref(url: string, basePath = ''): string {
  if (!url) return basePath || '/';

  if (/^(https?:|mailto:|tel:)/i.test(url)) {
    return url;
  }

  const normalizedBase = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
  return url.startsWith('/')
    ? `${normalizedBase}${url}`
    : `${normalizedBase}/${url.replace(/^\.?\//, '')}`;
}

function getLinkDetail(href: string) {
  if (/^https?:/i.test(href)) {
    try {
      return new URL(href).hostname.replace(/^www\./, '');
    } catch {
      return href;
    }
  }

  return href.replace(/^mailto:/i, '').replace(/^tel:/i, '');
}

export function StoreTabs({ urls = [], basePath = '', storeTitle }: StoreTabProps) {
  const links = urls
    .filter((link) => link.url?.trim())
    .map((link) => {
      const href = resolveStoreHref(link.url, basePath);
      return {
        ...link,
        href,
        label: link.label?.trim() || getLinkDetail(href) || 'Open link',
        detail: getLinkDetail(href),
        external: /^https?:/i.test(href),
      };
    });

  if (!links.length) return null;

  return (
    <Box component="section" className="store-external-links" aria-label="External links">
      <Text className="store-footer-eyebrow">Elsewhere</Text>
      {storeTitle && (
        <Text size="sm" c="dimmed" mt={4} mb="md">
          Find {storeTitle} beyond this storefront.
        </Text>
      )}
      <SimpleGrid cols={{ base: 1, sm: 2, lg: Math.min(links.length, 3) }} spacing="sm">
        {links.map((link) => (
          <a
            key={link.id}
            className="store-external-link"
            href={link.href}
            target={link.external ? '_blank' : undefined}
            rel={link.external ? 'noopener noreferrer' : undefined}
          >
            <span className="store-external-link__copy">
              <span className="store-external-link__label">{link.label}</span>
              <span className="store-external-link__detail">{link.detail}</span>
            </span>
            {link.external && <IconArrowUpRight size={18} aria-hidden="true" />}
          </a>
        ))}
      </SimpleGrid>
    </Box>
  );
}

'use client';

import { Anchor, Badge, Button, Card, Group, Stack, Text, Title } from '@mantine/core';
import { IconDownload, IconExternalLink, IconFileText, IconLink } from '@tabler/icons-react';
import { markketColors } from '@/markket/colors.config';
import type { OrderDownload } from '@/markket/order';

export type ResolvedDownload = {
  key: string;
  label: string;
  url?: string;
  mime?: string;
  isLink: boolean;
  media?: { url?: string; name?: string } | null;
};

type DownloadItem = OrderDownload & {
  kind?: 'file' | 'link' | string;
  widget?: string;
};

export function resolveDownload(item: OrderDownload, index: number): ResolvedDownload {
  const raw = item as DownloadItem;
  const fileUrl = item.file?.url || item.media?.url || item.url || '';
  const linkUrl = item.link || item.href || '';
  const url = fileUrl || linkUrl;
  const label = item.name || item.label || item.title || item.file?.name || item.media?.name || `Download ${index + 1}`;
  const mime = item.mime || item.file?.mime || item.media?.mime || '';
  const kind = (raw.kind || '').toLowerCase();
  const isLink = kind === 'link'
    || (kind !== 'file' && Boolean(linkUrl) && !fileUrl)
    || (kind !== 'file' && !mime && Boolean(url) && !/\.(pdf|zip|docx?|xlsx?|pptx?|csv|txt|mp3|mp4|wav|epub)(\?|$)/i.test(url));
  return {
    key: String(item.id || item.documentId || index),
    label,
    url: url || undefined,
    mime,
    isLink,
    media: item.media || item.file || null,
  };
}

interface DownloadsCardProps {
  downloads: OrderDownload[];
  storeTitle?: string;
}

/** Digital downloads / links from the order payload. */
export default function DownloadsCard({ downloads }: DownloadsCardProps) {
  const items = (downloads || [])
    .map((item, index) => resolveDownload(item, index))
    .filter((item) => Boolean(item.url) || Boolean(item.label));

  if (items.length === 0) return null;

  const hasFiles = items.some((item) => !item.isLink);
  const hasLinks = items.some((item) => item.isLink);
  const heading = hasFiles && hasLinks ? 'Downloads & links' : hasLinks ? 'Links' : 'Your downloads';

  return (
    <Card withBorder radius="xl" p="lg">
      <Stack gap="sm">
        <Group gap="sm">
          <IconDownload size={20} color={markketColors.sections.shop.main} />
          <Title order={3} size="h4">{heading}</Title>
          <Badge radius="xl" variant="light" color="blue" ml="auto">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </Badge>
        </Group>

        <Stack gap="xs">
          {items.map((item) => (
            <Group
              key={item.key}
              justify="space-between"
              align="center"
              wrap="nowrap"
              gap="sm"
              style={{
                border: `1px solid ${markketColors.neutral.lightGray}`,
                borderRadius: 14,
                padding: '10px 12px',
                background: markketColors.neutral.offWhite,
              }}
            >
              <Group gap="sm" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
                {item.isLink ? (
                  <IconLink size={18} color={markketColors.sections.shop.main} />
                ) : (
                  <IconFileText size={18} color={markketColors.sections.shop.main} />
                )}
                <Stack gap={0} style={{ minWidth: 0 }}>
                  <Text size="sm" fw={600} c={markketColors.neutral.charcoal} truncate>
                    {item.label}
                  </Text>
                  {item.mime ? (
                    <Text size="xs" c="dimmed">{item.mime}</Text>
                  ) : item.url ? (
                    <Text size="xs" c="dimmed" truncate>{item.url.replace(/^https?:\/\//, '')}</Text>
                  ) : null}
                </Stack>
              </Group>
              {item.url ? (
                <Button
                  component="a"
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={!item.isLink ? true : undefined}
                  size="xs"
                  radius="xl"
                  variant={item.isLink ? 'default' : 'light'}
                  leftSection={item.isLink ? <IconExternalLink size={14} /> : <IconDownload size={14} />}
                  style={item.isLink ? undefined : { background: markketColors.sections.shop.light, color: markketColors.sections.shop.main }}
                >
                  {item.isLink ? 'Open link' : 'Download'}
                </Button>
              ) : (
                <Anchor href="#" onClick={(e) => e.preventDefault()} size="xs" c="dimmed">
                  Unavailable
                </Anchor>
              )}
            </Group>
          ))}
        </Stack>
      </Stack>
    </Card>
  );
}

'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { TextInput, ActionIcon } from '@mantine/core';
import { IconSearch, IconX } from '@tabler/icons-react';
import { markketColors } from '@/markket/colors.config';

/** Search box backed by ?q= so results are shareable links; submits to the current path. */
export default function BodegaSearch({ slug }: { slug: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get('q') || '');
  const [isPending, startTransition] = useTransition();

  const submit = (q: string) => {
    const trimmed = q.trim();
    const href = trimmed ? `/${slug}/bodega?q=${encodeURIComponent(trimmed)}` : `/${slug}/bodega`;
    startTransition(() => router.push(href));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(value);
      }}
      style={{ flex: 1, maxWidth: 420 }}
    >
      <TextInput
        value={value}
        onChange={(e) => setValue(e.currentTarget.value)}
        placeholder="Search products, sizes, colors, SKU…"
        aria-label="Search the bodega"
        leftSection={<IconSearch size={16} />}
        rightSection={
          value ? (
            <ActionIcon
              variant="subtle"
              color="gray"
              size="sm"
              aria-label="Clear search"
              onClick={() => {
                setValue('');
                submit('');
              }}
            >
              <IconX size={14} />
            </ActionIcon>
          ) : null
        }
        radius="xl"
        size="sm"
        styles={{
          input: {
            borderColor: markketColors.neutral.lightGray,
            opacity: isPending ? 0.6 : 1,
          },
        }}
      />
    </form>
  );
}
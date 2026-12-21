'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState, useTransition } from 'react';
import { ActionIcon, TextInput } from '@mantine/core';
import { IconSearch, IconX } from '@tabler/icons-react';
import { markketColors } from '@/markket/colors.config';

interface StoreSearchInputProps {
  slug: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  placeholder?: string;
}

/** Storefront search box — submits to /{slug}/search?q= */
function StoreSearchInputInner({
  slug,
  size = 'sm',
  placeholder = 'Search products, articles, pages, events…',
}: StoreSearchInputProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get('q') || '');
  const [isPending, startTransition] = useTransition();

  const submit = (q: string) => {
    const trimmed = q.trim();
    const href = trimmed
      ? `/${slug}/search?q=${encodeURIComponent(trimmed)}`
      : `/${slug}/search`;
    startTransition(() => router.push(href));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(value);
      }}
      style={{ width: '100%', maxWidth: size === 'lg' ? 560 : 320 }}
    >
      <TextInput
        value={value}
        onChange={(e) => setValue(e.currentTarget.value)}
        placeholder={placeholder}
        aria-label={`Search ${slug}`}
        size={size}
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
        styles={{
          input: {
            borderColor: markketColors.neutral.gray,
            background: markketColors.neutral.white,
            opacity: isPending ? 0.6 : 1,
          },
        }}
      />
    </form>
  );
}

export default function StoreSearchInput(props: StoreSearchInputProps) {
  return (
    <Suspense fallback={<TextInput size={props.size || 'sm'} radius="xl" placeholder={props.placeholder || 'Search…'} leftSection={<IconSearch size={16} />} disabled />}>
      <StoreSearchInputInner {...props} />
    </Suspense>
  );
}

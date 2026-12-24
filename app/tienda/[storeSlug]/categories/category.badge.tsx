'use client';

import { Badge } from '@mantine/core';
import { IconTag } from '@tabler/icons-react';
import { markketColors } from '@/markket/colors.config';

type CategoryBadgeProps = {
  category?: { name?: string; slug?: string } | null;
};

export default function CategoryBadge({ category }: CategoryBadgeProps) {
  const label = category?.name || category?.slug;
  if (!label) return null;

  return (
    <Badge
      variant="light"
      radius="xl"
      size="sm"
      leftSection={<IconTag size={11} />}
      style={{
        background: markketColors.sections.shop.light,
        color: markketColors.sections.shop.main,
        textTransform: 'none',
      }}
    >
      {label}
    </Badge>
  );
}

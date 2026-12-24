'use client';

import Link from 'next/link';
import { Badge } from '@mantine/core';
import { IconTag } from '@tabler/icons-react';
import { markketColors } from '@/markket/colors.config';

type CategoryPillProps = {
  href: string;
  label: string;
  active?: boolean;
};

/** Category link pill; client-side so next/link can cross the RSC boundary. */
export default function CategoryPill({ href, label, active = false }: CategoryPillProps) {
  return (
    <Badge
      component={Link}
      href={href}
      variant={active ? 'filled' : 'light'}
      radius="xl"
      size="lg"
      leftSection={active ? undefined : <IconTag size={12} />}
      style={{
        background: active ? markketColors.sections.shop.main : markketColors.sections.shop.light,
        color: active ? markketColors.neutral.white : markketColors.sections.shop.main,
        textTransform: 'none',
      }}
    >
      {label}
    </Badge>
  );
}

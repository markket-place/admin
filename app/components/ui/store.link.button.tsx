'use client';

import Link from 'next/link';
import { Button, type ButtonProps } from '@mantine/core';
import type { ComponentProps, ReactNode } from 'react';

type StoreLinkButtonProps = ButtonProps &
  Pick<ComponentProps<typeof Link>, 'href'> & { children?: ReactNode };

/** Mantine Button rendered as a next/link anchor; client-side so Link can cross the RSC boundary. */
export default function StoreLinkButton({ children, ...props }: StoreLinkButtonProps) {
  return (
    <Button component={Link} {...props}>
      {children}
    </Button>
  );
}
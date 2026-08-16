'use client';

import { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/lib/hooks/useIsClient';

type Props = {
  children: ReactNode;
};

export default function Portal({ children }: Props) {
  const mounted = useIsClient();

  if (!mounted) return null;

  return createPortal(children, document.body);
}
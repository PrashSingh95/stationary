'use client';

import type { ReactNode } from 'react';

import { useCommerce } from '@/components/commerce/CommerceProvider';
import { makeWhatsAppUrl } from '@/data/shop';
import type { Product } from '@/types/product';

export function StoreWhatsAppLink({
  children,
  className,
  product,
}: {
  children: ReactNode;
  className: string;
  product?: Product;
}) {
  const { settings } = useCommerce();

  return (
    <a
      className={className}
      href={makeWhatsAppUrl(product, settings)}
      target="_blank"
      rel="noreferrer"
    >
      {children}
    </a>
  );
}

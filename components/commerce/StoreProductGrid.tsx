'use client';

import { ProductCard } from '@/components/ProductCard';
import { useCommerce } from '@/components/commerce/CommerceProvider';
import type { Product } from '@/types/product';

export function StoreProductGrid({
  fallback,
  mode,
}: {
  fallback: Product[];
  mode: 'featured' | 'popular';
}) {
  const { products: managedProducts, deletedProductIds } = useCommerce();
  const catalog = new Map(fallback.map((product) => [product.id, product]));
  managedProducts.forEach((product) => catalog.set(product.id, product));
  deletedProductIds.forEach((id) => catalog.delete(id));
  const visibleProducts = Array.from(catalog.values())
    .filter((product) => product[mode])
    .slice(0, 4);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {visibleProducts.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

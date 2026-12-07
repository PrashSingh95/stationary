'use client';

import { CategoryCard } from '@/components/CategoryCard';
import { useCommerce } from '@/components/commerce/CommerceProvider';
import type { Category } from '@/types/product';

export function StoreCategoryGrid({ fallback }: { fallback: Category[] }) {
  const { categories } = useCommerce();
  const visibleCategories = categories.length ? categories : fallback;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {visibleCategories.map((category) => (
        <CategoryCard category={category} key={category.slug} />
      ))}
    </div>
  );
}

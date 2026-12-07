'use client';

import { SectionHeader } from '@/components/SectionHeader';
import { ShopFilters } from '@/components/ShopFilters';
import { useCommerce } from '@/components/commerce/CommerceProvider';

export function CategoryPageContent({ slug }: { slug: string }) {
  const { categories, products } = useCommerce();
  const category = categories.find((item) => item.slug === slug);

  if (!category) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center">
        <h1 className="text-2xl font-bold">Category not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This category may have been removed from the store.
        </p>
      </div>
    );
  }

  return (
    <>
      <SectionHeader
        eyebrow="Category"
        title={category.name}
        text={category.description}
      />
      <ShopFilters products={products} initialCategory={category.slug} />
    </>
  );
}

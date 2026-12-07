import type { Metadata } from 'next';

import { CategoryPageContent } from '@/components/commerce/CategoryPageContent';
import { SiteShell } from '@/components/SiteShell';
import { categories } from '@/data/categories';
import { getCategory } from '@/lib/api/products';

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const category = await getCategory(params.slug);

  if (!category) return {};

  return {
    title: category.name,
    description: category.description,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: { slug: string };
}) {
  return (
    <SiteShell>
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <CategoryPageContent slug={params.slug} />
      </main>
    </SiteShell>
  );
}

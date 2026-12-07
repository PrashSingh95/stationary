import type { Metadata } from 'next';

import { ProductPageContent } from '@/components/commerce/ProductPageContent';
import { SiteShell } from '@/components/SiteShell';
import { products } from '@/data/products';
import { getProduct } from '@/lib/api/products';
import { getProductPricing } from '@/lib/commerce/pricing';

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const product = await getProduct(params.slug);

  if (!product) return {};

  const pricing = getProductPricing(product);

  return {
    title: product.name,
    description: `${product.name} from ${product.brand}. Price Rs. ${pricing.sellingPrice}. ${product.inStock ? 'In stock' : 'Ask the shop for availability'}.`,
    openGraph: {
      title: product.name,
      description: product.description,
      images: [],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const fallbackProduct = await getProduct(params.slug);

  return (
    <SiteShell>
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <ProductPageContent fallbackProduct={fallbackProduct} slug={params.slug} />
      </main>
    </SiteShell>
  );
}

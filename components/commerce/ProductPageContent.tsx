'use client';

import Link from 'next/link';
import { ArrowLeft, MessageCircle, PackageCheck, Star } from 'lucide-react';

import { AddToCartButton } from '@/components/commerce/AddToCartButton';
import { StoreWhatsAppLink } from '@/components/commerce/StoreWhatsAppLink';
import { ProductVisual } from '@/components/ProductVisual';
import { useCommerce } from '@/components/commerce/CommerceProvider';
import { getProductPricing } from '@/lib/commerce/pricing';
import type { Product } from '@/types/product';

export function ProductPageContent({
  slug,
  fallbackProduct,
}: {
  slug: string;
  fallbackProduct?: Product;
}) {
  const { products, categories, deletedProductIds } = useCommerce();
  const storedProduct = products.find((item) => item.slug === slug);
  const product = storedProduct ?? fallbackProduct;

  if (!product || deletedProductIds.includes(product.id)) {
    return (
      <div className="mx-auto max-w-2xl rounded-lg border border-dashed border-border bg-card p-10 text-center">
        <h1 className="text-2xl font-bold">Product not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This product may have been removed from the store.
        </p>
        <Link className="mt-5 inline-flex rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white" href="/products">
          Browse products
        </Link>
      </div>
    );
  }

  const pricing = getProductPricing(product);
  const categoryName = categories.find((item) => item.slug === product.category)?.name ?? product.category;

  return (
    <>
      <Link className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-teal-800" href="/products">
        <ArrowLeft className="size-4" /> All products
      </Link>
      <section className="grid gap-8 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
          <ProductVisual large label={product.name} type={product.images[0]} />
        </div>
        <div className="flex flex-col justify-center">
          <p className="text-sm font-bold uppercase text-teal-700">{categoryName} · {product.brand}</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{product.name}</h1>
          <div className="mt-4 flex items-center gap-2 text-amber-700">
            <Star className="size-4 fill-current" />
            <span className="text-sm font-semibold">Popular shop item</span>
          </div>
          <p className="mt-5 leading-7 text-muted-foreground">{product.description}</p>
          <div className="mt-6 flex items-baseline gap-3">
            <span className="text-3xl font-black text-emerald-950">₹{pricing.sellingPrice}</span>
            {pricing.hasDiscount ? <span className="text-lg text-muted-foreground line-through">₹{pricing.mrp}</span> : null}
            {pricing.hasDiscount ? <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-bold text-orange-800">{pricing.discountPercent}% off</span> : null}
          </div>
          <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold">
            <PackageCheck className="size-4" />
            {product.inStock ? `${product.stockQuantity ?? 'In'} in stock` : 'Ask shop for availability'}
          </p>
          {product.specs.length ? (
            <ul className="mt-5 grid gap-2 text-sm">
              {product.specs.map((spec) => <li key={spec}>• {spec}</li>)}
            </ul>
          ) : null}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <AddToCartButton product={product} className="h-12" />
            <StoreWhatsAppLink product={product} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 font-bold text-white shadow-sm transition hover:bg-emerald-700">
              <MessageCircle className="size-5" /> WhatsApp
            </StoreWhatsAppLink>
          </div>
        </div>
      </section>
    </>
  );
}

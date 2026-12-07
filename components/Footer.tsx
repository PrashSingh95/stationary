'use client';

import Link from 'next/link';
import { MapPin, MessageCircle, Phone, Timer } from 'lucide-react';

import { useCommerce } from '@/components/commerce/CommerceProvider';

export function Footer() {
  const { settings } = useCommerce();

  return (
    <footer className="border-t border-emerald-900/10 bg-white text-foreground">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.2fr_1fr_1fr] lg:px-8">
        <div>
          <p className="text-lg font-black text-emerald-950">
            {settings.name}
          </p>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            A friendly local shop for school, office, art, printing, and
            everyday stationery essentials.
          </p>
        </div>
        <div>
          <p className="font-bold text-emerald-950">Shop</p>
          <div className="mt-3 grid gap-2 text-sm text-muted-foreground">
            <Link className="transition hover:text-emerald-700" href="/products">
              Products
            </Link>
            <Link className="transition hover:text-emerald-700" href="/categories">
              Categories
            </Link>
            <Link className="transition hover:text-emerald-700" href="/about">
              About
            </Link>
            <Link className="transition hover:text-emerald-700" href="/contact">
              Contact
            </Link>
          </div>
        </div>
        <div className="space-y-3 text-sm text-muted-foreground">
          <p className="flex gap-2">
            <MapPin className="mt-0.5 size-4 text-emerald-700" />
            {settings.address}
          </p>
          <p className="flex gap-2">
            <Timer className="mt-0.5 size-4 text-emerald-700" />
            {settings.hours}
          </p>
          <p className="flex gap-2">
            <Phone className="mt-0.5 size-4 text-emerald-700" />
            {settings.displayPhone}
          </p>
          <a
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 font-bold text-white transition hover:bg-emerald-700"
            href={`https://wa.me/${settings.phone}`}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle className="size-4" />
            Open WhatsApp
          </a>
        </div>
      </div>
    </footer>
  );
}

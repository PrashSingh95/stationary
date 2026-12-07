'use client';

import { BadgeCheck, MessageCircle } from 'lucide-react';

import { useCommerce } from '@/components/commerce/CommerceProvider';
import { StoreWhatsAppLink } from '@/components/commerce/StoreWhatsAppLink';

export function StoreInfoPanel() {
  const { settings } = useCommerce();

  return (
    <div className="rounded-lg border border-emerald-900/10 bg-white p-6 shadow-sm shadow-emerald-950/5">
      <BadgeCheck className="size-8 text-emerald-700" />
      <h2 className="mt-4 text-2xl font-black text-emerald-950">Store information</h2>
      <dl className="mt-5 grid gap-4 text-sm">
        <div>
          <dt className="font-semibold">Address</dt>
          <dd className="mt-1 text-muted-foreground">{settings.address}</dd>
        </div>
        <div>
          <dt className="font-semibold">Timings</dt>
          <dd className="mt-1 text-muted-foreground">{settings.hours}</dd>
        </div>
        <div>
          <dt className="font-semibold">Phone</dt>
          <dd className="mt-1 text-muted-foreground">{settings.displayPhone}</dd>
        </div>
      </dl>
      <div className="mt-5 rounded-lg border border-orange-200 bg-orange-50 p-5">
        <MessageCircle className="size-7 text-emerald-700" />
        <h3 className="mt-3 text-xl font-black text-emerald-950">Need something specific?</h3>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Send a product name, school list, or print requirement on WhatsApp and
          the shop can confirm price and availability.
        </p>
        <StoreWhatsAppLink className="mt-4 inline-flex h-11 items-center justify-center rounded-lg bg-emerald-600 px-5 font-bold text-white transition hover:bg-emerald-700">
          Contact on WhatsApp
        </StoreWhatsAppLink>
      </div>
    </div>
  );
}

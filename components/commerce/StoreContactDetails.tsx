'use client';

import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';

import { useCommerce } from '@/components/commerce/CommerceProvider';
import { makeWhatsAppUrl } from '@/data/shop';

export function StoreContactDetails() {
  const { settings } = useCommerce();
  const details = [
    { Icon: MapPin, label: 'Address', value: settings.address },
    { Icon: Clock, label: 'Timings', value: settings.hours },
    { Icon: Phone, label: 'Phone', value: settings.displayPhone },
  ];

  return (
    <>
      <section className="mt-10 grid gap-5 md:grid-cols-3">
        {details.map(({ Icon, label, value }) => (
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm" key={label}>
            <Icon className="size-7 text-teal-700" />
            <h2 className="mt-4 font-semibold">{label}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{value}</p>
          </div>
        ))}
      </section>

      <section className="mt-8 rounded-lg border border-emerald-200 bg-emerald-50 p-6 text-center md:p-10">
        <MessageCircle className="mx-auto size-10 text-emerald-700" />
        <h2 className="mt-4 text-2xl font-bold">Order or enquire through WhatsApp</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          The product detail pages create a ready-to-send order message. You can
          also use the general contact button for custom requests.
        </p>
        <a
          className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 font-bold text-white transition hover:bg-emerald-700"
          href={makeWhatsAppUrl(undefined, settings)}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle className="size-5" /> Open WhatsApp
        </a>
      </section>
    </>
  );
}

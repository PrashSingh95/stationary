import type { Metadata } from 'next';

import { SiteShell } from '@/components/SiteShell';
import { StoreContactDetails } from '@/components/commerce/StoreContactDetails';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Contact BABA PUSTAK BHANDAR by phone, WhatsApp, or visiting the store.',
};

export default function ContactPage() {
  return (
    <SiteShell>
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase text-teal-700">
            Contact
          </p>
          <h1 className="mt-2 text-4xl font-black tracking-tight">
            Ask about products, prints, or school lists.
          </h1>
          <p className="mt-4 leading-7 text-muted-foreground">
            Send a WhatsApp message for availability and order requests, or
            visit the store during business hours.
          </p>
        </div>

        <StoreContactDetails />
      </main>
    </SiteShell>
  );
}

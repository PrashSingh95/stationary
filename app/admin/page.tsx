import type { Metadata } from 'next';

import { AdminDashboard } from '@/components/commerce/AdminDashboard';

export const metadata: Metadata = {
  title: 'Store administration',
  description: 'Manage orders and inventory for BABA PUSTAK BHANDAR.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-12 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase text-teal-700">Admin</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight">
            Store operations
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            View orders, update status, and scan current inventory.
          </p>
        </div>
        <AdminDashboard />
      </div>
    </main>
  );
}

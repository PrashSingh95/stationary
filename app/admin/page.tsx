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
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <AdminDashboard />
      </div>
    </main>
  );
}

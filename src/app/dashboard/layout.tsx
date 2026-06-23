import Sidebar from '@/components/Sidebar';
import Header from '../../components/Header';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-stone-50">
      <Sidebar />
      <main className="flex-1 overflow-y-auto md:ml-0">
        <Header
          title="Early Warning Dashboard"
          subtitle="Agricultural Extension Intervention Needs — Season 2026A"
        />
        {children}
      </main>
    </div>
  );
}

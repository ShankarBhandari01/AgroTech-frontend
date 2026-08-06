import type { Metadata } from 'next';
import Sidebar from '@/components/Sidebar';
import Header from '../../components/Header';

// The authenticated app is private — keep it out of search indexes (defense-in-depth over robots.txt).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {

  return (
    <div className="flex h-screen overflow-hidden bg-app">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from './providers';
import NotificationContainer from '../components/notification/NotificationContainer';
import { getSession } from '@/lib/session';

export const metadata: Metadata = {
  title: 'FarmerXential — Agricultural Early Warning System',
  description: 'Early Warning System for Agricultural Extension Intervention Needs',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="flex flex-col h-screen overflow-hidden bg-stone-50">
        <Providers accessToken={session?.accessToken as string | undefined}>
          <main className="flex-1 overflow-y-auto">
            {children}
            <NotificationContainer />
          </main>
        </Providers>
      </body>
    </html>
  );
}

import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';
import NotificationContainer from '../components/notification/NotificationContainer';


export const metadata: Metadata = {
  title: 'FarmerXential — Agricultural Early Warning System',
  description: 'Early Warning System for Agricultural Extension Intervention Needs',
  viewport: 'width=device-width, initial-scale=1',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="flex flex-col h-screen overflow-hidden bg-stone-50">
        <Providers>
          <main className="flex-1 overflow-y-auto">
            {children}
            <NotificationContainer />
          </main>
        </Providers>
      </body>
    </html>
  );
}

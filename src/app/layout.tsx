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
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Apply the persisted / system theme before first paint to avoid a flash of the wrong theme. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="flex flex-col h-screen overflow-hidden bg-app">
        <Providers
          accessToken={session?.accessToken as string | undefined}
          refreshToken={session?.refreshToken as string | undefined}
        >
          <main className="flex-1 overflow-y-auto">
            {children}
            <NotificationContainer />
          </main>
        </Providers>
      </body>
    </html>
  );
}

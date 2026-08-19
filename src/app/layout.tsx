import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from './providers';
import NotificationContainer from '../components/notification/NotificationContainer';
import { ClarityAnalytics } from '@/components/ClarityAnalytics';

const SITE_URL = 'https://farmerxential.com';
const SITE_DESCRIPTION =
  'FarmerXential is an agricultural early warning system that predicts farmer vulnerability and crop disease risk, so extension interventions reach the farmers who need them first.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'FarmerXential — Agricultural Early Warning System',
    template: '%s | FarmerXential',
  },
  description: SITE_DESCRIPTION,
  applicationName: 'FarmerXential',
  keywords: [
    'agricultural early warning system',
    'farmer vulnerability prediction',
    'agricultural extension software',
    'crop disease risk',
    'farmer risk assessment',
    'precision agriculture',
    'extension intervention',
    'agri-tech',
  ],
  authors: [{ name: 'FarmerXential' }],
  creator: 'FarmerXential',
  publisher: 'FarmerXential',
  category: 'technology',
  alternates: { canonical: '/' },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: 'FarmerXential',
    title: 'FarmerXential — Agricultural Early Warning System',
    description: SITE_DESCRIPTION,
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FarmerXential — Agricultural Early Warning System',
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#166534' },
    { media: '(prefers-color-scheme: dark)', color: '#052e16' },
  ],
};

// Deliberately NOT async and deliberately not reading the session. Touching cookies() here opted
// every route in the app — including the public landing page — into dynamic rendering, and it
// serialised the access token into the RSC payload of every HTML response, where any CDN, proxy
// cache or logger could pick it up. The session is read where it is actually used: /api/proxy and
// the middleware.
export default function RootLayout({ children }: { children: React.ReactNode }) {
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
        <ClarityAnalytics />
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

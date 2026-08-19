/** @type {import('next').NextConfig} */

// The backend/socket origins the browser is allowed to talk to. Everything else the app fetches is
// same-origin (through /api/proxy), so this list stays short.
const apiOrigins = [
  process.env.NEXT_PUBLIC_API_URL_DEMO,
  process.env.NEXT_PUBLIC_API_URL,
  process.env.NEXT_PUBLIC_SOCKET_URL_DEMO,
]
  .filter(Boolean)
  .flatMap((url) => {
    try {
      const { origin } = new URL(url);
      // A ws:// upgrade to the same host is a distinct CSP source from http://.
      return [origin, origin.replace(/^http/, 'ws')];
    } catch {
      return [];
    }
  });

// Clarity is skipped entirely when no project id is configured, so a build without one keeps the
// original, tighter policy rather than opening hosts nothing will call.
const clarityEnabled = Boolean(process.env.NEXT_PUBLIC_CLARITY_ID ?? 'y4wep6lpyp');

const connectSrc = ["'self'", ...new Set(apiOrigins), ...(clarityEnabled ? ['https://*.clarity.ms'] : [])].join(' ');

// script-src keeps 'unsafe-inline': Next injects inline bootstrap/RSC-payload scripts on every
// page, and the theme script in layout.tsx runs before first paint.
// ponytail: upgrade to a nonce (generated in src/proxy.ts, threaded through the CSP header and
// the script tag) when inline scripts need to be locked down — that's the only way to drop
// 'unsafe-inline' without breaking Next's own bootstrap.
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  // Microsoft Clarity: the tag is served from www.clarity.ms and uploads to per-region
  // subdomains (c.clarity.ms and friends), so both directives need the wildcard. Without them the
  // browser blocks the script and every upload, and Clarity records nothing at all while looking
  // installed — the same silent failure the address lookup hit against connect-src.
  `script-src 'self' 'unsafe-inline' 'unsafe-eval'${clarityEnabled ? ' https://*.clarity.ms' : ''}`,
  "style-src 'self' 'unsafe-inline'",
  // Leaflet/OSM raster tiles are fetched as images from arbitrary tile hosts.
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  // Cesium ships its geometry/decoder work as web workers loaded from /cesium (blob: for some).
  "worker-src 'self' blob:",
  `connect-src ${connectSrc}`,
  'upgrade-insecure-requests',
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(self), geolocation=(self), microphone=()' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
];

const nextConfig = {
  reactStrictMode: true,

  // The one place the app learns its own version. Read from package.json at build time, so
  // `npm version` / a release bump is the only edit a release needs — the badge in the sidebar and
  // on the sign-in pages follows automatically. It was typed by hand into three components before,
  // which is how it came to read v2.4.0 while the app was at 1.1.0.
  env: {
    NEXT_PUBLIC_APP_VERSION: require('./package.json').version,
    // Set to an empty string to switch Clarity off — for a preview deployment that should not
    // pollute production analytics, or an environment where session recording is not wanted.
    NEXT_PUBLIC_CLARITY_ID: process.env.NEXT_PUBLIC_CLARITY_ID ?? 'y4wep6lpyp',
  },

  // Don't advertise the framework/version to anyone scanning for known Next.js CVEs.
  poweredByHeader: false,

  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },

  // Dev only. Next blocks cross-origin requests for its own dev resources (HMR, RSC payloads), and
  // it treats localhost, 127.0.0.1 and a LAN IP as different origins — so opening the app on one
  // while the server assumes another leaves the page spinning and re-requesting, with the reason
  // only visible in the terminal. Listing the hosts this is actually opened on is what unblocks it.
  // Has no effect on a production build.
  allowedDevOrigins: ['127.0.0.1', 'localhost', '172.20.10.11'],
}

module.exports = nextConfig

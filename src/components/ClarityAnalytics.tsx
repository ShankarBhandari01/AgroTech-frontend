'use client';

import Script from 'next/script';

/**
 * Microsoft Clarity — session analytics and heatmaps.
 *
 * Loaded through next/script with `afterInteractive` rather than a raw <script> in <head>: Next
 * then owns the injection order, the tag never blocks first paint, and it does not participate in
 * hydration (a raw inline script in the App Router is re-run on every client navigation).
 *
 * Renders nothing when no project id is configured, so a preview or local build can opt out with
 * `NEXT_PUBLIC_CLARITY_ID=''` instead of sending its traffic to the production project.
 *
 * The id is not a secret — it ships in client JavaScript on every page by design.
 *
 * NOTE: Clarity records sessions, which on the admin screens means the fields on them. This
 * application shows NIN, phone numbers and residential addresses to reviewers. Clarity masks text
 * by default, and that default is what keeps this the right side of NDPR — if masking is ever
 * relaxed in the Clarity dashboard, session recordings become a copy of farmers' identity data
 * held by a third party.
 */
export function ClarityAnalytics() {
  const projectId = process.env.NEXT_PUBLIC_CLARITY_ID;
  if (!projectId) return null;

  return (
    <Script id="microsoft-clarity" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
      })(window, document, "clarity", "script", "${projectId}");`}
    </Script>
  );
}

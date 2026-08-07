import { ImageResponse } from 'next/og';

// Branded 1200×630 social share image, generated at request time (no static asset to maintain).
// Inherited by every route for og:image; the dashboard is noindex so it only matters for public pages.
export const alt = 'FarmerXential — Agricultural Early Warning System';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '80px',
          background: 'linear-gradient(135deg, #052e16 0%, #14532d 55%, #166534 100%)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px', fontSize: 36, fontWeight: 700 }}>
          <div
            style={{
              display: 'flex',
              width: 60,
              height: 60,
              borderRadius: 16,
              background: '#22c55e',
              color: '#052e16',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 30,
              fontWeight: 800,
            }}
          >
            FX
          </div>
          <div style={{ display: 'flex' }}>FarmerXential</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '26px' }}>
          <div style={{ fontSize: 78, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.02em' }}>
            Agricultural Early Warning System
          </div>
          <div style={{ display: 'flex', fontSize: 34, color: '#bbf7d0', fontWeight: 500, maxWidth: 940 }}>
            Predict farmer vulnerability &amp; crop disease risk — so extension reaches the right farmers first.
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 28, color: '#86efac' }}>
          <div style={{ display: 'flex' }}>farmerxential.com</div>
          <div style={{ display: 'flex' }}>Agri-Tech</div>
        </div>
      </div>
    ),
    { ...size },
  );
}

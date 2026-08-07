import { ImageResponse } from 'next/og';

// Generated favicon so the brand shows in tabs and search results (no static .ico to maintain).
export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#166534',
          color: '#bbf7d0',
          fontSize: 22,
          fontWeight: 800,
          borderRadius: 6,
        }}
      >
        F
      </div>
    ),
    { ...size },
  );
}

import { ImageResponse } from 'next/og';

export const alt = 'VRCONSTRUCTS — Beyond the blueprint.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 76px',
          background:
            'radial-gradient(circle at 80% 35%, rgba(201,174,134,0.22), transparent 48%), linear-gradient(145deg, #28211d 0%, #171412 58%, #100e0c 100%)',
          color: '#f4f1ec',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div
            style={{
              width: 58,
              height: 58,
              border: '2px solid rgba(201,174,134,0.8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 32,
              color: '#e4cfa9',
            }}
          >
            R
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div
              style={{
                fontFamily: 'sans-serif',
                fontSize: 24,
                fontWeight: 600,
                letterSpacing: '0.24em',
                color: '#f4f1ec',
              }}
            >
              VRCONSTRUCTS
            </div>
            <div
              style={{
                fontFamily: 'sans-serif',
                fontSize: 12,
                letterSpacing: '0.24em',
                color: '#b9afa2',
              }}
            >
              ARCHITECTURE · VISUALIZATION · TECHNOLOGY
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 96, lineHeight: 0.96, color: '#f4f1ec' }}>
            Beyond
          </div>
          <div style={{ fontSize: 96, lineHeight: 0.96, color: '#c9ae86' }}>
            the blueprint.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(244,241,236,0.2)',
            paddingTop: '22px',
            fontFamily: 'sans-serif',
            fontSize: 18,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: '#c9ae86',
          }}
        >
          <span>Interactive 3D Flat Explorer</span>
          <span style={{ color: '#f4f1ec' }}>Skyline Residences · Demo</span>
        </div>
      </div>
    ),
    { ...size }
  );
}

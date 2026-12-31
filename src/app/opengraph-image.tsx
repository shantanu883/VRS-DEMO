import { ImageResponse } from 'next/og';

export const alt = 'VRCONSTRUCTS — Architectural Visualisation & Services';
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
          <svg width="78" height="54" viewBox="0 0 120 82" fill="none">
            <path d="M19 63V34L36 22V64Z" fill="#dfd0b4" />
            <path d="M44 65V22L63 8V65Z" fill="#c9ae86" />
            <path d="M63 8L76 18V65H63V8Z" fill="#171412" />
            <path
              d="M44 65V22L63 8L76 18V65"
              stroke="#f4f1ec"
              strokeWidth="3"
            />
            <path
              d="M76 64V25L103 42.5V61.5"
              stroke="#f4f1ec"
              strokeWidth="2.8"
            />
            <path
              d="M4 63.5C34 74.5 86 74.5 116 63.5C86 79 34 79 4 63.5Z"
              fill="#c9ae86"
            />
          </svg>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div
              style={{
                display: 'flex',
                fontFamily: 'sans-serif',
                fontSize: 28,
                letterSpacing: '0.18em',
                color: '#f4f1ec',
              }}
            >
              <span style={{ fontWeight: 800, color: '#e4cfa9' }}>VR</span>
              <span style={{ fontWeight: 400 }}>CONSTRUCT</span>
              <span style={{ fontWeight: 800, color: '#e4cfa9' }}>S</span>
            </div>
            <div
              style={{
                fontFamily: 'sans-serif',
                fontSize: 11,
                letterSpacing: '0.2em',
                color: '#b9afa2',
              }}
            >
              — ARCHITECTURAL VISUALISATION &amp; SERVICES —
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

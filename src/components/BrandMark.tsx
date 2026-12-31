import Link from 'next/link';

interface BrandMarkProps {
  compact?: boolean;
  showSubline?: boolean;
  href?: string;
}

/**
 * Crisp transparent vector version of the official VRCONSTRUCTS tower + horizon
 * arc logo mark, styled for the dark espresso architectural theme.
 */
function TowerMark({ size = 40 }: { size?: number }) {
  const height = Math.round(size * 0.68);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 120 82"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Left mid-height building */}
      <path d="M19 63V34L36 22V64Z" fill="#dfd0b4" fillOpacity="0.9" />
      <path d="M36 22L44 27.5V64H36V22Z" fill="#c9ae86" fillOpacity="0.32" />
      <path
        d="M19 63V34L36 22L44 27.5V64"
        stroke="#f4f1ec"
        strokeWidth="2.4"
        strokeLinejoin="miter"
      />

      {/* Center hero tower (dark left face, outlined bright right face) */}
      <path d="M44 65V22L63 8V65Z" fill="#c9ae86" />
      <path d="M63 8L76 18V65H63V8Z" fill="#171412" />
      <path
        d="M44 65V22L63 8L76 18V65"
        stroke="#f4f1ec"
        strokeWidth="2.8"
        strokeLinejoin="miter"
      />

      {/* Right angled building */}
      <path d="M76 64V25L90 34V63Z" fill="#171412" />
      <path d="M90 34L103 42.5V61.5L90 63V34Z" fill="#b9afa2" fillOpacity="0.52" />
      <path
        d="M76 64V25L103 42.5V61.5"
        stroke="#f4f1ec"
        strokeWidth="2.5"
        strokeLinejoin="miter"
      />

      {/* Graceful curved horizon swoosh */}
      <path
        d="M4 63.5C34 74.5 86 74.5 116 63.5C86 79 34 79 4 63.5Z"
        fill="#c9ae86"
      />
    </svg>
  );
}

export function BrandMark({
  compact = false,
  showSubline = true,
  href,
}: BrandMarkProps) {
  const titleSize = compact
    ? 'text-[12.5px] tracking-[0.14em]'
    : 'text-[16px] tracking-[0.16em]';
  const subSize = compact
    ? 'text-[6.2px] tracking-[0.16em]'
    : 'text-[7.2px] tracking-[0.18em]';

  const content = (
    <div className="inline-flex items-center gap-2.5 select-none">
      <TowerMark size={compact ? 38 : 48} />
      <div className="inline-flex flex-col leading-none">
        <span
          aria-label="VRCONSTRUCTS"
          className={`font-sans uppercase text-[#f4f1ec] ${titleSize}`}
        >
          <strong className="font-extrabold text-[#e4cfa9]">VR</strong>
          <span className="font-normal">CONSTRUCT</span>
          <strong className="font-extrabold text-[#e4cfa9]">S</strong>
        </span>
        {showSubline && (
          <span
            className={`mt-1.5 inline-flex items-center gap-1.5 font-sans font-medium uppercase text-[#b9afa2] ${subSize}`}
          >
            <span className="h-px w-2.5 bg-[#c9ae86]/65" />
            <span>Architectural Visualisation &amp; Services</span>
            <span className="h-px w-2.5 bg-[#c9ae86]/65" />
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex transition-opacity hover:opacity-90"
      >
        {content}
      </Link>
    );
  }
  return content;
}

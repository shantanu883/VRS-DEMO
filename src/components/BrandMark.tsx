import Link from 'next/link';

interface BrandMarkProps {
  compact?: boolean;
  showSubline?: boolean;
  href?: string;
}

/**
 * Matches the VRCONSTRUCTS main website brand lockup:
 * Square champagne-gold framed serif "R" + uppercase VRCONSTRUCTS + micro subline.
 */
export function BrandMark({
  compact = false,
  showSubline = true,
  href,
}: BrandMarkProps) {
  const boxSize = compact ? 'h-7 w-7 text-[15px]' : 'h-9 w-9 text-[19px]';
  const titleSize = compact
    ? 'text-[12.5px] tracking-[0.2em]'
    : 'text-[15px] tracking-[0.22em]';
  const subSize = compact
    ? 'text-[7px] tracking-[0.2em]'
    : 'text-[8.5px] tracking-[0.22em]';

  const content = (
    <div className="inline-flex items-center gap-3 select-none">
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center border border-[#c9ae86]/70 bg-[#171412]/70 font-serif font-medium text-[#e4cfa9] leading-none ${boxSize}`}
      >
        R
      </span>
      <div className="inline-flex flex-col leading-none">
        <span
          aria-label="VRCONSTRUCTS"
          className={`font-sans font-semibold uppercase text-[#f4f1ec] ${titleSize}`}
        >
          VRCONSTRUCTS
        </span>
        {showSubline && (
          <span
            className={`mt-1.5 font-sans font-medium uppercase text-[#b9afa2] ${subSize}`}
          >
            Architecture · Visualization · Technology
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

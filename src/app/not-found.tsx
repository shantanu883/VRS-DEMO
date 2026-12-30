import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#171412] px-6 text-center text-[#f4f1ec]">
      <BrandMark href="/" />
      <div className="mt-10 w-full max-w-md border border-[#f4f1ec]/15 bg-[#1d1916] p-8 sm:p-10">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#c9ae86]">
          404 · Page Not Found
        </p>
        <h1 className="mt-3 font-serif text-[38px] font-normal leading-tight text-[#f4f1ec]">
          Beyond <span className="text-[#c9ae86]">this page.</span>
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-[#b9afa2]">
          The route you requested could not be found. Return to the interactive
          Skyline Residences 3D demo.
        </p>
        <Link
          href="/"
          className="btn-gold mt-7 inline-flex items-center gap-2 px-6 py-3 text-xs"
        >
          Explore demo project
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

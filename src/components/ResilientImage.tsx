import { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { useResolvedImage } from '../utils/assetResolver';

interface ResilientImageProps {
  /** Preferred image filename under /public/images/ (auto-tries .png and .jpg) or full URL */
  src: string;
  /** Optional bundled fallback image if neither .png nor .jpg exists in /public/images/ yet */
  fallbackSrc?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
}

export function ResilientImage({
  src,
  fallbackSrc,
  alt,
  className = '',
  fallbackTitle = '山線未眠 167',
  fallbackSubtitle = '舊山線影像檔案',
}: ResilientImageProps) {
  const { resolvedUrl, isChecking } = useResolvedImage(src, fallbackSrc);

  if (isChecking) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex flex-col items-center justify-center gap-2.5 bg-[#141210] text-[#FFBA84] ${className}`}
      >
        <Loader2 className="w-6 h-6 animate-spin text-[#F05E1C]" aria-hidden="true" />
        <span className="text-xs tracking-[0.18em] text-[#FCFAF2]/80">加載中</span>
      </div>
    );
  }

  if (!resolvedUrl) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1C1A18] via-[#0C0C0C] to-[#0B346E]/60 text-[#FCFAF2] p-6 text-center ${className}`}
      >
        <div className="w-8 h-px bg-[#F05E1C] mb-3" />
        <p className="text-base tracking-[0.18em] text-[#FCFAF2]">{fallbackTitle}</p>
        <p className="text-xs tracking-[0.14em] text-[#FFBA84]/80 mt-1">{fallbackSubtitle}</p>
      </div>
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
    />
  );
}

interface MapIconImageProps {
  /** Expected filename under /public/images/ (auto-tries .png, .jpg, .jpeg) */
  iconFile?: string;
  alt: string;
  className?: string;
  /** Fallback visual element rendered cleanly until the user uploads the icon image */
  fallback: ReactNode;
}

export function MapIconImage({
  iconFile,
  alt,
  className = 'w-12 h-12 object-contain',
  fallback,
}: MapIconImageProps) {
  const { resolvedUrl, isChecking } = useResolvedImage(iconFile);

  if (isChecking) {
    return (
      <div
        role="status"
        aria-label={`${alt}加載中`}
        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#040617]/85 border border-[#FFBA84]/45 flex items-center justify-center shadow-md"
      >
        <Loader2
          className="w-4 h-4 sm:w-5 sm:h-5 animate-spin text-[#FFBA84]"
          aria-hidden="true"
        />
      </div>
    );
  }

  if (!resolvedUrl) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      draggable={false}
      className={className}
    />
  );
}
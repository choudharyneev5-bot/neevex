import { useState } from 'react';
import { Layers } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  fallbackCategory?: string;
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
  fallbackCategory,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full min-h-[180px] bg-gradient-to-br from-[#10172A] via-[#172342] to-[#1E3163] flex flex-col justify-between p-6 text-white select-none"
        role="img"
        aria-label={alt}
      >
        <div className="flex items-center justify-between text-xs text-slate-300 tracking-wide">
          <span>{fallbackCategory || 'NEEVEX'}</span>
          <Layers className="w-4 h-4 text-[#4263EB]" aria-hidden="true" />
        </div>
        <div className="pt-8">
          <div className="w-10 h-0.5 bg-[#4263EB] mb-3" />
          <p className="font-display text-base font-semibold text-white leading-snug line-clamp-2">
            {fallbackLabel || alt}
          </p>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

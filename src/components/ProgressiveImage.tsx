import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ImageOff, RotateCcw } from 'lucide-react';

interface ProgressiveImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  /** Set true for above-the-fold LCP hero images to load eagerly with high fetchPriority */
  priority?: boolean;
  /** Optional custom fallback when image fails to load */
  fallback?: ReactNode;
  /** Allow an inline Retry button in the default fallback */
  allowRetry?: boolean;
  onLoadComplete?: () => void;
  onErrorCallback?: () => void;
}

/**
 * Progressive image loader with shimmer placeholder, smooth compositor blur-up reveal,
 * native lazy loading + async decoding, and resilient fallback state.
 */
export function ProgressiveImage({
  src,
  alt,
  className = 'w-full h-full object-cover block',
  containerClassName = 'relative w-full h-full overflow-hidden bg-slate-100 dark:bg-slate-800/80',
  priority = false,
  fallback,
  allowRetry = false,
  onLoadComplete,
  onErrorCallback,
}: ProgressiveImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    setFailed(false);
    // If image is already cached in memory, mark loaded immediately with zero flash
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src, retryNonce]);

  if (!src || failed) {
    if (fallback) {
      return <>{fallback}</>;
    }
    return (
      <div
        data-testid="progressive-image-fallback"
        className={`flex flex-col items-center justify-center gap-2.5 text-slate-500 dark:text-slate-400 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 ${containerClassName}`}
      >
        <ImageOff className="w-6 h-6" aria-hidden="true" />
        <span className="text-xs px-3 text-center">Image unavailable right now</span>
        {allowRetry && src && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFailed(false);
              setLoaded(false);
              setRetryNonce((n) => n + 1);
            }}
            className="min-h-[34px] px-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      data-progressive-image={loaded ? 'loaded' : 'loading'}
      className={containerClassName}
    >
      {/* Subtle shimmer placeholder while image decodes */}
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-slate-100 via-slate-200/80 to-slate-100 dark:from-slate-800 dark:via-slate-700/70 dark:to-slate-800 animate-pulse motion-reduce:animate-none"
        />
      )}
      <img
        ref={imgRef}
        key={`${src}-${retryNonce}`}
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        referrerPolicy="no-referrer"
        onLoad={() => {
          setLoaded(true);
          onLoadComplete?.();
        }}
        onError={() => {
          setFailed(true);
          onErrorCallback?.();
        }}
        className={`${className} transition-[opacity,filter,transform] duration-300 ease-out motion-reduce:transition-none ${
          loaded ? 'opacity-100 blur-0 scale-100' : 'opacity-0 blur-sm scale-[1.015]'
        }`}
      />
    </div>
  );
}

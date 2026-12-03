import { useEffect, useRef, useState, type ReactNode } from 'react';

interface DeferredMountProps {
  /** 'idle' mounts after browser idle / delay; 'viewport' mounts when element approaches viewport */
  mode?: 'idle' | 'viewport';
  /** Delay in ms when mode === 'idle' (used as timeout fallback for requestIdleCallback) */
  delayMs?: number;
  /** IntersectionObserver rootMargin when mode === 'viewport' */
  rootMargin?: string;
  /** Optional placeholder rendered until deferred mount activates */
  fallback?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * Defers rendering of non-critical or heavy subtrees until idle time or viewport proximity,
 * keeping initial paint and scroll interactions responsive.
 */
export function DeferredMount({
  mode = 'idle',
  delayMs = 180,
  rootMargin = '280px',
  fallback = null,
  className,
  children,
}: DeferredMountProps) {
  const [ready, setReady] = useState(false);
  const anchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ready) return;

    if (mode === 'viewport') {
      const node = anchorRef.current;
      if (!node || typeof IntersectionObserver === 'undefined') {
        setReady(true);
        return;
      }
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setReady(true);
            observer.disconnect();
          }
        },
        { root: null, rootMargin }
      );
      observer.observe(node);
      return () => observer.disconnect();
    }

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => setReady(true), {
        timeout: Math.max(50, delayMs),
      });
      return () => win.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(() => setReady(true), Math.max(0, delayMs));
    return () => window.clearTimeout(timer);
  }, [delayMs, mode, ready, rootMargin]);

  if (ready) {
    return <>{children}</>;
  }

  return (
    <div ref={anchorRef} className={className} data-deferred-mount={mode}>
      {fallback}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ExternalLink,
  EyeOff,
  Flag,
  Globe,
  ImageOff,
  MoreHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { reportAdEvent } from '../services/ads';
import {
  AD_VIEWABILITY_DWELL_MS,
  AD_VIEWABILITY_THRESHOLD,
  isStrictHttpsUrl,
  sanitizeServedAd,
  type ServedAd,
} from '../utils/adFeedLogic';
import { Avatar } from './Avatar';

export type AdReportReason =
  | 'misleading'
  | 'inappropriate'
  | 'repetitive'
  | 'spam'
  | 'other';

interface SponsoredFeedCardProps {
  ad: ServedAd;
  onHideAd: (ad: ServedAd) => void;
  onReportAd?: (ad: ServedAd, reason: AdReportReason, details: string) => Promise<void> | void;
}

export function SponsoredFeedCard({ ad, onHideAd, onReportAd }: SponsoredFeedCardProps) {
  const safeAd = useMemo(() => sanitizeServedAd(ad), [ad]);
  const cardRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const viewSentRef = useRef(false);
  const dwellTimerRef = useRef<number | null>(null);
  const isViewableRef = useRef(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState<AdReportReason>('misleading');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    setImgFailed(false);
    setVideoFailed(false);
    viewSentRef.current = false;
    if (dwellTimerRef.current !== null) {
      window.clearTimeout(dwellTimerRef.current);
      dwellTimerRef.current = null;
    }
  }, [safeAd?.requestId, safeAd?.campaignId]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  // Facebook-style viewability: count a view ONLY when >=50% visible continuously for 1.5s,
  // and autoplay muted video when visible / pause immediately when scrolled away.
  useEffect(() => {
    if (!safeAd) return;
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const clearDwell = () => {
      if (dwellTimerRef.current !== null) {
        window.clearTimeout(dwellTimerRef.current);
        dwellTimerRef.current = null;
      }
    };

    const syncVisibilityState = (viewable: boolean) => {
      isViewableRef.current = viewable;
      const vid = videoRef.current;
      if (vid) {
        if (viewable && document.visibilityState === 'visible') {
          vid.muted = true;
          void vid.play().catch(() => {});
        } else if (!vid.paused) {
          vid.pause();
        }
      }

      if (viewable && !viewSentRef.current && document.visibilityState === 'visible') {
        if (dwellTimerRef.current === null) {
          dwellTimerRef.current = window.setTimeout(() => {
            dwellTimerRef.current = null;
            if (isViewableRef.current && !viewSentRef.current && document.visibilityState === 'visible') {
              viewSentRef.current = true;
              void reportAdEvent({
                type: 'view',
                token: safeAd.tracking?.impressionToken,
                requestId: safeAd.requestId,
              });
            }
          }, AD_VIEWABILITY_DWELL_MS);
        }
      } else {
        clearDwell();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const viewable =
          entry.isIntersecting && entry.intersectionRatio >= AD_VIEWABILITY_THRESHOLD;
        syncVisibilityState(viewable);
      },
      { root: null, threshold: [0, AD_VIEWABILITY_THRESHOLD, 0.75] }
    );

    const onVisibilityChange = () => {
      syncVisibilityState(isViewableRef.current && document.visibilityState === 'visible');
    };

    observer.observe(el);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearDwell();
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
    };
  }, [safeAd]);

  if (!safeAd || !isStrictHttpsUrl(safeAd.destinationUrl)) {
    return null;
  }

  const destinationHost = (() => {
    try {
      return new URL(safeAd.destinationUrl).hostname.replace(/^www\./i, '');
    } catch {
      return '';
    }
  })();

  const handleAdClick = () => {
    void reportAdEvent({
      type: 'click',
      token: safeAd.tracking?.clickToken,
      requestId: safeAd.requestId,
    });
  };

  const handleVideoEnded = () => {
    const vid = videoRef.current;
    const watchedMs = vid && Number.isFinite(vid.duration) ? Math.round(vid.duration * 1000) : undefined;
    void reportAdEvent({
      type: 'video_complete',
      token: safeAd.tracking?.videoToken,
      requestId: safeAd.requestId,
      watchedMs,
    });
  };

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingReport) return;
    setSubmittingReport(true);
    try {
      await onReportAd?.(safeAd, reportReason, reportDetails.trim());
    } finally {
      setSubmittingReport(false);
      setReportModalOpen(false);
      setReportDetails('');
      onHideAd(safeAd);
    }
  };

  return (
    <article
      ref={cardRef}
      data-testid="sponsored-feed-card"
      data-ad-campaign-id={safeAd.campaignId}
      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 transition-colors"
    >
      {/* Header matching native PostCard layout */}
      <div className="flex items-start justify-between gap-3">
        <a
          href={safeAd.destinationUrl}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={handleAdClick}
          className="flex items-center gap-3 text-left min-w-0 group"
        >
          <Avatar
            src={undefined}
            name={safeAd.advertiserName}
            size="md"
            shape="business"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              {safeAd.advertiserName}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
              <span>{safeAd.sponsoredLabel || 'Sponsored'}</span>
              <span aria-hidden="true">·</span>
              <Globe className="w-3 h-3 text-slate-400" aria-hidden="true" />
            </p>
          </div>
        </a>

        {/* "..." Overflow Menu with Hide ad & Report ad */}
        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={`Ad options for ${safeAd.advertiserName}`}
            data-testid="sponsored-ad-menu-button"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Sponsored ad options"
              className="absolute right-0 top-full mt-1.5 w-48 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-1.5 z-30 space-y-0.5"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onHideAd(safeAd);
                }}
                className="w-full min-h-[40px] px-3 rounded-xl text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <EyeOff className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span>Hide ad</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setReportModalOpen(true);
                }}
                className="w-full min-h-[40px] px-3 rounded-xl text-left text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Report ad</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Body text */}
      {safeAd.description && (
        <p className="mt-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-line">
          {safeAd.description}
        </p>
      )}

      {/* Creative Media (Image or Autoplay Muted Video) */}
      {safeAd.mediaUrl && isStrictHttpsUrl(safeAd.mediaUrl) && (
        <div className="relative mt-3.5 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-800">
          {safeAd.mediaType === 'video' ? (
            videoFailed ? (
              <div className="h-52 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
                <ImageOff className="w-6 h-6" aria-hidden="true" />
                <span className="text-xs">Video preview unavailable</span>
              </div>
            ) : (
              <div className="relative bg-black">
                <video
                  ref={videoRef}
                  src={safeAd.mediaUrl}
                  data-sponsored-video="true"
                  muted={muted}
                  playsInline
                  loop
                  preload="metadata"
                  onEnded={handleVideoEnded}
                  onError={() => setVideoFailed(true)}
                  className="w-full max-h-[440px] object-cover block"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nextMuted = !muted;
                    setMuted(nextMuted);
                    if (videoRef.current) {
                      videoRef.current.muted = nextMuted;
                    }
                  }}
                  aria-label={muted ? 'Unmute video ad' : 'Mute video ad'}
                  className="absolute bottom-3 right-3 min-h-[36px] min-w-[36px] rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            )
          ) : imgFailed ? (
            <div className="h-48 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
              <ImageOff className="w-6 h-6" aria-hidden="true" />
              <span className="text-xs">Ad preview image unavailable</span>
            </div>
          ) : (
            <a
              href={safeAd.destinationUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={handleAdClick}
              className="block"
            >
              <img
                src={safeAd.mediaUrl}
                alt={safeAd.title}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setImgFailed(true)}
                className="w-full max-h-[440px] object-cover block"
              />
            </a>
          )}
        </div>
      )}

      {/* Facebook-style Bottom CTA Strip */}
      <div className="mt-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 px-3.5 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          {destinationHost && (
            <p className="text-[11px] uppercase tracking-wider font-medium text-slate-500 dark:text-slate-400 truncate">
              {destinationHost}
            </p>
          )}
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {safeAd.title}
          </h3>
        </div>
        <a
          href={safeAd.destinationUrl}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={handleAdClick}
          className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <span>{safeAd.ctaText || 'Learn more'}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Inline Report Ad Modal */}
      {reportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report ad"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Report ad
              </h4>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                aria-label="Close report ad dialog"
                className="min-h-[36px] min-w-[36px] rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor={`ad-report-reason-${safeAd.requestId}`}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Why are you reporting this ad?
              </label>
              <select
                id={`ad-report-reason-${safeAd.requestId}`}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value as AdReportReason)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              >
                <option value="misleading">Misleading or scam</option>
                <option value="inappropriate">Inappropriate or offensive</option>
                <option value="repetitive">Repetitive or irrelevant</option>
                <option value="spam">Spam</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor={`ad-report-details-${safeAd.requestId}`}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Additional details (optional)
              </label>
              <textarea
                id={`ad-report-details-${safeAd.requestId}`}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                rows={3}
                maxLength={400}
                placeholder="Tell us what is wrong with this ad..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white resize-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReport}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {submittingReport ? 'Submitting...' : 'Submit & Hide Ad'}
              </button>
            </div>
          </form>
        </div>
      )}
    </article>
  );
}

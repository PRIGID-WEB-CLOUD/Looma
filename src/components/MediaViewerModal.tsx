import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  Flag,
  Globe,
  Heart,
  ImageOff,
  MoreHorizontal,
  Music,
  PictureInPicture2,
  PlusCircle,
  Repeat,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Post } from '../types/social';
import { reportAdEvent } from '../services/ads';
import {
  AD_VIEWABILITY_DWELL_MS,
  isStrictHttpsUrl,
  pickReelAdAfterIndex,
  sanitizeServedAd,
  type ServedAd,
} from '../utils/adFeedLogic';
import type { AdReportReason } from './SponsoredFeedCard';
import {
  canSharePostToStory,
  cyclePlaybackSpeed,
  cycleZoomLevel,
  deriveMediaDownloadName,
  formatRelativeTime,
  resolvePostMediaDescriptor,
  stepMediaIndex,
  type PostMediaDescriptor,
} from '../utils/socialLogic';
import { Avatar } from './Avatar';
import { RichText } from './RichText';
import { VerifiedBadge } from './VerifiedBadge';

export interface MediaGalleryEntry {
  post: Post;
  media: PostMediaDescriptor;
}

interface MediaViewerModalProps {
  open: boolean;
  entries: MediaGalleryEntry[];
  activePostId: string | null;
  currentUserId?: string;
  canManageBusinessIds?: string[];
  likedPostIds?: string[];
  bookmarkedPostIds?: string[];
  reelAds?: ServedAd[];
  hiddenAdIds?: Set<string>;
  onHideAd?: (ad: ServedAd) => void;
  onClose: () => void;
  onSelectPostId: (postId: string) => void;
  onToggleLike?: (post: Post) => void;
  onToggleBookmark?: (postId: string) => void;
  onShareToStory?: (post: Post) => Promise<unknown> | void;
  onAuthorClick?: (post: Post) => void;
  onSelectHashtag?: (tag: string) => void;
  onMentionClick?: (handle: string) => void;
}

export function MediaViewerModal({
  open,
  entries,
  activePostId,
  currentUserId = '',
  canManageBusinessIds = [],
  likedPostIds = [],
  bookmarkedPostIds = [],
  reelAds = [],
  hiddenAdIds,
  onHideAd,
  onClose,
  onSelectPostId,
  onToggleLike,
  onToggleBookmark,
  onShareToStory,
  onAuthorClick,
  onSelectHashtag,
  onMentionClick,
}: MediaViewerModalProps) {
  const [zoom, setZoom] = useState(1);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [loopMedia, setLoopMedia] = useState(false);
  const [mediaError, setMediaError] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [sharingToStory, setSharingToStory] = useState(false);
  const [sharedToStory, setSharedToStory] = useState(false);

  const [activeReelAd, setActiveReelAd] = useState<{
    ad: ServedAd;
    afterIndex: number;
  } | null>(null);
  const [adMenuOpen, setAdMenuOpen] = useState(false);
  const [adReportOpen, setAdReportOpen] = useState(false);
  const [adReportReason, setAdReportReason] = useState<AdReportReason>('misleading');
  const [adReportDetails, setAdReportDetails] = useState('');
  const [adMuted, setAdMuted] = useState(true);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const adVideoRef = useRef<HTMLVideoElement | null>(null);
  const adMenuRef = useRef<HTMLDivElement | null>(null);
  const shownReelBoundariesRef = useRef<Set<number>>(new Set());

  const validReelAds = useMemo(
    () =>
      reelAds
        .map((ad) => sanitizeServedAd(ad))
        .filter((ad): ad is ServedAd => Boolean(ad)),
    [reelAds]
  );

  const activeIndex = useMemo(() => {
    if (!entries.length) return -1;
    const found = entries.findIndex((item) => item.post.id === activePostId);
    return found >= 0 ? found : 0;
  }, [entries, activePostId]);

  const activeEntry = activeIndex >= 0 ? entries[activeIndex] : null;
  const resolvedMedia = useMemo(() => {
    if (!activeEntry) return null;
    return activeEntry.media || resolvePostMediaDescriptor(activeEntry.post);
  }, [activeEntry]);

  useEffect(() => {
    setZoom(1);
    setPlaybackSpeed(1);
    setMediaError(false);
    setRetryNonce(0);
    setSharedToStory(false);
  }, [activePostId, open]);

  useEffect(() => {
    if (!open) {
      setActiveReelAd(null);
      setAdMenuOpen(false);
      setAdReportOpen(false);
      shownReelBoundariesRef.current.clear();
    }
  }, [open]);

  // Viewability (1.5s continuous) + muted video autoplay/pause for Sponsored Reel slides
  useEffect(() => {
    if (!open || !activeReelAd) {
      if (adVideoRef.current && !adVideoRef.current.paused) {
        adVideoRef.current.pause();
      }
      return;
    }

    const currentAd = activeReelAd.ad;
    const vid = adVideoRef.current;
    if (vid && document.visibilityState === 'visible') {
      vid.muted = adMuted;
      void vid.play().catch(() => {});
    }

    let timerId: number | null = window.setTimeout(() => {
      timerId = null;
      if (document.visibilityState === 'visible') {
        void reportAdEvent({
          type: 'view',
          token: currentAd.tracking?.impressionToken,
          requestId: currentAd.requestId,
        });
      }
    }, AD_VIEWABILITY_DWELL_MS);

    const onVisibilityChange = () => {
      const el = adVideoRef.current;
      if (document.visibilityState !== 'visible') {
        if (timerId !== null) {
          window.clearTimeout(timerId);
          timerId = null;
        }
        if (el && !el.paused) el.pause();
      } else if (el) {
        el.muted = adMuted;
        void el.play().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (timerId !== null) window.clearTimeout(timerId);
      if (adVideoRef.current && !adVideoRef.current.paused) {
        adVideoRef.current.pause();
      }
    };
  }, [open, activeReelAd, adMuted]);

  useEffect(() => {
    if (!adMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (adMenuRef.current && !adMenuRef.current.contains(e.target as Node)) {
        setAdMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [adMenuOpen]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackSpeed;
      videoRef.current.muted = muted;
      videoRef.current.loop = loopMedia;
    }
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
      audioRef.current.muted = muted;
      audioRef.current.loop = loopMedia;
    }
  }, [playbackSpeed, muted, loopMedia, activePostId]);

  const handleStep = (delta: -1 | 1) => {
    if (activeReelAd) {
      const originIdx = activeReelAd.afterIndex;
      setActiveReelAd(null);
      setAdMenuOpen(false);
      setAdReportOpen(false);
      if (delta === 1) {
        const nextIdx = stepMediaIndex(originIdx, 1, entries.length);
        if (entries[nextIdx]) {
          onSelectPostId(entries[nextIdx].post.id);
        }
      }
      return;
    }

    if (delta === 1) {
      const candidateAd = pickReelAdAfterIndex(
        activeIndex,
        entries.length,
        validReelAds,
        hiddenAdIds
      );
      if (candidateAd && !shownReelBoundariesRef.current.has(activeIndex)) {
        shownReelBoundariesRef.current.add(activeIndex);
        setActiveReelAd({ ad: candidateAd, afterIndex: activeIndex });
        return;
      }
    }

    const targetIdx = stepMediaIndex(activeIndex, delta, entries.length);
    if (targetIdx !== activeIndex && entries[targetIdx]) {
      onSelectPostId(entries[targetIdx].post.id);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (entries.length > 1 && e.key === 'ArrowLeft' && (activeReelAd || activeIndex > 0)) {
        e.preventDefault();
        handleStep(-1);
      }
      if (
        entries.length > 1 &&
        e.key === 'ArrowRight' &&
        (activeReelAd || activeIndex < entries.length - 1)
      ) {
        e.preventDefault();
        handleStep(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open) return null;

  const advancePastReelAd = (afterIdx: number) => {
    setActiveReelAd(null);
    setAdMenuOpen(false);
    setAdReportOpen(false);
    const nextIdx = stepMediaIndex(afterIdx, 1, entries.length);
    if (entries[nextIdx]) {
      onSelectPostId(entries[nextIdx].post.id);
    }
  };

  if (activeReelAd) {
    const { ad, afterIndex } = activeReelAd;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Sponsored reel by ${ad.advertiserName}`}
        data-testid="reel-sponsored-ad"
        className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md text-white flex flex-col"
      >
        <header className="px-4 sm:px-6 py-3 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <a
            href={ad.destinationUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            onClick={() =>
              void reportAdEvent({
                type: 'click',
                token: ad.tracking?.clickToken,
                requestId: ad.requestId,
              })
            }
            className="flex items-center gap-3 min-w-0 text-left"
          >
            <Avatar src={undefined} name={ad.advertiserName} size="md" shape="business" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{ad.advertiserName}</p>
              <p className="text-xs text-slate-400 inline-flex items-center gap-1.5">
                <span>Sponsored</span>
                <span aria-hidden="true">·</span>
                <Globe className="w-3 h-3" aria-hidden="true" />
              </p>
            </div>
          </a>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {ad.mediaType === 'video' && (
              <button
                type="button"
                onClick={() => setAdMuted((m) => !m)}
                aria-label={adMuted ? 'Unmute video ad' : 'Mute video ad'}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                {adMuted ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            )}

            <div ref={adMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setAdMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={adMenuOpen}
                aria-label={`Ad options for ${ad.advertiserName}`}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>
              {adMenuOpen && (
                <div
                  role="menu"
                  aria-label="Sponsored reel options"
                  className="absolute right-0 top-full mt-1.5 w-48 rounded-2xl bg-slate-900 border border-white/15 shadow-2xl p-1.5 z-50 space-y-0.5"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onHideAd?.(ad);
                      advancePastReelAd(afterIndex);
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl text-left text-xs font-medium text-white hover:bg-white/10 flex items-center gap-2.5 cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hide ad</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAdMenuOpen(false);
                      setAdReportOpen(true);
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl text-left text-xs font-medium text-rose-300 hover:bg-rose-950/60 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Report ad</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close media viewer"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="relative flex-1 min-h-0 flex items-center justify-center p-4 sm:p-8 overflow-auto">
          <button
            type="button"
            onClick={() => setActiveReelAd(null)}
            aria-label="Previous media post"
            className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-10 min-h-[44px] min-w-[44px] rounded-full bg-black/60 hover:bg-black/80 border border-white/15 flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" aria-hidden="true" />
          </button>

          {ad.mediaUrl && isStrictHttpsUrl(ad.mediaUrl) ? (
            ad.mediaType === 'video' ? (
              <video
                ref={adVideoRef}
                src={ad.mediaUrl}
                controls
                autoPlay
                playsInline
                muted={adMuted}
                loop
                onEnded={() =>
                  void reportAdEvent({
                    type: 'video_complete',
                    token: ad.tracking?.videoToken,
                    requestId: ad.requestId,
                  })
                }
                className="max-w-full max-h-full rounded-2xl bg-black shadow-2xl"
              />
            ) : (
              <img
                src={ad.mediaUrl}
                alt={ad.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-full object-contain rounded-xl"
              />
            )
          ) : (
            <div className="max-w-lg rounded-2xl bg-slate-900 border border-white/10 p-8 text-center space-y-2">
              <p className="text-lg font-bold text-white">{ad.title}</p>
              {ad.description && (
                <p className="text-sm text-slate-300">{ad.description}</p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => advancePastReelAd(afterIndex)}
            aria-label="Next media post"
            className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 min-h-[44px] min-w-[44px] rounded-full bg-black/60 hover:bg-black/80 border border-white/15 flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        <footer className="px-4 sm:px-6 py-3.5 border-t border-white/10 bg-slate-950/90 shrink-0">
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{ad.title}</p>
              {ad.description && (
                <p className="text-xs text-slate-300 truncate">{ad.description}</p>
              )}
            </div>
            <a
              href={ad.destinationUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() =>
                void reportAdEvent({
                  type: 'click',
                  token: ad.tracking?.clickToken,
                  requestId: ad.requestId,
                })
              }
              className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <span>{ad.ctaText || 'Learn more'}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </footer>

        {adReportOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Report sponsored reel"
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onHideAd?.(ad);
                advancePastReelAd(afterIndex);
              }}
              className="w-full max-w-md rounded-2xl bg-slate-900 border border-white/15 p-5 space-y-4 text-white"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-display text-base font-bold">Report ad</h4>
                <button
                  type="button"
                  onClick={() => setAdReportOpen(false)}
                  aria-label="Close report dialog"
                  className="min-h-[36px] min-w-[36px] rounded-xl hover:bg-white/10 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <select
                value={adReportReason}
                onChange={(e) => setAdReportReason(e.target.value as AdReportReason)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                <option value="misleading">Misleading or scam</option>
                <option value="inappropriate">Inappropriate or offensive</option>
                <option value="repetitive">Repetitive or irrelevant</option>
                <option value="spam">Spam</option>
                <option value="other">Other</option>
              </select>
              <textarea
                value={adReportDetails}
                onChange={(e) => setAdReportDetails(e.target.value)}
                rows={3}
                maxLength={400}
                placeholder="Additional details (optional)..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white resize-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdReportOpen(false)}
                  className="min-h-[40px] px-4 rounded-xl border border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold cursor-pointer"
                >
                  Submit & Hide Ad
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (!activeEntry || !resolvedMedia) return null;

  const { post } = activeEntry;
  const isLiked = likedPostIds.includes(post.id);
  const isBookmarked = bookmarkedPostIds.includes(post.id);
  const isOwnPost = canSharePostToStory(
    post.authorId,
    currentUserId,
    post.businessProfileId,
    canManageBusinessIds
  );
  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex < entries.length - 1;
  const isDirectDownloadable =
    resolvedMedia.kind === 'image' ||
    resolvedMedia.kind === 'video' ||
    resolvedMedia.kind === 'audio';
  const downloadFilename = deriveMediaDownloadName(resolvedMedia, post.id);

  const handleCopyMediaUrl = async () => {
    try {
      const fullUrl = resolvedMedia.url.startsWith('/')
        ? `${window.location.origin}${resolvedMedia.url}`
        : resolvedMedia.url;
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(fullUrl);
      }
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    }
  };

  const handlePictureInPicture = async () => {
    const el = videoRef.current;
    if (!el) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (typeof el.requestPictureInPicture === 'function') {
        await el.requestPictureInPicture();
      }
    } catch {
      // Ignore if PiP blocked by browser policy
    }
  };

  const handleShareToStory = async () => {
    if (!onShareToStory || sharingToStory) return;
    setSharingToStory(true);
    try {
      await onShareToStory(post);
      setSharedToStory(true);
      window.setTimeout(() => setSharedToStory(false), 2400);
    } finally {
      setSharingToStory(false);
    }
  };


  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Media viewer for ${post.authorName}'s post`}
      data-testid="media-viewer-modal"
      className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md text-white flex flex-col"
    >
      {/* Top Bar */}
      <header className="px-4 sm:px-6 py-3 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            if (onAuthorClick) {
              onClose();
              onAuthorClick(post);
            }
          }}
          className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
        >
          <Avatar
            src={post.authorAvatar}
            name={post.authorName}
            size="md"
            shape={post.authorType === 'business' ? 'business' : 'circle'}
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white inline-flex items-center gap-1 max-w-full min-w-0 group-hover:text-blue-400 transition-colors">
              <span className="truncate">{post.authorName}</span>
              {post.authorVerified && <VerifiedBadge size={14} />}
            </p>
            <p className="text-xs text-slate-400 truncate">
              @{post.authorHandle} · {formatRelativeTime(post.createdAtMs)}
              {entries.length > 1 && (
                <span className="ml-2 text-slate-300 tabular-nums">
                  ({activeIndex + 1} of {entries.length})
                </span>
              )}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {resolvedMedia.kind === 'image' && (
            <>
              <button
                type="button"
                onClick={() => setZoom((z) => cycleZoomLevel(z))}
                aria-label={`Zoom image (current ${zoom}x)`}
                className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums"
              >
                {zoom > 1 ? (
                  <ZoomOut className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ZoomIn className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{zoom}x</span>
              </button>
            </>
          )}

          {(resolvedMedia.kind === 'video' || resolvedMedia.kind === 'audio') && (
            <>
              <button
                type="button"
                onClick={() => setPlaybackSpeed((s) => cyclePlaybackSpeed(s))}
                aria-label={`Playback speed ${playbackSpeed}x`}
                className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition-colors cursor-pointer tabular-nums"
              >
                {playbackSpeed}x
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute media' : 'Mute media'}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setLoopMedia((l) => !l)}
                aria-pressed={loopMedia}
                aria-label={loopMedia ? 'Disable loop' : 'Loop playback'}
                className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  loopMedia
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <Repeat className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          )}

          {resolvedMedia.kind === 'video' &&
            typeof document !== 'undefined' &&
            document.pictureInPictureEnabled && (
              <button
                type="button"
                onClick={handlePictureInPicture}
                aria-label="Toggle picture-in-picture"
                className="hidden sm:flex min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 items-center justify-center transition-colors cursor-pointer"
              >
                <PictureInPicture2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

          {isDirectDownloadable && (
            <a
              href={resolvedMedia.url}
              download={downloadFilename}
              aria-label="Download media file"
              className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Download</span>
            </a>
          )}

          <button
            type="button"
            onClick={handleCopyMediaUrl}
            aria-label="Copy media link"
            className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copiedUrl ? (
              <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {copiedUrl ? 'Copied' : 'Copy link'}
            </span>
          </button>

          {!resolvedMedia.url.startsWith('data:') && (
            <a
              href={resolvedMedia.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open media in new tab"
              className="hidden sm:inline-flex min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 items-center justify-center transition-colors"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close media viewer"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Center Stage */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center p-4 sm:p-8 overflow-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {entries.length > 1 && (
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => handleStep(-1)}
            aria-label="Previous media post"
            className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-10 min-h-[44px] min-w-[44px] rounded-full bg-black/60 hover:bg-black/80 border border-white/15 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" aria-hidden="true" />
          </button>
        )}

        {resolvedMedia.kind === 'image' && (
          mediaError ? (
            <div className="rounded-2xl bg-slate-900 border border-white/10 p-8 text-center space-y-3 max-w-sm">
              <ImageOff className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-200">
                Unable to load full image preview
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMediaError(false);
                    setRetryNonce((n) => n + 1);
                  }}
                  className="min-h-[38px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
                <a
                  href={resolvedMedia.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open Original</span>
                </a>
              </div>
            </div>
          ) : (
            <img
              key={`${resolvedMedia.url}-${retryNonce}`}
              src={resolvedMedia.url}
              alt={resolvedMedia.title}
              referrerPolicy="no-referrer"
              onError={() => setMediaError(true)}
              onClick={() => setZoom((z) => cycleZoomLevel(z))}
              style={{ transform: `scale(${zoom})` }}
              className={`max-w-full max-h-full object-contain rounded-xl transition-transform duration-200 select-none ${
                zoom > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
            />
          )
        )}

        {(resolvedMedia.kind === 'youtube' || resolvedMedia.kind === 'vimeo') &&
          resolvedMedia.embedUrl && (
            <div className="w-full max-w-5xl aspect-video rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl">
              <iframe
                src={resolvedMedia.embedUrl}
                title={resolvedMedia.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          )}

        {resolvedMedia.kind === 'video' && (
          mediaError ? (
            <div className="rounded-2xl bg-slate-900 border border-white/10 p-8 text-center space-y-3 max-w-sm">
              <p className="text-sm font-medium text-slate-200">
                Video could not be played in this browser
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMediaError(false);
                    setRetryNonce((n) => n + 1);
                  }}
                  className="min-h-[38px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
                <a
                  href={resolvedMedia.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open Video</span>
                </a>
              </div>
            </div>
          ) : (
            <video
              key={`${resolvedMedia.url}-${retryNonce}`}
              ref={videoRef}
              src={resolvedMedia.url}
              controls
              autoPlay
              playsInline
              muted={muted}
              loop={loopMedia}
              onError={() => setMediaError(true)}
              className="max-w-full max-h-full rounded-2xl bg-black shadow-2xl"
            />
          )
        )}

        {resolvedMedia.kind === 'audio' && (
          <div className="w-full max-w-xl rounded-3xl bg-slate-900 border border-white/10 p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0">
                <Music className="w-7 h-7" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-white truncate">
                  {resolvedMedia.title}
                </h2>
                {resolvedMedia.subtitle &&
                !/cloudflare|r2\.dev|r2-storage|direct audio|image preview/i.test(
                  resolvedMedia.subtitle
                ) ? (
                  <p className="text-xs text-slate-400 truncate mt-0.5">
                    {resolvedMedia.subtitle}
                  </p>
                ) : null}
              </div>
            </div>
            {mediaError ? (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-red-950/40 border border-red-900 px-4 py-3 text-xs text-red-200">
                <span>Unable to play audio track.</span>
                <button
                  type="button"
                  onClick={() => {
                    setMediaError(false);
                    setRetryNonce((n) => n + 1);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : (
              <audio
                key={`${resolvedMedia.url}-${retryNonce}`}
                ref={audioRef}
                src={resolvedMedia.url}
                controls
                autoPlay
                muted={muted}
                loop={loopMedia}
                onError={() => setMediaError(true)}
                className="w-full"
              />
            )}
          </div>
        )}

        {entries.length > 1 && (
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => handleStep(1)}
            aria-label="Next media post"
            className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 min-h-[44px] min-w-[44px] rounded-full bg-black/60 hover:bg-black/80 border border-white/15 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Footer Metadata & Actions */}
      <footer className="px-4 sm:px-6 py-3.5 border-t border-white/10 bg-slate-950/90 shrink-0">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            {post.caption ? (
              <div className="text-sm text-slate-200 line-clamp-2">
                <RichText
                  text={post.caption}
                  onHashtagClick={(tag) => {
                    onClose();
                    onSelectHashtag?.(tag);
                  }}
                  onMentionClick={(handle) => {
                    onClose();
                    onMentionClick?.(handle);
                  }}
                />
              </div>
            ) : (
              <p className="text-sm font-medium text-slate-300 truncate">
                {resolvedMedia.title &&
                resolvedMedia.title !== 'Image Link' &&
                resolvedMedia.title !== 'Video Clip'
                  ? resolvedMedia.title
                  : `${post.authorName}'s ${resolvedMedia.kind === 'video' ? 'video' : 'photo'}`}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleLike && (
              <button
                type="button"
                onClick={() => onToggleLike(post)}
                aria-label={
                  isLiked
                    ? `Unlike post (${post.likesCount})`
                    : `Like post (${post.likesCount})`
                }
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                  isLiked
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span>{post.likesCount}</span>
              </button>
            )}

            {onToggleBookmark && (
              <button
                type="button"
                onClick={() => onToggleBookmark(post.id)}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark post'}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isBookmarked
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span>{isBookmarked ? 'Saved' : 'Save'}</span>
              </button>
            )}

            {isOwnPost && onShareToStory && (
              <button
                type="button"
                disabled={sharingToStory}
                onClick={handleShareToStory}
                aria-label="Share to story"
                className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {sharedToStory ? (
                  <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                ) : (
                  <PlusCircle className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{sharedToStory ? 'In Story' : 'To Story'}</span>
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

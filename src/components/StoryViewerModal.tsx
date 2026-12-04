import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  EyeOff,
  Flag,
  Globe,
  MoreHorizontal,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { StoryGroup, StoryItem } from '../types/social';
import { reportAdEvent } from '../services/ads';
import {
  AD_VIEWABILITY_DWELL_MS,
  isStrictHttpsUrl,
  pickStoryAdAfterGroupIndex,
  sanitizeServedAd,
  type ServedAd,
} from '../utils/adFeedLogic';
import { formatRelativeTime } from '../utils/socialLogic';
import { Avatar } from './Avatar';
import type { AdReportReason } from './SponsoredFeedCard';
import { VerifiedBadge } from './VerifiedBadge';

interface StoryViewerModalProps {
  groups: StoryGroup[];
  activeAuthorId: string | null;
  currentUid: string;
  canManageBusinessIds?: string[];
  storyAds?: ServedAd[];
  hiddenAdIds?: Set<string>;
  onHideAd?: (ad: ServedAd) => void;
  onClose: () => void;
  onSelectAuthor: (authorId: string) => void;
  onMarkViewed: (storyId: string) => void;
  onOpenAuthorProfile: (group: StoryGroup) => void;
  onReplyToStory: (group: StoryGroup, text: string) => Promise<void>;
  onDeleteStory?: (story: StoryItem) => Promise<void>;
}

export function StoryViewerModal({
  groups,
  activeAuthorId,
  currentUid,
  canManageBusinessIds = [],
  storyAds = [],
  hiddenAdIds,
  onHideAd,
  onClose,
  onSelectAuthor,
  onMarkViewed,
  onOpenAuthorProfile,
  onReplyToStory,
  onDeleteStory,
}: StoryViewerModalProps) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [sentNotice, setSentNotice] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deletingStory, setDeletingStory] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [activeStoryAd, setActiveStoryAd] = useState<{
    ad: ServedAd;
    afterGroupIndex: number;
  } | null>(null);
  const [adMenuOpen, setAdMenuOpen] = useState(false);
  const [adReportOpen, setAdReportOpen] = useState(false);
  const [adReportReason, setAdReportReason] = useState<AdReportReason>('misleading');
  const [adReportDetails, setAdReportDetails] = useState('');
  const [adVideoMuted, setAdVideoMuted] = useState(true);
  const adVideoRef = useRef<HTMLVideoElement | null>(null);
  const adMenuRef = useRef<HTMLDivElement | null>(null);
  const shownAdGroupsRef = useRef<Set<number>>(new Set());

  const validStoryAds = useMemo(
    () =>
      storyAds
        .map((ad) => sanitizeServedAd(ad))
        .filter((ad): ad is ServedAd => Boolean(ad)),
    [storyAds]
  );

  const groupIndex = groups.findIndex((g) => g.authorId === activeAuthorId);
  const activeGroup = groupIndex >= 0 ? groups[groupIndex] : null;
  const activeItem = activeGroup
    ? activeGroup.items[Math.min(frameIndex, activeGroup.items.length - 1)]
    : null;

  useEffect(() => {
    setFrameIndex(0);
    setReplyText('');
    setSentNotice(false);
    setImgFailed(false);
    setConfirmingDelete(false);
    setDeleteError(null);
    setAdMenuOpen(false);
    setAdReportOpen(false);
  }, [activeAuthorId]);

  useEffect(() => {
    if (!activeAuthorId) {
      setActiveStoryAd(null);
      shownAdGroupsRef.current.clear();
    }
  }, [activeAuthorId]);

  useEffect(() => {
    if (activeItem && !activeStoryAd) {
      onMarkViewed(activeItem.id);
      setImgFailed(false);
      setConfirmingDelete(false);
      setDeleteError(null);
    }
  }, [activeItem, activeStoryAd, onMarkViewed]);

  // Story ad 1.5s continuous viewability timer + video autoplay/pause management
  useEffect(() => {
    if (!activeStoryAd) {
      if (adVideoRef.current && !adVideoRef.current.paused) {
        adVideoRef.current.pause();
      }
      return;
    }

    const currentAd = activeStoryAd.ad;
    const vid = adVideoRef.current;
    if (vid && document.visibilityState === 'visible') {
      vid.muted = adVideoMuted;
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
        el.muted = adVideoMuted;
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
  }, [activeStoryAd, adVideoMuted]);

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

  const advancePastStoryAd = (afterGroupIndex: number) => {
    setActiveStoryAd(null);
    setAdMenuOpen(false);
    setAdReportOpen(false);
    if (afterGroupIndex + 1 < groups.length) {
      onSelectAuthor(groups[afterGroupIndex + 1].authorId);
    } else {
      onClose();
    }
  };

  const handleNext = () => {
    if (activeStoryAd) {
      advancePastStoryAd(activeStoryAd.afterGroupIndex);
      return;
    }
    if (!activeGroup) return;
    if (frameIndex + 1 < activeGroup.items.length) {
      setFrameIndex(frameIndex + 1);
      return;
    }
    if (groupIndex + 1 < groups.length) {
      const candidateAd = pickStoryAdAfterGroupIndex(
        groupIndex,
        groups.length,
        validStoryAds,
        hiddenAdIds
      );
      if (candidateAd && !shownAdGroupsRef.current.has(groupIndex)) {
        shownAdGroupsRef.current.add(groupIndex);
        setActiveStoryAd({ ad: candidateAd, afterGroupIndex: groupIndex });
        return;
      }
      onSelectAuthor(groups[groupIndex + 1].authorId);
      return;
    }
    onClose();
  };

  const handlePrev = () => {
    if (activeStoryAd) {
      setActiveStoryAd(null);
      setAdMenuOpen(false);
      setAdReportOpen(false);
      return;
    }
    if (!activeGroup) return;
    if (frameIndex > 0) {
      setFrameIndex(frameIndex - 1);
      return;
    }
    if (groupIndex > 0) {
      onSelectAuthor(groups[groupIndex - 1].authorId);
    }
  };

  useEffect(() => {
    if (!activeGroup && !activeStoryAd) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (activeStoryAd) {
    const { ad, afterGroupIndex } = activeStoryAd;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Sponsored story by ${ad.advertiserName}`}
        data-testid="story-sponsored-ad"
        className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col justify-between h-[100dvh] w-screen overflow-hidden select-none"
      >
        <header className="relative z-30 px-4 pt-3 pb-4 sm:px-6 sm:pt-4 bg-gradient-to-b from-black/90 via-black/65 to-transparent space-y-3 shrink-0">
          <div className="flex items-center gap-1.5 max-w-3xl mx-auto w-full">
            <div className="h-1.5 flex-1 rounded-full bg-white" />
          </div>

          <div className="flex items-center justify-between gap-3 max-w-3xl mx-auto w-full">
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
              className="flex items-center gap-3 min-w-0 text-left min-h-[44px]"
            >
              <Avatar src={undefined} name={ad.advertiserName} size="md" shape="business" />
              <div className="min-w-0">
                <p className="font-display text-sm sm:text-base font-semibold text-white truncate">
                  {ad.advertiserName}
                </p>
                <p className="text-xs text-slate-300 inline-flex items-center gap-1.5">
                  <span>Sponsored</span>
                  <span aria-hidden="true">·</span>
                  <Globe className="w-3 h-3" aria-hidden="true" />
                </p>
              </div>
            </a>

            <div className="flex items-center gap-2 shrink-0">
              {ad.mediaType === 'video' && (
                <button
                  type="button"
                  onClick={() => setAdVideoMuted((m) => !m)}
                  aria-label={adVideoMuted ? 'Unmute story ad' : 'Mute story ad'}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  {adVideoMuted ? (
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
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
                </button>
                {adMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Sponsored story options"
                    className="absolute right-0 top-full mt-1.5 w-48 rounded-2xl bg-slate-900 border border-white/15 shadow-2xl p-1.5 z-50 space-y-0.5"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onHideAd?.(ad);
                        advancePastStoryAd(afterGroupIndex);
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
                aria-label="Close story viewer"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        <div className="relative flex-1 min-h-0 bg-slate-950 flex items-center justify-center overflow-hidden">
          {ad.mediaUrl && isStrictHttpsUrl(ad.mediaUrl) ? (
            ad.mediaType === 'video' ? (
              <video
                ref={adVideoRef}
                src={ad.mediaUrl}
                muted={adVideoMuted}
                playsInline
                autoPlay
                loop
                onEnded={() =>
                  void reportAdEvent({
                    type: 'video_complete',
                    token: ad.tracking?.videoToken,
                    requestId: ad.requestId,
                  })
                }
                className="relative z-10 w-full h-full object-contain px-0 sm:px-14"
              />
            ) : (
              <img
                src={ad.mediaUrl}
                alt={ad.title}
                referrerPolicy="no-referrer"
                className="relative z-10 w-full h-full object-contain px-0 sm:px-14"
              />
            )
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-900 via-blue-950 to-slate-950 flex items-center justify-center p-8 text-center">
              <div className="max-w-xl space-y-3">
                <p className="font-display text-2xl sm:text-4xl font-bold text-white">
                  {ad.title}
                </p>
                {ad.description && (
                  <p className="text-sm sm:text-base text-slate-300">{ad.description}</p>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous story"
            className="md:hidden absolute inset-y-4 left-0 w-1/4 z-20 cursor-pointer bg-transparent"
          />
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next story"
            className="md:hidden absolute inset-y-4 right-0 w-1/4 z-20 cursor-pointer bg-transparent"
          />

          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous story"
            className="hidden md:flex absolute left-5 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-black/55 hover:bg-black/85 border border-white/15 text-white items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next story"
            className="hidden md:flex absolute right-5 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-black/55 hover:bg-black/85 border border-white/15 text-white items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" aria-hidden="true" />
          </button>

          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-none z-20" />
        </div>

        <footer className="relative z-40 px-4 py-4 sm:px-6 bg-black/90 border-t border-white/10 shrink-0">
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{ad.title}</p>
              {ad.description && (
                <p className="text-xs text-slate-300 truncate">{ad.description}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
              >
                Skip
              </button>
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
                className="min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <span>{ad.ctaText || 'Learn more'}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </footer>

        {adReportOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Report sponsored story"
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onHideAd?.(ad);
                advancePastStoryAd(afterGroupIndex);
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

  if (!activeGroup || !activeItem) return null;

  const isBusinessStory = activeGroup.authorType === 'business';
  const managedBusinessId = activeGroup.businessProfileId || activeGroup.authorId;
  const isOwnStory =
    activeGroup.authorId === currentUid ||
    (isBusinessStory &&
      (canManageBusinessIds.includes(managedBusinessId) ||
        activeGroup.items.some((item) => item.actorUid === currentUid)));

  const handleSubmitReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const text = replyText.trim();
    setReplyText('');
    await onReplyToStory(activeGroup, text);
    setSentNotice(true);
    window.setTimeout(() => setSentNotice(false), 2500);
  };

  const handleConfirmDeleteStory = async () => {
    if (!onDeleteStory || !activeItem || deletingStory) return;
    setDeleteError(null);
    setDeletingStory(true);
    try {
      const remainingCount = activeGroup.items.length - 1;
      await onDeleteStory(activeItem);
      setConfirmingDelete(false);
      if (remainingCount <= 0) {
        onClose();
      } else {
        setFrameIndex((idx) => Math.max(0, Math.min(idx, remainingCount - 1)));
      }
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete story.');
    } finally {
      setDeletingStory(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${activeGroup.authorName}'s story`}
      data-testid="story-viewer-fullscreen"
      className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col justify-between h-[100dvh] w-screen overflow-hidden select-none"
    >
      {/* Top Progress Bars, Header & Author Switcher */}
      <header className="relative z-30 px-4 pt-3 pb-4 sm:px-6 sm:pt-4 bg-gradient-to-b from-black/90 via-black/65 to-transparent space-y-3 shrink-0">
        <div className="flex items-center gap-1.5 max-w-3xl mx-auto w-full">
          {activeGroup.items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFrameIndex(idx)}
              aria-label={`View story frame ${idx + 1} of ${activeGroup.items.length}`}
              className="h-1.5 flex-1 rounded-full bg-white/25 overflow-hidden cursor-pointer"
            >
              <div
                className={`h-full rounded-full transition-all ${
                  idx <= frameIndex ? 'w-full bg-white' : 'w-0 bg-white'
                }`}
              />
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 max-w-3xl mx-auto w-full">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAuthorProfile(activeGroup);
            }}
            className="flex items-center gap-3 min-w-0 text-left cursor-pointer group min-h-[44px]"
          >
            <Avatar
              src={activeGroup.authorAvatar}
              name={activeGroup.authorName}
              size="md"
              shape={isBusinessStory ? 'business' : 'circle'}
            />
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-semibold text-white inline-flex items-center gap-1 max-w-full min-w-0 group-hover:underline">
                <span className="truncate">{activeGroup.authorName}</span>
                {activeGroup.authorVerified && <VerifiedBadge size={14} />}
              </p>
              <p className="text-xs text-slate-300 truncate tabular-nums">
                @{activeGroup.authorHandle} ·{' '}
                {formatRelativeTime(activeItem.createdAtMs)} ·{' '}
                {frameIndex + 1}/{activeGroup.items.length}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {isOwnStory && onDeleteStory && (
              confirmingDelete ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={deletingStory}
                    onClick={handleConfirmDeleteStory}
                    className="min-h-[40px] px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {deletingStory ? 'Deleting...' : 'Delete'}
                  </button>
                  <button
                    type="button"
                    disabled={deletingStory}
                    onClick={() => {
                      setConfirmingDelete(false);
                      setDeleteError(null);
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  aria-label="Delete story"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-red-600/80 text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              )
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close story viewer"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Full-screen Story Author Switcher */}
        {groups.length > 1 && (
          <div
            aria-label="Switch creator story"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-3xl mx-auto w-full pt-0.5"
          >
            {groups.map((grp) => {
              const selected = grp.authorId === activeGroup.authorId;
              const grpIsBiz = grp.authorType === 'business';
              const grpShortName =
                grp.authorId === currentUid
                  ? 'Your Story'
                  : grpIsBiz
                    ? grp.authorName
                    : grp.authorName.split(' ')[0];
              return (
                <button
                  key={grp.authorId}
                  type="button"
                  onClick={() => onSelectAuthor(grp.authorId)}
                  aria-current={selected ? 'true' : undefined}
                  className={`min-h-[38px] pl-1.5 pr-3 py-1 rounded-xl flex items-center gap-2 shrink-0 border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-white/20 border-white/40 text-white font-semibold'
                      : 'bg-black/35 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Avatar
                    src={grp.authorAvatar}
                    name={grp.authorName}
                    size="sm"
                    shape={grpIsBiz ? 'business' : 'circle'}
                  />
                  <span className="text-xs inline-flex items-center gap-1 max-w-[128px] min-w-0">
                    <span className="truncate">{grpShortName}</span>
                    {grp.authorVerified && <VerifiedBadge size={11} />}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {deleteError && (
          <p
            role="alert"
            className="max-w-3xl mx-auto text-xs text-red-200 bg-red-950/80 border border-red-800 rounded-xl px-3 py-2"
          >
            {deleteError}
          </p>
        )}
      </header>

      {/* Edge-to-Edge Full-Screen Visual Frame */}
      <div className="relative flex-1 min-h-0 bg-slate-950 flex items-center justify-center overflow-hidden">
        {!imgFailed && activeItem.imageUrl ? (
          <>
            <div
              className="absolute inset-0 bg-cover bg-center filter blur-3xl opacity-45 scale-110 pointer-events-none"
              style={{ backgroundImage: `url(${activeItem.imageUrl})` }}
            />
            <img
              src={activeItem.imageUrl}
              alt={`${activeGroup.authorName}'s story`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="relative z-10 w-full h-full object-contain px-0 sm:px-14"
            />
          </>
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-900 via-blue-950 to-slate-950 flex items-center justify-center p-8 sm:p-14 text-center">
            <p className="font-display text-2xl sm:text-4xl font-bold text-white text-balance max-w-2xl leading-snug">
              {activeItem.caption || activeGroup.authorName}
            </p>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-none z-20" />

        {/* Mobile Tap Navigation Zones */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous story"
          className="md:hidden absolute inset-y-4 left-0 w-1/4 z-20 cursor-pointer bg-transparent"
        />
        <button
          type="button"
          onClick={handleNext}
          aria-label="Next story"
          className="md:hidden absolute inset-y-4 right-0 w-1/4 z-20 cursor-pointer bg-transparent"
        />

        {/* Desktop & Visible Prev / Next Overlay Controls */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous story"
          className="hidden md:flex absolute left-5 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-black/55 hover:bg-black/85 border border-white/15 text-white items-center justify-center cursor-pointer transition-colors shadow-xl"
        >
          <ChevronLeft className="w-6 h-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleNext}
          aria-label="Next story"
          className="hidden md:flex absolute right-5 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-black/55 hover:bg-black/85 border border-white/15 text-white items-center justify-center cursor-pointer transition-colors shadow-xl"
        >
          <ChevronRight className="w-6 h-6" aria-hidden="true" />
        </button>

        {activeItem.caption && activeItem.imageUrl && !imgFailed && (
          <div className="absolute bottom-5 sm:bottom-6 left-4 right-4 sm:left-16 sm:right-16 z-30 text-center pointer-events-none">
            <p className="inline-block px-4 py-2.5 rounded-2xl bg-black/55 backdrop-blur-md border border-white/10 text-sm sm:text-base font-medium text-white leading-relaxed shadow-lg max-w-2xl">
              {activeItem.caption}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Reply Bar */}
      {!isOwnStory && (
        <footer className="relative z-40 px-4 py-3.5 sm:px-6 sm:py-4 bg-black/90 border-t border-white/10 shrink-0">
          <form
            onSubmit={handleSubmitReply}
            className="max-w-2xl mx-auto flex items-center gap-3"
          >
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={
                sentNotice
                  ? `Reply sent to ${isBusinessStory ? activeGroup.authorName : activeGroup.authorName.split(' ')[0]}!`
                  : `Reply to ${isBusinessStory ? activeGroup.authorName : activeGroup.authorName.split(' ')[0]}...`
              }
              maxLength={400}
              className="flex-1 min-h-[48px] px-4 rounded-2xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              aria-label="Send story reply"
              className="min-h-[48px] px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-lg shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>
        </footer>
      )}
    </div>
  );
}

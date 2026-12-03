import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BellOff,
  Building2,
  Check,
  CheckCheck,
  ExternalLink,
  Flag,
  Globe,
  Info,
  MapPin,
  MessageSquare,
  Mic,
  Pause,
  Phone,
  PhoneOff,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UserPlus,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import type {
  BusinessMembership,
  BusinessProfile,
  PlatformMode,
} from '../types/business';
import type {
  BusinessChatMessage,
  BusinessChatStatus,
  BusinessChatThread,
} from '../types/businessChat';
import type {
  ChatMessage,
  ChatReadReceipt,
  ChatThread,
  ChatTypingStatus,
  UserProfile,
} from '../types/social';
import {
  extractFirstUrl,
  filterActiveTypingUids,
  filterUsersByQuery,
  formatGifMessage,
  formatLastMessageSnippet,
  formatRelativeTime,
  formatVoiceNote,
  getThreadOnlineStatus,
  isUserOnline,
  MAX_GROUP_MEMBERS,
  normalizeGifUrl,
  parseCallMessage,
  parseGifMessage,
  parseMissedCallMessage,
  parseRichUrl,
  parseVoiceNote,
  resolveThreadReadStatus,
  type CuratedGif,
} from '../utils/socialLogic';
import {
  buildDirectoryTargets,
  buildSenderIdentityOptions,
  buildUnifiedConversationList,
  canBusinessRoleReply,
  canDeleteBusinessChatMessage,
  canDeleteBusinessChatThread,
  canDeletePersonalChatMessage,
  canUseGroupChatInMode,
  filterUnifiedConversations,
  resolveBusinessThreadPerspective,
  resolveOutboundBusinessMessageActor,
  type SenderIdentityOption,
  type UnifiedDirectoryTarget,
} from '../utils/unifiedMessaging';
import { uploadMediaToCloudflareR2 } from '../services/storage';
import {
  deleteBusinessChatMessage,
  deleteBusinessChatThread,
  markBusinessChatRead,
  sendBusinessChatMessage,
  startOrOpenBusinessInquiry,
  subscribeBusinessChatMessages,
  subscribeUnifiedBusinessChatsForUser,
  syncBusinessChatStaffParticipants,
  updateBusinessChatMeta,
} from '../services/businessChat';
import {
  deleteLocalAutostartBusinessMessage,
  deleteLocalAutostartBusinessThread,
  getAutostartSeedBusinesses,
  markLocalAutostartBusinessChatRead,
  sendLocalAutostartBusinessMessage,
  startOrOpenLocalAutostartBusinessChat,
  subscribeLocalAutostartBusinessChats,
  subscribeLocalAutostartBusinessMessages,
  updateLocalAutostartBusinessChatStatus,
} from '../services/localAutostartBusiness';
import { formatCurrencyCents } from '../services/marketplaceCatalogAssets';
import type { ReportCategory } from '../../admin/adminLogic';
import { Avatar } from './Avatar';
import { ChatInfoModal } from './ChatInfoModal';
import { GifPickerModal } from './GifPickerModal';
import { VerifiedBadge } from './VerifiedBadge';

interface ChatViewProps {
  profile: UserProfile;
  platformMode?: PlatformMode;
  activeBusinessProfile?: BusinessProfile | null;
  memberships?: BusinessMembership[];
  managedBusinesses?: BusinessProfile[];
  allBusinesses?: BusinessProfile[];
  threads: ChatThread[];
  messagesByChat: Record<string, ChatMessage[]>;
  mutedChatIds: string[];
  pushEnabled: boolean;
  onlineUserIds: string[];
  communityUsers: UserProfile[];
  chatUsers?: UserProfile[];
  initialThreadId?: string | null;
  initialBusinessChatId?: string | null;
  isAuthorized?: boolean;
  isFirebaseBacked?: boolean;
  typingByChat?: Record<string, ChatTypingStatus[]>;
  readReceiptsByChat?: Record<string, ChatReadReceipt[]>;
  onSubscribeThread: (chatId: string) => () => void;
  onSendMessage: (thread: ChatThread, text: string) => Promise<void>;
  onDeleteMessage?: (thread: ChatThread, message: ChatMessage) => Promise<void>;
  onSetTyping?: (thread: ChatThread, isTyping: boolean) => void | Promise<void>;
  onMarkThreadRead?: (thread: ChatThread, lastMessage: ChatMessage) => void | Promise<void>;
  onStartDirectThread: (creator: UserProfile) => Promise<ChatThread>;
  onCreateGroupThread: (
    title: string,
    participantIds: string[]
  ) => Promise<ChatThread>;
  onAddParticipants: (
    chatId: string,
    participantIds: string[]
  ) => Promise<void>;
  onRemoveParticipant: (chatId: string, targetUid: string) => Promise<void>;
  onRenameGroup: (chatId: string, nextTitle: string) => Promise<void>;
  onPromoteAdmin?: (chatId: string, targetUid: string) => Promise<void>;
  onToggleMuteChat: (chatId: string) => void;
  onEnablePush: () => Promise<unknown>;
  onOpenPublicProfile: (uid: string) => void;
  onStartCall: (thread: ChatThread, isAudioOnly: boolean) => void;
  onStartInstantCall: (title: string, isAudioOnly: boolean) => void;
  onReportChat?: (
    thread: ChatThread,
    category: ReportCategory,
    reason: string
  ) => Promise<void>;
  callsEnabled?: boolean;
  voiceNotesEnabled?: boolean;
  onOpenBusinessProfile?: (slug: string) => void;
  onOpenProduct?: (productId: string) => void;
}

function VoiceNoteBubble({
  url,
  durationSec,
  mine,
}: {
  url: string;
  durationSec: number;
  mine: boolean;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(durationSec || 0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(() => {});
    }
  };

  const formatSec = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex items-center gap-3 py-1 min-w-[200px] sm:min-w-[240px]">
      <audio
        ref={audioRef}
        src={url}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current && (!durationSec || durationSec === 0)) {
            setDuration(Math.round(audioRef.current.duration) || 0);
          }
        }}
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause voice memo' : 'Play voice memo'}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition shadow-sm cursor-pointer ${
          mine
            ? 'bg-white text-blue-600 hover:bg-blue-50'
            : 'bg-blue-600 text-white hover:bg-blue-700'
        }`}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 fill-current" />
        ) : (
          <Play className="w-4 h-4 fill-current ml-0.5" />
        )}
      </button>

      <div className="flex-1 flex flex-col justify-center gap-1.5 min-w-0">
        <div className="flex items-center gap-0.5 h-6">
          {[40, 75, 30, 85, 60, 100, 45, 90, 75, 50, 80, 65, 35, 95, 55, 70, 85, 40].map(
            (h, i) => {
              const progress = duration > 0 ? currentTime / duration : 0;
              const barProgress = i / 18;
              const isPassed = progress >= barProgress;
              return (
                <div
                  key={i}
                  className={`flex-1 rounded-full transition-all duration-150 ${
                    mine
                      ? isPassed
                        ? 'bg-white'
                        : 'bg-white/40'
                      : isPassed
                        ? 'bg-blue-600 dark:bg-blue-400'
                        : 'bg-slate-300 dark:bg-slate-700'
                  } ${isPlaying ? 'animate-pulse' : ''}`}
                  style={{ height: `${Math.max(15, h)}%` }}
                />
              );
            }
          )}
        </div>
        <div
          className={`flex items-center justify-between text-[11px] font-medium tabular-nums ${
            mine ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <span>{formatSec(isPlaying ? currentTime : duration)}</span>
          <span className="text-[10px] opacity-75">Voice note</span>
        </div>
      </div>
    </div>
  );
}

function GifBubble({
  url,
  caption,
  mine,
}: {
  url: string;
  caption?: string;
  mine: boolean;
}) {
  const safeUrl = normalizeGifUrl(url);
  const [loadError, setLoadError] = useState(false);

  return (
    <div className="space-y-1.5">
      <div className="rounded-xl overflow-hidden max-w-[280px] sm:max-w-[320px] bg-black/10">
        {!loadError ? (
          <img
            src={safeUrl}
            alt={caption || 'Animated GIF'}
            loading="lazy"
            onError={() => setLoadError(true)}
            className="w-full h-auto max-h-64 object-cover"
          />
        ) : (
          <div className="p-3 text-xs flex items-center gap-2 text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800">
            <span>GIF</span>
            <span className="truncate">Animated GIF</span>
          </div>
        )}
      </div>
      {caption && (
        <p
          className={`text-sm ${
            mine ? 'text-white' : 'text-slate-900 dark:text-slate-100'
          } break-words`}
        >
          {caption}
        </p>
      )}
    </div>
  );
}

function CallBubble({
  isAudioOnly,
  title,
  mine,
  disabled = false,
  onJoin,
}: {
  isAudioOnly: boolean;
  title: string;
  mine: boolean;
  disabled?: boolean;
  onJoin: () => void;
}) {
  return (
    <div className="space-y-2.5 min-w-[220px]">
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            mine ? 'bg-white/20 text-white' : 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
          }`}
        >
          {isAudioOnly ? <Phone className="w-5 h-5" /> : <Video className="w-5 h-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
            {isAudioOnly ? 'Voice Call Room' : 'Video Call Room'}
          </p>
          <p className="font-display text-sm font-bold truncate">{title}</p>
        </div>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={onJoin}
        className={`w-full min-h-[38px] px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed ${
          mine
            ? 'bg-white text-blue-600 hover:bg-white/90 shadow-sm'
            : 'bg-blue-600 hover:bg-blue-700 text-white'
        }`}
      >
        {isAudioOnly ? <Phone className="w-4 h-4" /> : <Video className="w-4 h-4" />}
        <span>{disabled ? 'Calls Paused' : 'Join Call'}</span>
      </button>
    </div>
  );
}

function MissedCallBubble({
  isAudioOnly,
  title,
  mine,
  disabled = false,
  onCallBack,
}: {
  isAudioOnly: boolean;
  title: string;
  mine: boolean;
  disabled?: boolean;
  onCallBack: () => void;
}) {
  return (
    <div className="space-y-2.5 min-w-[220px]">
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            mine ? 'bg-white/20 text-white' : 'bg-rose-600/15 text-rose-600 dark:text-rose-400'
          }`}
        >
          {isAudioOnly ? <PhoneOff className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80 text-rose-500">
            Missed {isAudioOnly ? 'Voice' : 'Video'} Call
          </p>
          <p className="font-display text-sm font-bold truncate">{title}</p>
        </div>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={onCallBack}
        className={`w-full min-h-[38px] px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed ${
          mine
            ? 'bg-white text-rose-600 hover:bg-white/90 shadow-sm'
            : 'bg-rose-600 hover:bg-rose-700 text-white'
        }`}
      >
        {isAudioOnly ? <Phone className="w-4 h-4" /> : <Video className="w-4 h-4" />}
        <span>{disabled ? 'Calls Paused' : 'Call Back'}</span>
      </button>
    </div>
  );
}

function ChatLinkCard({ url, mine }: { url: string; mine: boolean }) {
  const parsed = useMemo(() => parseRichUrl(url), [url]);
  if (!parsed || parsed.kind !== 'link') return null;

  return (
    <a
      href={parsed.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`mt-2 block rounded-xl p-2.5 border transition ${
        mine
          ? 'bg-blue-700/60 border-blue-500/50 hover:bg-blue-700 text-white'
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-900 dark:text-slate-100'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5 text-[11px] opacity-80 mb-1">
        <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider truncate">
          <Globe className="w-3 h-3" />
          {parsed.hostname}
        </span>
        <ExternalLink className="w-3 h-3 shrink-0" />
      </div>
      <p className="text-xs font-semibold truncate">{parsed.displayTitle}</p>
      <p className="text-[11px] opacity-70 truncate mt-0.5">{parsed.url}</p>
    </a>
  );
}

export function ChatView({
  profile,
  platformMode,
  activeBusinessProfile = null,
  memberships = [],
  managedBusinesses = [],
  allBusinesses = [],
  threads,
  messagesByChat,
  mutedChatIds,
  pushEnabled,
  onlineUserIds,
  communityUsers,
  chatUsers,
  initialThreadId,
  initialBusinessChatId = null,
  isAuthorized = true,
  isFirebaseBacked = false,
  typingByChat = {},
  readReceiptsByChat = {},
  onSubscribeThread,
  onSendMessage,
  onDeleteMessage,
  onSetTyping,
  onMarkThreadRead,
  onStartDirectThread,
  onCreateGroupThread,
  onAddParticipants,
  onRemoveParticipant,
  onRenameGroup,
  onPromoteAdmin,
  onToggleMuteChat,
  onEnablePush,
  onOpenPublicProfile,
  onStartCall,
  onStartInstantCall,
  onReportChat,
  callsEnabled = true,
  voiceNotesEnabled = true,
  onOpenBusinessProfile,
  onOpenProduct,
}: ChatViewProps) {
  const [bizThreads, setBizThreads] = useState<BusinessChatThread[]>([]);
  const [bizMessages, setBizMessages] = useState<BusinessChatMessage[]>([]);
  const [bizDraft, setBizDraft] = useState('');
  const [sendingBizMessage, setSendingBizMessage] = useState(false);
  const [bizError, setBizError] = useState<string | null>(null);
  const [pendingBizDelete, setPendingBizDelete] = useState<
    | { kind: 'message'; message: BusinessChatMessage }
    | { kind: 'thread'; thread: BusinessChatThread }
    | { kind: 'personal_message'; thread: ChatThread; message: ChatMessage }
    | null
  >(null);
  const [deletingBizAction, setDeletingBizAction] = useState(false);
  const bizEndRef = useRef<HTMLDivElement | null>(null);
  const syncedStaffBpIdsRef = useRef<Set<string>>(new Set());

  const [selectedTarget, setSelectedTarget] = useState<{
    kind: 'personal' | 'business';
    id: string;
  } | null>(() => {
    if (initialBusinessChatId) {
      return { kind: 'business', id: initialBusinessChatId };
    }
    if (initialThreadId) {
      return { kind: 'personal', id: initialThreadId };
    }
    return null;
  });

  const [mobileShowThread, setMobileShowThread] = useState(
    Boolean(initialThreadId || initialBusinessChatId)
  );
  const [draft, setDraft] = useState('');
  const [threadSearch, setThreadSearch] = useState('');
  const [showNewPicker, setShowNewPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'direct' | 'group'>('direct');
  const [selectedSenderIdentityId, setSelectedSenderIdentityId] = useState<string>(
    activeBusinessProfile?.id || profile.uid
  );
  const [directorySearch, setDirectorySearch] = useState('');
  const [onlineOnlyFilter, setOnlineOnlyFilter] = useState(false);
  const [groupTitle, setGroupTitle] = useState('');
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [groupError, setGroupError] = useState<string | null>(null);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [showChatInfo, setShowChatInfo] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportCategory, setReportCategory] = useState<ReportCategory>('harassment');
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);
  const [reportSuccessNotice, setReportSuccessNotice] = useState<string | null>(null);
  const [gifModalOpen, setGifModalOpen] = useState(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceUploading, setVoiceUploading] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [chatComposerError, setChatComposerError] = useState<string | null>(null);
  const [failedMessages, setFailedMessages] = useState<
    Array<{
      id: string;
      threadId: string;
      text: string;
      error: string;
      createdAtMs: number;
    }>
  >([]);
  const [typingTick, setTypingTick] = useState(() => Date.now());
  const endRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const typingStopTimerRef = useRef<number | null>(null);
  const isTypingEmittedRef = useRef(false);
  const lastMarkedReadRef = useRef<string>('');

  const knownOtherUsers = useMemo(() => {
    const byUid = new Map<string, UserProfile>();
    for (const u of chatUsers || []) {
      if (u.uid && u.uid !== profile.uid) {
        byUid.set(u.uid, u);
      }
    }
    for (const u of communityUsers) {
      if (u.uid && u.uid !== profile.uid) {
        byUid.set(u.uid, u);
      }
    }
    return Array.from(byUid.values());
  }, [chatUsers, communityUsers, profile.uid]);

  const knownUsers = useMemo(
    () => [profile, ...knownOtherUsers],
    [profile, knownOtherUsers]
  );

  const knownBusinesses = useMemo(() => {
    const byId = new Map<string, BusinessProfile>();
    const seedList = !isFirebaseBacked ? getAutostartSeedBusinesses(profile) : [];
    for (const b of [
      ...allBusinesses,
      ...managedBusinesses,
      ...seedList,
      ...(activeBusinessProfile ? [activeBusinessProfile] : []),
    ]) {
      if (b && b.id) {
        byId.set(b.id, b);
      }
    }
    return Array.from(byId.values());
  }, [activeBusinessProfile, allBusinesses, isFirebaseBacked, managedBusinesses, profile]);

  const resolvedMode: PlatformMode =
    platformMode ?? (activeBusinessProfile ? 'business' : 'normal');
  const isBusinessMode = resolvedMode === 'business';
  const activeIdentityKey = `${resolvedMode}:${activeBusinessProfile?.id || profile.uid}`;

  const senderIdentityOptions = useMemo(() => {
    const allOpts = buildSenderIdentityOptions(profile, memberships, knownBusinesses);
    if (isBusinessMode && activeBusinessProfile?.id) {
      const matched = allOpts.filter(
        (opt) =>
          opt.type === 'business' &&
          opt.businessProfileId === activeBusinessProfile.id
      );
      return matched.length > 0 ? matched : allOpts;
    }
    const personalOnly = allOpts.filter((opt) => opt.type === 'personal');
    return personalOnly.length > 0 ? personalOnly : allOpts;
  }, [activeBusinessProfile?.id, isBusinessMode, knownBusinesses, memberships, profile]);

  const selectedSenderIdentity: SenderIdentityOption = useMemo(() => {
    const matched = senderIdentityOptions.find(
      (opt) => opt.id === selectedSenderIdentityId
    );
    return matched || senderIdentityOptions[0];
  }, [selectedSenderIdentityId, senderIdentityOptions]);

  useEffect(() => {
    if (isBusinessMode && activeBusinessProfile?.id) {
      setSelectedSenderIdentityId(activeBusinessProfile.id);
    } else {
      setSelectedSenderIdentityId(profile.uid);
    }
  }, [activeBusinessProfile?.id, isBusinessMode, profile.uid]);

  const prevIdentityKeyRef = useRef<string>(activeIdentityKey);
  useEffect(() => {
    if (prevIdentityKeyRef.current === activeIdentityKey) return;
    prevIdentityKeyRef.current = activeIdentityKey;
    setSelectedTarget(null);
    setMobileShowThread(false);
    setThreadSearch('');
    setDirectorySearch('');
    setShowNewPicker(false);
    setPickerMode('direct');
    setShowChatInfo(false);
    setShowReportModal(false);
    setPendingBizDelete(null);
  }, [activeIdentityKey]);

  useEffect(() => {
    if (!isAuthorized || !profile.uid) {
      setBizThreads([]);
      return;
    }
    if (isFirebaseBacked) {
      return subscribeUnifiedBusinessChatsForUser(profile.uid, setBizThreads);
    }
    return subscribeLocalAutostartBusinessChats(profile, setBizThreads);
  }, [isAuthorized, isFirebaseBacked, profile]);

  useEffect(() => {
    if (!isAuthorized || !isFirebaseBacked || !profile.uid) return;
    for (const biz of managedBusinesses) {
      if (!biz?.id) continue;
      const membership = memberships.find(
        (m) =>
          m.businessProfileId === biz.id &&
          m.uid === profile.uid &&
          m.status === 'ACTIVE'
      );
      const canManage =
        biz.ownerUid === profile.uid || canBusinessRoleReply(membership?.role);
      const cacheKey = `${biz.id}:${profile.uid}`;
      if (canManage && !syncedStaffBpIdsRef.current.has(cacheKey)) {
        syncedStaffBpIdsRef.current.add(cacheKey);
        void syncBusinessChatStaffParticipants(biz.id, profile.uid, biz.ownerUid);
      }
    }
  }, [isAuthorized, isFirebaseBacked, managedBusinesses, memberships, profile.uid]);

  useEffect(() => {
    if (initialBusinessChatId) {
      setSelectedTarget({ kind: 'business', id: initialBusinessChatId });
      setMobileShowThread(true);
    }
  }, [initialBusinessChatId]);

  useEffect(() => {
    if (initialThreadId && !isBusinessMode) {
      setSelectedTarget({ kind: 'personal', id: initialThreadId });
      setMobileShowThread(true);
    }
  }, [initialThreadId, isBusinessMode]);

  const activeIdentityFilter = useMemo(
    () => ({
      mode: resolvedMode,
      businessProfileId: activeBusinessProfile?.id || null,
    }),
    [activeBusinessProfile?.id, resolvedMode]
  );

  const unifiedEntries = useMemo(
    () =>
      buildUnifiedConversationList({
        currentUid: profile.uid,
        personalThreads: threads,
        businessThreads: bizThreads,
        memberships,
        knownBusinesses,
        knownUsers,
        onlineUserIds,
        activeIdentityFilter,
      }),
    [
      activeIdentityFilter,
      bizThreads,
      knownBusinesses,
      knownUsers,
      memberships,
      onlineUserIds,
      profile.uid,
      threads,
    ]
  );

  const filteredUnifiedEntries = useMemo(
    () => filterUnifiedConversations(unifiedEntries, threadSearch),
    [threadSearch, unifiedEntries]
  );

  const selectedEntry = useMemo(() => {
    if (selectedTarget) {
      const exact = unifiedEntries.find(
        (e) => e.kind === selectedTarget.kind && e.threadId === selectedTarget.id
      );
      if (exact) return exact;
    }
    return unifiedEntries[0] || null;
  }, [selectedTarget, unifiedEntries]);

  const activeThread =
    selectedEntry?.kind === 'personal' ? selectedEntry.personalThread || null : null;
  const activeBizThread =
    selectedEntry?.kind === 'business' ? selectedEntry.businessThread || null : null;

  const activeBizPerspective = useMemo(() => {
    if (!activeBizThread) return null;
    return resolveBusinessThreadPerspective(activeBizThread, {
      currentUid: profile.uid,
      memberships,
      knownBusinesses,
      knownUsers,
      activeBusinessProfileId: isBusinessMode
        ? activeBusinessProfile?.id || null
        : null,
    });
  }, [
    activeBizThread,
    activeBusinessProfile?.id,
    isBusinessMode,
    knownBusinesses,
    knownUsers,
    memberships,
    profile.uid,
  ]);

  const activeMessages = activeThread
    ? messagesByChat[activeThread.id] || []
    : [];
  const activeTypingRecords = activeThread
    ? typingByChat[activeThread.id] || []
    : [];
  const activeTypingUids = filterActiveTypingUids(
    activeTypingRecords,
    profile.uid,
    typingTick
  );
  const activeReadReceipts = activeThread
    ? readReceiptsByChat[activeThread.id] || []
    : [];
  const activeFailedMessages = activeThread
    ? failedMessages.filter((item) => item.threadId === activeThread.id)
    : [];
  const activeStatus = activeThread
    ? getThreadOnlineStatus(activeThread, profile.uid, onlineUserIds)
    : null;
  const activeThreadMuted = activeThread
    ? mutedChatIds.includes(activeThread.id)
    : false;

  const verifiedUidSet = useMemo(() => {
    const set = new Set<string>();
    if (profile.isVerified) set.add(profile.uid);
    for (const u of knownOtherUsers) {
      if (u.isVerified) set.add(u.uid);
    }
    return set;
  }, [knownOtherUsers, profile.isVerified, profile.uid]);

  const otherCreators = useMemo(
    () => communityUsers.filter((u) => u.uid !== profile.uid),
    [communityUsers, profile.uid]
  );
  const onlineCreators = useMemo(
    () => otherCreators.filter((u) => isUserOnline(u.uid, onlineUserIds)),
    [otherCreators, onlineUserIds]
  );

  const directoryTargets = useMemo(
    () =>
      buildDirectoryTargets({
        currentUid: profile.uid,
        communityUsers: otherCreators,
        businesses: knownBusinesses,
        onlineUserIds,
        searchQuery: directorySearch,
        onlineOnly: onlineOnlyFilter,
        excludeBusinessId:
          selectedSenderIdentity.type === 'business'
            ? selectedSenderIdentity.businessProfileId
            : null,
        mode: resolvedMode,
      }),
    [
      directorySearch,
      knownBusinesses,
      onlineOnlyFilter,
      onlineUserIds,
      otherCreators,
      profile.uid,
      resolvedMode,
      selectedSenderIdentity,
    ]
  );

  const filteredGroupUsers = useMemo(() => {
    const base = onlineOnlyFilter ? onlineCreators : otherCreators;
    return filterUsersByQuery(base, directorySearch);
  }, [onlineOnlyFilter, onlineCreators, otherCreators, directorySearch]);

  useEffect(() => {
    if (!activeBizThread || !profile.uid) {
      setBizMessages([]);
      return;
    }
    if (isFirebaseBacked) {
      return subscribeBusinessChatMessages(
        activeBizThread.id,
        profile.uid,
        setBizMessages
      );
    }
    return subscribeLocalAutostartBusinessMessages(
      profile,
      activeBizThread.id,
      setBizMessages
    );
  }, [activeBizThread, isFirebaseBacked, profile]);

  useEffect(() => {
    if (!activeBizThread || !activeBizPerspective || !activeBizPerspective.isUnread) {
      return;
    }
    if (isFirebaseBacked) {
      void markBusinessChatRead(activeBizThread.id, activeBizPerspective.side);
    } else {
      markLocalAutostartBusinessChatRead(
        profile,
        activeBizThread.id,
        activeBizPerspective.side
      );
    }
  }, [activeBizPerspective, activeBizThread, isFirebaseBacked, profile]);

  useEffect(() => {
    if (activeBizThread) {
      bizEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [bizMessages.length, activeBizThread?.id]);

  useEffect(() => {
    if (!activeThread) return;
    return onSubscribeThread(activeThread.id);
  }, [activeThread, onSubscribeThread]);

  useEffect(() => {
    if (activeThread) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeMessages.length, activeThread?.id]);

  useEffect(() => {
    if (!showNewPicker) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowNewPicker(false);
        setGroupError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showNewPicker]);

  useEffect(() => {
    setPendingBizDelete(null);
  }, [activeBizThread?.id, activeThread?.id]);

  useEffect(() => {
    if (!pendingBizDelete) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deletingBizAction) {
        setPendingBizDelete(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deletingBizAction, pendingBizDelete]);

  const handleConfirmBizDelete = async () => {
    if (!pendingBizDelete || deletingBizAction) {
      return;
    }

    if (pendingBizDelete.kind === 'personal_message') {
      if (
        !onDeleteMessage ||
        !canDeletePersonalChatMessage(
          pendingBizDelete.thread,
          pendingBizDelete.message,
          profile.uid
        )
      ) {
        setChatComposerError('You do not have permission to delete this message.');
        setPendingBizDelete(null);
        return;
      }
      setDeletingBizAction(true);
      setChatComposerError(null);
      try {
        await onDeleteMessage(pendingBizDelete.thread, pendingBizDelete.message);
        setPendingBizDelete(null);
      } catch {
        setChatComposerError("Couldn't delete this message. Please try again.");
      } finally {
        setDeletingBizAction(false);
      }
      return;
    }

    if (!activeBizThread || !activeBizPerspective) {
      return;
    }

    if (pendingBizDelete.kind === 'message') {
      if (
        !canDeleteBusinessChatMessage(
          activeBizPerspective,
          pendingBizDelete.message,
          profile.uid
        )
      ) {
        setBizError('You do not have permission to delete this message.');
        setPendingBizDelete(null);
        return;
      }
      setDeletingBizAction(true);
      setBizError(null);
      try {
        if (isFirebaseBacked) {
          await deleteBusinessChatMessage({
            thread: activeBizThread,
            messageId: pendingBizDelete.message.id,
            remainingMessages: bizMessages,
            actorUid: profile.uid,
          });
        } else {
          deleteLocalAutostartBusinessMessage(
            profile,
            activeBizThread.id,
            pendingBizDelete.message.id,
            profile.uid
          );
        }
        setPendingBizDelete(null);
      } catch {
        setBizError("Couldn't delete this message. Please try again.");
      } finally {
        setDeletingBizAction(false);
      }
      return;
    }

    if (!canDeleteBusinessChatThread(activeBizPerspective)) {
      setBizError('Only Business Owners and Admins can delete conversations.');
      setPendingBizDelete(null);
      return;
    }
    setDeletingBizAction(true);
    setBizError(null);
    try {
      if (isFirebaseBacked) {
        await deleteBusinessChatThread({
          chatId: pendingBizDelete.thread.id,
          actorUid: profile.uid,
        });
      } else {
        deleteLocalAutostartBusinessThread(profile, pendingBizDelete.thread.id);
      }
      setPendingBizDelete(null);
      setSelectedTarget(null);
      setMobileShowThread(false);
    } catch {
      setBizError("Couldn't delete this conversation. Please try again.");
    } finally {
      setDeletingBizAction(false);
    }
  };

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
      }
      if (mediaRecorderRef.current) {
        try {
          mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
        } catch {
          // ignore
        }
      }
    };
  }, []);

  useEffect(() => {
    if (activeTypingRecords.length === 0) return;
    setTypingTick(Date.now());
    const id = window.setInterval(() => setTypingTick(Date.now()), 2000);
    return () => window.clearInterval(id);
  }, [activeTypingRecords.length]);

  useEffect(() => {
    if (!activeThread || !onMarkThreadRead || activeMessages.length === 0) return;
    const lastIncoming = [...activeMessages]
      .reverse()
      .find((m) => m.senderId !== profile.uid);
    if (!lastIncoming) return;
    const dedupeKey = `${activeThread.id}:${lastIncoming.id}`;
    if (lastMarkedReadRef.current === dedupeKey) return;
    const alreadySeenByMe = activeReadReceipts.some(
      (rec) =>
        rec.uid === profile.uid &&
        (rec.lastReadMessageId === lastIncoming.id ||
          rec.lastReadAtMs >= lastIncoming.createdAtMs)
    );
    if (alreadySeenByMe) {
      lastMarkedReadRef.current = dedupeKey;
      return;
    }
    lastMarkedReadRef.current = dedupeKey;
    void onMarkThreadRead(activeThread, lastIncoming);
  }, [
    activeMessages,
    activeReadReceipts,
    activeThread,
    onMarkThreadRead,
    profile.uid,
  ]);

  useEffect(() => {
    return () => {
      if (typingStopTimerRef.current) {
        clearTimeout(typingStopTimerRef.current);
      }
      if (isTypingEmittedRef.current && activeThread && onSetTyping) {
        isTypingEmittedRef.current = false;
        void onSetTyping(activeThread, false);
      }
    };
  }, [activeThread, onSetTyping]);

  const stopTypingEmission = (thread: ChatThread | null) => {
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
      typingStopTimerRef.current = null;
    }
    if (isTypingEmittedRef.current && thread && onSetTyping) {
      isTypingEmittedRef.current = false;
      void onSetTyping(thread, false);
    }
  };

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (chatComposerError) setChatComposerError(null);
    if (!activeThread || !onSetTyping) return;
    if (!value.trim()) {
      stopTypingEmission(activeThread);
      return;
    }
    if (!isTypingEmittedRef.current) {
      isTypingEmittedRef.current = true;
      void onSetTyping(activeThread, true);
    }
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
    }
    typingStopTimerRef.current = window.setTimeout(() => {
      stopTypingEmission(activeThread);
    }, 4000);
  };

  const dispatchMessageWithRetryQueue = async (
    thread: ChatThread,
    text: string,
    existingFailureId?: string
  ) => {
    setChatComposerError(null);
    setSendingMessage(true);
    try {
      await onSendMessage(thread, text);
      if (existingFailureId) {
        setFailedMessages((prev) => prev.filter((m) => m.id !== existingFailureId));
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Unable to send message.';
      setChatComposerError(errorMessage);
      if (existingFailureId) {
        setFailedMessages((prev) =>
          prev.map((m) =>
            m.id === existingFailureId ? { ...m, error: errorMessage } : m
          )
        );
      } else {
        setFailedMessages((prev) => [
          ...prev,
          {
            id: `fail-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            threadId: thread.id,
            text,
            error: errorMessage,
            createdAtMs: Date.now(),
          },
        ]);
      }
    } finally {
      setSendingMessage(false);
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim() || sendingMessage) return;
    const text = draft;
    setDraft('');
    stopTypingEmission(activeThread);
    await dispatchMessageWithRetryQueue(activeThread, text);
  };

  const sendBusinessMessagePayload = async (rawText: string) => {
    if (!activeBizThread || !activeBizPerspective) return false;
    const actor = resolveOutboundBusinessMessageActor(activeBizPerspective, profile);
    if (!actor.canSend) {
      setBizError('You do not have permission to reply as this identity.');
      return false;
    }
    const text = rawText.trim();
    if (!text) return false;
    setBizError(null);
    setSendingBizMessage(true);
    try {
      if (isFirebaseBacked) {
        await sendBusinessChatMessage({
          thread: activeBizThread,
          senderUid: profile.uid,
          senderType: actor.senderType,
          senderName: actor.senderName,
          senderAvatar: actor.senderAvatar,
          text,
        });
      } else {
        sendLocalAutostartBusinessMessage(profile, {
          thread: activeBizThread,
          senderUid: profile.uid,
          senderType: actor.senderType,
          senderName: actor.senderName,
          senderAvatar: actor.senderAvatar,
          text,
        });
      }
      return true;
    } catch (err) {
      setBizError(err instanceof Error ? err.message : 'Unable to send message.');
      return false;
    } finally {
      setSendingBizMessage(false);
    }
  };

  const handleSelectChatGif = async (gif: CuratedGif) => {
    if (activeBizThread && activeBizPerspective) {
      await sendBusinessMessagePayload(formatGifMessage(gif.url));
      return;
    }
    if (!activeThread) return;
    await dispatchMessageWithRetryQueue(activeThread, formatGifMessage(gif.url));
  };

  const handleStartVoiceRecording = async () => {
    setChatComposerError(null);
    if (!voiceNotesEnabled) {
      setChatComposerError('Voice notes are currently paused by administrators.');
      return;
    }
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setChatComposerError('Voice recording is not supported in this browser.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.start(100);
      mediaRecorderRef.current = recorder;
      setIsRecordingVoice(true);
      setRecordingSeconds(0);

      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((sec) => sec + 1);
      }, 1000);
    } catch (err) {
      setChatComposerError(
        err instanceof Error
          ? err.message
          : 'Microphone access was denied or unavailable.'
      );
    }
  };

  const handleCancelVoiceRecording = () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current) {
      try {
        mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      } catch {
        // ignore
      }
      mediaRecorderRef.current = null;
    }
    audioChunksRef.current = [];
    setIsRecordingVoice(false);
    setRecordingSeconds(0);
  };

  const handleSendVoiceRecording = async () => {
    if (!mediaRecorderRef.current || (!activeThread && !activeBizThread)) return;
    const targetThread = activeThread;
    const targetBizThread = activeBizThread;
    const finalDuration = Math.max(1, recordingSeconds);

    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }

    const recorder = mediaRecorderRef.current;
    setVoiceUploading(true);
    setChatComposerError(null);
    setBizError(null);

    recorder.onstop = async () => {
      try {
        recorder.stream.getTracks().forEach((track) => track.stop());
      } catch {
        // ignore
      }
      try {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        let audioUrl = '';

        try {
          const file = new File(
            [blob],
            `voice-${Date.now()}.${mimeType.includes('mp4') ? 'mp4' : 'webm'}`,
            { type: mimeType }
          );
          const uploaded = await uploadMediaToCloudflareR2(file, 'posts');
          audioUrl = uploaded.url;
        } catch (uploadErr) {
          if (isFirebaseBacked) {
            const msg =
              uploadErr instanceof Error
                ? `Voice upload failed: ${uploadErr.message}`
                : 'Audio upload failed. Check your connection and try again.';
            if (targetBizThread) {
              setBizError(msg);
            } else {
              setChatComposerError(msg);
            }
            return;
          }
          audioUrl = URL.createObjectURL(blob);
        }

        if (audioUrl) {
          if (targetBizThread) {
            await sendBusinessMessagePayload(formatVoiceNote(audioUrl, finalDuration));
          } else if (targetThread) {
            await dispatchMessageWithRetryQueue(
              targetThread,
              formatVoiceNote(audioUrl, finalDuration)
            );
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to send voice note.';
        if (targetBizThread) {
          setBizError(msg);
        } else {
          setChatComposerError(msg);
        }
      } finally {
        setIsRecordingVoice(false);
        setRecordingSeconds(0);
        setVoiceUploading(false);
        audioChunksRef.current = [];
        mediaRecorderRef.current = null;
      }
    };

    recorder.stop();
  };

  const handlePickCreator = async (creator: UserProfile) => {
    const thread = await onStartDirectThread(creator);
    setSelectedTarget({ kind: 'personal', id: thread.id });
    setMobileShowThread(true);
    setShowNewPicker(false);
    setDirectorySearch('');
    setOnlineOnlyFilter(false);
  };

  const handleStartDirectoryTarget = async (target: UnifiedDirectoryTarget) => {
    if (target.kind === 'personal') {
      if (selectedSenderIdentity.type === 'personal') {
        await handlePickCreator(target.user);
        return;
      }
      const senderBiz = knownBusinesses.find(
        (b) => b.id === selectedSenderIdentity.businessProfileId
      );
      if (!senderBiz) {
        await handlePickCreator(target.user);
        return;
      }
      const inquiryParams = {
        businessProfileId: senderBiz.id,
        businessName: senderBiz.displayName,
        businessAvatar: senderBiz.logoUrl,
        businessSlug: senderBiz.slug,
        businessOwnerUid: senderBiz.ownerUid,
        customerUid: target.user.uid,
        customerName: target.user.displayName,
        customerAvatar: target.user.avatarUrl,
        customerHandle: target.user.handle,
        customerType: 'personal' as const,
        actorUid: profile.uid,
      };
      const bThread = isFirebaseBacked
        ? await startOrOpenBusinessInquiry(inquiryParams)
        : startOrOpenLocalAutostartBusinessChat(profile, inquiryParams);
      setSelectedTarget({ kind: 'business', id: bThread.id });
      setMobileShowThread(true);
      setShowNewPicker(false);
      setDirectorySearch('');
      setOnlineOnlyFilter(false);
      return;
    }

    const targetBp = target.business;
    const isActingAsBusiness = selectedSenderIdentity.type === 'business';
    const senderBiz = isActingAsBusiness
      ? knownBusinesses.find((b) => b.id === selectedSenderIdentity.businessProfileId)
      : undefined;

    const inquiryParams = {
      businessProfileId: targetBp.id,
      businessName: targetBp.displayName,
      businessAvatar: targetBp.logoUrl,
      businessSlug: targetBp.slug,
      businessOwnerUid: targetBp.ownerUid,
      customerUid: senderBiz ? senderBiz.ownerUid : profile.uid,
      customerName: senderBiz ? senderBiz.displayName : profile.displayName,
      customerAvatar: senderBiz ? senderBiz.logoUrl : profile.avatarUrl,
      customerHandle: senderBiz ? senderBiz.slug : profile.handle,
      customerType: senderBiz ? ('business' as const) : ('personal' as const),
      customerBusinessProfileId: senderBiz ? senderBiz.id : undefined,
      actorUid: profile.uid,
    };

    const bThread = isFirebaseBacked
      ? await startOrOpenBusinessInquiry(inquiryParams)
      : startOrOpenLocalAutostartBusinessChat(profile, inquiryParams);

    setSelectedTarget({ kind: 'business', id: bThread.id });
    setMobileShowThread(true);
    setShowNewPicker(false);
    setDirectorySearch('');
    setOnlineOnlyFilter(false);
  };

  const toggleGroupParticipant = (uid: string) => {
    setGroupError(null);
    setSelectedGroupIds((prev) => {
      if (prev.includes(uid)) {
        return prev.filter((id) => id !== uid);
      }
      if (prev.length >= MAX_GROUP_MEMBERS - 1) {
        setGroupError(`Groups support up to ${MAX_GROUP_MEMBERS} total participants.`);
        return prev;
      }
      return [...prev, uid];
    });
  };

  const handleCreateGroup = async (e: FormEvent) => {
    e.preventDefault();
    setGroupError(null);
    setCreatingGroup(true);
    try {
      const created = await onCreateGroupThread(groupTitle, selectedGroupIds);
      setSelectedTarget({ kind: 'personal', id: created.id });
      setMobileShowThread(true);
      setGroupTitle('');
      setSelectedGroupIds([]);
      setDirectorySearch('');
      setOnlineOnlyFilter(false);
      setShowNewPicker(false);
      setPickerMode('direct');
    } catch (err) {
      setGroupError(
        err instanceof Error ? err.message : 'Could not create group chat.'
      );
    } finally {
      setCreatingGroup(false);
    }
  };

  const openFullUserDirectory = (mode: 'direct' | 'group') => {
    setPickerMode(mode);
    setGroupError(null);
    setShowNewPicker(true);
  };

  return (
    <section
      aria-label="Real-time messaging"
      data-testid="chat-fullscreen-container"
      className="w-full h-full flex-1 min-h-0 bg-white dark:bg-slate-900 grid grid-cols-1 md:grid-cols-12 overflow-hidden"
    >
      {/* Unified Conversation List */}
      <div
        className={`md:col-span-4 lg:col-span-3 min-h-0 h-full border-r border-slate-200 dark:border-slate-800 flex-col overflow-hidden ${
          mobileShowThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div
          data-testid="messenger-header"
          className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar
                src={
                  activeBusinessProfile
                    ? activeBusinessProfile.logoUrl
                    : profile.avatarUrl
                }
                name={
                  activeBusinessProfile
                    ? activeBusinessProfile.displayName
                    : profile.displayName
                }
                shape={activeBusinessProfile ? 'business' : 'circle'}
                size="sm"
              />
              <div className="min-w-0">
                <h1 className="font-display text-base font-bold truncate leading-tight">
                  Messages
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                  {activeBusinessProfile
                    ? `@${activeBusinessProfile.slug}`
                    : `@${profile.handle}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openFullUserDirectory('direct')}
                aria-label="New message"
                className="min-h-[38px] px-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>New</span>
              </button>
              {canUseGroupChatInMode(resolvedMode) && (
                <button
                  type="button"
                  onClick={() => openFullUserDirectory('group')}
                  aria-label="New group chat"
                  className="min-h-[38px] px-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 text-blue-600 dark:text-blue-400 text-xs font-semibold flex items-center gap-1.5 hover:bg-blue-100 dark:hover:bg-blue-900/60 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Group</span>
                </button>
              )}
            </div>
          </div>

          {/* Unified Conversation Search */}
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={threadSearch}
              onChange={(e) => setThreadSearch(e.target.value)}
              placeholder={
                isBusinessMode ? 'Search Page inbox...' : 'Search conversations...'
              }
              aria-label={
                isBusinessMode ? 'Search Page inbox' : 'Search conversations'
              }
              className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {!isBusinessMode && onlineCreators.length > 0 && (
            <div className="pt-0.5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Active now ({onlineCreators.length})
                </p>
                <button
                  type="button"
                  onClick={() => openFullUserDirectory('direct')}
                  className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Directory
                </button>
              </div>
              <div className="flex items-center gap-3 overflow-x-auto pb-0.5">
                {onlineCreators.map((person) => {
                  const firstName =
                    person.displayName.split(' ')[0] || person.displayName;
                  return (
                    <button
                      key={person.uid}
                      type="button"
                      onClick={() => handlePickCreator(person)}
                      aria-label={`Chat with ${person.displayName} (Online)`}
                      className="flex flex-col items-center gap-1 shrink-0 w-12 cursor-pointer group"
                    >
                      <Avatar
                        src={person.avatarUrl}
                        name={person.displayName}
                        size="sm"
                        online={true}
                      />
                      <span className="text-[11px] text-slate-600 dark:text-slate-300 truncate max-w-full group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        {firstName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div
          data-testid="unified-conversation-list"
          className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70"
        >
          {filteredUnifiedEntries.length === 0 ? (
            <div className="p-6 text-center space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {threadSearch.trim()
                  ? 'No conversations match that search.'
                  : isBusinessMode
                    ? 'No Page conversations yet.'
                    : 'No conversations yet.'}
              </p>
              <button
                type="button"
                onClick={() => openFullUserDirectory('direct')}
                className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isBusinessMode
                    ? 'Browse Business Directory'
                    : 'Browse People & Businesses'}
                </span>
              </button>
            </div>
          ) : (
            filteredUnifiedEntries.map((entry) => {
              const active = selectedEntry?.key === entry.key;
              const muted =
                entry.kind === 'personal' && mutedChatIds.includes(entry.threadId);
              return (
                <button
                  key={entry.key}
                  type="button"
                  data-testid={`conversation-row-${entry.threadId}`}
                  onClick={() => {
                    setSelectedTarget({ kind: entry.kind, id: entry.threadId });
                    setMobileShowThread(true);
                  }}
                  className={`w-full min-h-[72px] p-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-50/70 dark:bg-blue-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="relative shrink-0">
                    <Avatar
                      src={entry.displayAvatar}
                      name={entry.displayName}
                      shape={
                        entry.counterpartyType === 'business' ? 'business' : 'circle'
                      }
                      size="md"
                      online={entry.isOnline}
                    />
                    {entry.isGroup && (
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center border border-white dark:border-slate-900"
                      >
                        <Users className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold truncate flex items-center gap-1.5 min-w-0">
                        <span className="truncate">{entry.displayName}</span>
                        {entry.displayVerified && <VerifiedBadge size={13} />}
                        {entry.isUnread && (
                          <span
                            className="w-2 h-2 rounded-full bg-blue-600 shrink-0"
                            aria-label="Unread message"
                          />
                        )}
                        {muted && (
                          <BellOff
                            className="w-3 h-3 text-slate-400 shrink-0"
                            aria-label="Muted"
                          />
                        )}
                      </p>
                      <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                        {formatRelativeTime(entry.updatedAtMs)}
                      </span>
                    </div>
                    {(entry.displayHandle ||
                      entry.actingAsBusiness ||
                      entry.linkedProductTitle) && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {entry.displayHandle ? `@${entry.displayHandle}` : ''}
                        {entry.actingAsBusiness
                          ? `${entry.displayHandle ? ' · ' : ''}via @${entry.actingAsBusiness.slug}`
                          : ''}
                        {entry.linkedProductTitle
                          ? ` · ${entry.linkedProductTitle}`
                          : ''}
                      </p>
                    )}
                    <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                      {entry.isGroup && entry.memberCount ? (
                        <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400 mr-1.5">
                          {entry.memberCount} members ·
                        </span>
                      ) : null}
                      {entry.snippet}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Active Message Thread */}
      <div
        className={`md:col-span-8 lg:col-span-9 min-h-0 h-full flex-col overflow-hidden ${
          mobileShowThread ? 'flex' : 'hidden md:flex'
        }`}
      >
        {activeBizThread && activeBizPerspective ? (
          <>
            <div
              data-testid="active-thread-header"
              className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-white dark:bg-slate-900 shadow-sm"
            >
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Back to conversations"
                  className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <Avatar
                  src={activeBizPerspective.counterpartyAvatar}
                  name={activeBizPerspective.counterpartyName}
                  shape={
                    activeBizPerspective.counterpartyType === 'business'
                      ? 'business'
                      : 'circle'
                  }
                  size="md"
                  online={
                    activeBizPerspective.counterpartyType === 'personal' &&
                    Boolean(activeBizPerspective.counterpartyUid) &&
                    onlineUserIds.includes(activeBizPerspective.counterpartyUid!)
                  }
                />
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-semibold truncate flex items-center gap-1.5 min-w-0 text-slate-900 dark:text-white">
                    <span className="truncate">
                      {activeBizPerspective.counterpartyName}
                    </span>
                    {activeBizPerspective.counterpartyVerified && (
                      <VerifiedBadge size={14} />
                    )}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {activeBizPerspective.counterpartyHandle
                      ? `@${activeBizPerspective.counterpartyHandle}`
                      : ''}
                    {activeBizPerspective.actingAsBusiness
                      ? `${activeBizPerspective.counterpartyHandle ? ' · ' : ''}Replying as ${activeBizPerspective.actingAsBusiness.displayName} (@${activeBizPerspective.actingAsBusiness.slug})`
                      : ` · Status: ${activeBizThread.status}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeBizPerspective.viewerRole === 'business_staff' &&
                  activeBizPerspective.canReply && (
                    <label className="sr-only" htmlFor="biz-thread-status-select">
                      Conversation status
                    </label>
                  )}
                {activeBizPerspective.viewerRole === 'business_staff' &&
                  activeBizPerspective.canReply && (
                    <select
                      id="biz-thread-status-select"
                      aria-label="Conversation status"
                      value={activeBizThread.status}
                      onChange={async (e) => {
                        const nextStatus = e.target.value as BusinessChatStatus;
                        if (isFirebaseBacked) {
                          await updateBusinessChatMeta(activeBizThread.id, {
                            status: nextStatus,
                          });
                        } else {
                          updateLocalAutostartBusinessChatStatus(
                            profile,
                            activeBizThread.id,
                            nextStatus
                          );
                        }
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <option value="open">Open</option>
                      <option value="pending">Pending</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  )}

                {(!isBusinessMode ||
                  activeBizPerspective.counterpartyBusinessSlug ===
                    activeBusinessProfile?.slug) &&
                  activeBizPerspective.counterpartyType === 'business' &&
                  activeBizPerspective.counterpartyBusinessSlug &&
                  onOpenBusinessProfile && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenBusinessProfile(
                          activeBizPerspective.counterpartyBusinessSlug!
                        )
                      }
                      className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>View Business</span>
                    </button>
                  )}

                {!isBusinessMode &&
                  activeBizPerspective.counterpartyType === 'personal' &&
                  activeBizPerspective.counterpartyUid && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPublicProfile(activeBizPerspective.counterpartyUid!)
                      }
                      className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <span>View Profile</span>
                    </button>
                  )}

                {canDeleteBusinessChatThread(activeBizPerspective) && (
                  <button
                    type="button"
                    data-testid="biz-thread-delete-btn"
                    aria-label="Delete conversation"
                    title="Delete conversation"
                    onClick={() =>
                      setPendingBizDelete({
                        kind: 'thread',
                        thread: activeBizThread,
                      })
                    }
                    className="min-h-[36px] min-w-[36px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:border-rose-900 dark:hover:bg-rose-950/40 inline-flex items-center justify-center shrink-0 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {activeBizThread.linkedProductTitle && (
              <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {activeBizThread.linkedProductImage ? (
                    <img
                      src={activeBizThread.linkedProductImage}
                      alt={activeBizThread.linkedProductTitle}
                      className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-800 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-4 h-4 text-slate-500" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {activeBizThread.linkedProductTitle}
                    </p>
                    {activeBizThread.linkedProductPrice && (
                      <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                        {activeBizThread.linkedProductPrice}
                      </p>
                    )}
                  </div>
                </div>
                {!isBusinessMode && activeBizThread.linkedProductId && onOpenProduct && (
                  <button
                    type="button"
                    onClick={() => onOpenProduct(activeBizThread.linkedProductId!)}
                    className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:bg-white dark:hover:bg-slate-900 cursor-pointer shrink-0"
                  >
                    View Product
                  </button>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-white dark:bg-slate-900">
              {bizMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-xs text-slate-400 gap-2">
                  <Avatar
                    src={activeBizPerspective.counterpartyAvatar}
                    name={activeBizPerspective.counterpartyName}
                    shape={
                      activeBizPerspective.counterpartyType === 'business'
                        ? 'business'
                        : 'circle'
                    }
                    size="lg"
                  />
                  <p className="font-semibold text-slate-700 dark:text-slate-300">
                    {activeBizPerspective.counterpartyName}
                  </p>
                  <p>
                    Say hello to start your conversation with{' '}
                    {activeBizPerspective.counterpartyName}.
                  </p>
                </div>
              ) : (
                bizMessages.map((msg) => {
                  const canDeleteMsg = canDeleteBusinessChatMessage(
                    activeBizPerspective,
                    msg,
                    profile.uid
                  );
                  const isSystem = msg.senderType === 'system';
                  if (isSystem) {
                    return (
                      <div
                        key={msg.id}
                        className="group flex items-center justify-center gap-1.5 my-2"
                      >
                        <div className="max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300 text-center">
                          {msg.text}
                        </div>
                        {canDeleteMsg && (
                          <button
                            type="button"
                            data-testid="biz-msg-delete-btn"
                            aria-label="Delete message"
                            title="Delete message"
                            onClick={() =>
                              setPendingBizDelete({ kind: 'message', message: msg })
                            }
                            className="min-h-[28px] min-w-[28px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-950/40 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    );
                  }

                  const mine = msg.senderType === activeBizPerspective.side;
                  const displaySenderName = mine
                    ? activeBizPerspective.actingAsBusiness?.displayName ||
                      msg.senderName
                    : activeBizPerspective.counterpartyName;
                  const displaySenderAvatar = mine
                    ? activeBizPerspective.actingAsBusiness?.avatarUrl ||
                      msg.senderAvatar
                    : activeBizPerspective.counterpartyAvatar;

                  const deleteBtn = canDeleteMsg ? (
                    <button
                      type="button"
                      data-testid="biz-msg-delete-btn"
                      aria-label="Delete message"
                      title="Delete message"
                      onClick={() =>
                        setPendingBizDelete({ kind: 'message', message: msg })
                      }
                      className="min-h-[28px] min-w-[28px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-950/40 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition cursor-pointer shrink-0 self-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : null;

                  return (
                    <div
                      key={msg.id}
                      data-testid={mine ? 'biz-msg-outgoing' : 'biz-msg-incoming'}
                      className={`group flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`flex items-end gap-2 max-w-[85%] sm:max-w-[75%] ${
                          mine ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {mine && deleteBtn}
                        {!mine && (
                          <div className="w-7 shrink-0">
                            <Avatar
                              src={displaySenderAvatar}
                              name={displaySenderName}
                              shape={
                                activeBizPerspective.counterpartyType === 'business'
                                  ? 'business'
                                  : 'circle'
                              }
                              size="sm"
                            />
                          </div>
                        )}
                        <div
                          className={`rounded-2xl px-3.5 py-2 text-sm space-y-1.5 ${
                            mine
                              ? 'bg-blue-600 text-white rounded-br-xs'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-xs'
                          }`}
                        >
                          {!mine && (
                            <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                              {displaySenderName}
                            </p>
                          )}
                          {(() => {
                            const bizVoice = parseVoiceNote(msg.text);
                            const bizGif = parseGifMessage(msg.text);
                            const bizUrl = extractFirstUrl(msg.text);
                            if (bizVoice) {
                              return (
                                <VoiceNoteBubble
                                  url={bizVoice.url}
                                  durationSec={bizVoice.durationSec}
                                  mine={mine}
                                />
                              );
                            }
                            if (bizGif) {
                              return (
                                <GifBubble
                                  url={bizGif.url}
                                  caption={bizGif.caption}
                                  mine={mine}
                                />
                              );
                            }
                            return (
                              <div>
                                <p className="leading-relaxed break-words whitespace-pre-wrap">
                                  {msg.text}
                                </p>
                                {bizUrl && <ChatLinkCard url={bizUrl} mine={mine} />}
                              </div>
                            );
                          })()}
                          {msg.productAttachment && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenProduct?.(msg.productAttachment!.productId)
                              }
                              className={`w-full rounded-xl p-2 border flex items-center gap-2.5 text-left transition cursor-pointer ${
                                mine
                                  ? 'bg-blue-700/60 border-blue-500/40 text-white hover:bg-blue-700'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white'
                              }`}
                            >
                              {msg.productAttachment.imageUrl && (
                                <img
                                  src={msg.productAttachment.imageUrl}
                                  alt={msg.productAttachment.title}
                                  className="w-10 h-10 rounded-lg object-cover shrink-0"
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold truncate">
                                  {msg.productAttachment.title}
                                </p>
                                <p className="text-[11px] opacity-80 tabular-nums">
                                  {formatCurrencyCents(
                                    msg.productAttachment.priceCents,
                                    msg.productAttachment.currency
                                  )}
                                </p>
                              </div>
                            </button>
                          )}
                        </div>
                        {!mine && deleteBtn}
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 px-1 tabular-nums">
                        {mine && activeBizPerspective.actingAsBusiness
                          ? `Sent as ${activeBizPerspective.actingAsBusiness.displayName} · `
                          : ''}
                        {formatRelativeTime(msg.createdAtMs)}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={bizEndRef} />
            </div>

            {bizError && (
              <div
                role="alert"
                className="px-4 py-2 border-t border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300"
              >
                {bizError}
              </div>
            )}

            {activeBizPerspective.isReadOnlyViewer || !activeBizPerspective.canReply ? (
              <div
                role="status"
                className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                <span>
                  {activeBizPerspective.isReadOnlyViewer
                    ? `Read-only Viewer access for ${activeBizPerspective.actingAsBusiness?.displayName}. Ask an Owner or Admin for Editor access to reply.`
                    : 'You do not have permission to reply in this conversation.'}
                </span>
              </div>
            ) : (
              <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                {activeBizPerspective.actingAsBusiness && (
                  <div className="px-4 pt-2 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <Avatar
                      src={activeBizPerspective.actingAsBusiness.avatarUrl}
                      name={activeBizPerspective.actingAsBusiness.displayName}
                      shape="business"
                      size="xs"
                    />
                    <span className="truncate">
                      Replying as{' '}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {activeBizPerspective.actingAsBusiness.displayName}
                      </strong>{' '}
                      (@{activeBizPerspective.actingAsBusiness.slug})
                    </span>
                  </div>
                )}
                {isRecordingVoice ? (
                  <div className="p-3 flex items-center justify-between gap-3 bg-red-50/50 dark:bg-red-950/20">
                    <div className="flex items-center gap-2.5">
                      <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                      </span>
                      <span className="text-xs font-semibold text-red-600 dark:text-red-400 tabular-nums">
                        Recording {Math.floor(recordingSeconds / 60)}:
                        {(recordingSeconds % 60).toString().padStart(2, '0')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCancelVoiceRecording}
                        className="min-h-[38px] px-3 rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-100/60 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSendVoiceRecording}
                        disabled={voiceUploading}
                        className="min-h-[38px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{voiceUploading ? 'Uploading...' : 'Send Voice Note'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!bizDraft.trim() || sendingBizMessage) return;
                      const text = bizDraft.trim();
                      setBizDraft('');
                      const ok = await sendBusinessMessagePayload(text);
                      if (!ok) {
                        setBizDraft(text);
                      }
                    }}
                    className="p-3 flex items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setGifModalOpen(true)}
                      title="Send a GIF"
                      aria-label="Send a GIF"
                      className="min-h-[40px] min-w-[40px] rounded-full text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center font-bold text-xs tracking-wider transition cursor-pointer shrink-0"
                    >
                      GIF
                    </button>
                    {voiceNotesEnabled && (
                      <button
                        type="button"
                        onClick={handleStartVoiceRecording}
                        title="Record voice note"
                        aria-label="Record voice note"
                        className="min-h-[40px] min-w-[40px] rounded-full text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition cursor-pointer shrink-0"
                      >
                        <Mic className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                    <label htmlFor="biz-chat-input" className="sr-only">
                      Message {activeBizPerspective.counterpartyName}
                    </label>
                    <input
                      id="biz-chat-input"
                      type="text"
                      value={bizDraft}
                      onChange={(e) => setBizDraft(e.target.value)}
                      placeholder={
                        activeBizPerspective.actingAsBusiness
                          ? `Reply as ${activeBizPerspective.actingAsBusiness.displayName}...`
                          : `Message ${activeBizPerspective.counterpartyName}...`
                      }
                      maxLength={2000}
                      className="flex-1 min-h-[40px] px-4 rounded-full bg-slate-100 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 dark:text-slate-100 placeholder-slate-400"
                    />
                    <button
                      type="submit"
                      disabled={!bizDraft.trim() || sendingBizMessage}
                      aria-label="Send message"
                      className="min-h-[40px] min-w-[40px] rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white flex items-center justify-center cursor-pointer transition shrink-0"
                    >
                      <Send className="w-4 h-4 ml-0.5" aria-hidden="true" />
                    </button>
                  </form>
                )}
              </div>
            )}
          </>
        ) : activeThread ? (
          <>
            <div
              data-testid="active-thread-header"
              className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-white dark:bg-slate-900 shadow-sm"
            >
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Back to conversations"
                  className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowChatInfo(true)}
                  aria-label={`View information for ${activeThread.title}`}
                  className="flex items-center gap-3 min-w-0 text-left group cursor-pointer rounded-xl py-0.5 pr-2 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="relative shrink-0">
                    <Avatar
                      src={activeThread.partnerAvatar}
                      name={activeThread.title}
                      size="md"
                      online={Boolean(activeStatus?.isOnline)}
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-sm font-semibold truncate flex items-center gap-1.5 min-w-0 text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      <span className="truncate">{activeThread.title}</span>
                      {!activeThread.isGroup &&
                        activeThread.partnerUid &&
                        verifiedUidSet.has(activeThread.partnerUid) && (
                          <VerifiedBadge size={14} />
                        )}
                      {activeThreadMuted && (
                        <BellOff
                          className="w-3.5 h-3.5 text-slate-400 shrink-0"
                          aria-label="Notifications muted"
                        />
                      )}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {activeStatus?.isOnline ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                          Active now
                        </span>
                      ) : (
                        <span>
                          {activeStatus?.statusLabel ||
                            (activeThread.isGroup
                              ? `${activeThread.memberIds.length} members`
                              : activeThread.partnerHandle
                                ? `@${activeThread.partnerHandle}`
                                : activeThread.isParticipantResolved === false
                                  ? 'Resolving profile...'
                                  : 'Direct conversation')}
                        </span>
                      )}
                    </p>
                  </div>
                </button>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {activeThread.isGroup && (
                  <button
                    type="button"
                    onClick={() => setShowChatInfo(true)}
                    aria-label="Manage group participants"
                    className="min-h-[38px] w-[38px] rounded-full text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                {callsEnabled && (
                  <>
                    <button
                      type="button"
                      onClick={() => onStartCall(activeThread, true)}
                      aria-label="Start audio call"
                      className="min-h-[38px] w-[38px] rounded-full text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Phone className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartCall(activeThread, false)}
                      aria-label="Start video call"
                      className="min-h-[38px] w-[38px] rounded-full text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Video className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </>
                )}
                {onReportChat && (
                  <button
                    type="button"
                    onClick={() => {
                      setReportFeedback(null);
                      setReportReason('');
                      setShowReportModal(true);
                    }}
                    aria-label="Report conversation"
                    className="min-h-[38px] w-[38px] rounded-full text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Flag className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowChatInfo(true)}
                  aria-label="Chat information"
                  className="min-h-[38px] w-[38px] rounded-full text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Info className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <ChatInfoModal
              open={showChatInfo}
              thread={activeThread}
              profile={profile}
              messages={activeMessages}
              onlineUserIds={onlineUserIds}
              communityUsers={knownOtherUsers}
              isMuted={activeThreadMuted}
              pushEnabled={pushEnabled}
              onToggleMute={() => onToggleMuteChat(activeThread.id)}
              onEnablePush={onEnablePush}
              onAddParticipants={onAddParticipants}
              onRemoveParticipant={onRemoveParticipant}
              onRenameGroup={onRenameGroup}
              onPromoteAdmin={onPromoteAdmin}
              onClose={() => setShowChatInfo(false)}
              onOpenPublicProfile={onOpenPublicProfile}
            />

            {reportSuccessNotice && (
              <div
                role="status"
                className="px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-900 flex items-center justify-between gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300"
              >
                <span>{reportSuccessNotice}</span>
                <button
                  type="button"
                  onClick={() => setReportSuccessNotice(null)}
                  aria-label="Dismiss report notice"
                  className="text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-white dark:bg-slate-900">
              {activeMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-sm text-slate-400 gap-2">
                  <Avatar src={activeThread.partnerAvatar} name={activeThread.title} size="lg" />
                  <p className="font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5 max-w-full min-w-0">
                    <span className="truncate">{activeThread.title}</span>
                    {!activeThread.isGroup &&
                      activeThread.partnerUid &&
                      verifiedUidSet.has(activeThread.partnerUid) && (
                        <VerifiedBadge size={14} />
                      )}
                  </p>
                  <p className="text-xs text-slate-400">
                    Say hello to start the conversation!
                  </p>
                </div>
              ) : (
                activeMessages.map((msg, idx) => {
                  const mine = msg.senderId === profile.uid;
                  const nextMsg = activeMessages[idx + 1];
                  const isLastInGroup = !nextMsg || nextMsg.senderId !== msg.senderId;
                  const isLastMine =
                    mine &&
                    idx === activeMessages.map((m) => m.senderId).lastIndexOf(profile.uid);

                  const voiceData = parseVoiceNote(msg.text);
                  const gifData = parseGifMessage(msg.text);
                  const callData = parseCallMessage(msg.text);
                  const missedCallData = parseMissedCallMessage(msg.text);
                  const urlMatch =
                    !voiceData && !gifData && !callData && !missedCallData
                      ? extractFirstUrl(msg.text)
                      : null;

                  const liveSender =
                    msg.senderId === profile.uid
                      ? profile
                      : knownOtherUsers.find((u) => u.uid === msg.senderId);
                  const resolvedSenderName =
                    liveSender?.displayName ||
                    (!activeThread.isGroup &&
                    msg.senderId === activeThread.partnerUid &&
                    activeThread.isParticipantResolved
                      ? activeThread.title
                      : msg.senderName);
                  const resolvedSenderAvatar =
                    liveSender?.avatarUrl ??
                    (!activeThread.isGroup &&
                    msg.senderId === activeThread.partnerUid &&
                    activeThread.isParticipantResolved
                      ? activeThread.partnerAvatar
                      : msg.senderAvatar);

                  const canDeletePersonalMsg =
                    Boolean(onDeleteMessage) &&
                    canDeletePersonalChatMessage(activeThread, msg, profile.uid);

                  const personalDeleteBtn = canDeletePersonalMsg ? (
                    <button
                      type="button"
                      data-testid="personal-msg-delete-btn"
                      aria-label="Delete message"
                      title="Delete message"
                      onClick={() =>
                        setPendingBizDelete({
                          kind: 'personal_message',
                          thread: activeThread,
                          message: msg,
                        })
                      }
                      className="min-h-[28px] min-w-[28px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-950/40 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition cursor-pointer shrink-0 self-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : null;

                  return (
                    <div
                      key={msg.id}
                      data-testid={mine ? 'personal-msg-outgoing' : 'personal-msg-incoming'}
                      className={`group flex flex-col ${
                        mine ? 'items-end' : 'items-start'
                      } ${isLastInGroup ? 'mb-3' : 'mb-1'}`}
                    >
                      <div
                        className={`flex items-end gap-2 max-w-[85%] sm:max-w-[75%] ${
                          mine ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {mine && personalDeleteBtn}
                        {!mine && (
                          <div className="w-7 shrink-0">
                            {isLastInGroup ? (
                              <Avatar
                                src={resolvedSenderAvatar}
                                name={resolvedSenderName}
                                size="sm"
                              />
                            ) : (
                              <div className="w-7" />
                            )}
                          </div>
                        )}
                        <div
                          className={`rounded-2xl px-3.5 py-2 text-sm shadow-2xs ${
                            mine
                              ? 'bg-blue-600 text-white rounded-br-xs'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-xs'
                          }`}
                        >
                          {!mine && activeThread.isGroup && isLastInGroup && (
                            <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 mb-0.5 inline-flex items-center gap-1 max-w-full min-w-0">
                              <span className="truncate">{resolvedSenderName}</span>
                              {(liveSender?.isVerified ||
                                verifiedUidSet.has(msg.senderId)) && (
                                <VerifiedBadge size={11} />
                              )}
                            </p>
                          )}

                          {voiceData ? (
                            <VoiceNoteBubble
                              url={voiceData.url}
                              durationSec={voiceData.durationSec}
                              mine={mine}
                            />
                          ) : gifData ? (
                            <GifBubble
                              url={gifData.url}
                              caption={gifData.caption}
                              mine={mine}
                            />
                          ) : callData ? (
                            <CallBubble
                              isAudioOnly={callData.isAudioOnly}
                              title={callData.title}
                              mine={mine}
                              disabled={!callsEnabled}
                              onJoin={() =>
                                callsEnabled && onStartCall(activeThread, callData.isAudioOnly)
                              }
                            />
                          ) : missedCallData ? (
                            <MissedCallBubble
                              isAudioOnly={missedCallData.isAudioOnly}
                              title={missedCallData.title}
                              mine={mine}
                              disabled={!callsEnabled}
                              onCallBack={() =>
                                callsEnabled &&
                                onStartCall(activeThread, missedCallData.isAudioOnly)
                              }
                            />
                          ) : (
                            <div>
                              <p className="leading-relaxed break-words">{msg.text}</p>
                              {urlMatch && <ChatLinkCard url={urlMatch} mine={mine} />}
                            </div>
                          )}
                        </div>
                        {!mine && personalDeleteBtn}
                      </div>

                      {isLastMine && (() => {
                        const readStatus = resolveThreadReadStatus(
                          msg,
                          profile.uid,
                          activeReadReceipts
                        );
                        return (
                          <div className="flex items-center justify-end gap-1 mt-1 px-1 text-[11px] text-slate-400">
                            {readStatus.seen ? (
                              <div className="flex items-center gap-1.5" title="Seen">
                                <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400">
                                  Seen
                                </span>
                                <div className="w-3.5 h-3.5 rounded-full overflow-hidden ring-1 ring-blue-500/40 shrink-0 bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[8px] font-bold text-slate-700 dark:text-slate-200">
                                  {activeThread.partnerAvatar ? (
                                    <img
                                      src={activeThread.partnerAvatar}
                                      alt={activeThread.title}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <span>
                                      {(activeThread.title.trim()[0] || '?').toUpperCase()}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1" title="Delivered">
                                <span className="text-[10px]">Delivered</span>
                                <CheckCheck className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })
              )}

              {activeFailedMessages.map((failed) => (
                <div key={failed.id} className="flex flex-col items-end mb-2">
                  <div className="rounded-2xl rounded-br-xs px-3.5 py-2 text-sm bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-900 dark:text-red-100 max-w-[85%] sm:max-w-[75%] space-y-1.5">
                    <p className="leading-relaxed break-words">
                      {formatLastMessageSnippet(failed.text)}
                    </p>
                    <div className="flex items-center justify-end gap-2 text-[11px]">
                      <span className="text-red-600 dark:text-red-400 font-medium">
                        Failed to send
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          dispatchMessageWithRetryQueue(
                            activeThread,
                            failed.text,
                            failed.id
                          )
                        }
                        className="font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFailedMessages((prev) =>
                            prev.filter((item) => item.id !== failed.id)
                          )
                        }
                        aria-label="Dismiss failed message"
                        className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {activeTypingUids.length > 0 && (
                <div
                  data-testid="live-typing-indicator"
                  className="flex items-end gap-2 mb-2 animate-in fade-in duration-200"
                >
                  <Avatar
                    src={activeThread.partnerAvatar}
                    name={activeThread.title}
                    size="sm"
                  />
                  <div className="bg-slate-100 dark:bg-slate-800 rounded-2xl rounded-bl-xs px-3.5 py-2.5 flex items-center gap-1.5 shadow-2xs">
                    <span className="sr-only">{activeThread.title} is typing</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce" />
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {chatComposerError && (
              <div
                role="alert"
                className="px-3.5 py-2 border-t border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{chatComposerError}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setChatComposerError(null)}
                  aria-label="Dismiss error"
                  className="min-h-[28px] min-w-[28px] flex items-center justify-center rounded-lg hover:bg-red-100 dark:hover:bg-red-900/50 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {isRecordingVoice ? (
              <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-red-50/50 dark:bg-red-950/20 animate-in slide-in-from-bottom-2 duration-150">
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                  </span>
                  <span className="text-xs font-semibold text-red-600 dark:text-red-400 tabular-nums">
                    Recording {Math.floor(recordingSeconds / 60)}:
                    {(recordingSeconds % 60).toString().padStart(2, '0')}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                    · Speak into your microphone
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCancelVoiceRecording}
                    className="min-h-[40px] px-3.5 rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-100/60 dark:hover:bg-red-950/50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Cancel</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSendVoiceRecording}
                    disabled={voiceUploading}
                    className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition shadow-sm"
                  >
                    <Send className="w-4 h-4" />
                    <span>{voiceUploading ? 'Uploading...' : 'Send Voice Note'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSend}
                className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() => setGifModalOpen(true)}
                  title="Send a GIF"
                  aria-label="Send a GIF"
                  className="min-h-[40px] min-w-[40px] rounded-full text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center font-bold text-xs tracking-wider transition cursor-pointer"
                >
                  GIF
                </button>

                {voiceNotesEnabled && (
                  <button
                    type="button"
                    onClick={handleStartVoiceRecording}
                    title="Record Voice Note"
                    aria-label="Record voice note"
                    className="min-h-[40px] min-w-[40px] rounded-full text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
                  >
                    <Mic className="w-5 h-5" />
                  </button>
                )}

                <label htmlFor="chat-message-input" className="sr-only">
                  Type a message
                </label>
                <input
                  id="chat-message-input"
                  type="text"
                  value={draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  onBlur={() => stopTypingEmission(activeThread)}
                  placeholder={`Message ${activeThread.title}...`}
                  maxLength={1000}
                  className="flex-1 min-h-[40px] px-4 rounded-full bg-slate-100 dark:bg-slate-800 border-none text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 dark:text-slate-100 placeholder-slate-400"
                />

                <button
                  type="submit"
                  disabled={!draft.trim() || sendingMessage}
                  aria-label="Send message"
                  className="min-h-[40px] min-w-[40px] rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white flex items-center justify-center cursor-pointer transition shadow-sm"
                >
                  <Send className="w-4 h-4 ml-0.5" aria-hidden="true" />
                </button>
              </form>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8 text-center text-slate-500">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <MessageSquare className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                {isBusinessMode
                  ? `${activeBusinessProfile?.displayName || 'Page'} Inbox`
                  : 'Start a conversation or live room'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1">
                {isBusinessMode
                  ? 'Respond to customer inquiries or contact another Business Page directly from your Page workspace.'
                  : 'Browse people and businesses to start a conversation or group, or launch an instant audio or video call room.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => openFullUserDirectory('direct')}
                className="min-h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isBusinessMode
                    ? 'Browse Business Directory'
                    : 'Browse People & Businesses'}
                </span>
              </button>
              {!isBusinessMode && callsEnabled && (
                <>
                  <button
                    type="button"
                    onClick={() => onStartInstantCall('Studio Video Call', false)}
                    className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Video className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span>Start Video Room</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartInstantCall('Studio Audio Call', true)}
                    className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Audio Room</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Full-Screen Unified Directory & Group Builder Overlay */}
      {showNewPicker && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Messaging directory"
          data-testid="chat-user-list-fullscreen"
          className="fixed inset-0 z-50 h-[100dvh] w-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col overflow-hidden"
        >
          <header className="h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-white dark:bg-slate-950">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setShowNewPicker(false);
                  setGroupError(null);
                }}
                aria-label="Back to messages"
                className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl flex items-center justify-center gap-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                <span className="hidden sm:inline text-xs font-semibold">
                  Messages
                </span>
              </button>
              <div className="min-w-0">
                <h2 className="font-display text-base sm:text-lg font-bold truncate">
                  {pickerMode === 'group'
                    ? 'New Group Chat'
                    : isBusinessMode
                      ? 'Business Directory'
                      : 'People & Businesses'}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                  {pickerMode === 'group'
                    ? `${otherCreators.length} members · ${onlineCreators.length} online now`
                    : isBusinessMode
                      ? `${directoryTargets.length} verified & active business pages`
                      : `${directoryTargets.length} available profiles · ${onlineCreators.length} online now`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canUseGroupChatInMode(resolvedMode) && (
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setPickerMode('direct');
                      setGroupError(null);
                    }}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      pickerMode === 'direct'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    Direct Message
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPickerMode('group');
                      setGroupError(null);
                    }}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      pickerMode === 'group'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    New Group
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowNewPicker(false);
                  setGroupError(null);
                }}
                aria-label="Close messaging directory"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Search, Sender Identity & Group Name Controls */}
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 shrink-0">
            <div className="max-w-6xl mx-auto w-full space-y-3">
              {pickerMode === 'direct' && senderIdentityOptions.length > 1 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Send message as:
                  </span>
                  {senderIdentityOptions.map((opt) => {
                    const isSelected = selectedSenderIdentity.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedSenderIdentityId(opt.id)}
                        aria-pressed={isSelected}
                        className={`min-h-[36px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <Avatar
                          src={opt.avatarUrl}
                          name={opt.displayName}
                          shape={opt.type === 'business' ? 'business' : 'circle'}
                          size="xs"
                        />
                        <span>
                          {opt.displayName}{' '}
                          <span className="opacity-75 font-normal">
                            (@{opt.type === 'business' ? opt.slug : opt.handle})
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={directorySearch}
                    onChange={(e) => setDirectorySearch(e.target.value)}
                    placeholder={
                      pickerMode === 'group'
                        ? 'Search people by name, @handle, city, or bio...'
                        : isBusinessMode
                          ? 'Search business pages by name, @slug, or category...'
                          : 'Search people or businesses by name, @handle, or category...'
                    }
                    aria-label="Search messaging directory"
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                {!isBusinessMode && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setOnlineOnlyFilter(false)}
                      aria-pressed={!onlineOnlyFilter}
                      className={`min-h-[46px] px-4 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                        !onlineOnlyFilter
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnlineOnlyFilter(true)}
                      aria-pressed={onlineOnlyFilter}
                      className={`min-h-[46px] px-4 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                        onlineOnlyFilter
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Online ({onlineCreators.length})
                    </button>
                  </div>
                )}
              </div>

              {pickerMode === 'group' && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                  <div className="flex-1">
                    <label htmlFor="new-group-title" className="sr-only">
                      Group name
                    </label>
                    <input
                      id="new-group-title"
                      type="text"
                      value={groupTitle}
                      onChange={(e) => setGroupTitle(e.target.value)}
                      placeholder="Group name (e.g., Studio Design Crit)"
                      maxLength={80}
                      className="w-full min-h-[46px] px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                    Select participants ({selectedGroupIds.length + 1}/
                    {MAX_GROUP_MEMBERS})
                  </p>
                </div>
              )}

              {groupError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-red-600 dark:text-red-400"
                >
                  {groupError}
                </p>
              )}
            </div>
          </div>

          {/* Full-Screen Responsive Directory Grid */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="max-w-6xl mx-auto w-full">
              {pickerMode === 'group' ? (
                filteredGroupUsers.length === 0 ? (
                  <div className="py-16 text-center space-y-2">
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {directorySearch.trim() || onlineOnlyFilter
                        ? 'No matching members found.'
                        : 'No other members available yet.'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Try clearing your search or switching back to all members.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {filteredGroupUsers.map((creator) => {
                      const online = isUserOnline(creator.uid, onlineUserIds);
                      const selected = selectedGroupIds.includes(creator.uid);
                      return (
                        <button
                          key={creator.uid}
                          type="button"
                          onClick={() => toggleGroupParticipant(creator.uid)}
                          aria-pressed={selected}
                          className={`p-4 rounded-2xl border text-left flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                            selected
                              ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 dark:border-blue-500'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <Avatar
                              src={creator.avatarUrl}
                              name={creator.displayName}
                              size="md"
                              online={online}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-1 max-w-full min-w-0">
                                <span className="truncate">{creator.displayName}</span>
                                {creator.isVerified && <VerifiedBadge size={13} />}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                @{creator.handle}
                                {online ? ' · Online' : ''}
                              </p>
                              {creator.bio && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1.5">
                                  {creator.bio}
                                </p>
                              )}
                            </div>
                          </div>
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border mt-0.5 ${
                              selected
                                ? 'bg-blue-600 border-blue-600 text-white'
                                : 'border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {selected && <Check className="w-4 h-4" aria-hidden="true" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )
              ) : directoryTargets.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {directorySearch.trim() || onlineOnlyFilter
                      ? 'No matching people or businesses found.'
                      : 'No people or businesses available yet.'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Try clearing your search or switching back to all profiles.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {directoryTargets.map((target) => (
                    <div
                      key={target.key}
                      className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-3.5"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <Avatar
                          src={target.avatarUrl}
                          name={target.displayName}
                          shape={target.kind === 'business' ? 'business' : 'circle'}
                          size="lg"
                          online={target.online}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-1 max-w-full min-w-0">
                            <span className="truncate">{target.displayName}</span>
                            {target.verified && <VerifiedBadge size={13} />}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            @{target.handle} ·{' '}
                            {target.kind === 'business' ? (
                              <span>{target.category || 'Business'}</span>
                            ) : (
                              <span
                                className={
                                  target.online
                                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                    : ''
                                }
                              >
                                {target.online ? 'Online' : 'Personal'}
                              </span>
                            )}
                          </p>
                          {target.location && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 mt-1 truncate max-w-full">
                              <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span className="truncate">{target.location}</span>
                            </p>
                          )}
                          {target.bio && (
                            <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-1.5">
                              {target.bio}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => handleStartDirectoryTarget(target)}
                          className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Message</span>
                        </button>
                        {target.kind === 'business' && onOpenBusinessProfile ? (
                          <button
                            type="button"
                            onClick={() => {
                              setShowNewPicker(false);
                              onOpenBusinessProfile(target.business.slug);
                            }}
                            className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                          >
                            Storefront
                          </button>
                        ) : target.kind === 'personal' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setShowNewPicker(false);
                              onOpenPublicProfile(target.user.uid);
                            }}
                            className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                          >
                            Profile
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {pickerMode === 'group' && (
            <form
              onSubmit={handleCreateGroup}
              className="shrink-0 px-4 sm:px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex items-center justify-between gap-3"
            >
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                {selectedGroupIds.length} member
                {selectedGroupIds.length === 1 ? '' : 's'} selected
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewPicker(false);
                    setGroupError(null);
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingGroup}
                  className="min-h-[44px] px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>{creatingGroup ? 'Creating...' : 'Create Group'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <GifPickerModal
        open={gifModalOpen}
        onClose={() => setGifModalOpen(false)}
        onSelectGif={handleSelectChatGif}
      />

      {showReportModal && activeThread && onReportChat && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report conversation"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!reportReason.trim()) {
                setReportFeedback('Please describe the reason for your report.');
                return;
              }
              setReportSubmitting(true);
              setReportFeedback(null);
              try {
                await onReportChat(activeThread, reportCategory, reportReason.trim());
                setShowReportModal(false);
                setReportReason('');
                setChatComposerError(null);
                setReportSuccessNotice(
                  'Conversation report submitted to Looma moderation.'
                );
              } catch (err) {
                setReportFeedback(
                  err instanceof Error ? err.message : 'Unable to submit report right now.'
                );
              } finally {
                setReportSubmitting(false);
              }
            }}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <Flag className="w-4 h-4" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Report Conversation
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close report dialog"
                onClick={() => setShowReportModal(false)}
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reporting{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {activeThread.title}
              </strong>{' '}
              sends thread metadata to Looma trust moderators.
            </p>

            {reportFeedback && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300"
              >
                {reportFeedback}
              </div>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Category
              </span>
              <select
                value={reportCategory}
                onChange={(e) => setReportCategory(e.target.value as ReportCategory)}
                className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white"
              >
                <option value="harassment">Harassment or Abuse</option>
                <option value="spam">Spam or Scam</option>
                <option value="nudity">Inappropriate Media</option>
                <option value="misinformation">Impersonation or Misinformation</option>
                <option value="other">Other Safety Issue</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Details for Moderators
              </span>
              <textarea
                rows={3}
                required
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe what happened in this conversation..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reportSubmitting}
                className="min-h-[40px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {reportSubmitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}

      {pendingBizDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="biz-delete-modal-title"
          data-testid="biz-delete-confirm-modal"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <h2
                  id="biz-delete-modal-title"
                  className="font-display text-base font-bold text-slate-900 dark:text-white"
                >
                  {pendingBizDelete.kind === 'thread'
                    ? 'Delete Conversation?'
                    : 'Delete Message?'}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close delete dialog"
                disabled={deletingBizAction}
                onClick={() => setPendingBizDelete(null)}
                className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {pendingBizDelete.kind === 'message' ||
            pendingBizDelete.kind === 'personal_message' ? (
              <div className="space-y-2">
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pendingBizDelete.kind === 'message'
                    ? 'This permanently deletes the message from this business conversation for all participants.'
                    : 'This permanently deletes the message from this conversation for all participants.'}
                </p>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-700 dark:text-slate-300 line-clamp-3 break-words">
                  {pendingBizDelete.kind === 'personal_message'
                    ? formatLastMessageSnippet(pendingBizDelete.message.text)
                    : pendingBizDelete.message.text}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                This permanently deletes the conversation with{' '}
                <strong className="text-slate-900 dark:text-white">
                  {activeBizPerspective?.counterpartyName ||
                    pendingBizDelete.thread.customerName}
                </strong>{' '}
                and all of its messages. This action cannot be undone.
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deletingBizAction}
                onClick={() => setPendingBizDelete(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="biz-delete-confirm-btn"
                disabled={deletingBizAction}
                onClick={() => {
                  void handleConfirmBizDelete();
                }}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {deletingBizAction
                  ? 'Deleting...'
                  : pendingBizDelete.kind === 'thread'
                    ? 'Delete Conversation'
                    : 'Delete Message'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

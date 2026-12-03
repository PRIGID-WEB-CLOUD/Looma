import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Megaphone,
  Package,
  Settings,
  ShoppingBag,
  Users,
} from 'lucide-react';
import type {
  BusinessMembershipRole,
  BusinessProfile,
  BusinessWorkspaceSection,
} from '../../types/business';
import type { BusinessChatThread } from '../../types/businessChat';
import type { MarketplaceOrder } from '../../types/marketplace';
import type {
  Post,
  PostCategory,
  PostComment,
  ThemeMode,
  UserProfile,
} from '../../types/social';
import {
  launchCommerceDashboardSso,
  provisionCommerceStoreForBusiness,
} from '../../services/businessProfiles';
import { subscribeUnifiedBusinessChatsForUser } from '../../services/businessChat';
import { subscribeLocalAutostartBusinessChats } from '../../services/localAutostartBusiness';
import { BusinessBrandPostsView } from './BusinessBrandPostsView';
import { BusinessCatalogView } from './BusinessCatalogView';
import { BusinessDashboardView } from './BusinessDashboardView';
import { BusinessOrdersView } from './BusinessOrdersView';
import { BusinessSettingsView } from './BusinessSettingsView';
import { BusinessTeamView } from './BusinessTeamView';

interface BusinessWorkspaceViewProps {
  businessProfile: BusinessProfile;
  role: BusinessMembershipRole;
  currentProfile: UserProfile;
  theme: ThemeMode;
  section: BusinessWorkspaceSection;
  isFirebaseBacked: boolean;
  posts: Post[];
  commentsByPost: Record<string, PostComment[]>;
  likedPostIds: string[];
  bookmarkedPostIds: string[];
  categories: string[];
  onSelectSection: (section: BusinessWorkspaceSection) => void;
  onOpenInbox: (threadId?: string) => void;
  onMessageCustomerFromOrder: (order: MarketplaceOrder) => Promise<void> | void;
  onOpenPublicBusinessPage: () => void;
  onCreateBrandPost: () => void;
  onEditBusinessProfile: (bp: BusinessProfile) => void;
  onOpenProduct: (productId: string) => void;
  onToggleLike: (post: Post) => void;
  onToggleBookmark: (postId: string) => void;
  onAddComment: (post: Post, text: string) => Promise<void>;
  onUpdatePost: (
    post: Post,
    updates: { caption: string; category: PostCategory }
  ) => Promise<void>;
  onDeletePost: (post: Post) => Promise<void>;
  onDeleteComment: (post: Post, commentId: string) => Promise<void>;
  onShareToStory: (post: Post) => Promise<unknown> | void;
  onSelectHashtag: (tag: string) => void;
  onMentionClick: (handle: string) => void;
  onOpenComments?: (post: Post) => void;
  onSubmitVerificationRequest: (
    bp: BusinessProfile,
    reason: string,
    links: string[],
    documentUrls?: string[]
  ) => Promise<{ ok: boolean; error?: string }>;
  onResubmitVerificationRequest: (
    requestId: string,
    reason: string,
    links: string[],
    documentUrls?: string[]
  ) => Promise<{ ok: boolean; error?: string }>;
}

const SECTION_TABS: Array<{
  id: BusinessWorkspaceSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'posts', label: 'Brand Posts', icon: Megaphone },
  { id: 'catalog', label: 'Catalog', icon: ShoppingBag },
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'settings', label: 'Page Settings', icon: Settings },
];

export function BusinessWorkspaceView({
  businessProfile,
  role,
  currentProfile,
  theme,
  section,
  isFirebaseBacked,
  posts,
  commentsByPost,
  likedPostIds,
  bookmarkedPostIds,
  categories,
  onSelectSection,
  onOpenInbox,
  onMessageCustomerFromOrder,
  onOpenPublicBusinessPage,
  onCreateBrandPost,
  onEditBusinessProfile,
  onOpenProduct,
  onToggleLike,
  onToggleBookmark,
  onAddComment,
  onUpdatePost,
  onDeletePost,
  onDeleteComment,
  onShareToStory,
  onSelectHashtag,
  onMentionClick,
  onOpenComments,
  onSubmitVerificationRequest,
  onResubmitVerificationRequest,
}: BusinessWorkspaceViewProps) {
  const [liveBizProfile, setLiveBizProfile] = useState<BusinessProfile>(businessProfile);
  const [inboxThreads, setInboxThreads] = useState<BusinessChatThread[]>([]);
  const [portalBusy, setPortalBusy] = useState(false);

  useEffect(() => {
    setLiveBizProfile(businessProfile);
  }, [businessProfile]);

  useEffect(() => {
    if (!currentProfile.uid || !businessProfile.id) {
      setInboxThreads([]);
      return;
    }
    const filterByPage = (all: BusinessChatThread[]) =>
      all.filter((t) => t.businessProfileId === businessProfile.id);

    if (isFirebaseBacked) {
      return subscribeUnifiedBusinessChatsForUser(currentProfile.uid, (items) =>
        setInboxThreads(filterByPage(items))
      );
    }
    return subscribeLocalAutostartBusinessChats(currentProfile, (items) =>
      setInboxThreads(filterByPage(items))
    );
  }, [businessProfile.id, currentProfile, isFirebaseBacked]);

  const handleLaunchSellerPortal = async () => {
    if (portalBusy) return;
    setPortalBusy(true);
    try {
      if (!liveBizProfile.commerceStoreId) {
        const res = await provisionCommerceStoreForBusiness(liveBizProfile.id);
        setLiveBizProfile((prev) => ({
          ...prev,
          commerceStoreId: res.storeId,
          commerceStoreSlug: res.storeSlug,
        }));
      }
      await launchCommerceDashboardSso(liveBizProfile.id);
    } catch (err) {
      console.warn('[BusinessWorkspaceView] Failed to open portal via SSO, redirecting directly to /seller/:', err);
      if (typeof window !== 'undefined') {
        window.location.assign(`/seller/?businessProfileId=${encodeURIComponent(liveBizProfile.id)}`);
      }
    } finally {
      setPortalBusy(false);
    }
  };

  return (
    <section
      aria-label={`${liveBizProfile.displayName} Workspace`}
      data-testid="business-workspace-view"
      className="space-y-5"
    >
      {/* Section Tabs (for tablet/mobile or quick top switching) */}
      <div
        role="tablist"
        aria-label="Business workspace sections"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden"
      >
        {SECTION_TABS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectSection(item.id)}
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {section === 'dashboard' && (
        <BusinessDashboardView
          businessProfile={liveBizProfile}
          role={role}
          viewerUid={currentProfile.uid}
          posts={posts}
          inboxThreads={inboxThreads}
          portalBusy={portalBusy}
          onSelectSection={(nextSection, threadId) => {
            if (nextSection === 'inbox') {
              onOpenInbox(threadId);
              return;
            }
            onSelectSection(nextSection);
          }}
          onCreateBrandPost={onCreateBrandPost}
          onLaunchSellerPortal={handleLaunchSellerPortal}
          onOpenPublicBusinessPage={onOpenPublicBusinessPage}
        />
      )}

      {section === 'posts' && (
        <BusinessBrandPostsView
          businessProfile={liveBizProfile}
          role={role}
          currentUserId={currentProfile.uid}
          posts={posts}
          commentsByPost={commentsByPost}
          likedPostIds={likedPostIds}
          bookmarkedPostIds={bookmarkedPostIds}
          shareThreads={[]}
          categories={categories}
          onCreateBrandPost={onCreateBrandPost}
          onToggleLike={onToggleLike}
          onToggleBookmark={onToggleBookmark}
          onAddComment={onAddComment}
          onUpdatePost={onUpdatePost}
          onDeletePost={onDeletePost}
          onDeleteComment={onDeleteComment}
          onShareToStory={onShareToStory}
          onShareToChat={async () => {}}
          onSelectHashtag={onSelectHashtag}
          onMentionClick={onMentionClick}
          onOpenComments={onOpenComments}
        />
      )}

      {section === 'catalog' && (
        <BusinessCatalogView
          businessProfile={liveBizProfile}
          role={role}
          viewerUid={currentProfile.uid}
          onOpenProduct={onOpenProduct}
          onStoreProvisioned={(storeId, storeSlug) =>
            setLiveBizProfile((prev) => ({
              ...prev,
              commerceStoreId: storeId,
              commerceStoreSlug: storeSlug,
            }))
          }
        />
      )}

      {section === 'orders' && (
        <BusinessOrdersView
          businessProfile={liveBizProfile}
          role={role}
          viewerUid={currentProfile.uid}
          onMessageCustomer={onMessageCustomerFromOrder}
          onActivateStorefront={() => onSelectSection('catalog')}
        />
      )}

      {section === 'team' && (
        <BusinessTeamView
          businessProfile={liveBizProfile}
          role={role}
          viewerUid={currentProfile.uid}
        />
      )}

      {section === 'settings' && (
        <BusinessSettingsView
          businessProfile={liveBizProfile}
          role={role}
          viewerUid={currentProfile.uid}
          theme={theme}
          onEditBusinessProfile={onEditBusinessProfile}
          onSubmitVerificationRequest={onSubmitVerificationRequest}
          onResubmitVerificationRequest={onResubmitVerificationRequest}
          onStoreProvisioned={(storeId, storeSlug) =>
            setLiveBizProfile((prev) => ({
              ...prev,
              commerceStoreId: storeId,
              commerceStoreSlug: storeSlug,
            }))
          }
        />
      )}
    </section>
  );
}

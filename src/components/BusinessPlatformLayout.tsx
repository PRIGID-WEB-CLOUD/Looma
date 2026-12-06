import type { ReactNode } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  LogOut,
  MessageSquare,
  Moon,
  ShoppingBag,
  Sun,
} from 'lucide-react';
import type {
  BusinessMembershipRole,
  BusinessProfile,
} from '../types/business';
import type { TabId, ThemeMode, UserProfile } from '../types/social';
import { prefetchTab } from '../utils/routePrefetch';
import { Avatar } from './Avatar';
import { BusinessSwitcherMenu } from './BusinessSwitcherMenu';
import { MobileBottomNav } from './MobileBottomNav';
import { PWAInstallButton } from './PWAInstallButton';
import { TopBar } from './TopBar';
import { VerifiedBadge } from './VerifiedBadge';

interface BusinessPlatformLayoutProps {
  profile: UserProfile;
  businessProfile: BusinessProfile;
  role: BusinessMembershipRole;
  activeTab: TabId;
  unreadBusinessNotifications: number;
  unreadBusinessChats: number;
  theme: ThemeMode;
  searchQuery: string;
  maintenanceMode: boolean;
  onSelectTab: (tab: TabId) => void;
  onLogoClick: () => void;
  onSearchChange: (query: string) => void;
  onSearchFocus?: () => void;
  onSearchSubmit: (query: string) => void;
  onToggleTheme: () => void;
  onCreateBusiness: () => void;
  onLogout: () => void;
  rightRail?: ReactNode;
  children: ReactNode;
}

export function BusinessPlatformLayout({
  profile,
  businessProfile,
  role,
  activeTab,
  unreadBusinessNotifications,
  unreadBusinessChats,
  theme,
  searchQuery,
  maintenanceMode,
  onSelectTab,
  onLogoClick,
  onSearchChange,
  onSearchFocus,
  onSearchSubmit,
  onToggleTheme,
  onCreateBusiness,
  onLogout,
  rightRail,
  children,
}: BusinessPlatformLayoutProps) {
  const isMessagesFullScreen = activeTab === 'messages';
  const isCommentsFullScreen = activeTab === 'post-comments';
  const isViewportLockedFullScreen =
    isMessagesFullScreen || isCommentsFullScreen;
  const isMarketplaceFullScreen =
    activeTab === 'marketplace' || activeTab === 'product-detail';
  const isFullWidthStage = activeTab === 'search';
  const hideWorkspaceRail =
    isViewportLockedFullScreen || isMarketplaceFullScreen || isFullWidthStage;

  return (
    <div
      data-platform-mode="business"
      data-active-profile-id={businessProfile.id}
      className={
        isViewportLockedFullScreen
          ? 'h-[100dvh] overflow-hidden flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors looma-stage-enter'
          : 'min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20 md:pb-10 transition-colors looma-stage-enter'
      }
    >
      <TopBar
        activeTab={activeTab === 'business-profile' ? 'profile' : activeTab}
        onSelectTab={onSelectTab}
        unreadNotifications={unreadBusinessNotifications}
        unreadMessages={unreadBusinessChats}
        onLogoClick={onLogoClick}
        rightSlot={
          <BusinessSwitcherMenu
            profile={profile}
            align="right"
            onCreateBusiness={onCreateBusiness}
          />
        }
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        onSearchFocus={onSearchFocus}
        onSearchSubmit={onSearchSubmit}
      />

      {maintenanceMode && (
        <div className="max-w-7xl w-full mx-auto px-4 md:px-6 pt-3.5 shrink-0">
          <div
            role="status"
            data-testid="workspace-maintenance-banner"
            className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2.5"
          >
            <AlertTriangle
              className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium">
              Scheduled maintenance mode is active. Posting and order sync availability may be limited.
            </span>
          </div>
        </div>
      )}

      <main
        className={
          isViewportLockedFullScreen
            ? 'flex-1 min-h-0 w-full flex flex-col overflow-hidden'
            : isMarketplaceFullScreen || isFullWidthStage
              ? 'w-full flex-1 min-w-0'
              : 'max-w-7xl mx-auto px-4 md:px-6 pt-5 md:pt-7 flex items-start gap-6'
        }
      >
        {!hideWorkspaceRail && (
          <aside
            aria-label="Business profile navigation"
            className="hidden lg:flex lg:w-64 shrink-0 flex-col gap-4 sticky top-23"
          >
            <div
              data-testid="business-rail-identity-card"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onMouseEnter={() => prefetchTab('profile')}
                  onFocus={() => prefetchTab('profile')}
                  onClick={() => onSelectTab('profile')}
                  className="flex items-center gap-3 text-left cursor-pointer group min-w-0 flex-1"
                >
                  <Avatar
                    src={businessProfile.logoUrl}
                    name={businessProfile.displayName}
                    shape="business"
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 inline-flex items-center gap-1.5 max-w-full">
                      <span className="truncate">{businessProfile.displayName}</span>
                      {businessProfile.verified && <VerifiedBadge size={14} />}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      @{businessProfile.slug}
                    </p>
                  </div>
                </button>

                <BusinessSwitcherMenu
                  profile={profile}
                  align="left"
                  onCreateBusiness={onCreateBusiness}
                />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs tabular-nums">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {businessProfile.followersCount}
                  </span>{' '}
                  <span className="text-slate-500 dark:text-slate-400">
                    Followers
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                  {role}
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-1.5">
              <button
                type="button"
                onClick={onToggleTheme}
                className="w-full min-h-[42px] px-3 rounded-xl flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Moon className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                </span>
                <span className="text-slate-400 capitalize">{theme}</span>
              </button>

              <button
                type="button"
                onMouseEnter={() => prefetchTab('notifications')}
                onFocus={() => prefetchTab('notifications')}
                onClick={() => onSelectTab('notifications')}
                className={`w-full min-h-[42px] px-3 rounded-xl flex items-center justify-between text-xs font-medium transition-colors cursor-pointer tabular-nums ${
                  activeTab === 'notifications'
                    ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  <span>Activity</span>
                </span>
                <span className="text-blue-600 dark:text-blue-400 font-semibold">
                  {unreadBusinessNotifications > 0
                    ? `${unreadBusinessNotifications} new`
                    : 'Quiet'}
                </span>
              </button>

              <button
                type="button"
                onMouseEnter={() => prefetchTab('messages')}
                onFocus={() => prefetchTab('messages')}
                onClick={() => onSelectTab('messages')}
                className="w-full min-h-[42px] px-3 rounded-xl flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer tabular-nums"
              >
                <span className="flex items-center gap-2.5">
                  <MessageSquare className="w-4 h-4" aria-hidden="true" />
                  <span>Page Inbox</span>
                </span>
                <span className="text-blue-600 dark:text-blue-400 font-semibold">
                  {unreadBusinessChats > 0 ? `${unreadBusinessChats} unread` : 'Open'}
                </span>
              </button>

              <button
                type="button"
                onMouseEnter={() => prefetchTab('marketplace')}
                onFocus={() => prefetchTab('marketplace')}
                onClick={() => onSelectTab('marketplace')}
                className="w-full min-h-[42px] px-3 rounded-xl flex items-center justify-between text-xs font-medium transition-colors cursor-pointer text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <span className="flex items-center gap-2.5">
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>Marketplace</span>
                </span>
                <span className="text-slate-400">Shop</span>
              </button>

              <button
                type="button"
                onMouseEnter={() => prefetchTab('profile')}
                onFocus={() => prefetchTab('profile')}
                onClick={() => onSelectTab('profile')}
                className={`w-full min-h-[42px] px-3 rounded-xl flex items-center justify-between text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'profile' || activeTab === 'business-profile'
                    ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Building2 className="w-4 h-4" aria-hidden="true" />
                  <span>Business Page</span>
                </span>
                <span className="text-slate-400 truncate max-w-[85px]">
                  @{businessProfile.slug}
                </span>
              </button>

              <PWAInstallButton />

              <button
                type="button"
                onClick={onLogout}
                className="w-full min-h-[42px] px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Log Out</span>
              </button>
            </div>
          </aside>
        )}

        <div
          className={
            isViewportLockedFullScreen
              ? 'w-full flex-1 min-h-0 flex flex-col pb-14 md:pb-0'
              : isMarketplaceFullScreen || isFullWidthStage
                ? 'w-full flex-1 min-w-0'
                : 'flex-1 min-w-0 max-w-2xl mx-auto lg:mx-0'
          }
        >
          {children}
        </div>

        {!hideWorkspaceRail && rightRail}
      </main>

      <MobileBottomNav
        activeTab={activeTab === 'business-profile' ? 'profile' : activeTab}
        onSelectTab={onSelectTab}
        unreadNotifications={unreadBusinessNotifications}
        unreadMessages={unreadBusinessChats}
        activeAvatarUrl={businessProfile.logoUrl}
        activeDisplayName={businessProfile.displayName}
      />
    </div>
  );
}

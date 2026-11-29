import { lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { AuthProvider } from "@/contexts/AuthContext";
import AdminGuard from "@/components/AdminGuard";

const AdminDashboardPage = lazy(() => import("@/pages/admin/AdminDashboardPage"));
const AdminCatalogPage = lazy(() => import("@/pages/admin/AdminCatalogPage"));
const AdminOrdersPage = lazy(() => import("@/pages/admin/AdminOrdersPage"));
const AdminProductEditorPage = lazy(() => import("@/pages/admin/AdminProductEditorPage"));
const AdminAnalyticsPage = lazy(() => import("@/pages/admin/AdminAnalyticsPage"));
const AdminCustomersPage = lazy(() => import("@/pages/admin/AdminCustomersPage"));
const AdminCategoriesPage = lazy(() => import("@/pages/admin/AdminCategoriesPage"));
const AdminChannelHubPage = lazy(() => import("@/pages/admin/AdminChannelHubPage"));
const AdminFacebookPage = lazy(() => import("@/pages/admin/AdminFacebookPage"));
const AdminInstagramPage = lazy(() => import("@/pages/admin/AdminInstagramPage"));
const AdminMetaCommercePage = lazy(() => import("@/pages/admin/AdminMetaCommercePage"));
const AdminMetaAdsPage = lazy(() => import("@/pages/admin/AdminMetaAdsPage"));
const AdminMetaBusinessPage = lazy(() => import("@/pages/admin/AdminMetaBusinessPage"));
const AdminTwitterPage = lazy(() => import("@/pages/admin/AdminTwitterPage"));
const AdminWhatsAppPage = lazy(() => import("@/pages/admin/AdminWhatsAppPage"));
const AdminSocialAnalyticsPage = lazy(() => import("@/pages/admin/AdminSocialAnalyticsPage"));
const AdminBlogPage = lazy(() => import("@/pages/admin/AdminBlogPage"));
const AdminBlogEditorPage = lazy(() => import("@/pages/admin/AdminBlogEditorPage"));
const AdminMediaPage = lazy(() => import("@/pages/admin/AdminMediaPage"));
const AdminNewsletterPage = lazy(() => import("@/pages/admin/AdminNewsletterPage"));
const AdminSettingsPage = lazy(() => import("@/pages/admin/AdminSettingsPage"));
const AdminTeamPage = lazy(() => import("@/pages/admin/AdminTeamPage"));
const AdminLoginPage = lazy(() => import("@/pages/admin/AdminLoginPage"));
const AdminRegisterPage = lazy(() => import("@/pages/admin/AdminRegisterPage"));
const AdminAcceptInvitePage = lazy(() => import("@/pages/admin/AdminAcceptInvitePage"));
const AdminCouponsPage = lazy(() => import("@/pages/admin/AdminCouponsPage"));
const AdminProvidersPage = lazy(() => import("@/pages/admin/AdminProvidersPage"));
const AdminGoogleWorkspacePage = lazy(() => import("@/pages/admin/AdminGoogleWorkspacePage"));
const AdminAppStorePage = lazy(() => import("@/pages/admin/AdminAppStorePage"));
const AdminTikTokPage = lazy(() => import("@/pages/admin/AdminTikTokPage"));
const AdminPinterestPage = lazy(() => import("@/pages/admin/AdminPinterestPage"));
const AdminChatPage = lazy(() => import("@/pages/admin/AdminChatPage"));
const AdminShowroomsPage = lazy(() => import("@/pages/admin/AdminShowroomsPage"));
const AdminNotificationsPage = lazy(() => import("@/pages/admin/AdminNotificationsPage"));
const AdminSsoPage = lazy(() => import("@/pages/admin/AdminSsoPage"));

const queryClient = new QueryClient();

function PageFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Switch>
        <Route path="/sso" component={() => <AdminSsoPage />} />
        <Route path="/seller/sso" component={() => <AdminSsoPage />} />
        <Route path="/login" component={() => <AdminLoginPage />} />
        <Route path="/register" component={() => <AdminRegisterPage />} />
        <Route path="/accept-invite" component={() => <AdminAcceptInvitePage />} />
        <Route path="/" component={() => <AdminGuard><AdminDashboardPage /></AdminGuard>} />
        <Route path="/dashboard" component={() => <AdminGuard><AdminDashboardPage /></AdminGuard>} />
        <Route path="/catalog" component={() => <AdminGuard><AdminCatalogPage /></AdminGuard>} />
        <Route path="/categories" component={() => <AdminGuard><AdminCategoriesPage /></AdminGuard>} />
        <Route path="/orders" component={() => <AdminGuard><AdminOrdersPage /></AdminGuard>} />
        <Route path="/products/new" component={() => <AdminGuard><AdminProductEditorPage /></AdminGuard>} />
        <Route path="/products/edit" component={() => <AdminGuard><AdminProductEditorPage /></AdminGuard>} />
        <Route path="/products/edit/:id" component={() => <AdminGuard><AdminProductEditorPage /></AdminGuard>} />
        <Route path="/products/:id/edit" component={() => <AdminGuard><AdminProductEditorPage /></AdminGuard>} />
        <Route path="/seller/products/new" component={() => <AdminGuard><AdminProductEditorPage /></AdminGuard>} />
        <Route path="/seller/products/edit" component={() => <AdminGuard><AdminProductEditorPage /></AdminGuard>} />
        <Route path="/seller/products/edit/:id" component={() => <AdminGuard><AdminProductEditorPage /></AdminGuard>} />
        <Route path="/seller/products/:id/edit" component={() => <AdminGuard><AdminProductEditorPage /></AdminGuard>} />
        <Route path="/seller/catalog" component={() => <AdminGuard><AdminCatalogPage /></AdminGuard>} />
        <Route path="/seller/dashboard" component={() => <AdminGuard><AdminDashboardPage /></AdminGuard>} />
        <Route path="/customers" component={() => <AdminGuard><AdminCustomersPage /></AdminGuard>} />
        <Route path="/chat" component={() => <AdminGuard><AdminChatPage /></AdminGuard>} />
        <Route path="/seller/chat" component={() => <AdminGuard><AdminChatPage /></AdminGuard>} />
        <Route path="/analytics" component={() => <AdminGuard><AdminAnalyticsPage /></AdminGuard>} />
        <Route path="/channels" component={() => <AdminGuard><AdminChannelHubPage /></AdminGuard>} />
        <Route path="/seller/channels" component={() => <AdminGuard><AdminChannelHubPage /></AdminGuard>} />
        <Route path="/channels/tiktok" component={() => <AdminGuard><AdminTikTokPage /></AdminGuard>} />
        <Route path="/seller/channels/tiktok" component={() => <AdminGuard><AdminTikTokPage /></AdminGuard>} />
        <Route path="/channels/pinterest" component={() => <AdminGuard><AdminPinterestPage /></AdminGuard>} />
        <Route path="/seller/channels/pinterest" component={() => <AdminGuard><AdminPinterestPage /></AdminGuard>} />
        <Route path="/calendar" component={() => <AdminGuard><AdminGoogleWorkspacePage /></AdminGuard>} />
        <Route path="/seller/calendar" component={() => <AdminGuard><AdminGoogleWorkspacePage /></AdminGuard>} />
        <Route path="/channels/google-workspace" component={() => <AdminGuard><AdminGoogleWorkspacePage /></AdminGuard>} />
        <Route path="/google-workspace" component={() => <AdminGuard><AdminGoogleWorkspacePage /></AdminGuard>} />
        <Route path="/seller/google-workspace" component={() => <AdminGuard><AdminGoogleWorkspacePage /></AdminGuard>} />
        <Route path="/seller/channels/google-workspace" component={() => <AdminGuard><AdminGoogleWorkspacePage /></AdminGuard>} />
        <Route path="/channels/facebook" component={() => <AdminGuard><AdminFacebookPage /></AdminGuard>} />
        <Route path="/seller/channels/facebook" component={() => <AdminGuard><AdminFacebookPage /></AdminGuard>} />
        <Route path="/channels/instagram" component={() => <AdminGuard><AdminInstagramPage /></AdminGuard>} />
        <Route path="/seller/channels/instagram" component={() => <AdminGuard><AdminInstagramPage /></AdminGuard>} />
        <Route path="/channels/meta-commerce" component={() => <AdminGuard><AdminMetaCommercePage /></AdminGuard>} />
        <Route path="/seller/channels/meta-commerce" component={() => <AdminGuard><AdminMetaCommercePage /></AdminGuard>} />
        <Route path="/channels/meta-business" component={() => <AdminGuard><AdminMetaBusinessPage /></AdminGuard>} />
        <Route path="/seller/channels/meta-business" component={() => <AdminGuard><AdminMetaBusinessPage /></AdminGuard>} />
        <Route path="/channels/meta-ads" component={() => <AdminGuard><AdminMetaAdsPage /></AdminGuard>} />
        <Route path="/seller/channels/meta-ads" component={() => <AdminGuard><AdminMetaAdsPage /></AdminGuard>} />
        <Route path="/channels/whatsapp" component={() => <AdminGuard><AdminWhatsAppPage /></AdminGuard>} />
        <Route path="/seller/channels/whatsapp" component={() => <AdminGuard><AdminWhatsAppPage /></AdminGuard>} />
        <Route path="/channels/twitter" component={() => <AdminGuard><AdminTwitterPage /></AdminGuard>} />
        <Route path="/seller/channels/twitter" component={() => <AdminGuard><AdminTwitterPage /></AdminGuard>} />
        <Route path="/channels/analytics" component={() => <AdminGuard><AdminSocialAnalyticsPage /></AdminGuard>} />
        <Route path="/seller/channels/analytics" component={() => <AdminGuard><AdminSocialAnalyticsPage /></AdminGuard>} />
        <Route path="/blog" component={() => <AdminGuard><AdminBlogPage /></AdminGuard>} />
        <Route path="/blog/new" component={() => <AdminGuard><AdminBlogEditorPage /></AdminGuard>} />
        <Route path="/blog/edit" component={() => <AdminGuard><AdminBlogEditorPage /></AdminGuard>} />
        <Route path="/blog/edit/:id" component={() => <AdminGuard><AdminBlogEditorPage /></AdminGuard>} />
        <Route path="/blog/:id/edit" component={() => <AdminGuard><AdminBlogEditorPage /></AdminGuard>} />
        <Route path="/seller/blog/new" component={() => <AdminGuard><AdminBlogEditorPage /></AdminGuard>} />
        <Route path="/seller/blog/edit" component={() => <AdminGuard><AdminBlogEditorPage /></AdminGuard>} />
        <Route path="/seller/blog/edit/:id" component={() => <AdminGuard><AdminBlogEditorPage /></AdminGuard>} />
        <Route path="/media" component={() => <AdminGuard><AdminMediaPage /></AdminGuard>} />
        <Route path="/newsletter" component={() => <AdminGuard><AdminNewsletterPage /></AdminGuard>} />
        <Route path="/settings" component={() => <AdminGuard><AdminSettingsPage /></AdminGuard>} />
        <Route path="/team" component={() => <AdminGuard><AdminTeamPage /></AdminGuard>} />
        <Route path="/coupons" component={() => <AdminGuard><AdminCouponsPage /></AdminGuard>} />
        <Route path="/showrooms" component={() => <AdminGuard><AdminShowroomsPage /></AdminGuard>} />
        <Route path="/seller/showrooms" component={() => <AdminGuard><AdminShowroomsPage /></AdminGuard>} />
        <Route path="/providers" component={() => <AdminGuard><AdminProvidersPage /></AdminGuard>} />
        <Route path="/seller/providers" component={() => <AdminGuard><AdminProvidersPage /></AdminGuard>} />
        <Route path="/appstore" component={() => <AdminGuard><AdminAppStorePage /></AdminGuard>} />
        <Route path="/seller/appstore" component={() => <AdminGuard><AdminAppStorePage /></AdminGuard>} />
        <Route path="/notifications" component={() => <AdminGuard><AdminNotificationsPage /></AdminGuard>} />
        <Route path="/seller/notifications" component={() => <AdminGuard><AdminNotificationsPage /></AdminGuard>} />
        <Route component={() => <AdminGuard><AdminDashboardPage /></AdminGuard>} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <CurrencyProvider>
            <WouterRouter base="/seller">
              <div className="min-h-screen flex flex-col bg-white font-sans antialiased text-slate-900 selection:bg-slate-900 selection:text-white">
                <Router />
              </div>
            </WouterRouter>
            <Toaster />
          </CurrencyProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

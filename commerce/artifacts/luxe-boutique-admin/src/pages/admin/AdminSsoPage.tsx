import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useAuth, type User } from "@/contexts/AuthContext";
import {
  getLoomaMarketplaceUrl,
  getLoomaProfileUrl,
  getLoomaWorkspaceUrl,
} from "@/lib/loomaUrl";
import {
  Building2,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  Store,
} from "lucide-react";

export default function AdminSsoPage() {
  const [, navigate] = useLocation();
  const { user, refetch, completeSsoSession } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const startedRef = useRef(false);
  const initialCodeRef = useRef<string | null>(null);

  const workspaceUrl = getLoomaWorkspaceUrl();
  const profileUrl = getLoomaProfileUrl();
  const marketplaceUrl = getLoomaMarketplaceUrl();
  const relaunchUrl = workspaceUrl || profileUrl;

  // Cache query code immediately on component initialization
  if (initialCodeRef.current === null && typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search || "");
    initialCodeRef.current = (params.get("code") || "").trim();
  }

  // If user is already authenticated with a valid merchant role, redirect immediately
  useEffect(() => {
    if (user) {
      const role = (user.role || "").toUpperCase();
      const hasAdminRole = ["BUSINESS", "BUSINESS_OWNER", "PLATFORM_ADMIN"].includes(role);
      const hasTeamAccess = Boolean(user.teamRole) || role === "PLATFORM_ADMIN";
      if (hasAdminRole && hasTeamAccess) {
        navigate("/", { replace: true });
      }
    }
  }, [user, navigate]);

  const handleManualSessionCheck = async () => {
    setIsRetrying(true);
    setError(null);
    setErrorDetail(null);
    try {
      const activeUser = await refetch();
      if (activeUser) {
        const role = (activeUser.role || "").toUpperCase();
        const hasAdminRole = ["BUSINESS", "BUSINESS_OWNER", "PLATFORM_ADMIN"].includes(role);
        const hasTeamAccess = Boolean(activeUser.teamRole) || role === "PLATFORM_ADMIN";
        if (hasAdminRole && hasTeamAccess) {
          navigate("/", { replace: true });
          return;
        }
      }
      setError("No active verified merchant session found.");
      setErrorDetail("Please launch the Seller Portal from your Looma Business Profile to generate a fresh authorization code.");
    } catch {
      setError("Unable to verify session with Commerce server.");
      setErrorDetail("Please check your network connection and try again.");
    } finally {
      setIsRetrying(false);
    }
  };

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const code = (initialCodeRef.current || "").trim();

    (async () => {
      // 1. If code is absent from URL, verify whether an existing valid session is already active
      if (!code) {
        try {
          const verifiedUser = await refetch();
          if (verifiedUser) {
            const role = (verifiedUser.role || "").toUpperCase();
            const hasAdminRole = ["BUSINESS", "BUSINESS_OWNER", "PLATFORM_ADMIN"].includes(role);
            const hasTeamAccess = Boolean(verifiedUser.teamRole) || role === "PLATFORM_ADMIN";
            if (hasAdminRole && hasTeamAccess) {
              navigate("/", { replace: true });
              return;
            }
          }
        } catch {
          // Fall through to show helpful missing code screen
        }

        setError("Authorization code is required to access the Seller Portal.");
        setErrorDetail(
          "Looma uses one-time, 60-second SSO codes. Please open your Looma Business Profile and click 'Launch Seller Portal'."
        );
        return;
      }

      // 2. Exchange code with Commerce API upstream
      try {
        const res = await fetch("/api/auth/looma/exchange", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });

        let payload: {
          ok?: boolean;
          sessionToken?: string;
          user?: User;
          error?: string;
          message?: string;
        } = {};

        let rawText = "";
        try {
          rawText = await res.text();
          payload = JSON.parse(rawText);
        } catch {
          // Response body was not JSON (e.g. gateway error or HTML)
        }

        if (!res.ok || !payload.ok) {
          let failureReason = payload.error || payload.message;
          let detail = "";

          if (res.status === 401) {
            failureReason = "This one-time authorization code has expired or was already used.";
            detail =
              "For security, Looma Seller Portal authorization codes expire after 60 seconds and cannot be reused. Please relaunch from your Business Profile.";
          } else if (res.status === 403) {
            failureReason = payload.error || "Target merchant store is unavailable or suspended.";
            detail = "Please contact Looma Marketplace support or verify your Business Profile status.";
          } else if (res.status === 429) {
            failureReason = "Too many authorization attempts. Please wait a moment.";
            detail = "Rate limit reached. Please wait 60 seconds before requesting a new authorization code.";
          } else if (res.status >= 500) {
            failureReason = "Commerce API service is temporarily unreachable.";
            detail = `Upstream returned HTTP ${res.status}. Please wait a moment and relaunch from your Business Profile.`;
          } else if (!failureReason) {
            failureReason = "Unable to verify Looma Seller Portal authorization.";
            detail = rawText.slice(0, 160) || "The Commerce server rejected the authorization code.";
          }

          setError(failureReason);
          setErrorDetail(detail);
          return;
        }

        // Clean up code from browser history once successfully consumed
        try {
          window.history.replaceState({}, document.title, "/seller/sso");
        } catch {
          // Ignore history errors in sandboxed iframes
        }

        if (payload.user) {
          completeSsoSession(payload.user, payload.sessionToken);
        }

        const verifiedUser = await refetch();
        const activeUser = verifiedUser || payload.user || null;
        const role = (activeUser?.role || "").toUpperCase();
        const hasTeamAccess = Boolean(activeUser?.teamRole) || role === "PLATFORM_ADMIN";
        if (!activeUser || !["BUSINESS", "BUSINESS_OWNER", "PLATFORM_ADMIN"].includes(role) || !hasTeamAccess) {
          setError("Merchant session could not be verified.");
          setErrorDetail(
            "Your authorization succeeded, but your account lacks active merchant privileges. Please verify your team role on Looma."
          );
          return;
        }

        navigate("/", { replace: true });
      } catch (err) {
        setError("Network error while connecting to the Merchant Seller Portal.");
        setErrorDetail(
          err instanceof Error
            ? err.message
            : "Could not reach the authorization server. Please check your internet connection."
        );
      }
    })();
  }, [completeSsoSession, navigate, refetch]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6 font-[Manrope]">
      <div className="max-w-md w-full rounded-3xl border border-slate-800 bg-slate-900/95 p-6 sm:p-8 shadow-2xl space-y-6 text-center">
        {error ? (
          <>
            {/* Error Icon */}
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto shadow-lg shadow-rose-950/40">
              <ShieldAlert className="w-7 h-7" aria-hidden="true" />
            </div>

            {/* Error Heading */}
            <div className="space-y-1.5">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                Seller Portal Authorization Failed
              </h1>
              <p className="text-sm font-medium text-rose-300/90 leading-snug">
                {error}
              </p>
              {errorDetail && (
                <p className="text-xs text-slate-400 leading-relaxed pt-1">
                  {errorDetail}
                </p>
              )}
            </div>

            {/* Guidance Box */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-left space-y-2.5 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-emerald-400">
                <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>How to connect your Seller Portal</span>
              </div>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-400 pl-0.5">
                <li>Return to your Looma account and switch to your <strong className="text-slate-200">Business Profile</strong>.</li>
                <li>Click <strong className="text-emerald-400">Launch Seller Portal</strong> to generate a fresh, secure SSO code.</li>
                <li>Your merchant workspace will automatically load and authenticate.</li>
              </ol>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-1">
              {relaunchUrl ? (
                <a
                  href={relaunchUrl}
                  className="w-full min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-emerald-950/50"
                >
                  <Building2 className="w-4 h-4" aria-hidden="true" />
                  <span>Return to Business Profile & Relaunch</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              ) : (
                <a
                  href="/seller/login"
                  className="w-full min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-emerald-950/50"
                >
                  <Store className="w-4 h-4" aria-hidden="true" />
                  <span>Portal Sign-In Guidance</span>
                </a>
              )}

              <button
                type="button"
                onClick={handleManualSessionCheck}
                disabled={isRetrying}
                className="w-full min-h-[40px] px-4 rounded-xl border border-slate-800 hover:bg-slate-800/60 text-slate-300 hover:text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? "animate-spin" : ""}`} aria-hidden="true" />
                <span>{isRetrying ? "Checking session…" : "Check Existing Session / Go to Dashboard"}</span>
              </button>

              {marketplaceUrl && (
                <a
                  href={marketplaceUrl}
                  className="w-full min-h-[40px] px-4 rounded-xl border border-slate-800/80 hover:bg-slate-800/40 text-slate-400 hover:text-slate-200 text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Looma Marketplace</span>
                </a>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="w-12 h-12 border-3 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto shadow-lg shadow-emerald-950/40" />
            <div className="space-y-2">
              <h1 className="font-display text-xl font-bold text-white tracking-tight">
                Authorizing Merchant Workspace
              </h1>
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
                Verifying your Looma Business Profile permissions and establishing a secure merchant session…
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

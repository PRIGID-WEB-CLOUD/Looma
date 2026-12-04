import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Fr as Building2, Ir as require_react, Mr as RefreshCw, Nr as ExternalLink, Or as Store, jr as ShieldAlert, kr as ShoppingBag } from "./vendor-icons-Ysi-2o-0.js";
import { o as useLocation } from "./vendor-react-B2HafUQq.js";
import { n as useAuth } from "./index-ClQ3VOks.js";
import { i as getLoomaWorkspaceUrl, n as getLoomaMarketplaceUrl, r as getLoomaProfileUrl } from "./loomaUrl-SiDZFaHW.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminSsoPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminSsoPage() {
	const [, navigate] = useLocation();
	const { user, refetch, completeSsoSession } = useAuth();
	const [error, setError] = (0, import_react.useState)(null);
	const [errorDetail, setErrorDetail] = (0, import_react.useState)(null);
	const [isRetrying, setIsRetrying] = (0, import_react.useState)(false);
	const startedRef = (0, import_react.useRef)(false);
	const initialCodeRef = (0, import_react.useRef)(null);
	const workspaceUrl = getLoomaWorkspaceUrl();
	const profileUrl = getLoomaProfileUrl();
	const marketplaceUrl = getLoomaMarketplaceUrl();
	const relaunchUrl = workspaceUrl || profileUrl;
	if (initialCodeRef.current === null && typeof window !== "undefined") initialCodeRef.current = (new URLSearchParams(window.location.search || "").get("code") || "").trim();
	(0, import_react.useEffect)(() => {
		if (user) {
			const role = (user.role || "").toUpperCase();
			const hasAdminRole = [
				"BUSINESS",
				"BUSINESS_OWNER",
				"PLATFORM_ADMIN"
			].includes(role);
			const hasTeamAccess = Boolean(user.teamRole) || role === "PLATFORM_ADMIN";
			if (hasAdminRole && hasTeamAccess) navigate("/", { replace: true });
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
				const hasAdminRole = [
					"BUSINESS",
					"BUSINESS_OWNER",
					"PLATFORM_ADMIN"
				].includes(role);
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
	(0, import_react.useEffect)(() => {
		if (startedRef.current) return;
		startedRef.current = true;
		const code = (initialCodeRef.current || "").trim();
		(async () => {
			if (!code) {
				try {
					const verifiedUser = await refetch();
					if (verifiedUser) {
						const role = (verifiedUser.role || "").toUpperCase();
						const hasAdminRole = [
							"BUSINESS",
							"BUSINESS_OWNER",
							"PLATFORM_ADMIN"
						].includes(role);
						const hasTeamAccess = Boolean(verifiedUser.teamRole) || role === "PLATFORM_ADMIN";
						if (hasAdminRole && hasTeamAccess) {
							navigate("/", { replace: true });
							return;
						}
					}
				} catch {}
				setError("Authorization code is required to access the Seller Portal.");
				setErrorDetail("Looma uses one-time, 60-second SSO codes. Please open your Looma Business Profile and click 'Launch Seller Portal'.");
				return;
			}
			try {
				const res = await fetch("/api/auth/looma/exchange", {
					method: "POST",
					credentials: "include",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ code })
				});
				let payload = {};
				let rawText = "";
				try {
					rawText = await res.text();
					payload = JSON.parse(rawText);
				} catch {}
				if (!res.ok || !payload.ok) {
					let failureReason = payload.error || payload.message;
					let detail = "";
					if (res.status === 401) {
						failureReason = "This one-time authorization code has expired or was already used.";
						detail = "For security, Looma Seller Portal authorization codes expire after 60 seconds and cannot be reused. Please relaunch from your Business Profile.";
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
				try {
					window.history.replaceState({}, document.title, "/seller/sso");
				} catch {}
				if (payload.user) completeSsoSession(payload.user, payload.sessionToken);
				const activeUser = await refetch() || payload.user || null;
				const role = (activeUser?.role || "").toUpperCase();
				const hasTeamAccess = Boolean(activeUser?.teamRole) || role === "PLATFORM_ADMIN";
				if (!activeUser || ![
					"BUSINESS",
					"BUSINESS_OWNER",
					"PLATFORM_ADMIN"
				].includes(role) || !hasTeamAccess) {
					setError("Merchant session could not be verified.");
					setErrorDetail("Your authorization succeeded, but your account lacks active merchant privileges. Please verify your team role on Looma.");
					return;
				}
				navigate("/", { replace: true });
			} catch (err) {
				setError("Network error while connecting to the Merchant Seller Portal.");
				setErrorDetail(err instanceof Error ? err.message : "Could not reach the authorization server. Please check your internet connection.");
			}
		})();
	}, [
		completeSsoSession,
		navigate,
		refetch
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6 font-[Manrope]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "max-w-md w-full rounded-3xl border border-slate-800 bg-slate-900/95 p-6 sm:p-8 shadow-2xl space-y-6 text-center",
			children: error ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto shadow-lg shadow-rose-950/40",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, {
						className: "w-7 h-7",
						"aria-hidden": "true"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-display text-xl sm:text-2xl font-bold text-white tracking-tight",
							children: "Seller Portal Authorization Failed"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium text-rose-300/90 leading-snug",
							children: error
						}),
						errorDetail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-400 leading-relaxed pt-1",
							children: errorDetail
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-left space-y-2.5 text-xs text-slate-300",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 font-semibold text-emerald-400",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, {
							className: "w-4 h-4 shrink-0",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "How to connect your Seller Portal" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
						className: "list-decimal list-inside space-y-1.5 text-slate-400 pl-0.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								"Return to your Looma account and switch to your ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-slate-200",
									children: "Business Profile"
								}),
								"."
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								"Click ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-emerald-400",
									children: "Launch Seller Portal"
								}),
								" to generate a fresh, secure SSO code."
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Your merchant workspace will automatically load and authenticate." })
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2.5 pt-1",
					children: [
						relaunchUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: relaunchUrl,
							className: "w-full min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-emerald-950/50",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, {
									className: "w-4 h-4",
									"aria-hidden": "true"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Return to Business Profile & Relaunch" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
									className: "w-3.5 h-3.5",
									"aria-hidden": "true"
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: "/seller/login",
							className: "w-full min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-emerald-950/50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Portal Sign-In Guidance" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleManualSessionCheck,
							disabled: isRetrying,
							className: "w-full min-h-[40px] px-4 rounded-xl border border-slate-800 hover:bg-slate-800/60 text-slate-300 hover:text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
								className: `w-3.5 h-3.5 ${isRetrying ? "animate-spin" : ""}`,
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isRetrying ? "Checking session…" : "Check Existing Session / Go to Dashboard" })]
						}),
						marketplaceUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: marketplaceUrl,
							className: "w-full min-h-[40px] px-4 rounded-xl border border-slate-800/80 hover:bg-slate-800/40 text-slate-400 hover:text-slate-200 text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingBag, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Looma Marketplace" })]
						})
					]
				})
			] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-12 h-12 border-3 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto shadow-lg shadow-emerald-950/40" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-xl font-bold text-white tracking-tight",
					children: "Authorizing Merchant Workspace"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-400 leading-relaxed max-w-sm mx-auto",
					children: "Verifying your Looma Business Profile permissions and establishing a secure merchant session…"
				})]
			})] })
		})
	});
}
export { AdminSsoPage as default };

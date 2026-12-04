import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Ar as ShieldCheck, Fr as Building2, Ir as require_react, Nr as ExternalLink, Or as Store, kr as ShoppingBag } from "./vendor-icons-Ysi-2o-0.js";
import { o as useLocation } from "./vendor-react-B2HafUQq.js";
import { n as useAuth } from "./index-ClQ3VOks.js";
import { n as getLoomaMarketplaceUrl, r as getLoomaProfileUrl } from "./loomaUrl-SiDZFaHW.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminLoginPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminLoginPage() {
	const { user, loading: authLoading } = useAuth();
	const [, navigate] = useLocation();
	const profileUrl = getLoomaProfileUrl();
	const marketplaceUrl = getLoomaMarketplaceUrl();
	(0, import_react.useEffect)(() => {
		const hasAdminRole = user?.role === "BUSINESS" || user?.role === "BUSINESS_OWNER" || user?.role === "PLATFORM_ADMIN";
		const hasTeamRole = Boolean(user?.teamRole) || user?.role === "PLATFORM_ADMIN";
		if (!authLoading && hasAdminRole && hasTeamRole) navigate("/");
	}, [
		user,
		authLoading,
		navigate
	]);
	if (authLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen bg-slate-950 flex items-center justify-center p-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" })
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6 font-[Manrope]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md w-full rounded-3xl border border-slate-800 bg-slate-900/95 p-6 sm:p-8 shadow-2xl space-y-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center space-y-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, {
								className: "w-6 h-6",
								"aria-hidden": "true"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-display text-xl sm:text-2xl font-bold text-white tracking-tight",
							children: "Merchant Seller Portal"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-400 leading-relaxed",
							children: "Storefront management, inventory control, and order fulfillment for Looma verified Business Profiles."
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-3 text-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 font-semibold text-emerald-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
								className: "w-4 h-4 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Single Sign-On (SSO) Secured" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-slate-400 leading-relaxed",
							children: "Standalone seller passwords have been decommissioned. Merchant access is tied directly to your verified Looma identity."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 pt-2 border-t border-slate-800/80 text-slate-300",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5",
										children: "1"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign in to Looma with your personal account." })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5",
										children: "2"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Switch to your Business Profile (or create one in Profile Settings)." })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5",
										children: "3"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Click ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-white",
											children: "Seller Portal"
										}),
										" to automatically open your merchant workspace."
									] })]
								})
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2.5 pt-1",
					children: [profileUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
						href: profileUrl,
						className: "w-full min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-emerald-950/50",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Looma Business Profile" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-amber-300 bg-amber-950/50 border border-amber-800/60 rounded-xl px-3.5 py-2.5 text-center",
						children: "Looma return URL is not configured (set VITE_LOOMA_APP_URL or LOOMA_APP_URL). Launch directly from your Looma Business Profile."
					}), marketplaceUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
						href: marketplaceUrl,
						className: "w-full min-h-[44px] px-4 rounded-xl border border-slate-800 hover:bg-slate-800/60 text-slate-300 hover:text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingBag, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Return to Public Marketplace" })]
					})]
				})
			]
		})
	});
}
export { AdminLoginPage as default };

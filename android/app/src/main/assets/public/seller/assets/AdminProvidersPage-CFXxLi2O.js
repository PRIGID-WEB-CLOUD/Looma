import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Ir as require_react, Jt as MdLocalShipping, Tt as MdHelpOutline, V as MdCheckCircle, X as MdCreditCard, Xt as MdLock, Y as MdContentCopy, ln as MdOpenInNew } from "./vendor-icons-Ysi-2o-0.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { t as PaymentSettingsManager } from "./PaymentSettingsManager-CUwkCw7Y.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminProvidersPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var PROVIDER_ICONS = {
	printful: "🖨️",
	eprolo: "📦",
	shipbob: "🚚",
	gooten: "🏭",
	dhl: "✈️"
};
var FULFILLMENT_LOGOS = {
	eprolo: "https://eprolo.com/wp-content/uploads/2021/04/logo.png",
	printful: "https://files.render.com/static/brand/printful.svg",
	shipbob: "https://www.shipbob.com/wp-content/uploads/2021/03/shipbob-logo.svg",
	gooten: "https://www.gooten.com/wp-content/uploads/2020/09/gooten-logo.svg",
	dhl: "https://upload.wikimedia.org/wikipedia/commons/a/ac/DHL_Logo.svg"
};
function fmtDate(iso) {
	return new Date(iso).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit"
	});
}
function AdminProvidersPage() {
	const queryClient = useQueryClient();
	const [activeTab, setActiveTab] = (0, import_react.useState)(() => {
		if (typeof window !== "undefined") {
			const tab = new URLSearchParams(window.location.search).get("tab");
			if (tab === "fulfilment" || tab === "help") return tab;
		}
		return "payments";
	});
	const [activeProvider, setActiveProvider] = (0, import_react.useState)(null);
	const [formKey, setFormKey] = (0, import_react.useState)("");
	const [formSecret, setFormSecret] = (0, import_react.useState)("");
	const [formStore, setFormStore] = (0, import_react.useState)("");
	const [testing, setTesting] = (0, import_react.useState)(null);
	const [testResult, setTestResult] = (0, import_react.useState)({});
	const [browseOpen, setBrowseOpen] = (0, import_react.useState)(false);
	const [browsePage, setBrowsePage] = (0, import_react.useState)(1);
	const [importing, setImporting] = (0, import_react.useState)(null);
	const [importResults, setImportResults] = (0, import_react.useState)({});
	const [syncing, setSyncing] = (0, import_react.useState)(false);
	const [syncResult, setSyncResult] = (0, import_react.useState)(null);
	const [copiedText, setCopiedText] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const handlePopState = () => {
			const tab = new URLSearchParams(window.location.search).get("tab");
			if (tab === "fulfilment" || tab === "help" || tab === "payments") setActiveTab(tab);
		};
		window.addEventListener("popstate", handlePopState);
		return () => window.removeEventListener("popstate", handlePopState);
	}, []);
	const switchTab = (tab) => {
		setActiveTab(tab);
		if (typeof window !== "undefined") {
			const url = new URL(window.location.href);
			url.searchParams.set("tab", tab);
			window.history.replaceState({}, "", url.toString());
		}
	};
	const copyToClipboard = (text, id) => {
		navigator.clipboard.writeText(text);
		setCopiedText(id);
		setTimeout(() => setCopiedText(null), 2e3);
	};
	const { data: providers = [], isLoading } = useQuery({
		queryKey: ["admin-providers"],
		queryFn: async () => {
			const res = await fetch("/api/providers");
			if (!res.ok) throw new Error("Failed to load providers");
			return res.json();
		}
	});
	const { data: eproloProducts, isLoading: productsLoading, refetch: refetchProducts } = useQuery({
		queryKey: ["eprolo-products", browsePage],
		queryFn: async () => {
			const res = await fetch(`/api/eprolo/products?page_num=${browsePage}&page_size=12`);
			if (!res.ok) {
				const e = await res.json();
				throw new Error(e.error || "Failed");
			}
			return (await res.json()).products ?? [];
		},
		enabled: browseOpen,
		retry: false
	});
	const saveMutation = useMutation({
		mutationFn: async ({ name, updates }) => {
			const res = await fetch(`/api/providers/${name}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(updates)
			});
			if (!res.ok) {
				const e = await res.json();
				throw new Error(e.error || "Failed");
			}
			return res.json();
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["admin-providers"] });
		}
	});
	const toggleEnabled = (p) => {
		saveMutation.mutate({
			name: p.name,
			updates: { enabled: !p.enabled }
		});
	};
	const handleConnect = async (p) => {
		setTesting(p.name);
		try {
			const data = await (await fetch(`/api/providers/${p.name}/connect`, { method: "POST" })).json();
			setTestResult((prev) => ({
				...prev,
				[p.name]: {
					ok: data.connected,
					msg: data.connected ? data.message || "Connected successfully!" : data.error || data.message || "Connection failed"
				}
			}));
			queryClient.invalidateQueries({ queryKey: ["admin-providers"] });
		} catch {
			setTestResult((prev) => ({
				...prev,
				[p.name]: {
					ok: false,
					msg: "Connection test failed"
				}
			}));
		} finally {
			setTesting(null);
		}
	};
	const handleDisconnect = async (p) => {
		await fetch(`/api/providers/${p.name}/disconnect`, { method: "POST" });
		queryClient.invalidateQueries({ queryKey: ["admin-providers"] });
		setTestResult((prev) => ({
			...prev,
			[p.name]: {
				ok: false,
				msg: ""
			}
		}));
	};
	const handleSaveKeys = () => {
		if (!activeProvider) return;
		saveMutation.mutate({
			name: activeProvider.name,
			updates: {
				apiKey: formKey || null,
				apiSecret: formSecret || null,
				storeId: formStore || null
			}
		});
		setActiveProvider(null);
	};
	const openConfig = (p) => {
		setActiveProvider(p);
		setFormKey("");
		setFormSecret("");
		setFormStore(p.storeId ?? "");
	};
	const handleSyncInventory = async () => {
		setSyncing(true);
		setSyncResult(null);
		try {
			const d = await (await fetch("/api/eprolo/sync", { method: "POST" })).json();
			setSyncResult(d.message ?? (d.ok ? "Synced!" : d.error ?? "Sync failed"));
		} catch {
			setSyncResult("Sync request failed");
		} finally {
			setSyncing(false);
		}
	};
	const handleImport = async (product) => {
		const key = product.id ?? product.productid ?? "?";
		setImporting(key);
		try {
			const d = await (await fetch("/api/eprolo/import", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ product })
			})).json();
			setImportResults((prev) => ({
				...prev,
				[key]: {
					ok: d.ok ?? false,
					msg: d.message ?? d.error ?? "Failed"
				}
			}));
		} catch {
			setImportResults((prev) => ({
				...prev,
				[key]: {
					ok: false,
					msg: "Request failed"
				}
			}));
		} finally {
			setImporting(null);
		}
	};
	const connected = providers.filter((p) => p.connected).length;
	const enabled = providers.filter((p) => p.enabled).length;
	providers.find((p) => p.name === "eprolo");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "main",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-8 bg-[#f8f9ff] min-h-screen",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-2",
							children: "Integrations"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-3xl sm:text-[48px] font-serif font-bold leading-tight text-black",
							children: "Providers"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-[Manrope] text-[#45464d] mt-1",
							children: "Manage payment gateways, fulfilment partners, and dropshipping integrations."
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-6 text-center flex-wrap",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-2xl sm:text-[32px] font-serif font-bold text-black leading-none",
								children: connected
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mt-1",
								children: "Fulfilment Live"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hidden sm:block w-px h-10 bg-[#e5eeff]" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-2xl sm:text-[32px] font-serif font-bold text-black leading-none",
								children: enabled
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mt-1",
								children: "Enabled"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hidden sm:block w-px h-10 bg-[#e5eeff]" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-2xl sm:text-[32px] font-serif font-bold text-black leading-none",
								children: providers.length
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mt-1",
								children: "Available"
							})] })
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 p-1.5 bg-white border border-[#e5eeff] rounded-2xl shadow-sm mb-8 max-w-2xl flex-wrap",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => switchTab("payments"),
							className: `flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-[Manrope] font-bold uppercase tracking-wider transition-all ${activeTab === "payments" ? "bg-black text-white shadow-sm" : "text-[#45464d] hover:text-black hover:bg-[#f8f9ff]"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCreditCard, { className: "text-base" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Payment Gateways" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => switchTab("fulfilment"),
							className: `flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-[Manrope] font-bold uppercase tracking-wider transition-all ${activeTab === "fulfilment" ? "bg-black text-white shadow-sm" : "text-[#45464d] hover:text-black hover:bg-[#f8f9ff]"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLocalShipping, { className: "text-base" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Fulfilment & Dropshipping" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => switchTab("help"),
							className: `flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-[Manrope] font-bold uppercase tracking-wider transition-all ${activeTab === "help" ? "bg-black text-white shadow-sm" : "text-[#45464d] hover:text-black hover:bg-[#f8f9ff]"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHelpOutline, { className: "text-base text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Setup Guide & Docs" })]
						})
					]
				}),
				activeTab === "payments" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentSettingsManager, {})
				}),
				activeTab === "help" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-8 max-w-5xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-2xl p-6 sm:p-8 shadow-md",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-4 flex-col md:flex-row md:items-center",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-[11px] font-[Manrope] font-bold uppercase tracking-wider mb-3 border border-amber-400/30",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHelpOutline, { className: "text-sm" }), " Provider Integration Architecture"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-2xl sm:text-3xl font-serif font-bold text-white mb-2",
										children: "Payment Gateway Documentation"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs sm:text-sm font-[Manrope] text-slate-300 max-w-2xl leading-relaxed",
										children: "Learn how 1-Click OAuth2 App Install and manual API key connections work. Platform developers configure master app credentials in environment variables, allowing sellers to authorize accounts seamlessly without handling sensitive keys directly."
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => switchTab("payments"),
									className: "shrink-0 px-5 py-3 bg-white text-slate-900 rounded-xl font-[Manrope] font-bold text-xs uppercase tracking-wider hover:bg-amber-400 transition-all flex items-center gap-2 shadow",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCreditCard, { className: "text-base" }), " Go to Payment Settings"]
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white rounded-2xl p-6 border border-[#e5eeff] shadow-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-4 mb-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm",
											children: "1"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-serif font-bold text-lg text-slate-900",
											children: "Platform Developer Environment Variables (.env)"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-mono bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-bold",
										children: "Server Environment Config"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-[Manrope] text-slate-600 mb-4 leading-relaxed",
									children: "When these variables are configured by the system administrator, store owners can connect Stripe, Paystack, or Flutterwave via 1-Click OAuth2 authentication without manual key entry:"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative bg-slate-900 rounded-xl p-4 font-mono text-xs text-slate-200 overflow-x-auto border border-slate-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => copyToClipboard(`LOOMA_PAY_PROVIDER_NAME=Looma Pay\nLOOMA_PAY_BASE_URL=https://looma-pay.prigidcollection.workers.dev\nLOOMA_PAY_SECRET_KEY=lp_sec_test_...\nLOOMA_PAY_PUBLISHABLE_KEY=lp_pub_test_...\nLOOMA_PAY_OAUTH_CLIENT_ID=ca_live_...\nLOOMA_PAY_WEBHOOK_SECRET=whsec_...\n\nSTRIPE_CLIENT_ID=ca_...\nSTRIPE_SECRET_KEY=sk_live_...\nSTRIPE_WEBHOOK_SECRET=whsec_...\n\nPAYSTACK_CLIENT_ID=...\nPAYSTACK_SECRET_KEY=sk_live_...\n\nFLUTTERWAVE_CLIENT_ID=...\nFLUTTERWAVE_SECRET_KEY=FLWSECK_PLIF-...`, "env_block"),
										className: "absolute top-3 right-3 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-[Manrope] font-bold flex items-center gap-1 transition-all",
										children: copiedText === "env_block" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-emerald-400 text-xs" }), " Copied!"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-xs" }), " Copy .env snippet"] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
										className: "text-[11px] leading-relaxed",
										children: `# Looma Pay Hosted Checkout & OAuth 2.0 Connect
LOOMA_PAY_PROVIDER_NAME=Looma Pay
LOOMA_PAY_BASE_URL=https://looma-pay.prigidcollection.workers.dev
LOOMA_PAY_SECRET_KEY=lp_sec_test_...
LOOMA_PAY_PUBLISHABLE_KEY=lp_pub_test_...
LOOMA_PAY_OAUTH_CLIENT_ID=ca_live_...
LOOMA_PAY_WEBHOOK_SECRET=whsec_...

# Stripe Connect OAuth & Secret
STRIPE_CLIENT_ID=ca_1234567890abcdef
STRIPE_SECRET_KEY=sk_live_51...
STRIPE_WEBHOOK_SECRET=whsec_...

# Paystack OAuth & API Keys
PAYSTACK_CLIENT_ID=paystack_client_id
PAYSTACK_SECRET_KEY=sk_live_...

# Flutterwave OAuth & API Keys
FLUTTERWAVE_CLIENT_ID=flw_client_id
FLUTTERWAVE_SECRET_KEY=FLWSECK_PLIF-...`
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-6",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white rounded-2xl border border-indigo-200 p-6 shadow-sm flex flex-col justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between mb-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-10 h-10 rounded-xl bg-slate-950 text-indigo-400 flex items-center justify-center font-serif font-bold text-sm",
												children: "LP"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
												className: "font-serif font-bold text-lg text-slate-900",
												children: "Looma Pay Configuration"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-[Manrope] text-slate-500",
												children: "Hosted 3DS Card Checkout, Instant Refunds & OAuth 2.0 Connect"
											})] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: "https://looma-pay.prigidcollection.workers.dev/business",
											target: "_blank",
											rel: "noreferrer",
											className: "text-xs font-[Manrope] text-indigo-600 font-bold hover:underline flex items-center gap-1",
											children: ["Business Console ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-xs" })]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
										className: "space-y-3 text-xs font-[Manrope] text-slate-600 mb-6",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex items-start gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5",
													children: "1"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Open" }),
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
														href: "https://looma-pay.prigidcollection.workers.dev/business",
														target: "_blank",
														rel: "noreferrer",
														className: "text-indigo-600 underline",
														children: "Looma Pay → Business"
													}),
													" to view your API Keys (",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "bg-slate-100 px-1 font-mono text-[10px]",
														children: "lp_sec_..."
													}),
													" / ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "bg-slate-100 px-1 font-mono text-[10px]",
														children: "lp_pub_..."
													}),
													") and Webhook Secret (",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "bg-slate-100 px-1 font-mono text-[10px]",
														children: "whsec_..."
													}),
													")."
												] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex items-start gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5",
													children: "2"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Connect via API Keys or OAuth2:" }),
													" On the ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Looma Pay" }),
													" card above, click ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "bg-slate-100 px-1 py-0.5 rounded text-[11px] font-mono",
														children: "Connect with API Keys"
													}),
													" (or 1-Click OAuth2) and save."
												] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex items-start gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5",
													children: "3"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Webhooks:" }), " In Looma Pay → Business → Checkout Integration → Webhooks, register:"] })]
											})
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "p-3 bg-slate-50 rounded-xl border border-slate-100",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-[11px] font-mono text-slate-700 break-all select-all",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [typeof window !== "undefined" ? window.location.origin : "", "/api/payments/webhooks/loomapay"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => copyToClipboard(`${window.location.origin}/api/payments/webhooks/loomapay`, "wh_loomapay"),
												className: "text-slate-500 hover:text-slate-900 p-1 shrink-0",
												children: copiedText === "wh_loomapay" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-emerald-500 text-sm" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-xs" })
											})]
										})
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white rounded-2xl border border-indigo-100 p-6 shadow-sm flex flex-col justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between mb-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-10 h-10 rounded-xl bg-[#635BFF]/10 text-[#635BFF] flex items-center justify-center font-serif font-bold text-lg",
												children: "S"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
												className: "font-serif font-bold text-lg text-slate-900",
												children: "Stripe Configuration"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-[Manrope] text-slate-500",
												children: "Global credit/debit cards, Apple Pay & Google Pay"
											})] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: "https://dashboard.stripe.com/apikeys",
											target: "_blank",
											rel: "noreferrer",
											className: "text-xs font-[Manrope] text-[#635BFF] font-bold hover:underline flex items-center gap-1",
											children: ["Dashboard ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-xs" })]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
										className: "space-y-3 text-xs font-[Manrope] text-slate-600 mb-6",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex items-start gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5",
													children: "1"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Log in" }),
													" to your ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
														href: "https://dashboard.stripe.com",
														target: "_blank",
														rel: "noreferrer",
														className: "text-[#635BFF] underline",
														children: "Stripe Dashboard"
													}),
													"."
												] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex items-start gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5",
													children: "2"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "1-Click Install:" }),
													" Click ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "bg-slate-100 px-1 py-0.5 rounded text-[11px] font-mono",
														children: "Connect with stripe"
													}),
													" on the Payment Gateways tab. Authorize access to link your merchant account instantly."
												] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex items-start gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5",
													children: "3"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Manual Setup (Alternative):" }),
													" Go to ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "Developers → API keys" }),
													". Copy your ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Publishable key" }),
													" (",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "bg-slate-100 px-1 font-mono text-[10px]",
														children: "pk_live_..."
													}),
													") and ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Secret key" }),
													" (",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "bg-slate-100 px-1 font-mono text-[10px]",
														children: "sk_live_..."
													}),
													")."
												] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex items-start gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5",
													children: "4"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Webhooks:" }), " Set Webhook URL to:"] })]
											})
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "p-3 bg-slate-50 rounded-xl border border-slate-100",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-[11px] font-mono text-slate-700 break-all select-all",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [typeof window !== "undefined" ? window.location.origin : "", "/api/payments/webhooks/stripe"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => copyToClipboard(`${window.location.origin}/api/payments/webhooks/stripe`, "wh_stripe"),
												className: "text-slate-500 hover:text-slate-900 p-1 shrink-0",
												children: copiedText === "wh_stripe" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-emerald-500 text-sm" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-xs" })
											})]
										})
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "bg-white rounded-2xl border border-sky-100 p-6 shadow-sm flex flex-col justify-between",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-center justify-between mb-4",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-10 h-10 rounded-xl bg-[#0BA4DB]/10 text-[#0BA4DB] flex items-center justify-center font-serif font-bold text-lg",
												children: "P"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
												className: "font-serif font-bold text-lg text-slate-900",
												children: "Paystack Connect"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-[Manrope] text-slate-500",
												children: "Cards, Bank Transfer & USSD (NGN, GHS, ZAR, KES, USD)"
											})] })]
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-3 text-xs font-[Manrope] text-slate-600 mb-6",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
											"Paystack is configured via ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Paystack Connect" }),
											" (OAuth2). Click the \"Connect with Paystack\" button in the Payment Gateways manager above to authorize this store."
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500 mt-2",
											children: "Manual configuration is disabled in this environment."
										})]
									})] })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "bg-white rounded-2xl border border-amber-100 p-6 shadow-sm flex flex-col justify-between",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-center justify-between mb-4",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-10 h-10 rounded-xl bg-[#FB9129]/10 text-[#FB9129] flex items-center justify-center font-serif font-bold text-lg",
												children: "F"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
												className: "font-serif font-bold text-lg text-slate-900",
												children: "Flutterwave Connect"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-[Manrope] text-slate-500",
												children: "Pan-African Multi-Currency Cards, MPesa & Mobile Money"
											})] })]
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-3 text-xs font-[Manrope] text-slate-600 mb-6",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
											"Flutterwave is configured via ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Flutterwave Connect" }),
											" (OAuth2). Click the \"Connect with Flutterwave\" button in the Payment Gateways manager above to authorize this store."
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500 mt-2",
											children: "Manual configuration is disabled in this environment."
										})]
									})] })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white rounded-2xl border border-blue-100 p-6 shadow-sm flex flex-col justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between mb-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-serif font-bold text-lg",
												children: "P"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
												className: "font-serif font-bold text-lg text-slate-900",
												children: "PayPal Configuration"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-[Manrope] text-slate-500",
												children: "PayPal Express Checkout & Pay in 4"
											})] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: "https://developer.paypal.com/dashboard/applications",
											target: "_blank",
											rel: "noreferrer",
											className: "text-xs font-[Manrope] text-blue-600 font-bold hover:underline flex items-center gap-1",
											children: ["Developer Portal ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-xs" })]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
										className: "space-y-3 text-xs font-[Manrope] text-slate-600 mb-6",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex items-start gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5",
													children: "1"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Log in" }),
													" to the ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
														href: "https://developer.paypal.com",
														target: "_blank",
														rel: "noreferrer",
														className: "text-blue-600 underline",
														children: "PayPal Developer Portal"
													}),
													"."
												] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex items-start gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5",
													children: "2"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													"Go to ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "Apps & Credentials" }),
													" and select ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Live" }),
													" mode (or Sandbox for testing)."
												] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex items-start gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5",
													children: "3"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													"Create an app or select an existing one to view your ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Client ID" }),
													" and ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Client Secret" }),
													"."
												] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex items-start gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5",
													children: "4"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													"Open ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Payment Gateways → PayPal → Manual Entry" }),
													", paste your Client ID and Secret, then save."
												] })]
											})
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3 bg-[#eff4ff] rounded-xl border border-blue-100 flex items-center gap-2 text-xs font-[Manrope] text-blue-900 font-medium",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLock, { className: "text-blue-600 text-sm shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Credentials are encrypted server-side with AES-256-GCM before DB saving." })]
									})]
								})
							]
						})
					]
				}),
				activeTab === "fulfilment" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center justify-center py-20",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin" })
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 lg:grid-cols-2 gap-6",
					children: providers.filter((p) => ![
						"stripe",
						"paystack",
						"flutterwave",
						"paypal",
						"loomapay"
					].includes(p.name)).map((p) => {
						const result = testResult[p.name];
						const isConnecting = testing === p.name;
						const isEprolo = p.name === "eprolo";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden ${isEprolo ? "lg:col-span-2" : ""}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-6",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-4 mb-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center p-1.5 shrink-0",
												children: p.logoUrl || FULFILLMENT_LOGOS[p.name] ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: p.logoUrl || FULFILLMENT_LOGOS[p.name],
													alt: p.label,
													className: "w-8 h-8 object-contain",
													onError: (e) => {
														e.currentTarget.style.display = "none";
													}
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-2xl",
													children: PROVIDER_ICONS[p.name] ?? "🔌"
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-[17px] font-serif font-semibold text-black",
												children: p.label
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 mt-0.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: `inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-[Manrope] font-bold uppercase tracking-widest ${p.connected ? "text-[#006c49] bg-[#e6f7f1]" : "text-[#7c839b] bg-[#f8f9ff]"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-[12px]",
															children: p.connected ? "check_circle" : "radio_button_unchecked"
														}), p.connected ? "Connected" : "Disconnected"]
													}),
													p.enabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-blue-600 bg-blue-50",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-[12px]",
															children: "power"
														}), "Enabled"]
													}),
													isEprolo && p.connected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-purple-600 bg-purple-50",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-[12px]",
															children: "inventory_2"
														}), "Dropshipping"]
													})
												]
											})] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => toggleEnabled(p),
											className: `relative w-10 h-5 rounded-full transition-colors shrink-0 ${p.enabled ? "bg-[#006c49]" : "bg-[#c6c6cd]"}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${p.enabled ? "right-0.5" : "left-0.5"}` })
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[13px] font-[Manrope] text-[#45464d] leading-relaxed mb-4",
										children: p.description
									}),
									result?.msg && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `mb-4 p-3 rounded-lg flex items-center gap-2 text-xs font-[Manrope] font-bold ${result.ok ? "bg-[#e6f7f1] text-[#006c49]" : "bg-[#ffdad6] text-[#ba1a1a]"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-sm",
											children: result.ok ? "check_circle" : "error"
										}), result.msg]
									}),
									isEprolo && syncResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mb-4 p-3 rounded-lg bg-[#eff4ff] text-[#1a3bb3] text-xs font-[Manrope] font-bold flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-sm",
											children: "sync"
										}), syncResult]
									}),
									p.lastError && !result && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mb-4 p-3 rounded-lg bg-[#ffdad6] text-[#ba1a1a] text-xs font-[Manrope]",
										children: ["Last error: ", p.lastError]
									}),
									p.lastSyncAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] font-[Manrope] text-[#7c839b] mb-4",
										children: ["Last synced: ", fmtDate(p.lastSyncAt)]
									}),
									isEprolo && (p.apiKeyConfigured || p.apiSecretConfigured) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 mb-4 p-3 bg-[#f8f9ff] rounded-lg",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5 text-[11px] font-[Manrope] text-[#45464d]",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-[14px] text-[#006c49]",
														children: "key"
													}),
													"API Key: ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "font-mono",
														children: p.apiKeyConfigured ? "Configured" : "—"
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-px h-4 bg-[#e5eeff]" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5 text-[11px] font-[Manrope] text-[#45464d]",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-[14px] text-[#006c49]",
														children: "lock"
													}),
													"Secret: ",
													p.apiSecretConfigured ? "Configured" : "—"
												]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 flex-wrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => openConfig(p),
											className: "px-4 py-2 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#eff4ff] transition-all rounded-lg flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-sm",
												children: "settings"
											}), "Configure"]
										}), p.connected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: () => handleConnect(p),
												disabled: isConnecting,
												className: "px-4 py-2 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#e6f7f1] hover:text-[#006c49] hover:border-[#006c49] transition-all rounded-lg flex items-center gap-1.5 disabled:opacity-50",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `material-symbols-outlined text-sm ${isConnecting ? "animate-spin" : ""}`,
													children: isConnecting ? "autorenew" : "sync"
												}), isConnecting ? "Testing…" : "Re-test"]
											}),
											isEprolo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: handleSyncInventory,
												disabled: syncing,
												className: "px-4 py-2 border border-purple-200 text-purple-700 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-purple-50 transition-all rounded-lg flex items-center gap-1.5 disabled:opacity-50",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `material-symbols-outlined text-sm ${syncing ? "animate-spin" : ""}`,
													children: syncing ? "autorenew" : "inventory_2"
												}), syncing ? "Syncing…" : "Sync Stock"]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: () => {
													setBrowseOpen(true);
													setBrowsePage(1);
													refetchProducts();
												},
												className: "px-4 py-2 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-purple-700 transition-all rounded-lg flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-sm",
													children: "shopping_bag"
												}), "Browse Catalog"]
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: () => handleDisconnect(p),
												className: "px-4 py-2 border border-[#ba1a1a]/30 text-[#ba1a1a] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#ffdad6] transition-all rounded-lg flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-sm",
													children: "link_off"
												}), "Disconnect"]
											})
										] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => handleConnect(p),
											disabled: isConnecting || !p.apiKeyConfigured,
											className: "px-4 py-2 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-all rounded-lg flex items-center gap-1.5 disabled:opacity-40",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `material-symbols-outlined text-sm ${isConnecting ? "animate-spin" : ""}`,
												children: isConnecting ? "autorenew" : "link"
											}), isConnecting ? "Connecting…" : p.apiKeyConfigured ? "Connect" : "Add API Key First"]
										})]
									}),
									isEprolo && p.connected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-4 p-3 bg-[#f8f9ff] rounded-lg border border-[#e5eeff]",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-1",
												children: "Webhook URL"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between text-[11px] font-mono text-[#45464d] break-all select-all",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [typeof window !== "undefined" ? window.location.origin : "", "/api/webhooks/eprolo"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => copyToClipboard(`${window.location.origin}/api/webhooks/eprolo`, "wh_eprolo"),
													className: "text-slate-500 hover:text-slate-900 p-1 shrink-0 ml-2",
													children: copiedText === "wh_eprolo" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-emerald-500 text-sm" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-xs" })
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-[Manrope] text-[#7c839b] mt-1",
												children: "Register this in your Eprolo dashboard to receive tracking updates automatically."
											})
										]
									})
								]
							})
						}, p.name);
					})
				}) }),
				activeProvider && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between mb-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "text-[20px] font-serif font-bold text-black",
									children: ["Configure ", activeProvider.label]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setActiveProvider(null),
									className: "w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#f8f9ff] transition-colors",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-[#45464d]",
										children: "close"
									})
								})]
							}),
							activeProvider.name === "eprolo" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-5 p-3 bg-[#eff4ff] rounded-lg text-[11px] font-[Manrope] text-[#1a3bb3] leading-relaxed",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Where to find your keys:" }),
									" Log in to your Eprolo account → Settings → API Management. Copy your ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "API Key" }),
									" and ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "API Secret" }),
									" and paste them below."
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-1.5",
										children: ["API Key ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[#ba1a1a]",
											children: "*"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "password",
										className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-2.5 font-[Manrope] text-sm outline-none focus:border-black transition-colors",
										placeholder: activeProvider.apiKeyConfigured ? "Leave blank to keep current" : "Enter API key…",
										value: formKey,
										onChange: (e) => setFormKey(e.target.value)
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-1.5",
										children: ["API Secret ", activeProvider.name === "eprolo" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[#ba1a1a]",
											children: "*"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "password",
										className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-2.5 font-[Manrope] text-sm outline-none focus:border-black transition-colors",
										placeholder: activeProvider.apiSecretConfigured ? "Leave blank to keep current" : "Enter API secret…",
										value: formSecret,
										onChange: (e) => setFormSecret(e.target.value)
									})] }),
									activeProvider.name !== "eprolo" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-1.5",
										children: "Store ID"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-2.5 font-[Manrope] text-sm outline-none focus:border-black transition-colors",
										placeholder: "e.g. 12345678",
										value: formStore,
										onChange: (e) => setFormStore(e.target.value)
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "pt-2 flex gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setActiveProvider(null),
											className: "flex-1 px-6 py-3 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#f8f9ff] transition-all rounded-lg",
											children: "Cancel"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: handleSaveKeys,
											disabled: saveMutation.isPending,
											className: "flex-1 px-6 py-3 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-all rounded-lg shadow disabled:opacity-50",
											children: saveMutation.isPending ? "Saving…" : "Save Keys"
										})]
									})
								]
							})
						]
					})
				}),
				browseOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between p-6 border-b border-[#e5eeff]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-[22px] font-serif font-bold text-black",
								children: "Eprolo Catalog"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
								children: "Browse products and import them directly into your store."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs font-[Manrope] text-[#7c839b]",
										children: ["Page ", browsePage]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setBrowsePage((p) => Math.max(1, p - 1)),
										disabled: browsePage <= 1,
										className: "w-8 h-8 rounded-lg border border-[#c6c6cd] flex items-center justify-center hover:bg-[#f8f9ff] disabled:opacity-40 transition-colors",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-sm",
											children: "chevron_left"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setBrowsePage((p) => p + 1),
										className: "w-8 h-8 rounded-lg border border-[#c6c6cd] flex items-center justify-center hover:bg-[#f8f9ff] transition-colors",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-sm",
											children: "chevron_right"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setBrowseOpen(false),
										className: "w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#f8f9ff] transition-colors ml-2",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-[#45464d]",
											children: "close"
										})
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex-1 overflow-y-auto p-6",
							children: productsLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center justify-center py-20",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin" })
							}) : !eproloProducts || eproloProducts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col items-center justify-center py-20 text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-5xl text-[#c6c6cd] mb-3",
										children: "inventory_2"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-[Manrope] text-[#45464d] font-bold",
										children: "No products found"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-[Manrope] text-[#7c839b] text-sm mt-1",
										children: "Make sure your API key and secret are correct and you're connected."
									})
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4",
								children: eproloProducts.map((product) => {
									const productKey = String(product.id ?? product.productid ?? Math.random());
									const imgSrc = product.imagelist?.[0]?.src;
									const importResult = importResults[productKey];
									const isImporting = importing === productKey;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-[#f8f9ff] rounded-xl overflow-hidden hover:shadow-md transition-shadow",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "aspect-square bg-[#e5eeff] overflow-hidden",
											children: imgSrc ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: imgSrc,
												alt: product.title ?? product.name ?? "",
												className: "w-full h-full object-cover"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-full h-full flex items-center justify-center text-4xl",
												children: "📦"
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] font-bold text-black line-clamp-2 mb-1",
													children: product.title ?? product.name ?? "Unnamed Product"
												}),
												(product.cost ?? product.price) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[11px] font-[Manrope] text-[#006c49] font-bold mb-2",
													children: ["$", Number(product.cost ?? product.price).toFixed(2)]
												}),
												importResult ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: `text-[10px] font-[Manrope] font-bold px-2 py-1 rounded-md ${importResult.ok ? "bg-[#e6f7f1] text-[#006c49]" : "bg-[#ffdad6] text-[#ba1a1a]"}`,
													children: importResult.ok ? "✓ Imported" : importResult.msg
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: () => handleImport(product),
													disabled: isImporting,
													className: "w-full px-3 py-1.5 bg-black text-white text-[10px] font-[Manrope] font-bold uppercase tracking-widest rounded-lg hover:bg-[#006c49] transition-colors disabled:opacity-50 flex items-center justify-center gap-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `material-symbols-outlined text-[12px] ${isImporting ? "animate-spin" : ""}`,
														children: isImporting ? "autorenew" : "add"
													}), isImporting ? "Importing…" : "Import"]
												})
											]
										})]
									}, productKey);
								})
							})
						})]
					})
				})
			]
		})
	});
}
export { AdminProvidersPage as default };

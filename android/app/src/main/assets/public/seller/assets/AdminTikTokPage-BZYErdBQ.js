import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { D as MdAutorenew, Fn as MdRadioButtonUnchecked, Ir as require_react, Kt as MdLiveTv, Rt as MdKey, Un as MdSave, V as MdCheckCircle, Y as MdContentCopy, ar as MdStorefront, d as SiTiktok, sr as MdSync, wt as MdHelp, x as MdArrowBack, xn as MdPercent } from "./vendor-icons-Ysi-2o-0.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminTikTokPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminTikTokPage() {
	const queryClient = useQueryClient();
	const [appKey, setAppKey] = (0, import_react.useState)("");
	const [appSecret, setAppSecret] = (0, import_react.useState)("");
	const [shopId, setShopId] = (0, import_react.useState)("");
	const [shopName, setShopName] = (0, import_react.useState)("TikTok Storefront");
	const [autoSync, setAutoSync] = (0, import_react.useState)(true);
	const [liveCommerce, setLiveCommerce] = (0, import_react.useState)(true);
	const [commissionRate, setCommissionRate] = (0, import_react.useState)("15");
	const [showSecret, setShowSecret] = (0, import_react.useState)(false);
	const [toast, setToast] = (0, import_react.useState)(null);
	const showToast = (msg) => {
		setToast(msg);
		setTimeout(() => setToast(null), 3e3);
	};
	const { data: config, isLoading } = useQuery({
		queryKey: ["tiktok-config"],
		queryFn: async () => {
			const res = await fetch("/api/channels/tiktok/config");
			if (!res.ok) throw new Error("Failed to load TikTok configuration");
			return res.json();
		}
	});
	(0, import_react.useEffect)(() => {
		if (config) {
			setAppKey(config.appKey || "");
			setAppSecret(config.appSecret || "");
			setShopId(config.shopId || "");
			setShopName(config.shopName || "TikTok Storefront");
			setAutoSync(config.autoSyncProducts ?? true);
			setLiveCommerce(config.liveCommerceEnabled ?? true);
			setCommissionRate(config.creatorCommissionRate || "15");
		}
	}, [config]);
	const saveMutation = useMutation({
		mutationFn: async () => {
			const res = await fetch("/api/channels/tiktok/config", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					appKey,
					appSecret,
					shopId,
					shopName,
					autoSyncProducts: autoSync,
					liveCommerceEnabled: liveCommerce,
					creatorCommissionRate: commissionRate
				})
			});
			if (!res.ok) throw new Error("Failed to save configuration");
			return res.json();
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["tiktok-config"] });
			showToast("TikTok Shop credentials and settings saved successfully!");
		}
	});
	const syncMutation = useMutation({
		mutationFn: async () => {
			const res = await fetch("/api/channels/tiktok/sync-catalog", { method: "POST" });
			if (!res.ok) throw new Error("Sync failed");
			return res.json();
		},
		onSuccess: (data) => {
			showToast(`Catalog synced! ${data.syncedCount} luxury items active on TikTok Shop.`);
		}
	});
	const isConnected = Boolean(config?.connected || appKey && shopId);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "main",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-8 bg-[#f8f9ff] min-h-screen",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between mb-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							href: "/channels",
							className: "w-10 h-10 rounded-xl bg-white border border-[#e5eeff] flex items-center justify-center text-[#7c839b] hover:text-black shadow-sm transition-colors",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowBack, { className: "text-xl" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiTiktok, { className: "text-lg" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-2xl sm:text-3xl font-serif font-bold text-black",
								children: "TikTok Shop for Luxury"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
							children: "Live commerce sync, short-form video tagging, and creator affiliate drops"
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: `inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-[Manrope] font-bold uppercase tracking-wider ${isConnected ? "text-[#006c49] bg-[#e6f7f1]" : "text-[#7c839b] bg-[#f0f2ff]"}`,
						children: [isConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-sm" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRadioButtonUnchecked, { className: "text-sm" }), isConnected ? "Connected" : "Disconnected"]
					})]
				}),
				toast && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-6 p-4 bg-[#e6f7f1] border border-[#a8e8cc] text-[#006c49] rounded-xl flex items-center gap-2 text-sm font-[Manrope] font-bold",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-lg" }), toast]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-12 gap-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "col-span-12 lg:col-span-7 space-y-6",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] p-6 sm:p-8 space-y-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-serif text-lg font-semibold text-black border-b border-[#f0f2ff] pb-3",
									children: "TikTok Open Platform API Credentials"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-6 bg-[#f8f9ff] border border-[#c6c6cd] rounded-xl mb-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 mb-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, { className: "text-2xl text-[#7c839b]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-[Manrope] font-bold text-black",
											children: "Managed via Platform Environment Variables"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-[Manrope] text-[#7c839b] mt-1",
											children: "Manual entry of TikTok Shop API credentials is disabled in this environment."
										})] })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
										className: "space-y-2 text-xs font-[Manrope] text-black list-disc list-inside",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold",
											children: "TikTok App Key & Secret"
										}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold",
											children: "TikTok Shop ID & Display Name"
										}) })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-4 border-t border-[#f0f2ff] space-y-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStorefront, { className: "text-xl text-[#006c49]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] font-bold text-black",
													children: "Auto-Sync Catalog Products"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-[Manrope] text-[#7c839b]",
													children: "Synchronize catalog inventory and price updates with TikTok Seller Center"
												})] })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: autoSync,
												onChange: (e) => setAutoSync(e.target.checked),
												className: "w-4 h-4 accent-black rounded cursor-pointer"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLiveTv, { className: "text-xl text-[#006c49]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] font-bold text-black",
													children: "Live Shopping Pins"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-[Manrope] text-[#7c839b]",
													children: "Enable one-tap shopping showcase during TikTok Live broadcasts"
												})] })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: liveCommerce,
												onChange: (e) => setLiveCommerce(e.target.checked),
												className: "w-4 h-4 accent-black rounded cursor-pointer"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPercent, { className: "text-xl text-[#006c49]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] font-bold text-black",
													children: "Creator Affiliate Commission"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-[Manrope] text-[#7c839b]",
													children: "Default payout percentage for fashion creators tagging boutique items"
												})] })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "number",
													value: commissionRate,
													onChange: (e) => setCommissionRate(e.target.value),
													className: "w-16 bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-2 py-1 text-center font-[Manrope] text-xs font-bold"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs font-bold font-[Manrope]",
													children: "%"
												})]
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f2ff]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => syncMutation.mutate(),
										disabled: syncMutation.isPending || !isConnected,
										className: "px-5 py-2.5 border border-[#c6c6cd] rounded-lg text-xs font-[Manrope] font-bold uppercase tracking-wider hover:bg-[#f0f2ff] transition-all flex items-center gap-2 disabled:opacity-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: `text-base ${syncMutation.isPending ? "animate-spin" : ""}` }), syncMutation.isPending ? "Syncing Catalog…" : "Sync Catalog Now"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => saveMutation.mutate(),
										disabled: saveMutation.isPending,
										className: "px-6 py-2.5 bg-black text-white rounded-lg text-xs font-[Manrope] font-bold uppercase tracking-wider hover:bg-[#006c49] transition-all flex items-center gap-2 shadow disabled:opacity-50",
										children: [saveMutation.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "animate-spin text-base" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSave, { className: "text-base" }), "Save Settings"]
									})]
								})
							]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "col-span-12 lg:col-span-5 space-y-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] p-6 space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "font-serif text-sm font-semibold flex items-center gap-2 text-black",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHelp, { className: "text-[#006c49] text-base" }), "Setup Instructions"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3 text-xs font-[Manrope] text-[#45464d]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "w-5 h-5 rounded-full bg-[#006c49] text-white font-bold text-[10px] flex items-center justify-center shrink-0",
											children: "1"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
											"Register as a Seller at ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "TikTok Shop Seller Center" }),
											"."
										] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "w-5 h-5 rounded-full bg-[#006c49] text-white font-bold text-[10px] flex items-center justify-center shrink-0",
											children: "2"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
											"Create a custom app under ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "TikTok Developer Portal" }),
											" and request ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "Product & Order Management" }),
											" permissions."
										] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "w-5 h-5 rounded-full bg-[#006c49] text-white font-bold text-[10px] flex items-center justify-center shrink-0",
											children: "3"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Paste the App Key, Secret, and Shop ID into this panel to activate real-time catalog syncing." })]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] p-6 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
									children: "Webhook Endpoint"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-[#f8f9ff] border border-[#e5eeff] rounded-lg p-3 flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
										className: "text-xs font-mono text-[#006c49] truncate",
										children: "/api/channels/tiktok/webhook"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => {
											navigator.clipboard.writeText(`${window.location.origin}/api/channels/tiktok/webhook`);
											showToast("Webhook URL copied to clipboard!");
										},
										className: "p-1.5 text-[#7c839b] hover:text-[#006c49] transition-colors",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-sm" })
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-[Manrope] text-[#7c839b]",
									children: "Add this URL to your TikTok Developer App for order notifications and fulfillment updates."
								})
							]
						})]
					})]
				})
			]
		})
	});
}
export { AdminTikTokPage as default };

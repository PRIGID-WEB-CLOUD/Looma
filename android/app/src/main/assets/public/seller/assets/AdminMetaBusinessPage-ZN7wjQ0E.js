import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Gt as MdLinkOff, Ir as require_react, Kn as MdSecurity, N as MdCampaign, R as MdCheck, V as MdCheckCircle, Y as MdContentCopy, a as SiInstagram, f as SiWhatsapp, fr as MdTrackChanges, ft as MdExpandLess, ir as MdStore, ln as MdOpenInNew, mr as MdTune, n as SiFacebook, pt as MdExpandMore, s as SiMeta, sr as MdSync, x as MdArrowBack } from "./vendor-icons-Ysi-2o-0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminMetaBusinessPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminMetaBusinessPage() {
	const [status, setStatus] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [connecting, setConnecting] = (0, import_react.useState)(false);
	const [syncing, setSyncing] = (0, import_react.useState)(false);
	const [disconnecting, setDisconnecting] = (0, import_react.useState)(false);
	const [toast, setToast] = (0, import_react.useState)(null);
	const [activeAssetTab, setActiveAssetTab] = (0, import_react.useState)("pages");
	const [selectingAsset, setSelectingAsset] = (0, import_react.useState)(null);
	const [copiedKey, setCopiedKey] = (0, import_react.useState)(null);
	const [scopePreset, setScopePreset] = (0, import_react.useState)("all");
	const [customConfigId, setCustomConfigId] = (0, import_react.useState)("");
	const [showConfigIdInput, setShowConfigIdInput] = (0, import_react.useState)(false);
	const [showProductionConfig, setShowProductionConfig] = (0, import_react.useState)(false);
	const [customCatalogId, setCustomCatalogId] = (0, import_react.useState)("");
	const [fetchingCatalog, setFetchingCatalog] = (0, import_react.useState)(false);
	const currentOrigin = typeof window !== "undefined" ? window.location.origin : "";
	const currentHostname = typeof window !== "undefined" ? window.location.hostname : "";
	const oauthRedirectUri = `${currentOrigin}/api/channels/meta/callback`;
	const privacyPolicyUrl = `${currentOrigin}/privacy`;
	const termsUrl = `${currentOrigin}/terms`;
	const siteUrl = `${currentOrigin}/`;
	const showToast = (message, type = "success") => {
		setToast({
			message,
			type
		});
		setTimeout(() => setToast(null), 3e3);
	};
	const loadStatus = (0, import_react.useCallback)(async () => {
		try {
			const res = await fetch("/api/channels/meta/status");
			if (res.ok) {
				const data = await res.json();
				setStatus(data);
			}
		} catch {
			showToast("Unable to load Meta Business status.", "error");
		} finally {
			setLoading(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		loadStatus();
	}, [loadStatus]);
	(0, import_react.useEffect)(() => {
		const handleOAuthMessage = (event) => {
			if (event.data?.type === "OAUTH_AUTH_SUCCESS" && event.data?.provider === "meta") {
				setConnecting(false);
				showToast("Meta Business Suite connected successfully!", "success");
				loadStatus();
			} else if (event.data?.type === "OAUTH_AUTH_ERROR" && event.data?.provider === "meta") {
				setConnecting(false);
				showToast(`Authentication failed: ${event.data.error}`, "error");
			}
		};
		window.addEventListener("message", handleOAuthMessage);
		return () => window.removeEventListener("message", handleOAuthMessage);
	}, [loadStatus]);
	const handleConnect = async () => {
		setConnecting(true);
		try {
			let queryUrl = `/api/channels/meta/auth-url?origin=${encodeURIComponent(window.location.origin)}&preset=${scopePreset}`;
			if (customConfigId.trim()) queryUrl += `&configId=${encodeURIComponent(customConfigId.trim())}`;
			else queryUrl += `&configId=`;
			const data = await (await fetch(queryUrl)).json();
			if (!data.configured || !data.url) {
				setConnecting(false);
				showToast(data.message || "Meta App credentials not configured in environment.", "info");
				return;
			}
			const width = 600;
			const height = 750;
			const left = window.screenX + (window.outerWidth - width) / 2;
			const top = window.screenY + (window.outerHeight - height) / 2;
			const popup = window.open(data.url, "meta_oauth_popup", `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no,status=no`);
			if (!popup || popup.closed) {
				setConnecting(false);
				showToast("Popup was blocked by your browser. Please allow popups.", "error");
			}
		} catch {
			setConnecting(false);
			showToast("Failed to initiate Meta authorization flow.", "error");
		}
	};
	const handleSyncAssets = async () => {
		setSyncing(true);
		try {
			const res = await fetch("/api/channels/meta/sync-assets", { method: "POST" });
			if (res.ok) {
				showToast("All Meta assets re-synchronized.", "success");
				await loadStatus();
			} else {
				const err = await res.json();
				showToast(err.error || "Sync failed.", "error");
			}
		} catch {
			showToast("Failed to sync assets.", "error");
		} finally {
			setSyncing(false);
		}
	};
	const handleDisconnect = async () => {
		if (!window.confirm("Are you sure you want to disconnect Meta Business Suite? This will unlink all auto-provisioned channels.")) return;
		setDisconnecting(true);
		try {
			if ((await fetch("/api/channels/meta/disconnect", { method: "POST" })).ok) {
				showToast("Meta Business Suite disconnected.", "info");
				await loadStatus();
			} else showToast("Failed to disconnect.", "error");
		} catch {
			showToast("Error during disconnect.", "error");
		} finally {
			setDisconnecting(false);
		}
	};
	const handleSelectAsset = async (assetType, assetId, subId) => {
		setSelectingAsset(assetId);
		try {
			if ((await fetch("/api/channels/meta/select-asset", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					assetType,
					assetId,
					subId
				})
			})).ok) {
				showToast(`Active ${assetType} updated successfully.`, "success");
				await loadStatus();
			} else showToast(`Failed to switch ${assetType}.`, "error");
		} catch {
			showToast("Network error updating asset.", "error");
		} finally {
			setSelectingAsset(null);
		}
	};
	const handleFetchCatalog = async (e) => {
		if (e) e.preventDefault();
		const cleanId = customCatalogId.trim();
		if (!cleanId) {
			showToast("Please enter a Meta Catalog ID.", "error");
			return;
		}
		setFetchingCatalog(true);
		try {
			const res = await fetch("/api/channels/meta/fetch-catalog", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ catalogId: cleanId })
			});
			const data = await res.json();
			if (res.ok) {
				showToast(data.message || `Catalog ${cleanId} linked successfully!`, "success");
				setCustomCatalogId("");
				await loadStatus();
			} else showToast(data.error || "Failed to fetch catalog.", "error");
		} catch {
			showToast("Network error fetching catalog.", "error");
		} finally {
			setFetchingCatalog(false);
		}
	};
	const copyToClipboard = (text, key) => {
		navigator.clipboard.writeText(text);
		setCopiedKey(key);
		setTimeout(() => setCopiedKey(null), 2e3);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-10 max-w-[1060px] mx-auto",
			children: [
				toast && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					id: "meta-toast",
					className: `fixed bottom-6 right-6 z-50 px-5 py-3 rounded-lg shadow-lg text-sm font-[Manrope] font-semibold text-white transition-all flex items-center gap-2 ${toast.type === "error" ? "bg-red-600" : toast.type === "info" ? "bg-blue-600" : "bg-[#006c49]"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: toast.message })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "mb-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						id: "back-to-channel-hub",
						href: "/seller/channels",
						className: "inline-flex items-center gap-1.5 text-[#7c839b] hover:text-[#006c49] transition-colors font-[Manrope] font-bold text-xs tracking-widest uppercase mb-3 no-underline",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowBack, { className: "text-base" }), " Back to Channel Hub"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5 mb-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-2xl text-[#0668E1]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-2xl sm:text-3xl font-serif font-bold text-[#0b1c30]",
								children: "Meta Business Suite Login"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[15px] font-[Manrope] text-[#7c839b]",
							children: "Consolidated one-click authentication across Facebook, Instagram, WhatsApp, Catalog, and Ads."
						})] }), status?.connected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								id: "sync-meta-assets-btn",
								onClick: handleSyncAssets,
								disabled: syncing,
								className: "px-4 py-2 bg-white border border-[#c6c6cd] hover:bg-slate-50 text-[#0b1c30] text-xs font-[Manrope] font-bold tracking-wider uppercase rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: `text-base ${syncing ? "animate-spin text-[#006c49]" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: syncing ? "Syncing..." : "Re-sync Assets" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								id: "disconnect-meta-btn",
								onClick: handleDisconnect,
								disabled: disconnecting,
								className: "px-4 py-2 bg-white border border-red-200 hover:bg-red-50 text-red-600 text-xs font-[Manrope] font-bold tracking-wider uppercase rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLinkOff, { className: "text-base" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: disconnecting ? "Disconnecting..." : "Disconnect" })]
							})]
						})]
					})]
				}),
				loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-xl p-12 text-center border border-slate-200/80 shadow-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: "text-3xl text-[#006c49] animate-spin mx-auto mb-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-[Manrope] text-[#7c839b]",
						children: "Verifying Meta Business connection..."
					})]
				}) : status?.connected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						id: "meta-master-card",
						className: "bg-white rounded-xl p-6 border border-slate-200/80 shadow-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-12 h-12 rounded-xl bg-blue-50 text-[#0668E1] flex items-center justify-center shrink-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-2xl" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 mb-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-lg font-serif font-bold text-[#0b1c30]",
										children: status.business?.name || "Meta Business Account"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2.5 py-0.5 rounded-full text-[11px] font-[Manrope] font-bold bg-[#6cf8bb] text-[#00714d]",
										children: "CONNECTED"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-[Manrope] text-[#7c839b]",
									children: [
										status.business?.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Business ID: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
											className: "text-slate-800 font-mono",
											children: status.business.id
										})] }),
										status.user?.name && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Admin: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-800",
											children: status.user.name
										})] }),
										status.connectedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Linked: ", new Date(status.connectedAt).toLocaleDateString()] })
									]
								})] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-3 py-2 bg-emerald-50 text-[#006c49] rounded-lg text-xs font-[Manrope] font-semibold flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-base" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Auto-syncing ",
										Object.values(status.channelsStatus).filter((c) => c.connected).length,
										" channels"
									] })]
								})
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-6",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 bg-slate-50 rounded-lg border border-slate-200/60",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between mb-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiFacebook, { className: "text-[#1877F2] text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2 h-2 rounded-full ${status.channelsStatus.facebook.connected ? "bg-emerald-500" : "bg-slate-300"}` })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] font-[Manrope] font-bold text-[#7c839b] uppercase tracking-wider",
											children: "Page"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-xs font-semibold text-[#0b1c30] truncate mt-0.5",
											children: status.channelsStatus.facebook.name || (status.channelsStatus.facebook.connected ? "Connected" : "Disconnected")
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 bg-slate-50 rounded-lg border border-slate-200/60",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between mb-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiInstagram, { className: "text-[#E4405F] text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2 h-2 rounded-full ${status.channelsStatus.instagram.connected ? "bg-emerald-500" : "bg-slate-300"}` })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] font-[Manrope] font-bold text-[#7c839b] uppercase tracking-wider",
											children: "Instagram"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-xs font-semibold text-[#0b1c30] truncate mt-0.5",
											children: status.channelsStatus.instagram.username ? `@${status.channelsStatus.instagram.username}` : status.channelsStatus.instagram.connected ? "Connected" : "Disconnected"
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 bg-slate-50 rounded-lg border border-slate-200/60",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between mb-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiWhatsapp, { className: "text-[#25D366] text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2 h-2 rounded-full ${status.channelsStatus.whatsapp.connected ? "bg-emerald-500" : "bg-slate-300"}` })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] font-[Manrope] font-bold text-[#7c839b] uppercase tracking-wider",
											children: "WhatsApp"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-xs font-semibold text-[#0b1c30] truncate mt-0.5",
											children: status.channelsStatus.whatsapp.phone || (status.channelsStatus.whatsapp.connected ? "Connected" : "Disconnected")
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 bg-slate-50 rounded-lg border border-slate-200/60",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between mb-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStore, { className: "text-[#0668E1] text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2 h-2 rounded-full ${status.channelsStatus.commerce.connected ? "bg-emerald-500" : "bg-slate-300"}` })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] font-[Manrope] font-bold text-[#7c839b] uppercase tracking-wider",
											children: "Catalog"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-xs font-semibold text-[#0b1c30] truncate mt-0.5",
											children: status.channelsStatus.commerce.name || (status.channelsStatus.commerce.connected ? "Connected" : "Disconnected")
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 bg-slate-50 rounded-lg border border-slate-200/60",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between mb-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCampaign, { className: "text-[#0668E1] text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2 h-2 rounded-full ${status.channelsStatus.ads.connected ? "bg-emerald-500" : "bg-slate-300"}` })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] font-[Manrope] font-bold text-[#7c839b] uppercase tracking-wider",
											children: "Ads"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-xs font-semibold text-[#0b1c30] truncate mt-0.5",
											children: status.channelsStatus.ads.name || status.channelsStatus.ads.id || (status.channelsStatus.ads.connected ? "Connected" : "Disconnected")
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 bg-slate-50 rounded-lg border border-slate-200/60",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between mb-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTrackChanges, { className: "text-[#006c49] text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2 h-2 rounded-full ${status.channelsStatus.facebook.pixelId ? "bg-emerald-500" : "bg-slate-300"}` })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] font-[Manrope] font-bold text-[#7c839b] uppercase tracking-wider",
											children: "Pixel"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-xs font-semibold text-[#0b1c30] truncate mt-0.5",
											children: status.channelsStatus.facebook.pixelId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
												className: "font-mono text-[#006c49] text-[11px] font-bold",
												children: status.channelsStatus.facebook.pixelId
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#7c839b]",
												children: "Not linked"
											})
										})
									]
								})
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						id: "meta-asset-manager",
						className: "bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-serif font-bold text-[#0b1c30]",
								children: "Discovered Meta Assets"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-[Manrope] text-[#7c839b]",
								children: "Manage and select which specific Facebook Pages, Catalogs, WhatsApp accounts, or Pixels power your boutique."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start sm:self-auto flex-wrap",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										id: "tab-pages",
										onClick: () => setActiveAssetTab("pages"),
										className: `px-3 py-1.5 text-xs font-[Manrope] font-bold rounded-md transition-all cursor-pointer ${activeAssetTab === "pages" ? "bg-white text-[#0b1c30] shadow-xs" : "text-[#7c839b] hover:text-[#0b1c30]"}`,
										children: [
											"Pages (",
											status.assets?.pages?.length || 0,
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										id: "tab-catalogs",
										onClick: () => setActiveAssetTab("catalogs"),
										className: `px-3 py-1.5 text-xs font-[Manrope] font-bold rounded-md transition-all cursor-pointer ${activeAssetTab === "catalogs" ? "bg-white text-[#0b1c30] shadow-xs" : "text-[#7c839b] hover:text-[#0b1c30]"}`,
										children: [
											"Catalogs (",
											status.assets?.catalogs?.length || 0,
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										id: "tab-whatsapp",
										onClick: () => setActiveAssetTab("whatsapp"),
										className: `px-3 py-1.5 text-xs font-[Manrope] font-bold rounded-md transition-all cursor-pointer ${activeAssetTab === "whatsapp" ? "bg-white text-[#0b1c30] shadow-xs" : "text-[#7c839b] hover:text-[#0b1c30]"}`,
										children: [
											"WhatsApp (",
											status.assets?.whatsappAccounts?.length || 0,
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										id: "tab-ads",
										onClick: () => setActiveAssetTab("ads"),
										className: `px-3 py-1.5 text-xs font-[Manrope] font-bold rounded-md transition-all cursor-pointer ${activeAssetTab === "ads" ? "bg-white text-[#0b1c30] shadow-xs" : "text-[#7c839b] hover:text-[#0b1c30]"}`,
										children: [
											"Ads (",
											status.assets?.adAccounts?.length || 0,
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										id: "tab-pixels",
										onClick: () => setActiveAssetTab("pixels"),
										className: `px-3 py-1.5 text-xs font-[Manrope] font-bold rounded-md transition-all cursor-pointer ${activeAssetTab === "pixels" ? "bg-white text-[#0b1c30] shadow-xs" : "text-[#7c839b] hover:text-[#0b1c30]"}`,
										children: [
											"Pixels (",
											status.assets?.pixels?.length || 0,
											")"
										]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6",
							children: [
								activeAssetTab === "pages" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-4",
									children: status.assets?.pages?.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "p-8 text-center text-xs font-[Manrope] text-[#7c839b]",
										children: "No Facebook Pages found in this Meta Business account."
									}) : status.assets?.pages?.map((page) => {
										const isActive = status.channelsStatus.facebook.id === page.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${isActive ? "border-[#006c49] bg-emerald-50/20" : "border-slate-200 hover:border-slate-300 bg-white"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start gap-3.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-10 h-10 rounded-lg bg-[#1877F2]/10 text-[#1877F2] flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiFacebook, { className: "text-xl" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
														className: "text-sm font-serif font-bold text-[#0b1c30]",
														children: page.name
													}), isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "px-2 py-0.5 rounded-full text-[10px] font-[Manrope] font-bold bg-[#6cf8bb] text-[#00714d]",
														children: "ACTIVE"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-x-4 text-xs font-[Manrope] text-[#7c839b] mt-0.5",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["ID: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
															className: "font-mono text-slate-700",
															children: page.id
														})] }),
														page.category && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Category: ", page.category] }),
														page.instagramAccount && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "flex items-center gap-1 text-[#E4405F]",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiInstagram, { className: "text-xs" }),
																" @",
																page.instagramAccount.username
															]
														})
													]
												})] })]
											}), !isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												id: `select-page-${page.id}`,
												onClick: () => handleSelectAsset("page", page.id),
												disabled: selectingAsset === page.id,
												className: "px-4 py-2 border border-slate-200 hover:border-slate-300 text-[#0b1c30] text-xs font-[Manrope] font-bold rounded-lg transition-colors self-start sm:self-auto cursor-pointer",
												children: selectingAsset === page.id ? "Switching..." : "Set as Active Page"
											})]
										}, page.id);
									})
								}),
								activeAssetTab === "catalogs" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "p-4 rounded-xl border border-slate-200 bg-slate-50/50",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h5", {
												className: "text-xs font-[Manrope] font-bold text-[#0b1c30] flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStore, { className: "text-base text-[#0668E1]" }), "Fetch or Link Meta Catalog by ID"]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-[Manrope] text-[#7c839b] mt-0.5",
												children: "If your catalog belongs to a specific Meta Commerce Manager portfolio, enter its Catalog ID to query Meta Graph API and link it immediately."
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
												onSubmit: handleFetchCatalog,
												className: "flex items-center gap-2 w-full sm:w-auto",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													id: "meta-catalog-id-input",
													type: "text",
													value: customCatalogId,
													onChange: (e) => setCustomCatalogId(e.target.value),
													placeholder: "Enter Catalog ID...",
													className: "px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#006c49] bg-white w-full sm:w-56"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													id: "meta-fetch-catalog-btn",
													type: "submit",
													disabled: fetchingCatalog || !customCatalogId.trim(),
													className: "px-3 py-1.5 bg-[#006c49] text-white text-xs font-[Manrope] font-bold rounded-lg hover:bg-[#005236] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shrink-0",
													children: fetchingCatalog ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" }), "Fetching..."] }) : "Fetch & Link"
												})]
											})]
										})
									}), status.assets?.catalogs?.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-8 text-center text-xs font-[Manrope] text-[#7c839b] space-y-3 bg-white rounded-xl border border-slate-200",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStore, { className: "text-2xl" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-semibold text-slate-800 text-sm",
												children: "No product catalogs found automatically"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-500 mt-1 max-w-md mx-auto",
												children: "Meta accounts with multiple business portfolios or Commerce Manager setups may require a deeper resync, or you can link directly using your Catalog ID from Meta Commerce Manager above."
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex items-center justify-center gap-3 pt-2",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													id: "resync-catalogs-btn",
													onClick: handleSyncAssets,
													disabled: syncing,
													className: "px-4 py-2 bg-slate-100 hover:bg-slate-200 text-[#0b1c30] text-xs font-[Manrope] font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: `text-base ${syncing ? "animate-spin" : ""}` }), syncing ? "Re-syncing..." : "Re-sync Meta Assets"]
												})
											})
										]
									}) : status.assets?.catalogs?.map((catalog) => {
										const isActive = status.channelsStatus.commerce.id === catalog.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${isActive ? "border-[#006c49] bg-emerald-50/20" : "border-slate-200 hover:border-slate-300 bg-white"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start gap-3.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-10 h-10 rounded-lg bg-blue-50 text-[#0668E1] flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStore, { className: "text-xl" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
														className: "text-sm font-serif font-bold text-[#0b1c30]",
														children: catalog.name
													}), isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "px-2 py-0.5 rounded-full text-[10px] font-[Manrope] font-bold bg-[#6cf8bb] text-[#00714d]",
														children: "ACTIVE"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-x-4 text-xs font-[Manrope] text-[#7c839b] mt-0.5",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["ID: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
															className: "font-mono text-slate-700",
															children: catalog.id
														})] }),
														catalog.productCount !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Products: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: catalog.productCount })] }),
														catalog.vertical && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Type: ", catalog.vertical] })
													]
												})] })]
											}), !isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												id: `select-catalog-${catalog.id}`,
												onClick: () => handleSelectAsset("catalog", catalog.id),
												disabled: selectingAsset === catalog.id,
												className: "px-4 py-2 border border-slate-200 hover:border-slate-300 text-[#0b1c30] text-xs font-[Manrope] font-bold rounded-lg transition-colors self-start sm:self-auto cursor-pointer",
												children: selectingAsset === catalog.id ? "Switching..." : "Set as Active Catalog"
											})]
										}, catalog.id);
									})]
								}),
								activeAssetTab === "whatsapp" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-4",
									children: status.assets?.whatsappAccounts?.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "p-8 text-center text-xs font-[Manrope] text-[#7c839b] space-y-2",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "No WhatsApp Business Accounts found." })
									}) : status.assets?.whatsappAccounts?.map((waba) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-4 rounded-xl border border-slate-200 bg-white space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiWhatsapp, { className: "text-[#25D366] text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "text-sm font-serif font-bold text-[#0b1c30]",
													children: waba.name
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-xs font-mono text-[#7c839b]",
												children: ["WABA ID: ", waba.id]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "divide-y divide-slate-100",
											children: waba.phones.map((phone) => {
												const isActive = status.channelsStatus.whatsapp.phone === phone.displayPhoneNumber;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "py-2.5 flex items-center justify-between gap-4",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-xs font-semibold text-slate-900 font-mono",
																children: phone.displayPhoneNumber
															}),
															phone.verifiedName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "text-xs text-slate-500",
																children: [
																	"(",
																	phone.verifiedName,
																	")"
																]
															}),
															isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "px-2 py-0.5 rounded-full text-[9px] font-[Manrope] font-bold bg-[#6cf8bb] text-[#00714d]",
																children: "ACTIVE"
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "text-[11px] text-[#7c839b] mt-0.5",
														children: [
															"Phone ID: ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
																className: "font-mono",
																children: phone.id
															}),
															phone.qualityRating && ` • Quality: ${phone.qualityRating}`
														]
													})] }), !isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														id: `select-phone-${phone.id}`,
														onClick: () => handleSelectAsset("whatsapp", waba.id, phone.id),
														disabled: selectingAsset === waba.id,
														className: "px-3 py-1.5 border border-slate-200 hover:border-slate-300 text-[#0b1c30] text-xs font-[Manrope] font-bold rounded-lg transition-colors cursor-pointer",
														children: "Select Phone"
													})]
												}, phone.id);
											})
										})]
									}, waba.id))
								}),
								activeAssetTab === "ads" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-4",
									children: status.assets?.adAccounts?.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "p-8 text-center text-xs font-[Manrope] text-[#7c839b]",
										children: "No Ad Accounts discovered in this Meta Business account."
									}) : status.assets?.adAccounts?.map((ad) => {
										const isActive = status.channelsStatus.ads.id === ad.accountId || status.channelsStatus.ads.id === ad.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${isActive ? "border-[#006c49] bg-emerald-50/20" : "border-slate-200 hover:border-slate-300 bg-white"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start gap-3.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-10 h-10 rounded-lg bg-blue-50 text-[#0668E1] flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCampaign, { className: "text-xl" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
														className: "text-sm font-serif font-bold text-[#0b1c30]",
														children: ad.name
													}), isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "px-2 py-0.5 rounded-full text-[10px] font-[Manrope] font-bold bg-[#6cf8bb] text-[#00714d]",
														children: "ACTIVE"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-x-4 text-xs font-[Manrope] text-[#7c839b] mt-0.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Account ID: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "font-mono text-slate-700",
														children: ad.accountId
													})] }), ad.currency && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Currency: ", ad.currency] })]
												})] })]
											}), !isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												id: `select-ad-${ad.id}`,
												onClick: () => handleSelectAsset("adAccount", ad.id),
												disabled: selectingAsset === ad.id,
												className: "px-4 py-2 border border-slate-200 hover:border-slate-300 text-[#0b1c30] text-xs font-[Manrope] font-bold rounded-lg transition-colors self-start sm:self-auto cursor-pointer",
												children: selectingAsset === ad.id ? "Switching..." : "Set as Active Ad Account"
											})]
										}, ad.id);
									})
								}),
								activeAssetTab === "pixels" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-4",
									children: status.assets?.pixels?.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-8 text-center text-xs font-[Manrope] text-[#7c839b] space-y-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "No Meta Pixels or Datasets discovered in this Meta Business account." }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-[#7c839b]/80",
											children: "Ensure your Meta Ad Account or Business Portfolio has an active Pixel or Dataset created in Meta Events Manager."
										})]
									}) : status.assets?.pixels?.map((px) => {
										const isActive = status.channelsStatus.facebook.pixelId === px.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${isActive ? "border-emerald-300 bg-emerald-50/20 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-10 h-10 rounded-lg bg-emerald-50 text-[#006c49] flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTrackChanges, { className: "text-xl" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-sm font-semibold text-[#0b1c30]",
														children: px.name
													}), isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "px-2 py-0.5 rounded-full text-[10px] font-[Manrope] font-bold bg-[#6cf8bb] text-[#00714d]",
														children: "ACTIVE"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-x-4 text-xs font-[Manrope] text-[#7c839b] mt-0.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Pixel / Dataset ID: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "font-mono text-slate-700 font-semibold",
														children: px.id
													})] }), px.adAccountId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Linked Ad Account: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "font-mono text-slate-700",
														children: px.adAccountId
													})] })]
												})] })]
											}), !isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												id: `select-pixel-${px.id}`,
												onClick: () => handleSelectAsset("pixel", px.id),
												disabled: selectingAsset === px.id,
												className: "px-4 py-2 border border-slate-200 hover:border-slate-300 text-[#0b1c30] text-xs font-[Manrope] font-bold rounded-lg transition-colors self-start sm:self-auto cursor-pointer",
												children: selectingAsset === px.id ? "Switching..." : "Set as Active Pixel"
											})]
										}, px.id);
									})
								})
							]
						})]
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-8",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white rounded-xl p-8 sm:p-12 border border-slate-200/80 shadow-xs text-center max-w-[720px] mx-auto",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-16 h-16 rounded-2xl bg-blue-50 text-[#0668E1] flex items-center justify-center mx-auto mb-6",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-3xl" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-2xl sm:text-3xl font-serif font-bold text-[#0b1c30] mb-3",
									children: "Connect Once, Power Everything"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm sm:text-base font-[Manrope] text-[#7c839b] max-w-lg mx-auto mb-8 leading-relaxed",
									children: "Log in once with your Meta Business account to instantly link your Facebook Page, Instagram account, WhatsApp Business API, Product Catalog, and Ad campaigns—without copying and pasting API tokens."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col sm:flex-row items-center justify-center gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										id: "connect-meta-business-btn",
										onClick: handleConnect,
										disabled: connecting,
										className: "w-full sm:w-auto px-8 py-3.5 bg-[#0668E1] hover:bg-blue-700 text-white text-xs font-[Manrope] font-bold tracking-widest uppercase rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: connecting ? "Connecting..." : customConfigId.trim() ? `Log In with Config ID (${customConfigId.trim()})` : "Log In with Facebook" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										id: "enter-meta-config-btn",
										type: "button",
										onClick: () => setShowConfigIdInput(!showConfigIdInput),
										className: `w-full sm:w-auto px-6 py-3.5 border text-xs font-[Manrope] font-bold tracking-wider uppercase rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer ${showConfigIdInput ? "bg-blue-50 border-[#0668E1] text-[#0668E1]" : "bg-white border-[#c6c6cd] hover:bg-slate-50 text-[#0b1c30]"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTune, { className: "text-base text-[#0668E1]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showConfigIdInput ? "Close Configuration ID" : "Enter Meta Configuration ID" })]
									})]
								}),
								showConfigIdInput && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-5 p-4 bg-slate-50 border border-slate-200 rounded-xl text-left max-w-[540px] mx-auto transition-all",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between mb-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-xs font-[Manrope] font-bold text-[#0b1c30] uppercase tracking-wider",
												children: "Meta Business Login Configuration ID"
											}), customConfigId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setCustomConfigId(""),
												className: "text-[11px] font-[Manrope] font-semibold text-slate-400 hover:text-red-500 cursor-pointer",
												children: "Clear"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: customConfigId,
											onChange: (e) => setCustomConfigId(e.target.value),
											placeholder: "e.g. 104465837886960 (from Meta App > Configurations)",
											className: "w-full text-xs font-mono px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#0668E1]"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] font-[Manrope] text-[#7c839b] mt-1.5",
											children: "Applies your custom permission configuration from Meta App Dashboard instead of standard scopes."
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-[Manrope] text-slate-400 mt-5",
									children: "Opens the secure Meta OAuth 2.0 permission dialog to connect your business assets."
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 md:grid-cols-3 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-10 h-10 rounded-lg bg-blue-50 text-[#1877F2] flex items-center justify-center mb-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiFacebook, { className: "text-xl" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-serif font-bold text-[#0b1c30] mb-1",
											children: "Facebook & Instagram"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-[Manrope] text-[#7c839b] leading-relaxed",
											children: "Automatically extracts permanent Page tokens and Instagram business account IDs for publishing drops and tracking insights."
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-10 h-10 rounded-lg bg-emerald-50 text-[#25D366] flex items-center justify-center mb-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiWhatsapp, { className: "text-xl" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-serif font-bold text-[#0b1c30] mb-1",
											children: "WhatsApp Business"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-[Manrope] text-[#7c839b] leading-relaxed",
											children: "Discovers your registered WABA and official phone numbers. Auto-configures order notifications and VIP concierge journeys."
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mb-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStore, { className: "text-xl" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-serif font-bold text-[#0b1c30] mb-1",
											children: "Catalog & Ads"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-[Manrope] text-[#7c839b] leading-relaxed",
											children: "Links your Meta Commerce catalog for Instagram Shopping and binds your Ad Account for real-time campaign spend tracking."
										})
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden transition-all",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								id: "toggle-production-config-dropdown-btn",
								type: "button",
								onClick: () => setShowProductionConfig(!showProductionConfig),
								className: "w-full p-5 sm:p-6 flex items-center justify-between text-left hover:bg-slate-50/80 transition-colors cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-9 h-9 rounded-lg bg-blue-50 text-[#0668E1] flex items-center justify-center shrink-0",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTune, { className: "text-xl" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-serif font-bold text-[#0b1c30]",
											children: "Production Configuration & Meta Developer Settings"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] font-[Manrope] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full",
											children: "Live App Setup"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
										children: "Environment variables, HTTPS Strict enforcement, and OAuth redirect URIs."
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 shrink-0 ml-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-[Manrope] font-semibold text-[#0668E1] hidden sm:inline",
										children: showProductionConfig ? "Close Guide" : "Open Dropdown"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center",
										children: showProductionConfig ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdExpandLess, { className: "text-xl" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdExpandMore, { className: "text-xl" })
									})]
								})]
							}), showProductionConfig && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-6 pt-3 border-t border-slate-100 space-y-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 mt-0.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTune, { className: "text-lg" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "w-full",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-sm font-serif font-bold text-[#0b1c30] mb-1",
												children: "Production Configuration"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] text-[#7c839b] leading-relaxed mb-4",
												children: "To connect to a live Meta App in production, provide these environment variables:"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "bg-slate-50 rounded-lg p-3 font-mono text-xs text-slate-800 space-y-1",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "META_APP_ID=<your_meta_app_id>" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: () => copyToClipboard("META_APP_ID=", "app_id"),
															className: "text-slate-400 hover:text-slate-600 cursor-pointer",
															children: copiedKey === "app_id" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-green-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, {})
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "META_APP_SECRET=<your_meta_app_secret>" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: () => copyToClipboard("META_APP_SECRET=", "app_secret"),
															className: "text-slate-400 hover:text-slate-600 cursor-pointer",
															children: copiedKey === "app_secret" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-green-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, {})
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "META_CONFIG_ID=<optional_business_login_config_id>" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: () => copyToClipboard("META_CONFIG_ID=", "config_id"),
															className: "text-slate-400 hover:text-slate-600 cursor-pointer",
															children: copiedKey === "config_id" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-green-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, {})
														})]
													})
												]
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-3 pt-4 border-t border-slate-100",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-8 h-8 rounded-lg bg-blue-50 text-[#0668E1] flex items-center justify-center shrink-0 mt-0.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSecurity, { className: "text-lg" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "w-full",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "text-sm font-serif font-bold text-[#0b1c30]",
													children: "Meta Developer Security & OAuth Settings"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-[Manrope] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full self-start sm:self-auto",
													children: "HTTPS Strict Enforced"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs font-[Manrope] text-[#7c839b] leading-relaxed mb-4",
												children: [
													"To resolve the error ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "“Facebook has detected Prigid business inc isn't using a secure connection”" }),
													", ensure your app settings in the",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
														href: "https://developers.facebook.com/apps",
														target: "_blank",
														rel: "noopener noreferrer",
														className: "text-[#0668E1] hover:underline font-semibold inline-flex items-center gap-0.5",
														children: ["Meta Developer Portal ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-[10px]" })]
													}),
													" ",
													"use the following exact HTTPS URLs:"
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-1 gap-3",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "bg-slate-50 rounded-lg p-3 border border-slate-200/70",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between mb-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] font-[Manrope] font-bold uppercase tracking-wider text-slate-500",
																children: "1. Valid OAuth Redirect URI (Facebook Login Settings)"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																onClick: () => copyToClipboard(oauthRedirectUri, "redirect_uri"),
																className: "text-xs font-[Manrope] font-semibold text-[#0668E1] hover:text-blue-700 flex items-center gap-1 cursor-pointer",
																children: copiedKey === "redirect_uri" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-green-600 text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-green-600",
																	children: "Copied"
																})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy URI" })] })
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
															className: "block font-mono text-xs text-slate-800 break-all select-all",
															children: oauthRedirectUri
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "bg-slate-50 rounded-lg p-3 border border-slate-200/70",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between mb-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[11px] font-[Manrope] font-bold uppercase tracking-wider text-slate-500",
																	children: "2. App Domains (Settings > Basic)"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	onClick: () => copyToClipboard(currentHostname, "hostname"),
																	className: "text-xs font-[Manrope] font-semibold text-[#0668E1] hover:text-blue-700 flex items-center gap-1 cursor-pointer",
																	children: copiedKey === "hostname" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-green-600 text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "text-green-600",
																		children: "Copied"
																	})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy" })] })
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
																className: "block font-mono text-xs text-slate-800 break-all select-all",
																children: currentHostname
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "bg-slate-50 rounded-lg p-3 border border-slate-200/70",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between mb-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[11px] font-[Manrope] font-bold uppercase tracking-wider text-slate-500",
																	children: "3. Site URL (Settings > Website)"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	onClick: () => copyToClipboard(siteUrl, "site_url"),
																	className: "text-xs font-[Manrope] font-semibold text-[#0668E1] hover:text-blue-700 flex items-center gap-1 cursor-pointer",
																	children: copiedKey === "site_url" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-green-600 text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "text-green-600",
																		children: "Copied"
																	})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy" })] })
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
																className: "block font-mono text-xs text-slate-800 break-all select-all",
																children: siteUrl
															})]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "bg-slate-50 rounded-lg p-3 border border-slate-200/70",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between mb-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[11px] font-[Manrope] font-bold uppercase tracking-wider text-slate-500",
																	children: "4. Privacy Policy URL"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	onClick: () => copyToClipboard(privacyPolicyUrl, "privacy_url"),
																	className: "text-xs font-[Manrope] font-semibold text-[#0668E1] hover:text-blue-700 flex items-center gap-1 cursor-pointer",
																	children: copiedKey === "privacy_url" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-green-600 text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "text-green-600",
																		children: "Copied"
																	})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy" })] })
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
																className: "block font-mono text-xs text-slate-800 break-all select-all",
																children: privacyPolicyUrl
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "bg-slate-50 rounded-lg p-3 border border-slate-200/70",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between mb-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[11px] font-[Manrope] font-bold uppercase tracking-wider text-slate-500",
																	children: "5. Terms of Service URL"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	onClick: () => copyToClipboard(termsUrl, "terms_url"),
																	className: "text-xs font-[Manrope] font-semibold text-[#0668E1] hover:text-blue-700 flex items-center gap-1 cursor-pointer",
																	children: copiedKey === "terms_url" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-green-600 text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "text-green-600",
																		children: "Copied"
																	})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy" })] })
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
																className: "block font-mono text-xs text-slate-800 break-all select-all",
																children: termsUrl
															})]
														})]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-4 p-3.5 bg-blue-50/50 rounded-lg border border-blue-100 text-xs font-[Manrope] text-slate-700 space-y-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "font-bold text-[#0b1c30] flex items-center gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-[#0668E1] text-sm" }), "Required Settings in Meta for “Prigid business inc”:"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
													className: "list-disc list-inside space-y-1 text-slate-600 pl-1",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
															"In ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Facebook Login for Business > Settings" }),
															": Ensure ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Enforce HTTPS" }),
															" is ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "ON" }),
															"."
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
															"Under ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Valid OAuth Redirect URIs" }),
															": Add ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: oauthRedirectUri }),
															" and remove any plain ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "http://" }),
															" URIs."
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
															"In ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "App settings > Basic" }),
															": Ensure ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Site URL" }),
															", ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Privacy Policy URL" }),
															", and ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Terms of Service URL" }),
															" all use ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "https://" }),
															"."
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Missing WhatsApp in Config UI?" }), " If WhatsApp is not included when selecting assets during the Facebook Login for Business configuration process, it is because Facebook Login for Business UI does not natively support WhatsApp asset selection out of the box in the visual builder yet. To connect WhatsApp, simply leave the Configuration ID blank on this page to use the default unified suite."] })
													]
												})]
											})
										]
									})]
								})]
							})]
						})
					]
				})
			]
		})
	});
}
export { AdminMetaBusinessPage as default };

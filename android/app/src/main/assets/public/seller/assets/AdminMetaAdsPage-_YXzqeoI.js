import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Bn as MdRepeat, Ft as MdInsights, Ir as require_react, K as MdCloudUpload, N as MdCampaign, Q as MdDelete, Rn as MdRefresh, Rt as MdKey, U as MdClose, Ut as MdLayers, Wt as MdLink, bn as MdPeople, br as MdVisibility, g as MdAdd, gn as MdPause, it as MdEdit, jn as MdPlayArrow, k as MdBarChart, kn as MdPhotoLibrary, m as MdAccountBalance, v as MdAdsClick, vn as MdPayments, w as MdAttachMoney, x as MdArrowBack, xn as MdPercent } from "./vendor-icons-Ysi-2o-0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminMetaAdsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var DATE_PRESETS = [
	{
		value: "maximum",
		label: "Lifetime (All Time)"
	},
	{
		value: "last_30d",
		label: "Last 30 Days"
	},
	{
		value: "last_14d",
		label: "Last 14 Days"
	},
	{
		value: "last_7d",
		label: "Last 7 Days"
	},
	{
		value: "today",
		label: "Today"
	},
	{
		value: "yesterday",
		label: "Yesterday"
	},
	{
		value: "this_month",
		label: "This Month"
	},
	{
		value: "last_month",
		label: "Last Month"
	},
	{
		value: "last_90d",
		label: "Last 90 Days"
	}
];
var CAMPAIGN_OBJECTIVES = [
	{
		value: "OUTCOME_SALES",
		label: "Sales & Conversions"
	},
	{
		value: "OUTCOME_TRAFFIC",
		label: "Traffic & Link Clicks"
	},
	{
		value: "OUTCOME_AWARENESS",
		label: "Brand Awareness & Reach"
	},
	{
		value: "OUTCOME_ENGAGEMENT",
		label: "Post Engagement"
	},
	{
		value: "OUTCOME_LEADS",
		label: "Lead Generation"
	}
];
function MetricCard({ label, value, icon, sub }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-white border border-slate-200 rounded-2xl p-5 shadow-xs",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 mb-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-lg text-[#1877F2]",
					children: icon
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500 font-medium",
					children: label
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-2xl font-bold text-slate-900",
				children: value
			}),
			sub && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-slate-400 mt-1",
				children: sub
			})
		]
	});
}
function AdminMetaAdsPage() {
	const [tab, setTab] = (0, import_react.useState)("credentials");
	const [creds, setCreds] = (0, import_react.useState)({
		ad_account_id: "",
		page_access_token: "",
		source: ""
	});
	const [metaStatus, setMetaStatus] = (0, import_react.useState)(null);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [saveMsg, setSaveMsg] = (0, import_react.useState)("");
	const [account, setAccount] = (0, import_react.useState)(null);
	const [accountErr, setAccountErr] = (0, import_react.useState)("");
	const [accountLoading, setAccountLoading] = (0, import_react.useState)(false);
	const [insights, setInsights] = (0, import_react.useState)(null);
	const [insightsErr, setInsightsErr] = (0, import_react.useState)("");
	const [insightsLoading, setInsightsLoading] = (0, import_react.useState)(false);
	const [insightsFetched, setInsightsFetched] = (0, import_react.useState)(false);
	const [insightsHasActivity, setInsightsHasActivity] = (0, import_react.useState)(false);
	const [insightsActId, setInsightsActId] = (0, import_react.useState)("");
	const [datePreset, setDatePreset] = (0, import_react.useState)("maximum");
	const [campaigns, setCampaigns] = (0, import_react.useState)([]);
	const [campaignsLoading, setCampaignsLoading] = (0, import_react.useState)(false);
	const [campaignsErr, setCampaignsErr] = (0, import_react.useState)("");
	const [adSets, setAdSets] = (0, import_react.useState)([]);
	const [adSetsLoading, setAdSetsLoading] = (0, import_react.useState)(false);
	const [adSetsErr, setAdSetsErr] = (0, import_react.useState)("");
	const [adSetCampaignFilter, setAdSetCampaignFilter] = (0, import_react.useState)("all");
	const [ads, setAds] = (0, import_react.useState)([]);
	const [adsLoading, setAdsLoading] = (0, import_react.useState)(false);
	const [adsErr, setAdsErr] = (0, import_react.useState)("");
	const [adAdSetFilter, setAdAdSetFilter] = (0, import_react.useState)("all");
	const [actionMsg, setActionMsg] = (0, import_react.useState)("");
	const [isCreatingCampaign, setIsCreatingCampaign] = (0, import_react.useState)(false);
	const [campaignForm, setCampaignForm] = (0, import_react.useState)({
		name: "",
		objective: "OUTCOME_SALES",
		dailyBudget: "20.00",
		status: "PAUSED"
	});
	const [campaignSaving, setCampaignSaving] = (0, import_react.useState)(false);
	const [editingCampaign, setEditingCampaign] = (0, import_react.useState)(null);
	const [editCampaignForm, setEditCampaignForm] = (0, import_react.useState)({
		name: "",
		dailyBudget: ""
	});
	const [campaignUpdating, setCampaignUpdating] = (0, import_react.useState)(false);
	const [deletingCampaign, setDeletingCampaign] = (0, import_react.useState)(null);
	const [deleteCampaignLoading, setDeleteCampaignLoading] = (0, import_react.useState)(false);
	const [insightsCampaign, setInsightsCampaign] = (0, import_react.useState)(null);
	const [campaignInsights, setCampaignInsights] = (0, import_react.useState)(null);
	const [campaignInsightsLoading, setCampaignInsightsLoading] = (0, import_react.useState)(false);
	const [campaignInsightsErr, setCampaignInsightsErr] = (0, import_react.useState)("");
	const [campaignPreset, setCampaignPreset] = (0, import_react.useState)("maximum");
	const [isCreatingAdSet, setIsCreatingAdSet] = (0, import_react.useState)(false);
	const [adSetForm, setAdSetForm] = (0, import_react.useState)({
		name: "",
		campaignId: "",
		dailyBudget: "10.00",
		optimizationGoal: "OFFSITE_CONVERSIONS",
		billingEvent: "IMPRESSIONS",
		status: "PAUSED"
	});
	const [adSetSaving, setAdSetSaving] = (0, import_react.useState)(false);
	const [isCreatingAd, setIsCreatingAd] = (0, import_react.useState)(false);
	const [adForm, setAdForm] = (0, import_react.useState)({
		name: "",
		adSetId: "",
		headline: "",
		message: "",
		link: window.location.origin,
		imageUrl: "",
		status: "PAUSED"
	});
	const [adSaving, setAdSaving] = (0, import_react.useState)(false);
	const [adMediaSource, setAdMediaSource] = (0, import_react.useState)("upload");
	const [adUploadingImage, setAdUploadingImage] = (0, import_react.useState)(false);
	const [adUploadError, setAdUploadError] = (0, import_react.useState)(null);
	const adFileInputRef = (0, import_react.useRef)(null);
	const handleAdFileUpload = async (file) => {
		if (!file.type.startsWith("image/")) {
			setAdUploadError("Please upload an image file (JPG, PNG, WebP, GIF, AVIF).");
			return;
		}
		setAdUploadingImage(true);
		setAdUploadError(null);
		const formData = new FormData();
		formData.append("files", file);
		try {
			const res = await fetch("/api/upload", {
				method: "POST",
				body: formData
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || "Upload failed");
			const uploadedUrl = data.urls?.[0] || data.url;
			if (uploadedUrl) {
				setAdForm((prev) => ({
					...prev,
					imageUrl: uploadedUrl
				}));
				setActionMsg("Image uploaded successfully for ad creative.");
			}
		} catch (err) {
			setAdUploadError(err.message || "Failed to upload image.");
		} finally {
			setAdUploadingImage(false);
			if (adFileInputRef.current) adFileInputRef.current.value = "";
		}
	};
	(0, import_react.useEffect)(() => {
		fetch("/api/channels/credentials/ads", { credentials: "include" }).then((r) => r.json()).then((d) => {
			setCreds({
				ad_account_id: d.ad_account_id ?? "",
				page_access_token: d.page_access_token ?? "",
				source: d.source ?? ""
			});
		}).catch(() => {});
		fetch("/api/channels/meta/status", { credentials: "include" }).then((r) => r.json()).then((m) => {
			setMetaStatus(m);
		}).catch(() => {});
	}, []);
	async function fetchAccount() {
		setAccountLoading(true);
		setAccountErr("");
		try {
			const r = await fetch("/api/facebook/ads/account", { credentials: "include" });
			const d = await r.json();
			if (!r.ok) setAccountErr(d.error ?? "Failed");
			else setAccount(d);
		} catch {
			setAccountErr("Network error");
		}
		setAccountLoading(false);
	}
	async function fetchInsights(presetToUse) {
		const p = presetToUse ?? datePreset;
		setInsightsLoading(true);
		setInsightsErr("");
		try {
			const r = await fetch(`/api/facebook/ads/insights?date_preset=${p}`, { credentials: "include" });
			const d = await r.json();
			setInsightsFetched(true);
			if (!r.ok) {
				setInsightsErr(d.error ?? "Failed to fetch insights from Meta Graph API.");
				setInsights(null);
			} else {
				setInsightsActId(d.actId || creds.ad_account_id);
				if (d.data && d.data.length > 0) {
					setInsights(d.data[0]);
					setInsightsHasActivity(true);
				} else {
					setInsights({
						impressions: "0",
						clicks: "0",
						spend: "0.00",
						ctr: "0.00",
						cpc: "0.00",
						reach: "0",
						frequency: "0.00"
					});
					setInsightsHasActivity(false);
				}
			}
		} catch {
			setInsightsErr("Network error connecting to Meta Ads insights endpoint.");
			setInsights(null);
		}
		setInsightsLoading(false);
	}
	async function fetchCampaigns() {
		setCampaignsLoading(true);
		setCampaignsErr("");
		try {
			const r = await fetch("/api/facebook/ads/campaigns", { credentials: "include" });
			const d = await r.json();
			if (!r.ok) setCampaignsErr(d.error ?? "Failed to load campaigns.");
			else setCampaigns(d.data ?? []);
		} catch {
			setCampaignsErr("Network error");
		}
		setCampaignsLoading(false);
	}
	async function fetchAdSets(campId) {
		setAdSetsLoading(true);
		setAdSetsErr("");
		try {
			const q = campId && campId !== "all" ? `?campaign_id=${encodeURIComponent(campId)}` : "";
			const r = await fetch(`/api/facebook/ads/adsets${q}`, { credentials: "include" });
			const d = await r.json();
			if (!r.ok) setAdSetsErr(d.error ?? "Failed to load ad sets.");
			else setAdSets(d.data ?? []);
		} catch {
			setAdSetsErr("Network error");
		}
		setAdSetsLoading(false);
	}
	async function fetchAds(adsetId) {
		setAdsLoading(true);
		setAdsErr("");
		try {
			const q = adsetId && adsetId !== "all" ? `?adset_id=${encodeURIComponent(adsetId)}` : "";
			const r = await fetch(`/api/facebook/ads/ads${q}`, { credentials: "include" });
			const d = await r.json();
			if (!r.ok) setAdsErr(d.error ?? "Failed to load ads.");
			else setAds(d.data ?? []);
		} catch {
			setAdsErr("Network error");
		}
		setAdsLoading(false);
	}
	async function toggleCampaignStatus(c) {
		const nextStatus = c.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
		try {
			const r = await fetch(`/api/facebook/ads/campaigns/${c.id}/status`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ status: nextStatus })
			});
			const d = await r.json();
			if (!r.ok) setActionMsg(`Error: ${d.error || "Failed to update campaign status."}`);
			else {
				setCampaigns((prev) => prev.map((item) => item.id === c.id ? {
					...item,
					status: nextStatus
				} : item));
				setActionMsg(`Campaign "${c.name}" status updated to ${nextStatus}.`);
			}
		} catch {
			setActionMsg("Network error updating campaign status.");
		}
	}
	async function handleCreateCampaign() {
		if (!campaignForm.name.trim()) return;
		setCampaignSaving(true);
		try {
			const r = await fetch("/api/facebook/ads/campaigns", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({
					name: campaignForm.name,
					objective: campaignForm.objective,
					status: campaignForm.status,
					daily_budget: campaignForm.dailyBudget ? parseFloat(campaignForm.dailyBudget) : void 0
				})
			});
			const d = await r.json();
			if (!r.ok) setActionMsg(`Error: ${d.error || "Failed to create campaign."}`);
			else {
				setIsCreatingCampaign(false);
				setCampaignForm({
					name: "",
					objective: "OUTCOME_SALES",
					dailyBudget: "20.00",
					status: "PAUSED"
				});
				setActionMsg("Campaign successfully created on Meta Ads.");
				fetchCampaigns();
			}
		} catch {
			setActionMsg("Network error creating campaign.");
		}
		setCampaignSaving(false);
	}
	function startEditCampaign(c) {
		setEditingCampaign(c);
		const rawBudget = c.daily_budget ? (parseInt(c.daily_budget) / 100).toFixed(2) : "";
		setEditCampaignForm({
			name: c.name,
			dailyBudget: rawBudget
		});
	}
	async function handleSaveCampaign() {
		if (!editingCampaign) return;
		setCampaignUpdating(true);
		try {
			const r = await fetch(`/api/facebook/ads/campaigns/${editingCampaign.id}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({
					name: editCampaignForm.name,
					daily_budget: editCampaignForm.dailyBudget ? parseFloat(editCampaignForm.dailyBudget) : void 0
				})
			});
			const d = await r.json();
			if (!r.ok) setActionMsg(`Error: ${d.error || "Failed to update campaign."}`);
			else {
				setCampaigns((prev) => prev.map((c) => c.id === editingCampaign.id ? {
					...c,
					name: editCampaignForm.name,
					daily_budget: editCampaignForm.dailyBudget ? String(Math.round(parseFloat(editCampaignForm.dailyBudget) * 100)) : c.daily_budget
				} : c));
				setEditingCampaign(null);
				setActionMsg("Campaign updated on Meta Ads.");
			}
		} catch {
			setActionMsg("Network error updating campaign.");
		}
		setCampaignUpdating(false);
	}
	async function handleConfirmDeleteCampaign() {
		if (!deletingCampaign) return;
		setDeleteCampaignLoading(true);
		try {
			const r = await fetch(`/api/facebook/ads/campaigns/${deletingCampaign.id}`, {
				method: "DELETE",
				credentials: "include"
			});
			const d = await r.json();
			if (!r.ok) setActionMsg(`Error: ${d.error || "Failed to delete campaign."}`);
			else {
				setCampaigns((prev) => prev.filter((c) => c.id !== deletingCampaign.id));
				setActionMsg(`Campaign "${deletingCampaign.name}" deleted from Meta.`);
				setDeletingCampaign(null);
			}
		} catch {
			setActionMsg("Network error deleting campaign.");
		}
		setDeleteCampaignLoading(false);
	}
	async function openCampaignInsights(c, preset) {
		const p = preset ?? campaignPreset;
		setInsightsCampaign(c);
		setCampaignInsights(null);
		setCampaignInsightsErr("");
		setCampaignInsightsLoading(true);
		try {
			const r = await fetch(`/api/facebook/ads/campaigns/${c.id}/insights?date_preset=${p}`, { credentials: "include" });
			const d = await r.json();
			if (!r.ok) setCampaignInsightsErr(d.error || "Failed to load campaign performance insights.");
			else if (d.data && d.data.length > 0) setCampaignInsights(d.data[0]);
			else setCampaignInsights({
				impressions: "0",
				clicks: "0",
				spend: "0",
				ctr: "0",
				cpc: "0",
				reach: "0"
			});
		} catch {
			setCampaignInsightsErr("Network error fetching campaign insights.");
		}
		setCampaignInsightsLoading(false);
	}
	async function toggleAdSetStatus(as) {
		const nextStatus = as.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
		try {
			const r = await fetch(`/api/facebook/ads/adsets/${as.id}/status`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ status: nextStatus })
			});
			const d = await r.json();
			if (!r.ok) setActionMsg(`Error: ${d.error || "Failed to update ad set status."}`);
			else {
				setAdSets((prev) => prev.map((item) => item.id === as.id ? {
					...item,
					status: nextStatus
				} : item));
				setActionMsg(`Ad Set "${as.name}" status updated to ${nextStatus}.`);
			}
		} catch {
			setActionMsg("Network error updating ad set status.");
		}
	}
	async function handleCreateAdSet() {
		if (!adSetForm.name.trim() || !adSetForm.campaignId) {
			setActionMsg("Error: Please provide a name and select a Campaign.");
			return;
		}
		setAdSetSaving(true);
		try {
			const r = await fetch("/api/facebook/ads/adsets", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({
					name: adSetForm.name,
					campaign_id: adSetForm.campaignId,
					daily_budget: adSetForm.dailyBudget ? parseFloat(adSetForm.dailyBudget) : void 0,
					optimization_goal: adSetForm.optimizationGoal,
					billing_event: adSetForm.billingEvent
				})
			});
			const d = await r.json();
			if (!r.ok) setActionMsg(`Error: ${d.error || "Failed to create ad set."}`);
			else {
				setIsCreatingAdSet(false);
				setAdSetForm({
					name: "",
					campaignId: "",
					dailyBudget: "10.00",
					optimizationGoal: "OFFSITE_CONVERSIONS",
					billingEvent: "IMPRESSIONS",
					status: "PAUSED"
				});
				setActionMsg("Ad Set created successfully.");
				fetchAdSets(adSetCampaignFilter);
			}
		} catch {
			setActionMsg("Network error creating ad set.");
		}
		setAdSetSaving(false);
	}
	async function toggleAdStatus(a) {
		const nextStatus = a.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
		try {
			const r = await fetch(`/api/facebook/ads/ads/${a.id}/status`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ status: nextStatus })
			});
			const d = await r.json();
			if (!r.ok) setActionMsg(`Error: ${d.error || "Failed to update ad status."}`);
			else {
				setAds((prev) => prev.map((item) => item.id === a.id ? {
					...item,
					status: nextStatus
				} : item));
				setActionMsg(`Ad "${a.name}" status updated to ${nextStatus}.`);
			}
		} catch {
			setActionMsg("Network error updating ad status.");
		}
	}
	async function handleCreateAd() {
		if (!adForm.name.trim() || !adForm.adSetId) {
			setActionMsg("Error: Please provide a name and select an Ad Set.");
			return;
		}
		setAdSaving(true);
		try {
			const r = await fetch("/api/facebook/ads/ads", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({
					name: adForm.name,
					adset_id: adForm.adSetId,
					headline: adForm.headline,
					message: adForm.message,
					link: adForm.link,
					image_url: adForm.imageUrl || void 0
				})
			});
			const d = await r.json();
			if (!r.ok) setActionMsg(`Error: ${d.error || "Failed to create ad."}`);
			else {
				setIsCreatingAd(false);
				setAdForm({
					name: "",
					adSetId: "",
					headline: "",
					message: "",
					link: window.location.origin,
					imageUrl: "",
					status: "PAUSED"
				});
				setActionMsg("Ad and Creative created successfully on Meta.");
				fetchAds(adAdSetFilter);
			}
		} catch {
			setActionMsg("Network error creating ad.");
		}
		setAdSaving(false);
	}
	const accountStatusLabel = (s) => {
		return s != null ? {
			1: "Active",
			2: "Disabled",
			3: "Unsettled",
			7: "Pending",
			9: "In Grace Period",
			100: "Pending Closure",
			101: "Closed",
			201: "Any Active"
		}[s] ?? `Status ${s}` : "—";
	};
	const tabs = [
		{
			id: "credentials",
			label: "Credentials",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, {})
		},
		{
			id: "account",
			label: "Account",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAccountBalance, {})
		},
		{
			id: "insights",
			label: "Insights",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdBarChart, {})
		},
		{
			id: "campaigns",
			label: "Campaigns",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCampaign, {})
		},
		{
			id: "adsets",
			label: "Ad Sets",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLayers, {})
		},
		{
			id: "ads",
			label: "Ads & Creatives",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoLibrary, {})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex-1 ml-0 p-6 max-w-5xl mx-auto space-y-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center justify-between",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								href: "/channels",
								className: "text-slate-400 hover:text-slate-600 transition-colors",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowBack, { className: "text-xl" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 rounded-xl bg-[#1877F2] flex items-center justify-center text-white shadow-xs",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCampaign, { className: "text-xl" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-xl font-semibold text-slate-900 font-serif",
								children: "Meta Ads Manager"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 font-[Manrope]",
								children: "Live campaigns, ad sets, creatives, and real-time conversion insights"
							})] })
						]
					})
				}),
				actionMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `p-3 rounded-xl text-xs font-semibold font-[Manrope] flex items-center justify-between ${actionMsg.startsWith("Error") ? "bg-red-50 text-red-700 border border-red-200" : "bg-emerald-50 text-emerald-800 border border-emerald-200"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: actionMsg }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setActionMsg(""),
						className: "hover:opacity-75",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-sm" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-1 bg-slate-100 rounded-xl p-1 w-fit",
					children: tabs.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => {
							setTab(t.id);
							if (t.id === "account") fetchAccount();
							if (t.id === "campaigns") fetchCampaigns();
							if (t.id === "insights") fetchInsights();
							if (t.id === "adsets") {
								fetchCampaigns();
								fetchAdSets();
							}
							if (t.id === "ads") {
								fetchAdSets();
								fetchAds();
							}
						},
						className: `flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all font-[Manrope] ${tab === t.id ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-700"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-base",
							children: t.icon
						}), t.label]
					}, t.id))
				}),
				tab === "credentials" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-6 space-y-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-6 bg-slate-50 border border-slate-200 rounded-xl",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 mb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, { className: "text-2xl text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-[Manrope] font-bold text-black",
								children: "Managed via Platform Environment Variables"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-[Manrope] text-slate-500 mt-1",
								children: "Manual entry of Meta Ads credentials is disabled in this environment."
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
							className: "space-y-2 text-xs font-[Manrope] text-slate-600 list-disc list-inside",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold text-slate-800",
								children: "Ad Account ID"
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold text-slate-800",
								children: "Access Token"
							}) })]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6 p-4 bg-blue-50 border border-blue-100 rounded-xl",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-blue-900 mb-2",
							children: "Required Permissions"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-2",
							children: [
								"ads_read",
								"ads_management",
								"business_management"
							].map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-2 py-0.5 bg-white border border-blue-200 rounded text-xs text-blue-700 font-mono",
								children: p
							}, p))
						})]
					})]
				}),
				tab === "account" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between mb-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: "Ad Account Details"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 font-[Manrope]",
								children: "Status, spend, and currency for your connected Ad Account"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: fetchAccount,
								disabled: accountLoading,
								className: "flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "text-base" }), accountLoading ? "Loading…" : "Refresh"]
							})]
						}),
						accountErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600 mb-4",
							children: accountErr
						}),
						!account && !accountErr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-center py-12 text-slate-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAccountBalance, { className: "text-4xl mb-3 mx-auto block" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm",
								children: "Click Refresh to load your ad account"
							})]
						}),
						account && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-4 bg-slate-50 rounded-xl md:col-span-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500 mb-1 font-medium",
											children: "Account Name & ID"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-lg font-bold text-slate-900",
											children: account.name
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs font-mono text-slate-400 mt-0.5",
											children: ["act_", account.id]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-4 bg-slate-50 rounded-xl",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 mb-1 font-medium",
										children: "Status"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-base font-bold text-slate-900 flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2.5 h-2.5 rounded-full ${account.account_status === 1 ? "bg-emerald-500" : "bg-amber-500"}` }), accountStatusLabel(account.account_status)]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-4 bg-slate-50 rounded-xl",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 mb-1 font-medium",
										children: "Currency"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-base font-bold text-slate-900",
										children: account.currency
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-4 bg-slate-50 rounded-xl",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 mb-1 font-medium",
										children: "Total Spent"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xl font-bold text-slate-900",
										children: account.amount_spent ? `${(parseFloat(account.amount_spent) / 100).toFixed(2)} ${account.currency}` : "—"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-4 bg-[#006c49]/5 rounded-xl border border-[#006c49]/20",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-[#006c49] mb-1 font-semibold",
										children: "Account Balance"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xl font-bold text-[#006c49]",
										children: account.balance ? `${(parseFloat(account.balance) / 100).toFixed(2)} ${account.currency}` : "—"
									})]
								})
							]
						})
					]
				}),
				tab === "insights" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-semibold text-slate-700",
									children: "Date Range:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: datePreset,
									onChange: (e) => {
										const nextP = e.target.value;
										setDatePreset(nextP);
										fetchInsights(nextP);
									},
									className: "border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006c49]/20 bg-white font-medium",
									children: DATE_PRESETS.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: p.value,
										children: p.label
									}, p.value))
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => fetchInsights(),
									disabled: insightsLoading,
									className: "flex items-center gap-2 px-4 py-2 bg-[#1877F2] text-white rounded-lg text-sm font-semibold hover:bg-[#1564d3] disabled:opacity-50 transition-colors shadow-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: `text-base ${insightsLoading ? "animate-spin" : ""}` }), insightsLoading ? "Querying Meta Graph API…" : "Refresh Insights"]
								})
							})]
						}),
						insightsErr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "font-semibold flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-red-500" }), "Meta Graph API Error"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-mono",
									children: insightsErr
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-red-600 mt-2",
									children: [
										"Tip: Verify your Ad Account ID (",
										creds.ad_account_id || "not configured",
										") in the Credentials tab and ensure your Access Token has ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "ads_read" }),
										" or ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "ads_management" }),
										" permissions."
									]
								})
							]
						}),
						!insightsFetched && !insightsLoading && !insightsErr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-center py-12 text-slate-400 bg-white rounded-2xl border border-slate-200",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdBarChart, { className: "text-4xl mb-3 mx-auto block text-slate-300" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium text-slate-600",
									children: "No Insights Query Loaded Yet"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-400 mt-1",
									children: "Select your date range and click \"Refresh Insights\" to pull live delivery stats from Meta."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => fetchInsights(),
									className: "mt-4 px-4 py-2 bg-[#1877F2] text-white rounded-lg text-xs font-bold hover:bg-[#1564d3]",
									children: "Load Insights Now"
								})
							]
						}),
						insightsFetched && !insightsErr && insights && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `p-3.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${insightsHasActivity ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-slate-50 border-slate-200 text-slate-700"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2.5 h-2.5 rounded-full shrink-0 ${insightsHasActivity ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: insightsHasActivity ? `Meta Graph API: Live delivery & performance data loaded for Ad Account ${insightsActId || creds.ad_account_id}` : `Meta Graph API: Query succeeded. 0 delivery events or spend recorded during ${DATE_PRESETS.find((p) => p.value === datePreset)?.label || datePreset}.` })]
								}), !insightsHasActivity && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => {
										setDatePreset("maximum");
										fetchInsights("maximum");
									},
									className: "text-xs font-bold text-[#1877F2] hover:underline",
									children: "Try Lifetime (All Time) →"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 lg:grid-cols-4 gap-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
										label: "Impressions",
										value: parseInt(insights.impressions ?? "0").toLocaleString(),
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVisibility, {})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
										label: "Link / Ad Clicks",
										value: parseInt(insights.clicks ?? "0").toLocaleString(),
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdsClick, {})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
										label: "Total Spend",
										value: `$${parseFloat(insights.spend ?? "0").toFixed(2)}`,
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPayments, {})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
										label: "Click-Through Rate (CTR)",
										value: insights.ctr ? `${parseFloat(insights.ctr).toFixed(2)}%` : "0.00%",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPercent, {})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
										label: "Cost Per Click (CPC)",
										value: insights.cpc ? `$${parseFloat(insights.cpc).toFixed(2)}` : "$0.00",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAttachMoney, {})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
										label: "Unique Reach",
										value: parseInt(insights.reach ?? "0").toLocaleString(),
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPeople, {})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
										label: "Frequency",
										value: insights.frequency ? parseFloat(insights.frequency).toFixed(2) : "0.00",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRepeat, {}),
										sub: "avg. impressions / user"
									})
								]
							})]
						})
					]
				}),
				tab === "campaigns" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-6 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: "Ad Campaigns"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 font-[Manrope]",
								children: "Create, toggle, budget, and analyze your Meta Ad campaigns"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setIsCreatingCampaign(true),
									className: "flex items-center gap-1.5 px-3.5 py-2 bg-[#006c49] text-white rounded-lg text-xs font-bold hover:bg-emerald-800 shadow-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-base" }), " Create Campaign"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: fetchCampaigns,
									disabled: campaignsLoading,
									className: "flex items-center gap-2 px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "text-base" }), campaignsLoading ? "Loading…" : "Refresh"]
								})]
							})]
						}),
						campaignsErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600",
							children: campaignsErr
						}),
						!campaigns.length && !campaignsErr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-center py-12 text-slate-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCampaign, { className: "text-4xl mb-3 mx-auto block" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm",
								children: "No campaigns found. Click \"Create Campaign\" or Refresh."
							})]
						}),
						campaigns.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-b border-slate-100 text-xs text-slate-500 font-semibold",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-left",
											children: "Campaign Name"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-left",
											children: "Status"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-left",
											children: "Objective"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-right",
											children: "Daily Budget"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-right",
											children: "Actions"
										})
									]
								}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-slate-50",
									children: campaigns.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-slate-50",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "font-semibold text-slate-800",
													children: c.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-[10px] font-mono text-slate-400",
													children: ["ID: ", c.id]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `px-2.5 py-1 rounded-full text-xs font-bold font-[Manrope] inline-flex items-center gap-1 ${c.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : c.status === "PAUSED" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${c.status === "ACTIVE" ? "bg-emerald-600" : "bg-amber-600"}` }), c.status]
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 text-slate-600 text-xs font-medium",
												children: c.objective?.replace(/_/g, " ")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 text-right font-medium text-slate-700",
												children: c.daily_budget ? `$${(parseInt(c.daily_budget) / 100).toFixed(2)}` : "—"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 text-right",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-end gap-1.5",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: () => toggleCampaignStatus(c),
															title: c.status === "ACTIVE" ? "Pause Campaign" : "Activate Campaign",
															className: `p-1.5 rounded-lg border text-xs font-bold transition-colors ${c.status === "ACTIVE" ? "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100" : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"}`,
															children: c.status === "ACTIVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPause, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPlayArrow, {})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: () => openCampaignInsights(c),
															title: "Campaign Insights",
															className: "p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInsights, {})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: () => startEditCampaign(c),
															title: "Edit Campaign",
															className: "p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEdit, {})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: () => setDeletingCampaign(c),
															title: "Delete Campaign",
															className: "p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, {})
														})
													]
												})
											})
										]
									}, c.id))
								})]
							})
						})
					]
				}),
				tab === "adsets" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-6 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: "Ad Sets"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 font-[Manrope]",
								children: "Manage budget, targeting, and optimization goals"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => {
										if (campaigns.length === 0) fetchCampaigns();
										setIsCreatingAdSet(true);
									},
									className: "flex items-center gap-1.5 px-3.5 py-2 bg-[#006c49] text-white rounded-lg text-xs font-bold hover:bg-emerald-800 shadow-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-base" }), " Create Ad Set"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => fetchAdSets(adSetCampaignFilter),
									disabled: adSetsLoading,
									className: "flex items-center gap-2 px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "text-base" }), adSetsLoading ? "Loading…" : "Refresh"]
								})]
							})]
						}),
						campaigns.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-600",
								children: "Filter by Campaign:"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: adSetCampaignFilter,
								onChange: (e) => {
									setAdSetCampaignFilter(e.target.value);
									fetchAdSets(e.target.value);
								},
								className: "border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-[#006c49] bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "all",
									children: "All Campaigns"
								}), campaigns.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: c.id,
									children: c.name
								}, c.id))]
							})]
						}),
						adSetsErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600",
							children: adSetsErr
						}),
						!adSets.length && !adSetsErr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-center py-12 text-slate-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLayers, { className: "text-4xl mb-3 mx-auto block" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm",
								children: "No Ad Sets found. Click \"Create Ad Set\" to launch one."
							})]
						}),
						adSets.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-b border-slate-100 text-xs text-slate-500 font-semibold",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-left",
											children: "Ad Set Name"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-left",
											children: "Status"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-left",
											children: "Optimization"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-right",
											children: "Daily Budget"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-right",
											children: "Actions"
										})
									]
								}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-slate-50",
									children: adSets.map((as) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-slate-50",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "font-semibold text-slate-800",
													children: as.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-[10px] font-mono text-slate-400",
													children: ["ID: ", as.id]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `px-2.5 py-1 rounded-full text-xs font-bold font-[Manrope] inline-flex items-center gap-1 ${as.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : as.status === "PAUSED" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${as.status === "ACTIVE" ? "bg-emerald-600" : "bg-amber-600"}` }), as.status]
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 text-slate-600 text-xs font-medium",
												children: as.optimization_goal?.replace(/_/g, " ") || "—"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 text-right font-medium text-slate-700",
												children: as.daily_budget ? `$${(parseInt(as.daily_budget) / 100).toFixed(2)}` : "—"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 text-right",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => toggleAdSetStatus(as),
													title: as.status === "ACTIVE" ? "Pause Ad Set" : "Activate Ad Set",
													className: `p-1.5 rounded-lg border text-xs font-bold transition-colors ${as.status === "ACTIVE" ? "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100" : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"}`,
													children: as.status === "ACTIVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPause, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPlayArrow, {})
												})
											})
										]
									}, as.id))
								})]
							})
						})
					]
				}),
				tab === "ads" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-6 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: "Ads & Creatives"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 font-[Manrope]",
								children: "Manage individual ad creatives, links, and ad copies"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => {
										if (adSets.length === 0) fetchAdSets();
										setIsCreatingAd(true);
									},
									className: "flex items-center gap-1.5 px-3.5 py-2 bg-[#006c49] text-white rounded-lg text-xs font-bold hover:bg-emerald-800 shadow-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-base" }), " Create Ad"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => fetchAds(adAdSetFilter),
									disabled: adsLoading,
									className: "flex items-center gap-2 px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "text-base" }), adsLoading ? "Loading…" : "Refresh"]
								})]
							})]
						}),
						adSets.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-600",
								children: "Filter by Ad Set:"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: adAdSetFilter,
								onChange: (e) => {
									setAdAdSetFilter(e.target.value);
									fetchAds(e.target.value);
								},
								className: "border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-[#006c49] bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "all",
									children: "All Ad Sets"
								}), adSets.map((as) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: as.id,
									children: as.name
								}, as.id))]
							})]
						}),
						adsErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600",
							children: adsErr
						}),
						!ads.length && !adsErr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-center py-12 text-slate-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoLibrary, { className: "text-4xl mb-3 mx-auto block" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm",
								children: "No ads found. Click \"Create Ad\" to build your first creative."
							})]
						}),
						ads.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-b border-slate-100 text-xs text-slate-500 font-semibold",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-left",
											children: "Ad Creative"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-left",
											children: "Status"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-left",
											children: "Ad Set ID"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-3 text-right",
											children: "Actions"
										})
									]
								}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-slate-50",
									children: ads.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-slate-50",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3",
													children: [a.creative?.image_url ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
														src: a.creative.image_url,
														alt: a.name,
														className: "w-10 h-10 rounded-lg object-cover bg-slate-100 border border-slate-200"
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoLibrary, { className: "text-lg" })
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "font-semibold text-slate-800",
															children: a.name
														}),
														a.creative?.title && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-xs text-slate-500",
															children: a.creative.title
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "text-[10px] font-mono text-slate-400",
															children: ["ID: ", a.id]
														})
													] })]
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `px-2.5 py-1 rounded-full text-xs font-bold font-[Manrope] inline-flex items-center gap-1 ${a.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : a.status === "PAUSED" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${a.status === "ACTIVE" ? "bg-emerald-600" : "bg-amber-600"}` }), a.status]
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 text-xs font-mono text-slate-500",
												children: a.adset_id
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 text-right",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => toggleAdStatus(a),
													title: a.status === "ACTIVE" ? "Pause Ad" : "Activate Ad",
													className: `p-1.5 rounded-lg border text-xs font-bold transition-colors ${a.status === "ACTIVE" ? "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100" : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"}`,
													children: a.status === "ACTIVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPause, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPlayArrow, {})
												})
											})
										]
									}, a.id))
								})]
							})
						})
					]
				}),
				isCreatingCampaign && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between border-b border-slate-100 pb-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-serif font-bold text-slate-900 text-base",
									children: "Create Meta Ad Campaign"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setIsCreatingCampaign(false),
									className: "text-slate-400 hover:text-slate-600",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-lg" })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
										children: "Campaign Name *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										placeholder: "e.g. Summer Haute Couture 2026",
										value: campaignForm.name,
										onChange: (e) => setCampaignForm({
											...campaignForm,
											name: e.target.value
										}),
										className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
										children: "Objective"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: campaignForm.objective,
										onChange: (e) => setCampaignForm({
											...campaignForm,
											objective: e.target.value
										}),
										className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]",
										children: CAMPAIGN_OBJECTIVES.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: o.value,
											children: o.label
										}, o.value))
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
											children: "Daily Budget ($)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											step: "1",
											placeholder: "20.00",
											value: campaignForm.dailyBudget,
											onChange: (e) => setCampaignForm({
												...campaignForm,
												dailyBudget: e.target.value
											}),
											className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
											children: "Initial Status"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: campaignForm.status,
											onChange: (e) => setCampaignForm({
												...campaignForm,
												status: e.target.value
											}),
											className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "PAUSED",
												children: "PAUSED (Draft)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "ACTIVE",
												children: "ACTIVE (Immediate)"
											})]
										})] })]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2 justify-end pt-3 border-t border-slate-100",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setIsCreatingCampaign(false),
									className: "px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold font-[Manrope] hover:bg-slate-100",
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handleCreateCampaign,
									disabled: campaignSaving || !campaignForm.name.trim(),
									className: "px-4 py-2 bg-[#006c49] text-white rounded-lg text-xs font-bold font-[Manrope] hover:bg-emerald-800 disabled:opacity-50",
									children: campaignSaving ? "Creating..." : "Create Campaign"
								})]
							})
						]
					})
				}),
				editingCampaign && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between border-b border-slate-100 pb-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-serif font-bold text-slate-900 text-base",
									children: "Edit Campaign"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setEditingCampaign(null),
									className: "text-slate-400 hover:text-slate-600",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-lg" })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
									children: "Campaign Name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: editCampaignForm.name,
									onChange: (e) => setEditCampaignForm({
										...editCampaignForm,
										name: e.target.value
									}),
									className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
									children: "Daily Budget ($)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "1",
									placeholder: "25.00",
									value: editCampaignForm.dailyBudget,
									onChange: (e) => setEditCampaignForm({
										...editCampaignForm,
										dailyBudget: e.target.value
									}),
									className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2 justify-end pt-3 border-t border-slate-100",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setEditingCampaign(null),
									className: "px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold font-[Manrope] hover:bg-slate-100",
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handleSaveCampaign,
									disabled: campaignUpdating || !editCampaignForm.name.trim(),
									className: "px-4 py-2 bg-[#006c49] text-white rounded-lg text-xs font-bold font-[Manrope] hover:bg-emerald-800 disabled:opacity-50",
									children: campaignUpdating ? "Saving..." : "Save Changes"
								})]
							})
						]
					})
				}),
				deletingCampaign && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 shadow-xl space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, { className: "text-xl" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-center",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-semibold text-slate-900 text-base",
									children: "Delete Campaign?"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-500 mt-1",
									children: [
										"Are you sure you want to permanently delete",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-bold text-slate-700",
											children: [
												"\"",
												deletingCampaign.name,
												"\""
											]
										}),
										"? All associated Ad Sets and Ads will also be removed on Meta."
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2 justify-end pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setDeletingCampaign(null),
									className: "flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold font-[Manrope] hover:bg-slate-100",
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handleConfirmDeleteCampaign,
									disabled: deleteCampaignLoading,
									className: "flex-1 px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-bold font-[Manrope] hover:bg-red-700 disabled:opacity-50",
									children: deleteCampaignLoading ? "Deleting..." : "Confirm Delete"
								})]
							})
						]
					})
				}),
				insightsCampaign && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between border-b border-slate-100 pb-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-serif font-bold text-slate-900 text-base",
									children: "Campaign Insights"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 font-mono truncate max-w-xs",
									children: insightsCampaign.name
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setInsightsCampaign(null),
									className: "text-slate-400 hover:text-slate-600",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-lg" })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-semibold text-slate-600",
									children: "Time Range:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: campaignPreset,
									onChange: (e) => {
										const newP = e.target.value;
										setCampaignPreset(newP);
										openCampaignInsights(insightsCampaign, newP);
									},
									className: "border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#006c49] bg-white font-medium",
									children: DATE_PRESETS.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: p.value,
										children: p.label
									}, p.value))
								})]
							}),
							campaignInsightsLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-center py-8 text-slate-400",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "text-3xl animate-spin mx-auto mb-2 text-[#1877F2]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs",
									children: "Fetching campaign performance data from Meta..."
								})]
							}),
							campaignInsightsErr && !campaignInsightsLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-bold",
									children: "Error loading campaign insights:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-mono text-[11px]",
									children: campaignInsightsErr
								})]
							}),
							!campaignInsightsLoading && !campaignInsightsErr && campaignInsights && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3 bg-slate-50 rounded-xl border border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500 mb-0.5",
												children: "Impressions"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-lg font-bold text-slate-900",
												children: campaignInsights.impressions ? parseInt(campaignInsights.impressions).toLocaleString() : "0"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3 bg-slate-50 rounded-xl border border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500 mb-0.5",
												children: "Clicks"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-lg font-bold text-slate-900",
												children: campaignInsights.clicks ? parseInt(campaignInsights.clicks).toLocaleString() : "0"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3 bg-slate-50 rounded-xl border border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500 mb-0.5",
												children: "Spend"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-lg font-bold text-[#006c49]",
												children: ["$", parseFloat(campaignInsights.spend ?? "0").toFixed(2)]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3 bg-slate-50 rounded-xl border border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500 mb-0.5",
												children: "CTR"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-lg font-bold text-slate-900",
												children: campaignInsights.ctr ? `${parseFloat(campaignInsights.ctr).toFixed(2)}%` : "0.00%"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3 bg-slate-50 rounded-xl border border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500 mb-0.5",
												children: "CPC"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-lg font-bold text-slate-900",
												children: campaignInsights.cpc ? `$${parseFloat(campaignInsights.cpc).toFixed(2)}` : "$0.00"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3 bg-slate-50 rounded-xl border border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500 mb-0.5",
												children: "Reach"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-lg font-bold text-slate-900",
												children: campaignInsights.reach ? parseInt(campaignInsights.reach).toLocaleString() : "0"
											})]
										})
									]
								}), (!campaignInsights.impressions || campaignInsights.impressions === "0") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-slate-400 text-center italic",
									children: "No delivery recorded in this period. Try selecting Lifetime (All Time)."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-end pt-2 border-t border-slate-100",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setInsightsCampaign(null),
									className: "px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold font-[Manrope] hover:bg-slate-200",
									children: "Close"
								})
							})
						]
					})
				}),
				isCreatingAdSet && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between border-b border-slate-100 pb-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-serif font-bold text-slate-900 text-base",
									children: "Create Ad Set"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setIsCreatingAdSet(false),
									className: "text-slate-400 hover:text-slate-600",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-lg" })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
										children: "Parent Campaign *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: adSetForm.campaignId,
										onChange: (e) => setAdSetForm({
											...adSetForm,
											campaignId: e.target.value
										}),
										className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Select a Campaign..."
										}), campaigns.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: c.id,
											children: c.name
										}, c.id))]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
										children: "Ad Set Name *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										placeholder: "e.g. EU High-Net-Worth Women 25-54",
										value: adSetForm.name,
										onChange: (e) => setAdSetForm({
											...adSetForm,
											name: e.target.value
										}),
										className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
											children: "Daily Budget ($)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											step: "1",
											placeholder: "10.00",
											value: adSetForm.dailyBudget,
											onChange: (e) => setAdSetForm({
												...adSetForm,
												dailyBudget: e.target.value
											}),
											className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
											children: "Optimization Goal"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: adSetForm.optimizationGoal,
											onChange: (e) => setAdSetForm({
												...adSetForm,
												optimizationGoal: e.target.value
											}),
											className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "OFFSITE_CONVERSIONS",
													children: "Conversions"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "LINK_CLICKS",
													children: "Link Clicks"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "IMPRESSIONS",
													children: "Impressions"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "REACH",
													children: "Reach"
												})
											]
										})] })]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2 justify-end pt-3 border-t border-slate-100",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setIsCreatingAdSet(false),
									className: "px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold font-[Manrope] hover:bg-slate-100",
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handleCreateAdSet,
									disabled: adSetSaving || !adSetForm.name.trim() || !adSetForm.campaignId,
									className: "px-4 py-2 bg-[#006c49] text-white rounded-lg text-xs font-bold font-[Manrope] hover:bg-emerald-800 disabled:opacity-50",
									children: adSetSaving ? "Creating..." : "Create Ad Set"
								})]
							})
						]
					})
				}),
				isCreatingAd && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between border-b border-slate-100 pb-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-serif font-bold text-slate-900 text-base",
									children: "Create Ad & Creative"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setIsCreatingAd(false),
									className: "text-slate-400 hover:text-slate-600",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-lg" })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
										children: "Parent Ad Set *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: adForm.adSetId,
										onChange: (e) => setAdForm({
											...adForm,
											adSetId: e.target.value
										}),
										className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Select an Ad Set..."
										}), adSets.map((as) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: as.id,
											children: as.name
										}, as.id))]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
										children: "Ad Name *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										placeholder: "e.g. Silk Dress Collection Hero Ad",
										value: adForm.name,
										onChange: (e) => setAdForm({
											...adForm,
											name: e.target.value
										}),
										className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
										children: "Headline (Callout)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										placeholder: "e.g. Exclusive Italian Silk Collection",
										value: adForm.headline,
										onChange: (e) => setAdForm({
											...adForm,
											headline: e.target.value
										}),
										className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
										children: "Primary Text / Message"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 2,
										placeholder: "e.g. Unmatched sophistication. Discover handcrafted evening wear tailored with bespoke artistry.",
										value: adForm.message,
										onChange: (e) => setAdForm({
											...adForm,
											message: e.target.value
										}),
										className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
										children: "Website URL"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										placeholder: "https://...",
										value: adForm.link,
										onChange: (e) => setAdForm({
											...adForm,
											link: e.target.value
										}),
										className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-3 p-3.5 bg-slate-50/70 rounded-xl border border-slate-200",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-bold text-slate-700 uppercase tracking-wider font-[Manrope]",
													children: "Ad Creative Image"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex bg-slate-200/70 p-0.5 rounded-lg text-[11px] font-[Manrope] font-bold",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setAdMediaSource("upload"),
														className: `px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${adMediaSource === "upload" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-xs" }), "Upload File"]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setAdMediaSource("url"),
														className: `px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${adMediaSource === "url" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLink, { className: "text-xs" }), "Image URL"]
													})]
												})]
											}),
											adMediaSource === "upload" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												ref: adFileInputRef,
												type: "file",
												accept: "image/jpeg,image/png,image/webp,image/gif,image/avif",
												className: "hidden",
												onChange: (e) => {
													if (e.target.files && e.target.files[0]) handleAdFileUpload(e.target.files[0]);
												}
											}), !adForm.imageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												onClick: () => adFileInputRef.current?.click(),
												className: "border-2 border-dashed border-slate-300 hover:border-[#006c49] bg-white rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1.5 group",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-10 h-10 rounded-full bg-emerald-50 text-[#006c49] group-hover:scale-110 flex items-center justify-center transition-transform",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-xl" })
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-bold text-slate-800 font-[Manrope]",
														children: adUploadingImage ? "Uploading creative image..." : "Click to select local ad banner/creative"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-400 font-[Manrope]",
														children: "High-res PNG, JPG, WebP (1:1 or 1.91:1 recommended)"
													})
												]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative rounded-xl overflow-hidden border border-slate-200 bg-white group",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: adForm.imageUrl,
													alt: "Ad Creative preview",
													className: "w-full h-36 object-cover"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => adFileInputRef.current?.click(),
														className: "px-3 py-1.5 bg-white text-slate-800 text-xs font-bold rounded-lg shadow-sm hover:bg-slate-100 flex items-center gap-1 font-[Manrope]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, {}), " Change File"]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setAdForm((prev) => ({
															...prev,
															imageUrl: ""
														})),
														className: "px-3 py-1.5 bg-red-600 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-red-700 flex items-center gap-1 font-[Manrope]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, {}), " Remove"]
													})]
												})]
											})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													placeholder: "https://images.unsplash.com/...",
													value: adForm.imageUrl,
													onChange: (e) => setAdForm({
														...adForm,
														imageUrl: e.target.value
													}),
													className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-[#006c49]"
												}), adForm.imageUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "relative rounded-xl overflow-hidden border border-slate-200 bg-white h-32",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
														src: adForm.imageUrl,
														alt: "Creative preview",
														className: "w-full h-full object-cover",
														onError: () => setAdUploadError("Creative image failed to load from provided URL")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => setAdForm((prev) => ({
															...prev,
															imageUrl: ""
														})),
														className: "absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-black text-white rounded-lg text-xs",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, {})
													})]
												})]
											}),
											adUploadError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-red-600 font-[Manrope]",
												children: adUploadError
											})
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2 justify-end pt-3 border-t border-slate-100",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setIsCreatingAd(false),
									className: "px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold font-[Manrope] hover:bg-slate-100",
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handleCreateAd,
									disabled: adSaving || !adForm.name.trim() || !adForm.adSetId,
									className: "px-4 py-2 bg-[#006c49] text-white rounded-lg text-xs font-bold font-[Manrope] hover:bg-emerald-800 disabled:opacity-50",
									children: adSaving ? "Publishing to Meta..." : "Create Ad"
								})]
							})
						]
					})
				})
			]
		})
	});
}
export { AdminMetaAdsPage as default };

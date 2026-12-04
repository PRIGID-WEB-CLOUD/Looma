import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { At as MdHub, I as MdChat, Ir as require_react, N as MdCampaign, On as MdPhotoCamera, Rn as MdRefresh, S as MdArrowForward, St as MdGroup, Xn as MdShare, Yn as MdSettings, dr as MdThumbUp, ln as MdOpenInNew, x as MdArrowBack } from "./vendor-icons-Ysi-2o-0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminSocialAnalyticsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var CHANNEL_TABS = [
	{
		key: "all",
		label: "Overview",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHub, {}),
		href: "/channels"
	},
	{
		key: "facebook",
		label: "Facebook",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdThumbUp, {}),
		href: "/channels/facebook"
	},
	{
		key: "instagram",
		label: "Instagram",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoCamera, {}),
		href: "/channels/instagram"
	},
	{
		key: "ads",
		label: "Meta Ads",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCampaign, {}),
		href: "/channels/meta-ads"
	},
	{
		key: "twitter",
		label: "X / Twitter",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShare, {}),
		href: "/channels/twitter"
	},
	{
		key: "whatsapp",
		label: "WhatsApp",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChat, {}),
		href: "/channels/whatsapp"
	}
];
function fmtNum(n) {
	const v = typeof n === "string" ? parseFloat(n) : n ?? 0;
	if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
	if (v >= 1e3) return `${(v / 1e3).toFixed(1)}K`;
	return String(Math.round(v));
}
function StatusDot({ ok, error }) {
	if (ok === void 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-slate-200 inline-block" });
	return ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-[#006c49] inline-block" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		title: error,
		className: "w-2 h-2 rounded-full bg-red-400 inline-block"
	});
}
function MetricCard({ label, value, sub, icon, href }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		href,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-white p-6 rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] hover:shadow-[0px_8px_30px_rgba(15,23,42,0.10)] transition-all cursor-pointer group",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-between items-start mb-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-10 h-10 bg-[#f0faf6] rounded-xl flex items-center justify-center group-hover:bg-[#006c49] transition-colors",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[#006c49] group-hover:text-white text-xl transition-colors",
							children: icon
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-slate-300 group-hover:text-[#006c49] text-sm transition-colors" })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-[28px] font-serif font-bold text-[#0b1c30] mb-1",
					children: value
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#7c839b] mb-1",
					children: label
				}),
				sub && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-[Manrope] text-[11px] text-[#7c839b]",
					children: sub
				})
			]
		})
	});
}
function ChannelCard({ icon, title, href, ch }) {
	const connected = ch?.ok === true;
	const noCredentials = ch?.error?.toLowerCase().includes("missing");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		href,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `p-5 rounded-xl border transition-all cursor-pointer group ${connected ? "border-[#c3eed8] bg-[#f0faf6] hover:border-[#006c49]" : "border-slate-100 bg-white hover:border-slate-300"}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 mb-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `w-9 h-9 rounded-lg flex items-center justify-center ${connected ? "bg-[#006c49]" : "bg-slate-100"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `text-lg ${connected ? "text-white" : "text-slate-400"}`,
								children: icon
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-[Manrope] font-bold text-sm text-[#0b1c30]",
								children: title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `inline-flex items-center gap-1 text-[10px] font-[Manrope] font-bold tracking-widest uppercase ${connected ? "text-[#006c49]" : noCredentials ? "text-amber-600" : "text-red-500"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusDot, {
									ok: ch?.ok,
									error: ch?.error
								}), ch === void 0 ? "Loading…" : connected ? "Connected" : noCredentials ? "No Credentials" : "Error"]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowForward, { className: "text-slate-300 group-hover:text-[#006c49] text-sm transition-colors" })
					]
				}),
				connected && ch?.info && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 gap-2",
					children: Object.entries(ch.info).filter(([, v]) => typeof v === "number" || typeof v === "string").slice(0, 4).map(([k, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-lg p-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] font-[Manrope] text-[#7c839b] capitalize",
							children: k.replace(/_/g, " ")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-[Manrope] font-bold text-xs text-[#0b1c30] truncate",
							children: typeof v === "number" ? fmtNum(v) : String(v)
						})]
					}, k))
				}),
				!connected && ch?.error && !noCredentials && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] font-[Manrope] text-red-500 truncate mt-1",
					children: ch.error
				}),
				!connected && noCredentials && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] font-[Manrope] text-amber-600 mt-1",
					children: "Add credentials to connect →"
				})
			]
		})
	});
}
function AdminSocialAnalyticsPage() {
	const [filter, setFilter] = (0, import_react.useState)("all");
	const [data, setData] = (0, import_react.useState)({});
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [lastRefresh, setLastRefresh] = (0, import_react.useState)(/* @__PURE__ */ new Date());
	const fetchAll = (0, import_react.useCallback)(async () => {
		setLoading(true);
		const [fbRes, igRes, twRes, waRes, adsRes] = await Promise.allSettled([
			fetch("/api/facebook/page-info", { credentials: "include" }),
			fetch("/api/facebook/instagram/account", { credentials: "include" }),
			fetch("/api/twitter/me", { credentials: "include" }),
			fetch("/api/whatsapp/phone-info", { credentials: "include" }),
			fetch("/api/facebook/ads/insights?preset=last_7d", { credentials: "include" })
		]);
		const parse = async (r) => {
			if (r.status === "rejected") return {
				ok: false,
				error: r.reason?.message ?? "Network error"
			};
			const res = r.value;
			const body = await res.json().catch(() => ({}));
			if (!res.ok) return {
				ok: false,
				error: body.error ?? `HTTP ${res.status}`
			};
			return {
				ok: true,
				info: body
			};
		};
		const [fb, ig, tw, wa, ads] = await Promise.all([
			parse(fbRes),
			parse(igRes),
			parse(twRes),
			parse(waRes),
			parse(adsRes)
		]);
		setData({
			facebook: fb,
			instagram: ig,
			twitter: tw,
			whatsapp: wa,
			ads
		});
		setLastRefresh(/* @__PURE__ */ new Date());
		setLoading(false);
	}, []);
	(0, import_react.useEffect)(() => {
		fetchAll();
	}, [fetchAll]);
	const fbInfo = data.facebook?.info;
	const igInfo = data.instagram?.info;
	const twInfo = (data.twitter?.info)?.data;
	const adsInfo = (data.ads?.info)?.data?.[0];
	const totalReach = (fbInfo?.fan_count ?? 0) + (igInfo?.followers_count ?? 0) + (twInfo?.public_metrics?.followers_count ?? 0);
	const adSpend = adsInfo?.spend ? `$${parseFloat(adsInfo.spend).toFixed(2)}` : "—";
	const adImpressions = adsInfo?.impressions ? fmtNum(adsInfo.impressions) : "—";
	const anyConnected = Object.values(data).some((d) => d?.ok);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "p-4 sm:p-10 max-w-[1280px] mx-auto",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-10 flex justify-between items-end",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							href: "/channels",
							className: "inline-flex items-center gap-1.5 text-[#7c839b] hover:text-[#006c49] transition-colors font-[Manrope] font-bold text-xs tracking-widest uppercase mb-4 no-underline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowBack, { className: "text-base" }), " Omnichannel Hub"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-[44px] font-serif font-bold text-[#0b1c30] mb-2",
							children: "Social Analytics"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[17px] font-[Manrope] text-[#7c839b]",
							children: ["Live performance across your commerce social ecosystem.", !loading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "ml-2 text-[12px] text-slate-400",
								children: ["Last updated ", lastRefresh.toLocaleTimeString()]
							})]
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: fetchAll,
						disabled: loading,
						className: "flex items-center gap-2 px-5 py-2.5 bg-[#006c49] text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-black transition-colors rounded-sm disabled:opacity-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: `text-sm ${loading ? "animate-spin" : ""}` }), loading ? "Refreshing…" : "Refresh"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-2 mb-8 border-b border-slate-100 pb-4 overflow-x-auto",
					children: CHANNEL_TABS.map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setFilter(tab.key),
						className: `flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-[Manrope] font-bold uppercase tracking-widest whitespace-nowrap transition-all ${filter === tab.key ? "bg-black text-white" : "bg-slate-100 text-[#7c839b] hover:bg-slate-200 hover:text-black"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-sm",
							children: tab.icon
						}), tab.label]
					}, tab.key))
				}),
				filter === "all" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 lg:grid-cols-4 gap-5 mb-10",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
								label: "Total Reach",
								value: totalReach > 0 ? fmtNum(totalReach) : "—",
								sub: "Fans + Followers across all channels",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdGroup, {}),
								href: "/channels"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
								label: "Instagram Followers",
								value: igInfo?.followers_count ? fmtNum(igInfo.followers_count) : "—",
								sub: igInfo?.username ? `@${igInfo.username}` : "Connect Instagram",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoCamera, {}),
								href: "/channels/instagram"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
								label: "Ad Spend (7d)",
								value: adSpend,
								sub: adsInfo?.impressions ? `${adImpressions} impressions` : "Connect Meta Ads",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCampaign, {}),
								href: "/channels/meta-ads"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
								label: "Tweets Published",
								value: twInfo?.public_metrics?.tweet_count ? fmtNum(twInfo.public_metrics.tweet_count) : "—",
								sub: twInfo?.username ? `@${twInfo.username}` : "Connect X",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShare, {}),
								href: "/channels/twitter"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-serif text-[22px] font-semibold text-[#0b1c30] mb-5",
						children: "Channel Health"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-10",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelCard, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdThumbUp, {}),
								title: "Facebook Pages",
								href: "/channels/facebook",
								ch: data.facebook && {
									ok: data.facebook.ok,
									error: data.facebook.error,
									info: fbInfo ? {
										name: fbInfo.name,
										fans: fbInfo.fan_count
									} : void 0
								}
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelCard, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoCamera, {}),
								title: "Instagram",
								href: "/channels/instagram",
								ch: data.instagram && {
									ok: data.instagram.ok,
									error: data.instagram.error,
									info: igInfo ? {
										username: igInfo.username,
										followers: igInfo.followers_count,
										media: igInfo.media_count
									} : void 0
								}
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelCard, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCampaign, {}),
								title: "Meta Ads",
								href: "/channels/meta-ads",
								ch: data.ads && {
									ok: data.ads.ok,
									error: data.ads.error,
									info: adsInfo ? {
										spend: `$${parseFloat(adsInfo.spend ?? "0").toFixed(2)}`,
										impressions: adsInfo.impressions,
										reach: adsInfo.reach
									} : void 0
								}
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelCard, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShare, {}),
								title: "X / Twitter",
								href: "/channels/twitter",
								ch: data.twitter && {
									ok: data.twitter.ok,
									error: data.twitter.error,
									info: twInfo ? {
										username: twInfo.username,
										followers: twInfo.public_metrics?.followers_count,
										tweets: twInfo.public_metrics?.tweet_count
									} : void 0
								}
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelCard, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChat, {}),
								title: "WhatsApp Business",
								href: "/channels/whatsapp",
								ch: data.whatsapp && {
									ok: data.whatsapp.ok,
									error: data.whatsapp.error,
									info: data.whatsapp.info ? {
										phone: data.whatsapp.info.display_phone_number,
										status: data.whatsapp.info.status,
										quality: data.whatsapp.info.quality_rating
									} : void 0
								}
							})
						]
					}),
					!loading && !anyConnected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] p-16 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHub, { className: "text-3xl text-slate-300" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-serif text-[22px] font-semibold text-[#0b1c30] mb-2",
								children: "No channels connected"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-[Manrope] text-[#7c839b] max-w-sm mx-auto mb-8",
								children: "Add API credentials to each channel to start seeing live reach, engagement, and revenue metrics here."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								href: "/channels",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "px-8 py-3 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors rounded-lg",
									children: "Go to Channel Hub"
								})
							})
						]
					})
				] }),
				filter === "facebook" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelDetail, {
					title: "Facebook Pages",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdThumbUp, {}),
					ok: data.facebook?.ok,
					error: data.facebook?.error,
					href: "/channels/facebook",
					children: fbInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-4",
						children: [{
							label: "Page Name",
							value: fbInfo.name ?? "—"
						}, {
							label: "Page Fans",
							value: fbInfo.fan_count != null ? fmtNum(fbInfo.fan_count) : "—"
						}].map(({ label, value }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatBox, {
							label,
							value
						}, label))
					})
				}),
				filter === "instagram" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelDetail, {
					title: "Instagram",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoCamera, {}),
					ok: data.instagram?.ok,
					error: data.instagram?.error,
					href: "/channels/instagram",
					children: igInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-3 gap-4",
						children: [
							{
								label: "Username",
								value: igInfo.username ? `@${igInfo.username}` : "—"
							},
							{
								label: "Followers",
								value: igInfo.followers_count != null ? fmtNum(igInfo.followers_count) : "—"
							},
							{
								label: "Media Count",
								value: igInfo.media_count != null ? fmtNum(igInfo.media_count) : "—"
							}
						].map(({ label, value }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatBox, {
							label,
							value
						}, label))
					})
				}),
				filter === "ads" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelDetail, {
					title: "Meta Ads",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCampaign, {}),
					ok: data.ads?.ok,
					error: data.ads?.error,
					href: "/channels/meta-ads",
					children: adsInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 lg:grid-cols-4 gap-4",
						children: [
							{
								label: "Ad Spend",
								value: `$${parseFloat(adsInfo.spend ?? "0").toFixed(2)}`
							},
							{
								label: "Impressions",
								value: adsInfo.impressions ? fmtNum(adsInfo.impressions) : "—"
							},
							{
								label: "Reach",
								value: adsInfo.reach ? fmtNum(adsInfo.reach) : "—"
							},
							{
								label: "Avg. CPC",
								value: adsInfo.cpc ? `$${parseFloat(adsInfo.cpc).toFixed(2)}` : "—"
							}
						].map(({ label, value }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatBox, {
							label,
							value
						}, label))
					})
				}),
				filter === "twitter" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelDetail, {
					title: "X / Twitter",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShare, {}),
					ok: data.twitter?.ok,
					error: data.twitter?.error,
					href: "/channels/twitter",
					children: twInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-3 gap-4",
						children: [
							{
								label: "Username",
								value: twInfo.username ? `@${twInfo.username}` : "—"
							},
							{
								label: "Followers",
								value: twInfo.public_metrics?.followers_count != null ? fmtNum(twInfo.public_metrics.followers_count) : "—"
							},
							{
								label: "Tweets",
								value: twInfo.public_metrics?.tweet_count != null ? fmtNum(twInfo.public_metrics.tweet_count) : "—"
							}
						].map(({ label, value }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatBox, {
							label,
							value
						}, label))
					})
				}),
				filter === "whatsapp" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelDetail, {
					title: "WhatsApp Business",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChat, {}),
					ok: data.whatsapp?.ok,
					error: data.whatsapp?.error,
					href: "/channels/whatsapp",
					children: data.whatsapp?.info && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-3 gap-4",
						children: [
							{
								label: "Phone Number",
								value: data.whatsapp.info.display_phone_number ?? "—"
							},
							{
								label: "Status",
								value: data.whatsapp.info.status ?? "—"
							},
							{
								label: "Quality Rating",
								value: data.whatsapp.info.quality_rating ?? "—"
							}
						].map(({ label, value }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatBox, {
							label,
							value
						}, label))
					})
				})
			]
		})
	});
}
function ChannelDetail({ title, icon, ok, error, href, children }) {
	const noCredentials = error?.toLowerCase().includes("missing");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `p-6 rounded-xl border ${ok ? "border-[#c3eed8] bg-[#f0faf6]" : "border-slate-100 bg-white"}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-between items-center mb-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `w-10 h-10 rounded-xl flex items-center justify-center ${ok ? "bg-[#006c49]" : "bg-slate-100"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `text-xl ${ok ? "text-white" : "text-slate-400"}`,
								children: icon
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-serif text-[20px] font-semibold text-[#0b1c30]",
							children: title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `text-[11px] font-[Manrope] font-bold tracking-widest uppercase ${ok ? "text-[#006c49]" : noCredentials ? "text-amber-600" : "text-red-500"}`,
							children: ok ? "● Connected" : noCredentials ? "● No Credentials" : "● Disconnected"
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						href,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "px-4 py-2 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors rounded-sm flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSettings, { className: "text-sm" }), " Manage"]
						})
					})]
				}),
				ok && children,
				!ok && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2 p-4 rounded-lg bg-white border border-slate-100",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-[Manrope] text-sm text-[#7c839b]",
						children: noCredentials ? "Enter your API credentials in the channel settings to connect." : error ?? "Channel not connected."
					})
				})
			]
		})
	});
}
function StatBox({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-white rounded-xl p-5 shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#7c839b] mb-2",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
			className: "text-[24px] font-serif font-bold text-[#0b1c30]",
			children: value
		})]
	});
}
export { AdminSocialAnalyticsPage as default };

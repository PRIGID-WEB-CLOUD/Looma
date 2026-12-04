import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Hn as MdRule, Ir as require_react, Jn as MdSend, Lt as MdInventory2, Pn as MdQueue, Rn as MdRefresh, Rt as MdKey, V as MdCheckCircle, Y as MdContentCopy, at as MdEditNote, g as MdAdd, nt as MdDescription, p as SiX, wt as MdHelp, x as MdArrowBack } from "./vendor-icons-Ysi-2o-0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { t as ProductTagPicker } from "./ProductTagPicker-CcISGn11.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminTwitterPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var MAX_CHARS = 280;
function AdminTwitterPage() {
	const [activeTab, setActiveTab] = (0, import_react.useState)("composer");
	const [hashtags, setHashtags] = (0, import_react.useState)([]);
	const [rules, setRules] = (0, import_react.useState)([]);
	const [queue, setQueue] = (0, import_react.useState)([]);
	const [templates, setTemplates] = (0, import_react.useState)([]);
	const [scheduler, setScheduler] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [tweetText, setTweetText] = (0, import_react.useState)("");
	const [taggedProducts, setTaggedProducts] = (0, import_react.useState)([]);
	const [newTag, setNewTag] = (0, import_react.useState)("");
	const [scheduling, setScheduling] = (0, import_react.useState)(false);
	const [publishing, setPublishing] = (0, import_react.useState)(false);
	const [publishResult, setPublishResult] = (0, import_react.useState)(null);
	const [toast, setToast] = (0, import_react.useState)(null);
	const [twitterUser, setTwitterUser] = (0, import_react.useState)(null);
	const [twitterUserErr, setTwitterUserErr] = (0, import_react.useState)("");
	const [twitterUserLoading, setTwitterUserLoading] = (0, import_react.useState)(false);
	const [showNewRule, setShowNewRule] = (0, import_react.useState)(false);
	const [newRuleTrigger, setNewRuleTrigger] = (0, import_react.useState)("New Product Published");
	const [newRuleAction, setNewRuleAction] = (0, import_react.useState)("Post immediately");
	const [twCreds, setTwCreds] = (0, import_react.useState)({});
	const [credsDirty, setCredsDirty] = (0, import_react.useState)({});
	const [credsSaving, setCredsSaving] = (0, import_react.useState)(false);
	const [showSecret, setShowSecret] = (0, import_react.useState)({});
	const [twConfig, setTwConfig] = (0, import_react.useState)(null);
	const [connectingOAuth, setConnectingOAuth] = (0, import_react.useState)(false);
	const [disconnecting, setDisconnecting] = (0, import_react.useState)(false);
	const TW_OAUTH_FIELDS = [{
		key: "client_id",
		label: "OAuth 2.0 Client ID",
		isSecret: false,
		hint: "developer.x.com → Your App → Settings → User authentication settings → Client ID"
	}, {
		key: "client_secret",
		label: "OAuth 2.0 Client Secret",
		isSecret: true,
		hint: "developer.x.com → Your App → Settings → User authentication settings → Client Secret. (Optional for Public apps)"
	}];
	const connectTwitterOAuth = async () => {
		setConnectingOAuth(true);
		try {
			const res = await fetch("/api/twitter/auth-url");
			const d = await res.json();
			if (!res.ok) {
				alert(d.error || "Failed to generate connection URL. Please ensure Client ID is saved first.");
				setConnectingOAuth(false);
				return;
			}
			const w = 600, h = 750;
			const left = window.screen.width / 2 - w / 2;
			const top = window.screen.height / 2 - h / 2;
			const popup = window.open(d.authUrl, "TwitterOAuth", `width=${w},height=${h},top=${top},left=${left},resizable=yes,scrollbars=yes,status=yes`);
			if (!popup) {
				alert("Popup blocked! Please allow popups for this site to complete linking your account.");
				setConnectingOAuth(false);
				return;
			}
			const handleMessage = (e) => {
				if (e.data?.type === "TWITTER_OAUTH_SUCCESS") {
					showToast("X (Twitter) connected successfully!");
					loadAll();
					loadTwitterUser();
					window.removeEventListener("message", handleMessage);
					setConnectingOAuth(false);
				}
			};
			window.addEventListener("message", handleMessage);
			const timer = setInterval(() => {
				if (!popup || popup.closed) {
					clearInterval(timer);
					setConnectingOAuth(false);
				}
			}, 1e3);
		} catch (err) {
			showToast("Network error starting OAuth.");
			setConnectingOAuth(false);
		}
	};
	const disconnectTwitter = async () => {
		if (!window.confirm("Are you sure you want to disconnect your X (Twitter) account?")) return;
		setDisconnecting(true);
		if ((await fetch("/api/channels/credentials/twitter", { method: "DELETE" })).ok) {
			setTwCreds({});
			setCredsDirty({});
			setTwitterUser(null);
			showToast("X (Twitter) disconnected.");
		} else showToast("Failed to disconnect.");
		setDisconnecting(false);
	};
	const [showNewTemplate, setShowNewTemplate] = (0, import_react.useState)(false);
	const [newTplName, setNewTplName] = (0, import_react.useState)("");
	const [newTplBody, setNewTplBody] = (0, import_react.useState)("");
	(0, import_react.useRef)(null);
	const showToast = (msg) => {
		setToast(msg);
		setTimeout(() => setToast(null), 2500);
	};
	const loadAll = (0, import_react.useCallback)(async () => {
		const [hRes, rRes, qRes, tRes, sRes, credRes, configRes] = await Promise.all([
			fetch("/api/twitter/hashtags"),
			fetch("/api/twitter/rules"),
			fetch("/api/twitter/queue"),
			fetch("/api/twitter/templates"),
			fetch("/api/twitter/scheduler"),
			fetch("/api/channels/credentials/twitter"),
			fetch("/api/twitter/config")
		]);
		if (hRes.ok) setHashtags(await hRes.json());
		if (rRes.ok) setRules(await rRes.json());
		if (qRes.ok) setQueue(await qRes.json());
		if (tRes.ok) setTemplates(await tRes.json());
		if (sRes.ok) setScheduler(await sRes.json());
		if (credRes.ok) {
			const d = await credRes.json();
			setTwCreds(d);
			setCredsDirty(d);
		}
		if (configRes.ok) setTwConfig(await configRes.json());
		setLoading(false);
	}, []);
	(0, import_react.useEffect)(() => {
		loadAll();
	}, [loadAll]);
	(0, import_react.useEffect)(() => {
		if (twCreds.bearer_token || twCreds.access_token) loadTwitterUser();
	}, [twCreds.bearer_token, twCreds.access_token]);
	const publishNow = async () => {
		if (!tweetText.trim() || tweetText.length > MAX_CHARS) return;
		setPublishing(true);
		setPublishResult(null);
		try {
			const res = await fetch("/api/twitter/posts/publish", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({
					text: tweetText,
					taggedProducts: taggedProducts.length > 0 ? taggedProducts : void 0
				})
			});
			const d = await res.json();
			if (!res.ok) setPublishResult({
				ok: false,
				msg: d.error ?? "Publish failed"
			});
			else {
				const tagNote = taggedProducts.length > 0 ? ` (${taggedProducts.length} product${taggedProducts.length > 1 ? "s" : ""} tagged)` : "";
				setPublishResult({
					ok: true,
					msg: `Tweet published! ID: ${d.tweet?.id ?? ""}${tagNote}`
				});
				setTweetText("");
				setTaggedProducts([]);
				if (d.queued) setQueue((p) => [d.queued, ...p]);
			}
		} catch {
			setPublishResult({
				ok: false,
				msg: "Network error"
			});
		}
		setPublishing(false);
	};
	const scheduleTweet = async () => {
		if (!tweetText.trim() || tweetText.length > MAX_CHARS || !scheduler) return;
		setScheduling(true);
		const scheduledFor = scheduler.dropFrequency === "Real-time (Immediate)" ? "Posting now…" : scheduler.dropFrequency === "Daily Digest (6 PM)" ? "Today 6:00 PM" : "Next Monday 9:00 AM";
		const res = await fetch("/api/twitter/queue", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				text: tweetText,
				scheduledFor,
				status: "Queued",
				imageStyle: scheduler?.imageStyle ?? "None"
			})
		});
		if (res.ok) {
			const created = await res.json();
			setQueue((p) => [created, ...p]);
			showToast("Tweet added to queue.");
		}
		setScheduling(false);
	};
	const loadTwitterUser = async () => {
		setTwitterUserErr("");
		setTwitterUserLoading(true);
		try {
			const r = await fetch("/api/twitter/me", { credentials: "include" });
			const text = await r.text();
			let d = {};
			try {
				d = JSON.parse(text);
			} catch {
				throw new Error(`Server response error (${r.status})`);
			}
			if (!r.ok) setTwitterUserErr(d.error ?? `Error ${r.status}: Failed to fetch account`);
			else {
				const u = d.data ?? d;
				if (u && (u.name || u.username)) setTwitterUser(u);
				else setTwitterUserErr("No account data returned from X API");
			}
		} catch (err) {
			setTwitterUserErr(err?.message || "Network error loading X account");
		} finally {
			setTwitterUserLoading(false);
		}
	};
	const cancelTweet = async (id) => {
		setQueue((p) => p.filter((t) => t.id !== id));
		await fetch(`/api/twitter/queue/${id}`, { method: "DELETE" });
		showToast("Tweet removed from queue.");
	};
	const retryTweet = async (id) => {
		setQueue((p) => p.map((t) => t.id === id ? {
			...t,
			status: "Queued"
		} : t));
		await fetch(`/api/twitter/queue/${id}`, {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ status: "Queued" })
		});
		showToast("Tweet re-queued.");
	};
	const toggleRule = async (r) => {
		setRules((p) => p.map((x) => x.id === r.id ? {
			...x,
			active: !x.active
		} : x));
		await fetch(`/api/twitter/rules/${r.id}`, {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ active: !r.active })
		});
		showToast(`Rule "${r.trigger}" ${r.active ? "disabled" : "enabled"}.`);
	};
	const addRule = async () => {
		const res = await fetch("/api/twitter/rules", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				trigger: newRuleTrigger,
				action: newRuleAction,
				template: "new_arrival",
				active: true
			})
		});
		if (res.ok) {
			const created = await res.json();
			setRules((p) => [...p, created]);
			setShowNewRule(false);
			showToast("Auto-post rule created.");
		}
	};
	const useTemplate = async (tpl) => {
		setTweetText(tpl.body);
		setActiveTab("composer");
		await fetch(`/api/twitter/templates/${tpl.id}/use`, { method: "PUT" });
		setTemplates((p) => p.map((t) => t.id === tpl.id ? {
			...t,
			usageCount: t.usageCount + 1
		} : t));
		showToast(`Template "${tpl.name}" loaded into composer.`);
	};
	const addTemplate = async () => {
		if (!newTplName.trim() || !newTplBody.trim()) {
			showToast("Name and body required.");
			return;
		}
		const res = await fetch("/api/twitter/templates", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				name: newTplName,
				body: newTplBody
			})
		});
		if (res.ok) {
			const created = await res.json();
			setTemplates((p) => [...p, created]);
			setNewTplName("");
			setNewTplBody("");
			setShowNewTemplate(false);
			showToast("Template saved.");
		}
	};
	const updateScheduler = async (patch) => {
		if (!scheduler) return;
		const updated = {
			...scheduler,
			...patch
		};
		setScheduler(updated);
		await fetch("/api/twitter/scheduler", {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(patch)
		});
	};
	const charsLeft = MAX_CHARS - tweetText.length;
	const overLimit = charsLeft < 0;
	Math.min(100, tweetText.length / MAX_CHARS * 100);
	const isLinked = Boolean(twCreds.bearer_token || twCreds.access_token);
	const queuedCount = queue.filter((t) => t.status === "Queued").length;
	const sentCount = queue.filter((t) => t.status === "Sent").length;
	const tabs = [
		{
			key: "composer",
			label: "Composer",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEditNote, {})
		},
		{
			key: "credentials",
			label: "API Credentials",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, {})
		},
		{
			key: "queue",
			label: "Queue",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdQueue, {}),
			badge: queuedCount
		},
		{
			key: "rules",
			label: "Auto-post Rules",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRule, {})
		},
		{
			key: "templates",
			label: "Templates",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDescription, {})
		}
	];
	const statusStyle = {
		Queued: "bg-blue-50 text-blue-700",
		Sent: "bg-[#6cf8bb] text-[#00714d]",
		Failed: "bg-red-100 text-red-600"
	};
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex items-center justify-center min-h-screen",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "animate-spin text-[#006c49] text-3xl" })
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-10 max-w-[1280px] mx-auto min-h-screen",
			children: [
				toast && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "fixed top-6 right-6 z-50 bg-black text-white px-6 py-3 rounded-lg shadow-2xl font-[Manrope] text-sm font-bold flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-[#6cf8bb] text-base" }), toast]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							href: "/channels",
							className: "inline-flex items-center gap-1.5 text-[#7c839b] hover:text-[#006c49] transition-colors font-[Manrope] font-bold text-xs tracking-widest uppercase mb-4 no-underline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowBack, { className: "text-base" }), " Channel Hub"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "text-2xl sm:text-[36px] font-serif font-bold text-[#0b1c30] mb-2 flex items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 bg-black rounded-lg flex items-center justify-center text-white shrink-0 shadow-lg",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiX, { className: "text-xl" })
							}), "X (Twitter) Settings"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-[Manrope] text-[#7c839b] max-w-2xl",
							children: "Compose & schedule tweets, manage auto-post rules, and maintain a content template library."
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-start sm:items-end gap-3",
						children: [isLinked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 px-4 py-2 bg-[#6cf8bb]/30 border border-[#6cf8bb] rounded-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "flex h-2 w-2 rounded-full bg-[#006c49]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[#006c49] font-[Manrope] font-bold text-[11px] tracking-widest uppercase",
								children: "Connected"
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 px-4 py-2 bg-amber-50 border border-amber-200 rounded-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "flex h-2 w-2 rounded-full bg-amber-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-amber-700 font-[Manrope] font-bold text-[11px] tracking-widest uppercase",
								children: "Disconnected"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-4 text-xs font-[Manrope] text-[#7c839b]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-black",
									children: queuedCount
								}), " queued"] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-black",
									children: sentCount
								}), " sent"] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-black",
									children: rules.filter((r) => r.active).length
								}), " rules active"] })
							]
						})]
					})]
				}),
				scheduler && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white p-5 rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] border border-slate-100 mb-6 flex items-center justify-between gap-4 flex-wrap",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `p-2.5 rounded-lg transition-colors ${scheduler.schedulerOn ? "bg-[#6cf8bb]" : "bg-slate-100"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInventory2, { className: `text-xl ${scheduler.schedulerOn ? "text-[#006c49]" : "text-slate-400"}` })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-serif font-semibold text-base",
								children: "Product Drop Scheduler"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-[#7c839b] font-[Manrope]",
								children: ["Auto-post new inventory arrivals · ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: scheduler.schedulerOn ? "ON" : "OFF" })]
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `flex items-center gap-4 transition-opacity ${scheduler.schedulerOn ? "opacity-100" : "opacity-40 pointer-events-none"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: scheduler.dropFrequency,
								onChange: (e) => updateScheduler({ dropFrequency: e.target.value }),
								className: "bg-slate-50 border border-slate-100 rounded-lg px-3 py-1.5 text-sm font-[Manrope] outline-none",
								children: [
									"Real-time (Immediate)",
									"Daily Digest (6 PM)",
									"Weekly Roundup"
								].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: scheduler.imageStyle,
								onChange: (e) => updateScheduler({ imageStyle: e.target.value }),
								className: "bg-slate-50 border border-slate-100 rounded-lg px-3 py-1.5 text-sm font-[Manrope] outline-none",
								children: [
									"Single Product High-Res",
									"Grid (4-up)",
									"Carousel Thread"
								].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => updateScheduler({ schedulerOn: !scheduler.schedulerOn }),
							className: `relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${scheduler.schedulerOn ? "bg-[#006c49]" : "bg-slate-300"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${scheduler.schedulerOn ? "translate-x-5" : "translate-x-0.5"}` })
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex border-b border-slate-100 overflow-x-auto",
						children: tabs.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setActiveTab(t.key),
							className: `flex items-center gap-2 px-6 py-4 font-[Manrope] font-bold text-xs tracking-widest uppercase transition-colors whitespace-nowrap relative ${activeTab === t.key ? "border-b-2 border-[#006c49] text-[#006c49]" : "text-[#7c839b] hover:text-black"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-sm",
									children: t.icon
								}),
								t.label,
								t.badge !== void 0 && t.badge > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "ml-1 bg-[#006c49] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center",
									children: t.badge
								})
							]
						}, t.key))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-8",
						children: [
							activeTab === "composer" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-12 gap-8",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "col-span-12 lg:col-span-7 space-y-6",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-serif font-semibold text-lg",
										children: "Live Queue"
									}), queue.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-sm text-[#7c839b] font-[Manrope] py-6",
										children: "No queued posts yet."
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "space-y-3",
										children: queue.map((tw) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-4 bg-[#f8f9ff] rounded-xl border border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-[Manrope] text-[#0b1c30]",
												children: tw.text
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-2 text-xs text-[#7c839b] font-[Manrope]",
												children: [
													tw.scheduledFor,
													" · ",
													tw.status
												]
											})]
										}, tw.id))
									})] })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "col-span-12 lg:col-span-5 space-y-5",
									children: [
										twitterUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-black text-white p-5 rounded-xl space-y-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [twitterUser.profile_image_url && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: twitterUser.profile_image_url,
													alt: twitterUser.username,
													className: "w-10 h-10 rounded-full"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-sm",
													children: twitterUser.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-white/60 text-xs",
													children: ["@", twitterUser.username]
												})] })]
											}), twitterUser.public_metrics && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-2 pt-2 border-t border-white/10",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xl font-bold",
													children: twitterUser.public_metrics.followers_count?.toLocaleString()
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-white/50 text-xs",
													children: "Followers"
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xl font-bold",
													children: twitterUser.public_metrics.tweet_count?.toLocaleString()
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-white/50 text-xs",
													children: "Tweets"
												})] })]
											})]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-slate-50 border border-slate-200 rounded-xl p-5 text-center",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm text-slate-500 mb-3",
													children: "Connect your X account to see profile"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: loadTwitterUser,
													disabled: twitterUserLoading,
													className: "px-4 py-2 bg-black text-white text-xs font-bold rounded-lg hover:bg-[#006c49] transition-colors font-[Manrope] tracking-widest uppercase flex items-center justify-center gap-2 mx-auto disabled:opacity-50",
													children: [twitterUserLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "animate-spin text-sm" }), twitterUserLoading ? "Loading Account…" : "Load Account"]
												}),
												twitterUserErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-red-500 mt-2 font-[Manrope]",
													children: twitterUserErr
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-white border border-slate-200 rounded-xl p-5 space-y-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "font-serif font-semibold text-base",
													children: "Publish Now"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
													value: tweetText,
													onChange: (e) => {
														setTweetText(e.target.value);
														setPublishResult(null);
													},
													rows: 4,
													maxLength: 290,
													placeholder: "What's happening?",
													className: `w-full border rounded-xl p-4 text-sm font-[Manrope] outline-none resize-none transition-colors ${overLimit ? "border-red-400 bg-red-50" : "border-slate-200 focus:border-black"}`
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductTagPicker, {
													platform: "twitter",
													targetType: "tweet",
													taggedProducts,
													onChange: setTaggedProducts,
													onAppendToCaption: (txt) => setTweetText((prev) => `${prev}${txt}`),
													maxTags: 5
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `text-xs font-mono ${overLimit ? "text-red-500 font-bold" : charsLeft <= 20 ? "text-amber-500" : "text-slate-400"}`,
														children: charsLeft
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: scheduleTweet,
															disabled: scheduling || overLimit || !tweetText.trim(),
															className: "px-3 py-2 border border-slate-200 text-[10px] font-[Manrope] font-bold tracking-widest uppercase rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors",
															children: scheduling ? "Queuing…" : "+ Queue"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															onClick: publishNow,
															disabled: publishing || overLimit || !tweetText.trim(),
															className: "px-4 py-2 bg-black text-white text-[10px] font-[Manrope] font-bold tracking-widest uppercase rounded-lg hover:bg-[#006c49] disabled:opacity-50 transition-colors flex items-center gap-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSend, { className: "text-sm" }), publishing ? "Posting…" : "Publish Now"]
														})]
													})]
												}),
												publishResult && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: `p-3 rounded-xl text-xs font-[Manrope] font-semibold border ${publishResult.ok ? "bg-[#f0faf6] text-[#006c49] border-[#c3eed8]" : "bg-red-50 text-red-600 border-red-200"}`,
													children: publishResult.msg
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-white border border-slate-100 rounded-xl p-5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-serif font-semibold mb-2",
												children: "Queue Status"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-sm text-[#7c839b] font-[Manrope]",
												children: [
													queuedCount,
													" queued · ",
													sentCount,
													" sent"
												]
											})]
										})
									]
								})]
							}),
							activeTab === "credentials" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-12 gap-8",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "col-span-12 lg:col-span-7 space-y-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-serif text-[22px] font-semibold mb-1",
											children: "X (Twitter) Connection"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-[#7c839b] font-[Manrope]",
											children: "Authenticate via secure OAuth 2.0 to link your account."
										})] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "space-y-6",
										children: twCreds.bearer_token ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-6 bg-[#f0faf6] border border-[#c3eed8] rounded-xl space-y-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start justify-between gap-4",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-10 h-10 bg-black rounded-lg flex items-center justify-center text-[#6cf8bb]",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiX, { className: "text-lg" })
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
														className: "font-serif font-bold text-base text-[#006c49] flex items-center gap-1.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-lg text-[#006c49]" }), " Account Connected"]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-[#006c49]/80 font-[Manrope]",
														children: "Linked via secure OAuth 2.0 PKCE User context."
													})] })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: disconnectTwitter,
													disabled: disconnecting,
													className: "px-3 py-1.5 bg-white text-red-600 border border-red-200 text-[10px] font-bold font-[Manrope] uppercase tracking-widest rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50",
													children: disconnecting ? "Disconnecting…" : "Disconnect"
												})]
											}), twitterUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 bg-white/60 border border-emerald-100 rounded-lg flex items-center gap-3",
												children: [twitterUser.profile_image_url && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: twitterUser.profile_image_url,
													alt: twitterUser.username,
													className: "w-10 h-10 rounded-full border border-emerald-200"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-sm text-[#0b1c30]",
													children: twitterUser.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-slate-500 text-xs font-[Manrope]",
													children: ["@", twitterUser.username]
												})] })]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: loadTwitterUser,
												disabled: twitterUserLoading,
												className: "px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold tracking-widest uppercase rounded-lg transition-colors font-[Manrope] flex items-center gap-2 disabled:opacity-50",
												children: [twitterUserLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "animate-spin text-sm" }), "Load Profile Details"]
											})]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-slate-50 border border-slate-200 p-6 rounded-xl space-y-6",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "font-serif font-semibold text-base mb-1",
													children: "Set Up OAuth 2.0 PKCE"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-[#7c839b] font-[Manrope] leading-relaxed",
													children: "Register the dynamic callback URI in your X Developer Portal, and then link your account with one click."
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-4 bg-white border border-slate-200 rounded-lg space-y-1.5",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-slate-400",
															children: "Callback URI for X Developer Portal"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																readOnly: true,
																value: window.location.origin + "/api/twitter/callback",
																className: "w-full bg-slate-50 border border-slate-100 rounded px-3 py-1.5 font-mono text-xs text-slate-600 outline-none"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																onClick: () => {
																	navigator.clipboard.writeText(window.location.origin + "/api/twitter/callback").catch(() => {});
																	showToast("Callback URI copied!");
																},
																className: "p-2 border border-slate-200 hover:border-black rounded text-slate-500 hover:text-black transition-colors",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-sm" })
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] text-[#7c839b] font-[Manrope] italic",
															children: "Add this exact URL under \"User authentication settings\" in your Developer App settings."
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-6 bg-slate-50 border border-slate-200 rounded-xl",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-3 mb-4",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, { className: "text-2xl text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-sm font-[Manrope] font-bold text-black",
															children: "Managed via Platform Environment Variables"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-xs font-[Manrope] text-slate-500 mt-1",
															children: "Manual entry of Twitter credentials is disabled in this environment."
														})] })]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
														className: "space-y-2 text-xs font-[Manrope] text-slate-600 list-disc list-inside",
														children: TW_OAUTH_FIELDS.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-bold text-slate-800",
															children: f.label
														}) }, f.key))
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "flex flex-col sm:flex-row gap-3 pt-2",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: connectTwitterOAuth,
														disabled: connectingOAuth,
														className: "flex-1 py-3 bg-[#006c49] hover:bg-[#005237] text-white font-[Manrope] font-bold text-xs tracking-widest uppercase disabled:opacity-40 transition-colors rounded-lg flex items-center justify-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiX, { className: "text-sm" }), connectingOAuth ? "Connecting…" : "Connect with X"]
													})
												})
											]
										})
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "col-span-12 lg:col-span-5 space-y-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-5 bg-[#f8f9ff] rounded-xl border border-slate-100 space-y-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
											className: "font-serif font-semibold flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHelp, { className: "text-[#006c49] text-base" }), "Connected Data"]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-[#7c839b] font-[Manrope] leading-relaxed",
											children: "We support both modern OAuth 2.0 PKCE user authorization and classic OAuth 1.0a access keys. Saving credentials updates the database securely."
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
											className: "font-serif font-semibold text-sm",
											children: "Queue Summary"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-[#7c839b] font-[Manrope]",
											children: [
												queuedCount,
												" queued · ",
												sentCount,
												" sent"
											]
										})]
									})]
								})]
							}),
							activeTab === "queue" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between items-center mb-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-serif text-[20px] font-semibold mb-1",
									children: "Tweet Queue"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm text-[#7c839b] font-[Manrope]",
									children: [
										queuedCount,
										" scheduled · ",
										sentCount,
										" sent — persisted to database"
									]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setActiveTab("composer"),
									className: "px-5 py-2 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors rounded-lg flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEditNote, { className: "text-sm" }), " New Tweet"]
								})]
							}), queue.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-center py-16 text-[#7c839b] font-[Manrope]",
								children: "No tweets in queue."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-3",
								children: queue.map((tw) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `p-5 rounded-xl border flex items-start gap-4 ${tw.status === "Queued" ? "bg-[#f8f9ff] border-slate-100" : tw.status === "Sent" ? "bg-emerald-50/50 border-emerald-100" : "bg-red-50 border-red-100"}`,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-9 h-9 rounded-full bg-black flex items-center justify-center text-white text-xs font-bold shrink-0",
											children: "LB"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex-1 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-[Manrope] text-[#0b1c30] line-clamp-2 mb-2",
												children: tw.text
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3 flex-wrap",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `text-[10px] font-[Manrope] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${statusStyle[tw.status] ?? "bg-slate-100 text-slate-500"}`,
														children: tw.status
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-xs text-[#7c839b] font-[Manrope]",
														children: tw.scheduledFor
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-xs text-[#7c839b] font-[Manrope]",
														children: ["· ", tw.imageStyle]
													})
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex gap-2 shrink-0",
											children: [tw.status === "Queued" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => cancelTweet(tw.id),
												className: "text-xs font-[Manrope] text-[#7c839b] hover:text-red-500 border border-slate-200 px-3 py-1.5 rounded-lg transition-colors",
												children: "Cancel"
											}), tw.status === "Failed" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => retryTweet(tw.id),
												className: "text-xs font-[Manrope] font-bold text-blue-600 border border-blue-200 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors",
												children: "Retry"
											})]
										})
									]
								}, tw.id))
							})] }),
							activeTab === "rules" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between items-center mb-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-serif text-[20px] font-semibold mb-1",
										children: "Auto-post Rules"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm text-[#7c839b] font-[Manrope]",
										children: [
											rules.filter((r) => r.active).length,
											"/",
											rules.length,
											" active — saved to database"
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setShowNewRule((v) => !v),
										className: "px-5 py-2 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors rounded-lg flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-sm" }), " New Rule"]
									})]
								}),
								showNewRule && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-6 p-5 bg-[#f8f9ff] rounded-xl border border-dashed border-slate-200 space-y-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
											className: "font-serif font-semibold",
											children: "Create Rule"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
													children: "Trigger"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
													value: newRuleTrigger,
													onChange: (e) => setNewRuleTrigger(e.target.value),
													className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-[Manrope] outline-none focus:border-[#006c49]",
													children: [
														"New Product Published",
														"Price Drop > 20%",
														"Back In Stock",
														"Order Milestone (100/wk)",
														"New Collection Live"
													].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
													children: "Action"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
													value: newRuleAction,
													onChange: (e) => setNewRuleAction(e.target.value),
													className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-[Manrope] outline-none focus:border-[#006c49]",
													children: [
														"Post immediately",
														"Post in 30 minutes",
														"Post in 1 hour",
														"Post daily digest",
														"Post weekly digest"
													].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: addRule,
												className: "px-5 py-2 bg-[#006c49] text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-black transition-colors rounded-lg",
												children: "Save Rule"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => setShowNewRule(false),
												className: "px-5 py-2 border border-slate-200 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-slate-50 transition-colors rounded-lg",
												children: "Cancel"
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-3",
									children: rules.map((rule) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `p-5 rounded-xl border flex items-center gap-4 transition-all ${rule.active ? "bg-[#f8f9ff] border-slate-100" : "bg-white border-dashed border-slate-200 opacity-60"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: `w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${rule.active ? "bg-[#006c49]" : "bg-slate-200"}`,
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRule, { className: "text-white text-sm" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-[Manrope] font-bold text-sm",
													children: ["When: ", rule.trigger]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2 text-xs text-[#7c839b] font-[Manrope]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["→ ", rule.action] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["· Template: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "font-mono text-[#006c49]",
														children: rule.template
													})] })]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => toggleRule(rule),
												className: `relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${rule.active ? "bg-[#006c49]" : "bg-slate-300"}`,
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${rule.active ? "translate-x-5" : "translate-x-0.5"}` })
											})
										]
									}, rule.id))
								})
							] }),
							activeTab === "templates" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between items-center mb-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-serif text-[20px] font-semibold mb-1",
										children: "Content Templates"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-[#7c839b] font-[Manrope]",
										children: "Reusable tweet skeletons. Click \"Use\" to load into composer."
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setShowNewTemplate((v) => !v),
										className: "px-5 py-2 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors rounded-lg flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-sm" }), " New Template"]
									})]
								}),
								showNewTemplate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-6 p-5 bg-[#f8f9ff] rounded-xl border border-dashed border-slate-200 space-y-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
											className: "font-serif font-semibold",
											children: "Create Template"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
												children: "Template Name"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												value: newTplName,
												onChange: (e) => setNewTplName(e.target.value),
												placeholder: "e.g. flash_sale",
												className: "w-full bg-white border border-slate-200 rounded-lg px-4 py-2 text-sm font-[Manrope] outline-none focus:border-[#006c49]"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
												children: "Body"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
												value: newTplBody,
												onChange: (e) => setNewTplBody(e.target.value),
												rows: 3,
												placeholder: "⚡ FLASH SALE — {{product_name}} is {{discount}}% off. {{hashtags}}",
												className: "w-full bg-white border border-slate-200 rounded-lg px-4 py-3 text-sm font-[Manrope] outline-none focus:border-[#006c49] resize-none"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: addTemplate,
												className: "px-5 py-2 bg-[#006c49] text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-black transition-colors rounded-lg",
												children: "Save Template"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => setShowNewTemplate(false),
												className: "px-5 py-2 border border-slate-200 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-slate-50 transition-colors rounded-lg",
												children: "Cancel"
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-3",
									children: templates.map((tpl) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-5 bg-white border border-slate-100 rounded-xl",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-start justify-between mb-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
												className: "font-mono text-sm font-bold text-[#0b1c30]",
												children: tpl.name
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-xs font-[Manrope] text-[#7c839b]",
													children: [
														"Used ",
														tpl.usageCount,
														"×"
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => useTemplate(tpl),
													className: "px-4 py-1.5 bg-black text-white font-[Manrope] font-bold text-[10px] tracking-widest uppercase hover:bg-[#006c49] transition-colors rounded-lg",
													children: "Use"
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-[Manrope] text-[#45464d] bg-[#f8f9ff] px-4 py-3 rounded-lg border-l-2 border-[#006c49]",
											children: tpl.body
										})]
									}, tpl.id))
								})
							] })
						]
					})]
				})
			]
		})
	});
}
export { AdminTwitterPage as default };

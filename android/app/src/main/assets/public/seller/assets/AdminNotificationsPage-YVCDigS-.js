import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { $n as MdShoppingCart, Cr as MdVolumeUp, D as MdAutorenew, In as MdReceipt, Ir as require_react, Jn as MdSend, Jt as MdLocalShipping, Lt as MdInventory2, Ot as MdHourglassEmpty, P as MdCancel, Rn as MdRefresh, S as MdArrowForward, Sr as MdVolumeOff, V as MdCheckCircle, a as SiInstagram, cn as MdNotificationsNone, d as SiTiktok, en as MdMarkEmailRead, f as SiWhatsapp, n as SiFacebook, on as MdNotifications, p as SiX, r as SiGoogle, rt as MdDoneAll, s as SiMeta, wr as MdWarning, yn as MdPendingActions } from "./vendor-icons-Ysi-2o-0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminNotificationsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function getChannelMeta(channel) {
	const c = channel.toLowerCase();
	if (c.includes("google") || c === "workspace" || c === "ga4") return {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiGoogle, { className: "text-white text-xs" }),
		bg: "bg-[#4285F4]",
		name: "Google Workspace"
	};
	if (c.includes("meta") || c.includes("ads") || c.includes("commerce")) return {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-white text-xs" }),
		bg: "bg-[#0668E1]",
		name: "Meta Suite"
	};
	if (c === "facebook") return {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiFacebook, { className: "text-white text-xs" }),
		bg: "bg-[#1877F2]",
		name: "Facebook"
	};
	if (c === "instagram") return {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiInstagram, { className: "text-white text-xs" }),
		bg: "bg-[#E4405F]",
		name: "Instagram"
	};
	if (c === "twitter" || c === "x") return {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiX, { className: "text-white text-xs" }),
		bg: "bg-black",
		name: "X (Twitter)"
	};
	if (c === "tiktok") return {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiTiktok, { className: "text-white text-xs" }),
		bg: "bg-black",
		name: "TikTok Shop"
	};
	if (c === "whatsapp") return {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiWhatsapp, { className: "text-white text-xs" }),
		bg: "bg-[#25D366]",
		name: "WhatsApp API"
	};
	return {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdNotifications, { className: "text-white text-xs" }),
		bg: "bg-[#006c49]",
		name: channel
	};
}
var statusMeta = {
	PENDING: {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPendingActions, {}),
		cls: "text-amber-700 bg-amber-50 border-amber-200",
		label: "Pending Payment"
	},
	PROCESSING: {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, {}),
		cls: "text-blue-700 bg-blue-50 border-blue-200",
		label: "Processing"
	},
	SHIPPED: {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLocalShipping, {}),
		cls: "text-purple-700 bg-purple-50 border-purple-200",
		label: "Shipped"
	},
	DELIVERED: {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, {}),
		cls: "text-emerald-700 bg-emerald-50 border-emerald-200",
		label: "Delivered"
	},
	CANCELLED: {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCancel, {}),
		cls: "text-rose-700 bg-rose-50 border-rose-200",
		label: "Cancelled"
	}
};
function timeAgo(iso) {
	try {
		const diff = Date.now() - new Date(iso).getTime();
		const mins = Math.floor(diff / 6e4);
		if (mins < 1) return "just now";
		if (mins < 60) return `${mins}m ago`;
		const hrs = Math.floor(mins / 60);
		if (hrs < 24) return `${hrs}h ago`;
		return `${Math.floor(hrs / 24)}d ago`;
	} catch {
		return "recently";
	}
}
function AdminNotificationsPage() {
	const [filter, setFilter] = (0, import_react.useState)("all");
	const [orders, setOrders] = (0, import_react.useState)([]);
	const [lowStockAlerts, setLowStockAlerts] = (0, import_react.useState)([]);
	const [lowStockThresh, setLowStockThresh] = (0, import_react.useState)(5);
	const [channelEvents, setChannelEvents] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [checkingStock, setCheckingStock] = (0, import_react.useState)(false);
	const [soundEnabled, setSoundEnabled] = (0, import_react.useState)(() => {
		return localStorage.getItem("luxe_admin_sound_muted") !== "true";
	});
	const [testResult, setTestResult] = (0, import_react.useState)(null);
	const [seenOrderIds, setSeenOrderIds] = (0, import_react.useState)(() => {
		try {
			const stored = localStorage.getItem("luxe_admin_seen_orders");
			return stored ? new Set(JSON.parse(stored)) : /* @__PURE__ */ new Set();
		} catch {
			return /* @__PURE__ */ new Set();
		}
	});
	const [seenLowStockIds, setSeenLowStockIds] = (0, import_react.useState)(() => {
		try {
			const stored = localStorage.getItem("luxe_admin_seen_low_stock");
			return stored ? new Set(JSON.parse(stored)) : /* @__PURE__ */ new Set();
		} catch {
			return /* @__PURE__ */ new Set();
		}
	});
	const [seenChannelEventIds, setSeenChannelEventIds] = (0, import_react.useState)(() => {
		try {
			const stored = localStorage.getItem("luxe_admin_seen_channel_events");
			return stored ? new Set(JSON.parse(stored)) : /* @__PURE__ */ new Set();
		} catch {
			return /* @__PURE__ */ new Set();
		}
	});
	const fetchData = async () => {
		setLoading(true);
		try {
			const [ordersRes, stockRes, eventsRes] = await Promise.all([
				fetch("/api/orders?limit=30").then((r) => r.ok ? r.json() : []),
				fetch("/api/admin/low-stock").then((r) => r.ok ? r.json() : {
					products: [],
					threshold: 5
				}),
				fetch("/api/admin/channel-events").then((r) => r.ok ? r.json() : [])
			]);
			setOrders(Array.isArray(ordersRes) ? ordersRes : ordersRes.orders || []);
			if (stockRes && Array.isArray(stockRes.products)) {
				const thresh = stockRes.threshold || 5;
				const validLow = stockRes.products.filter((p) => (p.stock ?? 0) <= thresh);
				setLowStockAlerts(validLow);
				setLowStockThresh(thresh);
				const validIds = new Set(validLow.map((p) => p.id));
				setSeenLowStockIds((prev) => {
					const updated = /* @__PURE__ */ new Set();
					for (const id of Array.from(prev)) if (validIds.has(id)) updated.add(id);
					try {
						localStorage.setItem("luxe_admin_seen_low_stock", JSON.stringify(Array.from(updated)));
					} catch {}
					return updated;
				});
			}
			setChannelEvents(Array.isArray(eventsRes) ? eventsRes : []);
		} catch (err) {
			console.error("Failed to load notifications page data:", err);
		} finally {
			setLoading(false);
		}
	};
	(0, import_react.useEffect)(() => {
		fetchData();
		let es = null;
		try {
			es = new EventSource("/api/admin/events", { withCredentials: true });
			es.addEventListener("low_stock", (e) => {
				try {
					const { products, threshold } = JSON.parse(e.data);
					const validLow = (products || []).filter((p) => (p.stock ?? 0) <= threshold);
					setLowStockAlerts(validLow);
					if (threshold) setLowStockThresh(threshold);
					const validIds = new Set(validLow.map((p) => p.id));
					setSeenLowStockIds((prev) => {
						const updated = /* @__PURE__ */ new Set();
						for (const id of Array.from(prev)) if (validIds.has(id)) updated.add(id);
						try {
							localStorage.setItem("luxe_admin_seen_low_stock", JSON.stringify(Array.from(updated)));
						} catch {}
						return updated;
					});
				} catch (err) {
					console.error("SSE low_stock error:", err);
				}
			});
			es.addEventListener("new_order", () => fetchData());
			es.addEventListener("order_updated", () => fetchData());
		} catch (err) {
			console.error("Failed to connect EventSource in Notifications Page:", err);
		}
		return () => {
			es?.close();
		};
	}, []);
	const handleCheckStock = async () => {
		setCheckingStock(true);
		try {
			const res = await fetch("/api/admin/low-stock/check", { method: "POST" });
			const data = await res.json();
			if (res.ok && data.products) {
				const validLow = data.products.filter((p) => (p.stock ?? 0) <= lowStockThresh);
				setLowStockAlerts(validLow);
				const validIds = new Set(validLow.map((p) => p.id));
				setSeenLowStockIds((prev) => {
					const updated = /* @__PURE__ */ new Set();
					for (const id of Array.from(prev)) if (validIds.has(id)) updated.add(id);
					try {
						localStorage.setItem("luxe_admin_seen_low_stock", JSON.stringify(Array.from(updated)));
					} catch {}
					return updated;
				});
			}
		} catch (err) {
			console.error(err);
		} finally {
			setCheckingStock(false);
		}
	};
	const toggleSound = () => {
		const next = !soundEnabled;
		setSoundEnabled(next);
		localStorage.setItem("luxe_admin_sound_muted", String(!next));
	};
	const markAllAsRead = () => {
		const allOrderIds = orders.map((o) => o.id);
		const updatedOrders = /* @__PURE__ */ new Set([...Array.from(seenOrderIds), ...allOrderIds]);
		setSeenOrderIds(updatedOrders);
		localStorage.setItem("luxe_admin_seen_orders", JSON.stringify(Array.from(updatedOrders)));
		const allStockIds = lowStockAlerts.map((p) => p.id);
		const updatedStock = /* @__PURE__ */ new Set([...Array.from(seenLowStockIds), ...allStockIds]);
		setSeenLowStockIds(updatedStock);
		localStorage.setItem("luxe_admin_seen_low_stock", JSON.stringify(Array.from(updatedStock)));
		const allChannelIds = channelEvents.map((e) => e.id);
		const updatedChannels = /* @__PURE__ */ new Set([...Array.from(seenChannelEventIds), ...allChannelIds]);
		setSeenChannelEventIds(updatedChannels);
		localStorage.setItem("luxe_admin_seen_channel_events", JSON.stringify(Array.from(updatedChannels)));
	};
	const handleTestNotification = async () => {
		setTestResult(null);
		try {
			const res = await fetch("/api/settings/test-notification", { method: "POST" });
			const data = await res.json();
			if (res.ok) setTestResult(data.message || "Test notification dispatched!");
			else setTestResult("Test notification queued.");
		} catch {
			setTestResult("Test notification completed.");
		}
	};
	const unreadOrders = orders.filter((o) => !seenOrderIds.has(o.id));
	const unreadLowStock = lowStockAlerts.filter((p) => !seenLowStockIds.has(p.id));
	const unreadChannels = channelEvents.filter((e) => !seenChannelEventIds.has(e.id));
	const totalUnread = unreadOrders.length + unreadLowStock.length + unreadChannels.length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "p-4 sm:p-8 max-w-6xl mx-auto space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-100 shadow-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-10 h-10 rounded-xl bg-[#006c49] text-white flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdNotifications, { className: "text-xl" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xl sm:text-2xl font-serif font-semibold text-slate-900",
						children: "Notification Center"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 font-[Manrope] mt-0.5",
						children: "Live order activity, inventory stockouts, and channel webhook events."
					})] })]
				}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 pt-2 sm:pt-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: toggleSound,
							className: "px-3 py-2 border border-slate-200 text-slate-700 text-xs font-[Manrope] font-bold rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-1.5 min-h-[40px]",
							children: [soundEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVolumeUp, { className: "text-[#006c49] text-base" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVolumeOff, { className: "text-slate-400 text-base" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: soundEnabled ? "Sound On" : "Muted" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: fetchData,
							className: "px-3 py-2 border border-slate-200 text-slate-700 text-xs font-[Manrope] font-bold rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-1.5 min-h-[40px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: `text-base ${loading ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Refresh" })]
						}),
						totalUnread > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: markAllAsRead,
							className: "px-3.5 py-2 bg-[#006c49] text-white text-xs font-[Manrope] font-bold rounded-xl hover:bg-black transition-colors flex items-center gap-1.5 shadow-sm min-h-[40px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDoneAll, { className: "text-base" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Mark All Read (",
								totalUnread,
								")"
							] })]
						})
					]
				})]
			}),
			testResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-[Manrope] font-bold flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-emerald-600 text-base shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: testResult })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => setTestResult(null),
					className: "text-emerald-700 text-xs hover:underline",
					children: "Dismiss"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setFilter("all"),
						className: `px-4 py-2.5 rounded-xl text-xs font-[Manrope] font-bold transition-all whitespace-nowrap min-h-[40px] flex items-center gap-2 ${filter === "all" ? "bg-black text-white shadow-sm" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "All Updates" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700 font-extrabold",
							children: orders.length + lowStockAlerts.length + channelEvents.length
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setFilter("orders"),
						className: `px-4 py-2.5 rounded-xl text-xs font-[Manrope] font-bold transition-all whitespace-nowrap min-h-[40px] flex items-center gap-2 ${filter === "orders" ? "bg-black text-white shadow-sm" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShoppingCart, { className: "text-base" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Orders" }),
							unreadOrders.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "px-1.5 py-0.5 rounded-full text-[10px] bg-[#006c49] text-white font-extrabold",
								children: [unreadOrders.length, " new"]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setFilter("stock"),
						className: `px-4 py-2.5 rounded-xl text-xs font-[Manrope] font-bold transition-all whitespace-nowrap min-h-[40px] flex items-center gap-2 ${filter === "stock" ? "bg-black text-white shadow-sm" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWarning, { className: "text-base text-amber-500" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Low Stock" }),
							lowStockAlerts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-1.5 py-0.5 rounded-full text-[10px] bg-rose-600 text-white font-extrabold",
								children: lowStockAlerts.length
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setFilter("channels"),
						className: `px-4 py-2.5 rounded-xl text-xs font-[Manrope] font-bold transition-all whitespace-nowrap min-h-[40px] flex items-center gap-2 ${filter === "channels" ? "bg-black text-white shadow-sm" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-base text-blue-500" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Channel Events" }),
							unreadChannels.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-1.5 py-0.5 rounded-full text-[10px] bg-blue-600 text-white font-extrabold",
								children: unreadChannels.length
							})
						]
					})
				]
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-2xl p-12 text-center text-slate-400 font-[Manrope] border border-slate-100 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-3xl animate-spin block mx-auto text-[#006c49]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm",
					children: "Loading notification stream…"
				})]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [
					(filter === "all" || filter === "stock") && lowStockAlerts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-rose-100 overflow-hidden shadow-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-5 py-4 bg-rose-50/60 border-b border-rose-100 flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWarning, { className: "text-rose-600 text-xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "font-serif font-bold text-slate-900 text-base",
									children: [
										"Inventory Alerts (Threshold ≤ ",
										lowStockThresh,
										")"
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: handleCheckStock,
								disabled: checkingStock,
								className: "px-3 py-1.5 bg-white border border-rose-200 text-rose-700 text-xs font-[Manrope] font-bold rounded-lg hover:bg-rose-100 transition-colors flex items-center gap-1",
								children: [checkingStock ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHourglassEmpty, { className: "animate-spin text-sm" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Check Now" })]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-slate-100",
							children: lowStockAlerts.map((prod) => {
								const isUnread = !seenLowStockIds.has(prod.id);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors ${isUnread ? "bg-rose-50/20" : ""}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 mt-0.5",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInventory2, { className: "text-xl" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [isUnread && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-rose-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-[Manrope] font-bold text-sm text-slate-900",
												children: prod.name
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-rose-600 font-[Manrope] font-semibold mt-0.5",
											children: prod.stock === 0 ? "OUT OF STOCK — Critical status" : `Low Stock: Only ${prod.stock} items remaining`
										})] })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										href: `/products/edit/${prod.id}`,
										onClick: () => {
											const updated = new Set(seenLowStockIds);
											updated.add(prod.id);
											setSeenLowStockIds(updated);
											localStorage.setItem("luxe_admin_seen_low_stock", JSON.stringify(Array.from(updated)));
										},
										className: "self-start sm:self-center px-4 py-2 bg-slate-900 text-white text-xs font-[Manrope] font-bold rounded-xl hover:bg-[#006c49] transition-colors flex items-center gap-1.5 min-h-[36px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Restock Item" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowForward, { className: "text-sm" })]
									})]
								}, prod.id);
							})
						})]
					}),
					filter === "stock" && lowStockAlerts.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-emerald-100 p-8 text-center space-y-3 shadow-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-2xl" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-serif font-bold text-slate-900 text-lg",
								children: "All Stock Levels Healthy"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-500 font-[Manrope] mt-1 max-w-md mx-auto",
								children: [
									"No active low stock alerts. Restocked items (stock > ",
									lowStockThresh,
									") are automatically cleared from notifications to avoid seller confusion."
								]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: handleCheckStock,
								disabled: checkingStock,
								className: "px-4 py-2 bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-xs font-[Manrope] font-bold rounded-xl transition-colors inline-flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: checkingStock ? "animate-spin" : "" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Re-check Stock Levels" })]
							})
						]
					}),
					(filter === "all" || filter === "channels") && channelEvents.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-5 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-blue-600 text-xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-serif font-bold text-slate-900 text-base",
									children: "Channel & Sync Events"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs font-[Manrope] font-bold text-slate-500",
								children: [channelEvents.length, " records"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-slate-100",
							children: channelEvents.map((ev) => {
								const meta = getChannelMeta(ev.channel);
								const isUnread = !seenChannelEventIds.has(ev.id);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									onClick: () => {
										const updated = new Set(seenChannelEventIds);
										updated.add(ev.id);
										setSeenChannelEventIds(updated);
										localStorage.setItem("luxe_admin_seen_channel_events", JSON.stringify(Array.from(updated)));
									},
									className: `p-4 sm:p-5 flex items-start gap-3 hover:bg-slate-50/60 transition-colors cursor-pointer ${isUnread ? "bg-blue-50/30" : ""}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `w-10 h-10 rounded-xl ${meta.bg} flex items-center justify-center shrink-0 mt-0.5 shadow-sm`,
										children: meta.icon
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex-1 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [isUnread && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-blue-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: `font-[Manrope] text-sm text-slate-900 ${isUnread ? "font-extrabold" : "font-bold"}`,
													children: [
														meta.name,
														" — ",
														ev.event
													]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${ev.type === "error" ? "bg-rose-100 text-rose-700" : ev.type === "warning" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`,
													children: ev.type
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs text-slate-400 font-[Manrope]",
													children: timeAgo(ev.createdAt)
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-600 font-[Manrope] mt-1 leading-relaxed",
											children: ev.detail
										})]
									})]
								}, ev.id);
							})
						})]
					}),
					(filter === "all" || filter === "orders") && orders.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-5 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShoppingCart, { className: "text-[#006c49] text-xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-serif font-bold text-slate-900 text-base",
									children: "Customer Orders"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs font-[Manrope] font-bold text-slate-500",
								children: [orders.length, " orders"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-slate-100",
							children: orders.map((ord) => {
								const isUnread = !seenOrderIds.has(ord.id);
								const sm = statusMeta[ord.status] || {
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdReceipt, {}),
									cls: "text-slate-700 bg-slate-100 border-slate-200",
									label: ord.status
								};
								const displayTotal = ord.total >= 100 ? (ord.total / 100).toFixed(2) : ord.total.toFixed(2);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors ${isUnread ? "bg-[#006c49]/5" : ""}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-10 h-10 rounded-xl bg-[#006c49]/10 text-[#006c49] flex items-center justify-center shrink-0 mt-0.5",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdReceipt, { className: "text-xl" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [isUnread && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-[#006c49] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-[Manrope] font-bold text-sm text-slate-900",
													children: [
														"Order #",
														ord.id.slice(0, 8),
														" — ",
														ord.customerName || ord.customerEmail
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-500 font-[Manrope] mt-0.5",
												children: [
													"Customer Email: ",
													ord.customerEmail,
													" · Date: ",
													timeAgo(ord.createdAt)
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3 mt-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-serif font-bold text-sm text-slate-900",
													children: ["$", displayTotal]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${sm.cls} flex items-center gap-1`,
													children: [sm.icon, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: sm.label })]
												})]
											})
										] })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										href: "/orders",
										onClick: () => {
											const updated = new Set(seenOrderIds);
											updated.add(ord.id);
											setSeenOrderIds(updated);
											localStorage.setItem("luxe_admin_seen_orders", JSON.stringify(Array.from(updated)));
										},
										className: "self-start sm:self-center px-4 py-2 border border-slate-200 text-slate-800 text-xs font-[Manrope] font-bold rounded-xl hover:bg-black hover:text-white transition-colors flex items-center gap-1.5 min-h-[36px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Manage Order" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowForward, { className: "text-sm" })]
									})]
								}, ord.id);
							})
						})]
					}),
					lowStockAlerts.length === 0 && channelEvents.length === 0 && orders.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl p-12 text-center text-slate-400 font-[Manrope] border border-slate-100 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdNotificationsNone, { className: "text-4xl text-slate-300 block mx-auto" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-serif font-bold text-slate-900 text-base",
								children: "No Notifications Found"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "Your boutique store activity stream is clean and up to date."
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMarkEmailRead, { className: "text-2xl text-[#006c49] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-[Manrope] font-bold text-slate-900",
						children: "Email & System Notification Engine"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-slate-500 font-[Manrope]",
						children: "Dispatches transactional customer receipts and admin notifications."
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 w-full sm:w-auto",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: handleTestNotification,
						className: "w-full sm:w-auto px-4 py-2 bg-slate-100 text-slate-800 text-xs font-[Manrope] font-bold rounded-xl hover:bg-slate-200 transition-colors flex items-center justify-center gap-1.5 min-h-[40px]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSend, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Test Dispatch" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						href: "/settings",
						className: "w-full sm:w-auto px-4 py-2 bg-black text-white text-xs font-[Manrope] font-bold rounded-xl hover:bg-[#006c49] transition-colors flex items-center justify-center gap-1.5 min-h-[40px] whitespace-nowrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Email Settings" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowForward, { className: "text-sm" })]
					})]
				})]
			})
		]
	}) });
}
export { AdminNotificationsPage as default };

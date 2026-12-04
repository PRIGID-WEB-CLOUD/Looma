import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { $n as MdShoppingCart, $t as MdMail, At as MdHub, C as MdArticle, Cr as MdVolumeUp, Ct as MdGroupAdd, D as MdAutorenew, F as MdCategory, Gn as MdSearch, Ht as MdKeyboardDoubleArrowRight, I as MdChat, In as MdReceipt, Ir as require_react, It as MdInventory, Jt as MdLocalShipping, Lt as MdInventory2, M as MdCalendarMonth, Ot as MdHourglassEmpty, P as MdCancel, Qt as MdLogout, Rn as MdRefresh, Sr as MdVolumeOff, U as MdClose, V as MdCheckCircle, Vt as MdKeyboardDoubleArrowLeft, Yn as MdSettings, Yt as MdLocationOn, Z as MdDashboard, _r as MdVerified, a as SiInstagram, ar as MdStorefront, b as MdAnalytics, bn as MdPeople, cn as MdNotificationsNone, d as SiTiktok, f as SiWhatsapp, g as MdAdd, kn as MdPhotoLibrary, mt as MdExtension, n as SiFacebook, nt as MdDescription, on as MdNotifications, p as SiX, pt as MdExpandMore, qn as MdSell, r as SiGoogle, rt as MdDoneAll, s as SiMeta, tn as MdMenu, wr as MdWarning, wt as MdHelp, x as MdArrowBack, yn as MdPendingActions } from "./vendor-icons-Ysi-2o-0.js";
import { o as useLocation, t as Link } from "./vendor-react-B2HafUQq.js";
import { n as useAuth, t as getAdminAuthHeaders } from "./index-ClQ3VOks.js";
import { r as getLoomaProfileUrl, t as getLoomaHomeUrl } from "./loomaUrl-SiDZFaHW.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminLayout.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var mainNavItems = [
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDashboard, {}),
		label: "Dashboard",
		href: "/"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInventory, {}),
		label: "Catalog",
		href: "/catalog"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCategory, {}),
		label: "Categories",
		href: "/categories"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShoppingCart, {}),
		label: "Orders",
		href: "/orders"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCalendarMonth, {}),
		label: "Calendar",
		href: "/calendar"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPeople, {}),
		label: "Customers",
		href: "/customers"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChat, {}),
		label: "Inbox CRM",
		href: "/chat"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSell, {}),
		label: "Coupons",
		href: "/coupons"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAnalytics, {}),
		label: "Analytics",
		href: "/analytics"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoLibrary, {}),
		label: "Media",
		href: "/media"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArticle, {}),
		label: "Journal",
		href: "/blog"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMail, {}),
		label: "Newsletter",
		href: "/newsletter"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiGoogle, { className: "text-[#4285F4]" }),
		label: "Google Workspace",
		href: "/channels/google-workspace"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHub, {}),
		label: "Channels",
		href: "/channels"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStorefront, {}),
		label: "App Store",
		href: "/appstore"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdExtension, {}),
		label: "Providers",
		href: "/providers"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdGroupAdd, {}),
		label: "Team",
		href: "/team"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLocationOn, {}),
		label: "Showrooms",
		href: "/showrooms"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdNotifications, {}),
		label: "Notifications",
		href: "/notifications"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSettings, {}),
		label: "Settings",
		href: "/settings"
	}
];
var channelNavItems = [
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHub, {}),
		label: "Channel Hub",
		href: "/channels"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChat, {}),
		label: "Inbox CRM",
		href: "/chat"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-[#0668E1]" }),
		label: "Meta Business Suite",
		href: "/channels/meta-business"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCalendarMonth, {}),
		label: "Google Calendar",
		href: "/calendar"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiGoogle, { className: "text-[#4285F4]" }),
		label: "Google Workspace",
		href: "/channels/google-workspace"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiFacebook, { className: "text-[#1877F2]" }),
		label: "Facebook Pages",
		href: "/channels/facebook"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiInstagram, { className: "text-[#E4405F]" }),
		label: "Instagram",
		href: "/channels/instagram"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-[#0668E1]" }),
		label: "Meta Commerce",
		href: "/channels/meta-commerce"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-[#0668E1]" }),
		label: "Meta Ads",
		href: "/channels/meta-ads"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiWhatsapp, { className: "text-[#25D366]" }),
		label: "WhatsApp API",
		href: "/channels/whatsapp"
	},
	{
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiX, { className: "text-black" }),
		label: "X / Twitter",
		href: "/channels/twitter"
	}
];
function getInitials(name, email) {
	if (name && name.trim()) {
		const parts = name.trim().split(" ");
		return parts.length >= 2 ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase() : parts[0].slice(0, 2).toUpperCase();
	}
	return email.slice(0, 2).toUpperCase();
}
function timeAgo(iso) {
	const diff = Date.now() - new Date(iso).getTime();
	const mins = Math.floor(diff / 6e4);
	if (mins < 1) return "just now";
	if (mins < 60) return `${mins}m ago`;
	const hrs = Math.floor(mins / 60);
	if (hrs < 24) return `${hrs}h ago`;
	return `${Math.floor(hrs / 24)}d ago`;
}
function getChannelMeta(channel) {
	const c = channel.toLowerCase();
	if (c.includes("google") || c === "workspace" || c === "ga4") return {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiGoogle, { className: "text-white text-xs" }),
		bg: "bg-[#4285F4]",
		name: c === "ga4" ? "Google Analytics" : "Google Workspace"
	};
	if (c.includes("facebook") || c.includes("meta") || c.includes("commerce") || c.includes("ads") || c === "metaBusiness" || c.includes("metabusiness")) return {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-white text-xs" }),
		bg: "bg-[#0668E1]",
		name: "Meta Suite"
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
var statusIcon = {
	PENDING: {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPendingActions, {}),
		cls: "text-amber-600 bg-amber-50"
	},
	PROCESSING: {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, {}),
		cls: "text-blue-600 bg-blue-50"
	},
	SHIPPED: {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLocalShipping, {}),
		cls: "text-purple-600 bg-purple-50"
	},
	DELIVERED: {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, {}),
		cls: "text-[#006c49] bg-[#f0faf6]"
	},
	CANCELLED: {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCancel, {}),
		cls: "text-red-500 bg-red-50"
	}
};
var sharedAudioContext = null;
function initAudioContext() {
	try {
		if (!sharedAudioContext) sharedAudioContext = new (window.AudioContext || window.webkitAudioContext)();
		if (sharedAudioContext && sharedAudioContext.state === "suspended") sharedAudioContext.resume().catch(() => {});
		return sharedAudioContext;
	} catch {
		return null;
	}
}
if (typeof window !== "undefined") {
	const unlock = () => {
		try {
			const ctx = initAudioContext();
			if (ctx && ctx.state === "running") {
				document.removeEventListener("click", unlock);
				document.removeEventListener("keydown", unlock);
				document.removeEventListener("touchstart", unlock);
			}
		} catch {}
	};
	document.addEventListener("click", unlock);
	document.addEventListener("keydown", unlock);
	document.addEventListener("touchstart", unlock);
}
function playNotificationChime() {
	try {
		const ctx = initAudioContext();
		if (!ctx) return;
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = "sine";
		osc.frequency.setValueAtTime(587.33, ctx.currentTime);
		osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + .12);
		gain.gain.setValueAtTime(.18, ctx.currentTime);
		gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .45);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start();
		osc.stop(ctx.currentTime + .45);
	} catch {}
}
function OrderToast({ toast, onDismiss }) {
	const [visible, setVisible] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const t1 = setTimeout(() => setVisible(true), 20);
		const t2 = setTimeout(() => {
			setVisible(false);
			setTimeout(() => onDismiss(toast.id), 400);
		}, 7e3);
		return () => {
			clearTimeout(t1);
			clearTimeout(t2);
		};
	}, [toast.id, onDismiss]);
	const displayTotal = toast.order.total >= 100 ? (toast.order.total / 100).toFixed(2) : toast.order.total.toFixed(2);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `w-80 bg-white rounded-xl shadow-[0_8px_40px_rgba(15,23,42,0.18)] border border-slate-100 overflow-hidden transition-all duration-400 ${visible ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"}`,
		style: { transition: "transform 0.35s cubic-bezier(0.34,1.56,0.64,1), opacity 0.35s ease" },
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "h-0.5 bg-[#006c49] animate-[shrink_7s_linear_forwards]",
				style: { transformOrigin: "left" }
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3 px-4 py-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-10 h-10 rounded-xl bg-[#006c49]/10 flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShoppingCart, { className: "text-[#006c49] text-xl" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 mb-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-[Manrope] font-bold text-[13px] text-[#0b1c30]",
									children: "New Order!"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] text-[#7c839b] font-[Manrope] shrink-0",
									children: "just now"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[12px] text-[#45464d] font-[Manrope] truncate",
								children: toast.order.customerName || toast.order.customerEmail
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[12px] font-[Manrope] font-bold text-[#006c49] mt-1",
								children: [
									"$",
									displayTotal,
									" · ",
									toast.order.status || "PENDING"
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							setVisible(false);
							setTimeout(() => onDismiss(toast.id), 400);
						},
						className: "shrink-0 w-6 h-6 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-sm" })
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-4 pb-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					href: "/orders",
					onClick: () => onDismiss(toast.id),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: "w-full py-2 text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-white bg-[#006c49] hover:bg-black transition-colors rounded-lg",
						children: "View Order"
					})
				})
			})
		]
	});
}
function AdminLayout({ children, sidebar = "main" }) {
	const [location] = useLocation();
	const { user, logout } = useAuth();
	const [collapsed, setCollapsed] = (0, import_react.useState)(true);
	const [mobileOpen, setMobileOpen] = (0, import_react.useState)(false);
	const loomaHomeUrl = getLoomaHomeUrl();
	const loomaProfileUrl = getLoomaProfileUrl();
	const [showNotif, setShowNotif] = (0, import_react.useState)(false);
	const [showUser, setShowUser] = (0, import_react.useState)(false);
	const [orders, setOrders] = (0, import_react.useState)([]);
	const [seenIds, setSeenIds] = (0, import_react.useState)(() => {
		try {
			const stored = localStorage.getItem("luxe_admin_seen_orders");
			return stored ? new Set(JSON.parse(stored)) : /* @__PURE__ */ new Set();
		} catch {
			return /* @__PURE__ */ new Set();
		}
	});
	const [soundEnabled, setSoundEnabled] = (0, import_react.useState)(() => {
		return localStorage.getItem("luxe_admin_sound_muted") !== "true";
	});
	const soundEnabledRef = (0, import_react.useRef)(soundEnabled);
	(0, import_react.useEffect)(() => {
		soundEnabledRef.current = soundEnabled;
	}, [soundEnabled]);
	const [toasts, setToasts] = (0, import_react.useState)([]);
	const [sseStatus, setSseStatus] = (0, import_react.useState)("connecting");
	const [lowStockAlerts, setLowStockAlerts] = (0, import_react.useState)([]);
	const [lowStockThresh, setLowStockThresh] = (0, import_react.useState)(5);
	const [seenLowStockIds, setSeenLowStockIds] = (0, import_react.useState)(() => {
		try {
			const stored = localStorage.getItem("luxe_admin_seen_low_stock");
			return stored ? new Set(JSON.parse(stored)) : /* @__PURE__ */ new Set();
		} catch {
			return /* @__PURE__ */ new Set();
		}
	});
	const [checkingStock, setCheckingStock] = (0, import_react.useState)(false);
	const [dbUnreadCount, setDbUnreadCount] = (0, import_react.useState)(null);
	const [actionableDbIds, setActionableDbIds] = (0, import_react.useState)([]);
	const [channelEvents, setChannelEvents] = (0, import_react.useState)([]);
	const [seenChannelEventIds, setSeenChannelEventIds] = (0, import_react.useState)(() => {
		try {
			const stored = localStorage.getItem("luxe_admin_seen_channel_events");
			return stored ? new Set(JSON.parse(stored)) : /* @__PURE__ */ new Set();
		} catch {
			return /* @__PURE__ */ new Set();
		}
	});
	const notifRef = (0, import_react.useRef)(null);
	const userRef = (0, import_react.useRef)(null);
	const normalizedTeamRole = (user?.teamRole || "").toLowerCase();
	const isOwnerRole = user?.role === "PLATFORM_ADMIN" || user?.role === "BUSINESS_OWNER" || normalizedTeamRole === "owner";
	const filteredMainNavItems = mainNavItems.filter((item) => {
		if (isOwnerRole) return true;
		if (normalizedTeamRole === "editor") return [
			"/",
			"/catalog",
			"/categories",
			"/coupons",
			"/media",
			"/blog",
			"/newsletter"
		].includes(item.href);
		if (normalizedTeamRole === "viewer" || normalizedTeamRole === "business" || normalizedTeamRole === "admin") return !["/team", "/settings"].includes(item.href);
		return false;
	});
	const navItems = sidebar === "channels" ? channelNavItems : filteredMainNavItems;
	const sidebarW = mobileOpen ? "w-72 sm:w-80" : collapsed ? "w-[68px] lg:w-[68px]" : "w-64";
	const contentL = collapsed ? "lg:ml-[68px]" : "lg:ml-64";
	const topbarPadding = collapsed ? "lg:pl-[68px]" : "lg:pl-64";
	const fetchOrders = (0, import_react.useCallback)(async () => {
		try {
			const res = await fetch("/api/orders", {
				credentials: "include",
				headers: getAdminAuthHeaders()
			});
			if (res.ok) setOrders(await res.json());
		} catch {}
	}, []);
	const fetchLowStock = (0, import_react.useCallback)(async () => {
		try {
			const res = await fetch("/api/admin/low-stock", {
				credentials: "include",
				headers: getAdminAuthHeaders()
			});
			if (res.ok) {
				const { products, threshold } = await res.json();
				const activeOnly = (products || []).filter((p) => (p.stock ?? 0) <= threshold);
				setLowStockAlerts(activeOnly);
				setLowStockThresh(threshold);
				const currentIds = new Set(activeOnly.map((p) => p.id));
				setSeenLowStockIds((prev) => {
					const updated = /* @__PURE__ */ new Set();
					for (const id of Array.from(prev)) if (currentIds.has(id)) updated.add(id);
					try {
						localStorage.setItem("luxe_admin_seen_low_stock", JSON.stringify(Array.from(updated)));
					} catch {}
					return updated;
				});
			}
		} catch {}
	}, []);
	const fetchDbUnreadCount = (0, import_react.useCallback)(async () => {
		try {
			const seenArray = Array.from(seenIds);
			const res = await fetch(`/api/admin/notifications/unread-count?seenIds=${encodeURIComponent(seenArray.join(","))}`, {
				credentials: "include",
				headers: getAdminAuthHeaders()
			});
			if (res.ok) {
				const data = await res.json();
				setDbUnreadCount(data.unreadCount);
				if (data.actionableIds) setActionableDbIds(data.actionableIds);
			}
		} catch {}
	}, [seenIds]);
	const fetchChannelEvents = (0, import_react.useCallback)(async () => {
		try {
			const res = await fetch("/api/channels/events", {
				credentials: "include",
				headers: getAdminAuthHeaders()
			});
			if (res.ok) setChannelEvents(await res.json());
		} catch {}
	}, []);
	(0, import_react.useEffect)(() => {
		if (!user) return;
		fetchOrders();
		fetchLowStock();
		fetchDbUnreadCount();
		fetchChannelEvents();
	}, [
		user,
		fetchOrders,
		fetchLowStock,
		fetchDbUnreadCount,
		fetchChannelEvents
	]);
	(0, import_react.useEffect)(() => {
		if (!user) return;
		fetchDbUnreadCount();
	}, [
		user,
		orders,
		seenIds,
		fetchDbUnreadCount
	]);
	const checkNow = (0, import_react.useCallback)(async () => {
		setCheckingStock(true);
		try {
			const res = await fetch("/api/admin/low-stock/check", {
				method: "POST",
				credentials: "include",
				headers: getAdminAuthHeaders()
			});
			if (res.ok) {
				const { products, threshold } = await res.json();
				setLowStockAlerts(products);
				setLowStockThresh(threshold);
			}
		} catch {} finally {
			setCheckingStock(false);
		}
	}, []);
	const toggleSound = (0, import_react.useCallback)(() => {
		setSoundEnabled((prev) => {
			const next = !prev;
			localStorage.setItem("luxe_admin_sound_muted", next ? "false" : "true");
			return next;
		});
	}, []);
	(0, import_react.useEffect)(() => {
		if (!user) return;
		let es = null;
		let retryTimer = null;
		let retryDelay = 2e3;
		function connect() {
			setSseStatus("connecting");
			es = new EventSource("/api/admin/events", { withCredentials: true });
			es.addEventListener("connected", () => {
				setSseStatus("live");
				retryDelay = 2e3;
			});
			es.addEventListener("new_order", (e) => {
				const order = JSON.parse(e.data);
				setOrders((prev) => {
					return prev.some((o) => o.id === order.id) ? prev : [order, ...prev];
				});
				setToasts((prev) => [...prev, {
					id: `toast-${order.id}`,
					order
				}]);
				if (soundEnabledRef.current) playNotificationChime();
			});
			es.addEventListener("order_updated", (e) => {
				const { id, status } = JSON.parse(e.data);
				setOrders((prev) => prev.map((o) => o.id === id ? {
					...o,
					status
				} : o));
			});
			es.addEventListener("low_stock", (e) => {
				const { products, threshold } = JSON.parse(e.data);
				const activeOnly = (products || []).filter((p) => (p.stock ?? 0) <= threshold);
				setLowStockAlerts(activeOnly);
				setLowStockThresh(threshold);
				const currentIds = new Set(activeOnly.map((p) => p.id));
				setSeenLowStockIds((prev) => {
					const updated = /* @__PURE__ */ new Set();
					for (const id of Array.from(prev)) if (currentIds.has(id)) updated.add(id);
					try {
						localStorage.setItem("luxe_admin_seen_low_stock", JSON.stringify(Array.from(updated)));
					} catch {}
					return updated;
				});
				if (activeOnly.length > 0 && soundEnabledRef.current) playNotificationChime();
			});
			es.addEventListener("channel_event", (e) => {
				const ev = JSON.parse(e.data);
				setChannelEvents((prev) => {
					return prev.some((x) => x.id === ev.id) ? prev : [ev, ...prev];
				});
				if (soundEnabledRef.current) playNotificationChime();
			});
			es.addEventListener("heartbeat", () => {
				setSseStatus("live");
			});
			es.onerror = () => {
				setSseStatus("offline");
				es?.close();
				retryTimer = setTimeout(() => {
					retryDelay = Math.min(retryDelay * 1.5, 3e4);
					connect();
				}, retryDelay);
			};
		}
		connect();
		return () => {
			es?.close();
			if (retryTimer) clearTimeout(retryTimer);
		};
	}, [user]);
	(0, import_react.useEffect)(() => {
		function handleClick(e) {
			if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false);
			if (userRef.current && !userRef.current.contains(e.target)) setShowUser(false);
		}
		document.addEventListener("mousedown", handleClick);
		return () => document.removeEventListener("mousedown", handleClick);
	}, []);
	const dismissToast = (0, import_react.useCallback)((id) => {
		setToasts((prev) => prev.filter((t) => t.id !== id));
	}, []);
	const recentOrders = orders.filter((o) => (o.status === "PENDING" || o.status === "PROCESSING" || o.status === "PAID") && !seenIds.has(o.id)).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 8);
	const actionableOrders = orders.filter((o) => o.status === "PENDING" || o.status === "PROCESSING" || o.status === "PAID");
	const unreadOrderCount = orders.filter((o) => (o.status === "PENDING" || o.status === "PROCESSING" || o.status === "PAID") && !seenIds.has(o.id)).length;
	const activeLowStockAlerts = lowStockAlerts.filter((p) => !seenLowStockIds.has(p.id));
	const unreadLowStock = activeLowStockAlerts.length > 0 ? 1 : 0;
	const activeChannelEvents = channelEvents.filter((ev) => !seenChannelEventIds.has(ev.id));
	const unreadChannelCount = activeChannelEvents.length;
	unreadOrderCount + unreadLowStock + unreadChannelCount;
	const displayBadgeCount = (dbUnreadCount !== null ? dbUnreadCount + unreadLowStock : unreadOrderCount + unreadLowStock) + unreadChannelCount;
	const markAllAsRead = (0, import_react.useCallback)(() => {
		const allIds = Array.from(/* @__PURE__ */ new Set([...orders.map((o) => o.id), ...actionableDbIds]));
		setSeenIds((prev) => {
			const updated = /* @__PURE__ */ new Set([...Array.from(prev), ...allIds]);
			try {
				localStorage.setItem("luxe_admin_seen_orders", JSON.stringify(Array.from(updated)));
			} catch {}
			return updated;
		});
		const allLowStockIds = lowStockAlerts.map((p) => p.id);
		setSeenLowStockIds((prev) => {
			const updated = /* @__PURE__ */ new Set([...Array.from(prev), ...allLowStockIds]);
			try {
				localStorage.setItem("luxe_admin_seen_low_stock", JSON.stringify(Array.from(updated)));
			} catch {}
			return updated;
		});
		const allChannelIds = channelEvents.map((ev) => ev.id);
		setSeenChannelEventIds((prev) => {
			const updated = /* @__PURE__ */ new Set([...Array.from(prev), ...allChannelIds]);
			try {
				localStorage.setItem("luxe_admin_seen_channel_events", JSON.stringify(Array.from(updated)));
			} catch {}
			return updated;
		});
		setDbUnreadCount(0);
	}, [
		orders,
		lowStockAlerts,
		actionableDbIds,
		channelEvents
	]);
	const markSingleOrderAsRead = (0, import_react.useCallback)((orderId) => {
		setSeenIds((prev) => {
			const updated = new Set(prev);
			updated.add(orderId);
			try {
				localStorage.setItem("luxe_admin_seen_orders", JSON.stringify(Array.from(updated)));
			} catch {}
			return updated;
		});
	}, []);
	const markSingleChannelEventAsRead = (0, import_react.useCallback)((eventId) => {
		setSeenChannelEventIds((prev) => {
			const updated = new Set(prev);
			updated.add(eventId);
			try {
				localStorage.setItem("luxe_admin_seen_channel_events", JSON.stringify(Array.from(updated)));
			} catch {}
			return updated;
		});
	}, []);
	const openNotif = () => {
		setShowNotif((v) => !v);
		setShowUser(false);
	};
	const openUser = () => {
		setShowUser((v) => !v);
		setShowNotif(false);
	};
	const handleLogout = async () => {
		await logout();
		window.location.href = "/seller/login";
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-[#f8f9ff] font-[Manrope,sans-serif] text-[#0b1c30]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("style", { children: `
        .material-symbols-outlined {
          font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
          font-family: 'Material Symbols Outlined';
          display: inline-block;
          vertical-align: middle;
        }
        .admin-sidebar { transition: width 0.22s cubic-bezier(0.4,0,0.2,1); }
        .admin-topbar  { transition: left  0.22s cubic-bezier(0.4,0,0.2,1); }
        .admin-main    { transition: margin-left 0.22s cubic-bezier(0.4,0,0.2,1); }
        .sidebar-label { transition: opacity 0.15s ease, max-width 0.22s cubic-bezier(0.4,0,0.2,1), margin 0.22s; overflow: hidden; white-space: nowrap; }
        @keyframes shrink { from { transform: scaleX(1); } to { transform: scaleX(0); } }
        @keyframes pulse-dot { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
      ` }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 items-end pointer-events-none",
				children: toasts.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pointer-events-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OrderToast, {
						toast: t,
						onDismiss: dismissToast
					})
				}, t.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: `admin-sidebar fixed left-0 top-0 h-screen ${sidebarW} bg-slate-50 border-r border-slate-200 flex flex-col z-50 overflow-hidden transition-transform duration-300 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center border-b border-slate-100 h-20 px-3 shrink-0",
						children: !collapsed || mobileOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between w-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								href: "/dashboard",
								className: "flex items-center gap-3 cursor-pointer no-underline min-w-0 pl-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-9 h-9 bg-black rounded-sm flex items-center justify-center shrink-0 shadow-lg",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDashboard, { className: "text-white text-xl" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
										className: "text-base font-serif font-black tracking-widest text-slate-900 uppercase leading-tight",
										children: "LOOMA"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-[Manrope] uppercase tracking-widest text-[#7c839b]",
										children: "Commerce"
									})]
								})]
							}), mobileOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setMobileOpen(false),
								className: "shrink-0 w-9 h-9 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-colors ml-auto cursor-pointer",
								title: "Close navigation",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-xl" })
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCollapsed(true),
								className: "shrink-0 w-9 h-9 flex items-center justify-center rounded-md text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors ml-auto cursor-pointer hidden lg:flex",
								title: "Collapse sidebar",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKeyboardDoubleArrowLeft, { className: "text-xl" })
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-full flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCollapsed(false),
								className: "w-10 h-10 bg-black rounded-sm flex items-center justify-center shadow-lg hover:ring-2 hover:ring-[#006c49] transition-all cursor-pointer group",
								title: "Expand sidebar",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDashboard, { className: "text-white text-xl group-hover:scale-110 transition-transform" })
							})
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						className: "flex-1 px-2 py-4 space-y-0.5 overflow-y-auto overflow-x-hidden",
						children: [
							navItems.map((item) => {
								const isActive = sidebar === "main" ? item.href === "/" ? location === "/" : location.startsWith(item.href) : location === item.href;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									href: item.href,
									onClick: () => setMobileOpen(false),
									title: collapsed ? item.label : void 0,
									className: `flex items-center gap-3 py-3.5 transition-all duration-200 font-serif text-sm uppercase tracking-wider cursor-pointer rounded-sm
                  ${collapsed ? "justify-center px-2" : "px-5"}
                  ${isActive ? "bg-white text-emerald-700 border-r-2 border-emerald-600 font-bold shadow-sm" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xl shrink-0",
										children: item.icon
									}), !collapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "sidebar-label",
										children: item.label
									})]
								}, item.href);
							}),
							sidebar === "channels" && !collapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "pt-4 px-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									href: "/appstore",
									className: "w-full bg-black text-white py-3 px-4 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors flex items-center justify-center gap-2 rounded-sm no-underline",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-sm" }), " Add New Channel"]
								})
							}),
							sidebar === "channels" && collapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "pt-4 flex justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									href: "/appstore",
									title: "Add New Channel / App Store",
									className: "w-10 h-10 bg-black text-white flex items-center justify-center hover:bg-[#006c49] transition-colors rounded-sm no-underline",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-sm" })
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-auto border-t border-slate-200 px-2 py-3 space-y-1",
						children: [sidebar === "channels" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: "#",
							title: "Help Center",
							className: `flex items-center gap-3 py-2.5 text-slate-500 text-xs font-serif italic hover:text-emerald-600 transition-colors rounded-sm ${collapsed ? "justify-center px-2" : "px-5"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHelp, { className: "text-lg shrink-0" }), !collapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "sidebar-label",
								children: "Help Center"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: "#",
							title: "API Docs",
							className: `flex items-center gap-3 py-2.5 text-slate-500 text-xs font-serif italic hover:text-emerald-600 transition-colors rounded-sm ${collapsed ? "justify-center px-2" : "px-5"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDescription, { className: "text-lg shrink-0" }), !collapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "sidebar-label",
								children: "API Docs"
							})]
						})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [isOwnerRole && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							href: "/settings",
							title: "Settings",
							className: `flex items-center gap-3 py-3.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-all font-serif text-sm uppercase tracking-wider rounded-sm ${collapsed ? "justify-center px-2" : "px-5"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSettings, { className: "text-xl shrink-0" }), !collapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "sidebar-label",
								children: "Settings"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: "#",
							title: "Help",
							className: `flex items-center gap-3 py-3.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-all font-serif text-sm uppercase tracking-wider rounded-sm ${collapsed ? "justify-center px-2" : "px-5"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHelp, { className: "text-xl shrink-0" }), !collapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "sidebar-label",
								children: "Help"
							})]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "pt-2 border-t border-slate-200/80",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setCollapsed((prev) => !prev),
								title: collapsed ? "Expand sidebar" : "Collapse sidebar",
								className: `w-full flex items-center py-2.5 text-slate-600 hover:text-slate-950 hover:bg-slate-200/70 active:bg-slate-300/60 rounded-md transition-all cursor-pointer font-[Manrope] font-semibold text-xs ${collapsed ? "justify-center px-1" : "px-4 justify-between"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-lg shrink-0 text-slate-700",
										children: collapsed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKeyboardDoubleArrowRight, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKeyboardDoubleArrowLeft, {})
									}), !collapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Collapse Sidebar" })]
								}), !collapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] uppercase font-bold tracking-widest text-slate-500 bg-slate-200 px-1.5 py-0.5 rounded",
									children: "Toggle"
								})]
							})
						})]
					})
				]
			}),
			mobileOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden",
				onClick: () => setMobileOpen(false)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: `admin-topbar fixed top-0 left-0 right-0 h-24 bg-white/90 backdrop-blur-md border-b border-slate-100 shadow-sm flex items-center justify-between z-30 transition-all duration-200 ${topbarPadding}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-8 px-6 lg:px-10 h-full",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setMobileOpen(true),
						className: "lg:hidden w-12 h-12 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 transition-colors",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMenu, { className: "text-2xl" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hidden md:flex items-center bg-slate-50 rounded-full px-6 py-3 border border-slate-200 w-96 shadow-sm focus-within:ring-2 focus-within:ring-[#006c49]/20 focus-within:border-[#006c49] transition-all",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSearch, { className: "text-slate-400 text-xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: "bg-transparent border-none outline-none text-base ml-3 w-full text-slate-700 placeholder-slate-400 font-[Manrope]",
							placeholder: "Search boutique...",
							type: "text"
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 ml-auto",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-[Manrope] font-bold uppercase tracking-widest border transition-colors
            ${sseStatus === "live" ? "text-[#006c49] bg-[#006c49]/5 border-[#006c49]/10" : sseStatus === "connecting" ? "text-amber-600 bg-amber-50 border-amber-100" : "text-red-500 bg-red-50 border-red-100"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `w-2 h-2 rounded-full ${sseStatus === "live" ? "bg-[#006c49]" : sseStatus === "connecting" ? "bg-amber-500" : "bg-red-500"}`,
								style: { animation: sseStatus === "live" ? "pulse-dot 2s ease-in-out infinite" : sseStatus === "connecting" ? "pulse-dot 0.8s ease-in-out infinite" : "none" }
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: sseStatus === "live" ? "Live" : sseStatus === "connecting" ? "Connecting…" : "Offline" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							ref: notifRef,
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: openNotif,
								className: "relative w-10 h-10 flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-[#006c49] transition-colors",
								title: "Notifications",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdNotifications, { className: "text-2xl" }), displayBadgeCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "absolute top-1.5 right-1.5 w-4.5 h-4.5 bg-[#006c49] text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none",
									children: displayBadgeCount > 9 ? "9+" : displayBadgeCount
								})]
							}), showNotif && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "fixed inset-x-3 top-20 sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96 bg-white rounded-2xl sm:rounded-xl shadow-[0_8px_40px_rgba(15,23,42,0.2)] border border-slate-100 z-50 overflow-hidden max-h-[calc(100vh-6rem)] sm:max-h-[36rem] flex flex-col",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "px-5 py-4 border-b border-slate-100 flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-serif font-semibold text-[15px]",
												children: "Notifications"
											}), displayBadgeCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "bg-[#006c49] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full",
												children: [displayBadgeCount, " new"]
											})]
										}), (actionableOrders.length > 0 || lowStockAlerts.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] font-[Manrope] font-bold text-amber-600 mt-0.5",
											children: [actionableOrders.length > 0 && `${actionableOrders.length} order${actionableOrders.length !== 1 ? "s" : ""} pending`, lowStockAlerts.length > 0 && `${lowStockAlerts.length} low stock`].filter(Boolean).join(" · ")
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: toggleSound,
													title: soundEnabled ? "Mute notification sounds" : "Unmute notification sounds",
													className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors text-base",
													children: soundEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVolumeUp, { className: "text-[#006c49]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVolumeOff, { className: "text-slate-400" })
												}),
												displayBadgeCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: markAllAsRead,
													title: "Mark all notifications as read",
													className: "flex items-center gap-1 text-[10px] font-[Manrope] font-bold text-[#006c49] hover:text-black bg-[#006c49]/10 hover:bg-[#006c49]/20 px-2 py-1 rounded transition-colors",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDoneAll, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Read all" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: `flex items-center gap-1 text-[9px] font-[Manrope] font-bold uppercase tracking-widest ${sseStatus === "live" ? "text-[#006c49]" : "text-amber-500"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${sseStatus === "live" ? "bg-[#006c49]" : "bg-amber-500"}` }), sseStatus]
												})
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex-1 overflow-y-auto max-h-[26rem]",
										children: [
											activeLowStockAlerts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "border-b border-slate-100",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "px-5 pt-3 pb-1.5 flex items-center justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-1.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWarning, { className: "text-red-500 text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-red-500",
															children: ["Low Stock — threshold ≤ ", lowStockThresh]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: checkNow,
														disabled: checkingStock,
														className: "text-[9px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] hover:text-[#006c49] transition-colors flex items-center gap-0.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-[11px]",
															children: checkingStock ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHourglassEmpty, { className: "animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, {})
														}), "Check now"]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "divide-y divide-slate-50",
													children: activeLowStockAlerts.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														href: "/catalog",
														onClick: () => {
															setSeenLowStockIds((prev) => {
																const updated = new Set(prev);
																updated.add(p.id);
																try {
																	localStorage.setItem("luxe_admin_seen_low_stock", JSON.stringify(Array.from(updated)));
																} catch {}
																return updated;
															});
															setShowNotif(false);
														},
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-3 px-5 py-3 hover:bg-red-50/40 cursor-pointer transition-colors bg-red-50/20",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center shrink-0",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInventory2, { className: "text-red-500 text-sm" })
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex-1 min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																		className: "font-[Manrope] font-bold text-xs text-[#0b1c30] truncate",
																		children: p.name
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																		className: "text-[11px] text-red-500 font-[Manrope] font-bold mt-0.5",
																		children: p.stock === 0 ? "Out of stock" : `${p.stock} left`
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: `text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-full shrink-0 ${p.stock === 0 ? "bg-red-100 text-red-600" : "bg-orange-100 text-orange-600"}`,
																	children: p.stock === 0 ? "Critical" : "Low"
																})
															]
														})
													}, p.id))
												})]
											}),
											activeChannelEvents.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "border-b border-slate-100",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "px-5 pt-3 pb-1.5 flex items-center justify-between bg-slate-50/50",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#006c49]",
														children: [
															"Channel Notifications (",
															activeChannelEvents.length,
															")"
														]
													})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "divide-y divide-slate-50 max-h-[16rem] overflow-y-auto",
													children: activeChannelEvents.map((ev) => {
														const meta = getChannelMeta(ev.channel);
														const isUnread = !seenChannelEventIds.has(ev.id);
														return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															onClick: () => {
																markSingleChannelEventAsRead(ev.id);
															},
															className: `flex items-start gap-3 px-5 py-3 hover:bg-slate-50 cursor-pointer transition-colors ${isUnread ? "bg-blue-50/30" : ""}`,
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: `w-8 h-8 rounded-lg ${meta.bg} flex items-center justify-center shrink-0 mt-0.5 shadow-sm`,
																	children: meta.icon
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex-1 min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "flex items-center justify-between gap-2",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																			className: "flex items-center gap-1.5",
																			children: [isUnread && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																				className: `font-[Manrope] text-xs text-[#0b1c30] truncate ${isUnread ? "font-extrabold" : "font-semibold"}`,
																				children: [
																					meta.name,
																					": ",
																					ev.event
																				]
																			})]
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: `text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0 ${ev.type === "error" ? "bg-red-50 text-red-600" : ev.type === "warning" ? "bg-amber-50 text-amber-600" : ev.type === "sync" ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-600"}`,
																			children: ev.type
																		})]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																		className: "text-[11px] text-[#7c839b] font-[Manrope] mt-0.5 leading-relaxed break-words",
																		children: ev.detail
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[10px] text-[#7c839b] font-[Manrope] shrink-0 mt-0.5 whitespace-nowrap",
																	children: timeAgo(ev.createdAt)
																})
															]
														}, ev.id);
													})
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "divide-y divide-slate-50",
												children: recentOrders.length === 0 && activeLowStockAlerts.length === 0 && activeChannelEvents.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "py-12 text-center text-[#7c839b] font-[Manrope]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdNotificationsNone, { className: "text-3xl text-slate-200 block mx-auto mb-2" }), "All clear — nothing needs attention"]
												}) : recentOrders.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "py-6 text-center text-[#7c839b] font-[Manrope] text-[11px]",
													children: "No orders yet"
												}) : recentOrders.map((o) => {
													const s = statusIcon[o.status] ?? {
														icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdReceipt, {}),
														cls: "text-slate-500 bg-slate-100"
													};
													const isActionable = o.status === "PENDING" || o.status === "PROCESSING" || o.status === "PAID";
													const isUnread = !seenIds.has(o.id);
													const displayTotal = o.total >= 100 ? (o.total / 100).toFixed(2) : o.total.toFixed(2);
													return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														href: "/orders",
														onClick: () => {
															markSingleOrderAsRead(o.id);
															setShowNotif(false);
														},
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: `flex items-start gap-3 px-5 py-3.5 hover:bg-slate-50 cursor-pointer transition-colors ${isUnread ? "bg-amber-50/50" : isActionable ? "bg-slate-50/50" : ""}`,
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: `w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${s.cls}`,
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																		className: "text-sm",
																		children: s.icon
																	})
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex-1 min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "flex items-center justify-between gap-2",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																			className: "flex items-center gap-1.5",
																			children: [isUnread && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-amber-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																				className: `font-[Manrope] text-xs text-[#0b1c30] truncate ${isUnread ? "font-extrabold" : "font-semibold"}`,
																				children: ["Order #", o.id.slice(0, 8).toUpperCase()]
																			})]
																		}), isActionable && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "text-[9px] font-bold uppercase tracking-widest text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded-full shrink-0",
																			children: "Action needed"
																		})]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																		className: "text-[11px] text-[#7c839b] font-[Manrope] mt-0.5",
																		children: [
																			o.status.charAt(0) + o.status.slice(1).toLowerCase(),
																			" · $",
																			displayTotal
																		]
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[10px] text-[#7c839b] font-[Manrope] shrink-0 mt-0.5",
																	children: timeAgo(o.createdAt)
																})
															]
														})
													}, o.id);
												})
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "px-5 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											href: "/notifications",
											onClick: () => setShowNotif(false),
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												className: "py-1 text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#006c49] hover:text-black transition-colors",
												children: "View All Notifications →"
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											href: "/orders",
											onClick: () => setShowNotif(false),
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												className: "py-1 text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-slate-500 hover:text-slate-900 transition-colors",
												children: "Orders →"
											})
										})]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: loomaHomeUrl || "https://looma.prigidcollection.workers.dev/",
							className: "hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-xs font-[Manrope] font-bold text-slate-800 hover:text-black bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-all shadow-xs shrink-0",
							title: "Return to Looma Social App",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowBack, { className: "text-sm shrink-0 text-slate-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold",
								children: "Back to Looma"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							ref: userRef,
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: openUser,
								className: "flex items-center gap-3 pl-1.5 pr-4 py-1.5 rounded-full hover:bg-slate-100 transition-colors",
								title: user?.name ?? user?.email ?? "Account",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-10 h-10 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm shrink-0 select-none shadow-sm",
										children: user ? getInitials(user.name, user.email) : "?"
									}),
									!collapsed && user && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-[Manrope] font-bold text-[13px] text-[#0b1c30] hidden lg:block max-w-[120px] truncate",
										children: user.name ?? user.email
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdExpandMore, { className: "text-slate-400 text-lg hidden lg:inline" })
								]
							}), showUser && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "absolute right-0 top-12 w-[calc(100vw-2rem)] sm:w-72 bg-white rounded-xl shadow-[0_8px_40px_rgba(15,23,42,0.15)] border border-slate-100 z-50 overflow-hidden",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "px-5 py-5 flex items-center gap-4 border-b border-slate-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-12 h-12 rounded-full bg-black text-white flex items-center justify-center font-bold text-base shrink-0 select-none",
											children: user ? getInitials(user.name, user.email) : "?"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex-1 min-w-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-serif font-semibold text-[15px] text-[#0b1c30] truncate",
													children: user?.name ?? "Business"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-[Manrope] text-[11px] text-[#7c839b] truncate mt-0.5",
													children: user?.email
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 bg-[#eff4ff] text-[#006c49] text-[9px] font-[Manrope] font-bold uppercase tracking-widest rounded-full",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVerified, { className: "text-[10px]" }), user?.role === "PLATFORM_ADMIN" ? "Platform Admin" : user?.teamRole === "Admin" || user?.teamRole === "Business" ? "Business" : user?.teamRole || (user?.role === "BUSINESS_OWNER" ? "Owner" : "Business")]
												})
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-2 border-b border-slate-100 bg-slate-50/50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: loomaHomeUrl || "https://looma.prigidcollection.workers.dev/",
											onClick: () => setShowUser(false),
											className: "flex items-center gap-3 px-5 py-2.5 hover:bg-blue-50 text-blue-700 cursor-pointer transition-colors",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowBack, { className: "text-blue-500 text-base shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-[Manrope] text-xs font-bold",
												children: "Return to Looma Social"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: loomaProfileUrl || "https://looma.prigidcollection.workers.dev/profile",
											onClick: () => setShowUser(false),
											className: "flex items-center gap-3 px-5 py-2 hover:bg-slate-100 text-slate-700 cursor-pointer transition-colors",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStorefront, { className: "text-slate-400 text-base shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-[Manrope] text-xs font-semibold",
												children: "Business Profile"
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											href: "/dashboard",
											onClick: () => setShowUser(false),
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3 px-5 py-2.5 hover:bg-slate-50 cursor-pointer transition-colors",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDashboard, { className: "text-slate-400 text-base" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-[Manrope] text-sm text-[#0b1c30]",
													children: "Dashboard"
												})]
											})
										}), isOwnerRole && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											href: "/settings",
											onClick: () => setShowUser(false),
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3 px-5 py-2.5 hover:bg-slate-50 cursor-pointer transition-colors",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSettings, { className: "text-slate-400 text-base" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-[Manrope] text-sm text-[#0b1c30]",
													children: "Settings"
												})]
											})
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "border-t border-slate-100 py-2",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: handleLogout,
											className: "w-full flex items-center gap-3 px-5 py-2.5 hover:bg-red-50 cursor-pointer transition-colors group",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLogout, { className: "text-slate-400 text-lg group-hover:text-red-500 transition-colors" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-[Manrope] text-sm text-[#0b1c30] group-hover:text-red-500 transition-colors",
												children: "Sign Out"
											})]
										})
									})
								]
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: `admin-main ${contentL} pt-24 min-h-screen`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "max-w-[1600px] mx-auto",
					children
				})
			})
		]
	});
}
export { AdminLayout as t };

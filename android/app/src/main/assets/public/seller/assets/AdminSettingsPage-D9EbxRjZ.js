import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { $ as MdDeleteForever, $t as MdMail, A as MdBlock, D as MdAutorenew, Fn as MdRadioButtonUnchecked, Ir as require_react, Jn as MdSend, K as MdCloudUpload, L as MdChatBubble, N as MdCampaign, Nn as MdPublic, Pt as MdInfo, Q as MdDelete, R as MdCheck, Rt as MdKey, S as MdArrowForward, Tr as MdWifiTethering, U as MdClose, V as MdCheckCircle, X as MdCreditCard, Y as MdContentCopy, Zn as MdShield, ar as MdStorefront, br as MdVisibility, ct as MdError, en as MdMarkEmailRead, hn as MdPalette, i as SiGoogleanalytics, ln as MdOpenInNew, rr as MdStorage, t as SiDhl, wr as MdWarning, xr as MdVisibilityOff, y as MdAlternateEmail, zt as MdKeyOff } from "./vendor-icons-Ysi-2o-0.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { t as PaymentSettingsManager } from "./PaymentSettingsManager-CUwkCw7Y.js";
// commerce/lib/tenant-routing/src/index.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var RESERVED_SUBDOMAINS = /* @__PURE__ */ new Set([
	"www",
	"platform",
	"app",
	"admin",
	"seller",
	"api",
	"mail",
	"email",
	"cdn",
	"assets",
	"static",
	"status",
	"auth",
	"login",
	"billing",
	"staging",
	"dev",
	"test",
	"demo"
]);
/**
* Validates whether a given string is a secure and valid DNS subdomain label / tenant slug.
*/
function validateTenantSlug(slug) {
	if (!slug || typeof slug !== "string") return false;
	const trimmed = slug.trim().toLowerCase();
	if (trimmed.length < 1 || trimmed.length > 63) return false;
	if (RESERVED_SUBDOMAINS.has(trimmed)) return false;
	return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(trimmed);
}
/**
* Normalizes host strings by stripping protocol and port.
*/
function normalizeHostname(host) {
	if (!host) return "";
	let clean = host.trim().toLowerCase();
	clean = clean.replace(/^https?:\/\//, "");
	clean = clean.split("/")[0];
	clean = clean.split(":")[0];
	return clean;
}
/**
* Extracts port from host string if present.
*/
function extractPort(host) {
	if (!host) return null;
	const parts = host.trim().replace(/^https?:\/\//, "").split("/")[0].split(":");
	return parts.length > 1 ? parts[1] : null;
}
/**
* Detects the master base domain for a given host or environment.
*/
function detectMasterDomain(currentHost) {
	if (currentHost) {
		const clean = normalizeHostname(currentHost);
		if (clean.endsWith(".run.app")) {
			const match = clean.match(/(?:^|\.)([a-z0-9-]+(?:\.[a-z0-9-]+)?\.run\.app)$/);
			if (match && match[1]) {
				const parts = clean.split(".");
				if (parts.length >= 4 && parts[parts.length - 2] === "europe-west3") return parts.slice(-4).join(".");
				if (parts.length >= 3) return parts.slice(-3).join(".");
			}
		}
		if (clean.endsWith(".aistudio.app")) return clean.split(".").slice(-3).join(".");
		if (clean.endsWith(".workers.dev")) {
			const parts = clean.split(".");
			if (parts.length >= 4) return parts.slice(-4).join(".");
			return clean;
		}
		if (clean.endsWith(".localhost") || clean === "localhost" || clean.startsWith("127.0.0.1")) return "localhost";
		if (clean.endsWith("prigidcommerce.com")) return "prigidcommerce.com";
	}
	if (typeof process !== "undefined" && {}) {
		if ({}.MASTER_DOMAIN) return {}.MASTER_DOMAIN.trim().toLowerCase();
		const appUrl = {}.PUBLIC_APP_URL || {}.APP_URL;
		if (appUrl) try {
			return detectMasterDomain(new URL(appUrl.startsWith("http") ? appUrl : `https://${appUrl}`).hostname);
		} catch {}
	}
	return "prigidcommerce.com";
}
/**
* Builds the canonical public URL for a tenant storefront.
*/
function buildTenantUrl(options, currentHostContext) {
	const { slug, customDomain, path = "/" } = options;
	const cleanPath = path.startsWith("/") ? path : `/${path}`;
	if (customDomain && customDomain.trim()) {
		const rawDomain = customDomain.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
		return `${options.protocol || "https"}://${rawDomain}${cleanPath === "/" ? "" : cleanPath}`;
	}
	if (!slug || !validateTenantSlug(slug)) return cleanPath;
	const cleanSlug = slug.trim().toLowerCase();
	let contextHost = currentHostContext;
	if (!contextHost && typeof window !== "undefined" && window.location) contextHost = window.location.host;
	const masterDomain = detectMasterDomain(contextHost);
	const port = contextHost ? extractPort(contextHost) : null;
	const portSuffix = port && (masterDomain === "localhost" || contextHost?.includes("localhost")) ? `:${port}` : "";
	let protocol = options.protocol;
	if (!protocol) {
		if (typeof window !== "undefined" && window.location && window.location.protocol) protocol = window.location.protocol.replace(":", "");
		else if (masterDomain === "localhost") protocol = "http";
		else protocol = "https";
	}
	return `${protocol}://${cleanSlug}.${masterDomain}${portSuffix}${cleanPath === "/" ? "" : cleanPath}`;
}
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminSettingsPage.tsx
var import_jsx_runtime = require_jsx_runtime();
var MASK = "●●●●●●●●●●●●";
var COUNTRY_OPTIONS = [
	{
		code: "GH",
		name: "Ghana"
	},
	{
		code: "NG",
		name: "Nigeria"
	},
	{
		code: "US",
		name: "United States"
	},
	{
		code: "GB",
		name: "United Kingdom"
	},
	{
		code: "CA",
		name: "Canada"
	},
	{
		code: "KE",
		name: "Kenya"
	},
	{
		code: "ZA",
		name: "South Africa"
	},
	{
		code: "FR",
		name: "France"
	},
	{
		code: "DE",
		name: "Germany"
	},
	{
		code: "IT",
		name: "Italy"
	},
	{
		code: "ES",
		name: "Spain"
	},
	{
		code: "NL",
		name: "Netherlands"
	},
	{
		code: "CH",
		name: "Switzerland"
	},
	{
		code: "SE",
		name: "Sweden"
	},
	{
		code: "AE",
		name: "United Arab Emirates"
	},
	{
		code: "SA",
		name: "Saudi Arabia"
	},
	{
		code: "EG",
		name: "Egypt"
	},
	{
		code: "MA",
		name: "Morocco"
	},
	{
		code: "CI",
		name: "Côte d'Ivoire"
	},
	{
		code: "SN",
		name: "Senegal"
	},
	{
		code: "RW",
		name: "Rwanda"
	},
	{
		code: "AU",
		name: "Australia"
	},
	{
		code: "NZ",
		name: "New Zealand"
	},
	{
		code: "JP",
		name: "Japan"
	},
	{
		code: "KR",
		name: "South Korea"
	},
	{
		code: "SG",
		name: "Singapore"
	},
	{
		code: "IN",
		name: "India"
	},
	{
		code: "BR",
		name: "Brazil"
	},
	{
		code: "MX",
		name: "Mexico"
	},
	{
		code: "JM",
		name: "Jamaica"
	}
];
function ChannelCredsPanel({ channel, fields, icon, title, description }) {
	const [saved, setSaved] = (0, import_react.useState)({});
	const [testing, setTesting] = (0, import_react.useState)(false);
	const [testResult, setTestResult] = (0, import_react.useState)(null);
	const load = (0, import_react.useCallback)(async () => {
		const res = await fetch(`/api/channels/credentials/${channel}`);
		if (res.ok) {
			const d = await res.json();
			setSaved(d);
		}
	}, [channel]);
	(0, import_react.useEffect)(() => {
		load();
	}, [load]);
	const test = async () => {
		setTesting(true);
		setTestResult(null);
		try {
			const start = Date.now();
			const res = await fetch(`/api/channels/test/${channel}`, { method: "POST" });
			const latency = Date.now() - start;
			setTestResult({
				pass: res.ok,
				latency
			});
		} catch {
			setTestResult({
				pass: false,
				latency: 0
			});
		} finally {
			setTesting(false);
		}
	};
	const allConfigured = fields.filter((f) => !!saved[f.key]).length === fields.length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-8 py-6 border-b border-[#e5eeff] flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-10 h-10 rounded-xl bg-[#f0f2ff] flex items-center justify-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[#006c49] text-xl",
							children: icon
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-[24px] font-serif font-semibold text-black",
						children: title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
						children: description
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusBadge, {
					ok: allConfigured,
					label: allConfigured ? "Platform Configured" : "Not Set"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-8",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-5 bg-[#f8f9ff] border border-[#e5eeff] rounded-xl flex items-start gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShield, { className: "text-[#006c49] text-2xl mt-0.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-[Manrope] font-bold text-black",
							children: "Managed via Platform Environment Variables"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs font-[Manrope] text-[#7c839b] leading-relaxed",
							children: [
								"Sensitive credentials for ",
								title,
								" are now managed exclusively via server-side environment variables in this CaaS environment. Direct editing in the seller panel has been disabled to enhance security and prevent accidental exposure."
							]
						})]
					})]
				}), testResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `mt-4 p-3 rounded-lg flex items-center gap-2 text-sm font-[Manrope] font-bold ${testResult.pass ? "bg-[#e6f7f1] text-[#006c49]" : "bg-[#ffdad6] text-[#ba1a1a]"}`,
					children: [testResult.pass ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-base" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-base" }), testResult.pass ? `Connection successful — ${testResult.latency}ms` : "Connection failed — please verify environment variables."]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-8 py-5 border-t border-[#e5eeff] bg-[#f8f9ff] flex items-center justify-end gap-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: test,
					disabled: testing,
					className: "px-5 py-2 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-white transition-all rounded-lg flex items-center gap-2 disabled:opacity-60",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `text-sm ${testing ? "animate-spin" : ""}`,
						children: testing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWifiTethering, {})
					}), testing ? "Testing…" : "Test Connection"]
				})
			})
		]
	});
}
function StatusBadge({ ok, label }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-[Manrope] font-bold uppercase tracking-widest ${ok ? "text-[#006c49] bg-[#e6f7f1]" : "text-[#7c839b] bg-[#f0f2ff]"}`,
		children: [ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-[12px]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRadioButtonUnchecked, { className: "text-[12px]" }), ok ? "Configured" : "Not set"]
	});
}
function Field({ label, value, onChange, type = "text", placeholder, hint, masked, onReveal }) {
	const [show, setShow] = (0, import_react.useState)(false);
	const isSecret = masked && value === MASK;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
			children: label
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				type: masked && !show ? "password" : type,
				value,
				onChange: (e) => onChange(e.target.value),
				placeholder,
				className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-3 font-[Manrope] text-sm outline-none focus:border-black transition-colors pr-10"
			}), masked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => {
					if (isSecret && onReveal) onReveal();
					setShow((s) => !s);
				},
				className: "absolute right-3 top-1/2 -translate-y-1/2 text-[#7c839b] hover:text-black transition-colors",
				children: show ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVisibilityOff, { className: "text-lg" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVisibility, { className: "text-lg" })
			})]
		}),
		hint && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1.5 text-[11px] font-[Manrope] text-[#7c839b]",
			children: hint
		})
	] });
}
function timeAgo(iso) {
	const diff = Date.now() - new Date(iso).getTime();
	const mins = Math.floor(diff / 6e4);
	if (mins < 1) return "just now";
	if (mins < 60) return `${mins}m ago`;
	const hrs = Math.floor(mins / 60);
	if (hrs < 24) return `${hrs}h ago`;
	const days = Math.floor(hrs / 24);
	if (days < 30) return `${days}d ago`;
	return new Date(iso).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric"
	});
}
function ApiKeysPanel() {
	const qc = useQueryClient();
	const [showCreate, setShowCreate] = (0, import_react.useState)(false);
	const [newName, setNewName] = (0, import_react.useState)("");
	const [newKey, setNewKey] = (0, import_react.useState)(null);
	const [newId, setNewId] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [revokeId, setRevokeId] = (0, import_react.useState)(null);
	const [deleteId, setDeleteId] = (0, import_react.useState)(null);
	const [createErr, setCreateErr] = (0, import_react.useState)(null);
	const [toast, setToast] = (0, import_react.useState)(null);
	const showToast = (msg) => {
		setToast(msg);
		setTimeout(() => setToast(null), 3200);
	};
	const { data: keys = [], isLoading } = useQuery({
		queryKey: ["api-keys"],
		queryFn: async () => {
			const r = await fetch("/api/apikeys");
			if (!r.ok) throw new Error("Failed");
			return r.json();
		}
	});
	const createMut = useMutation({
		mutationFn: async () => {
			const r = await fetch("/api/apikeys", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ name: newName })
			});
			if (!r.ok) {
				const d = await r.json();
				throw new Error(d.error ?? "Failed");
			}
			return r.json();
		},
		onSuccess: (data) => {
			qc.invalidateQueries({ queryKey: ["api-keys"] });
			setNewKey(data.rawKey);
			setNewId(data.id);
			setNewName("");
			setCreateErr(null);
		},
		onError: (e) => setCreateErr(e.message)
	});
	const revokeMut = useMutation({
		mutationFn: async (id) => {
			if (!(await fetch(`/api/apikeys/${id}`, { method: "DELETE" })).ok) throw new Error("Failed");
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ["api-keys"] });
			setRevokeId(null);
			showToast("API key revoked.");
		}
	});
	const deleteMut = useMutation({
		mutationFn: async (id) => {
			if (!(await fetch(`/api/apikeys/${id}/permanent`, { method: "DELETE" })).ok) throw new Error("Failed");
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ["api-keys"] });
			setDeleteId(null);
			showToast("API key permanently deleted.");
		}
	});
	const copyKey = async () => {
		if (!newKey) return;
		await navigator.clipboard.writeText(newKey);
		setCopied(true);
		setTimeout(() => setCopied(false), 2e3);
	};
	const active = keys.filter((k) => !k.revokedAt).length;
	const revoked = keys.filter((k) => !!k.revokedAt).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			toast && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed bottom-6 right-6 z-[100] bg-black text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 font-[Manrope] text-sm font-bold animate-in slide-in-from-bottom-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-[#6cf8bb] text-base" }), toast]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-8 py-6 border-b border-[#e5eeff] flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-[24px] font-serif font-semibold text-black",
							children: "API Keys"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
							children: "Issue keys for programmatic access to your store API. Revoke any key instantly."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#e6f7f1] border border-[#a2e8ce] text-[#006c49] text-xs font-[Manrope] font-bold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShield, { className: "text-base" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Looma Auth Managed" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-3 divide-x divide-[#f0f2ff] border-b border-[#e5eeff]",
						children: [
							{
								label: "Total",
								value: keys.length,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, {}),
								color: "text-black"
							},
							{
								label: "Active",
								value: active,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, {}),
								color: "text-[#006c49]"
							},
							{
								label: "Revoked",
								value: revoked,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdBlock, {}),
								color: "text-red-500"
							}
						].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 px-8 py-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `text-xl ${s.color}`,
								children: s.icon
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[22px] font-serif font-bold text-black leading-none",
								children: s.value
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
								children: s.label
							})] })]
						}, s.label))
					}),
					isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-16 flex items-center justify-center gap-3 text-[#7c839b] font-[Manrope]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "animate-spin text-xl" }), " Loading…"]
					}) : keys.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-20 flex flex-col items-center justify-center gap-4 text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-14 h-14 bg-[#f0f2ff] rounded-2xl flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKeyOff, { className: "text-2xl text-[#7c839b]" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-serif text-[18px] font-semibold mb-1",
							children: "Looma Unified Authentication"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-[Manrope] text-[#7c839b] max-w-md mx-auto leading-relaxed",
							children: "Programmatic and client API requests are secured seamlessly via your verified Looma Business Profile tokens and edge proxy. Standalone API key minting has been retired for unified security."
						})] })]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-12 gap-4 px-8 py-3 bg-[#f8f9ff] border-b border-[#f0f2ff]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "col-span-3  text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
								children: "Name"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "col-span-3  text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
								children: "Key Prefix"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "col-span-2  text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
								children: "Status"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "col-span-2  text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
								children: "Created"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "col-span-2  text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
								children: "Actions"
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-[#f0f2ff]",
						children: keys.map((k) => {
							const isRevoked = !!k.revokedAt;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `grid grid-cols-12 gap-4 px-8 py-4 items-center hover:bg-[#fafbff] transition-colors ${isRevoked ? "opacity-55" : ""}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "col-span-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-[Manrope] font-bold text-sm text-black truncate",
											children: k.name
										}), k.createdBy && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[10px] font-[Manrope] text-[#c6c6cd] mt-0.5",
											children: ["by ", k.createdBy]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "col-span-3",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("code", {
											className: "text-xs font-mono bg-[#f0f2ff] px-2 py-1 rounded-md text-[#45464d]",
											children: [k.keyPrefix, "••••••••••••••••••••••••••••••••••••••••"]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "col-span-2",
										children: isRevoked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-[Manrope] font-bold bg-[#ffdad6] text-red-700",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdBlock, { className: "text-[11px]" }), "Revoked"]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-[Manrope] font-bold bg-[#e6f7f1] text-[#006c49]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-[11px]" }), "Active"]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "col-span-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-[Manrope] text-[#7c839b]",
											children: timeAgo(k.createdAt)
										}), k.lastUsedAt ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[10px] font-[Manrope] text-[#c6c6cd] mt-0.5",
											children: ["Used ", timeAgo(k.lastUsedAt)]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] font-[Manrope] text-[#c6c6cd] mt-0.5",
											children: "Never used"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "col-span-2 flex items-center gap-1",
										children: !isRevoked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => setRevokeId(k.id),
											title: "Revoke key",
											className: "flex items-center gap-1.5 px-3 py-1.5 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 font-[Manrope] font-bold text-[10px] uppercase tracking-widest rounded-lg transition-all",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdBlock, { className: "text-[12px]" }), "Revoke"]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => setDeleteId(k.id),
											title: "Delete permanently",
											className: "flex items-center gap-1.5 px-3 py-1.5 border border-[#c6c6cd] text-[#7c839b] hover:bg-[#f0f2ff] font-[Manrope] font-bold text-[10px] uppercase tracking-widest rounded-lg transition-all",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, { className: "text-[12px]" }), "Delete"]
										})
									})
								]
							}, k.id);
						})
					})] })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShield, { className: "text-amber-600 text-xl mt-0.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-[Manrope] font-bold text-amber-800 mb-1",
					children: "Security notice"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] font-[Manrope] text-amber-700 leading-relaxed",
					children: "API keys grant full read/write access to your store API. Never commit keys to source code or share them publicly. Revoke immediately if a key is suspected to be compromised — revocation takes effect instantly."
				})] })]
			}),
			showCreate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl shadow-[0_24px_80px_rgba(15,23,42,0.2)] w-full max-w-md overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-7 py-5 border-b border-[#e5eeff] flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-serif text-[20px] font-semibold",
							children: newKey ? "Key Created" : "New API Key"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => {
								setShowCreate(false);
								setNewKey(null);
								setCreateErr(null);
								qc.invalidateQueries({ queryKey: ["api-keys"] });
							},
							className: "w-8 h-8 rounded-full hover:bg-[#f0f2ff] flex items-center justify-center text-[#7c839b] hover:text-black transition-colors",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-lg" })
						})]
					}), newKey ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-7 space-y-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWarning, { className: "text-amber-600 text-base mt-0.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] font-[Manrope] text-amber-800 leading-relaxed",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Copy this key now." }), " It will never be shown again after you close this dialog."]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-[#f8f9ff] border border-[#e5eeff] rounded-xl p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-2",
									children: "Your API Key"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
										className: "flex-1 text-xs font-mono text-[#006c49] break-all leading-relaxed",
										children: newKey
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: copyKey,
										className: `shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-[Manrope] font-bold uppercase tracking-widest transition-all flex items-center gap-1 ${copied ? "bg-[#006c49] text-white" : "border border-[#c6c6cd] hover:bg-[#f0f2ff]"}`,
										children: [copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-sm" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-sm" }), copied ? "Copied!" : "Copy"]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => {
									setShowCreate(false);
									setNewKey(null);
									qc.invalidateQueries({ queryKey: ["api-keys"] });
								},
								className: "w-full py-2.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-[#006c49] transition-all",
								children: "Done — I've saved my key"
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-7 space-y-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
									children: ["Key Name ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-red-500",
										children: "*"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: newName,
									onChange: (e) => setNewName(e.target.value),
									placeholder: "e.g. Webhook Integration, Mobile App…",
									className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-3 font-[Manrope] text-sm outline-none focus:border-black transition-colors",
									onKeyDown: (e) => e.key === "Enter" && newName.trim() && createMut.mutate()
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1.5 text-[11px] font-[Manrope] text-[#7c839b]",
									children: "Give it a name that describes where it will be used."
								})
							] }),
							createErr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 bg-[#ffdad6] rounded-lg flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-red-600 text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-[Manrope] text-red-700 font-bold",
									children: createErr
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => {
										setShowCreate(false);
										setCreateErr(null);
									},
									className: "flex-1 py-2.5 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-[#f0f2ff] transition-all",
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => createMut.mutate(),
									disabled: !newName.trim() || createMut.isPending,
									className: "flex-1 py-2.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-[#006c49] transition-all disabled:opacity-50 flex items-center justify-center gap-2",
									children: createMut.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-sm animate-spin" }), " Generating…"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, { className: "text-sm" }), " Generate Key"] })
								})]
							})
						]
					})]
				})
			}),
			revokeId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl shadow-[0_24px_80px_rgba(15,23,42,0.2)] w-full max-w-sm p-7 space-y-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-center text-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdBlock, { className: "text-2xl text-red-500" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-serif text-[18px] font-semibold mb-1",
							children: "Revoke this key?"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-[Manrope] text-[#7c839b] leading-relaxed",
							children: "Any system using this key will immediately lose access. This cannot be undone — you would need to create a new key."
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setRevokeId(null),
							className: "flex-1 py-2.5 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-[#f0f2ff] transition-all",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => revokeMut.mutate(revokeId),
							disabled: revokeMut.isPending,
							className: "flex-1 py-2.5 bg-red-600 text-white font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-red-700 transition-all disabled:opacity-60 flex items-center justify-center gap-2",
							children: revokeMut.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-sm animate-spin" }), " Revoking…"] }) : "Revoke Key"
						})]
					})]
				})
			}),
			deleteId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl shadow-[0_24px_80px_rgba(15,23,42,0.2)] w-full max-w-sm p-7 space-y-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-center text-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDeleteForever, { className: "text-2xl text-red-500" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-serif text-[18px] font-semibold mb-1",
							children: "Delete permanently?"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-[Manrope] text-[#7c839b] leading-relaxed",
							children: "This revoked key and all its records will be permanently removed from the database."
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setDeleteId(null),
							className: "flex-1 py-2.5 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-[#f0f2ff] transition-all",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => deleteMut.mutate(deleteId),
							disabled: deleteMut.isPending,
							className: "flex-1 py-2.5 bg-red-600 text-white font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-red-700 transition-all disabled:opacity-60 flex items-center justify-center gap-2",
							children: deleteMut.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-sm animate-spin" }), " Deleting…"] }) : "Delete Forever"
						})]
					})]
				})
			})
		]
	});
}
function AdminSettingsPage() {
	const [activeSection, setActiveSection] = (0, import_react.useState)("email");
	const [senderName, setSenderName] = (0, import_react.useState)("Store Concierge");
	const [senderEmail, setSenderEmail] = (0, import_react.useState)("");
	const [storeWhatsappPhone, setStoreWhatsappPhone] = (0, import_react.useState)("");
	const [lowStockAlertEmail, setLowStockAlertEmail] = (0, import_react.useState)("");
	const [lowStockAlertPhone, setLowStockAlertPhone] = (0, import_react.useState)("");
	const [cloudName, setCloudName] = (0, import_react.useState)("");
	const [cloudApiKey, setCloudApiKey] = (0, import_react.useState)("");
	const [cloudSecret, setCloudSecret] = (0, import_react.useState)("");
	const [cloudPreset, setCloudPreset] = (0, import_react.useState)("");
	const [storeName, setStoreName] = (0, import_react.useState)("");
	const [storeEmail, setStoreEmail] = (0, import_react.useState)("");
	const [storeCurrency, setStoreCurrency] = (0, import_react.useState)("USD");
	const [storeTimezone, setStoreTimezone] = (0, import_react.useState)("UTC");
	const [storeCountry, setStoreCountry] = (0, import_react.useState)("");
	const [storeCountryCode, setStoreCountryCode] = (0, import_react.useState)("");
	const [storeLocation, setStoreLocation] = (0, import_react.useState)("");
	const [storeSubdomain, setStoreSubdomain] = (0, import_react.useState)("");
	const [storeCustomDomain, setStoreCustomDomain] = (0, import_react.useState)("");
	const [storeIsPublished, setStoreIsPublished] = (0, import_react.useState)(false);
	const [domainError, setDomainError] = (0, import_react.useState)(null);
	const [savingDomain, setSavingDomain] = (0, import_react.useState)(false);
	const [brandPrimaryColor, setBrandPrimaryColor] = (0, import_react.useState)("#006c49");
	const [brandBgColor, setBrandBgColor] = (0, import_react.useState)("#0f172a");
	const [brandLogoUrl, setBrandLogoUrl] = (0, import_react.useState)("");
	const [brandTypography, setBrandTypography] = (0, import_react.useState)("Georgia, serif");
	const [brandValetInstructions, setBrandValetInstructions] = (0, import_react.useState)("Complimentary valet parking is available at the main entrance.");
	const [brandHospitalityNotes, setBrandHospitalityNotes] = (0, import_react.useState)("Enjoy our signature champagne service upon your arrival.");
	const [paystackPublicKey, setPaystackPublicKey] = (0, import_react.useState)("");
	const [paystackSecretKey, setPaystackSecretKey] = (0, import_react.useState)("");
	const [flutterwavePublicKey, setFlutterwavePublicKey] = (0, import_react.useState)("");
	const [flutterwaveSecretKey, setFlutterwaveSecretKey] = (0, import_react.useState)("");
	const [paypalClientId, setPaypalClientId] = (0, import_react.useState)("");
	const [paypalSecret, setPaypalSecret] = (0, import_react.useState)("");
	const [paypalMode, setPaypalMode] = (0, import_react.useState)("sandbox");
	const [paypalPayIn4, setPaypalPayIn4] = (0, import_react.useState)(true);
	const [klaviyoApiKey, setKlaviyoApiKey] = (0, import_react.useState)("");
	const [klaviyoPublicListId, setKlaviyoPublicListId] = (0, import_react.useState)("");
	const [klaviyoSmsSender, setKlaviyoSmsSender] = (0, import_react.useState)("LUXE");
	const [ga4MeasurementId, setGa4MeasurementId] = (0, import_react.useState)("");
	const [ga4ApiSecret, setGa4ApiSecret] = (0, import_react.useState)("");
	const [dhlSiteId, setDhlSiteId] = (0, import_react.useState)("");
	const [dhlPassword, setDhlPassword] = (0, import_react.useState)("");
	const [dhlAccountNumber, setDhlAccountNumber] = (0, import_react.useState)("");
	const [dhlTestMode, setDhlTestMode] = (0, import_react.useState)(true);
	const [uploadingLogo, setUploadingLogo] = (0, import_react.useState)(false);
	const [logoUploadError, setLogoUploadError] = (0, import_react.useState)(null);
	const [isDraggingLogo, setIsDraggingLogo] = (0, import_react.useState)(false);
	const logoInputRef = (0, import_react.useRef)(null);
	const handleLogoUpload = async (file) => {
		if (!file) return;
		setUploadingLogo(true);
		setLogoUploadError(null);
		const formData = new FormData();
		formData.append("file", file);
		try {
			const res = await fetch("/api/upload", {
				method: "POST",
				body: formData
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || "Failed to upload brand logo.");
			const uploadedUrl = data.url || data.urls && data.urls[0];
			if (uploadedUrl) setBrandLogoUrl(uploadedUrl);
			else throw new Error("No URL returned from server.");
		} catch (err) {
			setLogoUploadError(err.message || "Failed to upload brand logo.");
		} finally {
			setUploadingLogo(false);
		}
	};
	const handleLogoDrop = (e) => {
		e.preventDefault();
		setIsDraggingLogo(false);
		if (e.dataTransfer.files && e.dataTransfer.files[0]) handleLogoUpload(e.dataTransfer.files[0]);
	};
	const [testEmailResult, setTestEmailResult] = (0, import_react.useState)(null);
	const [testWhatsappResult, setTestWhatsappResult] = (0, import_react.useState)(null);
	const [testCloudResult, setTestCloudResult] = (0, import_react.useState)(null);
	const [testKlaviyoResult, setTestKlaviyoResult] = (0, import_react.useState)(null);
	const [savedSection, setSavedSection] = (0, import_react.useState)(null);
	const pendingSectionRef = (0, import_react.useRef)(null);
	const { data, isLoading, refetch } = useQuery({
		queryKey: ["admin-settings"],
		queryFn: async () => {
			const res = await fetch("/api/settings");
			if (!res.ok) throw new Error("Failed");
			return res.json();
		}
	});
	const { data: domainData, refetch: refetchDomain } = useQuery({
		queryKey: ["tenant-domain"],
		queryFn: async () => {
			const res = await fetch("/api/settings/tenant-domain");
			if (!res.ok) throw new Error("Failed to load domain settings");
			return res.json();
		}
	});
	(0, import_react.useEffect)(() => {
		if (domainData) {
			setStoreSubdomain(domainData.slug || "");
			setStoreCustomDomain(domainData.customDomain || "");
			setStoreIsPublished(domainData.isPublished || false);
		}
	}, [domainData]);
	(0, import_react.useEffect)(() => {
		if (!data) return;
		const s = data.settings;
		setSenderName(s.sender_name ?? "Store Concierge");
		setSenderEmail(s.store_email ?? s.sender_email ?? "");
		setStoreWhatsappPhone(s.store_whatsapp_phone ?? s.notification_phone ?? s.store_phone ?? "");
		setLowStockAlertEmail(s.low_stock_alert_email ?? "");
		setLowStockAlertPhone(s.low_stock_alert_phone ?? "");
		setCloudName(s.cloudinary_cloud_name ?? "");
		setCloudApiKey(s.cloudinary_api_key ?? "");
		setCloudSecret(s.cloudinary_api_secret ? MASK : "");
		setCloudPreset(s.cloudinary_upload_preset ?? "");
		setStoreName(s.store_name ?? "");
		setStoreEmail(s.store_email ?? "");
		setStoreCurrency(s.store_currency ?? "USD");
		setStoreTimezone(s.store_timezone ?? "UTC");
		setStoreCountry(s.store_country ?? s.country ?? "");
		setStoreCountryCode((s.store_country_code ?? s.country_code ?? "").toUpperCase());
		setStoreLocation(s.store_location ?? s.store_city ?? s.brand_location ?? "");
		setBrandPrimaryColor(s.brand_primary_color ?? "#006c49");
		setBrandBgColor(s.brand_bg_color ?? "#0f172a");
		setBrandLogoUrl(s.brand_logo_url ?? "");
		setBrandTypography(s.brand_typography ?? "Georgia, serif");
		setBrandValetInstructions(s.brand_valet_instructions ?? "Complimentary valet parking is available at the main entrance.");
		setBrandHospitalityNotes(s.brand_hospitality_notes ?? "Enjoy our signature champagne service upon your arrival.");
		setPaystackPublicKey(s.paystack_public_key ?? "");
		setPaystackSecretKey(s.paystack_secret_key ? MASK : "");
		setFlutterwavePublicKey(s.flutterwave_public_key ?? "");
		setFlutterwaveSecretKey(s.flutterwave_secret_key ? MASK : "");
		setPaypalClientId(s.paypal_client_id ?? "");
		setPaypalSecret(s.paypal_secret ? MASK : "");
		setPaypalMode(s.paypal_mode ?? "sandbox");
		setPaypalPayIn4(s.paypal_pay_in_4 !== "false");
		setKlaviyoApiKey(s.klaviyo_api_key ? MASK : "");
		setKlaviyoPublicListId(s.klaviyo_public_list_id ?? "");
		setKlaviyoSmsSender(s.klaviyo_sms_sender_number ?? "LUXE");
		setGa4MeasurementId(s.ga4_measurement_id ?? "");
		setGa4ApiSecret(s.ga4_api_secret ? MASK : "");
		setDhlSiteId(s.dhl_site_id ?? "");
		setDhlPassword(s.dhl_password ? MASK : "");
		setDhlAccountNumber(s.dhl_account_number ?? "");
		setDhlTestMode(s.dhl_test_mode !== "false");
	}, [data]);
	const saveMutation = useMutation({
		mutationFn: async (values) => {
			if (!(await fetch("/api/settings", {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(values)
			})).ok) throw new Error("Save failed");
		},
		onSuccess: () => {
			setSavedSection(pendingSectionRef.current);
			setTimeout(() => setSavedSection(null), 3e3);
			refetch();
		}
	});
	const saveEmail = () => {
		pendingSectionRef.current = "email";
		saveMutation.mutate({
			sender_name: senderName,
			store_email: senderEmail,
			sender_email: senderEmail,
			store_whatsapp_phone: storeWhatsappPhone.trim(),
			low_stock_alert_email: lowStockAlertEmail.trim(),
			low_stock_alert_phone: lowStockAlertPhone.trim()
		});
		setTestEmailResult(null);
		setTestWhatsappResult(null);
	};
	const saveStore = async () => {
		pendingSectionRef.current = "store";
		setDomainError(null);
		setSavingDomain(true);
		try {
			const res = await fetch("/api/settings/tenant-domain", {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					slug: storeSubdomain,
					customDomain: storeCustomDomain,
					isPublished: storeIsPublished
				})
			});
			if (!res.ok) {
				const errData = await res.json();
				setDomainError(errData.error || "Failed to save domain details.");
				setSavingDomain(false);
				return;
			}
			refetchDomain();
		} catch (err) {
			setDomainError(err.message || "Failed to save domain details.");
			setSavingDomain(false);
			return;
		}
		setSavingDomain(false);
		saveMutation.mutate({
			store_name: storeName,
			store_email: storeEmail,
			store_currency: storeCurrency,
			store_timezone: storeTimezone,
			store_country: storeCountry,
			store_country_code: storeCountryCode,
			store_location: storeLocation
		});
	};
	const saveBranding = () => {
		pendingSectionRef.current = "branding";
		saveMutation.mutate({
			brand_primary_color: brandPrimaryColor,
			brand_bg_color: brandBgColor,
			brand_logo_url: brandLogoUrl,
			brand_typography: brandTypography,
			brand_valet_instructions: brandValetInstructions,
			brand_hospitality_notes: brandHospitalityNotes
		});
	};
	const testEmail = async () => {
		setTestEmailResult(null);
		try {
			const res = await fetch("/api/settings/test/email", { method: "POST" });
			const data = await res.json();
			if (res.ok && data.ok) {
				const channelLabel = data.channel === "smtp" ? `Delivered via SMTP to ${data.sentTo}` : data.deliveryState === "SUCCESS" ? `Delivered via Firestore Mail to ${data.sentTo}` : `Queued for delivery (${data.deliveryState || "PENDING"}) to ${data.sentTo}`;
				setTestEmailResult({
					ok: true,
					msg: channelLabel
				});
			} else setTestEmailResult({
				ok: false,
				msg: data.error || "Email dispatch failed"
			});
		} catch {
			setTestEmailResult({
				ok: false,
				msg: "Connection failed"
			});
		}
	};
	const testWhatsapp = async () => {
		setTestWhatsappResult(null);
		try {
			const res = await fetch("/api/settings/test/whatsapp", { method: "POST" });
			const data = await res.json();
			if (res.ok && data.ok) setTestWhatsappResult({
				ok: true,
				msg: `WhatsApp message dispatched to ${data.sentTo}`
			});
			else setTestWhatsappResult({
				ok: false,
				msg: data.error || "WhatsApp dispatch failed"
			});
		} catch {
			setTestWhatsappResult({
				ok: false,
				msg: "Connection failed"
			});
		}
	};
	const testCloudinary = async () => {
		setTestCloudResult(null);
		try {
			const res = await fetch("/api/settings/test/cloudinary", { method: "POST" });
			const data = await res.json();
			if (res.ok) setTestCloudResult({
				ok: true,
				msg: `Connected to cloud "${data.cloudName}"`
			});
			else setTestCloudResult({
				ok: false,
				msg: data.error
			});
		} catch {
			setTestCloudResult({
				ok: false,
				msg: "Connection failed"
			});
		}
	};
	const testKlaviyoSms = async () => {
		setTestKlaviyoResult(null);
		try {
			const res = await fetch("/api/marketing/klaviyo/test-sms", { method: "POST" });
			const data = await res.json();
			if (res.ok && data.ok) setTestKlaviyoResult({
				ok: true,
				msg: data.message
			});
			else setTestKlaviyoResult({
				ok: false,
				msg: data.error || "SMS test dispatch failed"
			});
		} catch {
			setTestKlaviyoResult({
				ok: false,
				msg: "Connection failed"
			});
		}
	};
	const cloud = data?.status.cloudinaryConfigured ?? false;
	const paystackConfigured = !!(data?.settings.paystack_secret_key && data?.settings.paystack_public_key);
	const flutterwaveConfigured = !!(data?.settings.flutterwave_secret_key && data?.settings.flutterwave_public_key);
	const paypalConfigured = !!data?.settings.paypal_client_id;
	const paymentsConfigured = paystackConfigured || flutterwaveConfigured || paypalConfigured;
	const klaviyoConfigured = !!data?.settings.klaviyo_api_key;
	const ga4Configured = !!data?.settings.ga4_measurement_id;
	const dhlConfigured = !!(data?.settings.dhl_site_id && data?.settings.dhl_account_number);
	const sections = [
		{
			key: "email",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMail, {}),
			label: "Email & Notifications",
			ok: true,
			group: "Core"
		},
		{
			key: "cloudinary",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, {}),
			label: "Media Storage",
			ok: cloud,
			group: "Core"
		},
		{
			key: "store",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStorefront, {}),
			label: "General Store",
			ok: true,
			group: "Core"
		},
		{
			key: "branding",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPalette, {}),
			label: "Boutique Branding",
			ok: true,
			group: "Core"
		},
		{
			key: "payments",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCreditCard, {}),
			label: "Payments & PayPal",
			ok: paymentsConfigured,
			group: "Core"
		},
		{
			key: "klaviyo",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCampaign, {}),
			label: "Klaviyo VIP & SMS",
			ok: klaviyoConfigured,
			group: "Growth"
		},
		{
			key: "ga4",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiGoogleanalytics, {}),
			label: "Google Analytics 4",
			ok: ga4Configured,
			group: "Growth"
		},
		{
			key: "dhl",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiDhl, {}),
			label: "DHL Express Logistics",
			ok: dhlConfigured,
			group: "Growth"
		},
		{
			key: "facebook",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPublic, {}),
			label: "Meta / Facebook",
			ok: false,
			group: "Channels"
		},
		{
			key: "twitter",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAlternateEmail, {}),
			label: "X (Twitter)",
			ok: false,
			group: "Channels"
		},
		{
			key: "whatsapp",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChatBubble, {}),
			label: "WhatsApp",
			ok: false,
			group: "Channels"
		},
		{
			key: "apikeys",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, {}),
			label: "API Keys",
			ok: true,
			group: "Security"
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "main",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-8 bg-[#f8f9ff] min-h-screen",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-10",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-2",
						children: "Admin"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-3xl sm:text-5xl font-serif font-bold leading-tight text-black",
						children: "Settings"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-[Manrope] text-[#45464d] mt-1",
						children: "Configure integrations and preferences. All values are stored securely in your database."
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-12 gap-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "col-span-12 lg:col-span-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] p-2 sm:p-3 flex lg:flex-col overflow-x-auto lg:overflow-x-visible gap-1 scrollbar-hide",
						children: [
							"Core",
							"Growth",
							"Channels",
							"Security"
						].map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex lg:flex-col shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "hidden lg:block text-[9px] font-[Manrope] font-bold uppercase tracking-widest text-[#c6c6cd] px-4 pt-3 pb-1",
								children: group
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex lg:flex-col gap-1",
								children: sections.filter((s) => s.group === group).map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setActiveSection(s.key),
									className: `whitespace-nowrap flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-3 rounded-lg transition-all text-left ${activeSection === s.key ? "bg-black text-white" : "text-[#45464d] hover:bg-[#f8f9ff]"}`,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-base sm:text-lg shrink-0",
											children: s.icon
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex-1 min-w-0",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] sm:text-xs font-[Manrope] font-bold",
												children: s.label
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0 ${s.ok ? "bg-[#006c49]" : "bg-[#c6c6cd]"}` })
									]
								}, s.key))
							})]
						}, group))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 p-4 bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] hidden lg:block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-3",
							children: "Storage"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStorage, { className: "text-[#006c49] text-base mt-0.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-[Manrope] text-[#45464d] leading-relaxed",
								children: "All credentials are saved directly to your database — no environment variables needed."
							})]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "col-span-12 lg:col-span-9",
					children: isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] flex items-center justify-center py-32 gap-3 text-[#7c839b]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "animate-spin text-2xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-[Manrope] text-sm",
							children: "Loading settings…"
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						activeSection === "email" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-6",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "px-4 sm:px-8 py-5 sm:py-6 border-b border-[#e5eeff] flex flex-col sm:flex-row sm:items-center justify-between gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "text-[20px] sm:text-[24px] font-serif font-semibold text-black",
											children: "Email & Notifications"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] sm:text-xs font-[Manrope] text-[#7c839b] mt-0.5",
											children: "Configure store notification dispatch and Google Workspace integrations."
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusBadge, {
											ok: true,
											label: "Active"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-4 sm:p-8 space-y-6",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 sm:p-5 bg-[#e6f7f1]/60 border border-[#006c49]/20 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-start gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-10 h-10 rounded-xl bg-[#006c49] text-white flex items-center justify-center shrink-0",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMarkEmailRead, { className: "text-xl" })
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-sm font-[Manrope] font-bold text-[#006c49]",
														children: "Google Workspace (Sheets, Drive, Gmail & Contacts)"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] sm:text-xs font-[Manrope] text-[#45464d] mt-0.5 leading-relaxed",
														children: "Live inventory & sales spreadsheets, Drive brand vault & receipt archiving, VIP contacts, and high-touch Gmail concierge."
													})] })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
													href: "/channels/google-workspace",
													className: "shrink-0 px-4 py-2 bg-black text-white text-[10px] font-[Manrope] font-bold tracking-widest uppercase rounded-lg hover:bg-[#006c49] transition-all flex items-center gap-1.5 self-start sm:self-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Workspace Hub" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowForward, { className: "text-sm" })]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
														label: "Sender Display Name",
														value: senderName,
														onChange: setSenderName,
														placeholder: "Your Store Concierge",
														hint: "Name shown on outbound customer messages and receipts."
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
														label: "Store Notification / Sender Email",
														value: senderEmail,
														onChange: setSenderEmail,
														placeholder: "concierge@yourdomain.com",
														hint: "Address used for system dispatches and order alerts."
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
														label: "Low-Stock Alert Email (Optional)",
														value: lowStockAlertEmail,
														onChange: setLowStockAlertEmail,
														placeholder: "inventory@yourdomain.com",
														hint: "Dedicated recipient for low-stock threshold alerts (defaults to Store Email)."
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
														label: "Store WhatsApp Notification Phone",
														value: storeWhatsappPhone,
														onChange: setStoreWhatsappPhone,
														placeholder: "+14155552671",
														hint: "International E.164 phone number for store WhatsApp alerts (e.g. +233..., +1...)."
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "sm:col-span-2",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
															label: "Low-Stock WhatsApp Phone Override (Optional)",
															value: lowStockAlertPhone,
															onChange: setLowStockAlertPhone,
															placeholder: "+14155552671",
															hint: "Dedicated international WhatsApp phone number for inventory threshold alerts (defaults to Store WhatsApp Phone)."
														})
													})
												]
											}),
											testEmailResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: `p-4 rounded-lg flex items-center gap-3 ${testEmailResult.ok ? "bg-[#e6f7f1] text-[#006c49]" : "bg-[#ffdad6] text-[#ba1a1a]"}`,
												children: [testEmailResult.ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-lg shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-lg shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-[Manrope] font-bold",
													children: testEmailResult.msg
												})]
											}),
											testWhatsappResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: `p-4 rounded-lg flex items-center gap-3 ${testWhatsappResult.ok ? "bg-[#e6f7f1] text-[#006c49]" : "bg-[#ffdad6] text-[#ba1a1a]"}`,
												children: [testWhatsappResult.ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-lg shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-lg shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-[Manrope] font-bold",
													children: testWhatsappResult.msg
												})]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "px-4 sm:px-8 py-5 border-t border-[#e5eeff] bg-[#f8f9ff] flex flex-col sm:flex-row items-center justify-between gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col sm:flex-row gap-3 w-full sm:w-auto",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: testEmail,
												className: "w-full sm:w-auto px-5 py-2 border border-[#c6c6cd] font-[Manrope] font-bold text-[10px] tracking-widest uppercase hover:bg-white transition-all rounded-lg flex items-center justify-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSend, { className: "text-sm" }), "Test Email"]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: testWhatsapp,
												className: "w-full sm:w-auto px-5 py-2 border border-[#c6c6cd] font-[Manrope] font-bold text-[10px] tracking-widest uppercase hover:bg-white transition-all rounded-lg flex items-center justify-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChatBubble, { className: "text-sm" }), "Test WhatsApp"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: saveEmail,
											disabled: saveMutation.isPending,
											className: "w-full sm:w-auto px-8 py-2.5 bg-black text-white font-[Manrope] font-bold text-[10px] tracking-widest uppercase hover:bg-[#006c49] transition-all rounded-lg shadow disabled:opacity-60 flex items-center justify-center gap-2",
											children: saveMutation.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-sm animate-spin" }), " Saving…"] }) : savedSection === "email" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-sm" }), " Saved!"] }) : "Save Changes"
										})]
									})
								]
							})
						}),
						activeSection === "cloudinary" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-8 py-6 border-b border-[#e5eeff] flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-[24px] font-serif font-semibold text-black",
										children: "Media Storage"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
										children: "Cloudinary is used to host product images, banners, and all media assets."
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusBadge, {
										ok: cloud,
										label: ""
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-8",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-5 bg-[#f8f9ff] border border-[#e5eeff] rounded-xl flex items-start gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShield, { className: "text-[#006c49] text-2xl mt-0.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-[Manrope] font-bold text-black",
												children: "Managed via Platform Environment Variables"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] text-[#7c839b] leading-relaxed",
												children: "Cloudinary credentials (Cloud Name, API Key, and Secret) are managed via server-side environment variables in this CaaS environment. Manual overrides are disabled for security."
											})]
										})]
									}), testCloudResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `mt-6 p-4 rounded-lg flex items-center gap-3 ${testCloudResult.ok ? "bg-[#e6f7f1] text-[#006c49]" : "bg-[#ffdad6] text-[#ba1a1a]"}`,
										children: [testCloudResult.ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-lg" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-[Manrope] font-bold",
											children: testCloudResult.msg
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "px-8 py-5 border-t border-[#e5eeff] bg-[#f8f9ff] flex items-center justify-start",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: testCloudinary,
										className: "px-5 py-2 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-white transition-all rounded-lg flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWifiTethering, { className: "text-sm" }), "Test Connection"]
									})
								})
							]
						}),
						activeSection === "store" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-8 py-6 border-b border-[#e5eeff]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-[24px] font-serif font-semibold text-black",
										children: "General Store"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
										children: "Basic information shown across your store and emails."
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-8 space-y-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-2 gap-5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "sm:col-span-2",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
													label: "Store Name",
													value: storeName,
													onChange: setStoreName,
													placeholder: "Your Boutique Name"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "sm:col-span-2",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
													label: "Contact / Reply-To Email",
													value: storeEmail,
													onChange: setStoreEmail,
													placeholder: "hello@yourdomain.com",
													hint: "Shown in footers and support replies."
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
												children: "Currency"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												value: storeCurrency,
												onChange: (e) => setStoreCurrency(e.target.value),
												className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-3 font-[Manrope] text-sm outline-none focus:border-black transition-colors",
												children: [
													"USD",
													"EUR",
													"GBP",
													"CAD",
													"AUD",
													"JPY",
													"CHF",
													"SGD",
													"NGN",
													"GHS",
													"KES",
													"ZAR"
												].map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: c,
													children: c
												}, c))
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
												children: "Timezone"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												value: storeTimezone,
												onChange: (e) => setStoreTimezone(e.target.value),
												className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-3 font-[Manrope] text-sm outline-none focus:border-black transition-colors",
												children: [
													"UTC",
													"America/New_York",
													"America/Chicago",
													"America/Denver",
													"America/Los_Angeles",
													"Europe/London",
													"Europe/Paris",
													"Europe/Berlin",
													"Asia/Dubai",
													"Asia/Kolkata",
													"Asia/Singapore",
													"Asia/Tokyo",
													"Africa/Lagos",
													"Africa/Nairobi",
													"Africa/Johannesburg",
													"Australia/Sydney"
												].map((tz) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: tz,
													children: tz
												}, tz))
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
												children: "Country"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: storeCountryCode || COUNTRY_OPTIONS.find((c) => c.name.toLowerCase() === storeCountry.toLowerCase())?.code || "",
												onChange: (e) => {
													const code = e.target.value;
													const match = COUNTRY_OPTIONS.find((c) => c.code === code);
													setStoreCountryCode(code);
													setStoreCountry(match ? match.name : "");
												},
												className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-3 font-[Manrope] text-sm outline-none focus:border-black transition-colors",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "",
													children: "Global / Unspecified"
												}), COUNTRY_OPTIONS.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
													value: c.code,
													children: [
														c.name,
														" (",
														c.code,
														")"
													]
												}, c.code))]
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
												label: "City / Dispatch Location",
												value: storeLocation,
												onChange: setStoreLocation,
												placeholder: "e.g. Accra, Ghana",
												hint: "Shown on Looma Marketplace listings."
											}) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-2 border-t border-[#e5eeff] pt-5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
														className: "text-sm font-serif font-bold text-black mb-1",
														children: "Storefront Publication Status"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-[Manrope] text-[#7c839b] mb-4",
														children: "Control whether your storefront is visible to the public or in Private Preview."
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-[#f8f9ff] border border-[#e5eeff] rounded-xl mb-4",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "space-y-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "flex items-center gap-2",
																children: storeIsPublished ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold font-[Manrope] bg-green-50 text-green-700 border border-green-200",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" }), "Live / Public"]
																}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold font-[Manrope] bg-[#fff8eb] text-[#b25e00] border border-[#ffe0b2]",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 bg-amber-500 rounded-full" }), "Private / Unpublished"]
																})
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-xs text-slate-500 max-w-md font-[Manrope]",
																children: storeIsPublished ? "Your storefront is publicly accessible. Anyone with the URL or your custom domain can view and purchase from your store." : "Your storefront is restricted. Only logged-in administrators can preview and customize your storefront."
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-3 shrink-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
																href: buildTenantUrl({
																	slug: storeSubdomain || "luxe-boutique",
																	customDomain: storeCustomDomain
																}),
																target: "_blank",
																rel: "noopener noreferrer",
																className: "px-3 py-1.5 bg-white border border-[#c6c6cd] text-slate-700 rounded-lg text-xs font-semibold font-[Manrope] hover:bg-slate-50 transition-all flex items-center gap-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
																	className: "w-3.5 h-3.5",
																	fill: "none",
																	stroke: "currentColor",
																	strokeWidth: "2",
																	viewBox: "0 0 24 24",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
																		strokeLinecap: "round",
																		strokeLinejoin: "round",
																		d: "M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
																		strokeLinecap: "round",
																		strokeLinejoin: "round",
																		d: "M15 12a3 3 0 11-6 0 3 3 0 016 0z"
																	})]
																}), "Launch Preview"]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																onClick: () => setStoreIsPublished(!storeIsPublished),
																className: `px-4 py-1.5 rounded-lg text-xs font-bold font-[Manrope] tracking-wide transition-all border ${storeIsPublished ? "bg-[#ffdad6] hover:bg-[#ffb4ab] text-[#ba1a1a] border-[#ffb4ab]" : "bg-black hover:bg-[#006c49] text-white border-black hover:border-[#006c49]"}`,
																children: storeIsPublished ? "Unpublish Store" : "Publish Storefront"
															})]
														})]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-2 border-t border-[#e5eeff] pt-5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "text-sm font-serif font-bold text-black mb-1",
													children: "SaaS Domain Mapping"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] text-[#7c839b] mb-4",
													children: "Configure how customers locate your boutique online."
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "sm:col-span-2",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
													label: "SaaS Platform Subdomain",
													value: storeSubdomain,
													onChange: setStoreSubdomain,
													placeholder: "my-boutique",
													hint: `Your public boutique URL is: ${buildTenantUrl({
														slug: storeSubdomain || "my-boutique",
														customDomain: storeCustomDomain
													})}`
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "sm:col-span-2",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
													label: "Custom Domain",
													value: storeCustomDomain,
													onChange: setStoreCustomDomain,
													placeholder: "www.myboutique.com",
													hint: "Configure your DNS record (A / CNAME) to route custom traffic here."
												})
											})
										]
									}), domainError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-5 p-4 bg-[#ffdad6] text-[#ba1a1a] rounded-lg text-xs font-[Manrope] font-semibold flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-sm shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: domainError })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "px-8 py-5 border-t border-[#e5eeff] bg-[#f8f9ff] flex justify-end",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: saveStore,
										disabled: saveMutation.isPending,
										className: "px-8 py-2.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-all rounded-lg shadow disabled:opacity-60 flex items-center gap-2",
										children: saveMutation.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-sm animate-spin" }), " Saving…"] }) : savedSection === "store" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-sm" }), " Saved!"] }) : "Save Changes"
									})
								})
							]
						}),
						activeSection === "branding" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-8 py-6 border-b border-[#e5eeff] flex justify-between items-center bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-[24px] font-serif font-semibold text-black",
										children: "Boutique Branding"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
										children: "Customize your luxury aesthetic. These styles dynamically apply across your store, emails, and apps."
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPalette, { className: "text-3xl text-[#006c49]" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-8 space-y-8",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-[Manrope] font-bold text-black uppercase tracking-widest mb-4",
											children: "Luxury Aesthetic Palette"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 md:grid-cols-2 gap-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 rounded-xl border border-[#e5eeff] bg-[#f8f9ff]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
													children: "Primary Brand Accent"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "color",
														value: brandPrimaryColor,
														onChange: (e) => setBrandPrimaryColor(e.target.value),
														className: "w-12 h-12 rounded-lg border border-[#c6c6cd] cursor-pointer bg-transparent outline-none"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "text",
															value: brandPrimaryColor,
															onChange: (e) => setBrandPrimaryColor(e.target.value),
															className: "w-full bg-white border border-[#c6c6cd] rounded-lg px-3 py-1.5 font-mono text-xs text-black outline-none focus:border-black transition-colors"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-[10px] font-[Manrope] text-[#7c839b] mt-1 block",
															children: "Used for links, buttons, and visual highlights."
														})]
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 rounded-xl border border-[#e5eeff] bg-[#f8f9ff]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
													children: "Canvas Luxury Background"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "color",
														value: brandBgColor,
														onChange: (e) => setBrandBgColor(e.target.value),
														className: "w-12 h-12 rounded-lg border border-[#c6c6cd] cursor-pointer bg-transparent outline-none"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "text",
															value: brandBgColor,
															onChange: (e) => setBrandBgColor(e.target.value),
															className: "w-full bg-white border border-[#c6c6cd] rounded-lg px-3 py-1.5 font-mono text-xs text-black outline-none focus:border-black transition-colors"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-[10px] font-[Manrope] text-[#7c839b] mt-1 block",
															children: "Luxury backdrop canvas used behind store products."
														})]
													})]
												})]
											})]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 md:grid-cols-2 gap-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
													children: "Typography Font Family"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
													value: brandTypography,
													onChange: (e) => setBrandTypography(e.target.value),
													className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-3 font-[Manrope] text-sm outline-none focus:border-black transition-colors",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "Georgia, serif",
															children: "Georgia (Classic Serene)"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "'Playfair Display', serif",
															children: "Playfair Display (Premium Luxury)"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "'Cinzel', serif",
															children: "Cinzel (Imperial Elegance)"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "'Cormorant Garamond', serif",
															children: "Cormorant Garamond (Editorial Chic)"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "system-ui, sans-serif",
															children: "Modern Minimalist (Sans-Serif)"
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[10px] font-[Manrope] text-[#7c839b] mt-1 block",
													children: "Select your signature serif or clean display typography."
												})
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
													children: "Brand Logo Image"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "file",
													ref: logoInputRef,
													accept: "image/png,image/jpeg,image/webp,image/svg+xml,image/avif",
													className: "hidden",
													onChange: (e) => {
														if (e.target.files && e.target.files[0]) handleLogoUpload(e.target.files[0]);
													}
												}),
												brandLogoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-4 rounded-xl border border-[#e5eeff] bg-[#f8f9ff] flex items-center justify-between gap-4",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-3 overflow-hidden",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "w-16 h-16 rounded-lg border border-[#c6c6cd] bg-white p-2 flex items-center justify-center shrink-0",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
																src: brandLogoUrl,
																alt: "Brand Logo Preview",
																className: "max-h-full max-w-full object-contain",
																onError: (e) => {
																	e.target.style.display = "none";
																}
															})
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-xs font-[Manrope] font-bold text-black truncate",
																children: "Current Brand Logo"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-[10px] font-mono text-[#7c839b] truncate",
																children: brandLogoUrl
															})]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2 shrink-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => logoInputRef.current?.click(),
															disabled: uploadingLogo,
															className: "px-3 py-1.5 border border-[#c6c6cd] font-[Manrope] font-bold text-[10px] uppercase tracking-widest rounded-lg hover:bg-white transition-all flex items-center gap-1.5",
															children: [uploadingLogo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "animate-spin text-sm" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-sm text-[#006c49]" }), "Change"]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => setBrandLogoUrl(""),
															className: "p-1.5 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-all",
															title: "Remove logo",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, { className: "text-sm" })
														})]
													})]
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													onDragOver: (e) => {
														e.preventDefault();
														setIsDraggingLogo(true);
													},
													onDragLeave: () => setIsDraggingLogo(false),
													onDrop: handleLogoDrop,
													onClick: () => logoInputRef.current?.click(),
													className: `p-6 border-2 border-dashed rounded-xl cursor-pointer text-center transition-all ${isDraggingLogo ? "border-[#006c49] bg-[#e6f7f1]" : "border-[#c6c6cd] hover:border-black bg-[#f8f9ff]"}`,
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "w-10 h-10 rounded-full bg-[#f0f2ff] text-[#006c49] mx-auto flex items-center justify-center mb-2",
															children: uploadingLogo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-xl animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-xl" })
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-xs font-[Manrope] font-bold text-black mb-1",
															children: uploadingLogo ? "Uploading Brand Logo..." : "Click or Drag & Drop local logo image file"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[10px] font-[Manrope] text-[#7c839b]",
															children: "Supports PNG, JPG, WEBP, SVG or AVIF (Up to 20MB)"
														})
													]
												}),
												logoUploadError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-1.5 text-[11px] font-[Manrope] font-bold text-red-600 flex items-center gap-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-sm shrink-0" }), logoUploadError]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "mt-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "text-[9px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] block mb-1",
														children: "Or enter direct Logo URL"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														value: brandLogoUrl,
														onChange: (e) => setBrandLogoUrl(e.target.value),
														placeholder: "https://example.com/logo.png",
														className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-3 py-2 font-[Manrope] text-xs text-black outline-none focus:border-black transition-colors"
													})]
												})
											] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-[Manrope] font-bold text-black uppercase tracking-widest mb-4",
											children: "Concierge & Pre-arrival Guest Experience"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
													children: "Valet & Parking Copy Block"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
													value: brandValetInstructions,
													onChange: (e) => setBrandValetInstructions(e.target.value),
													rows: 2,
													placeholder: "Complimentary valet parking is available...",
													className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg p-3 font-[Manrope] text-xs outline-none focus:border-black transition-colors"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[10px] font-[Manrope] text-[#7c839b] mt-1 block",
													children: "Injected automatically into the Gmail Concierge pre-arrival section."
												})
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
													children: "Signature Hospitality & Champagne Notes"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
													value: brandHospitalityNotes,
													onChange: (e) => setBrandHospitalityNotes(e.target.value),
													rows: 2,
													placeholder: "Enjoy our signature champagne service...",
													className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg p-3 font-[Manrope] text-xs outline-none focus:border-black transition-colors"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[10px] font-[Manrope] text-[#7c839b] mt-1 block",
													children: "Shown under pre-booking amenities and in invitation footprints."
												})
											] })]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-6 rounded-xl border border-[#d6e4ff] bg-[#eff4ff] space-y-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "text-xs font-[Manrope] font-bold text-black uppercase tracking-wider",
													children: "Live Invitation Mockup Preview"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[10px] font-[Manrope] font-bold text-[#006c49] bg-[#e6f7f1] px-2 py-0.5 rounded-full",
													children: "REAL-TIME PREVIEW"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "bg-white border border-[#e5eeff] rounded-lg p-6 shadow-sm font-serif animate-fade-in",
												style: { fontFamily: brandTypography },
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between border-b border-[#f0f2ff] pb-4 mb-4",
														children: [brandLogoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
															src: brandLogoUrl,
															alt: "Logo",
															className: "h-8 object-contain",
															onError: (e) => {
																e.target.style.display = "none";
															}
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-lg font-bold tracking-widest text-black",
															style: { color: brandPrimaryColor },
															children: storeName.toUpperCase()
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-xs font-[Manrope] uppercase text-[#7c839b] tracking-wider",
															children: "VIP Concierge"
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h5", {
														className: "text-xl font-bold text-black mb-2",
														children: "Your Styling Consultation is Scheduled"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-xs font-[Manrope] text-[#45464d] leading-relaxed mb-4",
														children: [
															"We are delighted to welcome you to ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: storeName }),
															". Below are your dynamic pre-arrival styling itinerary details."
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "p-4 rounded-lg border-l-4 mb-4",
														style: {
															borderColor: brandPrimaryColor,
															backgroundColor: "#fcfcfd"
														},
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-xs font-[Manrope] text-black",
															children: [
																"🚗 ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Valet details:" }),
																" ",
																brandValetInstructions
															]
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "p-4 rounded-lg border-l-4 mb-4",
														style: {
															borderColor: brandPrimaryColor,
															backgroundColor: "#fcfcfd"
														},
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-xs font-[Manrope] text-black",
															children: [
																"🥂 ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Amenities:" }),
																" ",
																brandHospitalityNotes
															]
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														className: "px-6 py-2.5 text-white font-[Manrope] font-bold text-[10px] uppercase tracking-widest rounded-lg shadow-sm transition-all block w-full text-center",
														style: { backgroundColor: brandPrimaryColor },
														children: "Join Styling Session (Google Meet)"
													})
												]
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "px-8 py-5 border-t border-[#e5eeff] bg-[#f8f9ff] flex justify-end",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: saveBranding,
										disabled: saveMutation.isPending,
										className: "px-8 py-2.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-all rounded-lg shadow disabled:opacity-60 flex items-center gap-2",
										children: saveMutation.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-sm animate-spin" }), " Saving…"] }) : savedSection === "branding" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-sm" }), " Saved!"] }) : "Save Branding Copy & Styles"
									})
								})
							]
						}),
						activeSection === "payments" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 bg-[#eff4ff] border border-[#d6e4ff] rounded-xl flex items-center justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCreditCard, { className: "text-[#006c49] text-xl shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-[Manrope] text-[#45464d]",
										children: [
											"Payment gateways and processors are also available under the dedicated ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Providers Hub" }),
											"."
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									href: "/providers",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										className: "shrink-0 px-4 py-1.5 bg-black text-white font-[Manrope] font-bold text-[10px] uppercase tracking-widest rounded-lg hover:bg-[#006c49] transition-all flex items-center gap-1.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Providers Hub →" })
									})
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentSettingsManager, {})]
						}),
						activeSection === "facebook" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 bg-[#eff4ff] rounded-xl flex items-center justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInfo, { className: "text-[#006c49] text-xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-[Manrope] text-[#45464d]",
										children: [
											"These credentials are also used by the ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Meta & Facebook Manager" }),
											" channel page."
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									href: "/channels/facebook",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										className: "shrink-0 px-4 py-1.5 border border-[#c6c6cd] font-[Manrope] font-bold text-[10px] uppercase tracking-widest rounded-lg hover:bg-white transition-all",
										children: "Open Channel →"
									})
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelCredsPanel, {
								channel: "facebook",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPublic, {}),
								title: "Meta / Facebook",
								description: "Page posts, Pixel events, catalog sync, and ad attribution.",
								fields: [
									{
										key: "catalog_id",
										label: "Commerce Catalog ID",
										isSecret: false,
										hint: "Facebook Commerce Manager → Catalog → Settings → Catalog ID."
									},
									{
										key: "app_id",
										label: "App ID",
										isSecret: false,
										hint: "Meta for Developers → App Dashboard → App ID."
									},
									{
										key: "app_secret",
										label: "App Secret",
										isSecret: true,
										hint: "App Dashboard → Settings → Basic → App Secret."
									},
									{
										key: "page_access_token",
										label: "Page Access Token",
										isSecret: true,
										hint: "Graph API Explorer → generate a long-lived page token for your Page."
									},
									{
										key: "pixel_id",
										label: "Pixel ID",
										isSecret: false,
										hint: "Events Manager → Data Sources → your Pixel → Pixel ID."
									},
									{
										key: "ad_account_id",
										label: "Ad Account ID",
										isSecret: false,
										hint: "Meta Business Manager → Ad Accounts (format: act_XXXXXXXXX)."
									}
								]
							})]
						}),
						activeSection === "twitter" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 bg-[#eff4ff] rounded-xl flex items-center justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInfo, { className: "text-[#006c49] text-xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-[Manrope] text-[#45464d]",
										children: [
											"These credentials are also used by the ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "X (Twitter) Settings" }),
											" channel page."
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									href: "/channels/twitter",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										className: "shrink-0 px-4 py-1.5 border border-[#c6c6cd] font-[Manrope] font-bold text-[10px] uppercase tracking-widest rounded-lg hover:bg-white transition-all",
										children: "Open Channel →"
									})
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelCredsPanel, {
								channel: "twitter",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAlternateEmail, {}),
								title: "X (Twitter)",
								description: "Tweet scheduling, auto-post rules, and product drop announcements.",
								fields: [
									{
										key: "api_key",
										label: "API Key (Consumer Key)",
										isSecret: false,
										hint: "developer.x.com → Your App → Keys & Tokens → API Key."
									},
									{
										key: "api_secret",
										label: "API Secret (Consumer Secret)",
										isSecret: true,
										hint: "developer.x.com → Your App → Keys & Tokens → API Secret."
									},
									{
										key: "bearer_token",
										label: "Bearer Token",
										isSecret: true,
										hint: "Used for App-only read-only API v2 access."
									},
									{
										key: "access_token",
										label: "Access Token",
										isSecret: false,
										hint: "Authorises API calls on behalf of your store X account."
									},
									{
										key: "access_token_secret",
										label: "Access Token Secret",
										isSecret: true,
										hint: "Paired with the Access Token. Regenerate if compromised."
									}
								]
							})]
						}),
						activeSection === "whatsapp" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 bg-[#eff4ff] rounded-xl flex items-center justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInfo, { className: "text-[#006c49] text-xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-[Manrope] text-[#45464d]",
										children: [
											"These credentials are also used by the ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "WhatsApp API Console" }),
											" channel page."
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									href: "/channels/whatsapp",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										className: "shrink-0 px-4 py-1.5 border border-[#c6c6cd] font-[Manrope] font-bold text-[10px] uppercase tracking-widest rounded-lg hover:bg-white transition-all",
										children: "Open Channel →"
									})
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelCredsPanel, {
								channel: "whatsapp",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChatBubble, {}),
								title: "WhatsApp Cloud API",
								description: "Message templates, automated journeys, and subscriber opt-in flows.",
								fields: [
									{
										key: "phone_number_id",
										label: "Cloud API Phone Number ID",
										isSecret: false,
										hint: "WhatsApp Business Platform → Phone Numbers → Phone Number ID."
									},
									{
										key: "waba_id",
										label: "WhatsApp Business Account ID",
										isSecret: false,
										hint: "Meta Business Manager → WhatsApp Accounts → Account ID."
									},
									{
										key: "system_access_token",
										label: "System Access Token",
										isSecret: true,
										hint: "Meta Business Manager → System Users → Generate Token (never-expiring recommended)."
									},
									{
										key: "webhook_verify_token",
										label: "Webhook Verify Token",
										isSecret: true,
										hint: "A secret string you choose — enter the same value in the Meta webhook configuration."
									}
								]
							})]
						}),
						activeSection === "klaviyo" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-6",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-8 py-5 border-b border-[#e5eeff] flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-10 h-10 rounded-xl bg-[#006c49]/10 flex items-center justify-center",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCampaign, { className: "text-[#006c49] text-xl" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-serif text-[20px] font-semibold text-black",
											children: "Klaviyo VIP Marketing & SMS"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-[Manrope] text-[#7c839b]",
											children: "VIP client list synchronization, private sale drops, and SMS marketing concierge."
										})] })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-3 py-1 rounded-full text-[10px] font-[Manrope] font-bold uppercase tracking-widest ${klaviyoConfigured ? "bg-[#e6f7f1] text-[#006c49]" : "bg-gray-100 text-gray-500"}`,
										children: klaviyoConfigured ? "Connected" : "Not Connected"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-8 space-y-6",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-5 bg-[#f8f9ff] border border-[#e5eeff] rounded-xl flex items-start gap-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShield, { className: "text-[#006c49] text-2xl mt-0.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-[Manrope] font-bold text-black",
													children: "Managed via Platform Environment Variables"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] text-[#7c839b] leading-relaxed",
													children: "Klaviyo API credentials and list IDs are managed via server-side environment variables in this CaaS environment."
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "px-8 py-4 border-t border-[#e5eeff] bg-[#f8f9ff] flex flex-wrap items-center justify-between gap-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: "https://www.klaviyo.com/settings/api-keys",
												target: "_blank",
												rel: "noreferrer",
												className: "inline-flex items-center gap-1.5 text-[11px] font-[Manrope] font-bold text-[#006c49] hover:underline",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-sm" }), "Open Klaviyo Settings → API Keys"]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: testKlaviyoSms,
												className: "px-4 py-2 bg-white border border-[#c6c6cd] hover:border-black font-[Manrope] text-xs font-bold rounded-lg transition-colors flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSend, { className: "text-sm text-[#006c49]" }), "Send Test VIP SMS Notification"]
											})]
										}),
										testKlaviyoResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `mx-8 mb-6 p-4 rounded-xl text-xs font-[Manrope] flex items-center gap-2 ${testKlaviyoResult.ok ? "bg-[#e6f7f1] text-[#006c49]" : "bg-red-50 text-red-700"}`,
											children: [testKlaviyoResult.ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-base shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-base shrink-0" }), testKlaviyoResult.msg]
										})
									]
								})]
							})
						}),
						activeSection === "ga4" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-6",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-8 py-5 border-b border-[#e5eeff] flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-10 h-10 rounded-xl bg-[#E37400]/10 flex items-center justify-center",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiGoogleanalytics, { className: "text-[#E37400] text-xl" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-serif text-[20px] font-semibold text-black",
											children: "Google Analytics 4 & Measurement Protocol"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-[Manrope] text-[#7c839b]",
											children: "Real-time luxury e-commerce telemetry, server-side purchase tracking, and client attribution."
										})] })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-3 py-1 rounded-full text-[10px] font-[Manrope] font-bold uppercase tracking-widest ${ga4Configured ? "bg-[#e6f7f1] text-[#006c49]" : "bg-gray-100 text-gray-500"}`,
										children: ga4Configured ? "Active" : "Disabled"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-8 space-y-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-5 bg-[#f8f9ff] border border-[#e5eeff] rounded-xl flex items-start gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShield, { className: "text-[#006c49] text-2xl mt-0.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-[Manrope] font-bold text-black",
												children: "Managed via Platform Environment Variables"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] text-[#7c839b] leading-relaxed",
												children: "Google Analytics 4 Measurement ID and API Secret are managed via server-side environment variables."
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "px-8 py-4 border-t border-[#e5eeff] bg-[#f8f9ff]",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: "https://analytics.google.com/analytics/web/",
											target: "_blank",
											rel: "noreferrer",
											className: "inline-flex items-center gap-1.5 text-[11px] font-[Manrope] font-bold text-[#E37400] hover:underline",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-sm" }), "Open Google Analytics Admin Dashboard"]
										})
									})]
								})]
							})
						}),
						activeSection === "dhl" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-6",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-8 py-5 border-b border-[#e5eeff] flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-10 h-10 rounded-xl bg-[#D40511]/10 flex items-center justify-center",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiDhl, { className: "text-[#D40511] text-2xl" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-serif text-[20px] font-semibold text-black",
											children: "DHL Express Logistics"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-[Manrope] text-[#7c839b]",
											children: "International courier rates, automated air waybill generation, and luxury shipment tracking."
										})] })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-3 py-1 rounded-full text-[10px] font-[Manrope] font-bold uppercase tracking-widest ${dhlConfigured ? "bg-[#e6f7f1] text-[#006c49]" : "bg-gray-100 text-gray-500"}`,
										children: dhlConfigured ? "Connected" : "Inactive"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-8 space-y-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-5 bg-[#f8f9ff] border border-[#e5eeff] rounded-xl flex items-start gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShield, { className: "text-[#006c49] text-2xl mt-0.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-[Manrope] font-bold text-black",
												children: "Managed via Platform Environment Variables"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] text-[#7c839b] leading-relaxed",
												children: "DHL Express logistics credentials (Site ID, Password, and Account Number) are managed via server-side environment variables."
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "px-8 py-4 border-t border-[#e5eeff] bg-[#f8f9ff]",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: "https://developer.dhl.com/",
											target: "_blank",
											rel: "noreferrer",
											className: "inline-flex items-center gap-1.5 text-[11px] font-[Manrope] font-bold text-[#D40511] hover:underline",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-sm" }), "Open DHL Developer Portal"]
										})
									})]
								})]
							})
						}),
						activeSection === "apikeys" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ApiKeysPanel, {})
					] })
				})]
			})]
		})
	});
}
export { AdminSettingsPage as default };

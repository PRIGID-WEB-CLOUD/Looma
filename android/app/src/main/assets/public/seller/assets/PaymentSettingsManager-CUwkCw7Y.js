import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { $ as MdDeleteForever, D as MdAutorenew, Et as MdHistory, Ir as require_react, Ln as MdReceiptLong, R as MdCheck, Rn as MdRefresh, U as MdClose, V as MdCheckCircle, X as MdCreditCard, Xt as MdLock, Y as MdContentCopy, Zn as MdShield, dn as MdOutlineAccountBalance, ln as MdOpenInNew, wr as MdWarning } from "./vendor-icons-Ysi-2o-0.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/components/PaymentSettingsManager.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function PaymentSettingsManager() {
	const queryClient = useQueryClient();
	const [copiedKey, setCopiedKey] = (0, import_react.useState)(null);
	const [connectingProvider, setConnectingProvider] = (0, import_react.useState)(null);
	const [refundTx, setRefundTx] = (0, import_react.useState)(null);
	const [refundMode, setRefundMode] = (0, import_react.useState)("full");
	const [partialRefundInput, setPartialRefundInput] = (0, import_react.useState)("");
	const [refundReason, setRefundReason] = (0, import_react.useState)("");
	const [bannerNotice, setBannerNotice] = (0, import_react.useState)(null);
	const [codEnabled, setCodEnabled] = (0, import_react.useState)(true);
	const [walletEnabled, setWalletEnabled] = (0, import_react.useState)(true);
	const [codMaxAmount, setCodMaxAmount] = (0, import_react.useState)("500");
	const [codMaxPending, setCodMaxPending] = (0, import_react.useState)("2");
	const [codExpiryHours, setCodExpiryHours] = (0, import_react.useState)("48");
	const [codAllowedCountries, setCodAllowedCountries] = (0, import_react.useState)("");
	const [manualModalProvider, setManualModalProvider] = (0, import_react.useState)(null);
	const [manualSecretKey, setManualSecretKey] = (0, import_react.useState)("");
	const [manualPublishableKey, setManualPublishableKey] = (0, import_react.useState)("");
	const [manualWebhookSecret, setManualWebhookSecret] = (0, import_react.useState)("");
	const [manualAccountId, setManualAccountId] = (0, import_react.useState)("");
	const [manualAccountName, setManualAccountName] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		const params = new URLSearchParams(window.location.search);
		const status = params.get("status");
		const provider = params.get("provider");
		const error = params.get("error");
		if (status === "connected" && provider) {
			setBannerNotice({
				type: "success",
				text: `Successfully installed and connected ${provider.toUpperCase()} via OAuth2! Your store can now process customer payments directly to your merchant account.`
			});
			const targetQuery = window.location.pathname.includes("providers") ? "?tab=payments" : "?section=payments";
			window.history.replaceState({}, document.title, window.location.pathname + targetQuery);
		} else if (error) {
			setBannerNotice({
				type: "error",
				text: `Payment connection error: ${decodeURIComponent(error)}`
			});
			const targetQuery = window.location.pathname.includes("providers") ? "?tab=payments" : "?section=payments";
			window.history.replaceState({}, document.title, window.location.pathname + targetQuery);
		}
	}, []);
	const { data: providersData, isLoading: providersLoading, refetch: refetchProviders } = useQuery({
		queryKey: ["payment-providers"],
		queryFn: async () => {
			const res = await fetch("/api/payments/providers");
			if (!res.ok) throw new Error("Failed to load providers");
			return res.json();
		}
	});
	(0, import_react.useEffect)(() => {
		const handleMessage = (event) => {
			const origin = event.origin;
			if (origin !== window.location.origin && !origin.endsWith(".run.app") && !origin.endsWith(".workers.dev") && !origin.includes("localhost")) return;
			if (event.data?.type === "OAUTH_AUTH_SUCCESS") {
				const providerName = event.data.provider;
				setBannerNotice({
					type: "success",
					text: `Successfully installed and connected ${providerName?.toUpperCase()} via OAuth2! Your store can now process customer payments directly to your merchant account.`
				});
				refetchProviders();
				setConnectingProvider(null);
			} else if (event.data?.type === "OAUTH_AUTH_ERROR") {
				const errorMsg = event.data.error;
				setBannerNotice({
					type: "error",
					text: `Payment connection error: ${decodeURIComponent(errorMsg)}`
				});
				setConnectingProvider(null);
			}
		};
		window.addEventListener("message", handleMessage);
		return () => window.removeEventListener("message", handleMessage);
	}, [refetchProviders]);
	const { data: auditLogs = [], refetch: refetchLogs } = useQuery({
		queryKey: ["payment-audit-logs"],
		queryFn: async () => {
			const res = await fetch("/api/payments/audit-logs");
			if (!res.ok) return [];
			return res.json();
		}
	});
	const { data: transactions = [], refetch: refetchTransactions } = useQuery({
		queryKey: ["payment-transactions"],
		queryFn: async () => {
			const res = await fetch("/api/payments/transactions");
			if (!res.ok) return [];
			return res.json();
		}
	});
	const { data: codPolicyData, refetch: refetchCodPolicy } = useQuery({
		queryKey: ["payment-cod-policy"],
		queryFn: async () => {
			const res = await fetch("/api/payments/cod-policy");
			if (!res.ok) return null;
			return res.json();
		}
	});
	(0, import_react.useEffect)(() => {
		if (!codPolicyData) return;
		setCodEnabled(Boolean(codPolicyData.enabled));
		setWalletEnabled(Boolean(codPolicyData.walletEnabled));
		setCodMaxAmount(String((Number(codPolicyData.maxOrderCents || 0) / 100).toFixed(2).replace(/\.00$/, "")));
		setCodMaxPending(String(codPolicyData.maxPendingPerBuyer || 2));
		setCodExpiryHours(String(codPolicyData.expiryHours || 48));
		setCodAllowedCountries((codPolicyData.allowedCountries || []).join(", "));
	}, [codPolicyData]);
	const { data: outboxStatus, refetch: refetchOutbox } = useQuery({
		queryKey: ["payment-outbox-status"],
		queryFn: async () => {
			const res = await fetch("/api/payments/outbox/status");
			if (!res.ok) return null;
			return res.json();
		}
	});
	const setActiveMutation = useMutation({
		mutationFn: async ({ provider, connectionId }) => {
			const res = await fetch(`/api/payments/providers/${provider}/set-active`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ connectionId })
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to toggle provider status");
			}
			return res.json();
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["payment-providers"] });
			setBannerNotice({
				type: "success",
				text: "Payment provider checkout configuration updated successfully."
			});
		},
		onError: (err) => {
			setBannerNotice({
				type: "error",
				text: err.message
			});
		}
	});
	const manualConnectMutation = useMutation({
		mutationFn: async (params) => {
			const trimmedSecret = params.accessToken.trim();
			const livemode = !trimmedSecret.includes("_test_");
			const res = await fetch(`/api/payments/providers/${params.provider}/manual-connect`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					accessToken: trimmedSecret,
					publishableKey: params.publishableKey?.trim() || void 0,
					webhookSecret: params.webhookSecret?.trim() || void 0,
					accountId: params.accountId?.trim() || void 0,
					accountName: params.accountName?.trim() || void 0,
					livemode
				})
			});
			const payload = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(payload.error || "Failed to connect payment provider API keys.");
			return payload;
		},
		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({ queryKey: ["payment-providers"] });
			queryClient.invalidateQueries({ queryKey: ["payment-audit-logs"] });
			setManualModalProvider(null);
			setManualSecretKey("");
			setManualPublishableKey("");
			setManualWebhookSecret("");
			setManualAccountId("");
			setManualAccountName("");
			setBannerNotice({
				type: "success",
				text: `Connected and activated ${variables.provider.toUpperCase()} with encrypted API credentials!`
			});
		},
		onError: (err) => {
			setBannerNotice({
				type: "error",
				text: err.message
			});
		}
	});
	const disconnectMutation = useMutation({
		mutationFn: async ({ provider, connectionId }) => {
			const res = await fetch(`/api/payments/providers/${provider}/disconnect`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ connectionId })
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to disconnect provider");
			}
			return res.json();
		},
		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({ queryKey: ["payment-providers"] });
			queryClient.invalidateQueries({ queryKey: ["payment-audit-logs"] });
			setBannerNotice({
				type: "success",
				text: `${variables.provider.toUpperCase()} has been disconnected.`
			});
		},
		onError: (err) => {
			setBannerNotice({
				type: "error",
				text: err.message
			});
		}
	});
	const saveCodPolicyMutation = useMutation({
		mutationFn: async () => {
			const parsedAmount = Number(codMaxAmount);
			const maxOrderCents = Number.isFinite(parsedAmount) && parsedAmount >= 0 ? Math.round(parsedAmount * 100) : 5e4;
			const parsedPending = Math.max(1, Math.min(20, Math.round(Number(codMaxPending) || 2)));
			const parsedExpiry = Math.max(1, Math.min(336, Math.round(Number(codExpiryHours) || 48)));
			const allowedCountries = codAllowedCountries.split(",").map((c) => c.trim().toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c));
			const res = await fetch("/api/payments/cod-policy", {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					enabled: codEnabled,
					walletEnabled,
					maxOrderCents,
					maxPendingPerBuyer: parsedPending,
					allowedCountries,
					expiryHours: parsedExpiry
				})
			});
			const payload = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(payload.error || "Failed to update COD policy.");
			return payload;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["payment-cod-policy"] });
			queryClient.invalidateQueries({ queryKey: ["payment-audit-logs"] });
			setBannerNotice({
				type: "success",
				text: "Offline payment & COD abuse protection settings saved."
			});
		},
		onError: (err) => {
			setBannerNotice({
				type: "error",
				text: err.message
			});
		}
	});
	const retryOutboxMutation = useMutation({
		mutationFn: async () => {
			const res = await fetch("/api/payments/outbox/retry", { method: "POST" });
			const payload = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(payload.error || "Failed to retry pending sync events.");
			return payload;
		},
		onSuccess: (data) => {
			queryClient.invalidateQueries({ queryKey: ["payment-outbox-status"] });
			queryClient.invalidateQueries({ queryKey: ["payment-audit-logs"] });
			const requeued = data?.requeued ?? 0;
			const processed = data?.processed ?? 0;
			const deferred = data?.deferred ?? 0;
			let text = `Retried ${requeued} storefront sync event(s). Processed: ${processed}.`;
			if (deferred > 0) text = `Retried ${requeued} storefront sync event(s). ${deferred} event(s) deferred safely in PostgreSQL (store catalog and checkout remain fully functional).`;
			setBannerNotice({
				type: deferred > 0 ? "info" : "success",
				text
			});
		},
		onError: (err) => {
			setBannerNotice({
				type: "error",
				text: err.message
			});
		}
	});
	const refundMutation = useMutation({
		mutationFn: async ({ reference, reason, amount }) => {
			const res = await fetch("/api/payments/refund", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					reference,
					reason,
					...amount ? { amount } : {}
				})
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to issue refund");
			}
			return res.json();
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["payment-transactions"] });
			queryClient.invalidateQueries({ queryKey: ["payment-audit-logs"] });
			setRefundTx(null);
			setRefundMode("full");
			setPartialRefundInput("");
			setRefundReason("");
			setBannerNotice({
				type: "success",
				text: "Refund processed successfully with the payment gateway."
			});
		},
		onError: (err) => {
			setBannerNotice({
				type: "error",
				text: err.message
			});
		}
	});
	const handleOAuthConnect = async (provider) => {
		const authWindow = window.open("", "oauth_popup", "width=600,height=700");
		if (!authWindow) {
			setBannerNotice({
				type: "error",
				text: "Popup blocked! Please allow popups for this site to connect your Stripe account."
			});
			return;
		}
		setConnectingProvider(provider.provider);
		try {
			const currentPath = window.location.pathname || "/providers";
			const returnUrl = currentPath.startsWith("/seller") ? currentPath + (window.location.search || "?tab=payments") : `/seller${currentPath.startsWith("/") ? "" : "/"}${currentPath}${window.location.search || "?tab=payments"}`;
			const res = await fetch(`/api/payments/providers/${provider.provider}/connect`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					redirectUri: `${window.location.origin}/api/payments/oauth/callback`,
					returnUrl
				})
			});
			const data = await res.json();
			if (!res.ok || !data.authorizationUrl) throw new Error(data.error || data.message || "Could not generate authorization URL.");
			authWindow.location.href = data.authorizationUrl;
		} catch (err) {
			authWindow.close();
			setBannerNotice({
				type: "error",
				text: err.message || `Failed to initiate ${provider.provider} connection. Please check platform environment variables.`
			});
			setConnectingProvider(null);
		}
	};
	const copyToClipboard = (text, label) => {
		navigator.clipboard.writeText(text);
		setCopiedKey(label);
		setTimeout(() => setCopiedKey(null), 2e3);
	};
	const getProviderIcon = (provider, logoUrl, iconUrl) => {
		const resolvedSrc = (logoUrl || iconUrl || "").trim();
		switch (provider.toLowerCase()) {
			case "loomapay": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "w-10 h-10 rounded-xl bg-slate-950 border border-indigo-500/30 flex items-center justify-center text-white shadow-sm overflow-hidden p-1.5",
				children: resolvedSrc ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: resolvedSrc,
					alt: "Looma Pay",
					className: "w-full h-full object-contain"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-serif font-bold text-sm tracking-tight text-indigo-400",
					children: "LP"
				})
			});
			case "stripe": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "w-10 h-10 rounded-xl bg-[#635BFF] flex items-center justify-center text-white shadow-sm overflow-hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
					className: "w-6 h-6",
					viewBox: "0 0 60 25",
					fill: "none",
					xmlns: "http://www.w3.org/2000/svg",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						fillRule: "evenodd",
						clipRule: "evenodd",
						d: "M59.64 14.28c0-4.52-2.18-8.11-6.72-8.11-4.55 0-7.44 3.59-7.44 8.08 0 5.3 3.42 8.04 7.9 8.04 2.29 0 4.19-.51 5.48-1.22v-3.32c-1.29.68-2.92 1.09-4.7 1.09-1.89 0-3.51-.71-3.73-2.98h9.16c.03-.4.05-1.18.05-1.58zm-9.13-1.63c.12-1.82 1.48-2.6 2.76-2.6 1.25 0 2.58.78 2.58 2.60h-5.34zm-8.24-6.48c-1.82 0-3.03.88-3.6 1.45l-.25-1.18h-4.01v15.33h4.48v-5.46c0-2.3 1.16-3.8 2.9-3.8.38 0 .8.06 1.15.17v-4.32c-.22-.1-.47-.19-.67-.19zm-13.88.19l-4.5 15.33h4.63l.79-2.99h5.17l.79 2.99h4.63l-4.5-15.33h-7.01zm.93 3.65l1.64 6.22h-3.28l1.64-6.22zm-12.83-3.84c-2.3 0-3.92 1.09-4.82 2.37l-.28-2.09H7.5v15.33h4.48v-8.27c0-2.38 1.45-3.81 3.32-3.81.5 0 .97.08 1.34.22v-3.56c-.36-.12-.76-.19-1.15-.19zm-11.49 0C2.18 6.17 0 8.03 0 10.45c0 4.3 5.39 4.35 5.39 6.27 0 .82-.71 1.39-1.88 1.39-1.64 0-3.35-.74-4.51-1.53v3.74c1.37.77 3.26 1.2 5.02 1.2 2.9 0 5.88-1.4 5.88-4.5 0-4.64-5.41-4.53-5.41-6.32 0-.69.6-1.18 1.63-1.18 1.32 0 2.76.5 3.82 1.13v-3.5c-1.18-.58-2.71-.97-4.44-.97z",
						fill: "white"
					})
				})
			});
			case "paystack": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "w-10 h-10 rounded-xl bg-[#001D2D] border border-slate-800 flex items-center justify-center p-2 shadow-sm overflow-hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
					className: "w-full h-full",
					viewBox: "0 0 100 100",
					fill: "none",
					xmlns: "http://www.w3.org/2000/svg",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
							x: "15",
							y: "20",
							width: "70",
							height: "13",
							rx: "4",
							fill: "#00C3F7"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
							x: "15",
							y: "43",
							width: "50",
							height: "13",
							rx: "4",
							fill: "#00C3F7"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
							x: "15",
							y: "66",
							width: "70",
							height: "13",
							rx: "4",
							fill: "#00C3F7"
						})
					]
				})
			});
			case "flutterwave": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "w-10 h-10 rounded-xl bg-[#FFF6EE] border border-[#FDE0C2] flex items-center justify-center p-2 shadow-sm overflow-hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
					className: "w-full h-full",
					viewBox: "0 0 100 100",
					fill: "none",
					xmlns: "http://www.w3.org/2000/svg",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						d: "M20 75C30 75 35 25 50 25C65 25 70 75 80 75",
						stroke: "#FB9129",
						strokeWidth: "14",
						strokeLinecap: "round"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						d: "M20 50C30 50 35 25 50 25C65 25 70 50 80 50",
						stroke: "#FF5A00",
						strokeWidth: "10",
						strokeLinecap: "round",
						opacity: "0.8"
					})]
				})
			});
			case "paypal": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center p-2 shadow-sm overflow-hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
					className: "w-6 h-6",
					viewBox: "0 0 24 24",
					fill: "none",
					xmlns: "http://www.w3.org/2000/svg",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						d: "M7.076 21.337H2.47a.641.641 0 01-.633-.74L4.944 3.72a.79.79 0 01.78-.667h6.852c2.81 0 4.887.608 5.762 1.688.828 1.022.923 2.502.26 4.19-.012.032-.027.063-.041.094a6.376 6.376 0 01-2.483 2.766c-.958.577-2.122.888-3.46.888H9.378a.79.79 0 00-.78.667l-1.522 8.001z",
						fill: "#003087"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						d: "M8.86 16.587l.805-5.07h2.952c1.338 0 2.502-.311 3.46-.888a6.376 6.376 0 002.483-2.766c.381-.97.553-1.92.518-2.825a5.352 5.352 0 011.082 1.042c.828 1.022.923 2.502.26 4.19-.012.032-.027.063-.041.094a6.376 6.376 0 01-2.483 2.766c-.958.577-2.122.888-3.46.888H10.42a.79.79 0 00-.78.667l-.78 4.102z",
						fill: "#0079C1"
					})]
				})
			});
			default: return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 shadow-sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCreditCard, { className: "text-xl" })
			});
		}
	};
	const getWebhookUrl = (provider) => {
		return `${typeof window !== "undefined" ? window.location.origin : ""}/api/payments/webhooks/${provider}`;
	};
	const providers = providersData?.providers || [];
	const activeConnectedProvider = providers.find((p) => p.isConnected && p.isActive);
	const activeProviderLabel = activeConnectedProvider ? activeConnectedProvider.name : providersData?.activeProvider ? String(providersData.activeProvider).toUpperCase() : "None Activated";
	if (providersLoading && !providersData) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col items-center justify-center py-24 space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-10 h-10 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs font-[Manrope] font-bold text-slate-500 uppercase tracking-widest",
			children: "Loading Payment Gateways…"
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-10",
		children: [
			bannerNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `p-4 rounded-xl flex items-center justify-between border ${bannerNotice.type === "success" ? "bg-emerald-50/80 border-emerald-200 text-emerald-900" : bannerNotice.type === "info" ? "bg-blue-50/80 border-blue-200 text-blue-900" : "bg-red-50/80 border-red-200 text-red-900"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [bannerNotice.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-emerald-600 text-xl shrink-0" }) : bannerNotice.type === "info" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-blue-600 text-xl shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWarning, { className: "text-red-600 text-xl shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-[Manrope] font-semibold",
						children: bannerNotice.text
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => setBannerNotice(null),
					className: "text-slate-400 hover:text-slate-700 text-sm p-1",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, {})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-[#fbfcff] border border-[#e4e7ee] rounded-2xl p-6 md:p-8",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#e4e7ee]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2.5 h-2.5 rounded-full bg-[#006c49] animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-serif text-2xl font-bold text-slate-900",
								children: "Payment Provider Connections"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-[Manrope] text-slate-500 max-w-2xl",
							children: "OAuth2 1-Click App Connections: The developer configures platform application credentials in environment variables, allowing sellers to connect Stripe, Paystack, or Flutterwave with a single click (similar to Facebook Login). All access tokens are encrypted at rest with AES-256-GCM."
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => {
								refetchProviders();
								refetchLogs();
								refetchTransactions();
								refetchCodPolicy();
								refetchOutbox();
							},
							className: "px-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-[Manrope] font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 shadow-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "text-base" }), " Refresh Status"]
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOutlineAccountBalance, { className: "text-xl" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] uppercase font-bold tracking-wider text-slate-400 font-[Manrope]",
								children: "Active Gateway"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `font-serif text-lg font-bold capitalize ${activeConnectedProvider ? "text-emerald-700" : "text-slate-500"}`,
								children: activeProviderLabel
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 rounded-xl bg-emerald-50 text-[#006c49] flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShield, { className: "text-xl" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] uppercase font-bold tracking-wider text-slate-400 font-[Manrope]",
								children: "Vault Security"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-bold text-slate-800 font-[Manrope]",
								children: "AES-256-GCM Encrypted"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLock, { className: "text-xl" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] uppercase font-bold tracking-wider text-slate-400 font-[Manrope]",
								children: "Multi-Tenant Isolation"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-bold text-slate-800 font-[Manrope]",
								children: "Store-Scoped Access"
							})] })]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-serif text-xl font-bold text-slate-900",
						children: "Configured Payment Processors"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								const stripeProv = providers.find((p) => p.provider === "stripe");
								if (stripeProv) handleOAuthConnect(stripeProv);
								else handleOAuthConnect({ provider: "stripe" });
							},
							className: "px-3 py-1.5 bg-[#635BFF] text-white hover:bg-[#5249e0] transition-colors rounded-lg text-xs font-[Manrope] font-bold flex items-center gap-1.5 shadow-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-xs" }), " Add Stripe Account (OAuth)"]
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 lg:grid-cols-3 gap-6",
					children: providers.map((p) => {
						const isCurrentActive = Boolean(p.isConnected && p.isActive);
						const isConnecting = connectingProvider === p.provider;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `bg-white border rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 ${isCurrentActive ? "border-[#006c49] ring-2 ring-[#006c49]/10 shadow-md" : p.isConnected ? "border-slate-300 shadow-sm" : "border-slate-200"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-start justify-between gap-3 mb-4",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 p-1",
											children: getProviderIcon(p.provider, p.logoUrl, p.iconUrl)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
											className: "font-serif text-lg font-bold text-slate-900",
											children: p.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] font-[Manrope] text-slate-500",
											children: [
												p.provider === "loomapay" && "Looma Pay Hosted Checkout, 3DS Cards & Instant Settlement",
												p.provider === "stripe" && "Global Cards, Apple Pay, Google Pay",
												p.provider === "paystack" && "African Cards, Bank Transfer, USSD",
												p.provider === "flutterwave" && "Cards, Mobile Money, M-Pesa"
											]
										})] })]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 mb-5",
									children: [
										p.isConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase bg-emerald-50 text-[#006c49] border border-emerald-200 flex items-center gap-1 font-[Manrope]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-xs" }), " Connected"]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase bg-slate-100 text-slate-600 border border-slate-200 font-[Manrope]",
											children: "Not Connected"
										}),
										isCurrentActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase bg-[#006c49] text-white font-[Manrope]",
											children: "Active for Checkout"
										}),
										p.isConnected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-600 font-[Manrope]",
											children: p.livemode ? "Live Mode" : "Test Mode"
										})
									]
								}),
								p.isConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-slate-50 rounded-xl p-3.5 space-y-2 mb-6 text-xs font-[Manrope] border border-slate-100",
									children: [
										p.accountName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-400",
												children: "Account:"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-800 truncate max-w-[160px]",
												children: p.accountName
											})]
										}),
										p.accountId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-400",
												children: "ID:"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-[11px] text-slate-700 truncate max-w-[160px]",
												children: p.accountId
											})]
										}),
										p.connectedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-400",
												children: "Connected:"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-600 text-[11px]",
												children: new Date(p.connectedAt).toLocaleDateString()
											})]
										})
									]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-[Manrope] text-slate-500 mb-6 leading-relaxed",
									children: [
										"Connect your store's ",
										p.provider,
										" account using OAuth or configure direct encrypted credentials to start accepting payments."
									]
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 pt-4 border-t border-slate-100",
								children: [p.isConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [isCurrentActive ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "w-full py-2.5 bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-[Manrope] font-bold tracking-wide uppercase flex items-center justify-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-base text-emerald-600" }), " Active Checkout Provider"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setActiveMutation.mutate({
											provider: p.provider,
											connectionId: p.id
										}),
										disabled: setActiveMutation.isPending,
										className: "w-full py-1 text-slate-400 hover:text-red-600 text-[11px] font-[Manrope] font-semibold transition-colors flex items-center justify-center gap-1",
										children: "Deactivate as primary checkout provider"
									})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setActiveMutation.mutate({
											provider: p.provider,
											connectionId: p.id
										}),
										disabled: setActiveMutation.isPending,
										className: "w-full py-2.5 bg-[#006c49] hover:bg-[#005237] text-white rounded-lg text-xs font-[Manrope] font-bold tracking-wide uppercase transition-all flex items-center justify-center gap-2 shadow-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-base" }), " Set as Active Checkout Provider"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-center text-slate-500 font-[Manrope]",
										children: "Account is connected & verified. Click above to route live customer checkouts through this gateway."
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 pt-2 border-t border-slate-100",
										children: [
											p.capabilities?.supportsOAuth && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleOAuthConnect(p),
												disabled: isConnecting,
												className: "flex-1 py-1.5 px-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-[Manrope] font-semibold transition-colors flex items-center justify-center gap-1",
												title: "Re-link or switch connected account via OAuth2",
												children: [isConnecting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-xs animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-xs" }), "Re-authorize"]
											}),
											p.capabilities?.supportsDirectKey && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => {
													setManualModalProvider(p);
													setManualAccountId(p.accountId && !p.accountId.startsWith("acct_manual_") ? p.accountId : "");
													setManualAccountName(p.accountName || `${p.name} Business`);
												},
												className: "flex-1 py-1.5 px-2 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-[Manrope] font-semibold hover:bg-slate-50 flex items-center justify-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLock, { className: "text-xs" }), " Edit Keys"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => {
													if (confirm(`Are you sure you want to disconnect ${p.provider.toUpperCase()} (${p.accountName || p.accountId || "Account"})? Customer checkouts will no longer route through this account.`)) disconnectMutation.mutate({
														provider: p.provider,
														connectionId: p.id
													});
												},
												disabled: disconnectMutation.isPending,
												className: "py-1.5 px-2.5 border border-red-200 text-red-600 rounded-lg text-[11px] font-[Manrope] font-semibold hover:bg-red-50 flex items-center justify-center gap-1",
												title: "Disconnect gateway",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDeleteForever, { className: "text-xs" }), " Disconnect"]
											})
										]
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [
										p.capabilities?.supportsOAuth && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => handleOAuthConnect(p),
											disabled: isConnecting,
											className: `w-full py-3 px-4 rounded-xl text-xs font-[Manrope] font-bold tracking-wider uppercase transition-all flex items-center justify-center gap-2 shadow-sm ${p.provider === "loomapay" ? "bg-slate-950 hover:bg-indigo-950 text-white" : p.provider === "stripe" ? "bg-[#635BFF] hover:bg-[#5249e0] text-white" : p.provider === "paystack" ? "bg-[#0BA4DB] hover:bg-[#0992c4] text-white" : "bg-[#FB9129] hover:bg-[#e4801e] text-white"}`,
											children: isConnecting ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-base animate-spin" }), " Authorizing Account…"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
												(p.iconUrl || p.logoUrl) && p.provider === "loomapay" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: p.iconUrl || p.logoUrl || "",
													alt: p.name,
													className: "w-4 h-4 object-contain"
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-base" }),
												"Connect with ",
												p.name,
												" (OAuth2)"
											] })
										}) }),
										p.capabilities?.supportsDirectKey && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => {
												setManualModalProvider(p);
												setManualAccountId("");
												setManualAccountName(`${p.name} Business`);
											},
											className: "w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-[Manrope] font-bold tracking-wide transition-all flex items-center justify-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLock, { className: "text-sm text-slate-600" }), " Connect with API Keys"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] text-center text-slate-400 font-[Manrope]",
											children: "1-Click OAuth2 or Direct AES-256-GCM Encrypted API Keys"
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-[10px] text-slate-400 font-[Manrope] mb-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Webhook Endpoint:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => copyToClipboard(getWebhookUrl(p.provider), `webhook_${p.provider}`),
											className: "text-[#006c49] hover:underline font-bold flex items-center gap-0.5",
											children: copiedKey === `webhook_${p.provider}` ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-xs" }), " Copied"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-xs" }), " Copy URL"] })
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-mono text-slate-500 bg-slate-100/70 p-1.5 rounded truncate",
										children: getWebhookUrl(p.provider)
									})]
								})]
							})]
						}, p.id || p.provider);
					})
				})]
			}),
			outboxStatus && ((outboxStatus.deadLetter ?? 0) > 0 || (outboxStatus.deadLettered ?? 0) > 0 || outboxStatus.pending > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWarning, { className: "text-amber-600 text-xl shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
								className: "text-sm font-bold text-amber-950 font-[Manrope]",
								children: "Storefront Catalog & Order Sync Queue"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-amber-800 font-[Manrope]",
								children: (outboxStatus.deadLetter ?? 0) > 0 || (outboxStatus.deadLettered ?? 0) > 0 ? `${(outboxStatus.deadLetter ?? 0) || (outboxStatus.deadLettered ?? 0)} sync event(s) deferred in outbox queue. All product, category, and order data are safe in PostgreSQL.` : `${outboxStatus.pending} sync event(s) queued for marketplace replication.`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-amber-700/80 font-[Manrope]",
								children: "Note: Your store and checkout operate directly from the primary PostgreSQL database. Click “Retry Sync Outbox” to mirror queued events to Firestore."
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => retryOutboxMutation.mutate(),
					disabled: retryOutboxMutation.isPending,
					className: "px-4 py-2 bg-amber-900 text-white rounded-lg text-xs font-[Manrope] font-bold hover:bg-amber-950 disabled:opacity-50 shrink-0",
					children: retryOutboxMutation.isPending ? "Retrying Sync…" : "Retry Sync Outbox"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-serif text-xl font-bold text-slate-900",
							children: "Offline Payments & COD Protection"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-[Manrope] text-slate-500 mt-0.5",
							children: "Control Cash on Delivery eligibility, cap order values, limit unpaid pending orders per buyer, and auto-expire unconfirmed orders."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => saveCodPolicyMutation.mutate(),
							disabled: saveCodPolicyMutation.isPending,
							className: "px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-[Manrope] font-bold hover:bg-slate-800 disabled:opacity-50 shrink-0",
							children: saveCodPolicyMutation.isPending ? "Saving Policy…" : "Save Policy"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-bold text-slate-900 font-[Manrope] block",
								children: "Accept Cash on Delivery (COD)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-slate-500 font-[Manrope]",
								children: "Requires buyer confirmation checkbox and verified phone number."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: codEnabled,
								onChange: (e) => setCodEnabled(e.target.checked),
								className: "w-4 h-4 accent-slate-900"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-bold text-slate-900 font-[Manrope] block",
								children: "Accept Direct Invoice Orders"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-slate-500 font-[Manrope]",
								children: "Allow buyers to place offline invoice orders settled via chat/bank transfer."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: walletEnabled,
								onChange: (e) => setWalletEnabled(e.target.checked),
								className: "w-4 h-4 accent-slate-900"
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-[11px] font-bold uppercase tracking-wider text-slate-500 font-[Manrope]",
										children: [
											"Max COD Order (",
											providersData?.storeCurrency || "USD",
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 0,
										step: "1",
										value: codMaxAmount,
										onChange: (e) => setCodMaxAmount(e.target.value),
										className: "w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-[Manrope] font-semibold text-slate-900"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-slate-400 font-[Manrope]",
										children: "Set 0 for no maximum limit."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[11px] font-bold uppercase tracking-wider text-slate-500 font-[Manrope]",
										children: "Max Pending / Buyer"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 1,
										max: 20,
										value: codMaxPending,
										onChange: (e) => setCodMaxPending(e.target.value),
										className: "w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-[Manrope] font-semibold text-slate-900"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-slate-400 font-[Manrope]",
										children: "Blocks repeat unpaid COD spam."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[11px] font-bold uppercase tracking-wider text-slate-500 font-[Manrope]",
										children: "Auto-Expire Hours"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 1,
										max: 336,
										value: codExpiryHours,
										onChange: (e) => setCodExpiryHours(e.target.value),
										className: "w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-[Manrope] font-semibold text-slate-900"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-slate-400 font-[Manrope]",
										children: "Cancels stale COD & restores stock."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[11px] font-bold uppercase tracking-wider text-slate-500 font-[Manrope]",
										children: "Allowed Countries (ISO)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										placeholder: "e.g. GH, NG, US (blank = all)",
										value: codAllowedCountries,
										onChange: (e) => setCodAllowedCountries(e.target.value),
										className: "w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-[Manrope] font-semibold text-slate-900 uppercase"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-slate-400 font-[Manrope]",
										children: "Comma-separated 2-letter codes."
									})
								]
							})
						]
					})
				]
			}),
			manualModalProvider && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between border-b border-slate-100 pb-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "font-serif text-lg font-bold text-slate-900",
								children: [
									"Connect ",
									manualModalProvider.name,
									" with API Keys"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-[Manrope] text-slate-500",
								children: manualModalProvider.provider === "loomapay" ? "Generate keys in Looma Pay → Business → API Keys & Webhooks" : `Paste your ${manualModalProvider.name} merchant API keys (encrypted with AES-256-GCM)`
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setManualModalProvider(null),
								className: "text-slate-400 hover:text-slate-700",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-lg" })
							})]
						}),
						manualModalProvider.provider === "loomapay" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-indigo-50/70 border border-indigo-100 rounded-xl p-3 flex items-center justify-between text-xs font-[Manrope]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-indigo-950 font-medium",
								children: "Open Looma Pay Business Console to copy your keys"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: "https://looma-pay.prigidcollection.workers.dev/business",
								target: "_blank",
								rel: "noreferrer",
								className: "text-indigo-600 font-bold hover:underline flex items-center gap-1 shrink-0",
								children: ["Looma Pay Console ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-xs" })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-[Manrope] font-bold text-slate-700 block mb-1",
									children: "Secret Key *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "password",
									value: manualSecretKey,
									onChange: (e) => setManualSecretKey(e.target.value),
									placeholder: manualModalProvider.provider === "loomapay" ? "lp_sec_test_... or lp_sec_live_..." : "sk_live_... or sk_test_...",
									className: "w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-slate-900"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-[Manrope] font-bold text-slate-700 block mb-1",
									children: "Publishable Key (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: manualPublishableKey,
									onChange: (e) => setManualPublishableKey(e.target.value),
									placeholder: manualModalProvider.provider === "loomapay" ? "lp_pub_test_... or lp_pub_live_..." : "pk_live_... or pk_test_...",
									className: "w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-slate-900"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-[Manrope] font-bold text-slate-700 block mb-1",
									children: "Webhook Secret (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "password",
									value: manualWebhookSecret,
									onChange: (e) => setManualWebhookSecret(e.target.value),
									placeholder: "whsec_...",
									className: "w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-slate-900"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-xs font-[Manrope] font-bold text-slate-700 block mb-1",
										children: "Account / Merchant ID (Optional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: manualAccountId,
										onChange: (e) => setManualAccountId(e.target.value),
										placeholder: manualModalProvider.provider === "loomapay" ? "lp_acct_..." : "acct_...",
										className: "w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-slate-900"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-xs font-[Manrope] font-bold text-slate-700 block mb-1",
										children: "Account Label"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: manualAccountName,
										onChange: (e) => setManualAccountName(e.target.value),
										placeholder: `${manualModalProvider.name} Business`,
										className: "w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-[Manrope] text-slate-900 outline-none focus:border-slate-900"
									})] })]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-3 pt-3 border-t border-slate-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setManualModalProvider(null),
								className: "px-4 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope] font-bold text-slate-600 hover:bg-slate-50",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: !manualSecretKey.trim() || manualConnectMutation.isPending,
								onClick: () => manualConnectMutation.mutate({
									provider: manualModalProvider.provider,
									accessToken: manualSecretKey,
									publishableKey: manualPublishableKey,
									webhookSecret: manualWebhookSecret,
									accountId: manualAccountId,
									accountName: manualAccountName
								}),
								className: "px-5 py-2 bg-slate-900 text-white rounded-lg text-xs font-[Manrope] font-bold hover:bg-emerald-700 disabled:opacity-50 transition-all",
								children: manualConnectMutation.isPending ? "Saving & Activating…" : "Save & Activate Gateway"
							})]
						})
					]
				})
			}),
			refundTx && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between border-b border-slate-100 pb-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-serif text-lg font-bold text-slate-900",
								children: "Issue Payment Refund"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setRefundTx(null),
								className: "text-slate-400 hover:text-slate-700",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-lg" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-slate-50 p-4 rounded-xl space-y-2 text-xs font-[Manrope]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500",
										children: "Reference:"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-bold text-slate-800",
										children: refundTx.reference
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500",
										children: "Provider:"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "uppercase font-bold text-slate-800",
										children: refundTx.provider
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500",
										children: "Customer:"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-800",
										children: refundTx.email
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500",
										children: "Total Charged:"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-bold text-slate-900",
										children: [
											(refundTx.amount / 100).toFixed(2),
											" ",
											refundTx.currency
										]
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-[Manrope] font-bold text-slate-700",
									children: "Refund Scope"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setRefundMode("full"),
										className: `py-2 px-3 rounded-lg text-xs font-[Manrope] font-bold border transition-colors ${refundMode === "full" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`,
										children: "Full Refund"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setRefundMode("partial"),
										className: `py-2 px-3 rounded-lg text-xs font-[Manrope] font-bold border transition-colors ${refundMode === "partial" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`,
										children: "Partial Refund"
									})]
								}),
								refundMode === "partial" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-[11px] font-[Manrope] text-slate-500 block mb-1",
										children: [
											"Refund Amount (",
											refundTx.currency,
											") — max ",
											(refundTx.amount / 100).toFixed(2)
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: "0.01",
										max: (refundTx.amount / 100).toFixed(2),
										step: "0.01",
										value: partialRefundInput,
										onChange: (e) => setPartialRefundInput(e.target.value),
										placeholder: (refundTx.amount / 200).toFixed(2),
										className: "w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-[Manrope] font-bold text-slate-900 outline-none focus:border-slate-900"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "text-xs font-[Manrope] font-bold text-slate-700",
								children: "Reason for Refund"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								value: refundReason,
								onChange: (e) => setRefundReason(e.target.value),
								placeholder: "e.g. Customer requested cancellation / return",
								rows: 2,
								className: "w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-[Manrope] outline-none resize-none focus:border-slate-900"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-3 pt-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setRefundTx(null),
								className: "px-4 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope] font-bold text-slate-600 hover:bg-slate-50",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => {
									const partialMinor = refundMode === "partial" ? Math.round(Number(partialRefundInput) * 100) : void 0;
									if (refundMode === "partial" && (!partialMinor || partialMinor <= 0 || partialMinor > refundTx.amount)) {
										setBannerNotice({
											type: "error",
											text: `Enter a valid partial refund amount between 0.01 and ${(refundTx.amount / 100).toFixed(2)} ${refundTx.currency}.`
										});
										return;
									}
									refundMutation.mutate({
										reference: refundTx.reference,
										reason: refundReason,
										amount: partialMinor
									});
								},
								disabled: refundMutation.isPending,
								className: "px-5 py-2 bg-red-600 text-white rounded-lg text-xs font-[Manrope] font-bold hover:bg-red-700 disabled:opacity-50 transition-all flex items-center gap-2",
								children: refundMutation.isPending ? "Refunding…" : refundMode === "partial" ? "Confirm Partial Refund" : "Confirm Full Refund"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdReceiptLong, { className: "text-slate-700 text-xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-serif text-xl font-bold text-slate-900",
							children: "Recent Payment Transactions"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs font-[Manrope] text-slate-500 font-semibold",
						children: [transactions.length, " records"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm",
					children: transactions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-8 text-center text-xs font-[Manrope] text-slate-400",
						children: "No payment transactions recorded yet."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left text-xs font-[Manrope]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3.5",
										children: "Reference"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3.5",
										children: "Gateway"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3.5",
										children: "Customer Email"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3.5",
										children: "Amount"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3.5",
										children: "Status"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3.5",
										children: "Date"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3.5 text-right",
										children: "Actions"
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: transactions.map((tx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50/60 transition-colors",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4 font-mono font-semibold text-slate-900",
											children: tx.reference
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4 capitalize font-semibold text-slate-700",
											children: tx.provider
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4 text-slate-600",
											children: tx.email
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-6 py-4 font-bold text-slate-900",
											children: [
												"$",
												(tx.amount / 100).toFixed(2),
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[10px] text-slate-400 font-normal",
													children: tx.currency
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${tx.status === "paid" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : tx.status === "refunded" || tx.status === "partially_refunded" ? "bg-amber-50 text-amber-700 border border-amber-200" : tx.status === "disputed" || tx.status === "refund_required" ? "bg-red-50 text-red-700 border border-red-200" : "bg-slate-100 text-slate-600 border border-slate-200"}`,
												children: tx.status.replace(/_/g, " ")
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-6 py-4 text-slate-500 text-[11px]",
											children: [
												new Date(tx.createdAt).toLocaleDateString(),
												" ",
												new Date(tx.createdAt).toLocaleTimeString([], {
													hour: "2-digit",
													minute: "2-digit"
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4 text-right",
											children: (tx.status === "paid" || tx.status === "partially_refunded" || tx.status === "refund_required") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => {
													setRefundTx(tx);
													setRefundMode("full");
													setPartialRefundInput("");
												},
												className: "text-xs font-bold text-slate-700 hover:text-red-600 transition-colors",
												children: "Refund"
											})
										})
									]
								}, tx.id))
							})]
						})
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHistory, { className: "text-slate-700 text-xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-serif text-xl font-bold text-slate-900",
						children: "Payment Connection Audit Trail"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm",
					children: auditLogs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-8 text-center text-xs font-[Manrope] text-slate-400",
						children: "No audit logs recorded yet."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto max-h-72",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left text-xs font-[Manrope]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px] sticky top-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3",
										children: "Timestamp"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3",
										children: "Action"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3",
										children: "Actor"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3",
										children: "Provider"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3",
										children: "IP Address"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-6 py-3",
										children: "Details"
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: auditLogs.map((log) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50/60",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-3 text-slate-500 text-[11px] whitespace-nowrap",
											children: new Date(log.createdAt).toLocaleString()
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-3 font-mono font-bold text-slate-800",
											children: log.action
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-3 text-[11px] text-slate-600 font-mono",
											children: log.details?.actorEmail || log.userId || "system"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-3 capitalize font-semibold text-slate-700",
											children: log.provider
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-3 font-mono text-[11px] text-slate-500",
											children: log.ipAddress || "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-3 text-slate-600 font-mono text-[11px] truncate max-w-xs",
											children: JSON.stringify(log.details)
										})
									]
								}, log.id))
							})]
						})
					})
				})]
			})
		]
	});
}
export { PaymentSettingsManager as t };

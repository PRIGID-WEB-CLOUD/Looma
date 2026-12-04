import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { D as MdAutorenew, Fn as MdRadioButtonUnchecked, Ir as require_react, Un as MdSave, V as MdCheckCircle, _r as MdVerified, br as MdVisibility, l as SiPinterest, q as MdCollections, sr as MdSync, wt as MdHelp, x as MdArrowBack, xr as MdVisibilityOff } from "./vendor-icons-Ysi-2o-0.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminPinterestPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminPinterestPage() {
	const queryClient = useQueryClient();
	const [appId, setAppId] = (0, import_react.useState)("");
	const [appSecret, setAppSecret] = (0, import_react.useState)("");
	const [merchantId, setMerchantId] = (0, import_react.useState)("");
	const [verifiedDomain, setVerifiedDomain] = (0, import_react.useState)("");
	const [richPins, setRichPins] = (0, import_react.useState)(true);
	const [autoBoards, setAutoBoards] = (0, import_react.useState)(true);
	const [showSecret, setShowSecret] = (0, import_react.useState)(false);
	const [toast, setToast] = (0, import_react.useState)(null);
	const showToast = (msg) => {
		setToast(msg);
		setTimeout(() => setToast(null), 3e3);
	};
	const { data: config } = useQuery({
		queryKey: ["pinterest-config"],
		queryFn: async () => {
			const res = await fetch("/api/channels/pinterest/config");
			if (!res.ok) throw new Error("Failed to load Pinterest settings");
			return res.json();
		}
	});
	(0, import_react.useEffect)(() => {
		if (config) {
			setAppId(config.appId || "");
			setAppSecret(config.appSecret || "");
			setMerchantId(config.merchantId || "");
			setVerifiedDomain(config.verifiedDomain || "");
			setRichPins(config.richPinsEnabled ?? true);
			setAutoBoards(config.autoCreateBoards ?? true);
		}
	}, [config]);
	const saveMutation = useMutation({
		mutationFn: async () => {
			const res = await fetch("/api/channels/pinterest/config", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					appId,
					appSecret,
					merchantId,
					verifiedDomain,
					richPinsEnabled: richPins,
					autoCreateBoards: autoBoards
				})
			});
			if (!res.ok) throw new Error("Failed to save settings");
			return res.json();
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["pinterest-config"] });
			showToast("Pinterest configuration and Merchant settings saved successfully!");
		}
	});
	const syncMutation = useMutation({
		mutationFn: async () => {
			const res = await fetch("/api/channels/pinterest/sync-pins", { method: "POST" });
			if (!res.ok) throw new Error("Sync failed");
			return res.json();
		},
		onSuccess: (data) => {
			showToast(`Lookbooks synchronized! Generated ${data.syncedPins} Rich Product Pins across seasonal boards.`);
		}
	});
	const isConnected = Boolean(config?.connected || appId && merchantId);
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
								className: "w-8 h-8 rounded-lg bg-[#E60023] text-white flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiPinterest, { className: "text-lg" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-2xl sm:text-3xl font-serif font-bold text-black",
								children: "Pinterest Luxury Lookbook"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
							children: "Visual discovery, Verified Merchant Program, and automatic Rich Product Pin generation"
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
									children: "Pinterest Business & Merchant API"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
										children: ["Pinterest App ID ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-red-500",
											children: "*"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: appId,
										onChange: (e) => setAppId(e.target.value),
										placeholder: "e.g. 1498234",
										className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-3 font-[Manrope] text-sm outline-none focus:border-black transition-colors"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
										children: ["Merchant Account ID ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-red-500",
											children: "*"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: merchantId,
										onChange: (e) => setMerchantId(e.target.value),
										placeholder: "e.g. pin_m_983274",
										className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-3 font-[Manrope] text-sm outline-none focus:border-black transition-colors"
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
									children: ["Pinterest App Secret ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-red-500",
										children: "*"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: showSecret ? "text" : "password",
										value: appSecret,
										onChange: (e) => setAppSecret(e.target.value),
										placeholder: "••••••••••••••••",
										className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-3 font-[Manrope] text-sm outline-none focus:border-black transition-colors pr-12"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setShowSecret(!showSecret),
										className: "absolute right-3 top-1/2 -translate-y-1/2 text-[#7c839b] hover:text-black transition-colors",
										children: showSecret ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVisibilityOff, { className: "text-lg" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVisibility, { className: "text-lg" })
									})]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
									children: "Verified Merchant Domain"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: verifiedDomain,
									onChange: (e) => setVerifiedDomain(e.target.value),
									placeholder: "yourstore.prigidcommerce.com",
									className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-3 font-[Manrope] text-sm outline-none focus:border-black transition-colors"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-4 border-t border-[#f0f2ff] space-y-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVerified, { className: "text-xl text-[#006c49]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] font-bold text-black",
												children: "Rich Product Pins"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-[Manrope] text-[#7c839b]",
												children: "Include live price tag, stock status, and title metadata on every pinned photo"
											})] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: richPins,
											onChange: (e) => setRichPins(e.target.checked),
											className: "w-4 h-4 accent-black rounded cursor-pointer"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCollections, { className: "text-xl text-[#006c49]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] font-bold text-black",
												children: "Seasonal Lookbook Boards"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-[Manrope] text-[#7c839b]",
												children: "Automatically generate curated category boards matching boutique collections"
											})] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: autoBoards,
											onChange: (e) => setAutoBoards(e.target.checked),
											className: "w-4 h-4 accent-black rounded cursor-pointer"
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f2ff]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => syncMutation.mutate(),
										disabled: syncMutation.isPending || !isConnected,
										className: "px-5 py-2.5 border border-[#c6c6cd] rounded-lg text-xs font-[Manrope] font-bold uppercase tracking-wider hover:bg-[#f0f2ff] transition-all flex items-center gap-2 disabled:opacity-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: `text-base ${syncMutation.isPending ? "animate-spin" : ""}` }), syncMutation.isPending ? "Syncing Lookbooks…" : "Sync Pins to Boards"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => saveMutation.mutate(),
										disabled: saveMutation.isPending,
										className: "px-6 py-2.5 bg-black text-white rounded-lg text-xs font-[Manrope] font-bold uppercase tracking-wider hover:bg-[#006c49] transition-all flex items-center gap-2 shadow disabled:opacity-50",
										children: [saveMutation.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "animate-spin text-base" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSave, { className: "text-base" }), "Save Settings"]
									})]
								})
							]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "col-span-12 lg:col-span-5 space-y-6",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] p-6 space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "font-serif text-sm font-semibold flex items-center gap-2 text-black",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHelp, { className: "text-[#006c49] text-base" }), "Pinterest Verified Merchant"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3 text-xs font-[Manrope] text-[#45464d]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "leading-relaxed",
									children: [
										"Joining the ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Pinterest Verified Merchant Program" }),
										" awards your boutique profile a blue checkmark and gives your products exclusive shop tab placement."
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "p-3 bg-red-50 border border-red-100 rounded-lg text-[11px] text-red-900 leading-relaxed",
									children: "Rich Pins automatically scrape OpenGraph and Schema.org microdata from your live product pages to ensure pricing accuracy across all shared pins."
								})]
							})]
						})
					})]
				})
			]
		})
	});
}
export { AdminPinterestPage as default };

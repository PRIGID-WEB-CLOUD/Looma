import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Ir as require_react, Rt as MdKey, s as SiMeta } from "./vendor-icons-Ysi-2o-0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/components/WhatsAppTemplatePreview.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var DEFAULT_SAMPLE_PARAMS = {
	"1": "Alexander Vance",
	"2": "LX-90821",
	"3": "2,450.00",
	"4": "Cashmere Overcoat in Charcoal",
	"5": "https://luxe-boutique.com/orders/track",
	"6": "DHL Express",
	"7": "239012"
};
/**
* Parses WhatsApp formatting syntax (*bold*, _italics_, ```code```, {{1}} parameters, and URLs)
*/
function formatWhatsAppBody(body, customParams) {
	if (!body) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "text-slate-400 italic",
		children: "No message body provided"
	});
	const lines = body.replace(/\{\{(\d+)\}\}/g, (_match, pNum) => {
		return customParams[pNum] ?? DEFAULT_SAMPLE_PARAMS[pNum] ?? `{{${pNum}}}`;
	}).split("\n");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-1 text-[13px] leading-relaxed font-sans text-slate-800",
		children: lines.map((line, lIdx) => {
			if (!line.trim()) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-2" }, lIdx);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: parseInlineWhatsApp(line) }, lIdx);
		})
	});
}
function parseInlineWhatsApp(text) {
	const parts = [];
	let remaining = text;
	let keyIdx = 0;
	while (remaining.length > 0) {
		const boldMatch = remaining.match(/^([^*]*)\*([^*]+)\*(.*)$/);
		const italicMatch = remaining.match(/^([^_]*)_([^_]+)_(.*)$/);
		const codeMatch = remaining.match(/^(.*?)```([^`]+)```(.*)$/);
		const bPos = remaining.indexOf("*");
		const iPos = remaining.indexOf("_");
		const cPos = remaining.indexOf("```");
		let matchType = "none";
		let minPos = 1e400;
		if (bPos !== -1 && boldMatch && bPos < minPos) {
			minPos = bPos;
			matchType = "bold";
		}
		if (iPos !== -1 && italicMatch && iPos < minPos) {
			minPos = iPos;
			matchType = "italic";
		}
		if (cPos !== -1 && codeMatch && cPos < minPos) {
			minPos = cPos;
			matchType = "code";
		}
		if (matchType === "bold" && boldMatch) {
			const [, prefix, content, suffix] = boldMatch;
			if (prefix) parts.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: prefix }, keyIdx++));
			parts.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
				className: "font-bold text-slate-900",
				children: content
			}, keyIdx++));
			remaining = suffix;
		} else if (matchType === "italic" && italicMatch) {
			const [, prefix, content, suffix] = italicMatch;
			if (prefix) parts.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: prefix }, keyIdx++));
			parts.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", {
				className: "italic text-slate-700",
				children: content
			}, keyIdx++));
			remaining = suffix;
		} else if (matchType === "code" && codeMatch) {
			const [, prefix, content, suffix] = codeMatch;
			if (prefix) parts.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: prefix }, keyIdx++));
			parts.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
				className: "font-mono text-xs bg-slate-100 text-emerald-800 px-1.5 py-0.5 rounded border border-slate-200 font-bold",
				children: content
			}, keyIdx++));
			remaining = suffix;
		} else {
			parts.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: remaining }, keyIdx++));
			break;
		}
	}
	return parts;
}
function WhatsAppPhoneFrame({ template, customParams, onParamChange }) {
	const paramKeys = (0, import_react.useMemo)(() => {
		const matches = template.body.match(/\{\{(\d+)\}\}/g) || [];
		return Array.from(new Set(matches.map((m) => m.replace(/\D/g, "")))).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
	}, [template.body]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col items-center",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-[340px] h-[580px] bg-slate-900 rounded-[40px] p-3 shadow-[0px_25px_60px_rgba(15,23,42,0.35)] ring-1 ring-slate-800 relative flex flex-col overflow-hidden",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "absolute top-3 left-1/2 -translate-x-1/2 w-28 h-4 bg-black rounded-full z-30 flex items-center justify-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-2.5 h-2.5 rounded-full bg-slate-900 ring-1 ring-slate-800" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-1.5 h-1.5 rounded-full bg-blue-900/40" })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "w-full h-full bg-[#efeae2] rounded-[32px] overflow-hidden flex flex-col relative z-20",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-[#075e54] text-white px-5 pt-3 pb-1 flex justify-between items-center text-[10px] font-semibold tracking-tight",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "9:41" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 text-[11px]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-xs",
									children: "signal_cellular_4_bar"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-xs",
									children: "wifi"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-xs",
									children: "battery_full"
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-[#075e54] text-white px-3 py-2 flex items-center justify-between shadow-md",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-sm cursor-pointer opacity-80",
									children: "arrow_back"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-8 h-8 rounded-full bg-slate-900 text-[#C5A880] border border-[#C5A880]/40 flex items-center justify-center font-serif text-[10px] font-bold tracking-widest shadow-inner",
										children: "VIP"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-[#25D366] rounded-full border border-[#075e54] flex items-center justify-center",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-[8px] text-white font-bold",
											children: "check"
										})
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-xs leading-tight",
										children: "Store Concierge"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-[12px] text-[#25D366]",
										children: "verified"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[9px] text-emerald-100/80 leading-none",
									children: "Official Business Account"
								})] })
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-emerald-100/90",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-base cursor-pointer",
									children: "videocam"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-base cursor-pointer",
									children: "call"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-base cursor-pointer",
									children: "more_vert"
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 p-3 overflow-y-auto flex flex-col justify-start relative",
						style: {
							backgroundImage: "radial-gradient(#d5cebe 1px, transparent 1px), radial-gradient(#d5cebe 1px, #efeae2 1px)",
							backgroundSize: "20px 20px",
							backgroundPosition: "0 0, 10px 10px"
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "self-center bg-[#ffeecd] border border-[#f5d796] text-[#715413] text-[9px] font-medium px-3 py-1 rounded-lg text-center max-w-[260px] shadow-sm mb-3",
								children: "🔒 Messages and calls are end-to-end encrypted. No one outside of this chat can read or listen to them."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "self-center bg-white/80 backdrop-blur-sm border border-slate-200 text-slate-600 text-[9px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full mb-3 shadow-xs",
								children: [template.category || "Utility", " Template · Meta Approved Standard"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "self-start max-w-[280px] bg-white rounded-lg rounded-tl-none p-3 shadow-[0px_1px_3px_rgba(0,0,0,0.12)] relative border-l-4 border-[#006c49]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between items-center mb-1.5 pb-1 border-b border-slate-100 text-[9px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold text-[#006c49] uppercase tracking-wider",
											children: template.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-400 font-mono",
											children: template.language ? template.language.toUpperCase() : "EN"
										})]
									}),
									formatWhatsAppBody(template.body, customParams),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-end gap-1 mt-2 text-[9px] text-slate-400",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "10:42 AM" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[#34B7F1] font-bold text-[10px]",
											children: "✓✓"
										})]
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-[#f0f0f0] p-2 flex items-center gap-2 border-t border-slate-200",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-slate-500 text-lg",
								children: "mood"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex-1 bg-white rounded-full px-3 py-1 text-xs text-slate-400 font-sans",
								children: "Type a message"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-7 h-7 rounded-full bg-[#008469] flex items-center justify-center text-white",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-sm",
									children: "mic"
								})
							})
						]
					})
				]
			})]
		}), paramKeys.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-[340px] mt-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between mb-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "font-bold uppercase tracking-wider text-[10px] text-slate-600 flex items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-xs text-[#006c49]",
						children: "tune"
					}), " Dynamic Parameters"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-[9px] text-slate-400 font-mono",
					children: [paramKeys.length, " variable(s)"]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-2",
				children: paramKeys.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 shrink-0",
						children: `{{${k}}}`
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: customParams[k] ?? DEFAULT_SAMPLE_PARAMS[k] ?? "",
						onChange: (e) => onParamChange?.(k, e.target.value),
						placeholder: `Value for {{${k}}}…`,
						className: "flex-1 bg-white border border-slate-200 rounded px-2 py-1 text-xs font-sans outline-none focus:border-[#006c49]"
					})]
				}, k))
			})]
		})]
	});
}
function WhatsAppTemplatePreviewModal({ template, onClose, onSubmitToMeta }) {
	const [customParams, setCustomParams] = (0, import_react.useState)({});
	const [copied, setCopied] = (0, import_react.useState)(false);
	const handleParamChange = (key, val) => {
		setCustomParams((prev) => ({
			...prev,
			[key]: val
		}));
	};
	const handleCopyPreview = () => {
		let replaced = template.body.replace(/\{\{(\d+)\}\}/g, (_m, pNum) => {
			return customParams[pNum] ?? DEFAULT_SAMPLE_PARAMS[pNum] ?? `{{${pNum}}}`;
		});
		navigator.clipboard.writeText(replaced).catch(() => {});
		setCopied(true);
		setTimeout(() => setCopied(false), 2e3);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 relative border border-slate-100 max-h-[90vh] flex flex-col",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between pb-4 border-b border-slate-100 mb-6 shrink-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#006c49]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined",
							children: "chat"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-serif text-lg font-bold text-slate-900",
							children: template.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600",
							children: template.category
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 font-sans",
						children: "Meta WhatsApp Business Cloud API Formatted Preview"
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: onClose,
					className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-lg",
						children: "close"
					})
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 overflow-y-auto pr-1 flex flex-col md:flex-row items-center md:items-start justify-center gap-8 py-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppPhoneFrame, {
					template,
					customParams,
					onParamChange: handleParamChange
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 space-y-5 max-w-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
								className: "font-serif font-bold text-sm text-slate-900 flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-emerald-700 text-base",
									children: "verified"
								}), "Formatting Guidelines"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
								className: "text-xs text-slate-600 space-y-1.5 list-disc pl-4 font-sans leading-relaxed",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-slate-800",
										children: "*bold*"
									}), " converts to bold display text."] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-slate-800",
										children: "_italics_"
									}), " renders styled typography."] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-slate-800",
										children: "```monospace```"
									}), " formats security codes."] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										"Placeholders like ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-800 font-mono",
											children: "{{1}}"
										}),
										" map to dynamic variables."
									] })
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 bg-emerald-50/60 rounded-xl border border-emerald-100 space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs font-bold text-[#006c49] flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-sm",
									children: "info"
								}), " Meta Approval Policy"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-emerald-900/80 leading-relaxed",
								children: "Meta standard templates are usually approved within 15–30 minutes. Once approved, the status turns green."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5 pt-2",
							children: [
								onSubmitToMeta && template.status === "Pending" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => {
										onSubmitToMeta(template);
										onClose?.();
									},
									className: "w-full py-3 bg-[#006c49] text-white font-bold text-xs uppercase tracking-widest hover:bg-black transition-colors rounded-xl shadow-sm flex items-center justify-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-sm",
										children: "send"
									}), " Submit to Meta"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: handleCopyPreview,
									className: "w-full py-2.5 border border-slate-200 font-bold text-xs uppercase tracking-widest text-slate-700 hover:bg-slate-50 transition-colors rounded-xl flex items-center justify-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-sm",
										children: copied ? "check" : "content_copy"
									}), copied ? "Copied!" : "Copy Formatted Text"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: onClose,
									className: "w-full py-2 text-xs font-bold text-slate-400 hover:text-slate-700 uppercase tracking-widest transition-colors",
									children: "Close Preview"
								})
							]
						})
					]
				})]
			})]
		})
	});
}
// commerce/artifacts/luxe-boutique-admin/src/data/prebuiltTemplates.ts
var getLiveOrigin = () => {
	if (typeof window !== "undefined" && window.location && window.location.origin) return window.location.origin;
	return "https://prigidcommerce.com";
};
var PREBUILT_WHATSAPP_TEMPLATES = [
	{
		id: "luxe_order_confirmed_v1",
		name: "luxe_order_confirmed_v1",
		title: "Order Confirmation",
		category: "Utility",
		audience: "Customer",
		tag: "Transactional",
		description: "Sent immediately after payment to confirm items, amount, and atelier packaging.",
		body: "*[LUXE BOUTIQUE | ORDER CONFIRMED]*\n\nDear *{{1}}*,\n\nThank you for acquiring with LUXE BOUTIQUE. Your order *#{{2}}* totaling *${{3}}* has been registered.\n\n*Selections:* {{4}}\n*Estimated Delivery:* {{5}}\n\nOur ateliers are preparing your pieces with signature luxury packaging.\n\n_LUXE BOUTIQUE Private Client Services_",
		defaultVariables: {
			"1": "Alexander Vance",
			"2": "LX-90821",
			"3": "2,450.00",
			"4": "Cashmere Overcoat in Charcoal",
			"5": "3-5 Business Days (White Glove)"
		},
		tips: "Classified as Utility by Meta. Always auto-approved within seconds."
	},
	{
		id: "luxe_order_delivery_ready",
		name: "luxe_order_delivery_ready",
		title: "Ready for Delivery",
		category: "Utility",
		audience: "Customer",
		tag: "Delivery",
		description: "Alerts the customer that their package has arrived in their area and courier is out.",
		body: "*LUXE BOUTIQUE | ORDER UPDATE*\n\nHello *{{1}}*,\n\nGreat news! Your order *#{{2}}* is ready for delivery.\n\n*Order Total:* {{3}}\n*Delivery Address:* {{4}}\n\nOur delivery team will contact you shortly prior to drop-off.\n\nThank you for shopping with LUXE BOUTIQUE.",
		defaultVariables: {
			"1": "Elena Rostova",
			"2": "LX-84920",
			"3": "$1,450.00",
			"4": "450 Park Avenue, Suite 18B, New York, NY"
		},
		tips: "Clear utility context. Excellent for immediate courier coordination."
	},
	{
		id: "luxe_order_dispatched_track",
		name: "luxe_order_dispatched_track",
		title: "Courier Dispatch & Tracking",
		category: "Utility",
		audience: "Customer",
		tag: "Fulfillment",
		description: "Provides white-glove courier name, airway bill number, and live tracking.",
		body: "*[LUXE BOUTIQUE | DISPATCHED]*\n\nDear *{{1}}*,\n\nYour order *#{{2}}* has departed our central atelier.\n\n*Courier:* {{3}}\n*Tracking Number:* *{{4}}*\n*Track Link:* {{5}}\n\nYour courier requires a signature upon arrival.",
		defaultVariables: {
			"1": "Sophia Loren",
			"2": "LX-77219",
			"3": "DHL Express White-Glove",
			"4": "DHL-9842019482",
			"5": `${getLiveOrigin()}/orders/track`
		},
		tips: "Meta permits tracking URLs in Utility templates if tied to a confirmed order."
	},
	{
		id: "luxe_order_delivered_concierge",
		name: "luxe_order_delivered_concierge",
		title: "Delivery Completed & Concierge Care",
		category: "Utility",
		audience: "Customer",
		tag: "Post-Delivery",
		description: "Confirms handover and offers private alteration or personal styling advice.",
		body: "*[LUXE BOUTIQUE | DELIVERED]*\n\nDear *{{1}}*,\n\nYour shipment for order *#{{2}}* has been delivered.\n\nWe trust your new selections exceed expectations. If you desire private alteration assistance or styling recommendations, simply reply to this message to speak with your personal advisor.",
		defaultVariables: {
			"1": "Alexander Vance",
			"2": "LX-90821"
		},
		tips: "Fosters high-touch customer retention while retaining Utility status."
	},
	{
		id: "luxe_client_otp_verification",
		name: "luxe_client_otp_verification",
		title: "One-Time Password (OTP)",
		category: "Authentication",
		audience: "Customer",
		tag: "Security",
		description: "Meta official Authentication template for customer sign-in or checkout 2FA.",
		body: "*[LUXE BOUTIQUE | CLIENT VERIFICATION]*\n\nYour verification code is: *{{1}}*\n\nThis code is valid for 10 minutes. For your security, our salon advisors will never ask for this code.",
		defaultVariables: { "1": "849201" },
		tips: "Requires Meta Authentication category. Allows one-tap copy button in WhatsApp."
	},
	{
		id: "luxe_abandoned_bag_concierge",
		name: "luxe_abandoned_bag_concierge",
		title: "Private Bag Reservation (Abandoned Cart)",
		category: "Marketing",
		audience: "Customer",
		tag: "Retention",
		description: "Tactful, high-end reminder about items reserved in the customer's bag.",
		body: "*[LUXE BOUTIQUE | PRIVATE SELECTION]*\n\nDear *{{1}}*,\n\nWe noticed you left *{{2}}* in your private bag.\n\nAtelier availability is limited to maintain exclusivity. We have reserved your pieces for the next *24 hours*.\n\nComplete your acquisition here: {{3}}",
		defaultVariables: {
			"1": "Isabella Rossi",
			"2": "Silk Trench Coat (Size M)",
			"3": `${getLiveOrigin()}/cart`
		},
		tips: "Category must be Marketing. Excellent for automated recovery journeys."
	},
	{
		id: "luxe_vip_welcome_concierge",
		name: "luxe_vip_welcome_concierge",
		title: "VIP Concierge Welcome",
		category: "Marketing",
		audience: "Customer",
		tag: "Onboarding",
		description: "Welcome greeting sent upon client account registration or newsletter opt-in.",
		body: "*[LUXE BOUTIQUE | PRIVATE SALON]*\n\nDear *{{1}}*,\n\nWelcome to LUXE BOUTIQUE. Your private client profile is active.\n\nEnjoy complimentary express shipping on all acquisitions, preview access to seasonal capsule drops, and a direct line to our styling atelier.\n\nExplore current collection: {{2}}",
		defaultVariables: {
			"1": "Julian Sterling",
			"2": `${getLiveOrigin()}/catalog?filter=new`
		},
		tips: "Warm, luxury tone that introduces concierge messaging to new buyers."
	},
	{
		id: "luxe_restock_exclusive_alert",
		name: "luxe_restock_exclusive_alert",
		title: "Waitlist Restock Notice",
		category: "Marketing",
		audience: "Customer",
		tag: "Catalog",
		description: "Exclusive notice sent to waitlist customers when an item returns to inventory.",
		body: "*[LUXE BOUTIQUE | EXCLUSIVE ALLOCATION]*\n\nDear *{{1}}*,\n\nThe piece you requested — *{{2}}* — has just arrived from our European ateliers.\n\nAs a waitlisted client, your reservation is held for the next 4 hours prior to public release.\n\nReserve now: {{3}}",
		defaultVariables: {
			"1": "Camilla Dupont",
			"2": "Hand-stitched Calfskin Tote in Cognac",
			"3": `${getLiveOrigin()}/catalog`
		},
		tips: "Drives urgent conversions through scarcity and VIP early access."
	},
	{
		id: "luxe_admin_vip_order_alert",
		name: "luxe_admin_vip_order_alert",
		title: "VIP Order Operations Alert",
		category: "Utility",
		audience: "Admin",
		tag: "Operations",
		description: "Alerts store managers and fulfillment teams when a high-value order is placed.",
		body: "*[ADMIN ALERT | HIGH-VALUE ORDER]*\n\n*Order:* #*{{1}}*\n*Client:* {{2}}\n*Total:* *${{3}}*\n*Items:* {{4}}\n\n*Action Required:* Assign to white-glove packaging desk.\nDashboard: {{5}}",
		defaultVariables: {
			"1": "LX-90821",
			"2": "Lady Victoria Cavendish",
			"3": "4,890.00",
			"4": "Italian Silk Gown, Diamond Brooch",
			"5": `${getLiveOrigin()}/seller/orders`
		},
		tips: "Can be dispatched to staff WhatsApp numbers for instant operational responsiveness."
	},
	{
		id: "luxe_admin_low_stock_alert",
		name: "luxe_admin_low_stock_alert",
		title: "Low Stock / Depletion Warning",
		category: "Utility",
		audience: "Admin",
		tag: "Inventory",
		description: "Notifies inventory supervisors when stock hits the critical minimum threshold.",
		body: "*[ADMIN ALERT | LOW INVENTORY]*\n\nItem: *{{1}}* (SKU: `{{2}}`)\nCurrent Stock: *{{3}} units left*.\nThreshold: {{4}} units.\n\nPlease initiate atelier re-order or adjust online allocation.",
		defaultVariables: {
			"1": "Cashmere Knit Scarf (Oatmeal)",
			"2": "SKU-CK-OAT-01",
			"3": "2",
			"4": "5"
		},
		tips: "Utility notification to keep store managers ahead of stockouts."
	}
];
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminWhatsAppPage.tsx
var statusStyle = {
	Approved: "bg-[#6cf8bb] text-[#00714d]",
	Pending: "bg-amber-100 text-amber-700",
	Rejected: "bg-red-100 text-red-600"
};
var categoryStyle = {
	Marketing: "bg-blue-50 text-blue-700",
	Utility: "bg-slate-100 text-slate-600",
	Authentication: "bg-purple-50 text-purple-700"
};
function AdminWhatsAppPage() {
	const [activeTab, setActiveTab] = (0, import_react.useState)("credentials");
	const [templates, setTemplates] = (0, import_react.useState)([]);
	const [journeys, setJourneys] = (0, import_react.useState)([]);
	const [optinSettings, setOptinSettings] = (0, import_react.useState)(null);
	const [whatsappStats, setWhatsappStats] = (0, import_react.useState)({
		total: 0,
		active: 0,
		optedOut: 0
	});
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [copyState, setCopyState] = (0, import_react.useState)({});
	const [syncing, setSyncing] = (0, import_react.useState)(false);
	const [syncDone, setSyncDone] = (0, import_react.useState)(false);
	const [webhookConfigured, setWebhookConfigured] = (0, import_react.useState)(false);
	const [toast, setToast] = (0, import_react.useState)(null);
	const [waCreds, setWaCreds] = (0, import_react.useState)({});
	const [credsDirty, setCredsDirty] = (0, import_react.useState)({});
	const [credsSaving, setCredsSaving] = (0, import_react.useState)(false);
	const [showSecret, setShowSecret] = (0, import_react.useState)({});
	const [testingConn, setTestingConn] = (0, import_react.useState)(false);
	const [testResult, setTestResult] = (0, import_react.useState)(null);
	const [metaStatus, setMetaStatus] = (0, import_react.useState)(null);
	const WA_CRED_FIELDS = [
		{
			key: "phone_number_id",
			label: "Cloud API Phone Number ID",
			isSecret: false,
			hint: "WhatsApp Business Platform → Phone Numbers → Phone Number ID"
		},
		{
			key: "waba_id",
			label: "WhatsApp Business Account ID",
			isSecret: false,
			hint: "Meta Business Manager → WhatsApp Accounts → Account ID"
		},
		{
			key: "system_access_token",
			label: "System Access Token",
			isSecret: true,
			hint: "Meta Business Manager → System Users → Generate Token (never expiring recommended)"
		},
		{
			key: "webhook_verify_token",
			label: "Webhook Verify Token",
			isSecret: true,
			hint: "A secret string you choose. Enter the same value when configuring your webhook in Meta."
		}
	];
	const [testPhone, setTestPhone] = (0, import_react.useState)("");
	const [testTemplate, setTestTemplate] = (0, import_react.useState)("");
	const [sendingTest, setSendingTest] = (0, import_react.useState)(false);
	const [phoneInfo, setPhoneInfo] = (0, import_react.useState)(null);
	const [loadingPhoneInfo, setLoadingPhoneInfo] = (0, import_react.useState)(false);
	const [reqCodeMethod, setReqCodeMethod] = (0, import_react.useState)("SMS");
	const [requestingCode, setRequestingCode] = (0, import_react.useState)(false);
	const [requestCodeResult, setRequestCodeResult] = (0, import_react.useState)(null);
	const [verifyCodeVal, setVerifyCodeVal] = (0, import_react.useState)("");
	const [verifyingCode, setVerifyingCode] = (0, import_react.useState)(false);
	const [verifyCodeResult, setVerifyCodeResult] = (0, import_react.useState)(null);
	const [regPinVal, setRegPinVal] = (0, import_react.useState)("");
	const [registeringPhone, setRegisteringPhone] = (0, import_react.useState)(false);
	const [registerResult, setRegisterResult] = (0, import_react.useState)(null);
	const [showNewTemplate, setShowNewTemplate] = (0, import_react.useState)(false);
	const [showPrebuiltGallery, setShowPrebuiltGallery] = (0, import_react.useState)(false);
	const [prebuiltFilter, setPrebuiltFilter] = (0, import_react.useState)("ALL");
	const [selectedPrebuilt, setSelectedPrebuilt] = (0, import_react.useState)(null);
	const [newTplName, setNewTplName] = (0, import_react.useState)("");
	const [newTplBody, setNewTplBody] = (0, import_react.useState)("");
	const [newTplCategory, setNewTplCategory] = (0, import_react.useState)("Marketing");
	const [previewModalTemplate, setPreviewModalTemplate] = (0, import_react.useState)(null);
	const [syncingTemplates, setSyncingTemplates] = (0, import_react.useState)(false);
	const [submittingTpl, setSubmittingTpl] = (0, import_react.useState)(false);
	const [savingOptin, setSavingOptin] = (0, import_react.useState)(false);
	const [localOptin, setLocalOptin] = (0, import_react.useState)(null);
	const showToast = (msg) => {
		setToast(msg);
		setTimeout(() => setToast(null), 2500);
	};
	const fetchPhoneInfo = (0, import_react.useCallback)(async () => {
		setLoadingPhoneInfo(true);
		try {
			const res = await fetch("/api/whatsapp/phone-info");
			if (res.ok) {
				const data = await res.json();
				setPhoneInfo(data);
			} else {
				const err = await res.json().catch(() => ({}));
				setPhoneInfo({ error: err.error ?? "Failed to fetch phone info" });
			}
		} catch (e) {
			setPhoneInfo({ error: String(e) });
		} finally {
			setLoadingPhoneInfo(false);
		}
	}, []);
	const loadAll = (0, import_react.useCallback)(async () => {
		const [tRes, jRes, oRes, credRes, statsRes, metaRes] = await Promise.all([
			fetch("/api/whatsapp/templates"),
			fetch("/api/whatsapp/journeys"),
			fetch("/api/whatsapp/optin"),
			fetch("/api/channels/credentials/whatsapp"),
			fetch("/api/whatsapp/stats"),
			fetch("/api/channels/meta/status").catch(() => null)
		]);
		if (tRes.ok) {
			const data = await tRes.json();
			setTemplates(data);
			if (data.length) setTestTemplate(data.find((t) => t.status === "Approved")?.id ?? data[0].id);
		}
		if (jRes.ok) setJourneys(await jRes.json());
		if (oRes.ok) {
			const s = await oRes.json();
			setOptinSettings(s);
			setLocalOptin(s);
		}
		if (credRes.ok) {
			const d = await credRes.json();
			setWaCreds(d);
			setCredsDirty(d);
		}
		if (statsRes.ok) setWhatsappStats(await statsRes.json());
		if (metaRes && metaRes.ok) {
			const m = await metaRes.json();
			setMetaStatus(m);
		}
		await fetchPhoneInfo();
		setLoading(false);
	}, [fetchPhoneInfo]);
	(0, import_react.useEffect)(() => {
		loadAll();
	}, [loadAll]);
	const toggleJourney = async (j) => {
		setJourneys((p) => p.map((x) => x.journeyId === j.journeyId ? {
			...x,
			active: !x.active
		} : x));
		await fetch(`/api/whatsapp/journeys/${j.journeyId}`, {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ active: !j.active })
		});
		showToast(`${j.title} journey ${j.active ? "paused" : "activated"}.`);
	};
	const syncTemplatesFromWhatsApp = async (quiet = false) => {
		setSyncingTemplates(true);
		try {
			const res = await fetch("/api/whatsapp/templates/sync", { method: "POST" });
			const data = await res.json();
			if (res.ok && data.templates) {
				setTemplates(data.templates);
				if (!quiet) showToast(`Synced ${data.count} templates directly from WhatsApp Cloud API.`);
			} else if (!quiet) showToast(data.error || "Failed to sync templates from WhatsApp.");
		} catch {
			if (!quiet) showToast("Network error syncing templates.");
		} finally {
			setSyncingTemplates(false);
		}
	};
	const handleApplyPrebuilt = (blueprint) => {
		setSelectedPrebuilt(blueprint);
		setNewTplName(blueprint.name);
		setNewTplCategory(blueprint.category);
		setNewTplBody(blueprint.body);
		setShowNewTemplate(true);
		showToast(`Loaded "${blueprint.title}". Customize and submit directly to WhatsApp.`);
	};
	const submitNewTemplate = async () => {
		if (!newTplName.trim() || !newTplBody.trim()) {
			showToast("Name and body are required.");
			return;
		}
		setSubmittingTpl(true);
		try {
			const res = await fetch("/api/whatsapp/templates", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					name: newTplName,
					category: newTplCategory,
					body: newTplBody,
					language: "en_US"
				})
			});
			const data = await res.json();
			if (res.ok) {
				const tRes = await fetch("/api/whatsapp/templates");
				if (tRes.ok) {
					const freshList = await tRes.json();
					setTemplates(freshList);
				} else if (data.id) setTemplates((p) => {
					return p.some((x) => x.name === data.name || x.id === data.id) ? p.map((x) => x.name === data.name || x.id === data.id ? data : x) : [data, ...p];
				});
				setNewTplName("");
				setNewTplBody("");
				setShowNewTemplate(false);
				showToast(data.fromWhatsApp ? `Template "${data.name}" submitted & synced directly from WhatsApp!` : "Template created.");
			} else showToast(data.error ?? "Failed to create template on WhatsApp.");
		} catch {
			showToast("Network error creating template.");
		} finally {
			setSubmittingTpl(false);
		}
	};
	const deleteTemplate = async (t) => {
		setTemplates((p) => p.filter((x) => x.id !== t.id));
		await fetch(`/api/whatsapp/templates/${t.id}`, { method: "DELETE" });
		showToast(`Template "${t.name}" deleted.`);
	};
	const [testMessageText, setTestMessageText] = (0, import_react.useState)("Hello from LUXE BOUTIQUE! 👋");
	const [sendResult, setSendResult] = (0, import_react.useState)(null);
	const sendTestMessage = async () => {
		if (!testPhone.trim()) {
			showToast("Enter a phone number first.");
			return;
		}
		const missing = ["phone_number_id", "system_access_token"].filter((k) => !waCreds[k] || !waCreds[k].trim());
		if (missing.length > 0) {
			showToast(`Missing credentials: ${missing.join(", ")}. Add them in API Credentials first.`);
			setActiveTab("credentials");
			return;
		}
		setSendingTest(true);
		setSendResult(null);
		try {
			const res = await fetch("/api/whatsapp/messages/send", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({
					to: testPhone.replace(/\D/g, ""),
					text: testMessageText
				})
			});
			const d = await res.json();
			if (!res.ok) setSendResult({
				ok: false,
				msg: d.error ?? "Send failed"
			});
			else setSendResult({
				ok: true,
				msg: `Message sent! ID: ${d.result?.messages?.[0]?.id ?? "ok"}`
			});
		} catch {
			setSendResult({
				ok: false,
				msg: "Network error"
			});
		}
		setSendingTest(false);
	};
	const submitTemplateMeta = async (t) => {
		try {
			const r = await fetch(`/api/whatsapp/templates/${t.id}/submit`, {
				method: "POST",
				credentials: "include"
			});
			const d = await r.json();
			if (!r.ok) showToast(d.error ?? "Submission failed");
			else {
				const tRes = await fetch("/api/whatsapp/templates");
				if (tRes.ok) setTemplates(await tRes.json());
				else setTemplates((p) => p.map((x) => x.id === t.id ? {
					...x,
					status: "Pending"
				} : x));
				showToast(`"${t.name}" submitted to Meta & synced from WhatsApp.`);
			}
		} catch {
			showToast("Network error");
		}
	};
	const saveOptinSettings = async () => {
		if (!localOptin) return;
		setSavingOptin(true);
		const res = await fetch("/api/whatsapp/optin", {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(localOptin)
		});
		if (res.ok) setOptinSettings(await res.json());
		setSavingOptin(false);
		showToast("Opt-in/out settings saved.");
	};
	const testWaConn = async () => {
		setTestingConn(true);
		setTestResult(null);
		const res = await fetch("/api/channels/configs/whatsapp/test", { method: "POST" });
		if (res.ok) {
			setTestResult(await res.json());
			fetchPhoneInfo();
		}
		setTestingConn(false);
	};
	const configuredCredsCount = WA_CRED_FIELDS.filter((f) => !!waCreds[f.key]).length;
	const tabs = [
		{
			key: "credentials",
			label: "API Credentials",
			icon: "key"
		},
		{
			key: "templates",
			label: "Templates",
			icon: "description"
		},
		{
			key: "journeys",
			label: "Journeys",
			icon: "route"
		},
		{
			key: "optins",
			label: "Opt-in / Out",
			icon: "manage_accounts"
		}
	];
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex items-center justify-center min-h-screen",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "material-symbols-outlined animate-spin text-[#006c49] text-3xl",
				children: "refresh"
			})
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		sidebar: "channels",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-10 max-w-[1280px] mx-auto min-h-screen",
			children: [
				toast && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "fixed top-6 right-6 z-50 bg-black text-white px-6 py-3 rounded-lg shadow-2xl font-[Manrope] text-sm font-bold flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-[#6cf8bb] text-base",
						children: "check_circle"
					}), toast]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "mb-10",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between mb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							href: "/channels",
							className: "inline-flex items-center gap-1.5 text-[#7c839b] hover:text-[#006c49] transition-colors font-[Manrope] font-bold text-xs tracking-widest uppercase no-underline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-base",
								children: "arrow_back"
							}), " Channel Hub"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: "https://developers.facebook.com/docs/whatsapp",
							target: "_blank",
							rel: "noopener noreferrer",
							className: "inline-flex items-center gap-1.5 text-[#006c49] hover:text-[#005538] transition-colors font-[Manrope] font-bold text-xs tracking-widest uppercase no-underline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-base",
								children: "help"
							}), " Documentation"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-3xl sm:text-[40px] font-serif font-bold text-[#0b1c30] mb-2",
							children: "WhatsApp API Console"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-[Manrope] text-[16px] text-[#7c839b] max-w-2xl",
							children: "Configure your Cloud API credentials, manage message templates, automated journeys, and subscriber opt-in settings."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row items-start sm:items-center gap-3 self-start sm:self-auto",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								href: "/chat",
								className: "no-underline",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									className: "flex items-center gap-1.5 text-xs font-[Manrope] font-bold text-white bg-[#006c49] hover:bg-[#005a3c] px-4 py-2.5 rounded-lg transition-all shadow-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-sm",
										children: "chat"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open CRM Inbox" })]
								})
							}), configuredCredsCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 px-4 py-2.5 bg-emerald-50 border border-[#6cf8bb] rounded-lg",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-[#006c49] animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[#006c49] font-[Manrope] font-bold text-[11px] tracking-widest uppercase",
									children: "Configured"
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-lg",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-amber-500 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-amber-700 font-[Manrope] font-bold text-[11px] tracking-widest uppercase",
									children: "Not Configured"
								})]
							})]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 md:grid-cols-4 gap-4 mb-8",
					children: [
						{
							label: "Templates",
							value: templates.length,
							sub: `${templates.filter((t) => t.status === "Approved").length} approved`,
							icon: "description"
						},
						{
							label: "Journeys",
							value: journeys.length,
							sub: `${journeys.filter((j) => j.active).length} active`,
							icon: "route"
						},
						{
							label: "Opt-in",
							value: localOptin?.doubleOptin ? "On" : "Off",
							sub: localOptin?.optinKeyword ?? "not set",
							icon: "manage_accounts"
						},
						{
							label: "Credentials",
							value: configuredCredsCount,
							sub: `${WA_CRED_FIELDS.length} total`,
							icon: "key"
						}
					].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white p-4 rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between items-start mb-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#7c839b]",
									children: s.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-[#006c49] text-base",
									children: s.icon
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[22px] font-serif font-semibold",
								children: s.value
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-[#7c839b] font-[Manrope] mt-0.5",
								children: s.sub
							})
						]
					}, s.label))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex border-b border-slate-100 overflow-x-auto",
						children: tabs.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setActiveTab(t.key),
							className: `flex items-center gap-2 px-6 py-4 font-[Manrope] font-bold text-xs tracking-widest uppercase transition-colors whitespace-nowrap ${activeTab === t.key ? "border-b-2 border-[#006c49] text-[#006c49]" : "text-[#7c839b] hover:text-black"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-sm",
								children: t.icon
							}), t.label]
						}, t.key))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-8",
						children: [
							activeTab === "credentials" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-8",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-12 gap-8",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "col-span-12 lg:col-span-7 space-y-5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "font-serif text-[20px] font-semibold mb-1",
													children: "WhatsApp Cloud API Credentials"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm text-[#7c839b] font-[Manrope]",
													children: "Enter your credentials from Meta for Developers, or connect in 1 click via Meta Business Suite."
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `text-[10px] font-[Manrope] font-bold uppercase tracking-widest px-3 py-1 rounded-full border ${configuredCredsCount === WA_CRED_FIELDS.length ? "bg-[#6cf8bb] text-[#00714d] border-[#6cf8bb]" : "bg-amber-50 text-amber-700 border-amber-200"}`,
													children: [
														configuredCredsCount,
														"/",
														WA_CRED_FIELDS.length,
														" Configured"
													]
												})]
											}),
											metaStatus?.connected || waCreds.source === "meta_business" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-4",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-2xl text-[#0668E1] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-xs font-serif font-bold text-emerald-900 flex items-center gap-1.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-sm text-emerald-600",
															children: "check_circle"
														}), "Auto-Configured via Meta Business Suite"]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] font-[Manrope] text-emerald-700 mt-0.5",
														children: "This WhatsApp account was auto-discovered from your Meta Business Suite login. Manual token entry is not required."
													})] })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													href: "/channels/meta-business",
													className: "px-3 py-1 bg-white border border-emerald-300 text-emerald-800 text-xs font-bold rounded-lg no-underline hover:bg-emerald-100 whitespace-nowrap",
													children: "Manage Suite"
												})]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 bg-[#eff4ff] border border-blue-200 rounded-xl flex items-center justify-between gap-4",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-2xl text-[#0668E1] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-serif font-bold text-[#0b1c30]",
														children: "Don't want to copy and paste API tokens manually?"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] font-[Manrope] text-[#7c839b] mt-0.5",
														children: "Use Meta Business Suite Login to auto-link your WhatsApp Business Account in 1 click."
													})] })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													href: "/channels/meta-business",
													className: "px-3.5 py-1.5 bg-[#0668E1] hover:bg-blue-700 text-white font-[Manrope] font-bold text-xs rounded-lg transition-colors whitespace-nowrap no-underline",
													children: "Connect Meta Business"
												})]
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
														children: "Manual entry of WhatsApp API credentials is disabled in this environment."
													})] })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
													className: "space-y-2 text-xs font-[Manrope] text-slate-600 list-disc list-inside",
													children: WA_CRED_FIELDS.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-bold text-slate-800",
														children: f.label
													}) }, f.key))
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex gap-3 pt-1",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: testWaConn,
													disabled: testingConn,
													className: "px-6 py-3 border border-slate-200 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:border-[#006c49] hover:text-[#006c49] disabled:opacity-60 transition-colors rounded-lg flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `material-symbols-outlined text-sm ${testingConn ? "animate-spin" : ""}`,
														children: testingConn ? "refresh" : "wifi_tethering"
													}), testingConn ? "Testing…" : "Test Connection"]
												})
											}),
											testResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: `p-4 rounded-xl border flex items-center gap-3 font-[Manrope] text-sm font-bold ${testResult.pass ? "bg-[#f0faf6] border-[#c3eed8] text-[#006c49]" : "bg-red-50 border-red-200 text-red-600"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-base",
													children: testResult.pass ? "check_circle" : "error"
												}), testResult.pass ? `Connection successful — ${testResult.latency}ms latency` : "Connection failed — check your credentials and try again."]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-5 bg-[#f8f9ff] rounded-xl border border-slate-100",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
													className: "font-serif font-semibold mb-3 flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-[#006c49] text-base",
														children: "send"
													}), "Template Coverage"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-sm text-[#7c839b] font-[Manrope]",
													children: [templates.length, " templates loaded"]
												})]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "col-span-12 lg:col-span-5 space-y-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-5 bg-[#f8f9ff] rounded-xl border border-slate-100 space-y-4",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
															className: "font-serif font-semibold flex items-center gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-[#006c49] text-base",
																children: "send"
															}), "Send Live Message"]
														}), phoneInfo?.status && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: `text-[9px] font-[Manrope] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${phoneInfo.status === "CONNECTED" ? "bg-[#6cf8bb] text-[#00714d] border-[#6cf8bb]" : "bg-amber-100 text-amber-800 border-amber-300"}`,
															children: ["Sender: ", phoneInfo.status]
														})]
													}),
													phoneInfo?.status === "DISCONNECTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs font-[Manrope] text-amber-800",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-1.5 font-bold text-amber-900 mb-0.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-sm text-amber-700",
																children: "warning"
															}), "Sender is DISCONNECTED"]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-[11px] leading-relaxed",
															children: [
																"Meta blocks live dispatch with error ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "#133010" }),
																" until sender (",
																phoneInfo?.display_phone_number || "+233 53 767 5948",
																") completes 2-step verification above."
															]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-3",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d] block mb-1",
																children: "Recipient Phone Number (with country code)"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																value: testPhone,
																onChange: (e) => setTestPhone(e.target.value),
																placeholder: "+233550354548",
																className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-[Manrope] outline-none focus:border-[#006c49] font-mono"
															})] }),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d] block mb-1",
																children: "Message"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
																value: testMessageText,
																onChange: (e) => setTestMessageText(e.target.value),
																rows: 3,
																className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-[Manrope] outline-none focus:border-[#006c49] resize-none"
															})] }),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																onClick: sendTestMessage,
																disabled: sendingTest,
																className: "w-full py-2.5 bg-[#006c49] text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-black disabled:opacity-60 transition-colors rounded-lg flex items-center justify-center gap-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: `material-symbols-outlined text-sm ${sendingTest ? "animate-spin" : ""}`,
																	children: sendingTest ? "refresh" : "send"
																}), sendingTest ? "Sending…" : "Send Message Now"]
															}),
															sendResult && (sendResult.msg.includes("133010") || sendResult.msg.includes("not registered") ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "p-3.5 bg-red-50 border border-red-200 rounded-xl space-y-1.5",
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																		className: "text-xs font-bold text-red-700 font-[Manrope] flex items-center gap-1.5",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "material-symbols-outlined text-sm",
																			children: "error"
																		}), "Meta Error #133010: Account Not Registered"]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																		className: "text-[11px] text-red-700 font-[Manrope] leading-relaxed",
																		children: [
																			"Meta Cloud API rejected this message because the sender number (",
																			phoneInfo?.display_phone_number || "+233 53 767 5948",
																			") is not yet verified or registered with a two-step PIN."
																		]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																		className: "text-[11px] text-red-800 font-[Manrope] font-semibold mt-1",
																		children: [
																			"👉 Use the 3-step ",
																			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Phone Activation" }),
																			" card above to request the OTP code and register your 6-digit PIN."
																		]
																	})
																]
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: `p-3 rounded-xl text-xs font-[Manrope] font-semibold border ${sendResult.ok ? "bg-[#f0faf6] text-[#006c49] border-[#c3eed8]" : "bg-red-50 text-red-600 border-red-200"}`,
																children: sendResult.msg
															}))
														]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-5 bg-[#f8f9ff] rounded-xl border border-slate-100 space-y-3",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
														className: "font-serif font-semibold flex items-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-[#006c49] text-base",
															children: "webhook"
														}), "WhatsApp Cloud Webhook URL"]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-[#7c839b] font-[Manrope]",
														children: "Register this Webhook URL in your Meta App Dashboard > WhatsApp > Configuration to receive real-time incoming customer chats."
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-2 p-2.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "truncate select-all",
															children: [typeof window !== "undefined" ? window.location.origin : "", "/api/webhooks/whatsapp"]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: () => {
																if (typeof window !== "undefined") {
																	navigator.clipboard.writeText(`${window.location.origin}/api/webhooks/whatsapp`);
																	setToast("WhatsApp Webhook URL copied!");
																	setTimeout(() => setToast(null), 3e3);
																}
															},
															className: "px-2.5 py-1 bg-[#006c49] text-white rounded font-[Manrope] text-[10px] font-bold uppercase tracking-wider shrink-0 hover:bg-[#005a3c]",
															children: "Copy"
														})]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "bg-black text-white p-5 rounded-xl",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "font-serif font-semibold mb-2",
													children: "Template Status"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-white/60 text-sm font-[Manrope]",
													children: [
														templates.filter((t) => t.status === "Approved").length,
														" approved · ",
														templates.length,
														" total"
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "p-4 bg-amber-50 border border-amber-100 rounded-xl",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-xs font-[Manrope] text-amber-800 flex items-start gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-sm shrink-0 mt-0.5",
														children: "lock"
													}), "Credentials are stored in the database and never exposed in client-side code."]
												})
											})
										]
									})]
								})
							}),
							activeTab === "templates" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 mb-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-serif text-[20px] font-semibold",
											children: "Message Templates"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[10px] font-[Manrope] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-[#006c49] border border-emerald-200/80 flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-[#006c49] animate-pulse" }), "Live WhatsApp Sync"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm text-[#7c839b] font-[Manrope]",
										children: [
											templates.length,
											" templates · ",
											templates.filter((t) => t.status === "Approved").length,
											" approved · Synced with WhatsApp Cloud API"
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: () => setShowPrebuiltGallery((v) => !v),
												className: `px-4 py-2 border font-[Manrope] font-bold text-xs tracking-wider uppercase transition-all rounded-lg flex items-center gap-2 shadow-2xs ${showPrebuiltGallery ? "bg-[#006c49] text-white border-[#006c49]" : "bg-white hover:bg-emerald-50 text-[#006c49] border-emerald-300"}`,
												title: "Browse ready-to-publish customer and admin WhatsApp templates",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-sm",
													children: "auto_awesome"
												}), showPrebuiltGallery ? "Hide Pre-built Library" : "Browse Pre-built Library"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: () => syncTemplatesFromWhatsApp(false),
												disabled: syncingTemplates,
												className: "px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-[Manrope] font-bold text-xs tracking-wider uppercase transition-colors rounded-lg flex items-center gap-2 disabled:opacity-60 shadow-2xs",
												title: "Fetch live templates and approval status directly from WhatsApp Cloud API",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `material-symbols-outlined text-sm ${syncingTemplates ? "animate-spin text-[#006c49]" : "text-slate-500"}`,
													children: "sync"
												}), syncingTemplates ? "Syncing…" : "Sync from WhatsApp"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: () => {
													setShowNewTemplate((v) => !v);
													if (!showNewTemplate) setSelectedPrebuilt(null);
												},
												className: "px-5 py-2 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors rounded-lg flex items-center gap-2 shadow-2xs",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-sm",
														children: showNewTemplate ? "close" : "add"
													}),
													" ",
													showNewTemplate ? "Close Creator" : "New Custom Template"
												]
											})
										]
									})]
								}),
								showPrebuiltGallery && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-8 p-6 bg-gradient-to-br from-white to-emerald-50/40 rounded-2xl border border-emerald-200 shadow-sm space-y-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-emerald-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2 mb-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-[#006c49] text-xl",
													children: "library_books"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "font-serif font-bold text-lg text-slate-900",
													children: "Pre-Built Luxury & Operational Templates"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-[#006c49]",
													children: [PREBUILT_WHATSAPP_TEMPLATES.length, " Ready-to-Publish"]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-600 font-[Manrope]",
											children: "Select any pre-built template to inspect, customize wording or variables, and publish directly to Meta WhatsApp Cloud API with standard approval compliance."
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shrink-0",
											children: [
												"ALL",
												"Customer",
												"Admin"
											].map((filter) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => setPrebuiltFilter(filter),
												className: `px-3 py-1.5 rounded-lg text-xs font-[Manrope] font-bold tracking-wider transition-colors ${prebuiltFilter === filter ? "bg-[#006c49] text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"}`,
												children: filter === "ALL" ? "All Blueprints" : `${filter} Desk`
											}, filter))
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
										children: PREBUILT_WHATSAPP_TEMPLATES.filter((bp) => prebuiltFilter === "ALL" || bp.audience === prebuiltFilter).map((bp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-white border border-slate-200/80 hover:border-[#006c49] rounded-xl p-4 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-start justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `text-[9px] font-[Manrope] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${bp.audience === "Customer" ? "bg-blue-50 text-blue-700" : "bg-purple-50 text-purple-700"}`,
															children: bp.audience
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h5", {
															className: "font-serif font-bold text-slate-900 text-sm mt-1 group-hover:text-[#006c49] transition-colors",
															children: bp.title
														})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${categoryStyle[bp.category] ?? "bg-slate-100 text-slate-600"}`,
															children: bp.category
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-slate-500 font-[Manrope] line-clamp-2",
														children: bp.description
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs font-mono text-slate-700 line-clamp-3 whitespace-pre-wrap leading-relaxed",
														children: bp.body
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: () => setPreviewModalTemplate({
														id: bp.id,
														name: bp.name,
														category: bp.category,
														body: bp.body,
														status: "Draft Blueprint",
														language: "en_US",
														sentCount: 0
													}),
													className: "text-xs font-[Manrope] font-bold text-slate-600 hover:text-black flex items-center gap-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-sm",
														children: "visibility"
													}), "Preview"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: () => {
														handleApplyPrebuilt(bp);
														setShowPrebuiltGallery(false);
													},
													className: "px-3 py-1.5 bg-emerald-50 hover:bg-[#006c49] text-[#006c49] hover:text-white border border-emerald-300 hover:border-[#006c49] font-[Manrope] font-bold text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-xs",
														children: "edit_square"
													}), "Customize & Submit"]
												})]
											})]
										}, bp.id))
									})]
								}),
								showNewTemplate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-8 p-6 bg-[#f8f9ff] rounded-2xl border border-emerald-200/60 shadow-sm space-y-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between pb-3 border-b border-slate-200/60",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
												className: "font-serif font-bold text-lg text-slate-900",
												children: selectedPrebuilt ? `Customize: ${selectedPrebuilt.title}` : "Create New Template"
											}), selectedPrebuilt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 text-blue-800",
												children: [
													"Pre-Built Blueprint (",
													selectedPrebuilt.audience,
													")"
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500 font-[Manrope]",
											children: selectedPrebuilt ? selectedPrebuilt.description : "Create your WhatsApp Business template. When submitted, it registers directly with WhatsApp Cloud API and immediately fetches the live approved/pending template."
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: () => setShowPrebuiltGallery(true),
												className: "text-xs font-[Manrope] font-bold text-[#006c49] hover:text-black flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 transition-colors",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-xs",
													children: "auto_awesome"
												}), "Change Blueprint"]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-emerald-100 text-[#006c49] flex items-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-xs",
													children: "sync"
												}), " Live WhatsApp API Creation"]
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 lg:grid-cols-12 gap-8 items-start",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "lg:col-span-7 space-y-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid grid-cols-2 gap-4",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-1",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
																children: "Template Name"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																value: newTplName,
																onChange: (e) => setNewTplName(e.target.value),
																placeholder: "e.g. order_confirmation_v2",
																className: "w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-sm font-[Manrope] outline-none focus:border-[#006c49]"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "text-[10px] text-slate-400 font-mono",
																children: ["WhatsApp ID: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[#006c49] font-bold",
																	children: newTplName ? newTplName.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "") || "order_template" : "order_confirmation_v2"
																})]
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-1",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
																children: "Category"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
																value: newTplCategory,
																onChange: (e) => setNewTplCategory(e.target.value),
																className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-[Manrope] outline-none focus:border-[#006c49]",
																children: [
																	"Marketing",
																	"Utility",
																	"Authentication"
																].map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: c }, c))
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "text-[10px] text-slate-400 font-[Manrope]",
																children: ["Meta Language: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-semibold text-slate-600",
																	children: "English (en_US)"
																})]
															})
														]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "space-y-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex justify-between items-center",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
															children: "Message Body"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-[10px] text-slate-400 font-[Manrope]",
															children: ["Use *bold*, _italic_, ```code```, or ", "{{1}}"]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
														value: newTplBody,
														onChange: (e) => setNewTplBody(e.target.value),
														rows: 6,
														placeholder: "*[LUXE BOUTIQUE | ORDER CONFIRMED]*\nDear *{{1}}*,\nThank you for your order *#{{2}}* totaling *${{3}}*…",
														className: "w-full bg-white border border-slate-200 rounded-lg px-4 py-3 text-sm font-[Manrope] outline-none focus:border-[#006c49] resize-none"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-3 bg-white rounded-lg border border-slate-200/80 text-xs text-slate-600 space-y-1",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "font-bold text-slate-800 flex items-center gap-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-xs text-[#006c49]",
																children: "verified"
															}), " WhatsApp Cloud API Direct Sync:"]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] font-[Manrope]",
															children: "• Submitting automatically creates the template in your connected Meta WhatsApp Business Account (WABA)."
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] font-[Manrope]",
															children: "• The app immediately pulls and synchronizes the live template and approval status directly from WhatsApp."
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-[11px] font-[Manrope]",
															children: [
																"• Format shortcuts: ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
																	className: "bg-slate-100 text-slate-800 px-1 rounded",
																	children: "*bold*"
																}),
																", ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
																	className: "bg-slate-100 text-slate-800 px-1 rounded",
																	children: "_italic_"
																}),
																", ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
																	className: "bg-slate-100 text-slate-800 px-1 rounded",
																	children: "{{1}}"
																}),
																" for dynamic customer parameters."
															]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex gap-3 pt-2",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															onClick: submitNewTemplate,
															disabled: submittingTpl,
															className: "px-6 py-3 bg-[#006c49] text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-black transition-colors rounded-xl flex items-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `material-symbols-outlined text-sm ${submittingTpl ? "animate-spin" : ""}`,
																children: submittingTpl ? "sync" : "send"
															}), submittingTpl ? "Creating & Fetching from WhatsApp…" : "Create & Submit to WhatsApp"]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															onClick: () => setPreviewModalTemplate({
																id: "new-draft",
																name: newTplName || "new_template_draft",
																category: newTplCategory,
																body: newTplBody,
																status: "Draft",
																language: "en",
																sentCount: 0
															}),
															className: "px-5 py-3 border border-slate-200 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-slate-50 transition-colors rounded-xl flex items-center gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-sm",
																children: "fullscreen"
															}), " Fullscreen Preview"]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: () => setShowNewTemplate(false),
															className: "px-5 py-3 border border-slate-200 text-slate-500 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-slate-100 transition-colors rounded-xl",
															children: "Cancel"
														})
													]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "lg:col-span-5 flex flex-col items-center",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-xs",
													children: "smartphone"
												}), " Live WhatsApp Screen"]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppPhoneFrame, {
												template: {
													name: newTplName || "new_template_draft",
													category: newTplCategory,
													body: newTplBody || "*[STORE CONCIERGE | DRAFT PREVIEW]*\n_Private Client Services_\n\nDear *{{1}}*,\n\nYour order *#{{2}}* is confirmed.\n\n_Store Concierge Services_"
												},
												customParams: selectedPrebuilt?.defaultVariables ?? {}
											})]
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-4",
									children: templates.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-5 bg-white border border-slate-100 rounded-2xl shadow-xs hover:border-slate-200 transition-all",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-start justify-between mb-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3 flex-wrap",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "font-mono text-sm font-bold text-[#0b1c30] bg-slate-50 px-2 py-1 rounded border border-slate-100",
														children: t.name
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `text-[10px] font-[Manrope] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full ${categoryStyle[t.category] ?? "bg-slate-100 text-slate-600"}`,
														children: t.category
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `text-[10px] font-[Manrope] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full ${statusStyle[t.status] ?? "bg-slate-100 text-slate-500"}`,
														children: t.status
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 shrink-0",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: () => setPreviewModalTemplate(t),
														className: "flex items-center gap-1.5 text-[11px] font-[Manrope] font-bold uppercase tracking-wider px-3 py-1.5 bg-slate-50 hover:bg-[#006c49] text-slate-700 hover:text-white border border-slate-200 hover:border-[#006c49] rounded-lg transition-all",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-xs",
															children: "visibility"
														}), " Preview"]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-xs font-[Manrope] text-[#7c839b] px-2",
														children: [t.sentCount.toLocaleString(), " sent"]
													}),
													t.status === "Pending" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: () => submitTemplateMeta(t),
														className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest px-3 py-1.5 bg-[#006c49] text-white rounded-lg hover:bg-black transition-colors flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-xs",
															children: "send"
														}), " Submit to Meta"]
													}),
													t.status !== "Approved" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => deleteTemplate(t),
														className: "text-[#7c839b] hover:text-red-500 transition-colors ml-1 p-1",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-base",
															children: "delete"
														})
													})
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-[Manrope] text-[#45464d] bg-[#f8f9ff] rounded-xl px-4 py-3 border-l-3 border-[#006c49] whitespace-pre-wrap font-sans leading-relaxed",
											children: t.body
										})]
									}, t.id))
								})
							] }),
							activeTab === "journeys" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-between items-center mb-6",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-serif text-[20px] font-semibold mb-1",
									children: "Automated Customer Journeys"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm text-[#7c839b] font-[Manrope]",
									children: [
										journeys.filter((j) => j.active).length,
										"/",
										journeys.length,
										" journeys active — persisted to database"
									]
								})] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-5",
								children: journeys.map((j) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `p-6 rounded-xl border transition-all ${j.active ? "bg-[#f8f9ff] border-slate-100" : "bg-white border-slate-200 opacity-70"}`,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between items-start mb-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: `p-2 rounded-lg shadow-sm ${j.active ? "bg-white" : "bg-slate-100"}`,
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `material-symbols-outlined ${j.active ? "text-[#006c49]" : "text-[#7c839b]"}`,
													children: j.icon
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => toggleJourney(j),
												className: `relative w-11 h-6 rounded-full transition-colors duration-200 ${j.active ? "bg-[#006c49]" : "bg-slate-300"}`,
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${j.active ? "translate-x-5" : "translate-x-0.5"}` })
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
											className: "font-serif font-semibold mb-1",
											children: j.title
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm text-[#7c839b] font-[Manrope] mb-4",
											children: j.description
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-4 text-[11px] font-[Manrope] font-bold text-[#45464d]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "flex items-center gap-1",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-xs",
															children: "route"
														}),
														" ",
														j.steps,
														" steps"
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "flex items-center gap-1",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-xs",
															children: "send"
														}),
														" ",
														j.sentCount,
														" sent/mo"
													]
												}),
												j.convRate !== "—" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-[#006c49] flex items-center gap-1",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-xs",
															children: "shopping_bag"
														}),
														" ",
														j.convRate,
														" conv."
													]
												})
											]
										})
									]
								}, j.journeyId))
							})] }),
							activeTab === "optins" && localOptin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "max-w-2xl space-y-8",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-serif text-[20px] font-semibold mb-1",
										children: "Opt-in / Opt-out Settings"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-[#7c839b] font-[Manrope]",
										children: "Keyword-based subscriber management — changes saved directly to database."
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-2 gap-5",
										children: [{
											label: "Opt-in Keyword",
											key: "optinKeyword",
											hint: "Customers text this to subscribe."
										}, {
											label: "Opt-out Keyword",
											key: "optoutKeyword",
											hint: "Customers text this to unsubscribe."
										}].map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
													children: f.label
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													value: localOptin[f.key],
													onChange: (e) => setLocalOptin((p) => p ? {
														...p,
														[f.key]: e.target.value.toUpperCase()
													} : p),
													className: "w-full bg-slate-50 border border-slate-100 rounded-lg px-4 py-3 font-mono text-sm outline-none focus:border-[#006c49]"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-[#7c839b] font-[Manrope]",
													children: f.hint
												})
											]
										}, f.key))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between p-4 bg-[#f8f9ff] rounded-xl",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-[Manrope] font-bold text-sm",
											children: "Double Opt-in"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-[#7c839b] font-[Manrope] mt-0.5",
											children: "Send a confirmation before adding subscribers."
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setLocalOptin((p) => p ? {
												...p,
												doubleOptin: !p.doubleOptin
											} : p),
											className: `relative w-11 h-6 rounded-full transition-colors duration-200 ${localOptin.doubleOptin ? "bg-[#006c49]" : "bg-slate-300"}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${localOptin.doubleOptin ? "translate-x-5" : "translate-x-0.5"}` })
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-3 gap-4 p-5 bg-white border border-slate-100 rounded-xl",
										children: [
											{
												label: "Total Subscribers",
												value: whatsappStats.total.toLocaleString()
											},
											{
												label: "Active",
												value: whatsappStats.active.toLocaleString()
											},
											{
												label: "Opted Out (30d)",
												value: whatsappStats.optedOut.toLocaleString()
											}
										].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#7c839b] mb-1",
											children: s.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[22px] font-serif font-semibold",
											children: s.value
										})] }, s.label))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: saveOptinSettings,
										disabled: savingOptin,
										className: "w-full py-3 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] disabled:opacity-60 transition-colors rounded-lg flex items-center justify-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `material-symbols-outlined text-sm ${savingOptin ? "animate-spin" : ""}`,
											children: savingOptin ? "refresh" : "save"
										}), savingOptin ? "Saving…" : "Save Settings"]
									})
								]
							})
						]
					})]
				})
			]
		}), previewModalTemplate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppTemplatePreviewModal, {
			template: previewModalTemplate,
			onClose: () => setPreviewModalTemplate(null),
			onSubmitToMeta: (t) => {
				const match = templates.find((x) => x.id === t.id || x.name === t.name);
				if (match) submitTemplateMeta(match);
			}
		})]
	});
}
export { AdminWhatsAppPage as default };

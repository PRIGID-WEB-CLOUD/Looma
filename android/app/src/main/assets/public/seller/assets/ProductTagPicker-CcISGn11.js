import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { An as MdPlace, Gn as MdSearch, Ir as require_react, Qn as MdShoppingBag, R as MdCheck, U as MdClose, et as MdDeleteOutline, g as MdAdd, j as MdBolt, qt as MdLocalOffer, vt as MdFormatQuote } from "./vendor-icons-Ysi-2o-0.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/components/ProductTagPicker.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var ProductTagPicker = ({ platform, targetType: rawTargetType = "FEED", taggedProducts, onChange, onAppendToCaption, maxTags = 20, previewImageUrl }) => {
	const targetType = String(rawTargetType).toUpperCase();
	const [isOpen, setIsOpen] = (0, import_react.useState)(false);
	const [searchTerm, setSearchTerm] = (0, import_react.useState)("");
	const [catalogProducts, setCatalogProducts] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [selectedForPinning, setSelectedForPinning] = (0, import_react.useState)(null);
	const [showPinModal, setShowPinModal] = (0, import_react.useState)(false);
	const modalRef = (0, import_react.useRef)(null);
	const origin = typeof window !== "undefined" ? window.location.origin : "";
	(0, import_react.useEffect)(() => {
		let isMounted = true;
		async function fetchProducts() {
			setLoading(true);
			try {
				const res = await fetch("/api/products");
				if (res.ok) {
					const data = await res.json();
					if (isMounted && Array.isArray(data)) {
						const mapped = data.map((p) => ({
							id: p.id,
							name: p.name || "Untitled Product",
							price: typeof p.price === "number" ? p.price : Number(p.price || 0),
							imageUrl: p.imageUrl || (Array.isArray(p.images) ? p.images[0] : void 0),
							slug: p.slug || p.id,
							status: p.status,
							categoryName: p.category?.name || p.categoryName,
							retailerId: p.id
						}));
						setCatalogProducts(mapped);
					}
				}
			} catch (err) {
				console.error("Failed to load catalog products for tagging:", err);
			} finally {
				if (isMounted) setLoading(false);
			}
		}
		fetchProducts();
		return () => {
			isMounted = false;
		};
	}, []);
	const filteredProducts = (0, import_react.useMemo)(() => {
		const q = searchTerm.toLowerCase().trim();
		if (!q) return catalogProducts.slice(0, 30);
		return catalogProducts.filter((p) => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.categoryName && p.categoryName.toLowerCase().includes(q)).slice(0, 30);
	}, [catalogProducts, searchTerm]);
	const handleToggleProduct = (prod) => {
		if (taggedProducts.some((t) => t.id === prod.id)) onChange(taggedProducts.filter((t) => t.id !== prod.id));
		else {
			if (taggedProducts.length >= maxTags) {
				alert(`You can tag up to ${maxTags} products on this ${platform} post.`);
				return;
			}
			const newTag = {
				id: prod.id,
				name: prod.name,
				price: prod.price,
				imageUrl: prod.imageUrl,
				slug: prod.slug,
				x: .5,
				y: .5,
				retailerId: prod.retailerId || prod.id,
				catalogProductId: prod.id
			};
			onChange([...taggedProducts, newTag]);
		}
	};
	const handleRemoveTag = (id) => {
		onChange(taggedProducts.filter((t) => t.id !== id));
	};
	const handleUpdatePinPosition = (id, x, y) => {
		onChange(taggedProducts.map((t) => t.id === id ? {
			...t,
			x: Math.round(x * 1e3) / 1e3,
			y: Math.round(y * 1e3) / 1e3
		} : t));
	};
	const generateInstantBuyLink = (prod) => {
		const prodUrl = `${origin}/products/${prod.slug || prod.id}`;
		return `🛍️ ${prod.name} ($${prod.price.toLocaleString()})\nInstant Buy: ${prodUrl}`;
	};
	const platformTitle = platform === "instagram" ? "Instagram Shoppable Product Tagging" : platform === "facebook" ? "Facebook Shoppable Product Tagging" : "X (Twitter) Shoppable Product Tagging";
	const targetDescription = targetType === "REELS" ? "Tag specific catalog items in your Reel so viewers can tap and purchase instantly." : targetType === "STORIES" ? "Tag catalog products and attach instant buy swipe/link tags in your Story." : "Tag specific catalog products on your post so shoppers can view details and checkout directly.";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4 shadow-2xs",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500/10 to-teal-500/15 text-emerald-700 flex items-center justify-center text-lg shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLocalOffer, {})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-xs font-bold text-slate-900 tracking-tight",
							children: platformTitle
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800",
							children: [
								taggedProducts.length,
								" / ",
								maxTags,
								" Tagged"
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-slate-500 mt-0.5",
						children: targetDescription
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setIsOpen(!isOpen),
					className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer self-start sm:self-auto",
					children: [isOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-sm" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isOpen ? "Close Product Selector" : "Tag Products" })]
				})]
			}),
			taggedProducts.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
						children: [
							"Active Product Tags (",
							taggedProducts.length,
							")"
						]
					}), onAppendToCaption && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							onAppendToCaption(`\n\n${taggedProducts.map((p) => `🛍️ ${p.name} ($${p.price.toLocaleString()}) → ${origin}/products/${p.slug || p.id}`).join("\n")}`);
						},
						className: "text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdFormatQuote, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Append all buy links to post" })]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
					children: taggedProducts.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-2.5 rounded-xl border border-emerald-100 bg-emerald-50/40 flex items-center justify-between gap-3 group transition-all",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center",
								children: p.imageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: p.imageUrl,
									alt: p.name,
									className: "w-full h-full object-cover"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShoppingBag, { className: "text-slate-400 text-lg" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold text-slate-900 truncate",
									children: p.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] text-emerald-800 font-semibold mt-0.5",
									children: [
										"$",
										p.price.toLocaleString(),
										p.x !== void 0 && p.y !== void 0 && platform === "instagram" && targetType === "FEED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[10px] text-slate-400 font-normal ml-2",
											children: [
												"Pin: (",
												Math.round(p.x * 100),
												"%, ",
												Math.round(p.y * 100),
												"%)"
											]
										})
									]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1 shrink-0",
							children: [
								platform === "instagram" && targetType === "FEED" && previewImageUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setSelectedForPinning(p);
										setShowPinModal(true);
									},
									title: "Adjust photo pin position",
									className: "p-1.5 text-slate-500 hover:text-emerald-700 rounded-lg hover:bg-emerald-100/60 transition-colors",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPlace, { className: "text-sm" })
								}),
								onAppendToCaption && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onAppendToCaption(`\n\n${generateInstantBuyLink(p)}`),
									title: "Insert buy link into caption",
									className: "p-1.5 text-slate-500 hover:text-emerald-700 rounded-lg hover:bg-emerald-100/60 transition-colors",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdBolt, { className: "text-sm" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => handleRemoveTag(p.id),
									title: "Remove tag",
									className: "p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDeleteOutline, { className: "text-sm" })
								})
							]
						})]
					}, p.id))
				})]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-3 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-slate-500",
					children: [
						"No products tagged yet. Click ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Tag Products" }),
						" to choose items from your catalog."
					]
				})
			}),
			isOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "border border-slate-200 rounded-2xl p-4 bg-slate-50/70 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSearch, { className: "absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: searchTerm,
						onChange: (e) => setSearchTerm(e.target.value),
						placeholder: "Search products by title, category, or ID…",
						className: "w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600/30"
					})]
				}), loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-3.5 h-3.5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading store catalog…" })]
				}) : filteredProducts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-6 text-center text-xs text-slate-500",
					children: [
						"No products found matching “",
						searchTerm,
						"”."
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "max-h-64 overflow-y-auto space-y-1.5 pr-1",
					children: filteredProducts.map((p) => {
						const isTagged = taggedProducts.some((t) => t.id === p.id);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							onClick: () => handleToggleProduct(p),
							className: `p-2.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${isTagged ? "bg-emerald-50 border-emerald-300 shadow-2xs" : "bg-white border-slate-200 hover:border-slate-300"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-9 h-9 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center",
									children: p.imageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: p.imageUrl,
										alt: p.name,
										className: "w-full h-full object-cover"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShoppingBag, { className: "text-slate-400 text-base" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold text-slate-900 truncate",
										children: p.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] text-slate-500",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-semibold text-slate-800",
											children: ["$", p.price.toLocaleString()]
										}), p.categoryName ? ` • ${p.categoryName}` : ""]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-2 shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold transition-all ${isTagged ? "bg-emerald-600 text-white" : "border border-slate-300 text-transparent"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, {})
								})
							})]
						}, p.id);
					})
				})]
			}),
			showPinModal && selectedForPinning && previewImageUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					ref: modalRef,
					className: "bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-150",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
								className: "text-sm font-bold text-slate-900 flex items-center gap-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPlace, { className: "text-emerald-600" }),
									"Position Tag for “",
									selectedForPinning.name,
									"”"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: "Click anywhere on the photo where this product is displayed."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setShowPinModal(false),
								className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, {})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative rounded-xl overflow-hidden bg-slate-900 border border-slate-200 aspect-square max-h-80 mx-auto cursor-crosshair group flex items-center justify-center",
							onClick: (e) => {
								const rect = e.currentTarget.getBoundingClientRect();
								const clickX = (e.clientX - rect.left) / rect.width;
								const clickY = (e.clientY - rect.top) / rect.height;
								handleUpdatePinPosition(selectedForPinning.id, clickX, clickY);
								setSelectedForPinning({
									...selectedForPinning,
									x: Math.round(clickX * 1e3) / 1e3,
									y: Math.round(clickY * 1e3) / 1e3
								});
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: previewImageUrl,
								alt: "Target pin locator",
								className: "w-full h-full object-contain pointer-events-none"
							}), selectedForPinning.x !== void 0 && selectedForPinning.y !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none transition-all duration-75",
								style: {
									left: `${selectedForPinning.x * 100}%`,
									top: `${selectedForPinning.y * 100}%`
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "px-2 py-0.5 rounded-md bg-slate-900/90 backdrop-blur-xs text-white text-[10px] font-bold shadow-lg border border-white/20 whitespace-nowrap mb-1",
										children: [
											selectedForPinning.name,
											" • $",
											selectedForPinning.price
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-4 h-4 rounded-full bg-emerald-500 border-2 border-white shadow-lg animate-ping absolute" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-4 h-4 rounded-full bg-emerald-500 border-2 border-white shadow-lg relative" })
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs text-slate-500",
								children: [
									"Coordinates: (",
									Math.round((selectedForPinning.x ?? .5) * 100),
									"%, ",
									Math.round((selectedForPinning.y ?? .5) * 100),
									"%)"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setShowPinModal(false),
								className: "px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold cursor-pointer",
								children: "Save Pin Location"
							})]
						})
					]
				})
			})
		]
	});
};
export { ProductTagPicker as t };

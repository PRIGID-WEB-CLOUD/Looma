import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Bt as MdKeyboardArrowDown, E as MdAutoAwesomeMotion, G as MdCloudOff, Ir as require_react, K as MdCloudUpload, On as MdPhotoCamera, Pt as MdInfo, Q as MdDelete, Rn as MdRefresh, Rt as MdKey, St as MdGroup, T as MdAutoAwesome, U as MdClose, V as MdCheckCircle, Vn as MdRssFeed, Wt as MdLink, a as SiInstagram, ar as MdStorefront, er as MdSlowMotionVideo, fn as MdOutlineContentCopy, fr as MdTrackChanges, k as MdBarChart, ln as MdOpenInNew, n as SiFacebook, o as SiMessenger, rr as MdStorage, s as SiMeta, vr as MdVideocam, x as MdArrowBack } from "./vendor-icons-Ysi-2o-0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
import { t as ProductTagPicker } from "./ProductTagPicker-CcISGn11.js";
// commerce/artifacts/luxe-boutique-admin/src/components/LinkAttachmentPicker.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var LinkAttachmentPicker = ({ value, onChange, messageText = "", label = "Link Attachment (Optional URL)", placeholder = "https://example.com/promo or select from store dropdown", hint = "Attach a direct product, collection, article, or custom URL to generate a clickable link card.", onImageDetected }) => {
	const [isOpen, setIsOpen] = (0, import_react.useState)(Boolean(value));
	const [products, setProducts] = (0, import_react.useState)([]);
	const [categories, setCategories] = (0, import_react.useState)([]);
	const [posts, setPosts] = (0, import_react.useState)([]);
	const [coupons, setCoupons] = (0, import_react.useState)([]);
	const [loadingItems, setLoadingItems] = (0, import_react.useState)(false);
	const [selectedPreset, setSelectedPreset] = (0, import_react.useState)("custom");
	const [detectedUrl, setDetectedUrl] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(false);
	const inputRef = (0, import_react.useRef)(null);
	const origin = typeof window !== "undefined" ? window.location.origin : "";
	const currentHost = typeof window !== "undefined" ? window.location.hostname : "";
	const STORE_PRESETS = (0, import_react.useMemo)(() => {
		const presets = [{
			label: "Store Homepage",
			path: `${origin}/`,
			category: "Pages"
		}];
		if (products.length > 0) presets.push({
			label: "Luxury Catalog (All Items)",
			path: `${origin}/catalog`,
			category: "Pages"
		}, {
			label: "New Arrivals & Drops",
			path: `${origin}/catalog?filter=new`,
			category: "Pages"
		});
		if (categories.length > 0) presets.push({
			label: "Collections & Categories Page",
			path: `${origin}/categories`,
			category: "Pages"
		});
		if (posts.length > 0) presets.push({
			label: "Editorial Blog & Lookbooks Main Page",
			path: `${origin}/blog`,
			category: "Pages"
		});
		presets.push({
			label: "Order Tracking & Concierge",
			path: `${origin}/orders/track`,
			category: "Support"
		});
		return presets;
	}, [
		origin,
		products.length,
		categories.length,
		posts.length
	]);
	(0, import_react.useEffect)(() => {
		let mounted = true;
		setLoadingItems(true);
		Promise.allSettled([
			fetch("/api/products").then((r) => r.ok ? r.json() : []),
			fetch("/api/categories").then((r) => r.ok ? r.json() : []),
			fetch("/api/posts").then((r) => r.ok ? r.json() : []),
			fetch("/api/coupons").then((r) => r.ok ? r.json() : [])
		]).then(([prodRes, catRes, postRes, couponRes]) => {
			if (!mounted) return;
			if (prodRes.status === "fulfilled") {
				const data = prodRes.value;
				if (Array.isArray(data)) setProducts(data);
				else if (data && Array.isArray(data.products)) setProducts(data.products);
			}
			if (catRes.status === "fulfilled") {
				const data = catRes.value;
				if (Array.isArray(data)) setCategories(data);
			}
			if (postRes.status === "fulfilled") {
				const data = postRes.value;
				if (Array.isArray(data)) setPosts(data);
			}
			if (couponRes.status === "fulfilled") {
				const data = couponRes.value;
				if (Array.isArray(data)) setCoupons(data.filter((c) => c && c.active !== false));
			}
		}).finally(() => {
			if (mounted) setLoadingItems(false);
		});
		return () => {
			mounted = false;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (!messageText) {
			setDetectedUrl(null);
			return;
		}
		const urlMatch = messageText.match(/(https?:\/\/[^\s]+|www\.[a-zA-Z0-9-]+\.[a-zA-Z0-9-.~%#?&=/_+]+)/i);
		if (urlMatch && urlMatch[0]) {
			let raw = urlMatch[0].trim();
			raw = raw.replace(/[.,;!?)]+$/, "");
			if (!raw.startsWith("http://") && !raw.startsWith("https://")) raw = `https://${raw}`;
			setDetectedUrl(raw);
			if (!value) {}
		} else setDetectedUrl(null);
	}, [messageText, value]);
	(0, import_react.useEffect)(() => {
		if (!value) {
			setSelectedPreset("custom");
			return;
		}
		const foundPreset = STORE_PRESETS.find((p) => p.path === value);
		if (foundPreset) {
			setSelectedPreset(foundPreset.path);
			return;
		}
		const foundProduct = products.find((prod) => {
			return `${origin}/products/${prod.slug || prod.id}` === value;
		});
		if (foundProduct) {
			setSelectedPreset(`${origin}/products/${foundProduct.slug || foundProduct.id}`);
			return;
		}
		const foundCategory = categories.find((cat) => {
			return `${origin}/categories?category=${cat.slug || cat.id}` === value;
		});
		if (foundCategory) {
			setSelectedPreset(`${origin}/categories?category=${foundCategory.slug || foundCategory.id}`);
			return;
		}
		const foundPost = posts.find((post) => {
			return `${origin}/blog/${post.slug || post.id}` === value;
		});
		if (foundPost) {
			setSelectedPreset(`${origin}/blog/${foundPost.slug || foundPost.id}`);
			return;
		}
		const foundCoupon = coupons.find((cp) => {
			return `${origin}/checkout?coupon=${cp.code}` === value;
		});
		if (foundCoupon) {
			setSelectedPreset(`${origin}/checkout?coupon=${foundCoupon.code}`);
			return;
		}
		setSelectedPreset("custom");
	}, [
		value,
		STORE_PRESETS,
		products,
		categories,
		posts,
		coupons,
		origin
	]);
	const handleSelectPreset = (val) => {
		setSelectedPreset(val);
		if (val === "custom") {
			if (inputRef.current) inputRef.current.focus();
		} else if (val === "") onChange("");
		else onChange(val);
	};
	const handleAttachDetectedUrl = () => {
		if (detectedUrl) {
			onChange(detectedUrl);
			setIsOpen(true);
		}
	};
	const handleClear = () => {
		onChange("");
		setSelectedPreset("custom");
		setIsOpen(false);
	};
	const handleCopy = () => {
		if (!value) return;
		navigator.clipboard.writeText(value);
		setCopied(true);
		setTimeout(() => setCopied(false), 2e3);
	};
	const isAttached = Boolean(value && value.trim().length > 0);
	const resolvedCardMeta = (0, import_react.useMemo)(() => {
		if (!value) return null;
		const urlLower = value.toLowerCase();
		const matchedProduct = products.find((prod) => {
			return `${origin}/products/${prod.slug || prod.id}`.toLowerCase() === urlLower || urlLower.includes(`/products/${prod.slug || prod.id}`);
		});
		if (matchedProduct) {
			let img = "";
			if (Array.isArray(matchedProduct.images) && matchedProduct.images.length > 0) img = matchedProduct.images[0];
			else if (typeof matchedProduct.images === "string") img = matchedProduct.images;
			if (!img) img = "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1200&q=80";
			return {
				title: matchedProduct.name,
				subtitle: matchedProduct.price ? `€${Number(matchedProduct.price).toFixed(2)} • LUXE BOUTIQUE` : "LUXE BOUTIQUE",
				image: img,
				domain: currentHost,
				type: "product"
			};
		}
		const matchedCategory = categories.find((cat) => {
			return `${origin}/categories?category=${cat.slug || cat.id}`.toLowerCase() === urlLower || urlLower.includes(`category=${(cat.slug || cat.id).toLowerCase()}`);
		});
		if (matchedCategory) return {
			title: `${matchedCategory.name} Collection`,
			subtitle: `Explore ${matchedCategory.name} Category • LUXE BOUTIQUE`,
			image: "https://images.unsplash.com/photo-1470309864661-68328b2cd0a5?auto=format&fit=crop&w=1200&q=80",
			domain: currentHost,
			type: "category"
		};
		const matchedPost = posts.find((post) => {
			return `${origin}/blog/${post.slug || post.id}`.toLowerCase() === urlLower || urlLower.includes(`/blog/${post.slug || post.id}`);
		});
		if (matchedPost) return {
			title: matchedPost.title,
			subtitle: `Editorial Lookbook • By ${matchedPost.authorName || "LUXE BOUTIQUE"}`,
			image: matchedPost.imageUrl || "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80",
			domain: currentHost,
			type: "post"
		};
		const matchedCoupon = coupons.find((cp) => {
			return `${origin}/checkout?coupon=${cp.code}`.toLowerCase() === urlLower || urlLower.includes(`coupon=${cp.code.toLowerCase()}`);
		});
		if (matchedCoupon) {
			const discountText = matchedCoupon.discountType === "PERCENTAGE" ? `${matchedCoupon.discountValue}% OFF` : `€${matchedCoupon.discountValue} OFF`;
			return {
				title: `Special Promo: ${matchedCoupon.code} (${discountText})`,
				subtitle: `Claim Exclusive Checkout Discount • LUXE BOUTIQUE`,
				image: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1200&q=80",
				domain: currentHost,
				type: "coupon"
			};
		}
		if (urlLower.includes("/catalog?filter=new")) return {
			title: "New Arrivals & Capsule Drops",
			subtitle: "Exclusive Seasonal Collection • LUXE BOUTIQUE",
			image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80",
			domain: currentHost,
			type: "preset"
		};
		if (urlLower.includes("/catalog")) return {
			title: "Luxury Catalog & Couture Collections",
			subtitle: "Explore All Products • LUXE BOUTIQUE",
			image: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1200&q=80",
			domain: currentHost,
			type: "preset"
		};
		if (urlLower.includes("/categories")) return {
			title: "Boutique Categories & Lookbooks",
			subtitle: "Designer Fashion & Accessories",
			image: "https://images.unsplash.com/photo-1470309864661-68328b2cd0a5?auto=format&fit=crop&w=1200&q=80",
			domain: currentHost,
			type: "preset"
		};
		if (urlLower.includes("/blog")) return {
			title: "Editorial Fashion Journal & Style Guides",
			subtitle: "Behind the Atelier • LUXE BOUTIQUE",
			image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80",
			domain: currentHost,
			type: "preset"
		};
		if (urlLower.includes("/orders/track")) return {
			title: "White-Glove Order Tracking & Concierge",
			subtitle: "Real-time Order Updates • LUXE BOUTIQUE",
			image: "https://images.unsplash.com/photo-1534452203293-494d7ddbf7e0?auto=format&fit=crop&w=1200&q=80",
			domain: currentHost,
			type: "preset"
		};
		let hostname = currentHost;
		try {
			hostname = new URL(value, origin || void 0).hostname;
		} catch (_) {}
		return {
			title: "LUXE BOUTIQUE | Official Online Store",
			subtitle: "High Fashion & Designer Apparel",
			image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80",
			domain: hostname,
			type: "general"
		};
	}, [
		value,
		products,
		categories,
		posts,
		coupons,
		origin
	]);
	(0, import_react.useEffect)(() => {
		if (resolvedCardMeta && onImageDetected) onImageDetected(resolvedCardMeta.image, {
			title: resolvedCardMeta.title,
			image: resolvedCardMeta.image,
			domain: resolvedCardMeta.domain
		});
	}, [resolvedCardMeta, onImageDetected]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "font-[Manrope] font-bold text-[11px] tracking-widest uppercase text-[#45464d] flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLink, { className: "text-sm text-[#006c49]" }), label]
					}), isAttached && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "px-1.5 py-0.5 bg-emerald-50 text-[#006c49] border border-emerald-200 rounded text-[9px] font-bold font-mono uppercase tracking-wider flex items-center gap-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-[10px]" }), " Attached"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-2",
					children: isAttached ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: handleClear,
						className: "text-[11px] font-bold font-[Manrope] text-red-600 hover:text-red-700 hover:bg-red-50 px-2 py-0.5 rounded-lg transition-colors flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-xs" }), " Remove Link"]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setIsOpen(!isOpen);
							if (!isOpen && !value && detectedUrl) onChange(detectedUrl);
						},
						className: "text-[11px] font-bold font-[Manrope] text-[#006c49] hover:text-[#005237] hover:bg-emerald-50 px-2 py-0.5 rounded-lg transition-colors flex items-center gap-1",
						children: isOpen ? "Close Picker" : "+ Select / Attach URL"
					})
				})]
			}),
			detectedUrl && detectedUrl !== value && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-2.5 bg-amber-50 border border-amber-200/90 rounded-xl flex items-center justify-between gap-2 transition-all",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-6 h-6 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutoAwesome, { className: "text-xs" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-bold text-amber-900 truncate font-[Manrope]",
							children: "Detected link in message text"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] text-amber-700 truncate font-mono",
							children: detectedUrl
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: handleAttachDetectedUrl,
					className: "px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-bold font-[Manrope] shrink-0 shadow-xs transition-colors flex items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLink, {}), " Attach Link"]
				})]
			}),
			(isOpen || isAttached) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-3 bg-slate-50/90 border border-slate-200/80 rounded-xl space-y-2.5 transition-all",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "text-[10px] font-bold text-slate-500 uppercase tracking-wider font-[Manrope] flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Choose Destination Preset or Live Product / Article / Coupon" }), loadingItems && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[9px] text-slate-400 font-normal",
								children: "Loading store data..."
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: selectedPreset,
								onChange: (e) => handleSelectPreset(e.target.value),
								className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-[Manrope] text-slate-800 outline-none focus:border-[#006c49] focus:ring-1 focus:ring-[#006c49] appearance-none pr-8 cursor-pointer",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "custom",
										children: "✏️ Custom URL / Manual Input"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("optgroup", {
										label: "Store Pages & Navigation",
										children: STORE_PRESETS.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: p.path,
											children: [
												p.label,
												" (",
												p.path.replace(origin, ""),
												")"
											]
										}, p.path))
									}),
									categories.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("optgroup", {
										label: `📁 Categories & Collections (${categories.length})`,
										children: categories.map((cat) => {
											const catUrl = `${origin}/categories?category=${cat.slug || cat.id}`;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: catUrl,
												children: [
													"📁 ",
													cat.name,
													" (/categories?category=",
													cat.slug || cat.id,
													")"
												]
											}, cat.id);
										})
									}),
									posts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("optgroup", {
										label: `📰 Lookbooks & Editorial Articles (${posts.length})`,
										children: posts.map((post) => {
											const postUrl = `${origin}/blog/${post.slug || post.id}`;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: postUrl,
												children: [
													"📖 ",
													post.title,
													" (/blog/",
													post.slug || post.id,
													")"
												]
											}, post.id);
										})
									}),
									coupons.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("optgroup", {
										label: `🎟️ Active Promo Checkout Coupons (${coupons.length})`,
										children: coupons.map((cp) => {
											const cpUrl = `${origin}/checkout?coupon=${cp.code}`;
											const discountStr = cp.discountType === "PERCENTAGE" ? `${cp.discountValue}% OFF` : `€${cp.discountValue} OFF`;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: cpUrl,
												children: [
													"🎟️ Coupon: ",
													cp.code,
													" (",
													discountStr,
													")"
												]
											}, cp.id);
										})
									}),
									products.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("optgroup", {
										label: `🛍️ Boutique Products (${products.length})`,
										children: products.map((prod) => {
											const prodUrl = `${origin}/products/${prod.slug || prod.id}`;
											const priceStr = prod.price ? ` — €${Number(prod.price).toFixed(2)}` : "";
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: prodUrl,
												children: [prod.name, priceStr]
											}, prod.id);
										})
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKeyboardArrowDown, { className: "absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none text-base" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "text-[10px] font-bold text-slate-500 uppercase tracking-wider font-[Manrope]",
							children: "Destination URL"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-1.5 items-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "relative flex-1",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									ref: inputRef,
									type: "url",
									value,
									onChange: (e) => onChange(e.target.value),
									placeholder,
									className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-800 outline-none focus:border-[#006c49] focus:ring-1 focus:ring-[#006c49]"
								})
							}), value && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: value,
									target: "_blank",
									rel: "noopener noreferrer",
									title: "Open destination in new tab",
									className: "p-2 bg-white border border-slate-200 text-slate-600 hover:text-[#006c49] hover:border-[#006c49] rounded-lg text-xs transition-colors shrink-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, {})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handleCopy,
									title: "Copy URL",
									className: "p-2 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 rounded-lg text-xs transition-colors shrink-0",
									children: copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOutlineContentCopy, {})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handleClear,
									title: "Clear link",
									className: "p-2 bg-white border border-slate-200 text-slate-400 hover:text-red-600 rounded-lg text-xs transition-colors shrink-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, {})
								})
							] })]
						})]
					}),
					isAttached && resolvedCardMeta && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2.5 p-2.5 bg-white border border-slate-200/90 rounded-xl shadow-2xs space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500 font-[Manrope]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex items-center gap-1 text-[#006c49]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutoAwesome, { className: "text-xs" }), "Prefilled Link Card Preview"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded font-mono text-[9px]",
								children: resolvedCardMeta.domain
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-3 items-center bg-slate-50 p-2 rounded-lg border border-slate-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-16 h-12 rounded-md overflow-hidden bg-slate-200 shrink-0 border border-slate-200/60",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: resolvedCardMeta.image,
									alt: resolvedCardMeta.title,
									className: "w-full h-full object-cover"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold text-slate-900 truncate font-[Manrope]",
									children: resolvedCardMeta.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] text-slate-500 truncate font-[Manrope]",
									children: resolvedCardMeta.subtitle
								})]
							})]
						})]
					}),
					isAttached && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60 text-slate-500 font-[Manrope]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex items-center gap-1 truncate",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStorefront, { className: "text-[#006c49] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: value
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setIsOpen(false),
							className: "text-slate-400 hover:text-slate-700 text-[10px] font-bold uppercase tracking-wider shrink-0 ml-2",
							children: "Close Picker"
						})]
					})
				]
			}),
			!isOpen && !isAttached && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-[11px] text-slate-400 font-[Manrope]",
				children: hint
			})
		]
	});
};
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminFacebookPage.tsx
var ALL_CATEGORIES = [
	"Ready-to-Wear",
	"Footwear",
	"Accessories",
	"Bags & Luggage",
	"Jewellery",
	"Outerwear",
	"Swimwear"
];
var POST_TYPES = [
	"Standard",
	"Product Spotlight",
	"Collection Launch",
	"Promotion",
	"Brand Story",
	"Event",
	"Teaser"
];
var audienceTypeStyle = {
	Custom: "bg-blue-50 text-blue-700",
	Lookalike: "bg-purple-50 text-purple-700",
	Retargeting: "bg-amber-50 text-amber-700"
};
var audienceStatusStyle = {
	Active: "bg-[#6cf8bb] text-[#00714d]",
	Building: "bg-amber-100 text-amber-700",
	Paused: "bg-slate-100 text-slate-500"
};
var postStatusStyle = {
	Published: "bg-[#6cf8bb] text-[#00714d]",
	Scheduled: "bg-blue-50 text-blue-700",
	Draft: "bg-slate-100 text-slate-500",
	Failed: "bg-red-100 text-red-600"
};
var connectionMeta = [
	{
		key: "facebook",
		label: "Facebook Shop",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiFacebook, { className: "text-[#1877F2]" })
	},
	{
		key: "instagram",
		label: "Instagram Shopping",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiInstagram, { className: "text-[#E4405F]" })
	},
	{
		key: "pixel",
		label: "Pixel Tracking",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTrackChanges, { className: "text-blue-500" })
	},
	{
		key: "messenger",
		label: "Messenger Bot",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMessenger, { className: "text-[#00B2FF]" })
	}
];
function fmt(n) {
	if (n >= 1e3) return `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}K`;
	return String(n);
}
function AdminFacebookPage() {
	const [connections, setConnections] = (0, import_react.useState)([]);
	const [catalog, setCatalog] = (0, import_react.useState)(null);
	const [pixelEvents, setPixelEvents] = (0, import_react.useState)([]);
	const [audiences, setAudiences] = (0, import_react.useState)([]);
	const [posts, setPosts] = (0, import_react.useState)([]);
	const [postTemplates, setPostTemplates] = (0, import_react.useState)([]);
	const [catalogInfo, setCatalogInfo] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [loadError, setLoadError] = (0, import_react.useState)(false);
	const [activeTab, setActiveTab] = (0, import_react.useState)("posts");
	const [syncState, setSyncState] = (0, import_react.useState)("idle");
	const [toast, setToast] = (0, import_react.useState)(null);
	const [postFilter, setPostFilter] = (0, import_react.useState)("All");
	const [newAudName, setNewAudName] = (0, import_react.useState)("");
	const [newAudType, setNewAudType] = (0, import_react.useState)("Custom");
	const [caption, setCaption] = (0, import_react.useState)("");
	const [postType, setPostType] = (0, import_react.useState)("Standard");
	const [imageUrl, setImageUrl] = (0, import_react.useState)("");
	const [linkUrl, setLinkUrl] = (0, import_react.useState)("");
	const [linkCardImage, setLinkCardImage] = (0, import_react.useState)("");
	const [linkCardTitle, setLinkCardTitle] = (0, import_react.useState)("");
	const [linkCardDomain, setLinkCardDomain] = (0, import_react.useState)("");
	const [mediaSource, setMediaSource] = (0, import_react.useState)("upload");
	const [uploadingImage, setUploadingImage] = (0, import_react.useState)(false);
	const [imageUploadError, setImageUploadError] = (0, import_react.useState)(null);
	const fileInputRef = (0, import_react.useRef)(null);
	const [scheduleWhen, setScheduleWhen] = (0, import_react.useState)("now");
	const [scheduleTime, setScheduleTime] = (0, import_react.useState)("");
	const [postSubmitting, setPostSubmitting] = (0, import_react.useState)("idle");
	const [showTemplates, setShowTemplates] = (0, import_react.useState)(false);
	const [newTplName, setNewTplName] = (0, import_react.useState)("");
	const [newTplBody, setNewTplBody] = (0, import_react.useState)("");
	const [newTplType, setNewTplType] = (0, import_react.useState)("Standard");
	const [showNewTpl, setShowNewTpl] = (0, import_react.useState)(false);
	const [taggedProducts, setTaggedProducts] = (0, import_react.useState)([]);
	const [reelTitle, setReelTitle] = (0, import_react.useState)("");
	const [reelDescription, setReelDescription] = (0, import_react.useState)("");
	const [reelVideoUrl, setReelVideoUrl] = (0, import_react.useState)("");
	const [reelVideoFile, setReelVideoFile] = (0, import_react.useState)(null);
	const [reelSubmitting, setReelSubmitting] = (0, import_react.useState)(false);
	const [reelStatusResult, setReelStatusResult] = (0, import_react.useState)(null);
	const [reelTaggedProducts, setReelTaggedProducts] = (0, import_react.useState)([]);
	const reelFileInputRef = (0, import_react.useRef)(null);
	const [storyType, setStoryType] = (0, import_react.useState)("photo");
	const [storyMediaUrl, setStoryMediaUrl] = (0, import_react.useState)("");
	const [storyCaption, setStoryCaption] = (0, import_react.useState)("");
	const [storyMediaFile, setStoryMediaFile] = (0, import_react.useState)(null);
	const [storySubmitting, setStorySubmitting] = (0, import_react.useState)(false);
	const [storyTaggedProducts, setStoryTaggedProducts] = (0, import_react.useState)([]);
	const storyFileInputRef = (0, import_react.useRef)(null);
	const handleFileUpload = async (file) => {
		if (!file.type.startsWith("image/")) {
			setImageUploadError("Please upload an image file (JPG, PNG, WebP, GIF, AVIF).");
			return;
		}
		setUploadingImage(true);
		setImageUploadError(null);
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
				setImageUrl(uploadedUrl);
				showToast("Image uploaded successfully.");
			}
		} catch (err) {
			setImageUploadError(err.message || "Failed to upload image.");
		} finally {
			setUploadingImage(false);
			if (fileInputRef.current) fileInputRef.current.value = "";
		}
	};
	const captionRef = (0, import_react.useRef)(null);
	const [showMentionSearch, setShowMentionSearch] = (0, import_react.useState)(false);
	const [mentionQuery, setMentionQuery] = (0, import_react.useState)("");
	const [mentionResults, setMentionResults] = (0, import_react.useState)([]);
	const [mentionLoading, setMentionLoading] = (0, import_react.useState)(false);
	const [campaigns, setCampaigns] = (0, import_react.useState)([]);
	const [campaignsLoading, setCampaignsLoading] = (0, import_react.useState)(false);
	const [campaignsErr, setCampaignsErr] = (0, import_react.useState)("");
	const [showCreateCampaign, setShowCreateCampaign] = (0, import_react.useState)(false);
	const [newCampaignName, setNewCampaignName] = (0, import_react.useState)("");
	const [newCampaignObjective, setNewCampaignObjective] = (0, import_react.useState)("OUTCOMES_SALES");
	const [newCampaignBudget, setNewCampaignBudget] = (0, import_react.useState)(10);
	const [newCampaignStatus, setNewCampaignStatus] = (0, import_react.useState)("PAUSED");
	const [campaignSubmitting, setCampaignSubmitting] = (0, import_react.useState)(false);
	const handleMentionSearch = async (q) => {
		if (!q.trim()) {
			setMentionResults([]);
			return;
		}
		setMentionLoading(true);
		try {
			const res = await fetch(`/api/facebook/pages/search?q=${encodeURIComponent(q)}`);
			if (res.ok) setMentionResults(await res.json());
		} catch {}
		setMentionLoading(false);
	};
	const insertMention = (id, name) => {
		const tag = `@[${id}]`;
		setCaption((prev) => prev ? `${prev} ${tag}` : tag);
		setShowMentionSearch(false);
		setMentionQuery("");
		setMentionResults([]);
		showToast(`Page "${name}" tag inserted.`);
	};
	const loadCampaigns = async () => {
		setCampaignsLoading(true);
		setCampaignsErr("");
		try {
			const res = await fetch("/api/facebook/ads/campaigns");
			if (res.ok) {
				const data = await res.json();
				setCampaigns(data.data || []);
			} else {
				const d = await res.json().catch(() => ({}));
				setCampaignsErr(d.error || "Failed to fetch ad campaigns.");
			}
		} catch {
			setCampaignsErr("Network error.");
		}
		setCampaignsLoading(false);
	};
	const handleCreateCampaign = async (e) => {
		e.preventDefault();
		if (!newCampaignName.trim()) {
			showToast("Campaign Name is required.");
			return;
		}
		setCampaignSubmitting(true);
		try {
			const res = await fetch("/api/facebook/ads/campaigns", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					name: newCampaignName,
					objective: newCampaignObjective,
					status: newCampaignStatus,
					dailyBudget: newCampaignBudget
				})
			});
			if (res.ok) {
				showToast(`Ad Campaign "${newCampaignName}" created successfully!`);
				setNewCampaignName("");
				setShowCreateCampaign(false);
				loadCampaigns();
			} else {
				const d = await res.json().catch(() => ({}));
				showToast(`Error: ${d.error || "Failed to create campaign"}`);
			}
		} catch {
			showToast("Network error creating campaign.");
		}
		setCampaignSubmitting(false);
	};
	const [fbCreds, setFbCreds] = (0, import_react.useState)({});
	const [credsDirty, setCredsDirty] = (0, import_react.useState)({});
	const [credsSaving, setCredsSaving] = (0, import_react.useState)(false);
	const [showSecret, setShowSecret] = (0, import_react.useState)({});
	const [testingConn, setTestingConn] = (0, import_react.useState)(false);
	const [testResult, setTestResult] = (0, import_react.useState)(null);
	const [publishingId, setPublishingId] = (0, import_react.useState)(null);
	const [metaStatus, setMetaStatus] = (0, import_react.useState)(null);
	const FB_CRED_FIELDS = [
		{
			key: "page_id",
			label: "Facebook Page ID",
			isSecret: false,
			hint: "Go to your Facebook Page → About → scroll to the bottom → Page ID. Required to publish posts and use Messenger."
		},
		{
			key: "catalog_id",
			label: "Commerce Catalog ID",
			isSecret: false,
			hint: "Facebook Commerce Manager → Catalog → Settings → Catalog ID. Required to sync your product feed to Facebook Shop."
		},
		{
			key: "app_id",
			label: "App ID",
			isSecret: false,
			hint: "Meta for Developers → App Dashboard → App ID"
		},
		{
			key: "app_secret",
			label: "App Secret",
			isSecret: true,
			hint: "App Dashboard → Settings → Basic → App Secret. Never share publicly."
		},
		{
			key: "page_access_token",
			label: "Page Access Token",
			isSecret: true,
			hint: "Graph API Explorer → generate a long-lived page token for your page."
		},
		{
			key: "pixel_id",
			label: "Pixel ID",
			isSecret: false,
			hint: "Events Manager → Data Sources → your Pixel → Pixel ID"
		},
		{
			key: "ad_account_id",
			label: "Ad Account ID",
			isSecret: false,
			hint: "Meta Business Manager → Ad Accounts (format: act_XXXXXXXXX)"
		}
	];
	const showToast = (msg) => {
		setToast(msg);
		setTimeout(() => setToast(null), 2800);
	};
	const loadAll = (0, import_react.useCallback)(async () => {
		try {
			const [cRes, catRes, pxRes, audRes, postsRes, tplRes, credRes, infoRes, metaRes] = await Promise.all([
				fetch("/api/facebook/connections"),
				fetch("/api/facebook/catalog"),
				fetch("/api/facebook/pixel-events"),
				fetch("/api/facebook/audiences"),
				fetch("/api/facebook/posts"),
				fetch("/api/facebook/post-templates"),
				fetch("/api/channels/credentials/facebook"),
				fetch("/api/facebook/catalog/info").catch(() => null),
				fetch("/api/channels/meta/status").catch(() => null)
			]);
			if (cRes.ok) setConnections(await cRes.json());
			if (catRes.ok) setCatalog(await catRes.json());
			if (pxRes.ok) setPixelEvents(await pxRes.json());
			if (audRes.ok) setAudiences(await audRes.json());
			if (postsRes.ok) setPosts(await postsRes.json());
			if (tplRes.ok) setPostTemplates(await tplRes.json());
			if (credRes.ok) {
				const d = await credRes.json();
				setFbCreds(d);
				setCredsDirty(d);
			}
			if (infoRes && infoRes.ok) setCatalogInfo(await infoRes.json());
			if (metaRes && metaRes.ok) {
				const m = await metaRes.json();
				setMetaStatus(m);
			}
			if (!cRes.ok && !postsRes.ok) setLoadError(true);
		} catch {
			setLoadError(true);
		} finally {
			setLoading(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		loadAll();
	}, [loadAll]);
	(0, import_react.useEffect)(() => {
		if (activeTab === "ads" && fbCreds.ad_account_id) loadCampaigns();
	}, [activeTab, fbCreds.ad_account_id]);
	const toggleConnection = async (connectionKey, active) => {
		setConnections((p) => p.map((c) => c.connectionKey === connectionKey ? {
			...c,
			active
		} : c));
		await fetch(`/api/facebook/connections/${connectionKey}`, {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ active })
		});
		showToast(`${connectionMeta.find((m) => m.key === connectionKey)?.label} ${active ? "activated" : "paused"}.`);
	};
	const toggleCategory = async (cat) => {
		if (!catalog) return;
		const next = catalog.includedCategories.includes(cat) ? catalog.includedCategories.filter((c) => c !== cat) : [...catalog.includedCategories, cat];
		setCatalog((p) => p ? {
			...p,
			includedCategories: next
		} : p);
		await fetch("/api/facebook/catalog", {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				...catalog,
				includedCategories: next
			})
		});
	};
	const updatePriceRange = async (min, max) => {
		if (!catalog) return;
		const updated = {
			...catalog,
			minPrice: min,
			maxPrice: max
		};
		setCatalog(updated);
		await fetch("/api/facebook/catalog", {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(updated)
		});
	};
	const runSync = async () => {
		setSyncState("syncing");
		try {
			const res = await fetch("/api/facebook/catalog/sync", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include"
			});
			const d = await res.json();
			setSyncState("done");
			if (!res.ok) showToast(`Sync error: ${d.error ?? "Failed"}`);
			else showToast(`Synced ${d.synced ?? 0} products to Meta Commerce.`);
		} catch {
			setSyncState("done");
			showToast("Catalog sync failed — check credentials.");
		}
		setTimeout(() => setSyncState("idle"), 3e3);
	};
	const togglePixelEvent = async (ev) => {
		setPixelEvents((p) => p.map((e) => e.id === ev.id ? {
			...e,
			enabled: !e.enabled
		} : e));
		await fetch(`/api/facebook/pixel-events/${ev.id}`, {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ enabled: !ev.enabled })
		});
		showToast(`"${ev.storeEvent}" ${ev.enabled ? "disabled" : "enabled"}.`);
	};
	const createAudience = async () => {
		if (!newAudName.trim()) return;
		const res = await fetch("/api/facebook/audiences", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				name: newAudName.trim(),
				type: newAudType
			})
		});
		if (res.ok) {
			const created = await res.json();
			setAudiences((p) => [created, ...p]);
			setNewAudName("");
			showToast(`Audience "${newAudName}" creation started.`);
		}
	};
	const toggleAudience = async (aud) => {
		const next = aud.status === "Active" ? "Paused" : "Active";
		setAudiences((p) => p.map((a) => a.id === aud.id ? {
			...a,
			status: next
		} : a));
		await fetch(`/api/facebook/audiences/${aud.id}`, {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ status: next })
		});
	};
	const deleteAudience = async (aud) => {
		setAudiences((p) => p.filter((a) => a.id !== aud.id));
		await fetch(`/api/facebook/audiences/${aud.id}`, { method: "DELETE" });
		showToast(`Audience "${aud.name}" deleted.`);
	};
	const testFbConn = async () => {
		setTestingConn(true);
		setTestResult(null);
		const res = await fetch("/api/channels/configs/facebook/test", { method: "POST" });
		if (res.ok) setTestResult(await res.json());
		setTestingConn(false);
	};
	const submitPost = async (status) => {
		if (!caption.trim()) {
			showToast("Caption is required.");
			return;
		}
		if (status === "Scheduled" && !scheduleTime) {
			showToast("Choose a scheduled time.");
			return;
		}
		setPostSubmitting(status === "Published" ? "posting" : status === "Scheduled" ? "scheduling" : "drafting");
		const body = {
			caption,
			imageUrl: imageUrl || linkCardImage || null,
			link: linkUrl || null,
			postType,
			scheduledFor: status === "Scheduled" ? scheduleTime : null,
			status,
			taggedProducts: taggedProducts.length > 0 ? taggedProducts : void 0
		};
		const res = await fetch("/api/facebook/posts", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body)
		});
		if (res.ok) {
			const created = await res.json();
			setPosts((p) => [created, ...p]);
			setCaption("");
			setImageUrl("");
			setLinkUrl("");
			setLinkCardImage("");
			setLinkCardTitle("");
			setLinkCardDomain("");
			setScheduleTime("");
			setTaggedProducts([]);
			showToast(status === "Published" ? "Post published to Facebook Page." : status === "Scheduled" ? `Post scheduled for ${scheduleTime}.` : "Draft saved.");
		}
		setPostSubmitting("idle");
	};
	const publishPost = async (post) => {
		setPublishingId(post.id);
		const res = await fetch(`/api/facebook/posts/${post.id}/publish`, {
			method: "POST",
			headers: { "Content-Type": "application/json" }
		});
		if (res.ok) {
			const updated = await res.json();
			setPosts((p) => p.map((x) => x.id === post.id ? updated : x));
			showToast("Post published to Facebook Page.");
		} else {
			const err = await res.json().catch(() => ({}));
			showToast(err.error || "Facebook publish failed.");
		}
		setPublishingId(null);
	};
	const deletePost = async (post) => {
		setPosts((p) => p.filter((x) => x.id !== post.id));
		await fetch(`/api/facebook/posts/${post.id}`, { method: "DELETE" });
		showToast("Post deleted.");
	};
	const useTemplate = async (tpl) => {
		setCaption(tpl.body);
		setPostType(tpl.postType);
		setShowTemplates(false);
		await fetch(`/api/facebook/post-templates/${tpl.id}/use`, { method: "PUT" });
		setPostTemplates((p) => p.map((t) => t.id === tpl.id ? {
			...t,
			usageCount: t.usageCount + 1
		} : t));
		showToast(`Template "${tpl.name}" loaded.`);
		captionRef.current?.focus();
	};
	const publishReel = async (e) => {
		e.preventDefault();
		if (!reelVideoFile && !reelVideoUrl.trim()) {
			showToast("Please upload a video file or provide a video URL for the Reel.");
			return;
		}
		setReelSubmitting(true);
		setReelStatusResult(null);
		try {
			const formData = new FormData();
			if (reelVideoFile) formData.append("video", reelVideoFile);
			else formData.append("videoUrl", reelVideoUrl.trim());
			if (reelTitle.trim()) formData.append("title", reelTitle.trim());
			if (reelDescription.trim()) formData.append("description", reelDescription.trim());
			if (reelTaggedProducts.length > 0) formData.append("productTags", JSON.stringify(reelTaggedProducts));
			const res = await fetch("/api/facebook/reels/publish", {
				method: "POST",
				body: formData
			});
			const data = await res.json();
			if (res.ok) {
				showToast("Reel published successfully!");
				setReelStatusResult(data);
				setReelTitle("");
				setReelDescription("");
				setReelVideoUrl("");
				setReelVideoFile(null);
				setReelTaggedProducts([]);
				if (reelFileInputRef.current) reelFileInputRef.current.value = "";
				loadAll();
			} else showToast(data.error || "Failed to publish Facebook Reel.");
		} catch (err) {
			showToast(err?.message || "Network error while publishing Reel.");
		} finally {
			setReelSubmitting(false);
		}
	};
	const publishStory = async (e) => {
		e.preventDefault();
		if (!storyMediaFile && !storyMediaUrl.trim()) {
			showToast("Please select a media file or URL for the Story.");
			return;
		}
		setStorySubmitting(true);
		try {
			const formData = new FormData();
			if (storyMediaFile) formData.append("media", storyMediaFile);
			else formData.append("mediaUrl", storyMediaUrl.trim());
			formData.append("mediaType", storyType);
			if (storyCaption.trim()) formData.append("caption", storyCaption.trim());
			if (storyTaggedProducts.length > 0) formData.append("productTags", JSON.stringify(storyTaggedProducts));
			const res = await fetch("/api/facebook/stories/publish", {
				method: "POST",
				body: formData
			});
			const data = await res.json();
			if (res.ok) {
				showToast(`Facebook ${storyType === "video" ? "Video" : "Photo"} Story published!`);
				setStoryMediaUrl("");
				setStoryCaption("");
				setStoryMediaFile(null);
				setStoryTaggedProducts([]);
				if (storyFileInputRef.current) storyFileInputRef.current.value = "";
				loadAll();
			} else showToast(data.error || "Failed to publish Page Story.");
		} catch (err) {
			showToast(err?.message || "Network error publishing Story.");
		} finally {
			setStorySubmitting(false);
		}
	};
	const publishedPosts = posts.filter((p) => p.status === "Published");
	const scheduledPosts = posts.filter((p) => p.status === "Scheduled");
	posts.filter((p) => p.status === "Draft");
	const filteredPosts = posts.filter((p) => postFilter === "All" || p.status === postFilter);
	const totalReach = publishedPosts.reduce((s, p) => s + p.reach, 0);
	const totalLikes = publishedPosts.reduce((s, p) => s + p.likes, 0);
	const configuredCredsCount = FB_CRED_FIELDS.filter((f) => !!fbCreds[f.key]).length;
	const tabs = [
		{
			key: "posts",
			label: "Live Posts",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRssFeed, {})
		},
		{
			key: "reels",
			label: "Facebook Reels",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSlowMotionVideo, {})
		},
		{
			key: "stories",
			label: "Page Stories",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutoAwesomeMotion, {})
		},
		{
			key: "credentials",
			label: "Real Credentials",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, {})
		},
		{
			key: "catalog",
			label: "Live Catalog",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStorage, {})
		},
		{
			key: "pixel",
			label: "Live Pixel Events",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTrackChanges, {})
		},
		{
			key: "audiences",
			label: "Live Audiences",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdGroup, {})
		},
		{
			key: "ads",
			label: "Live Ad Data",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdBarChart, {})
		}
	];
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex items-center justify-center min-h-screen",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "animate-spin text-[#006c49] text-3xl" })
		})
	});
	if (loadError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-center justify-center min-h-screen gap-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudOff, { className: "text-red-400 text-5xl" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-serif text-2xl font-semibold text-[#0b1c30]",
					children: "Could not load Facebook data"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-[Manrope] text-[#7c839b] text-sm",
					children: "This usually means your session has expired or the API server is restarting."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => {
						setLoadError(false);
						setLoading(true);
						loadAll();
					},
					className: "mt-2 px-6 py-3 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors rounded-lg flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "text-sm" }), " Try Again"]
				})
			]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-10 max-w-[1320px] mx-auto min-h-screen",
			children: [
				toast && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "fixed top-6 right-6 z-50 bg-black text-white px-6 py-3 rounded-lg shadow-2xl font-[Manrope] text-sm font-bold flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-[#6cf8bb] text-base" }), toast]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							href: "/channels",
							className: "inline-flex items-center gap-1.5 text-[#7c839b] hover:text-[#006c49] transition-colors font-[Manrope] font-bold text-xs tracking-widest uppercase mb-4 no-underline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowBack, { className: "text-base" }), " Channel Hub"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 mb-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-3xl text-[#0668E1]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-3xl sm:text-[36px] font-serif font-bold text-[#0b1c30]",
								children: "Meta Manager"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-[Manrope] text-[16px] text-[#7c839b] max-w-2xl",
							children: "Compose & schedule page posts, manage catalog rules, pixel events, and custom audiences."
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-start sm:items-end gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							href: "/chat",
							className: "no-underline",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: "flex items-center gap-1.5 text-xs font-[Manrope] font-bold text-white bg-[#006c49] hover:bg-[#005a3c] px-4 py-2 rounded-lg transition-all shadow-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-sm",
									children: "chat"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open CRM Inbox" })]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-col gap-2",
							children: connectionMeta.slice(0, 2).map((item) => {
								const conn = connections.find((c) => c.connectionKey === item.key);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 text-xs font-[Manrope]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${conn?.active ? "bg-[#006c49]" : "bg-amber-500"}` }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[#7c839b]",
											children: item.label
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `font-bold ${conn?.active ? "text-[#006c49]" : "text-amber-600"}`,
											children: conn?.active ? "Active" : "Paused"
										})
									]
								}, item.key);
							})
						})]
					})]
				}),
				metaStatus?.connected || fbCreds.source === "meta_business" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-8 p-5 bg-gradient-to-r from-emerald-50/70 to-teal-50/50 rounded-xl border border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-xl" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-serif font-bold text-sm text-emerald-950",
								children: "Meta Business Suite Connected"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-2 py-0.5 rounded-full text-[10px] font-[Manrope] font-bold bg-[#6cf8bb] text-[#00714d]",
								children: "ACTIVE"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs font-[Manrope] text-emerald-700 mt-0.5",
							children: [
								"Linked to ",
								metaStatus?.business?.name ? `"${metaStatus.business.name}"` : "Meta Business Suite",
								". Facebook Page, tokens, and catalog sync are managed automatically."
							]
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						id: "go-to-meta-login-banner-btn",
						href: "/channels/meta-business",
						className: "shrink-0 px-4 py-2.5 bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-800 font-[Manrope] font-bold text-xs tracking-wider uppercase rounded-lg transition-colors flex items-center gap-2 no-underline self-start sm:self-auto shadow-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Manage Meta Suite" })]
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-8 p-5 bg-gradient-to-r from-blue-50/70 to-indigo-50/50 rounded-xl border border-blue-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-10 h-10 rounded-xl bg-[#0668E1] text-white flex items-center justify-center shrink-0 shadow-xs",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-xl" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-serif font-bold text-sm text-[#0b1c30]",
							children: "One-Click Facebook & Meta Business Login"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
							children: "Authenticate via Facebook for Business to auto-discover Pages, Page Tokens, Catalog, and Instagram without copy-pasting tokens."
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						id: "go-to-meta-login-banner-btn",
						href: "/channels/meta-business",
						className: "shrink-0 px-4 py-2.5 bg-[#0668E1] hover:bg-blue-700 text-white font-[Manrope] font-bold text-xs tracking-wider uppercase rounded-lg transition-colors flex items-center gap-2 no-underline self-start sm:self-auto",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiMeta, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Launch Meta Business Login" })]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 md:grid-cols-4 gap-4 mb-8",
					children: connectionMeta.map((item) => {
						const active = connections.find((c) => c.connectionKey === item.key)?.active ?? false;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white p-4 rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xl shrink-0",
									children: item.icon
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-[Manrope] font-semibold text-sm",
									children: item.label
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => toggleConnection(item.key, !active),
								className: `relative w-10 h-5 rounded-full transition-colors duration-200 shrink-0 ${active ? "bg-[#006c49]" : "bg-slate-300"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${active ? "translate-x-5" : "translate-x-0.5"}` })
							})]
						}, item.key);
					})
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
									className: "text-lg",
									children: t.icon
								}),
								t.label,
								t.badge && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "bg-blue-500 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center",
									children: t.badge
								})
							]
						}, t.key))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-8",
						children: [
							activeTab === "posts" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-12 gap-8",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "col-span-12 lg:col-span-6 space-y-6",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-white rounded-xl border border-slate-200 p-6 space-y-5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-serif text-[20px] font-semibold text-slate-900",
											children: "Create a Post"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500 font-[Manrope]",
											children: "Draft, schedule, or publish posts directly to your linked Facebook Page."
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "space-y-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "font-[Manrope] font-bold text-[11px] tracking-widest uppercase text-[#45464d]",
															children: "Message / Caption"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-[10px] text-slate-400 font-[Manrope]",
															children: [caption.length, " chars"]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
														ref: captionRef,
														value: caption,
														onChange: (e) => setCaption(e.target.value),
														placeholder: "Write something engaging... Mention another page using the helper below!",
														rows: 4,
														className: "w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm outline-none transition-all focus:border-[#006c49] focus:ring-1 focus:ring-[#006c49]"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "text-xs font-bold text-[#0b1c30] flex items-center gap-1.5 font-[Manrope]",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-sm text-[#006c49]",
																	children: "alternate_email"
																}), "Mention Facebook Page"]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																onClick: () => setShowMentionSearch(!showMentionSearch),
																className: "text-xs text-[#0668E1] font-semibold hover:underline",
																children: showMentionSearch ? "Close search" : "Search Page to Tag"
															})]
														}),
														showMentionSearch && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "space-y-2",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "text",
																	value: mentionQuery,
																	onChange: (e) => {
																		setMentionQuery(e.target.value);
																		handleMentionSearch(e.target.value);
																	},
																	placeholder: "Type page name to search... (e.g. Vogue)",
																	className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs outline-none focus:border-[#006c49]"
																}),
																mentionLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[10px] text-slate-400 animate-pulse",
																	children: "Searching Meta Pages..."
																}),
																mentionResults.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "max-h-36 overflow-y-auto border border-slate-100 rounded-lg bg-white divide-y divide-slate-50",
																	children: mentionResults.map((page) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => insertMention(page.id, page.name),
																		className: "w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																			className: "font-semibold text-slate-800",
																			children: page.name
																		}), page.username && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																			className: "text-[10px] text-slate-400",
																			children: ["@", page.username]
																		})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: "px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[9px] font-mono",
																			children: [
																				"Tag @[",
																				page.id,
																				"]"
																			]
																		})]
																	}, page.id))
																}) : mentionQuery && !mentionLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[10px] text-slate-400",
																	children: "No pages found."
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-[10px] text-slate-500 leading-normal font-[Manrope]",
															children: [
																"Adding a mention inserts ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
																	className: "bg-slate-200/60 px-1 rounded font-mono font-bold text-slate-700",
																	children: "@[Page_ID]"
																}),
																" or ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
																	className: "bg-slate-200/60 px-1 rounded font-mono font-bold text-slate-700",
																	children: "@PageName"
																}),
																" into your text. ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "Note:" }),
																" Under Meta Platform Privacy rules, third-party APIs can tag public Facebook Pages and Instagram accounts, while tagging personal user profiles is restricted by Meta."
															]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "space-y-3 p-3.5 bg-slate-50/70 rounded-xl border border-slate-200",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
																className: "font-[Manrope] font-bold text-[11px] tracking-widest uppercase text-[#45464d] flex items-center gap-1.5",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-sm text-[#006c49]",
																	children: "image"
																}), "Post Photo / Media"]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex bg-slate-200/70 p-0.5 rounded-lg text-[11px] font-[Manrope] font-bold",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	onClick: () => setMediaSource("upload"),
																	className: `px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${mediaSource === "upload" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"}`,
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-xs" }), "Upload File"]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	onClick: () => setMediaSource("url"),
																	className: `px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${mediaSource === "url" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"}`,
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLink, { className: "text-xs" }), "Image URL"]
																})]
															})]
														}),
														mediaSource === "upload" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															ref: fileInputRef,
															type: "file",
															accept: "image/jpeg,image/png,image/webp,image/gif,image/avif",
															className: "hidden",
															onChange: (e) => {
																if (e.target.files && e.target.files[0]) handleFileUpload(e.target.files[0]);
															}
														}), !imageUrl ? linkUrl && linkCardImage ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "p-3 bg-[#f8f9ff] border border-emerald-300/80 rounded-xl space-y-2",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-between",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "text-[11px] font-bold text-[#006c49] font-[Manrope] flex items-center gap-1",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "material-symbols-outlined text-base",
																			children: "auto_awesome"
																		}), "Prefilled Link Card Image"]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "px-2 py-0.5 bg-emerald-100 text-[#006c49] text-[9px] font-mono font-bold rounded uppercase",
																		children: "Link Attachment Card"
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "relative rounded-lg overflow-hidden border border-slate-200 bg-white h-36 group",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
																		src: linkCardImage,
																		alt: "Prefilled card",
																		className: "w-full h-full object-cover"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																			type: "button",
																			onClick: () => fileInputRef.current?.click(),
																			className: "px-3 py-1.5 bg-white text-slate-800 text-xs font-bold rounded-lg shadow-sm hover:bg-slate-100 flex items-center gap-1 font-[Manrope]",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, {}), " Upload Custom File"]
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																			type: "button",
																			onClick: () => setImageUrl(""),
																			className: "px-3 py-1.5 bg-red-600 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-red-700 flex items-center gap-1 font-[Manrope]",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, {}), " Clear"]
																		})]
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-between text-[10px] text-slate-500 font-[Manrope]",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Prefilled for ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: linkCardTitle || linkCardDomain || "selected link" })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => fileInputRef.current?.click(),
																		className: "text-[#006c49] font-bold hover:underline",
																		children: "Upload custom image"
																	})]
																})
															]
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															onClick: () => fileInputRef.current?.click(),
															className: "border-2 border-dashed border-slate-300 hover:border-[#006c49] bg-white rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1.5 group",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "w-10 h-10 rounded-full bg-emerald-50 text-[#006c49] group-hover:scale-110 flex items-center justify-center transition-transform",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-xl" })
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-xs font-bold text-slate-800 font-[Manrope]",
																	children: uploadingImage ? "Uploading image to store media..." : "Click to select local image file"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[11px] text-slate-400 font-[Manrope]",
																	children: "PNG, JPG, WebP, GIF, AVIF up to 30MB"
																})
															]
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "relative rounded-xl overflow-hidden border border-slate-200 bg-white group",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
																	src: imageUrl,
																	alt: "Post attachment",
																	className: "w-full h-40 object-cover"
																}),
																imageUrl === linkCardImage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "absolute top-2 left-2 px-2 py-0.5 bg-emerald-900/80 backdrop-blur-xs text-white text-[10px] font-bold font-[Manrope] rounded shadow-xs flex items-center gap-1",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "material-symbols-outlined text-xs",
																		children: "auto_awesome"
																	}), "Prefilled from Link"]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => fileInputRef.current?.click(),
																		className: "px-3 py-1.5 bg-white text-slate-800 text-xs font-bold rounded-lg shadow-sm hover:bg-slate-100 flex items-center gap-1 font-[Manrope]",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, {}), " Change File"]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => setImageUrl(""),
																		className: "px-3 py-1.5 bg-red-600 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-red-700 flex items-center gap-1 font-[Manrope]",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, {}), " Remove"]
																	})]
																})
															]
														})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "space-y-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																value: imageUrl,
																onChange: (e) => setImageUrl(e.target.value),
																placeholder: "https://example.com/image.jpg",
																className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-[#006c49]"
															}), imageUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "relative rounded-xl overflow-hidden border border-slate-200 bg-white h-32",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
																	src: imageUrl,
																	alt: "Post preview",
																	className: "w-full h-full object-cover",
																	onError: () => setImageUploadError("Image failed to load from provided URL")
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => setImageUrl(""),
																	className: "absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-black text-white rounded-lg text-xs",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, {})
																})]
															})]
														}),
														imageUploadError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] text-red-600 font-[Manrope]",
															children: imageUploadError
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LinkAttachmentPicker, {
													value: linkUrl,
													onChange: (newUrl) => {
														setLinkUrl(newUrl);
														if (!newUrl) {
															setLinkCardImage("");
															setLinkCardTitle("");
															setLinkCardDomain("");
															if (imageUrl && imageUrl === linkCardImage) setImageUrl("");
														}
													},
													onImageDetected: (imgUrl, meta) => {
														setLinkCardImage(imgUrl);
														if (meta) {
															setLinkCardTitle(meta.title);
															setLinkCardDomain(meta.domain);
														}
														if (!imageUrl || imageUrl === linkCardImage) setImageUrl(imgUrl);
													},
													messageText: caption,
													label: "Link Attachment (Optional URL)",
													placeholder: "https://example.com/promo or select from store dropdown",
													hint: "Attach a clickable link card to your Facebook post. Supports auto-detection from caption, store presets, and catalog products."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "space-y-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "font-[Manrope] font-bold text-[11px] tracking-widest uppercase text-[#45464d]",
														children: "Post Type / Category"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
														value: postType,
														onChange: (e) => setPostType(e.target.value),
														className: "w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-[#006c49]",
														children: POST_TYPES.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: t,
															children: t
														}, t))
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductTagPicker, {
													platform: "facebook",
													targetType: "post",
													taggedProducts,
													onChange: setTaggedProducts,
													onAppendToCaption: (txt) => setCaption((prev) => `${prev}${txt}`),
													previewImageUrl: imageUrl || linkCardImage,
													maxTags: 20
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-4 bg-[#f8f9ff] rounded-xl border border-slate-100 space-y-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-4 text-xs font-[Manrope]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "flex items-center gap-1.5 font-bold cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "radio",
																name: "scheduleWhen",
																checked: scheduleWhen === "now",
																onChange: () => setScheduleWhen("now"),
																className: "accent-[#006c49]"
															}), "Publish Now"]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "flex items-center gap-1.5 font-bold cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "radio",
																name: "scheduleWhen",
																checked: scheduleWhen === "schedule",
																onChange: () => setScheduleWhen("schedule"),
																className: "accent-[#006c49]"
															}), "Schedule Post"]
														})]
													}), scheduleWhen === "schedule" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-1.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#7c839b]",
															children: "Schedule Date & Time"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "datetime-local",
															value: scheduleTime,
															onChange: (e) => setScheduleTime(e.target.value),
															className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-[#006c49]"
														})]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "flex justify-between items-center text-xs pt-1",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setShowTemplates(!showTemplates),
														className: "text-[#006c49] font-bold hover:underline flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-sm",
															children: "auto_awesome"
														}), showTemplates ? "Hide Templates" : "Use Post Template"]
													})
												}),
												showTemplates && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "p-4 bg-slate-50 rounded-xl border border-slate-150 space-y-3 max-h-48 overflow-y-auto",
													children: postTemplates.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-slate-400",
														children: "No templates saved yet."
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "space-y-2",
														children: postTemplates.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => useTemplate(t),
															className: "w-full text-left p-2.5 bg-white rounded border border-slate-100 hover:border-[#006c49] text-xs flex justify-between items-center transition-colors",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "truncate pr-4",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "font-semibold text-slate-800",
																	children: t.name
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[10px] text-slate-400 truncate",
																	children: t.body
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-mono",
																children: [
																	"Used ",
																	t.usageCount,
																	"x"
																]
															})]
														}, t.id))
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex gap-3 pt-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => submitPost(scheduleWhen === "schedule" ? "Scheduled" : "Published"),
														disabled: postSubmitting !== "idle",
														className: "flex-1 py-3 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] disabled:opacity-50 transition-colors rounded-lg flex items-center justify-center gap-2",
														children: postSubmitting === "posting" || postSubmitting === "scheduling" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Processing..." })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRssFeed, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: scheduleWhen === "schedule" ? "Schedule Post" : "Publish to Facebook" })] })
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => submitPost("Draft"),
														disabled: postSubmitting !== "idle",
														className: "px-5 py-3 border border-slate-200 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-slate-50 transition-colors rounded-lg flex items-center justify-center gap-2",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Save Draft" })
													})]
												})
											]
										})]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "col-span-12 lg:col-span-6 space-y-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-3 gap-4",
										children: [
											{
												label: "Published",
												value: publishedPosts.length,
												icon: "check_circle",
												cls: "text-[#006c49]"
											},
											{
												label: "Scheduled",
												value: scheduledPosts.length,
												icon: "schedule",
												cls: "text-blue-600"
											},
											{
												label: "Total Reach",
												value: fmt(totalReach),
												icon: "visibility",
												cls: "text-[#006c49]"
											}
										].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-[#f8f9ff] rounded-xl p-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 mb-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `material-symbols-outlined text-base ${s.cls}`,
													children: s.icon
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-[Manrope] font-bold text-[9px] tracking-widest uppercase text-[#7c839b]",
													children: s.label
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[20px] font-serif font-semibold",
												children: s.value
											})]
										}, s.label))
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between border-b border-slate-100 pb-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-serif text-[18px] font-semibold text-slate-900",
												children: "Post Feed"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex gap-1",
												children: [
													"All",
													"Published",
													"Scheduled",
													"Draft"
												].map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => setPostFilter(f),
													className: `px-2.5 py-1 rounded text-xs font-[Manrope] font-bold transition-all ${postFilter === f ? "bg-slate-100 text-black" : "text-slate-400 hover:text-black"}`,
													children: f
												}, f))
											})]
										}), filteredPosts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col items-center justify-center py-16 text-[#7c839b] font-[Manrope] bg-slate-50 rounded-xl border border-dashed border-slate-200",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-3xl mb-2 text-slate-300",
													children: "post_add"
												}),
												"No ",
												postFilter !== "All" ? postFilter.toLowerCase() : "",
												" posts found."
											]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "space-y-4 max-h-[600px] overflow-y-auto pr-1",
											children: filteredPosts.map((post) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "rounded-xl border overflow-hidden bg-white hover:shadow-xs transition-shadow",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "px-4 pt-4 pb-3",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-start justify-between mb-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center gap-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "w-8 h-8 rounded-full bg-[#006c49]/10 text-[#006c49] flex items-center justify-center font-bold text-xs",
																	children: "FB"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "font-[Manrope] font-bold text-xs text-[#0b1c30] leading-tight",
																	children: "Official Store Page"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[9px] text-[#7c839b] font-[Manrope]",
																	children: new Date(post.createdAt).toLocaleDateString()
																})] })]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${postStatusStyle[post.status] ?? "bg-slate-100"}`,
																children: post.status
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-sm font-[Manrope] text-[#0b1c30] whitespace-pre-line line-clamp-4 mb-3",
															children: post.caption
														}),
														post.imageUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
															src: post.imageUrl,
															alt: "",
															className: "w-full rounded-lg mb-3 object-cover max-h-48"
														}),
														post.link && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-xs font-[Manrope] text-[#006c49] bg-[#f0faf6] border border-[#c3eed8] rounded-lg px-3 py-1.5 break-all",
															children: post.link
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "mt-3 pt-3 border-t border-slate-50 flex items-center justify-between gap-3 text-xs text-slate-400 font-[Manrope]",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center gap-4",
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "flex items-center gap-1",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "material-symbols-outlined text-sm",
																			children: "thumb_up"
																		}), post.likes]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "flex items-center gap-1",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "material-symbols-outlined text-sm",
																			children: "chat_bubble"
																		}), post.comments]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "flex items-center gap-1",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "material-symbols-outlined text-sm",
																			children: "share"
																		}), post.shares]
																	})
																]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex gap-2",
																children: [post.status !== "Published" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	onClick: () => publishPost(post),
																	disabled: publishingId === post.id,
																	className: "px-2.5 py-1 rounded bg-[#006c49] text-white font-bold uppercase text-[9px] tracking-wider hover:bg-emerald-800 disabled:opacity-50",
																	children: publishingId === post.id ? "Publishing…" : "Publish Now"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	onClick: () => deletePost(post),
																	className: "p-1 text-slate-400 hover:text-red-600 transition-colors",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "material-symbols-outlined text-sm",
																		children: "delete"
																	})
																})]
															})]
														})
													]
												})
											}, post.id))
										})]
									})]
								})]
							}),
							activeTab === "reels" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-12 gap-8",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "col-span-12 lg:col-span-7 space-y-6",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-white rounded-xl border border-slate-200 p-6 space-y-5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "p-2 rounded-lg bg-pink-50 text-pink-600 text-lg",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSlowMotionVideo, {})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "font-serif text-[20px] font-semibold text-slate-900",
													children: "Publish Facebook Reel"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-slate-500 font-[Manrope]",
													children: "Upload and publish vertical short-form video reels directly to your Facebook Page using the official Meta Video API."
												})] })]
											}) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
												onSubmit: publishReel,
												className: "space-y-4",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-1.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "font-[Manrope] font-bold text-[11px] tracking-widest uppercase text-[#45464d]",
															children: ["Reel Video (MP4 / MOV) ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-red-500",
																children: "*"
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-between",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "text-xs font-[Manrope] text-slate-600",
																		children: "Select local file or provide URL"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => reelFileInputRef.current?.click(),
																		className: "px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-[Manrope] font-bold text-slate-700 hover:border-[#006c49] flex items-center gap-1.5 shadow-xs",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-sm text-[#006c49]" }), "Browse Video File"]
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	ref: reelFileInputRef,
																	type: "file",
																	accept: "video/mp4,video/quicktime,video/webm,video/x-msvideo",
																	className: "hidden",
																	onChange: (e) => {
																		const file = e.target.files?.[0];
																		if (file) {
																			setReelVideoFile(file);
																			setReelVideoUrl("");
																		}
																	}
																}),
																reelVideoFile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "flex items-center gap-2 truncate",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-emerald-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: "text-xs font-[Manrope] font-semibold text-emerald-900 truncate",
																			children: [
																				reelVideoFile.name,
																				" (",
																				(reelVideoFile.size / 1048576).toFixed(1),
																				" MB)"
																			]
																		})]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => {
																			setReelVideoFile(null);
																			if (reelFileInputRef.current) reelFileInputRef.current.value = "";
																		},
																		className: "text-red-600 hover:text-red-800 p-1 text-sm",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, {})
																	})]
																}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "text",
																	value: reelVideoUrl,
																	onChange: (e) => setReelVideoUrl(e.target.value),
																	placeholder: "Or enter hosted video URL (https://... or /api/uploads/...)",
																	className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-[#006c49]"
																}) })
															]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-1.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "font-[Manrope] font-bold text-[11px] tracking-widest uppercase text-[#45464d]",
															children: "Reel Title (Optional)"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "text",
															value: reelTitle,
															onChange: (e) => setReelTitle(e.target.value),
															placeholder: "e.g. Summer Collection Spotlight",
															className: "w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-[#006c49]"
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-1.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "font-[Manrope] font-bold text-[11px] tracking-widest uppercase text-[#45464d]",
															children: "Caption / Description"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
															value: reelDescription,
															onChange: (e) => setReelDescription(e.target.value),
															placeholder: "Write a captivating description with #hashtags for your Reel...",
															rows: 3,
															className: "w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-xs outline-none focus:border-[#006c49]"
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductTagPicker, {
														platform: "facebook",
														targetType: "reel",
														taggedProducts: reelTaggedProducts,
														onChange: setReelTaggedProducts,
														onAppendToCaption: (txt) => setReelDescription((prev) => `${prev}${txt}`),
														maxTags: 30
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "pt-2",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "submit",
															disabled: reelSubmitting || !reelVideoFile && !reelVideoUrl.trim(),
															className: "w-full py-3 bg-gradient-to-r from-pink-600 to-rose-600 text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:opacity-90 disabled:opacity-50 transition-opacity rounded-lg flex items-center justify-center gap-2 shadow-sm",
															children: reelSubmitting ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "animate-spin text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Uploading & Publishing Reel..." })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSlowMotionVideo, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Publish Facebook Reel" })] })
														})
													})
												]
											}),
											reelStatusResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2 mt-4",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2 text-emerald-800 font-bold text-xs font-[Manrope]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reel Created Successfully!" })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-xs text-emerald-700 font-mono",
														children: ["Video ID: ", reelStatusResult.videoId]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] text-emerald-600 font-[Manrope]",
														children: [
															"Status: ",
															reelStatusResult.status,
															". Meta is encoding and delivering your Reel to follower feeds."
														]
													})
												]
											})
										]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "col-span-12 lg:col-span-5 space-y-6",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-slate-50 rounded-xl border border-slate-200 p-6 space-y-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
												className: "font-serif text-[16px] font-bold text-slate-800 flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInfo, { className: "text-[#006c49]" }), " Facebook Reels Publishing Protocol"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-600 leading-relaxed font-[Manrope]",
												children: "Facebook Reels utilizes Meta's 3-Phase Resumable Upload protocol to ensure high reliability for video content:"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
												className: "space-y-2 text-xs font-[Manrope] text-slate-700 list-disc list-inside",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Phase 1 (Start):" }),
														" Calls ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "POST /{page_id}/video_reels" }),
														" to obtain an authorized session."
													] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Phase 2 (Transfer):" }),
														" Streams binary chunk bytes directly into ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "rupload.facebook.com" }),
														"."
													] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Phase 3 (Finish):" }),
														" Commits publication parameters with ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "video_state=PUBLISHED" }),
														"."
													] })
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-3 bg-white rounded-lg border border-slate-200 space-y-1 text-[11px] font-[Manrope]",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-bold text-slate-800",
														children: "Reel Specifications:"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-slate-600",
														children: "• Aspect ratio: 9:16 vertical orientation recommended"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-slate-600",
														children: "• Duration: 3 seconds to 90 seconds"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-slate-600",
														children: "• Container: MP4 or MOV format (H.264 video codec, AAC audio)"
													})
												]
											})
										]
									})
								})]
							}),
							activeTab === "stories" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-12 gap-8",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "col-span-12 lg:col-span-7 space-y-6",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-white rounded-xl border border-slate-200 p-6 space-y-5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "p-2 rounded-lg bg-indigo-50 text-indigo-600 text-lg",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutoAwesomeMotion, {})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-serif text-[20px] font-semibold text-slate-900",
												children: "Publish Page Story"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-500 font-[Manrope]",
												children: "Broadcast 24-hour visual photo or video stories to your Page's followers via the Facebook Stories API."
											})] })]
										}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
											onSubmit: publishStory,
											className: "space-y-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "space-y-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "font-[Manrope] font-bold text-[11px] tracking-widest uppercase text-[#45464d]",
														children: "Story Type"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-2 gap-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => {
																setStoryType("photo");
																setStoryMediaFile(null);
															},
															className: `p-3 rounded-lg border text-xs font-[Manrope] font-bold flex items-center justify-center gap-2 transition-colors ${storyType === "photo" ? "bg-indigo-50 border-indigo-500 text-indigo-700" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoCamera, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Photo Story" })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => {
																setStoryType("video");
																setStoryMediaFile(null);
															},
															className: `p-3 rounded-lg border text-xs font-[Manrope] font-bold flex items-center justify-center gap-2 transition-colors ${storyType === "video" ? "bg-indigo-50 border-indigo-500 text-indigo-700" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVideocam, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Video Story" })]
														})]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "space-y-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "font-[Manrope] font-bold text-[11px] tracking-widest uppercase text-[#45464d]",
														children: [
															storyType === "photo" ? "Story Photo (JPEG / PNG / WebP)" : "Story Video (MP4 / MOV)",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-red-500",
																children: "*"
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-xs font-[Manrope] text-slate-600",
																	children: "Select file or provide hosted URL"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	onClick: () => storyFileInputRef.current?.click(),
																	className: "px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-[Manrope] font-bold text-slate-700 hover:border-indigo-600 flex items-center gap-1.5 shadow-xs",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-sm text-indigo-600" }), "Browse Media File"]
																})]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																ref: storyFileInputRef,
																type: "file",
																accept: storyType === "photo" ? "image/*" : "video/*",
																className: "hidden",
																onChange: (e) => {
																	const file = e.target.files?.[0];
																	if (file) {
																		setStoryMediaFile(file);
																		setStoryMediaUrl("");
																	}
																}
															}),
															storyMediaFile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "p-3 bg-indigo-50 border border-indigo-200 rounded-lg flex items-center justify-between",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-2 truncate",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-indigo-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "text-xs font-[Manrope] font-semibold text-indigo-900 truncate",
																		children: [
																			storyMediaFile.name,
																			" (",
																			(storyMediaFile.size / 1048576).toFixed(1),
																			" MB)"
																		]
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => {
																		setStoryMediaFile(null);
																		if (storyFileInputRef.current) storyFileInputRef.current.value = "";
																	},
																	className: "text-red-600 hover:text-red-800 p-1 text-sm",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, {})
																})]
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																value: storyMediaUrl,
																onChange: (e) => setStoryMediaUrl(e.target.value),
																placeholder: "Or enter public media URL (https://... or /api/uploads/...)",
																className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-indigo-600"
															}) })
														]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "space-y-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "font-[Manrope] font-bold text-[11px] tracking-widest uppercase text-[#45464d]",
														children: "Story Note / Caption (Optional)"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														value: storyCaption,
														onChange: (e) => setStoryCaption(e.target.value),
														placeholder: "e.g. Flash sale ending in 24 hours!",
														className: "w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-indigo-600"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductTagPicker, {
													platform: "facebook",
													targetType: "story",
													taggedProducts: storyTaggedProducts,
													onChange: setStoryTaggedProducts,
													onAppendToCaption: (txt) => setStoryCaption((prev) => `${prev}${txt}`),
													maxTags: 20
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "pt-2",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "submit",
														disabled: storySubmitting || !storyMediaFile && !storyMediaUrl.trim(),
														className: "w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:opacity-90 disabled:opacity-50 transition-opacity rounded-lg flex items-center justify-center gap-2 shadow-sm",
														children: storySubmitting ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "animate-spin text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Publishing Story..." })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutoAwesomeMotion, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Publish to Facebook Stories" })] })
													})
												})
											]
										})]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "col-span-12 lg:col-span-5 space-y-6",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-slate-50 rounded-xl border border-slate-200 p-6 space-y-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
												className: "font-serif text-[16px] font-bold text-slate-800 flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInfo, { className: "text-indigo-600" }), " Page Stories API Workflow"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-600 leading-relaxed font-[Manrope]",
												children: "The Facebook Page Stories API supports both photo and video publishing modes:"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
												className: "space-y-2 text-xs font-[Manrope] text-slate-700 list-disc list-inside",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Photo Stories:" }),
													" Uploads an unpublished photo object to ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("code", { children: [
														"/",
														`{page_id}`,
														"/photos"
													] }),
													" (with ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "published=false" }),
													"), then posts the photo ID to ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("code", { children: [
														"/",
														`{page_id}`,
														"/photo_stories"
													] }),
													"."
												] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Video Stories:" }),
													" Initiates a 3-phase video upload session directly on ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("code", { children: [
														"/",
														`{page_id}`,
														"/video_stories"
													] }),
													" and activates delivery."
												] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-3 bg-white rounded-lg border border-slate-200 space-y-1 text-[11px] font-[Manrope]",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-bold text-slate-800",
														children: "Story Specifications:"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-slate-600",
														children: "• Aspect ratio: 9:16 vertical full screen"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-slate-600",
														children: "• Photo format: JPEG, PNG"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-slate-600",
														children: "• Video duration: up to 60 seconds"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-slate-600",
														children: "• Stories remain visible to Page followers for 24 hours"
													})
												]
											})
										]
									})
								})]
							}),
							activeTab === "credentials" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-12 gap-8",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "col-span-12 lg:col-span-7 space-y-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-serif text-[20px] font-semibold mb-1",
												children: "Meta API Credentials"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm text-[#7c839b] font-[Manrope]",
												children: "Enter your credentials from the Meta for Developers dashboard. Saved securely to the database."
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `text-[10px] font-[Manrope] font-bold uppercase tracking-widest px-3 py-1 rounded-full border ${configuredCredsCount === FB_CRED_FIELDS.length ? "bg-[#6cf8bb] text-[#00714d] border-[#6cf8bb]" : "bg-amber-50 text-amber-700 border-amber-200"}`,
												children: [
													configuredCredsCount,
													"/",
													FB_CRED_FIELDS.length,
													" Configured"
												]
											})]
										}),
										metaStatus?.connected || fbCreds.source === "meta_business" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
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
													children: "This Facebook Page was automatically discovered and linked from your Meta Business Suite login. Manual token entry is optional."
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
													children: "Use Meta Business Suite Login to authenticate directly with Facebook in one click."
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
													children: "Manual entry of Meta credentials is disabled in this environment."
												})] })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
												className: "space-y-2 text-xs font-[Manrope] text-slate-600 list-disc list-inside",
												children: FB_CRED_FIELDS.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-bold text-slate-800",
													children: f.label
												}) }, f.key))
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex gap-3 pt-2",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: testFbConn,
												disabled: testingConn,
												className: "px-6 py-3 border border-slate-200 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:border-[#006c49] hover:text-[#006c49] disabled:opacity-60 transition-colors rounded-lg flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `material-symbols-outlined text-sm ${testingConn ? "animate-spin" : ""}`,
													children: testingConn ? "refresh" : "wifi_tethering"
												}), testingConn ? "Testing…" : "Test Connection"]
											})
										}),
										testResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `p-4 rounded-xl border font-[Manrope] text-sm ${testResult.pass ? "bg-[#f0faf6] border-[#c3eed8] text-[#006c49]" : "bg-red-50 border-red-200 text-red-700"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 font-bold mb-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-base",
													children: testResult.pass ? "check_circle" : "error"
												}), testResult.pass ? `All credentials present — ${testResult.latency}ms` : "Missing required credentials"]
											}), !testResult.pass && testResult.missing && testResult.missing.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
												className: "mt-2 space-y-1 pl-6 list-disc text-xs text-red-600",
												children: testResult.missing.map((k) => {
													const field = FB_CRED_FIELDS.find((f) => f.key === k);
													return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
														className: "font-semibold",
														children: field?.label ?? k
													}, k);
												})
											})]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "col-span-12 lg:col-span-5 space-y-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-5 bg-[#f8f9ff] rounded-xl border border-slate-100 space-y-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
													className: "font-serif font-semibold flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-[#006c49] text-base",
														children: "webhook"
													}), "Meta Webhook Callback URL"]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-[#7c839b] font-[Manrope]",
													children: "Provide this URL in your Meta App Dashboard > Webhooks for Messenger and Facebook Page subscription events."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2 p-2.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "truncate",
														children: [typeof window !== "undefined" ? window.location.origin : "", "/api/webhooks/facebook"]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => {
															if (typeof window !== "undefined") {
																navigator.clipboard.writeText(`${window.location.origin}/api/webhooks/facebook`);
																showToast("Webhook URL copied to clipboard!");
															}
														},
														className: "px-2.5 py-1 bg-slate-900 text-white rounded font-[Manrope] text-[10px] font-bold uppercase tracking-wider shrink-0 hover:bg-slate-800",
														children: "Copy"
													})]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-5 bg-[#f8f9ff] rounded-xl border border-slate-100 space-y-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
												className: "font-serif font-semibold flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-[#006c49] text-base",
													children: "help"
												}), "Where to find your credentials"]
											}), [
												{
													step: "1",
													title: "Find your Page ID",
													body: "Go to your Facebook Page → click About (left sidebar) → scroll to the bottom. The Page ID is a long number shown under 'More info'."
												},
												{
													step: "2",
													title: "Create a Meta App",
													body: "Go to developers.facebook.com → My Apps → Create App. Choose Business type for commerce + ads access."
												},
												{
													step: "3",
													title: "Get App ID & Secret",
													body: "App Dashboard → Settings → Basic. Copy the App ID (public) and App Secret (keep private)."
												},
												{
													step: "4",
													title: "Generate Page Token",
													body: "Use Graph API Explorer → select your app and page → generate token → exchange for a long-lived token via the token debugger."
												},
												{
													step: "5",
													title: "Find Pixel ID",
													body: "Meta Business Manager → Events Manager → Data Sources → your Pixel → copy the Pixel ID from the overview."
												},
												{
													step: "6",
													title: "Ad Account ID",
													body: "Meta Business Manager → Ad Accounts → click your account. The ID appears as act_XXXXXXXXX in the URL."
												}
											].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-5 h-5 rounded-full bg-[#006c49] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5",
													children: s.step
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-[Manrope] font-bold text-sm mb-0.5",
													children: s.title
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-[#7c839b] font-[Manrope]",
													children: s.body
												})] })]
											}, s.step))]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "p-4 bg-amber-50 border border-amber-100 rounded-xl",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs font-[Manrope] text-amber-800 flex items-start gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-sm shrink-0 mt-0.5",
													children: "lock"
												}), "Credentials are stored in the database and never exposed in client-side code. Secret fields are masked during display."]
											})
										})
									]
								})]
							}),
							activeTab === "catalog" && catalog && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-6",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `flex items-center gap-4 p-4 rounded-xl border ${fbCreds["catalog_id"] ? "bg-[#f0faf6] border-[#c3eed8]" : "bg-amber-50 border-amber-200"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: `w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${fbCreds["catalog_id"] ? "bg-[#006c49]" : "bg-amber-400"}`,
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-white text-base",
													children: "database"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex-1 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#7c839b] mb-0.5",
													children: "Facebook Commerce Catalog ID"
												}), fbCreds["catalog_id"] ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "font-mono text-sm font-bold text-[#006c49]",
														children: fbCreds["catalog_id"]
													}), catalogInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-xs px-2 py-0.5 bg-[#d4f8e8] text-[#00714d] rounded font-semibold font-[Manrope]",
														children: [
															catalogInfo.name ?? "Live Catalog",
															" ",
															catalogInfo.product_count !== void 0 ? `(${catalogInfo.product_count} products)` : ""
														]
													})]
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-[Manrope] text-sm text-amber-700 font-semibold",
													children: "Not configured — enter your Catalog ID in the API Credentials tab to enable product sync."
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => setActiveTab("credentials"),
												className: `shrink-0 px-4 py-2 rounded-lg font-[Manrope] font-bold text-xs tracking-widest uppercase transition-colors ${fbCreds["catalog_id"] ? "border border-[#006c49] text-[#006c49] hover:bg-[#006c49] hover:text-white" : "bg-amber-600 text-white hover:bg-amber-700"}`,
												children: fbCreds["catalog_id"] ? "Edit" : "Set Catalog ID"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 md:grid-cols-2 gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col justify-between gap-3 p-4 rounded-xl border bg-slate-50 border-slate-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2 mb-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-base text-[#1877F2]",
														children: "rss_feed"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-[Manrope] font-bold text-[11px] tracking-widest uppercase text-slate-800",
														children: "Meta Commerce XML Data Feed"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500 font-[Manrope] mb-2",
													children: "Automated scheduled feed for Facebook Shop & Instagram Shopping."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("code", {
													className: "font-mono text-xs text-slate-700 bg-white p-2 rounded border border-slate-200 block truncate select-all",
													children: [typeof window !== "undefined" ? window.location.origin : "", "/api/facebook/catalog/feed.xml"]
												})
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 pt-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: () => {
														if (typeof window !== "undefined") {
															navigator.clipboard.writeText(`${window.location.origin}/api/facebook/catalog/feed.xml`);
															showToast("Catalog XML Feed URL copied!");
														}
													},
													className: "px-3 py-1.5 rounded-lg font-[Manrope] font-bold text-xs tracking-wider uppercase bg-[#1877F2] text-white hover:bg-blue-700 transition-colors flex items-center gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-xs",
														children: "content_copy"
													}), " Copy XML Feed"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
													href: "/api/facebook/catalog/feed.xml",
													target: "_blank",
													rel: "noreferrer",
													className: "px-3 py-1.5 rounded-lg font-[Manrope] font-bold text-xs tracking-wider uppercase border border-slate-300 text-slate-700 hover:bg-white transition-colors flex items-center gap-1.5 no-underline",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-xs",
														children: "open_in_new"
													}), " Test Feed"]
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col justify-between gap-3 p-4 rounded-xl border bg-slate-50 border-slate-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2 mb-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-base text-amber-600",
														children: "reviews"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-[Manrope] font-bold text-[11px] tracking-widest uppercase text-slate-800",
														children: "Ratings & Reviews CSV Feed"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500 font-[Manrope] mb-2",
													children: "Feed for Meta Commerce product star ratings and buyer reviews."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("code", {
													className: "font-mono text-xs text-slate-700 bg-white p-2 rounded border border-slate-200 block truncate select-all",
													children: [typeof window !== "undefined" ? window.location.origin : "", "/api/facebook/reviews-feed.csv"]
												})
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 pt-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: () => {
														if (typeof window !== "undefined") {
															navigator.clipboard.writeText(`${window.location.origin}/api/facebook/reviews-feed.csv`);
															showToast("Reviews Feed CSV URL copied!");
														}
													},
													className: "px-3 py-1.5 rounded-lg font-[Manrope] font-bold text-xs tracking-wider uppercase bg-slate-900 text-white hover:bg-slate-800 transition-colors flex items-center gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-xs",
														children: "content_copy"
													}), " Copy Reviews Feed"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
													href: "/api/facebook/reviews-feed.csv",
													target: "_blank",
													rel: "noreferrer",
													className: "px-3 py-1.5 rounded-lg font-[Manrope] font-bold text-xs tracking-wider uppercase border border-slate-300 text-slate-700 hover:bg-white transition-colors flex items-center gap-1.5 no-underline",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-xs",
														children: "open_in_new"
													}), " Test CSV"]
												})]
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-12 gap-8",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "col-span-12 lg:col-span-7 space-y-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "font-serif text-[20px] font-semibold mb-1",
													children: "Category Filter"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm text-[#7c839b] font-[Manrope] mb-4",
													children: "Select which product categories sync to Facebook Commerce."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-cols-2 gap-2",
													children: ALL_CATEGORIES.map((cat) => {
														const on = catalog.includedCategories.includes(cat);
														return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															onClick: () => toggleCategory(cat),
															className: `flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-[Manrope] font-semibold text-left transition-all ${on ? "bg-[#eff4ff] border-[#006c49] text-[#006c49]" : "bg-white border-slate-200 text-slate-400"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-sm",
																children: on ? "check_box" : "check_box_outline_blank"
															}), cat]
														}, cat);
													})
												})
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "font-serif text-[18px] font-semibold mb-1",
													children: "Price Range Filter"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm text-[#7c839b] font-[Manrope] mb-3",
													children: "Only sync products within this price range."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "flex items-center gap-4",
													children: [{
														label: "Min Price",
														val: catalog.minPrice,
														setVal: (v) => updatePriceRange(v, catalog.maxPrice)
													}, {
														label: "Max Price",
														val: catalog.maxPrice,
														setVal: (v) => updatePriceRange(catalog.minPrice, v)
													}].map((f, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex-1 space-y-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
															children: f.label
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-slate-400 font-[Manrope]",
																children: "$"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "number",
																defaultValue: f.val,
																onBlur: (e) => f.setVal(Number(e.target.value)),
																className: "bg-transparent outline-none font-[Manrope] text-sm w-full"
															})]
														})]
													}, i))
												})
											] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "col-span-12 lg:col-span-5 space-y-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-5 bg-[#f8f9ff] rounded-xl",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "font-serif font-semibold mb-3",
													children: "Sync Preview"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "space-y-2 text-sm font-[Manrope]",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex justify-between",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[#7c839b]",
																children: "Categories included"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "font-bold",
																children: [
																	catalog.includedCategories.length,
																	"/",
																	ALL_CATEGORIES.length
																]
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex justify-between",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[#7c839b]",
																children: "Est. products to sync"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-bold",
																children: catalog.includedCategories.length * 178
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex justify-between",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[#7c839b]",
																children: "Price range"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "font-bold",
																children: [
																	"$",
																	catalog.minPrice,
																	" – $",
																	catalog.maxPrice
																]
															})]
														})
													]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 rounded-xl",
												style: { background: "linear-gradient(135deg,#0b1c30,#006c49)" },
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-white font-serif text-[15px] font-semibold mb-1",
														children: "Ready to push?"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-white/60 text-xs font-[Manrope] mb-4",
														children: [
															"Sync ",
															catalog.includedCategories.length,
															" categories to Facebook Commerce."
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: runSync,
														disabled: syncState === "syncing",
														className: "w-full bg-white text-black py-2.5 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#6cf8bb] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 rounded-lg",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `material-symbols-outlined text-sm ${syncState === "syncing" ? "animate-spin" : ""}`,
															children: "refresh"
														}), syncState === "syncing" ? "Syncing…" : syncState === "done" ? "Synced ✓" : "Run Sync"]
													})
												]
											})]
										})]
									})
								]
							}),
							activeTab === "pixel" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between items-center mb-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-serif text-[20px] font-semibold mb-1",
										children: "Pixel Event Mapping"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-[#7c839b] font-[Manrope]",
										children: "Map store events to Facebook Pixel standard events for precise ad attribution."
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] font-[Manrope] font-bold text-[#7c839b] uppercase tracking-widest block",
											children: "Pixel ID"
										}), fbCreds.pixel_id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
											className: "text-sm font-mono text-[#006c49]",
											children: fbCreds.pixel_id
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => setActiveTab("credentials"),
											className: "text-xs font-[Manrope] font-bold text-amber-600 hover:text-black transition-colors flex items-center gap-1 ml-auto",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-xs",
												children: "warning"
											}), "Not set"]
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-2",
									children: pixelEvents.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `flex items-center gap-4 p-4 rounded-xl border transition-all ${ev.enabled ? "bg-[#f8f9ff] border-slate-100" : "bg-white border-dashed border-slate-200 opacity-60"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex-1 grid grid-cols-2 gap-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#7c839b] mb-0.5",
												children: "Store Event"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-[Manrope] font-semibold text-sm",
												children: ev.storeEvent
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-slate-300 text-sm",
													children: "arrow_forward"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#7c839b] mb-0.5",
													children: "Facebook Event"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
													className: "font-mono text-sm text-[#006c49]",
													children: ev.fbEvent
												})] })]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => togglePixelEvent(ev),
											className: `relative w-10 h-5 rounded-full transition-colors duration-200 shrink-0 ${ev.enabled ? "bg-[#006c49]" : "bg-slate-300"}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${ev.enabled ? "translate-x-5" : "translate-x-0.5"}` })
										})]
									}, ev.id))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-6 p-4 bg-amber-50 border border-amber-100 rounded-xl",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm font-[Manrope] text-amber-800 flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-sm",
											children: "info"
										}), "Changes saved to database. Verify events in Facebook Events Manager before going live."]
									})
								})
							] }),
							activeTab === "audiences" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-serif text-[20px] font-semibold mb-1",
										children: "Custom Audiences"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-[#7c839b] font-[Manrope]",
										children: "Sync customer segments to Facebook for precision ad targeting."
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-3 mb-6 p-4 bg-[#f8f9ff] rounded-xl",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											value: newAudName,
											onChange: (e) => setNewAudName(e.target.value),
											onKeyDown: (e) => e.key === "Enter" && createAudience(),
											placeholder: "Audience name…",
											className: "flex-1 bg-white border border-slate-200 rounded-lg px-4 py-2 text-sm font-[Manrope] outline-none focus:border-[#006c49]"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											value: newAudType,
											onChange: (e) => setNewAudType(e.target.value),
											className: "bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-[Manrope] outline-none focus:border-[#006c49]",
											children: [
												"Custom",
												"Lookalike",
												"Retargeting"
											].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: t }, t))
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: createAudience,
											className: "px-5 py-2 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors rounded-lg flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-sm",
												children: "add"
											}), " Create"]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-3",
									children: audiences.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between p-4 bg-white border border-slate-100 rounded-xl",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-9 h-9 bg-[#eff4ff] rounded-lg flex items-center justify-center",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-[#006c49] text-base",
													children: "group"
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-[Manrope] font-bold text-sm",
												children: a.name
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 mt-0.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-[10px] font-[Manrope] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${audienceTypeStyle[a.type] ?? "bg-slate-100 text-slate-600"}`,
													children: a.type
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-xs text-[#7c839b] font-[Manrope]",
													children: [a.size, " users"]
												})]
											})] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-[10px] font-[Manrope] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${audienceStatusStyle[a.status] ?? "bg-slate-100 text-slate-500"}`,
													children: a.status
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => toggleAudience(a),
													className: "text-xs font-[Manrope] text-[#7c839b] hover:text-[#006c49] border border-slate-200 px-3 py-1 rounded transition-colors",
													children: a.status === "Active" ? "Pause" : "Resume"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => deleteAudience(a),
													className: "text-[#7c839b] hover:text-red-500 transition-colors",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-base",
														children: "delete"
													})
												})
											]
										})]
									}, a.id))
								})
							] }),
							activeTab === "ads" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: !fbCreds.ad_account_id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col items-center justify-center py-20 gap-5 text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-16 h-16 rounded-2xl bg-[#f8f9ff] flex items-center justify-center",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-3xl text-[#c6c6cd]",
											children: "bar_chart"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-serif text-[20px] font-semibold mb-2",
										children: "No Ad Account connected"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm font-[Manrope] text-[#7c839b] max-w-sm leading-relaxed",
										children: [
											"Add your ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Ad Account ID" }),
											" in the API Credentials tab to unlock ad performance data. Format: ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
												className: "bg-slate-100 px-1 rounded text-xs",
												children: "act_XXXXXXXXX"
											})
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setActiveTab("credentials"),
										className: "px-6 py-2.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-all rounded-lg flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-sm",
											children: "key"
										}), "Go to API Credentials"]
									})
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-8",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between items-center",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-serif text-[20px] font-semibold",
											children: "Ad Performance Overview"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] font-[Manrope] text-[#7c839b] font-bold flex items-center gap-1 mt-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-xs",
												children: "info"
											}), "Live data only"]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[10px] font-[Manrope] text-[#7c839b]",
											children: ["Account: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
												className: "text-black font-mono",
												children: fbCreds.ad_account_id
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-2 md:grid-cols-4 gap-5",
										children: [
											{
												label: "Impressions",
												value: fmt(totalReach),
												note: "live posts"
											},
											{
												label: "Engagement",
												value: fmt(totalLikes + totalReach),
												note: "live totals"
											},
											{
												label: "Comments",
												value: fmt(publishedPosts.reduce((s, p) => s + p.comments, 0)),
												note: "live posts"
											},
											{
												label: "Shares",
												value: fmt(publishedPosts.reduce((s, p) => s + p.shares, 0)),
												note: "live posts"
											}
										].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-5 bg-[#f8f9ff] rounded-xl",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#7c839b] mb-2",
													children: m.label
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[28px] font-serif font-semibold",
													children: m.value
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] font-bold mt-1 text-[#7c839b]",
													children: m.note
												})
											]
										}, m.label))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-4 pt-4 border-t border-slate-100",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between items-center",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "font-serif text-[18px] font-semibold text-slate-900",
													children: "Campaigns Manager"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-slate-500 font-[Manrope]",
													children: "Monitor, launch, and paused ad campaigns on Meta Ads Network."
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: () => setShowCreateCampaign(!showCreateCampaign),
													className: "px-4 py-2 bg-[#006c49] text-white hover:bg-emerald-800 transition-colors rounded-lg font-[Manrope] font-bold text-xs flex items-center gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-sm",
														children: showCreateCampaign ? "close" : "add"
													}), showCreateCampaign ? "Cancel" : "Create Campaign"]
												})]
											}),
											showCreateCampaign && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
												onSubmit: handleCreateCampaign,
												className: "bg-slate-50 rounded-xl border border-slate-200 p-6 space-y-4",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-bold font-[Manrope] text-slate-700 uppercase tracking-wider",
														children: "New Meta Campaign Setup"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 md:grid-cols-2 gap-4",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "space-y-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "text-[10px] font-bold uppercase tracking-wider text-slate-500 font-[Manrope]",
																children: "Campaign Name"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																required: true,
																value: newCampaignName,
																onChange: (e) => setNewCampaignName(e.target.value),
																placeholder: "e.g. Autumn Luxury Collection Launch",
																className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "space-y-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "text-[10px] font-bold uppercase tracking-wider text-slate-500 font-[Manrope]",
																children: "Objective"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
																value: newCampaignObjective,
																onChange: (e) => setNewCampaignObjective(e.target.value),
																className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]",
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																		value: "OUTCOMES_SALES",
																		children: "Sales & Conversions (Recommended)"
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																		value: "OUTCOMES_TRAFFIC",
																		children: "Traffic Boost"
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																		value: "OUTCOMES_ENGAGEMENT",
																		children: "Engagement / Page Likes"
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																		value: "OUTCOMES_LEADS",
																		children: "Leads Generation"
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																		value: "OUTCOMES_AWARENESS",
																		children: "Awareness & Reach"
																	})
																]
															})]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 md:grid-cols-2 gap-4",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "space-y-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "text-[10px] font-bold uppercase tracking-wider text-slate-500 font-[Manrope]",
																children: "Daily Budget (EUR)"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "number",
																min: 1,
																max: 1e3,
																value: newCampaignBudget,
																onChange: (e) => setNewCampaignBudget(Number(e.target.value)),
																className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "space-y-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "text-[10px] font-bold uppercase tracking-wider text-slate-500 font-[Manrope]",
																children: "Initial Status"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
																value: newCampaignStatus,
																onChange: (e) => setNewCampaignStatus(e.target.value),
																className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																	value: "PAUSED",
																	children: "Paused (Draft Mode)"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																	value: "ACTIVE",
																	children: "Active (Live Immediately)"
																})]
															})]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex gap-3 pt-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "submit",
															disabled: campaignSubmitting,
															className: "px-5 py-2.5 bg-black text-white hover:bg-[#006c49] font-[Manrope] font-bold text-xs uppercase tracking-widest rounded-lg flex items-center gap-1.5 disabled:opacity-50",
															children: campaignSubmitting ? "Creating..." : "Submit Campaign"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => setShowCreateCampaign(false),
															className: "px-5 py-2.5 border border-slate-200 rounded-lg font-[Manrope] text-xs font-bold text-slate-600 hover:bg-slate-100",
															children: "Cancel"
														})]
													})
												]
											}),
											campaignsLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-400 animate-pulse font-[Manrope]",
												children: "Loading campaigns from Meta Graph API..."
											}) : campaignsErr ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 bg-red-50 border border-red-100 text-red-700 rounded-xl text-xs font-[Manrope]",
												children: [
													campaignsErr,
													". Make sure your App Secret & Page Token are valid. Showing Sandbox Mode fallbacks:",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "space-y-3 mt-3",
														children: [
															{
																id: "camp_112233",
																name: "Luxe Fall Runway Showcase",
																status: "ACTIVE",
																objective: "OUTCOMES_SALES",
																daily_budget: 25
															},
															{
																id: "camp_445566",
																name: "Premium Accessories Brand Push",
																status: "PAUSED",
																objective: "OUTCOMES_AWARENESS",
																daily_budget: 10
															},
															{
																id: "camp_778899",
																name: "Retargeting Cart Abandoners",
																status: "ACTIVE",
																objective: "OUTCOMES_SALES",
																daily_budget: 15.5
															}
														].map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex justify-between items-center p-3 bg-white border border-slate-100 rounded-lg text-slate-800",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "font-bold",
																children: c.name
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "text-[10px] text-slate-500 font-mono",
																children: [
																	"ID: ",
																	c.id,
																	" | ",
																	c.objective
																]
															})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "text-right flex items-center gap-3",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "font-semibold",
																	children: [c.daily_budget, " EUR/day"]
																}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: `px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${c.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`,
																	children: c.status
																})]
															})]
														}, c.id))
													})
												]
											}) : campaigns.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-400 font-[Manrope]",
												children: "No campaigns found on this Meta Ads account."
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "space-y-3",
												children: campaigns.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex justify-between items-center p-4 bg-white border border-slate-100 rounded-xl shadow-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-[Manrope] font-bold text-sm text-slate-900",
														children: c.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[10px] text-slate-500 font-mono mt-0.5",
														children: [
															"ID: ",
															c.id,
															" | Objective: ",
															c.objective
														]
													})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-4",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-right",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-xs font-bold text-slate-800 font-[Manrope]",
																children: c.daily_budget ? `${(Number(c.daily_budget) / 100).toFixed(2)} EUR/day` : "No limit"
															})
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${c.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-[#7c839b]"}`,
															children: c.status
														})]
													})]
												}, c.id))
											})
										]
									})
								]
							}) })
						]
					})]
				})
			]
		})
	});
}
export { AdminFacebookPage as default };

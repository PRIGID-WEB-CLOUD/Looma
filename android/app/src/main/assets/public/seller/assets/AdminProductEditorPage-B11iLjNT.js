import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Ir as require_react } from "./vendor-icons-Ysi-2o-0.js";
import { c as useSearch, o as useLocation, s as useParams, t as Link } from "./vendor-react-B2HafUQq.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminProductEditorPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var STATUS_OPTS = [
	"ACTIVE",
	"DRAFT",
	"ARCHIVED"
];
var STATUS_LABEL = {
	ACTIVE: {
		label: "Published",
		cls: "text-[#00714d] bg-[#6cf8bb]/30"
	},
	DRAFT: {
		label: "Draft",
		cls: "text-[#45464d] bg-[#e5eeff]"
	},
	ARCHIVED: {
		label: "Archived",
		cls: "text-[#ba1a1a] bg-[#ffdad6]"
	}
};
function VariantRow({ v, onSave, onDelete }) {
	const [editing, setEditing] = (0, import_react.useState)(false);
	const displayName = v.name || [v.color, v.size].filter(Boolean).join(" / ") || [v.size, v.color].filter(Boolean).join(" / ") || "Standard Variant";
	const numPrice = typeof v.price === "number" ? v.price : parseFloat(String(v.price ?? 0)) || 0;
	const numStock = typeof v.stock === "number" ? v.stock : parseInt(String(v.stock ?? 0), 10) || 0;
	const [form, setForm] = (0, import_react.useState)({
		...v,
		name: displayName,
		price: numPrice,
		stock: numStock,
		sku: v.sku || ""
	});
	const stockCls = numStock === 0 ? "bg-[#ba1a1a]" : numStock < 5 ? "bg-amber-400" : "bg-[#006c49]";
	if (editing) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
		className: "border-b border-[#e5eeff] bg-[#f8f9ff]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "py-3 pr-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					className: "w-full border border-[#c6c6cd] rounded px-2 py-1 text-sm font-[Manrope] outline-none",
					value: form.name,
					onChange: (e) => setForm((f) => ({
						...f,
						name: e.target.value
					})),
					placeholder: "e.g. Black / L"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "py-3 pr-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "absolute left-2 top-1/2 -translate-y-1/2 text-[#45464d] text-xs",
						children: "$"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "w-full border border-[#c6c6cd] rounded pl-5 pr-2 py-1 text-sm font-[Manrope] outline-none",
						type: "number",
						step: "0.01",
						min: "0",
						value: form.price,
						onChange: (e) => setForm((f) => ({
							...f,
							price: parseFloat(e.target.value) || 0
						}))
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "py-3 pr-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					className: "w-full border border-[#c6c6cd] rounded px-2 py-1 text-sm font-[Manrope] outline-none",
					value: form.sku,
					onChange: (e) => setForm((f) => ({
						...f,
						sku: e.target.value
					})),
					placeholder: "SKU-001"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "py-3 pr-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					className: "w-20 border border-[#c6c6cd] rounded px-2 py-1 text-sm font-[Manrope] outline-none",
					type: "number",
					min: "0",
					value: form.stock,
					onChange: (e) => setForm((f) => ({
						...f,
						stock: parseInt(e.target.value) || 0
					}))
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
				className: "py-3 flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => {
						onSave(form);
						setEditing(false);
					},
					className: "px-3 py-1 bg-black text-white text-[10px] font-[Manrope] font-bold uppercase tracking-widest hover:bg-[#006c49] transition-colors",
					children: "Save"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => setEditing(false),
					className: "px-3 py-1 border border-[#c6c6cd] text-[10px] font-[Manrope] font-bold uppercase tracking-widest hover:bg-[#eff4ff] transition-colors",
					children: "Cancel"
				})]
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
		className: "border-b border-[#e5eeff] group hover:bg-[#f8f9ff] transition-colors",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
				className: "py-4 pr-3 font-[Manrope] text-sm text-[#0b1c30] flex items-center gap-2",
				children: [v.color && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-4 h-4 rounded-sm shrink-0 border border-slate-200",
					style: { background: v.color.toLowerCase() }
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: displayName })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
				className: "py-4 pr-3 font-[Manrope] text-sm text-[#0b1c30]",
				children: ["$", numPrice.toFixed(2)]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "py-4 pr-3 font-[Manrope] text-sm text-[#7c839b]",
				children: v.sku || "—"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "py-4 pr-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex items-center gap-1.5 text-sm font-[Manrope]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `inline-block w-2 h-2 rounded-full ${stockCls}` }), numStock === 0 ? "Out of stock" : `${numStock} in stock`]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "py-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							setForm({
								...v,
								name: displayName,
								price: numPrice,
								stock: numStock,
								sku: v.sku || ""
							});
							setEditing(true);
						},
						className: "text-[#45464d] hover:text-black transition-colors",
						title: "Edit",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-base",
							children: "edit"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => onDelete(v.id),
						className: "text-[#45464d] hover:text-[#ba1a1a] transition-colors",
						title: "Delete",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-base",
							children: "delete"
						})
					})]
				})
			})
		]
	});
}
function AdminProductEditorPage() {
	const [, setLocation] = useLocation();
	const queryClient = useQueryClient();
	const search = useSearch();
	const routeParams = useParams();
	const searchParams = new URLSearchParams(search || (typeof window !== "undefined" ? window.location.search : ""));
	const productId = routeParams?.id || searchParams.get("id");
	const isEdit = !!productId;
	const [form, setForm] = (0, import_react.useState)({
		name: "",
		description: "",
		price: "",
		compareAtPrice: "",
		imageUrl: "",
		categoryId: "",
		status: "ACTIVE",
		tags: [],
		tagInput: "",
		seoTitle: "",
		seoDescription: "",
		trackQuantity: true,
		metaSyncEnabled: true
	});
	const [images, setImages] = (0, import_react.useState)([]);
	const [newImageUrl, setNewImageUrl] = (0, import_react.useState)("");
	const [showUrlInput, setShowUrlInput] = (0, import_react.useState)(false);
	const [isUploading, setIsUploading] = (0, import_react.useState)(false);
	const [uploadError, setUploadError] = (0, import_react.useState)(null);
	const [isDragging, setIsDragging] = (0, import_react.useState)(false);
	const fileInputRef = (0, import_react.useRef)(null);
	const [previewTab, setPreviewTab] = (0, import_react.useState)("detail");
	const [previewDevice, setPreviewDevice] = (0, import_react.useState)("desktop");
	const [iframeKey, setIframeKey] = (0, import_react.useState)(0);
	const [activePreviewImg, setActivePreviewImg] = (0, import_react.useState)(null);
	const [fullscreenPreview, setFullscreenPreview] = (0, import_react.useState)(false);
	const [variants, setVariants] = (0, import_react.useState)([]);
	const [showNewVariant, setShowNewVariant] = (0, import_react.useState)(false);
	const [newVariant, setNewVariant] = (0, import_react.useState)({
		name: "",
		price: "",
		sku: "",
		stock: "0",
		color: ""
	});
	const [showMatrixGen, setShowMatrixGen] = (0, import_react.useState)(false);
	const [matrixSizes, setMatrixSizes] = (0, import_react.useState)("XS, S, M, L, XL");
	const [matrixColors, setMatrixColors] = (0, import_react.useState)("Black, Ivory, Gold");
	const [matrixStock, setMatrixStock] = (0, import_react.useState)("10");
	const [isGeneratingMatrix, setIsGeneratingMatrix] = (0, import_react.useState)(false);
	const [matrixSuccessMsg, setMatrixSuccessMsg] = (0, import_react.useState)(null);
	const handleGenerateMatrix = async () => {
		setIsGeneratingMatrix(true);
		setMatrixSuccessMsg(null);
		try {
			const sizes = matrixSizes.split(",").map((s) => s.trim()).filter(Boolean);
			const colors = matrixColors.split(",").map((c) => c.trim()).filter(Boolean);
			if (sizes.length === 0 || colors.length === 0) {
				alert("Please enter at least one size and one color.");
				return;
			}
			const defaultPriceVal = form.price ? parseFloat(form.price) : 0;
			const defaultStockVal = parseInt(matrixStock) || 10;
			if (!productId) {
				const generated = [];
				const prodPrefix = (form.name || "PROD").replace(/[^a-zA-Z0-9]/g, "").substring(0, 4).toUpperCase();
				for (const size of sizes) for (const color of colors) {
					const cleanSize = size.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
					const cleanColor = color.replace(/[^a-zA-Z0-9]/g, "").substring(0, 3).toUpperCase();
					generated.push({
						id: `local-matrix-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
						name: `${color} / ${size}`,
						size,
						color,
						price: defaultPriceVal,
						stock: defaultStockVal,
						sku: `${prodPrefix}-${cleanSize}-${cleanColor}`
					});
				}
				setVariants((vs) => {
					const existingKeys = new Set(vs.map((v) => `${(v.size || "").toLowerCase()}_${(v.color || "").toLowerCase()}`));
					const newOnly = generated.filter((g) => !existingKeys.has(`${g.size?.toLowerCase()}_${g.color?.toLowerCase()}`));
					setMatrixSuccessMsg(`Generated ${newOnly.length} variant combination(s)! Click Save Product to persist them.`);
					return [...vs, ...newOnly];
				});
				return;
			}
			const res = await fetch(`/api/products/${productId}/generate-variants`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					sizes,
					colors,
					defaultPrice: defaultPriceVal,
					defaultStock: defaultStockVal
				})
			});
			const data = await res.json();
			if (res.ok) {
				const mapped = (data.variants || []).map((v) => ({
					...v,
					name: v.name || [v.color, v.size].filter(Boolean).join(" / ") || [v.size, v.color].filter(Boolean).join(" / ") || "Standard",
					price: Number(v.price ?? defaultPriceVal),
					stock: Number(v.stock ?? defaultStockVal)
				}));
				setVariants(mapped);
				setMatrixSuccessMsg(`Generated ${data.createdCount} new variant combination(s)!`);
				queryClient.invalidateQueries({ queryKey: ["product", productId] });
			} else alert(data.error || "Failed to generate variant matrix.");
		} catch (err) {
			console.error("Matrix generation error", err);
			alert("Error generating matrix.");
		} finally {
			setIsGeneratingMatrix(false);
		}
	};
	const [error, setError] = (0, import_react.useState)(null);
	const [saved, setSaved] = (0, import_react.useState)(false);
	const [lastSaved, setLastSaved] = (0, import_react.useState)(null);
	const [showSeoEdit, setShowSeoEdit] = (0, import_react.useState)(false);
	const descRef = (0, import_react.useRef)(null);
	const { data: categories = [] } = useQuery({
		queryKey: ["categories"],
		queryFn: async () => {
			const res = await fetch("/api/categories");
			if (!res.ok) throw new Error("Failed");
			return res.json();
		}
	});
	const { data: existingProduct, isLoading: productLoading, isError: productError } = useQuery({
		queryKey: ["product", productId],
		queryFn: async () => {
			const res = await fetch(`/api/products/${productId}`);
			if (!res.ok) throw new Error("Product not found");
			return res.json();
		},
		enabled: isEdit
	});
	(0, import_react.useEffect)(() => {
		if (existingProduct) {
			let parsedTags = [];
			if (Array.isArray(existingProduct.tags)) parsedTags = existingProduct.tags.filter((t) => typeof t === "string" && t.trim().length > 0);
			else if (typeof existingProduct.tags === "string" && existingProduct.tags.trim()) try {
				const parsed = JSON.parse(existingProduct.tags);
				parsedTags = Array.isArray(parsed) ? parsed.filter((t) => typeof t === "string" && t.trim().length > 0) : existingProduct.tags.split(",").map((t) => t.trim()).filter(Boolean);
			} catch {
				parsedTags = existingProduct.tags.split(",").map((t) => t.trim()).filter(Boolean);
			}
			let parsedImages = [];
			if (Array.isArray(existingProduct.images)) parsedImages = existingProduct.images.filter((u) => typeof u === "string" && u.trim().length > 0);
			else if (typeof existingProduct.images === "string" && existingProduct.images.trim()) try {
				const parsed = JSON.parse(existingProduct.images);
				parsedImages = Array.isArray(parsed) ? parsed.filter((u) => typeof u === "string" && u.trim().length > 0) : [];
			} catch {
				parsedImages = [];
			}
			setForm({
				name: existingProduct.name,
				description: existingProduct.description,
				price: String(existingProduct.price),
				compareAtPrice: existingProduct.compareAtPrice ? String(existingProduct.compareAtPrice) : "",
				imageUrl: existingProduct.imageUrl ?? "",
				categoryId: existingProduct.categoryId,
				status: existingProduct.status || "ACTIVE",
				tags: parsedTags,
				tagInput: "",
				seoTitle: existingProduct.seoTitle ?? "",
				seoDescription: existingProduct.seoDescription ?? "",
				trackQuantity: existingProduct.trackQuantity !== false,
				metaSyncEnabled: existingProduct.metaSyncEnabled !== false
			});
			setImages(parsedImages);
			if (existingProduct.variants) setVariants(existingProduct.variants);
		}
	}, [existingProduct]);
	(0, import_react.useEffect)(() => {
		if (!form.categoryId && categories.length > 0) setForm((f) => ({
			...f,
			categoryId: f.categoryId || categories[0].id
		}));
	}, [categories, form.categoryId]);
	const mutation = useMutation({
		mutationFn: async () => {
			const allImages = form.imageUrl ? [form.imageUrl, ...images.filter((i) => i !== form.imageUrl)] : images;
			const primaryImage = allImages[0] || null;
			const url = isEdit ? `/api/products/${productId}` : "/api/products";
			const res = await fetch(url, {
				method: isEdit ? "PUT" : "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					name: form.name.trim(),
					description: form.description,
					price: form.price ? parseFloat(form.price) : 0,
					compareAtPrice: form.compareAtPrice ? parseFloat(form.compareAtPrice) : null,
					imageUrl: primaryImage,
					images: allImages,
					categoryId: form.categoryId || null,
					status: form.status,
					tags: form.tags,
					seoTitle: form.seoTitle || null,
					seoDescription: form.seoDescription || null,
					trackQuantity: form.trackQuantity,
					metaSyncEnabled: form.metaSyncEnabled
				})
			});
			if (!res.ok) {
				const d = await res.json();
				const msg = d.error || (d.issues ? d.issues.map((i) => `${i.path || i.field || "field"}: ${i.message}`).join(", ") : "Failed to save product");
				throw new Error(msg);
			}
			return res.json();
		},
		onSuccess: async (data) => {
			queryClient.invalidateQueries({ queryKey: ["admin-products"] });
			setLastSaved(/* @__PURE__ */ new Date());
			setSaved(true);
			setTimeout(() => setSaved(false), 2e3);
			const targetProdId = productId || data?.id;
			if (targetProdId && variants.some((v) => v.id.startsWith("local-"))) {
				const localVars = variants.filter((v) => v.id.startsWith("local-"));
				for (const lv of localVars) try {
					let size = lv.size || "";
					let color = lv.color || "";
					if (!size && !color && lv.name) {
						const parts = lv.name.split("/").map((s) => s.trim());
						if (parts.length >= 2) {
							color = parts[0];
							size = parts[1];
						} else size = lv.name;
					}
					await fetch(`/api/products/${targetProdId}/variants`, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							size,
							color,
							price: lv.price,
							stock: lv.stock,
							sku: lv.sku
						})
					});
				} catch {}
			}
			if (!isEdit && data?.id) setLocation(`/products/edit?id=${data.id}`);
		},
		onError: (e) => setError(e.message)
	});
	const saveVariant = (0, import_react.useCallback)(async (v) => {
		setVariants((vs) => vs.map((x) => x.id === v.id ? v : x));
		if (!productId || v.id.startsWith("local-")) return;
		let size = v.size || "";
		let color = v.color || "";
		if (!size && !color && v.name) {
			const parts = v.name.split("/").map((s) => s.trim());
			if (parts.length >= 2) {
				color = parts[0];
				size = parts[1];
			} else size = v.name;
		}
		await fetch(`/api/products/${productId}/variants/${v.id}`, {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				size,
				color,
				price: v.price,
				stock: v.stock,
				sku: v.sku
			})
		});
	}, [productId]);
	const deleteVariant = (0, import_react.useCallback)(async (id) => {
		setVariants((vs) => vs.filter((v) => v.id !== id));
		if (!productId || id.startsWith("local-")) return;
		await fetch(`/api/products/${productId}/variants/${id}`, { method: "DELETE" });
	}, [productId]);
	const addVariant = async () => {
		if (!newVariant.name && !newVariant.color) return;
		const priceVal = parseFloat(newVariant.price) || (form.price ? parseFloat(form.price) : 0);
		const stockVal = parseInt(newVariant.stock) || 0;
		let size = "";
		let color = newVariant.color || "";
		if (newVariant.name) {
			const parts = newVariant.name.split("/").map((s) => s.trim());
			if (parts.length >= 2) {
				color = parts[0];
				size = parts[1];
			} else size = newVariant.name;
		}
		const nameVal = newVariant.name || [color, size].filter(Boolean).join(" / ") || "Standard";
		if (!productId) {
			const localVar = {
				id: `local-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
				name: nameVal,
				size,
				color,
				price: priceVal,
				stock: stockVal,
				sku: newVariant.sku || `${(form.name || "PROD").substring(0, 4).toUpperCase()}-${(size || "VAR").toUpperCase()}`
			};
			setVariants((vs) => [...vs, localVar]);
			setNewVariant({
				name: "",
				price: "",
				sku: "",
				stock: "0",
				color: ""
			});
			setShowNewVariant(false);
			return;
		}
		const res = await fetch(`/api/products/${productId}/variants`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				size,
				color,
				price: priceVal,
				stock: stockVal,
				sku: newVariant.sku
			})
		});
		if (res.ok) {
			const v = await res.json();
			setVariants((vs) => [...vs, {
				...v,
				name: nameVal
			}]);
			setNewVariant({
				name: "",
				price: "",
				sku: "",
				stock: "0",
				color: ""
			});
			setShowNewVariant(false);
		}
	};
	const handleFilesUpload = async (files) => {
		const fileList = Array.from(files).filter((f) => f.type.startsWith("image/"));
		if (fileList.length === 0) {
			setUploadError("Please select valid image files (JPG, PNG, WEBP, GIF, SVG, AVIF).");
			return;
		}
		setIsUploading(true);
		setUploadError(null);
		const formData = new FormData();
		fileList.forEach((f) => formData.append("files", f));
		try {
			const res = await fetch("/api/upload", {
				method: "POST",
				body: formData
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || "Failed to upload image(s).");
			const uploadedUrls = data.urls || (data.url ? [data.url] : []);
			if (uploadedUrls.length > 0) {
				setImages((prev) => {
					const combined = [...prev, ...uploadedUrls];
					return Array.from(new Set(combined));
				});
				if (!form.imageUrl) setForm((f) => ({
					...f,
					imageUrl: uploadedUrls[0]
				}));
				if (!activePreviewImg) setActivePreviewImg(uploadedUrls[0]);
			}
		} catch (err) {
			setUploadError(err.message || "Failed to upload images. Please check the file format and try again.");
		} finally {
			setIsUploading(false);
			if (fileInputRef.current) fileInputRef.current.value = "";
		}
	};
	const handleDragOver = (e) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragging(true);
	};
	const handleDragLeave = (e) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragging(false);
	};
	const handleDrop = (e) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragging(false);
		if (e.dataTransfer.files && e.dataTransfer.files.length > 0) handleFilesUpload(e.dataTransfer.files);
	};
	const addImageUrl = () => {
		if (!newImageUrl.trim()) return;
		setImages((imgs) => [...imgs, newImageUrl.trim()]);
		if (!form.imageUrl) setForm((f) => ({
			...f,
			imageUrl: newImageUrl.trim()
		}));
		setNewImageUrl("");
		setShowUrlInput(false);
	};
	const removeImage = (url) => {
		setImages((imgs) => imgs.filter((i) => i !== url));
		if (form.imageUrl === url) {
			const remaining = images.filter((i) => i !== url);
			setForm((f) => ({
				...f,
				imageUrl: remaining[0] ?? ""
			}));
		}
		if (activePreviewImg === url) {
			const remaining = images.filter((i) => i !== url);
			setActivePreviewImg(remaining[0] ?? null);
		}
	};
	const addTag = () => {
		const t = form.tagInput.trim();
		if (t && !form.tags.includes(t)) setForm((f) => ({
			...f,
			tags: [...f.tags, t],
			tagInput: ""
		}));
	};
	const insertFormat = (pre, post) => {
		const ta = descRef.current;
		if (!ta) return;
		const { selectionStart: s, selectionEnd: e, value } = ta;
		const selected = value.slice(s, e);
		const newVal = value.slice(0, s) + pre + selected + post + value.slice(e);
		setForm((f) => ({
			...f,
			description: newVal
		}));
		setTimeout(() => {
			ta.setSelectionRange(s + pre.length, e + pre.length);
			ta.focus();
		}, 0);
	};
	const handleSubmit = (e) => {
		e?.preventDefault();
		setError(null);
		if (!form.name || !form.description || !form.price || !form.categoryId) {
			setError("Please fill in all required fields (name, description, price, category).");
			return;
		}
		mutation.mutate();
	};
	const seoTitle = form.seoTitle || form.name || "Product";
	form.seoDescription || form.description.slice(0, 120);
	const allImages = form.imageUrl ? [form.imageUrl, ...images.filter((i) => i !== form.imageUrl)] : images;
	const storefrontOrigin = (() => {
		if (typeof window !== "undefined") {
			if (window.location.port === "3005") return `${window.location.protocol}//${window.location.hostname}:3000`;
			return window.location.origin;
		}
		return "https://prigidcommerce.com";
	})();
	const liveProductUrl = productId ? `${storefrontOrigin}/products/${encodeURIComponent(productId)}` : null;
	const selectedCategoryName = categories.find((c) => c.id === form.categoryId)?.name || "Boutique Collection";
	const fallbackPreviewImg = "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?q=80&w=1000&auto=format&fit=crop";
	const currentPreviewImage = activePreviewImg && allImages.includes(activePreviewImg) ? activePreviewImg : allImages[0] || fallbackPreviewImg;
	const stCfg = STATUS_LABEL[form.status] ?? STATUS_LABEL.ACTIVE;
	const lastSavedStr = lastSaved ? `Last saved ${Math.round((Date.now() - lastSaved.getTime()) / 6e4)} min ago` : isEdit ? "Unsaved changes" : "Not yet saved";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "main",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-8 bg-[#f8f9ff] min-h-screen",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 mb-2 flex-wrap sm:flex-nowrap",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								href: "/catalog",
								className: "text-[#7c839b] hover:text-black transition-colors text-sm font-[Manrope] flex items-center gap-1 no-underline shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-sm",
									children: "arrow_back"
								}), " Back to Catalog"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[#c6c6cd]",
								children: "·"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `text-[11px] font-[Manrope] font-bold tracking-widest uppercase px-2 py-0.5 rounded shrink-0 ${stCfg.cls}`,
								children: stCfg.label
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-[Manrope] text-[#7c839b] shrink-0",
								children: lastSavedStr
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-3xl sm:text-[48px] font-serif font-bold leading-tight text-black",
						children: form.name || (isEdit ? "Edit Product" : "New Product")
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 w-full sm:w-auto",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							href: "/catalog",
							className: "flex-1 sm:flex-none",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "w-full px-6 py-2 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#eff4ff] transition-all",
								children: "Discard"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => handleSubmit(),
							disabled: mutation.isPending,
							className: "flex-1 sm:flex-none px-8 py-2.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-all shadow-md disabled:opacity-60 flex items-center justify-center gap-2",
							children: [mutation.isPending && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-sm animate-spin",
								children: "autorenew"
							}), mutation.isPending ? "Saving..." : saved ? "Saved!" : isEdit ? "Save Changes" : "Create Product"]
						})]
					})]
				}),
				isEdit && productLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-6 p-4 bg-emerald-50 text-[#006c49] text-sm font-[Manrope] rounded-lg flex items-center gap-2 border border-[#c3eed8]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-base animate-spin",
						children: "autorenew"
					}), " Loading product details..."]
				}),
				isEdit && productError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-6 p-4 bg-[#ffdad6] text-[#93000a] text-sm font-[Manrope] rounded-lg flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-base",
							children: "error"
						}), " Product not found or could not be loaded."]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						href: "/catalog",
						className: "font-bold underline text-xs uppercase tracking-wider text-[#93000a] hover:opacity-80",
						children: "Return to Catalog"
					})]
				}),
				error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-6 p-4 bg-[#ffdad6] text-[#93000a] text-sm font-[Manrope] rounded-lg flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-base",
							children: "error"
						}),
						" ",
						error
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("form", {
					onSubmit: handleSubmit,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-12 gap-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "col-span-12 lg:col-span-8 flex flex-col gap-6",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "bg-white p-6 rounded-lg shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-[24px] font-serif font-semibold text-black mb-6",
										children: "General Information"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-6",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
											children: ["Product Name ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#ba1a1a]",
												children: "*"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg focus:border-black px-4 py-3 font-[Manrope] outline-none transition-colors",
											type: "text",
											value: form.name,
											onChange: (e) => setForm((f) => ({
												...f,
												name: e.target.value
											})),
											placeholder: "Enter product name"
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
											children: ["Description ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#ba1a1a]",
												children: "*"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "border border-[#c6c6cd] rounded-lg overflow-hidden focus-within:border-black transition-colors",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "bg-[#eff4ff] px-4 py-2 border-b border-[#c6c6cd] flex items-center gap-4",
												children: [
													{
														icon: "format_bold",
														action: () => insertFormat("**", "**")
													},
													{
														icon: "format_italic",
														action: () => insertFormat("_", "_")
													},
													{
														icon: "list",
														action: () => insertFormat("\n- ", "")
													},
													{
														icon: "link",
														action: () => insertFormat("[", "](url)")
													}
												].map(({ icon, action }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: action,
													className: "text-[#45464d] hover:text-black transition-colors",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-lg",
														children: icon
													})
												}, icon))
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
												ref: descRef,
												className: "w-full bg-[#f8f9ff] border-none focus:ring-0 px-4 py-3 font-[Manrope] text-[#0b1c30] outline-none resize-none",
												rows: 6,
												value: form.description,
												onChange: (e) => setForm((f) => ({
													...f,
													description: e.target.value
												})),
												placeholder: "Describe the product in detail..."
											})]
										})] })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: `bg-white p-6 rounded-lg shadow-[0px_4px_20px_rgba(15,23,42,0.05)] transition-all ${isDragging ? "ring-2 ring-black bg-[#eff4ff]/50" : ""}`,
									onDragOver: handleDragOver,
									onDragLeave: handleDragLeave,
									onDrop: handleDrop,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap justify-between items-center gap-3 mb-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
												className: "text-[24px] font-serif font-semibold text-black flex items-center gap-2",
												children: ["Media Gallery", allImages.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-xs font-[Manrope] text-[#7c839b] font-normal",
													children: [
														"(",
														allImages.length,
														" ",
														allImages.length === 1 ? "image" : "images",
														")"
													]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
												children: "Drag & drop product images, or upload from your computer. The first image is the primary store photo."
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														ref: fileInputRef,
														type: "file",
														accept: "image/jpeg,image/png,image/webp,image/gif,image/avif,image/svg+xml",
														multiple: true,
														onChange: (e) => e.target.files && handleFilesUpload(e.target.files),
														className: "hidden"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: isUploading,
														onClick: () => fileInputRef.current?.click(),
														className: "px-4 py-2 bg-black text-white text-[11px] font-[Manrope] font-bold uppercase tracking-widest hover:bg-[#006c49] transition-colors rounded-lg flex items-center gap-1.5 shadow-sm disabled:opacity-60",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-base",
															children: "upload_file"
														}), isUploading ? "Uploading..." : "Upload Photos"]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setShowUrlInput((v) => !v),
														className: "px-3 py-2 border border-[#c6c6cd] text-[#45464d] hover:text-black text-[11px] font-[Manrope] font-bold uppercase tracking-widest hover:bg-[#eff4ff] transition-colors rounded-lg flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-base",
															children: "link"
														}), showUrlInput ? "Hide URL" : "Paste URL"]
													})
												]
											})]
										}),
										uploadError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mb-4 p-3.5 bg-[#ffdad6] text-[#93000a] text-xs font-[Manrope] rounded-lg flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-base",
													children: "error"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploadError })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setUploadError(null),
												className: "text-[#93000a] hover:opacity-70",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-base",
													children: "close"
												})
											})]
										}),
										isUploading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mb-4 p-4 bg-[#e5eeff] rounded-lg border border-[#c6c6cd] flex items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-xl text-[#006c49] animate-spin",
												children: "autorenew"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-xs font-[Manrope] text-[#0b1c30]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-bold",
													children: "Uploading and saving local image(s)..."
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[#7c839b]",
													children: "Adding directly to your store media inventory"
												})]
											})]
										}),
										showUrlInput && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex gap-2 mb-4 p-3 bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: "flex-1 bg-white border border-[#c6c6cd] rounded-lg px-4 py-2 text-sm font-[Manrope] outline-none focus:border-black transition-colors",
												placeholder: "Paste image URL (e.g. https://...)...",
												value: newImageUrl,
												onChange: (e) => setNewImageUrl(e.target.value),
												onKeyDown: (e) => e.key === "Enter" && (e.preventDefault(), addImageUrl())
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: addImageUrl,
												className: "px-4 py-2 bg-black text-white text-[10px] font-[Manrope] font-bold uppercase tracking-widest hover:bg-[#006c49] transition-colors rounded-lg",
												children: "Add URL"
											})]
										}),
										allImages.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 sm:grid-cols-4 gap-3",
											children: [allImages.map((url, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												onClick: () => setActivePreviewImg(url),
												className: `relative group cursor-pointer overflow-hidden rounded-lg border transition-all ${i === 0 ? "col-span-2 row-span-2 border-black shadow-md" : "aspect-square border-[#c6c6cd] hover:border-black"} ${activePreviewImg === url ? "ring-2 ring-[#006c49]" : ""}`,
												style: i === 0 ? { aspectRatio: "1/1" } : {},
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
														src: url,
														alt: `Product image ${i + 1}`,
														className: "w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
													}),
													i === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "absolute top-2 left-2 bg-black text-white text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded shadow pointer-events-none flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-xs",
															children: "star"
														}), " Primary"]
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "absolute top-2 left-2 bg-black/60 text-white text-[9px] font-bold px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity",
														children: ["#", i + 1]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: (e) => {
															e.stopPropagation();
															removeImage(url);
														},
														title: "Remove image",
														className: "absolute top-2 right-2 w-7 h-7 bg-white/95 hover:bg-[#ffdad6] text-[#ba1a1a] rounded-full flex items-center justify-center shadow opacity-0 group-hover:opacity-100 transition-opacity z-10",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-sm leading-none",
															children: "close"
														})
													}),
													i !== 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: (e) => {
																e.stopPropagation();
																setImages((imgs) => [url, ...imgs.filter((x) => x !== url)]);
																setForm((f) => ({
																	...f,
																	imageUrl: url
																}));
																setActivePreviewImg(url);
															},
															title: "Set as primary",
															className: "px-3 py-1.5 bg-white text-black text-[10px] font-[Manrope] font-bold uppercase tracking-widest rounded-md shadow flex items-center gap-1 hover:bg-black hover:text-white transition-colors",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-xs",
																children: "star"
															}), " Set Primary"]
														})
													})
												]
											}, url)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												onClick: () => fileInputRef.current?.click(),
												className: "border-2 border-dashed border-[#c6c6cd] flex flex-col items-center justify-center gap-2 text-[#7c839b] hover:bg-[#eff4ff] hover:border-black hover:text-black transition-all rounded-lg aspect-square cursor-pointer group",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-3xl group-hover:scale-110 transition-transform",
													children: "add_photo_alternate"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest",
													children: "Add More"
												})]
											})]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											onClick: () => fileInputRef.current?.click(),
											className: "border-2 border-dashed border-[#c6c6cd] rounded-xl flex flex-col items-center justify-center gap-3 py-12 px-6 text-[#7c839b] hover:bg-[#eff4ff]/60 hover:border-black transition-all cursor-pointer text-center group",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-14 h-14 rounded-full bg-[#f8f9ff] group-hover:bg-white flex items-center justify-center border border-[#c6c6cd] group-hover:border-black transition-colors shadow-sm",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-3xl text-black",
														children: "cloud_upload"
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-base font-[Manrope] font-bold text-black mb-1",
													children: ["Drag & drop images here, or ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[#006c49] underline",
														children: "browse local files"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] text-[#7c839b]",
													children: "Supports JPG, PNG, WEBP, GIF, AVIF up to 20MB per file."
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "flex items-center gap-3 mt-1",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														className: "px-5 py-2 bg-black text-white text-[11px] font-[Manrope] font-bold uppercase tracking-widest rounded-lg group-hover:bg-[#006c49] transition-colors shadow-sm",
														children: "Select from Computer"
													})
												})
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "bg-white p-6 rounded-lg shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-[24px] font-serif font-semibold text-black mb-6",
											children: "Product Variants"
										}),
										!isEdit && variants.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mb-4 p-3 bg-[#e6f4ea] rounded-lg text-xs font-[Manrope] text-[#137333] flex items-center gap-2 font-semibold",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-sm",
													children: "check_circle"
												}),
												variants.length,
												" staged variant(s) ready — click Save Product to save them with this product."
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "overflow-x-auto",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
												className: "w-full text-left",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
													className: "border-b border-[#c6c6cd]",
													children: [
														"Variant",
														"Price",
														"SKU",
														"Stock",
														""
													].map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-3 pr-3 text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d]",
														children: h
													}, h))
												}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [
													variants.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VariantRow, {
														v,
														onSave: saveVariant,
														onDelete: deleteVariant
													}, v.id)),
													showNewVariant && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
														className: "border-b border-[#e5eeff] bg-[#f8f9ff]",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																className: "py-3 pr-3",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	className: "w-full border border-[#c6c6cd] rounded px-2 py-1 text-sm font-[Manrope] outline-none",
																	placeholder: "e.g. Black / L",
																	value: newVariant.name,
																	onChange: (e) => setNewVariant((n) => ({
																		...n,
																		name: e.target.value
																	}))
																})
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																className: "py-3 pr-3",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "relative",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "absolute left-2 top-1/2 -translate-y-1/2 text-[#45464d] text-xs",
																		children: "$"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																		className: "w-full border border-[#c6c6cd] rounded pl-5 pr-2 py-1 text-sm font-[Manrope] outline-none",
																		type: "number",
																		step: "0.01",
																		min: "0",
																		placeholder: "0.00",
																		value: newVariant.price,
																		onChange: (e) => setNewVariant((n) => ({
																			...n,
																			price: e.target.value
																		}))
																	})]
																})
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																className: "py-3 pr-3",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	className: "w-full border border-[#c6c6cd] rounded px-2 py-1 text-sm font-[Manrope] outline-none",
																	placeholder: "SKU-001",
																	value: newVariant.sku,
																	onChange: (e) => setNewVariant((n) => ({
																		...n,
																		sku: e.target.value
																	}))
																})
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																className: "py-3 pr-3",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	className: "w-20 border border-[#c6c6cd] rounded px-2 py-1 text-sm font-[Manrope] outline-none",
																	type: "number",
																	min: "0",
																	value: newVariant.stock,
																	onChange: (e) => setNewVariant((n) => ({
																		...n,
																		stock: e.target.value
																	}))
																})
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
																className: "py-3 flex items-center gap-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: addVariant,
																	className: "px-3 py-1 bg-black text-white text-[10px] font-[Manrope] font-bold uppercase tracking-widest hover:bg-[#006c49] transition-colors",
																	children: "Add"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => setShowNewVariant(false),
																	className: "px-3 py-1 border border-[#c6c6cd] text-[10px] font-[Manrope] font-bold uppercase tracking-widest hover:bg-[#eff4ff] transition-colors",
																	children: "Cancel"
																})]
															})
														]
													}),
													variants.length === 0 && !showNewVariant && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														colSpan: 5,
														className: "py-8 text-center text-sm font-[Manrope] text-[#7c839b]",
														children: "No variants yet — generate a matrix or add custom variants below."
													}) })
												] })]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-6 pt-6 border-t border-[#e5eeff]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between mb-4",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
													className: "text-sm font-[Manrope] font-bold text-black flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-base text-[#006c49]",
														children: "auto_awesome"
													}), "Automated Variant Matrix Generator"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-[#7c839b]",
													children: "Generate matrix combinations of sizes and colors in 1 click."
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setShowMatrixGen((v) => !v),
													className: "px-3 py-1.5 border border-[#c6c6cd] text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] hover:bg-[#f8f9ff] transition-colors rounded-lg flex items-center gap-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-sm",
														children: showMatrixGen ? "expand_less" : "grid_on"
													}), showMatrixGen ? "Hide Generator" : "Open Matrix Generator"]
												})]
											}), showMatrixGen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 bg-[#f8f9ff] border border-[#c6c6cd] rounded-xl space-y-4",
												children: [
													matrixSuccessMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "p-3 bg-[#e6f4ea] text-[#137333] text-xs font-[Manrope] font-bold rounded-lg flex items-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-base",
															children: "check_circle"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: matrixSuccessMsg })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-1",
															children: "Sizes (Comma-separated)"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															className: "w-full bg-white border border-[#c6c6cd] rounded-lg px-3 py-2 text-xs font-[Manrope] outline-none focus:border-black",
															value: matrixSizes,
															onChange: (e) => setMatrixSizes(e.target.value),
															placeholder: "e.g. XS, S, M, L, XL"
														})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-1",
															children: "Colors (Comma-separated)"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															className: "w-full bg-white border border-[#c6c6cd] rounded-lg px-3 py-2 text-xs font-[Manrope] outline-none focus:border-black",
															value: matrixColors,
															onChange: (e) => setMatrixColors(e.target.value),
															placeholder: "e.g. Black, Ivory, Gold, Emerald"
														})] })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-4 pt-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-1",
															children: "Default Stock Per Variant"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "number",
															min: "0",
															className: "w-28 bg-white border border-[#c6c6cd] rounded-lg px-3 py-2 text-xs font-[Manrope] outline-none focus:border-black",
															value: matrixStock,
															onChange: (e) => setMatrixStock(e.target.value)
														})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "flex-1 flex justify-end items-end pt-5",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: isGeneratingMatrix,
																onClick: handleGenerateMatrix,
																className: "px-5 py-2.5 bg-[#006c49] text-white text-[11px] font-[Manrope] font-bold uppercase tracking-widest rounded-lg hover:bg-black transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-base",
																	children: "bolt"
																}), isGeneratingMatrix ? "Generating..." : "Generate Variant Matrix"]
															})
														})]
													})
												]
											})]
										}),
										!showNewVariant && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setShowNewVariant(true),
											className: "mt-4 w-full py-3 border border-dashed border-[#c6c6cd] text-[11px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] hover:bg-[#eff4ff] transition-colors flex items-center justify-center gap-2 rounded-lg",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-sm",
												children: "add"
											}), " Add Single Custom Variant"]
										})
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "col-span-12 lg:col-span-4 flex flex-col gap-6",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "bg-white p-6 rounded-lg shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] mb-6",
										children: "Status & Organization"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
												children: "Product Status"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg focus:border-black px-4 py-2 font-[Manrope] outline-none",
												value: form.status,
												onChange: (e) => setForm((f) => ({
													...f,
													status: e.target.value
												})),
												children: STATUS_OPTS.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: s,
													children: STATUS_LABEL[s]?.label ?? s
												}, s))
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
												children: ["Category ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[#ba1a1a]",
													children: "*"
												})]
											}), categories.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-sm text-[#7c839b] font-[Manrope]",
												children: [
													"No categories yet.",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														href: "/categories",
														className: "text-black underline",
														children: "Create one"
													})
												]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg focus:border-black px-4 py-2 font-[Manrope] outline-none",
												value: form.categoryId,
												onChange: (e) => setForm((f) => ({
													...f,
													categoryId: e.target.value
												})),
												children: categories.filter((c) => !c.parentId).flatMap((parent) => {
													const children = categories.filter((sub) => sub.parentId === parent.id).sort((a, b) => a.name.localeCompare(b.name));
													return [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: parent.id,
														children: parent.name
													}, parent.id), ...children.map((sub) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
														value: sub.id,
														children: ["\xA0\xA0↳ ", sub.name]
													}, sub.id))];
												})
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
													children: "Tags"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "flex flex-wrap gap-1.5 mb-2",
													children: form.tags.map((tag) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "bg-[#e5eeff] text-[#0b1c30] px-2 py-0.5 text-xs font-[Manrope] font-medium rounded-full flex items-center gap-1",
														children: [tag, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => setForm((f) => ({
																...f,
																tags: f.tags.filter((t) => t !== tag)
															})),
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-[12px] leading-none",
																children: "close"
															})
														})]
													}, tag))
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														className: "flex-1 bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-3 py-1.5 text-sm font-[Manrope] outline-none focus:border-black",
														placeholder: "Add tag...",
														value: form.tagInput,
														onChange: (e) => setForm((f) => ({
															...f,
															tagInput: e.target.value
														})),
														onKeyDown: (e) => {
															if (e.key === "Enter") {
																e.preventDefault();
																addTag();
															}
														}
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: addTag,
														className: "px-3 py-1.5 bg-[#eff4ff] text-black text-[10px] font-bold uppercase tracking-widest hover:bg-black hover:text-white transition-colors rounded-lg",
														children: "Add"
													})]
												})
											] })
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "bg-white p-6 rounded-lg shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] mb-6",
										children: "Pricing & Stock"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
													children: ["Price ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[#ba1a1a]",
														children: "*"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "relative",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "absolute left-3 top-1/2 -translate-y-1/2 text-[#45464d] font-[Manrope] text-sm",
														children: "$"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg pl-7 py-2 font-[Manrope] outline-none focus:border-black",
														type: "number",
														step: "0.01",
														min: "0",
														placeholder: "0.00",
														value: form.price,
														onChange: (e) => setForm((f) => ({
															...f,
															price: e.target.value
														}))
													})]
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
													children: "Compare At"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "relative",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "absolute left-3 top-1/2 -translate-y-1/2 text-[#45464d] font-[Manrope] text-sm",
														children: "$"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg pl-7 py-2 font-[Manrope] outline-none focus:border-black",
														type: "number",
														step: "0.01",
														min: "0",
														placeholder: "0.00",
														value: form.compareAtPrice,
														onChange: (e) => setForm((f) => ({
															...f,
															compareAtPrice: e.target.value
														}))
													})]
												})] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
												children: "Inventory Policy"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setForm((f) => ({
														...f,
														trackQuantity: !f.trackQuantity
													})),
													className: `relative w-10 h-5 rounded-full transition-colors ${form.trackQuantity ? "bg-[#006c49]" : "bg-[#c6c6cd]"}`,
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.trackQuantity ? "right-0.5" : "left-0.5"}` })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-sm font-[Manrope] text-[#0b1c30]",
													children: form.trackQuantity ? "Track quantity" : "Don't track"
												})]
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
												children: "Meta Catalog Sync"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setForm((f) => ({
														...f,
														metaSyncEnabled: !f.metaSyncEnabled
													})),
													className: `relative w-10 h-5 rounded-full transition-colors ${form.metaSyncEnabled ? "bg-[#1877f2]" : "bg-[#c6c6cd]"}`,
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.metaSyncEnabled ? "right-0.5" : "left-0.5"}` })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-sm font-[Manrope] text-[#0b1c30]",
													children: form.metaSyncEnabled ? "Sync to Meta" : "Excluded from Meta"
												})]
											})] }),
											form.compareAtPrice && parseFloat(form.compareAtPrice) > parseFloat(form.price || "0") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-3 bg-[#eff4ff] rounded-lg text-xs font-[Manrope] text-[#45464d]",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-bold text-[#006c49]",
														children: [Math.round((1 - parseFloat(form.price) / parseFloat(form.compareAtPrice)) * 100), "% off"]
													}),
													" ",
													"compared to original price"
												]
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "bg-white p-6 rounded-lg shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-[#e5eeff]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
												className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-[#006c49] animate-pulse" }), "Live Storefront Preview"]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
												children: isEdit ? "Real-time interactive preview and live storefront view." : "Interactive preview updates in real-time as you compose your product."
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg p-0.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => setPreviewDevice("desktop"),
															title: "Desktop view",
															className: `px-2.5 py-1 text-xs font-[Manrope] font-bold rounded flex items-center gap-1 transition-colors ${previewDevice === "desktop" ? "bg-white text-black shadow-sm" : "text-[#7c839b] hover:text-black"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-sm",
																children: "desktop_windows"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "hidden sm:inline text-[10px] uppercase tracking-wider",
																children: "Desktop"
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => setPreviewDevice("mobile"),
															title: "Mobile view",
															className: `px-2.5 py-1 text-xs font-[Manrope] font-bold rounded flex items-center gap-1 transition-colors ${previewDevice === "mobile" ? "bg-white text-black shadow-sm" : "text-[#7c839b] hover:text-black"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-sm",
																children: "smartphone"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "hidden sm:inline text-[10px] uppercase tracking-wider",
																children: "Mobile"
															})]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg p-0.5",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																onClick: () => setPreviewTab("detail"),
																className: `px-3 py-1 text-[10px] font-[Manrope] font-bold uppercase tracking-wider rounded transition-colors ${previewTab === "detail" ? "bg-black text-white" : "text-[#45464d] hover:text-black"}`,
																children: "Detail View"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																onClick: () => setPreviewTab("card"),
																className: `px-3 py-1 text-[10px] font-[Manrope] font-bold uppercase tracking-wider rounded transition-colors ${previewTab === "card" ? "bg-black text-white" : "text-[#45464d] hover:text-black"}`,
																children: "Card View"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => setPreviewTab("iframe"),
																className: `px-3 py-1 text-[10px] font-[Manrope] font-bold uppercase tracking-wider rounded transition-colors ${previewTab === "iframe" ? "bg-black text-white" : "text-[#45464d] hover:text-black"}`,
																children: ["Live Store ", isEdit ? "" : "(Save first)"]
															})
														]
													}),
													liveProductUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
														href: liveProductUrl,
														target: "_blank",
														rel: "noreferrer",
														className: "px-3 py-1.5 border border-[#c6c6cd] hover:border-black text-black text-[10px] font-[Manrope] font-bold uppercase tracking-widest rounded-lg flex items-center gap-1 transition-colors hover:bg-[#eff4ff]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-xs",
															children: "open_in_new"
														}), "Store Tab"]
													})
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `mx-auto transition-all ${previewDevice === "mobile" ? "max-w-[390px] border-4 border-[#0b1c30] rounded-3xl overflow-hidden shadow-2xl bg-white p-2" : "w-full"}`,
											children: [
												previewTab === "detail" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "border border-[#c6c6cd] rounded-xl bg-white p-4 sm:p-6 shadow-sm",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center space-x-1.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-[#7c839b] mb-6 overflow-x-auto pb-1",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Home" }),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[#c6c6cd]",
																children: "/"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Collections" }),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[#c6c6cd]",
																children: "/"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-black font-semibold",
																children: selectedCategoryName
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[#c6c6cd]",
																children: "/"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "truncate max-w-[140px] text-[#006c49]",
																children: form.name || "Untitled Product"
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: `grid gap-6 ${previewDevice === "mobile" ? "grid-cols-1" : "grid-cols-1 md:grid-cols-12"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: previewDevice === "mobile" ? "w-full" : "md:col-span-6 lg:col-span-7",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "aspect-[3/4] relative bg-[#f8f9ff] rounded-xl overflow-hidden border border-[#e5eeff] group",
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
																		src: currentPreviewImage,
																		alt: form.name || "Product preview",
																		className: "w-full h-full object-cover transition-transform duration-500 group-hover:scale-105",
																		onError: (e) => {
																			const target = e.currentTarget;
																			if (target.src !== fallbackPreviewImg) target.src = fallbackPreviewImg;
																		}
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																		className: "absolute top-3 right-3 w-9 h-9 bg-white/90 backdrop-blur rounded-full flex items-center justify-center shadow-sm",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "material-symbols-outlined text-black text-lg",
																			children: "favorite_border"
																		})
																	}),
																	form.compareAtPrice && parseFloat(form.compareAtPrice) > parseFloat(form.price || "0") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "absolute top-3 left-3 bg-[#ba1a1a] text-white text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full shadow",
																		children: [Math.round((1 - parseFloat(form.price) / parseFloat(form.compareAtPrice)) * 100), "% OFF"]
																	})
																]
															}), allImages.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "flex items-center gap-2 overflow-x-auto pt-3 pb-1",
																children: allImages.map((url, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => setActivePreviewImg(url),
																	className: `relative w-14 h-16 rounded-lg overflow-hidden border-2 transition-all flex-shrink-0 ${currentPreviewImage === url ? "border-black shadow-md scale-105" : "border-[#c6c6cd] opacity-70 hover:opacity-100"}`,
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
																		src: url,
																		alt: `Thumbnail ${idx + 1}`,
																		className: "w-full h-full object-cover"
																	})
																}, idx))
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: `space-y-4 ${previewDevice === "mobile" ? "w-full" : "md:col-span-6 lg:col-span-5"}`,
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[#006c49] text-[10px] font-bold tracking-[0.2em] uppercase block mb-1",
																	children: selectedCategoryName
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
																	className: "text-2xl sm:text-3xl font-serif text-[#0b1c30] leading-tight",
																	children: form.name || "Untitled Product"
																})] }),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-baseline gap-3 pt-1",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "text-2xl font-bold text-black font-[Manrope]",
																		children: ["$", form.price ? parseFloat(form.price).toFixed(2) : "0.00"]
																	}), form.compareAtPrice && parseFloat(form.compareAtPrice) > parseFloat(form.price || "0") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "text-sm text-[#7c839b] line-through font-[Manrope]",
																		children: ["$", parseFloat(form.compareAtPrice).toFixed(2)]
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: form.trackQuantity ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#eff4ff] text-[#006c49] text-[10px] font-bold uppercase tracking-widest",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-[#006c49]" }), "In Stock & Ready to Ship"]
																}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f8f9ff] text-[#7c839b] text-[10px] font-bold uppercase tracking-widest border border-[#c6c6cd]",
																	children: "Unlimited Order"
																}) }),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "pt-2 border-t border-[#e5eeff]",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																		className: "text-xs sm:text-sm text-[#45464d] leading-relaxed line-clamp-4 font-[Manrope]",
																		children: form.description || "Enter a product description to preview detailed product storytelling..."
																	})
																}),
																form.tags.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "flex flex-wrap gap-1.5 pt-1",
																	children: form.tags.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "px-2 py-0.5 bg-[#f8f9ff] border border-[#c6c6cd] rounded text-[9px] font-[Manrope] font-semibold text-[#45464d]",
																		children: ["#", t]
																	}, t))
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "pt-4 space-y-3",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		className: "w-full bg-black text-white py-3.5 px-4 rounded-lg font-[Manrope] text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-[#006c49] transition-colors shadow-sm",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "material-symbols-outlined text-base",
																			children: "shopping_bag"
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add to Bag" })]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "flex items-center justify-center gap-2 text-[10px] font-[Manrope] text-[#7c839b]",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "material-symbols-outlined text-sm text-[#006c49]",
																			children: "local_shipping"
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Complimentary Global Express Delivery" })]
																	})]
																})
															]
														})]
													})]
												}),
												previewTab === "card" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "p-8 bg-[#f8f9ff] rounded-xl border border-[#c6c6cd] flex items-center justify-center",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "w-full max-w-[280px] bg-white rounded-xl overflow-hidden border border-[#e5eeff] shadow-md group",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "aspect-[3/4] relative bg-[#eff4ff] overflow-hidden",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
																	src: currentPreviewImage,
																	alt: form.name || "Product",
																	className: "w-full h-full object-cover transition-transform duration-500 group-hover:scale-105",
																	onError: (e) => {
																		const target = e.currentTarget;
																		if (target.src !== fallbackPreviewImg) target.src = fallbackPreviewImg;
																	}
																}),
																form.compareAtPrice && parseFloat(form.compareAtPrice) > parseFloat(form.price || "0") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "absolute top-2.5 left-2.5 bg-[#ba1a1a] text-white text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full",
																	children: "Sale"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																		className: "w-full bg-white text-black py-2 rounded text-center text-[10px] font-bold uppercase tracking-widest shadow",
																		children: "Quick View"
																	})
																})
															]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "p-4 space-y-1.5",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[9px] font-bold uppercase tracking-widest text-[#006c49]",
																	children: selectedCategoryName
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h5", {
																	className: "font-serif text-base font-semibold text-black truncate",
																	children: form.name || "Product Name"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-2 pt-0.5",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "font-[Manrope] font-bold text-sm text-black",
																		children: ["$", form.price ? parseFloat(form.price).toFixed(2) : "0.00"]
																	}), form.compareAtPrice && parseFloat(form.compareAtPrice) > parseFloat(form.price || "0") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "font-[Manrope] text-xs text-[#7c839b] line-through",
																		children: ["$", parseFloat(form.compareAtPrice).toFixed(2)]
																	})]
																})
															]
														})]
													})
												}),
												previewTab === "iframe" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: liveProductUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "overflow-hidden rounded-xl border border-[#c6c6cd] bg-[#f8f9ff]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-3 border-b border-[#c6c6cd] bg-white px-4 py-2.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0 flex items-center gap-2",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2.5 h-2.5 rounded-full bg-[#006c49]" }),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "truncate text-xs font-[Manrope] font-bold text-[#0b1c30]",
																	children: seoTitle
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[10px] font-[Manrope] text-[#7c839b] hidden md:inline truncate max-w-[280px]",
																	children: liveProductUrl
																})
															]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-2 shrink-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																onClick: () => setIframeKey((k) => k + 1),
																title: "Reload live frame",
																className: "p-1 text-[#45464d] hover:text-black rounded hover:bg-[#eff4ff] transition-colors",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-base",
																	children: "refresh"
																})
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
																href: liveProductUrl,
																target: "_blank",
																rel: "noreferrer",
																className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-black hover:text-[#006c49] flex items-center gap-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Full Page" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-xs",
																	children: "arrow_outward"
																})]
															})]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
														src: liveProductUrl,
														title: `Live storefront preview for ${form.name || "product"}`,
														loading: "lazy",
														className: "block h-[640px] w-full border-0 bg-white"
													}, iframeKey)]
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl border border-dashed border-[#c6c6cd] bg-[#f8f9ff] px-6 py-12 text-center",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined mb-3 text-4xl text-[#7c839b]",
															children: "storefront"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-[Manrope] text-base font-bold text-[#0b1c30] mb-1",
															children: "Save this product to publish the live URL"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "font-[Manrope] text-xs text-[#7c839b] max-w-md mx-auto mb-4",
															children: [
																"You are currently composing a new product. Use the ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Detail View" }),
																" tab to test your layout in real-time, or click below to save and generate the live storefront page."
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => handleSubmit(),
															className: "px-5 py-2.5 bg-black text-white text-[11px] font-[Manrope] font-bold uppercase tracking-widest rounded-lg hover:bg-[#006c49] transition-colors shadow-sm inline-flex items-center gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-base",
																children: "save"
															}), "Save Product Now"]
														})
													]
												}) })
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setShowSeoEdit((v) => !v),
											className: "mt-4 text-[11px] font-[Manrope] font-bold uppercase tracking-widest text-black border-b border-black pb-0.5 hover:text-[#006c49] hover:border-[#006c49] transition-colors",
											children: showSeoEdit ? "Hide SEO Fields" : "Edit SEO Meta"
										}),
										showSeoEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-4 space-y-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-1",
												children: "SEO Title"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-3 py-2 text-sm font-[Manrope] outline-none focus:border-black",
												placeholder: form.name || "Product SEO Title",
												value: form.seoTitle,
												onChange: (e) => setForm((f) => ({
													...f,
													seoTitle: e.target.value
												}))
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-1",
													children: "SEO Description"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
													className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-3 py-2 text-sm font-[Manrope] outline-none focus:border-black resize-none",
													rows: 3,
													placeholder: "Brief description for search engines...",
													value: form.seoDescription,
													onChange: (e) => setForm((f) => ({
														...f,
														seoDescription: e.target.value
													}))
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[10px] font-[Manrope] text-[#7c839b] mt-1",
													children: [form.seoDescription.length, "/160 characters"]
												})
											] })]
										})
									]
								})
							]
						})]
					})
				})
			]
		})
	});
}
export { AdminProductEditorPage as default };

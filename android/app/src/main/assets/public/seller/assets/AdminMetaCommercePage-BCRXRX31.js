import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Ir as require_react, K as MdCloudUpload, Q as MdDelete, Rt as MdKey, Wt as MdLink } from "./vendor-icons-Ysi-2o-0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminMetaCommercePage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var ALL_CATEGORIES = [
	"Ready-to-Wear",
	"Footwear",
	"Accessories",
	"Bags & Luggage",
	"Jewellery",
	"Outerwear",
	"Swimwear"
];
function AdminMetaCommercePage() {
	const [tab, setTab] = (0, import_react.useState)("credentials");
	const [creds, setCreds] = (0, import_react.useState)({
		catalog_id: "",
		page_access_token: "",
		source: ""
	});
	const [metaStatus, setMetaStatus] = (0, import_react.useState)(null);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [saveMsg, setSaveMsg] = (0, import_react.useState)("");
	const [discovering, setDiscovering] = (0, import_react.useState)(false);
	const [discoveredCatalogs, setDiscoveredCatalogs] = (0, import_react.useState)(null);
	const [catalogInfo, setCatalogInfo] = (0, import_react.useState)(null);
	const [catalogErr, setCatalogErr] = (0, import_react.useState)("");
	const [catalogLoading, setCatalogLoading] = (0, import_react.useState)(false);
	const [isEditingCatalogName, setIsEditingCatalogName] = (0, import_react.useState)(false);
	const [newCatalogName, setNewCatalogName] = (0, import_react.useState)("");
	const [catalogNameSaving, setCatalogNameSaving] = (0, import_react.useState)(false);
	const [catalogNameMsg, setCatalogNameMsg] = (0, import_react.useState)("");
	const [products, setProducts] = (0, import_react.useState)([]);
	const [productsLoading, setProductsLoading] = (0, import_react.useState)(false);
	const [productsErr, setProductsErr] = (0, import_react.useState)("");
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [selectedIds, setSelectedIds] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const [isBulkLoading, setIsBulkLoading] = (0, import_react.useState)(false);
	const [availabilityFilter, setAvailabilityFilter] = (0, import_react.useState)("all");
	const [editingProduct, setEditingProduct] = (0, import_react.useState)(null);
	const [editForm, setEditForm] = (0, import_react.useState)({
		title: "",
		price: "",
		availability: "in stock",
		condition: "new",
		description: "",
		imageUrl: ""
	});
	const [productSaving, setProductSaving] = (0, import_react.useState)(false);
	const [productActionMsg, setProductActionMsg] = (0, import_react.useState)("");
	const [isAddingProduct, setIsAddingProduct] = (0, import_react.useState)(false);
	const [addForm, setAddForm] = (0, import_react.useState)({
		retailerId: "",
		title: "",
		price: "",
		availability: "in stock",
		condition: "new",
		description: "",
		imageUrl: "",
		category: "Apparel & Accessories"
	});
	const [addSaving, setAddSaving] = (0, import_react.useState)(false);
	const [addError, setAddError] = (0, import_react.useState)("");
	const [copiedFeed, setCopiedFeed] = (0, import_react.useState)(false);
	const [deletingProduct, setDeletingProduct] = (0, import_react.useState)(null);
	const [deleteSaving, setDeleteSaving] = (0, import_react.useState)(false);
	const [editMediaSource, setEditMediaSource] = (0, import_react.useState)("upload");
	const [editUploading, setEditUploading] = (0, import_react.useState)(false);
	const [editUploadErr, setEditUploadErr] = (0, import_react.useState)(null);
	const editFileInputRef = (0, import_react.useRef)(null);
	const [addMediaSource, setAddMediaSource] = (0, import_react.useState)("upload");
	const [addUploading, setAddUploading] = (0, import_react.useState)(false);
	const [addUploadErr, setAddUploadErr] = (0, import_react.useState)(null);
	const addFileInputRef = (0, import_react.useRef)(null);
	const handleEditFileUpload = async (file) => {
		if (!file.type.startsWith("image/")) {
			setEditUploadErr("Please upload an image file.");
			return;
		}
		setEditUploading(true);
		setEditUploadErr(null);
		const formData = new FormData();
		formData.append("files", file);
		try {
			const res = await fetch("/api/upload", {
				method: "POST",
				body: formData
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || "Upload failed");
			const url = data.urls?.[0] || data.url;
			if (url) setEditForm((prev) => ({
				...prev,
				imageUrl: url
			}));
		} catch (err) {
			setEditUploadErr(err.message || "Failed to upload image.");
		} finally {
			setEditUploading(false);
			if (editFileInputRef.current) editFileInputRef.current.value = "";
		}
	};
	const handleAddFileUpload = async (file) => {
		if (!file.type.startsWith("image/")) {
			setAddUploadErr("Please upload an image file.");
			return;
		}
		setAddUploading(true);
		setAddUploadErr(null);
		const formData = new FormData();
		formData.append("files", file);
		try {
			const res = await fetch("/api/upload", {
				method: "POST",
				body: formData
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || "Upload failed");
			const url = data.urls?.[0] || data.url;
			if (url) setAddForm((prev) => ({
				...prev,
				imageUrl: url
			}));
		} catch (err) {
			setAddUploadErr(err.message || "Failed to upload image.");
		} finally {
			setAddUploading(false);
			if (addFileInputRef.current) addFileInputRef.current.value = "";
		}
	};
	const [settings, setSettings] = (0, import_react.useState)(null);
	const [settingsSaving, setSettingsSaving] = (0, import_react.useState)(false);
	const [settingsSavedMsg, setSettingsSavedMsg] = (0, import_react.useState)("");
	const [prodDomain, setProdDomain] = (0, import_react.useState)(() => typeof window !== "undefined" ? window.location.host : "");
	const [syncing, setSyncing] = (0, import_react.useState)(false);
	const [syncResult, setSyncResult] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		fetch("/api/channels/credentials/commerce", { credentials: "include" }).then((r) => r.json()).then((data) => {
			setCreds({
				catalog_id: data.catalog_id ?? "",
				page_access_token: data.page_access_token ?? "",
				source: data.source ?? ""
			});
			if (data.discovered_catalogs) setDiscoveredCatalogs(data.discovered_catalogs);
		}).catch(() => {});
		fetch("/api/facebook/catalog", { credentials: "include" }).then((r) => r.json()).then(setSettings).catch(() => {});
		fetch("/api/channels/meta/status", { credentials: "include" }).then((r) => r.json()).then(setMetaStatus).catch(() => {});
	}, []);
	async function fetchCatalog() {
		setCatalogLoading(true);
		setCatalogErr("");
		setCatalogNameMsg("");
		try {
			const r = await fetch("/api/facebook/catalog/info", { credentials: "include" });
			const d = await r.json();
			if (!r.ok) setCatalogErr(d.error ?? "Failed");
			else {
				setCatalogInfo(d);
				setNewCatalogName(d.name || "");
			}
		} catch {
			setCatalogErr("Network error");
		}
		setCatalogLoading(false);
	}
	async function handleSaveCatalogName() {
		if (!newCatalogName.trim()) return;
		setCatalogNameSaving(true);
		setCatalogNameMsg("");
		try {
			const r = await fetch("/api/facebook/catalog/info", {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ name: newCatalogName.trim() })
			});
			const d = await r.json();
			if (!r.ok) setCatalogNameMsg(d.error || "Failed to update catalog name on Meta.");
			else {
				setCatalogInfo((prev) => prev ? {
					...prev,
					name: newCatalogName.trim()
				} : null);
				setIsEditingCatalogName(false);
				setCatalogNameMsg("Catalog name successfully updated on Meta Commerce.");
			}
		} catch {
			setCatalogNameMsg("Network error updating catalog.");
		}
		setCatalogNameSaving(false);
	}
	async function fetchProducts() {
		setProductsLoading(true);
		setProductsErr("");
		setProductActionMsg("");
		try {
			const r = await fetch("/api/facebook/catalog/products", { credentials: "include" });
			const d = await r.json();
			if (!r.ok) setProductsErr(d.error ?? "Failed");
			else setProducts(d.data ?? []);
		} catch {
			setProductsErr("Network error");
		}
		setProductsLoading(false);
	}
	function startEditProduct(p) {
		const rawPrice = (p.price || "").replace(/[^0-9.]/g, "");
		setEditingProduct(p);
		setEditForm({
			title: p.name || "",
			price: rawPrice || "0",
			availability: p.availability === "in stock" ? "in stock" : "out of stock",
			condition: p.condition || "new",
			description: p.description || "",
			imageUrl: p.image_url || ""
		});
	}
	async function handleSaveProduct() {
		if (!editingProduct) return;
		setProductSaving(true);
		try {
			const r = await fetch(`/api/facebook/catalog/products/${encodeURIComponent(editingProduct.retailer_id || editingProduct.id)}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify(editForm)
			});
			const d = await r.json();
			if (!r.ok) setProductActionMsg(`Error: ${d.error || "Failed to update product on Meta Commerce."}`);
			else {
				setProducts((prev) => prev.map((item) => item.id === editingProduct.id || item.retailer_id === editingProduct.retailer_id ? {
					...item,
					name: editForm.title,
					price: editForm.price,
					availability: editForm.availability,
					condition: editForm.condition,
					description: editForm.description,
					image_url: editForm.imageUrl || item.image_url
				} : item));
				setEditingProduct(null);
				setProductActionMsg(`Product "${editForm.title}" locally updated. (Note: Meta may take a few seconds to reflect these changes globally.)`);
			}
		} catch {
			setProductActionMsg("Network error updating product.");
		}
		setProductSaving(false);
	}
	async function handleAddProduct() {
		if (!addForm.title.trim() || !addForm.price.trim()) {
			setAddError("Title and Price are required.");
			return;
		}
		setAddSaving(true);
		setAddError("");
		try {
			const r = await fetch("/api/facebook/catalog/products", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify(addForm)
			});
			const d = await r.json();
			if (!r.ok) setAddError(d.error || "Failed to add product to Meta Catalog.");
			else {
				setIsAddingProduct(false);
				setAddForm({
					retailerId: "",
					title: "",
					price: "",
					availability: "in stock",
					condition: "new",
					description: "",
					imageUrl: "",
					category: "Apparel & Accessories"
				});
				setProductActionMsg(`Product "${addForm.title}" added to Meta Catalog.`);
				fetchProducts();
			}
		} catch {
			setAddError("Network error adding product.");
		}
		setAddSaving(false);
	}
	const toggleSelection = (id) => {
		setSelectedIds((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};
	const toggleAll = (visibleIds) => {
		if (selectedIds.size === visibleIds.length && visibleIds.length > 0) setSelectedIds(/* @__PURE__ */ new Set());
		else setSelectedIds(new Set(visibleIds));
	};
	const handleBulkDelete = async () => {
		if (selectedIds.size === 0 || !confirm(`Are you sure you want to delete ${selectedIds.size} products from Meta?`)) return;
		setIsBulkLoading(true);
		try {
			if (!(await fetch("/api/facebook/catalog/products/bulk", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					ids: Array.from(selectedIds),
					action: "DELETE"
				})
			})).ok) throw new Error("Failed to bulk delete");
			setProductActionMsg(`Deleted ${selectedIds.size} products from Meta.`);
			setProducts((prev) => prev.filter((p) => !selectedIds.has(p.id)));
			setSelectedIds(/* @__PURE__ */ new Set());
		} catch (e) {
			setProductActionMsg(`Error: ${e.message}`);
		} finally {
			setIsBulkLoading(false);
		}
	};
	const handleBulkUpdateAvailability = async (avail) => {
		if (selectedIds.size === 0 || !confirm(`Update ${selectedIds.size} products to ${avail}?`)) return;
		setIsBulkLoading(true);
		try {
			if (!(await fetch("/api/facebook/catalog/products/bulk", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					ids: Array.from(selectedIds),
					action: "UPDATE",
					updates: { availability: avail }
				})
			})).ok) throw new Error("Failed to bulk update");
			setProductActionMsg(`Updated ${selectedIds.size} products to ${avail} on Meta.`);
			setProducts((prev) => prev.map((p) => selectedIds.has(p.id) ? {
				...p,
				availability: avail
			} : p));
			setSelectedIds(/* @__PURE__ */ new Set());
		} catch (e) {
			setProductActionMsg(`Error: ${e.message}`);
		} finally {
			setIsBulkLoading(false);
		}
	};
	async function handleConfirmDeleteProduct() {
		if (!deletingProduct) return;
		const graphId = deletingProduct.id;
		const retailerId = deletingProduct.retailer_id || "";
		setDeleteSaving(true);
		try {
			const url = `/api/facebook/catalog/products/${encodeURIComponent(graphId)}?retailerId=${encodeURIComponent(retailerId)}`;
			const r = await fetch(url, {
				method: "DELETE",
				credentials: "include"
			});
			const d = await r.json();
			if (!r.ok) setProductActionMsg(`Error: ${d.error || "Failed to delete product from Meta."}`);
			else {
				setProducts((prev) => prev.filter((item) => item.id !== deletingProduct.id));
				setProductActionMsg(`Product "${deletingProduct.name}" permanently removed from Meta Catalog.`);
				setDeletingProduct(null);
			}
		} catch {
			setProductActionMsg("Network error deleting product from Meta.");
		}
		setDeleteSaving(false);
	}
	async function syncProducts() {
		setSyncing(true);
		setSyncResult("");
		try {
			const r = await fetch("/api/facebook/catalog/sync", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ storeDomain: prodDomain })
			});
			const d = await r.json();
			if (!r.ok || !d.ok) setSyncResult(`Error: ${d.error || d.errors && d.errors[0] || "Catalog sync failed."}`);
			else {
				setSyncResult(d.message || `Synced ${d.synced} product(s) to Meta Commerce catalog.`);
				fetchProducts();
			}
		} catch {
			setSyncResult("Network error during sync.");
		}
		setSyncing(false);
	}
	async function saveCatalogSettings() {
		if (!settings) return;
		setSettingsSaving(true);
		setSettingsSavedMsg("");
		try {
			await fetch("/api/facebook/catalog", {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify(settings)
			});
			setSettingsSavedMsg("Sync rules & price limits saved successfully.");
		} catch {
			setSettingsSavedMsg("Failed to save rules.");
		}
		setSettingsSaving(false);
	}
	function toggleCategory(cat) {
		if (!settings) return;
		const has = settings.includedCategories.includes(cat);
		setSettings({
			...settings,
			includedCategories: has ? settings.includedCategories.filter((c) => c !== cat) : [...settings.includedCategories, cat]
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex-1 ml-0 p-6 max-w-5xl mx-auto",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 mb-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							href: "/channels",
							className: "text-slate-400 hover:text-slate-600 transition-colors",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-xl",
								children: "arrow_back"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-10 h-10 rounded-xl bg-[#1877F2] flex items-center justify-center text-white",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-xl",
								children: "storefront"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-xl font-semibold text-slate-900",
							style: { fontFamily: "Noto Serif, serif" },
							children: "Meta Commerce"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: "Sync your product catalog to Meta Commerce and Facebook Shop"
						})] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-1 mb-6 bg-slate-100 rounded-xl p-1 w-fit",
					children: [
						{
							id: "credentials",
							label: "Credentials",
							icon: "key"
						},
						{
							id: "catalog",
							label: "Catalog",
							icon: "inventory_2"
						},
						{
							id: "products",
							label: "Products",
							icon: "shopping_bag"
						},
						{
							id: "sync",
							label: "Sync Rules",
							icon: "sync"
						}
					].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => {
							setTab(t.id);
							if (t.id === "catalog") fetchCatalog();
							if (t.id === "products") fetchProducts();
						},
						className: `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-base",
							children: t.icon
						}), t.label]
					}, t.id))
				}),
				tab === "credentials" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-6 space-y-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-6 bg-slate-50 border border-slate-200 rounded-xl",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 mb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, { className: "text-2xl text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-[Manrope] font-bold text-black",
								children: "Managed via Platform Environment Variables"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-[Manrope] text-slate-500 mt-1",
								children: "Manual entry of Meta Commerce credentials is disabled in this environment."
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
							className: "space-y-2 text-xs font-[Manrope] text-slate-600 list-disc list-inside",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold text-slate-800",
								children: "Product Catalog ID"
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold text-slate-800",
								children: "Page Access Token"
							}) })]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6 p-4 bg-blue-50 border border-blue-100 rounded-xl",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-blue-900 mb-2",
							children: "Required Permissions"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-2",
							children: [
								"catalog_management",
								"business_management",
								"pages_read_engagement"
							].map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-2 py-0.5 bg-white border border-blue-200 rounded text-xs text-blue-700 font-mono",
								children: p
							}, p))
						})]
					})]
				}),
				tab === "catalog" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between mb-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: "Catalog Details"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 font-[Manrope]",
								children: "View and modify your active Meta Commerce Catalog."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: fetchCatalog,
								disabled: catalogLoading,
								className: "flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-base",
									children: "refresh"
								}), catalogLoading ? "Loading…" : "Refresh"]
							})]
						}),
						catalogErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600 mb-4",
							children: catalogErr
						}),
						catalogNameMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `p-3 rounded-xl text-xs font-[Manrope] mb-4 font-semibold ${catalogNameMsg.includes("Failed") || catalogNameMsg.includes("error") ? "bg-red-50 text-red-700 border border-red-200" : "bg-emerald-50 text-emerald-800 border border-emerald-200"}`,
							children: catalogNameMsg
						}),
						!catalogInfo && !catalogErr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-center py-12 text-slate-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-4xl mb-3 block",
								children: "inventory_2"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm",
								children: "Click Refresh to load catalog info from Meta"
							})]
						}),
						catalogInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 md:grid-cols-3 gap-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-4 bg-slate-50 rounded-xl border border-slate-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500 mb-1",
											children: "Catalog ID"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-mono font-semibold text-slate-800",
											children: catalogInfo.id
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500 mb-1",
											children: "Catalog Name"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-semibold text-slate-800",
											children: catalogInfo.name
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3 mt-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: () => {
													setIsEditingCatalogName(true);
													setNewCatalogName(catalogInfo.name);
												},
												className: "text-xs font-semibold text-[#006c49] hover:underline flex items-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-sm",
													children: "edit"
												}), " Rename"]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: `https://business.facebook.com/commerce_manager/catalogs/${catalogInfo.id}`,
												target: "_blank",
												rel: "noreferrer",
												className: "text-xs font-semibold text-[#1877F2] hover:underline flex items-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-sm",
													children: "open_in_new"
												}), " Open in Meta"]
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-4 bg-[#006c49]/5 rounded-xl border border-[#006c49]/20",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500 mb-1",
											children: "Products in Catalog"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-2xl font-bold text-[#006c49]",
											children: catalogInfo.product_count?.toLocaleString() ?? 0
										})]
									})
								]
							}), isEditingCatalogName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-5 bg-slate-50 rounded-xl border border-slate-200 space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-xs font-bold text-slate-800 font-[Manrope] uppercase tracking-wider",
										children: "Rename Meta Catalog"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 font-[Manrope]",
										children: "Updating this will rename your Product Catalog directly on Meta Commerce Manager."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2 max-w-md",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: newCatalogName,
												onChange: (e) => setNewCatalogName(e.target.value),
												placeholder: "Catalog Name",
												className: "flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: handleSaveCatalogName,
												disabled: catalogNameSaving || !newCatalogName.trim(),
												className: "px-4 py-2 bg-[#006c49] text-white rounded-lg text-xs font-bold font-[Manrope] hover:bg-emerald-800 disabled:opacity-50",
												children: catalogNameSaving ? "Saving..." : "Save"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => setIsEditingCatalogName(false),
												className: "px-3 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-medium hover:bg-slate-100",
												children: "Cancel"
											})
										]
									})
								]
							})]
						})
					]
				}),
				tab === "products" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-6 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: "Catalog Products"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 font-[Manrope]",
								children: "View, edit price/stock, add, or remove items directly in your Meta Catalog."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setIsAddingProduct(true),
										className: "flex items-center gap-1.5 px-3.5 py-2 bg-[#006c49] text-white rounded-lg text-sm font-semibold hover:bg-emerald-800 shadow-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-base",
											children: "add"
										}), " Add to Meta"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: fetchProducts,
										disabled: productsLoading,
										className: "flex items-center gap-2 px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-base",
											children: "refresh"
										}), productsLoading ? "Loading…" : "Refresh"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: syncProducts,
										disabled: syncing,
										className: "flex items-center gap-2 px-3.5 py-2 bg-[#1877F2] text-white rounded-lg text-sm font-medium hover:bg-[#1564d3] disabled:opacity-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-base",
											children: "sync"
										}), syncing ? "Syncing…" : "Sync Store"]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row gap-3 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined absolute left-3 top-2.5 text-slate-400 text-lg",
									children: "search"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "Search products by title, ID or SKU...",
									value: searchQuery,
									onChange: (e) => setSearchQuery(e.target.value),
									className: "w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-[#006c49]"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-1 bg-slate-100 p-1 rounded-lg",
								children: [
									"all",
									"in stock",
									"out of stock"
								].map((mode) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setAvailabilityFilter(mode),
									className: `px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${availabilityFilter === mode ? "bg-white text-slate-900 shadow-xs font-semibold" : "text-slate-500 hover:text-slate-800"}`,
									children: mode
								}, mode))
							})]
						}),
						productActionMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold font-[Manrope]",
							children: productActionMsg
						}),
						syncResult && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `p-3 rounded-xl text-sm ${syncResult.startsWith("Error") ? "bg-red-50 text-red-600 border border-red-100" : "bg-[#006c49]/5 text-[#006c49] border border-[#006c49]/20"}`,
							children: syncResult
						}),
						productsErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600",
							children: productsErr
						}),
						!products.length && !productsErr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-center py-12 text-slate-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-4xl mb-3 block",
								children: "shopping_bag"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm",
								children: "Click Refresh to fetch products from your catalog, or Add to Meta to create items"
							})]
						}),
						products.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [selectedIds.size > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-4 p-3 bg-white border border-[#006c49]/20 rounded-lg shadow-sm flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-sm font-semibold text-[#006c49]",
								children: [
									selectedIds.size,
									" item",
									selectedIds.size > 1 ? "s" : "",
									" selected"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									onChange: (e) => {
										if (e.target.value) handleBulkUpdateAvailability(e.target.value);
										e.target.value = "";
									},
									disabled: isBulkLoading,
									className: "text-xs px-2 py-1.5 border border-slate-200 rounded-md font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 outline-none",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Bulk Update Availability..."
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "in stock",
											children: "In Stock"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "out of stock",
											children: "Out of Stock"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "preorder",
											children: "Preorder"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "available for order",
											children: "Available for Order"
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: handleBulkDelete,
									disabled: isBulkLoading,
									className: "px-3 py-1.5 text-xs font-semibold bg-red-50 text-red-600 hover:bg-red-100 border border-red-100 rounded-md transition-colors",
									children: "Delete Selected"
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-b border-slate-100 text-xs text-slate-500",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-2 w-10 text-center",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: products.filter((p) => {
													const q = searchQuery.toLowerCase();
													const matchesSearch = !q || p.name?.toLowerCase().includes(q) || p.retailer_id?.toLowerCase().includes(q) || p.id?.toLowerCase().includes(q);
													const matchesAvail = availabilityFilter === "all" || p.availability === availabilityFilter;
													return matchesSearch && matchesAvail;
												}).length > 0 && selectedIds.size === products.filter((p) => {
													const q = searchQuery.toLowerCase();
													const matchesSearch = !q || p.name?.toLowerCase().includes(q) || p.retailer_id?.toLowerCase().includes(q) || p.id?.toLowerCase().includes(q);
													const matchesAvail = availabilityFilter === "all" || p.availability === availabilityFilter;
													return matchesSearch && matchesAvail;
												}).length,
												onChange: () => toggleAll(products.filter((p) => {
													const q = searchQuery.toLowerCase();
													const matchesSearch = !q || p.name?.toLowerCase().includes(q) || p.retailer_id?.toLowerCase().includes(q) || p.id?.toLowerCase().includes(q);
													const matchesAvail = availabilityFilter === "all" || p.availability === availabilityFilter;
													return matchesSearch && matchesAvail;
												}).map((p) => p.id)),
												className: "w-4 h-4 text-[#006c49] border-gray-300 rounded focus:ring-[#006c49]"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-2 text-left",
											children: "Product"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-2 text-left",
											children: "Price"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-2 text-left",
											children: "Availability"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-2 text-left",
											children: "Retailer SKU / ID"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "pb-2 text-right",
											children: "Actions on Meta"
										})
									]
								}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-slate-50",
									children: products.filter((p) => {
										const q = searchQuery.toLowerCase();
										const matchesSearch = !q || p.name?.toLowerCase().includes(q) || p.retailer_id?.toLowerCase().includes(q) || p.id?.toLowerCase().includes(q);
										const matchesAvail = availabilityFilter === "all" || p.availability === availabilityFilter;
										return matchesSearch && matchesAvail;
									}).map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-slate-50",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 text-center",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: selectedIds.has(p.id),
													onChange: () => toggleSelection(p.id),
													className: "w-4 h-4 text-[#006c49] border-gray-300 rounded focus:ring-[#006c49]"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-3 flex items-center gap-3",
												children: [p.image_url ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: p.image_url,
													alt: p.name,
													className: "w-10 h-10 rounded-lg object-cover bg-slate-100 border border-slate-100"
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-lg",
														children: "image"
													})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-medium text-slate-800 block",
													children: p.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-[10px] text-slate-400 font-mono",
													children: ["Meta ID: ", p.id]
												})] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-3 text-slate-600 font-medium",
												children: [
													p.price,
													" ",
													p.currency
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `px-2 py-0.5 rounded text-xs font-medium ${p.availability === "in stock" ? "bg-[#6cf8bb] text-[#00714d]" : "bg-red-100 text-red-600"}`,
													children: p.availability
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 text-xs font-mono text-slate-500",
												children: p.retailer_id || p.id
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 text-right",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-end gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: () => startEditProduct(p),
														title: "Edit item directly on Meta",
														className: "px-2.5 py-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-xs",
															children: "edit"
														}), " Edit"]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: () => setDeletingProduct(p),
														title: "Remove item from Meta catalog",
														className: "px-2.5 py-1 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-md flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-xs",
															children: "delete"
														}), " Delete"]
													})]
												})
											})
										]
									}, p.id))
								})]
							})
						})] }),
						editingProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between border-b border-slate-100 pb-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-serif font-bold text-slate-900 text-base",
											children: "Edit Meta Product"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-slate-400 font-mono",
											children: ["Item ID: ", editingProduct.retailer_id || editingProduct.id]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setEditingProduct(null),
											className: "text-slate-400 hover:text-slate-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-lg",
												children: "close"
											})
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
												children: "Product Title"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: editForm.title,
												onChange: (e) => setEditForm({
													...editForm,
													title: e.target.value
												}),
												className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
													children: "Price (EUR)"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "number",
													step: "0.01",
													value: editForm.price,
													onChange: (e) => setEditForm({
														...editForm,
														price: e.target.value
													}),
													className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
													children: "Availability"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
													value: editForm.availability,
													onChange: (e) => setEditForm({
														...editForm,
														availability: e.target.value
													}),
													className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "in stock",
														children: "In Stock"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "out of stock",
														children: "Out of Stock"
													})]
												})] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
													children: "Condition"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
													value: editForm.condition,
													onChange: (e) => setEditForm({
														...editForm,
														condition: e.target.value
													}),
													className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "new",
															children: "New"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "refurbished",
															children: "Refurbished"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "used",
															children: "Used"
														})
													]
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "space-y-3 p-3 bg-slate-50 rounded-xl border border-slate-200",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "block text-xs font-bold text-slate-700 uppercase tracking-wider font-[Manrope]",
																children: "Product Image"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex bg-slate-200/70 p-0.5 rounded-lg text-[11px] font-[Manrope] font-bold",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	onClick: () => setEditMediaSource("upload"),
																	className: `px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${editMediaSource === "upload" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"}`,
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-xs" }), " Upload File"]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	onClick: () => setEditMediaSource("url"),
																	className: `px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${editMediaSource === "url" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"}`,
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLink, { className: "text-xs" }), " Image URL"]
																})]
															})]
														}),
														editMediaSource === "upload" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															ref: editFileInputRef,
															type: "file",
															accept: "image/jpeg,image/png,image/webp,image/gif,image/avif",
															className: "hidden",
															onChange: (e) => {
																if (e.target.files && e.target.files[0]) handleEditFileUpload(e.target.files[0]);
															}
														}), !editForm.imageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															onClick: () => editFileInputRef.current?.click(),
															className: "border-2 border-dashed border-slate-300 hover:border-[#006c49] bg-white rounded-xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1 group",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "w-8 h-8 rounded-full bg-emerald-50 text-[#006c49] group-hover:scale-110 flex items-center justify-center transition-transform",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-lg" })
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-xs font-bold text-slate-800 font-[Manrope]",
																children: editUploading ? "Uploading image..." : "Click to select product image file"
															})]
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "relative rounded-xl overflow-hidden border border-slate-200 bg-white group h-28",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
																src: editForm.imageUrl,
																alt: "Product preview",
																className: "w-full h-full object-cover"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	onClick: () => editFileInputRef.current?.click(),
																	className: "px-2.5 py-1 bg-white text-slate-800 text-xs font-bold rounded-lg shadow-sm hover:bg-slate-100 flex items-center gap-1 font-[Manrope]",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, {}), " Change"]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	onClick: () => setEditForm((prev) => ({
																		...prev,
																		imageUrl: ""
																	})),
																	className: "px-2.5 py-1 bg-red-600 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-red-700 flex items-center gap-1 font-[Manrope]",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, {}), " Remove"]
																})]
															})]
														})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "text",
															value: editForm.imageUrl,
															placeholder: "https://...",
															onChange: (e) => setEditForm({
																...editForm,
																imageUrl: e.target.value
															}),
															className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
														}),
														editUploadErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] text-red-600 font-[Manrope]",
															children: editUploadErr
														})
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
												children: "Description"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
												rows: 3,
												value: editForm.description,
												onChange: (e) => setEditForm({
													...editForm,
													description: e.target.value
												}),
												className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
											})] })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2 justify-end pt-3 border-t border-slate-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setEditingProduct(null),
											className: "px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold font-[Manrope] hover:bg-slate-100",
											children: "Cancel"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: handleSaveProduct,
											disabled: productSaving,
											className: "px-4 py-2 bg-[#006c49] text-white rounded-lg text-xs font-bold font-[Manrope] hover:bg-emerald-800 disabled:opacity-50",
											children: productSaving ? "Updating on Meta..." : "Save to Meta"
										})]
									})
								]
							})
						}),
						isAddingProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between border-b border-slate-100 pb-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-serif font-bold text-slate-900 text-base",
											children: "Add Product Directly to Meta Catalog"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setIsAddingProduct(false),
											className: "text-slate-400 hover:text-slate-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-lg",
												children: "close"
											})
										})]
									}),
									addError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "p-3 bg-red-50 text-red-600 border border-red-100 rounded-xl text-xs font-medium",
										children: addError
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
													children: "Retailer ID / SKU"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													placeholder: "e.g. LUXE-DR-001",
													value: addForm.retailerId,
													onChange: (e) => setAddForm({
														...addForm,
														retailerId: e.target.value
													}),
													className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49] font-mono"
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
													children: "Price (EUR) *"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "number",
													step: "0.01",
													placeholder: "120.00",
													value: addForm.price,
													onChange: (e) => setAddForm({
														...addForm,
														price: e.target.value
													}),
													className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
												})] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
												children: "Product Title *"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												placeholder: "e.g. Silk Evening Gown",
												value: addForm.title,
												onChange: (e) => setAddForm({
													...addForm,
													title: e.target.value
												}),
												className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
													children: "Availability"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
													value: addForm.availability,
													onChange: (e) => setAddForm({
														...addForm,
														availability: e.target.value
													}),
													className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "in stock",
														children: "In Stock"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "out of stock",
														children: "Out of Stock"
													})]
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
													children: "Condition"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
													value: addForm.condition,
													onChange: (e) => setAddForm({
														...addForm,
														condition: e.target.value
													}),
													className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "new",
															children: "New"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "refurbished",
															children: "Refurbished"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "used",
															children: "Used"
														})
													]
												})] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-3 p-3 bg-slate-50 rounded-xl border border-slate-200",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "block text-xs font-bold text-slate-700 uppercase tracking-wider font-[Manrope]",
															children: "Product Image"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex bg-slate-200/70 p-0.5 rounded-lg text-[11px] font-[Manrope] font-bold",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => setAddMediaSource("upload"),
																className: `px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${addMediaSource === "upload" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"}`,
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-xs" }), " Upload File"]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => setAddMediaSource("url"),
																className: `px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${addMediaSource === "url" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"}`,
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLink, { className: "text-xs" }), " Image URL"]
															})]
														})]
													}),
													addMediaSource === "upload" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														ref: addFileInputRef,
														type: "file",
														accept: "image/jpeg,image/png,image/webp,image/gif,image/avif",
														className: "hidden",
														onChange: (e) => {
															if (e.target.files && e.target.files[0]) handleAddFileUpload(e.target.files[0]);
														}
													}), !addForm.imageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														onClick: () => addFileInputRef.current?.click(),
														className: "border-2 border-dashed border-slate-300 hover:border-[#006c49] bg-white rounded-xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1 group",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "w-8 h-8 rounded-full bg-emerald-50 text-[#006c49] group-hover:scale-110 flex items-center justify-center transition-transform",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-lg" })
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-xs font-bold text-slate-800 font-[Manrope]",
															children: addUploading ? "Uploading image..." : "Click to select product image file"
														})]
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "relative rounded-xl overflow-hidden border border-slate-200 bg-white group h-28",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
															src: addForm.imageUrl,
															alt: "Product preview",
															className: "w-full h-full object-cover"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => addFileInputRef.current?.click(),
																className: "px-2.5 py-1 bg-white text-slate-800 text-xs font-bold rounded-lg shadow-sm hover:bg-slate-100 flex items-center gap-1 font-[Manrope]",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, {}), " Change"]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => setAddForm((prev) => ({
																	...prev,
																	imageUrl: ""
																})),
																className: "px-2.5 py-1 bg-red-600 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-red-700 flex items-center gap-1 font-[Manrope]",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, {}), " Remove"]
															})]
														})]
													})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														placeholder: "https://...",
														value: addForm.imageUrl,
														onChange: (e) => setAddForm({
															...addForm,
															imageUrl: e.target.value
														}),
														className: "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
													}),
													addUploadErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-red-600 font-[Manrope]",
														children: addUploadErr
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
												children: "Description"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
												rows: 3,
												placeholder: "Product description for Meta catalog...",
												value: addForm.description,
												onChange: (e) => setAddForm({
													...addForm,
													description: e.target.value
												}),
												className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
											})] })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2 justify-end pt-3 border-t border-slate-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setIsAddingProduct(false),
											className: "px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold font-[Manrope] hover:bg-slate-100",
											children: "Cancel"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: handleAddProduct,
											disabled: addSaving,
											className: "px-4 py-2 bg-[#006c49] text-white rounded-lg text-xs font-bold font-[Manrope] hover:bg-emerald-800 disabled:opacity-50",
											children: addSaving ? "Adding..." : "Add to Catalog"
										})]
									})
								]
							})
						}),
						deletingProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 shadow-xl space-y-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-xl",
											children: "delete"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-center",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-semibold text-slate-900 text-base",
											children: "Remove from Meta Catalog?"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-slate-500 mt-1",
											children: [
												"Are you sure you want to remove ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-bold text-slate-700",
													children: [
														"\"",
														deletingProduct.name,
														"\""
													]
												}),
												" (",
												deletingProduct.retailer_id || deletingProduct.id,
												") from your Meta Commerce Catalog?"
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2 justify-end pt-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setDeletingProduct(null),
											className: "flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold font-[Manrope] hover:bg-slate-100",
											children: "Cancel"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: handleConfirmDeleteProduct,
											disabled: deleteSaving,
											className: "flex-1 px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-bold font-[Manrope] hover:bg-red-700 disabled:opacity-50",
											children: deleteSaving ? "Removing..." : "Confirm Delete"
										})]
									})
								]
							})
						})
					]
				}),
				tab === "sync" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-slate-200 p-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900 mb-1",
								children: "Catalog Sync & Price Filtering Rules"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-slate-500 mb-5",
								children: "Define which inventory tiers and categories are synchronized with your Meta Commerce catalog and live XML feed."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 font-[Manrope]",
											children: "Production Domain"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500 mb-2",
											children: "The domain used for product links in the Meta catalog (e.g., yourboutique.com)."
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: prodDomain,
											onChange: (e) => setProdDomain(e.target.value),
											placeholder: "e.g. yourboutique.com",
											className: "w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-[#1877F2]"
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 font-[Manrope]",
										children: "Included Categories"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-wrap gap-2 mb-2",
										children: ALL_CATEGORIES.map((cat) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => toggleCategory(cat),
											className: `px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${settings?.includedCategories.includes(cat) ? "bg-[#006c49] text-white border-[#006c49]" : "bg-white text-slate-600 border-slate-200 hover:border-[#006c49]"}`,
											children: cat
										}, cat))
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 md:grid-cols-2 gap-4 max-w-lg",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
											children: "Minimum Price (EUR)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 0,
											value: settings?.minPrice ?? 0,
											onChange: (e) => setSettings((s) => s ? {
												...s,
												minPrice: Number(e.target.value)
											} : null),
											className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-[Manrope]",
											children: "Maximum Price (EUR)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 0,
											value: settings?.maxPrice ?? 1e4,
											onChange: (e) => setSettings((s) => s ? {
												...s,
												maxPrice: Number(e.target.value)
											} : null),
											className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#006c49]"
										})] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 pt-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: saveCatalogSettings,
											disabled: settingsSaving,
											className: "px-5 py-2.5 bg-[#006c49] text-white text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-emerald-800 transition-colors disabled:opacity-50",
											children: settingsSaving ? "Saving..." : "Save Rules"
										}), settingsSavedMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-xs font-semibold font-[Manrope] text-emerald-700 flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-sm",
												children: "check_circle"
											}), settingsSavedMsg]
										})]
									})
								]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-slate-200 p-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900 mb-1",
								children: "Push Store Inventory to Meta Catalog"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-slate-500 mb-5",
								children: "Batch-updates all filtered store products in your Meta Commerce catalog using the Graph items_batch API."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 bg-slate-50 border border-slate-200 rounded-xl mb-5 text-xs text-slate-600 font-[Manrope] space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-bold text-slate-800 flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-base text-[#006c49]",
											children: "tips_and_updates"
										}), "Two Ways Your Meta Catalog Stays Updated:"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mb-1.5",
										children: [
											"1. ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Live RSS/XML Scheduled Data Feed:" }),
											" Meta periodically pulls product data directly from your live store feed URL."
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 bg-white rounded-lg border border-slate-200",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("code", {
											className: "font-mono text-[11px] text-slate-700 select-all truncate flex-1 px-1",
											children: [typeof window !== "undefined" ? window.location.origin : "", "/api/facebook/catalog/feed.xml"]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5 shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: () => {
													if (typeof window !== "undefined") {
														navigator.clipboard.writeText(`${window.location.origin}/api/facebook/catalog/feed.xml`);
														setCopiedFeed(true);
														setTimeout(() => setCopiedFeed(false), 2500);
													}
												},
												className: "px-2.5 py-1 bg-[#1877F2] text-white rounded text-[10px] font-bold uppercase tracking-wider hover:bg-blue-700 flex items-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-xs",
													children: copiedFeed ? "check" : "content_copy"
												}), copiedFeed ? "Copied!" : "Copy URL"]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: "/api/facebook/catalog/feed.xml",
												target: "_blank",
												rel: "noreferrer",
												className: "px-2.5 py-1 border border-slate-300 text-slate-700 rounded text-[10px] font-bold uppercase tracking-wider hover:bg-slate-50 flex items-center gap-1 no-underline",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-xs",
													children: "open_in_new"
												}), " Test"]
											})]
										})]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
										"2. ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Immediate Batch Push:" }),
										" Click the button below to force-push the latest catalog changes directly to Meta Commerce Manager in real-time."
									] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: syncProducts,
								disabled: syncing,
								className: "flex items-center gap-2 px-5 py-2.5 bg-[#1877F2] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#1564d3] disabled:opacity-50 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-base",
									children: "sync"
								}), syncing ? "Syncing…" : "Sync Store Products → Meta Catalog"]
							}),
							syncResult && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `mt-3 text-sm ${syncResult.startsWith("Error") ? "text-red-600" : "text-[#006c49]"}`,
								children: syncResult
							})
						]
					})]
				})
			]
		})
	});
}
export { AdminMetaCommercePage as default };

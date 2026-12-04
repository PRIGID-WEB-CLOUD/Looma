import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Ir as require_react } from "./vendor-icons-Ysi-2o-0.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminCouponsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var API = "/api";
var EMPTY_FORM = {
	code: "",
	description: "",
	discountType: "PERCENTAGE",
	discountValue: "",
	minOrderAmount: "",
	maxUses: "",
	active: true,
	expiresAt: ""
};
function fmt(n) {
	const value = Number(n);
	return (Number.isFinite(value) ? value : 0).toLocaleString("en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
}
function normalizeCoupon(raw) {
	const legacyType = raw.type === "fixed" ? "FIXED" : "PERCENTAGE";
	const legacyValue = raw.value;
	const legacyUsageCount = raw.usageCount;
	const now = (/* @__PURE__ */ new Date()).toISOString();
	return {
		id: String(raw.id ?? ""),
		code: String(raw.code ?? ""),
		description: String(raw.description ?? ""),
		discountType: raw.discountType === "FIXED" || raw.discountType === "PERCENTAGE" ? raw.discountType : legacyType,
		discountValue: Number(raw.discountValue ?? legacyValue ?? 0),
		minOrderAmount: Number(raw.minOrderAmount ?? 0),
		maxUses: raw.maxUses == null || raw.maxUses === "" ? null : Number(raw.maxUses),
		usedCount: Number(raw.usedCount ?? legacyUsageCount ?? 0),
		active: raw.active !== false,
		expiresAt: typeof raw.expiresAt === "string" ? raw.expiresAt : null,
		createdAt: String(raw.createdAt ?? now),
		updatedAt: String(raw.updatedAt ?? now)
	};
}
function Badge({ active }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: `text-[9px] font-[Manrope] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${active ? "bg-[#f0faf6] text-[#006c49] border-[#c3eed8]" : "bg-slate-100 text-slate-500 border-slate-200"}`,
		children: active ? "Active" : "Inactive"
	});
}
function toLocalDatetimeValue(iso) {
	if (!iso) return "";
	const d = new Date(iso);
	const pad = (n) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function AdminCouponsPage() {
	const [coupons, setCoupons] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [loadError, setLoadError] = (0, import_react.useState)("");
	const [showForm, setShowForm] = (0, import_react.useState)(false);
	const [editingId, setEditingId] = (0, import_react.useState)(null);
	const [form, setForm] = (0, import_react.useState)(EMPTY_FORM);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [formError, setFormError] = (0, import_react.useState)("");
	const [deleteId, setDeleteId] = (0, import_react.useState)(null);
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const [toast, setToast] = (0, import_react.useState)("");
	const [search, setSearch] = (0, import_react.useState)("");
	const [filterActive, setFilterActive] = (0, import_react.useState)("all");
	const showToast = (msg) => {
		setToast(msg);
		setTimeout(() => setToast(""), 3e3);
	};
	const load = (0, import_react.useCallback)(async () => {
		setLoading(true);
		setLoadError("");
		try {
			const r = await fetch(`${API}/coupons`, { credentials: "include" });
			if (!r.ok) {
				const errData = await r.json().catch(() => ({}));
				throw new Error(errData.error || `Failed to load coupons (${r.status})`);
			}
			const payload = await r.json();
			if (!Array.isArray(payload)) throw new Error("Invalid coupon response format");
			setCoupons(payload.map((coupon) => normalizeCoupon(coupon)));
		} catch (err) {
			setLoadError(err?.message || "Failed to load coupons. Please try again.");
		} finally {
			setLoading(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		load();
	}, [load]);
	function openCreate() {
		setEditingId(null);
		setForm(EMPTY_FORM);
		setFormError("");
		setShowForm(true);
	}
	function openEdit(c) {
		setEditingId(c.id);
		setForm({
			code: c.code,
			description: c.description,
			discountType: c.discountType,
			discountValue: String(c.discountValue),
			minOrderAmount: c.minOrderAmount ? String(c.minOrderAmount) : "",
			maxUses: c.maxUses != null ? String(c.maxUses) : "",
			active: c.active,
			expiresAt: toLocalDatetimeValue(c.expiresAt)
		});
		setFormError("");
		setShowForm(true);
	}
	function closeForm() {
		setShowForm(false);
		setEditingId(null);
		setForm(EMPTY_FORM);
		setFormError("");
	}
	async function handleSave() {
		if (!form.code.trim()) {
			setFormError("Coupon code is required.");
			return;
		}
		if (!form.discountValue || isNaN(Number(form.discountValue)) || Number(form.discountValue) <= 0) {
			setFormError("A valid discount value greater than 0 is required.");
			return;
		}
		if (form.discountType === "PERCENTAGE" && Number(form.discountValue) > 100) {
			setFormError("Percentage discount cannot exceed 100%.");
			return;
		}
		setSaving(true);
		setFormError("");
		try {
			const payload = {
				code: form.code.trim().toUpperCase(),
				description: form.description,
				discountType: form.discountType,
				discountValue: Number(form.discountValue),
				minOrderAmount: form.minOrderAmount ? Number(form.minOrderAmount) : 0,
				maxUses: form.maxUses ? Number(form.maxUses) : null,
				active: form.active,
				expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null
			};
			const url = editingId ? `${API}/coupons/${editingId}` : `${API}/coupons`;
			const r = await fetch(url, {
				method: editingId ? "PUT" : "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify(payload)
			});
			const data = await r.json();
			if (!r.ok) {
				setFormError(data.error ?? "Failed to save.");
				return;
			}
			showToast(editingId ? "Coupon updated." : "Coupon created.");
			closeForm();
			load();
		} catch {
			setFormError("Network error. Please try again.");
		} finally {
			setSaving(false);
		}
	}
	async function handleDelete() {
		if (!deleteId) return;
		setDeleting(true);
		try {
			await fetch(`${API}/coupons/${deleteId}`, {
				method: "DELETE",
				credentials: "include"
			});
			showToast("Coupon deleted.");
			setDeleteId(null);
			load();
		} catch {
			showToast("Failed to delete coupon.");
		} finally {
			setDeleting(false);
		}
	}
	async function toggleActive(c) {
		try {
			await fetch(`${API}/coupons/${c.id}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ active: !c.active })
			});
			showToast(`Coupon ${!c.active ? "activated" : "deactivated"}.`);
			load();
		} catch {
			showToast("Failed to update coupon.");
		}
	}
	const filtered = coupons.filter((c) => {
		const matchSearch = !search || c.code.toLowerCase().includes(search.toLowerCase()) || c.description.toLowerCase().includes(search.toLowerCase());
		const matchActive = filterActive === "all" || (filterActive === "active" ? c.active : !c.active);
		return matchSearch && matchActive;
	});
	const totalActive = coupons.filter((c) => c.active).length;
	const totalUses = coupons.reduce((s, c) => s + c.usedCount, 0);
	const expiringSoon = coupons.filter((c) => c.expiresAt && new Date(c.expiresAt) < new Date(Date.now() + 6048e5) && new Date(c.expiresAt) > /* @__PURE__ */ new Date()).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, { children: [
		toast && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "fixed bottom-6 right-6 z-50 bg-black text-white px-5 py-3 rounded-xl font-[Manrope] font-bold text-sm shadow-xl flex items-center gap-2 animate-fade-in",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "material-symbols-outlined text-[#6cf8bb] text-base",
				children: "check_circle"
			}), toast]
		}),
		deleteId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mb-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-red-500 text-2xl",
							children: "delete"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-serif text-xl font-semibold mb-2",
						children: "Delete Coupon?"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-[#7c839b] font-[Manrope] mb-6",
						children: "This action cannot be undone. The coupon code will no longer be usable."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setDeleteId(null),
							className: "flex-1 py-2.5 border border-slate-200 rounded-lg font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-slate-50 transition-colors",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: handleDelete,
							disabled: deleting,
							className: "flex-1 py-2.5 bg-red-500 text-white rounded-lg font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-red-600 disabled:opacity-60 transition-colors flex items-center justify-center gap-2",
							children: [deleting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-sm animate-spin",
								children: "refresh"
							}) : null, deleting ? "Deleting…" : "Delete"]
						})]
					})
				]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-8 max-w-7xl mx-auto space-y-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-start justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-serif text-[32px] font-semibold tracking-tight mb-1",
						children: "Coupons & Discounts"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-[#7c839b] font-[Manrope]",
						children: [
							coupons.length,
							" coupon",
							coupons.length !== 1 ? "s" : "",
							" · ",
							totalActive,
							" active"
						]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: openCreate,
						className: "px-6 py-3 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors rounded-xl flex items-center gap-2 shadow-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-sm",
							children: "add"
						}), " Create Coupon"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
					children: [
						{
							label: "Total Coupons",
							value: coupons.length,
							icon: "sell",
							color: "text-[#006c49]"
						},
						{
							label: "Active Coupons",
							value: totalActive,
							icon: "check_circle",
							color: "text-[#006c49]"
						},
						{
							label: "Total Uses",
							value: totalUses,
							icon: "confirmation_number",
							color: "text-blue-600"
						},
						{
							label: "Expiring (7 days)",
							value: expiringSoon,
							icon: "schedule",
							color: expiringSoon > 0 ? "text-amber-600" : "text-slate-400"
						}
					].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl border border-slate-100 p-5 shadow-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 mb-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `material-symbols-outlined text-lg ${s.color}`,
								children: s.icon
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#7c839b]",
								children: s.label
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-serif text-3xl font-semibold",
							children: s.value
						})]
					}, s.label))
				}),
				showForm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between px-8 py-5 border-b border-slate-100",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-serif text-xl font-semibold",
							children: editingId ? "Edit Coupon" : "Create New Coupon"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: closeForm,
							className: "p-2 text-slate-400 hover:text-black transition-colors rounded-lg hover:bg-slate-50",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-lg",
								children: "close"
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-8 grid grid-cols-12 gap-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-12 md:col-span-4 space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
									children: "Coupon Code *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: form.code,
									onChange: (e) => setForm((p) => ({
										...p,
										code: e.target.value.toUpperCase()
									})),
									placeholder: "e.g. SUMMER20",
									className: "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 font-mono text-sm outline-none focus:border-[#006c49] transition-colors uppercase"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-6 md:col-span-4 space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
									children: "Discount Type *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex rounded-xl overflow-hidden border border-slate-200",
									children: ["PERCENTAGE", "FIXED"].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setForm((p) => ({
											...p,
											discountType: t
										})),
										className: `flex-1 py-2.5 font-[Manrope] font-bold text-[10px] tracking-widest uppercase transition-colors ${form.discountType === t ? "bg-black text-white" : "bg-slate-50 text-slate-500 hover:bg-slate-100"}`,
										children: [
											t === "PERCENTAGE" ? "%" : "$",
											" ",
											t === "PERCENTAGE" ? "Percent" : "Fixed"
										]
									}, t))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-6 md:col-span-4 space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
									children: ["Discount Value * ", form.discountType === "PERCENTAGE" ? "(0–100%)" : "($ amount)"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "absolute left-3 top-1/2 -translate-y-1/2 text-[#7c839b] font-[Manrope] font-bold text-sm",
										children: form.discountType === "PERCENTAGE" ? "%" : "$"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: "0",
										max: form.discountType === "PERCENTAGE" ? 100 : void 0,
										value: form.discountValue,
										onChange: (e) => setForm((p) => ({
											...p,
											discountValue: e.target.value
										})),
										placeholder: "20",
										className: "w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-4 py-2.5 text-sm font-[Manrope] outline-none focus:border-[#006c49] transition-colors"
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-12 space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
									children: "Description (internal note)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: form.description,
									onChange: (e) => setForm((p) => ({
										...p,
										description: e.target.value
									})),
									placeholder: "e.g. Summer sale campaign — 20% off sitewide",
									className: "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-[Manrope] outline-none focus:border-[#006c49] transition-colors"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-12 md:col-span-4 space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
										children: "Min. Order Amount ($)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "absolute left-3 top-1/2 -translate-y-1/2 text-[#7c839b] font-mono text-sm",
											children: "$"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: "0",
											value: form.minOrderAmount,
											onChange: (e) => setForm((p) => ({
												...p,
												minOrderAmount: e.target.value
											})),
											placeholder: "0.00",
											className: "w-full bg-slate-50 border border-slate-200 rounded-xl pl-7 pr-4 py-2.5 text-sm font-[Manrope] outline-none focus:border-[#006c49] transition-colors"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-[#7c839b] font-[Manrope] italic",
										children: "Leave blank for no minimum."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-12 md:col-span-4 space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
										children: "Usage Limit"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: "1",
										value: form.maxUses,
										onChange: (e) => setForm((p) => ({
											...p,
											maxUses: e.target.value
										})),
										placeholder: "Unlimited",
										className: "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-[Manrope] outline-none focus:border-[#006c49] transition-colors"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-[#7c839b] font-[Manrope] italic",
										children: "Leave blank for unlimited uses."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-12 md:col-span-4 space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#45464d]",
										children: "Expiry Date & Time"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "datetime-local",
										value: form.expiresAt,
										onChange: (e) => setForm((p) => ({
											...p,
											expiresAt: e.target.value
										})),
										className: "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-[Manrope] outline-none focus:border-[#006c49] transition-colors"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-[#7c839b] font-[Manrope] italic",
										children: "Leave blank for no expiry."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-12 flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setForm((p) => ({
										...p,
										active: !p.active
									})),
									className: `relative w-10 h-6 rounded-full transition-colors ${form.active ? "bg-[#006c49]" : "bg-slate-200"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${form.active ? "left-5" : "left-1"}` })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-[Manrope] text-sm font-bold",
									children: form.active ? "Active — coupon can be used" : "Inactive — coupon is disabled"
								})]
							}),
							formError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-12 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-[Manrope] font-bold flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-sm",
									children: "error"
								}), formError]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-12 flex gap-3 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: handleSave,
									disabled: saving,
									className: "px-8 py-3 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] disabled:opacity-60 transition-colors rounded-xl flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `material-symbols-outlined text-sm ${saving ? "animate-spin" : ""}`,
										children: saving ? "refresh" : "save"
									}), saving ? "Saving…" : editingId ? "Update Coupon" : "Create Coupon"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: closeForm,
									className: "px-6 py-3 border border-slate-200 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-slate-50 transition-colors rounded-xl",
									children: "Cancel"
								})]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-4 flex-wrap",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative flex-1 min-w-[220px]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base",
							children: "search"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: search,
							onChange: (e) => setSearch(e.target.value),
							placeholder: "Search by code or description…",
							className: "w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-[Manrope] outline-none focus:border-[#006c49] transition-colors"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex rounded-xl overflow-hidden border border-slate-200 bg-white",
						children: [
							"all",
							"active",
							"inactive"
						].map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setFilterActive(f),
							className: `px-4 py-2.5 font-[Manrope] font-bold text-[10px] tracking-widest uppercase transition-colors ${filterActive === f ? "bg-black text-white" : "text-slate-500 hover:bg-slate-50"}`,
							children: f
						}, f))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden",
					children: loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-center py-20 gap-3 text-[#7c839b]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined animate-spin text-2xl",
							children: "refresh"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-[Manrope] text-sm",
							children: "Loading coupons…"
						})]
					}) : loadError ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-center justify-center py-20 gap-3 text-red-500",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-3xl",
								children: "error"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-[Manrope] font-bold text-sm",
								children: loadError
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: load,
								className: "mt-2 px-5 py-2 border border-red-200 rounded-lg font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-red-50 transition-colors",
								children: "Retry"
							})
						]
					}) : filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-center justify-center py-20 gap-3 text-[#7c839b]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-4xl",
							children: "sell"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-[Manrope] font-bold text-sm",
							children: coupons.length === 0 ? "No coupons yet. Create your first one!" : "No coupons match your filters."
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
							className: "border-b border-slate-100 bg-[#f8f9ff]",
							children: [
								"Code",
								"Discount",
								"Min. Order",
								"Uses",
								"Expiry",
								"Status",
								""
							].map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "text-left font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#7c839b] px-6 py-4",
								children: h
							}, h))
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-50",
							children: filtered.map((c) => {
								const isExpired = c.expiresAt ? /* @__PURE__ */ new Date() > new Date(c.expiresAt) : false;
								const isExpiringSoon = c.expiresAt && !isExpired && new Date(c.expiresAt) < new Date(Date.now() + 6048e5);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-[#f8f9ff] transition-colors group",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-6 py-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex items-center gap-2",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono font-bold text-sm tracking-widest bg-slate-100 px-2.5 py-1 rounded-lg",
													children: c.code
												})
											}), c.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-[#7c839b] font-[Manrope] mt-0.5 truncate max-w-[200px]",
												children: c.description
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-6 py-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-serif text-lg font-semibold text-[#006c49]",
												children: c.discountType === "PERCENTAGE" ? `${c.discountValue}%` : `$${fmt(c.discountValue)}`
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mt-0.5",
												children: c.discountType === "PERCENTAGE" ? "Percentage" : "Fixed Amount"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4 font-[Manrope] text-sm text-[#45464d]",
											children: c.minOrderAmount > 0 ? `$${fmt(c.minOrderAmount)}` : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-400",
												children: "None"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-6 py-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-[Manrope] font-bold text-sm",
													children: c.usedCount
												}),
												c.maxUses != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-[#7c839b] font-[Manrope] text-sm",
													children: [" / ", c.maxUses]
												}),
												c.maxUses == null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[10px] font-[Manrope] text-slate-400 ml-1",
													children: "unlimited"
												}),
												c.maxUses != null && c.usedCount >= c.maxUses && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "ml-2 text-[9px] font-[Manrope] font-bold uppercase tracking-widest text-red-500 bg-red-50 px-1.5 py-0.5 rounded-full",
													children: "Maxed"
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4 font-[Manrope] text-sm",
											children: c.expiresAt ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: isExpired ? "text-red-500 font-bold" : isExpiringSoon ? "text-amber-600 font-bold" : "text-[#45464d]",
												children: [
													new Date(c.expiresAt).toLocaleDateString("en-US", {
														month: "short",
														day: "numeric",
														year: "numeric"
													}),
													isExpired && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "block text-[9px] font-bold uppercase tracking-widest",
														children: "Expired"
													}),
													isExpiringSoon && !isExpired && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "block text-[9px] font-bold uppercase tracking-widest",
														children: "Soon"
													})
												]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-400",
												children: "Never"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => toggleActive(c),
												title: c.active ? "Click to deactivate" : "Click to activate",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { active: c.active })
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => openEdit(c),
														className: "p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-black transition-colors",
														title: "Edit",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-base",
															children: "edit"
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => {
															navigator.clipboard.writeText(c.code).catch(() => {});
															showToast(`"${c.code}" copied.`);
														},
														className: "p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-[#006c49] transition-colors",
														title: "Copy code",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-base",
															children: "content_copy"
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => setDeleteId(c.id),
														className: "p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors",
														title: "Delete",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-base",
															children: "delete"
														})
													})
												]
											})
										})
									]
								}, c.id);
							})
						})]
					})
				})
			]
		})
	] });
}
export { AdminCouponsPage as default };

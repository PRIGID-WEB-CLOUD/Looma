import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Dn as MdPhone, Ir as require_react, K as MdCloudUpload, Q as MdDelete, Rn as MdRefresh, U as MdClose, V as MdCheckCircle, Wn as MdSchedule, Yt as MdLocationOn, g as MdAdd, it as MdEdit, ot as MdEmail } from "./vendor-icons-Ysi-2o-0.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminShowroomsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var API = "/api";
var EMPTY_FORM = {
	name: "",
	address: "",
	city: "",
	country: "",
	phone: "",
	email: "",
	hours: "",
	imageUrl: "",
	active: true
};
function AdminShowroomsPage() {
	const [locations, setLocations] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [isModalOpen, setIsModalOpen] = (0, import_react.useState)(false);
	const [editingLoc, setEditingLoc] = (0, import_react.useState)(null);
	const [formData, setFormData] = (0, import_react.useState)(EMPTY_FORM);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [submitError, setSubmitError] = (0, import_react.useState)(null);
	const fileInputRef = (0, import_react.useRef)(null);
	const [isDragging, setIsDragging] = (0, import_react.useState)(false);
	const [isUploadingImage, setIsUploadingImage] = (0, import_react.useState)(false);
	const [imageTab, setImageTab] = (0, import_react.useState)("upload");
	const [imageUploadError, setImageUploadError] = (0, import_react.useState)(null);
	const fetchLocations = (0, import_react.useCallback)(async () => {
		setLoading(true);
		setError(null);
		try {
			const res = await fetch(`${API}/admin/showroom-locations`);
			if (!res.ok) throw new Error("Failed to load showroom locations");
			const data = await res.json();
			setLocations(data);
		} catch (err) {
			setError(err.message || "Something went wrong.");
		} finally {
			setLoading(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		fetchLocations();
	}, [fetchLocations]);
	const handleOpenAdd = () => {
		setEditingLoc(null);
		setFormData(EMPTY_FORM);
		setSubmitError(null);
		setImageUploadError(null);
		setImageTab("upload");
		setIsModalOpen(true);
	};
	const handleOpenEdit = (loc) => {
		setEditingLoc(loc);
		setFormData({
			name: loc.name,
			address: loc.address,
			city: loc.city,
			country: loc.country,
			phone: loc.phone || "",
			email: loc.email || "",
			hours: loc.hours || "",
			imageUrl: loc.imageUrl || "",
			active: loc.active
		});
		setSubmitError(null);
		setImageUploadError(null);
		setImageTab(loc.imageUrl && loc.imageUrl.startsWith("http") && !loc.imageUrl.includes("/api/uploads") ? "url" : "upload");
		setIsModalOpen(true);
	};
	const handleImageUpload = async (file) => {
		if (!file.type.startsWith("image/")) {
			setImageUploadError("Please select a valid image file (JPG, PNG, WEBP, GIF, SVG, AVIF).");
			return;
		}
		setIsUploadingImage(true);
		setImageUploadError(null);
		const bodyFormData = new FormData();
		bodyFormData.append("file", file);
		try {
			const res = await fetch(`${API}/upload`, {
				method: "POST",
				body: bodyFormData
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || "Failed to upload image.");
			const uploadedUrl = data.url || data.urls?.[0];
			if (uploadedUrl) setFormData((prev) => ({
				...prev,
				imageUrl: uploadedUrl
			}));
		} catch (err) {
			setImageUploadError(err.message || "Failed to upload file to local storage.");
		} finally {
			setIsUploadingImage(false);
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
		if (e.dataTransfer.files && e.dataTransfer.files.length > 0) handleImageUpload(e.dataTransfer.files[0]);
	};
	const handleDelete = async (id) => {
		if (!window.confirm("Are you sure you want to remove this showroom location?")) return;
		try {
			if (!(await fetch(`${API}/admin/showroom-locations/${id}`, { method: "DELETE" })).ok) throw new Error("Failed to delete location");
			setLocations((prev) => prev.filter((loc) => loc.id !== id));
		} catch (err) {
			alert(err.message || "Error deleting location");
		}
	};
	const handleSubmit = async (e) => {
		e.preventDefault();
		setSubmitting(true);
		setSubmitError(null);
		const endpoint = editingLoc ? `${API}/admin/showroom-locations/${editingLoc.id}` : `${API}/admin/showroom-locations`;
		const method = editingLoc ? "PUT" : "POST";
		try {
			const res = await fetch(endpoint, {
				method,
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(formData)
			});
			if (!res.ok) {
				const errData = await res.json();
				throw new Error(errData.error || "Failed to save showroom location");
			}
			await fetchLocations();
			setIsModalOpen(false);
			setFormData(EMPTY_FORM);
			setEditingLoc(null);
		} catch (err) {
			setSubmitError(err.message || "Error saving location");
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-8 p-1",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[10px] font-bold tracking-[0.3em] text-[#006c49] uppercase",
						children: "Global Network Management"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-3xl font-serif text-slate-900 mt-1",
						children: "Showrooms & Ateliers"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 font-medium mt-1.5 leading-relaxed",
						children: "Add, edit, or toggle visibility of your international boutiques, luxury salons, and fitting residences."
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: fetchLocations,
						className: "p-2.5 text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors",
						title: "Refresh Locations",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "text-xl" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: handleOpenAdd,
						className: "inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold tracking-wider text-white bg-[#006c49] hover:bg-[#005237] rounded-xl transition-all shadow-sm uppercase",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-base" }), " Add Showroom"]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-3 gap-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white p-6 rounded-2xl border border-slate-100 shadow-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-bold uppercase tracking-widest text-slate-400",
							children: "Total Showrooms"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-3xl font-serif text-slate-900 mt-2",
							children: locations.length
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white p-6 rounded-2xl border border-slate-100 shadow-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-bold uppercase tracking-widest text-emerald-600",
							children: "Active Salons"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-3xl font-serif text-emerald-900 mt-2",
							children: locations.filter((l) => l.active).length
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white p-6 rounded-2xl border border-slate-100 shadow-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-bold uppercase tracking-widest text-amber-600",
							children: "Archived / Inactive"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-3xl font-serif text-amber-900 mt-2",
							children: locations.filter((l) => !l.active).length
						})]
					})
				]
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col items-center justify-center py-20 bg-slate-50 rounded-2xl border border-slate-100",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "animate-spin rounded-full h-8 w-8 border-2 border-[#006c49] border-t-transparent" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-slate-500 font-semibold uppercase tracking-wider mt-4",
					children: "Loading Locations..."
				})]
			}) : error ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-8 text-center bg-red-50 rounded-2xl border border-red-100 text-red-800",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium",
					children: error
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: fetchLocations,
					className: "mt-4 px-4 py-2 bg-white text-red-800 border border-red-200 text-xs font-bold rounded-lg hover:bg-red-50 transition-colors uppercase tracking-wider",
					children: "Try Again"
				})]
			}) : locations.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "text-center py-24 bg-slate-50 rounded-2xl border border-slate-100",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLocationOn, { className: "text-5xl text-slate-300 mx-auto" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-lg font-serif text-slate-900 mt-4",
						children: "No Showrooms Discovered"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 max-w-sm mx-auto mt-2 leading-relaxed",
						children: "Start expanding your luxurious international network by creating your first flagship showroom location."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: handleOpenAdd,
						className: "mt-6 px-5 py-2.5 bg-[#006c49] hover:bg-[#005237] text-white text-xs font-bold tracking-wider rounded-xl transition-all uppercase",
						children: "Add First Showroom"
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8",
				children: locations.map((loc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col justify-between hover:border-slate-200 transition-all duration-300 group",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative h-44 bg-slate-100 overflow-hidden",
						children: [
							loc.imageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: loc.imageUrl,
								alt: loc.name,
								className: "w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-full h-full flex items-center justify-center bg-slate-50 text-slate-400",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLocationOn, { className: "text-4xl" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute top-4 left-4 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest text-slate-800 shadow-sm",
								children: loc.city
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute top-4 right-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider shadow-sm border ${loc.active ? "bg-[#f0faf6] text-[#006c49] border-[#c3eed8]" : "bg-slate-100/90 text-slate-500 border-slate-200/50"}`,
									children: loc.active ? "Active" : "Archived"
								})
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-6 space-y-5 flex-1 flex flex-col justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-lg font-serif text-slate-900 leading-snug",
								children: loc.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2.5 text-xs text-slate-500 font-medium leading-relaxed",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLocationOn, { className: "text-slate-400 text-base shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											loc.address,
											", ",
											loc.city,
											", ",
											loc.country
										] })]
									}),
									loc.hours && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSchedule, { className: "text-slate-400 text-base shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: loc.hours })]
									}),
									loc.phone && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhone, { className: "text-slate-400 text-base shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: loc.phone })]
									}),
									loc.email && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEmail, { className: "text-slate-400 text-base shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: loc.email })]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-4 border-t border-slate-50 flex items-center justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => handleOpenEdit(loc),
								className: "p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all border border-slate-100",
								title: "Edit Showroom",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEdit, { className: "text-lg" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => handleDelete(loc.id),
								className: "p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-all border border-slate-100",
								title: "Delete Showroom",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, { className: "text-lg" })
							})]
						})]
					})]
				}, loc.id))
			}),
			isModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 overflow-y-auto flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-3xl max-w-lg w-full border border-slate-100 shadow-2xl overflow-hidden flex flex-col justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-8 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-lg font-serif text-slate-900",
							children: editingLoc ? "Refine Showroom Details" : "Establish New Showroom"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setIsModalOpen(false),
							className: "p-1.5 text-slate-400 hover:text-slate-900 rounded-lg hover:bg-slate-200 transition-colors",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-xl" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSubmit,
						className: "p-8 space-y-5",
						children: [
							submitError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-4 bg-red-50 border border-red-100 text-red-800 text-xs font-semibold rounded-xl",
								children: submitError
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5",
										children: "Atelier Name *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										required: true,
										value: formData.name,
										onChange: (e) => setFormData((p) => ({
											...p,
											name: e.target.value
										})),
										placeholder: "e.g. The Paris Salon",
										className: "w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:border-slate-900 focus:outline-none bg-slate-50/50"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5",
										children: "Street Address *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										required: true,
										value: formData.address,
										onChange: (e) => setFormData((p) => ({
											...p,
											address: e.target.value
										})),
										placeholder: "e.g. 18 Place Vendôme",
										className: "w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:border-slate-900 focus:outline-none bg-slate-50/50"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5",
											children: "City *"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											required: true,
											value: formData.city,
											onChange: (e) => setFormData((p) => ({
												...p,
												city: e.target.value
											})),
											placeholder: "e.g. Paris",
											className: "w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:border-slate-900 focus:outline-none bg-slate-50/50"
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5",
											children: "Country *"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											required: true,
											value: formData.country,
											onChange: (e) => setFormData((p) => ({
												...p,
												country: e.target.value
											})),
											placeholder: "e.g. France",
											className: "w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:border-slate-900 focus:outline-none bg-slate-50/50"
										})] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5",
											children: "Phone Line"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: formData.phone,
											onChange: (e) => setFormData((p) => ({
												...p,
												phone: e.target.value
											})),
											placeholder: "e.g. +33 1 42 68 55 00",
											className: "w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:border-slate-900 focus:outline-none bg-slate-50/50"
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5",
											children: "Atelier Email"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "email",
											value: formData.email,
											onChange: (e) => setFormData((p) => ({
												...p,
												email: e.target.value
											})),
											placeholder: "e.g. paris@luxe-boutique.com",
											className: "w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:border-slate-900 focus:outline-none bg-slate-50/50"
										})] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5",
										children: "Operational Hours"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: formData.hours,
										onChange: (e) => setFormData((p) => ({
											...p,
											hours: e.target.value
										})),
										placeholder: "e.g. Monday – Saturday: 10:30 AM – 7:30 PM | Sunday: Closed",
										className: "w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:border-slate-900 focus:outline-none bg-slate-50/50"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-[10px] font-bold uppercase tracking-wider text-slate-400",
												children: "Salon Cover Image"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[10px] font-semibold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setImageTab("upload"),
													className: `px-2.5 py-1 rounded-md transition-all ${imageTab === "upload" ? "bg-white text-slate-900 shadow-xs font-bold" : "text-slate-500 hover:text-slate-900"}`,
													children: "Upload Local File"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setImageTab("url"),
													className: `px-2.5 py-1 rounded-md transition-all ${imageTab === "url" ? "bg-white text-slate-900 shadow-xs font-bold" : "text-slate-500 hover:text-slate-900"}`,
													children: "Image URL"
												})]
											})]
										}), imageTab === "upload" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												ref: fileInputRef,
												type: "file",
												accept: "image/jpeg,image/png,image/webp,image/gif,image/avif,image/svg+xml",
												className: "hidden",
												onChange: (e) => {
													if (e.target.files && e.target.files[0]) handleImageUpload(e.target.files[0]);
												}
											}),
											formData.imageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative rounded-2xl overflow-hidden border border-slate-200 group bg-slate-50",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "h-40 w-full overflow-hidden bg-slate-100 flex items-center justify-center",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
														src: formData.imageUrl,
														alt: "Cover Preview",
														className: "w-full h-full object-cover",
														onError: (e) => {
															e.target.style.display = "none";
														}
													})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-3 bg-white flex items-center justify-between border-t border-slate-100",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2 truncate text-xs text-slate-600 font-medium",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-[#006c49] text-base shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "truncate max-w-[220px] font-mono text-[11px]",
															children: formData.imageUrl
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2 shrink-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => fileInputRef.current?.click(),
															disabled: isUploadingImage,
															className: "px-2.5 py-1 text-[10px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors uppercase tracking-wider",
															children: "Replace"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => setFormData((p) => ({
																...p,
																imageUrl: ""
															})),
															className: "p-1 text-slate-400 hover:text-rose-600 rounded-lg transition-colors",
															title: "Remove Image",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-base" })
														})]
													})]
												})]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												onDragOver: handleDragOver,
												onDragLeave: handleDragLeave,
												onDrop: handleDrop,
												onClick: () => fileInputRef.current?.click(),
												className: `border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${isDragging ? "border-[#006c49] bg-[#f0faf6]" : "border-slate-200 hover:border-slate-400 bg-slate-50/50 hover:bg-slate-50"}`,
												children: isUploadingImage ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-col items-center justify-center py-2 space-y-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "animate-spin rounded-full h-7 w-7 border-2 border-[#006c49] border-t-transparent" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-xs font-semibold text-slate-600",
														children: "Uploading to local storage..."
													})]
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-col items-center justify-center space-y-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-10 h-10 rounded-full bg-white shadow-xs border border-slate-100 flex items-center justify-center text-[#006c49]",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-2xl" })
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-bold text-slate-800",
														children: "Click to browse local files or drag & drop here"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[10px] text-slate-400 mt-0.5",
														children: "JPG, PNG, WEBP, GIF, SVG (up to 20MB)"
													})] })]
												})
											}),
											imageUploadError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] font-semibold text-rose-600 mt-1.5 flex items-center gap-1",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "⚠️" }),
													" ",
													imageUploadError
												]
											})
										] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "url",
											value: formData.imageUrl,
											onChange: (e) => setFormData((p) => ({
												...p,
												imageUrl: e.target.value
											})),
											placeholder: "https://images.unsplash.com/...",
											className: "w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:border-slate-900 focus:outline-none bg-slate-50/50"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] text-slate-400 mt-1",
											children: "Paste a direct image URL from Unsplash or CDN."
										})] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2.5 pt-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											id: "loc-active",
											checked: formData.active,
											onChange: (e) => setFormData((p) => ({
												...p,
												active: e.target.checked
											})),
											className: "rounded text-[#006c49] focus:ring-[#006c49] h-4 w-4 border-slate-300"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											htmlFor: "loc-active",
											className: "text-xs font-semibold text-slate-700 select-none cursor-pointer",
											children: "Publish location globally (Active)"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-6 border-t border-slate-100 flex items-center justify-end gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setIsModalOpen(false),
									className: "px-5 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors uppercase tracking-wider",
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									disabled: submitting,
									className: "px-5 py-2.5 bg-[#006c49] hover:bg-[#005237] disabled:bg-slate-200 text-white text-xs font-bold tracking-wider rounded-xl transition-all shadow-sm uppercase inline-flex items-center gap-2",
									children: submitting ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" }), " Saving..."] }) : "Save Location"
								})]
							})
						]
					})]
				})
			})
		]
	}) });
}
export { AdminShowroomsPage as default };

import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Et as MdHistory, Gn as MdSearch, Ir as require_react, K as MdCloudUpload, Q as MdDelete, U as MdClose, V as MdCheckCircle, Y as MdContentCopy, ct as MdError, gr as MdUpload, jt as MdImage, kn as MdPhotoLibrary, ln as MdOpenInNew, rr as MdStorage, sr as MdSync, xt as MdGridView, yr as MdViewList } from "./vendor-icons-Ysi-2o-0.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminMediaPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function fmtBytes(b) {
	if (!b) return "—";
	if (b < 1024) return `${b} B`;
	if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
	return `${(b / 1024 / 1024).toFixed(1)} MB`;
}
function fmtDate(iso) {
	return new Date(iso).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric"
	});
}
function AdminMediaPage() {
	const queryClient = useQueryClient();
	const fileRef = (0, import_react.useRef)(null);
	const dropRef = (0, import_react.useRef)(null);
	const [view, setView] = (0, import_react.useState)("grid");
	const [search, setSearch] = (0, import_react.useState)("");
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [deleteId, setDeleteId] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(null);
	const [dragging, setDragging] = (0, import_react.useState)(false);
	const [uploading, setUploading] = (0, import_react.useState)(false);
	const [uploadError, setUploadError] = (0, import_react.useState)(null);
	const { data, isLoading, refetch } = useQuery({
		queryKey: ["admin-media"],
		queryFn: async () => {
			const res = await fetch("/api/media");
			if (!res.ok) throw new Error("Failed");
			return res.json();
		}
	});
	const deleteMutation = useMutation({
		mutationFn: async (id) => {
			if (!(await fetch(`/api/media/${id}`, { method: "DELETE" })).ok) throw new Error("Failed");
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["admin-media"] });
			setDeleteId(null);
			if (selected && selected.id === deleteId) setSelected(null);
		}
	});
	const assets = data?.assets ?? [];
	const configured = data?.cloudinaryConfigured ?? false;
	const filtered = search.trim() ? assets.filter((a) => a.originalName.toLowerCase().includes(search.toLowerCase()) || a.format.toLowerCase().includes(search.toLowerCase())) : assets;
	const totalBytes = assets.reduce((s, a) => s + (a.bytes ?? 0), 0);
	const uploadFiles = (0, import_react.useCallback)(async (files) => {
		setUploading(true);
		setUploadError(null);
		const form = new FormData();
		Array.from(files).forEach((f) => form.append("files", f));
		try {
			const res = await fetch("/api/media/upload", {
				method: "POST",
				body: form
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || "Upload failed");
			refetch();
		} catch (e) {
			setUploadError(e.message);
		} finally {
			setUploading(false);
			if (fileRef.current) fileRef.current.value = "";
		}
	}, [refetch]);
	const onDrop = (0, import_react.useCallback)((e) => {
		e.preventDefault();
		setDragging(false);
		if (e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files);
	}, [uploadFiles]);
	const copyUrl = (url, id) => {
		navigator.clipboard.writeText(url);
		setCopied(id);
		setTimeout(() => setCopied(null), 2e3);
	};
	const stats = [
		{
			label: "Total Images",
			value: assets.length,
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoLibrary, {}),
			color: "text-[#006c49] bg-[#e6f7f1]"
		},
		{
			label: "Storage Used",
			value: fmtBytes(totalBytes),
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStorage, {}),
			color: "text-blue-600 bg-blue-50"
		},
		{
			label: "Formats",
			value: [...new Set(assets.map((a) => a.format.toUpperCase()))].slice(0, 3).join(", ") || "—",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdImage, {}),
			color: "text-purple-600 bg-purple-50"
		},
		{
			label: "Last Uploaded",
			value: assets[0] ? fmtDate(assets[0].createdAt) : "—",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHistory, {}),
			color: "text-amber-600 bg-amber-50"
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		sidebar: "main",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-8 bg-[#f8f9ff] min-h-screen",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-2",
						children: "Content"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-3xl sm:text-5xl font-serif font-bold leading-tight text-black",
						children: "Media Library"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => setView((v) => v === "grid" ? "list" : "grid"),
								className: "px-4 py-2 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#eff4ff] transition-all rounded-lg flex items-center gap-2",
								children: [view === "grid" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdViewList, { className: "text-sm" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdGridView, { className: "text-sm" }), view === "grid" ? "List" : "Grid"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => fileRef.current?.click(),
								disabled: uploading,
								className: "px-6 py-2.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-all flex items-center justify-center gap-2 rounded-lg shadow disabled:opacity-40 disabled:cursor-not-allowed w-full sm:w-auto",
								children: uploading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: "text-sm animate-spin" }), " Uploading…"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdUpload, { className: "text-sm" }), " Upload Images"] })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: fileRef,
								type: "file",
								accept: "image/*",
								multiple: true,
								className: "hidden",
								onChange: (e) => e.target.files && uploadFiles(e.target.files)
							})
						]
					})]
				}),
				!configured && !isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-8 p-5 bg-[#e6f7f1] border border-[#006c49]/20 rounded-xl flex items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-[#006c49] text-2xl shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-[Manrope] font-bold text-sm text-[#006c49]",
							children: "Local File Storage Active"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-[Manrope] text-xs text-slate-600 mt-0.5",
							children: "Images upload directly to local persistent storage. Optional: Connect Cloudinary in Settings if you prefer an external CDN."
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						href: "/settings",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "shrink-0 px-4 py-2 border border-[#006c49]/30 text-[#006c49] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] hover:text-white transition-all rounded-lg",
							children: "Cloud Settings"
						})
					})]
				}),
				uploadError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-6 p-4 bg-[#ffdad6] border border-[#ba1a1a]/20 rounded-xl flex items-center gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-[#ba1a1a]" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-[Manrope] font-bold text-[#ba1a1a]",
							children: uploadError
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setUploadError(null),
							className: "ml-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-[#ba1a1a] text-lg" })
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8",
					children: stats.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-xl p-5 shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 mb-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `w-9 h-9 rounded-full flex items-center justify-center ${s.color}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-lg",
									children: s.icon
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
								children: s.label
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[22px] font-serif font-bold text-black leading-none",
							children: s.value
						})]
					}, s.label))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `flex flex-col lg:flex-row gap-6 ${selected ? "items-start" : ""}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] mb-4 px-5 py-3 flex items-center gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSearch, { className: "absolute left-3 top-1/2 -translate-y-1/2 text-[#7c839b] text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg pl-9 pr-4 py-2 text-sm font-[Manrope] outline-none focus:border-black transition-colors",
										placeholder: "Search by filename or format…",
										value: search,
										onChange: (e) => setSearch(e.target.value)
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[11px] font-[Manrope] text-[#7c839b] whitespace-nowrap",
									children: [
										filtered.length,
										" image",
										filtered.length !== 1 ? "s" : ""
									]
								})]
							}),
							configured && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								ref: dropRef,
								onDragOver: (e) => {
									e.preventDefault();
									setDragging(true);
								},
								onDragLeave: () => setDragging(false),
								onDrop,
								className: `mb-4 border-2 border-dashed rounded-xl py-5 flex items-center justify-center gap-3 transition-all cursor-pointer ${dragging ? "border-[#006c49] bg-[#e6f7f1] text-[#006c49]" : "border-[#c6c6cd] text-[#7c839b] hover:border-[#006c49] hover:bg-[#f0faf6]"}`,
								onClick: () => fileRef.current?.click(),
								children: [
									dragging ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-2xl" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdUpload, { className: "text-2xl" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-[Manrope] font-bold",
										children: dragging ? "Drop to upload" : "Drag & drop images here, or click to browse"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-[Manrope] text-[#7c839b]",
										children: "PNG, JPG, WEBP, GIF · Max 20 MB each"
									})
								]
							}),
							isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white rounded-xl py-32 flex items-center justify-center gap-3 text-[#7c839b] shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: "animate-spin text-2xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-[Manrope] text-sm",
									children: "Loading library…"
								})]
							}) : filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white rounded-xl py-32 flex flex-col items-center justify-center gap-3 text-[#7c839b] shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoLibrary, { className: "text-5xl text-[#c6c6cd]" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-[Manrope] font-bold text-sm",
										children: search ? "No images match your search" : "No images uploaded yet"
									}),
									!search && configured && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-[Manrope] text-xs",
										children: "Use the Upload button or drag & drop images above"
									})
								]
							}) : view === "grid" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3",
								children: filtered.map((asset) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									onClick: () => setSelected((s) => s?.id === asset.id ? null : asset),
									className: `group relative aspect-square bg-white rounded-xl overflow-hidden cursor-pointer shadow-[0px_2px_8px_rgba(15,23,42,0.06)] transition-all hover:shadow-[0px_4px_16px_rgba(15,23,42,0.12)] ${selected?.id === asset.id ? "ring-2 ring-[#006c49]" : ""}`,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: asset.secureUrl,
											alt: asset.originalName,
											className: "w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: (e) => {
													e.stopPropagation();
													copyUrl(asset.secureUrl, asset.id);
												},
												className: "w-8 h-8 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow transition-all",
												title: "Copy URL",
												children: copied === asset.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-sm text-emerald-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-sm text-black" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: (e) => {
													e.stopPropagation();
													setDeleteId(asset.id);
												},
												className: "w-8 h-8 bg-white/90 hover:bg-[#ffdad6] rounded-full flex items-center justify-center shadow transition-all",
												title: "Delete",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, { className: "text-sm text-[#ba1a1a]" })
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "absolute top-2 left-2 bg-black/60 text-white text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded pointer-events-none",
											children: asset.format
										})
									]
								}, asset.id))
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-[#f8f9ff] border-b border-[#e5eeff]",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "text-left text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] px-5 py-3",
												children: "Image"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "text-left text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] px-5 py-3",
												children: "Filename"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "text-left text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] px-5 py-3 hidden sm:table-cell",
												children: "Dimensions"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "text-left text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] px-5 py-3 hidden md:table-cell",
												children: "Size"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "text-left text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] px-5 py-3 hidden lg:table-cell",
												children: "Uploaded"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { className: "px-5 py-3" })
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-[#f0f2ff]",
										children: filtered.map((asset) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											onClick: () => setSelected((s) => s?.id === asset.id ? null : asset),
											className: `hover:bg-[#f8f9ff] transition-colors group cursor-pointer ${selected?.id === asset.id ? "bg-[#f0faf6]" : ""}`,
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-5 py-3",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-12 h-12 rounded-lg overflow-hidden bg-[#f8f9ff] shrink-0",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
															src: asset.secureUrl,
															alt: asset.originalName,
															className: "w-full h-full object-cover"
														})
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-5 py-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-sm font-[Manrope] font-bold text-[#0a0f0d] truncate max-w-[200px]",
														children: asset.originalName
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] font-[Manrope] text-[#7c839b] uppercase",
														children: asset.format
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-5 py-3 text-[13px] font-[Manrope] text-[#45464d] hidden sm:table-cell",
													children: asset.width && asset.height ? `${asset.width} × ${asset.height}` : "—"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-5 py-3 text-[13px] font-[Manrope] text-[#45464d] hidden md:table-cell",
													children: fmtBytes(asset.bytes)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-5 py-3 text-[13px] font-[Manrope] text-[#45464d] hidden lg:table-cell",
													children: fmtDate(asset.createdAt)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-5 py-3",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-1 justify-end",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: (e) => {
																e.stopPropagation();
																copyUrl(asset.secureUrl, asset.id);
															},
															className: "w-8 h-8 rounded-full hover:bg-[#eff4ff] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all",
															children: copied === asset.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-sm text-emerald-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-sm text-[#45464d]" })
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: (e) => {
																e.stopPropagation();
																setDeleteId(asset.id);
															},
															className: "w-8 h-8 rounded-full hover:bg-[#ffdad6] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, { className: "text-sm text-[#ba1a1a]" })
														})]
													})
												})
											]
										}, asset.id))
									})]
								})
							})
						]
					}), selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "w-full lg:w-72 shrink-0 bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden sticky top-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "aspect-square bg-[#f8f9ff] relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: selected.secureUrl,
								alt: selected.originalName,
								className: "w-full h-full object-contain p-4"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setSelected(null),
								className: "absolute top-3 right-3 w-7 h-7 bg-white/90 rounded-full flex items-center justify-center shadow hover:bg-[#f8f9ff] transition-all",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-base text-[#45464d]" })
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-5 space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-1",
									children: "Filename"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-[Manrope] font-bold text-[#0a0f0d] break-all",
									children: selected.originalName
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3 text-[12px] font-[Manrope]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] font-bold uppercase tracking-widest text-[#7c839b] mb-0.5",
											children: "Format"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-bold uppercase text-[#0a0f0d]",
											children: selected.format
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] font-bold uppercase tracking-widest text-[#7c839b] mb-0.5",
											children: "Size"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-bold text-[#0a0f0d]",
											children: fmtBytes(selected.bytes)
										})] }),
										selected.width && selected.height && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "col-span-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-bold uppercase tracking-widest text-[#7c839b] mb-0.5",
												children: "Dimensions"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-bold text-[#0a0f0d]",
												children: [
													selected.width,
													" × ",
													selected.height,
													" px"
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "col-span-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-bold uppercase tracking-widest text-[#7c839b] mb-0.5",
												children: "Uploaded"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-bold text-[#0a0f0d]",
												children: fmtDate(selected.createdAt)
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-1.5",
									children: "URL"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-[#f8f9ff] rounded-lg p-2 flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-[Manrope] text-[#45464d] truncate flex-1 font-mono",
										children: selected.secureUrl
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => copyUrl(selected.secureUrl, selected.id + "-panel"),
										className: "shrink-0 w-7 h-7 rounded-md bg-white border border-[#c6c6cd] flex items-center justify-center hover:bg-[#006c49] hover:border-[#006c49] hover:text-white transition-all",
										children: copied === selected.id + "-panel" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-sm" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-sm" })
									})]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2 pt-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: selected.secureUrl,
										target: "_blank",
										rel: "noopener noreferrer",
										className: "flex-1 py-2 border border-[#c6c6cd] text-center font-[Manrope] font-bold text-[10px] uppercase tracking-widest rounded-lg hover:bg-[#eff4ff] transition-all flex items-center justify-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-sm" }), " Open"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setDeleteId(selected.id),
										className: "flex-1 py-2 border border-[#ffdad6] text-[#ba1a1a] font-[Manrope] font-bold text-[10px] uppercase tracking-widest rounded-lg hover:bg-[#ffdad6] transition-all flex items-center justify-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, { className: "text-sm" }), " Delete"]
									})]
								})
							]
						})]
					})]
				})
			]
		}), deleteId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-12 h-12 rounded-full bg-[#ffdad6] flex items-center justify-center mb-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, { className: "text-[#ba1a1a] text-2xl" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-[20px] font-serif font-bold text-black mb-2",
						children: "Delete image?"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-[Manrope] text-[#45464d] mb-6",
						children: "This will remove the image from your Cloudinary account and the media library. Any products or posts using this URL will show a broken image."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setDeleteId(null),
							className: "flex-1 py-2.5 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#eff4ff] transition-all rounded-lg",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => deleteMutation.mutate(deleteId),
							disabled: deleteMutation.isPending,
							className: "flex-1 py-2.5 bg-[#ba1a1a] text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#93000a] transition-all rounded-lg disabled:opacity-60",
							children: deleteMutation.isPending ? "Deleting…" : "Delete"
						})]
					})
				]
			})
		})]
	});
}
export { AdminMediaPage as default };

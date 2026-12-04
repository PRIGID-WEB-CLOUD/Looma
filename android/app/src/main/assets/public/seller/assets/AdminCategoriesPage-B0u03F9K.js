import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Ir as require_react, U as MdClose, Xt as MdLock, g as MdAdd, gt as MdFolderOpen, ht as MdFolder, or as MdSubdirectoryArrowRight } from "./vendor-icons-Ysi-2o-0.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminCategoriesPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function buildTree(cats) {
	return cats.filter((c) => !c.parentId).map((r) => ({
		...r,
		children: cats.filter((c) => c.parentId === r.id).sort((a, b) => a.name.localeCompare(b.name))
	}));
}
function AdminCategoriesPage() {
	const queryClient = useQueryClient();
	const [newName, setNewName] = (0, import_react.useState)("");
	const [newParent, setNewParent] = (0, import_react.useState)("");
	const [newDesc, setNewDesc] = (0, import_react.useState)("");
	const [inlineSubName, setInlineSubName] = (0, import_react.useState)("");
	const [editId, setEditId] = (0, import_react.useState)(null);
	const [editName, setEditName] = (0, import_react.useState)("");
	const [editParent, setEditParent] = (0, import_react.useState)("");
	const [editDesc, setEditDesc] = (0, import_react.useState)("");
	const [deleteConfirm, setDeleteConfirm] = (0, import_react.useState)(null);
	const [formError, setFormError] = (0, import_react.useState)(null);
	const [deleteError, setDeleteError] = (0, import_react.useState)(null);
	const [showSubFor, setShowSubFor] = (0, import_react.useState)(null);
	const { data: categories = [], isLoading } = useQuery({
		queryKey: ["categories"],
		queryFn: async () => {
			const res = await fetch("/api/categories");
			if (!res.ok) throw new Error("Failed to fetch categories");
			return res.json();
		}
	});
	const tree = (0, import_react.useMemo)(() => buildTree(categories), [categories]);
	const rootCats = (0, import_react.useMemo)(() => categories.filter((c) => !c.parentId), [categories]);
	const motherCats = (0, import_react.useMemo)(() => rootCats.filter((c) => c.isSystemDefault), [rootCats]);
	const createMutation = useMutation({
		mutationFn: async (payload) => {
			const res = await fetch("/api/categories", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload)
			});
			if (!res.ok) {
				const d = await res.json().catch(() => ({}));
				throw new Error(d.error || "Failed to create category");
			}
			return res.json();
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["categories"] });
			setNewName("");
			setNewParent("");
			setNewDesc("");
			setInlineSubName("");
			setFormError(null);
			setShowSubFor(null);
		},
		onError: (e) => setFormError(e.message)
	});
	const updateMutation = useMutation({
		mutationFn: async ({ id, name, parentId, description }) => {
			const res = await fetch(`/api/categories/${id}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					name,
					parentId: parentId || null,
					description
				})
			});
			if (!res.ok) {
				const d = await res.json().catch(() => ({}));
				throw new Error(d.error || "Failed to update category");
			}
			return res.json();
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["categories"] });
			setEditId(null);
			setEditName("");
			setEditParent("");
			setEditDesc("");
			setDeleteError(null);
		},
		onError: (e) => setDeleteError(e.message)
	});
	const deleteMutation = useMutation({
		mutationFn: async (id) => {
			const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
			if (!res.ok) {
				const d = await res.json().catch(() => ({}));
				throw new Error(d.error || "Failed to delete category");
			}
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["categories"] });
			setDeleteConfirm(null);
			setDeleteError(null);
		},
		onError: (e) => {
			setDeleteConfirm(null);
			setDeleteError(e.message);
		}
	});
	const startEdit = (cat) => {
		if (cat.isSystemDefault) return;
		setEditId(cat.id);
		setEditName(cat.name);
		setEditParent(cat.parentId ?? "");
		setEditDesc(cat.description ?? "");
	};
	const handleCreate = (e) => {
		e.preventDefault();
		if (!newName.trim()) {
			setFormError("Subcategory name is required.");
			return;
		}
		if (!newParent) {
			setFormError("Select a Mother Category to place this subcategory under.");
			return;
		}
		setFormError(null);
		createMutation.mutate({
			name: newName.trim(),
			parentId: newParent,
			description: newDesc.trim() || void 0
		});
	};
	const totalSubcats = categories.filter((c) => c.parentId).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "main",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-8 bg-[#f8f9ff] min-h-screen",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-2",
							children: "Catalog"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-3xl sm:text-[48px] font-serif font-bold leading-tight text-black",
							children: "Categories"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-[Manrope] text-[#45464d] mt-1",
							children: "Marketplace mother categories are pre-loaded and protected. Create your own subcategories underneath any mother category."
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-6 text-center flex-wrap sm:flex-nowrap",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[32px] font-serif font-bold text-black leading-none",
								children: motherCats.length
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mt-1",
								children: "Mother"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-px h-10 bg-[#e5eeff]" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[32px] font-serif font-bold text-black leading-none",
								children: totalSubcats
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mt-1",
								children: "Sub"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-px h-10 bg-[#e5eeff]" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[32px] font-serif font-bold text-black leading-none",
								children: categories.length
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mt-1",
								children: "Total"
							})] })
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white shadow-[0px_4px_20px_rgba(15,23,42,0.05)] p-6 mb-6 rounded-xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-[16px] font-serif font-semibold mb-4",
						children: "Add Subcategory"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleCreate,
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 md:grid-cols-3 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "md:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-1.5",
										children: ["Subcategory Name ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[#ba1a1a]",
											children: "*"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-2.5 font-[Manrope] text-sm outline-none focus:border-black transition-colors",
										type: "text",
										value: newName,
										onChange: (e) => setNewName(e.target.value),
										placeholder: "e.g. Baseball Caps, Sneakers, Sofa Sets"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-1.5",
									children: ["Mother Category ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[#ba1a1a]",
										children: "*"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-2.5 font-[Manrope] text-sm outline-none focus:border-black transition-colors",
									value: newParent,
									onChange: (e) => setNewParent(e.target.value),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Select mother category…"
									}), rootCats.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: c.id,
										children: c.name
									}, c.id))]
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-1.5",
								children: [
									"Description",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[#7c839b] font-normal normal-case",
										children: "(optional)"
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-2.5 font-[Manrope] text-sm outline-none focus:border-black transition-colors",
								type: "text",
								value: newDesc,
								onChange: (e) => setNewDesc(e.target.value),
								placeholder: "Brief description…"
							})] }),
							formError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-[#ba1a1a] font-[Manrope]",
								children: formError
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: createMutation.isPending,
								className: "bg-black text-white px-8 py-2.5 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors rounded-lg disabled:opacity-60",
								children: createMutation.isPending ? "Adding…" : "Add Subcategory"
							})
						]
					})]
				}),
				deleteError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-4 p-4 bg-[#ffdad6] text-[#93000a] text-sm font-[Manrope] rounded-xl flex items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: deleteError }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setDeleteError(null),
						className: "shrink-0 text-[#93000a] hover:opacity-70",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-sm" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden rounded-xl",
					children: [isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-12 text-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-7 h-7 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto" })
					}) : tree.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-12 text-center text-[#7c839b] font-[Manrope]",
						children: "No categories found."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-[#f0f2ff]",
						children: tree.map((cat) => {
							const isProtectedMother = Boolean(cat.isSystemDefault);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "px-6 py-4 hover:bg-[#f8f9ff] transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 flex-1 min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdFolder, { className: "text-[#006c49] text-lg shrink-0" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex-1 min-w-0",
												children: editId === cat.id && !isProtectedMother ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap gap-2 items-center",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															className: "bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-3 py-1.5 font-[Manrope] text-sm outline-none focus:border-black w-40",
															value: editName,
															onChange: (e) => setEditName(e.target.value),
															autoFocus: true
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
															className: "bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-3 py-1.5 font-[Manrope] text-sm outline-none focus:border-black",
															value: editParent,
															onChange: (e) => setEditParent(e.target.value),
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																value: "",
																children: "No parent"
															}), rootCats.filter((c) => c.id !== cat.id).map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																value: c.id,
																children: c.name
															}, c.id))]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															className: "bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-3 py-1.5 font-[Manrope] text-sm outline-none focus:border-black w-40",
															value: editDesc,
															onChange: (e) => setEditDesc(e.target.value),
															placeholder: "Description…"
														})
													]
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2 flex-wrap",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-[Manrope] font-semibold text-[#0b1c30]",
														children: cat.name
													}), isProtectedMother && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1 text-[10px] font-[Manrope] font-bold uppercase tracking-wider text-[#45464d] bg-[#eff4ff] px-2 py-0.5 rounded",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLock, { className: "text-[11px]" }), " Mother"]
													})]
												}), cat.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[12px] text-[#7c839b] font-[Manrope] mt-0.5",
													children: cat.description
												})] })
											}),
											cat.children.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] bg-[#f8f9ff] px-2 py-0.5 rounded shrink-0",
												children: [cat.children.length, " sub"]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => {
												setInlineSubName("");
												setShowSubFor(showSubFor === cat.id ? null : cat.id);
											},
											className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] hover:text-black flex items-center gap-1 px-3 py-1.5 border border-[#e5eeff] rounded-lg hover:border-black transition-all",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-sm" }), " Sub"]
										}), !isProtectedMother && (editId === cat.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => updateMutation.mutate({
												id: cat.id,
												name: editName,
												parentId: editParent,
												description: editDesc
											}),
											disabled: updateMutation.isPending,
											className: "text-[#006c49] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:underline",
											children: updateMutation.isPending ? "Saving…" : "Save"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setEditId(null),
											className: "text-[#7c839b] font-[Manrope] font-bold text-xs uppercase hover:text-black",
											children: "Cancel"
										})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => startEdit(cat),
											className: "text-[#006c49] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:underline",
											children: "Edit"
										}), deleteConfirm === cat.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => deleteMutation.mutate(cat.id),
											disabled: deleteMutation.isPending,
											className: "text-[#ba1a1a] font-[Manrope] font-bold text-xs uppercase hover:underline",
											children: deleteMutation.isPending ? "Deleting…" : "Confirm"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setDeleteConfirm(null),
											className: "text-[#7c839b] font-[Manrope] font-bold text-xs uppercase hover:text-black",
											children: "Cancel"
										})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setDeleteConfirm(cat.id),
											className: "text-[#7c839b] hover:text-[#ba1a1a] font-[Manrope] font-bold text-xs uppercase transition-colors",
											children: "Delete"
										})] }))]
									})]
								}), showSubFor === cat.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-3 ml-8 flex gap-2 items-center",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSubdirectoryArrowRight, { className: "text-[#c6c6cd] text-base shrink-0" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: "flex-1 max-w-xs bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-3 py-1.5 font-[Manrope] text-sm outline-none focus:border-black",
											placeholder: `New subcategory under ${cat.name}…`,
											value: inlineSubName,
											onChange: (e) => setInlineSubName(e.target.value),
											onKeyDown: (e) => {
												if (e.key === "Enter" && inlineSubName.trim()) {
													e.preventDefault();
													createMutation.mutate({
														name: inlineSubName.trim(),
														parentId: cat.id
													});
												}
											},
											autoFocus: true
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => {
												if (inlineSubName.trim()) createMutation.mutate({
													name: inlineSubName.trim(),
													parentId: cat.id
												});
											},
											disabled: createMutation.isPending || !inlineSubName.trim(),
											className: "px-4 py-1.5 bg-black text-white font-[Manrope] font-bold text-xs uppercase tracking-widest rounded-lg hover:bg-[#006c49] transition-colors disabled:opacity-40",
											children: "Add"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => {
												setShowSubFor(null);
												setInlineSubName("");
											},
											className: "text-[#7c839b] hover:text-black",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-sm" })
										})
									]
								})]
							}), cat.children.map((child) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "px-6 py-3 bg-[#fafbff] border-t border-[#f0f2ff] hover:bg-[#f8f9ff] transition-colors",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-4 ml-8",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 flex-1 min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSubdirectoryArrowRight, { className: "text-[#c6c6cd] text-base shrink-0" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdFolderOpen, { className: "text-[#7c839b] text-sm shrink-0" }),
											editId === child.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: "bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-3 py-1 font-[Manrope] text-sm outline-none focus:border-black w-48",
												value: editName,
												onChange: (e) => setEditName(e.target.value),
												autoFocus: true
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-[Manrope] text-sm text-[#45464d]",
												children: child.name
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-center gap-2 shrink-0",
										children: editId === child.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => updateMutation.mutate({
												id: child.id,
												name: editName,
												parentId: child.parentId ?? void 0
											}),
											disabled: updateMutation.isPending,
											className: "text-[#006c49] font-[Manrope] font-bold text-xs uppercase hover:underline",
											children: updateMutation.isPending ? "Saving…" : "Save"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setEditId(null),
											className: "text-[#7c839b] font-[Manrope] font-bold text-xs uppercase hover:text-black",
											children: "Cancel"
										})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => startEdit(child),
											className: "text-[#006c49] font-[Manrope] font-bold text-xs uppercase hover:underline",
											children: "Edit"
										}), deleteConfirm === child.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => deleteMutation.mutate(child.id),
											disabled: deleteMutation.isPending,
											className: "text-[#ba1a1a] font-[Manrope] font-bold text-xs uppercase hover:underline",
											children: deleteMutation.isPending ? "Deleting…" : "Confirm"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setDeleteConfirm(null),
											className: "text-[#7c839b] font-[Manrope] font-bold text-xs uppercase hover:text-black",
											children: "Cancel"
										})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setDeleteConfirm(child.id),
											className: "text-[#7c839b] hover:text-[#ba1a1a] font-[Manrope] font-bold text-xs uppercase transition-colors",
											children: "Delete"
										})] })
									})]
								})
							}, child.id))] }, cat.id);
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-5 border-t border-[#f0f2ff]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-[#7c839b] font-[Manrope]",
							children: [
								categories.length,
								" categor",
								categories.length !== 1 ? "ies" : "y",
								" —",
								" ",
								motherCats.length,
								" default mother categor",
								motherCats.length !== 1 ? "ies" : "y",
								",",
								" ",
								totalSubcats,
								" subcategor",
								totalSubcats !== 1 ? "ies" : "y"
							]
						})
					})]
				})
			]
		})
	});
}
export { AdminCategoriesPage as default };

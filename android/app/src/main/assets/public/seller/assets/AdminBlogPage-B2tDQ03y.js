import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { $ as MdDeleteForever, C as MdArticle, Gn as MdSearch, Ir as require_react, Q as MdDelete, an as MdNoteAdd, it as MdEdit, jt as MdImage, ln as MdOpenInNew } from "./vendor-icons-Ysi-2o-0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminBlogPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var STATUS_CFG = {
	PUBLISHED: {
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
function fmtDate(iso) {
	if (!iso) return "—";
	return new Date(iso).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric"
	});
}
function AdminBlogPage() {
	const queryClient = useQueryClient();
	const [search, setSearch] = (0, import_react.useState)("");
	const [filterStatus, setFilterStatus] = (0, import_react.useState)("ALL");
	const [deleteId, setDeleteId] = (0, import_react.useState)(null);
	const { data: posts = [], isLoading } = useQuery({
		queryKey: ["admin-posts"],
		queryFn: async () => {
			const res = await fetch("/api/posts");
			if (!res.ok) throw new Error("Failed");
			return res.json();
		}
	});
	const deleteMutation = useMutation({
		mutationFn: async (id) => {
			if (!(await fetch(`/api/posts/${id}`, { method: "DELETE" })).ok) throw new Error("Failed to delete");
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
			setDeleteId(null);
		}
	});
	const filtered = posts.filter((p) => {
		const matchSearch = p.title.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase()) || p.author.toLowerCase().includes(search.toLowerCase());
		const matchStatus = filterStatus === "ALL" || p.status === filterStatus;
		return matchSearch && matchStatus;
	});
	const counts = {
		ALL: posts.length,
		PUBLISHED: posts.filter((p) => p.status === "PUBLISHED").length,
		DRAFT: posts.filter((p) => p.status === "DRAFT").length,
		ARCHIVED: posts.filter((p) => p.status === "ARCHIVED").length
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "main",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-8 bg-[#f8f9ff] min-h-screen",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-1",
						children: "Content Management"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-3xl sm:text-[48px] font-serif font-bold leading-tight text-black",
						children: "The Journal"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						href: "/blog/new",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "flex items-center gap-2 px-6 py-2.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-all shadow-md",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdNoteAdd, { className: "text-sm" }), " New Post"]
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-4 gap-4 mb-8",
					children: [
						"ALL",
						"PUBLISHED",
						"DRAFT",
						"ARCHIVED"
					].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setFilterStatus(s),
						className: `p-4 rounded-lg border text-left transition-all ${filterStatus === s ? "bg-white border-black shadow-md" : "bg-white border-[#e5eeff] hover:border-[#c6c6cd]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[28px] font-serif font-bold text-black",
							children: counts[s]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mt-0.5",
							children: s === "ALL" ? "Total Posts" : STATUS_CFG[s]?.label ?? s
						})]
					}, s))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-lg border border-[#e5eeff] shadow-[0px_4px_20px_rgba(15,23,42,0.04)] mb-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-4 px-6 py-4 border-b border-[#f0f4ff]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 flex-1 bg-[#f8f9ff] rounded-full px-4 py-2 border border-[#e5eeff]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSearch, { className: "text-[#7c839b] text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: "bg-transparent border-none outline-none text-sm font-[Manrope] w-full placeholder-[#7c839b]",
								placeholder: "Search posts…",
								value: search,
								onChange: (e) => setSearch(e.target.value)
							})]
						})
					}), isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "py-20 text-center text-[#7c839b] font-[Manrope] text-sm",
						children: "Loading posts…"
					}) : filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-20 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArticle, { className: "text-4xl text-[#c6c6cd] block mb-3 mx-auto" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-serif text-lg text-[#45464d]",
								children: "No posts found"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-[Manrope] text-[#7c839b] mt-1",
								children: search ? "Try a different search term" : "Create your first journal post"
							}),
							!search && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								href: "/blog/new",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "mt-6 px-6 py-2 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors",
									children: "Write First Post"
								})
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
							className: "border-b border-[#f0f4ff]",
							children: [
								"Post",
								"Category",
								"Author",
								"Status",
								"Published",
								"Updated",
								""
							].map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-6 py-3 text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
								children: h
							}, h))
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-[#f0f4ff]",
							children: filtered.map((post) => {
								const sc = STATUS_CFG[post.status] ?? STATUS_CFG.DRAFT;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-[#f8f9ff] transition-colors group",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [post.coverImage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: post.coverImage,
													alt: "",
													className: "w-12 h-10 object-cover rounded shrink-0"
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-12 h-10 bg-[#e5eeff] rounded shrink-0 flex items-center justify-center",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdImage, { className: "text-[#7c839b] text-sm" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-serif font-semibold text-sm text-[#0b1c30] truncate max-w-[220px]",
														children: post.title
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] font-[Manrope] text-[#7c839b] truncate max-w-[220px] mt-0.5",
														children: post.excerpt
													})]
												})]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-[Manrope] font-bold text-[#45464d] bg-[#f0f4ff] px-2 py-0.5 rounded-full",
												children: post.category
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4 text-sm font-[Manrope] text-[#45464d]",
											children: post.author
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-[10px] font-[Manrope] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${sc.cls}`,
												children: sc.label
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4 text-sm font-[Manrope] text-[#7c839b]",
											children: fmtDate(post.publishedAt)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4 text-sm font-[Manrope] text-[#7c839b]",
											children: fmtDate(post.updatedAt)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-6 py-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														href: `/blog/edit?id=${post.id}`,
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															className: "w-8 h-8 flex items-center justify-center rounded hover:bg-[#e5eeff] transition-colors",
															title: "Edit",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEdit, { className: "text-[#45464d] text-base" })
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
														href: `/blog/${post.slug}`,
														target: "_blank",
														rel: "noreferrer",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															className: "w-8 h-8 flex items-center justify-center rounded hover:bg-[#e5eeff] transition-colors",
															title: "View post",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-[#45464d] text-base" })
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => setDeleteId(post.id),
														className: "w-8 h-8 flex items-center justify-center rounded hover:bg-[#ffdad6] transition-colors",
														title: "Delete",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, { className: "text-[#ba1a1a] text-base" })
													})
												]
											})
										})
									]
								}, post.id);
							})
						})]
					})]
				}),
				deleteId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-xl shadow-2xl p-8 max-w-sm w-full",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-12 h-12 bg-[#ffdad6] rounded-full flex items-center justify-center mb-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDeleteForever, { className: "text-[#ba1a1a] text-2xl" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-serif text-xl font-semibold mb-2",
								children: "Delete Post?"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-[Manrope] text-[#7c839b] mb-6",
								children: "This action is permanent and cannot be undone."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setDeleteId(null),
									className: "flex-1 py-2 border border-[#c6c6cd] text-xs font-[Manrope] font-bold uppercase tracking-widest hover:bg-[#f8f9ff] transition-colors",
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => deleteMutation.mutate(deleteId),
									disabled: deleteMutation.isPending,
									className: "flex-1 py-2 bg-[#ba1a1a] text-white text-xs font-[Manrope] font-bold uppercase tracking-widest hover:bg-[#93000a] transition-colors disabled:opacity-60",
									children: deleteMutation.isPending ? "Deleting…" : "Delete"
								})]
							})
						]
					})
				})
			]
		})
	});
}
export { AdminBlogPage as default };

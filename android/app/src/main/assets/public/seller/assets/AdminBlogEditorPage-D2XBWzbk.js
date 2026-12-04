import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Ir as require_react } from "./vendor-icons-Ysi-2o-0.js";
import { c as useSearch, o as useLocation, s as useParams, t as Link } from "./vendor-react-B2HafUQq.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminBlogEditorPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var CATEGORIES = [
	"Editorial",
	"Heritage",
	"Sustainability",
	"Culture",
	"Craft",
	"Travel",
	"Style"
];
var STATUS_OPTS = [
	"DRAFT",
	"PUBLISHED",
	"ARCHIVED"
];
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
function slugify(s) {
	return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
function fmtSaved(d) {
	const mins = Math.round((Date.now() - d.getTime()) / 6e4);
	if (mins < 1) return "just now";
	if (mins === 1) return "1 min ago";
	return `${mins} min ago`;
}
function AdminBlogEditorPage() {
	const [, setLocation] = useLocation();
	const queryClient = useQueryClient();
	const search = useSearch();
	const routeParams = useParams();
	const searchParams = new URLSearchParams(search || (typeof window !== "undefined" ? window.location.search : ""));
	const postId = routeParams?.id || searchParams.get("id");
	const isEdit = !!postId;
	const [form, setForm] = (0, import_react.useState)({
		title: "",
		slug: "",
		excerpt: "",
		content: "",
		coverImage: "",
		category: "Editorial",
		author: "Admin",
		status: "DRAFT",
		tags: [],
		tagInput: "",
		seoTitle: "",
		seoDescription: "",
		publishedAt: ""
	});
	const [slugLocked, setSlugLocked] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [saved, setSaved] = (0, import_react.useState)(false);
	const [lastSaved, setLastSaved] = (0, import_react.useState)(null);
	const [showSeo, setShowSeo] = (0, import_react.useState)(false);
	const contentRef = (0, import_react.useRef)(null);
	const excerptRef = (0, import_react.useRef)(null);
	const { data: existing } = useQuery({
		queryKey: ["blog-post", postId],
		queryFn: async () => {
			const res = await fetch(`/api/posts/${postId}`);
			if (!res.ok) throw new Error("Post not found");
			return res.json();
		},
		enabled: isEdit
	});
	(0, import_react.useEffect)(() => {
		if (existing) {
			let tags = [];
			try {
				tags = existing.tags ? JSON.parse(existing.tags) : [];
			} catch {
				tags = [];
			}
			setForm({
				title: existing.title,
				slug: existing.slug,
				excerpt: existing.excerpt,
				content: existing.content,
				coverImage: existing.coverImage ?? "",
				category: existing.category,
				author: existing.author,
				status: existing.status,
				tags,
				tagInput: "",
				seoTitle: existing.seoTitle ?? "",
				seoDescription: existing.seoDescription ?? "",
				publishedAt: existing.publishedAt ? existing.publishedAt.slice(0, 16) : ""
			});
			setSlugLocked(true);
		}
	}, [existing]);
	(0, import_react.useEffect)(() => {
		if (!slugLocked && form.title) setForm((f) => ({
			...f,
			slug: slugify(f.title)
		}));
	}, [form.title, slugLocked]);
	const insertFormat = (pre, post, ref, field) => {
		const ta = ref.current;
		if (!ta) return;
		const { selectionStart: s, selectionEnd: e, value } = ta;
		const selected = value.slice(s, e);
		const newVal = value.slice(0, s) + pre + selected + post + value.slice(e);
		setForm((f) => ({
			...f,
			[field]: newVal
		}));
		setTimeout(() => {
			ta.setSelectionRange(s + pre.length, e + pre.length);
			ta.focus();
		}, 0);
	};
	const mutation = useMutation({
		mutationFn: async () => {
			const url = isEdit ? `/api/posts/${postId}` : "/api/posts";
			const res = await fetch(url, {
				method: isEdit ? "PUT" : "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					title: form.title,
					slug: form.slug,
					excerpt: form.excerpt,
					content: form.content,
					coverImage: form.coverImage || null,
					category: form.category,
					author: form.author,
					status: form.status,
					tags: form.tags,
					seoTitle: form.seoTitle || null,
					seoDescription: form.seoDescription || null,
					publishedAt: form.publishedAt || null
				})
			});
			if (!res.ok) {
				const d = await res.json();
				throw new Error(d.error || "Failed to save");
			}
			return res.json();
		},
		onSuccess: (data) => {
			queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
			queryClient.invalidateQueries({ queryKey: ["blog-posts"] });
			setLastSaved(/* @__PURE__ */ new Date());
			setSaved(true);
			setTimeout(() => setSaved(false), 2e3);
			if (!isEdit) setLocation(`/blog/edit?id=${data.id}`);
		},
		onError: (e) => setError(e.message)
	});
	const handleSubmit = (e) => {
		e?.preventDefault();
		setError(null);
		if (!form.title || !form.slug) {
			setError("Title and slug are required.");
			return;
		}
		mutation.mutate();
	};
	const addTag = () => {
		const t = form.tagInput.trim();
		if (t && !form.tags.includes(t)) setForm((f) => ({
			...f,
			tags: [...f.tags, t],
			tagInput: ""
		}));
	};
	const stCfg = STATUS_CFG[form.status] ?? STATUS_CFG.DRAFT;
	const seoTitle = form.seoTitle || form.title || "Editorial Post";
	const seoSlug = form.slug || slugify(form.title || "post");
	const blogOrigin = typeof window !== "undefined" ? window.location.origin : "https://prigidcommerce.com";
	const seoDesc = form.seoDescription || form.excerpt.slice(0, 120);
	const wordCount = form.content.trim() ? form.content.trim().split(/\s+/).length : 0;
	const readTime = Math.max(1, Math.ceil(wordCount / 200));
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
								href: "/blog",
								className: "text-[#7c839b] hover:text-black transition-colors text-sm font-[Manrope] flex items-center gap-1 no-underline shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-sm",
									children: "arrow_back"
								}), " Back to Journal"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[#c6c6cd]",
								children: "·"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `text-[11px] font-[Manrope] font-bold tracking-widest uppercase px-2 py-0.5 rounded shrink-0 ${stCfg.cls}`,
								children: stCfg.label
							}),
							lastSaved && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[11px] font-[Manrope] text-[#7c839b] shrink-0",
								children: ["Last saved ", fmtSaved(lastSaved)]
							}),
							wordCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[11px] font-[Manrope] text-[#7c839b] shrink-0",
								children: [
									"· ",
									wordCount,
									" words · ",
									readTime,
									" min read"
								]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-3xl sm:text-[48px] font-serif font-bold leading-tight text-black",
						children: form.title || (isEdit ? "Edit Post" : "New Post")
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 w-full sm:w-auto",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								href: "/blog",
								className: "flex-1 sm:flex-none",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "w-full px-6 py-2 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#eff4ff] transition-all",
									children: "Discard"
								})
							}),
							form.status === "DRAFT" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setForm((f) => ({
										...f,
										status: "PUBLISHED"
									}));
									setTimeout(() => mutation.mutate(), 0);
								},
								className: "flex-1 sm:flex-none px-6 py-2 border border-[#006c49] text-[#006c49] font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] hover:text-white transition-all",
								children: "Publish Now"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => handleSubmit(),
								disabled: mutation.isPending,
								className: "flex-1 sm:flex-none px-8 py-2.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-all shadow-md disabled:opacity-60 flex items-center justify-center gap-2",
								children: [mutation.isPending && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-sm animate-spin",
									children: "autorenew"
								}), mutation.isPending ? "Saving…" : saved ? "Saved!" : isEdit ? "Save Changes" : "Create Post"]
							})
						]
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
										children: "Post Details"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-6",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
												children: ["Title ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[#ba1a1a]",
													children: "*"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg focus:border-black px-4 py-3 font-[Manrope] text-lg outline-none transition-colors",
												type: "text",
												value: form.title,
												onChange: (e) => setForm((f) => ({
													...f,
													title: e.target.value
												})),
												placeholder: "Your editorial headline…"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
												children: ["URL Slug ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[#ba1a1a]",
													children: "*"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-sm font-[Manrope] text-[#7c839b] shrink-0",
														children: "/blog/"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														className: "flex-1 bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg focus:border-black px-4 py-2 font-[Manrope] text-sm outline-none transition-colors",
														value: form.slug,
														onChange: (e) => {
															setSlugLocked(true);
															setForm((f) => ({
																...f,
																slug: slugify(e.target.value)
															}));
														},
														placeholder: "url-friendly-slug"
													}),
													slugLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setSlugLocked(false),
														className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] hover:text-black transition-colors shrink-0 flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-sm",
															children: "autorenew"
														}), " Auto"]
													})
												]
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
												children: ["Excerpt ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[10px] font-normal normal-case tracking-normal text-[#7c839b]",
													children: "(shown on blog listing)"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "border border-[#c6c6cd] rounded-lg overflow-hidden focus-within:border-black transition-colors",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "bg-[#eff4ff] px-4 py-2 border-b border-[#c6c6cd] flex items-center gap-4",
													children: [[{
														icon: "format_bold",
														action: () => insertFormat("**", "**", excerptRef, "excerpt")
													}, {
														icon: "format_italic",
														action: () => insertFormat("_", "_", excerptRef, "excerpt")
													}].map(({ icon, action }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: action,
														className: "text-[#45464d] hover:text-black transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-lg",
															children: icon
														})
													}, icon)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "ml-auto text-[10px] font-[Manrope] text-[#7c839b]",
														children: [form.excerpt.length, "/200"]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
													ref: excerptRef,
													className: "w-full bg-[#f8f9ff] border-none focus:ring-0 px-4 py-3 font-[Manrope] text-[#0b1c30] outline-none resize-none",
													rows: 3,
													value: form.excerpt,
													onChange: (e) => setForm((f) => ({
														...f,
														excerpt: e.target.value
													})),
													placeholder: "A compelling teaser that draws the reader in…"
												})]
											})] })
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "bg-white p-6 rounded-lg shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-[24px] font-serif font-semibold text-black mb-6",
											children: "Cover Image"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex gap-3 mb-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: "flex-1 bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-2 text-sm font-[Manrope] outline-none focus:border-black transition-colors",
												placeholder: "Paste cover image URL…",
												value: form.coverImage,
												onChange: (e) => setForm((f) => ({
													...f,
													coverImage: e.target.value
												}))
											}), form.coverImage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setForm((f) => ({
													...f,
													coverImage: ""
												})),
												className: "px-4 py-2 border border-[#ffdad6] text-[#ba1a1a] text-[10px] font-bold uppercase tracking-widest hover:bg-[#ffdad6] transition-colors rounded-lg",
												children: "Remove"
											})]
										}),
										form.coverImage ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative group overflow-hidden rounded-lg aspect-[16/7]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: form.coverImage,
													alt: "Cover preview",
													className: "w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "absolute bottom-4 left-4 pointer-events-none",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-white/70 bg-black/40 px-2 py-1 rounded",
														children: "Cover Image"
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setForm((f) => ({
														...f,
														coverImage: ""
													})),
													title: "Remove cover image",
													className: "absolute top-3 right-3 w-7 h-7 bg-white/90 hover:bg-[#ffdad6] rounded-full flex items-center justify-center shadow opacity-0 group-hover:opacity-100 transition-opacity z-10",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-[#ba1a1a] text-base leading-none",
														children: "close"
													})
												})
											]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "border-2 border-dashed border-[#c6c6cd] rounded-lg flex flex-col items-center justify-center gap-3 py-16 text-[#7c839b] hover:bg-[#eff4ff] transition-colors",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-4xl text-[#c6c6cd]",
													children: "image"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-[Manrope] font-bold",
													children: "No cover image"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope]",
													children: "Paste an image URL above"
												})
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "bg-white p-6 rounded-lg shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between items-center mb-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-[24px] font-serif font-semibold text-black",
												children: "Content"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-[11px] font-[Manrope] text-[#7c839b]",
												children: [
													wordCount,
													" words · ~",
													readTime,
													" min read"
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "border border-[#c6c6cd] rounded-lg overflow-hidden focus-within:border-black transition-colors",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "bg-[#eff4ff] px-4 py-2 border-b border-[#c6c6cd] flex items-center gap-4 flex-wrap",
												children: [
													{
														icon: "format_h1",
														label: "H1",
														action: () => insertFormat("# ", "", contentRef, "content")
													},
													{
														icon: "format_h2",
														label: "H2",
														action: () => insertFormat("## ", "", contentRef, "content")
													},
													{
														icon: "format_bold",
														label: "B",
														action: () => insertFormat("**", "**", contentRef, "content")
													},
													{
														icon: "format_italic",
														label: "I",
														action: () => insertFormat("_", "_", contentRef, "content")
													},
													{
														icon: "format_quote",
														label: "\"",
														action: () => insertFormat("\n> ", "", contentRef, "content")
													},
													{
														icon: "list",
														label: "UL",
														action: () => insertFormat("\n- ", "", contentRef, "content")
													},
													{
														icon: "format_list_numbered",
														label: "OL",
														action: () => insertFormat("\n1. ", "", contentRef, "content")
													},
													{
														icon: "link",
														label: "Link",
														action: () => insertFormat("[", "](url)", contentRef, "content")
													},
													{
														icon: "code",
														label: "Code",
														action: () => insertFormat("`", "`", contentRef, "content")
													},
													{
														icon: "horizontal_rule",
														label: "HR",
														action: () => insertFormat("\n---\n", "", contentRef, "content")
													}
												].map(({ icon, action }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: action,
													title: icon,
													className: "text-[#45464d] hover:text-black transition-colors",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-lg",
														children: icon
													})
												}, icon))
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
												ref: contentRef,
												className: "w-full bg-[#f8f9ff] border-none focus:ring-0 px-4 py-4 font-[Manrope] text-[#0b1c30] outline-none resize-none leading-relaxed",
												rows: 20,
												value: form.content,
												onChange: (e) => setForm((f) => ({
													...f,
													content: e.target.value
												})),
												placeholder: "Start writing your editorial...\n\nUse the toolbar above for formatting:\n# Heading 1\n## Heading 2\n**bold** and _italic_ text\n> blockquotes\n- bullet lists"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 text-[10px] font-[Manrope] text-[#7c839b]",
											children: "Supports markdown formatting"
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
										children: "Publication"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
												children: "Status"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg focus:border-black px-4 py-2 font-[Manrope] outline-none",
												value: form.status,
												onChange: (e) => setForm((f) => ({
													...f,
													status: e.target.value
												})),
												children: STATUS_OPTS.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: s,
													children: STATUS_CFG[s]?.label ?? s
												}, s))
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
												children: "Category"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg focus:border-black px-4 py-2 font-[Manrope] outline-none",
												value: form.category,
												onChange: (e) => setForm((f) => ({
													...f,
													category: e.target.value
												})),
												children: CATEGORIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: c,
													children: c
												}, c))
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
												children: "Author"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg focus:border-black px-4 py-2 font-[Manrope] text-sm outline-none",
												value: form.author,
												onChange: (e) => setForm((f) => ({
													...f,
													author: e.target.value
												})),
												placeholder: "Author name"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] block mb-2",
													children: "Publish Date"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "datetime-local",
													className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg focus:border-black px-4 py-2 font-[Manrope] text-sm outline-none",
													value: form.publishedAt,
													onChange: (e) => setForm((f) => ({
														...f,
														publishedAt: e.target.value
													}))
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[10px] font-[Manrope] text-[#7c839b] mt-1",
													children: "Leave blank to use save time"
												})
											] }),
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
														placeholder: "Add tag…",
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
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] mb-6",
											children: "Search Engine Preview"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-4 bg-white border border-[#c6c6cd] rounded-lg",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[#1a0dab] text-base hover:underline cursor-pointer font-medium truncate",
													children: seoTitle
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[#006621] text-xs mb-1",
													children: [
														blogOrigin,
														"/blog/",
														seoSlug
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[#45464d] text-xs line-clamp-2",
													children: seoDesc || "No description yet…"
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setShowSeo((v) => !v),
											className: "mt-4 text-[11px] font-[Manrope] font-bold uppercase tracking-widest text-black border-b border-black pb-0.5 hover:text-[#006c49] hover:border-[#006c49] transition-colors",
											children: showSeo ? "Hide SEO Fields" : "Edit SEO Meta"
										}),
										showSeo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-4 space-y-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-1",
												children: "SEO Title"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-3 py-2 text-sm font-[Manrope] outline-none focus:border-black",
												placeholder: form.title || "Post SEO Title",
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
													placeholder: "Brief description for search engines…",
													value: form.seoDescription,
													onChange: (e) => setForm((f) => ({
														...f,
														seoDescription: e.target.value
													}))
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[10px] font-[Manrope] text-[#7c839b] mt-1",
													children: [form.seoDescription.length, "/160"]
												})
											] })]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "bg-white p-6 rounded-lg shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#45464d] mb-4",
										children: "Writing Stats"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-2 gap-3",
										children: [
											{
												label: "Words",
												value: wordCount.toLocaleString()
											},
											{
												label: "Read time",
												value: `~${readTime} min`
											},
											{
												label: "Excerpt",
												value: `${form.excerpt.length}/200`
											},
											{
												label: "Tags",
												value: String(form.tags.length)
											}
										].map(({ label, value }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-[#f8f9ff] rounded-lg p-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
												children: label
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-lg font-serif font-semibold text-[#0b1c30] mt-0.5",
												children: value
											})]
										}, label))
									})]
								})
							]
						})]
					})
				})
			]
		})
	});
}
export { AdminBlogEditorPage as default };

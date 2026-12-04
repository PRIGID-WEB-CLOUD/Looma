import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Ir as require_react, g as MdAdd, jt as MdImage } from "./vendor-icons-Ysi-2o-0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminCatalogPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminCatalogPage() {
	const queryClient = useQueryClient();
	const [deleteConfirm, setDeleteConfirm] = (0, import_react.useState)(null);
	const { data: products = [], isLoading } = useQuery({
		queryKey: ["admin-products"],
		queryFn: async () => {
			const res = await fetch("/api/products");
			if (!res.ok) throw new Error("Failed to fetch products");
			return res.json();
		}
	});
	const deleteMutation = useMutation({
		mutationFn: async (id) => {
			if (!(await fetch(`/api/products/${id}`, { method: "DELETE" })).ok) throw new Error("Failed to delete product");
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["admin-products"] });
			setDeleteConfirm(null);
		}
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "main",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-8 2xl:p-12 mx-auto",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-2xl sm:text-[36px] font-serif font-bold leading-tight",
						children: "Product Catalog"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[#7c839b] text-sm sm:text-[16px] mt-1",
						children: "Manage your boutique inventory and collections."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						href: "/products/new",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "bg-black text-white px-6 py-3 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors flex items-center justify-center gap-2 w-full sm:w-auto",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-xl" }), " Add New Product"]
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8 sm:mb-12",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white p-4 sm:p-6 shadow-[0px_4px_20px_rgba(15,23,42,0.05)] border-l-4 border-black",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold tracking-widest uppercase text-[#7c839b]",
								children: "Total Products"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-[20px] sm:text-[24px] font-serif font-semibold mt-2",
								children: products.length
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white p-4 sm:p-6 shadow-[0px_4px_20px_rgba(15,23,42,0.05)] border-l-4 border-[#006c49]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold tracking-widest uppercase text-[#7c839b]",
								children: "Categories"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-[20px] sm:text-[24px] font-serif font-semibold mt-2",
								children: new Set(products.map((p) => p.categoryId)).size
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white p-4 sm:p-6 shadow-[0px_4px_20px_rgba(15,23,42,0.05)] border-l-4 border-slate-300",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold tracking-widest uppercase text-[#7c839b]",
								children: "Avg. Price"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-[20px] sm:text-[24px] font-serif font-semibold mt-2",
								children: products.length > 0 ? `$${(products.reduce((s, p) => s + p.price, 0) / products.length).toFixed(2)}` : "—"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white p-4 sm:p-6 shadow-[0px_4px_20px_rgba(15,23,42,0.05)] border-l-4 border-amber-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold tracking-widest uppercase text-[#7c839b]",
								children: "Low / Out of Stock"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-[20px] sm:text-[24px] font-serif font-semibold mt-2 text-amber-600",
								children: products.filter((p) => (p.stock ?? 0) <= 5).length
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-x-auto",
					children: [isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-16 text-center text-[#7c839b] font-[Manrope]",
						children: "Loading products..."
					}) : products.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-16 text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[#7c839b] font-[Manrope] mb-4",
							children: "No products yet."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							href: "/products/new",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "bg-black text-white px-6 py-2 font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors",
								children: "Add First Product"
							})
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left border-collapse min-w-[700px]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
							className: "bg-[#eff4ff] border-b border-slate-100",
							children: [
								"Product",
								"Category",
								"Price",
								"Stock",
								"Actions"
							].map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 sm:px-6 py-4 sm:py-6 font-[Manrope] font-bold text-[11px] text-[#7c839b] tracking-widest uppercase",
								children: h
							}, h))
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-100",
							children: products.map((p) => {
								const stock = p.stock ?? 0;
								const stockLabel = stock === 0 ? "Out of Stock" : stock <= 5 ? `Low (${stock})` : String(stock);
								const stockCls = stock === 0 ? "text-[#ba1a1a] bg-[#ffdad6]" : stock <= 5 ? "text-amber-700 bg-amber-50" : "text-[#006c49] bg-[#e6f7f1]";
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50 transition-colors",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-4 sm:px-6 py-4 sm:py-6",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												href: `/products/edit?id=${p.id}`,
												className: "flex items-center gap-4 group cursor-pointer no-underline",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "h-10 w-10 sm:h-12 sm:w-12 bg-slate-100 overflow-hidden flex-shrink-0 rounded-sm",
													children: p.imageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
														className: "h-full w-full object-cover group-hover:scale-105 transition-transform",
														src: p.imageUrl,
														alt: p.name
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "h-full w-full flex items-center justify-center text-slate-300",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdImage, { className: "text-2xl" })
													})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-[Manrope] font-semibold text-[#0b1c30] group-hover:text-[#006c49] transition-colors truncate",
														children: p.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[10px] text-[#7c839b] font-[Manrope] line-clamp-1 max-w-xs",
														children: p.description
													})]
												})]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-4 sm:px-6 py-4 sm:py-6 text-sm text-[#0b1c30]",
											children: p.category?.name ?? "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-4 sm:px-6 py-4 sm:py-6 font-semibold text-[#0b1c30]",
											children: ["$", p.price.toFixed(2)]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-4 sm:px-6 py-4 sm:py-6",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `inline-block px-2.5 py-1 rounded text-[10px] font-[Manrope] font-bold tracking-widest uppercase ${stockCls}`,
												children: stockLabel
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-4 sm:px-6 py-4 sm:py-6",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													href: `/products/edit?id=${p.id}`,
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														className: "text-[#006c49] hover:underline font-[Manrope] font-bold text-xs tracking-widest uppercase",
														children: "Edit"
													})
												}), deleteConfirm === p.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => deleteMutation.mutate(p.id),
														disabled: deleteMutation.isPending,
														className: "text-[#ba1a1a] hover:underline font-[Manrope] font-bold text-xs tracking-widest uppercase",
														children: deleteMutation.isPending ? "Deleting..." : "Confirm"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => setDeleteConfirm(null),
														className: "text-slate-400 hover:text-slate-700 font-[Manrope] font-bold text-xs tracking-widest uppercase",
														children: "Cancel"
													})]
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => setDeleteConfirm(p.id),
													className: "text-slate-400 hover:text-[#ba1a1a] font-[Manrope] font-bold text-xs tracking-widest uppercase transition-colors",
													children: "Delete"
												})]
											})
										})
									]
								}, p.id);
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-6 bg-white border-t border-slate-100 flex items-center justify-between",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-[#7c839b] font-[Manrope]",
							children: [
								"Showing ",
								products.length,
								" product",
								products.length !== 1 ? "s" : ""
							]
						})
					})]
				})
			]
		})
	});
}
export { AdminCatalogPage as default };

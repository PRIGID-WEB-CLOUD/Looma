import { b as require_jsx_runtime, n as useQuery } from "./vendor-query-BE3HGkK0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { Lt as MdInventory2, Qn as MdShoppingBag, Rn as MdRefresh, jt as MdImage, k as MdBarChart } from "./vendor-icons-Ysi-2o-0.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminAnalyticsPage.tsx
var import_jsx_runtime = require_jsx_runtime();
function fmt(n) {
	if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
	if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
	return `$${n.toFixed(2)}`;
}
function AdminAnalyticsPage() {
	const { data: orders = [], isLoading: ordersLoading } = useQuery({
		queryKey: ["admin-orders"],
		queryFn: async () => {
			const res = await fetch("/api/orders");
			if (!res.ok) throw new Error("Failed");
			return res.json();
		}
	});
	const { data: products = [], isLoading: productsLoading } = useQuery({
		queryKey: ["admin-products"],
		queryFn: async () => {
			const res = await fetch("/api/products");
			if (!res.ok) throw new Error("Failed");
			return res.json();
		}
	});
	const isLoading = ordersLoading || productsLoading;
	const activeOrdersCount = orders.filter((o) => [
		"PENDING",
		"PROCESSING",
		"SHIPPED"
	].includes(o.status)).length;
	const terminalOrdersCount = orders.filter((o) => [
		"DELIVERED",
		"REFUNDED",
		"CANCELLED"
	].includes(o.status)).length;
	const totalRevenue = orders.reduce((s, o) => s + o.total, 0);
	orders.filter((o) => o.status === "DELIVERED");
	const avgOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;
	const topProducts = products.slice(0, 3);
	const statusCounts = {};
	for (const o of orders) statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "main",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "flex-1 p-4 sm:p-6 lg:p-10 2xl:p-12 bg-[#f8f9ff]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-8 sm:mb-12 flex flex-col md:flex-row md:items-end justify-between gap-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-[28px] sm:text-5xl font-serif font-bold leading-tight text-[#0b1c30]",
					children: "Market Performance"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-[Manrope] text-sm sm:text-lg text-[#45464d] max-w-2xl",
					children: "A sophisticated overview of your boutique's financial health and lifecycle metrics."
				})] })
			}), isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-center py-32 text-[#7c839b] font-[Manrope]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "animate-spin text-3xl mr-3 text-[#006c49]" }), "Loading analytics…"]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8 sm:mb-12",
					children: [
						{
							label: "Total Revenue",
							value: orders.length > 0 ? fmt(totalRevenue) : "—",
							sub: `${orders.length} total orders`,
							border: "border-l-4 border-emerald-600"
						},
						{
							label: "Active Orders",
							value: String(activeOrdersCount),
							sub: "Pending, Processing, Shipped",
							border: "border-l-4 border-blue-600"
						},
						{
							label: "Terminal Orders",
							value: String(terminalOrdersCount),
							sub: "Delivered, Refunded, Canceled",
							border: "border-l-4 border-slate-600"
						},
						{
							label: "Avg. Order Value",
							value: orders.length > 0 ? `$${avgOrderValue.toFixed(2)}` : "—",
							sub: "per transaction",
							border: "border-l-4 border-black"
						}
					].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `bg-white p-5 sm:p-6 shadow-[0px_4px_20px_rgba(15,23,42,0.05)] rounded-r-xl ${m.border}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-between items-start mb-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-[Manrope] font-bold text-[10px] sm:text-xs tracking-widest uppercase text-[#45464d]",
									children: m.label
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[24px] sm:text-[28px] font-serif font-semibold text-[#0b1c30] mb-1",
								children: m.value
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] sm:text-[11px] text-[#7c839b] font-[Manrope]",
								children: m.sub
							})
						]
					}, m.label))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 sm:mb-12",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white p-5 sm:p-8 shadow-[0px_4px_20px_rgba(15,23,42,0.05)] rounded-xl",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-[20px] sm:text-[24px] font-serif font-semibold text-[#0b1c30]",
								children: "Order Lifecycle Breakdown"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "self-start text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 rounded",
								children: "Active vs Terminal"
							})]
						}), orders.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col items-center justify-center py-12 text-[#7c839b] font-[Manrope]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShoppingBag, { className: "text-4xl mb-3 text-slate-200" }), "No orders yet."]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-4",
							children: [
								"PENDING",
								"PROCESSING",
								"SHIPPED",
								"DELIVERED",
								"REFUNDED",
								"CANCELLED"
							].map((status) => {
								const count = statusCounts[status] ?? 0;
								const pct = orders.length > 0 ? Math.round(count / orders.length * 100) : 0;
								const isTerminal = [
									"DELIVERED",
									"REFUNDED",
									"CANCELLED"
								].includes(status);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "w-36 flex items-center gap-1.5 shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-[Manrope] text-xs text-[#45464d] uppercase font-bold",
												children: status
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-[8px] font-bold uppercase tracking-wider px-1 py-0.2 rounded ${isTerminal ? "bg-slate-100 text-slate-500" : "bg-blue-50 text-blue-600"}`,
												children: isTerminal ? "Terminal" : "Active"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex-1 h-2 bg-slate-100 rounded-full overflow-hidden",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: `h-full ${{
													PENDING: "bg-amber-400",
													PROCESSING: "bg-blue-400",
													SHIPPED: "bg-purple-400",
													DELIVERED: "bg-[#006c49]",
													REFUNDED: "bg-slate-500",
													CANCELLED: "bg-red-400"
												}[status]} rounded-full transition-all duration-700`,
												style: { width: `${pct}%` }
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-[Manrope] font-bold text-xs w-20 text-right",
											children: [
												count,
												" (",
												pct,
												"%)"
											]
										})
									]
								}, status);
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white p-8 shadow-[0px_4px_20px_rgba(15,23,42,0.05)]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between items-center mb-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-[24px] font-serif font-semibold text-[#0b1c30]",
								children: "Catalog Highlights"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								href: "/catalog",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-[Manrope] font-bold tracking-widest text-[#006c49] hover:underline cursor-pointer",
									children: "View All"
								})
							})]
						}), products.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col items-center justify-center py-12 text-[#7c839b] font-[Manrope]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInventory2, { className: "text-4xl mb-3 text-slate-200" }),
								"No products in catalog.",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									href: "/products/new",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										className: "mt-4 px-4 py-2 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors",
										children: "Add First Product"
									})
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-5",
							children: [topProducts.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-16 h-16 bg-slate-100 flex-shrink-0 rounded-sm overflow-hidden",
										children: p.imageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: p.imageUrl,
											alt: p.name,
											className: "w-full h-full object-cover"
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-full h-full flex items-center justify-center text-slate-300",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdImage, {})
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex-1 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-bold text-[#0b1c30] truncate",
											children: p.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] text-[#7c839b] font-[Manrope] mt-0.5",
											children: p.category?.name ?? "Uncategorised"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-right shrink-0",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm font-bold font-serif",
											children: ["$", p.price.toFixed(2)]
										})
									})
								]
							}, p.id)), products.length > 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-[#7c839b] font-[Manrope] text-center pt-2",
								children: [
									"+",
									products.length - 3,
									" more in catalog"
								]
							})]
						})]
					})]
				}),
				orders.length === 0 && products.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white p-12 shadow-[0px_4px_20px_rgba(15,23,42,0.05)] text-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdBarChart, { className: "text-5xl text-slate-200 mx-auto mb-4 block" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-serif text-[20px] font-semibold text-[#0b1c30] mb-2",
							children: "No data yet"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-[Manrope] text-[#7c839b] mb-6",
							children: "Add products and receive orders to see performance analytics here."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-center gap-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								href: "/products/new",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "px-6 py-2.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-colors",
									children: "Add Products"
								})
							})
						})
					]
				})
			] })]
		})
	});
}
export { AdminAnalyticsPage as default };

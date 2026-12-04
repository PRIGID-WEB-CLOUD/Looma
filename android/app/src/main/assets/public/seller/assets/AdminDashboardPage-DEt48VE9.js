import { t as Link } from "./vendor-react-B2HafUQq.js";
import { b as require_jsx_runtime, n as useQuery } from "./vendor-query-BE3HGkK0.js";
import { $n as MdShoppingCart, F as MdCategory, It as MdInventory, St as MdGroup, g as MdAdd, pr as MdTrendingUp, w as MdAttachMoney, wr as MdWarning, yn as MdPendingActions } from "./vendor-icons-Ysi-2o-0.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { n as useAuth, t as getAdminAuthHeaders } from "./index-ClQ3VOks.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminDashboardPage.tsx
var import_jsx_runtime = require_jsx_runtime();
var statusStyle = {
	PENDING: "bg-amber-50 text-amber-700 border-amber-200",
	PROCESSING: "bg-blue-50 text-blue-700 border-blue-200",
	SHIPPED: "bg-purple-50 text-purple-700 border-purple-200",
	DELIVERED: "bg-emerald-50 text-emerald-700 border-emerald-200",
	CANCELLED: "bg-red-50 text-red-700 border-red-200",
	REFUNDED: "bg-slate-100 text-slate-700 border-slate-200"
};
var TERMINAL_STATUSES = [
	"DELIVERED",
	"REFUNDED",
	"CANCELLED"
];
function fmt(n) {
	return `$${n.toLocaleString("en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	})}`;
}
function fmtDate(iso) {
	return new Date(iso).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit"
	});
}
function MetricCard({ label, value, accent = false, sub, icon }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `bg-white p-4 sm:p-6 shadow-[0px_4px_20px_rgba(15,23,42,0.05)] rounded-sm relative overflow-hidden ${accent ? "border-l-4 border-emerald-600" : ""}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative z-10",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[10px] sm:text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#7c839b] block mb-2 sm:mb-3",
					children: label
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-[20px] sm:text-[24px] font-serif font-semibold",
					children: value
				}),
				sub && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[10px] sm:text-[11px] text-[#7c839b] mt-1",
					children: sub
				})
			]
		}), icon && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "absolute right-[-10px] bottom-[-10px] opacity-[0.03] text-8xl pointer-events-none",
			children: icon
		})]
	});
}
function RecentOrdersTable({ orders }) {
	if (orders.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "p-16 text-center text-[#7c839b] font-[Manrope]",
		children: "No orders yet."
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
		className: "w-full text-left min-w-[600px]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
			className: "bg-slate-50/50",
			children: [
				"Order ID",
				"Status",
				"Items",
				"Total",
				"Date"
			].map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
				className: "px-4 sm:px-8 py-4 text-[10px] font-[Manrope] font-bold uppercase text-[#7c839b] tracking-widest",
				children: h
			}, h))
		}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
			className: "divide-y divide-slate-50",
			children: orders.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
				className: "hover:bg-slate-50/50 transition-colors",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
						className: "px-4 sm:px-8 py-5 text-xs font-bold",
						children: ["#", o.id.slice(0, 8).toUpperCase()]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "px-4 sm:px-8 py-5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full ${statusStyle[o.status] ?? "bg-slate-100 text-slate-600"}`,
							children: o.status
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
						className: "px-4 sm:px-8 py-5 text-xs text-[#7c839b]",
						children: [
							o.items.length,
							" item",
							o.items.length !== 1 ? "s" : "",
							o.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[10px] mt-0.5 line-clamp-1",
								children: o.items.slice(0, 2).map((i) => i.name).join(", ")
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "px-4 sm:px-8 py-5 text-xs font-bold",
						children: fmt(o.total)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "px-4 sm:px-8 py-5 text-xs text-[#7c839b]",
						children: fmtDate(o.createdAt)
					})
				]
			}, o.id))
		})]
	});
}
function RevenueChart({ data }) {
	const entries = Object.entries(data);
	const max = Math.max(...entries.map(([, v]) => v), 1);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-white shadow-[0px_4px_20px_rgba(15,23,42,0.05)] rounded-sm p-4 sm:p-8 overflow-hidden",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#7c839b] block mb-6",
			children: "Revenue — Last 6 Months"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex items-end gap-2 sm:gap-3 h-28 overflow-x-auto pb-2 scrollbar-hide",
			children: entries.map(([month, value]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 min-w-[40px] flex flex-col items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[9px] sm:text-[10px] text-emerald-700 font-bold",
						children: value > 0 ? `$${(value / 1e3).toFixed(1)}k` : ""
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-full bg-emerald-500 rounded-t-sm transition-all",
						style: { height: `${Math.max(value / max * 80, value > 0 ? 4 : 0)}px` }
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[8px] sm:text-[9px] font-[Manrope] text-[#7c839b] tracking-wider whitespace-nowrap",
						children: month
					})
				]
			}, month))
		})]
	});
}
function TopProductsPanel({ products }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-white shadow-[0px_4px_20px_rgba(15,23,42,0.05)] rounded-sm overflow-hidden",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "px-4 sm:px-8 py-6 border-b border-slate-100",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "text-[18px] sm:text-[20px] font-serif font-semibold",
				children: "Top Products by Revenue"
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "overflow-x-auto",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "w-full text-left min-w-[400px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
					className: "bg-slate-50/50",
					children: [
						"Product",
						"Units Sold",
						"Revenue"
					].map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "px-4 sm:px-8 py-3 text-[10px] font-[Manrope] font-bold uppercase text-[#7c839b] tracking-widest",
						children: h
					}, h))
				}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
					className: "divide-y divide-slate-50",
					children: products.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						colSpan: 3,
						className: "px-4 sm:px-8 py-8 text-center text-[#7c839b] text-sm",
						children: "No sales data yet."
					}) }) : products.map((p, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "hover:bg-slate-50/30 transition-colors",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-4 sm:px-8 py-4 text-xs font-semibold",
								children: p.name
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-4 sm:px-8 py-4 text-xs text-[#7c839b]",
								children: p.units
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-4 sm:px-8 py-4 text-xs font-bold text-emerald-700",
								children: fmt(p.revenue)
							})
						]
					}, i))
				})]
			})
		})]
	});
}
function SuperAdminPanel({ stats, isPlatformAdmin }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6 sm:y-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
						label: "Total Revenue",
						value: fmt(stats.totalRevenue),
						accent: true,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAttachMoney, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
						label: "Total Orders",
						value: stats.totalOrders.toString(),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShoppingCart, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
						label: "Avg. Order Value",
						value: fmt(stats.avgOrderValue),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTrendingUp, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
						label: "Products Listed",
						value: stats.productCount.toString(),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInventory, {})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
						label: "Registered Customers",
						value: (stats.totalUsers ?? 0).toString(),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdGroup, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
						label: "Business Team",
						value: (stats.adminCount ?? 0).toString(),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdGroup, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
						label: "Categories",
						value: (stats.categoryCount ?? 0).toString(),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCategory, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
						label: "Low-Stock Items",
						value: stats.lowStockProducts.length.toString(),
						sub: stats.lowStockProducts.length > 0 ? stats.lowStockProducts.slice(0, 2).map((p) => p.name).join(", ") : void 0,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWarning, {})
					})
				]
			}),
			stats.revenueByMonth && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RevenueChart, { data: stats.revenueByMonth }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6",
				children: [stats.topProducts && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopProductsPanel, { products: stats.topProducts }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white shadow-[0px_4px_20px_rgba(15,23,42,0.05)] rounded-sm overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "px-4 sm:px-8 py-6 border-b border-slate-100 flex justify-between items-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-[18px] sm:text-[20px] font-serif font-semibold",
							children: "Order Status Breakdown"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-4 sm:p-8 space-y-3",
						children: Object.entries(stats.statusBreakdown).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-[#7c839b]",
							children: "No orders yet."
						}) : Object.entries(stats.statusBreakdown).map(([status, count]) => {
							const isTerminal = TERMINAL_STATUSES.includes(status);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full border ${statusStyle[status] ?? "bg-slate-100 text-slate-600 border-slate-200"}`,
										children: status
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${isTerminal ? "bg-slate-100 text-slate-500 border-slate-200" : "bg-blue-50 text-blue-600 border-blue-100"}`,
										children: isTerminal ? "Terminal" : "Active"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sm font-bold",
									children: count
								})]
							}, status);
						})
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white shadow-[0px_4px_20px_rgba(15,23,42,0.05)] rounded-sm overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-4 sm:px-8 py-6 border-b border-slate-100 flex justify-between items-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-[18px] sm:text-[20px] font-serif font-semibold",
						children: "Recent Transactions"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						href: "/orders",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "text-xs font-[Manrope] font-bold tracking-widest uppercase text-emerald-600 hover:underline",
							children: "View All"
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RecentOrdersTable, { orders: stats.recentOrders })
				})]
			}),
			isPlatformAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SaaSStoreManager, {})
		]
	});
}
function SaaSStoreManager() {
	const { data: stores, refetch: refetchStores } = useQuery({
		queryKey: ["admin-stores"],
		queryFn: async () => {
			const res = await fetch("/api/admin/stores", {
				credentials: "include",
				headers: getAdminAuthHeaders()
			});
			if (!res.ok) throw new Error("Failed to load stores");
			return res.json();
		}
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-white shadow-[0px_4px_20px_rgba(15,23,42,0.05)] rounded-sm overflow-hidden mt-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "px-4 sm:px-8 py-6 border-b border-slate-100 flex justify-between items-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "text-[18px] sm:text-[20px] font-serif font-semibold text-slate-900",
				children: "SaaS Platform Store Manager"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-xs font-[Manrope] font-bold tracking-widest uppercase text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100",
				children: [stores?.length ?? 0, " Store(s) Registered"]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "overflow-x-auto",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "w-full text-left border-collapse",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
					className: "border-b border-slate-100 bg-slate-50/50",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-4 sm:px-8 py-4 text-xs font-bold uppercase tracking-wider text-slate-400 font-[Manrope]",
							children: "Boutique / Store Name"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-4 sm:px-8 py-4 text-xs font-bold uppercase tracking-wider text-slate-400 font-[Manrope]",
							children: "Subdomain (Slug)"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-4 sm:px-8 py-4 text-xs font-bold uppercase tracking-wider text-slate-400 font-[Manrope]",
							children: "Custom Domain"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-4 sm:px-8 py-4 text-xs font-bold uppercase tracking-wider text-slate-400 font-[Manrope]",
							children: "Status"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-4 sm:px-8 py-4 text-xs font-bold uppercase tracking-wider text-slate-400 font-[Manrope]",
							children: "Publication"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-4 sm:px-8 py-4 text-xs font-bold uppercase tracking-wider text-slate-400 font-[Manrope] text-right",
							children: "Actions"
						})
					]
				}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
					className: "divide-y divide-slate-100",
					children: !stores || stores.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						colSpan: 6,
						className: "px-4 sm:px-8 py-8 text-center text-sm text-slate-400 font-[Manrope]",
						children: "No stores registered on the platform."
					}) }) : stores.map((store) => {
						const isSuspended = store.status === "suspended" || store.publishStatus === "SUSPENDED";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "hover:bg-slate-50/50 transition-colors",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 sm:px-8 py-4 font-serif text-sm font-semibold text-slate-900",
									children: store.name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 sm:px-8 py-4 text-xs font-semibold text-slate-500 font-[Manrope]",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
										className: "bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200",
										children: store.slug || "-"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 sm:px-8 py-4 text-xs text-slate-600 font-[Manrope]",
									children: store.customDomain || "None"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 sm:px-8 py-4",
									children: isSuspended ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold font-[Manrope] bg-red-50 text-red-700 border border-red-200",
										children: "Suspended"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold font-[Manrope] bg-green-50 text-green-700 border border-green-200",
										children: "Active"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 sm:px-8 py-4",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold font-[Manrope] border ${store.publishStatus === "PUBLISHED" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : store.publishStatus === "SUSPENDED" ? "bg-red-50 text-red-700 border-red-200" : "bg-amber-50 text-amber-700 border-amber-200"}`,
										children: store.publishStatus || (store.isPublished ? "PUBLISHED" : "DRAFT")
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 sm:px-8 py-4 text-right",
									children: isSuspended ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: async () => {
											if (confirm(`Are you sure you want to unsuspend "${store.name}"?`)) {
												if ((await fetch(`/api/admin/stores/${store.id}/unsuspend`, {
													method: "POST",
													credentials: "include",
													headers: getAdminAuthHeaders()
												})).ok) refetchStores();
											}
										},
										className: "px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold font-[Manrope] transition-colors shadow-sm",
										children: "Unsuspend"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: async () => {
											if (confirm(`Are you sure you want to suspend "${store.name}" and block all public access immediately?`)) {
												if ((await fetch(`/api/admin/stores/${store.id}/suspend`, {
													method: "POST",
													credentials: "include",
													headers: getAdminAuthHeaders()
												})).ok) refetchStores();
											}
										},
										className: "px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-bold font-[Manrope] transition-colors shadow-sm",
										children: "Suspend"
									})
								})
							]
						}, store.id);
					})
				})]
			})
		})]
	});
}
function AdminPanel({ stats }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6 sm:space-y-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
						label: "Total Orders",
						value: stats.totalOrders.toString(),
						accent: true,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShoppingCart, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
						label: "Pending",
						value: stats.pendingOrders.toString(),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPendingActions, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
						label: "Products Listed",
						value: stats.productCount.toString(),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInventory, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricCard, {
						label: "Low-Stock Items",
						value: stats.lowStockProducts.length.toString(),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWarning, {})
					})
				]
			}),
			stats.pendingOrders > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-amber-50 border border-amber-200 rounded-sm px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0 shadow-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPendingActions, { className: "text-amber-600 text-xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-[Manrope] font-bold text-sm text-amber-800",
						children: [
							stats.pendingOrders,
							" order",
							stats.pendingOrders !== 1 ? "s" : "",
							" awaiting action"
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					href: "/orders",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: "text-xs font-[Manrope] font-bold tracking-widest uppercase text-amber-700 hover:underline",
						children: "Review →"
					})
				})]
			}),
			stats.lowStockProducts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-red-50 border border-red-200 rounded-sm px-4 sm:px-6 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-[Manrope] font-bold text-sm text-red-800 block mb-2",
					children: "Low-stock alert"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-2",
					children: stats.lowStockProducts.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs bg-red-100 text-red-700 px-3 py-1 rounded-full font-semibold",
						children: [
							p.name,
							" (",
							p.stock,
							" left)"
						]
					}, p.id))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white shadow-[0px_4px_20px_rgba(15,23,42,0.05)] rounded-sm overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "px-4 sm:px-8 py-6 border-b border-slate-100 flex justify-between items-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-[18px] sm:text-[20px] font-serif font-semibold",
							children: "Order Status"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-4 sm:p-8 space-y-3",
						children: Object.entries(stats.statusBreakdown).map(([status, count]) => {
							const isTerminal = TERMINAL_STATUSES.includes(status);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full border ${statusStyle[status] ?? "bg-slate-100 text-slate-600 border-slate-200"}`,
										children: status
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${isTerminal ? "bg-slate-100 text-slate-500 border-slate-200" : "bg-blue-50 text-blue-600 border-blue-100"}`,
										children: isTerminal ? "Terminal" : "Active"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sm font-bold",
									children: count
								})]
							}, status);
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white shadow-[0px_4px_20px_rgba(15,23,42,0.05)] rounded-sm p-4 sm:p-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-[Manrope] font-bold tracking-widest uppercase text-[#7c839b] block mb-6",
						children: "Quick Actions"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								href: "/products/new",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "w-full px-4 py-3 bg-black text-white text-xs font-[Manrope] font-bold tracking-widest uppercase hover:bg-emerald-800 transition-colors text-left",
									children: "+ Add Product"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								href: "/orders",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "w-full px-4 py-3 border border-slate-200 text-xs font-[Manrope] font-bold tracking-widest uppercase hover:bg-slate-50 transition-colors text-left",
									children: "View Orders Queue"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								href: "/catalog",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "w-full px-4 py-3 border border-slate-200 text-xs font-[Manrope] font-bold tracking-widest uppercase hover:bg-slate-50 transition-colors text-left",
									children: "Manage Catalog"
								})
							})
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white shadow-[0px_4px_20px_rgba(15,23,42,0.05)] rounded-sm overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-4 sm:px-8 py-6 border-b border-slate-100 flex justify-between items-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-[18px] sm:text-[20px] font-serif font-semibold",
						children: "Recent Orders"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						href: "/orders",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "text-xs font-[Manrope] font-bold tracking-widest uppercase text-emerald-600 hover:underline",
							children: "View All"
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RecentOrdersTable, { orders: stats.recentOrders })
				})]
			})
		]
	});
}
function AdminDashboardPage() {
	const { user } = useAuth();
	const { data: stats, isLoading, isFetching, error, refetch } = useQuery({
		queryKey: [
			"admin-stats",
			user?.id ?? null,
			user?.storeId ?? null
		],
		enabled: Boolean(user),
		retry: 1,
		queryFn: async () => {
			const res = await fetch("/api/admin/stats", {
				credentials: "include",
				headers: getAdminAuthHeaders()
			});
			if (!res.ok) {
				const body = await res.json().catch(() => ({}));
				throw new Error(body.error || `Failed to load stats (HTTP ${res.status})`);
			}
			return res.json();
		},
		staleTime: 3e4
	});
	const isPlatformAdmin = user?.role === "PLATFORM_ADMIN";
	const isSuperAdmin = user?.role === "BUSINESS_OWNER" || isPlatformAdmin;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		sidebar: "main",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-10 2xl:p-16 bg-slate-50/30 min-h-screen",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 mb-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[12px] font-[Manrope] font-bold tracking-widest uppercase text-[#7c839b]",
						children: "Daily Summary"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `px-2 py-0.5 text-[10px] font-[Manrope] font-bold uppercase tracking-wider rounded-full ${isPlatformAdmin ? "bg-purple-100 text-purple-800" : isSuperAdmin ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"}`,
						children: isPlatformAdmin ? "Platform Admin" : isSuperAdmin ? "Business Owner" : "Business"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-2xl sm:text-[36px] font-serif font-bold leading-tight",
					children: isPlatformAdmin ? "Platform Command Center" : isSuperAdmin ? "Executive Overview" : "Operations Dashboard"
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					href: "/products/new",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: "px-6 py-2.5 bg-black text-white text-xs font-[Manrope] font-bold tracking-widest uppercase hover:bg-[#006c49] transition-colors w-full sm:w-auto",
						children: "Add Inventory"
					})
				})]
			}), isLoading || !user ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex items-center justify-center h-64",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-[#7c839b] font-[Manrope] text-sm",
					children: "Loading dashboard…"
				})
			}) : !stats ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col items-center justify-center gap-3 h-64 text-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-red-500 font-[Manrope] text-sm",
					children: error instanceof Error ? error.message : "Failed to load stats. Please refresh."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => void refetch(),
					disabled: isFetching,
					className: "px-4 py-2 bg-black text-white text-xs font-[Manrope] font-bold tracking-widest uppercase hover:bg-[#006c49] transition-colors disabled:opacity-50",
					children: isFetching ? "Refreshing…" : "Refresh"
				})]
			}) : isSuperAdmin ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SuperAdminPanel, {
				stats,
				isPlatformAdmin
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminPanel, { stats })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
			href: "/products/new",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "fixed bottom-10 right-10 w-14 h-14 bg-black text-white rounded-full shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all z-50 hover:bg-[#006c49]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-2xl" })
			})
		})]
	});
}
export { AdminDashboardPage as default };

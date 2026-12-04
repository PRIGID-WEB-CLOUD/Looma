import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { D as MdAutorenew, Gn as MdSearch, Ir as require_react, Jn as MdSend, Jt as MdLocalShipping, Ln as MdReceiptLong, Mt as MdInbox, Pt as MdInfo, Q as MdDelete, R as MdCheck, U as MdClose, Un as MdSave, V as MdCheckCircle, Zt as MdLogin, br as MdVisibility, ct as MdError, en as MdMarkEmailRead, h as MdAccountCircle, jt as MdImage, kt as MdHourglassTop, ln as MdOpenInNew, nr as MdStart, pt as MdExpandMore, sr as MdSync, ur as MdTaskAlt } from "./vendor-icons-Ysi-2o-0.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { c as googleSignIn, l as initAuth, m as sendGmailMessage } from "./googleWorkspace-B-OpKsag.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminOrdersPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var ACTIVE_STATUSES = [
	"PENDING",
	"PROCESSING",
	"SHIPPED"
];
var TERMINAL_STATUSES = [
	"DELIVERED",
	"REFUNDED",
	"CANCELLED"
];
function isTerminalStatus(status) {
	return TERMINAL_STATUSES.includes(status);
}
function isActiveStatus(status) {
	return ACTIVE_STATUSES.includes(status);
}
var STATUS_OPTIONS = [...ACTIVE_STATUSES, ...TERMINAL_STATUSES];
var statusStyle = {
	PENDING: "bg-amber-50 text-amber-700 border-amber-200",
	PROCESSING: "bg-blue-50 text-blue-700 border-blue-200",
	SHIPPED: "bg-purple-50 text-purple-700 border-purple-200",
	DELIVERED: "bg-emerald-50 text-[#006c49] border-emerald-200",
	CANCELLED: "bg-slate-100 text-slate-600 border-slate-200",
	REFUNDED: "bg-rose-50 text-rose-700 border-rose-200"
};
var paymentStatusStyle = {
	PAID: "bg-emerald-50 text-[#006c49] border-emerald-200",
	PENDING: "bg-amber-50 text-amber-700 border-amber-200",
	FAILED: "bg-rose-50 text-rose-700 border-rose-200",
	REFUNDED: "bg-purple-50 text-purple-700 border-purple-200"
};
function formatDate(iso) {
	try {
		return new Date(iso).toLocaleDateString("en-US", {
			month: "short",
			day: "numeric",
			year: "numeric",
			hour: "2-digit",
			minute: "2-digit"
		});
	} catch {
		return iso;
	}
}
function formatAddress(addr) {
	if (!addr) return "No address provided";
	if (typeof addr === "string") return addr;
	if (typeof addr === "object" && addr !== null) {
		const a = addr;
		const lines = [
			a.street || a.line1 || a.address1,
			a.line2 || a.address2,
			a.city,
			a.state || a.province,
			a.postalCode || a.zipCode || a.zip,
			a.country
		].filter(Boolean);
		return lines.length > 0 ? lines.join(", ") : Object.values(a).filter((v) => typeof v === "string").join(", ");
	}
	return "—";
}
function AdminOrdersPage() {
	const queryClient = useQueryClient();
	const [filterStatus, setFilterStatus] = (0, import_react.useState)("All");
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [selectedIds, setSelectedIds] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const [isBulkLoading, setIsBulkLoading] = (0, import_react.useState)(false);
	const [selectedOrder, setSelectedOrder] = (0, import_react.useState)(null);
	const [rowStatusChanges, setRowStatusChanges] = (0, import_react.useState)({});
	const [updatingOrderId, setUpdatingOrderId] = (0, import_react.useState)(null);
	const [toastMessage, setToastMessage] = (0, import_react.useState)(null);
	const [googleUser, setGoogleUser] = (0, import_react.useState)(null);
	const [googleToken, setGoogleToken] = (0, import_react.useState)(null);
	const [isGoogleSigningIn, setIsGoogleSigningIn] = (0, import_react.useState)(false);
	const [emailModalOrder, setEmailModalOrder] = (0, import_react.useState)(null);
	const [emailType, setEmailType] = (0, import_react.useState)("RECEIPT");
	const [customNote, setCustomNote] = (0, import_react.useState)("");
	const [customSubject, setCustomSubject] = (0, import_react.useState)("");
	const [isSendingOrderEmail, setIsSendingOrderEmail] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const unsub = initAuth((u, t) => {
			setGoogleUser(u);
			setGoogleToken(t);
		}, () => {
			setGoogleUser(null);
			setGoogleToken(null);
		});
		return () => unsub();
	}, []);
	const handleGoogleSignIn = async () => {
		try {
			setIsGoogleSigningIn(true);
			const res = await googleSignIn();
			if (res) {
				setGoogleUser(res.user);
				setGoogleToken(res.accessToken);
				showToast("success", `Signed in to Gmail as ${res.user.email}`);
			}
		} catch (e) {
			showToast("error", e.message || "Google sign in failed");
		} finally {
			setIsGoogleSigningIn(false);
		}
	};
	const openEmailModalForOrder = (order, type = "RECEIPT") => {
		setEmailModalOrder(order);
		setEmailType(type);
		const orderNum = order.id.slice(0, 8).toUpperCase();
		if (type === "RECEIPT") {
			setCustomSubject(`Order Confirmation & Receipt #${orderNum}`);
			setCustomNote("Thank you for your patronage. We are preparing your order with utmost care.");
		} else if (type === "SHIPPING") {
			setCustomSubject(`Your Order #${orderNum} Has Shipped`);
			setCustomNote("Your parcel has been securely dispatched. Delivery tracking details are below.");
		} else {
			setCustomSubject(`Concierge Update for Order #${orderNum}`);
			setCustomNote("Please find an update regarding your recent order with us.");
		}
	};
	const generateOrderEmailHtml = (order, type, note) => {
		const orderNum = order.id.slice(0, 8).toUpperCase();
		const itemsHtml = (order.items || []).map((item) => {
			const name = item.name || item.product?.name || "Luxe Item";
			const price = Number(item.price || 0).toFixed(2);
			const qty = item.quantity || 1;
			const total = (Number(item.price || 0) * qty).toFixed(2);
			const details = [item.size, item.color].filter(Boolean).join(" · ");
			return `
          <tr>
            <td style="padding: 12px 0; border-bottom: 1px solid #f1f3f9;">
              <strong style="color: #0b1c30; font-size: 14px;">${name}</strong>
              ${details ? `<br/><span style="color: #7c839b; font-size: 12px;">${details}</span>` : ""}
            </td>
            <td style="padding: 12px 0; border-bottom: 1px solid #f1f3f9; text-align: center; color: #45464d; font-size: 13px;">${qty}</td>
            <td style="padding: 12px 0; border-bottom: 1px solid #f1f3f9; text-align: right; color: #45464d; font-size: 13px;">$${price}</td>
            <td style="padding: 12px 0; border-bottom: 1px solid #f1f3f9; text-align: right; color: #0b1c30; font-weight: 700; font-size: 14px;">$${total}</td>
          </tr>
        `;
		}).join("");
		const addressStr = formatAddress(order.shippingAddress);
		return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 24px 0; background-color: #f8f9ff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5eeff; box-shadow: 0 4px 20px rgba(15,23,42,0.05);">
            <!-- Brand Header -->
            <tr>
              <td style="background-color: #080e0b; padding: 28px 32px; text-align: center;">
                <span style="color: #ffffff; font-size: 15px; font-weight: 700; letter-spacing: 0.28em; text-transform: uppercase;">✦ Order Dispatch</span>
              </td>
            </tr>
            <!-- Order Title & Status -->
            <tr>
              <td style="padding: 32px 32px 16px 32px;">
                <span style="display: inline-block; padding: 4px 12px; background-color: #e6f7f1; color: #006c49; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; border-radius: 999px; margin-bottom: 12px;">
                  Status: ${order.status}
                </span>
                <h1 style="font-size: 22px; font-weight: 700; color: #0b1c30; margin: 0 0 12px 0; font-family: Georgia, serif;">
                  Order #${orderNum}
                </h1>
                <p style="font-size: 14px; color: #45464d; line-height: 1.6; margin: 0 0 20px 0;">
                  Dear ${order.customerName || "Valued Client"},<br/><br/>
                  ${note.replace(/\n/g, "<br/>")}
                </p>
              </td>
            </tr>
            <!-- Line Items Table -->
            <tr>
              <td style="padding: 0 32px 24px 32px;">
                <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
                  <thead>
                    <tr style="border-bottom: 2px solid #e5eeff;">
                      <th style="padding: 8px 0; text-align: left; font-size: 11px; font-weight: 700; color: #7c839b; text-transform: uppercase; letter-spacing: 0.1em;">Item</th>
                      <th style="padding: 8px 0; text-align: center; font-size: 11px; font-weight: 700; color: #7c839b; text-transform: uppercase; letter-spacing: 0.1em;">Qty</th>
                      <th style="padding: 8px 0; text-align: right; font-size: 11px; font-weight: 700; color: #7c839b; text-transform: uppercase; letter-spacing: 0.1em;">Price</th>
                      <th style="padding: 8px 0; text-align: right; font-size: 11px; font-weight: 700; color: #7c839b; text-transform: uppercase; letter-spacing: 0.1em;">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${itemsHtml}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colspan="3" style="padding: 16px 0 0 0; text-align: right; font-size: 13px; font-weight: 700; color: #0b1c30; text-transform: uppercase;">Order Total:</td>
                      <td style="padding: 16px 0 0 0; text-align: right; font-size: 18px; font-weight: 700; color: #006c49; font-family: Georgia, serif;">$${Number(order.total || 0).toFixed(2)}</td>
                    </tr>
                  </tfoot>
                </table>
              </td>
            </tr>
            <!-- Shipping & Info -->
            <tr>
              <td style="padding: 0 32px 32px 32px;">
                <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f8f9ff; border-radius: 12px; padding: 16px;">
                  <tr>
                    <td>
                      <p style="margin: 0 0 4px 0; font-size: 10px; font-weight: 700; color: #7c839b; text-transform: uppercase; letter-spacing: 0.1em;">Delivery Address</p>
                      <p style="margin: 0; font-size: 13px; color: #0b1c30; line-height: 1.5;">${addressStr}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <!-- Footer -->
            <tr>
              <td style="background-color: #080e0b; padding: 24px 32px; text-align: center;">
                <p style="font-size: 11px; color: #ffffff; margin: 0 0 4px 0; letter-spacing: 0.15em; text-transform: uppercase;">Store Client Concierge</p>
                <p style="font-size: 10px; color: #8899a6; margin: 0;">If you have any questions, simply reply directly to this email.</p>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;
	};
	const handleSendOrderEmailViaGmail = async () => {
		if (!emailModalOrder || !emailModalOrder.customerEmail) {
			showToast("error", "No recipient email found for this order");
			return;
		}
		if (!googleToken || !googleUser) {
			await handleGoogleSignIn();
			return;
		}
		try {
			setIsSendingOrderEmail(true);
			const html = generateOrderEmailHtml(emailModalOrder, emailType, customNote);
			await sendGmailMessage(googleToken, {
				to: emailModalOrder.customerEmail,
				subject: customSubject,
				bodyHtml: html
			});
			showToast("success", `Transactional email dispatched to ${emailModalOrder.customerEmail} via Gmail!`);
			setEmailModalOrder(null);
		} catch (e) {
			showToast("error", e.message || "Failed to send email via Gmail");
		} finally {
			setIsSendingOrderEmail(false);
		}
	};
	const { data: orders = [], isLoading, isFetching, error: fetchError, refetch } = useQuery({
		queryKey: ["admin-orders"],
		queryFn: async () => {
			const res = await fetch("/api/orders", { credentials: "include" });
			if (!res.ok) {
				const err = await res.json().catch(() => ({}));
				throw new Error(err.error || "Failed to fetch orders");
			}
			return res.json();
		}
	});
	const showToast = (type, text) => {
		setToastMessage({
			type,
			text
		});
		setTimeout(() => setToastMessage(null), 4e3);
	};
	const handleRefresh = async () => {
		try {
			await queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
			await queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
			const result = await refetch();
			if (result.isError) showToast("error", result.error?.message || "Failed to refresh orders");
			else showToast("success", "Order data refreshed successfully.");
		} catch (e) {
			showToast("error", e.message || "Failed to refresh orders");
		}
	};
	const updateStatus = useMutation({
		mutationFn: async ({ orderId, status }) => {
			setUpdatingOrderId(orderId);
			const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ status })
			});
			if (!res.ok) {
				const errData = await res.json().catch(() => ({}));
				throw new Error(errData.error || "Failed to update order status");
			}
			return res.json();
		},
		onSuccess: (updatedOrder, variables) => {
			queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
			queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
			setRowStatusChanges((prev) => {
				const next = { ...prev };
				delete next[variables.orderId];
				return next;
			});
			if (selectedOrder && selectedOrder.id === variables.orderId) setSelectedOrder({
				...selectedOrder,
				status: variables.status
			});
			showToast("success", `Order #${variables.orderId.slice(0, 8).toUpperCase()} status updated to ${variables.status}.`);
		},
		onError: (err) => {
			showToast("error", err.message || "Failed to update order status");
		},
		onSettled: () => {
			setUpdatingOrderId(null);
		}
	});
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
		if (selectedIds.size === 0 || !confirm(`Are you sure you want to delete ${selectedIds.size} orders?`)) return;
		setIsBulkLoading(true);
		try {
			if (!(await fetch("/api/orders/bulk", {
				method: "DELETE",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ ids: Array.from(selectedIds) })
			})).ok) throw new Error("Failed to bulk delete orders");
			showToast("success", `Deleted ${selectedIds.size} orders successfully.`);
			setSelectedIds(/* @__PURE__ */ new Set());
			queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
			queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
		} catch (e) {
			showToast("error", e.message || "Bulk delete failed");
		} finally {
			setIsBulkLoading(false);
		}
	};
	const handleBulkUpdateStatus = async (newStatus) => {
		if (selectedIds.size === 0 || !confirm(`Update ${selectedIds.size} orders to ${newStatus}?`)) return;
		setIsBulkLoading(true);
		try {
			if (!(await fetch("/api/orders/bulk", {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({
					ids: Array.from(selectedIds),
					status: newStatus
				})
			})).ok) throw new Error("Failed to bulk update orders");
			showToast("success", `Updated ${selectedIds.size} orders to ${newStatus}.`);
			setSelectedIds(/* @__PURE__ */ new Set());
			queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
			queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
		} catch (e) {
			showToast("error", e.message || "Bulk update failed");
		} finally {
			setIsBulkLoading(false);
		}
	};
	const handleApplyRowStatus = (orderId, currentStatus) => {
		const targetStatus = rowStatusChanges[orderId] || currentStatus;
		updateStatus.mutate({
			orderId,
			status: targetStatus
		});
	};
	const handleQuickStatusTransition = (orderId, nextStatus) => {
		updateStatus.mutate({
			orderId,
			status: nextStatus
		});
	};
	const filtered = orders.filter((o) => {
		let matchesFilter = true;
		if (filterStatus === "All") matchesFilter = true;
		else if (filterStatus === "Active") matchesFilter = isActiveStatus(o.status);
		else if (filterStatus === "Terminal") matchesFilter = isTerminalStatus(o.status);
		else matchesFilter = o.status === filterStatus;
		if (!matchesFilter) return false;
		if (!searchQuery.trim()) return true;
		const q = searchQuery.toLowerCase();
		const idMatch = o.id.toLowerCase().includes(q);
		const customerNameMatch = (o.customerName ?? "").toLowerCase().includes(q);
		const customerEmailMatch = (o.customerEmail ?? "").toLowerCase().includes(q);
		const itemMatch = (o.items ?? []).some((i) => (i.name || i.product?.name || "").toLowerCase().includes(q));
		return idMatch || customerNameMatch || customerEmailMatch || itemMatch;
	});
	const tabs = [
		"All",
		"Active",
		"Terminal",
		...STATUS_OPTIONS
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		sidebar: "main",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto px-4 sm:px-8 py-6 sm:py-10 2xl:py-16",
				children: [
					toastMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						id: "order-toast-notification",
						className: `fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border text-sm font-[Manrope] font-semibold transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 ${toastMessage.type === "success" ? "bg-emerald-50 text-[#006c49] border-[#c3eed8]" : "bg-red-50 text-[#93000a] border-red-200"}`,
						children: [
							toastMessage.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-xl shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-xl shrink-0" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: toastMessage.text }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setToastMessage(null),
								className: "ml-2 opacity-60 hover:opacity-100 p-0.5",
								"aria-label": "Dismiss",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-sm" })
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-8",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-[32px] sm:text-[36px] font-serif font-bold text-[#0b1c30] mb-2",
								children: "Order Management"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-[Manrope] text-[#7c839b] text-sm",
								children: "Track active orders (Pending, Processing, Shipped) and terminal orders (Delivered, Refunded, Canceled)."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									id: "refresh-orders-button",
									onClick: handleRefresh,
									disabled: isFetching,
									className: "flex items-center gap-2 px-4 py-2 text-xs font-[Manrope] font-bold uppercase tracking-wider bg-white border border-slate-200 text-[#0b1c30] rounded-lg hover:border-black transition-colors disabled:opacity-50 cursor-pointer",
									title: "Refresh orders",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: `text-base ${isFetching ? "animate-spin text-[#006c49]" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isFetching ? "Refreshing…" : "Refresh" })]
								})
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6",
							children: [
								{
									label: "Total Orders",
									value: orders.length,
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdReceiptLong, {}),
									color: "text-[#0b1c30]"
								},
								{
									label: "Active Orders",
									value: orders.filter((o) => isActiveStatus(o.status)).length,
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, {}),
									color: "text-blue-600"
								},
								{
									label: "Terminal Orders",
									value: orders.filter((o) => isTerminalStatus(o.status)).length,
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTaskAlt, {}),
									color: "text-[#006c49]"
								},
								{
									label: "Pending Review",
									value: orders.filter((o) => o.status === "PENDING").length,
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHourglassTop, {}),
									color: "text-amber-600"
								}
							].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white p-5 rounded-xl shadow-[0_4px_20_rgba(15,23,42,0.04)] border border-slate-100 flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-[Manrope] font-bold text-[10px] tracking-widest uppercase text-[#7c839b] mb-1",
									children: s.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `text-[20px] sm:text-[24px] font-serif font-bold ${s.color}`,
									children: s.value
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-10 w-10 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xl",
										children: s.icon
									})
								})]
							}, s.label))
						})]
					}),
					selectedIds.size > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-4 p-3.5 bg-white border border-[#006c49]/30 rounded-xl shadow-sm flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2.5 h-2.5 rounded-full bg-[#006c49] animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs font-[Manrope] font-bold text-[#006c49]",
								children: [
									selectedIds.size,
									" order",
									selectedIds.size > 1 ? "s" : "",
									" selected"
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-[Manrope] text-[#7c839b] font-medium hidden sm:inline",
									children: "Bulk status:"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => handleBulkUpdateStatus("PROCESSING"),
									disabled: isBulkLoading,
									className: "px-2.5 py-1.5 text-[11px] font-[Manrope] font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg transition-colors border border-blue-200 uppercase tracking-wider disabled:opacity-50",
									children: "Mark Processing"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => handleBulkUpdateStatus("SHIPPED"),
									disabled: isBulkLoading,
									className: "px-2.5 py-1.5 text-[11px] font-[Manrope] font-bold bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-lg transition-colors border border-purple-200 uppercase tracking-wider disabled:opacity-50",
									children: "Mark Shipped"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => handleBulkUpdateStatus("DELIVERED"),
									disabled: isBulkLoading,
									className: "px-2.5 py-1.5 text-[11px] font-[Manrope] font-bold bg-emerald-50 text-[#006c49] hover:bg-emerald-100 rounded-lg transition-colors border border-emerald-200 uppercase tracking-wider disabled:opacity-50",
									children: "Mark Delivered"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: handleBulkDelete,
									disabled: isBulkLoading,
									className: "px-3 py-1.5 text-[11px] font-[Manrope] font-bold bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors border border-red-200 uppercase tracking-wider flex items-center gap-1 disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, { className: "text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Delete (",
										selectedIds.size,
										")"
									] })]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-hide",
									children: tabs.map((tab) => {
										const count = tab === "All" ? orders.length : tab === "Active" ? orders.filter((o) => isActiveStatus(o.status)).length : tab === "Terminal" ? orders.filter((o) => isTerminalStatus(o.status)).length : orders.filter((o) => o.status === tab).length;
										const isActive = filterStatus === tab;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											id: `filter-tab-${tab.toLowerCase()}`,
											onClick: () => setFilterStatus(tab),
											className: `whitespace-nowrap px-3.5 py-1.5 rounded-lg font-[Manrope] font-bold text-[10px] sm:text-[11px] tracking-wider uppercase transition-all flex items-center gap-1.5 ${isActive ? "bg-[#0b1c30] text-white shadow-sm" : "text-[#7c839b] hover:text-[#0b1c30] hover:bg-slate-50"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-[9px] px-1.5 py-0.2 rounded-full ${isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`,
												children: count
											})]
										}, tab);
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative w-full lg:w-72",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSearch, { className: "absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											id: "orders-search-input",
											type: "text",
											value: searchQuery,
											onChange: (e) => setSearchQuery(e.target.value),
											placeholder: "Search by ID, customer, item...",
											className: "w-full pl-9 pr-8 py-2 text-xs font-[Manrope] bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#006c49] transition-colors"
										}),
										searchQuery && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setSearchQuery(""),
											className: "absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-sm" })
										})
									]
								})]
							}),
							fetchError ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-16 text-center text-[#93000a] font-[Manrope]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-4xl block mx-auto mb-2" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-bold mb-1",
										children: "Failed to load orders"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-[#7c839b] mb-4",
										children: fetchError.message
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: handleRefresh,
										disabled: isFetching,
										className: "px-4 py-2 bg-[#006c49] text-white rounded text-xs font-bold uppercase tracking-wider hover:bg-[#005237] disabled:opacity-50",
										children: isFetching ? "Retrying…" : "Retry"
									})
								]
							}) : isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-16 text-center text-[#7c839b] font-[Manrope]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-3xl animate-spin block mx-auto mb-2 text-[#006c49]" }), "Loading orders..."]
							}) : filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-16 text-center text-[#7c839b] font-[Manrope]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInbox, { className: "text-4xl block mx-auto mb-2 text-slate-300" }), "No orders found matching your filters."]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full text-left border-collapse min-w-[1000px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "bg-slate-50/70 border-b border-slate-200",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-6 py-4 w-12 text-center",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: filtered.length > 0 && selectedIds.size === filtered.length,
													onChange: () => toggleAll(filtered.map((o) => o.id)),
													className: "w-4 h-4 text-[#006c49] border-gray-300 rounded focus:ring-[#006c49]"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-6 py-4 font-[Manrope] font-bold text-[#7c839b] text-[11px] uppercase tracking-widest",
												children: "Order ID"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-6 py-4 font-[Manrope] font-bold text-[#7c839b] text-[11px] uppercase tracking-widest",
												children: "Customer"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-6 py-4 font-[Manrope] font-bold text-[#7c839b] text-[11px] uppercase tracking-widest",
												children: "Date"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-6 py-4 font-[Manrope] font-bold text-[#7c839b] text-[11px] uppercase tracking-widest",
												children: "Items"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-6 py-4 font-[Manrope] font-bold text-[#7c839b] text-[11px] uppercase tracking-widest",
												children: "Total"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-6 py-4 font-[Manrope] font-bold text-[#7c839b] text-[11px] uppercase tracking-widest",
												children: "Current Status"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-6 py-4 font-[Manrope] font-bold text-[#7c839b] text-[11px] uppercase tracking-widest min-w-[260px]",
												children: "Update Status"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-6 py-4 font-[Manrope] font-bold text-[#7c839b] text-[11px] uppercase tracking-widest text-right",
												children: "Actions"
											})
										]
									}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: filtered.map((o) => {
											const isUpdatingThis = updatingOrderId === o.id && updateStatus.isPending;
											const draftStatus = rowStatusChanges[o.id] ?? o.status;
											const hasStatusChanged = draftStatus !== o.status;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
												id: `order-row-${o.id}`,
												className: "hover:bg-slate-50/80 transition-colors group",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-6 py-4 text-center",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "checkbox",
															checked: selectedIds.has(o.id),
															onChange: () => toggleSelection(o.id),
															className: "w-4 h-4 text-[#006c49] border-gray-300 rounded focus:ring-[#006c49]"
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-6 py-4",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															onClick: () => setSelectedOrder(o),
															className: "font-mono font-bold text-xs text-[#0b1c30] hover:text-[#006c49] flex items-center gap-1 group-hover:underline cursor-pointer",
															title: "View order details",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["#", o.id.slice(0, 8).toUpperCase()] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-xs opacity-0 group-hover:opacity-100 transition-opacity" })]
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "px-6 py-4",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-xs font-[Manrope] font-bold text-[#0b1c30]",
															children: o.customerName || "Customer"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-[11px] text-[#7c839b] font-[Manrope] truncate max-w-[160px]",
															children: o.customerEmail || "No email"
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-6 py-4 text-xs text-[#7c839b] font-[Manrope] whitespace-nowrap",
														children: formatDate(o.createdAt)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "px-6 py-4 text-xs font-[Manrope]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-semibold text-[#0b1c30]",
															children: [
																o.items?.length || 0,
																" item",
																(o.items?.length ?? 0) !== 1 ? "s" : ""
															]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "text-[10px] text-[#7c839b] mt-0.5 line-clamp-1 max-w-xs",
															children: [(o.items ?? []).slice(0, 2).map((i) => i.name || i.product?.name || "Item").filter(Boolean).join(", "), (o.items?.length ?? 0) > 2 && " ..."]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "px-6 py-4 font-[Manrope]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-bold text-xs text-[#0b1c30]",
															children: ["$", Number(o.total || 0).toFixed(2)]
														}), o.paymentStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "mt-0.5",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `inline-block text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded border ${paymentStatusStyle[o.paymentStatus] || "bg-slate-100 text-slate-600 border-slate-200"}`,
																children: o.paymentStatus
															})
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-6 py-4",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex flex-col gap-1 items-start",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-[Manrope] font-bold border uppercase tracking-wider ${statusStyle[o.status] ?? "bg-slate-100 text-slate-700 border-slate-200"}`,
																children: o.status
															}), isTerminalStatus(o.status) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "inline-flex items-center gap-1 text-[9px] font-[Manrope] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTaskAlt, { className: "text-[10px]" }), "Terminal State"]
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "inline-flex items-center gap-1 text-[9px] font-[Manrope] font-bold text-blue-600 uppercase tracking-widest bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: "text-[10px]" }), "Active State"]
															})]
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-6 py-4",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-2",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "relative",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
																		id: `select-status-${o.id}`,
																		disabled: isUpdatingThis,
																		className: `appearance-none bg-slate-50 border rounded-lg pl-3 pr-8 py-1.5 text-xs font-[Manrope] font-semibold tracking-wider outline-none cursor-pointer transition-colors ${hasStatusChanged ? "border-[#006c49] ring-1 ring-[#006c49] bg-emerald-50/40 text-[#006c49]" : "border-slate-300 text-[#0b1c30] hover:border-black"} disabled:opacity-50`,
																		value: draftStatus,
																		onChange: (e) => {
																			const newStatus = e.target.value;
																			setRowStatusChanges((prev) => ({
																				...prev,
																				[o.id]: newStatus
																			}));
																		},
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("optgroup", {
																			label: "Active States",
																			children: ACTIVE_STATUSES.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																				value: s,
																				children: s
																			}, s))
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("optgroup", {
																			label: "Terminal States",
																			children: TERMINAL_STATUSES.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																				value: s,
																				children: s
																			}, s))
																		})]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdExpandMore, { className: "absolute right-2 top-1/2 -translate-y-1/2 text-xs pointer-events-none text-slate-400" })]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	id: `update-status-btn-${o.id}`,
																	disabled: isUpdatingThis,
																	onClick: () => handleApplyRowStatus(o.id, o.status),
																	className: `px-3 py-1.5 rounded-lg text-xs font-[Manrope] font-bold tracking-wider uppercase transition-all flex items-center gap-1.5 shrink-0 ${hasStatusChanged ? "bg-[#006c49] text-white hover:bg-[#005237] shadow-sm active:scale-95" : "bg-slate-100 text-[#0b1c30] hover:bg-slate-200 border border-slate-200 active:scale-95"} disabled:opacity-50 disabled:cursor-not-allowed`,
																	title: "Click to update order status",
																	children: isUpdatingThis ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-sm animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Saving..." })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																		className: "text-sm",
																		children: hasStatusChanged ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSave, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, {})
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: hasStatusChanged ? "Save" : "Update" })] })
																}),
																o.status === "PENDING" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	id: `quick-process-btn-${o.id}`,
																	disabled: isUpdatingThis,
																	onClick: () => handleQuickStatusTransition(o.id, "PROCESSING"),
																	className: "hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-[Manrope] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors shrink-0",
																	title: "Quick update: Mark as Processing",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdStart, { className: "text-xs" }), "Process"]
																}),
																o.status === "PROCESSING" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	id: `quick-ship-btn-${o.id}`,
																	disabled: isUpdatingThis,
																	onClick: () => handleQuickStatusTransition(o.id, "SHIPPED"),
																	className: "hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-[Manrope] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 border border-purple-200 rounded-lg hover:bg-purple-100 transition-colors shrink-0",
																	title: "Quick update: Mark as Shipped",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLocalShipping, { className: "text-xs" }), "Ship"]
																}),
																o.status === "SHIPPED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	id: `quick-deliver-btn-${o.id}`,
																	disabled: isUpdatingThis,
																	onClick: () => handleQuickStatusTransition(o.id, "DELIVERED"),
																	className: "hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-[Manrope] font-bold uppercase tracking-wider text-[#006c49] bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors shrink-0",
																	title: "Quick update: Mark as Delivered",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-xs" }), "Deliver"]
																}),
																isTerminalStatus(o.status) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-[Manrope] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 border border-slate-200 rounded-lg shrink-0",
																	title: "Order reached terminal state",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTaskAlt, { className: "text-xs" }), "Terminal State"]
																})
															]
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-6 py-4 text-right",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															id: `view-details-btn-${o.id}`,
															onClick: () => setSelectedOrder(o),
															className: "px-3 py-1.5 text-xs font-[Manrope] font-bold tracking-wider text-[#006c49] hover:bg-[#e6f7f1] rounded-lg transition-colors inline-flex items-center gap-1 uppercase",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Details" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVisibility, { className: "text-sm" })]
														})
													})
												]
											}, o.id);
										})
									})]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-[Manrope] font-bold text-[11px] tracking-widest text-[#7c839b] uppercase",
									children: [
										"Showing ",
										filtered.length,
										" of ",
										orders.length,
										" orders"
									]
								})
							})
						]
					})
				]
			}),
			selectedOrder && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				id: "order-details-modal",
				className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200",
				onClick: (e) => {
					if (e.target === e.currentTarget) setSelectedOrder(null);
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 border-b border-slate-100 flex items-start justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 mb-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "text-xl font-serif font-bold text-[#0b1c30]",
										children: ["Order #", selectedOrder.id.slice(0, 8).toUpperCase()]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-[Manrope] font-bold border uppercase tracking-wider ${statusStyle[selectedOrder.status] ?? "bg-slate-100 text-slate-700"}`,
										children: selectedOrder.status
									}),
									selectedOrder.paymentStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `inline-flex items-center px-2 py-0.5 rounded text-[9px] font-[Manrope] font-bold uppercase tracking-wider border ${paymentStatusStyle[selectedOrder.paymentStatus] || "bg-slate-100 text-slate-600"}`,
										children: ["Payment: ", selectedOrder.paymentStatus]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs font-[Manrope] text-[#7c839b]",
								children: ["Placed on ", formatDate(selectedOrder.createdAt)]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								id: "close-order-modal-button",
								onClick: () => setSelectedOrder(null),
								className: "w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-black hover:bg-slate-100 transition-colors",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-lg" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 space-y-6",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-slate-50 p-4 rounded-xl border border-slate-200/80",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between mb-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-[Manrope] font-bold text-xs uppercase tracking-widest text-[#0b1c30]",
												children: "Status Management"
											}), isTerminalStatus(selectedOrder.status) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-200 px-2 py-0.5 rounded-full uppercase tracking-wider",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTaskAlt, { className: "text-xs" }), "Terminal State"]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full uppercase tracking-wider",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: "text-xs" }), "Active State"]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-3 mb-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-wider text-slate-500 mb-1.5",
												children: "Active States (In Progress)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex flex-wrap gap-2",
												children: ACTIVE_STATUSES.map((statusOption) => {
													const isCurrent = selectedOrder.status === statusOption;
													const isPending = updatingOrderId === selectedOrder.id && updateStatus.isPending;
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														id: `modal-btn-status-${statusOption.toLowerCase()}`,
														disabled: isPending,
														onClick: () => updateStatus.mutate({
															orderId: selectedOrder.id,
															status: statusOption
														}),
														className: `px-3 py-1.5 rounded-lg text-xs font-[Manrope] font-bold tracking-wider uppercase transition-all flex items-center gap-1.5 ${isCurrent ? "bg-blue-700 text-white shadow-sm ring-2 ring-blue-700/20" : "bg-white text-slate-700 border border-slate-200 hover:border-black hover:bg-slate-100"} disabled:opacity-50`,
														children: [isCurrent && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-xs" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: statusOption })]
													}, statusOption);
												})
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-wider text-slate-500 mb-1.5",
												children: "Terminal States (Completed / Closed)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex flex-wrap gap-2",
												children: TERMINAL_STATUSES.map((statusOption) => {
													const isCurrent = selectedOrder.status === statusOption;
													const isPending = updatingOrderId === selectedOrder.id && updateStatus.isPending;
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														id: `modal-btn-status-${statusOption.toLowerCase()}`,
														disabled: isPending,
														onClick: () => updateStatus.mutate({
															orderId: selectedOrder.id,
															status: statusOption
														}),
														className: `px-3 py-1.5 rounded-lg text-xs font-[Manrope] font-bold tracking-wider uppercase transition-all flex items-center gap-1.5 ${isCurrent ? "bg-[#0b1c30] text-white shadow-sm ring-2 ring-[#0b1c30]/20" : "bg-white text-slate-700 border border-slate-200 hover:border-black hover:bg-slate-100"} disabled:opacity-50`,
														children: [isCurrent && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-xs" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: statusOption })]
													}, statusOption);
												})
											})] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] font-[Manrope] text-[#7c839b]",
											children: isTerminalStatus(selectedOrder.status) ? "This order has reached a terminal state (Delivered, Refunded, or Canceled). Active state updates remain accessible if required." : "Active orders remain open while Pending, Processing, or Shipped. Transition to Delivered, Refunded, or Canceled to conclude."
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 md:grid-cols-2 gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-4 bg-slate-50 rounded-xl border border-slate-100",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-1",
												children: "Customer Information"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-[Manrope] font-bold text-sm text-[#0b1c30]",
												children: selectedOrder.customerName || "Customer"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-[Manrope] text-xs text-[#7c839b] mt-0.5",
												children: selectedOrder.customerEmail || "No email available"
											}),
											selectedOrder.paymentReference && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-3 pt-3 border-t border-slate-200/60",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[9px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
													children: "Reference:"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-mono text-[11px] text-slate-700 truncate",
													children: selectedOrder.paymentReference
												})]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-4 bg-slate-50 rounded-xl border border-slate-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-1",
											children: "Shipping Destination"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-[Manrope] text-xs text-[#0b1c30] leading-relaxed",
											children: formatAddress(selectedOrder.shippingAddress)
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-[Manrope] font-bold uppercase tracking-widest text-[#0b1c30] mb-3",
									children: [
										"Ordered Items (",
										selectedOrder.items?.length || 0,
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "border border-slate-200 rounded-xl overflow-hidden",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
										className: "w-full text-left text-xs font-[Manrope]",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
												className: "bg-slate-50 border-b border-slate-200",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "p-3 font-bold text-[#7c839b] uppercase tracking-wider",
														children: "Item"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "p-3 font-bold text-[#7c839b] uppercase tracking-wider text-center",
														children: "Qty"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "p-3 font-bold text-[#7c839b] uppercase tracking-wider text-right",
														children: "Price"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "p-3 font-bold text-[#7c839b] uppercase tracking-wider text-right",
														children: "Total"
													})
												] })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
												className: "divide-y divide-slate-100",
												children: (selectedOrder.items ?? []).map((item, idx) => {
													const itemName = item.name || item.product?.name || "Product Item";
													const itemPrice = Number(item.price || 0);
													const itemQty = Number(item.quantity || 1);
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
														className: "hover:bg-slate-50/50",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																className: "p-3",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-3",
																	children: [item.imageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
																		src: item.imageUrl,
																		alt: itemName,
																		className: "w-10 h-10 object-cover rounded-lg bg-slate-100 shrink-0"
																	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																		className: "w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-300 shrink-0",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdImage, { className: "text-base" })
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																		className: "font-semibold text-[#0b1c30]",
																		children: itemName
																	}), (item.size || item.color) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																		className: "text-[10px] text-[#7c839b]",
																		children: [item.size, item.color].filter(Boolean).join(" · ")
																	})] })]
																})
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																className: "p-3 text-center font-bold text-slate-600",
																children: itemQty
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
																className: "p-3 text-right text-slate-600",
																children: ["$", itemPrice.toFixed(2)]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
																className: "p-3 text-right font-bold text-[#0b1c30]",
																children: ["$", (itemPrice * itemQty).toFixed(2)]
															})
														]
													}, idx);
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("tfoot", {
												className: "bg-slate-50/80 border-t border-slate-200",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													colSpan: 3,
													className: "p-3 text-right font-bold text-[#0b1c30] uppercase tracking-wider",
													children: "Order Total:"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "p-3 text-right font-serif font-bold text-base text-[#006c49]",
													children: ["$", Number(selectedOrder.total || 0).toFixed(2)]
												})] })
											})
										]
									})
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs font-[Manrope] text-[#7c839b]",
								children: ["Order #", selectedOrder.id]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [selectedOrder.customerEmail && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openEmailModalForOrder(selectedOrder, "RECEIPT"),
									className: "px-4 py-2 text-xs font-[Manrope] font-bold uppercase tracking-wider bg-[#006c49] text-white rounded-lg hover:bg-black transition-colors flex items-center gap-1.5 shadow",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMarkEmailRead, { className: "text-sm" }), "Email via Gmail"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									id: "close-modal-footer-btn",
									onClick: () => setSelectedOrder(null),
									className: "px-5 py-2 text-xs font-[Manrope] font-bold uppercase tracking-wider bg-black text-white rounded-lg hover:bg-slate-800 transition-colors",
									children: "Close"
								})]
							})]
						})
					]
				})
			}),
			emailModalOrder && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 border-b border-slate-100 flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-10 h-10 rounded-xl bg-[#006c49]/10 text-[#006c49] flex items-center justify-center",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMarkEmailRead, { className: "text-xl" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-lg font-serif font-bold text-[#0b1c30]",
									children: "Send Order Update via Gmail"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-[Manrope] text-[#7c839b]",
									children: ["Recipient: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-[#0b1c30]",
										children: emailModalOrder.customerEmail
									})]
								})] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setEmailModalOrder(null),
								className: "w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-sm" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 space-y-4 font-[Manrope]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 bg-[#f8f9ff] border border-[#e5eeff] rounded-xl flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAccountCircle, { className: "text-base text-[#006c49]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[#45464d]",
											children: ["Sender: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: googleUser ? googleUser.email : "Not signed in" })]
										})]
									}), !googleUser && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: handleGoogleSignIn,
										disabled: isGoogleSigningIn,
										className: "px-3 py-1 bg-black text-white text-[11px] font-bold uppercase tracking-wider rounded-lg hover:bg-[#006c49]",
										children: isGoogleSigningIn ? "Connecting…" : "Sign In with Google"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-[10px] font-bold uppercase tracking-widest text-[#7c839b] block mb-2",
									children: "Email Preset"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-3 gap-2",
									children: [
										"RECEIPT",
										"SHIPPING",
										"CONCIERGE"
									].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => openEmailModalForOrder(emailModalOrder, t),
										className: `p-2.5 rounded-xl border text-xs font-bold transition-all text-center ${emailType === t ? "bg-black text-white border-black" : "bg-white text-[#45464d] border-slate-200 hover:border-black"}`,
										children: t === "RECEIPT" ? "Order Receipt" : t === "SHIPPING" ? "Shipping Notice" : "Concierge Note"
									}, t))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-[10px] font-bold uppercase tracking-widest text-[#7c839b] block mb-1.5",
									children: "Subject Line"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: customSubject,
									onChange: (e) => setCustomSubject(e.target.value),
									className: "w-full bg-[#f8f9ff] border border-slate-200 rounded-lg px-4 py-2.5 text-xs font-[Manrope] outline-none focus:border-black"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-[10px] font-bold uppercase tracking-widest text-[#7c839b] block mb-1.5",
									children: "Client Message / Notes"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: 4,
									value: customNote,
									onChange: (e) => setCustomNote(e.target.value),
									className: "w-full bg-[#f8f9ff] border border-slate-200 rounded-lg px-4 py-2.5 text-xs font-[Manrope] outline-none focus:border-black resize-none leading-relaxed"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 bg-amber-50 border border-amber-200/60 rounded-xl text-[11px] text-amber-800 flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInfo, { className: "text-base shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"This email will include the complete store receipt, itemized breakdown ($",
										Number(emailModalOrder.total || 0).toFixed(2),
										"), delivery address, and concierge support signature."
									] })]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 border-t border-slate-100 bg-slate-50 flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setEmailModalOrder(null),
								className: "px-4 py-2 text-xs font-[Manrope] font-bold uppercase tracking-wider text-slate-600 hover:text-black",
								children: "Cancel"
							}), googleUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: handleSendOrderEmailViaGmail,
								disabled: isSendingOrderEmail || !customSubject.trim(),
								className: "px-6 py-2.5 bg-[#006c49] text-white text-xs font-[Manrope] font-bold uppercase tracking-wider rounded-lg hover:bg-black transition-all shadow flex items-center gap-2 disabled:opacity-40",
								children: isSendingOrderEmail ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-sm animate-spin" }), " Dispatching…"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSend, { className: "text-sm" }), " Send via Gmail"] })
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleGoogleSignIn,
								disabled: isGoogleSigningIn,
								className: "px-6 py-2.5 bg-black text-white text-xs font-[Manrope] font-bold uppercase tracking-wider rounded-lg hover:bg-[#006c49] transition-all shadow flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLogin, { className: "text-sm" }), "Connect Gmail to Send"]
							})]
						})
					]
				})
			})
		]
	});
}
export { ACTIVE_STATUSES, TERMINAL_STATUSES, AdminOrdersPage as default, isActiveStatus, isTerminalStatus };

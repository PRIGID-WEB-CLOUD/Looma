import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { $t as MdMail, Er as MdWorkspacePremium, Gn as MdSearch, Ir as require_react, J as MdContacts, Jn as MdSend, K as MdCloudUpload, Sn as MdPerson, V as MdCheckCircle, bn as MdPeople, ct as MdError, sr as MdSync, un as MdOutgoingMail } from "./vendor-icons-Ysi-2o-0.js";
import { b as require_jsx_runtime, n as useQuery } from "./vendor-query-BE3HGkK0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { t as getAdminAuthHeaders } from "./index-ClQ3VOks.js";
import { c as googleSignIn, f as listGoogleContacts, l as initAuth, m as sendGmailMessage, n as createGoogleContact } from "./googleWorkspace-B-OpKsag.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminCustomersPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function formatDate(iso) {
	return new Date(iso).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric"
	});
}
function getInitials(name, email) {
	if (name) {
		const parts = name.trim().split(" ");
		return parts.length >= 2 ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase() : parts[0].slice(0, 2).toUpperCase();
	}
	return email.slice(0, 2).toUpperCase();
}
function AdminCustomersPage() {
	const [user, setUser] = (0, import_react.useState)(null);
	const [token, setToken] = (0, import_react.useState)(null);
	const [isLoggingIn, setIsLoggingIn] = (0, import_react.useState)(false);
	const [googleContacts, setGoogleContacts] = (0, import_react.useState)([]);
	const [syncingId, setSyncingId] = (0, import_react.useState)(null);
	const [toast, setToast] = (0, import_react.useState)(null);
	const [errorToast, setErrorToast] = (0, import_react.useState)(null);
	const [emailTarget, setEmailTarget] = (0, import_react.useState)(null);
	const [emailSubject, setEmailSubject] = (0, import_react.useState)("");
	const [emailBody, setEmailBody] = (0, import_react.useState)("");
	const [sendingEmail, setSendingEmail] = (0, import_react.useState)(false);
	const [showConfirmSend, setShowConfirmSend] = (0, import_react.useState)(false);
	const [search, setSearch] = (0, import_react.useState)("");
	const [selectedIds, setSelectedIds] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const [isBulkLoading, setIsBulkLoading] = (0, import_react.useState)(false);
	const showToast = (msg) => {
		setToast(msg);
		setTimeout(() => setToast(null), 3500);
	};
	const showError = (msg) => {
		setErrorToast(msg);
		setTimeout(() => setErrorToast(null), 5e3);
	};
	(0, import_react.useEffect)(() => {
		const unsub = initAuth((u, t) => {
			setUser(u);
			setToken(t);
			listGoogleContacts(t).then(setGoogleContacts).catch(() => {});
		}, () => {
			setUser(null);
			setToken(null);
			setGoogleContacts([]);
		});
		return () => unsub();
	}, []);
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
		if (selectedIds.size === 0 || !confirm(`Are you sure you want to delete ${selectedIds.size} users?`)) return;
		setIsBulkLoading(true);
		try {
			if (!(await fetch("/api/users/bulk", {
				method: "DELETE",
				credentials: "include",
				headers: {
					...getAdminAuthHeaders(),
					"Content-Type": "application/json"
				},
				body: JSON.stringify({ ids: Array.from(selectedIds) })
			})).ok) throw new Error("Failed to bulk delete users");
			showToast(`Deleted ${selectedIds.size} users successfully.`);
			setSelectedIds(/* @__PURE__ */ new Set());
			window.location.reload();
		} catch (e) {
			showError(e.message);
		} finally {
			setIsBulkLoading(false);
		}
	};
	const handleConnect = async () => {
		setIsLoggingIn(true);
		try {
			const res = await googleSignIn();
			if (res) {
				setUser(res.user);
				setToken(res.accessToken);
				showToast("Connected to Google Workspace.");
				const contacts = await listGoogleContacts(res.accessToken);
				setGoogleContacts(contacts);
			}
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to connect to Google Workspace";
			showError(msg);
		} finally {
			setIsLoggingIn(false);
		}
	};
	const { data: users = [], isLoading } = useQuery({
		queryKey: ["admin-users"],
		queryFn: async () => {
			const res = await fetch("/api/users", {
				credentials: "include",
				headers: getAdminAuthHeaders()
			});
			if (!res.ok) throw new Error("Failed to fetch users");
			return res.json();
		}
	});
	const handleSyncToContacts = async (u) => {
		if (!token) {
			showError("Please connect to Google Workspace first.");
			return;
		}
		setSyncingId(u.id);
		try {
			const parts = (u.name || "").trim().split(" ");
			const givenName = parts[0] || u.email.split("@")[0];
			const familyName = parts.slice(1).join(" ");
			await createGoogleContact(token, {
				givenName,
				familyName,
				email: u.email,
				organization: "LUXE Boutique Client",
				notes: `Customer registered: ${new Date(u.createdAt).toLocaleDateString()}. Role: ${u.role}`
			});
			showToast(`Synced ${u.name || u.email} to Google Contacts.`);
			const updated = await listGoogleContacts(token);
			setGoogleContacts(updated);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Sync failed.";
			showError(msg);
		} finally {
			setSyncingId(null);
		}
	};
	const openEmailModal = (u) => {
		setEmailTarget(u);
		setEmailSubject(`A Personal Note from LUXE Boutique Concierge`);
		setEmailBody(`<p>Dear ${u.name || "Valued Client"},</p><p>We are delighted to connect with you regarding your LUXE Boutique experience.</p><p>Warm regards,<br/><strong>LUXE Boutique Concierge</strong></p>`);
	};
	const handleSendEmail = async () => {
		if (!token || !emailTarget) return;
		setSendingEmail(true);
		try {
			await sendGmailMessage(token, {
				to: emailTarget.email,
				subject: emailSubject,
				bodyHtml: emailBody
			});
			showToast(`Email sent to ${emailTarget.email} via Gmail.`);
			setShowConfirmSend(false);
			setEmailTarget(null);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to send email.";
			showError(msg);
		} finally {
			setSendingEmail(false);
		}
	};
	const filteredUsers = users.filter((u) => {
		const term = search.toLowerCase();
		return u.name && u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term) || u.role.toLowerCase().includes(term);
	});
	const regularUsers = users.filter((u) => u.role !== "BUSINESS" && u.role !== "BUSINESS_OWNER" && u.role !== "PLATFORM_ADMIN");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "main",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex-1 ml-0 p-4 sm:p-6 max-w-[1280px] mx-auto font-[Manrope]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-3xl sm:text-5xl font-serif font-bold text-black mb-2",
						children: "Customers"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[#45464d] max-w-md text-sm",
						children: "Manage client accounts, synchronize with Google Contacts, and provide 1-on-1 concierge via Gmail."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							href: "/channels/google-workspace",
							className: "px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWorkspacePremium, { className: "text-sm" }), "Google Workspace Hub"]
						}), !token ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: handleConnect,
							disabled: isLoggingIn,
							className: "px-4 py-2.5 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-xs font-semibold rounded-lg shadow-xs transition-colors flex items-center gap-2 disabled:opacity-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
								className: "w-3.5 h-3.5",
								viewBox: "0 0 48 48",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										fill: "#EA4335",
										d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										fill: "#4285F4",
										d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										fill: "#FBBC05",
										d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										fill: "#34A853",
										d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
									})
								]
							}), isLoggingIn ? "Connecting..." : "Connect Google"]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs text-emerald-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-emerald-500 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold truncate max-w-[160px]",
								children: user?.email
							})]
						})]
					})]
				}),
				toast && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-emerald-600 text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: toast })]
				}),
				errorToast && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-6 p-4 bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-red-600 text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: errorToast })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 mb-8",
					children: [
						{
							label: "Total Users",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPeople, {}),
							value: users.length
						},
						{
							label: "Customers",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPerson, {}),
							value: regularUsers.length
						},
						{
							label: "Google Contacts Synced",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContacts, {}),
							value: googleContacts.length
						}
					].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white p-5 sm:p-6 shadow-[0px_4px_20px_rgba(15,23,42,0.05)] border border-slate-100 rounded-xl",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between mb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold text-[10px] sm:text-[11px] tracking-widest uppercase text-[#7c839b]",
								children: m.label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[#006c49] text-xl sm:text-2xl",
								children: m.icon
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[28px] sm:text-[36px] font-serif font-bold text-black",
							children: m.value
						})]
					}, m.label))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mb-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative max-w-md w-full",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSearch, { className: "absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							placeholder: "Search customers...",
							value: search,
							onChange: (e) => setSearch(e.target.value),
							className: "w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-black focus:outline-none focus:border-[#006c49]"
						})]
					})
				}),
				selectedIds.size > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-4 p-3 bg-white border border-[#006c49]/20 rounded-lg shadow-sm flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-sm font-semibold text-[#006c49]",
						children: [
							selectedIds.size,
							" user",
							selectedIds.size > 1 ? "s" : "",
							" selected"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: handleBulkDelete,
							disabled: isBulkLoading,
							className: "px-3 py-1.5 text-xs font-semibold bg-red-50 text-red-600 hover:bg-red-100 rounded-md transition-colors",
							children: "Delete Selected"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white shadow-[0px_4px_20px_rgba(15,23,42,0.05)] border border-slate-100 rounded-xl overflow-hidden",
					children: [isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-16 text-center text-[#7c839b]",
						children: "Loading users..."
					}) : filteredUsers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-16 text-center text-[#7c839b]",
						children: "No matching users found."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left border-collapse min-w-[900px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-slate-50 border-b border-slate-100",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-6 py-4 w-12 text-center",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: filteredUsers.length > 0 && selectedIds.size === filteredUsers.length,
										onChange: () => toggleAll(filteredUsers.map((u) => u.id)),
										className: "w-4 h-4 text-[#006c49] border-gray-300 rounded focus:ring-[#006c49]"
									})
								}), [
									"NAME",
									"EMAIL",
									"ROLE",
									"GOOGLE CONTACTS",
									"ACTIONS"
								].map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-6 py-4 font-bold text-[11px] tracking-widest uppercase text-[#7c839b]",
									children: h
								}, h))] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-50",
								children: filteredUsers.map((u) => {
									const isSynced = googleContacts.some((gc) => gc.emailAddresses?.some((e) => e.value.toLowerCase() === u.email.toLowerCase()));
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-slate-50/50 transition-colors",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-6 py-4 text-center",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: selectedIds.has(u.id),
													onChange: () => toggleSelection(u.id),
													className: "w-4 h-4 text-[#006c49] border-gray-300 rounded focus:ring-[#006c49]"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-6 py-4",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-sm text-slate-600",
														children: getInitials(u.name, u.email)
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-serif text-sm font-semibold text-black block",
														children: u.name ?? "—"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-[11px] text-slate-400",
														children: ["Joined ", formatDate(u.createdAt)]
													})] })]
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-6 py-4 text-[#45464d] text-sm",
												children: u.email
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-6 py-4",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `px-2 py-1 rounded text-xs font-bold ${u.role === "BUSINESS" || u.role === "BUSINESS_OWNER" ? "bg-[#dce9ff] text-[#003399]" : "bg-slate-100 text-slate-600"}`,
													children: u.role
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-6 py-4",
												children: isSynced ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-emerald-500" }), "Synced"]
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-slate-400" }), "Not Synced"]
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-6 py-4",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: () => handleSyncToContacts(u),
														disabled: syncingId === u.id || !token,
														className: "px-3 py-1 bg-white border border-slate-200 hover:border-[#006c49] text-slate-700 hover:text-[#006c49] text-xs font-semibold rounded-md transition-colors disabled:opacity-50 flex items-center gap-1",
														title: "Sync contact into Google Contacts",
														children: [syncingId === u.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: "text-xs animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-xs" }), syncingId === u.id ? "Syncing..." : isSynced ? "Re-sync" : "Sync Contact"]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: () => openEmailModal(u),
														disabled: !token,
														className: "px-3 py-1 bg-[#006c49]/10 hover:bg-[#006c49]/20 text-[#006c49] text-xs font-semibold rounded-md transition-colors flex items-center gap-1 disabled:opacity-50",
														title: "Send Concierge Email via Gmail",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMail, { className: "text-xs" }), "Gmail Concierge"]
													})]
												})
											})
										]
									}, u.id);
								})
							})]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-6 border-t border-slate-50 font-bold text-[11px] tracking-widest text-[#45464d] uppercase",
						children: [
							"Showing ",
							filteredUsers.length,
							" user",
							filteredUsers.length !== 1 ? "s" : ""
						]
					})]
				}),
				emailTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 font-[Manrope]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-100",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between mb-4 pb-3 border-b border-slate-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMail, { className: "text-[#006c49]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-serif font-bold text-lg text-black",
									children: "Gmail VIP Concierge"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setEmailTarget(null),
								className: "text-slate-400 hover:text-black text-xl",
								children: "✕"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-bold uppercase text-slate-500 mb-1",
									children: "To"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									disabled: true,
									value: `${emailTarget.name || "Client"} <${emailTarget.email}>`,
									className: "w-full px-3 py-2 bg-slate-50 border rounded-lg text-sm text-slate-700"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-bold uppercase text-slate-500 mb-1",
									children: "Subject"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: emailSubject,
									onChange: (e) => setEmailSubject(e.target.value),
									className: "w-full px-3 py-2 border rounded-lg text-sm text-black focus:border-[#006c49] focus:outline-none"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-bold uppercase text-slate-500 mb-1",
									children: "HTML Body"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: 6,
									value: emailBody,
									onChange: (e) => setEmailBody(e.target.value),
									className: "w-full px-3 py-2 border rounded-lg text-sm font-mono text-black focus:border-[#006c49] focus:outline-none"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-end gap-3 pt-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setEmailTarget(null),
										className: "px-4 py-2 border rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50",
										children: "Cancel"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setShowConfirmSend(true),
										className: "px-5 py-2 bg-[#006c49] text-white rounded-lg text-xs font-semibold hover:bg-[#005237] flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSend, { className: "text-sm" }), "Send via Gmail"]
									})]
								})
							]
						})]
					})
				}),
				showConfirmSend && emailTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 font-[Manrope]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 mb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-[#006c49]",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOutgoingMail, { className: "text-lg" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-serif font-bold text-lg text-black",
								children: "Confirm Dispatch"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-500",
								children: [
									"Send email directly from ",
									user?.email,
									" to ",
									emailTarget.email,
									"?"
								]
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-3 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setShowConfirmSend(false),
								className: "px-4 py-2 border rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50",
								children: "Back"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: handleSendEmail,
								disabled: sendingEmail,
								className: "px-5 py-2 bg-[#006c49] text-white rounded-lg text-xs font-semibold hover:bg-[#005237]",
								children: sendingEmail ? "Sending..." : "Yes, Send Email"
							})]
						})]
					})
				})
			]
		})
	});
}
export { AdminCustomersPage as default };

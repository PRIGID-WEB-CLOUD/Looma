import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { A as MdBlock, Cn as MdPersonAdd, Ct as MdGroupAdd, D as MdAutorenew, En as MdPersonRemove, Ir as require_react, Jn as MdSend, O as MdBadge, R as MdCheck, St as MdGroup, Tn as MdPersonOutline, U as MdClose, V as MdCheckCircle, Wn as MdSchedule, Y as MdContentCopy, Zn as MdShield, _ as MdAdminPanelSettings, at as MdEditNote, br as MdVisibility, bt as MdForwardToInbox, ct as MdError, en as MdMarkEmailRead, it as MdEdit, wn as MdPersonOff } from "./vendor-icons-Ysi-2o-0.js";
import { b as require_jsx_runtime, n as useQuery, t as useMutation, y as useQueryClient } from "./vendor-query-BE3HGkK0.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { t as getAdminAuthHeaders } from "./index-ClQ3VOks.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminTeamPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var ROLES = [
	"Owner",
	"Business",
	"Editor",
	"Viewer"
];
var ROLE_META = {
	Owner: {
		color: "text-[#b45309]",
		bg: "bg-amber-50 border-amber-200",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShield, {}),
		desc: "Full access — billing, team, and all settings."
	},
	Business: {
		color: "text-[#006c49]",
		bg: "bg-[#e6f7f1] border-[#c3eed8]",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdminPanelSettings, {}),
		desc: "Manage products, orders, customers, and channels."
	},
	Editor: {
		color: "text-[#1d4ed8]",
		bg: "bg-blue-50 border-blue-200",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEditNote, {}),
		desc: "Create and edit catalog, blog, and newsletters."
	},
	Viewer: {
		color: "text-[#7c839b]",
		bg: "bg-[#f0f2ff] border-[#c6c6cd]",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVisibility, {}),
		desc: "Read-only access to all business sections."
	}
};
var STATUS_META = {
	active: {
		label: "Active",
		color: "text-[#006c49]",
		bg: "bg-[#e6f7f1]",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, {})
	},
	pending: {
		label: "Pending",
		color: "text-amber-700",
		bg: "bg-amber-50",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSchedule, {})
	},
	disabled: {
		label: "Disabled",
		color: "text-[#7c839b]",
		bg: "bg-[#f0f2ff]",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdBlock, {})
	}
};
function getInitials(name, email) {
	if (name?.trim()) {
		const p = name.trim().split(" ");
		return p.length >= 2 ? (p[0][0] + p[p.length - 1][0]).toUpperCase() : p[0].slice(0, 2).toUpperCase();
	}
	return email.slice(0, 2).toUpperCase();
}
function timeAgo(iso) {
	const diff = Date.now() - new Date(iso).getTime();
	const mins = Math.floor(diff / 6e4);
	if (mins < 1) return "just now";
	if (mins < 60) return `${mins}m ago`;
	const hrs = Math.floor(mins / 60);
	if (hrs < 24) return `${hrs}h ago`;
	const days = Math.floor(hrs / 24);
	if (days < 30) return `${days}d ago`;
	return new Date(iso).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric"
	});
}
function AvatarCircle({ name, email, size = "md" }) {
	const initials = getInitials(name, email);
	const hash = Array.from(email).reduce((a, c) => a + c.charCodeAt(0), 0);
	const palettes = [
		"bg-emerald-700 text-white",
		"bg-blue-700 text-white",
		"bg-violet-700 text-white",
		"bg-rose-600 text-white",
		"bg-amber-600 text-white",
		"bg-cyan-700 text-white"
	];
	const cls = palettes[hash % palettes.length];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `${size === "sm" ? "w-8 h-8 text-[11px]" : size === "lg" ? "w-14 h-14 text-lg" : "w-10 h-10 text-sm"} ${cls} rounded-full flex items-center justify-center font-bold shrink-0 select-none`,
		children: initials
	});
}
function AdminTeamPage() {
	const qc = useQueryClient();
	const [showInvite, setShowInvite] = (0, import_react.useState)(false);
	const [inviteEmail, setInviteEmail] = (0, import_react.useState)("");
	const [inviteName, setInviteName] = (0, import_react.useState)("");
	const [inviteRole, setInviteRole] = (0, import_react.useState)("Editor");
	const [inviteError, setInviteError] = (0, import_react.useState)(null);
	const [newLink, setNewLink] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [editingId, setEditingId] = (0, import_react.useState)(null);
	const [editRole, setEditRole] = (0, import_react.useState)("Editor");
	const [removeId, setRemoveId] = (0, import_react.useState)(null);
	const [toast, setToast] = (0, import_react.useState)(null);
	const showToast = (msg) => {
		setToast(msg);
		setTimeout(() => setToast(null), 3500);
	};
	const { data: members = [], isLoading } = useQuery({
		queryKey: ["team"],
		queryFn: async () => {
			const r = await fetch("/api/team", {
				credentials: "include",
				headers: getAdminAuthHeaders()
			});
			if (!r.ok) throw new Error("Failed");
			return (await r.json()).map((m) => ({
				...m,
				role: m.role === "Admin" || m.role === "Seller" ? "Business" : m.role
			}));
		}
	});
	const inviteMut = useMutation({
		mutationFn: async () => {
			const r = await fetch("/api/team/invite", {
				method: "POST",
				credentials: "include",
				headers: {
					...getAdminAuthHeaders(),
					"Content-Type": "application/json"
				},
				body: JSON.stringify({
					email: inviteEmail,
					name: inviteName || void 0,
					role: inviteRole
				})
			});
			if (!r.ok) {
				const d = await r.json();
				throw new Error(d.error ?? "Failed");
			}
			return r.json();
		},
		onSuccess: (data) => {
			qc.invalidateQueries({ queryKey: ["team"] });
			setNewLink(data.inviteLink);
			setInviteEmail("");
			setInviteName("");
			setInviteRole("Editor");
			setInviteError(null);
		},
		onError: (e) => setInviteError(e.message)
	});
	const updateMut = useMutation({
		mutationFn: async ({ id, role }) => {
			const r = await fetch(`/api/team/${id}`, {
				method: "PUT",
				credentials: "include",
				headers: {
					...getAdminAuthHeaders(),
					"Content-Type": "application/json"
				},
				body: JSON.stringify({ role })
			});
			if (!r.ok) throw new Error("Failed");
			return r.json();
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ["team"] });
			setEditingId(null);
			showToast("Role updated.");
		}
	});
	const statusMut = useMutation({
		mutationFn: async ({ id, status }) => {
			const r = await fetch(`/api/team/${id}`, {
				method: "PUT",
				credentials: "include",
				headers: {
					...getAdminAuthHeaders(),
					"Content-Type": "application/json"
				},
				body: JSON.stringify({ status })
			});
			if (!r.ok) throw new Error("Failed");
			return r.json();
		},
		onSuccess: (_, { status }) => {
			qc.invalidateQueries({ queryKey: ["team"] });
			showToast(status === "disabled" ? "Member disabled." : "Member re-enabled.");
		}
	});
	const removeMut = useMutation({
		mutationFn: async (id) => {
			if (!(await fetch(`/api/team/${id}`, {
				method: "DELETE",
				credentials: "include",
				headers: getAdminAuthHeaders()
			})).ok) throw new Error("Failed");
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ["team"] });
			setRemoveId(null);
			showToast("Member removed.");
		}
	});
	const resendMut = useMutation({
		mutationFn: async (id) => {
			const r = await fetch(`/api/team/${id}/resend`, {
				method: "POST",
				credentials: "include",
				headers: getAdminAuthHeaders()
			});
			if (!r.ok) throw new Error("Failed");
			return r.json();
		},
		onSuccess: (data) => {
			qc.invalidateQueries({ queryKey: ["team"] });
			setNewLink(data.inviteLink);
			setShowInvite(true);
			showToast("Invite link refreshed — copy the link below.");
		}
	});
	const copyLink = async (link) => {
		await navigator.clipboard.writeText(window.location.origin + link);
		setCopied(true);
		setTimeout(() => setCopied(false), 2e3);
	};
	const active = members.filter((m) => m.status === "active").length;
	const pending = members.filter((m) => m.status === "pending").length;
	const roleCount = (r) => members.filter((m) => m.role === r).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		sidebar: "main",
		children: [
			toast && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed bottom-6 right-6 z-[100] bg-black text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 font-[Manrope] text-sm font-bold animate-in slide-in-from-bottom-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-[#6cf8bb] text-base" }), toast]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-4 sm:p-8 bg-[#f8f9ff] min-h-screen",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-[32px] font-serif font-semibold text-black leading-tight",
							children: "Team"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-[Manrope] text-[#7c839b] mt-1",
							children: "Invite staff, assign roles, and manage business access."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => {
								setShowInvite(true);
								setNewLink(null);
							},
							className: "flex items-center gap-2 px-6 py-3 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-all rounded-lg shadow",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPersonAdd, { className: "text-sm" }), "Invite Member"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8",
						children: [
							{
								label: "Total Members",
								value: members.length,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdGroup, {}),
								color: "text-black"
							},
							{
								label: "Active",
								value: active,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, {}),
								color: "text-[#006c49]"
							},
							{
								label: "Pending Invite",
								value: pending,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSchedule, {}),
								color: "text-amber-600"
							},
							{
								label: "Roles Assigned",
								value: new Set(members.map((m) => m.role)).size,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdBadge, {}),
								color: "text-[#1d4ed8]"
							}
						].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] p-5 flex items-center gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 bg-[#f0f2ff] rounded-xl flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `text-lg ${s.color}`,
									children: s.icon
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[28px] font-serif font-bold text-black leading-none",
								children: s.value
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mt-1",
								children: s.label
							})] })]
						}, s.label))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8",
						children: ROLES.map((r) => {
							const m = ROLE_META[r];
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `bg-white border rounded-xl p-4 flex gap-3 shadow-[0px_2px_8px_rgba(15,23,42,0.04)]`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${m.bg}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `text-sm ${m.color}`,
										children: m.icon
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 mb-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-xs font-[Manrope] font-bold ${m.color}`,
										children: r
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[9px] font-[Manrope] font-bold text-[#7c839b] bg-[#f0f2ff] px-1.5 py-0.5 rounded-full",
										children: roleCount(r)
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-[Manrope] text-[#7c839b] leading-snug",
									children: m.desc
								})] })]
							}, r);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-xl shadow-[0px_4px_20px_rgba(15,23,42,0.05)] overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "px-8 py-5 border-b border-[#e5eeff] flex items-center justify-between",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-serif font-semibold text-[18px]",
								children: ["Staff Members", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "ml-2 text-sm text-[#7c839b] font-[Manrope] font-normal",
									children: [
										"(",
										members.length,
										")"
									]
								})]
							})
						}), isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-20 flex items-center justify-center gap-3 text-[#7c839b] font-[Manrope]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "animate-spin text-xl" }), " Loading team…"]
						}) : members.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-24 flex flex-col items-center justify-center gap-4 text-center",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-16 h-16 bg-[#f0f2ff] rounded-2xl flex items-center justify-center",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdGroupAdd, { className: "text-3xl text-[#7c839b]" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-serif text-[20px] font-semibold mb-1",
									children: "No team members yet"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-[Manrope] text-[#7c839b] max-w-sm",
									children: "Invite your first staff member to start collaborating on LUXE BOUTIQUE."
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => {
										setShowInvite(true);
										setNewLink(null);
									},
									className: "mt-2 px-6 py-2.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase hover:bg-[#006c49] transition-all rounded-lg flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPersonAdd, { className: "text-sm" }), "Send First Invite"]
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto scrollbar-hide",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-[900px] divide-y divide-[#f0f2ff]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-12 gap-4 px-8 py-3 bg-[#f8f9ff]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "col-span-4 text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
											children: "Member"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "col-span-2 text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
											children: "Role"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "col-span-2 text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
											children: "Status"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "col-span-2 text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
											children: "Last Active"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "col-span-2 text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
											children: "Actions"
										})
									]
								}), members.map((m) => {
									const roleMeta = ROLE_META[m.role] ?? ROLE_META.Viewer;
									const statusMeta = STATUS_META[m.status] ?? STATUS_META.pending;
									const isEditing = editingId === m.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `grid grid-cols-12 gap-4 px-8 py-4 items-center hover:bg-[#fafbff] transition-colors ${m.status === "disabled" ? "opacity-60" : ""}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "col-span-4 flex items-center gap-3 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarCircle, {
													name: m.name,
													email: m.email
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-[Manrope] font-bold text-sm text-black truncate",
															children: m.name ?? "—"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-[Manrope] text-xs text-[#7c839b] truncate",
															children: m.email
														}),
														m.invitedBy && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-[10px] font-[Manrope] text-[#c6c6cd] mt-0.5",
															children: ["Invited by ", m.invitedBy]
														})
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "col-span-2",
												children: isEditing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
													value: editRole,
													onChange: (e) => setEditRole(e.target.value),
													className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-2 py-1.5 text-xs font-[Manrope] font-bold outline-none focus:border-black",
													children: ROLES.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: r,
														children: r
													}, r))
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-[Manrope] font-bold ${roleMeta.bg} ${roleMeta.color}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[11px]",
														children: roleMeta.icon
													}), m.role]
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "col-span-2",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-[Manrope] font-bold ${statusMeta.bg} ${statusMeta.color}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[11px]",
														children: statusMeta.icon
													}), statusMeta.label]
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "col-span-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] text-[#7c839b]",
													children: m.lastLoginAt ? timeAgo(m.lastLoginAt) : m.status === "pending" ? "Not joined" : "Never"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[10px] font-[Manrope] text-[#c6c6cd] mt-0.5",
													children: ["Joined ", timeAgo(m.createdAt)]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "col-span-2 flex items-center gap-1 flex-wrap",
												children: isEditing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: () => updateMut.mutate({
														id: m.id,
														role: editRole
													}),
													disabled: updateMut.isPending,
													className: "px-3 py-1.5 bg-black text-white text-[10px] font-[Manrope] font-bold uppercase tracking-widest rounded-lg hover:bg-[#006c49] transition-all disabled:opacity-60 flex items-center gap-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-[11px]" }), " Save"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => setEditingId(null),
													className: "px-3 py-1.5 border border-[#c6c6cd] text-[10px] font-[Manrope] font-bold uppercase tracking-widest rounded-lg hover:bg-[#f0f2ff] transition-all",
													children: "Cancel"
												})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => {
															setEditingId(m.id);
															setEditRole(m.role);
														},
														title: "Change role",
														className: "w-8 h-8 rounded-lg hover:bg-[#f0f2ff] flex items-center justify-center text-[#7c839b] hover:text-black transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEdit, { className: "text-sm" })
													}),
													m.status === "pending" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => resendMut.mutate(m.id),
														disabled: resendMut.isPending,
														title: "Resend invite",
														className: "w-8 h-8 rounded-lg hover:bg-[#f0f2ff] flex items-center justify-center text-[#7c839b] hover:text-[#006c49] transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdForwardToInbox, { className: `text-sm ${resendMut.isPending ? "animate-spin" : ""}` })
													}),
													m.status === "active" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => statusMut.mutate({
															id: m.id,
															status: "disabled"
														}),
														title: "Disable member",
														className: "w-8 h-8 rounded-lg hover:bg-amber-50 flex items-center justify-center text-[#7c839b] hover:text-amber-600 transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPersonOff, { className: "text-sm" })
													}),
													m.status === "disabled" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => statusMut.mutate({
															id: m.id,
															status: "active"
														}),
														title: "Re-enable member",
														className: "w-8 h-8 rounded-lg hover:bg-[#e6f7f1] flex items-center justify-center text-[#7c839b] hover:text-[#006c49] transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPersonOutline, { className: "text-sm" })
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => setRemoveId(m.id),
														title: "Remove member",
														className: "w-8 h-8 rounded-lg hover:bg-red-50 flex items-center justify-center text-[#7c839b] hover:text-red-500 transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPersonRemove, { className: "text-sm" })
													})
												] })
											})
										]
									}, m.id);
								})]
							})
						})]
					})
				]
			}),
			showInvite && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl shadow-[0_24px_80px_rgba(15,23,42,0.2)] w-full max-w-lg overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-8 py-6 border-b border-[#e5eeff] flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-serif text-[22px] font-semibold",
							children: "Invite Team Member"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
							children: "They'll receive a link to join the seller portal."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => {
								setShowInvite(false);
								setNewLink(null);
								setInviteError(null);
							},
							className: "w-9 h-9 rounded-full hover:bg-[#f0f2ff] flex items-center justify-center text-[#7c839b] hover:text-black transition-colors",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-xl" })
						})]
					}), newLink ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-8 space-y-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col items-center gap-4 py-4 text-center",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-16 h-16 rounded-2xl flex items-center justify-center bg-[#e6f7f1]",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMarkEmailRead, { className: "text-3xl text-[#006c49]" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-serif text-[20px] font-semibold mb-1",
									children: "Invite Created!"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-[Manrope] text-[#7c839b]",
									children: "An invitation link has been generated for the team member."
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-[#f8f9ff] border border-[#e5eeff] rounded-xl p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b] mb-2",
									children: "Invite Link"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("code", {
										className: "flex-1 text-xs font-mono text-[#006c49] break-all",
										children: [window.location.origin, newLink]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => copyLink(newLink),
										className: `shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-[Manrope] font-bold uppercase tracking-widest transition-all flex items-center gap-1 ${copied ? "bg-[#006c49] text-white" : "border border-[#c6c6cd] hover:bg-[#f0f2ff]"}`,
										children: [copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheck, { className: "text-sm" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContentCopy, { className: "text-sm" }), copied ? "Copied!" : "Copy"]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-[Manrope] text-[#7c839b] text-center",
								children: "Link expires in 7 days. Once accepted, the member's status will change to Active."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => {
										setNewLink(null);
									},
									className: "flex-1 py-2.5 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-[#f0f2ff] transition-all",
									children: "Invite Another"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => {
										setShowInvite(false);
										setNewLink(null);
									},
									className: "flex-1 py-2.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-[#006c49] transition-all",
									children: "Done"
								})]
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-8 space-y-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
								children: ["Email Address ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-red-500",
									children: "*"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "email",
								value: inviteEmail,
								onChange: (e) => {
									setInviteEmail(e.target.value);
									setInviteError(null);
								},
								placeholder: "staff@yourboutique.com",
								className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-3 font-[Manrope] text-sm outline-none focus:border-black transition-colors"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
								children: "Full Name"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: inviteName,
								onChange: (e) => setInviteName(e.target.value),
								placeholder: "Alex Johnson (optional)",
								className: "w-full bg-[#f8f9ff] border border-[#c6c6cd] rounded-lg px-4 py-3 font-[Manrope] text-sm outline-none focus:border-black transition-colors"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
								children: "Role"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-2",
								children: ROLES.map((r) => {
									const m = ROLE_META[r];
									const isSelected = inviteRole === r;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setInviteRole(r),
										className: `flex items-start gap-3 p-3 rounded-xl border-2 transition-all text-left ${isSelected ? "border-black bg-black text-white" : "border-[#e5eeff] hover:border-[#c6c6cd] bg-white"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `text-sm shrink-0 mt-0.5 ${isSelected ? "text-white" : m.color}`,
											children: m.icon
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `text-xs font-[Manrope] font-bold ${isSelected ? "text-white" : "text-black"}`,
											children: r
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `text-[10px] font-[Manrope] leading-snug mt-0.5 ${isSelected ? "text-white/70" : "text-[#7c839b]"}`,
											children: m.desc
										})] })]
									}, r);
								})
							})] }),
							inviteError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 bg-red-50 border border-red-100 rounded-lg flex items-center gap-2 text-sm font-[Manrope] text-red-600",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-base shrink-0" }), inviteError]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-3 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => {
										setShowInvite(false);
										setInviteError(null);
									},
									className: "flex-1 py-3 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-[#f0f2ff] transition-all",
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => inviteMut.mutate(),
									disabled: !inviteEmail.trim() || inviteMut.isPending,
									className: "flex-1 py-3 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-[#006c49] transition-all disabled:opacity-60 flex items-center justify-center gap-2",
									children: inviteMut.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-sm animate-spin" }), " Sending…"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSend, { className: "text-sm" }), " Send Invite"] })
								})]
							})
						]
					})]
				})
			}),
			removeId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl shadow-[0_24px_80px_rgba(15,23,42,0.2)] w-full max-w-sm p-8 text-center space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center mx-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPersonRemove, { className: "text-red-500 text-2xl" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-serif text-[20px] font-semibold mb-1",
							children: "Remove Member?"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm font-[Manrope] text-[#7c839b]",
							children: [
								"This will permanently remove ",
								members.find((m) => m.id === removeId)?.email,
								" from the team. They'll lose all business access immediately."
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-3 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setRemoveId(null),
								className: "flex-1 py-2.5 border border-[#c6c6cd] font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-[#f0f2ff] transition-all",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => removeMut.mutate(removeId),
								disabled: removeMut.isPending,
								className: "flex-1 py-2.5 bg-red-600 text-white font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-lg hover:bg-red-700 transition-all disabled:opacity-60 flex items-center justify-center gap-2",
								children: removeMut.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAutorenew, { className: "text-sm animate-spin" }), " Removing…"] }) : "Remove"
							})]
						})
					]
				})
			})
		]
	});
}
export { AdminTeamPage as default };

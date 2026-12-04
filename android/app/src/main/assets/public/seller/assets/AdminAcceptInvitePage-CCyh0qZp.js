import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Ir as require_react } from "./vendor-icons-Ysi-2o-0.js";
import { o as useLocation } from "./vendor-react-B2HafUQq.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminAcceptInvitePage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var ROLE_COLOR = {
	Owner: "text-[#b45309] bg-amber-50 border-amber-200",
	Admin: "text-[#006c49] bg-[#e6f7f1] border-[#c3eed8]",
	Editor: "text-[#1d4ed8] bg-blue-50 border-blue-200",
	Viewer: "text-[#7c839b] bg-[#f0f2ff] border-[#c6c6cd]"
};
var ROLE_ICON = {
	Owner: "shield_person",
	Admin: "admin_panel_settings",
	Editor: "edit_note",
	Viewer: "visibility"
};
function getToken() {
	return new URLSearchParams(window.location.search).get("token") ?? "";
}
function AdminAcceptInvitePage() {
	const [, navigate] = useLocation();
	const [stage, setStage] = (0, import_react.useState)({ type: "loading" });
	const [displayName, setDisplayName] = (0, import_react.useState)("");
	const [nameError, setNameError] = (0, import_react.useState)(null);
	const [brandName, setBrandName] = (0, import_react.useState)("Seller Portal");
	const token = getToken();
	(0, import_react.useEffect)(() => {
		fetch("/api/store/branding", { credentials: "include" }).then((r) => r.ok ? r.json() : null).then((data) => {
			if (data?.store_name) setBrandName(data.store_name);
		}).catch(() => {});
	}, []);
	(0, import_react.useEffect)(() => {
		if (!token) {
			setStage({
				type: "invalid",
				message: "No invite token found in this link."
			});
			return;
		}
		fetch(`/api/team/accept?token=${encodeURIComponent(token)}`).then(async (r) => {
			const d = await r.json();
			if (r.status === 409) return setStage({
				type: "already_accepted",
				email: d.email ?? ""
			});
			if (r.status === 410) return setStage({ type: "expired" });
			if (!r.ok) return setStage({
				type: "invalid",
				message: d.error ?? "Invalid invite link."
			});
			setDisplayName(d.name ?? "");
			setStage({
				type: "ready",
				info: d
			});
		}).catch(() => setStage({
			type: "invalid",
			message: "Could not reach the server. Please try again."
		}));
	}, [token]);
	const accept = async () => {
		if (stage.type !== "ready") return;
		if (!displayName.trim()) {
			setNameError("Please enter your name to continue.");
			return;
		}
		setNameError(null);
		setStage({ type: "accepting" });
		const r = await fetch("/api/team/accept", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				token,
				name: displayName.trim()
			})
		});
		const d = await r.json();
		if (!r.ok) {
			setStage({
				type: "invalid",
				message: d.error ?? "Something went wrong."
			});
			return;
		}
		setStage({
			type: "done",
			email: d.email,
			role: d.role
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-[#0a0f0d] flex flex-col items-center justify-center p-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-10 flex items-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-8 h-8 bg-[#006c49] rounded flex items-center justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-white text-base",
						children: "storefront"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-white font-[Manrope] font-bold text-sm tracking-[0.25em] uppercase",
					children: brandName
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "w-full max-w-md",
				children: [
					stage.type === "loading" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.4)] p-10 flex flex-col items-center gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-4xl text-[#c6c6cd] animate-spin",
							children: "autorenew"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-[Manrope] text-[#7c839b] text-sm",
							children: "Validating your invite…"
						})]
					}),
					stage.type === "invalid" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.4)] p-10 flex flex-col items-center gap-5 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-3xl text-red-500",
									children: "link_off"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-serif text-[22px] font-semibold mb-2",
								children: "Invalid Link"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-[Manrope] text-[#7c839b] leading-relaxed",
								children: stage.message
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-[Manrope] text-[#c6c6cd]",
								children: "Ask your admin to resend the invitation from the Team page."
							})
						]
					}),
					stage.type === "expired" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.4)] p-10 flex flex-col items-center gap-5 text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-3xl text-amber-500",
								children: "schedule"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-serif text-[22px] font-semibold mb-2",
							children: "Invite Expired"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-[Manrope] text-[#7c839b] leading-relaxed",
							children: "This invite link has expired (links are valid for 7 days). Ask your admin to resend it from the Team page."
						})] })]
					}),
					stage.type === "already_accepted" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.4)] p-10 flex flex-col items-center gap-5 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-16 h-16 rounded-2xl bg-[#e6f7f1] flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-3xl text-[#006c49]",
									children: "verified"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-serif text-[22px] font-semibold mb-2",
								children: "Already Joined"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-[Manrope] text-[#7c839b] leading-relaxed",
								children: "This invitation has already been accepted. Sign in to access the seller portal."
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => navigate("/login"),
								className: "w-full py-3 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-xl hover:bg-[#006c49] transition-all",
								children: "Go to Sign In"
							})
						]
					}),
					(stage.type === "ready" || stage.type === "accepting") && (() => {
						const info = stage.type === "ready" ? stage.info : null;
						if (!info && stage.type !== "accepting") return null;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.4)] overflow-hidden",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-[#080e0b] px-8 py-5 text-center",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-[Manrope] font-bold text-[#7c839b] uppercase tracking-widest mb-1",
									children: "Seller Portal Invitation"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-white font-serif text-[22px] font-semibold",
									children: "You're invited to join the team"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-8 space-y-6",
								children: [
									info && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col items-center gap-3 py-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-[Manrope] font-bold ${ROLE_COLOR[info.role] ?? ROLE_COLOR.Viewer}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-base",
												children: ROLE_ICON[info.role] ?? "badge"
											}), info.role]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-center",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-[Manrope] text-[#45464d]",
												children: info.invitedBy ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
														className: "text-black",
														children: info.invitedBy
													}),
													" has invited ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
														className: "text-black",
														children: info.email
													})
												] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: ["Invitation for ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
													className: "text-black",
													children: info.email
												})] })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs font-[Manrope] text-[#7c839b] mt-0.5",
												children: [
													"to the ",
													brandName,
													" workspace."
												]
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "border-t border-[#f0f2ff] pt-5 space-y-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#45464d] block mb-2",
												children: ["Your Full Name ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-red-500",
													children: "*"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: displayName,
												onChange: (e) => {
													setDisplayName(e.target.value);
													setNameError(null);
												},
												placeholder: "e.g. Sarah Chen",
												className: `w-full bg-[#f8f9ff] border rounded-xl px-4 py-3 font-[Manrope] text-sm outline-none transition-colors ${nameError ? "border-red-400 focus:border-red-500" : "border-[#c6c6cd] focus:border-black"}`,
												disabled: stage.type === "accepting",
												onKeyDown: (e) => e.key === "Enter" && accept()
											}),
											nameError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1.5 text-[11px] font-[Manrope] text-red-600 font-bold",
												children: nameError
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1.5 text-[11px] font-[Manrope] text-[#7c839b]",
												children: "This will appear on your admin profile."
											})
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: accept,
											disabled: stage.type === "accepting",
											className: "w-full py-3.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-xl hover:bg-[#006c49] transition-all disabled:opacity-60 flex items-center justify-center gap-2 shadow-lg",
											children: stage.type === "accepting" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-sm animate-spin",
												children: "autorenew"
											}), " Joining…"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-sm",
												children: "how_to_reg"
											}), " Accept Invitation"] })
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-center text-[10px] font-[Manrope] text-[#c6c6cd] leading-relaxed",
										children: [
											"By accepting, you'll gain ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-[#7c839b]",
												children: info?.role ?? "team"
											}),
											" access to the seller portal. You'll sign in using the OTP method via ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-[#7c839b]",
												children: info?.email ?? "your email"
											}),
											"."
										]
									})
								]
							})]
						});
					})(),
					stage.type === "done" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.4)] p-10 flex flex-col items-center gap-6 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-20 h-20 rounded-2xl bg-[#e6f7f1] flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-4xl text-[#006c49]",
									children: "how_to_reg"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-serif text-[26px] font-semibold mb-2",
								children: "Welcome to the team!"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm font-[Manrope] text-[#7c839b] leading-relaxed",
								children: [
									"Your account has been activated as a ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-black",
										children: stage.role
									}),
									". Sign in using the one-time code sent to ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-black",
										children: stage.email
									}),
									"."
								]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "w-full bg-[#f8f9ff] border border-[#e5eeff] rounded-xl p-4 text-left space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-[#7c839b]",
									children: "How to sign in"
								}), [
									{
										icon: "mail",
										text: `Go to the seller sign-in page`
									},
									{
										icon: "mark_email_read",
										text: `Enter ${stage.email}`
									},
									{
										icon: "pin",
										text: "Enter the 6-digit code from your email"
									}
								].map((s, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-6 h-6 rounded-full bg-[#e6f7f1] flex items-center justify-center shrink-0",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-[12px] text-[#006c49]",
											children: s.icon
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-[Manrope] text-[#45464d]",
										children: s.text
									})]
								}, i))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => navigate("/login"),
								className: "w-full py-3.5 bg-black text-white font-[Manrope] font-bold text-xs tracking-widest uppercase rounded-xl hover:bg-[#006c49] transition-all shadow-lg flex items-center justify-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-sm",
									children: "login"
								}), "Go to Seller Sign In"]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-8 text-[10px] font-[Manrope] text-[#3a4040] tracking-widest uppercase",
				children: [
					"© ",
					(/* @__PURE__ */ new Date()).getFullYear(),
					" ",
					brandName,
					" · Seller Portal"
				]
			})
		]
	});
}
export { AdminAcceptInvitePage as default };

import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Cr as MdVolumeUp, Dn as MdPhone, Et as MdHistory, Gn as MdSearch, Ir as require_react, Jn as MdSend, Pt as MdInfo, Qn as MdShoppingBag, Rn as MdRefresh, Sr as MdVolumeOff, U as MdClose, V as MdCheckCircle, a as SiInstagram, f as SiWhatsapp, n as SiFacebook, nn as MdModeEdit, ot as MdEmail, rn as MdMoreVert, st as MdEmojiEmotions, tt as MdDeleteSweep, x as MdArrowBack, yt as MdForum } from "./vendor-icons-Ysi-2o-0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminChatPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminChatPage() {
	const [messages, setMessages] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [activeThreadId, setActiveThreadId] = (0, import_react.useState)(null);
	const [inputMessage, setInputMessage] = (0, import_react.useState)("");
	const [isInternalNote, setIsInternalNote] = (0, import_react.useState)(false);
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [filterChannel, setFilterChannel] = (0, import_react.useState)("all");
	const [rightSidebarOpen, setRightSidebarOpen] = (0, import_react.useState)(true);
	const [leftSidebarOpen, setLeftSidebarOpen] = (0, import_react.useState)(true);
	const [quickRepliesOpen, setQuickRepliesOpen] = (0, import_react.useState)(false);
	const [soundEnabled, setSoundEnabled] = (0, import_react.useState)(true);
	const [healthStatus, setHealthStatus] = (0, import_react.useState)({
		db: true,
		sse: false
	});
	const [metaConnected, setMetaConnected] = (0, import_react.useState)(null);
	const messagesEndRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const checkStatus = async () => {
			try {
				const [healthRes, metaRes] = await Promise.all([fetch("/api/chat/health"), fetch("/api/channels/meta/status")]);
				setHealthStatus((prev) => ({
					...prev,
					db: healthRes.ok
				}));
				if (metaRes.ok) {
					const metaData = await metaRes.json();
					setMetaConnected(metaData.connected);
				} else setMetaConnected(false);
			} catch (err) {
				console.error("Status check failed:", err);
				setHealthStatus((prev) => ({
					...prev,
					db: false
				}));
				setMetaConnected(false);
			}
		};
		checkStatus();
	}, []);
	const threads = (0, import_react.useMemo)(() => {
		const threadMap = /* @__PURE__ */ new Map();
		messages.forEach((msg) => {
			if (!threadMap.has(msg.threadId)) threadMap.set(msg.threadId, {
				threadId: msg.threadId,
				customerName: msg.customerName,
				lastMessage: msg.text,
				timestamp: msg.timestamp,
				unreadCount: 0,
				channel: msg.channel,
				phone: msg.phone || "N/A",
				email: msg.email || "N/A",
				messages: [],
				ordersCount: Math.floor(Math.random() * 5),
				totalSpend: Math.random() * 500,
				notes: "Regular customer interested in winter collections."
			});
			const thread = threadMap.get(msg.threadId);
			thread.messages.push(msg);
			if (msg.sender === "customer" && msg.status !== "read") thread.unreadCount++;
			if (new Date(msg.timestamp).getTime() > new Date(thread.timestamp).getTime()) {
				thread.lastMessage = msg.text;
				thread.timestamp = msg.timestamp;
			}
		});
		return Array.from(threadMap.values()).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
	}, [messages]);
	const activeThread = (0, import_react.useMemo)(() => {
		return threads.find((t) => t.threadId === activeThreadId) || null;
	}, [threads, activeThreadId]);
	const filteredThreads = (0, import_react.useMemo)(() => {
		return threads.filter((t) => {
			const matchSearch = t.customerName.toLowerCase().includes(searchQuery.toLowerCase()) || t.phone.includes(searchQuery) || t.email.toLowerCase().includes(searchQuery.toLowerCase());
			const matchChannel = filterChannel === "all" || t.channel === filterChannel;
			return matchSearch && matchChannel;
		});
	}, [
		threads,
		searchQuery,
		filterChannel
	]);
	const fetchMessages = async () => {
		try {
			const res = await fetch("/api/chat/messages");
			if (res.ok) {
				const data = await res.json();
				setMessages(data);
			}
		} catch (err) {
			console.error("Error fetching messages:", err);
		} finally {
			setLoading(false);
		}
	};
	(0, import_react.useEffect)(() => {
		fetchMessages();
	}, []);
	(0, import_react.useEffect)(() => {
		let eventSource = null;
		const connectSSE = () => {
			eventSource = new EventSource("/api/events/live");
			eventSource.onopen = () => {
				setHealthStatus((prev) => ({
					...prev,
					sse: true
				}));
			};
			eventSource.onmessage = (event) => {
				try {
					const data = JSON.parse(event.data);
					if (data.type === "new_message") {
						const payload = data.payload;
						if (payload.sender === "system") {
							if (payload.action === "clear-all") {
								setMessages([]);
								setActiveThreadId(null);
							} else if (payload.action === "clear-unread") setMessages((prev) => prev.map((m) => m.threadId === payload.threadId ? {
								...m,
								status: "read"
							} : m));
							else if (payload.action === "delete-thread") {
								setMessages((prev) => prev.filter((m) => m.threadId !== payload.threadId));
								if (activeThreadId === payload.threadId) setActiveThreadId(null);
							} else if (payload.action === "delete-message") setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
							return;
						}
						setMessages((prev) => {
							if (prev.some((m) => m.id === payload.id)) return prev;
							return [...prev, payload].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
						});
						if (soundEnabled && payload.sender === "customer") new Audio("https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3").play().catch(() => {});
					}
				} catch (err) {
					console.error("SSE parse error", err);
				}
			};
			eventSource.onerror = (err) => {
				console.error("SSE connection error", err);
				setHealthStatus((prev) => ({
					...prev,
					sse: false
				}));
				eventSource?.close();
				setTimeout(connectSSE, 5e3);
			};
		};
		connectSSE();
		return () => {
			eventSource?.close();
		};
	}, [soundEnabled, activeThreadId]);
	(0, import_react.useEffect)(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages, activeThreadId]);
	const handleSendMessage = async () => {
		if (!inputMessage.trim() || !activeThread) return;
		const payload = {
			threadId: activeThread.threadId,
			text: inputMessage,
			channel: activeThread.channel,
			customerName: activeThread.customerName,
			phone: activeThread.phone,
			email: activeThread.email,
			type: isInternalNote ? "note" : "message"
		};
		try {
			if ((await fetch("/api/chat/messages", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload)
			})).ok) setInputMessage("");
		} catch (err) {
			console.error("Error sending message:", err);
		}
	};
	const handleClearUnread = async (threadId) => {
		try {
			await fetch(`/api/chat/threads/${threadId}/clear-unread`, { method: "POST" });
		} catch (err) {
			console.error("Error clearing unread:", err);
		}
	};
	const handleSelectThread = (threadId) => {
		setActiveThreadId(threadId);
		handleClearUnread(threadId);
	};
	const handleDeleteThread = async (threadId) => {
		if (!window.confirm("Permanently delete this entire conversation thread?")) return;
		try {
			await fetch(`/api/chat/threads/${threadId}`, { method: "DELETE" });
		} catch (err) {
			console.error("Error deleting thread:", err);
		}
	};
	const handleClearAllMessages = async () => {
		if (!window.confirm("CRITICAL ACTION: This will erase the entire CRM chat history across all channels. Proceed?")) return;
		try {
			await fetch("/api/chat/messages", { method: "DELETE" });
		} catch (err) {
			console.error("Error clearing all messages:", err);
		}
	};
	const handleUpdateCustomerNotes = async (notes) => {
		console.log("Updating customer notes:", notes);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex flex-col h-[calc(100vh-130px)] bg-slate-50/50 rounded-xl border border-slate-100 overflow-hidden",
			id: "crm-chat-app",
			children: metaConnected === false ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 flex flex-col items-center justify-center bg-white p-8 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiFacebook, { className: "text-4xl text-slate-300" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-serif text-2xl font-bold text-[#0b1c30] mb-2",
						children: "Meta Suite Disconnected"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-slate-500 font-[Manrope] text-sm max-w-md mb-8",
						children: "To access your Facebook Messenger, Instagram Direct, and WhatsApp Business communications, please connect your Meta Business Suite account first."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						href: "/seller/channels/meta-business",
						className: "px-6 py-3 bg-[#006c49] text-white rounded-xl font-bold font-[Manrope] text-sm hover:bg-[#005a3c] transition-all shadow-sm",
						children: "Connect Meta Business Suite"
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between px-6 py-4 bg-white border-b border-slate-100 shrink-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-serif text-2xl font-semibold text-[#0b1c30]",
					children: "Omnichannel CRM Inbox"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500 font-[Manrope] mt-1",
					children: "Synchronized WhatsApp Business API, Facebook Messenger, and Instagram Direct Comment Threads"
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 mr-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-100 shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									title: healthStatus.db ? "Database Connected" : "Database Connection Error",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${healthStatus.db ? "bg-emerald-500" : "bg-red-500 animate-pulse"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[9px] font-bold text-slate-500 uppercase tracking-tight",
										children: "DB"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-px h-3 bg-slate-200" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									title: healthStatus.sse ? "Live SSE Active" : "Live SSE Disconnected",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${healthStatus.sse ? "bg-emerald-500" : "bg-red-500 animate-pulse"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[9px] font-bold text-slate-500 uppercase tracking-tight",
										children: "Live"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setSoundEnabled(!soundEnabled),
							className: "p-2 rounded-lg text-slate-500 hover:text-[#006c49] hover:bg-slate-50 border border-slate-100 transition-colors",
							title: soundEnabled ? "Mute notification sounds" : "Unmute notification sounds",
							children: soundEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVolumeUp, { className: "text-base" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVolumeOff, { className: "text-base" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: fetchMessages,
							disabled: loading,
							className: `p-2 rounded-lg text-slate-400 hover:text-[#006c49] hover:bg-slate-50 border border-slate-100 transition-colors ${loading ? "animate-spin" : ""}`,
							title: "Manually sync chat history from server (Background Check)",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: "text-lg" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: handleClearAllMessages,
							className: "p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-100 transition-colors",
							title: "Clear all CRM messages and threads",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDeleteSweep, { className: "text-lg" })
						})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 flex overflow-hidden min-h-0",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `bg-white flex flex-col shrink-0 overflow-hidden transition-all duration-300 ease-in-out border-slate-100 ${leftSidebarOpen ? "w-80 border-r opacity-100" : "w-0 border-r-0 opacity-0 pointer-events-none"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-4 border-b border-slate-100",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSearch, { className: "absolute left-3 top-2.5 text-slate-400 text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										placeholder: "Search chats, numbers...",
										value: searchQuery,
										onChange: (e) => setSearchQuery(e.target.value),
										className: "w-full pl-9 pr-4 py-2 border border-slate-200 focus:border-[#006c49] rounded-lg text-xs outline-none font-[Manrope]"
									})]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 border-b border-slate-100 bg-slate-50/40 space-y-1.5 shrink-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1",
										children: "Filter Communications"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setFilterChannel("all"),
										className: `w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold font-[Manrope] rounded-lg transition-all border ${filterChannel === "all" ? "bg-white text-slate-900 shadow-sm border-slate-200" : "bg-transparent text-slate-500 border-transparent hover:bg-slate-100"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "All Channels" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] text-slate-500 bg-slate-100/80 px-1.5 py-0.5 rounded-full font-bold font-mono",
											children: threads.length
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setFilterChannel("whatsapp"),
										className: `w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold font-[Manrope] rounded-lg transition-all border ${filterChannel === "whatsapp" ? "bg-emerald-50 text-[#25D366] border-emerald-100 shadow-xs" : "bg-transparent text-slate-500 border-transparent hover:bg-slate-100"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiWhatsapp, { className: "text-[#25D366] text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "WhatsApp API" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] text-emerald-600 bg-emerald-100/50 px-1.5 py-0.5 rounded-full font-bold font-mono",
											children: threads.filter((t) => t.channel === "whatsapp").length
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setFilterChannel("facebook"),
										className: `w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold font-[Manrope] rounded-lg transition-all border ${filterChannel === "facebook" ? "bg-blue-50 text-[#1877F2] border-blue-100 shadow-xs" : "bg-transparent text-slate-500 border-transparent hover:bg-slate-100"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiFacebook, { className: "text-[#1877F2] text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Facebook CRM" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] text-blue-600 bg-blue-100/50 px-1.5 py-0.5 rounded-full font-bold font-mono",
											children: threads.filter((t) => t.channel === "facebook").length
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setFilterChannel("instagram"),
										className: `w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold font-[Manrope] rounded-lg transition-all border ${filterChannel === "instagram" ? "bg-rose-50 text-[#E4405F] border-rose-100 shadow-xs" : "bg-transparent text-slate-500 border-transparent hover:bg-slate-100"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiInstagram, { className: "text-[#E4405F] text-sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Instagram Direct" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] text-rose-600 bg-rose-100/50 px-1.5 py-0.5 rounded-full font-bold font-mono",
											children: threads.filter((t) => t.channel === "instagram").length
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200",
								children: filteredThreads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-8 text-center text-slate-400 mt-10",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSearch, { className: "text-xl text-slate-300" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-[Manrope]",
										children: "No conversations match your criteria."
									})]
								}) : filteredThreads.map((thread) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									onClick: () => handleSelectThread(thread.threadId),
									className: `group relative p-4 border-b border-slate-50 cursor-pointer transition-all hover:bg-slate-50/50 ${activeThreadId === thread.threadId ? "bg-slate-50/80 border-l-4 border-l-[#006c49]" : ""}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative shrink-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-10 h-10 rounded-full bg-[#0b1c30]/5 text-[#0b1c30] flex items-center justify-center font-serif font-bold text-sm",
													children: thread.customerName.split(" ").map((n) => n[0]).join("").toUpperCase()
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-white flex items-center justify-center shadow-sm border border-slate-100",
													children: [
														thread.channel === "whatsapp" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiWhatsapp, { className: "text-[#25D366] text-[10px]" }),
														thread.channel === "facebook" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiFacebook, { className: "text-[#1877F2] text-[10px]" }),
														thread.channel === "instagram" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiInstagram, { className: "text-[#E4405F] text-[10px]" })
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex-1 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between mb-0.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
														className: "font-serif font-bold text-xs text-[#0b1c30] truncate",
														children: thread.customerName
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[9px] text-slate-400 font-medium",
														children: new Date(thread.timestamp).toLocaleTimeString([], {
															hour: "2-digit",
															minute: "2-digit"
														})
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: `text-[11px] truncate ${thread.unreadCount > 0 ? "font-bold text-slate-900" : "text-slate-500"}`,
													children: thread.lastMessage
												})]
											}),
											thread.unreadCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 bg-[#006c49] text-white text-[9px] font-bold rounded-full flex items-center justify-center",
												children: thread.unreadCount
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: (e) => {
													e.stopPropagation();
													handleDeleteThread(thread.threadId);
												},
												className: "absolute right-2 top-2 p-1 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-xs" })
											})
										]
									})
								}, thread.threadId))
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex-1 flex flex-col bg-white min-w-0 relative",
						children: activeThread ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "px-6 py-3 border-b border-slate-100 flex items-center justify-between bg-white/80 backdrop-blur-sm sticky top-0 z-10",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setLeftSidebarOpen(!leftSidebarOpen),
										className: "p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-md lg:hidden",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowBack, {})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "font-serif font-bold text-[#0b1c30] text-sm",
												children: activeThread.customerName
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[10px] font-bold text-slate-400 uppercase tracking-widest",
												children: "•"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-[10px] text-slate-400 font-bold uppercase tracking-wider",
												children: [activeThread.channel, " Thread"]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 text-[10px] text-emerald-500 font-bold font-[Manrope]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1 h-1 rounded-full bg-emerald-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Connected & Syncing" })]
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setRightSidebarOpen(!rightSidebarOpen),
										className: `p-2 rounded-lg transition-colors ${rightSidebarOpen ? "bg-[#006c49]/10 text-[#006c49]" : "text-slate-400 hover:bg-slate-50"}`,
										title: "Toggle CRM Customer Details Sidebar",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInfo, { className: "text-lg" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										className: "p-2 text-slate-400 hover:bg-slate-50 rounded-lg",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMoreVert, { className: "text-lg" })
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex-1 overflow-y-auto p-6 space-y-5 scrollbar-thin scrollbar-thumb-slate-200 bg-slate-50/30",
								children: [activeThread.messages.map((msg, idx) => {
									const isSelf = msg.sender === "admin";
									const isSystem = msg.sender === "system";
									const isNote = msg.type === "note";
									if (isSystem && !isNote) return null;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `flex ${isSelf ? "justify-end" : "justify-start"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `max-w-[80%] group ${isNote ? "w-full" : ""}`,
											children: isNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "bg-amber-50 border border-amber-100 rounded-xl p-4 text-xs font-[Manrope] text-amber-900 shadow-xs relative",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2 mb-1.5",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdModeEdit, { className: "text-amber-500" }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-bold uppercase tracking-widest text-[9px]",
															children: "Internal Seller Note"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-amber-400 ml-auto",
															children: new Date(msg.timestamp).toLocaleTimeString([], {
																hour: "2-digit",
																minute: "2-digit"
															})
														})
													]
												}), msg.text]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: `text-[10px] font-bold text-slate-400 mb-1 px-1 flex items-center gap-2 ${isSelf ? "justify-end" : "justify-start"}`,
												children: [
													isSelf ? "Store Seller" : msg.customerName,
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "•" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: new Date(msg.timestamp).toLocaleTimeString([], {
														hour: "2-digit",
														minute: "2-digit"
													}) })
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: `relative px-4 py-3 rounded-2xl text-xs font-[Manrope] shadow-xs leading-relaxed ${isSelf ? "bg-[#006c49] text-white rounded-tr-none" : "bg-white border border-slate-100 text-slate-800 rounded-tl-none"}`,
												children: [msg.text, isSelf && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "absolute -bottom-4 right-0 flex items-center gap-1 text-[9px] text-slate-400 font-bold uppercase",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: msg.status === "read" ? "text-blue-500" : "text-slate-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: msg.status })]
												})]
											})] })
										})
									}, msg.id || idx);
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: messagesEndRef })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 bg-white border-t border-slate-100 shadow-[0_-4px_12px_rgba(0,0,0,0.02)]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 overflow-x-auto pb-3 mb-3 no-scrollbar",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 mr-2 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEmojiEmotions, { className: "text-[#006c49]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] font-bold text-slate-400 uppercase tracking-widest",
											children: "Shortcuts:"
										})]
									}), [
										"Hello! How can I help you today?",
										"Thank you for contacting our boutique! We appreciate your query. How can we assist you today?",
										"We offer 100% organic cashmere and silk fabrics directly imported from our family mills in Milan. Let us know if you would like a digital catalog.",
										"For all domestic orders over €150, we provide complimentary Express Delivery within 2-3 business days with tracking included.",
										"Your order has been safely prepared by our team and is currently awaiting dispatch. We will send you an automated tracking link shortly!",
										"Bespoke fittings can be scheduled directly with our Florence team. Would Wednesday or Thursday suit you best?"
									].map((reply, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setInputMessage(reply),
										className: "px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-100 text-[10px] font-semibold text-slate-600 rounded-full transition-colors whitespace-nowrap cursor-pointer",
										children: [reply.slice(0, 30), "..."]
									}, i))]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setIsInternalNote(!isInternalNote),
											className: `p-3 rounded-xl transition-all border ${isInternalNote ? "bg-amber-100 text-amber-600 border-amber-200" : "bg-slate-50 text-slate-400 border-slate-100 hover:bg-slate-100"}`,
											title: isInternalNote ? "Switch to Public Customer Reply" : "Switch to Private Admin Note",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdModeEdit, { className: "text-base" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											placeholder: isInternalNote ? "Type an internal admin note about customer..." : "Type reply to send...",
											value: inputMessage,
											onChange: (e) => setInputMessage(e.target.value),
											onKeyDown: (e) => {
												if (e.key === "Enter") handleSendMessage();
											},
											className: `flex-1 px-4 py-3 border rounded-xl outline-none text-xs font-[Manrope] transition-colors focus:ring-1 ${isInternalNote ? "border-amber-300 focus:border-amber-500 focus:ring-amber-300 bg-amber-50/20" : "border-slate-200 focus:border-[#006c49] focus:ring-[#006c49]"}`
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: handleSendMessage,
											disabled: !inputMessage.trim(),
											className: `p-3 rounded-xl transition-all shadow-sm ${!inputMessage.trim() ? "bg-slate-100 text-slate-400 cursor-not-allowed" : isInternalNote ? "bg-amber-500 text-white hover:bg-amber-600" : "bg-[#006c49] text-white hover:bg-[#005a3c]"}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSend, { className: "text-base" })
										})
									]
								})]
							})
						] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1 flex flex-col items-center justify-center text-slate-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdForum, { className: "text-5xl text-slate-200 mb-2" }), "Select a thread to view conversation"]
						})
					}),
					activeThread && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `bg-slate-50/50 flex flex-col gap-6 shrink-0 transition-all duration-300 ease-in-out border-l border-slate-100 ${rightSidebarOpen ? "w-80 p-6 opacity-100 overflow-y-auto" : "w-0 p-0 opacity-0 border-l-0 pointer-events-none overflow-hidden"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white p-4 rounded-xl border border-slate-100 flex flex-col items-center text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-16 h-16 rounded-full bg-[#006c49]/10 text-[#006c49] font-serif font-bold text-xl flex items-center justify-center mb-3",
										children: activeThread.customerName.split(" ").map((n) => n[0]).join("").toUpperCase()
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-serif font-bold text-[#0b1c30] text-sm",
										children: activeThread.customerName
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[10px] text-[#006c49] font-bold font-[Manrope] bg-[#006c49]/5 px-2.5 py-0.5 rounded-full mt-1.5 flex items-center gap-1 uppercase tracking-wider",
										children: [
											activeThread.channel === "whatsapp" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiWhatsapp, {}),
											activeThread.channel === "facebook" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiFacebook, {}),
											activeThread.channel === "instagram" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiInstagram, {}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeThread.channel })
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
									className: "text-[10px] font-bold font-[Manrope] uppercase tracking-widest text-slate-400",
									children: "CRM Contact Details"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white p-4 rounded-xl border border-slate-100 space-y-3 text-xs font-[Manrope]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2.5 text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhone, { className: "text-slate-400 text-base" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeThread.phone })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2.5 text-slate-600 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEmail, { className: "text-slate-400 text-base shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: activeThread.email
										})]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
									className: "text-[10px] font-bold font-[Manrope] uppercase tracking-widest text-slate-400 flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sales & Customer Value" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHistory, { className: "text-slate-400 text-sm" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white p-4 rounded-xl border border-slate-100 space-y-3 text-xs font-[Manrope]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-slate-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Lifetime Purchases:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
												className: "text-[#0b1c30]",
												children: [activeThread.ordersCount, " orders"]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-slate-600 border-t border-slate-50 pt-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total Net Revenue:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
												className: "text-[#006c49] text-sm",
												children: ["€", activeThread.totalSpend.toFixed(2)]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] text-center text-slate-400 border-t border-slate-50 pt-3 mt-1.5 font-bold uppercase tracking-widest",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												href: "/orders",
												className: "hover:text-[#006c49] flex items-center justify-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdShoppingBag, { className: "text-xs" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "View Orders List" })]
											})
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3 flex-1 flex flex-col",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
									className: "text-[10px] font-bold font-[Manrope] uppercase tracking-widest text-slate-400 flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Customer CRM Notes" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdModeEdit, { className: "text-slate-400 text-xs" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex-1 flex flex-col bg-white rounded-xl border border-slate-100 overflow-hidden",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										value: activeThread.notes || "",
										onChange: (e) => handleUpdateCustomerNotes(e.target.value),
										placeholder: `Type persistent CRM notes about ${activeThread.customerName}...`,
										className: "w-full flex-1 p-3 text-xs font-[Manrope] text-slate-700 placeholder-slate-400 outline-none resize-none border-none bg-transparent"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "bg-slate-50 px-3 py-1.5 border-t border-slate-100 text-[10px] font-bold text-[#006c49] uppercase tracking-wider text-right",
										children: "Auto-saved"
									})]
								})]
							})
						]
					})
				]
			})] })
		})
	});
}
export { AdminChatPage as default };

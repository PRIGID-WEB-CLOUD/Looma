import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { Dt as MdHistoryToggleOff, Ir as require_react, K as MdCloudUpload, Mn as MdPlayCircle, On as MdPhotoCamera, Pt as MdInfo, Rn as MdRefresh, Rt as MdKey, U as MdClose, V as MdCheckCircle, Wt as MdLink, a as SiInstagram, h as MdAccountCircle, kn as MdPhotoLibrary, lt as MdErrorOutline, pn as MdOutlineLayers, x as MdArrowBack } from "./vendor-icons-Ysi-2o-0.js";
import { t as Link } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { t as ProductTagPicker } from "./ProductTagPicker-CcISGn11.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminInstagramPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminInstagramPage() {
	const [tab, setTab] = (0, import_react.useState)("credentials");
	const [creds, setCreds] = (0, import_react.useState)({
		ig_user_id: "",
		page_access_token: "",
		source: ""
	});
	const [metaStatus, setMetaStatus] = (0, import_react.useState)(null);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [saveMsg, setSaveMsg] = (0, import_react.useState)("");
	const [account, setAccount] = (0, import_react.useState)(null);
	const [accountErr, setAccountErr] = (0, import_react.useState)("");
	const [accountLoading, setAccountLoading] = (0, import_react.useState)(false);
	const [media, setMedia] = (0, import_react.useState)([]);
	const [mediaLoading, setMediaLoading] = (0, import_react.useState)(false);
	const [mediaErr, setMediaErr] = (0, import_react.useState)("");
	const [publishType, setPublishType] = (0, import_react.useState)("FEED");
	const [caption, setCaption] = (0, import_react.useState)("");
	const [imageUrl, setImageUrl] = (0, import_react.useState)("");
	const [uploadMode, setUploadMode] = (0, import_react.useState)("file");
	const [selectedFile, setSelectedFile] = (0, import_react.useState)(null);
	const [previewUrl, setPreviewUrl] = (0, import_react.useState)("");
	const [isDragging, setIsDragging] = (0, import_react.useState)(false);
	const [shareToFeed, setShareToFeed] = (0, import_react.useState)(true);
	const [publishing, setPublishing] = (0, import_react.useState)(false);
	const [publishMsg, setPublishMsg] = (0, import_react.useState)("");
	const [imageSpecs, setImageSpecs] = (0, import_react.useState)(null);
	const [userTags, setUserTags] = (0, import_react.useState)([]);
	const [taggedProducts, setTaggedProducts] = (0, import_react.useState)([]);
	const [newTagInput, setNewTagInput] = (0, import_react.useState)("");
	const fileInputRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		fetch("/api/channels/credentials/instagram", { credentials: "include" }).then((r) => r.json()).then((data) => {
			setCreds({
				ig_user_id: data.ig_user_id ?? "",
				page_access_token: data.page_access_token ?? "",
				source: data.source ?? ""
			});
		}).catch(() => {});
		fetch("/api/channels/meta/status", { credentials: "include" }).then((r) => r.json()).then((m) => {
			setMetaStatus(m);
		}).catch(() => {});
	}, []);
	async function fetchAccount() {
		setAccountLoading(true);
		setAccountErr("");
		try {
			const r = await fetch("/api/facebook/instagram/account", { credentials: "include" });
			const text = await r.text();
			let d = {};
			try {
				d = JSON.parse(text);
			} catch {
				throw new Error(`Server error (${r.status})`);
			}
			if (!r.ok) setAccountErr(d.error ?? "Failed to load Instagram account");
			else setAccount(d);
		} catch (err) {
			setAccountErr(err?.message || "Network error loading Instagram account");
		}
		setAccountLoading(false);
	}
	async function fetchMedia() {
		setMediaLoading(true);
		setMediaErr("");
		try {
			const r = await fetch("/api/facebook/instagram/media", { credentials: "include" });
			const text = await r.text();
			let d = {};
			try {
				d = JSON.parse(text);
			} catch {
				throw new Error(`Server error (${r.status})`);
			}
			if (!r.ok) {
				setMediaErr(d.error ?? "Failed to load Instagram media");
				setMedia([]);
			} else setMedia(d.data ?? []);
		} catch (err) {
			setMediaErr(err?.message || "Network error loading Instagram media");
		}
		setMediaLoading(false);
	}
	function handleFileSelect(file) {
		const isVideo = file.type.startsWith("video/");
		const isImage = file.type.startsWith("image/");
		if (!isVideo && !isImage) {
			setPublishMsg("Please select an image or video file.");
			return;
		}
		if (publishType === "REELS" && !isVideo) {
			setPublishMsg("Instagram Reels require a video file (MP4, MOV, WEBM).");
			return;
		}
		if (previewUrl && previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
		const blobUrl = URL.createObjectURL(file);
		setSelectedFile(file);
		setPreviewUrl(blobUrl);
		setPublishMsg("");
		if (isImage) {
			const img = new Image();
			img.onload = () => {
				const w = img.naturalWidth;
				const h = img.naturalHeight;
				const ratio = h > 0 ? w / h : 1;
				setImageSpecs({
					width: w,
					height: h,
					ratio,
					format: file.type.replace("image/", "").toUpperCase(),
					isVideo: false
				});
			};
			img.src = blobUrl;
		} else setImageSpecs({
			format: file.type.replace("video/", "").toUpperCase(),
			isVideo: true
		});
	}
	function handleDrop(e) {
		e.preventDefault();
		setIsDragging(false);
		if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFileSelect(e.dataTransfer.files[0]);
	}
	function handleDragOver(e) {
		e.preventDefault();
		setIsDragging(true);
	}
	function handleDragLeave(e) {
		e.preventDefault();
		setIsDragging(false);
	}
	function handleClearFile() {
		if (previewUrl && previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
		setSelectedFile(null);
		setPreviewUrl("");
		setImageSpecs(null);
		if (fileInputRef.current) fileInputRef.current.value = "";
	}
	async function publishPost() {
		if (uploadMode === "file" && !selectedFile) {
			setPublishMsg(`Please select or drop a local ${publishType === "REELS" ? "video" : "media"} file to publish.`);
			return;
		}
		if (uploadMode === "url" && !imageUrl.trim()) {
			setPublishMsg("Media URL is required.");
			return;
		}
		setPublishing(true);
		setPublishMsg("");
		try {
			let res;
			if (uploadMode === "file" && selectedFile) {
				const formData = new FormData();
				formData.append("media", selectedFile);
				formData.append("mediaType", publishType);
				formData.append("caption", caption.trim());
				if (publishType === "REELS") formData.append("shareToFeed", String(shareToFeed));
				if (userTags.length > 0 && publishType === "FEED") formData.append("userTags", JSON.stringify(userTags));
				if (taggedProducts.length > 0) formData.append("productTags", JSON.stringify(taggedProducts));
				res = await fetch("/api/facebook/instagram/publish", {
					method: "POST",
					credentials: "include",
					body: formData
				});
			} else res = await fetch("/api/facebook/instagram/publish", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({
					mediaUrl: imageUrl.trim(),
					mediaType: publishType,
					caption: caption.trim(),
					shareToFeed: publishType === "REELS" ? shareToFeed : void 0,
					userTags: userTags.length > 0 && publishType === "FEED" ? userTags : void 0,
					productTags: taggedProducts.length > 0 ? taggedProducts : void 0
				})
			});
			const d = await res.json();
			if (!res.ok) setPublishMsg(d.error ?? "Publish failed");
			else {
				const typeLabel = publishType === "REELS" ? "Instagram Reel" : publishType === "STORIES" ? "Instagram Story" : "Instagram Feed Post";
				const formatNotice = d.originalFormat && !["jpeg", "jpg"].includes(String(d.originalFormat).toLowerCase()) ? ` • Converted ${String(d.originalFormat).toUpperCase()} to Instagram JPEG` : "";
				const padNotice = d.adjustedAspectRatio ? " • Aspect ratio auto-fitted to Instagram standard" : "";
				const tagNotice = userTags.length > 0 && publishType === "FEED" ? ` • Tagged ${userTags.length} account${userTags.length > 1 ? "s" : ""}` : "";
				const prodTagNotice = taggedProducts.length > 0 ? ` • Tagged ${taggedProducts.length} product${taggedProducts.length > 1 ? "s" : ""} (Shoppable)` : "";
				setPublishMsg(`${typeLabel} published successfully! Instagram Media ID: ${d.mediaId}${formatNotice}${padNotice}${tagNotice}${prodTagNotice}`);
				setCaption("");
				setImageUrl("");
				setUserTags([]);
				setTaggedProducts([]);
				handleClearFile();
				fetchMedia();
			}
		} catch {
			setPublishMsg("Network error publishing to Instagram.");
		} finally {
			setPublishing(false);
		}
	}
	const tabs = [
		{
			id: "credentials",
			label: "Credentials",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, {})
		},
		{
			id: "account",
			label: "Account",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAccountCircle, {})
		},
		{
			id: "media",
			label: "Media Feed",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoLibrary, {})
		},
		{
			id: "publish",
			label: "Publish",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, {})
		}
	];
	const ig = account?.instagram_business_account;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-10 max-w-5xl mx-auto min-h-screen",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								href: "/channels",
								className: "text-slate-400 hover:text-slate-600 transition-colors",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdArrowBack, { className: "text-xl" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 rounded-xl bg-gradient-to-br from-[#f09433] via-[#e6683c] to-[#bc1888] flex items-center justify-center text-white shrink-0 shadow-lg",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiInstagram, { className: "text-xl" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-xl font-semibold text-slate-900",
								style: { fontFamily: "Noto Serif, serif" },
								children: "Instagram Business"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "Publish posts, view media feed, and manage account"
							})] })
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						href: "/chat",
						className: "no-underline self-start sm:self-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "flex items-center gap-1.5 text-xs font-[Manrope] font-bold text-white bg-[#006c49] hover:bg-[#005a3c] px-4 py-2.5 rounded-lg transition-all shadow-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-sm",
								children: "chat"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open CRM Inbox" })]
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-1 mb-6 bg-slate-100 rounded-xl p-1 w-full sm:w-fit overflow-x-auto",
					children: tabs.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => {
							setTab(t.id);
							if (t.id === "account") fetchAccount();
							if (t.id === "media") fetchMedia();
						},
						className: `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-base",
							children: t.icon
						}), t.label]
					}, t.id))
				}),
				tab === "credentials" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-6 space-y-5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-6 bg-slate-50 border border-slate-200 rounded-xl",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 mb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, { className: "text-2xl text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-[Manrope] font-bold text-black",
								children: "Managed via Platform Environment Variables"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-[Manrope] text-slate-500 mt-1",
								children: "Manual entry of Instagram credentials is disabled in this environment."
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
							className: "space-y-2 text-xs font-[Manrope] text-slate-600 list-disc list-inside",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold text-slate-800",
								children: "Instagram Business Account ID"
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold text-slate-800",
								children: "Page Access Token"
							}) })]
						})]
					})
				}),
				tab === "account" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between mb-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: "Account Overview"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: fetchAccount,
								disabled: accountLoading,
								className: "flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: `text-base ${accountLoading ? "animate-spin" : ""}` }), accountLoading ? "Loading…" : "Refresh"]
							})]
						}),
						accountErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600 mb-4",
							children: accountErr
						}),
						!ig && !accountErr && !accountLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-center py-12 text-slate-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoCamera, { className: "text-4xl mb-3 mx-auto block" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm",
								children: "Click Refresh to load your Instagram account"
							})]
						}),
						ig && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: ig.profile_picture_url,
								alt: ig.username,
								className: "w-20 h-20 rounded-full object-cover border-2 border-slate-200",
								onError: (e) => {
									e.target.style.display = "none";
								}
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-lg font-semibold text-slate-900",
										children: ["@", ig.username]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-slate-500 mb-4",
										children: ig.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-3 gap-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-center p-3 bg-slate-50 rounded-xl",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xl font-bold text-slate-900",
													children: ig.followers_count?.toLocaleString() ?? "—"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-slate-500",
													children: "Followers"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-center p-3 bg-slate-50 rounded-xl",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xl font-bold text-slate-900",
													children: ig.media_count?.toLocaleString() ?? "—"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-slate-500",
													children: "Posts"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-center p-3 bg-[#006c49]/5 rounded-xl",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xl font-bold text-[#006c49]",
													children: "Active"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-slate-500",
													children: "Status"
												})]
											})
										]
									})
								]
							})]
						})
					]
				}),
				tab === "media" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between mb-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: "Media Feed"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: fetchMedia,
								disabled: mediaLoading,
								className: "flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: `text-base ${mediaLoading ? "animate-spin" : ""}` }), mediaLoading ? "Loading…" : "Refresh"]
							})]
						}),
						mediaErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600 mb-4",
							children: mediaErr
						}),
						!media.length && !mediaErr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-center py-12 text-slate-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoLibrary, { className: "text-4xl mb-3 mx-auto block" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm",
								children: "Click Refresh to load your Instagram media"
							})]
						}),
						media.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-3 gap-3",
							children: media.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: m.permalink,
								target: "_blank",
								rel: "noreferrer",
								className: "group relative aspect-square rounded-xl overflow-hidden bg-slate-100 block",
								children: [(m.media_url || m.thumbnail_url) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: m.media_url ?? m.thumbnail_url,
									alt: m.caption ?? "",
									className: "w-full h-full object-cover group-hover:scale-105 transition-transform"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-end",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "p-2 w-full opacity-0 group-hover:opacity-100 transition-opacity",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex gap-3 text-white text-xs font-semibold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["♥ ", m.like_count] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["💬 ", m.comments_count] })]
										})
									})
								})]
							}, m.id))
						})
					]
				}),
				tab === "publish" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 max-w-2xl shadow-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-2",
								children: "Publish Target Type"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-3 gap-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setPublishType("FEED");
											handleClearFile();
										},
										className: `p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-xs font-semibold cursor-pointer ${publishType === "FEED" ? "border-[#bc1888] bg-pink-50/50 text-[#bc1888] shadow-xs" : "border-slate-200 hover:border-slate-300 text-slate-600 bg-white"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOutlineLayers, { className: "text-xl" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Feed Post" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[10px] text-slate-400 font-normal",
												children: "Photos & Videos"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setPublishType("REELS");
											handleClearFile();
										},
										className: `p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-xs font-semibold cursor-pointer ${publishType === "REELS" ? "border-[#bc1888] bg-pink-50/50 text-[#bc1888] shadow-xs" : "border-slate-200 hover:border-slate-300 text-slate-600 bg-white"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPlayCircle, { className: "text-xl" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Instagram Reel" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[10px] text-slate-400 font-normal",
												children: "Vertical Video (9:16)"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setPublishType("STORIES");
											handleClearFile();
										},
										className: `p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-xs font-semibold cursor-pointer ${publishType === "STORIES" ? "border-[#bc1888] bg-pink-50/50 text-[#bc1888] shadow-xs" : "border-slate-200 hover:border-slate-300 text-slate-600 bg-white"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHistoryToggleOff, { className: "text-xl" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Instagram Story" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[10px] text-slate-400 font-normal",
												children: "24h Ephemeral (9:16)"
											})
										]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiInstagram, { className: "text-[#bc1888] text-lg" }), publishType === "REELS" ? "Publish Instagram Reel" : publishType === "STORIES" ? "Publish Instagram Story" : "Publish to Instagram Feed"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: publishType === "REELS" ? "Upload high quality MP4/MOV videos up to 15 minutes as Instagram Reels" : publishType === "STORIES" ? "Publish 24-hour photo or video stories directly to your profile" : "Share photos or videos directly to your connected Instagram Business grid"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold self-start sm:self-auto",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setUploadMode("file"),
									className: `px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${uploadMode === "file" ? "bg-white text-slate-900 shadow-xs font-bold" : "text-slate-500 hover:text-slate-800"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-sm" }), "Local File"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setUploadMode("url"),
									className: `px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${uploadMode === "url" ? "bg-white text-slate-900 shadow-xs font-bold" : "text-slate-500 hover:text-slate-800"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdLink, { className: "text-sm" }), "Media URL"]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-6",
							children: [
								uploadMode === "file" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between mb-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "block text-xs font-semibold text-slate-700",
											children: ["Local Media File ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-red-500",
												children: "*"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] text-slate-500 font-medium",
											children: publishType === "REELS" ? "MP4, MOV, WEBM (Video)" : "Photos (JPEG, PNG, WEBP) & MP4 Videos"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: fileInputRef,
										type: "file",
										accept: publishType === "REELS" ? "video/mp4,video/quicktime,video/webm" : "image/jpeg,image/png,image/webp,image/jpg,image/gif,image/heic,image/avif,video/mp4,video/quicktime",
										className: "hidden",
										onChange: (e) => {
											if (e.target.files && e.target.files[0]) handleFileSelect(e.target.files[0]);
										}
									}),
									!selectedFile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										onDrop: handleDrop,
										onDragOver: handleDragOver,
										onDragLeave: handleDragLeave,
										onClick: () => fileInputRef.current?.click(),
										className: `border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${isDragging ? "border-[#bc1888] bg-pink-50/40" : "border-slate-200 hover:border-[#bc1888]/50 bg-slate-50/60 hover:bg-slate-50"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-tr from-[#f09433]/15 via-[#e6683c]/15 to-[#bc1888]/15 text-[#bc1888] flex items-center justify-center text-2xl shadow-xs",
												children: publishType === "REELS" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPlayCircle, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPhotoCamera, {})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-sm font-semibold text-slate-800 mb-1",
												children: [
													"Click to choose ",
													publishType === "REELS" ? "video" : "photo or video",
													" or drag & drop here"
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-500 max-w-md mx-auto",
												children: publishType === "REELS" ? "Reels require video in MP4/MOV format. Vertical 9:16 aspect ratio recommended." : "Accepts photos (PNG, WebP, HEIC, JPG) and videos (MP4). Auto-converts to Instagram standard."
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "mt-4",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-700 shadow-2xs hover:bg-slate-100",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-sm" }), "Browse Files"]
												})
											})
										]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "border border-slate-200 rounded-2xl p-4 bg-slate-50/80",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col sm:flex-row items-start sm:items-center gap-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-black/5 shrink-0 border border-slate-200 relative aspect-square shadow-2xs flex items-center justify-center",
												children: imageSpecs?.isVideo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
													src: previewUrl,
													className: "w-full h-full object-cover",
													controls: false,
													muted: true,
													playsInline: true
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: previewUrl,
													alt: "Selected preview",
													className: "w-full h-full object-contain bg-slate-900/5"
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex-1 min-w-0",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-1.5",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800",
																children: imageSpecs?.isVideo ? "Selected Video" : "Selected Image"
															}),
															imageSpecs?.ratio !== void 0 && !imageSpecs?.isVideo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `px-2 py-0.5 rounded-full text-[10px] font-semibold ${imageSpecs.ratio >= .8 && imageSpecs.ratio <= 1.91 ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-800"}`,
																children: imageSpecs.ratio >= .8 && imageSpecs.ratio <= 1.91 ? `Ratio ${imageSpecs.ratio.toFixed(2)}:1 (Compliant)` : `Ratio ${imageSpecs.ratio.toFixed(2)}:1 (Auto-fitting)`
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-800",
																children: publishType === "REELS" ? "Instagram Reel Video" : publishType === "STORIES" ? "Instagram Story" : "Auto Instagram JPEG"
															})
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-sm font-bold text-slate-900 truncate mt-1",
														children: selectedFile.name
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-xs text-slate-500 mt-0.5",
														children: [
															(selectedFile.size / 1048576).toFixed(2),
															" MB",
															imageSpecs?.width && imageSpecs?.height ? ` • ${imageSpecs.width} × ${imageSpecs.height} px` : "",
															` • ${selectedFile.type.toUpperCase() || "MEDIA"}`
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2 mt-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => fileInputRef.current?.click(),
															className: "px-3 py-1 text-xs font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer",
															children: "Change File"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: handleClearFile,
															className: "px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer flex items-center gap-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-sm" }), "Remove"]
														})]
													})
												]
											})]
										})
									})
								] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: ["Public Media URL ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-red-500",
											children: "*"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: imageUrl,
										onChange: (e) => {
											setImageUrl(e.target.value);
											setPreviewUrl(e.target.value);
										},
										placeholder: publishType === "REELS" ? "https://your-cdn.com/video.mp4" : "https://your-cdn.com/image.jpg",
										className: "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006c49]/20 focus:border-[#006c49] font-mono"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 mt-1",
										children: "Must be a publicly accessible HTTPS URL."
									}),
									imageUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-3 rounded-xl overflow-hidden bg-slate-100 aspect-square max-w-xs border border-slate-200 shadow-2xs",
										children: imageUrl.match(/\.(mp4|mov|webm)(\?.*)?$/i) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
											src: imageUrl,
											className: "w-full h-full object-cover",
											controls: true
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: imageUrl,
											alt: "preview",
											className: "w-full h-full object-cover",
											onError: (e) => {
												e.target.src = "";
											}
										})
									})
								] }),
								publishType !== "STORIES" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between mb-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700",
										children: "Caption"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[11px] text-slate-400",
										children: [caption.length, " / 2200"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									value: caption,
									onChange: (e) => setCaption(e.target.value),
									rows: 4,
									maxLength: 2200,
									placeholder: "Write your post caption… (Include @mentions and hashtags like #luxury #boutique #fashion)",
									className: "w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#bc1888]/20 focus:border-[#bc1888] resize-none"
								})] }),
								publishType === "REELS" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-xs font-semibold text-slate-800",
										children: "Share Reel to Main Feed"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: "Also show this Reel on your main Instagram profile grid"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: shareToFeed,
										onChange: (e) => setShareToFeed(e.target.checked),
										className: "w-4 h-4 text-[#bc1888] rounded border-slate-300 focus:ring-[#bc1888]"
									})]
								}),
								publishType === "FEED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-4 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex items-center justify-between",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "text-xs font-semibold text-slate-800 flex items-center gap-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-sm text-[#bc1888]",
														children: "person_add"
													}),
													"Tag Accounts on Photo (",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "text-[11px] font-mono text-slate-600",
														children: "user_tags"
													}),
													")"
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500 mt-0.5",
												children: "Tag other Instagram handles directly on this photo so viewers can tap and open their profile."
											})] })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "relative flex-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400",
														children: "@"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														value: newTagInput,
														onChange: (e) => setNewTagInput(e.target.value),
														onKeyDown: (e) => {
															if (e.key === "Enter") {
																e.preventDefault();
																const clean = newTagInput.replace(/^@/, "").trim().toLowerCase();
																if (clean && !userTags.some((t) => t.username === clean)) {
																	setUserTags((prev) => [...prev, {
																		username: clean,
																		x: .5,
																		y: .5
																	}]);
																	setNewTagInput("");
																}
															}
														},
														placeholder: "instagram_handle (e.g. vogue, gucci, luxury_vip)",
														className: "w-full pl-7 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:border-[#bc1888]"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														const clean = newTagInput.replace(/^@/, "").trim().toLowerCase();
														if (clean && !userTags.some((t) => t.username === clean)) {
															setUserTags((prev) => [...prev, {
																username: clean,
																x: .5,
																y: .5
															}]);
															setNewTagInput("");
														}
													},
													className: "px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 rounded-lg text-xs font-semibold",
													children: "Add Tag"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														const clean = newTagInput.replace(/^@/, "").trim();
														if (clean) {
															setCaption((prev) => prev ? `${prev} @${clean}` : `@${clean}`);
															setNewTagInput("");
														}
													},
													title: "Insert @handle into post caption",
													className: "px-3 py-1.5 bg-pink-50 border border-pink-200 text-[#bc1888] hover:bg-pink-100 rounded-lg text-xs font-semibold",
													children: "+ Caption Mention"
												})
											]
										}),
										userTags.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap gap-1.5 pt-1",
											children: userTags.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-pink-200 rounded-lg text-xs text-[#bc1888] font-medium shadow-2xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["@", t.username] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setUserTags((prev) => prev.filter((x) => x.username !== t.username)),
													className: "text-slate-400 hover:text-red-600 ml-1 font-bold",
													children: "×"
												})]
											}, t.username))
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductTagPicker, {
									platform: "instagram",
									targetType: publishType,
									taggedProducts,
									onChange: setTaggedProducts,
									onAppendToCaption: (txt) => setCaption((prev) => `${prev}${txt}`),
									previewImageUrl: previewUrl || imageUrl,
									maxTags: publishType === "REELS" ? 30 : 20
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: publishPost,
									disabled: publishing || (uploadMode === "file" ? !selectedFile : !imageUrl.trim()),
									className: "w-full py-3 bg-gradient-to-r from-[#f09433] via-[#e6683c] to-[#bc1888] text-white text-sm font-semibold rounded-xl hover:opacity-95 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-sm",
									children: publishing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: publishType === "REELS" ? "Publishing Instagram Reel…" : publishType === "STORIES" ? "Publishing Instagram Story…" : "Publishing to Instagram Feed…" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiInstagram, { className: "text-base" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: publishType === "REELS" ? "Publish Reel to Instagram" : publishType === "STORIES" ? "Publish Story to Instagram" : "Publish Post to Instagram" })] })
								}),
								publishMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 ${publishMsg.startsWith("Published") || publishMsg.includes("published successfully") ? "bg-emerald-50 text-[#006c49] border border-emerald-200" : "bg-red-50 text-red-700 border border-red-200"}`,
									children: [publishMsg.startsWith("Published") || publishMsg.includes("published successfully") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-base shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdErrorOutline, { className: "text-base shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: publishMsg })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 bg-slate-50 rounded-xl border border-slate-200/70 flex items-start gap-2.5 text-xs text-slate-500",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInfo, { className: "text-base text-slate-400 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Local files are uploaded to the media storage server and delivered as public HTTPS URLs directly to Meta's Instagram Graph API container engine. Meta polls and completes video/photo container initialization before final publication." })]
								})
							]
						})
					]
				})
			]
		})
	});
}
export { AdminInstagramPage as default };

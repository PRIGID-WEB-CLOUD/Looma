// commerce/artifacts/luxe-boutique-admin/src/lib/loomaUrl.ts
function isPlaceholderHostname(hostname) {
	const host = hostname.trim().toLowerCase();
	return host === "example.com" || host.endsWith(".example.com") || host === "example.org" || host.endsWith(".example.org") || host === "example.net" || host.endsWith(".example.net") || host === "yourstore.com" || host.endsWith(".yourstore.com") || host === "yourdomain.com" || host.endsWith(".yourdomain.com");
}
function cleanHttpBaseUrl(raw) {
	const trimmed = (raw || "").trim().replace(/\/+$/, "");
	if (!trimmed) return "";
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
		if (isPlaceholderHostname(parsed.hostname)) return "";
		return parsed.origin + (parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, ""));
	} catch {
		return "";
	}
}
function readMetaLoomaUrl() {
	if (typeof document === "undefined") return "";
	return document.querySelector("meta[name=\"looma-app-url\"]")?.getAttribute("content") || "";
}
function readRuntimeGlobalLoomaUrl() {
	if (typeof window === "undefined") return "";
	return window.__LOOMA_APP_URL__ || "";
}
function isSameOriginLoomaHost(hostname) {
	const host = (hostname || "").trim().toLowerCase();
	if (!host) return false;
	return host === "localhost" || host === "127.0.0.1" || host.endsWith(".workers.dev") || host.endsWith(".run.app");
}
function resolveLoomaBaseUrl(options) {
	const metaCandidate = options?.metaUrl !== void 0 ? options.metaUrl : readMetaLoomaUrl();
	const runtimeCandidate = options?.runtimeUrl !== void 0 ? options.runtimeUrl : readRuntimeGlobalLoomaUrl();
	const viteCandidate = options?.viteEnvUrl !== void 0 ? options.viteEnvUrl : "https://looma.example.com";
	const configured = cleanHttpBaseUrl(runtimeCandidate) || cleanHttpBaseUrl(metaCandidate) || cleanHttpBaseUrl(viteCandidate);
	if (configured) return configured;
	if (isSameOriginLoomaHost(options?.currentHostname !== void 0 ? options.currentHostname : typeof window !== "undefined" ? window.location.hostname : "")) return "";
	return null;
}
function resolveLoomaTargetUrl(path, options) {
	const base = resolveLoomaBaseUrl(options);
	if (base === null) return null;
	return `${base}${path === "/" ? "/" : path.startsWith("/") ? path : `/${path}`}`;
}
function getLoomaWorkspaceUrl() {
	return resolveLoomaTargetUrl("/business-workspace") || resolveLoomaTargetUrl("/profile");
}
function getLoomaProfileUrl() {
	return resolveLoomaTargetUrl("/profile");
}
function getLoomaMarketplaceUrl() {
	return resolveLoomaTargetUrl("/marketplace");
}
function getLoomaHomeUrl() {
	return resolveLoomaTargetUrl("/");
}
export { getLoomaWorkspaceUrl as i, getLoomaMarketplaceUrl as n, getLoomaProfileUrl as r, getLoomaHomeUrl as t };

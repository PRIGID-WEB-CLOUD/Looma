export function isCloudflareWorkerRuntime(): boolean {
  return (
    typeof (globalThis as any).WebSocketPair !== "undefined" ||
    process.env.CLOUDFLARE_WORKER === "true"
  );
}

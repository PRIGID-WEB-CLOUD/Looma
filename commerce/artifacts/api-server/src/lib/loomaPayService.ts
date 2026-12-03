import { AsyncLocalStorage } from "node:async_hooks";

export interface WorkerServiceFetcher {
  fetch(input: RequestInfo | URL | Request, init?: RequestInit): Promise<Response>;
}

const loomaPayServiceStorage = new AsyncLocalStorage<WorkerServiceFetcher | undefined>();

export function runWithLoomaPayService<T>(
  service: WorkerServiceFetcher | undefined,
  fn: () => Promise<T>
): Promise<T> {
  return loomaPayServiceStorage.run(service, fn);
}

export function getActiveLoomaPayService(): WorkerServiceFetcher | undefined {
  return loomaPayServiceStorage.getStore();
}

/**
 * Performs an HTTP request to Looma Pay.
 * In Cloudflare Workers, calling another `*.workers.dev` Worker on the same account
 * over public `fetch()` fails with HTTP 404 at the edge; routing through the bound
 * `LOOMA_PAY_SERVICE` Service Binding invokes `looma-pay` directly over Worker RPC.
 */
export async function fetchLoomaPay(url: string, init?: RequestInit): Promise<Response> {
  const service = getActiveLoomaPayService();
  if (service) {
    try {
      const parsed = new URL(url);
      if (parsed.hostname.endsWith(".workers.dev") || parsed.hostname === "looma-pay.internal") {
        const headers = new Headers(init?.headers);
        if (!headers.has("X-Forwarded-Host")) {
          headers.set("X-Forwarded-Host", parsed.host);
        }
        if (!headers.has("X-Forwarded-Proto")) {
          headers.set("X-Forwarded-Proto", parsed.protocol.replace(/:$/, "") || "https");
        }
        const req = new Request(url, { ...init, headers });
        return await service.fetch(req);
      }
    } catch {
      // Fall through to standard fetch on invalid URL
    }
  }
  return fetch(url, init);
}

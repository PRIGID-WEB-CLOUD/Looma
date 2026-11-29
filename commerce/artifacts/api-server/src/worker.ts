import { handleAsNodeRequest } from "cloudflare:node";
import app from "./app";
import { runWithDbConnection } from "@workspace/db";
import { runWithR2Bucket, type WorkerR2Bucket } from "./lib/objectStorage";
import { checkAllStores } from "./routes/low-stock";

export interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException?(): void;
}

export interface WorkerScheduledController {
  cron: string;
  scheduledTime: number;
  noRetry(): void;
}

export interface CommerceWorkerEnv {
  HYPERDRIVE?: { connectionString: string };
  R2_BUCKET?: WorkerR2Bucket;
  DATABASE_URL?: string;
  USE_DIRECT_DATABASE_URL?: string;
  CLOUDFLARE_WORKER?: string;
  NODE_ENV?: string;
  PUBLIC_APP_URL?: string;
  LOOMA_APP_URL?: string;
  PUBLIC_LOOMA_APP_URL?: string;
  CORS_ALLOWED_ORIGINS?: string;
  COMMERCE_INTERNAL_SSO_SECRET?: string;
  SESSION_SECRET?: string;
  CREDENTIAL_ENCRYPTION_KEY?: string;
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_DATABASE_ID?: string;
  FIREBASE_API_KEY?: string;
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
  RESEND_API_KEY?: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  LOG_LEVEL?: string;
  [key: string]: unknown;
}

const PORT = 5001;
let isListening = false;

function ensureAppListening() {
  if (!isListening) {
    app.listen(PORT);
    isListening = true;
  }
}

function populateWorkerEnv(env: CommerceWorkerEnv) {
  const procEnv = process.env as Record<string, string | undefined>;
  procEnv["CLOUDFLARE_WORKER"] = "true";
  for (const [key, value] of Object.entries(env)) {
    if (key !== "NODE_ENV" && typeof value === "string" && value.length > 0) {
      procEnv[key] = value;
    }
  }
}

function resolveDatabaseTarget(env: CommerceWorkerEnv): {
  connectionString?: string;
  isHyperdrive: boolean;
} {
  const preferDirect =
    (env.USE_DIRECT_DATABASE_URL || "").trim().toLowerCase() === "true" &&
    Boolean(env.DATABASE_URL);
  if (!preferDirect && env.HYPERDRIVE?.connectionString) {
    return {
      connectionString: env.HYPERDRIVE.connectionString,
      isHyperdrive: true,
    };
  }
  if (env.DATABASE_URL) {
    return {
      connectionString: env.DATABASE_URL,
      isHyperdrive: false,
    };
  }
  return { connectionString: undefined, isHyperdrive: false };
}

export default {
  async fetch(
    request: Request,
    env: CommerceWorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<Response> {
    populateWorkerEnv(env);
    ensureAppListening();

    const { connectionString, isHyperdrive } = resolveDatabaseTarget(env);
    const waitUntil = (promise: Promise<unknown>) => ctx.waitUntil(promise);

    return runWithR2Bucket(env.R2_BUCKET, () =>
      runWithDbConnection(
        connectionString,
        () => handleAsNodeRequest(PORT, request, env, ctx),
        waitUntil,
        { isHyperdrive }
      )
    );
  },

  async scheduled(
    _controller: WorkerScheduledController,
    env: CommerceWorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<void> {
    populateWorkerEnv(env);
    const { connectionString, isHyperdrive } = resolveDatabaseTarget(env);
    const waitUntil = (promise: Promise<unknown>) => ctx.waitUntil(promise);

    await runWithR2Bucket(env.R2_BUCKET, () =>
      runWithDbConnection(
        connectionString,
        () => checkAllStores(),
        waitUntil,
        { isHyperdrive }
      )
    );
  },
};

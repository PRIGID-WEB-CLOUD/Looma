import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkerApp, type Fetcher, type R2Bucket, type WorkerEnv } from './worker';
import { clearJwkCacheForTests, uint8ArrayToBase64Url } from './utils/authLogic';

interface StoredObject {
  data: Uint8Array;
  contentType: string;
  etag: string;
  uploaded: Date;
}

function createMockR2Bucket() {
  const store = new Map<string, StoredObject>();
  const bucket = {
    async head(key: string) {
      const item = store.get(key);
      if (!item) return null;
      return {
        key,
        size: item.data.byteLength,
        etag: item.etag,
        httpEtag: `"${item.etag}"`,
        uploaded: item.uploaded,
        httpMetadata: { contentType: item.contentType },
      };
    },
    async put(
      key: string,
      value: ArrayBuffer | Uint8Array | string,
      opts?: { httpMetadata?: { contentType?: string } }
    ) {
      const bytes =
        value instanceof Uint8Array
          ? new Uint8Array(value)
          : typeof value === 'string'
            ? new TextEncoder().encode(value)
            : new Uint8Array(value);
      const item: StoredObject = {
        data: bytes,
        contentType: opts?.httpMetadata?.contentType || 'application/octet-stream',
        etag: `etag-${key.length}-${bytes.byteLength}`,
        uploaded: new Date('2026-11-15T00:00:00Z'),
      };
      store.set(key, item);
      return {
        key,
        size: bytes.byteLength,
        etag: item.etag,
        httpEtag: `"${item.etag}"`,
        uploaded: item.uploaded,
        httpMetadata: { contentType: item.contentType },
      };
    },
    async get(key: string, opts?: { range?: { offset?: number; length?: number } }) {
      const item = store.get(key);
      if (!item) return null;
      const offset = opts?.range?.offset ?? 0;
      const length = opts?.range?.length ?? item.data.byteLength - offset;
      const sliced = item.data.slice(offset, offset + length);
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(sliced);
          controller.close();
        },
      });
      return {
        key,
        size: item.data.byteLength,
        etag: item.etag,
        httpEtag: `"${item.etag}"`,
        uploaded: item.uploaded,
        httpMetadata: { contentType: item.contentType },
        body,
      };
    },
    async delete(keys: string | string[]) {
      const list = Array.isArray(keys) ? keys : [keys];
      for (const k of list) {
        store.delete(k);
      }
    },
    async list(opts?: { prefix?: string; limit?: number }) {
      const prefix = opts?.prefix || '';
      const limit = opts?.limit ?? 1000;
      const objects = Array.from(store.entries())
        .filter(([k]) => k.startsWith(prefix))
        .slice(0, limit)
        .map(([k, v]) => ({
          key: k,
          size: v.data.byteLength,
          etag: v.etag,
          httpEtag: `"${v.etag}"`,
          uploaded: v.uploaded,
          httpMetadata: { contentType: v.contentType },
        }));
      return { objects, truncated: false, delimitedPrefixes: [] };
    },
  };
  return bucket as unknown as R2Bucket;
}

function createMockAssets(): Fetcher {
  return {
    async fetch(input: RequestInfo | URL) {
      const reqUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      return new Response(`<html><title>Looma SPA</title><meta data-path="${new URL(reqUrl).pathname}"/></html>`, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    },
  } as unknown as Fetcher;
}

async function setupAuthFixture(uid: string, emailVerified: boolean = true, customEmail?: string) {
  const pair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  const kid = `worker-test-kid-${uid}`;
  const publicJwk = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey & {
    kid?: string;
    alg?: string;
    use?: string;
  };
  publicJwk.kid = kid;
  publicJwk.alg = 'RS256';
  publicJwk.use = 'sig';

  const nowSec = Math.floor(Date.now() / 1000);
  const projectId = 'gen-lang-client-0152852248';
  const headerB64 = uint8ArrayToBase64Url(
    new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid }))
  );
  const payloadB64 = uint8ArrayToBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        aud: projectId,
        iss: `https://securetoken.google.com/${projectId}`,
        sub: uid,
        user_id: uid,
        email: customEmail || `${uid}@looma.app`,
        email_verified: emailVerified,
        auth_time: nowSec - 30,
        iat: nowSec - 30,
        exp: nowSec + 3600,
      })
    )
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      pair.privateKey,
      new TextEncoder().encode(`${headerB64}.${payloadB64}`)
    )
  );
  const token = `${headerB64}.${payloadB64}.${uint8ArrayToBase64Url(sig)}`;
  return { token, publicJwk, projectId };
}

test('Worker API routes enforce Firebase auth, CORS, secret isolation, R2 media validation + range requests, and scoped Calls SFU signaling', async () => {
  const originalFetch = globalThis.fetch;
  clearJwkCacheForTests();

  const aliceAuth = await setupAuthFixture('alice_uid', true);
  const bobAuth = await setupAuthFixture('bob_uid', true);

  let cfSessionCreateCalls = 0;
  let cfTracksNewCalls = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

    if (url.includes('googleapis.com/service_accounts/v1/jwk/securetoken')) {
      return new Response(JSON.stringify({ keys: [aliceAuth.publicJwk, bobAuth.publicJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' },
      });
    }

    if (url.includes('identitytoolkit.googleapis.com/v1/accounts:lookup')) {
      const parsedBody = JSON.parse(String(init?.body || '{}')) as { idToken?: string };
      const uid = parsedBody.idToken === bobAuth.token ? 'bob_uid' : 'alice_uid';
      return new Response(
        JSON.stringify({
          users: [{ localId: uid, email: `${uid}@looma.app`, emailVerified: true, disabled: false }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url.includes('firestore.googleapis.com/v1/projects/')) {
      if (url.endsWith('/documents/calls/call_room_allowed')) {
        return new Response(
          JSON.stringify({
            fields: {
              status: { stringValue: 'active' },
              memberIds: { arrayValue: { values: [{ stringValue: 'alice_uid' }] } },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/documents/calls/call_room_forbidden')) {
        return new Response(
          JSON.stringify({
            fields: {
              status: { stringValue: 'active' },
              memberIds: { arrayValue: { values: [{ stringValue: 'bob_uid' }] } },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ error: { status: 'NOT_FOUND' } }), { status: 404 });
    }

    if (url.startsWith('https://rtc.live.cloudflare.com/v1/apps/cf_app_test/')) {
      if (url.endsWith('/sessions/new')) {
        cfSessionCreateCalls += 1;
        return new Response(JSON.stringify({ sessionId: 'cf_sess_12345678' }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/sessions/cf_sess_12345678/tracks/new')) {
        cfTracksNewCalls += 1;
        return new Response(
          JSON.stringify({
            sessionDescription: { type: 'answer', sdp: 'v=0\r\na=ice-ufrag:cf\r\n' },
            tracks: [{ mid: '0', trackName: 'audio-alice', sessionId: 'cf_sess_12345678' }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/sessions/cf_sess_12345678/renegotiate')) {
        return new Response(JSON.stringify({ sessionDescription: { type: 'answer', sdp: 'v=0\r\n' } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/sessions/cf_sess_12345678/tracks/close')) {
        return new Response(JSON.stringify({ tracks: [{ mid: '0' }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    return originalFetch(input, init);
  }) as typeof fetch;

  try {
    const app = createWorkerApp();
    const env: WorkerEnv = {
      ASSETS: createMockAssets(),
      R2_BUCKET: createMockR2Bucket(),
      FIREBASE_PROJECT_ID: aliceAuth.projectId,
      FIREBASE_API_KEY: 'firebase-test-key',
      FIREBASE_DATABASE_ID: 'ai-studio-test',
      CLOUDFLARE_CALLS_APP_ID: 'cf_app_test',
      CLOUDFLARE_CALLS_APP_TOKEN: 'super_secret_cf_calls_token',
      CALLS_STATE_SECRET: 'calls-hmac-secret-test',
      TURN_URLS: 'turn:turn.looma.example.com:3478,turns:turn.looma.example.com:5349',
      TURN_USERNAME: 'turnuser',
      TURN_CREDENTIAL: 'turnpass',
      ALLOWED_ORIGINS: 'https://looma.prigidcollection.workers.dev',
    };

    // 1. Public status endpoints must not leak secrets or tokens
    const callsStatusRes = await app.fetch(new Request('https://looma.prigidcollection.workers.dev/api/calls/status'), env);
    assert.equal(callsStatusRes.status, 200);
    const callsStatusText = await callsStatusRes.text();
    assert.equal(callsStatusText.includes('super_secret_cf_calls_token'), false);
    const callsStatusJson = JSON.parse(callsStatusText) as { configured: boolean; hasTurnConfigured: boolean };
    assert.equal(callsStatusJson.configured, true);
    assert.equal(callsStatusJson.hasTurnConfigured, true);

    const storageStatusRes = await app.fetch(new Request('https://looma.prigidcollection.workers.dev/api/storage/status'), env);
    assert.equal(storageStatusRes.status, 200);
    const storageStatus = (await storageStatusRes.json()) as { mode: string; configured: boolean };
    assert.equal(storageStatus.configured, true);
    assert.equal(storageStatus.mode, 'r2-binding');

    // 2. Unauthenticated requests rejected with 401
    for (const [method, path] of [
      ['POST', '/api/storage/upload'],
      ['GET', '/api/storage/list'],
      ['DELETE', '/api/storage/file?key=uploads/alice_uid/posts/a.png'],
      ['POST', '/api/calls/sessions/new'],
      ['GET', '/api/calls/ice-servers'],
    ] as const) {
      const unauthRes = await app.fetch(
        new Request(`https://looma.prigidcollection.workers.dev${path}`, { method }),
        env
      );
      assert.equal(unauthRes.status, 401, `${method} ${path} should return 401 without auth`);
    }

    // 3. CORS preflight deny on unknown origin vs allow on trusted origin
    const corsDenied = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/status', {
        method: 'OPTIONS',
        headers: { Origin: 'https://evil-attacker.example' },
      }),
      env
    );
    assert.equal(corsDenied.status, 403);

    const corsAllowed = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/status', {
        method: 'OPTIONS',
        headers: { Origin: 'https://looma.prigidcollection.workers.dev' },
      }),
      env
    );
    assert.equal(corsAllowed.status, 204);
    assert.equal(
      corsAllowed.headers.get('Access-Control-Allow-Origin'),
      'https://looma.prigidcollection.workers.dev'
    );

    // 4. Reject SVG, executable disguised as PNG, empty body, and path traversal
    const svgRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/storage/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'X-Filename': 'evil.svg',
          'X-Content-Type': 'image/svg+xml',
        },
        body: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
      }),
      env
    );
    assert.equal(svgRes.status, 400);

    const disguisedExe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]); // MZ header
    const exeRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/storage/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'X-Filename': 'fake.png',
          'X-Content-Type': 'image/png',
        },
        body: disguisedExe,
      }),
      env
    );
    assert.equal(exeRes.status, 400);

    const emptyRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/storage/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'X-Filename': 'empty.png',
          'X-Content-Type': 'image/png',
        },
        body: new Uint8Array(0),
      }),
      env
    );
    assert.equal(emptyRes.status, 400);

    const traversalRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/storage/file?key=uploads/../secret/a.png'),
      env
    );
    assert.equal(traversalRes.status, 400);

    // 5. Valid PNG & MP4 upload -> R2 storage + full read + HTTP Range 206 + cross-user delete forbidden -> owner delete 200
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
    const uploadPngRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/storage/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'X-Filename': 'studio.png',
          'X-Folder': 'posts',
          'X-Content-Type': 'image/png',
        },
        body: pngBytes,
      }),
      env
    );
    assert.equal(uploadPngRes.status, 201);
    const uploadedPng = (await uploadPngRes.json()) as { key: string; url: string; size: number };
    assert.equal(uploadedPng.key.startsWith('uploads/alice_uid/posts/'), true);
    assert.equal(uploadedPng.size, pngBytes.byteLength);

    const mp4Bytes = new Uint8Array([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32, 10, 20, 30, 40,
    ]);
    const uploadMp4Res = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/storage/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'X-Filename': 'reel.mp4',
          'X-Folder': 'stories',
          'X-Content-Type': 'video/mp4',
        },
        body: mp4Bytes,
      }),
      env
    );
    assert.equal(uploadMp4Res.status, 201);
    const uploadedMp4 = (await uploadMp4Res.json()) as { key: string; url: string };

    // Byte Range request (206 Partial Content)
    const rangeRes = await app.fetch(
      new Request(`https://looma.prigidcollection.workers.dev${uploadedMp4.url}`, {
        headers: { Range: 'bytes=4-11' },
      }),
      env
    );
    assert.equal(rangeRes.status, 206);
    assert.equal(rangeRes.headers.get('Content-Range'), `bytes 4-11/${mp4Bytes.byteLength}`);
    const rangeSlice = new Uint8Array(await rangeRes.arrayBuffer());
    assert.deepEqual(rangeSlice, mp4Bytes.slice(4, 12));

    // Invalid Range -> 416
    const badRangeRes = await app.fetch(
      new Request(`https://looma.prigidcollection.workers.dev${uploadedMp4.url}`, {
        headers: { Range: 'bytes=999-1200' },
      }),
      env
    );
    assert.equal(badRangeRes.status, 416);

    // Cross-user delete blocked (403)
    const crossDeleteRes = await app.fetch(
      new Request(`https://looma.prigidcollection.workers.dev/api/storage/file?key=${encodeURIComponent(uploadedPng.key)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${bobAuth.token}` },
      }),
      env
    );
    assert.equal(crossDeleteRes.status, 403);

    // Owner delete succeeds (200) and then GET returns 404
    const ownerDeleteRes = await app.fetch(
      new Request(`https://looma.prigidcollection.workers.dev/api/storage/file?key=${encodeURIComponent(uploadedPng.key)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${aliceAuth.token}` },
      }),
      env
    );
    assert.equal(ownerDeleteRes.status, 200);
    const afterDeleteGet = await app.fetch(
      new Request(`https://looma.prigidcollection.workers.dev${uploadedPng.url}`),
      env
    );
    assert.equal(afterDeleteGet.status, 404);

    // 6. Cloudflare Calls end-to-end session membership + idempotency + scoped binding
    const forbiddenCallRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/new', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ callId: 'call_room_forbidden' }),
      }),
      env
    );
    assert.equal(forbiddenCallRes.status, 403);

    const createSession1 = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/new', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ callId: 'call_room_allowed', idempotencyKey: 'idem_call_1' }),
      }),
      env
    );
    assert.equal(createSession1.status, 201);
    const sessData1 = (await createSession1.json()) as {
      sessionId: string;
      sessionToken: string;
      iceServers: RTCIceServer[];
      hasTurnConfigured: boolean;
    };
    assert.equal(sessData1.sessionId, 'cf_sess_12345678');
    assert.equal(Boolean(sessData1.sessionToken), true);
    assert.equal(sessData1.hasTurnConfigured, true);
    assert.equal(
      sessData1.iceServers.some((s) =>
        Array.isArray(s.urls) ? s.urls.some((u) => u.startsWith('turn:')) : String(s.urls).startsWith('turn:')
      ),
      true
    );

    // Retry with same idempotencyKey returns cached session without extra Cloudflare API call
    const createSession2 = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/new', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ callId: 'call_room_allowed', idempotencyKey: 'idem_call_1' }),
      }),
      env
    );
    assert.equal(createSession2.status, 200);
    assert.equal(cfSessionCreateCalls, 1);

    // Reject missing or wrong X-Call-Session-Token and arbitrary sessionIds
    const noBindingRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/cf_sess_12345678/tracks/new', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionDescription: { type: 'offer', sdp: 'v=0\r\na=ice-ufrag:1234\r\n' },
          tracks: [{ location: 'local', mid: '0', trackName: 'audio-alice' }],
        }),
      }),
      env
    );
    assert.equal(noBindingRes.status, 403);

    const wrongUserBindingRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/cf_sess_12345678/tracks/new', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${bobAuth.token}`,
          'X-Call-Session-Token': sessData1.sessionToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionDescription: { type: 'offer', sdp: 'v=0\r\na=ice-ufrag:1234\r\n' },
          tracks: [{ location: 'local', mid: '0', trackName: 'audio-alice' }],
        }),
      }),
      env
    );
    assert.equal(wrongUserBindingRes.status, 403);

    // Reject oversized SDP (>200 KB)
    const oversizedSdpRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/cf_sess_12345678/tracks/new', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'X-Call-Session-Token': sessData1.sessionToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionDescription: {
            type: 'offer',
            sdp: `v=0\r\na=ice-ufrag:1234\r\n${'x'.repeat(210 * 1024)}`,
          },
          tracks: [{ location: 'local', mid: '0', trackName: 'audio-alice' }],
        }),
      }),
      env
    );
    assert.equal(oversizedSdpRes.status, 400);

    // Valid tracks/new, renegotiate, and tracks/close succeed
    const publishRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/cf_sess_12345678/tracks/new', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'X-Call-Session-Token': sessData1.sessionToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionDescription: { type: 'offer', sdp: 'v=0\r\na=ice-ufrag:1234\r\n' },
          tracks: [{ location: 'local', mid: '0', trackName: 'audio-alice' }],
        }),
      }),
      env
    );
    assert.equal(publishRes.status, 200);
    assert.equal(cfTracksNewCalls, 1);

    const renegRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/cf_sess_12345678/renegotiate', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'X-Call-Session-Token': sessData1.sessionToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionDescription: { type: 'answer', sdp: 'v=0\r\na=ice-ufrag:5678\r\n' },
        }),
      }),
      env
    );
    assert.equal(renegRes.status, 200);

    const closeTracksRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/cf_sess_12345678/tracks/close', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'X-Call-Session-Token': sessData1.sessionToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tracks: [{ mid: '0' }], force: true }),
      }),
      env
    );
    assert.equal(closeTracksRes.status, 200);

    // 7. Unknown /api route -> JSON 404, non-API route -> SPA static ASSETS fallback
    const unknownApi = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/does-not-exist'),
      env
    );
    assert.equal(unknownApi.status, 404);
    assert.equal(unknownApi.headers.get('content-type')?.includes('application/json'), true);

    const spaFallback = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/profile/alex'),
      env
    );
    assert.equal(spaFallback.status, 200);
    const spaHtml = await spaFallback.text();
    assert.equal(spaHtml.includes('Looma SPA'), true);
  } finally {
    globalThis.fetch = originalFetch;
    clearJwkCacheForTests();
  }
});

test('Worker /api/calls/ice-servers and /api/calls/sessions/new (new + cached) issue authenticated Cloudflare TURN credentials and fail closed on missing/broken TURN config', async () => {
  clearJwkCacheForTests();
  const aliceAuth = await setupAuthFixture('alice_uid', true);
  const originalFetch = globalThis.fetch;
  let turnGenCalls = 0;
  let cfSessionCalls = 0;
  let failTurnApi = false;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);

    if (url.includes('googleapis.com/service_accounts/v1/jwk/securetoken')) {
      return new Response(JSON.stringify({ keys: [aliceAuth.publicJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' },
      });
    }

    if (url.includes('identitytoolkit.googleapis.com/v1/accounts:lookup')) {
      return new Response(
        JSON.stringify({
          users: [{ localId: 'alice_uid', email: 'alice@looma.app', emailVerified: true, disabled: false }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url.includes('firestore.googleapis.com/v1/projects/')) {
      if (url.endsWith('/documents/calls/call_turn_room_1')) {
        return new Response(
          JSON.stringify({
            fields: {
              status: { stringValue: 'active' },
              memberIds: { arrayValue: { values: [{ stringValue: 'alice_uid' }] } },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ error: { status: 'NOT_FOUND' } }), { status: 404 });
    }

    if (url === 'https://rtc.live.cloudflare.com/v1/turn/keys/cf_turn_key_1/credentials/generate-ice-servers') {
      turnGenCalls += 1;
      if (failTurnApi) {
        return new Response(JSON.stringify({ errorDescription: 'TURN key quota exceeded' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({
          iceServers: [
            {
              urls: [
                'turn:turn.cloudflare.com:3478?transport=udp',
                'turns:turn.cloudflare.com:5349?transport=tcp',
              ],
              username: `dyn_turn_user_${turnGenCalls}`,
              credential: `dyn_turn_cred_${turnGenCalls}`,
            },
          ],
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url === 'https://rtc.live.cloudflare.com/v1/apps/cf_app_turn/sessions/new') {
      cfSessionCalls += 1;
      return new Response(JSON.stringify({ sessionId: `cf_turn_sess_${cfSessionCalls}` }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return originalFetch(input);
  }) as typeof fetch;

  try {
    const app = createWorkerApp();
    const baseEnv: WorkerEnv = {
      ASSETS: createMockAssets(),
      FIREBASE_PROJECT_ID: aliceAuth.projectId,
      FIREBASE_API_KEY: 'firebase-test-key',
      FIREBASE_DATABASE_ID: 'ai-studio-test',
      CLOUDFLARE_CALLS_APP_ID: 'cf_app_turn',
      CLOUDFLARE_CALLS_APP_TOKEN: 'cf_calls_secret_token',
      CLOUDFLARE_TURN_KEY_ID: 'cf_turn_key_1',
      CLOUDFLARE_TURN_KEY_TOKEN: 'cf_turn_secret_token_never_expose',
      CALLS_STATE_SECRET: 'calls-hmac-secret-test',
      ALLOWED_ORIGINS: 'https://looma.prigidcollection.workers.dev',
    };

    // Status exposes boolean only, never TURN token
    const statusRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/status'),
      baseEnv
    );
    assert.equal(statusRes.status, 200);
    const statusBody = await statusRes.text();
    assert.equal(statusBody.includes('cf_turn_secret_token_never_expose'), false);
    const parsedStatus = JSON.parse(statusBody) as { configured: boolean; hasTurnConfigured: boolean };
    assert.equal(parsedStatus.configured, true);
    assert.equal(parsedStatus.hasTurnConfigured, true);

    // /api/calls/ice-servers returns STUN + authenticated TURN credentials
    const iceRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/ice-servers', {
        headers: { Authorization: `Bearer ${aliceAuth.token}` },
      }),
      baseEnv
    );
    assert.equal(iceRes.status, 200);
    const iceJson = (await iceRes.json()) as { iceServers: RTCIceServer[]; hasTurnConfigured: boolean };
    assert.equal(iceJson.hasTurnConfigured, true);
    assert.equal(iceJson.iceServers[0].urls, 'stun:stun.cloudflare.com:3478');
    assert.equal(Boolean(iceJson.iceServers[1].username), true);
    assert.equal(Boolean(iceJson.iceServers[1].credential), true);

    // /api/calls/sessions/new returns authenticated TURN credentials on new session
    const sess1Res = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/new', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ callId: 'call_turn_room_1', idempotencyKey: 'turn_idem_1' }),
      }),
      baseEnv
    );
    assert.equal(sess1Res.status, 201);
    const sess1Json = (await sess1Res.json()) as {
      sessionId: string;
      sessionToken: string;
      iceServers: RTCIceServer[];
      hasTurnConfigured: boolean;
    };
    assert.equal(sess1Json.hasTurnConfigured, true);
    assert.equal(sess1Json.iceServers[0].urls, 'stun:stun.cloudflare.com:3478');
    assert.equal(Boolean(sess1Json.iceServers[1].username), true);
    assert.equal(Boolean(sess1Json.iceServers[1].credential), true);

    // Cached session retry (200) also includes authenticated TURN credentials
    const sess2Res = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/new', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ callId: 'call_turn_room_1', idempotencyKey: 'turn_idem_1' }),
      }),
      baseEnv
    );
    assert.equal(sess2Res.status, 200);
    assert.equal(cfSessionCalls, 1);
    const sess2Json = (await sess2Res.json()) as {
      sessionId: string;
      iceServers: RTCIceServer[];
      hasTurnConfigured: boolean;
    };
    assert.equal(sess2Json.sessionId, sess1Json.sessionId);
    assert.equal(sess2Json.hasTurnConfigured, true);
    assert.equal(sess2Json.iceServers[1].username, sess1Json.iceServers[1].username);
    assert.equal(sess2Json.iceServers[1].credential, sess1Json.iceServers[1].credential);

    // Missing TURN token -> actionable 502 error
    const missingTokenRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/new', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ callId: 'call_turn_room_1', idempotencyKey: 'turn_idem_missing_tok' }),
      }),
      { ...baseEnv, CLOUDFLARE_TURN_KEY_TOKEN: '' }
    );
    assert.equal(missingTokenRes.status, 502);
    const missingTokenErr = (await missingTokenRes.json()) as { error: string };
    assert.match(missingTokenErr.error, /CLOUDFLARE_TURN_KEY_TOKEN/i);

    // Missing TURN key ID -> actionable 502 error without exposing token
    const missingKeyIdRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/ice-servers', {
        headers: { Authorization: `Bearer ${aliceAuth.token}` },
      }),
      { ...baseEnv, CLOUDFLARE_TURN_KEY_ID: '' }
    );
    assert.equal(missingKeyIdRes.status, 502);
    const missingKeyIdText = await missingKeyIdRes.text();
    assert.match(missingKeyIdText, /CLOUDFLARE_TURN_KEY_ID/i);
    assert.equal(missingKeyIdText.includes('cf_turn_secret_token_never_expose'), false);

    // Failed Cloudflare TURN credential API response -> actionable 502 error (no unauthenticated TURN fallback)
    failTurnApi = true;
    const failedTurnRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/calls/sessions/new', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aliceAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ callId: 'call_turn_room_1', idempotencyKey: 'turn_idem_failed_api' }),
      }),
      baseEnv
    );
    assert.equal(failedTurnRes.status, 502);
    const failedTurnText = await failedTurnRes.text();
    assert.match(failedTurnText, /TURN key quota exceeded/i);
    assert.equal(failedTurnText.includes('cf_turn_secret_token_never_expose'), false);
  } finally {
    globalThis.fetch = originalFetch;
    clearJwkCacheForTests();
  }
});

test('Worker status endpoints reject MY_* placeholders and accept quoted env values with inner whitespace', async () => {
  const app = createWorkerApp();

  const placeholderRes = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/api/calls/status'),
    {
      CLOUDFLARE_CALLS_APP_ID: ' "MY_CALLS_APP_ID" ',
      CLOUDFLARE_CALLS_APP_TOKEN: ' "MY_CALLS_APP_TOKEN" ',
      CLOUDFLARE_TURN_KEY_ID: 'MY_TURN_ID',
      CLOUDFLARE_TURN_KEY_TOKEN: 'MY_TURN_TOKEN',
    }
  );
  assert.equal(placeholderRes.status, 200);
  assert.deepEqual(await placeholderRes.json(), {
    provider: 'cloudflare-calls',
    configured: false,
    hasTurnConfigured: false,
  });

  const paddedCallsRes = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/api/calls/status'),
    {
      CLOUDFLARE_CALLS_APP_ID: ' " cf_app_id_padded " ',
      CLOUDFLARE_CALLS_APP_TOKEN: ' " cf_app_tok_padded " ',
      CLOUDFLARE_TURN_KEY_ID: ' " cf_turn_id_padded " ',
      CLOUDFLARE_TURN_KEY_TOKEN: ' " cf_turn_tok_padded " ',
    }
  );
  assert.equal(paddedCallsRes.status, 200);
  assert.deepEqual(await paddedCallsRes.json(), {
    provider: 'cloudflare-calls',
    configured: true,
    hasTurnConfigured: true,
  });

  const r2PlaceholderStatusRes = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/api/storage/status'),
    {
      R2_BUCKET: createMockR2Bucket(),
      R2_PUBLIC_URL: ' "MY_PUBLIC_URL" ',
    }
  );
  assert.equal(r2PlaceholderStatusRes.status, 200);
  assert.deepEqual(await r2PlaceholderStatusRes.json(), {
    provider: 'cloudflare-r2',
    configured: true,
    mode: 'r2-binding',
    publicUrlConfigured: false,
  });

  const r2PublicStatusRes = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/api/storage/status'),
    {
      R2_BUCKET: createMockR2Bucket(),
      R2_PUBLIC_URL: ' " https://pub-test-domain.r2.dev/ " ',
    }
  );
  assert.equal(r2PublicStatusRes.status, 200);
  assert.deepEqual(await r2PublicStatusRes.json(), {
    provider: 'cloudflare-r2',
    configured: true,
    mode: 'r2-binding',
    publicUrlConfigured: true,
  });
});

test('Worker static asset routing serves /admin and /landingpage cleanly with trailing-slash redirects and root fallback', async () => {
  const app = createWorkerApp();

  const multiPageAssets: Fetcher = {
    async fetch(input: RequestInfo | URL) {
      const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
      if (url.pathname === '/admin/index.html') {
        return new Response('<html><title>Admin App</title></html>', { status: 200 });
      }
      if (url.pathname === '/seller/index.html') {
        return new Response('<html><title>Seller Portal</title></html>', { status: 200 });
      }
      if (url.pathname === '/seller/assets/app.js') {
        return new Response('console.log("seller");', { status: 200 });
      }
      if (url.pathname === '/landingpage/index.html') {
        return new Response('<html><title>Landing App</title></html>', { status: 200 });
      }
      if (url.pathname === '/index.html') {
        return new Response('<html><title>Main App</title></html>', { status: 200 });
      }
      // Simulate Cloudflare Wrangler "not_found_handling: single-page-application" returning root /index.html for unknown SPA paths
      if (!/\.[a-z0-9]+$/i.test(url.pathname)) {
        return new Response('<html><title>Main App</title></html>', { status: 200 });
      }
      return new Response('Not found', { status: 404 });
    },
  } as unknown as Fetcher;

  const adminNoSlash = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/admin?autostart=1'),
    { ASSETS: multiPageAssets }
  );
  assert.equal(adminNoSlash.status, 301);
  assert.equal(adminNoSlash.headers.get('location'), '/admin/?autostart=1');

  const adminSlash = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/admin/'),
    { ASSETS: multiPageAssets }
  );
  assert.equal(adminSlash.status, 200);
  assert.equal((await adminSlash.text()).includes('Admin App'), true);

  const adminSubpath = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/admin/users'),
    { ASSETS: multiPageAssets }
  );
  assert.equal(adminSubpath.status, 200);
  assert.equal((await adminSubpath.text()).includes('Admin App'), true);

  const sellerNoSlash = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/seller?tab=orders'),
    { ASSETS: multiPageAssets }
  );
  assert.equal(sellerNoSlash.status, 301);
  assert.equal(sellerNoSlash.headers.get('location'), '/seller/?tab=orders');

  const sellerSso = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/seller/sso?code=one_time_123'),
    { ASSETS: multiPageAssets }
  );
  assert.equal(sellerSso.status, 200);
  assert.equal((await sellerSso.text()).includes('Seller Portal'), true);

  const sellerAsset = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/seller/assets/app.js'),
    { ASSETS: multiPageAssets }
  );
  assert.equal(sellerAsset.status, 200);
  assert.equal((await sellerAsset.text()).includes('console.log("seller")'), true);

  const landingNoSlash = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/landing?ref=nav'),
    { ASSETS: multiPageAssets }
  );
  assert.equal(landingNoSlash.status, 301);
  assert.equal(landingNoSlash.headers.get('location'), '/landingpage/?ref=nav');

  const landingSlash = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/landingpage/'),
    { ASSETS: multiPageAssets }
  );
  assert.equal(landingSlash.status, 200);
  assert.equal((await landingSlash.text()).includes('Landing App'), true);

  // Dedicated standalone admin worker (dist-admin/ has index.html only at root)
  const standaloneAdminAssets: Fetcher = {
    async fetch(input: RequestInfo | URL) {
      const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
      if (url.pathname === '/index.html') {
        return new Response('<html><title>Standalone Admin</title></html>', { status: 200 });
      }
      return new Response('Not found', { status: 404 });
    },
  } as unknown as Fetcher;

  const standaloneAdminRes = await app.fetch(
    new Request('https://looma-admin.prigidcollection.workers.dev/admin/'),
    { ASSETS: standaloneAdminAssets }
  );
  assert.equal(standaloneAdminRes.status, 200);
  assert.equal((await standaloneAdminRes.text()).includes('Standalone Admin'), true);

  // Real Cloudflare Workers Static Assets (auto-trailing-slash) returns 307 for */index.html -> */
  const cfCanonicalAssets: Fetcher = {
    async fetch(input: RequestInfo | URL) {
      const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
      if (url.pathname === '/seller/index.html') {
        return new Response(null, { status: 307, headers: { location: '/seller/' } });
      }
      if (url.pathname === '/seller/') {
        return new Response('<html><title>Seller Portal CF</title></html>', { status: 200 });
      }
      if (url.pathname === '/admin/index.html') {
        return new Response(null, { status: 307, headers: { location: '/admin/' } });
      }
      if (url.pathname === '/admin/') {
        return new Response('<html><title>Admin App CF</title></html>', { status: 200 });
      }
      if (url.pathname === '/landingpage/index.html') {
        return new Response(null, { status: 307, headers: { location: '/landingpage/' } });
      }
      if (url.pathname === '/landingpage/') {
        return new Response('<html><title>Landing App CF</title></html>', { status: 200 });
      }
      if (url.pathname === '/index.html') {
        return new Response(null, { status: 307, headers: { location: '/' } });
      }
      return new Response('<html><title>Main App CF</title></html>', { status: 200 });
    },
  } as unknown as Fetcher;

  const cfSellerSlash = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/seller/'),
    { ASSETS: cfCanonicalAssets }
  );
  assert.equal(cfSellerSlash.status, 200);
  assert.equal((await cfSellerSlash.text()).includes('Seller Portal CF'), true);

  const cfSellerSubpath = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/seller/sso?code=abc'),
    { ASSETS: cfCanonicalAssets }
  );
  assert.equal(cfSellerSubpath.status, 200);
  assert.equal((await cfSellerSubpath.text()).includes('Seller Portal CF'), true);

  const cfAdminSlash = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/admin/'),
    { ASSETS: cfCanonicalAssets }
  );
  assert.equal(cfAdminSlash.status, 200);
  assert.equal((await cfAdminSlash.text()).includes('Admin App CF'), true);

  const cfLandingSlash = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/landingpage/'),
    { ASSETS: cfCanonicalAssets }
  );
  assert.equal(cfLandingSlash.status, 200);
  assert.equal((await cfLandingSlash.text()).includes('Landing App CF'), true);
});

test('Worker commerce and marketplace proxy routes report status, block admin paths, and enforce SSO auth', async () => {
  const app = createWorkerApp();

  // Status when unconfigured (no env passed)
  const unconfiguredStatusRes = await app.fetch(
    new Request('https://looma.internal/api/commerce/status')
  );
  assert.equal(unconfiguredStatusRes.status, 200);
  const unconfiguredData = (await unconfiguredStatusRes.json()) as {
    configured: boolean;
    upstreamConfigured: boolean;
    ssoConfigured: boolean;
  };
  assert.equal(unconfiguredData.configured, false);
  assert.equal(unconfiguredData.upstreamConfigured, false);
  assert.equal(unconfiguredData.ssoConfigured, false);

  // Status when configured
  const configuredStatusRes = await app.fetch(
    new Request('https://looma.internal/api/commerce/status'),
    {
      COMMERCE_API_URL: 'https://commerce.example.com',
      COMMERCE_INTERNAL_SSO_SECRET: 'sso_secret_123',
    }
  );
  assert.equal(configuredStatusRes.status, 200);
  const configuredData = (await configuredStatusRes.json()) as {
    configured: boolean;
    upstreamConfigured: boolean;
    ssoConfigured: boolean;
  };
  assert.equal(configuredData.configured, true);
  assert.equal(configuredData.upstreamConfigured, true);
  assert.equal(configuredData.ssoConfigured, true);

  // Unconfigured /api/marketplace/* gracefully reports 503 for Firestore fallback
  const unconfiguredProductsRes = await app.fetch(
    new Request('https://looma.internal/api/marketplace/products')
  );
  assert.equal(unconfiguredProductsRes.status, 503);
  const productsErr = (await unconfiguredProductsRes.json()) as { code: string };
  assert.equal(productsErr.code, 'COMMERCE_PROXY_UNCONFIGURED');

  // Public commerce internal/admin bypass paths are strictly blocked
  const adminBlockedRes = await app.fetch(
    new Request('https://looma.internal/api/commerce/platform-admin/users')
  );
  assert.equal(adminBlockedRes.status, 403);

  // /api/commerce/sso/authorize requires verified Firebase Bearer token
  const ssoUnauthRes = await app.fetch(
    new Request('https://looma.internal/api/commerce/sso/authorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ businessProfileId: 'bp_1' }),
    })
  );
  assert.equal(ssoUnauthRes.status, 401);
});

test('Worker SSO authorize/revoke/status and Commerce proxy enforce membership, absolute redirectUrl, header sanitization, and fail-closed config', async () => {
  clearJwkCacheForTests();
  const ownerAuth = await setupAuthFixture('owner_uid_1', true);
  const editorAuth = await setupAuthFixture('editor_uid_1', true);
  const outsiderAuth = await setupAuthFixture('outsider_uid_1', true);
  const originalFetch = globalThis.fetch;

  const capturedUpstreamRequests: Array<{
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: string;
  }> = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const reqObj = input instanceof Request ? input : null;
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

    if (url.includes('googleapis.com/service_accounts/v1/jwk/securetoken')) {
      return new Response(
        JSON.stringify({ keys: [ownerAuth.publicJwk, editorAuth.publicJwk, outsiderAuth.publicJwk] }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' },
        }
      );
    }

    if (url.includes('identitytoolkit.googleapis.com/v1/accounts:lookup')) {
      const parsedBody = JSON.parse(String(init?.body || '{}')) as { idToken?: string };
      const uid =
        parsedBody.idToken === editorAuth.token
          ? 'editor_uid_1'
          : parsedBody.idToken === outsiderAuth.token
            ? 'outsider_uid_1'
            : 'owner_uid_1';
      return new Response(
        JSON.stringify({
          users: [{ localId: uid, email: `${uid}@looma.app`, emailVerified: true, disabled: false }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url.includes('firestore.googleapis.com/v1/projects/')) {
      if (url.endsWith('/documents/businessProfiles/bp_active')) {
        return new Response(
          JSON.stringify({
            fields: {
              status: { stringValue: 'ACTIVE' },
              slug: { stringValue: 'atelier-one' },
              displayName: { stringValue: 'Atelier One' },
              currency: { stringValue: 'USD' },
              ownerUid: { stringValue: 'owner_uid_1' },
              commerceStoreId: { stringValue: 'store-atelier-1' },
              commerceStoreSlug: { stringValue: 'atelier-one' },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/documents/businessProfiles/bp_suspended')) {
        return new Response(
          JSON.stringify({
            fields: {
              status: { stringValue: 'SUSPENDED' },
              ownerUid: { stringValue: 'owner_uid_1' },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/documents/businessMemberships/bp_active_owner_uid_1')) {
        return new Response(
          JSON.stringify({
            fields: { status: { stringValue: 'ACTIVE' }, role: { stringValue: 'OWNER' } },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/documents/businessMemberships/bp_active_editor_uid_1')) {
        return new Response(
          JSON.stringify({
            fields: { status: { stringValue: 'ACTIVE' }, role: { stringValue: 'EDITOR' } },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/documents/businessMemberships/bp_active_outsider_uid_1')) {
        return new Response(
          JSON.stringify({
            fields: { status: { stringValue: 'REVOKED' }, role: { stringValue: 'ADMIN' } },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ error: { status: 'NOT_FOUND' } }), { status: 404 });
    }

    if (url.startsWith('https://looma-commerce-api.onrender.com/')) {
      const headersRecord: Record<string, string> = {};
      const hdrs = new Headers(init?.headers || reqObj?.headers);
      hdrs.forEach((v, k) => {
        headersRecord[k.toLowerCase()] = v;
      });
      const bodyText = typeof init?.body === 'string' ? init.body : undefined;
      capturedUpstreamRequests.push({
        url,
        method: init?.method || reqObj?.method || 'GET',
        headers: headersRecord,
        body: bodyText,
      });

      if (url === 'https://looma-commerce-api.onrender.com/api/internal/sso/issue-code') {
        const payload = JSON.parse(bodyText || '{}') as { role?: string };
        return new Response(
          JSON.stringify({
            code: `code_for_${(payload.role || 'unknown').toLowerCase()}`,
            storeId: 'store-atelier-1',
            storeSlug: 'atelier-one',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url === 'https://looma-commerce-api.onrender.com/api/internal/sessions/revoke') {
        return new Response(JSON.stringify({ ok: true, revoked: 1 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ ok: true, proxied: url }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return originalFetch(input, init);
  }) as typeof fetch;

  try {
    const app = createWorkerApp();
    const env: WorkerEnv = {
      ASSETS: createMockAssets(),
      FIREBASE_PROJECT_ID: ownerAuth.projectId,
      FIREBASE_API_KEY: 'firebase-test-key',
      FIREBASE_DATABASE_ID: 'ai-studio-test',
      COMMERCE_API_URL: 'https://looma-commerce-api.onrender.com/',
      COMMERCE_INTERNAL_SSO_SECRET: 'super_secret_sso_value_never_exposed',
    };

    // 1. /api/commerce/status never leaks secret
    const statusRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/commerce/status'),
      env
    );
    assert.equal(statusRes.status, 200);
    const statusText = await statusRes.text();
    assert.equal(statusText.includes('super_secret_sso_value_never_exposed'), false);
    const statusJson = JSON.parse(statusText) as {
      ssoConfigured: boolean;
      adminDashboardUrl: string;
    };
    assert.equal(statusJson.ssoConfigured, true);
    assert.equal(statusJson.adminDashboardUrl, 'https://looma-commerce-api.onrender.com/seller');

    // 2. Fail closed with 503 if SSO config missing or dashboard URL invalid before hitting Firestore/Commerce
    const missingSecretRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/commerce/sso/authorize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ownerAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ businessProfileId: 'bp_active' }),
      }),
      { ...env, COMMERCE_INTERNAL_SSO_SECRET: '' }
    );
    assert.equal(missingSecretRes.status, 503);
    assert.equal(((await missingSecretRes.json()) as { code: string }).code, 'COMMERCE_SSO_UNCONFIGURED');

    // 3. Reject suspended BP and revoked member
    const suspendedRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/commerce/sso/authorize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ownerAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ businessProfileId: 'bp_suspended' }),
      }),
      env
    );
    assert.equal(suspendedRes.status, 403);

    const revokedMemberRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/commerce/sso/authorize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${outsiderAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ businessProfileId: 'bp_active' }),
      }),
      env
    );
    assert.equal(revokedMemberRes.status, 403);

    // 4. Valid active owner SSO launch returns absolute URL to external Seller Portal (never relative)
    const ownerSsoRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/commerce/sso/authorize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ownerAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ businessProfileId: 'bp_active' }),
      }),
      env
    );
    assert.equal(ownerSsoRes.status, 200);
    const ownerSsoJson = (await ownerSsoRes.json()) as {
      ok: boolean;
      storeId: string;
      redirectUrl: string;
    };
    assert.equal(ownerSsoJson.ok, true);
    assert.equal(ownerSsoJson.storeId, 'store-atelier-1');
    assert.equal(
      ownerSsoJson.redirectUrl,
      'https://looma-commerce-api.onrender.com/seller/sso?code=code_for_owner'
    );

    // 5. Proxy /api/posts & /api/commerce/admin/* strips x-looma-* spoofed headers and x-store-id overrides
    const postsProxyRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/posts?storeId=evil-tenant', {
        method: 'GET',
        headers: {
          'X-Looma-Internal-Secret': 'forged',
          'X-Store-Id': 'evil-tenant',
        },
      }),
      env
    );
    assert.equal(postsProxyRes.status, 200);
    const proxiedPostReq = capturedUpstreamRequests.find((r) =>
      r.url.startsWith('https://looma-commerce-api.onrender.com/api/posts')
    );
    assert.ok(proxiedPostReq);
    assert.equal(proxiedPostReq.url, 'https://looma-commerce-api.onrender.com/api/posts');
    assert.equal(proxiedPostReq.headers['x-looma-internal-secret'], undefined);
    assert.equal(proxiedPostReq.headers['x-store-id'], undefined);

    // 6. Editor cannot call /api/commerce/sso/revoke (403); Owner can (200)
    const editorRevokeRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/commerce/sso/revoke', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${editorAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ businessProfileId: 'bp_active', email: 'staff@looma.app', removeMember: true }),
      }),
      env
    );
    assert.equal(editorRevokeRes.status, 403);

    const ownerRevokeRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/commerce/sso/revoke', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ownerAuth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ businessProfileId: 'bp_active', email: 'staff@looma.app', removeMember: true }),
      }),
      env
    );
    assert.equal(ownerRevokeRes.status, 200);
    const revokeUpstream = capturedUpstreamRequests.find((r) =>
      r.url.endsWith('/api/internal/sessions/revoke')
    );
    assert.ok(revokeUpstream);
    assert.equal(revokeUpstream.headers['x-looma-internal-secret'], 'super_secret_sso_value_never_exposed');
  } finally {
    globalThis.fetch = originalFetch;
    clearJwkCacheForTests();
  }
});

test('Worker routes Commerce API proxy and internal SSO calls through COMMERCE_SERVICE binding when bound', async () => {
  const originalFetch = globalThis.fetch;
  clearJwkCacheForTests();

  const auth = await setupAuthFixture('service_binding_owner', true);
  const serviceBindingCalls: Array<{ url: string; headers: Record<string, string> }> = [];
  const externalFetchCalls: string[] = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

    if (url.includes('googleapis.com/service_accounts/v1/jwk/securetoken')) {
      return new Response(JSON.stringify({ keys: [auth.publicJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' },
      });
    }
    if (url.includes('identitytoolkit.googleapis.com/v1/accounts:lookup')) {
      return new Response(
        JSON.stringify({
          users: [{ localId: 'service_binding_owner', email: 'owner@looma.app', emailVerified: true, disabled: false }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes('firestore.googleapis.com/v1/projects/')) {
      if (url.endsWith('/documents/businessProfiles/bp_cf_worker')) {
        return new Response(
          JSON.stringify({
            fields: {
              ownerUid: { stringValue: 'service_binding_owner' },
              status: { stringValue: 'ACTIVE' },
              slug: { stringValue: 'atelier-cf' },
              name: { stringValue: 'Atelier CF' },
              commerceStoreId: { stringValue: 'store-cf-1' },
              commerceStoreSlug: { stringValue: 'atelier-cf' },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/documents/businessMemberships/bp_cf_worker_service_binding_owner')) {
        return new Response(
          JSON.stringify({
            fields: {
              role: { stringValue: 'OWNER' },
              status: { stringValue: 'ACTIVE' },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ error: { status: 'NOT_FOUND' } }), { status: 404 });
    }

    externalFetchCalls.push(url);
    return originalFetch(input, init);
  }) as typeof fetch;

  const mockCommerceService: Fetcher = {
    async fetch(input: RequestInfo | URL, init?: RequestInit) {
      const req = input instanceof Request ? input : new Request(input, init);
      const headersObj: Record<string, string> = {};
      req.headers.forEach((v, k) => {
        headersObj[k] = v;
      });
      serviceBindingCalls.push({ url: req.url, headers: headersObj });
      if (req.url.endsWith('/api/internal/sso/issue-code')) {
        return new Response(
          JSON.stringify({
            code: 'cf_service_code_1',
            storeId: 'store-cf-1',
            storeSlug: 'atelier-cf',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ ok: true, via: 'service-binding' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  } as unknown as Fetcher;

  try {
    const app = createWorkerApp();
    const env: WorkerEnv = {
      ASSETS: createMockAssets(),
      FIREBASE_PROJECT_ID: auth.projectId,
      FIREBASE_API_KEY: 'test_api_key',
      PUBLIC_APP_URL: 'https://looma.prigidcollection.workers.dev',
      COMMERCE_API_URL: 'https://looma-commerce-api.prigidcollection.workers.dev',
      COMMERCE_INTERNAL_SSO_SECRET: 'internal_secret_cf_test',
      COMMERCE_SERVICE: mockCommerceService,
    };

    const marketRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/marketplace/products'),
      env
    );
    assert.equal(marketRes.status, 200);
    assert.deepEqual(await marketRes.json(), { ok: true, via: 'service-binding' });

    const ssoRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/commerce/sso/authorize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${auth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ businessProfileId: 'bp_cf_worker' }),
      }),
      env
    );
    assert.equal(ssoRes.status, 200);
    const ssoJson = (await ssoRes.json()) as { redirectUrl: string };
    assert.equal(
      ssoJson.redirectUrl,
      'https://looma.prigidcollection.workers.dev/seller/sso?code=cf_service_code_1'
    );

    assert.equal(externalFetchCalls.length, 0);
    assert.equal(
      serviceBindingCalls.some((c) => c.url === 'https://looma-commerce-api.prigidcollection.workers.dev/api/marketplace/products'),
      true
    );
    assert.equal(
      serviceBindingCalls.some((c) => c.url === 'https://looma-commerce-api.prigidcollection.workers.dev/api/internal/sso/issue-code'),
      true
    );
  } finally {
    globalThis.fetch = originalFetch;
    clearJwkCacheForTests();
  }
});

test('Worker coalesces concurrent duplicate order submissions and replays cached response per user + X-Idempotency-Key', async () => {
  const originalFetch = globalThis.fetch;
  clearJwkCacheForTests();

  const aliceAuth = await setupAuthFixture('alice_buyer', true);
  const bobAuth = await setupAuthFixture('bob_buyer', true);
  let upstreamOfflineCalls = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

    if (url.includes('googleapis.com/service_accounts/v1/jwk/securetoken')) {
      return new Response(JSON.stringify({ keys: [aliceAuth.publicJwk, bobAuth.publicJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' },
      });
    }
    if (url.includes('identitytoolkit.googleapis.com/v1/accounts:lookup')) {
      const parsedBody = JSON.parse(String(init?.body || '{}')) as { idToken?: string };
      const uid = parsedBody.idToken === bobAuth.token ? 'bob_buyer' : 'alice_buyer';
      return new Response(
        JSON.stringify({
          users: [{ localId: uid, email: `${uid}@looma.app`, emailVerified: true, disabled: false }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return originalFetch(input, init);
  }) as typeof fetch;

  const mockCommerceService: Fetcher = {
    async fetch(input: RequestInfo | URL, init?: RequestInit) {
      const req = input instanceof Request ? input : new Request(input, init);
      if (req.url.endsWith('/api/marketplace/orders/offline')) {
        upstreamOfflineCalls += 1;
        const callIndex = upstreamOfflineCalls;
        await new Promise((resolve) => setTimeout(resolve, 25));
        return new Response(JSON.stringify({ order: { id: `ord_upstream_${callIndex}`, status: 'PENDING' } }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ error: 'unexpected' }), { status: 404 });
    },
  } as unknown as Fetcher;

  try {
    const app = createWorkerApp();
    const env: WorkerEnv = {
      ASSETS: createMockAssets(),
      FIREBASE_PROJECT_ID: aliceAuth.projectId,
      FIREBASE_API_KEY: 'test_api_key',
      COMMERCE_API_URL: 'https://looma-commerce-api.prigidcollection.workers.dev',
      COMMERCE_SERVICE: mockCommerceService,
    };

    const makeReq = (token: string, idempotencyKey: string) =>
      app.fetch(
        new Request('https://looma.example.com/api/marketplace/orders/offline', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            'X-Idempotency-Key': idempotencyKey,
          },
          body: JSON.stringify({ storeId: 'store_1', items: [{ productId: 'p1', quantity: 1 }] }),
        }),
        env
      );

    // Concurrent duplicate submits by Alice with same X-Idempotency-Key coalesce to 1 upstream call
    const [res1, res2] = await Promise.all([
      makeReq(aliceAuth.token, 'ord_same_key_123'),
      makeReq(aliceAuth.token, 'ord_same_key_123'),
    ]);
    assert.equal(res1.status, 201);
    const replays = [res1.headers.get('X-Idempotent-Replay'), res2.headers.get('X-Idempotent-Replay')];
    assert.equal(replays.includes('true'), true);

    // Sequential retry by Alice replays cached response without calling upstream
    const res3 = await makeReq(aliceAuth.token, 'ord_same_key_123');
    assert.equal(res3.status, 201);
    assert.equal(res3.headers.get('X-Idempotent-Replay'), 'true');
    assert.equal(upstreamOfflineCalls, 1);
    const body3 = (await res3.json()) as { order: { id: string } };
    assert.equal(body3.order.id, 'ord_upstream_1');

    // Different user using same key is scoped separately (security isolation)
    const bobRes = await makeReq(bobAuth.token, 'ord_same_key_123');
    assert.equal(bobRes.status, 201);
    assert.equal(bobRes.headers.get('X-Idempotent-Replay'), null);
    assert.equal(upstreamOfflineCalls, 2);
  } finally {
    globalThis.fetch = originalFetch;
    clearJwkCacheForTests();
  }
});

test('Worker validates X-Active-Profile-Id ownership/membership and isolates profile context, storage listing, SSO, and orders', async () => {
  const originalFetch = globalThis.fetch;
  clearJwkCacheForTests();

  const ownerAuth = await setupAuthFixture('owner_uid_ctx', true);
  const outsiderAuth = await setupAuthFixture('outsider_uid_ctx', true);

  const mockBucketObjects: Array<{
    key: string;
    size: number;
    etag: string;
    uploaded: Date;
    httpMetadata: { contentType: string };
    customMetadata: Record<string, string>;
  }> = [];

  const r2Bucket = {
    async head(key: string) {
      return mockBucketObjects.find((o) => o.key === key) || null;
    },
    async put(
      key: string,
      value: Uint8Array,
      opts?: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> }
    ) {
      mockBucketObjects.push({
        key,
        size: value.byteLength,
        etag: `etag-${key}`,
        uploaded: new Date('2026-12-01T00:00:00Z'),
        httpMetadata: { contentType: opts?.httpMetadata?.contentType || 'image/png' },
        customMetadata: opts?.customMetadata || {},
      });
    },
    async get() {
      return null;
    },
    async delete() {},
    async list(opts?: { prefix?: string; limit?: number }) {
      const prefix = opts?.prefix || '';
      return {
        objects: mockBucketObjects.filter((o) => o.key.startsWith(prefix)),
      };
    },
  } as unknown as R2Bucket;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

    if (url.includes('googleapis.com/service_accounts/v1/jwk/securetoken')) {
      return new Response(JSON.stringify({ keys: [ownerAuth.publicJwk, outsiderAuth.publicJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' },
      });
    }
    if (url.includes('identitytoolkit.googleapis.com/v1/accounts:lookup')) {
      const parsedBody = JSON.parse(String(init?.body || '{}')) as { idToken?: string };
      const uid = parsedBody.idToken === outsiderAuth.token ? 'outsider_uid_ctx' : 'owner_uid_ctx';
      return new Response(
        JSON.stringify({
          users: [{ localId: uid, email: `${uid}@looma.app`, emailVerified: true, disabled: false }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes('firestore.googleapis.com/v1/projects/')) {
      if (url.endsWith('/documents/businessProfiles/bp_studio_owned')) {
        return new Response(
          JSON.stringify({
            fields: {
              status: { stringValue: 'ACTIVE' },
              slug: { stringValue: 'studio-owned' },
              displayName: { stringValue: 'Studio Owned' },
              currency: { stringValue: 'USD' },
              ownerUid: { stringValue: 'owner_uid_ctx' },
              commerceStoreId: { stringValue: 'store_owned_1' },
              commerceStoreSlug: { stringValue: 'studio-owned' },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/documents/businessMemberships/bp_studio_owned_owner_uid_ctx')) {
        return new Response(
          JSON.stringify({
            fields: { status: { stringValue: 'ACTIVE' }, role: { stringValue: 'OWNER' } },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ error: { status: 'NOT_FOUND' } }), { status: 404 });
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  const mockCommerceService: Fetcher = {
    async fetch(input: RequestInfo | URL, init?: RequestInit) {
      const req = input instanceof Request ? input : new Request(input, init);
      if (req.url.endsWith('/api/internal/sso/issue-code')) {
        return new Response(
          JSON.stringify({ code: 'ctx_code_1', storeId: 'store_owned_1', storeSlug: 'studio-owned' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ orders: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  } as unknown as Fetcher;

  try {
    const app = createWorkerApp();
    const env: WorkerEnv = {
      ASSETS: createMockAssets(),
      R2_BUCKET: r2Bucket,
      FIREBASE_PROJECT_ID: ownerAuth.projectId,
      FIREBASE_API_KEY: 'test_api_key',
      PUBLIC_APP_URL: 'https://looma.prigidcollection.workers.dev',
      COMMERCE_API_URL: 'https://looma-commerce-api.prigidcollection.workers.dev',
      COMMERCE_INTERNAL_SSO_SECRET: 'internal_secret_test',
      COMMERCE_SERVICE: mockCommerceService,
    };

    // 1. /api/profile/context requires explicit X-Active-Profile-Id header
    const missingHdrRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/profile/context', {
        headers: { Authorization: `Bearer ${ownerAuth.token}` },
      }),
      env
    );
    assert.equal(missingHdrRes.status, 400);

    // 2. Spoofing another user's personal profile ID returns 403
    const spoofedPersonalRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/profile/context', {
        headers: {
          Authorization: `Bearer ${ownerAuth.token}`,
          'X-Active-Profile-Id': 'outsider_uid_ctx',
          'X-Active-Profile-Type': 'personal',
        },
      }),
      env
    );
    assert.equal(spoofedPersonalRes.status, 403);

    // 3. Outsider claiming active business profile returns 403
    const outsiderBizRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/profile/context', {
        headers: {
          Authorization: `Bearer ${outsiderAuth.token}`,
          'X-Active-Profile-Id': 'bp_studio_owned',
          'X-Active-Profile-Type': 'business',
        },
      }),
      env
    );
    assert.equal(outsiderBizRes.status, 403);

    // 4. Owner gets clean isolated personal or business context matching sent header
    const personalCtxRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/profile/context', {
        headers: {
          Authorization: `Bearer ${ownerAuth.token}`,
          'X-Active-Profile-Id': 'owner_uid_ctx',
          'X-Active-Profile-Type': 'personal',
        },
      }),
      env
    );
    assert.equal(personalCtxRes.status, 200);
    const personalCtx = (await personalCtxRes.json()) as { profileType: string; profileId: string; businessProfile?: unknown };
    assert.equal(personalCtx.profileType, 'personal');
    assert.equal(personalCtx.profileId, 'owner_uid_ctx');
    assert.equal(personalCtx.businessProfile, undefined);

    const bizCtxRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/profile/context', {
        headers: {
          Authorization: `Bearer ${ownerAuth.token}`,
          'X-Active-Profile-Id': 'bp_studio_owned',
          'X-Active-Profile-Type': 'business',
        },
      }),
      env
    );
    assert.equal(bizCtxRes.status, 200);
    const bizCtx = (await bizCtxRes.json()) as { profileType: string; profileId: string; role: string };
    assert.equal(bizCtx.profileType, 'business');
    assert.equal(bizCtx.profileId, 'bp_studio_owned');
    assert.equal(bizCtx.role, 'OWNER');

    // 5. Business SSO endpoint rejects personal active profile mismatch (403), allows matching business profile
    const personalCallingSso = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/commerce/sso/authorize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ownerAuth.token}`,
          'Content-Type': 'application/json',
          'X-Active-Profile-Id': 'owner_uid_ctx',
          'X-Active-Profile-Type': 'personal',
        },
        body: JSON.stringify({ businessProfileId: 'bp_studio_owned' }),
      }),
      env
    );
    assert.equal(personalCallingSso.status, 403);

    // 6. Marketplace orders/mine blocked in business mode, orders/selling blocked in personal mode
    const mineInBiz = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/marketplace/orders/mine', {
        headers: {
          Authorization: `Bearer ${ownerAuth.token}`,
          'X-Active-Profile-Id': 'bp_studio_owned',
          'X-Active-Profile-Type': 'business',
        },
      }),
      env
    );
    assert.equal(mineInBiz.status, 403);

    const sellingInPersonal = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/marketplace/orders/selling', {
        headers: {
          Authorization: `Bearer ${ownerAuth.token}`,
          'X-Active-Profile-Id': 'owner_uid_ctx',
          'X-Active-Profile-Type': 'personal',
        },
      }),
      env
    );
    assert.equal(sellingInPersonal.status, 403);

    // 7. Storage upload & list scope strictly by active profile ID
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
    await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/storage/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ownerAuth.token}`,
          'X-Filename': 'personal.png',
          'X-Content-Type': 'image/png',
          'X-Active-Profile-Id': 'owner_uid_ctx',
          'X-Active-Profile-Type': 'personal',
        },
        body: pngBytes,
      }),
      env
    );
    await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/storage/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ownerAuth.token}`,
          'X-Filename': 'biz.png',
          'X-Content-Type': 'image/png',
          'X-Active-Profile-Id': 'bp_studio_owned',
          'X-Active-Profile-Type': 'business',
        },
        body: pngBytes,
      }),
      env
    );

    const personalList = (await (
      await app.fetch(
        new Request('https://looma.prigidcollection.workers.dev/api/storage/list', {
          headers: {
            Authorization: `Bearer ${ownerAuth.token}`,
            'X-Active-Profile-Id': 'owner_uid_ctx',
            'X-Active-Profile-Type': 'personal',
          },
        }),
        env
      )
    ).json()) as { items: Array<{ key: string }> };
    const bizList = (await (
      await app.fetch(
        new Request('https://looma.prigidcollection.workers.dev/api/storage/list', {
          headers: {
            Authorization: `Bearer ${ownerAuth.token}`,
            'X-Active-Profile-Id': 'bp_studio_owned',
            'X-Active-Profile-Type': 'business',
          },
        }),
        env
      )
    ).json()) as { items: Array<{ key: string }> };

    assert.equal(personalList.items.length, 1);
    assert.equal(bizList.items.length, 1);
    assert.notEqual(personalList.items[0].key, bizList.items[0].key);
  } finally {
    globalThis.fetch = originalFetch;
    clearJwkCacheForTests();
  }
});

test('Worker admin commerce SSO status and rotation endpoints enforce admin auth and zero secret leakage', async () => {
  const originalFetch = globalThis.fetch;
  const origStoragePath = process.env.SSO_SECRET_STORAGE_PATH;
  const origPrimary = process.env.COMMERCE_INTERNAL_SSO_SECRET;
  const origPrev = process.env.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET;
  const fsMod = await import('node:fs');
  const osMod = await import('node:os');
  const pathMod = await import('node:path');
  const tmpDir = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'worker-sso-test-'));
  process.env.SSO_SECRET_STORAGE_PATH = pathMod.join(tmpDir, 'sso-secret.json');
  clearJwkCacheForTests();

  const adminAuth = await setupAuthFixture('admin_uid', true, 'prigidholdings@gmail.com');
  const userAuth = await setupAuthFixture('user_uid', true, 'regular@looma.app');

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

    if (url.includes('googleapis.com/service_accounts/v1/jwk/securetoken')) {
      return new Response(JSON.stringify({ keys: [adminAuth.publicJwk, userAuth.publicJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' },
      });
    }

    if (url.includes('identitytoolkit.googleapis.com/v1/accounts:lookup')) {
      const parsedBody = JSON.parse(String(init?.body || '{}')) as { idToken?: string };
      const isAdm = parsedBody.idToken === adminAuth.token;
      return new Response(
        JSON.stringify({
          users: [
            {
              localId: isAdm ? 'admin_uid' : 'user_uid',
              email: isAdm ? 'prigidholdings@gmail.com' : 'regular@looma.app',
              emailVerified: true,
              disabled: false,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return originalFetch(input, init);
  }) as typeof fetch;

  try {
    const app = createWorkerApp();
    const env: WorkerEnv = {
      ASSETS: createMockAssets(),
      FIREBASE_PROJECT_ID: adminAuth.projectId,
      FIREBASE_API_KEY: 'test-api-key',
      COMMERCE_API_URL: 'https://looma-commerce-api.prigidcollection.workers.dev',
      COMMERCE_INTERNAL_SSO_SECRET: 'test_sso_secret_value_123',
    };

    // 1. Non-admin is rejected with 403
    const forbiddenRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/admin/commerce/sso/status', {
        headers: { Authorization: `Bearer ${userAuth.token}` },
      }),
      env
    );
    assert.equal(forbiddenRes.status, 403);

    // 2. Admin receives status with zero secret leakage
    const statusRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/admin/commerce/sso/status', {
        headers: { Authorization: `Bearer ${adminAuth.token}` },
      }),
      env
    );
    assert.equal(statusRes.status, 200);
    const statusText = await statusRes.text();
    assert.equal(statusText.includes('test_sso_secret_value_123'), false, 'Secret must never be exposed');
    const statusJson = JSON.parse(statusText) as { ok: boolean; configured: boolean; ssoStatus: string };
    assert.equal(statusJson.ok, true);
    assert.equal(statusJson.configured, true);
    assert.equal(statusJson.ssoStatus, 'configured');

    // 3. Admin can trigger rotation
    const rotateRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/admin/commerce/sso/rotate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminAuth.token}` },
      }),
      env
    );
    assert.equal(rotateRes.status, 200);
    const rotateJson = (await rotateRes.json()) as { ok: boolean; rotated: boolean };
    assert.equal(rotateJson.ok, true);
    assert.equal(rotateJson.rotated, true);
  } finally {
    globalThis.fetch = originalFetch;
    if (origStoragePath !== undefined) process.env.SSO_SECRET_STORAGE_PATH = origStoragePath;
    else delete process.env.SSO_SECRET_STORAGE_PATH;
    if (origPrimary !== undefined) process.env.COMMERCE_INTERNAL_SSO_SECRET = origPrimary;
    else delete process.env.COMMERCE_INTERNAL_SSO_SECRET;
    if (origPrev !== undefined) process.env.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET = origPrev;
    else delete process.env.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET;
    fsMod.rmSync(tmpDir, { recursive: true, force: true });
    clearJwkCacheForTests();
  }
});

test('Worker allows public GET /api/commerce/payments/checkout-config when X-Active-Profile-Id is sent without Authorization and strips unverified profile headers', async () => {
  const app = createWorkerApp();
  const capturedUpstreamHeaders: Array<Record<string, string>> = [];
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const hdrs = new Headers(init?.headers);
    const out: Record<string, string> = {};
    hdrs.forEach((v, k) => {
      out[k.toLowerCase()] = v;
    });
    capturedUpstreamHeaders.push(out);
    return new Response(
      JSON.stringify({
        activeProvider: 'loomapay',
        activeProviders: [{ provider: 'loomapay', name: 'Looma Pay' }],
        currency: 'USD',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const res = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/commerce/payments/checkout-config', {
        method: 'GET',
        headers: {
          'X-Store-Id': 'store-2e1aa9db76a7',
          'X-Active-Profile-Id': 'bp_1795109602056_hvj6qhi5',
          'X-Active-Profile-Type': 'business',
        },
      }),
      {
        COMMERCE_API_URL: 'https://commerce.example.test',
      }
    );
    assert.equal(res.status, 200);
    const body = (await res.json()) as { activeProvider: string };
    assert.equal(body.activeProvider, 'loomapay');
    assert.equal(capturedUpstreamHeaders.length, 1);
    assert.equal(capturedUpstreamHeaders[0]['x-store-id'], 'store-2e1aa9db76a7');
    assert.equal(capturedUpstreamHeaders[0]['x-active-profile-id'], undefined);
    assert.equal(capturedUpstreamHeaders[0]['x-active-profile-type'], undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Worker /api/feed/ad and /api/feed/ad/event use LOOMA_ADS_SERVICE binding, request.cf.country, https:// validation, single-use signed tokens, rate limiting, and fail-open timeout', async () => {
  const app = createWorkerApp();
  const capturedCalls: Array<{ url: string; headers: Record<string, string>; body: Record<string, unknown> }> = [];

  const mockAdsService: Fetcher = {
    async fetch(input: RequestInfo | URL | Request, init?: RequestInit) {
      const req = input instanceof Request ? input : new Request(String(input), init);
      const url = req.url;
      const hdrs: Record<string, string> = {};
      req.headers.forEach((v, k) => {
        hdrs[k.toLowerCase()] = v;
      });
      const bodyText = await req.text();
      const body = bodyText ? (JSON.parse(bodyText) as Record<string, unknown>) : {};
      capturedCalls.push({ url, headers: hdrs, body });

      if (url.endsWith('/api/v1/looma/feed/ads')) {
        return new Response(
          JSON.stringify({
            contractVersion: '2026-11-v1',
            decisions: [
              {
                slotIndex: 0,
                placementId: 'plc_looma_feed_native',
                filled: true,
                requestId: 'req_unsafe_http',
                ad: {
                  campaignId: 'cmp_unsafe',
                  campaignName: 'Insecure Corp',
                  creativeId: 'crt_unsafe',
                  title: 'Insecure Ad',
                  description: 'Should be rejected.',
                  mediaUrl: 'http://cdn.insecure.example/ad.png',
                  destinationUrl: 'https://safe.example.com',
                  ctaText: 'Learn more',
                  sponsoredLabel: 'Sponsored',
                },
                tracking: {
                  impressionToken: 'up_imp_unsafe',
                  clickToken: 'up_clk_unsafe',
                },
              },
              {
                slotIndex: 1,
                placementId: 'plc_looma_feed_infeed',
                filled: true,
                requestId: 'req_safe_1',
                ad: {
                  campaignId: 'cmp_safe_1',
                  campaignName: 'Atlas Coffee',
                  creativeId: 'crt_safe_1',
                  format: 'native',
                  title: 'Fresh Single-Origin Roast',
                  description: 'Roasted weekly.',
                  mediaUrl: 'https://cdn.atlas.example/roast.jpg',
                  destinationUrl: 'https://atlas.example/shop',
                  ctaText: 'Shop now',
                  sponsoredLabel: 'Sponsored · Looma Ads',
                },
                tracking: {
                  impressionToken: 'up_imp_1',
                  clickToken: 'up_clk_1',
                  videoToken: 'up_vid_1',
                },
              },
              {
                slotIndex: 2,
                placementId: 'plc_looma_discover_banner',
                filled: true,
                requestId: 'req_safe_dup',
                ad: {
                  campaignId: 'cmp_safe_1',
                  campaignName: 'Atlas Coffee',
                  creativeId: 'crt_safe_1',
                  title: 'Duplicate Campaign',
                  description: 'Should be deduplicated.',
                  mediaUrl: 'https://cdn.atlas.example/roast.jpg',
                  destinationUrl: 'https://atlas.example/shop',
                  ctaText: 'Shop now',
                },
                tracking: {
                  impressionToken: 'up_imp_dup',
                  clickToken: 'up_clk_dup',
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/api/v1/ad/impression') || url.endsWith('/api/v1/ad/click')) {
        return new Response(JSON.stringify({ recorded: true, duplicate: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    },
  };

  const env: WorkerEnv = {
    LOOMA_ADS_SERVICE: mockAdsService,
    LOOMA_ADAPTER_KEY: 'secret_looma_adapter_key_123',
    CALLS_STATE_SECRET: 'worker_hmac_test_secret_abc',
  };

  // 1. Spoofed ?country=RU is ignored; request.cf.country ('GH') is used
  const reqWithCf = new Request(
    'https://looma.prigidcollection.workers.dev/api/feed/ad?country=RU&limit=3&category=tech',
    {
      method: 'GET',
      headers: {
        'CF-Connecting-IP': '198.51.100.10',
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)',
      },
    }
  );
  Object.defineProperty(reqWithCf, 'cf', {
    value: { country: 'gh' },
    configurable: true,
  });

  const serveRes = await app.fetch(reqWithCf, env);
  assert.equal(serveRes.status, 200);
  const serveText = await serveRes.text();
  assert.equal(serveText.includes('secret_looma_adapter_key_123'), false, 'Adapter key must never leak');
  const serveJson = JSON.parse(serveText) as {
    filled: boolean;
    ads: Array<{
      campaignId: string;
      advertiserName: string;
      destinationUrl: string;
      mediaUrl?: string;
      requestId: string;
      tracking?: { impressionToken: string; clickToken: string };
    }>;
  };

  assert.equal(serveJson.filled, true);
  assert.equal(serveJson.ads.length, 1, 'Unsafe http:// ad rejected and duplicate campaign deduped');
  assert.equal(serveJson.ads[0].campaignId, 'cmp_safe_1');
  assert.equal(serveJson.ads[0].advertiserName, 'Atlas Coffee');

  assert.equal(capturedCalls.length, 1);
  assert.equal(capturedCalls[0].headers['x-looma-adapter-key'], 'secret_looma_adapter_key_123');
  assert.equal(capturedCalls[0].body.country, 'GH');
  assert.equal(capturedCalls[0].body.deviceCategory, 'mobile');

  // 2. Reject tampered event token
  const tamperedRes = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/api/feed/ad/event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '198.51.100.10',
      },
      body: JSON.stringify({
        type: 'view',
        token: `${serveJson.ads[0].tracking!.impressionToken}tampered`,
        requestId: serveJson.ads[0].requestId,
      }),
    }),
    env
  );
  assert.equal(tamperedRes.status, 401);

  // 3. Valid single-use view event succeeds once, then replay returns 409
  const viewRes1 = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/api/feed/ad/event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '198.51.100.10',
      },
      body: JSON.stringify({
        type: 'view',
        token: serveJson.ads[0].tracking!.impressionToken,
        requestId: serveJson.ads[0].requestId,
      }),
    }),
    env
  );
  assert.equal(viewRes1.status, 200);
  const viewJson1 = (await viewRes1.json()) as { recorded: boolean };
  assert.equal(viewJson1.recorded, true);

  const viewResReplay = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/api/feed/ad/event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '198.51.100.10',
      },
      body: JSON.stringify({
        type: 'view',
        token: serveJson.ads[0].tracking!.impressionToken,
        requestId: serveJson.ads[0].requestId,
      }),
    }),
    env
  );
  assert.equal(viewResReplay.status, 409);

  // 4. Rate limiter blocks burst abuse on /api/feed/ad/event
  let hit429 = false;
  for (let i = 0; i < 10; i += 1) {
    const burstRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/feed/ad/event', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.99',
        },
        body: JSON.stringify({
          type: 'click',
          token: 'invalid',
        }),
      }),
      env
    );
    if (burstRes.status === 429) {
      hit429 = true;
      break;
    }
  }
  assert.equal(hit429, true);

  // 5. Fail-open behavior when LOOMA_ADS_SERVICE errors or throws
  const failingEnv: WorkerEnv = {
    LOOMA_ADAPTER_KEY: 'secret_looma_adapter_key_123',
    LOOMA_ADS_SERVICE: {
      async fetch() {
        throw new Error('Upstream timeout');
      },
    },
  };
  const failOpenRes = await app.fetch(
    new Request('https://looma.prigidcollection.workers.dev/api/feed/ad?limit=2'),
    failingEnv
  );
  assert.equal(failOpenRes.status, 200);
  const failOpenJson = (await failOpenRes.json()) as { filled: boolean; ads: unknown[] };
  assert.deepEqual(failOpenJson, { filled: false, ads: [] });
});

test('Worker mobile auth handoff endpoints require verified Firebase JWT, seal AES-GCM tokens, enforce state match, and reject replay', async () => {
  const originalFetch = globalThis.fetch;
  clearJwkCacheForTests();

  const authFixture = await setupAuthFixture('mobile_user_1', true);
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url.includes('securetoken@system.gserviceaccount.com')) {
      return new Response(JSON.stringify({ keys: [authFixture.publicJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' },
      });
    }
    if (url.includes('accounts:lookup')) {
      return new Response(
        JSON.stringify({
          users: [{ localId: 'mobile_user_1', email: 'mobile_user_1@looma.app', emailVerified: true }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response('Not found', { status: 404 });
  }) as typeof fetch;

  try {
    const app = createWorkerApp();
    const env: WorkerEnv = {
      FIREBASE_PROJECT_ID: authFixture.projectId,
      FIREBASE_API_KEY: 'test-firebase-api-key',
      CALLS_STATE_SECRET: 'mobile-auth-test-secret-key',
    };
    const state = '11223344556677889900aabbccddeeff';

    // 1. Unauthenticated create is rejected with 401
    const unauthRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/auth/mobile-handoff/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.201' },
        body: JSON.stringify({ provider: 'google', state, idToken: 'google-id-token' }),
      }),
      env
    );
    assert.equal(unauthRes.status, 401);

    // 2. Authenticated create returns sealed AES-GCM handoff token
    const createRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/auth/mobile-handoff/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authFixture.token}`,
          'CF-Connecting-IP': '198.51.100.201',
        },
        body: JSON.stringify({
          provider: 'google',
          state,
          idToken: 'google-oidc-id-token-123',
          accessToken: 'google-access-token-456',
        }),
      }),
      env
    );
    assert.equal(createRes.status, 200);
    assert.equal(createRes.headers.get('cache-control'), 'no-store');
    const createJson = (await createRes.json()) as { ok: boolean; handoff: string; expiresIn: number };
    assert.equal(createJson.ok, true);
    assert.equal(createJson.expiresIn, 120);
    assert.ok(createJson.handoff.length > 48);
    assert.ok(!createJson.handoff.includes('google-oidc-id-token-123'));

    // 3. Exchange rejects mismatched state
    const badStateRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/auth/mobile-handoff/exchange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.202' },
        body: JSON.stringify({
          handoff: createJson.handoff,
          state: 'ffeeddccbbaa00998877665544332211',
        }),
      }),
      env
    );
    assert.equal(badStateRes.status, 403);

    // 4. Exchange succeeds with matching state
    const exchangeRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/auth/mobile-handoff/exchange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.202' },
        body: JSON.stringify({
          handoff: createJson.handoff,
          state,
        }),
      }),
      env
    );
    assert.equal(exchangeRes.status, 200);
    assert.equal(exchangeRes.headers.get('cache-control'), 'no-store');
    const exchangeJson = (await exchangeRes.json()) as {
      ok: boolean;
      provider: string;
      idToken: string;
      accessToken: string;
    };
    assert.deepEqual(exchangeJson, {
      ok: true,
      provider: 'google',
      idToken: 'google-oidc-id-token-123',
      accessToken: 'google-access-token-456',
    });

    // 5. Replaying the same handoff is rejected with 409
    const replayRes = await app.fetch(
      new Request('https://looma.prigidcollection.workers.dev/api/auth/mobile-handoff/exchange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.202' },
        body: JSON.stringify({
          handoff: createJson.handoff,
          state,
        }),
      }),
      env
    );
    assert.equal(replayRes.status, 409);
  } finally {
    globalThis.fetch = originalFetch;
    clearJwkCacheForTests();
  }
});


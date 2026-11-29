import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAuxCookieOptions,
  buildClearCookieOptions,
  buildSessionCookieOptions,
  isHttpsRequest,
} from "./cookieConfig";

test("isHttpsRequest returns false on HTTP localhost even under NODE_ENV=production", () => {
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    const req = {
      headers: { host: "localhost:3000" },
      secure: false,
      protocol: "http",
      hostname: "localhost",
    };
    assert.equal(isHttpsRequest(req), false);
    assert.deepEqual(buildSessionCookieOptions(req, 60_000), {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: 60_000,
    });
  } finally {
    process.env.NODE_ENV = prevEnv;
  }
});

test("isHttpsRequest detects TLS via x-forwarded-proto and produces consistent set/clear options", () => {
  const req = {
    headers: {
      host: "commerce.onrender.com",
      "x-forwarded-proto": "https, http",
    },
    secure: false,
    protocol: "http",
    hostname: "commerce.onrender.com",
  };
  assert.equal(isHttpsRequest(req), true);
  assert.deepEqual(buildSessionCookieOptions(req, 3600_000), {
    httpOnly: true,
    sameSite: "none",
    secure: true,
    path: "/",
    maxAge: 3600_000,
    partitioned: true,
  });
  assert.deepEqual(buildClearCookieOptions(req), {
    httpOnly: true,
    sameSite: "none",
    secure: true,
    path: "/",
    partitioned: true,
  });
  assert.equal(buildAuxCookieOptions(req, 60_000).httpOnly, false);
});

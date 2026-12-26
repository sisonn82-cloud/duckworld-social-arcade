import test from "node:test";
import assert from "node:assert/strict";
import { isDuckDolsSandboxEnabled } from "../src/duckdols-env.js";

test("DuckDols sandbox is enabled in development only with explicit opt-in", () => {
  assert.equal(isDuckDolsSandboxEnabled({ NODE_ENV: "development", DUCKDOLS_SANDBOX: "true" }), true);
  assert.equal(isDuckDolsSandboxEnabled({ NODE_ENV: "development", DUCKDOLS_SANDBOX: "false" }), false);
  assert.equal(isDuckDolsSandboxEnabled({ NODE_ENV: "development" }), false);
});

test("DuckDols sandbox is enabled in test only with explicit opt-in", () => {
  assert.equal(isDuckDolsSandboxEnabled({ NODE_ENV: "test", DUCKDOLS_SANDBOX: "true" }), true);
  assert.equal(isDuckDolsSandboxEnabled({ NODE_ENV: "test" }), false);
});

test("DuckDols sandbox is always disabled in production, even if misconfigured", () => {
  assert.equal(isDuckDolsSandboxEnabled({ NODE_ENV: "production", DUCKDOLS_SANDBOX: "true" }), false);
  assert.equal(isDuckDolsSandboxEnabled({ NODE_ENV: "production", DUCKDOLS_SANDBOX: "false" }), false);
});

test("DuckDols sandbox is disabled when the environment is unknown", () => {
  assert.equal(isDuckDolsSandboxEnabled({ DUCKDOLS_SANDBOX: "true" }), false);
});

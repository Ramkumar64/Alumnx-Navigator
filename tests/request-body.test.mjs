import test from "node:test";
import assert from "node:assert/strict";
import { validateRequestBodySize } from "../src/lib/http/request-body.ts";

const MAX = 12_000;

test("accepts a body within the limit when Content-Length is absent", () => {
  assert.equal(validateRequestBodySize(null, '{"message":"hello"}', MAX), null);
});

test("rejects an oversized declared Content-Length before parsing", () => {
  assert.equal(validateRequestBodySize(String(MAX + 1), "{}", MAX), "too_large");
});

test("rejects an oversized actual body even when Content-Length is absent or understated", () => {
  const body = "x".repeat(MAX + 1);
  assert.equal(validateRequestBodySize(null, body, MAX), "too_large");
  assert.equal(validateRequestBodySize("2", body, MAX), "too_large");
});

test("counts UTF-8 bytes rather than JavaScript characters", () => {
  const body = "🙂".repeat(3_001);
  assert.equal(body.length, 6_002);
  assert.equal(validateRequestBodySize(null, body, MAX), "too_large");
});

test("rejects malformed or negative Content-Length values", () => {
  assert.equal(validateRequestBodySize("not-a-number", "{}", MAX), "invalid_content_length");
  assert.equal(validateRequestBodySize("-1", "{}", MAX), "invalid_content_length");
});

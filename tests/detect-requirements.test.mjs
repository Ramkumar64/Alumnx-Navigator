import test from "node:test";
import assert from "node:assert/strict";
import { detectJobRequirements } from "../src/lib/matching/detect-requirements.ts";

test("classifies skills in preferred wording as preferred", () => {
  const result = detectJobRequirements("Python is required. Docker is nice to have.");
  assert.ok(result.required.includes("Python"));
  assert.ok(result.preferred.includes("Docker"));
  assert.ok(!result.required.includes("Docker"));
});

test("explicit required wording wins when a skill appears in both contexts", () => {
  const result = detectJobRequirements("Python is mandatory. Python is also a plus.");
  assert.ok(result.required.includes("Python"));
  assert.ok(!result.preferred.includes("Python"));
});

test("neutral skill mentions default to required", () => {
  const result = detectJobRequirements("Experience with TypeScript and PostgreSQL.");
  assert.ok(result.required.includes("TypeScript"));
  assert.ok(result.required.includes("PostgreSQL"));
});

test("matches skill names without matching inside larger words", () => {
  const result = detectJobRequirements("Must have Java experience. JavaScript is preferred.");
  assert.ok(result.required.includes("Java"));
  assert.ok(result.preferred.includes("JavaScript"));
});

import test from "node:test";
import assert from "node:assert/strict";
import { MAX_EXTRACTED_RESUME_CHARS, normalizeExtractedResumeText } from "../src/lib/resume/text.ts";

test("normalizes extracted resume whitespace and control characters", () => {
  assert.equal(normalizeExtractedResumeText("  Python\tSQL\u0000\n\n\nDocker  "), "Python SQL\n\nDocker");
});

test("limits extracted resume text to the configured maximum", () => {
  assert.equal(normalizeExtractedResumeText("x".repeat(MAX_EXTRACTED_RESUME_CHARS + 50)).length, MAX_EXTRACTED_RESUME_CHARS);
});

test("returns empty text for whitespace-only documents", () => {
  assert.equal(normalizeExtractedResumeText(" \n\t "), "");
});

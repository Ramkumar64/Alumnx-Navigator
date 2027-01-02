import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeEvidenceCitations } from "../src/lib/knowledge/citations.ts";

test("preserves citations that point to retrieved evidence", () => {
  assert.equal(
    sanitizeEvidenceCitations("The guide describes the programme [E1] and assessment [E2].", 2),
    "The guide describes the programme [E1] and assessment [E2].",
  );
});

test("removes out-of-range and malformed citation indices without changing valid ones", () => {
  assert.equal(
    sanitizeEvidenceCitations("Valid [E1], invalid [E0] [E3] [E999999999999999999999] and plain text.", 2),
    "Valid [E1], invalid   and plain text.",
  );
});

test("removes all evidence citations when retrieval returned no evidence", () => {
  assert.equal(sanitizeEvidenceCitations("Unsupported claim [E1] [E2].", 0), "Unsupported claim .");
});

test("normalizes whitespace left behind by removed citations", () => {
  assert.equal(
    sanitizeEvidenceCitations("Claim  [E9]  with punctuation [E2] .", 2),
    "Claim with punctuation [E2].",
  );
});

test("handles non-finite or negative evidence counts safely", () => {
  assert.equal(sanitizeEvidenceCitations("Claim [E1].", Number.NaN), "Claim .");
  assert.equal(sanitizeEvidenceCitations("Claim [E1].", -3), "Claim .");
});

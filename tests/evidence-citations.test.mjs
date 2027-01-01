import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeEvidenceCitations } from "../src/lib/knowledge/citations.ts";

test("keeps citations that refer to retrieved evidence", () => {
  assert.equal(
    sanitizeEvidenceCitations("The programme guide says this [E1].", 2),
    "The programme guide says this [E1].",
  );
});

test("removes citations that do not refer to retrieved evidence", () => {
  assert.equal(
    sanitizeEvidenceCitations("This is supported [E1], but not [E3].", 1),
    "This is supported [E1], but not.",
  );
});

test("removes all evidence citations when retrieval returned nothing", () => {
  assert.equal(sanitizeEvidenceCitations("No source [E1] or [E2].", 0), "No source or.");
});

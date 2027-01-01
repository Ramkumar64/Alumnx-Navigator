import test from "node:test";
import assert from "node:assert/strict";
import { chunkDocument } from "../src/lib/knowledge/chunk.ts";

test("returns no chunks for empty input", () => {
  assert.deepEqual(chunkDocument("  \n "), []);
});

test("preserves markdown heading paths", () => {
  const chunks = chunkDocument("# Profile\n\nCandidate has Python experience.\n\n## Projects\n\nBuilt a retrieval assistant.", 200, 20);
  assert.equal(chunks.length, 2);
  assert.deepEqual(chunks[0].sectionPath, ["Profile"]);
  assert.deepEqual(chunks[1].sectionPath, ["Profile", "Projects"]);
});

test("keeps long paragraph chunks within the configured limit", () => {
  const chunks = chunkDocument("# Details\n\n" + "career evidence ".repeat(180), 300, 40);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every(chunk => chunk.content.length <= 300));
});

test("rejects invalid chunk settings", () => {
  assert.throws(() => chunkDocument("some text", 50, 10), /Chunk size/);
  assert.throws(() => chunkDocument("some text", 100, 100), /Chunk size/);
});

test("assigns stable sequential chunk indexes", () => {
  const chunks = chunkDocument("# A\n\nFirst paragraph.\n\n# B\n\nSecond paragraph.", 200, 20);
  assert.deepEqual(chunks.map(chunk => chunk.chunkIndex), chunks.map((_, index) => index));
});

import test from "node:test";
import assert from "node:assert/strict";
import { scoreJobMatch } from "../src/lib/matching/score.ts";

const job = { id: "job-1", title: "Backend Engineer", company: "Example", requiredSkills: ["Python", "SQL"], preferredSkills: ["Docker"], experienceMin: 0, experienceMax: 2, locations: ["Chennai"] };

test("all required skills and compatible experience produce eligible match", () => {
  const result = scoreJobMatch({ skills: ["Python", "SQL", "Docker"], experienceYears: 1, preferredLocations: ["Chennai"] }, job);
  assert.equal(result.eligible, true);
  assert.equal(result.eligibilityStatus, "eligible");
  assert.equal(result.score, 100);
});

test("missing required skills fail eligibility", () => {
  const result = scoreJobMatch({ skills: ["Python"], experienceYears: 1 }, job);
  assert.equal(result.eligible, false);
  assert.equal(result.eligibilityStatus, "ineligible");
  assert.equal(result.score, 45);
  assert.deepEqual(result.missingRequiredSkills, ["SQL"]);
});

test("experience outside range fails eligibility", () => {
  const result = scoreJobMatch({ skills: ["Python", "SQL"], experienceYears: 4 }, job);
  assert.equal(result.eligible, false);
  assert.equal(result.eligibilityStatus, "ineligible");
});

test("unknown experience requires review instead of being marked eligible", () => {
  const result = scoreJobMatch({ skills: ["Python", "SQL"] }, job);
  assert.equal(result.eligible, false);
  assert.equal(result.eligibilityStatus, "needs_review");
  assert.ok(result.reasons.some(reason => reason.includes("manual confirmation")));
});

test("known skill aliases match only documented canonical equivalents", () => {
  const result = scoreJobMatch({ skills: ["Node", "JS", "Postgres"], experienceYears: 1 }, {
    ...job, requiredSkills: ["Node.js", "JavaScript", "PostgreSQL"],
  });
  assert.equal(result.missingRequiredSkills.length, 0);
});

test("empty required skills do not divide by zero", () => {
  const result = scoreJobMatch({ skills: [], experienceYears: 1 }, { ...job, requiredSkills: [], preferredSkills: [] });
  assert.equal(result.score, 100);
});

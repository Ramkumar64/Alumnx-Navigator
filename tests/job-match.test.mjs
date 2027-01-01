import test from "node:test";
import assert from "node:assert/strict";
import { scoreJobMatch } from "../src/lib/matching/score.ts";

const job = { id: "job-1", title: "Backend Engineer", company: "Example", requiredSkills: ["Python", "SQL"], preferredSkills: ["Docker"], experienceMin: 0, experienceMax: 2, locations: ["Chennai"] };

test("all required skills and compatible experience produce eligible match", () => {
  const result = scoreJobMatch({ skills: ["Python", "SQL", "Docker"], experienceYears: 1, preferredLocations: ["Chennai"] }, job);
  assert.equal(result.eligible, true);
  assert.equal(result.score, 100);
});

test("missing required skills fail eligibility", () => {
  const result = scoreJobMatch({ skills: ["Python"], experienceYears: 1 }, job);
  assert.equal(result.eligible, false);
  assert.equal(result.score, 0);
  assert.deepEqual(result.missingRequiredSkills, ["SQL"]);
});

test("experience outside range fails eligibility", () => {
  const result = scoreJobMatch({ skills: ["Python", "SQL"], experienceYears: 4 }, job);
  assert.equal(result.eligible, false);
});

test("unknown experience is not falsely treated as zero", () => {
  const result = scoreJobMatch({ skills: ["Python", "SQL"] }, job);
  assert.equal(result.eligible, true);
  assert.ok(result.reasons.some(reason => reason.includes("not quantified")));
});

test("empty required skills do not divide by zero", () => {
  const result = scoreJobMatch({ skills: [] }, { ...job, requiredSkills: [], preferredSkills: [] });
  assert.equal(result.score, 100);
});

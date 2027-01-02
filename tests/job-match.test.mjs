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
  assert.equal(result.score, 58);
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

test("matching is deterministic for identical profile and job inputs", () => {
  const candidate = { skills: ["Python", "SQL"], experienceYears: 1, preferredLocations: ["Chennai"] };
  const first = scoreJobMatch(candidate, job);
  const second = scoreJobMatch(candidate, job);
  assert.deepEqual(second, first);
});

test("location mismatch is disclosed without silently failing eligibility", () => {
  const result = scoreJobMatch(
    { skills: ["Python", "SQL"], experienceYears: 1, preferredLocations: ["Bengaluru"] },
    job,
  );
  assert.equal(result.eligibilityStatus, "eligible");
  assert.ok(result.reasons.some(reason => reason.includes("does not exactly match")));
});

test("empty required skills do not divide by zero", () => {
  const result = scoreJobMatch({ skills: [], experienceYears: 1 }, { ...job, requiredSkills: [], preferredSkills: [] });
  assert.equal(result.score, 100);
});


test("preferred skill gaps do not make an otherwise qualified candidate ineligible", () => {
  const result = scoreJobMatch(
    { skills: ["Python", "SQL"], experienceYears: 1, preferredLocations: ["Chennai"] },
    { ...job, preferredSkills: ["Docker", "Kubernetes"] },
  );
  assert.equal(result.eligibilityStatus, "eligible");
  assert.deepEqual(result.matchedPreferredSkills, []);
  assert.deepEqual(result.missingRequiredSkills, []);
});

test("preferred skills contribute to score when the candidate has them", () => {
  const withoutPreferred = scoreJobMatch(
    { skills: ["Python", "SQL"], experienceYears: 1, preferredLocations: ["Chennai"] },
    job,
  );
  const withPreferred = scoreJobMatch(
    { skills: ["Python", "SQL", "Docker"], experienceYears: 1, preferredLocations: ["Chennai"] },
    job,
  );
  assert.equal(withPreferred.eligibilityStatus, "eligible");
  assert.ok(withPreferred.score > withoutPreferred.score);
  assert.deepEqual(withPreferred.matchedPreferredSkills, ["Docker"]);
});

test("experience minimum and maximum boundaries are inclusive", () => {
  for (const experienceYears of [0, 2]) {
    const result = scoreJobMatch(
      { skills: ["Python", "SQL"], experienceYears, preferredLocations: ["Chennai"] },
      job,
    );
    assert.equal(result.eligibilityStatus, "eligible");
  }
});


test("score breakdown exposes each component independently", () => {
  const result = scoreJobMatch(
    { skills: ["Python", "SQL", "Docker"], experienceYears: 1, preferredLocations: ["Chennai"] },
    job,
  );
  assert.deepEqual(result.breakdown, {
    requiredSkills: 100,
    preferredSkills: 100,
    experience: 100,
    location: 100,
  });
});

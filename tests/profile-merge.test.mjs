import test from "node:test";
import assert from "node:assert/strict";
import { mergeResumeAnalysisIntoProfile } from "../src/lib/resume/profile-merge.ts";

const analysis = {
  fullName: "Resume Name",
  headline: "Resume headline",
  location: "Chennai",
  skills: [
    { name: "Python", classification: "explicit" },
    { name: "Kubernetes", classification: "inferred" },
    { name: "SQL", classification: "explicit" },
  ],
  experienceSummary: "Resume-derived summary",
};

test("resume analysis preserves candidate-edited profile fields and merges explicit skills", () => {
  const result = mergeResumeAnalysisIntoProfile({
    full_name: "Candidate-chosen name",
    headline: "Backend Engineer",
    location: "Bengaluru",
    skills: ["TypeScript", "Python"],
    experience_summary: "Candidate-edited summary",
  }, analysis);

  assert.deepEqual(result, {
    full_name: "Candidate-chosen name",
    headline: "Backend Engineer",
    location: "Bengaluru",
    skills: ["TypeScript", "Python", "SQL"],
    experience_summary: "Candidate-edited summary",
  });
});

test("resume analysis fills empty profile fields but excludes inferred skills from matching profile skills", () => {
  const result = mergeResumeAnalysisIntoProfile({
    full_name: "",
    headline: null,
    location: "",
    skills: [],
    experience_summary: null,
  }, analysis);

  assert.deepEqual(result, {
    full_name: "Resume Name",
    headline: "Resume headline",
    location: "Chennai",
    skills: ["Python", "SQL"],
    experience_summary: "Resume-derived summary",
  });
});

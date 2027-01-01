export type ExistingProfileFields = {
  full_name: string | null;
  headline: string | null;
  location: string | null;
  skills: string[] | null;
  experience_summary: string | null;
};

export type ResumeProfileFields = {
  fullName: string | null;
  headline: string | null;
  location: string | null;
  skills: Array<{ name: string; classification: "explicit" | "inferred" }>;
  experienceSummary: string | null;
};

/**
 * Merge resume-derived fields without replacing details the candidate has
 * already entered manually. Resume analysis remains separately evidence-backed.
 */
export function mergeResumeAnalysisIntoProfile(
  existing: ExistingProfileFields | null,
  analysis: ResumeProfileFields,
) {
  const explicitSkills = analysis.skills
    .filter((skill) => skill.classification === "explicit")
    .map((skill) => skill.name.trim())
    .filter(Boolean);

  return {
    full_name: existing?.full_name?.trim() ? existing.full_name : analysis.fullName ?? "",
    headline: existing?.headline?.trim() ? existing.headline : analysis.headline,
    location: existing?.location?.trim() ? existing.location : analysis.location,
    skills: [...new Set([...(existing?.skills ?? []), ...explicitSkills])],
    experience_summary: existing?.experience_summary?.trim()
      ? existing.experience_summary
      : analysis.experienceSummary,
  };
}

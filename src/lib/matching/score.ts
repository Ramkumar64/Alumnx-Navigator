export type CandidateProfile = {
  skills: string[];
  experienceYears?: number | null;
  location?: string | null;
  preferredLocations?: string[];
};

export type Job = {
  id: string;
  title: string;
  company: string;
  requiredSkills: string[];
  preferredSkills?: string[];
  experienceMin?: number | null;
  experienceMax?: number | null;
  locations?: string[];
  applyUrl?: string | null;
};

export type MatchResult = {
  jobId: string;
  eligible: boolean;
  eligibilityStatus: "eligible" | "needs_review" | "ineligible";
  score: number;
  matchedRequiredSkills: string[];
  missingRequiredSkills: string[];
  matchedPreferredSkills: string[];
  reasons: string[];
  weights: { requiredSkills: number; preferredSkills: number; experience: number; location: number };
  breakdown: { requiredSkills: number; preferredSkills: number; experience: number; location: number };
};

const aliases: Record<string, string> = {
  js: "javascript", "node": "node.js", nodejs: "node.js",
  postgres: "postgresql", postgresql: "postgresql",
  py: "python", "ml": "machine learning",
};
const normalize = (value: string) => {
  const cleaned = value.trim().toLowerCase().replace(/[^a-z0-9+#.]+/g, " ").trim();
  return aliases[cleaned] ?? cleaned;
};
const overlap = (a: string, b: string) => normalize(a) === normalize(b);

export function scoreJobMatch(candidate: CandidateProfile, job: Job): MatchResult {
  const candidateSkills = candidate.skills.filter(Boolean);
  const matchedRequiredSkills = job.requiredSkills.filter(required => candidateSkills.some(skill => overlap(skill, required)));
  const missingRequiredSkills = job.requiredSkills.filter(required => !matchedRequiredSkills.includes(required));
  const matchedPreferredSkills = (job.preferredSkills ?? []).filter(preferred => candidateSkills.some(skill => overlap(skill, preferred)));

  const experienceKnown = typeof candidate.experienceYears === "number" && Number.isFinite(candidate.experienceYears) && candidate.experienceYears >= 0;
  const hasExperienceBounds = job.experienceMin != null || job.experienceMax != null;
  const experienceEligible = !experienceKnown || (
    (job.experienceMin == null || candidate.experienceYears! >= job.experienceMin) &&
    (job.experienceMax == null || candidate.experienceYears! <= job.experienceMax)
  );
  const missingSkills = missingRequiredSkills.length > 0;
  const needsReview = !experienceKnown && hasExperienceBounds;
  const eligibilityStatus = missingSkills || (experienceKnown && !experienceEligible)
    ? "ineligible" : needsReview ? "needs_review" : "eligible";
  const eligible = eligibilityStatus === "eligible";

  const requiredScore = job.requiredSkills.length ? matchedRequiredSkills.length / job.requiredSkills.length : 1;
  const preferredScore = job.preferredSkills?.length ? matchedPreferredSkills.length / job.preferredSkills.length : 1;
  const experienceScore = !experienceKnown ? 0.5 : experienceEligible ? 1 : 0;
  const locationScore = !job.locations?.length || !candidate.preferredLocations?.length
    ? 1
    : job.locations.some(location => candidate.preferredLocations!.some(preferred => overlap(location, preferred))) ? 1 : 0.5;

  const weights = { requiredSkills: 0.55, preferredSkills: 0.15, experience: 0.2, location: 0.1 };
  const rawScore = requiredScore * weights.requiredSkills + preferredScore * weights.preferredSkills +
    experienceScore * weights.experience + locationScore * weights.location;
  const reasons = [
    missingSkills ? `Missing required skills: ${missingRequiredSkills.join(", ")}.` : "All listed required skills are supported by the candidate profile.",
    !experienceKnown ? (hasExperienceBounds ? "Candidate experience is not quantified; eligibility needs manual confirmation." : "No experience requirement is stated.") :
      experienceEligible ? "Candidate experience is within the stated range." : "Candidate experience is outside the stated range.",
    locationScore < 1 ? "Preferred location does not exactly match the listed job locations." : "Location is compatible or no location preference was supplied.",
  ];

  return {
    jobId: job.id,
    eligible,
    eligibilityStatus,
    score: Math.round(rawScore * 100),
    matchedRequiredSkills,
    missingRequiredSkills,
    matchedPreferredSkills,
    reasons,
    weights,
    breakdown: {
      requiredSkills: Math.round(requiredScore * 100),
      preferredSkills: Math.round(preferredScore * 100),
      experience: Math.round(experienceScore * 100),
      location: Math.round(locationScore * 100),
    },
  };
}

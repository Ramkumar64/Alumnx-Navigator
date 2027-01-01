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
  score: number;
  matchedRequiredSkills: string[];
  missingRequiredSkills: string[];
  matchedPreferredSkills: string[];
  reasons: string[];
  weights: { requiredSkills: number; preferredSkills: number; experience: number; location: number };
};

const normalize = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9+#.]+/g, " ");
const overlap = (a: string, b: string) => normalize(a) === normalize(b);

export function scoreJobMatch(candidate: CandidateProfile, job: Job): MatchResult {
  const candidateSkills = candidate.skills.filter(Boolean);
  const matchedRequiredSkills = job.requiredSkills.filter(required => candidateSkills.some(skill => overlap(skill, required)));
  const missingRequiredSkills = job.requiredSkills.filter(required => !matchedRequiredSkills.includes(required));
  const matchedPreferredSkills = (job.preferredSkills ?? []).filter(preferred => candidateSkills.some(skill => overlap(skill, preferred)));

  const experienceKnown = typeof candidate.experienceYears === "number" && Number.isFinite(candidate.experienceYears) && candidate.experienceYears >= 0;
  const experienceEligible = !experienceKnown || (
    (job.experienceMin == null || candidate.experienceYears! >= job.experienceMin) &&
    (job.experienceMax == null || candidate.experienceYears! <= job.experienceMax)
  );
  const eligible = experienceEligible && missingRequiredSkills.length === 0;

  const requiredScore = job.requiredSkills.length ? matchedRequiredSkills.length / job.requiredSkills.length : 1;
  const preferredScore = job.preferredSkills?.length ? matchedPreferredSkills.length / job.preferredSkills.length : 1;
  const experienceScore = !experienceKnown || experienceEligible ? 1 : 0;
  const locationScore = !job.locations?.length || !candidate.preferredLocations?.length
    ? 1
    : job.locations.some(location => candidate.preferredLocations!.some(preferred => overlap(location, preferred))) ? 1 : 0.5;

  const weights = { requiredSkills: 0.55, preferredSkills: 0.15, experience: 0.2, location: 0.1 };
  const rawScore = requiredScore * weights.requiredSkills + preferredScore * weights.preferredSkills +
    experienceScore * weights.experience + locationScore * weights.location;
  const reasons = [
    missingRequiredSkills.length ? `Missing required skills: ${missingRequiredSkills.join(", ")}.` : "All listed required skills are supported by the candidate profile.",
    !experienceKnown ? "Candidate experience is not quantified; experience eligibility needs confirmation." :
      experienceEligible ? "Candidate experience is within the stated range." : "Candidate experience is outside the stated range.",
    locationScore < 1 ? "Preferred location does not exactly match the listed job locations." : "Location is compatible or no location preference was supplied.",
  ];

  return {
    jobId: job.id,
    eligible,
    score: eligible ? Math.round(rawScore * 100) : 0,
    matchedRequiredSkills,
    missingRequiredSkills,
    matchedPreferredSkills,
    reasons,
    weights,
  };
}

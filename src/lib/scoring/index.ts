import type {
  Job,
  Candidate,
  ScoreWeights,
  CandidateScore,
  RankingBucket,
} from "@/types";

// ─── Skill overlap (0–100) ────────────────────────────────────────────────────

export function calculateSkillOverlap(
  jobSkills: string[],
  candidateSkills: string[]
): number {
  if (jobSkills.length === 0) return 0;

  const jobArr = jobSkills.map((s) => s.toLowerCase().trim());
  const candidateArr = candidateSkills.map((s) => s.toLowerCase().trim());
  const jobSet = new Set(jobArr);
  const candidateSet = new Set(candidateArr);

  let matches = 0;
  for (const skill of jobArr) {
    if (candidateSet.has(skill)) {
      matches += 1; // exact match
    } else {
      // partial match — skill substring
      let partialFound = false;
      for (const cs of candidateArr) {
        if (cs.includes(skill) || skill.includes(cs)) {
          matches += 0.5;
          partialFound = true;
          break;
        }
      }
      void partialFound;
    }
  }

  return Math.min(100, Math.round((matches / jobSet.size) * 100));
}

// ─── Profile completion (0–100) ───────────────────────────────────────────────

export function calculateProfileStrength(candidate: Partial<Candidate>): number {
  let score = 0;
  if (candidate.cv_url) score += 40;
  if (candidate.skills && candidate.skills.length > 0) score += 30;
  if (candidate.experience_summary) score += 20;
  if (candidate.human_edge_score !== undefined) score += 10;
  return score;
}

// ─── Experience relevance (0–100) ─────────────────────────────────────────────
// V1: rough proxy via skill overlap depth + seniority alignment

export function calculateExperienceRelevance(
  _job: Job,
  candidate: Candidate
): number {
  // V1 simple proxy: human_edge_score weighted + profile completeness
  const edgeWeight = (candidate.human_edge_score ?? 50) * 0.6;
  const completeness = calculateProfileStrength(candidate) * 0.4;
  return Math.round(edgeWeight + completeness);
}

// ─── Main score calculator ────────────────────────────────────────────────────

export function calculateCandidateScore(
  job: Job,
  candidate: Candidate,
  challengeScore = 0
): CandidateScore {
  const w = job.scoreWeights;

  const skillMatch = calculateSkillOverlap(job.skills, candidate.skills);
  const profileCompletion = calculateProfileStrength(candidate);
  const experienceRelevance = calculateExperienceRelevance(job, candidate);

  const total = Math.round(
    skillMatch * (w.skillMatch / 100) +
    challengeScore * (w.challengePerf / 100) +
    profileCompletion * (w.profileCompletion / 100) +
    experienceRelevance * (w.experienceRelevance / 100)
  );

  return {
    total: Math.min(100, total),
    breakdown: {
      skillMatch,
      challengePerf: challengeScore,
      profileCompletion,
      experienceRelevance,
    },
  };
}

// ─── Ranking bucket ───────────────────────────────────────────────────────────

export function getRankingBucket(score: number): RankingBucket {
  if (score >= 80) return "bestNow";
  if (score >= 65) return "highPotential";
  return "emerging";
}

// ─── Weight rebalancing ───────────────────────────────────────────────────────
// When HR adjusts one slider, auto-rebalance the other adjustable weights

export function rebalanceWeights(
  current: ScoreWeights,
  changed: keyof ScoreWeights,
  newValue: number
): ScoreWeights {
  const FIXED_KEYS: (keyof ScoreWeights)[] = ["profileCompletion"];
  const ADJUSTABLE: (keyof ScoreWeights)[] = [
    "skillMatch",
    "challengePerf",
    "experienceRelevance",
  ];

  const fixed = FIXED_KEYS.reduce((sum, k) => sum + current[k], 0);
  const budget = 100 - fixed; // adjustable budget = 85

  const clamped = Math.min(Math.max(newValue, 0), budget);
  const remaining = budget - clamped;

  // Distribute remaining proportionally among other adjustable keys
  const others = ADJUSTABLE.filter((k) => k !== changed);
  const otherTotal = others.reduce((sum, k) => sum + current[k], 0);

  const rebalanced: ScoreWeights = { ...current, [changed]: clamped };

  if (otherTotal === 0) {
    const each = Math.round(remaining / others.length);
    others.forEach((k) => (rebalanced[k] = each));
  } else {
    others.forEach((k) => {
      rebalanced[k] = Math.round((current[k] / otherTotal) * remaining);
    });
  }

  // Fix rounding drift
  const total = ADJUSTABLE.reduce((sum, k) => sum + rebalanced[k], 0);
  const drift = budget - total;
  if (drift !== 0) {
    const last = others[others.length - 1];
    rebalanced[last] = Math.max(0, rebalanced[last] + drift);
  }

  return rebalanced;
}

// ─── Skill overlap labels (for candidate swipe card) ─────────────────────────

export function getMatchingSkills(
  jobSkills: string[],
  candidateSkills: string[]
): { matched: string[]; stretch: string[] } {
  const candidateArr = candidateSkills.map((s) => s.toLowerCase().trim());
  const candidateSet = new Set(candidateArr);

  const matched: string[] = [];
  const stretch: string[] = [];

  for (const skill of jobSkills) {
    const lower = skill.toLowerCase().trim();
    if (
      candidateSet.has(lower) ||
      candidateArr.some((cs) => cs.includes(lower) || lower.includes(cs))
    ) {
      matched.push(skill);
    } else {
      stretch.push(skill);
    }
  }

  return { matched, stretch };
}

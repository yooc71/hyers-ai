// ─── User & Auth ─────────────────────────────────────────────────────────────

export type UserRole = "candidate" | "recruiter";

export interface AppUser {
  uid: string;
  email: string;
  displayName?: string;
  role: UserRole;
  createdAt: string;
}

// ─── Candidate ────────────────────────────────────────────────────────────────

export interface Candidate {
  userId: string;
  cv_url?: string;
  skills: string[];
  skill_scores?: Record<string, number>;  // per-skill score 0–100
  validated_skills?: string[];            // skills with validation badge
  experience_summary: string;
  human_edge_score: number;        // 0–100
  automation_risk: "low" | "medium" | "high";
  profile_strength: number;        // 0–100 (computed)
  // Profile identity fields
  name?: string;
  professional_title?: string;
  location?: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Company & Jobs ───────────────────────────────────────────────────────────

export interface Company {
  id: string;
  name: string;
  domain: string;
  recruiterId: string;
  verified: boolean;
  createdAt: string;
}

export type ScorePreset = "technical" | "softSkills" | "custom";

export interface ScoreWeights {
  skillMatch: number;          // default 40, adjustable 20–60
  challengePerf: number;       // default 30, adjustable 15–45
  profileCompletion: number;   // fixed 15
  experienceRelevance: number; // default 15, adjustable 5–25
}

export const DEFAULT_SCORE_WEIGHTS: ScoreWeights = {
  skillMatch: 40,
  challengePerf: 30,
  profileCompletion: 15,
  experienceRelevance: 15,
};

export const PRESET_WEIGHTS: Record<ScorePreset, ScoreWeights> = {
  technical: {
    skillMatch: 50,
    challengePerf: 30,
    profileCompletion: 10,
    experienceRelevance: 10,
  },
  softSkills: {
    skillMatch: 25,
    challengePerf: 40,
    profileCompletion: 15,
    experienceRelevance: 20,
  },
  custom: DEFAULT_SCORE_WEIGHTS,
};

export interface Job {
  id: string;
  companyId: string;
  companyName: string;
  recruiterId: string;
  title: string;
  seniority: "junior" | "mid" | "senior" | "lead";
  department?: string;
  location?: string;
  description?: string;
  is_premium?: boolean;
  skills: string[];
  salary_min?: number;
  salary_max?: number;
  team_vibe?: string;
  scoreWeights: ScoreWeights;
  scorePreset: ScorePreset;
  status: "active" | "paused" | "draft";
  applicantCount?: number;
  createdAt: string;
}

// ─── Matching ─────────────────────────────────────────────────────────────────

export interface Swipe {
  candidateId: string;
  jobId: string;
  direction: "right" | "left";
  createdAt: string;
}

export interface HrApproval {
  jobId: string;
  candidateId: string;
  decision: "approved" | "passed";
  score: number;
  createdAt: string;
}

export type MatchStatus =
  | "pending_challenge"
  | "challenge_submitted"
  | "chat_open";

export interface Match {
  id: string;
  candidateId: string;
  jobId: string;
  companyId: string;
  matchScore: number;
  challengeId?: string;
  status: MatchStatus;
  createdAt: string;
}

// ─── Challenges ───────────────────────────────────────────────────────────────

export interface ChallengeScores {
  reasoning: number;
  clarity: number;
  structure: number;
  relevance: number;
}

export interface Challenge {
  id: string;
  jobId: string;
  candidateId: string;
  matchId: string;
  question: string;
  constraints: string;
  rubric?: string;
  response?: string;
  scores?: ChallengeScores;
  status: "pending" | "submitted" | "scored";
  createdAt: string;
}

// ─── Chat ─────────────────────────────────────────────────────────────────────

export interface Conversation {
  id: string;
  matchId: string;
  candidateId: string;
  recruiterId: string;
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
}

// ─── Scoring ──────────────────────────────────────────────────────────────────

export interface CandidateScore {
  total: number;
  breakdown: {
    skillMatch: number;
    challengePerf: number;
    profileCompletion: number;
    experienceRelevance: number;
  };
}

export type RankingBucket = "bestNow" | "highPotential" | "emerging";

export interface RankedCandidate {
  candidateId: string;
  candidate: Candidate;
  score: CandidateScore;
  bucket: RankingBucket;
  challengeStatus?: Challenge["status"];
  approvalStatus?: HrApproval["decision"];
}

// ─── CV Extraction ────────────────────────────────────────────────────────────

export interface CVExtraction {
  skills: string[];
  experience_summary: string;
  human_edge_score: number;
  automation_risk: "low" | "medium" | "high";
}

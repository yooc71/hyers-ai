import { NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";

// Only available in development
export async function POST() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not available in production" }, { status: 403 });
  }

  const now = FieldValue.serverTimestamp();

  // ─── Create Firebase Auth users ───────────────────────────────────────────────

  async function getOrCreateUser(email: string, password: string, displayName: string) {
    try {
      const existing = await adminAuth.getUserByEmail(email);
      return existing.uid;
    } catch {
      const created = await adminAuth.createUser({ email, password, displayName });
      return created.uid;
    }
  }

  const hr1Uid   = await getOrCreateUser("hr1@hyers.ai",        "hyers123", "Alex Rivera");
  const hr2Uid   = await getOrCreateUser("hr2@hyers.ai",        "hyers123", "Jordan Lee");
  const c1Uid    = await getOrCreateUser("candidate1@hyers.ai", "hyers123", "Sam Chen");
  const c2Uid    = await getOrCreateUser("candidate2@hyers.ai", "hyers123", "Maya Patel");
  const c3Uid    = await getOrCreateUser("candidate3@hyers.ai", "hyers123", "Daniel Kim");

  const batch = adminDb.batch();

  // ─── User docs ────────────────────────────────────────────────────────────────

  const company1Id = "seed_company_nexatech";
  const company2Id = "seed_company_verdant";

  batch.set(adminDb.collection("users").doc(hr1Uid), {
    uid: hr1Uid, email: "hr1@hyers.ai", role: "recruiter", companyId: company1Id, createdAt: now,
  });
  batch.set(adminDb.collection("users").doc(hr2Uid), {
    uid: hr2Uid, email: "hr2@hyers.ai", role: "recruiter", companyId: company2Id, createdAt: now,
  });
  batch.set(adminDb.collection("users").doc(c1Uid), {
    uid: c1Uid, email: "candidate1@hyers.ai", role: "candidate", createdAt: now,
  });
  batch.set(adminDb.collection("users").doc(c2Uid), {
    uid: c2Uid, email: "candidate2@hyers.ai", role: "candidate", createdAt: now,
  });
  batch.set(adminDb.collection("users").doc(c3Uid), {
    uid: c3Uid, email: "candidate3@hyers.ai", role: "candidate", createdAt: now,
  });

  // ─── Companies ────────────────────────────────────────────────────────────────

  batch.set(adminDb.collection("companies").doc(company1Id), {
    name: "NexaTech", domain: "nexatech.io",
    recruiterId: hr1Uid, verified: true, createdAt: now,
  });
  batch.set(adminDb.collection("companies").doc(company2Id), {
    name: "Verdant Finance", domain: "verdant.finance",
    recruiterId: hr2Uid, verified: true, createdAt: now,
  });

  // ─── Jobs ─────────────────────────────────────────────────────────────────────

  const jobs = [
    {
      id: "seed_job_1",
      companyId: company1Id, companyName: "NexaTech", recruiterId: hr1Uid,
      title: "Senior Product Designer", seniority: "senior", department: "Design",
      skills: ["Figma", "UX Research", "Design Systems", "Prototyping", "User Testing"],
      salary_min: 90000, salary_max: 130000,
      team_vibe: "We move fast, ship often, and genuinely care about craft.",
      scoreWeights: { skillMatch: 40, challengePerf: 30, profileCompletion: 15, experienceRelevance: 15 },
      scorePreset: "custom", status: "active", applicantCount: 24,
    },
    {
      id: "seed_job_2",
      companyId: company1Id, companyName: "NexaTech", recruiterId: hr1Uid,
      title: "Engineering Lead", seniority: "lead", department: "Engineering",
      skills: ["TypeScript", "System Design", "Team Leadership", "React", "Node.js"],
      salary_min: 120000, salary_max: 170000,
      team_vibe: "Remote-first team of 12. We debate hard, decide fast.",
      scoreWeights: { skillMatch: 50, challengePerf: 30, profileCompletion: 10, experienceRelevance: 10 },
      scorePreset: "technical", status: "active", applicantCount: 112,
    },
    {
      id: "seed_job_3",
      companyId: company2Id, companyName: "Verdant Finance", recruiterId: hr2Uid,
      title: "Product Manager — Payments", seniority: "mid", department: "Product",
      skills: ["Product Strategy", "Data Analysis", "Stakeholder Management", "Agile", "Financial Products"],
      salary_min: 85000, salary_max: 115000,
      team_vibe: "Purpose-driven fintech. You'll own a product line from day one.",
      scoreWeights: { skillMatch: 25, challengePerf: 40, profileCompletion: 15, experienceRelevance: 20 },
      scorePreset: "softSkills", status: "active", applicantCount: 38,
    },
    {
      id: "seed_job_4",
      companyId: company2Id, companyName: "Verdant Finance", recruiterId: hr2Uid,
      title: "VP of Engineering", seniority: "lead", department: "Engineering",
      skills: ["Engineering Leadership", "System Architecture", "Hiring", "TypeScript", "AWS"],
      salary_min: 160000, salary_max: 220000,
      team_vibe: "Series B fintech scaling from 30 to 100 engineers.",
      scoreWeights: { skillMatch: 40, challengePerf: 30, profileCompletion: 15, experienceRelevance: 15 },
      scorePreset: "technical", status: "draft", applicantCount: 0,
    },
  ];

  for (const { id, ...data } of jobs) {
    batch.set(adminDb.collection("jobs").doc(id), { ...data, createdAt: now });
  }

  // ─── Candidates ───────────────────────────────────────────────────────────────

  const candidateDocs = [
    {
      id: c1Uid,
      name: "Sam Chen", professional_title: "Senior Product Designer",
      location: "San Francisco, CA",
      skills: ["Figma", "UX Research", "Prototyping", "Design Systems", "User Testing", "Accessibility"],
      experience_summary:
        "5 years designing B2B SaaS products at two well-funded startups. Led redesigns that increased activation by 34% and reduced support tickets by 20%.",
      human_edge_score: 81, automation_risk: "low", profile_strength: 88,
    },
    {
      id: c2Uid,
      name: "Maya Patel", professional_title: "Engineering Manager",
      location: "New York, NY",
      skills: ["TypeScript", "React", "Node.js", "System Design", "Team Leadership", "AWS", "GraphQL"],
      experience_summary:
        "Engineering manager with 8 years in full-stack and 3 years leading distributed teams. Shipped 4 products from 0 to 1.",
      human_edge_score: 74, automation_risk: "low", profile_strength: 92,
    },
    {
      id: c3Uid,
      name: "Daniel Kim", professional_title: "Senior Product Manager",
      location: "Austin, TX",
      skills: ["Product Strategy", "Agile", "Data Analysis", "Stakeholder Management", "SQL", "Roadmapping"],
      experience_summary:
        "Product manager with fintech background. Previously owned the lending product at a digital bank serving 2M customers.",
      human_edge_score: 78, automation_risk: "low", profile_strength: 85,
    },
  ];

  for (const { id, ...data } of candidateDocs) {
    batch.set(adminDb.collection("candidates").doc(id), {
      userId: id, cv_url: "", ...data, createdAt: now, updatedAt: now,
    });
  }

  // ─── Swipes ───────────────────────────────────────────────────────────────────

  const swipes = [
    { candidateId: c1Uid, jobId: "seed_job_1", direction: "right" },
    { candidateId: c1Uid, jobId: "seed_job_3", direction: "right" },
    { candidateId: c2Uid, jobId: "seed_job_2", direction: "right" },
    { candidateId: c2Uid, jobId: "seed_job_1", direction: "right" },
    { candidateId: c3Uid, jobId: "seed_job_3", direction: "right" },
    { candidateId: c3Uid, jobId: "seed_job_4", direction: "right" },
  ];

  for (const swipe of swipes) {
    batch.set(adminDb.collection("swipes").doc(`${swipe.candidateId}_${swipe.jobId}`), {
      ...swipe, createdAt: now,
    });
  }

  // ─── HR Approvals ─────────────────────────────────────────────────────────────

  const approvals = [
    { jobId: "seed_job_1", candidateId: c1Uid, decision: "approved", score: 88 },
    { jobId: "seed_job_2", candidateId: c2Uid, decision: "approved", score: 92 },
    { jobId: "seed_job_3", candidateId: c3Uid, decision: "approved", score: 79 },
  ];

  for (const approval of approvals) {
    batch.set(adminDb.collection("hr_approvals").doc(`${approval.candidateId}_${approval.jobId}`), {
      ...approval, createdAt: now,
    });
  }

  // ─── Matches ──────────────────────────────────────────────────────────────────
  // Three matches at different stages so every screen can be tested:
  //  match_1 → pending_challenge  (Sam Chen × Senior Product Designer)
  //  match_2 → challenge_submitted (Daniel Kim × PM Payments, scored)
  //  match_3 → chat_open          (Maya Patel × Engineering Lead)

  const match1Id = "seed_match_1";
  const match2Id = "seed_match_2";
  const match3Id = "seed_match_3";
  const challenge1Id = "seed_challenge_1";
  const challenge2Id = "seed_challenge_2";
  const conv1Id = "seed_conv_1";

  batch.set(adminDb.collection("matches").doc(match1Id), {
    candidateId: c1Uid, jobId: "seed_job_1", companyId: company1Id,
    matchScore: 88, status: "pending_challenge", challengeId: challenge1Id,
    createdAt: now,
  });
  batch.set(adminDb.collection("matches").doc(match2Id), {
    candidateId: c3Uid, jobId: "seed_job_3", companyId: company2Id,
    matchScore: 79, status: "challenge_submitted", challengeId: challenge2Id,
    createdAt: now,
  });
  batch.set(adminDb.collection("matches").doc(match3Id), {
    candidateId: c2Uid, jobId: "seed_job_2", companyId: company1Id,
    matchScore: 92, status: "chat_open",
    createdAt: now,
  });

  // ─── Challenges ───────────────────────────────────────────────────────────────

  batch.set(adminDb.collection("challenges").doc(challenge1Id), {
    jobId: "seed_job_1", candidateId: c1Uid, matchId: match1Id,
    question: "You're redesigning the onboarding flow for a B2B SaaS tool used by non-technical finance teams. Walk us through your process — from discovery to final design decisions.",
    constraints: "Max 400 words. No wireframes needed — focus on your thinking process.",
    rubric: "We're looking for structured thinking, empathy for users, and clarity of communication.",
    status: "pending",
    createdAt: now,
  });

  batch.set(adminDb.collection("challenges").doc(challenge2Id), {
    jobId: "seed_job_3", candidateId: c3Uid, matchId: match2Id,
    question: "A key payment partner is deprecating an API you rely on in 60 days. You have a team of 3 engineers. How do you plan the migration?",
    constraints: "Max 500 words. Include how you'd communicate the risk to leadership.",
    rubric: "Looking for prioritisation, stakeholder communication, and risk management.",
    response: "I would start by mapping all touch-points of the deprecated API across our codebase and internal services. Then I'd triage by impact — which flows are customer-facing vs internal — and sequence the migration accordingly. For leadership, I'd frame this as a time-boxed risk with a clear mitigation plan and a rollback option at each phase. Weekly syncs with the partner to track their timeline, daily stand-ups with the engineering team to catch blockers early.",
    scores: { reasoning: 82, clarity: 88, structure: 85, relevance: 90 },
    status: "scored",
    createdAt: now,
  });

  // ─── Conversation & Messages ───────────────────────────────────────────────────

  batch.set(adminDb.collection("conversations").doc(conv1Id), {
    matchId: match3Id, candidateId: c2Uid, recruiterId: hr1Uid,
    createdAt: now,
  });

  const messages = [
    { id: "seed_msg_1", senderId: hr1Uid,  text: "Hi Maya! Really impressed by your background — 4 products from 0 to 1 is rare. Would love to chat about the Engineering Lead role." },
    { id: "seed_msg_2", senderId: c2Uid,   text: "Thanks Alex! I've been following NexaTech for a while — the remote-first culture resonates with me. Happy to connect." },
    { id: "seed_msg_3", senderId: hr1Uid,  text: "Great. Are you available for a 30-min call this week? We move quickly once we find the right fit." },
    { id: "seed_msg_4", senderId: c2Uid,   text: "Thursday afternoon works well for me. Let me know a time and I'll send a calendar invite." },
  ];

  for (const { id, ...msg } of messages) {
    batch.set(adminDb.collection("conversations").doc(conv1Id).collection("messages").doc(id), {
      ...msg, createdAt: now,
    });
  }

  await batch.commit();

  return NextResponse.json({
    ok: true,
    accounts: {
      recruiters: [
        { email: "hr1@hyers.ai", password: "hyers123", name: "Alex Rivera", company: "NexaTech",        role: "recruiter" },
        { email: "hr2@hyers.ai", password: "hyers123", name: "Jordan Lee",  company: "Verdant Finance", role: "recruiter" },
      ],
      candidates: [
        { email: "candidate1@hyers.ai", password: "hyers123", name: "Sam Chen",   title: "Senior Product Designer", matchStatus: "pending_challenge" },
        { email: "candidate2@hyers.ai", password: "hyers123", name: "Maya Patel", title: "Engineering Manager",      matchStatus: "chat_open" },
        { email: "candidate3@hyers.ai", password: "hyers123", name: "Daniel Kim", title: "Senior Product Manager",   matchStatus: "challenge_submitted" },
      ],
    },
    seeded: {
      companies: 2,
      jobs: jobs.length,
      candidates: candidateDocs.length,
      swipes: swipes.length,
      matches: 3,
      challenges: 2,
      conversations: 1,
    },
  });
}

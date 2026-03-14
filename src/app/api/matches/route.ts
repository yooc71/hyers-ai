import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { randomUUID } from "crypto";

export async function POST(request: NextRequest) {
  try {
    const { candidateId, jobId } = await request.json();
    if (!candidateId || !jobId) {
      return NextResponse.json({ error: "Missing candidateId or jobId" }, { status: 400 });
    }

    // Check swipe (candidate right-swiped)
    const swipeDoc = await adminDb.doc(`swipes/${candidateId}_${jobId}`).get();
    if (!swipeDoc.exists || swipeDoc.data()?.direction !== "right") {
      return NextResponse.json({ matched: false, reason: "No right swipe" });
    }

    // Check HR approval
    const approvalDoc = await adminDb.doc(`hrApprovals/${jobId}_${candidateId}`).get();
    if (!approvalDoc.exists || approvalDoc.data()?.decision !== "approved") {
      return NextResponse.json({ matched: false, reason: "No HR approval" });
    }

    // Check if match already exists
    const existingMatch = await adminDb
      .collection("matches")
      .where("candidateId", "==", candidateId)
      .where("jobId", "==", jobId)
      .limit(1)
      .get();

    if (!existingMatch.empty) {
      return NextResponse.json({ matched: true, existing: true, matchId: existingMatch.docs[0].id });
    }

    // Fetch job for companyId and score
    const jobDoc = await adminDb.doc(`jobs/${jobId}`).get();
    if (!jobDoc.exists) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }
    const job = jobDoc.data()!;

    // Fetch candidate for score
    const candidateDoc = await adminDb.doc(`candidates/${candidateId}`).get();
    const candidate = candidateDoc.data();
    const matchScore = approvalDoc.data()?.score ?? 0;

    // Create match
    const matchId = randomUUID().replace(/-/g, "").slice(0, 12);
    const matchRef = adminDb.doc(`matches/${matchId}`);

    // Create challenge
    const challengeId = randomUUID().replace(/-/g, "").slice(0, 12);
    const challengeQuestion = generateChallenge(job.title ?? "");

    const batch = adminDb.batch();

    batch.set(matchRef, {
      id: matchId,
      candidateId,
      jobId,
      companyId: job.companyId,
      matchScore,
      challengeId,
      status: "pending_challenge",
      createdAt: FieldValue.serverTimestamp(),
    });

    batch.set(adminDb.doc(`challenges/${challengeId}`), {
      id: challengeId,
      jobId,
      candidateId,
      matchId,
      question: challengeQuestion.question,
      constraints: challengeQuestion.constraints,
      rubric: challengeQuestion.rubric,
      status: "pending",
      createdAt: FieldValue.serverTimestamp(),
    });

    await batch.commit();

    return NextResponse.json({ matched: true, matchId, challengeId });
  } catch (error) {
    console.error("Match creation error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

function generateChallenge(jobTitle: string): {
  question: string;
  constraints: string;
  rubric: string;
} {
  const title = jobTitle.toLowerCase();

  if (title.includes("engineer") || title.includes("developer") || title.includes("frontend") || title.includes("backend") || title.includes("fullstack")) {
    return {
      question: "You join a team that ships a critical bug to production every sprint. The team is experienced and well-intentioned, but the pattern keeps repeating. How do you diagnose the root cause and what changes do you propose?",
      constraints: "Answer in 3–5 paragraphs. Focus on process and people, not just tooling. Be specific about what you'd do in week 1.",
      rubric: "reasoning, clarity, structure, relevance",
    };
  }

  if (title.includes("product") || title.includes("pm")) {
    return {
      question: "Your product has strong retention for power users but terrible week-1 activation. Leadership wants you to fix both. You have one sprint. Walk through your decision-making process.",
      constraints: "Answer in 3–5 paragraphs. Show how you'd prioritize and why. Include at least one metric you'd track.",
      rubric: "reasoning, clarity, structure, relevance",
    };
  }

  if (title.includes("design") || title.includes("ux") || title.includes("ui")) {
    return {
      question: "You're asked to redesign an onboarding flow that currently has 40% drop-off by step 2. You have 2 weeks and no extra budget. Describe your process from research to final proposal.",
      constraints: "Answer in 3–5 paragraphs. Mention specific research methods, what you'd test, and how you'd measure success.",
      rubric: "reasoning, clarity, structure, relevance",
    };
  }

  // Default
  return {
    question: "You've been in this role for 3 months and identified a problem that your team hasn't prioritized. You believe it's costing the company significantly but it's not on anyone's roadmap. How do you handle it?",
    constraints: "Answer in 3–5 paragraphs. Be specific about what actions you'd take and in what order.",
    rubric: "reasoning, clarity, structure, relevance",
  };
}

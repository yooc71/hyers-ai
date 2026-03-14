import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase/admin";
import { extractCVData } from "@/lib/ai/cv-parser";
import { calculateProfileStrength } from "@/lib/scoring";

export async function POST(request: NextRequest) {
  try {
    // Verify auth
    const session = request.cookies.get("__session")?.value;
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const decoded = await adminAuth.verifySessionCookie(session);
    const uid = decoded.uid;

    const body = await request.json();
    const { fileContent, mediaType } = body as {
      fileContent: string;
      mediaType: "application/pdf" | "text/plain";
    };

    if (!fileContent) {
      return NextResponse.json({ error: "Missing fileContent" }, { status: 400 });
    }

    // Extract via Claude
    const extraction = await extractCVData(fileContent, mediaType);

    // Calculate profile strength
    const profileStrength = calculateProfileStrength({
      skills: extraction.skills,
      experience_summary: extraction.experience_summary,
      human_edge_score: extraction.human_edge_score,
    });

    return NextResponse.json({ ...extraction, profile_strength: profileStrength });
  } catch (error) {
    console.error("CV parse error:", error);
    return NextResponse.json({ error: "Failed to parse CV" }, { status: 500 });
  }
}

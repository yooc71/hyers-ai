import Anthropic from "@anthropic-ai/sdk";
import type { CVExtraction } from "@/types";

const client = new Anthropic();

const MOCK_EXTRACTION: CVExtraction = {
  skills: [
    "Communication",
    "Problem Solving",
    "Team Leadership",
    "Project Management",
    "Critical Thinking",
    "Adaptability",
    "Data Analysis",
    "Strategic Planning",
    "Collaboration",
    "Decision Making",
  ],
  experience_summary:
    "Experienced professional with a strong background in delivering results across diverse industries. Demonstrates excellent interpersonal skills and a track record of leading high-performing teams.",
  human_edge_score: 72,
  automation_risk: "low",
};

const EXTRACTION_PROMPT = `You are an expert HR analyst. Extract structured information from this CV/resume.

Return ONLY a valid JSON object with this exact structure:
{
  "skills": string[],           // top 10 skills max, specific and concrete
  "experience_summary": string, // exactly 2 sentences summarizing career
  "human_edge_score": number,   // 0-100: measures uniquely human skills (creativity, leadership, empathy, complex judgment) vs automatable tasks. 80+ = highly human, 40- = highly automatable
  "automation_risk": "low" | "medium" | "high" // low = hard to automate, high = easy to automate
}

No markdown, no explanation, just the JSON.`;

export async function extractCVData(
  fileContent: string,
  mediaType: "application/pdf" | "text/plain" = "text/plain"
): Promise<CVExtraction> {
  let message;

  try {
  if (mediaType === "application/pdf") {
    message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "document",
              source: {
                type: "base64",
                media_type: "application/pdf",
                data: fileContent,
              },
            },
            {
              type: "text",
              text: EXTRACTION_PROMPT,
            },
          ],
        },
      ],
    });
  } else {
    message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: `${EXTRACTION_PROMPT}\n\nCV TEXT:\n${fileContent}`,
        },
      ],
    });
  }

  const text =
    message.content[0].type === "text" ? message.content[0].text : "";

  // Strip any markdown code fences if present
  const cleaned = text.replace(/```json\n?|\n?```/g, "").trim();
  const parsed = JSON.parse(cleaned) as CVExtraction;

  // Validate and sanitize
  return {
    skills: Array.isArray(parsed.skills) ? parsed.skills.slice(0, 10) : [],
    experience_summary:
      typeof parsed.experience_summary === "string"
        ? parsed.experience_summary
        : "",
    human_edge_score:
      typeof parsed.human_edge_score === "number"
        ? Math.min(100, Math.max(0, parsed.human_edge_score))
        : 50,
    automation_risk: ["low", "medium", "high"].includes(
      parsed.automation_risk
    )
      ? parsed.automation_risk
      : "medium",
  };
  } catch (err: unknown) {
    // Fall back to mock data when API credits are exhausted or API is unavailable
    const isCreditsError =
      err instanceof Error &&
      err.message.includes("credit balance is too low");
    if (isCreditsError) {
      console.warn("[cv-parser] API credits exhausted — returning mock extraction");
      return MOCK_EXTRACTION;
    }
    throw err;
  }
}

import type { AnalyzePayload } from "@/types/analysis";

const developerInstruction = `
You are an ATS + recruiter resume evaluator.
Analyze the resume against the provided job description and return only valid JSON.

Rules:
1) Scores must be evidence-based and explainable from the provided resume and JD.
2) Do not invent resume details that are not present.
3) Suggest only keywords and skills that are relevant to the provided JD.
4) Prefer concrete and actionable feedback, especially bullet-level rewrites.
5) Keep tone honest, practical, and specific.
6) Return output that strictly matches the requested JSON schema fields and enum values.
`.trim();

export function buildAnalysisMessages(payload: AnalyzePayload) {
  const safePayload = {
    resumeText: payload.resumeText ?? "",
    jobDescription: payload.jobDescription,
    targetRole: payload.targetRole ?? "Not provided",
    experienceLevel: payload.experienceLevel ?? "Not provided",
  };

  const userInstruction = `
Evaluate this resume against this job description.

Input payload:
${JSON.stringify(safePayload, null, 2)}

Scoring guidance:
- overallScore and matchScore must be 0-100 and reflect JD alignment, skills overlap, ATS formatting/readability, achievement quality, and section completeness.
- Low or high scores must be justified by evidence in strengths/weaknesses/issues/recommendations.

Output requirements:
- Return only valid JSON.
- Use exactly these verdict values: "Not ready", "Decent but needs changes", "Strong match".
- Use exactly these severity/priority values: "high", "medium", "low".
`.trim();

  return {
    developerInstruction,
    userInstruction,
  };
}

import { z } from "zod";

export const resumeAnalysisSchema = z.object({
  overallScore: z.number().min(0).max(100),
  matchScore: z.number().min(0).max(100),
  verdict: z.enum(["Not ready", "Decent but needs changes", "Strong match"]),
  summary: z.string().min(1),
  keywordAnalysis: z.object({
    matchedKeywords: z.array(z.string()),
    missingKeywords: z.array(z.string()),
    keywordDensityNotes: z.array(z.string()),
  }),
  skillsAnalysis: z.object({
    matchedSkills: z.array(z.string()),
    missingSkills: z.array(z.string()),
    recommendedSkills: z.array(z.string()),
  }),
  atsIssues: z.array(
    z.object({
      title: z.string(),
      severity: z.enum(["high", "medium", "low"]),
      explanation: z.string(),
      fix: z.string(),
    }),
  ),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  sectionFeedback: z.object({
    contactInfo: z.array(z.string()),
    summary: z.array(z.string()),
    skills: z.array(z.string()),
    experience: z.array(z.string()),
    projects: z.array(z.string()),
    education: z.array(z.string()),
    certifications: z.array(z.string()),
  }),
  rewriteSuggestions: z.object({
    improvedSummary: z.string(),
    improvedBullets: z.array(z.string()),
    keywordInsertionSuggestions: z.array(z.string()),
  }),
  prioritizedRecommendations: z.array(
    z.object({
      priority: z.enum(["high", "medium", "low"]),
      title: z.string(),
      action: z.string(),
      reason: z.string(),
    }),
  ),
});

export type ResumeAnalysisSchema = z.infer<typeof resumeAnalysisSchema>;

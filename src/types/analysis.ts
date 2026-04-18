export type Severity = "high" | "medium" | "low";
export type Verdict = "Not ready" | "Decent but needs changes" | "Strong match";

export interface AtsIssue {
  title: string;
  severity: Severity;
  explanation: string;
  fix: string;
}

export interface PrioritizedRecommendation {
  priority: Severity;
  title: string;
  action: string;
  reason: string;
}

export interface ResumeAnalysis {
  overallScore: number;
  matchScore: number;
  verdict: Verdict;
  summary: string;
  keywordAnalysis: {
    matchedKeywords: string[];
    missingKeywords: string[];
    keywordDensityNotes: string[];
  };
  skillsAnalysis: {
    matchedSkills: string[];
    missingSkills: string[];
    recommendedSkills: string[];
  };
  atsIssues: AtsIssue[];
  strengths: string[];
  weaknesses: string[];
  sectionFeedback: {
    contactInfo: string[];
    summary: string[];
    skills: string[];
    experience: string[];
    projects: string[];
    education: string[];
    certifications: string[];
  };
  rewriteSuggestions: {
    improvedSummary: string;
    improvedBullets: string[];
    keywordInsertionSuggestions: string[];
  };
  prioritizedRecommendations: PrioritizedRecommendation[];
}

export interface AnalyzePayload {
  resumeText?: string;
  jobDescription: string;
  targetRole?: string;
  experienceLevel?: string;
  useMock?: boolean;
}

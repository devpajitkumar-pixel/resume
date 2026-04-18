import { NextRequest, NextResponse } from "next/server";

import {
  extractTextFromFile,
  normalizeResumeText,
  validateInputSize,
} from "@/lib/file-parser";
import { uploadResumeToFileManager } from "@/lib/file-manager";
import { getOpenAIClient } from "@/lib/openai";
import { buildAnalysisMessages } from "@/lib/prompt-builder";
import { checkRateLimit } from "@/lib/rate-limit";
import { resumeAnalysisSchema } from "@/lib/validators";
import { persistAnalysisRecord } from "@/lib/analysis-records";

const MODEL = "gpt-4.1-mini";
const REQUEST_TIMEOUT_MS = 25_000;

const outputSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    overallScore: { type: "number", minimum: 0, maximum: 100 },
    matchScore: { type: "number", minimum: 0, maximum: 100 },
    verdict: {
      type: "string",
      enum: ["Not ready", "Decent but needs changes", "Strong match"],
    },
    summary: { type: "string" },
    keywordAnalysis: {
      type: "object",
      additionalProperties: false,
      properties: {
        matchedKeywords: { type: "array", items: { type: "string" } },
        missingKeywords: { type: "array", items: { type: "string" } },
        keywordDensityNotes: { type: "array", items: { type: "string" } },
      },
      required: ["matchedKeywords", "missingKeywords", "keywordDensityNotes"],
    },
    skillsAnalysis: {
      type: "object",
      additionalProperties: false,
      properties: {
        matchedSkills: { type: "array", items: { type: "string" } },
        missingSkills: { type: "array", items: { type: "string" } },
        recommendedSkills: { type: "array", items: { type: "string" } },
      },
      required: ["matchedSkills", "missingSkills", "recommendedSkills"],
    },
    atsIssues: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          severity: { type: "string", enum: ["high", "medium", "low"] },
          explanation: { type: "string" },
          fix: { type: "string" },
        },
        required: ["title", "severity", "explanation", "fix"],
      },
    },
    strengths: { type: "array", items: { type: "string" } },
    weaknesses: { type: "array", items: { type: "string" } },
    sectionFeedback: {
      type: "object",
      additionalProperties: false,
      properties: {
        contactInfo: { type: "array", items: { type: "string" } },
        summary: { type: "array", items: { type: "string" } },
        skills: { type: "array", items: { type: "string" } },
        experience: { type: "array", items: { type: "string" } },
        projects: { type: "array", items: { type: "string" } },
        education: { type: "array", items: { type: "string" } },
        certifications: { type: "array", items: { type: "string" } },
      },
      required: [
        "contactInfo",
        "summary",
        "skills",
        "experience",
        "projects",
        "education",
        "certifications",
      ],
    },
    rewriteSuggestions: {
      type: "object",
      additionalProperties: false,
      properties: {
        improvedSummary: { type: "string" },
        improvedBullets: { type: "array", items: { type: "string" } },
        keywordInsertionSuggestions: { type: "array", items: { type: "string" } },
      },
      required: [
        "improvedSummary",
        "improvedBullets",
        "keywordInsertionSuggestions",
      ],
    },
    prioritizedRecommendations: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          priority: { type: "string", enum: ["high", "medium", "low"] },
          title: { type: "string" },
          action: { type: "string" },
          reason: { type: "string" },
        },
        required: ["priority", "title", "action", "reason"],
      },
    },
  },
  required: [
    "overallScore",
    "matchScore",
    "verdict",
    "summary",
    "keywordAnalysis",
    "skillsAnalysis",
    "atsIssues",
    "strengths",
    "weaknesses",
    "sectionFeedback",
    "rewriteSuggestions",
    "prioritizedRecommendations",
  ],
} as const;

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

async function readResumeText(formData: FormData) {
  const pastedResumeText = String(formData.get("resumeText") ?? "").trim();
  const resumeFile = formData.get("resumeFile");

  if (pastedResumeText) {
    return pastedResumeText;
  }
  if (resumeFile instanceof File) {
    return extractTextFromFile(resumeFile);
  }
  throw new Error("Provide resume text or upload a resume file.");
}

export async function POST(request: NextRequest) {
  try {
    const ipKey = request.headers.get("x-forwarded-for") ?? "local";
    const rateLimit = checkRateLimit(ipKey);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please retry shortly." },
        { status: 429 },
      );
    }

    const formData = await request.formData();
    const jobDescription = String(formData.get("jobDescription") ?? "").trim();
    const targetRole = String(formData.get("targetRole") ?? "").trim();
    const experienceLevel = String(formData.get("experienceLevel") ?? "").trim();
    const resourceType = String(formData.get("resourceType") ?? "").trim();
    const resourceId = String(formData.get("resourceId") ?? "").trim();
    const folderId = String(formData.get("folderId") ?? "").trim();
    const resumeFile = formData.get("resumeFile");

    if (!jobDescription) {
      return jsonError("Job description is required.");
    }

    let resumeText: string;
    let uploadedFile:
      | {
          fileId: string;
          objectKey: string;
          uploadMode: "single" | "multipart";
          originalName: string;
          mimeType: string;
          sizeBytes: number;
          resourceType: string;
          resourceId: string;
        }
      | null = null;
    try {
      if (resumeFile instanceof File) {
        uploadedFile = await uploadResumeToFileManager({
          file: resumeFile,
          resourceType: resourceType || undefined,
          resourceId: resourceId || undefined,
          folderId: folderId || undefined,
        });
      }
      resumeText = normalizeResumeText(await readResumeText(formData));
      validateInputSize(resumeText);
    } catch (error) {
      return jsonError(
        error instanceof Error
          ? error.message
          : "Resume upload/parsing failed.",
      );
    }

    const { developerInstruction, userInstruction } = buildAnalysisMessages({
      resumeText,
      jobDescription,
      targetRole,
      experienceLevel,
    });

    const client = getOpenAIClient();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let outputText = "";
    try {
      const response = await client.responses.create(
        {
          model: MODEL,
          input: [
            { role: "developer", content: developerInstruction },
            { role: "user", content: userInstruction },
          ],
          text: {
            format: {
              type: "json_schema",
              name: "resume_analysis",
              schema: outputSchema,
              strict: true,
            },
          },
        },
        { signal: controller.signal },
      );

      outputText = response.output_text;
    } finally {
      clearTimeout(timeout);
    }

    if (!outputText) {
      return jsonError("AI response was empty. Please retry.", 502);
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(outputText);
    } catch {
      return jsonError("AI returned invalid JSON. Please retry.", 502);
    }

    const validated = resumeAnalysisSchema.safeParse(parsed);
    if (!validated.success) {
      return jsonError(
        "AI response did not match required schema. Please retry.",
        502,
      );
    }

    try {
      await persistAnalysisRecord({
        jobDescription,
        targetRole,
        experienceLevel,
        resumeTextLength: resumeText.length,
        fileUpload: uploadedFile
          ? {
              fileId: uploadedFile.fileId,
              objectKey: uploadedFile.objectKey,
              uploadMode: uploadedFile.uploadMode,
              mimeType: uploadedFile.mimeType,
              originalName: uploadedFile.originalName,
              sizeBytes: uploadedFile.sizeBytes,
            }
          : null,
        analysis: validated.data,
      });
    } catch {
      return jsonError("Analysis succeeded but saving record to MongoDB failed.", 500);
    }

    return NextResponse.json({
      analysis: validated.data,
      uploadedFile: uploadedFile
        ? {
            fileId: uploadedFile.fileId,
            objectKey: uploadedFile.objectKey,
            uploadMode: uploadedFile.uploadMode,
            resourceType: uploadedFile.resourceType,
            resourceId: uploadedFile.resourceId,
          }
        : null,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return jsonError("Analysis timed out. Please retry.", 504);
    }
    return jsonError(
      error instanceof Error ? error.message : "Unexpected server error.",
      500,
    );
  }
}

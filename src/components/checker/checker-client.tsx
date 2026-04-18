"use client";

import { useMemo, useState } from "react";

import { ReportDashboard } from "@/components/report/report-dashboard";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useToast } from "@/components/ui/toast";
import { downloadAnalysisReportPdf } from "@/lib/analysis-report-pdf";
import { downloadTextFile } from "@/lib/utils";
import type { ResumeAnalysis } from "@/types/analysis";

const maxResumeChars = 120_000;
const maxJdChars = 30_000;

function formatReportAsText(analysis: ResumeAnalysis) {
  return [
    `Overall ATS Score: ${analysis.overallScore}`,
    `Match Score: ${analysis.matchScore}`,
    `Verdict: ${analysis.verdict}`,
    "",
    `Summary: ${analysis.summary}`,
    "",
    `Missing Keywords: ${analysis.keywordAnalysis.missingKeywords.join(", ") || "None"}`,
    `Missing Skills: ${analysis.skillsAnalysis.missingSkills.join(", ") || "None"}`,
    "",
    "Top Recommendations:",
    ...analysis.prioritizedRecommendations.map(
      (item, index) => `${index + 1}. [${item.priority}] ${item.title} - ${item.action}`,
    ),
  ].join("\n");
}

export function CheckerClient() {
  const { showToast } = useToast();
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("mid");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canAnalyze = useMemo(
    () => !!jobDescription.trim() && (!!resumeText.trim() || !!resumeFile),
    [jobDescription, resumeText, resumeFile],
  );

  const runAnalysis = async () => {
    setError("");
    if (!canAnalyze) {
      setError("Add a job description and resume text/file first.");
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("jobDescription", jobDescription);
      formData.append("targetRole", targetRole);
      formData.append("experienceLevel", experienceLevel);
      formData.append("resumeText", resumeText);
      if (resumeFile) {
        formData.append("resumeFile", resumeFile);
      }

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });
      const data = (await response.json()) as {
        analysis?: ResumeAnalysis;
        error?: string;
      };

      if (!response.ok || !data.analysis) {
        throw new Error(data.error ?? "Failed to analyze resume.");
      }

      setAnalysis(data.analysis);
      showToast("Analysis complete.", "success");
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Unknown error";
      setError(message);
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  };

  const clearAll = () => {
    setResumeText("");
    setJobDescription("");
    setTargetRole("");
    setExperienceLevel("mid");
    setResumeFile(null);
    setAnalysis(null);
    setError("");
  };

  const copyReport = async () => {
    if (!analysis) return;
    await navigator.clipboard.writeText(formatReportAsText(analysis));
    showToast("Report copied to clipboard.", "success");
  };

  const downloadReport = () => {
    if (!analysis) return;
    downloadTextFile("resume-analysis-report.txt", formatReportAsText(analysis));
    showToast("Report downloaded.", "success");
  };

  const downloadReportPdf = async () => {
    if (!analysis) return;
    await downloadAnalysisReportPdf(analysis, {
      targetRole,
      experienceLevel,
      jobDescription,
    });
    showToast("PDF report downloaded.", "success");
  };

  return (
    <div
      className="relative mx-auto w-full max-w-6xl px-4 py-6 sm:px-6"
      aria-busy={loading}
    >
      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <aside className="h-fit overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 shadow-lg shadow-slate-950/40 backdrop-blur lg:sticky lg:top-4">
          <div className="border-b border-slate-800 bg-slate-950 px-4 py-4">
            <div className="flex items-center gap-3">
              <BrandLogo />
              <h1 className="sr-only">ATS resume analysis</h1>
            </div>
            <p className="mt-2 text-sm text-slate-400">
              Paste a resume or upload a file, then compare it with your target job.
            </p>
          </div>

          <div className="space-y-4 p-4">
            <div>
              <label htmlFor="resumeUpload" className="mb-1 block text-sm font-medium text-slate-200">
                Resume upload (PDF/DOCX/TXT)
              </label>
              <input
                id="resumeUpload"
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={(event) => setResumeFile(event.target.files?.[0] ?? null)}
                className="w-full cursor-pointer rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-200 file:mr-3 file:rounded-md file:border-0 file:bg-slate-800 file:px-3 file:py-1 file:text-sm file:text-slate-100 hover:file:bg-slate-700"
              />
            </div>

            <div>
              <label htmlFor="resumeText" className="mb-1 block text-sm font-medium text-slate-200">
                Resume text
              </label>
              <textarea
                id="resumeText"
                value={resumeText}
                onChange={(event) => setResumeText(event.target.value)}
                rows={8}
                maxLength={maxResumeChars}
                className="w-full rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Paste resume content here..."
              />
              <p className="mt-1 text-xs text-slate-500">{resumeText.length}/{maxResumeChars}</p>
            </div>

            <div>
              <label htmlFor="jobDescription" className="mb-1 block text-sm font-medium text-slate-200">
                Job description
              </label>
              <textarea
                id="jobDescription"
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                rows={8}
                maxLength={maxJdChars}
                className="w-full rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Paste the job description here..."
              />
              <p className="mt-1 text-xs text-slate-500">{jobDescription.length}/{maxJdChars}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="targetRole" className="mb-1 block text-sm font-medium text-slate-200">
                  Target role (optional)
                </label>
                <input
                  id="targetRole"
                  value={targetRole}
                  onChange={(event) => setTargetRole(event.target.value)}
                  className="w-full rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="e.g. Senior Frontend Engineer"
                />
              </div>
              <div>
                <label htmlFor="experienceLevel" className="mb-1 block text-sm font-medium text-slate-200">
                  Experience level
                </label>
                <select
                  id="experienceLevel"
                  value={experienceLevel}
                  onChange={(event) => setExperienceLevel(event.target.value)}
                  className="w-full rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="entry">Entry</option>
                  <option value="mid">Mid</option>
                  <option value="senior">Senior</option>
                  <option value="lead">Lead</option>
                </select>
              </div>
            </div>

            {error ? (
              <p className="rounded-md border border-rose-900/50 bg-rose-950/50 p-2 text-sm text-rose-300">
                {error}
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={!canAnalyze || loading}
                onClick={runAnalysis}
                className="rounded-md bg-indigo-500 px-3 py-2 text-sm font-medium text-white shadow-sm shadow-indigo-500/25 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 disabled:shadow-none"
              >
                {loading ? "Analyzing..." : "Analyze Resume"}
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100 transition hover:border-slate-500 hover:bg-slate-900"
              >
                Clear
              </button>
            </div>
          </div>
        </aside>

        <main>
          {!analysis ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-6 text-center text-sm text-slate-300">
              Run an analysis to see ATS score, keyword gaps, section-by-section feedback, and rewrite suggestions.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyReport}
                  className="rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100 transition hover:border-slate-500 hover:bg-slate-900"
                >
                  Copy report
                </button>
                <button
                  type="button"
                  onClick={downloadReport}
                  className="rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100 transition hover:border-slate-500 hover:bg-slate-900"
                >
                  Download report (.txt)
                </button>
                <button
                  type="button"
                  onClick={downloadReportPdf}
                  className="rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100 transition hover:border-slate-500 hover:bg-slate-900"
                >
                  Download report (.pdf)
                </button>
              </div>
              <ReportDashboard analysis={analysis} />
            </div>
          )}
        </main>
      </div>

      {loading ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm transition-opacity"
          role="presentation"
        >
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="flex max-w-sm flex-col items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900 px-6 py-7 text-center shadow-xl shadow-slate-950/50"
          >
            <div
              className="h-10 w-10 animate-spin rounded-full border-2 border-indigo-900 border-t-indigo-400"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-slate-100">
                Analyzing your resume
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Running ATS scoring, keyword fit, and rewrite suggestions. This may take a moment.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

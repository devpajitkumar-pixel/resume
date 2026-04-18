import type { ResumeAnalysis } from "@/types/analysis";

import { ScoreRing } from "./score-ring";

function PillList({
  items,
  emptyLabel,
}: {
  items: string[];
  emptyLabel: string;
}) {
  if (!items.length) {
    return <p className="text-sm text-slate-400">{emptyLabel}</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span
          key={item}
          className="rounded-full border border-slate-600 bg-slate-950 px-3 py-1 text-xs text-slate-200"
        >
          {item}
        </span>
      ))}
    </div>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 shadow-lg shadow-slate-950/30">
      <div className="border-b border-slate-800 bg-slate-950 px-4 py-3">
        <h3 className="text-base font-semibold text-slate-100">{title}</h3>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function ReportDashboard({ analysis }: { analysis: ResumeAnalysis }) {
  const sectionEntries = Object.entries(analysis.sectionFeedback);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <ScoreRing score={analysis.overallScore} label="Overall ATS Score" />
        <ScoreRing score={analysis.matchScore} label="JD Match Score" />
      </div>

      <Card title="Final Verdict">
        <p className="text-sm font-medium text-indigo-400">
          {analysis.verdict}
        </p>
        <p className="mt-2 text-sm text-slate-200">
          {analysis.summary}
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Keyword Analysis">
          <p className="mb-2 text-sm font-medium text-slate-200">Matched Keywords</p>
          <PillList items={analysis.keywordAnalysis.matchedKeywords} emptyLabel="None" />
          <p className="mb-2 mt-4 text-sm font-medium text-slate-200">Missing Keywords</p>
          <PillList items={analysis.keywordAnalysis.missingKeywords} emptyLabel="No major gaps." />
        </Card>
        <Card title="Skills Analysis">
          <p className="mb-2 text-sm font-medium text-slate-200">Matched Skills</p>
          <PillList items={analysis.skillsAnalysis.matchedSkills} emptyLabel="None" />
          <p className="mb-2 mt-4 text-sm font-medium text-slate-200">Missing Skills</p>
          <PillList items={analysis.skillsAnalysis.missingSkills} emptyLabel="No major gaps." />
        </Card>
      </div>

      <Card title="ATS Formatting / Parsing Issues">
        <ul className="space-y-3">
          {analysis.atsIssues.map((issue) => (
            <li key={issue.title} className="rounded-md border border-slate-700 bg-slate-950/40 p-3">
              <p className="font-medium text-slate-100">{issue.title}</p>
              <p className="text-xs uppercase tracking-wide text-slate-500">{issue.severity}</p>
              <p className="mt-2 text-sm text-slate-300">{issue.explanation}</p>
              <p className="mt-1 text-sm text-indigo-300">{issue.fix}</p>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Strengths">
          <ul className="list-inside list-disc space-y-1 text-sm text-slate-200 marker:text-indigo-400">
            {analysis.strengths.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>
        <Card title="Weaknesses">
          <ul className="list-inside list-disc space-y-1 text-sm text-slate-200 marker:text-rose-400">
            {analysis.weaknesses.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Section-by-Section Feedback">
        <div className="grid gap-3 md:grid-cols-2">
          {sectionEntries.map(([section, feedback]) => (
            <div key={section} className="rounded-md border border-slate-700 bg-slate-950/40 p-3">
              <h4 className="mb-1 font-medium capitalize text-slate-100">{section}</h4>
              <ul className="list-inside list-disc text-sm text-slate-300 marker:text-cyan-400">
                {feedback.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Rewrite Suggestions">
        <p className="text-sm font-medium text-slate-200">Improved Professional Summary</p>
        <p className="mt-1 text-sm text-slate-300">
          {analysis.rewriteSuggestions.improvedSummary}
        </p>
        <p className="mt-4 text-sm font-medium text-slate-200">Suggested Bullet Rewrites</p>
        <ul className="mt-1 list-inside list-disc space-y-1 text-sm text-slate-300 marker:text-indigo-400">
          {analysis.rewriteSuggestions.improvedBullets.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-4 text-sm font-medium text-slate-200">Keywords to Add Naturally</p>
        <PillList
          items={analysis.rewriteSuggestions.keywordInsertionSuggestions}
          emptyLabel="No keyword suggestions."
        />
      </Card>

      <Card title="Prioritized Recommendations">
        <div className="space-y-2">
          {analysis.prioritizedRecommendations.map((item) => (
            <div key={item.title} className="rounded-md border border-slate-700 bg-slate-950/40 p-3">
              <p className="font-medium text-slate-100">{item.title}</p>
              <p className="text-xs uppercase tracking-wide text-slate-500">{item.priority}</p>
              <p className="mt-1 text-sm text-slate-200">{item.action}</p>
              <p className="mt-1 text-sm text-slate-400">{item.reason}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

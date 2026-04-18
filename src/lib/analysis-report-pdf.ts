import { jsPDF } from "jspdf";

import type { ResumeAnalysis, Severity, Verdict } from "@/types/analysis";

export interface AnalysisReportPdfMeta {
  targetRole?: string;
  experienceLevel?: string;
  jobDescription?: string;
}

const pageMargin = 18;
const headerBandMm = 40;
const primaryRgb: [number, number, number] = [79, 70, 229];
const accentRgb: [number, number, number] = [6, 182, 212];
const inkRgb: [number, number, number] = [15, 23, 42];
const mutedRgb: [number, number, number] = [71, 85, 105];

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function verdictAccent(verdict: Verdict): [number, number, number] {
  if (verdict === "Strong match") return [16, 185, 129];
  if (verdict === "Decent but needs changes") return [245, 158, 11];
  return [244, 63, 94];
}

function severityAccent(severity: Severity): [number, number, number] {
  if (severity === "high") return [244, 63, 94];
  if (severity === "medium") return [245, 158, 11];
  return [100, 116, 139];
}

function truncate(text: string, maxChars: number) {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, maxChars - 1)}…`;
}

async function fetchLogoDataUrl(path = "/brand-logo.png") {
  try {
    const response = await fetch(path);
    if (!response.ok) {
      return null;
    }
    const blob = await response.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

class PdfLayout {
  doc: jsPDF;
  pageWidth: number;
  pageHeight: number;
  contentWidth: number;
  y = 0;
  private logoDataUrl: string | null;

  constructor(logoDataUrl: string | null) {
    this.logoDataUrl = logoDataUrl;
    this.doc = new jsPDF({ unit: "mm", format: "a4" });
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.contentWidth = this.pageWidth - pageMargin * 2;
    this.y = pageMargin;
  }

  private footer(pageNumber: number, totalPages: number) {
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(8);
    this.doc.setTextColor(...mutedRgb);
    this.doc.text(
      `ATS analysis report • Confidential • Page ${pageNumber} / ${totalPages}`,
      pageMargin,
      this.pageHeight - 10,
    );
    this.doc.setTextColor(...inkRgb);
  }

  private refreshFooter() {
    const totalPages = this.doc.getNumberOfPages();
    for (let page = 1; page <= totalPages; page += 1) {
      this.doc.setPage(page);
      this.footer(page, totalPages);
    }
    this.doc.setPage(totalPages);
  }

  addPage() {
    this.doc.addPage();
    this.y = pageMargin;
    this.refreshFooter();
  }

  ensureSpace(height: number) {
    const bottom = this.pageHeight - 16;
    if (this.y + height > bottom) {
      this.addPage();
    }
  }

  drawHeaderBand() {
    this.doc.setFillColor(...primaryRgb);
    this.doc.rect(0, 0, this.pageWidth, headerBandMm, "F");
    this.doc.setFillColor(...accentRgb);
    this.doc.rect(this.pageWidth * 0.62, 0, this.pageWidth * 0.38, headerBandMm, "F");

    if (this.logoDataUrl) {
      const logoWidth = 30;
      const logoHeight = 15;
      this.doc.addImage(
        this.logoDataUrl,
        "PNG",
        pageMargin,
        8,
        logoWidth,
        logoHeight,
        undefined,
        "FAST",
      );
    }

    this.doc.setTextColor(255, 255, 255);
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(9);
    this.doc.text("ATS + recruiter analysis report", pageMargin, headerBandMm - 6);

    this.doc.setTextColor(...inkRgb);
    this.y = headerBandMm + 10;
    this.refreshFooter();
  }

  drawVerdictPill(verdict: Verdict) {
    const rgb = verdictAccent(verdict);
    const label = verdict.toUpperCase();
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(8.5);

    const padX = 3.2;
    const padY = 2.2;
    const textWidth = this.doc.getTextWidth(label);
    const w = textWidth + padX * 2;
    const h = 6.2;
    const x = this.pageWidth - pageMargin - w;
    const y = 14;

    this.doc.setFillColor(...rgb);
    this.doc.roundedRect(x, y, w, h, 2, 2, "F");
    this.doc.setTextColor(255, 255, 255);
    this.doc.text(label, x + padX, y + h - padY);
    this.doc.setTextColor(...inkRgb);
  }

  sectionTitle(title: string) {
    this.ensureSpace(12);
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(12);
    this.doc.setTextColor(...inkRgb);
    this.doc.text(title, pageMargin, this.y);
    this.y += 6;

    this.doc.setDrawColor(226, 232, 240);
    this.doc.setLineWidth(0.2);
    this.doc.line(pageMargin, this.y, pageMargin + this.contentWidth, this.y);
    this.y += 6;
  }

  paragraph(text: string, size = 10) {
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(size);
    this.doc.setTextColor(...inkRgb);
    const lines = this.doc.splitTextToSize(text, this.contentWidth);
    const lineHeight = size * 0.42;
    this.ensureSpace(lines.length * lineHeight + 2);
    this.doc.text(lines, pageMargin, this.y);
    this.y += lines.length * lineHeight + 3;
  }

  labeledLine(label: string, value: string) {
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(...mutedRgb);
    const labelText = `${label}:`;
    this.ensureSpace(6);
    this.doc.text(labelText, pageMargin, this.y);

    this.doc.setFont("helvetica", "normal");
    this.doc.setTextColor(...inkRgb);
    const valueX = pageMargin + this.doc.getTextWidth(`${labelText} `);
    const lines = this.doc.splitTextToSize(value, pageMargin + this.contentWidth - valueX);
    const lineHeight = 9.5 * 0.42;
    this.ensureSpace(lines.length * lineHeight + 2);
    this.doc.text(lines, valueX, this.y);
    this.y += lines.length * lineHeight + 3;
  }

  bullets(items: string[], opts?: { prefix?: string }) {
    const prefix = opts?.prefix ?? "• ";
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(10);
    this.doc.setTextColor(...inkRgb);

    for (const item of items) {
      const lines = this.doc.splitTextToSize(`${prefix}${item}`, this.contentWidth - 4);
      const lineHeight = 10 * 0.42;
      this.ensureSpace(lines.length * lineHeight + 2);
      this.doc.text(lines, pageMargin + 2, this.y);
      this.y += lines.length * lineHeight + 1.2;
    }
    this.y += 2;
  }

  chipRow(title: string, items: string[]) {
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(...mutedRgb);
    this.ensureSpace(6);
    this.doc.text(title, pageMargin, this.y);
    this.y += 5;

    if (!items.length) {
      this.paragraph("None noted.", 9.5);
      return;
    }

    let x = pageMargin;
    const maxX = pageMargin + this.contentWidth;
    const chipPadX = 2.4;
    const chipPadY = 1.6;
    const chipHeight = 6.2;
    const gap = 2;

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(8.5);

    for (const raw of items) {
      const label = truncate(raw, 48);
      const textWidth = this.doc.getTextWidth(label);
      const chipWidth = textWidth + chipPadX * 2;

      if (x + chipWidth > maxX) {
        this.ensureSpace(chipHeight + gap + 6);
        x = pageMargin;
        this.y += chipHeight + gap;
      }

      this.doc.setFillColor(241, 245, 249);
      this.doc.roundedRect(x, this.y, chipWidth, chipHeight, 2, 2, "F");
      this.doc.setTextColor(...inkRgb);
      this.doc.text(label, x + chipPadX, this.y + chipHeight - chipPadY);
      x += chipWidth + gap;
    }

    this.y += chipHeight + 6;
  }

  twoScoreCards(left: { title: string; score: number }, right: { title: string; score: number }) {
    const cardH = 28;
    const gap = 6;
    const cardW = (this.contentWidth - gap) / 2;
    this.ensureSpace(cardH + 6);

    const drawCard = (x: number, title: string, score: number) => {
      this.doc.setFillColor(248, 250, 252);
      this.doc.roundedRect(x, this.y, cardW, cardH, 3, 3, "F");
      this.doc.setDrawColor(226, 232, 240);
      this.doc.roundedRect(x, this.y, cardW, cardH, 3, 3, "S");

      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(9.5);
      this.doc.setTextColor(...mutedRgb);
      this.doc.text(title, x + 4, this.y + 8);

      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(22);
      this.doc.setTextColor(...primaryRgb);
      this.doc.text(`${clamp(score, 0, 100)}`, x + 4, this.y + 20);

      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(9);
      this.doc.setTextColor(...mutedRgb);
      this.doc.text("/100", x + 4 + this.doc.getTextWidth(`${clamp(score, 0, 100)}`) + 1, this.y + 20);
    };

    drawCard(pageMargin, left.title, left.score);
    drawCard(pageMargin + cardW + gap, right.title, right.score);
    this.y += cardH + 8;
  }

  issueCard(title: string, severity: Severity, explanation: string, fix: string) {
    const rgb = severityAccent(severity);
    this.ensureSpace(34);

    this.doc.setFillColor(255, 255, 255);
    this.doc.roundedRect(pageMargin, this.y, this.contentWidth, 30, 3, 3, "S");

    this.doc.setFillColor(...rgb);
    this.doc.roundedRect(pageMargin, this.y, 1.2, 30, 0, 0, "F");

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(10.5);
    this.doc.setTextColor(...inkRgb);
    this.doc.text(title, pageMargin + 4, this.y + 8);

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(8);
    this.doc.setTextColor(...rgb);
    this.doc.text(severity.toUpperCase(), pageMargin + 4, this.y + 14);

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(...inkRgb);
    const expLines = this.doc.splitTextToSize(explanation, this.contentWidth - 8);
    this.doc.text(expLines, pageMargin + 4, this.y + 19);

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(...primaryRgb);
    const fixLines = this.doc.splitTextToSize(`Fix: ${fix}`, this.contentWidth - 8);
    const consumed = expLines.length * (9.5 * 0.42);
    this.doc.text(fixLines, pageMargin + 4, this.y + 19 + consumed + 4);

    this.y += 34;
  }

  recommendationCard(
    priority: Severity,
    title: string,
    action: string,
    reason: string,
  ) {
    const rgb = severityAccent(priority);
    this.ensureSpace(30);

    this.doc.setDrawColor(226, 232, 240);
    this.doc.setFillColor(255, 255, 255);
    this.doc.roundedRect(pageMargin, this.y, this.contentWidth, 26, 3, 3, "FD");

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(10.5);
    this.doc.setTextColor(...inkRgb);
    this.doc.text(title, pageMargin + 4, this.y + 8);

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(8);
    this.doc.setTextColor(...rgb);
    this.doc.text(priority.toUpperCase(), pageMargin + 4, this.y + 14);

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(...inkRgb);
    const actionLines = this.doc.splitTextToSize(action, this.contentWidth - 8);
    this.doc.text(actionLines, pageMargin + 4, this.y + 19);

    this.doc.setFont("helvetica", "italic");
    this.doc.setFontSize(9);
    this.doc.setTextColor(...mutedRgb);
    const reasonLines = this.doc.splitTextToSize(`Why: ${reason}`, this.contentWidth - 8);
    const actionConsumed = actionLines.length * (9.5 * 0.42);
    this.doc.text(reasonLines, pageMargin + 4, this.y + 19 + actionConsumed + 3);

    this.y += 28 + reasonLines.length * (9 * 0.35);
  }
}

const priorityRank: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

export async function downloadAnalysisReportPdf(
  analysis: ResumeAnalysis,
  meta: AnalysisReportPdfMeta,
  fileName = "resume-analysis-report.pdf",
) {
  const logoDataUrl = await fetchLogoDataUrl();
  const pdf = new PdfLayout(logoDataUrl);
  pdf.drawHeaderBand();
  pdf.drawVerdictPill(analysis.verdict);

  pdf.doc.setFont("helvetica", "normal");
  pdf.doc.setFontSize(9.5);
  pdf.doc.setTextColor(...mutedRgb);
  const generatedAt = new Date().toLocaleString();
  pdf.doc.text(`Generated: ${generatedAt}`, pageMargin, headerBandMm + 6);
  pdf.doc.setTextColor(...inkRgb);

  pdf.y = headerBandMm + 14;
  if (meta.targetRole?.trim()) {
    pdf.labeledLine("Target role", meta.targetRole.trim());
  }
  if (meta.experienceLevel?.trim()) {
    pdf.labeledLine("Experience level", meta.experienceLevel.trim());
  }

  if (meta.jobDescription?.trim()) {
    pdf.sectionTitle("Job description (excerpt)");
    pdf.paragraph(truncate(meta.jobDescription.trim(), 4500), 9.5);
  }

  pdf.sectionTitle("Score overview");
  pdf.twoScoreCards(
    { title: "Overall ATS score", score: analysis.overallScore },
    { title: "Job description match", score: analysis.matchScore },
  );
  pdf.paragraph(`Executive summary: ${analysis.summary}`, 10.5);

  pdf.sectionTitle("Keyword analysis");
  pdf.chipRow("Matched keywords", analysis.keywordAnalysis.matchedKeywords);
  pdf.chipRow("Missing keywords", analysis.keywordAnalysis.missingKeywords);
  pdf.sectionTitle("Keyword density notes");
  pdf.bullets(analysis.keywordAnalysis.keywordDensityNotes);

  pdf.sectionTitle("Skills analysis");
  pdf.chipRow("Matched skills", analysis.skillsAnalysis.matchedSkills);
  pdf.chipRow("Missing skills", analysis.skillsAnalysis.missingSkills);
  pdf.chipRow("Recommended skills", analysis.skillsAnalysis.recommendedSkills);

  pdf.sectionTitle("ATS formatting / parsing risks");
  if (!analysis.atsIssues.length) {
    pdf.paragraph("No major ATS parsing issues were flagged.", 10);
  } else {
    for (const issue of analysis.atsIssues) {
      pdf.issueCard(issue.title, issue.severity, issue.explanation, issue.fix);
    }
  }

  pdf.sectionTitle("Strengths");
  pdf.bullets(analysis.strengths);
  pdf.sectionTitle("Weaknesses");
  pdf.bullets(analysis.weaknesses);

  pdf.sectionTitle("Section-by-section feedback");
  const sections: Array<[string, string[]]> = [
    ["Contact info", analysis.sectionFeedback.contactInfo],
    ["Summary", analysis.sectionFeedback.summary],
    ["Skills", analysis.sectionFeedback.skills],
    ["Experience", analysis.sectionFeedback.experience],
    ["Projects", analysis.sectionFeedback.projects],
    ["Education", analysis.sectionFeedback.education],
    ["Certifications", analysis.sectionFeedback.certifications],
  ];
  for (const [name, items] of sections) {
    pdf.doc.setFont("helvetica", "bold");
    pdf.doc.setFontSize(10);
    pdf.doc.setTextColor(...inkRgb);
    pdf.ensureSpace(8);
    pdf.doc.text(name, pageMargin, pdf.y);
    pdf.y += 5;
    pdf.bullets(items);
  }

  pdf.sectionTitle("Rewrite suggestions");
  pdf.doc.setFont("helvetica", "bold");
  pdf.doc.setFontSize(10);
  pdf.doc.setTextColor(...mutedRgb);
  pdf.ensureSpace(6);
  pdf.doc.text("Improved professional summary", pageMargin, pdf.y);
  pdf.y += 5;
  pdf.paragraph(analysis.rewriteSuggestions.improvedSummary, 10);

  pdf.doc.setFont("helvetica", "bold");
  pdf.doc.setFontSize(10);
  pdf.doc.setTextColor(...mutedRgb);
  pdf.ensureSpace(6);
  pdf.doc.text("Suggested bullet rewrites", pageMargin, pdf.y);
  pdf.y += 5;
  pdf.bullets(analysis.rewriteSuggestions.improvedBullets, { prefix: "→ " });

  pdf.chipRow(
    "Keywords to add naturally",
    analysis.rewriteSuggestions.keywordInsertionSuggestions,
  );

  pdf.sectionTitle("Prioritized recommendations");
  const sorted = [...analysis.prioritizedRecommendations].sort(
    (a, b) => priorityRank[a.priority] - priorityRank[b.priority],
  );
  for (const rec of sorted) {
    pdf.recommendationCard(rec.priority, rec.title, rec.action, rec.reason);
  }

  pdf.doc.save(fileName);
}

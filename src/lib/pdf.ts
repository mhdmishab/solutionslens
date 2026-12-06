import { jsPDF } from "jspdf";
import { ENGINEER, TRACK_RECORD } from "@/config/engineer";
import type { Company } from "@/data/companies";
import { RESIDENCY_LABEL, type Brief } from "@/lib/brief";
import { safeFileName } from "@/lib/format";

const W = 210;
const M = 14;
const CW = W - 2 * M;
const CONTENT_BOTTOM = 276; // footer starts below this line
const PT_TO_MM = 0.3528;

/** Standard PDF fonts only cover WinAnsi; map the few symbols we use and drop the rest. */
const WIN_ANSI_EXTRA = new Set(["•", "–", "—", "‘", "’", "“", "”", "…", "€"]);
export function pdfSafe(s: string): string {
  return s
    .replace(/→/g, "->")
    .replace(/✓/g, "")
    .replace(/[  ]/g, " ")
    .split("")
    .filter((ch) => ch.charCodeAt(0) <= 0xff || WIN_ANSI_EXTRA.has(ch))
    .join("");
}

export function pdfFileName(company: Company): string {
  return `SolutionsLens_${safeFileName(company.co)}_Mishab.pdf`;
}

export function lineHeight(sizePt: number): number {
  return sizePt * PT_TO_MM * 1.3;
}

/** Draws `text` as a clickable link and returns its width in mm. */
export function link(doc: jsPDF, text: string, x: number, y: number, url: string): number {
  doc.setTextColor(29, 78, 216);
  doc.textWithLink(text, x, y, { url });
  const w = doc.getTextWidth(text);
  doc.setDrawColor(29, 78, 216);
  doc.setLineWidth(0.15);
  doc.line(x, y + 0.6, x + w, y + 0.6);
  return w;
}

/**
 * One A4 page. `points` are the shareable key points from the booth (may be empty).
 * Every URL and the email address are clickable.
 */
export function buildBriefPdf(company: Company, brief: Brief, points: readonly string[] = []): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  let y = M + 4;

  /** Wraps paragraphs to the width and keeps at most `maxLines`; the last kept line gets an ellipsis if cut. */
  const fit = (paragraphs: string[], sizePt: number, maxLines: number, width = CW, indent = 0): string[] => {
    doc.setFontSize(sizePt);
    const out: string[] = [];
    let cut = false;
    for (const p of paragraphs) {
      const wrapped = doc.splitTextToSize(pdfSafe(p), width - indent) as string[];
      for (const line of wrapped) {
        if (out.length >= maxLines) {
          cut = true;
          break;
        }
        out.push(line);
      }
      if (cut) break;
    }
    if (cut && out.length > 0) {
      const last = out[out.length - 1] ?? "";
      out[out.length - 1] = `${last.replace(/\s+\S*$/, "")}...`;
    }
    return out;
  };

  const heading = (text: string) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(pdfSafe(text), M, y);
    y += 1.6;
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(0.5);
    doc.line(M, y, M + 30, y);
    y += 4.4;
  };

  const body = (paragraphs: string[], maxLines: number, sizePt = 9.5, bullet = false) => {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(30, 41, 59);
    const lh = lineHeight(sizePt);
    const budget = Math.min(maxLines, Math.floor((CONTENT_BOTTOM - y) / lh));
    if (budget <= 0) return;
    if (!bullet) {
      const lines = fit(paragraphs, sizePt, budget);
      doc.setFontSize(sizePt);
      lines.forEach((l) => {
        doc.text(l, M, y);
        y += lh;
      });
      return;
    }
    let used = 0;
    for (const p of paragraphs) {
      const remaining = budget - used;
      if (remaining <= 0) break;
      const lines = fit([p], sizePt, remaining, CW, 4);
      doc.setFontSize(sizePt);
      lines.forEach((l, i) => {
        if (i === 0) doc.text("•", M + 0.5, y);
        doc.text(l, M + 4, y);
        y += lh;
      });
      used += lines.length;
    }
  };

  // ---------- header ----------
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, W, 26, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  const title = fit([`${company.co}: UAE-ready AI delivery brief`], 16, 1)[0] ?? company.co;
  doc.setFontSize(16);
  doc.text(title, M, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(167, 243, 208);
  doc.text(pdfSafe(`SolutionsLens · GITEX Global 2026 · Prepared for ${company.co}`).slice(0, 110), M, 19.5);
  y = 34;

  // ---------- 1. snapshot ----------
  heading("Company snapshot");
  body(
    [
      `Product: ${brief.snapshot.product}`,
      `Integration surface: ${brief.snapshot.integrationSurface}`,
      `UAE buyer friction: ${brief.snapshot.buyerFriction}`,
    ],
    6,
  );
  if (company.web) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text("Website: ", M, y);
    link(doc, pdfSafe(company.web), M + doc.getTextWidth("Website: "), y, company.web);
    y += lineHeight(9.5);
  }
  y += 3;

  // ---------- 1b. key points from the booth ----------
  if (points.length > 0) {
    heading("From our conversation");
    body([...points], 4, 9, true);
    y += 3;
  }

  // ---------- 2. residency ----------
  heading("UAE data residency recommendation");
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8.5);
  doc.setTextColor(180, 83, 9);
  doc.text(pdfSafe(RESIDENCY_LABEL), M, y);
  y += lineHeight(8.5) + 0.5;
  body([brief.residency.summary], 4);
  body(brief.residency.controls.slice(0, 4), 4, 9, true);
  if (brief.residency.warnings.length > 0) body(brief.residency.warnings, 3, 9, true);
  body([`References: ${brief.residency.citations.join("; ")}`], 2, 8);
  y += 3;

  // ---------- 3. orchestration flow ----------
  heading("Guardrail & orchestration flow");
  const nodes = brief.orchestration.nodes;
  const gap = 4;
  const bw = (CW - gap * (nodes.length - 1)) / nodes.length;
  const bh = 14;
  doc.setLineWidth(0.3);
  nodes.forEach((n, i) => {
    const x = M + i * (bw + gap);
    const accent = n === "HITL approval" || n === "PII redaction";
    doc.setDrawColor(accent ? 124 : 51, accent ? 58 : 65, accent ? 237 : 85);
    doc.setFillColor(accent ? 237 : 241, accent ? 233 : 245, accent ? 254 : 249);
    doc.roundedRect(x, y, bw, bh, 1.5, 1.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(15, 23, 42);
    const lines = (doc.splitTextToSize(pdfSafe(n), bw - 2) as string[]).slice(0, 3);
    const lh = lineHeight(7);
    const startY = y + bh / 2 - ((lines.length - 1) * lh) / 2 + 1;
    lines.forEach((l, li) => doc.text(l, x + bw / 2, startY + li * lh, { align: "center" }));
    if (i < nodes.length - 1) {
      const ax = x + bw + 0.4;
      const ay = y + bh / 2;
      doc.setDrawColor(100, 116, 139);
      doc.setFillColor(100, 116, 139);
      doc.line(ax, ay, ax + gap - 1.6, ay);
      doc.triangle(ax + gap - 0.6, ay, ax + gap - 2, ay - 1.1, ax + gap - 2, ay + 1.1, "F");
    }
  });
  y += bh + 5;
  body([brief.orchestration.summary], 2);
  body(brief.orchestration.notes, 4, 9, true);
  y += 3;

  // ---------- 4. track record ----------
  heading(`About ${ENGINEER.name}`);
  body([ENGINEER.title], 1, 9.5);
  body([...TRACK_RECORD], 9, 9, true);

  // ---------- footer on every page (links are clickable) ----------
  const footer1 = `Prepared by ${ENGINEER.name} • Full-Stack & AI Systems Engineer (Dubai, UAE — Immediate Joining)`;
  const parts: { label: string; text: string; url: string }[] = [
    { label: "Portfolio: ", text: ENGINEER.portfolioUrl, url: ENGINEER.portfolioUrl },
    { label: "GitHub: ", text: ENGINEER.githubUrl, url: ENGINEER.githubUrl },
  ];
  if (ENGINEER.linkedinUrl) parts.push({ label: "LinkedIn: ", text: ENGINEER.linkedinUrl, url: ENGINEER.linkedinUrl });
  parts.push({ label: "Email: ", text: ENGINEER.email, url: `mailto:${ENGINEER.email}` });

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.line(M, CONTENT_BOTTOM + 3, W - M, CONTENT_BOTTOM + 3);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(pdfSafe(footer1), M, CONTENT_BOTTOM + 8);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    let fx = M;
    let fy = CONTENT_BOTTOM + 12;
    parts.forEach((part, i) => {
      const sep = i > 0 ? " | " : "";
      const label = pdfSafe(`${sep}${part.label}`);
      const text = pdfSafe(part.text);
      const width = doc.getTextWidth(label) + doc.getTextWidth(text);
      if (fx > M && fx + width > W - M) {
        fx = M;
        fy += lineHeight(7.5);
      }
      const shownLabel = fx === M ? pdfSafe(part.label) : label;
      doc.setTextColor(71, 85, 105);
      doc.text(shownLabel, fx, fy);
      fx += doc.getTextWidth(shownLabel);
      fx += link(doc, text, fx, fy, part.url);
    });
  }
  return doc;
}

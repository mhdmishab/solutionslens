import { jsPDF } from "jspdf";
import { ENGINEER } from "@/config/engineer";
import type { Company } from "@/data/companies";
import { lineHeight, link, pdfSafe } from "@/lib/pdf";
import { safeFileName } from "@/lib/format";
import type { TeamProfile } from "@/lib/settings";

const W = 210;
const M = 14;
const CW = W - 2 * M;
const BOTTOM = 270;

type RGB = [number, number, number];
const INK: RGB = [15, 23, 42];
const BODY: RGB = [51, 65, 85];
const MUTED: RGB = [100, 116, 139];
const ACCENT: RGB = [16, 185, 129];
const ACCENT_DARK: RGB = [4, 120, 87];
const SOFT: RGB = [236, 253, 245];
const LINE: RGB = [226, 232, 240];

export function teamPdfFileName(team: TeamProfile, company: Company): string {
  return `${safeFileName(team.name)}_for_${safeFileName(company.co)}.pdf`;
}

/** Ventora Hub capabilities one-pager, personalised for one company. Never prints empty profile fields. */
export function buildTeamPdf(company: Company, team: TeamProfile, points: readonly string[] = []): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const color = (c: RGB, kind: "text" | "fill" | "draw") => {
    if (kind === "text") doc.setTextColor(c[0], c[1], c[2]);
    else if (kind === "fill") doc.setFillColor(c[0], c[1], c[2]);
    else doc.setDrawColor(c[0], c[1], c[2]);
  };

  const wrap = (text: string, width: number, size: number): string[] => {
    doc.setFontSize(size);
    return doc.splitTextToSize(pdfSafe(text), width) as string[];
  };

  /** Draws bullets in a column; returns the new y. */
  const bullets = (items: readonly string[], x: number, y0: number, width: number, maxLines: number, size = 9): number => {
    let y = y0;
    let used = 0;
    const lh = lineHeight(size);
    doc.setFont("helvetica", "normal");
    for (const it of items) {
      const lines = wrap(it, width - 4, size);
      if (used + lines.length > maxLines || y + lh > BOTTOM) break;
      color(ACCENT, "fill");
      doc.circle(x + 1, y - 1.1, 0.7, "F");
      color(BODY, "text");
      lines.forEach((l, i) => doc.text(l, x + 4, y + i * lh));
      y += lines.length * lh + 0.6;
      used += lines.length;
    }
    return y;
  };

  const heading = (text: string, x: number, y: number) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    color(INK, "text");
    doc.text(pdfSafe(text.toUpperCase()), x, y);
    color(ACCENT, "draw");
    doc.setLineWidth(0.6);
    doc.line(x, y + 1.5, x + 12, y + 1.5);
    return y + 6;
  };

  // ---------- header ----------
  color(INK, "fill");
  doc.rect(0, 0, W, 38, "F");
  color(ACCENT, "fill");
  doc.rect(0, 38, W, 1.2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.setTextColor(255, 255, 255);
  doc.text(pdfSafe(team.name), M, 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(167, 243, 208);
  doc.text(wrap(team.tagline, 120, 10.5).slice(0, 2), M, 25);
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text("PREPARED FOR", W - M, 15, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(wrap(company.co, 60, 11).slice(0, 2), W - M, 21, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text("GITEX Global 2026 · Dubai", W - M, 32, { align: "right" });

  // ---------- who we are ----------
  let y = heading("Who we are", M, 48);
  doc.setFont("helvetica", "normal");
  color(BODY, "text");
  const aboutLines = wrap(team.about, CW, 9.5).slice(0, 3);
  doc.text(aboutLines, M, y);
  y += aboutLines.length * lineHeight(9.5) + 1;
  const facts = [team.base, team.teamSize.trim() ? `Team: ${team.teamSize.trim()}` : "", team.legalEntity.trim()]
    .filter(Boolean)
    .join("  ·  ");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  color(ACCENT_DARK, "text");
  doc.text(wrap(facts, CW, 8.5).slice(0, 2), M, y);
  y += 7;

  // ---------- from our conversation ----------
  if (points.length > 0) {
    const boxTop = y - 3;
    const inner = wrap(points.join("  •  "), CW - 8, 9).slice(0, 3);
    const h = 8 + inner.length * lineHeight(9);
    color(SOFT, "fill");
    color(ACCENT, "draw");
    doc.setLineWidth(0.3);
    doc.roundedRect(M, boxTop, CW, h, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    color(ACCENT_DARK, "text");
    doc.text("FROM OUR CONVERSATION", M + 4, boxTop + 5);
    doc.setFont("helvetica", "normal");
    color(BODY, "text");
    doc.setFontSize(9);
    doc.text(inner, M + 4, boxTop + 9.5);
    y = boxTop + h + 7;
  }

  // ---------- services grid (3 x 2) ----------
  y = heading("What we do", M, y);
  const cols = 3;
  const gap = 3;
  const bw = (CW - gap * (cols - 1)) / cols;
  const bh = 13;
  team.services.slice(0, 6).forEach((s, i) => {
    const x = M + (i % cols) * (bw + gap);
    const by = y + Math.floor(i / cols) * (bh + gap) - 3;
    color([248, 250, 252], "fill");
    color(LINE, "draw");
    doc.setLineWidth(0.3);
    doc.roundedRect(x, by, bw, bh, 1.5, 1.5, "FD");
    color(ACCENT, "fill");
    doc.rect(x, by, 1.2, bh, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    color(INK, "text");
    const lines = wrap(s, bw - 6, 8.5).slice(0, 2);
    const lh = lineHeight(8.5);
    const start = by + bh / 2 - ((lines.length - 1) * lh) / 2 + 1;
    lines.forEach((l, li) => doc.text(l, x + 4, start + li * lh));
  });
  y += Math.ceil(Math.min(6, team.services.length) / cols) * (bh + gap) + 4;

  // ---------- delivered | what we can build ----------
  const colW = (CW - 8) / 2;
  const leftX = M;
  const rightX = M + colW + 8;
  const yL = heading("Delivered", leftX, y);
  const yR = heading("What we can build for you", rightX, y);
  const endL = bullets(team.delivered, leftX, yL, colW, 9);
  const endR = bullets(team.offerings, rightX, yR, colW, 9);
  y = Math.max(endL, endR) + 4;

  // ---------- how we work | why us ----------
  const yL2 = heading("How we work", leftX, y);
  const yR2 = heading(`Why ${team.name}`, rightX, y);
  let ly = yL2;
  team.engagement.slice(0, 4).forEach((e, i) => {
    color(ACCENT, "fill");
    doc.circle(leftX + 2.2, ly - 1.2, 2.2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(String(i + 1), leftX + 2.2, ly - 0.1, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    color(BODY, "text");
    const l = wrap(e, colW - 7, 9).slice(0, 2);
    doc.text(l, leftX + 6.5, ly);
    ly += l.length * lineHeight(9) + 1.8;
  });
  const why = [
    "Fast: a working pilot in 1–2 weeks, weekly demos after that",
    "Secure: NDA first, IP transfers to you, least-privilege access",
    "UAE-ready: personal data kept in your UAE cloud region",
    "Same working day: India is 1.5 hours ahead of Dubai, with a contact on the ground in Dubai",
  ];
  const ry = bullets(why, rightX, yR2, colW, 9);
  y = Math.max(ly, ry) + 3;

  // ---------- call to action ----------
  const ctaTop = Math.min(y, BOTTOM - 30);
  const contacts: { label: string; text: string; url: string }[] = [];
  if (team.website.trim()) {
    const w = team.website.trim();
    contacts.push({ label: "Web", text: w.replace(/^https?:\/\//, ""), url: /^https?:\/\//.test(w) ? w : `https://${w}` });
  }
  const email = team.email.trim() || ENGINEER.email;
  contacts.push({ label: "Email", text: email, url: `mailto:${email}` });
  const phone = team.phone.trim() || (ENGINEER.whatsapp ? `+${ENGINEER.whatsapp}` : "");
  if (phone) contacts.push({ label: "WhatsApp", text: phone, url: `https://wa.me/${phone.replace(/\D/g, "")}` });
  if (team.bookingUrl.trim()) contacts.push({ label: "Book a call", text: "Pick a time", url: team.bookingUrl.trim() });

  const offer = team.discountOffer.trim();
  const ctaH = offer ? 27 : 22;
  color(INK, "fill");
  doc.roundedRect(M, ctaTop, CW, ctaH, 2.5, 2.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text("Have a project your team has no bandwidth for? Call us.", M + 5, ctaTop + 7.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(167, 243, 208);
  let cy = ctaTop + 13;
  if (offer) {
    doc.text(wrap(`GITEX offer: ${offer}. Free 1-hour scoping call.`, CW - 10, 9).slice(0, 1), M + 5, cy);
    cy += 5;
  } else {
    doc.text("Start with a free 1-hour scoping call, then a small fixed-scope pilot.", M + 5, cy);
    cy += 5;
  }
  // Contact links (white boxes for contrast, each clickable)
  let cx = M + 5;
  doc.setFontSize(8.5);
  for (const c of contacts) {
    const labelText = `${c.label}: `;
    doc.setFont("helvetica", "bold");
    const lw = doc.getTextWidth(labelText);
    doc.setFont("helvetica", "normal");
    const tw = doc.getTextWidth(pdfSafe(c.text));
    if (cx + lw + tw > W - M - 5) break;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.text(labelText, cx, cy + 1);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(110, 231, 183);
    doc.textWithLink(pdfSafe(c.text), cx + lw, cy + 1, { url: c.url });
    cx += lw + tw + 7;
  }

  // ---------- footer ----------
  const fy = 284;
  color(LINE, "draw");
  doc.setLineWidth(0.3);
  doc.line(M, fy - 5, W - M, fy - 5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  color(MUTED, "text");
  const left = `${team.name} · Your contact in Dubai: ${ENGINEER.name}`;
  doc.text(pdfSafe(left), M, fy);
  let fx = W - M;
  const parts: { text: string; url: string }[] = [{ text: email, url: `mailto:${email}` }];
  if (ENGINEER.linkedinUrl) parts.unshift({ text: "LinkedIn", url: ENGINEER.linkedinUrl });
  for (const p of [...parts].reverse()) {
    const w = doc.getTextWidth(pdfSafe(p.text));
    fx -= w;
    link(doc, pdfSafe(p.text), fx, fy, p.url);
    fx -= 5;
  }
  return doc;
}

"use client";

export function downloadText(filename: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function csvCell(v: string): string {
  let s = v.replace(/\r?\n/g, " ");
  // Neutralise spreadsheet formulas (keeps phone numbers like +971... intact).
  if (/^[=@]/.test(s) || /^[+-][^\d]/.test(s)) s = `'${s}`;
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: string[][]): string {
  // BOM so Excel opens UTF-8 correctly.
  return `﻿${rows.map((r) => r.map(csvCell).join(",")).join("\r\n")}`;
}

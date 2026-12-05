"use client";

import { TriangleAlert } from "lucide-react";

export default function SkipBanner({ match }: { match: string | null }) {
  if (!match) return null;
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border-2 border-red-500 bg-red-600/25 p-3 text-base text-red-50">
      <TriangleAlert className="mt-0.5 shrink-0 text-red-300" size={22} aria-hidden />
      <p>
        <strong>On your skip list (distributor / hardware) — don&apos;t spend booth time here.</strong>
        <span className="block text-red-200">Matched: {match}</span>
      </p>
    </div>
  );
}

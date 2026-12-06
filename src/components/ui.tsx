"use client";

import type { AnchorHTMLAttributes, ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import { navigate } from "@/lib/nav";
import type { Status } from "@/lib/types";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "whatsapp";

const VARIANT: Record<Variant, string> = {
  primary: "bg-emerald-400 text-slate-950 hover:bg-emerald-300 active:bg-emerald-500 font-semibold",
  secondary: "bg-slate-800 text-slate-50 border border-slate-600 hover:bg-slate-700 active:bg-slate-600",
  ghost: "bg-transparent text-slate-200 hover:bg-slate-800 active:bg-slate-700",
  danger: "bg-red-500 text-white hover:bg-red-400 active:bg-red-600 font-semibold",
  whatsapp: "bg-green-500 text-slate-950 hover:bg-green-400 active:bg-green-600 font-semibold",
};

const BASE =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-base transition-colors disabled:opacity-40 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400";

export function Button({
  variant = "secondary",
  className = "",
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={`${BASE} ${VARIANT[variant]} ${className}`} {...rest} />;
}

/** External link styled as a button. */
export function LinkButton({
  variant = "secondary",
  className = "",
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant }) {
  return <a className={`${BASE} ${VARIANT[variant]} ${className}`} {...rest} />;
}

/** In-app link: real href (long-press / new tab work) but client-side navigation on tap. */
export function AppLink({
  href,
  className = "",
  variant,
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; variant?: Variant }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(href);
  };
  const cls = variant ? `${BASE} ${VARIANT[variant]} ${className}` : className;
  return (
    <a href={href} onClick={onClick} className={cls} {...rest}>
      {children}
    </a>
  );
}

export function Chip({ children, tone = "slate", className = "" }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-sm font-medium ${TONE[tone]} ${className}`}>
      {children}
    </span>
  );
}

type Tone = "slate" | "emerald" | "sky" | "amber" | "red" | "violet";
const TONE: Record<Tone, string> = {
  slate: "border-slate-600 bg-slate-800 text-slate-200",
  emerald: "border-emerald-500/60 bg-emerald-500/15 text-emerald-300",
  sky: "border-sky-500/60 bg-sky-500/15 text-sky-300",
  amber: "border-amber-500/60 bg-amber-500/15 text-amber-200",
  red: "border-red-500/60 bg-red-500/15 text-red-200",
  violet: "border-violet-500/60 bg-violet-500/15 text-violet-200",
};

export const STATUS_TONE: Record<Status, Tone> = {
  "Not visited": "slate",
  "Met at booth": "sky",
  "Follow-up sent": "emerald",
  "CV sent": "emerald",
  "Office visit booked": "violet",
  Interview: "violet",
  Offer: "amber",
  Closed: "slate",
  Introduced: "emerald",
  "Asked to call": "violet",
  "Discovery call": "violet",
  Proposal: "amber",
  Won: "amber",
  Lost: "red",
};

export function StatusPill({ status }: { status: Status }) {
  return <Chip tone={STATUS_TONE[status]}>{status}</Chip>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-slate-700 bg-slate-900 p-4 ${className}`}>{children}</div>;
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2 className="text-lg font-semibold text-slate-50">{children}</h2>
      {aside}
    </div>
  );
}

export function PrivateBadge() {
  return <Chip tone="amber">Private</Chip>;
}

export const inputClass =
  "w-full min-h-12 rounded-xl border border-slate-600 bg-slate-950 px-3 text-base text-slate-50 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none";

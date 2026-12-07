"use client";

import { Briefcase, MapPin, Settings, Users } from "lucide-react";
import type { Tab } from "@/components/AppShell";
import { AppLink } from "@/components/ui";

const ITEMS: { tab: Tab; href: string; label: string; Icon: typeof MapPin }[] = [
  { tab: "route", href: "/route", label: "Route", Icon: MapPin },
  { tab: "jobs", href: "/jobs", label: "Jobs", Icon: Briefcase },
  { tab: "contacts", href: "/contacts", label: "Contacts", Icon: Users },
  { tab: "settings", href: "/settings", label: "Settings", Icon: Settings },
];

export default function BottomNav({ active }: { active: Tab }) {
  return (
    <nav
      aria-label="Main"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-700 bg-slate-950/95 backdrop-blur"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-4">
        {ITEMS.map(({ tab, href, label, Icon }) => {
          const on = tab === active;
          return (
            <li key={tab}>
              <AppLink
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-base ${
                  on ? "text-emerald-300" : "text-slate-300"
                }`}
              >
                <Icon size={24} aria-hidden />
                <span className={on ? "font-semibold" : ""}>{label}</span>
              </AppLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

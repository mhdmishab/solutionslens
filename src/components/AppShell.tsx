"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { initSync } from "@/lib/sync";
import BottomNav from "@/components/BottomNav";
import CompanyWorkspace from "@/components/CompanyWorkspace";
import ContactsScreen from "@/components/ContactsScreen";
import JobsScreen from "@/components/JobsScreen";
import RouteScreen from "@/components/RouteScreen";
import SettingsScreen from "@/components/SettingsScreen";
import { useStore } from "@/lib/store";

export type Tab = "route" | "jobs" | "contacts" | "settings";

export default function AppShell() {
  const pathname = usePathname() ?? "/route";
  const store = useStore();

  useEffect(() => {
    initSync();
  }, []);

  let screen: ReactNode;
  let tab: Tab = "route";
  const companyMatch = pathname.match(/^\/company\/(\d+)\/?$/);
  if (companyMatch && companyMatch[1] !== undefined) {
    screen = <CompanyWorkspace key={companyMatch[1]} id={Number(companyMatch[1])} />;
  } else if (pathname.startsWith("/jobs")) {
    screen = <JobsScreen />;
    tab = "jobs";
  } else if (pathname.startsWith("/contacts")) {
    screen = <ContactsScreen />;
    tab = "contacts";
  } else if (pathname.startsWith("/settings")) {
    screen = <SettingsScreen />;
    tab = "settings";
  } else {
    screen = <RouteScreen />;
  }

  return (
    <div className="mx-auto min-h-dvh max-w-2xl pb-28">
      {store.storageError && (
        <div role="alert" className="bg-amber-500/20 px-4 py-2 text-base text-amber-100">
          {store.storageError}
        </div>
      )}
      {screen}
      <BottomNav active={tab} />
    </div>
  );
}

import { COMPANIES } from "@/data/companies";

// Pre-render the 94 known companies; ids >= 1000 (added on the floor) render on demand.
export function generateStaticParams(): { id: string }[] {
  return COMPANIES.map((c) => ({ id: String(c.id) }));
}

// Rendered by <AppShell /> in the root layout.
export default function CompanyPage() {
  return null;
}

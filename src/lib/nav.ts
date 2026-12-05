"use client";

/**
 * Client-only navigation. Next.js (>=14.1) syncs window.history.pushState with
 * usePathname(), so switching screens never fetches anything from the server.
 * That keeps the app working in a weak-signal hall once the first page has loaded.
 */
export function navigate(path: string): void {
  if (typeof window === "undefined") return;
  if (window.location.pathname === path) return;
  window.history.pushState(null, "", path);
  window.scrollTo(0, 0);
}

export function goBack(fallback: string): void {
  if (typeof window === "undefined") return;
  if (window.history.length > 1) window.history.back();
  else navigate(fallback);
}

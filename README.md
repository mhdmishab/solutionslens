# SolutionsLens — GITEX 2026 Floor Copilot (Phase 1)

A mobile-first Next.js app for **GITEX Global 2026** (Dubai Exhibition Centre, Expo City Dubai · Dec 8–11, Expand North Star Dec 8–10).
Each day it gives you the 10 best-fit companies in walking order, a private 30-second pitch, booth notes with autosave,
and on-the-spot follow-ups by email, WhatsApp, QR codes and a one-page PDF.

Phase 1 has **no backend, no API keys and no network calls after the page loads**. Everything runs in the browser and is
stored in `localStorage` on your phone. All brief generation lives behind one function, `getBrief(company, notes)` in
`src/lib/brief.ts`, so Phase 2 can swap in `/api/analyze`.

---

## Folder structure

```
solutionslens/
├── .env.example                  # all NEXT_PUBLIC_* variables
├── next.config.ts
├── package.json                  # exact pinned versions
├── postcss.config.mjs            # Tailwind CSS v4
├── tsconfig.json                 # strict mode
├── public/
│   ├── manifest.json             # "Add to Home Screen"
│   └── icons/                    # 192/512/maskable/apple-touch + svg
├── scripts/
│   └── check-versions.mjs        # verifies pinned versions exist on npm
└── src/
    ├── app/
    │   ├── layout.tsx            # renders <AppShell/> (all screens)
    │   ├── globals.css
    │   ├── page.tsx              # "/" -> redirect("/route")
    │   ├── route/page.tsx
    │   ├── company/[id]/page.tsx # pre-renders ids 1-94
    │   ├── contacts/page.tsx
    │   └── settings/page.tsx
    ├── components/
    │   ├── AppShell.tsx          # picks the screen from the URL
    │   ├── BottomNav.tsx         # Route · Contacts · Settings
    │   ├── RouteScreen.tsx       # progress, day chips, search, route cards
    │   ├── RouteCard.tsx
    │   ├── AddCompanyForm.tsx
    │   ├── SkipBanner.tsx
    │   ├── CompanyWorkspace.tsx  # Pitch · Notes · Send + presenter mode
    │   ├── PitchTab.tsx
    │   ├── FlowDiagram.tsx       # HTML/SVG guardrail flow
    │   ├── NotesTab.tsx          # contacts, tags, notes, autosave
    │   ├── SendTab.tsx           # email, WhatsApp, PDF, sent log
    │   ├── QrView.tsx            # fullscreen QR codes + vCard 3.0
    │   ├── ContactsScreen.tsx    # filter, CSV, JSON backup/import
    │   ├── SettingsScreen.tsx
    │   └── ui.tsx
    ├── config/engineer.ts        # identity (from env) + track record facts
    ├── data/
    │   ├── companies.json        # dataset, unchanged
    │   └── companies.ts          # types + derived stand / hall / exhibiting
    └── lib/
        ├── brief.ts              # getBrief() — the Phase 2 swap point
        ├── prioritizer.ts        # 0–100 score, top 10 per day, walking order
        ├── skip.ts               # skip-list guardrail
        ├── store.ts              # localStorage store (slens:v1:*)
        ├── pdf.ts                # jsPDF one-page brief
        ├── format.ts             # phone E.164, dates, Dubai day
        ├── download.ts           # CSV / JSON downloads
        ├── nav.ts                # client-only navigation
        └── types.ts
```

## How it stays offline

Every screen is rendered by one client component (`AppShell`) in the root layout, keyed on the URL. In-app navigation
uses `window.history.pushState`, which Next.js (≥ 14.1) syncs with `usePathname()`, so moving between Route, a company
workspace, Contacts and Settings never asks the server for anything. Icons, QR codes and the PDF library are bundled,
not loaded on demand. Once the page has loaded, it keeps working in a weak-signal hall as long as the tab stays open.
Opening links that leave the app (Gmail, WhatsApp) of course needs signal.

> Tip: open the app once on Wi-Fi each morning and keep the tab (or the home-screen app) open all day.

## Using it on the floor

1. **Route** — pick the day chip (defaults to today in Dubai). Cards are in walking order (ENS → halls ascending → stands
   to locate); the `#` badge is the score rank. Tap the score to see *why*. "Show all companies for this day (backup list)"
   reveals the rest. Search covers every company; a red banner warns you about skip-list booths.
2. **Open booth workspace** — *Pitch* gives your private opener, 3 questions, the UAE residency recommendation and the
   guardrail flow. *Notes* captures up to 3 contacts (phones normalised to E.164), tags, notes, next step and status,
   autosaved after 500 ms. *Send* drafts the email/WhatsApp, opens Gmail / mail app / WhatsApp, shows QR codes and
   builds the one-page PDF (Download or Share straight to WhatsApp).
3. **Presenter mode** (eye button in the workspace header) hides score, tier, pay, hiring signal, your opener/questions,
   tags and private notes, so you can hand the phone to the booth lead to type their own contact details or scan a QR.
4. **Contacts** — everyone you captured, filter by status, export CSV, and **Export JSON backup** at the end of each day.
5. Tap **Mark as sent** after sending: a mail or WhatsApp link can't confirm delivery by itself.

## Acceptance checks (what to verify after deploying)

| Check | Where |
|---|---|
| `npm run build` passes with zero type errors | terminal |
| Tue shows 10 cards: 7 ENS + 3 "Pulled forward from Wed" (Arabic.AI, Gallabox, Aleria) | Route → Tue 8 |
| Gallabox scores 90 (35 + 25 + 20 + 10 + 0) | tap its score |
| Almoe Digital Solutions scores 93 (28 + 25 + 20 + 10 + 10) | Route → Thu 10 |
| Searching "Redington" shows the red skip-list banner | Route search |
| Notes survive a reload | Notes → type → reload |
| PDF is exactly one A4 page with the footer | Send → Download |
| Presenter mode hides score / pay / hire signal / private text | eye button |
| No network requests after first load | DevTools → Network while navigating |

## Configuration

All variables are public (`NEXT_PUBLIC_*`) and are baked in at build time, so **redeploy after changing them**.
Empty `LINKEDIN_URL`, `CV_URL` or `ENGINEER_WHATSAPP` hide the matching buttons and QR codes.
`NEXT_PUBLIC_ENGINEER_WHATSAPP` is digits only including the country code, e.g. `9715XXXXXXXX`.


## Phase 1.5: Job / Client tracks, cloud backup, AI client briefs

- Every booth workspace has a **Job | Client** switch. Each track keeps its own key points, contacts, tags, notes, stage, messages and PDF.
- **Client mode**: Brief (about the company, 5 tips, 3 questions to ask, 5 likely questions with answers), Notes (decides-on-outsourcing flag, deal value), Send (client messages + the team capabilities PDF).
- **Route dashboard**: Job / Client / Both badges and filters, follow-ups due, hot leads, funnels, coverage by day.
- **Contacts**: Job | Client switch, stage filters, "Due today", per-track CSV.
- **Settings**: cloud backup, your interview answers, the team profile that feeds the client Q&A, messages and PDF.

### Server-only environment variables

| Variable | What it does |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string. Enables cloud backup and restore. |
| `APP_PASSCODE` | Your own passcode (6+ characters). Enter the same value in Settings. Protects the sync and AI routes. |
| `GEMINI_API_KEY` | Google AI Studio key for "Improve with AI" in Client mode. |
| `GEMINI_MODEL` | Optional model override (default `gemini-3.5-flash-lite`, the lowest-cost model). |

None of these may start with `NEXT_PUBLIC_`: they stay on the server and never reach the phone.

## Run it — 5 terminal steps

You need **Node.js 18.18+ (20 or 22 LTS recommended)**, npm, git, and a GitHub + Vercel account.

```bash
# 1) Install (check the pinned versions first; if one is reported missing, set it to the version it prints)
cd solutionslens
npm run check-versions
npm install

# 2) Run locally (open http://localhost:3000 — or http://<your-laptop-IP>:3000 on your phone, same Wi-Fi)
cp .env.example .env.local        # edit LinkedIn / CV / WhatsApp number
npm run build && npm run dev

# 3) Put it on GitHub (create an empty repo called solutionslens on github.com first)
git init && git add . && git commit -m "SolutionsLens Phase 1"
git branch -M main
git remote add origin https://github.com/mhdmishab/solutionslens.git
git push -u origin main

# 4) Deploy to Vercel (log in when asked, accept the detected Next.js settings)
npx vercel@latest
npx vercel@latest --prod

# 5) Set the env vars in Vercel, then redeploy so they are baked in
npx vercel@latest env add NEXT_PUBLIC_ENGINEER_WHATSAPP production
npx vercel@latest env add NEXT_PUBLIC_LINKEDIN_URL production
npx vercel@latest env add NEXT_PUBLIC_CV_URL production
npx vercel@latest --prod
```

On your phone, open the production URL and use **Share → Add to Home Screen** (iOS Safari) or **⋮ → Install app /
Add to Home screen** (Android Chrome).

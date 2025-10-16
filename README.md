# Campus Nexus – Next.js Campus Platform

Campus Nexus is a role-based campus operations hub built with Next.js 15, React 19, and Tailwind CSS 4. It unifies medical services, hostel coordination, and real-time timetable management in a single responsive experience tuned for students, faculty, and administrators.

## Core Capabilities

- **Medical center module** – Students request medical leave or order medicines while medical staff manage approvals, inventory lifecycles, and audit trails.
- **Hostel complaints & forum** – Residents file categorized complaints, track resolution progress, and collaborate in a moderated discussion board assisted by AI flagging.
- **Live timetable** – Teachers publish schedule changes that sync instantly for students with highlight feeds, reschedule tooling, and venue history.
- **System observability** – System administrators receive consolidated metrics, notifications, and audit tables covering all campus actions.

## Technology Stack

- Next.js App Router (v15) with React 19 client components
- Tailwind CSS 4 with a custom Shadcn-inspired UI toolkit
- Server Actions + in-memory data store with Server-Sent Events (SSE) for realtime updates
- Lucide icons, class-variance-authority, clsx, and tailwind-merge for styling ergonomics

## Getting Started

```bash
npm install
npm run dev
```

App runs on [http://localhost:3000](http://localhost:3000). The primary dashboard lives in `app/page.tsx` and renders a rich client application via `components/layout/app-shell.tsx`.

## Role Overview

| Role | Highlights |
| --- | --- |
| Student | Submit medical leaves, order medicines, follow complaint updates, and receive timetable alerts. |
| Teacher | Manage timetable changes with reschedule, venue, and cancellation flows. |
| Medical Staff | Approve/reject leaves, process pharmacy orders, and monitor audit trails. |
| Hostel Admin | Prioritize complaints, add internal updates, and oversee forum discourse. |
| Moderator AI | Review auto-flagged posts, mark them safe or persist the flag. |
| System Admin | Monitor cross-module metrics, notifications, and compliance tables. |

## Project Structure

```
app/
  actions.ts              # Server actions bridging UI ↔ datastore
  api/realtime/route.ts   # SSE endpoint for live updates
components/
  layout/app-shell.tsx    # Top-level app frame & role routing
  modules/                # Feature modules (medical, hostel, timetable, admin)
  providers/              # Role + realtime data providers
  ui/                     # Tailwind/Shadcn-inspired primitives
lib/
  data-store.ts           # In-memory store + realtime emitter
  moderation.ts           # Lightweight AI moderation heuristics
  utils.ts                # Styling + format helpers
```

## Realtime & Moderation

- **Realtime** – Updates emit from the datastore through an EventEmitter and stream via `/api/realtime`. Client providers maintain a live snapshot ensuring all widgets stay in sync.
- **Moderation** – The forum leverages a lightweight heuristic moderating utility (`lib/moderation.ts`). Replace this with OpenAI/HuggingFace moderation APIs as you move toward production.

## Next Steps

- Swap the in-memory store for Prisma + PostgreSQL (Neon/Supabase) for persistence.
- Integrate Clerk/NextAuth for real authentication and RBAC policies.
- Connect notification hooks to SMTP/SMS providers and extend the AI moderation pipeline.

Enjoy building on Campus Nexus!

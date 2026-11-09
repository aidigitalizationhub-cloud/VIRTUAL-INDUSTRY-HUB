# UNIVERSITY OF GHANA

## UG VIRTUAL INDUSTRY HUB / VIRTUAL HUB

### SYSTEM DOCUMENTATION & TECHNICAL DESIGN SPECIFICATION

**Version:** 1.1.0  
**Prepared by:** Senior AI Engineering & Systems Architecture Team  
**Institution:** Institute of Applied Science and Technology (IAST), University of Ghana, Legon  
**Date:** August 2026  
**Document Owner:** Director of Technology Transfer & Research Commercialization

---

## 2. Document Control

### 2.1 Revision History

| Version | Date | Author | Description |
| :--- | :--- | :--- | :--- |
| **0.1.0** | 2024 | System Architecture Team | Initial system architecture & requirements draft |
| **0.9.0** | 2025 | Lead Frontend & Backend Engineers | Feature freeze, Gemini integration & cryptographic security specification |
| **1.0.0** | 2026 | IAST Systems Governance Committee | Production release documentation & enterprise operational sign-off |
| **1.1.0** | August 2026 | IAST Systems Governance Committee | Documentation realigned to the deployed codebase: Groq-primary AI provider, actual API surface, actual schema, RLS and security posture |
| **1.2.0** | August 2026 | Senior Frontend / AI Engineering Team | Documentation moved to `docs/`; Gemini-primary/Groq-fallback AI, Better Auth co-existence, server-backed profile/match routes, compact match UI, and clean production build documented |
| **1.3.0** | September 2026 | IAST Engineering Team | Added the implemented TTO/IP evidence workflow, project-linked reviewer communications, private-bucket signed image delivery, current test baseline, and phased delivery timeline |

### 2.2 Review & Approval

| Role | Name | Signature / Verification | Date |
| :--- | :--- | :--- | :--- |
| **Project Lead** | Project lead | *Signed (Digital Verification)* | August 2026 |
| **Technical Lead** | project lead , IAST | *Signed (Digital Verification)* | August 2026 |
| **Director of IAST** | Executive Director, IAST | *Approved* | August 2026 |
| **TTO Governance Officer** | project team | *Approved* | August 2026 |

---

## 3. Table of Contents

1. [Cover Page](#1-cover-page)
2. [Document Control](#2-document-control)
3. [Table of Contents](#3-table-of-contents)
4. [Executive Summary](#4-executive-summary)
5. [Project Overview](#5-project-overview)
6. [Scope Definition](#6-scope-definition)
7. [Stakeholder Analysis](#7-stakeholder-analysis)
8. [User Roles and Permissions](#8-user-roles-and-permissions)
9. [Functional Modules](#9-functional-modules)
   - [IP Disclosure, TTO/IP and Super Admin Review](#99-ip-disclosure-ttoip-and-super-admin-review)
   - [Evidence and Project-Linked Communication](#910-evidence-and-project-linked-communication)
   - [Project Images and Private Storage](#911-project-images-and-private-storage)
10. [System Architecture](#10-system-architecture)
   - [Implemented Request and Review Flow](#101-implemented-request-and-review-flow)
11. [Technology Stack](#11-technology-stack)
12. [Data Model](#12-data-model)
13. [API Reference](#13-api-reference)
14. [AI & Matching Architecture](#14-ai-matching-architecture)
15. [Security Architecture](#15-security-architecture)
16. [Deployment](#16-deployment)
17. [Environment Configuration](#17-environment-configuration)
18. [Testing & Quality Assurance](#18-testing-quality-assurance)
19. [Operations & Maintenance](#19-operations-maintenance)
   - [Delivery Timeline and Acceptance Gates](#191-delivery-timeline-and-acceptance-gates)
20. [Appendices](#20-appendices)

---

## 4. Executive Summary

The **UG Virtual Industry Hub** (repository: `VIRTUAL-UGJH-HUB`) is a full-stack platform deployed for the University of Ghana's Office of Research, Innovation, and Development (ORID) via the Institute of Applied Science and Technology (IAST). It connects **researchers**, **student innovators**, **industry partners**, **investors**, and **administrators** across three therapeutic verticals — **Diagnostics**, **Vaccines**, and **Pharmaceuticals**.

Key capabilities delivered by the system:

1. **Research disclosure pipeline** with TRL 1–9 stage tracking and upload of supporting documents.
2. **Expression of Interest (EOI)** submissions from partners/investors, routed through a controlled review flow.
3. **Hybrid AI matching** where deterministic, auditable local scoring is authoritative and an LLM enriches ranking with qualitative reasoning (Gemini primary, Groq fallback).
4. **AI Decision Provenance Ledger** recording every AI decision — provider, model, prompt version, timestamp — for auditability.
5. **AI News Scout** synchronizing vetted global biomedical sources into a searchable, AI-summarized feed.
6. **Industry Challenges** module letting partners publish challenges matched against researchers and projects.
7. **Role-based portals** (Researcher, Student, Partner, Investor, Admin) with tailored dashboards.
8. **Multilingual UI** (English, Français, Twi, Kiswahili) and light/dark theming.
9. **TTO/IP Office evidence review** with a role-scoped queue, disclosure answers, AI advisory findings, human specialist findings, evidence links, file approval, signed URLs, and audit events.
10. **Super Admin publication review** with project-level review records and human decisions for publish, restrict, confidential hold, request information, or reject.
11. **Project-linked communication** through the EOI/message inbox. Shared TTO findings and relevant review decisions are delivered to the researcher in the thread for the affected project.
12. **Uploaded project media handling** where project images are limited to stored image assets; public images are delivered through a signed server route while the `projects` storage bucket remains private.

Security is enforced at three layers: Supabase Row-Level Security (RLS) in the database, a server-side Node/Express API that holds all privileged keys, and hardened HTTP response headers on every request.

---

## 5. Project Overview

### 5.1 Background

Academic research produced at the University of Ghana is frequently disconnected from the commercial partners, investors, and talent who could scale it. The Virtual Industry Hub digitizes the technology-transfer pipeline so disclosures, EOIs, matching, and challenge responses are tracked in one governed system.

### 5.2 Vision

A single national innovation marketplace where UG research evidence, institutional partners, and investor capital meet under transparent, auditable AI assistance.

### 5.3 Mission

Provide secure, multilingual, role-based tools that accelerate disclosure-to-partnership workflows and produce machine-verifiable records of every decision.

### 5.4 Objectives & Success Metrics

| Objective | Metric |
|---|---|
| Accelerate disclosure-to-EOI | Median time from disclosure submission to first EOI |
| Match quality | AI match score ≥ 85 ("Highly Compatible") ratio on active pipelines |
| Auditability | 100% of AI decisions recorded in the provenance ledger |
| Reach | Daily active users across all five roles; multilingual adoption |

---

## 6. Scope Definition

### 6.1 In Scope

- Researcher disclosures and document uploads (`.txt`, `.doc`, `.docx`, `.pdf`, `.png`, `.jpg`, `.jpeg`, `.jfif`, `.webp`, `.gif`, `.svg`, ≤ 15 MB, subject to the upload type).
- Partner/investor EOI submission and admin review.
- AI chat assistant, AI profile extraction, AI news scout, AI matching — all provider-traceable.
- Industry challenges CRUD + challenge matching + submission tracking.
- Role-based dashboards, notifications, bookmarks.
- Localization (EN/FR/Twi/Swahili) and theming.
- Supabase schema provisioning and RLS enforcement.
- TTO/IP and Super Admin evidence review, file approval, signed file/image URLs, findings visibility, project-linked messages, and disclosure audit history.

### 6.2 Out of Scope

- Outbound email/SMS notification delivery infrastructure (notifications are currently in-app and project-linked inbox messages).
- Real-time multi-party document co-editing.
- Payments, escrow, or licensing transactions.
- KMS-backed server-side message encryption (documented as a later-phase target; see §15).

---

## 7. Stakeholder Analysis

| Stakeholder | Interest | Primary Interface |
|---|---|---|
| UG Researchers | Publish disclosures, receive EOIs, join challenges | Researcher portal |
| Student innovators | Find labs, internships, funding signals | Student portal |
| Industry partners | Publish challenges, browse disclosures, submit EOIs | Partner portal |
| Investors | Pipeline discovery, EOI submission | Investor portal |
| TTO / Admin | Govern disclosures, review EOIs, audit AI decisions, review evidence | Admin/TTO portal |
| Super Admin | Make final publication, restriction, confidentiality, or rejection decisions | Super Admin publication review |

---

## 8. User Roles and Permissions

Authentication uses **Better Auth** for application login and protected API sessions. Supabase remains the database/storage provider; Supabase Auth rows may remain during migration or rollback, but protected API routes do not accept Supabase bearer JWTs. Server middleware resolves Better Auth sessions to public `profiles` by id or email. Roles live on `profiles` and gate UI/API access.

| Role | `profiles.role` | Capabilities |
|---|---|---|
| Student | `student` | Browse public projects/news, apply to labs, submit EOIs |
| Researcher | `researcher` | Create/edit own disclosures, manage TRL, respond to EOIs, join challenges |
| Industry Partner | `industry_partner` | Publish challenges, browse disclosures, submit EOIs |
| Investor | `investor` | Browse pipelines, submit EOIs |
| TTO/IP Admin | `TTO/IP Admin` | Access the administrative overview and disclosure detail/review pages; review disclosures, request documents, add findings, share findings, and queue final review |
| Super Admin | `Super Admin` | All TTO/IP Admin actions plus all administrative pages, user/role management, final publication, restriction, rejection, confidential decisions, and final deletion |

- `get_user_role()` SQL function maps authenticated Supabase JWTs to roles; Better Auth API requests resolve role through the server service client.
- The server authorizes administrative endpoints through explicit TTO/IP Admin and Super Admin checks; role elevation is only possible through an existing Super Admin session.
- IP workflow authorization is enforced by `server/ip/ipAuthz.ts`; TTO/IP Admin and Super Admin access is checked independently on every disclosure, finding, file, signed URL, transition, and deletion endpoint.

---

## 9. Functional Modules

### 9.1 Authentication & Authorization

- Better Auth (`lib/auth.ts`, `lib/auth-client.ts`) handles login/register/reset; the browser Supabase client is used for data/storage integration, not as the protected API identity provider.
- `AdminLogin` page for admin access; admin gating additionally enforced on the server.
- Better Auth tables live in the isolated `better_auth` schema; public application roles and profile metadata remain in `public.profiles`.

### 9.2 Industry Challenges

- `POST /api/industry-challenges` (partner role) publishes a challenge; `GET` lists them; `PUT/DELETE /:id` maintain them.
- `POST /api/challenge-matches/generate` runs matching against researchers/projects; matches are stored in `challenge_matches`.

### 9.3 AI Matching

- See §14. Flow: disclosure/profile → embeddings → `match_profiles` / `match_projects` RPCs → candidate pool → `/api/ai-match` hybrid ranking.

### 9.4 AI News Scout

- `POST /api/ai-scout/sync` (Gemini-primary, Groq fallback) pulls vetted global biomedical source lists (`UG_SOURCES` + `GLOBAL_ACCREDITED`), upserts into `news`, and records the decision. `force` flag requires admin.

### 9.5 Decision Provenance Ledger

- `GET/POST /api/ai-decisions` (admin). Every AI call writes `provider`, `model`, `prompt_version`, subject, and result summary into `ai_decisions`.

### 9.6 Document Upload & Extraction

- Client `uploadGuard` enforces size (15 MB), extension (`.txt`/`.doc`/`.docx`), and MIME whitelist; server repeats the check.
- `POST /api/admin/extract-document` (admin only) extracts text (mammoth/docx) and has Gemini produce structured JSON validated against zod schemas.

### 9.7 Dashboard Visualizations

- Hand-built metric cards, trend indicators, and charts (no charting dependency is used in production components; `recharts` is an unused dependency).

### 9.8 Notifications & Localization

- `NotificationCenter` surfaces in-app notifications tied to `interaction_logs`/saved-search matches.
- `LanguageSwitcher` loads translation bundles on demand via `loadLanguageAsync`.

### 9.9 IP Disclosure, TTO/IP and Super Admin Review

- Researcher disclosure records are stored separately from legacy project publication fields in `ip_disclosures`.
- The workflow is authoritative in `lib/ipWorkflow.ts`: `draft → submitted → admin_review → ai_screening → tto_review → tto_completed → super_admin_review → published/restricted/confidential_hold/rejected`.
- `components/tto/TtoQueue.tsx` and `components/tto/TtoReviewPanel.tsx` provide the TTO/IP queue, review answers, AI advisory findings, specialist findings, evidence links, file approval, and the **Complete review → queue Super Admin** action.
- `components/superadmin/PublicationDecision.tsx` provides the final review record and requires a written reason before publication decisions.
- `server/routes/ip.ts` enforces role checks, versioned transitions, finding visibility, file scan state, signed URLs, and audit events.

### 9.10 Evidence and Project-Linked Communication

- Disclosure files are registered as `pending`; only authorized TTO/IP or Super Admin reviewers can approve files as `clean`.
- Clean files receive five-minute signed URLs through `/api/ip/files/:id/signed-url`.
- Findings marked `shared_researcher` appear in the researcher disclosure workspace and create a message in the EOI thread for the related project.
- Super Admin update requests, declines, and final decisions are linked to the researcher’s project conversation where applicable.

### 9.11 Project Images and Private Storage

- Project image uploads are validated by `lib/uploadGuard.ts` and stored in the private `projects` bucket.
- Public project responses rewrite stored image values to `/api/public-project-images/:projectId/:index`.
- The route verifies `visibility = Public` and `disclosure_status IN ('Approved', 'Published')`, then redirects to a one-hour signed storage URL.
- No fixed stock image is used as a project fallback. Missing or invalid uploaded images render as an empty/neutral image area.

---

## 10. System Architecture

```
┌────────────────────────── Browser ──────────────────────────┐
│ React 19 SPA (HashRouter)   components/   pages/  services/ │
│   Auth: Better Auth session + Supabase integration         │
└───────────────┬────────────────────────────────────────────┘
                │ REST (fetch via lib/api.ts postJson/getJson)
┌───────────────▼────────────────────────────────────────────┐
│ Node.js + Express 5 bootstrap + server/routes/*             │
│   • session middleware, role checks, validation, rate limits │
│   • projects, storage, eois, IP, AI, news, challenges,     │
│     matching, profiles, admin, and health route modules     │
│   • security headers + CORS allowlist + zod validation      │
│   • throttling (e.g. /api/gemini/embed: 100 req/min/user)   │
└───────┬──────────────────────────────┬─────────────────────┘
        │                              │
┌───────▼───────────┐        ┌─────────▼──────────────────────┐
│ Supabase Postgres │        │ AI Providers                  │
│  pgvector (768-d) │        │  • Gemini (PRIMARY)           │
│  RLS policies     │        │    gemini-3.6-flash family    │
│  match_* RPCs     │        │  • Gemini (FALLBACK)          │
│  ai_decisions     │        │    openai/gpt-oss-120b        │
└───────────────────┘        │  • Gemini embeddings          │
                             │    gemini-embedding-2-preview │
                             └───────────────────────────────┘
```

Dev mode: Vite middlewares served inside the Express app; production: `express.static` of the built app (or Vercel serverless export).

### 10.1 Implemented Request and Review Flow

```text
Researcher browser
      |
      | project, disclosure answers, files, messages
      v
React pages/components --> services/* --> lib/api.ts
                                      |
                                      v
                              Express route modules
                    auth + role checks + Zod validation
                                      |
                 +--------------------+--------------------+
                 v                    v                    v
          Supabase Postgres     Supabase Storage       AI gateways
          projects/eois/IP      private projects       Gemini first,
          findings/events       and avatars buckets    Groq fallback
                 |
                 v
      TTO/IP queue --> Super Admin review --> project projection
                 |                                  |
                 +--> researcher disclosure <-------+
                 +--> project-linked inbox message
```

---

## 11. Technology Stack

### 11.1 Frontend

| Layer | Technology |
|---|---|
| Framework | React **19** (^19.2.3), TypeScript strict |
| Build | Vite 6, `@vitejs/plugin-react`, Tailwind CSS 4, `@tailwindcss/vite` |
| Routing | `react-router-dom` (HashRouter) |
| Animation/Icons | `motion`, `lucide-react` |
| i18n | `i18next`, `react-i18next`, `i18next-browser-languagedetector` |
| Client libs | `@supabase/supabase-js`, `jspdf`, `jspdf-autotable`, `docx`, `mammoth`, `pdfjs-dist` |

### 11.2 Backend

| Layer | Technology |
|---|---|
| Runtime | Node.js + Express **5** (^5.2.1), single `server.ts` |
 | Dev runner / bundler | `tsx` (dev), esbuild (production bundle `dist/server.mjs`) |
| AI SDKs | `@google/genai` (primary + embeddings), `groq-sdk` (fallback) |
| Validation | `zod` request schemas (`lib/requestSchemas.ts`, `lib/aiSchemas.ts`) |
| Hosting | Any Node host; `0.0.0.0:3000`; Vercel serverless export supported |

### 11.3 Data & Auth

| Layer | Technology |
|---|---|
| Database | Supabase PostgreSQL 15+ with `pgvector` (768-dim vectors) |
| Auth | Supabase Auth legacy support + Better Auth migration target |
| Access control | RLS policies, service-role server mediation for Better Auth routes, `SECURITY DEFINER` matching functions |

---

## 12. Data Model

Primary schema is provisioned by `docs/database/supabase_setup.sql`; `docs/database/supabase_rls_verify.sql` asserts policy state. Better Auth migration and table scripts live in `docs/database/`.

### 12.1 Tables (setup order)

| # | Table | Purpose |
|---|---|---|
| 1 | `profiles` (pre-existing) | Users, roles, collaboration profile, semantic summary |
| 2 | `projects` (pre-existing) | Research disclosures, TRL stage, visibility flags |
| 3 | `eois` (pre-existing) | Expressions of interest linking partners/investors to projects |
| 4 | `account_deletions` (pre-existing) | GDPR-style account deletion requests |
| 5 | `student_profiles` | Student-specific attributes |
| 6 | `researcher_profiles` | Researcher-specific attributes |
| 7 | `investor_profiles` | Investor-specific attributes |
| 8 | `industry_profiles` | Industry partner attributes |
| 9 | `ai_decisions` | Provenance ledger (decision_type, provider, model, prompt_version, result) |
| 10 | `interaction_logs` | In-app interaction and notification feed |
| 11 | `bookmarks` | User-saved projects/news |
| 12 | `news` | Scout feed with `fts_doc` tsvector (GIN indexed) |
| 13 | `industry_challenges` | Partner-published challenges |
| 14 | `challenge_matches` | Researcher/project ↔ challenge matches |
| 15 | `ip_disclosures` | Structured researcher IP disclosure and workflow state |
| 16 | `ip_disclosure_findings` | AI, Admin, and TTO/IP findings with visibility controls |
| 17 | `ip_disclosure_links` | External evidence links attached to a disclosure |
| 18 | `ip_disclosure_files` | Private evidence metadata, classification, and scan state |
| 19 | `ip_disclosure_events` | Disclosure transitions and reviewer audit timeline |
| 20 | `ip_disclosure_decisions` | Super Admin publication decisions and reasons |
| 21 | `ip_access_requests` | Controlled evidence access requests when the Phase 2 migration is applied |

### 12.2 Functions & Triggers

- `get_user_role()`, `is_admin()`, `is_reveal_approved()`, `can_access_project_file()`
- `match_profiles(query_embedding, match_threshold, match_count)` — vector similarity over profiles
- `match_projects(...)` — vector similarity over projects, **`SECURITY DEFINER`**, visibility enforced server-side
- Trigger `guard_challenge_match_scores` — constrains challenge match scores

### 12.3 Storage Buckets

- `projects` (private) — disclosure attachments, signed-URL access via `can_access_project_file`
- `avatars` (public) — user avatars

---

## 13. API Reference

All protected routes except `/api/health` are validated by `authenticateUser`, which accepts Better Auth session cookies first and Supabase Bearer JWTs as the legacy fallback. Admin routes additionally require the `Admin` role.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | — | Liveness (`{status:'ok', time}`) |
| GET | `/api/profile/me` | user | Server-backed current profile lookup for Supabase or Better Auth sessions |
| POST | `/api/profile/update` | user | Server-backed profile save for onboarding and Better Auth sessions |
| POST | `/api/matches` | user | Server-backed vector/fallback match retrieval for Better Auth sessions |
| POST | `/api/translate` | user | Text translation (Gemini) |
| POST | `/api/gemini/chat` | user | AI assistant chat (Groq fallback, Gemini fallback path retained) |
| POST | `/api/gemini/embed` | user, throttled | Embeddings via `gemini-embedding-2-preview` (768-d) |
| POST | `/api/ai-profile` | user | Extract/refine AI profile (Gemini-primary, Groq fallback) |
| POST | `/api/ai-scout/sync` | user; `force` = admin | Scout feed sync + news upsert (Gemini-primary, Groq fallback) |
| POST | `/api/ai-match` | user | Hybrid match ranking (deterministic + LLM reasoning) |
| GET/POST | `/api/industry-challenges` | user / partner | List / create challenges |
| PUT/DELETE | `/api/industry-challenges/:id` | partner | Update / delete challenge |
| GET | `/api/challenge-matches` | user | List matches |
| POST | `/api/challenge-matches/generate` | user | Generate challenge matches |
| PUT | `/api/challenge-matches/:id` | user | Update a match record |
| GET/POST | `/api/ai-decisions` | admin | Read / write provenance ledger |
| POST | `/api/admin/extract-document` | admin | Document text extraction + AI structuring |
| GET | `/api/ip/disclosures` | role-scoped | Researcher-owned records, TTO queue, or Admin/Super Admin review queue |
| POST | `/api/ip/disclosures/:id/submit` | researcher | Submit answers and select the TTO/IP or opt-out route |
| POST | `/api/ip/disclosures/:id/ai-screen` | admin | Create advisory screening findings and provenance records |
| POST | `/api/ip/disclosures/:id/findings` | admin/TTO | Record a human or advisory finding with visibility |
| POST | `/api/ip/disclosures/:id/share-findings` | admin/TTO | Share a finding with the researcher or Super Admin |
| POST | `/api/ip/disclosures/:id/tto-complete` | TTO/IP | Mark TTO review complete |
| POST | `/api/ip/disclosures/:id/send-to-super-admin` | TTO/IP/Admin | Queue the disclosure for final review |
| POST | `/api/ip/files/:id/approve` | TTO/IP/Super Admin | Approve a pending evidence file as clean |
| POST | `/api/ip/files/:id/signed-url` | authorized viewer | Issue a five-minute signed URL for a clean file |
| POST | `/api/ip/disclosures/:id/publication-decision` | Super Admin | Record the final human publication/restriction decision |
| GET | `/api/public-project-images/:projectId/:index` | public project only | Redirect to a one-hour signed URL for an uploaded image on an approved/public project |

Better Auth endpoints are mounted under `/api/auth/*splat`; Supabase Auth remains available through the Supabase client SDK.

---

## 14. AI & Matching Architecture

### 14.1 Provider Strategy

- **Primary:** Gemini `gemini-3.6-flash`, `gemini-3.5-flash`, `gemini-flash-latest`, `gemini-3.1-flash-lite`.
- **Fallback:** Groq — model `openai/gpt-oss-120b` by default (override via `GROQ_MODEL`). Server-only key.
- Helper `generateWithProviders` (server.ts) tries Gemini then Groq and returns `{provider, model, text}`; `generateWithFallback` handles Gemini-only paths (translate, document extraction).
- **Embeddings:** Gemini `gemini-embedding-2-preview` via `/api/gemini/embed` (Groq exposes no embeddings endpoint); client `ensureDimension` normalizes to 768.

### 14.2 Matching Pipeline (hybrid, auditable)

1. **Stage 1 — Dense retrieval:** profile/project text embedded to a 768-d vector; `match_profiles` / `match_projects` RPCs return top-20 cosine-similarity candidates (threshold 0.0).
2. **Stage 2 — Deterministic local scoring (authoritative):** `computeLocalMatchRankings` (lib/scoring.ts) computes a keyword-overlap score over a fixed domain keyword set plus a similarity bonus: `score = clamp(50, 98, round(similarity×80) + overlap×8)`. Labels: ≥85 *Highly Compatible*, ≥70 *Strategic Match*, else *Compatible Match*. This number **cannot be overridden by the LLM**.
3. **Stage 3 — LLM enrichment:** Gemini-primary `generateWithProviders` produces JSON reasoning + alignment labels (validated against `matchRankingsSchema`); Groq is fallback only. The LLM output is merged into deterministic scores but cannot override them.
4. **Provenance:** every ranking writes a `match_ranking` row into `ai_decisions` (provider, model, prompt version `ugjh-match-rankings-v1`).
5. **Client fallback:** if the API fails, `MatchingService.rankMatches` replays the identical local keyword scorer and caches results in an in-memory Map keyed by summary + candidate ids.

### 14.3 AI Decision Provenance Ledger

Every AI interaction records:

- `decision_type` — `chat`, `profile_extraction`, `match_ranking`, `news_scouting`, `document_extraction`
- `provider` and `model` (the actual provider/model served)
- `prompt_version`
- `subject_id`, `result` summary, `review_status` (default `pending`)

---

## 15. Security Architecture

### 15.1 HTTP Hardening (server middleware)

| Header / Control | Value |
|---|---|
| CORS | Allowlist from `CORS_ORIGINS` env |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| HSTS | Enabled |
| CSP | Configured |
| `Permissions-Policy` | Restricted |
| OPTIONS preflight | Short-circuits (204) |

### 15.2 Secret Handling

- `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `BETTER_AUTH_SECRET`, and database URLs are **server-only**; the browser uses only intended `VITE_` variables and the Supabase anon key.
- The server validates the Supabase service key shape and returns explicit configuration errors when the key is missing or appears to be a non-Supabase provider key.

### 15.3 Database Security (RLS)

- Public select on approved public projects and synchronized news.
- Self-write on own profiles.
- Admin-only scope on `ai_decisions` (via `is_admin()`), role elevation, and approval states.
- `SECURITY DEFINER` matching functions enforce project visibility server-side; clients cannot bypass via direct RPC.
- `account_deletions` table records removal requests.

### 15.4 Input Validation & Uploads

- All request bodies validated with zod (`validateBody`).
- Upload guard: ≤ 15 MB, extension and MIME whitelist — enforced client and server side. Text extraction accepts `.txt/.doc/.docx`; storage uploads also accept `.pdf/.png/.jpg/.jpeg/.jfif/.webp/.gif/.svg` where the feature requires them.
- The private `projects` bucket is never made public for project images. Approved/public project images are served through a server-side signed-URL redirect.

### 15.5 Message/EOI Confidentiality

- Legacy payloads are decrypted with AES-256-GCM envelope decryption (`lib/cryptoService.ts`, `inspectMessageEnvelope` reports `AES-256-GCM (legacy)`).
- **KMS-backed server-side encryption is not implemented.** New messages are stored plaintext; the legacy client-side AES-GCM helper is not a security boundary. Production remediation requires server-side encryption, key rotation, and migration of plaintext/legacy messages.

---

## 16. Deployment

### 16.1 Build & Run

| Step | Command |
|---|---|
| Dev server | `npm run dev` → `0.0.0.0:3000` |
| Production build | `npm run build` (Vite static build + esbuild `dist/server.mjs`) |
| Run production | `npm start` (`node dist/server.mjs`) |

### 16.2 Hosting Notes

- Port is fixed at `3000`; set `CORS_ORIGINS` to the production origin.
- Vercel serverless export supported for the API; static assets served by `express.static` when not on Vercel.
- CI workflow runs on GitHub Actions (`.github/workflows/ci.yml` + `secret-scan.yml`).

---

## 17. Environment Configuration

Create `.env` from `.env.example`:

```env
# Supabase
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# AI
GEMINI_API_KEY=
GROQ_API_KEY=          # server-only fallback provider
GROQ_MODEL=openai/gpt-oss-120b

# Better Auth migration/co-existence
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
VITE_BETTER_AUTH_URL=http://localhost:3000
DATABASE_URL=

# CORS allowlist (comma-separated origins)
CORS_ORIGINS=
```

---

## 18. Testing & Quality Assurance

| Check | Command | Status |
|---|---|---|
| Type check | `npm run lint` (`tsc --noEmit`) | Passed locally |
| Unit tests | `npm run test` (`vitest run`) | 105 passing in 19 files (local run, September 2026) |
| Build | `npm run build` | Passed locally |

Test files cover `lib/**/*.test.ts`, `server/ip/**/*.test.ts`, `server/services/sourceVerification.test.ts` (syntactic + live-fetch verification), `server/newsCuration.test.ts` (universal publication evidence gate), and `server/app.test.ts`; the current run covers 19 files / 105 tests.

---

## 19. Operations & Maintenance

- **Monitoring:** `/api/health` liveness; Supabase console for DB metrics.
- **AI cost/governance:** provenance ledger is the source of truth for provider usage; Gemini is primary and Groq remains a configurable fallback through `GROQ_MODEL`.
- **Housekeeping:** review `ai_decisions.review_status` for flagged outputs; prune scout `news` via sync policy.
- **Recovery:** DB restored from Supabase point-in-time backup; environment secrets rotate via hosting console.

### 19.1 Delivery Timeline and Acceptance Gates

The following timeline is the realistic implementation and hardening plan for the current codebase. “Implemented” means the feature exists in this repository; it does not mean production deployment or live Supabase verification is complete.

| Phase | Duration | Concrete deliverables | Status |
|---|---:|---|---|
| 1. Foundation | 1 week | Express bootstrap, environment validation, Better Auth sessions, profiles, health endpoint, protected API middleware | Implemented; deployment verification pending |
| 2. Project catalogue | 1 week | Project CRUD, ownership rules, public catalogue, project detail, TRL/status fields, images, briefs, requested documents, bookmarks | Implemented |
| 3. Dashboards and messaging | 1 week | Researcher/student/partner/investor/Admin dashboards, EOI creation, inbox threads, replies, unread/read state | Implemented |
| 4. Matching and challenges | 1 week | Vector/local matching, deterministic scoring, match explanations, challenge CRUD, challenge matches | Implemented; live provider tuning pending |
| 5. News and AI services | 1 week | News scout, curation, chat, profile extraction, AI provenance records | Implemented; source freshness and quota monitoring pending |
| 6. IP disclosure intake | 1 week | Disclosure questions, policy acceptance, route selection, file registration, Admin triage, advisory screening | Implemented |
| 7. TTO/IP evidence review | 1 week | TTO queue, findings, evidence links, pending/clean file approval, signed URLs, audit events, researcher-linked findings | Implemented |
| 8. Super Admin publication review | 3–5 days | Final review workspace, written decision rationale, project publication projection, researcher decision messages | Implemented |
| 9. Production hardening | 2 weeks | KMS message encryption, antivirus integration, distributed rate limits, structured logging, monitoring, backup/restore rehearsal, migration verification | Not complete; required before production sign-off |
| 10. Pilot acceptance | 1–2 weeks | TTO pilot cases, researcher communication checks, role acceptance tests, defect correction, operations handover | Planned |

Acceptance requires a real researcher disclosure to reach TTO/IP and Super Admin queues, evidence files to remain inaccessible until approved, findings to appear in the correct project-linked inbox, unauthorized users to be denied, and uploaded project images to render without a stock fallback.

---

## 20. Appendices

### A. Source of truth files

| File | Contents |
|---|---|
| `server.ts` | Application bootstrap and production server startup |
| `server/routes/*.ts` | Current route implementations for projects, storage, EOI, IP, AI, news, challenges, and profiles |
| `server/ip/ipAuthz.ts`, `server/ip/ipService.ts`, `server/ip/ipAudit.ts` | IP role checks, state transitions, and audit event helpers |
| `docs/database/supabase_setup.sql` / `docs/database/supabase_rls_verify.sql` | Schema, RLS, functions |
| `lib/scoring.ts`, `lib/aiSchemas.ts`, `lib/uploadGuard.ts` | Matching math, AI schemas, upload rules |
| `docs/RAG_IMPLEMENTATION.md` | RAG pipeline deep-dive |

### B. Realized vs planned

| Capability | Status |
|---|---|
| Gemini-primary / Groq-fallback AI | **Realized** |
| AI decision provenance ledger | **Realized** |
| Industry challenges + matching | **Realized** |
| Multilingual UI (EN/FR/Twi/Sw) | **Realized** |
| pgvector 768-d hybrid matching | **Realized** |
| Researcher IP disclosure intake and route selection | **Realized** |
| TTO/IP evidence queue, findings, file approval, signed URLs, and audit events | **Realized** |
| Super Admin final publication decision workflow | **Realized** |
| Project-linked researcher/TTO/Super Admin messages | **Realized** |
| Private project image storage with signed public-project delivery | **Realized** |
| KMS-backed server-side message encryption | **Required production remediation; not implemented** |
| Outbound email/SMS notifications | **Planned** |

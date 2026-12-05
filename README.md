# Quory me 2.0

**Every mistake has a reason. Every student deserves a personalised learning path.**

A diagnostic-first learning platform for Innovate India Hackathon 2026 (Round 2 prototype). Instead of only marking an answer wrong, Quory me identifies the earlier concept that caused the error, asks a confirmation question, builds a prerequisite-aware learning path, teaches it, then reassesses and measures real improvement.

**Live app:** [personalearn-ai-2-0-exs599-preview.freebuff.site](https://personalearn-ai-2-0-exs599-preview.freebuff.site)

Demo password for every seeded account: **`Demo@2026`** (see §2 for the accounts).

---

## 1. What actually works

| Area | Implementation |
| --- | --- |
| Authentication | Email + password, PBKDF2-SHA256 hashed passwords, HTTP-only session cookies, server-side session store in D1 |
| Roles | Student / teacher / parent with server-enforced access control on every route |
| Diagnostic engine | Adaptive assessment with exact maths validation, misconception mapping, prerequisite probing and confidence levels |
| Answer validation | Exact rational comparison (fractions/decimals) and sample-point algebraic equivalence |
| Knowledge gap map | Interactive SVG map coloured only by recorded evidence; per-concept history, prerequisites, lesson and practice |
| Personalised learning | Prerequisite-ordered lessons with worked examples, pitfalls and practice, filtered by the same chapter selector as the gap map; a floating Ask me button on every student page jumps straight to the tutor |
| AI tutor | Server-side OpenAI-compatible LLM integration with grounding in the student's gaps; deterministic fallback that solves arithmetic and one-variable linear equations exactly, shows the working and checks the student's answer |
| Reply language | English, Hindi, Kannada, Telugu and Tamil. The saved language drives the reply; a message written in an Indian script overrides it so the tutor mirrors the student's language. Works without an AI key |
| Interface language | Choosing a language in the sidebar switches the whole student interface — navigation, every student page, status and stage labels, counts, levels and dates — not only the tutor reply. English phrases live in the components; `src/lib/interface-text` maps them, including the number/name fragments React renders separately. Curriculum prose (chapter descriptions, concept summaries, lesson bodies, and every diagnostic/quiz question, hint, option, explanation and misconception sentence) is translated too, from `public/i18n/content-<lang>.json` |
| Learn topics | A syllabus reader after Foundation lessons: all 14 AP SSC chapters with **10 concepts each (140 in all)**, every concept explained in easy language with key points, a worked example and a link to its lesson. Chapter and concept names, the one-line idea, the explanation paragraphs, the key points, the worked example and every reader label switch language |
| Assessment & improvement | Initial diagnostic → reassessment with percentage-point comparison, mastered/practice lists |
| Learning check-in | Students report the six obstacles that block them — one class speed, missing basics, fear of asking, language barrier, individual attention, revising after class — and rank the biggest. Teacher analytics show class totals, anonymous notes and the next teaching move |
| Planner | Weekly timetable CRUD, conflict detection, gap-driven revision suggestions and auto-scheduling |
| Gamification | XP ledger with duplicate guard, levels, streaks, badges derived from learning events. Reading counts: marking a Learn topic read keeps the day streak alive and earns 10 XP once a day, and the achievements page shows a seven-day streak strip. Streak badges unlock at 3, 7, 14 and 30 days in a row, with the next one and its progress shown on the achievements page |
| Continuous run ("reels") | Finishing an activity never dead-ends: marking a topic read, completing a lesson or finishing a diagnostic answers with the next step, and the page shows an “Up next” card that starts the following chapter or lesson on its own after a countdown (with Start now and Stop). Topics wrap around all fourteen chapters, and diagnostics cycle through the chapters, so the run keeps going day after day |
| Teacher analytics | Class averages, concept-wise difficulty, students needing support, trends, data-backed recommendations, assignments |
| Parent portal | Linked-child-only summaries, strong/weak concepts, lessons, assessments, home revision activities |
| Persistence | Cloudflare D1 (SQLite) with a relational schema; no application data in localStorage |
| Curriculum | Mathematics: Classes 6–8 (4 chapters, 27 concepts) plus the full **AP SCERT Class 10 SSC syllabus** (14 chapters, 28 concepts) — 55 concepts with cross-chapter prerequisites, 117 validated questions and a lesson for every concept |
| Class placement | A new student's first diagnostic opens on the chapter written for their class (Class 6 → Fractions and Decimals, Class 7 → Simple Equations, Class 8 → Linear Equations, Class 10 → Real Numbers, the first AP SSC chapter) |

---

## 2. Demo scenario (reproducible)

1. Open the live URL and press **Try the live demo** (or sign in with a demo card).
2. As **Aarav Sharma** (Class 8, fictional data) open **Diagnostic & quizzes → Start diagnostic**.
3. The first question is `Solve 3x − 5 = 16`. Answer **`11/3`**.
4. The engine reports the correct answer, names the slip ("moved the −5 without changing its sign") and implicates **Negative Signs in Brackets**.
5. It immediately asks one **confirmation** question (expand `−3(2x − 4)`). Answer it incorrectly (e.g. `-6x-12`): the gap is recorded at ≥80% confidence.
6. Open **Knowledge gap map**: negative signs is red, with evidence, a lesson and practice questions.
7. Complete the foundation lesson, ask the tutor a question, then start the **reassessment** and answer correctly.
8. **Progress & improvement** shows the initial vs reassessment score, the percentage-point change, the mastered concept and the resolved gap. The map turns green.

Aarav's record can be reset from his dashboard (**Reset demo data**) to run the scenario again. All demo accounts, class records and answers are clearly marked fictional.

Demo password for every seeded account: **`Demo@2026`**

| Role | Email |
| --- | --- |
| Student (Class 8) | `aarav@personallearn.demo` |
| Student (Class 7) | `naina@personallearn.demo` |
| Student (Class 6) | `advait@personallearn.demo` |
| Teacher | `meera@personallearn.demo` |
| Parent | `parent@personallearn.demo` |

Teacher class join codes: `PL8B-MATH` (Class 8B), `PL7A-MATH` (Class 7A), `PL6A-MATH` (Class 6A) · Aarav's personal parent-link code: `AARAV-4821`

The demo teacher owns all three classes. Signing in as Naina or Advait shows a real diagnostic and gap map on their own class's chapter, and the teacher's class analytics default to that chapter too.

---

## 3. Architecture

```
React 18 + TypeScript + Tailwind 4 (Vite)
        │  fetch /api/*  (same-origin, cookies)
        ▼
Hono API on Cloudflare Workers          ← all business logic + validation
        │
        ├── Cloudflare D1 (SQLite)      ← users, curriculum, assessments, gaps, lessons, planner, XP
        └── OpenAI-compatible LLM       ← server-side only, optional
```

Key directories:

```
shared/types.ts          Types shared by client and API
worker/index.ts          Hono app, security middleware, SPA fallback
worker/curriculum.ts     Classes 6-8 chapters, prerequisites, validated questions, lessons
worker/curriculum-ap10.ts  AP SCERT Class 10 chapters, concepts and lessons
worker/questions-ap10.ts   Validated diagnostic questions for the Class 10 track
worker/ap10-i18n.ts        Telugu / Hindi / Kannada / Tamil concept text for Class 10
worker/topics-ap10.ts      "Learn topics" chapter data, names and the reader view model
worker/topics/ap10-ch01…14  Per-chapter concepts (10 each): easy explanations, key points, worked examples
worker/topics-ap10-chapter-text.ts  Chapter tagline and overview in hi / kn / te / ta
public/i18n/content-*.json  Machine-translated chapter, lesson and question prose (generated)
src/components/ContinueRail.tsx  The "Up next" card that carries the continuous run
src/lib/interface-text/names-*.ts   Chapter, concept, badge and lesson-title names per language
worker/answer-check.ts   Fraction/decimal parsing + algebraic equivalence parser
worker/diagnostic.ts     Adaptive plan, misconception mapping, evidence analysis
worker/mastery.ts        Evidence thresholds ("strong" needs ≥2 correct answers)
worker/analytics.ts      Gap map, comparison, class analytics
worker/ai.ts             LLM tutor + deterministic curriculum fallback
worker/routes/*.ts       auth, student, teacher, parent endpoints
db/schema.sql            Full relational schema (applied once by the Worker)
worker/seed.ts           Curriculum + fictional demo class, generated by running the real engine
src/pages                Landing, auth, three portals
```

### Diagnosis rules (no AI guess can create a gap)

* Every question has a typed answer spec (`numeric`, `fraction`, `expression`, `choice`).
* Wrong answers are matched against a **misconception table** that names the concept involved.
* A first error creates a *possible* gap (confidence 0.50) and triggers **one confirmation question** on that concept.
* Confirming the error adds evidence (≈0.80 confidence). Answering the confirmation correctly lowers confidence to 0.20 and **no gap** is recorded.
* Gaps are persisted with confidence and evidence count. A lesson completion never closes a gap.
* A gap closes only when a later assessment gives ≥2 answers on the concept at ≥70% accuracy.
* Mastery percentages appear only with ≥2 answers; "strong" needs ≥2 correct answers at ≥75%.
* The score counts **core questions only**; confirmation probes add evidence but never inflate/deflate the score.

---

## 4. Running locally

```bash
npm install
npm run dev        # Vite on :3003 + Wrangler/Workerd on :8787 (Vite proxies /api)
```

The database is created, migrated and seeded automatically on the first API request.

Other commands:

```bash
npm run build      # client → dist/client, worker bundle → dist/worker + dist/manifest.json
npm run typecheck  # client + worker TypeScript
npm run test:engine    # 200 deterministic engine tests (answer checking, probing, mastery, curriculum integrity, language handling)
node scripts/e2e-api.mjs          # 109 end-to-end API checks against http://127.0.0.1:8787
API_BASE=https://…/api node scripts/e2e-api.mjs   # same suite against a deployment
node scripts/gen-content-i18n.mjs # rebuild public/i18n/content-*.json (curriculum prose in hi / kn / te / ta)
node scripts/gen-topic-i18n.mjs   # rebuild worker/topics/i18n (Learn topics reader content)
```

---

## 5. AI configuration

The tutor calls an OpenAI-compatible chat completions endpoint **from the Worker only**. No key is ever sent to the browser, and the tutor cannot change a diagnosis.

| Variable | Purpose | Default |
| --- | --- | --- |
| `OPENAI_API_KEY` | Provider key (server-side secret) | unset → built-in engine |
| `OPENAI_BASE_URL` | OpenAI-compatible base URL | `https://freebuff.com/api/v1/paid` |
| `OPENAI_MODEL` | Model name | `gpt-4o-mini` |

* **Local:** put keys in `.dev.vars` (already git-ignored) and run `npm run dev`.
* **Hosted:** Sites → Secrets → add `OPENAI_API_KEY`, then redeploy.
* Without a key the tutor answers from the same curriculum content with a Socratic structure and clearly reports `source: "local"`.

### Reply language

The student's language is saved in their profile and can be changed in the sidebar or on the Ask me page. The rule is:

1. If the message is written in Hindi, Kannada, Telugu or Tamil, the tutor replies in that language (the language the student actually used wins).
2. Otherwise it replies in the saved language (English input with Hindi selected still gets Hindi).
3. With an AI key the system prompt enforces the resolved language and mirrors the student's message language; without a key the built-in tutor has translated concept names, big ideas, sentence templates, suggestions and notices for all five languages, so replies are real prose rather than English with a translated header.

Maths notation and worked mathematical expressions stay in standard form (for example `3x − 5 = 16 → x = 7`), which is language-neutral.

### Interface language

Selecting a language also changes the student interface itself, not only the tutor's replies. Navigation, headings, buttons, form labels and placeholders, empty states, status labels, the learning check-in and the tutor page all follow the saved language for English, Hindi, Kannada, Telugu and Tamil. The translation tables live in `src/lib/interface-text/`, keyed by the English phrases used in the components, and `useInterfaceLanguage` applies them across the rendered app (including tooltips and accessible labels).

What also switches now: chapter, concept, badge and lesson-title names anywhere they appear (dashboard, assessments, knowledge map, lessons, planner, progress), the counts and gap sentences the server generates from evidence, and the dates and clock times. The topic reader renders its own labels from the selected language instead of relying on phrase mapping.

What switches now: the curriculum prose too. Chapter names and descriptions, concept names and summaries, foundation lesson bodies, and every diagnostic/quiz prompt, hint, option, explanation and misconception sentence are machine-translated into all four languages by `scripts/gen-content-i18n.mjs` and written to `public/i18n/content-<language>.json`. The browser fetches only the selected language's file the first time it is chosen, so the JavaScript bundle stays small, and `useInterfaceLanguage` walks the page again once it arrives. Only the mathematical notation itself stays in standard form (`3x − 5 = 16 → x = 7`), which is language-neutral.

The Learn topics reader carries its own fully localised tables in `worker/topics/i18n/`, generated by `scripts/gen-topic-i18n.mjs`.

The integration path (request, JSON response parsing, and graceful fallback on provider failure) was tested with a local mock provider; it has **not** been exercised against a real paid model because no key is configured in this environment.

---

## 6. Security & privacy

* Passwords: PBKDF2-SHA256 with a per-user salt; the iteration count is stored in the hash. The demo work factor is 12,000 to fit the hosting CPU budget — raise `ITERATIONS` in `worker/auth.ts` on a deployment with more CPU.
* Sessions: random 32-byte tokens, only SHA-256 hashes stored, `HttpOnly`, `SameSite=Lax`, `Secure` over HTTPS, 14-day expiry.
* Every student endpoint derives the student from the session — a student can never request another student's records.
* Teachers can only read students in classes they own; parents only children linked by code (both enforced in SQL-backed checks).
* CSRF: same-origin check plus JSON content-type requirement on state-changing requests; login and tutor endpoints are rate-limited.
* All SQL is parameterised; all inputs are length/format/duration validated.
* Minimal data collection: name, email, class, board, preferences. No phone, address or date of birth.
* Secrets stay in Worker environment/secrets; `.gitignore` excludes `.env` and `.dev.vars`.

---

## 7. Deployment (Cloudflare Workers + D1 + Sites)

```bash
npm run build
# deploy dist/manifest.json through the Sites deploy tool, or:
npx wrangler deploy
```

`wrangler.jsonc` binds `DB` (D1) and `ASSETS`. The Worker applies the schema and seeds the fictional demo on first request. The live preview is published from the build in `dist/`.

---

## 8. Known limits (honest scope)

* Curriculum content covers **Mathematics, Classes 6–8**: *Linear Equations in One Variable* (Class 8, 12 concepts, 29 questions), *Rational Numbers* (Class 8, 5 concepts, 10 questions), *Fractions and Decimals* (Class 6, 5 concepts, 11 questions) and *Simple Equations* (Class 7, 5 concepts, 11 questions).
* It also covers the **AP SCERT Class 10 SSC Mathematics syllabus** chapter for chapter: Real Numbers, Sets, Polynomials, Pair of Linear Equations in Two Variables, Quadratic Equations, Progressions, Coordinate Geometry, Similar Triangles, Tangents and Secants to a Circle, Mensuration, Trigonometry, Applications of Trigonometry, Probability and Statistics (2 concepts and 4 validated questions per chapter). Each Class 10 chapter has one bridge concept and one graded goal concept, so the diagnostic still opens on the skill the chapter is for.
* Classes 9, 11 and 12 can register but have no seeded syllabus yet, so they fall back to the Class 8 chapter. Every question is validated by the deterministic checker, and the test suite guards prerequisite integrity (no cycles, every link resolves, cross-chapter links allowed).
* The student interface, the Learn topics reader and the curriculum prose (chapter descriptions, lessons, question prompts, options, hints and explanations) all switch with the language selector. The translations come from a machine-translation pass, so a sentence may read awkwardly even though it is fully in the chosen script; maths notation is left in standard form.
* The built-in tutor explains a Class 10 concept from its lesson and can solve arithmetic, single-variable equations and percentage questions exactly. Multi-variable systems, trigonometry values typed as functions and long word problems still get the concept explanation rather than a worked solution.
* No email delivery (password reset, invitations) and no student self-service password change yet.
* Demo data is deliberately fictional and shared across all visitors; do not enter real student information in this prototype.
* Live AI calls require `OPENAI_API_KEY` to be configured (see §5). Without a key the tutor solves arithmetic (including fractions, decimals, mixed numbers and percentages) and one-variable linear equations with brackets, fractions and variables on both sides, and checks a typed answer against the question it last asked. Multi-variable equations and long word problems still fall back to a concept explanation.

# Architecture

> Source of truth for behaviour is `portfolio-dashboard-build-spec.md`. This file describes **how the code is organised** to meet it.

## 1. Big picture

```
 ┌───────────────────────── Hostinger shared hosting (Apache + PHP 8) ─────────────────────────┐
 │                                                                                             │
 │  /home/<user>/portfolio-private/        (NOT web-accessible)                                │
 │     config.php        SMTP creds, ENQUIRY_TO, ADMIN_KEY                                     │
 │     cache/            content.json + fingerprint, rate-limit files                         │
 │     enquiries.csv     backup of every enquiry                                               │
 │                                                                                             │
 │  /home/<user>/public_html/                                                                  │
 │     index.html, assets/*      ◄── static React build (npm run build → dist/)                │
 │     .htaccess                 SPA fallback, caching, block listing, block content/_*        │
 │     api/content.php  ───────► scans content/ → JSON (cached by fingerprint, ETag/304)       │
 │     api/health.php   ───────► "did my upload work?" checklist (needs ?key=ADMIN_KEY)        │
 │     api/enquiry.php  ───────► validates + emails enquiry (PHPMailer SMTP, Reply-To visitor) │
 │     api/lib/*                 frontmatter parser, scanner, thumbnails, bootstrap            │
 │     content/                  ◄── THE ONLY FOLDER THE OWNER TOUCHES (upload via FTP/FM)     │
 │        .htaccess              PHP disabled, no listing                                      │
 │        .cache/thumbs/         auto-generated 640px thumbnails                               │
 └─────────────────────────────────────────────────────────────────────────────────────────────┘

 Browser ── GET /index.html ──► React app ── fetch /api/content.php ──► render everything
                                          └─ POST /api/enquiry.php (from Spixi's enquiry flow)
```

No database, no Node server, no rebuild for content changes. **The folder structure is the CMS.**

## 2. Repository layout

```
Portfolio Webiste/
├── CLAUDE.md                          project rules for Claude Code
├── portfolio-dashboard-build-spec.md  the build spec (source of truth)
├── docs/
│   ├── ARCHITECTURE.md                this file
│   ├── CONTENT-GUIDE.md               non-technical guide for the owner
│   ├── DEPLOYMENT.md                  first-time setup + code deploys on Hostinger
│   └── OWNER-QUESTIONS.md             open questions (spec §11 + career brief)
├── index.html, vite.config.ts, tsconfig.json, package.json
├── .gitignore, .gitattributes         keep node_modules/dist/deploy/content/config.php out; LF line endings
├── .github/workflows/build.yml        CI: npm ci → npm run package → zips as an artifact
├── public/                            copied into dist/: .htaccess, assets/.htaccess, tools/pdf-draft.js
├── src/                               React + TypeScript frontend
├── server/
│   ├── api/                           → public_html/api/ (content, health, drafts, enquiry, chat + lib/)
│   ├── content.htaccess               → public_html/content/.htaccess
│   └── private/config.example.php     → portfolio-private/config.php (next to public_html)
├── content.example/                   starter content tree (goes into the first-install zip)
├── templates/                         Case-Study-Template.docx, case-study-template.md, project-folder/, blank .md files
└── scripts/
    ├── dev-content.mjs                Node mirror of the PHP scanner, used ONLY by `npm run dev`
    ├── package.mjs                    builds deploy/ folders + the three Hostinger zips
    └── lib/zip.mjs                    dependency-free zip writer
```

`content/` is never in the repo, and only the first-install zip contains content, so a code update can't overwrite it.

### Deploy artefacts (`npm run package` → `deploy/`)
| Artefact | Contents | Extract in |
|---|---|---|
| `hostinger-1-first-install.zip` | dist + api + `content/` (from `./content`, else `content.example/`) | `public_html` (once) |
| `hostinger-2-site-update.zip` | dist + api + `content/.htaccess` | `public_html` (every update) |
| `hostinger-3-portfolio-private.zip` | `portfolio-private/config.example.php` + README | parent of `public_html` (once) |

## 3. Content pipeline

1. Owner uploads files into `public_html/content/` (convention in spec §12.4, guide in `CONTENT-GUIDE.md`).
2. Visitor loads the site; `useContent()` calls `GET /api/content.php`.
3. `content.php` computes a **fingerprint** (md5 of every path + mtime + size under `content/`).
   - Same as cached → serve cached JSON (one directory walk + one file read).
   - Different → `Scanner` re-parses every `.md`, lists images/videos/PDFs, makes thumbnails, writes cache.
4. Response carries `ETag: "<fingerprint>"` and `Cache-Control: no-cache`; repeat visits get `304`.

### Scanner rules (`server/api/lib/scanner.php`)
| Rule | Implementation |
|---|---|
| Order | numeric prefix `^\d+[-_ ]` sorts; unprefixed items sort after, alphabetically |
| Hidden | names starting with `_` or `.` are skipped |
| ID / slug | folder name minus prefix, lower-case |
| Missing `.md` | item still shown; title from folder name (`02-chatbot-revamp` → "Chatbot Revamp"); flagged `incomplete` |
| Allowed files | images `jpg jpeg png webp gif svg`, video `mp4 webm` + link files (`videos/*.txt`, `video.txt`), docs `pdf`, text `md txt` |
| Safety | `realpath()` must stay inside `content/`; symlinks refused; PHP never executes in `content/` |
| Bad front matter | line skipped, reported as an issue (never crashes) |

### Front matter (`server/api/lib/frontmatter.php`)
Tiny parser: `key: value`, `key: [a, b]`, and `key:` followed by `- item` lines. Body `## Heading` sections are mapped (e.g. *The problem / What I built / The result*). Links use `Label | https://url`.

## 4. JSON contract (`GET /api/content.php`)

Defined in `src/types.ts`. Shape = spec §4 plus media objects:

```ts
Media      = { src: string; thumb: string }            // thumb === src when no GD / svg / gif
Content    = { profile, companies, aiTools, hobbies, stats, generatedAt, issueCount }
Profile    = { name, role, tagline, yearsExperience, currentRole, basedIn, focus, education,
               availability, email, cvUrl|null, avatar: Media|null, accent, enquiryNeeds[], socials[], extra[] }
Company    = { id, name, initial, color, logo|null, role, start, end, location, about,
               skills[], responsibilities[], projects[], incomplete }
Project    = { id, name, type, year, oneLiner, cover|null, screenshots: Media[],
               video: Video|null,            // = videos[0], kept for compatibility
               videos: Video[],              // videos/ folder (.mp4/.webm + links.txt), then legacy video.mp4/video.txt; max 6
               // Video = {kind:'file'|'embed', src, poster?, title?, duration?}
               problem, built, result, skillsUsed[], links[], docs[], incomplete, draft, mtime }
AITool     = { id, name, category, howIUse, icon|null }
HobbyBranch= { id, label, color, items: {id, name, note, media|null}[] }
stats      = { companies, yearsExperience }               // computed server-side
```

`yearsExperience` = `profile.md` value if set, else computed from the earliest company `start`.

## 5. Frontend (`src/`): React JS (React 18) in TypeScript, Vite, Tailwind CSS v4

Scrollbars are hidden on every element at every screen size (end of `src/index.css`); scrolling still works by wheel, touch and keyboard. Don't add classes that set `scrollbar-width`.

```
src/
├── main.tsx, App.tsx          App = data loading + routing + layout choice
├── types.ts                   JSON contract
├── index.css                  Tailwind v4 + design tokens (spec §8) + keyframes
├── lib/
│   ├── useContent.ts          fetch /api/content.php, loading/error states
│   ├── useBreakpoint.ts       'desktop' ≥1100 | 'tablet' 760–1099 | 'phone' <760
│   ├── useReducedMotion.ts
│   └── router.ts              tiny hash router: #/ · #/company/:id[/:project] · #/ai · #/hobbies
├── components/
│   ├── AppShell.tsx           3-col / 2-col+drawer / 1-col+top bar+sheet
│   ├── Sidebar.tsx            nav, company items, availability card
│   ├── Toolbar.tsx            breadcrumb, search (projects + skills), Download Resume
│   ├── ui.tsx                 Chip, Card, Badge, Icon primitives
│   └── views/
│       ├── OverviewView.tsx   intro, 2 stat tiles, detail cards, recent projects
│       ├── CompanyView.tsx    header, project grid, ProjectDetail + MediaViewer
│       ├── AIToolsView.tsx    category filter + tool cards
│       └── HobbyPlayground.tsx wide SVG tree / vertical tree, detail panel, shuffle
└── pixie/
    ├── PixieSprite.tsx        16×18 matrix → CSS grid, blink/talk/bob/turn
    ├── engine.ts              useChatEngine: intent router + enquiry state machine
    ├── PixieChat.tsx          header, messages, typing, chips, input, summary card
    └── PixieLauncher.tsx      floating button + unread dot, drawer/sheet containers
```

**State:** no global store. `App` owns `route`, `chatOpen`, and the chat engine; views receive callbacks. Spixi drives the dashboard by calling the same `navigate()` function as the sidebar.

**Spixi's answer order** (`src/pixie/engine.ts`, matching in `src/pixie/knowledge.ts`):

1. Enquiry flow / enquiry keywords.
2. "What do these mean?" → plain meanings of the tool names in the last reply (from the glossary).
3. "What is X?" → `content/spixi/glossary.md`.
4. Typed question that clearly matches `content/spixi/faq.md` (word-overlap score ≥ 0.75) → the owner's answer (+ optional `open:` navigation). Quick-reply buttons skip this step so they always open their page.
5. Portfolio routes: company (with day-to-day duties), project, AI tools, hobbies, skills (each tool with a short plain meaning), work experience.
6. Weaker FAQ match (≥ 0.5).
7. **AI fallback** `POST /api/chat.php` → `{reply, action}`; `action` (open_company / open_project / open_view / start_enquiry) drives the same `navigate()`. If AI is off (`{error:'ai_off'}`, also the dev mock) or fails, a scripted "here's what I can help with" reply.

Replies that mention glossary terms get a "What do these mean?" chip, so non-technical visitors can ask for plain English in one tap.

### `api/chat.php` (AI fallback)
- Official Anthropic PHP SDK, installed with Composer into `portfolio-private/vendor/` (outside the web root). Key in `config.php`; never sent to the browser.
- Model `LLM_MODEL` (default `claude-opus-5-5`, effort `low`); server-side refusal fallbacks (`fallbacks: 'default'`, beta `server-side-fallback-2026-07-01`) on models that support them.
- Structured output (JSON schema) → `{reply, action{type, companyId, projectId, view}}`, validated again in PHP.
- System prompt = fixed instructions (plain English for recruiters/clients, deeper for technical visitors, only stated facts, bracketed placeholders = unknown) + cached knowledge block (portfolio JSON, FAQ, glossary, private `notes.md`).
- Last 8 chat turns as history; per-visitor hourly limit and site-wide daily cap in `cache/ai-usage.json`. Visitor messages are not stored.

## 6. Enquiries (`server/api/enquiry.php`)

POST JSON `{name, email, company, need, details, website}` (`website` = honeypot).
Validation → per-IP rate limit (5/hour, file-based) → append to `enquiries.csv` → send via PHPMailer SMTP (if `api/lib/PHPMailer/` present) else PHP `mail()` → `{ok:true}` or `{ok:false, error:"readable text"}`. Recipient is `ENQUIRY_TO` (avulashafel@gmail.com) from `config.php`; From is the Hostinger mailbox; Reply-To is the visitor.

## 7. Local development

- `npm run dev` serves the app. A Vite plugin answers `/api/content.php` using `scripts/dev-content.mjs`, which scans `content.example/` (or `./content/` if it exists) with the same rules as PHP, so you can test the folder convention without PHP. `/api/enquiry.php` is mocked in dev, and `/api/chat.php` answers `ai_off` (Spixi uses its written answers only).
- To test the real PHP locally: run `php -S localhost:8080 -t <folder with api + content>` and set `PHP_DEV_URL=http://localhost:8080` — the Vite dev server then proxies `/api` and `/content` there.

## 8. Phases

| Phase | Scope |
|---|---|
| 1 (built) | Static app, content.php, health.php, enquiry.php, scripted Spixi with owner-written FAQ + glossary |
| 2 (built, optional) | `api/chat.php` AI fallback (key in config.php, rate limits, daily cap) |
| 3 (built, no AI) | "Drop a PDF, get a project": health.php lists project folders with a PDF and no project.md; `public/tools/pdf-draft.js` reads the PDF in the owner's browser (pdf.js 3.11.174 from cdnjs) and maps labels/headings to the template; `api/drafts.php` (admin key) saves `project.draft.md` or publishes `project.md`. Replaces the spec's smalot/pdfparser + LLM idea: no Composer, no API cost. |

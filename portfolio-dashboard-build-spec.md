# Portfolio Dashboard — Build Spec

Hand this file to a new build session. It describes a dashboard-style personal portfolio with a pixel-art chatbot character called **Pixie**. The design already exists as a clickable prototype on a Claude Design canvas (artboard `Dashboard.dc.html`). This spec turns it into a real website.

> **Content comes later.** Everything in `[BRACKETS]` is a placeholder. The owner will provide their LinkedIn profile and prepared content; map it into the data model in §4.

---

## 1. What it is

A single-page web app that looks like a SaaS dashboard instead of a classic portfolio:

- The **left sidebar** lists the companies the owner has worked at, plus personal sections.
- The **main area** shows the selected company's projects, with full project details (screenshots, video, problem/solution/result, skills used).
- **Pixie**, an animated pixel-art character, is a chatbot. Pixie answers questions about the portfolio and **collects enquiries** (name, email, company, need, details).
- **Hobbies** is a playful "playground": Pixie stands at the root of an animated **tree chart** that branches into AI tools, Games, Anime and Other hobbies.

Audience: recruiters and companies the owner wants to consult for. The owner sells AI services, so the site doubles as a demo of an AI agent (Pixie).

---

## 2. Recommended stack

The site is hosted on **Hostinger web hosting** with **no website editor**. Content must update automatically from files the owner uploads to a folder. The stack is chosen so it runs on standard PHP hosting, with **no Node.js server needed in production**. See **§12** for the full architecture.

- **Frontend:** **React + TypeScript + Vite + Tailwind CSS**, built to static files (`dist/`) and uploaded to `public_html/`. (Next.js with `output: 'export'` also works. Do not rely on Next.js API routes or SSR; they won't run on shared hosting.)
- **Framer Motion** for view transitions and the tree "grow" animation (CSS keyframes are fine too)
- **Content is NOT hard-coded.** At page load the app fetches `GET /api/content.php`, which scans the `content/` folder and returns JSON in the shape of §4. Uploading or replacing files in `content/` updates the site with no rebuild.
- **Backend:** small **PHP 8** scripts in `public_html/api/`:
  - `content.php`: folder scanner + cache
  - `enquiry.php`: emails enquiries through the owner's Hostinger mailbox via SMTP (PHPMailer)
  - `chat.php`: phase 2, an LLM proxy
- **Secrets** (SMTP password, LLM API key) live in `config.php` **outside** `public_html/`.
- **Media:** images served from `content/` with auto-generated thumbnails (PHP GD) cached in `content/.cache/`. Videos as MP4 in the project folder, or a `video.txt` containing a YouTube/Vimeo/Loom URL.

---

## 3. Layout & responsive behaviour

### Breakpoints

| Name | Width | Layout |
|---|---|---|
| Desktop | ≥ 1100px | 3 columns: **sidebar (220–260px) · main (fluid) · Pixie rail (≈320–360px, sticky)** |
| Tablet | 760–1099px | 2 columns: sidebar + main. Pixie becomes a **floating button**; tapping it opens a **right-side drawer (420px)** with a dim backdrop |
| Phone | < 760px | 1 column. **Top app bar** with a hamburger that toggles the sidebar as a drop-down panel. Pixie is a **floating button**; tapping it opens a **full-screen chat sheet** |

### Phone specifics (important)

- Pixie is **not visible by default** on phones (too little space). Show a sticky **"Ask Pixie" floating button** (mini pixel sprite + label) at the bottom-right.
- The chat sheet has a close (✕) button.
- When Pixie navigates the site from chat (e.g. "show companies"), the sheet **auto-closes after ~1.6 s** so the user sees the page. The floating button then shows an **unread dot** when a new bot message arrives.
- Choosing a nav item closes the hamburger panel.
- The Hobbies tree switches from the wide canvas to a **vertical indented tree** (see §6).
- Chat input font-size ≥ 16px to stop iOS from zooming in.
- All touch targets ≥ 44×44px.

---

## 4. Data model (`content.ts`)

```ts
type Company = {
  id: string;                 // "company-a"
  name: string;               // "[COMPANY A]"
  initial: string;            // badge letter
  color: string;              // brand-ish badge colour
  role: string;               // "[YOUR ROLE]"
  start: string; end: string | "Present";
  location: string;           // "[CITY · REMOTE]"
  about: string;              // one line: what the company does + your team
  skills: string[];           // "Skills used here"
  projects: Project[];
};

type Project = {
  id: string;
  name: string;
  type: string;               // "Web app", "AI agent", …
  year: string;
  oneLiner: string;           // problem → outcome
  cover: string;              // image path
  screenshots: string[];      // 4 recommended
  video?: { src: string; poster?: string; duration?: string };
  problem: string; built: string; result: string;
  skillsUsed: string[];       // shown as chips
  links?: { label: string; href: string }[];
};

type Profile = {
  name: string; role: string; tagline: string;
  yearsExperience: number;
  currentRole: string;        // "[ROLE] at [COMPANY]"
  basedIn: string;            // "[CITY · TIME ZONE]"
  focus: string;              // "[e.g. AI agents for businesses]"
  education: string;          // "[DEGREE · SCHOOL]"
  availability: string;       // sidebar footer: "Open to …"
  email: string; cvUrl: string;
  socials: { label: string; href: string }[];
};

type AITool = { name: string; category: string; howIUse: string; icon?: string };

type HobbyBranch = {
  label: "AI tools" | "Games" | "Anime" | "Other hobbies" | string;
  color: string;
  items: { name: string; note: string; media?: string }[]; // 3 shown on the tree
};
```

**Where this data comes from:** in production these objects are **generated by `/api/content.php` from the `content/` folder** (§12), not written in code. During development, a `content.sample.json` fixture with the same shape lets the frontend work offline.

**Mapping from LinkedIn:** Experience → `Company[]` (role, dates, location, description → `about`). Skills → `Company.skills` / `Project.skillsUsed`. Featured/Projects → `Project[]`. Education → `Profile.education`. Headline → `Profile.role` / `tagline`.

---

## 5. Views

### 5.1 Sidebar (dark panel)

- **Header:** avatar (initials tile in the accent colour), name, role.
- **Overview**
- **Companies** section label → one item per company: coloured initial badge, name, project count. The active item is white with dark text.
- **Personal** section label → **AI tools**, **Hobbies playground**, **Send an enquiry** (opens Pixie and starts the enquiry flow).
- **Footer card:** green status square + "Available" + `availability` text.

### 5.2 Top toolbar (desktop/tablet)

Breadcrumb (`Portfolio / Company / Project`), a search input (filters projects and skills; phase 2), and a **Download CV** button.

### 5.3 Overview

1. **Intro card:** "Hi, I'm [NAME]." + one-line tagline + a hint to pick a company or ask Pixie.
2. **Two stat tiles only:** **Companies** (count) and **Years of experience**. Do **not** include "projects shipped" or "AI workflows live".
3. **Detail cards** (icon + label + value): Current role · Based in · Focus · Education. Easy to add more (e.g. Languages, Certifications).
4. **Recent projects** list: the latest project from each company. Clicking a row opens that project.

### 5.4 Company page

- **Header card:** large initial badge, company name, `role · dates · location`, `about` line, and **"Skills used here"** chips.
- **Project grid:** cards with cover, `TYPE · YEAR`, name, one-liner, and "Screenshots & video →".
- **Project detail** (replaces the grid; "← All [Company] projects" goes back):
  - "Ask Pixie about this" button (opens chat and asks about this project)
  - Media viewer: a large screenshot in a browser-chrome frame, plus a **5-thumb strip** (4 screenshots + "▶ Video"). The video tab shows a 16:9 player.
  - 3 cards: **The problem · What I built · The result**
  - **Skills used** chips + a "Live project →" link

### 5.5 AI tools (renamed from "AI workflows")

- **Header:** title, one-line intro, and an "Ask Pixie which tool fits" button.
- **Grid of tool cards:** icon tile, tool name, category, "How I use it" line. Optionally add category filter chips.

### 5.6 Hobbies playground: see §6

---

## 6. Hobbies playground (tree chart)

**Concept:** Pixie stands at the bottom of a dark pixel-grid "playground". A trunk grows up from Pixie and splits into **4 branches**: **AI tools · Games · Anime · Other hobbies**. Each branch ends in **3 leaf nodes**.

**Desktop/tablet (wide canvas):**

- The container keeps a 1000×620 aspect ratio. Lines are drawn in an SVG (`viewBox 0 0 1000 620`, `preserveAspectRatio="none"`, `vector-effect: non-scaling-stroke`). Nodes are absolutely positioned HTML buttons at % coordinates.
- Geometry used in the prototype:
  - trunk `M500 455 L500 340`
  - category nodes at y=250, x = 150 / 383 / 617 / 850
  - branch curve `M500 340 C500 290 X 310 X 268`
  - leaves at x offsets −75 / 0 / +75 and y = 112 / 72 / 112
  - twig `M X 232 Q X 170 LX LY+16`
- **Animation:** the paths "grow" (stroke-dashoffset 700 → 0) in order: trunk at 0s, then branches staggered by 0.15s, then twigs staggered by 0.08s. Leaves pop in with a springy scale 0.3 → 1 after their twig. A few small pixel squares float upward in the background.
- **Pixie** is at the root, bobbing and turning. A **speech bubble** next to Pixie reacts to clicks.
- Category colours: AI tools `#6C5CE7`, Games `#D4532F`, Anime `#C93274`, Other `#1F8A66`.

**Phone:** a vertical indented tree. Small Pixie and the speech bubble sit at the top. Each category is a coloured pill with a coloured left rail; leaves are rows with a short horizontal connector.

**Interactions:**

- Tap a **category** to highlight it; Pixie says "These are my … — tap one".
- Tap a **leaf** to highlight it (filled with the branch colour); Pixie says "[Branch]: [Item] — [why you love it]".
- **"Shuffle with Pixie"** button: picks a random leaf, highlights it, and Pixie announces it with a talking animation.
- **Detail panel** below the tree: with no selection it shows the 4 branch summary cards. With a category selected it shows that branch's items as media cards (image/clip, name, note), with the selected leaf outlined.

The owner will supply the real items (specific tools, games, anime titles, hobbies) during development.

---

## 7. Pixie — the chatbot character

### 7.1 Sprite (pixel art, "3D" shading)

A 16 × 18 grid. Each filled cell is a square with inset shading (`inset -2px -2px 0 rgba(0,0,0,.22), inset 2px 2px 0 rgba(255,255,255,.25)`), which gives a voxel/3D look. The whole sprite has `filter: drop-shadow(5px 5px 0 rgba(0,0,0,.35))`.

```
....KKKKKKKK....
...KhhHHHHHHK...
..KhHHHHHHHHHK..
..KHHHHHHHHHHK..
.GKHSSSSSSSSHKG.
.GKSSEESSEESSKG.
.GKSSEESSEESSKG.
.GKSSSSSSSSSSKG.
..KsSSSMMSSSsKg.
...KssssssssKg..
....KKKKKKKK....
..KKTTTTTTTTKK..
.KTWTTTTTTTTTtK.
.KTWTTTggTTTTtK.
KSKTTTTTTTTTTKSK
...KttttttttK...
...KPPPKKPPPK...
...KBBBK.KBBBK..
```

Palette: `K` outline `#1B1A2E` · `H` hair `#3B2D5C` · `h` hair highlight `#5E4B8B` · `S` skin `#F6C29B` · `s` skin shade `#D9956C` · `E` eyes `#1B1A2E` · `M` mouth `#7A2A1A` · `G/g` headset `#5BE3A3` · `T` hoodie = **accent** (`#6C5CE7` by default) · `t` hoodie shade `#3A2F8F` · `W` hoodie highlight `#A79CFF` · `P` pants `#2E2A48` · `B` shoes `#F4EFE6` · `.` transparent.

Cell sizes: 9px in the desktop rail, 8px in the tablet drawer, 7px in the phone sheet and playground, 5px in the phone playground, 3px in the floating button (no shading at 3px, outline drawn light).

> For a production-quality look, consider replacing the CSS grid with a sprite sheet (Aseprite → PNG) or a voxel model (MagicaVoxel → three.js). Keep the same palette and animation states.

### 7.2 Animation states

| State | Effect |
|---|---|
| Idle | float/bob (translateY 0 → −7px, 2.2s), slow 3D turn (rotateY −20° ↔ 20°, 7s, parent `perspective: 600px`), ground shadow pulses |
| Blink | eye cells flash to skin colour for ~6% of a 4.2s loop |
| Talking / typing | mouth cells alternate dark ↔ skin every 0.22s while the bot types and for ~1.3s after each reply |
| Reduced motion | all animation off. The tree shows fully grown. |

### 7.3 Chat panel

- **Header:** dark pixel-grid band with Pixie, name and an "Online / typing…" status, plus a close button on tablet/phone.
- **Message list:** bot messages are white, left-aligned, with corner radius `4 14 14 14`. User messages use the accent colour, right-aligned. There's a typing indicator (3 bouncing squares) and auto-scroll to the bottom.
- **Quick-reply chips** under the list, which change with context.
- **Text input + send button** (submitting the form also sends on Enter).

### 7.4 Conversation logic (phase 1 = scripted; phase 2 = LLM)

Opening: *"Hey! I'm Pixie, [NAME]'s assistant. Ask me about companies, projects, AI tools or hobbies — or leave an enquiry and I'll pass it on."*

Default chips: **Show companies · Skills · AI tools · Hobbies · Start an enquiry**

Intent routing (in priority order):

1. **Enquiry keywords** (hire, enquiry, contact, quote, price, consult, work together) → start the enquiry flow
2. **Company name mentioned** → open that company page, reply, show company chips
3. "Tell me about [project]" → project summary + "Start an enquiry" chip
4. "Which tool" → advice + enquiry chip
5. **AI / tool / agent / automate** → open AI tools
6. **Hobby / game / anime / playground** → open the playground
7. **Project / work / portfolio / company** → open the first company
8. **Skill / stack / tech** → list core skills
9. Fallback → explain what Pixie can do

**Enquiry flow** (one question at a time):

1. Name
2. Email (validated against `\S+@\S+\.\S+`; re-ask if invalid)
3. Company (a "skip" chip records "Personal")
4. Need (chips: **AI agent build · AI consulting · Full-time role · Something else**)
5. Details: timeline, budget, links (chip: "No, that's all")

Then show a **summary card** (bordered pixel-style card) with **Send enquiry / Start over**. On send: POST to `/api/enquiry`, then confirm with *"Sent! [NAME] will reply to {email} within [X] business days."*

**Phase 2 (LLM):** keep the same UI, chips and enquiry state machine. Free-text questions go to an LLM whose system prompt contains `content.ts`. Let the model call tools like `openCompany(id)`, `openProject(id)`, `openView('ai'|'hobbies')` and `startEnquiry()`, so chat can still drive the dashboard. Rate-limit the endpoint and never expose API keys client-side.

---

## 8. Visual design tokens

- **Fonts:** Pixelify Sans (headings, numbers, labels, buttons in the playground) + Inter (body/UI). Both from Google Fonts.
- **Colours:**
  - page `#F3F2EE`
  - panels `#FFFFFF` with a 1px ring `#E4E1D8`
  - ink `#1B1A2E` (also the sidebar, Pixie header and playground background)
  - muted text `#55536A`
  - accent `#6C5CE7` (user-changeable; Pixie's hoodie follows it)
  - accent dark text `#4B3FB0` / `#352B85`
  - mint status `#5BE3A3`
  - chip tint `#F0EEFC`
- **Radii:** panels 22px, cards 18–20px, buttons 12px, chips 8px / pill.
- **Pixel accents:** square status dots, hard offset shadows (`4px 4px 0`) on playground nodes, the Shuffle button and the enquiry card. A 12–16px grid pattern on dark panels.
- **Motion:** card hover lift (−3px), message pop-in (fade + 6px rise), tree grow, sprite idle.
- **Accessibility:** WCAG AA contrast everywhere. Use real `<button>`, `<a>` and `<label>`. `aria-current` on the active nav item, `aria-pressed` on toggles, `aria-live="polite"` on the chat list and Pixie's bubble. Respect `prefers-reduced-motion`.

---

## 9. Component checklist

- [ ] `AppShell` (responsive 3-col / 2-col / 1-col + phone top bar)
- [ ] `Sidebar`, `NavItem`, `CompanyNavItem`, `AvailabilityCard`
- [ ] `Toolbar` (breadcrumb, search, CV)
- [ ] `OverviewView` (intro, 2 stat tiles, detail cards, recent projects)
- [ ] `CompanyView` → `CompanyHeader`, `ProjectGrid`, `ProjectCard`, `ProjectDetail`, `MediaViewer`
- [ ] `AIToolsView` → `ToolCard`
- [ ] `HobbyPlayground` → `HobbyTreeWide` (SVG + nodes), `HobbyTreeVertical`, `HobbyDetailPanel`, `ShuffleButton`
- [ ] `PixieSprite` (size, talking props; generated from the matrix)
- [ ] `PixieChat` → `ChatHeader`, `MessageList`, `TypingIndicator`, `QuickReplies`, `ChatInput`, `EnquirySummaryCard`
- [ ] `PixieLauncher` (floating button with mini sprite + unread dot) and `ChatDrawer` / `ChatSheet`
- [ ] `useBreakpoint`, `useContent` (fetch `/api/content.php`, loading skeletons, error state), `useChatEngine` (intent router + enquiry state machine; company and project names come from the fetched content)
- [ ] PHP: `api/content.php`, `api/enquiry.php`, `api/chat.php` (phase 2), `api/health.php` (content checker), `api/lib/frontmatter.php`, `api/lib/thumbs.php`, `.htaccess` rules

## 10. Acceptance criteria

1. The sidebar lists every company from `content.ts`; clicking one shows its projects and "Skills used here".
2. Project detail shows 4 screenshots + video, problem/built/result, skills used and links.
3. Overview shows only **Companies** and **Years of experience** as stats, plus the detail cards.
4. The sidebar's Personal section reads **AI tools** and **Hobbies playground**.
5. The playground tree animates in, and categories, leaves and Shuffle all update Pixie's bubble and the detail panel. It renders as a vertical tree on phones.
6. Pixie lives in the right rail on desktop, and behind a floating button on tablet (drawer) and phone (full-screen sheet).
7. The enquiry flow validates email, shows a summary and delivers the enquiry to the owner's inbox.
8. Lighthouse: Performance ≥ 90, Accessibility ≥ 95 on mobile. No horizontal scroll at 360px.
9. **Auto-update:** each of these appears on the live site on the next page load, with no rebuild and no code edit:
   - adding a new company folder
   - adding a project folder with `project.md`, screenshots and a PDF
   - replacing a screenshot
   - renaming a folder prefix to reorder items
   - prefixing a folder with `_` to hide it
10. `api/health.php` lists every content problem (missing `project.md`, no cover, bad date, oversized image) in plain language.

## 11. Still needed from the owner

- LinkedIn profile + prepared content (companies, roles, dates, projects, skills, education)
- Screenshots (4 per project) and walkthrough videos
- AI tools list with "how I use it"
- Hobby items: specific AI tools, games, anime, other hobbies, plus a note and optional image for each
- Email address for enquiries, CV file, social links, years of experience
- Final name for the bot ("Pixie"), and whether to ship the scripted bot first or go straight to the LLM version
- Hostinger plan details: PHP version (8.x needed), whether the GD extension is enabled, and the mailbox to send enquiries from (SMTP host/port/user)

---

## 12. Hosting on Hostinger & auto-updating content (no editor)

### 12.1 Goal

The owner never edits code. To add or change anything (a company, project, screenshot, PDF, hobby, AI tool) they **upload files into the `content/` folder** using Hostinger's File Manager or FTP. The site updates itself on the next page load.

### 12.2 How it works

```
Owner uploads files ──► public_html/content/  (folders + images + PDFs + small .md text files)
                                   │
Visitor opens site ──► index.html (static React build)
                                   │  fetch on load
                                   ▼
                        /api/content.php
                          1. walks content/ recursively
                          2. compares a fingerprint (paths + modified times + sizes) with the cached one
                          3. if unchanged → returns cached JSON (fast)
                             if changed → re-parses the .md files, lists images/PDFs/videos,
                             makes thumbnails, rebuilds content.json, saves the cache
                          4. responds with JSON (+ ETag so browsers can revalidate)
                                   │
                                   ▼
                        React renders sidebar, companies, projects, AI tools, hobbies;
                        Pixie's answers and chips are generated from the same JSON
```

There's no database, no rebuild and no admin panel. The **folder structure is the CMS**.

### 12.3 Server layout

```
/home/<user>/
├── portfolio-private/             ← OUTSIDE public_html (not web-accessible)
│   ├── config.php                 ← SMTP creds, LLM key, admin key for health.php
│   └── cache/content.json         ← generated cache (or keep in content/.cache/)
└── public_html/
    ├── index.html                 ← Vite build output
    ├── assets/                    ← JS/CSS bundles (hashed filenames)
    ├── .htaccess                  ← SPA fallback, caching headers, block listing
    ├── api/
    │   ├── content.php
    │   ├── enquiry.php
    │   ├── chat.php               ← phase 2
    │   ├── health.php
    │   └── lib/ (frontmatter.php, thumbs.php, PHPMailer/)
    └── content/                   ← THE ONLY FOLDER THE OWNER TOUCHES
        └── … (see 12.4)
```

### 12.4 The `content/` folder convention

```
content/
├── profile/
│   ├── profile.md                 ← name, role, tagline, years, based in, focus, education, email, socials
│   ├── avatar.jpg                 ← optional
│   └── cv.pdf                     ← powers the "Download CV" button
│
├── companies/
│   ├── 01-company-a/              ← number = order in the sidebar; text = slug
│   │   ├── company.md             ← name, role, start, end, location, color, skills, about
│   │   ├── logo.png               ← optional (falls back to the initial badge)
│   │   └── projects/
│   │       ├── 01-project-name/
│   │       │   ├── project.md     ← name, type, year, one-liner, problem, built, result, skills, links
│   │       │   ├── cover.jpg      ← card image (else the first screenshot is used)
│   │       │   ├── screenshots/   ← 01.jpg, 02.png … (sorted by filename; first 4 shown, rest in "more")
│   │       │   ├── video.mp4      ← OR video.txt containing a YouTube/Vimeo/Loom URL
│   │       │   └── docs/          ← any PDFs → shown as "Case study / Documents" download buttons
│   │       └── 02-another-project/ …
│   ├── 02-company-b/ …
│   └── _03-draft-company/         ← leading underscore = hidden (draft)
│
├── ai-tools/
│   ├── 01-tool-name/
│   │   ├── tool.md                ← name, category, how I use it
│   │   └── icon.png               ← optional
│   └── …
│
└── hobbies/
    ├── ai-tools/                  ← one folder per tree branch (folder name = branch label)
    │   ├── branch.md              ← optional: label, color
    │   ├── 01-item-name/ (item.md + image.jpg or clip.mp4)
    │   └── …
    ├── games/ …
    ├── anime/ …
    └── other-hobbies/ …
```

**Rules the scanner follows:**

- **Order** = numeric prefix (`01-`, `02-`). **Hidden** = leading `_`. **Slug/ID** = folder name without the prefix.
- **Missing text file?** The item still appears, using the folder name as its title ("02-chatbot-revamp" → "Chatbot Revamp") and showing whatever images/PDFs are there. Pixie and health.php flag it as incomplete.
- **Allowed files:**
  - images: `.jpg .jpeg .png .webp .gif .svg`
  - video: `.mp4 .webm`, or `video.txt`
  - documents: `.pdf`
  - text: `.md .txt`
  - Everything else is ignored.
- Filenames are case-insensitive; spaces are allowed but discouraged.

### 12.5 Text file format (front matter + optional body)

Plain text that anyone can edit in Hostinger's File Manager:

```md
---
name: Customer Support AI Agent
type: AI agent
year: 2025
oneLiner: Cut first-response time from hours to seconds for a 40-person support team.
skills: [Python, LangGraph, RAG, Zendesk API]
links:
  - Live demo | https://example.com
  - Repo | https://github.com/…
---
## The problem
Support tickets waited hours for a first reply…

## What I built
…

## The result
…
```

- The keys at the top map to the §4 fields. The body's `## The problem / ## What I built / ## The result` headings fill the three detail cards.
- **Company dates** use `start: 2023-04`, `end: Present`. "Years of experience" is **computed automatically** from the earliest start date, unless `profile.md` sets `yearsExperience`.
- **"Companies"** count = number of visible company folders. **"Recent projects"** = newest project per company, by `year` or folder modified time.
- Use a tiny front-matter parser (key: value, `[a, b]` lists, `- item` lists). Invalid lines are skipped and reported by health.php; they never crash the site.

### 12.6 `api/content.php` requirements

- Walk `content/` with `RecursiveDirectoryIterator`. Use `realpath()` checks so nothing outside `content/` can be read, and refuse symlinks.
- **Cache fingerprint** = hash of every path, mtime and size. Store the fingerprint plus the JSON. Rebuild only when the fingerprint changes, so a normal request is a quick folder stat plus a cached file read.
- Return `Content-Type: application/json`, `Cache-Control: no-cache` and an `ETag`. Answer `304 Not Modified` when the ETag matches, so the site always shows fresh content without re-downloading.
- **Thumbnails:** for each image, create a ~640px-wide WebP/JPEG in `content/.cache/thumbs/` with PHP GD (fall back to the original if GD isn't available). The JSON contains both `src` and `thumb`.
- **URLs:** return web paths (`/content/companies/01-company-a/projects/01-x/screenshots/01.jpg`), URL-encoded.
- **Optional query `?refresh=1&key=ADMIN_KEY`** forces a rebuild.

### 12.7 `api/health.php`, the "did my upload work?" page

The owner opens `/api/health.php?key=ADMIN_KEY` after uploading. It shows a simple checklist page:

- ✅ items found
- ⚠️ missing `project.md` / no cover / no screenshots / video URL unreachable
- ❌ front-matter errors with the line number
- images over 2 MB (with a suggestion to compress them)
- a "Rebuild cache now" button

This replaces the missing website editor.

### 12.8 Enquiries (`api/enquiry.php`)

- Accepts POST JSON `{ name, email, company, need, details }` from Pixie.
- Validates it server-side, with a honeypot field and a simple rate limit (per IP per hour, stored in a file).
- Sends through **PHPMailer via SMTP** using a mailbox on the owner's Hostinger domain (credentials in `config.php`). Uses the visitor's email as **Reply-To**, so the owner can reply directly.
- Also appends each enquiry to `portfolio-private/enquiries.csv` as a backup.
- Returns `{ ok: true }` or a readable error that Pixie can say.

### 12.9 Pixie and the content

- The scripted bot builds its chips and answers from the fetched JSON: company names, project names, skills, tool names and hobby items. **New uploads automatically become things Pixie can talk about.**
- **Phase 2 (`api/chat.php`):** sends the user message plus a compact summary of `content.json` (and, optionally, text extracted from project PDFs) to an LLM. The API key stays server-side. Rate-limit requests and cap tokens.

### 12.10 Optional phase 3: "drop a PDF, get a project"

Some projects may only come as a PDF (a case study or deck). A script can generate a **draft `project.md`** from it:

1. Find project folders that have `docs/*.pdf` but no `project.md`.
2. Extract the PDF's text (`smalot/pdfparser`, pure PHP) and ask the LLM to fill the `project.md` template.
3. Save it as `project.draft.md`. The site shows the draft with a small "auto-generated" tag until the owner renames it to `project.md`.

This runs either on demand from health.php or as a Hostinger **cron job** (e.g. hourly), if the plan allows cron jobs.

### 12.11 `.htaccess` essentials

```apache
Options -Indexes
RewriteEngine On
# SPA fallback: send unknown routes to index.html (keep /api, /content, /assets as real files)
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.html [L]
# Never serve hidden/cache internals or raw private files
RewriteRule ^content/(.*/)?_ - [F]
<FilesMatch "\.(php)$">
  # only api/*.php should execute; block PHP inside content/
</FilesMatch>
```

- Put a separate `content/.htaccess` with `php_flag engine off` (or `RemoveHandler .php`) and deny `*.php`, so uploaded files can never run as code.
- Long cache for hashed bundles: `/assets/*` → `Cache-Control: max-age=31536000, immutable`. Short or revalidate caching for `/content/*` images.

### 12.12 Deploying code (rare) vs. updating content (frequent)

| Task | How often | How |
|---|---|---|
| Update projects, companies, images, PDFs, hobbies, tools | Any time | Upload into `content/` via Hostinger File Manager / FTP. That's it. |
| Check that an upload worked | After uploading | Open `/api/health.php?key=…` |
| Change the design or features | Rarely | `npm run build`, then upload `dist/*` to `public_html/` (leave `content/` and `api/` alone), or use Hostinger's Git deployment if the plan offers it |
| First-time setup | Once | Upload `dist/`, `api/` and an empty `content/` skeleton. Create `portfolio-private/config.php`. Set the PHP version to 8.x in hPanel. Create the enquiry mailbox. |

**Important:** deployments must **never overwrite `content/`**. Keep it out of the build output and the Git repo (ship only a `content.example/` starter folder).

### 12.13 Starter kit to include in the repo

- `content.example/`: a filled-in sample of the full folder tree (one company, two projects, sample screenshots, one PDF, AI tools, all four hobby branches) to copy to the server and edit
- `docs/CONTENT-GUIDE.md`: a one-page, non-technical guide for the owner: "to add a project, create a folder like this, put these files in, open health.php"
- `templates/`: blank `profile.md`, `company.md`, `project.md`, `tool.md` and `item.md` to copy

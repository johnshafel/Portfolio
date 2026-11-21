# Portfolio Dashboard: project instructions for Claude Code

The full build spec is in **`portfolio-dashboard-build-spec.md`** in this folder. Read it first; it is the source of truth.

## What to build
A dashboard-style personal portfolio:
- A sidebar of companies, each opening its projects.
- An **AI tools** page.
- A **Hobbies playground** tree chart.
- **Spixi** (formerly "Pixie" in the spec), Shafel's pixel-art assistant that answers questions and collects enquiries. Code keeps the `pixie/` folder and `Pixie*` component names.

## Hard constraints
- **Hosting:** Hostinger shared web hosting. Production is a **static React (Vite + TS + Tailwind) build plus PHP 8 scripts**, with no Node server. See spec §2 and §12.
- **Content:** comes from the `public_html/content/` folder at runtime via `api/content.php`. Never hard-code profile, company or project data, and never let a deploy overwrite `content/`.
- **Enquiries:** go to **avulashafel@gmail.com** (`ENQUIRY_TO` in `config.php`, which sits outside `public_html`). Send via SMTP from a Hostinger-domain mailbox, with the visitor's email as Reply-To.
- **Responsive:**
  - Desktop shows a 3-column layout with the Pixie rail.
  - Tablet opens Pixie in a drawer from a floating button.
  - Phone opens Pixie as a full-screen sheet from a floating button, with a hamburger nav.
- **Accessibility:** WCAG AA, touch targets of 44px or more, and respect `prefers-reduced-motion`.

## Working agreements
- **Phase 1:** ship the scripted Pixie bot (spec §7.4). The LLM version (`api/chat.php`) is phase 2.
- **Content:** start with `content.example/` sample content. The owner will supply real content later (from LinkedIn and prepared docs).
- **Done means:** the acceptance criteria in spec §10 pass, including the auto-update test.
- **Open questions** for the owner are listed in spec §11. Ask rather than guess.

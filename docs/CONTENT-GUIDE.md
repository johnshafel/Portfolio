# Updating your portfolio (no code needed)

Everything on the site comes from one folder on your hosting: **`public_html/content/`**.
Upload or change files there using Hostinger **File Manager** (hPanel → Files) or FTP. The site picks up changes on the next page load.

## The folder map

```
content/
├── profile/        profile.md, avatar.jpg (optional), cv.pdf
├── companies/      one folder per company
│   └── 01-company-name/
│       ├── company.md
│       ├── logo.png            (optional)
│       └── projects/
│           ├── _new-project-template/   ← hidden; copy + rename it for each new project
│           └── 01-project-name/
│               ├── project.md   (or a case-study PDF in docs/ → "Drop a PDF, get a project")
│               ├── cover.jpg    (optional; else the first screenshot is used)
│               ├── screenshots/ 01.jpg 02.jpg 03.jpg 04.jpg …
│               ├── videos/      walkthrough.mp4 · demo.webm · links.txt (YouTube / Vimeo / Loom)
│               └── docs/        case study and other PDFs → "download" buttons
├── ai-tools/       01-tool-name/tool.md (+ icon.png)
├── hobbies/        ai-tools/ games/ anime/ other-hobbies/  → 01-item/item.md (+ image.jpg or clip.mp4)
└── spixi/          faq.md · glossary.md · notes.md   ← what Spixi knows (see "Teaching Spixi")
```

### The fastest way to add a project
1. In Hostinger File Manager, open `content/companies/<company>/projects/`.
2. Copy `_new-project-template` and rename the copy, e.g. `04-sales-dashboard` (no leading `_`, or it stays hidden).
3. Drop files into its folders: `screenshots/`, `videos/`, `docs/`. Fill in `project.md`, **or** delete it and use your case-study PDF (see "Drop a PDF, get a project").
4. Open `/api/health.php?key=…` to check.

### Videos (`videos/` folder)
- **Files:** `.mp4` (best) or `.webm`. Each file becomes a tab under the screenshots; the file name is the tab title (`01-walkthrough.mp4` → "Walkthrough"; the number only sets the order).
- **Poster image (optional):** an image with the same name (`walkthrough.jpg`) or `poster.jpg` for all.
- **Links:** `links.txt` with one per line, `Title | https://www.youtube.com/watch?v=…` (YouTube, Vimeo or Loom). Best for long or large videos: no hosting space used, and faster for visitors. Set YouTube videos to *Unlisted* if you don't want them public there.
- Keep uploaded files under ~80 MB (export at 720p or 1080p); the health page warns about bigger ones.
- Up to 6 videos per project. Older projects with `video.mp4` / `video.txt` directly in the project folder still work.

### Case study template
`templates/Case-Study-Template.docx` (Word) is the framework for every case study: fill page 1, delete page 2 (the checklist), then File → Save As → PDF. Its labels and headings are exactly what the website's PDF reader looks for.

## Your profile (Overview page)

`content/profile/profile.md` fills the Overview, in this order: Current role · Focus · Based in · Education · Certifications · Skills.

```md
---
tagline: One-line headline under your name.
certifications:
  - Generative AI | Outskill | May 2026        ← name | issuer | date
resumeFileName: Power BI Developer Resume_Shafel   ← name the visitor's download gets (.pdf added for you)
---
The About paragraphs go here, below the second --- line.
Leave an empty line between paragraphs.
```

- **Resume:** put the PDF in `content/profile/` (any file name). Visitors download it as `resumeFileName`.
- **Skills:** `content/profile/skills.md`, one `## Group` heading per category, then the skills separated by commas. Spixi uses this list for questions like "Does Shafel know SQL?".

## Teaching Spixi

Spixi answers in this order:

1. **Your written answers**: `content/spixi/faq.md`. If a visitor's question matches one, Spixi replies with exactly your words.
2. **Plain-English meanings**: `content/spixi/glossary.md`. "What is DAX?" gets your simple explanation, and after a reply that mentions tool names Spixi offers a **"What do these mean?"** button.
3. **Your portfolio**: companies, roles & responsibilities, projects, skills, AI tools and hobbies.
4. **AI mode** (optional, needs an API key, see `DEPLOYMENT.md`): anything else goes to Claude, which only uses the files above plus your private `notes.md`.

### Add an answer (`faq.md`)

```md
## What does Shafel do?
also: what is your job, what do you do, who is shafel
open: overview
Shafel builds dashboards: screens that turn a company's numbers into clear charts...
```

- `## …` is the question as a visitor might type it.
- `also:` lists other ways people ask it (comma separated). More variations = better matching.
- `open:` (optional) shows a page next to the answer: `overview`, `ai`, `hobbies`, `enquiry` (offers the enquiry button), `company:ddriven`, or `project:ddriven/oil-gas-manufacturing-dashboards` (the folder names without the number).
- Then the answer. Write it the way you'd say it to a recruiter: short (2–4 sentences), everyday words, explain any tool name.

### Add a plain-English meaning (`glossary.md`)

```md
## DAX
also: dax measures
The formula language inside Power BI, a bit like Excel formulas...
```

### Private notes for AI mode (`notes.md`)

Free text the AI reads but visitors never see: how to talk, what to emphasise, and what **not** to claim (e.g. "don't call my SQL advanced"). It changes nothing unless AI mode is on.

### Tips for answers normal people understand

- Lead with the outcome ("a screen that shows sales by region every morning"), then the tool ("built in Power BI").
- Replace jargon or explain it in brackets the first time.
- One idea per sentence. No acronyms without a meaning.
- Never write numbers or results you can't back up. Use `[add verified result]` until you can; Spixi treats bracketed text as "not known yet".
- After uploading, open `/api/health.php?key=…`: it shows how many answers and meanings Spixi has loaded.

Blank files to copy are in the **`templates/`** folder.

**Spixi's enquiry options** ("What do you need help with?") come from `enquiryNeeds:` in `profile/profile.md`. Edit that list to change them.

## Roles & responsibilities (per company)

In `company.md`, add a heading and one line per duty, starting with `- `. They show on the company page, above the projects:

```md
## Roles & responsibilities
- Develop Power BI dashboards for clients
- Gather requirements and KPIs
```

## Three rules

1. **Order = number in front.** `01-` shows first, `02-` second. Rename to reorder.
2. **Hide = underscore in front.** `_03-draft-company` is invisible. Remove the `_` to publish.
3. **Folder name = web address.** Use lowercase and dashes: `02-chatbot-revamp`, not `Chatbot Revamp!`.

## Add a new project (example)

1. Open `content/companies/01-ddriven/projects/`.
2. Create a folder `04-sales-dashboard`.
3. Copy `templates/project.md` into it and fill it in.
4. Create `screenshots/` inside it and upload 4 images (`01.jpg` … `04.jpg`). Keep each under 2 MB.
5. Optional: upload `video.mp4`, or create `video.txt` with a YouTube link inside.
6. Optional: create `docs/` and upload PDFs.
7. Open **`https://your-domain/api/health.php?key=YOUR_KEY`** to check it worked.

## Drop a PDF, get a project (no typing)

Have a case study as a PDF? Let the site write the `project.md` for you:

1. Create the project folder, e.g. `content/companies/01-ddriven/projects/04-sales-dashboard/`, with a `docs/` folder inside.
2. Drag your PDF into `docs/` (plus `screenshots/` if you have them). **Don't** add a `project.md`.
3. Open `/api/health.php?key=YOUR_KEY` → section **📄 Drop a PDF, get a project** → **Create draft**.
4. The PDF is read in your browser and the text appears in an editor: name, type, year, one-liner, skills, links, and *The problem / What I built / The result*. Fix anything that's off; `[brackets]` mark gaps.
5. **Save draft**: the project goes live with an "auto-generated" tag (you can come back with **Review draft**). Or **Publish** right away: it becomes a normal `project.md`.

For the best results, write the PDF using `templates/case-study-template.md` (labels like `Project name:`, `Year:`, `Summary:`, `Skills:` and headings *The problem / What I built / The result*). Scanned PDFs (pictures of text) can't be read. No AI is used, so there's no cost, and nothing leaves your site.

## Hobby briefs

In a hobby's `item.md`, `note:` is the one-line reason you love it. Any text **below** the second `---` becomes the longer brief shown in the card under the tree when someone taps that hobby.

## Text file format

```md
---
name: Sales Dashboard
type: Power BI dashboard
year: 2026
oneLiner: One sentence: the problem → the outcome.
skills: [Power BI, DAX, Power Query]
links:
  - Live demo | https://example.com
---
## The problem
…

## What I built
…

## The result
…
```

- The top part between `---` lines is `key: value`. Lists use `[a, b, c]` or one `- item` per line.
- Links are written `Label | https://address`.
- Company dates: `start: 2023-04` and `end: Present` (or `end: 2024-02`). **Years of experience is calculated for you.**

## Checking your upload

Open `/api/health.php?key=YOUR_KEY`:
- ✅ found · ⚠️ something missing (no screenshots, no project.md, image too big) · ❌ a typo in a text file, with the line number.
- **Rebuild cache now** forces a refresh if something looks stale.

## Tips

- Screenshots: 1600 px wide JPG/WebP is plenty. Compress at squoosh.app.
- Never put client names, real data or confidential dashboards in screenshots unless you're allowed to — use sanitised or demo versions.
- Don't upload `.php` or other code files to `content/`; they're blocked anyway.

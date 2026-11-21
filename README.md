# Portfolio Dashboard

A dashboard-style personal portfolio with **Spixi**, a pixel-art assistant. Built with **React JS (React 18)** in TypeScript, Vite and Tailwind CSS, plus small PHP 8 scripts, for Hostinger shared hosting. **Content is a folder**: upload files to `public_html/content/` and the site updates with no rebuild.

## Repository layout

```
portfolio/
├── src/                     React app (views, Spixi chat, hobby tree)
├── public/                  copied into the build: .htaccess, tools/pdf-draft.js
├── server/
│   ├── api/                 PHP: content.php, health.php, drafts.php, enquiry.php, chat.php, lib/
│   ├── content.htaccess     becomes public_html/content/.htaccess (no PHP, no listing)
│   └── private/             config.example.php → portfolio-private/config.php on the server
├── content.example/         starter content (your resume details, sample projects, Spixi's answers)
├── templates/
│   ├── Case-Study-Template.docx   Word template for every case study → export as PDF
│   ├── case-study-template.md     the same layout as text, with tips
│   ├── project-folder/            copy-ready project folder: project.md, screenshots/, videos/, docs/
│   └── *.md                       blank profile, company, project, tool, hobby files
├── scripts/                 package.mjs (builds the Hostinger zips), dev-content.mjs, lib/zip.mjs
├── docs/                    ARCHITECTURE · CONTENT-GUIDE · DEPLOYMENT · OWNER-QUESTIONS
└── .github/workflows/       build.yml: builds the zips on every push to main
```

Never in Git (see `.gitignore`): `node_modules/`, `dist/`, `deploy/`, your live `content/`, `config.php`.

## Run locally

```powershell
npm install
```
```powershell
npm run dev
```
Opens http://localhost:5173 using `content.example/` (or `./content/` if you create it). PHP isn't needed locally; enquiries are logged, not emailed.

## Deploy to Hostinger (zip and drag-drop)

```powershell
npm run package
```

This creates `deploy/` with:

| File | Where it goes | When |
|---|---|---|
| `hostinger-1-first-install.zip` | extract **inside** `public_html` | first time only (site + your content) |
| `hostinger-3-portfolio-private.zip` | extract **next to** `public_html` | first time only (then create `config.php`) |
| `hostinger-2-site-update.zip` | extract inside `public_html`, overwrite | every code/design update (contains **no** content) |
| `README-UPLOAD.txt` | — | step-by-step instructions |

Full guide: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Updating projects, images and videos: [docs/CONTENT-GUIDE.md](docs/CONTENT-GUIDE.md).

## Push to GitHub

```powershell
git add -A
```
```powershell
git commit -m "Portfolio dashboard"
```
```powershell
git remote add origin https://github.com/<you>/<repo>.git
```
```powershell
git push -u origin main
```

> **Make the repository private.** `content.example/profile/cv.pdf` is your real resume (with your phone number), and the sample content contains your email.

Every push to `main` runs **Actions → Build Hostinger zips**; download the zips from the run's *Artifacts* section instead of building locally.

## Docs

| Doc | For |
|---|---|
| [portfolio-dashboard-build-spec.md](portfolio-dashboard-build-spec.md) | Original build spec |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How it's built |
| [docs/CONTENT-GUIDE.md](docs/CONTENT-GUIDE.md) | Adding companies, projects, screenshots, videos, PDFs; teaching Spixi |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Hostinger setup and updates |
| [docs/OWNER-QUESTIONS.md](docs/OWNER-QUESTIONS.md) | What's still open |

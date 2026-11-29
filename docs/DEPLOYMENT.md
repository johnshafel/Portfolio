# Deploying to Hostinger

## First-time setup (once)

1. **hPanel → Advanced → PHP Configuration:** set PHP **8.1+**; make sure the **gd** extension is ticked.
2. **hPanel → Emails:** create a mailbox on your domain (e.g. `hello@your-domain.com`). Note its password.
3. **Get the zips**, either way:
   - **Locally:**
     ```powershell
     npm install
     ```
     ```powershell
     npm run package
     ```
   - **From GitHub:** push to `main`, open the repo's **Actions** tab → latest *Build Hostinger zips* run → download **hostinger-zips** under *Artifacts*.

   You get `hostinger-1-first-install.zip`, `hostinger-2-site-update.zip`, `hostinger-3-portfolio-private.zip` and `README-UPLOAD.txt`.
4. **Upload the site** (hPanel → Files → File Manager): open `public_html`, upload `hostinger-1-first-install.zip`, right-click → **Extract** into `public_html` itself, then delete the zip. Hostinger's Extract dialog suggests a new folder named after the zip: clear that name (or type `.`) so the files land directly in `public_html`. Afterwards `public_html` must directly contain `index.html`, `.htaccess`, `api/`, `assets/`, `content/` and `tools/`. Delete Hostinger's placeholder `default.php` if it's there.
   On Hostinger the path looks like `/home/u123456789/domains/your-domain.com/public_html`.
5. **Upload the private folder:** go one level up (the folder that *contains* `public_html`), upload `hostinger-3-portfolio-private.zip` → Extract → delete the zip. In `portfolio-private/`, copy `config.example.php` to `config.php` and fill in a long random `ADMIN_KEY` and your mailbox's SMTP details. `ENQUIRY_TO` is already `avulashafel@gmail.com`.
6. **PHPMailer (recommended for SMTP):** download the PHPMailer release from github.com/PHPMailer/PHPMailer and put its `src/` folder at `public_html/api/lib/PHPMailer/src/`. Without it the site falls back to PHP `mail()`, which often lands in spam.
7. Open `https://your-domain/api/ping.php`: it should show `"ok": true` (no setup needed). Then open `https://your-domain/api/health.php?key=YOUR_ADMIN_KEY`: all server checks should be ✅.
8. Send yourself a test enquiry through Spixi.

## The three zips

| Zip | Contains | Extract in | Use |
|---|---|---|---|
| `hostinger-1-first-install.zip` | site + `api/` + `content/` (from `./content` if you keep one locally, else `content.example/`) | `public_html` | once |
| `hostinger-2-site-update.zip` | site + `api/` + `content/.htaccess` only | `public_html` (overwrite) | every code update |
| `hostinger-3-portfolio-private.zip` | `portfolio-private/config.example.php` + README | folder that contains `public_html` | once |

Never re-upload the first-install zip after you've started editing content on the server: it would put the starter files back.

## Spixi's AI mode (optional)

Without this, Spixi still answers from your FAQ, glossary and portfolio. AI mode only handles questions those don't cover.

1. **API key:** create one at console.anthropic.com (Settings → API keys) and set a monthly spend limit there.
2. **PHP 8.1+** in hPanel (the AI code needs 8.1).
3. **Install the official Anthropic PHP SDK** into the private folder (needs SSH, available on Hostinger Premium/Business plans; hPanel → Advanced → SSH Access):
   ```powershell
   ssh u123456789@your-server -p 65002
   ```
   then on the server:
   ```bash
   cd ~/portfolio-private && composer require anthropic-ai/sdk
   ```
   This creates `portfolio-private/vendor/`, outside the website, where browsers can't reach it.
4. In `portfolio-private/config.php` set `ANTHROPIC_API_KEY`. Optional: `LLM_MODEL` (`claude-opus-5-5` by default; `claude-haiku-5-5` costs far less per answer), `LLM_RATE_HOUR`, `LLM_DAILY_CAP`.
5. Open `/api/health.php?key=…`: both "Spixi AI fallback" rows should be ✅. Then ask Spixi something your FAQ doesn't cover.

Cost guards built in: answers are short (low effort), each visitor gets `LLM_RATE_HOUR` AI answers per hour, and the whole site stops using AI after `LLM_DAILY_CAP` answers a day (Spixi falls back to scripted replies). Visitor questions are not stored on your server.

## Code updates (rare)

```powershell
npm run package
```
Upload `deploy/hostinger-2-site-update.zip` into `public_html` → Extract → overwrite → delete the zip. It never contains content files (only `content/.htaccess`), so your projects, images and videos are safe. You can delete the old `public_html/assets/*.js|css` files first if you like; they're harmless leftovers.

## Content updates (any time)

Upload into `public_html/content/`. Nothing else.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Site shows "Spixi tripped over a cable" | `/api/content.php` failed — open it directly to see the PHP error; check PHP version is 8.x |
| Old content still showing | health.php → **Rebuild cache now** |
| Images load slowly | GD missing (see health.php) or images > 2 MB |
| Enquiry says "saved but not sent" | SMTP details in `config.php` wrong, or PHPMailer not uploaded. Enquiries are still in `portfolio-private/enquiries.csv` |
| "Spixi tripped over a cable" · "api/content.php was not found" or "sent back a web page" | The `api` folder isn't directly in `public_html` (usually extracted into a sub-folder). Move the files up so `public_html/api/content.php` exists, then open `/api/ping.php` |
| 403 on health.php | wrong or empty `ADMIN_KEY` |

## Local testing with real PHP (optional)

Install PHP 8 locally, then from a folder containing `api/` and `content/`:
```powershell
php -S localhost:8080
```
and in another terminal:
```powershell
$env:PHP_DEV_URL = 'http://localhost:8080'; npm run dev
```

# Case study PDF template ("drop a PDF, get a project")

**Easiest: open `Case-Study-Template.docx` (in this folder) in Word or Google Docs**, fill in page 1, delete page 2 (the checklist), and export as **PDF**.

Prefer another tool (Canva, Notion…)? Use the layout below, then export it as PDF.
The website's PDF reader looks for these labels and headings; the closer you follow them, the less you'll need to fix in the draft.

---

**Project name:** Sales Performance Dashboard
**Type:** Power BI dashboard
**Year:** 2026
**Summary:** One sentence: the problem → the outcome.

**The problem**
What was wrong or missing, and for whom? (2–4 sentences)

**What I built**
What you did. Say "contributed to" if it was a team effort. Bullet points are fine.

**The result**
What changed. Only verified numbers or client feedback.

**Skills:** Power BI, DAX, Power Query, SQL

**Links:** Live demo https://example.com

---

## Tips
- Keep each label at the start of its own line (`Project name:`, `Type:`, `Year:`, `Summary:`, `Skills:`, `Links:`).
- Headings it understands: *The problem / Challenge / Background*, *What I built / Solution / Approach / My role*, *The result / Outcome / Impact*.
- Use real text, not a picture or scan of text: the reader can't read images.
- No labels at all? It still works: the biggest text on page 1 becomes the name, and the rest goes into "What I built" for you to tidy up.

## Then
1. Upload the PDF to `content/companies/<company>/projects/<new-project>/docs/` (create the folders in Hostinger File Manager).
2. Add screenshots in `screenshots/` if you have them.
3. Open `/api/health.php?key=…` → **Drop a PDF, get a project** → **Create draft** → check → **Publish**.

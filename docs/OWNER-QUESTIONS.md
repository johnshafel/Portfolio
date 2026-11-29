# Open questions for the owner

Sample content in `content.example/` now follows **your resume (Shafel_A_Power_BI_Developer_Resume.pdf, updated 2026-11-21)**; where the resume and the earlier career brief differed, the resume wins (e.g. Upskill365 is Feb 2024 – Apr 2025). Anything marked `[confirm …]` or `[add …]` still needs your input. Nothing was invented beyond those two documents.

## Resolved by the resume (2026-11-21)
- ✅ Display name **Shafel A** · Bengaluru, India (IST) · B.Tech, Automobile Engineering, Christ University (years hidden on the site, 2026-11-29) · LinkedIn linkedin.com/in/shafel-shiloh
- ✅ Titles, dates and locations for dDriven, Upskill365 and ModakaTech (Camweara)
- ✅ Certifications shown as a detail card; the resume PDF is the "Download Resume" file (`profile/cv.pdf`)
- ✅ The demo "Power BI Product Reports" project was replaced by your real Camweara work: SaaS Product Dashboard, AR Try-On Interfaces, Customized Power BI Dashboards
- ✅ Power BI Service skills (publishing, workspaces, scheduled refresh, gateways, RLS) added to dDriven and to Spixi's answers
- ⚠️ Your **phone number is in the resume PDF**, so anyone who downloads it will see it. It is not shown anywhere else on the site. Upload a version without it if you prefer.
- Still open: verified results for each project, the "within [X] business days" reply time, relocation preference, languages, real screenshots.

## Positioning — decided 2026-11-20: **Hybrid BI + AI**
1. ✅ Lead with BI (the evidence), with AI-assisted tools as the second strand; Spixi is the live proof.
   Applied in `profile/profile.md` (role, tagline, focus, availability) and Spixi's enquiry options via `enquiryNeeds`.
   **To strengthen the AI side:** add at least one AI project card (e.g. Spixi itself, or any agent/automation you've built) with what you built and the result.
2. Final name for the bot (currently **Spixi**). Ship scripted bot first (built) or go to LLM (phase 2)?

## Layout decisions (2026-11-20)
- Sidebar section is **Work Experience** (not Companies); the first stat tile reads "Work experience · N companies".
- **Recent projects** removed from the Overview.
- Each company page shows **Roles & responsibilities** before its projects — please confirm the sample bullets (drafted from your career brief).
- **Hobbies** (renamed from Hobbies playground) is only the tree map: Spixi on the left, tree growing left → right on desktop/tablet; vertical tree on phones. These override spec §5.1, §5.3 and §6.

## Profile
3. Display name exactly as you want it (currently "Shafel").
4. City / time zone, languages.
5. Education wording (degree name, campus).
6. Years of experience: auto-computed from Apr 2022 → **4**. Override?
7. LinkedIn URL and other socials; CV PDF; avatar photo (optional).
8. Reply time for the enquiry confirmation ("within [X] business days").

## Companies & projects
9. Exact titles at **Upskill365** and **Camweara**.
10. Locations (city / remote) for each company.
11. For each project: your exact contribution, users, data sources, and any **verified** outcome (number, client quote, before/after).
12. Sanitised screenshots (4 per project) and walkthrough videos — the current images are placeholders.
13. Is the "Power BI Product Reports" project at Camweara real? (It's there to demo the "missing project.md" fallback.)
14. Power Platform: which products and what did you build? Worth its own project card?

## AI tools & hobbies
15. Your actual AI tools and one line each on how you use them (the six listed are samples).
16. Hobby items: 3 each for AI tools, games, anime, other — with a one-line "why I love it" and optional image.

## Hosting
17. Hostinger plan: PHP version, GD enabled, cron available (for phase 3)?
18. Domain and the mailbox to send enquiries from (SMTP host/port/user).

## Spixi (added 2026-11-21)
- Review `content/spixi/faq.md`: fill the `[...]` placeholders (target roles, location, verified results) and add the questions recruiters and clients actually ask you.
- Review `content/spixi/glossary.md`: are the plain-English meanings how you'd explain them?
- AI mode: **decided 2026-11-21: off, written answers only.** `api/chat.php` stays in the code but does nothing while `ANTHROPIC_API_KEY` is empty. To turn it on later, follow "Spixi's AI mode" in DEPLOYMENT.md.

## From the "Roles, Responsibilities & Project Portfolio" document (added 2026-11-29)

Project text now follows that document. Anything it marked "confirm" or "to validate" is written in careful, general wording, with no invented numbers. Please check:

- **Dates changed to match the document:** Upskill365 is now Apr 2024 – Jun 2025. The resume says Feb 2024 – Apr 2025. Which is correct?
- **Camweara title** is now "UI/UX Designer" (the document's official title). The resume said "UI/UX Designer and Power BI Developer".
- **Projects are now the list you named:** dDriven: Oil & Gas Manufacturing Dashboards, IOCL Demo · Upskill365: Vehicle Management Dashboard, Sales Dashboard Template · Camweara: Camweara Product Dashboard, Website Development, Power BI Dashboards Templates Development. Confirm the tools used for the IOCL Demo (written as Power BI + Apache Superset) and whether naming IOCL publicly is allowed.
- **Results:** only the Oil & Gas dashboards have a stated result (positive client feedback on the blending dashboard). Add a `## The result` section to any project when you have a verified outcome.
- **Images and videos:** projects show "Visuals coming soon" until you add `screenshots/` or `videos/`.

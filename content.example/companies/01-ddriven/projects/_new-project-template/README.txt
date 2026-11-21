NEW PROJECT FOLDER: copy this whole folder, then rename it
==========================================================

1. Copy this folder into:  content/companies/<NN-company>/projects/
2. Rename it with a number for the order, e.g.  04-sales-dashboard
   (lowercase, dashes, no spaces; a leading _ hides it from the site)
3. Fill in the folders below. Delete the README.txt files if you like (they are ignored anyway).

project.md      Title and the three story sections. Fill it in, OR leave it out and put a
                case-study PDF in docs/: then use "Drop a PDF, get a project" on
                /api/health.php?key=... to create it for you.
cover.jpg       Optional card image (16:10 works best). Without it, the first screenshot is used.
screenshots/    01.jpg, 02.jpg, 03.jpg, 04.jpg ... (first 4 shown, the rest under "more").
                JPG/PNG/WebP, under 2 MB each, about 1600 px wide.
videos/         Project videos: .mp4 / .webm files, and/or links.txt with YouTube/Vimeo/Loom links.
docs/           Case study and other PDFs (shown as download buttons). Word files: save as PDF first.

After uploading, open /api/health.php?key=YOUR_KEY to check everything was picked up.

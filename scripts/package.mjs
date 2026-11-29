// npm run package → deploy/ with everything Hostinger needs, as folders AND ready-to-upload zips.
//
//   deploy/hostinger-1-first-install.zip     site + api + your content   → extract inside public_html (first time only)
//   deploy/hostinger-2-site-update.zip       site + api, NO content      → extract inside public_html (every code update)
//   deploy/hostinger-3-portfolio-private.zip config template            → extract next to public_html (first time only)
//   deploy/public_html/, deploy/portfolio-private/   the same, unzipped (for FTP / GitHub deploys)
//
// Content comes from ./content if you keep your real content locally, otherwise ./content.example.
// The site-update zip never contains content files, so it can't overwrite your uploads.
import fs from 'node:fs';
import path from 'node:path';
import { listFiles, writeZip } from './lib/zip.mjs';

if (!fs.existsSync('dist/index.html')) {
  console.error('dist/ is missing: run "npm run build" first (or use "npm run package", which builds).');
  process.exit(1);
}

const OUT = 'deploy';
fs.rmSync(OUT, { recursive: true, force: true });

// 1) public_html (code only)
const pub = path.join(OUT, 'public_html');
fs.cpSync('dist', pub, { recursive: true });
fs.cpSync('server/api', path.join(pub, 'api'), { recursive: true });
fs.mkdirSync(path.join(pub, 'content'), { recursive: true });
fs.copyFileSync('server/content.htaccess', path.join(pub, 'content', '.htaccess'));

// 2) portfolio-private (outside public_html)
const priv = path.join(OUT, 'portfolio-private');
fs.mkdirSync(priv, { recursive: true });
fs.copyFileSync('server/private/config.example.php', path.join(priv, 'config.example.php'));
fs.writeFileSync(
  path.join(priv, 'README.txt'),
  [
    'PORTFOLIO-PRIVATE: keep this folder NEXT TO public_html, never inside it.',
    '',
    '1. Copy config.example.php to config.php (same folder).',
    '2. Edit config.php: ADMIN_KEY (long random text), and your Hostinger mailbox SMTP details for enquiries.',
    '3. The site creates cache/ and enquiries.csv here by itself.',
    '',
    'Hostinger paths look like:  /home/u123456789/domains/your-domain.com/public_html',
    '                     so:    /home/u123456789/domains/your-domain.com/portfolio-private',
    '',
  ].join('\n'),
);

// 3) Content for the first install
const contentSrc = fs.existsSync('content') ? 'content' : 'content.example';
const skipContent = (rel, name) => name === '.cache' || name === '.DS_Store' || name === 'Thumbs.db' || name.startsWith('_tmp');
const contentFiles = listFiles(contentSrc, 'content', skipContent);

// 4) Zips (entries sit at the zip root so "Extract" inside public_html puts them in place)
const codeFiles = listFiles(pub);
const z1 = writeZip(path.join(OUT, 'hostinger-1-first-install.zip'), [
  ...codeFiles.filter((f) => !f.rel.startsWith('content/')),
  { abs: path.join(pub, 'content', '.htaccess'), rel: 'content/.htaccess' },
  ...contentFiles,
]);
const z2 = writeZip(path.join(OUT, 'hostinger-2-site-update.zip'), codeFiles);
const z3 = writeZip(path.join(OUT, 'hostinger-3-portfolio-private.zip'), listFiles(priv, 'portfolio-private'));

fs.writeFileSync(
  path.join(OUT, 'README-UPLOAD.txt'),
  [
    'UPLOADING TO HOSTINGER (hPanel → Files → File Manager)',
    '=====================================================',
    '',
    'FIRST TIME',
    '  1. Open public_html. Delete the Hostinger placeholder files there (default.php / index.php), if any.',
    '     Upload hostinger-1-first-install.zip, right-click it → Extract. When it asks for a folder, extract into public_html ITSELF:',
    '     clear the folder name (or type a single dot) so it does NOT create public_html/hostinger-1-first-install/. Then delete the zip.',
    '     Check: public_html must now directly contain index.html, .htaccess and the folders api, assets, content, tools.',
    '     If you see a folder named hostinger-1-first-install inside public_html, open it, select everything, Move it up into public_html.',
    '  2. Go one level up (the folder that contains public_html). Upload hostinger-3-portfolio-private.zip → Extract → delete the zip.',
    '     In portfolio-private/, copy config.example.php to config.php and fill it in (see README.txt there).',
    '  3. hPanel → Advanced → PHP Configuration: PHP 8.1 or newer, "gd" extension on.',
    '  4. Visit https://your-domain/api/ping.php : it should show "ok": true. If it shows the home page or "not found", the api folder is in the wrong place (see step 1).',
    '  5. Visit https://your-domain/api/health.php?key=YOUR_ADMIN_KEY : everything should be green.',
    '',
    'CODE UPDATES (after a new design/feature build)',
    '  Upload hostinger-2-site-update.zip into public_html → Extract into public_html itself (same as step 1) → choose "overwrite" → delete the zip.',
    '  It contains NO content files, so your projects, images and videos are untouched.',
    '',
    'CONTENT UPDATES (any time)',
    '  Don\'t use these zips. Upload files straight into public_html/content/ (see docs/CONTENT-GUIDE.md).',
    '  New project? Copy content/companies/01-ddriven/projects/_new-project-template, rename it, fill it in.',
    '',
    `Built ${new Date().toISOString()} · content from ./${contentSrc}`,
    '',
  ].join('\n'),
);

const mb = (b) => (b / 1048576).toFixed(1) + ' MB';
console.log(`deploy/ ready (content from ./${contentSrc}):`);
console.log(`  hostinger-1-first-install.zip     ${z1.files} files, ${mb(z1.bytes)}`);
console.log(`  hostinger-2-site-update.zip       ${z2.files} files, ${mb(z2.bytes)}`);
console.log(`  hostinger-3-portfolio-private.zip ${z3.files} files, ${mb(z3.bytes)}`);
console.log('  README-UPLOAD.txt explains where each one goes.');

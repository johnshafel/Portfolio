<?php
declare(strict_types=1);

/**
 * "Drop a PDF, get a project": save or publish a project draft (admin only, used by health.php).
 *
 * POST JSON {key, folder, markdown, action:'save'|'publish'|'load'}
 *   folder   = project folder under content/, e.g. "companies/01-ddriven/projects/04-new-project"
 *   save     → writes <folder>/project.draft.md   (shown on the site with an "auto-generated" tag)
 *   publish  → saves the markdown as <folder>/project.md and removes the draft
 *   load     → returns the current draft text
 * → {ok:true, ...} | {ok:false, error}
 */
require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/frontmatter.php';

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['ok' => false, 'error' => 'Use POST.'], 405);
    exit;
}
$in = json_decode((string) file_get_contents('php://input', false, null, 0, 60000), true);
if (!is_array($in) || !admin_key_ok(isset($in['key']) ? (string) $in['key'] : null)) {
    json_out(['ok' => false, 'error' => 'Wrong or missing admin key.'], 403);
    exit;
}

$folder = trim(str_replace('\\', '/', (string) ($in['folder'] ?? '')), '/');
if (!preg_match('#^companies/[^/]+/projects/[^/]+$#', $folder) || str_contains($folder, '..')) {
    json_out(['ok' => false, 'error' => 'That is not a project folder.'], 422);
    exit;
}
$abs = realpath(CONTENT_DIR . '/' . $folder);
$root = realpath(CONTENT_DIR);
if ($abs === false || $root === false || !is_dir($abs) || is_link(CONTENT_DIR . '/' . $folder) || strpos($abs, $root . DIRECTORY_SEPARATOR) !== 0) {
    json_out(['ok' => false, 'error' => 'Project folder not found.'], 404);
    exit;
}

$draft = $abs . DIRECTORY_SEPARATOR . 'project.draft.md';
$final = $abs . DIRECTORY_SEPARATOR . 'project.md';
$action = (string) ($in['action'] ?? 'save');

if ($action === 'load') {
    json_out(['ok' => true, 'markdown' => is_file($draft) ? (string) file_get_contents($draft) : '']);
    exit;
}

$md = str_replace("\r\n", "\n", (string) ($in['markdown'] ?? ''));
if (trim($md) === '' || strlen($md) > 50000) {
    json_out(['ok' => false, 'error' => 'The draft is empty or too long.'], 422);
    exit;
}
// Must parse as a project file: front matter with at least a name.
$parsed = fm_parse($md);
if (trim((string) ($parsed['data']['name'] ?? '')) === '') {
    json_out(['ok' => false, 'error' => 'Add a "name:" line at the top before saving.'], 422);
    exit;
}
$problems = array_map(fn($e) => "Line {$e[0]}: {$e[1]}", $parsed['errors']);

if ($action === 'publish') {
    if (is_file($final)) {
        json_out(['ok' => false, 'error' => 'This project already has a project.md. Edit that file instead, or rename it first.'], 409);
        exit;
    }
    if (file_put_contents($final, $md, LOCK_EX) === false) {
        json_out(['ok' => false, 'error' => 'Could not write project.md (check folder permissions).'], 500);
        exit;
    }
    if (is_file($draft)) @unlink($draft);
    json_out(['ok' => true, 'published' => true, 'warnings' => $problems]);
    exit;
}

if (is_file($final)) {
    json_out(['ok' => false, 'error' => 'This project already has a project.md, so a draft would never show.'], 409);
    exit;
}
if (file_put_contents($draft, $md, LOCK_EX) === false) {
    json_out(['ok' => false, 'error' => 'Could not write the draft (check folder permissions).'], 500);
    exit;
}
json_out(['ok' => true, 'saved' => true, 'warnings' => $problems]);

<?php
declare(strict_types=1);

/**
 * GET /api/health.php?key=ADMIN_KEY — "did my upload work?" checklist for the owner.
 * POST rebuild=1 (with key) forces a cache rebuild.
 */
require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/scanner.php';

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
header('Content-Type: text/html; charset=utf-8');

$key = $_GET['key'] ?? $_POST['key'] ?? null;
if (!admin_key_ok($key)) {
    http_response_code(403);
    echo '<!doctype html><meta charset="utf-8"><title>Content check</title><body style="font:16px system-ui;padding:40px">'
       . '<h1>Content check</h1><p>Add <code>?key=YOUR_ADMIN_KEY</code> to the address. The key is <code>ADMIN_KEY</code> in <code>portfolio-private/config.php</code>.</p>';
    exit;
}

$rebuilt = false;
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['rebuild'])) {
    @unlink(cache_dir() . '/content.json');
    $rebuilt = true;
}

@set_time_limit(120);
$scanner = new Scanner(CONTENT_DIR);
$data = $scanner->build();
$fingerprint = Scanner::fingerprint(CONTENT_DIR);
file_put_contents(cache_dir() . '/content.json', json_encode([
    'fingerprint' => $fingerprint,
    'json' => json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
    'issues' => $scanner->issues,
]), LOCK_EX);

$groups = ['error' => [], 'warn' => [], 'ok' => []];
foreach ($scanner->issues as $i) $groups[$i['level']][] = $i;

$env = [
    ['PHP version ' . PHP_VERSION, version_compare(PHP_VERSION, '8.0', '>=')],
    ['GD image library (thumbnails)', function_exists('imagecreatetruecolor')],
    ['Private folder found (portfolio-private/)', PRIVATE_DIR !== ''],
    ['SMTP configured for enquiries', (string) cfg('SMTP_HOST') !== '' && (string) cfg('SMTP_USER') !== ''],
    ['PHPMailer installed (api/lib/PHPMailer/)', is_file(__DIR__ . '/lib/PHPMailer/src/PHPMailer.php')],
    ['Spixi AI fallback: API key set (optional)', (string) cfg('ANTHROPIC_API_KEY') !== ''],
    ['Spixi AI fallback: Anthropic PHP SDK installed in portfolio-private/vendor (optional)', PRIVATE_DIR !== '' && is_file(PRIVATE_DIR . '/vendor/autoload.php')],
    ['PHP 8.1 or newer (needed for the AI fallback)', version_compare(PHP_VERSION, '8.1', '>=')],
];

$h = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');

/* "Drop a PDF, get a project": project folders with a PDF but no project.md */
$pdfProjects = [];
$visible = fn($n) => $n !== '' && $n[0] !== '.' && $n[0] !== '_';
$enc = fn($rel) => '/content/' . implode('/', array_map('rawurlencode', explode('/', $rel)));
foreach (is_dir(CONTENT_DIR . '/companies') ? (scandir(CONTENT_DIR . '/companies') ?: []) : [] as $co) {
    if (!$visible($co) || !is_dir(CONTENT_DIR . "/companies/$co/projects")) continue;
    foreach (scandir(CONTENT_DIR . "/companies/$co/projects") ?: [] as $pr) {
        $rel = "companies/$co/projects/$pr";
        $abs = CONTENT_DIR . '/' . $rel;
        if (!$visible($pr) || !is_dir($abs) || is_link($abs) || is_file("$abs/project.md")) continue;
        $pdfs = [];
        foreach (['docs/', ''] as $sub) {
            foreach (is_dir("$abs/$sub") ? (scandir("$abs/$sub") ?: []) : [] as $f) {
                if ($visible($f) && preg_match('/\.pdf$/i', $f)) $pdfs[] = ['name' => $f, 'url' => $enc("$rel/$sub$f")];
            }
        }
        $hasDraft = is_file("$abs/project.draft.md");
        if ($pdfs || $hasDraft) $pdfProjects[] = ['folder' => $rel, 'company' => $co, 'project' => $pr, 'pdfs' => $pdfs, 'draft' => $hasDraft];
    }
}
$counts = sprintf('%d companies · %d projects · %d AI tools · %d hobby branches',
    count($data['companies']),
    array_sum(array_map(fn($c) => count($c['projects']), $data['companies'])),
    count($data['aiTools']),
    count($data['hobbies'])
);
?>
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Content check</title>
<style>
  html,body,*{scrollbar-width:none!important;-ms-overflow-style:none!important}
  *::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}
  body{font:15px/1.5 system-ui,sans-serif;background:#F3F2EE;color:#1B1A2E;margin:0;padding:24px}
  main{max-width:860px;margin:auto}
  h1{margin:0 0 4px} .muted{color:#55536A}
  section{background:#fff;border:1px solid #E4E1D8;border-radius:18px;padding:18px 20px;margin:16px 0}
  li{margin:6px 0;list-style:none} ul{padding:0;margin:0}
  code{background:#F0EEFC;padding:1px 6px;border-radius:6px;font-size:13px}
  button{font:inherit;background:#1B1A2E;color:#fff;border:0;border-radius:12px;padding:10px 16px;cursor:pointer;box-shadow:4px 4px 0 #6C5CE7}
  .bad{color:#B42318} .warn{color:#8A5A00} .good{color:#1F7A52}
  .pdf-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:space-between;border-top:1px solid #EEEBE3;padding:12px 0}
  .pdf-row:first-of-type{border-top:0}
  .btn-light{background:#fff;color:#1B1A2E;box-shadow:none;border:1.5px solid #1B1A2E}
  textarea{width:100%;box-sizing:border-box;min-height:360px;font:13px/1.5 ui-monospace,Consolas,monospace;border:1.5px solid #D9D5CA;border-radius:12px;padding:12px}
  #draft-editor{display:none} #draft-status{min-height:1.5em}
</style></head><body><main>
<h1>Content check</h1>
<p class="muted"><?= $h($counts) ?><?= $rebuilt ? ' · <strong>cache rebuilt</strong>' : '' ?></p>
<form method="post"><input type="hidden" name="key" value="<?= $h($key) ?>"><button name="rebuild" value="1">Rebuild cache now</button></form>

<section><h2>Server</h2><ul>
<?php foreach ($env as [$label, $ok]): ?>
  <li class="<?= $ok ? 'good' : 'warn' ?>"><?= $ok ? '✅' : '⚠️' ?> <?= $h($label) ?></li>
<?php endforeach; ?>
</ul></section>

<section id="pdf-projects"><h2>📄 Drop a PDF, get a project (<?= count($pdfProjects) ?>)</h2>
<p class="muted">Put a case-study PDF in a project folder's <code>docs/</code> (no <code>project.md</code> yet). It shows up here: click <strong>Create draft</strong>, check the text, then <strong>Save draft</strong> (shows on the site with an "auto-generated" tag) or <strong>Publish</strong>.</p>
<?php if (!$pdfProjects): ?><p class="good">No projects waiting. Everything has a project.md.</p><?php endif; ?>
<?php foreach ($pdfProjects as $i => $p): ?>
  <div class="pdf-row">
    <div><strong><?= $h($p['project']) ?></strong> <span class="muted">· <?= $h($p['company']) ?></span><br>
      <span class="muted"><?= $p['draft'] ? '📝 Draft saved, not published yet' : '📄 ' . $h(implode(', ', array_column($p['pdfs'], 'name'))) ?></span></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <?php if ($p['draft']): ?><button type="button" class="btn-light" data-load="<?= $i ?>">Review draft</button><?php endif; ?>
      <?php foreach ($p['pdfs'] as $j => $pdf): ?><button type="button" data-make="<?= $i ?>" data-pdf="<?= $j ?>"><?= $p['draft'] ? 'Re-create' : 'Create draft' ?><?= count($p['pdfs']) > 1 ? ' from ' . $h($pdf['name']) : '' ?></button><?php endforeach; ?>
    </div>
  </div>
<?php endforeach; ?>
<div id="draft-editor">
  <h3 id="draft-title" style="margin:16px 0 8px"></h3>
  <p class="muted" style="margin:0 0 8px">Fix anything the PDF reader got wrong. Text in [brackets] is a gap to fill. Format help: templates/project.md.</p>
  <textarea id="draft-text" spellcheck="true"></textarea>
  <p id="draft-status" class="muted" aria-live="polite"></p>
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <button type="button" id="draft-save" class="btn-light">Save draft</button>
    <button type="button" id="draft-publish">Publish</button>
  </div>
</div>
</section>

<section><h2>❌ Problems to fix (<?= count($groups['error']) ?>)</h2>
<?php if (!$groups['error']): ?><p class="good">None — nice.</p><?php endif; ?>
<ul><?php foreach ($groups['error'] as $i): ?><li class="bad">❌ <code><?= $h($i['where']) ?></code> <?= $h($i['message']) ?></li><?php endforeach; ?></ul></section>

<section><h2>⚠️ Worth a look (<?= count($groups['warn']) ?>)</h2>
<?php if (!$groups['warn']): ?><p class="good">Nothing missing.</p><?php endif; ?>
<ul><?php foreach ($groups['warn'] as $i): ?><li class="warn">⚠️ <code><?= $h($i['where']) ?></code> <?= $h($i['message']) ?></li><?php endforeach; ?></ul></section>

<section><h2>✅ Found</h2><ul>
<?php foreach ($groups['ok'] as $i): ?><li class="good">✅ <?= $h($i['message']) ?></li><?php endforeach; ?>
<?php foreach ($data['aiTools'] as $t): ?><li class="good">✅ AI tool: <?= $h($t['name']) ?></li><?php endforeach; ?>
<?php foreach ($data['hobbies'] as $b): ?><li class="good">✅ Hobby branch: <?= $h($b['label']) ?> (<?= count($b['items']) ?> items)</li><?php endforeach; ?>
</ul></section>
<p class="muted">Generated <?= $h($data['generatedAt']) ?>. Changes appear on the site on the next page load.</p>
</main>
<script src="/tools/pdf-draft.js"></script>
<script>
(() => {
  const KEY = <?= json_encode((string) $key, JSON_HEX_TAG | JSON_HEX_AMP) ?>;
  const PROJECTS = <?= json_encode($pdfProjects, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) ?>;
  const $ = (id) => document.getElementById(id);
  let current = null;

  const status = (msg, cls = 'muted') => { $('draft-status').className = cls; $('draft-status').textContent = msg; };
  const open = (p, text) => {
    current = p;
    $('draft-editor').style.display = 'block';
    $('draft-title').textContent = p.project;
    $('draft-text').value = text;
    $('draft-editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const post = async (body) => {
    const r = await fetch('/api/drafts.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: KEY, ...body }) });
    return r.json().catch(() => ({ ok: false, error: 'Unexpected server reply.' }));
  };

  document.querySelectorAll('[data-make]').forEach((b) => b.addEventListener('click', async () => {
    const p = PROJECTS[+b.dataset.make], pdf = p.pdfs[+b.dataset.pdf];
    open(p, '');
    status('Reading ' + pdf.name + '…');
    try {
      const lines = await PdfDraft.extract(pdf.url);
      if (!lines.length) { status('No text found in this PDF (is it a scanned image?). Write the project.md by hand instead.', 'bad'); return; }
      $('draft-text').value = PdfDraft.toProject(lines, { fileName: pdf.name });
      status('Draft ready. Check it, then save or publish.', 'good');
    } catch (e) { status(e.message || 'Could not read that PDF.', 'bad'); }
  }));

  document.querySelectorAll('[data-load]').forEach((b) => b.addEventListener('click', async () => {
    const p = PROJECTS[+b.dataset.load];
    open(p, '');
    const j = await post({ folder: p.folder, action: 'load' });
    if (j.ok) { $('draft-text').value = j.markdown; status('Loaded the saved draft.'); } else status(j.error, 'bad');
  }));

  const save = async (action) => {
    if (!current) return;
    if (action === 'publish' && !confirm('Publish this project on the site?')) return;
    status(action === 'publish' ? 'Publishing…' : 'Saving…');
    const j = await post({ folder: current.folder, markdown: $('draft-text').value, action });
    if (!j.ok) return status(j.error, 'bad');
    const warn = (j.warnings || []).length ? ' Note: ' + j.warnings.join('; ') : '';
    status((action === 'publish' ? 'Published! It is live on the site now.' : 'Draft saved. It shows on the site with an "auto-generated" tag.') + warn, 'good');
  };
  $('draft-save').addEventListener('click', () => save('save'));
  $('draft-publish').addEventListener('click', () => save('publish'));
})();
</script>
</body></html>

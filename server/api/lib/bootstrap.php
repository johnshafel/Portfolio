<?php
declare(strict_types=1);

/**
 * Shared setup for every API script.
 * Paths:  public_html/api/lib/bootstrap.php
 *         public_html/content/            (owner uploads)
 *         ../portfolio-private/config.php (outside public_html)
 */

define('PUBLIC_ROOT', dirname(__DIR__, 2));                 // public_html
define('CONTENT_DIR', PUBLIC_ROOT . DIRECTORY_SEPARATOR . 'content');
define('CONTENT_URL', '/content');

$privateCandidates = [
    getenv('PORTFOLIO_PRIVATE') ?: '',
    dirname(PUBLIC_ROOT) . DIRECTORY_SEPARATOR . 'portfolio-private',
];
$privateDir = '';
foreach ($privateCandidates as $c) {
    if ($c !== '' && is_dir($c)) { $privateDir = $c; break; }
}
define('PRIVATE_DIR', $privateDir);

$config = [];
if (PRIVATE_DIR !== '' && is_file(PRIVATE_DIR . '/config.php')) {
    $loaded = require PRIVATE_DIR . '/config.php';
    if (is_array($loaded)) $config = $loaded;
}
$GLOBALS['PORTFOLIO_CONFIG'] = $config + [
    'ENQUIRY_TO'      => 'avulashafel@gmail.com',
    'ADMIN_KEY'       => '',
    'SMTP_HOST'       => '',
    'SMTP_PORT'       => 465,
    'SMTP_SECURE'     => 'ssl',
    'SMTP_USER'       => '',
    'SMTP_PASS'       => '',
    'MAIL_FROM'       => '',
    'MAIL_FROM_NAME'  => 'Portfolio · Pixie',
    'RATE_LIMIT_HOUR' => 5,
];

function cfg(string $key)
{
    return $GLOBALS['PORTFOLIO_CONFIG'][$key] ?? null;
}

/** Writable cache dir: portfolio-private/cache if available, else content/.cache */
function cache_dir(): string
{
    $dir = PRIVATE_DIR !== '' ? PRIVATE_DIR . '/cache' : CONTENT_DIR . '/.cache';
    if (!is_dir($dir)) @mkdir($dir, 0755, true);
    return $dir;
}

function thumbs_dir(): string
{
    $dir = CONTENT_DIR . '/.cache/thumbs';
    if (!is_dir($dir)) @mkdir($dir, 0755, true);
    return $dir;
}

function admin_key_ok(?string $given): bool
{
    $key = (string) cfg('ADMIN_KEY');
    return $key !== '' && $given !== null && hash_equals($key, $given);
}

function json_out(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
}

function client_ip(): string
{
    return (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
}

<?php
declare(strict_types=1);

/**
 * GET /api/content.php
 * Scans content/ and returns the site JSON. Rebuilds only when the folder fingerprint changes.
 * ?refresh=1&key=ADMIN_KEY forces a rebuild.
 */
require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/scanner.php';

header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');

$fingerprint = Scanner::fingerprint(CONTENT_DIR);
$etag = '"' . $fingerprint . '"';
$force = isset($_GET['refresh']) && admin_key_ok($_GET['key'] ?? null);

if (!$force && trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $etag) {
    header('ETag: ' . $etag);
    http_response_code(304);
    exit;
}

$cacheFile = cache_dir() . '/content.json';
$cached = (!$force && is_file($cacheFile)) ? json_decode((string) file_get_contents($cacheFile), true) : null;

if (is_array($cached) && ($cached['fingerprint'] ?? '') === $fingerprint) {
    $json = $cached['json'];
} else {
    @set_time_limit(120);
    $scanner = new Scanner(CONTENT_DIR);
    $data = $scanner->build();
    $json = json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    // Thumbnail generation writes into content/.cache, which is excluded from the fingerprint.
    @file_put_contents($cacheFile, json_encode(['fingerprint' => $fingerprint, 'json' => $json, 'issues' => $scanner->issues]), LOCK_EX);
}

header('Content-Type: application/json; charset=utf-8');
header('ETag: ' . $etag);
echo $json;

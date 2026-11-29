<?php
/**
 * GET /api/ping.php: quick "is PHP working?" check. Needs no config and reads no content.
 * Open it in a browser after uploading: you should see {"ok":true,...}.
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$root = dirname(__DIR__);
echo json_encode([
    'ok' => version_compare(PHP_VERSION, '8.1.0', '>='),
    'php' => PHP_VERSION,
    'needs' => 'PHP 8.1 or newer',
    'contentFolder' => is_dir($root . '/content'),
    'privateFolder' => is_dir(dirname($root) . '/portfolio-private'),
    'gd' => extension_loaded('gd'),
], JSON_PRETTY_PRINT);

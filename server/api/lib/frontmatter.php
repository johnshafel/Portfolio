<?php
declare(strict_types=1);

/**
 * Tiny front-matter parser.
 *   ---
 *   key: value
 *   list: [a, b, "c, d"]
 *   links:
 *     - Label | https://example.com
 *   ---
 *   ## Section
 *   body…
 *
 * Returns ['data' => [...], 'body' => string, 'sections' => [lowercased heading => text], 'errors' => [[line, msg]]]
 * Never throws: bad lines are skipped and reported.
 */
function fm_parse(string $text): array
{
    $text = str_replace(["\r\n", "\r"], "\n", $text);
    $text = preg_replace('/^\xEF\xBB\xBF/', '', $text) ?? $text; // strip BOM
    $data = [];
    $errors = [];
    $body = $text;

    if (preg_match('/^---[ \t]*\n(.*?)\n---[ \t]*(\n|$)(.*)$/s', $text, $m)) {
        $body = $m[3];
        $lines = explode("\n", $m[1]);
        $currentListKey = null;
        foreach ($lines as $i => $raw) {
            $lineNo = $i + 2; // +1 for 1-based, +1 for opening ---
            $line = rtrim($raw);
            if (trim($line) === '' || preg_match('/^\s*#/', $line)) continue;

            if (preg_match('/^\s*-\s+(.*)$/', $line, $lm)) {
                if ($currentListKey === null) {
                    $errors[] = [$lineNo, 'List item "' . trim($lm[1]) . '" has no key above it'];
                    continue;
                }
                $data[$currentListKey][] = fm_scalar($lm[1]);
                continue;
            }

            if (preg_match('/^([A-Za-z][\w-]*)\s*:\s*(.*)$/', $line, $km)) {
                $key = $km[1];
                $val = trim($km[2]);
                if ($val === '') {
                    $data[$key] = [];
                    $currentListKey = $key;
                    continue;
                }
                $currentListKey = null;
                if ($val[0] === '[') {
                    if (substr($val, -1) !== ']') {
                        $errors[] = [$lineNo, "List for \"$key\" is missing a closing ]"];
                        continue;
                    }
                    $data[$key] = fm_inline_list(substr($val, 1, -1));
                } else {
                    $data[$key] = fm_scalar($val);
                }
                continue;
            }
            $errors[] = [$lineNo, 'Could not read line: "' . trim($line) . '" (expected "key: value")'];
        }
    } elseif (preg_match('/^---/', $text)) {
        $errors[] = [1, 'Front matter starts with --- but is never closed with a second ---'];
    }

    return [
        'data'     => $data,
        'body'     => trim($body),
        'sections' => fm_sections($body),
        'errors'   => $errors,
    ];
}

function fm_scalar(string $v): string
{
    $v = trim($v);
    if (strlen($v) >= 2 && (($v[0] === '"' && substr($v, -1) === '"') || ($v[0] === "'" && substr($v, -1) === "'"))) {
        return substr($v, 1, -1);
    }
    return $v;
}

function fm_inline_list(string $inner): array
{
    $out = [];
    $buf = '';
    $quote = null;
    $len = strlen($inner);
    for ($i = 0; $i < $len; $i++) {
        $ch = $inner[$i];
        if ($quote !== null) {
            if ($ch === $quote) $quote = null; else $buf .= $ch;
        } elseif ($ch === '"' || $ch === "'") {
            $quote = $ch;
        } elseif ($ch === ',') {
            if (trim($buf) !== '') $out[] = trim($buf);
            $buf = '';
        } else {
            $buf .= $ch;
        }
    }
    if (trim($buf) !== '') $out[] = trim($buf);
    return $out;
}

/** Split body on "## Heading" lines → [lowercase heading => text]. Text before the first heading is key "". */
function fm_sections(string $body): array
{
    $sections = [];
    $current = '';
    $buf = [];
    foreach (explode("\n", $body) as $line) {
        if (preg_match('/^#{1,3}\s+(.+?)\s*#*\s*$/', $line, $m)) {
            $sections[$current] = trim(implode("\n", $buf));
            $current = strtolower(trim($m[1]));
            $buf = [];
        } else {
            $buf[] = $line;
        }
    }
    $sections[$current] = trim(implode("\n", $buf));
    return array_filter($sections, fn($t) => $t !== '');
}

/** "Label | https://url" → ['label','href']; bare URL → host as label. */
function fm_link(string $s): ?array
{
    $parts = array_map('trim', explode('|', $s, 2));
    if (count($parts) === 2) {
        [$label, $href] = $parts;
    } else {
        $href = $parts[0];
        $label = parse_url($href, PHP_URL_HOST) ?: $href;
    }
    if (!preg_match('#^(https?://|mailto:)#i', $href)) return null;
    return ['label' => $label, 'href' => $href];
}

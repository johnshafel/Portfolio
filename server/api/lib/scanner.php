<?php
declare(strict_types=1);

require_once __DIR__ . '/frontmatter.php';
require_once __DIR__ . '/thumbs.php';

/**
 * Walks content/ and builds the JSON the frontend renders (shape: src/types.ts).
 * Collects human-readable issues for health.php.
 */
final class Scanner
{
    const IMG = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'];
    const VID = ['mp4', 'webm'];
    const BIG_IMAGE = 2 * 1024 * 1024;
    const PALETTE = ['#6C5CE7', '#D4532F', '#1F8A66', '#C93274', '#2D7FF9', '#B7791F', '#0F766E', '#7C3AED'];
    const BRANCH_COLORS = ['ai-tools' => '#6C5CE7', 'games' => '#D4532F', 'anime' => '#C93274', 'other-hobbies' => '#1F8A66'];

    /** @var array<int, array{level:string, where:string, message:string}> */
    public array $issues = [];
    private string $root;
    private bool $thumbs;

    public function __construct(string $root, bool $thumbs = true)
    {
        $this->root = rtrim((string) realpath($root), DIRECTORY_SEPARATOR);
        $this->thumbs = $thumbs;
    }

    /* ───────────── fingerprint ───────────── */

    public static function fingerprint(string $root): string
    {
        $h = hash_init('md5');
        if (!is_dir($root)) return md5('empty');
        $it = new RecursiveIteratorIterator(
            new RecursiveCallbackFilterIterator(
                new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS),
                fn(SplFileInfo $f) => !$f->isLink() && $f->getFilename() !== '.cache'
            ),
            RecursiveIteratorIterator::SELF_FIRST
        );
        $rows = [];
        foreach ($it as $f) {
            /** @var SplFileInfo $f */
            $rows[] = substr($f->getPathname(), strlen($root)) . '|' . $f->getMTime() . '|' . ($f->isFile() ? $f->getSize() : 'd');
        }
        sort($rows);
        hash_update($h, implode("\n", $rows));
        hash_update($h, 'v3'); // bump when the JSON shape changes
        return hash_final($h);
    }

    /* ───────────── main ───────────── */

    public function build(): array
    {
        if ($this->root === '' || !is_dir($this->root)) {
            $this->issue('error', 'content/', 'The content folder is missing.');
            $this->root = '';
        }
        $profile   = $this->profile();
        $companies = $this->companies();
        $aiTools   = $this->aiTools();
        $hobbies   = $this->hobbies();
        $spixi     = $this->spixi();

        $years = $profile['yearsExperience'];
        if ($years === null) {
            $earliest = null;
            foreach ($companies as $c) {
                $t = self::dateToTs($c['start']);
                if ($t !== null && ($earliest === null || $t < $earliest)) $earliest = $t;
            }
            $years = $earliest ? max(0, (int) floor((time() - $earliest) / (365.25 * 86400))) : 0;
            $profile['yearsExperience'] = $years;
        }
        if ($profile['currentRole'] === '' && $companies) {
            foreach ($companies as $c) {
                if (strcasecmp($c['end'], 'Present') === 0) { $profile['currentRole'] = trim($c['role'] . ' at ' . $c['name']); break; }
            }
        }

        return [
            'profile'     => $profile,
            'companies'   => $companies,
            'aiTools'     => $aiTools,
            'hobbies'     => $hobbies,
            'spixi'       => $spixi,
            'stats'       => ['companies' => count($companies), 'yearsExperience' => $years],
            'generatedAt' => gmdate('c'),
            'issueCount'  => count(array_filter($this->issues, fn($i) => $i['level'] !== 'ok')),
        ];
    }

    /* ───────────── sections ───────────── */

    private function profile(): array
    {
        $dir = $this->path('profile');
        $md = $dir ? $this->readMd($dir . '/profile.md', 'profile/profile.md') : null;
        if (!$md) $this->issue('warn', 'profile/', 'No profile.md found — name, role and tagline will be blank.');
        $d = $md['data'] ?? [];
        $known = ['name', 'role', 'tagline', 'yearsExperience', 'currentRole', 'basedIn', 'focus', 'education', 'availability', 'email', 'socials', 'accent', 'enquiryNeeds', 'certifications', 'resumeFileName'];
        $extra = [];
        foreach ($d as $k => $v) {
            if (!in_array($k, $known, true) && is_string($v) && $v !== '') {
                $extra[] = ['label' => self::labelize($k), 'value' => $v];
            }
        }
        $socials = [];
        foreach ((array) ($d['socials'] ?? []) as $s) {
            $l = fm_link((string) $s);
            if ($l) $socials[] = $l; else $this->issue('warn', 'profile/profile.md', "Social link \"$s\" should look like: LinkedIn | https://…");
        }
        $avatar = $dir ? $this->firstFile($dir, self::IMG, 'avatar') : null;
        $cv = null;
        if ($dir) {
            foreach ($this->entries($dir) as $e) {
                if (!$e['dir'] && $e['ext'] === 'pdf') { $cv = $this->url($e['abs']); break; }
            }
        }
        $years = isset($d['yearsExperience']) && is_numeric($d['yearsExperience']) ? (int) $d['yearsExperience'] : null;
        $accent = (string) ($d['accent'] ?? '');

        // Certifications: "Name | Issuer | Date" per list item
        $certs = [];
        foreach (self::list($d['certifications'] ?? []) as $c) {
            $p = array_map('trim', explode('|', $c));
            $certs[] = ['name' => $p[0], 'issuer' => $p[1] ?? '', 'date' => $p[2] ?? ''];
        }

        // Skill groups: profile/skills.md → "## Group" headings with comma- or bullet-separated skills
        $skillGroups = [];
        if ($dir && is_file($dir . '/skills.md')) {
            $sm = $this->readMd($dir . '/skills.md', 'profile/skills.md');
            foreach (self::parseQA((string) file_get_contents($dir . '/skills.md')) as $g) {
                $items = preg_split('/\s*(?:,|\n|·|•)\s*/u', preg_replace('/^\s*[-*]\s+/m', '', $g['text'])) ?: [];
                $items = array_values(array_filter(array_map('trim', $items), fn($s) => $s !== ''));
                if ($items) $skillGroups[] = ['name' => $g['title'], 'items' => $items];
            }
            unset($sm);
        }

        $name = (string) ($d['name'] ?? '');
        $resumeName = trim((string) ($d['resumeFileName'] ?? ''));
        if ($resumeName === '') $resumeName = 'Resume_' . ($name !== '' ? $name : 'Portfolio');
        $resumeName = trim((string) preg_replace('/[\\\\\/:*?"<>|]+/', '', $resumeName));
        if (!preg_match('/\.pdf$/i', $resumeName)) $resumeName .= '.pdf';

        return [
            'name'            => $name,
            'role'            => (string) ($d['role'] ?? ''),
            'tagline'         => (string) ($d['tagline'] ?? ''),
            'about'           => (string) ($md['body'] ?? ''),
            'certifications'  => $certs,
            'skillGroups'     => $skillGroups,
            'resumeFileName'  => $resumeName,
            'yearsExperience' => $years,
            'currentRole'     => (string) ($d['currentRole'] ?? ''),
            'basedIn'         => (string) ($d['basedIn'] ?? ''),
            'focus'           => (string) ($d['focus'] ?? ''),
            'education'       => (string) ($d['education'] ?? ''),
            'availability'    => (string) ($d['availability'] ?? ''),
            'email'           => (string) ($d['email'] ?? ''),
            'accent'          => preg_match('/^#[0-9a-f]{6}$/i', $accent) ? $accent : '#6C5CE7',
            'enquiryNeeds'    => self::list($d['enquiryNeeds'] ?? []),
            'socials'         => $socials,
            'extra'           => $extra,
            'avatar'          => $avatar ? $this->media($avatar) : null,
            'cvUrl'           => $cv,
        ];
    }

    private function companies(): array
    {
        $out = [];
        $dir = $this->path('companies');
        if (!$dir) { $this->issue('warn', 'companies/', 'No companies folder yet.'); return []; }
        $i = 0;
        foreach ($this->entries($dir) as $e) {
            if (!$e['dir']) continue;
            $where = 'companies/' . $e['name'];
            $md = $this->readMd($e['abs'] . '/company.md', $where . '/company.md');
            $d = $md['data'] ?? [];
            $name = (string) ($d['name'] ?? self::titleFromSlug($e['slug']));
            if (!$md) $this->issue('warn', $where, 'Missing company.md — showing the folder name "' . $name . '".');
            $start = (string) ($d['start'] ?? '');
            $end   = (string) ($d['end'] ?? 'Present');
            if ($start !== '' && self::dateToTs($start) === null) $this->issue('error', $where . '/company.md', "start \"$start\" should look like 2023-04.");
            if (strcasecmp($end, 'present') !== 0 && self::dateToTs($end) === null) $this->issue('error', $where . '/company.md', "end \"$end\" should look like 2024-02 or Present.");
            if (strcasecmp($end, 'present') === 0) $end = 'Present';
            $color = (string) ($d['color'] ?? '');
            if (!preg_match('/^#[0-9a-f]{6}$/i', $color)) $color = self::PALETTE[$i % count(self::PALETTE)];
            $logo = $this->firstFile($e['abs'], self::IMG, 'logo');
            $projects = $this->projects($e['abs'] . '/projects', $where . '/projects');
            if (!$projects) $this->issue('warn', $where, 'No projects yet (add folders inside projects/).');
            $out[] = [
                'id'         => $e['slug'],
                'name'       => $name,
                'initial'    => (string) ($d['initial'] ?? mb_strtoupper(mb_substr($name, 0, 1))),
                'color'      => $color,
                'logo'       => $logo ? $this->media($logo) : null,
                'role'       => (string) ($d['role'] ?? ''),
                'start'      => $start,
                'end'        => $end,
                'location'   => (string) ($d['location'] ?? ''),
                'about'      => (string) ($d['about'] ?? ($md['sections'][''] ?? '')),
                'skills'     => self::list($d['skills'] ?? []),
                'responsibilities' => self::responsibilities($d, $md['sections'] ?? []),
                'projects'   => $projects,
                'incomplete' => !$md,
            ];
            if ($md) $this->issue('ok', $where, $name . ' — ' . count($projects) . ' project(s)');
            $i++;
        }
        return $out;
    }

    private function projects(string $dir, string $whereBase): array
    {
        $out = [];
        if (!$this->inside($dir) || !is_dir($dir)) return [];
        foreach ($this->entries($dir) as $e) {
            if (!$e['dir']) continue;
            $where = $whereBase . '/' . $e['name'];
            $draft = false;
            $md = $this->readMd($e['abs'] . '/project.md', $where . '/project.md');
            if (!$md && is_file($e['abs'] . '/project.draft.md')) {
                $md = $this->readMd($e['abs'] . '/project.draft.md', $where . '/project.draft.md');
                $draft = (bool) $md;
            }
            $d = $md['data'] ?? [];
            $s = $md['sections'] ?? [];
            $name = (string) ($d['name'] ?? self::titleFromSlug($e['slug']));
            if (!$md) $this->issue('warn', $where, 'Missing project.md — showing "' . $name . '" with whatever files are there.');

            $shots = [];
            $shotDir = $e['abs'] . '/screenshots';
            if (is_dir($shotDir) && $this->inside($shotDir)) {
                foreach ($this->entries($shotDir) as $f) {
                    if (!$f['dir'] && in_array($f['ext'], self::IMG, true)) $shots[] = $this->media($f['abs'], $where . '/screenshots/' . $f['name']);
                }
            }
            $coverAbs = $this->firstFile($e['abs'], self::IMG, 'cover');
            $cover = $coverAbs ? $this->media($coverAbs, $where . '/' . basename($coverAbs)) : ($shots[0] ?? null);
            if (!$cover) $this->issue('warn', $where, 'No cover image and no screenshots.');
            elseif (!$shots) $this->issue('warn', $where, 'No screenshots (add them to a screenshots/ folder).');

            $videos = $this->videos($e['abs'], $where, $cover['src'] ?? null, (string) ($d['videoDuration'] ?? ''));
            $video = $videos[0] ?? null;

            $docs = [];
            foreach ([$e['abs'] . '/docs', $e['abs']] as $docDir) {
                if (!is_dir($docDir) || !$this->inside($docDir)) continue;
                foreach ($this->entries($docDir) as $f) {
                    if (!$f['dir'] && $f['ext'] === 'pdf') $docs[] = ['label' => self::titleFromSlug(pathinfo($f['slug'], PATHINFO_FILENAME)), 'href' => $this->url($f['abs'])];
                }
            }
            $links = [];
            foreach ((array) ($d['links'] ?? []) as $l) {
                $p = fm_link((string) $l);
                if ($p) $links[] = $p; else $this->issue('warn', $where . '/project.md', "Link \"$l\" should look like: Live demo | https://…");
            }

            $out[] = [
                'id'          => $e['slug'],
                'name'        => $name,
                'type'        => (string) ($d['type'] ?? 'Project'),
                'year'        => (string) ($d['year'] ?? ''),
                'oneLiner'    => (string) ($d['oneLiner'] ?? $d['one-liner'] ?? $d['oneliner'] ?? ''),
                'cover'       => $cover,
                'screenshots' => $shots,
                'video'       => $video,
                'videos'      => $videos,
                'problem'     => (string) ($d['problem'] ?? $s['the problem'] ?? $s['problem'] ?? ''),
                'built'       => (string) ($d['built'] ?? $s['what i built'] ?? $s['built'] ?? ''),
                'result'      => (string) ($d['result'] ?? $s['the result'] ?? $s['result'] ?? ''),
                'skillsUsed'  => self::list($d['skills'] ?? $d['skillsUsed'] ?? []),
                'links'       => $links,
                'docs'        => $docs,
                'incomplete'  => !$md,
                'draft'       => $draft,
                'mtime'       => $this->newestMtime($e['abs']),
            ];
        }
        return $out;
    }

    private function aiTools(): array
    {
        $out = [];
        $dir = $this->path('ai-tools');
        if (!$dir) return [];
        foreach ($this->entries($dir) as $e) {
            if (!$e['dir']) continue;
            $where = 'ai-tools/' . $e['name'];
            $md = $this->readMd($e['abs'] . '/tool.md', $where . '/tool.md');
            if (!$md) $this->issue('warn', $where, 'Missing tool.md.');
            $d = $md['data'] ?? [];
            $icon = $this->firstFile($e['abs'], self::IMG, 'icon');
            $out[] = [
                'id'       => $e['slug'],
                'name'     => (string) ($d['name'] ?? self::titleFromSlug($e['slug'])),
                'category' => (string) ($d['category'] ?? 'Tool'),
                'howIUse'  => (string) ($d['howIUse'] ?? $d['how'] ?? ($md['sections'][''] ?? '')),
                'icon'     => $icon ? $this->media($icon) : null,
            ];
        }
        return $out;
    }

    private function hobbies(): array
    {
        $out = [];
        $dir = $this->path('hobbies');
        if (!$dir) return [];
        foreach ($this->entries($dir) as $e) {
            if (!$e['dir']) continue;
            $where = 'hobbies/' . $e['name'];
            $md = is_file($e['abs'] . '/branch.md') ? $this->readMd($e['abs'] . '/branch.md', $where . '/branch.md') : null;
            $d = $md['data'] ?? [];
            $color = (string) ($d['color'] ?? '');
            if (!preg_match('/^#[0-9a-f]{6}$/i', $color)) $color = self::BRANCH_COLORS[$e['slug']] ?? self::PALETTE[count($out) % count(self::PALETTE)];
            $items = [];
            foreach ($this->entries($e['abs']) as $it) {
                if (!$it['dir']) continue;
                $imd = $this->readMd($it['abs'] . '/item.md', $where . '/' . $it['name'] . '/item.md');
                $idata = $imd['data'] ?? [];
                $media = null;
                $img = $this->firstFile($it['abs'], self::IMG, null);
                $vid = $this->firstFile($it['abs'], self::VID, null);
                if ($vid) $media = ['kind' => 'video', 'src' => $this->url($vid), 'thumb' => $img ? $this->url($img) : null];
                elseif ($img) { $m = $this->media($img); $media = ['kind' => 'image', 'src' => $m['src'], 'thumb' => $m['thumb']]; }
                $items[] = [
                    'id'    => $it['slug'],
                    'name'  => (string) ($idata['name'] ?? self::titleFromSlug($it['slug'])),
                    'note'  => (string) ($idata['note'] ?? ($imd['sections'][''] ?? '')),
                    'brief' => isset($idata['note']) ? (string) ($imd['body'] ?? '') : '',
                    'media' => $media,
                ];
            }
            if (count($items) < 3) $this->issue('warn', $where, 'The tree shows 3 items per branch — this branch has ' . count($items) . '.');
            $out[] = ['id' => $e['slug'], 'label' => (string) ($d['label'] ?? self::labelize($e['slug'])), 'color' => $color, 'items' => $items];
        }
        return $out;
    }

    /**
     * A project's videos, in order:
     *   videos/ folder: .mp4/.webm files (title from the file name; poster = same-name image or videos/poster.*)
     *                   .txt files with one link per line ("Title | https://youtube…" or just the URL)
     *   legacy: video.mp4 / video.webm / video.txt in the project folder itself
     */
    private function videos(string $dir, string $where, ?string $coverSrc, string $duration): array
    {
        $out = [];
        $addLinks = function (string $file, string $whereFile) use (&$out, $duration) {
            foreach (preg_split('/\r?\n/', (string) @file_get_contents($file)) as $line) {
                $line = trim($line);
                if ($line === '' || $line[0] === '#') continue;
                [$title, $url] = str_contains($line, '|') ? array_map('trim', explode('|', $line, 2)) : ['', $line];
                if (!preg_match('#^https?://#i', $url)) continue; // ignore notes / readme text
                $embed = self::embedUrl($url);
                if ($embed) $out[] = ['kind' => 'embed', 'src' => $embed, 'poster' => null, 'title' => $title, 'duration' => $duration];
                else $this->issue('warn', $whereFile, "\"$url\" isn't a YouTube, Vimeo or Loom link.");
            }
        };
        $vdir = $dir . '/videos';
        if (is_dir($vdir) && $this->inside($vdir)) {
            $entries = $this->entries($vdir);
            foreach ($entries as $f) {
                if ($f['dir']) continue;
                if (in_array($f['ext'], self::VID, true)) {
                    $stem = strtolower(pathinfo($f['name'], PATHINFO_FILENAME));
                    $poster = null;
                    foreach ($entries as $g) {
                        $gs = strtolower(pathinfo($g['name'], PATHINFO_FILENAME));
                        if (!$g['dir'] && in_array($g['ext'], self::IMG, true) && ($gs === $stem || $gs === 'poster')) { $poster = $this->url($g['abs']); if ($gs === $stem) break; }
                    }
                    if (filesize($f['abs']) > 80 * 1048576) {
                        $this->issue('warn', $where . '/videos/' . $f['name'], 'Video is ' . round(filesize($f['abs']) / 1048576) . ' MB. Large videos load slowly; consider a YouTube/Loom link in a .txt file instead.');
                    }
                    $out[] = ['kind' => 'file', 'src' => $this->url($f['abs']), 'poster' => $poster ?? $coverSrc, 'title' => self::titleFromSlug(pathinfo($f['slug'], PATHINFO_FILENAME)), 'duration' => $duration];
                } elseif ($f['ext'] === 'txt') {
                    $addLinks($f['abs'], $where . '/videos/' . $f['name']);
                }
            }
        }
        $legacy = $this->firstFile($dir, self::VID, 'video');
        if ($legacy) {
            $poster = $this->firstFile($dir, self::IMG, 'poster');
            $out[] = ['kind' => 'file', 'src' => $this->url($legacy), 'poster' => $poster ? $this->url($poster) : $coverSrc, 'title' => '', 'duration' => $duration];
        } elseif (is_file($dir . '/video.txt')) {
            $addLinks($dir . '/video.txt', $where . '/video.txt');
        }
        return array_slice($out, 0, 6);
    }

    /**
     * Spixi's knowledge: content/spixi/faq.md and glossary.md, same simple format:
     *   ## Question or term
     *   also: other ways people ask, comma separated      (optional)
     *   open: company:ddriven | project:ddriven/slug | ai | hobbies | overview | enquiry   (optional, FAQ only)
     *   The answer in plain words (one or more paragraphs).
     * notes.md is read only by api/chat.php (AI fallback) and never sent to browsers.
     */
    private function spixi(): array
    {
        $dir = $this->path('spixi');
        $out = ['faq' => [], 'glossary' => []];
        if (!$dir) return $out;
        foreach (['faq' => 'faq.md', 'glossary' => 'glossary.md'] as $key => $file) {
            $abs = $dir . DIRECTORY_SEPARATOR . $file;
            if (!is_file($abs) || !$this->inside($abs)) continue;
            $entries = self::parseQA((string) file_get_contents($abs));
            foreach ($entries as $e) {
                if ($e['text'] === '') $this->issue('warn', "spixi/$file", "\"{$e['title']}\" has no answer under it.");
            }
            $entries = array_values(array_filter($entries, fn($e) => $e['text'] !== ''));
            $out[$key] = $key === 'faq'
                ? array_map(fn($e) => ['q' => $e['title'], 'also' => $e['also'], 'answer' => $e['text'], 'open' => $e['open']], $entries)
                : array_map(fn($e) => ['term' => $e['title'], 'also' => $e['also'], 'meaning' => $e['text']], $entries);
        }
        $this->issue('ok', 'spixi/', 'Spixi knows ' . count($out['faq']) . ' answers and ' . count($out['glossary']) . ' plain-English terms');
        return $out;
    }

    /** Parse "## Title / also: / open: / text" blocks. Front matter, if any, is ignored. */
    public static function parseQA(string $text): array
    {
        $body = fm_parse($text)['body'];
        $out = [];
        $cur = null;
        foreach (explode("\n", str_replace("\r", '', $body)) as $line) {
            if (preg_match('/^##\s+(.+?)\s*$/', $line, $m)) {
                if ($cur) $out[] = $cur;
                $cur = ['title' => trim($m[1]), 'also' => [], 'open' => '', 'lines' => []];
                continue;
            }
            if (!$cur) continue;
            if (!$cur['lines'] && preg_match('/^\s*also\s*:\s*(.+)$/i', $line, $m)) {
                $cur['also'] = array_values(array_filter(array_map('trim', explode(',', $m[1])), fn($s) => $s !== ''));
                continue;
            }
            if (!$cur['lines'] && preg_match('/^\s*open\s*:\s*(.+)$/i', $line, $m)) {
                $cur['open'] = trim($m[1]);
                continue;
            }
            $cur['lines'][] = $line;
        }
        if ($cur) $out[] = $cur;
        return array_map(function ($e) {
            $e['text'] = trim(preg_replace("/\n{3,}/", "\n\n", implode("\n", $e['lines'])));
            unset($e['lines']);
            return $e;
        }, $out);
    }

    /* ───────────── helpers ───────────── */

    private function issue(string $level, string $where, string $message): void
    {
        $this->issues[] = ['level' => $level, 'where' => $where, 'message' => $message];
    }

    /** Absolute path of a top-level content folder, or null. */
    private function path(string $name): ?string
    {
        if ($this->root === '') return null;
        $p = $this->root . DIRECTORY_SEPARATOR . $name;
        return is_dir($p) && !is_link($p) ? $p : null;
    }

    private function inside(string $abs): bool
    {
        $real = realpath($abs);
        return $real !== false && !is_link($abs) && strpos($real, $this->root) === 0;
    }

    /** Visible, sorted directory entries. */
    private function entries(string $dir): array
    {
        $rows = [];
        $list = @scandir($dir) ?: [];
        foreach ($list as $name) {
            if ($name === '' || $name[0] === '.' || $name[0] === '_') continue;
            $abs = $dir . DIRECTORY_SEPARATOR . $name;
            if (is_link($abs) || !$this->inside($abs)) continue;
            $isDir = is_dir($abs);
            $ext = $isDir ? '' : strtolower(pathinfo($name, PATHINFO_EXTENSION));
            if (!$isDir && !in_array($ext, array_merge(self::IMG, self::VID, ['pdf', 'md', 'txt']), true)) continue;
            $order = PHP_INT_MAX;
            $slug = $name;
            if (preg_match('/^(\d+)[-_ ](.+)$/', $name, $m)) { $order = (int) $m[1]; $slug = $m[2]; }
            $slug = strtolower(preg_replace('/\s+/', '-', $isDir ? $slug : $slug));
            $rows[] = ['name' => $name, 'abs' => $abs, 'dir' => $isDir, 'ext' => $ext, 'order' => $order, 'slug' => $slug];
        }
        usort($rows, fn($a, $b) => [$a['order'], strtolower($a['name'])] <=> [$b['order'], strtolower($b['name'])]);
        return $rows;
    }

    /** First file in $dir with an allowed extension, optionally matching basename $base (case-insensitive). */
    private function firstFile(string $dir, array $exts, ?string $base): ?string
    {
        if (!is_dir($dir)) return null;
        foreach ($this->entries($dir) as $e) {
            if ($e['dir'] || !in_array($e['ext'], $exts, true)) continue;
            if ($base === null || strtolower(pathinfo($e['name'], PATHINFO_FILENAME)) === $base) return $e['abs'];
        }
        return null;
    }

    private function readMd(string $abs, string $where): ?array
    {
        if (!is_file($abs) || !$this->inside($abs)) return null;
        $parsed = fm_parse((string) file_get_contents($abs));
        foreach ($parsed['errors'] as [$line, $msg]) $this->issue('error', $where, "Line $line: $msg");
        return $parsed;
    }

    private function url(string $abs): string
    {
        $rel = substr((string) realpath($abs), strlen($this->root) + 1);
        $parts = array_map('rawurlencode', preg_split('#[\\\\/]#', $rel));
        return CONTENT_URL . '/' . implode('/', $parts);
    }

    private function media(string $abs, ?string $where = null): array
    {
        $src = $this->url($abs);
        if (filesize($abs) > self::BIG_IMAGE) {
            $this->issue('warn', $where ?? substr($src, strlen(CONTENT_URL) + 1), 'Image is ' . round(filesize($abs) / 1048576, 1) . ' MB — compress it (e.g. squoosh.app) to under 2 MB.');
        }
        return ['src' => $src, 'thumb' => $this->thumbs ? make_thumb($abs, $src) : $src];
    }

    private function newestMtime(string $dir): int
    {
        $t = (int) filemtime($dir);
        foreach (@scandir($dir) ?: [] as $n) {
            if ($n[0] === '.') continue;
            $t = max($t, (int) @filemtime($dir . DIRECTORY_SEPARATOR . $n));
        }
        return $t;
    }

    private static function list($v): array
    {
        if (is_string($v)) $v = $v === '' ? [] : array_map('trim', explode(',', $v));
        return array_values(array_filter(array_map('strval', (array) $v), fn($s) => $s !== ''));
    }

    /** Daily roles & responsibilities: front-matter list, else "- " lines under a "## Responsibilities" heading. */
    private static function responsibilities(array $d, array $sections): array
    {
        $list = self::list($d['responsibilities'] ?? []);
        if ($list) return $list;
        $text = $sections['roles & responsibilities'] ?? $sections['roles and responsibilities'] ?? $sections['responsibilities'] ?? '';
        $out = [];
        foreach (explode("\n", $text) as $line) {
            if (preg_match('/^\s*[-*]\s+(.+)$/', $line, $m)) $out[] = trim($m[1]);
        }
        return $out;
    }

    public static function titleFromSlug(string $slug): string
    {
        $s = preg_replace('/\.[a-z0-9]+$/i', '', $slug);
        return ucwords(trim(preg_replace('/[-_]+/', ' ', (string) $s)));
    }

    public static function labelize(string $s): string
    {
        $s = trim(preg_replace('/[-_]+|(?<=[a-z])(?=[A-Z])/', ' ', $s));
        $s = ucfirst(strtolower($s));
        return preg_replace('/\bai\b/i', 'AI', $s);
    }

    public static function dateToTs(string $d): ?int
    {
        if (!preg_match('/^(\d{4})(?:-(\d{1,2}))?$/', trim($d), $m)) return null;
        $month = isset($m[2]) ? (int) $m[2] : 1;
        if ($month < 1 || $month > 12) return null;
        return gmmktime(0, 0, 0, $month, 1, (int) $m[1]);
    }

    public static function embedUrl(string $url): ?string
    {
        if (preg_match('#(?:youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/)|youtu\.be/)([\w-]{6,})#', $url, $m)) return 'https://www.youtube-nocookie.com/embed/' . $m[1];
        if (preg_match('#vimeo\.com/(?:video/)?(\d+)#', $url, $m)) return 'https://player.vimeo.com/video/' . $m[1];
        if (preg_match('#loom\.com/(?:share|embed)/([\w-]+)#', $url, $m)) return 'https://www.loom.com/embed/' . $m[1];
        return null;
    }
}

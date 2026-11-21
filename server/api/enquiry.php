<?php
declare(strict_types=1);

/**
 * POST /api/enquiry.php  JSON {name, email, company, need, details, website(honeypot)}
 * → {ok:true} | {ok:false, error:"readable message"}
 */
require_once __DIR__ . '/lib/bootstrap.php';

header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['ok' => false, 'error' => 'Use POST.'], 405);
    exit;
}

$raw = file_get_contents('php://input', false, null, 0, 20000);
$in = json_decode((string) $raw, true);
if (!is_array($in)) {
    json_out(['ok' => false, 'error' => "I couldn't read that enquiry — please try again."], 400);
    exit;
}

$clean = function ($v, int $max): string {
    $v = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string) $v) ?? '');
    return mb_substr($v, 0, $max);
};
$name    = $clean($in['name'] ?? '', 100);
$email   = $clean($in['email'] ?? '', 200);
$company = $clean($in['company'] ?? '', 150) ?: 'Personal';
$need    = $clean($in['need'] ?? '', 100);
$details = $clean($in['details'] ?? '', 4000);

// Honeypot: bots fill hidden fields. Pretend success.
if (!empty($in['website'])) { json_out(['ok' => true]); exit; }

if ($name === '' || $need === '') {
    json_out(['ok' => false, 'error' => 'Name and what you need are both required.'], 422);
    exit;
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n]/', $email . $name)) {
    json_out(['ok' => false, 'error' => "That email address doesn't look right."], 422);
    exit;
}

// Rate limit: N per IP per hour, stored in a small JSON file.
$rlFile = cache_dir() . '/ratelimit.json';
$now = time();
$fh = @fopen($rlFile, 'c+');
if ($fh) {
    flock($fh, LOCK_EX);
    $rl = json_decode((string) stream_get_contents($fh), true) ?: [];
    foreach ($rl as $ip => $times) $rl[$ip] = array_values(array_filter((array) $times, fn($t) => $t > $now - 3600));
    $rl = array_filter($rl);
    $ipKey = hash('sha256', client_ip());
    if (count($rl[$ipKey] ?? []) >= (int) cfg('RATE_LIMIT_HOUR')) {
        flock($fh, LOCK_UN); fclose($fh);
        json_out(['ok' => false, 'error' => "You've sent a few enquiries already — please try again in an hour, or email directly."], 429);
        exit;
    }
    $rl[$ipKey][] = $now;
    ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($rl));
    flock($fh, LOCK_UN); fclose($fh);
}

// Backup to CSV (outside public_html when the private folder exists).
$csvDir = PRIVATE_DIR !== '' ? PRIVATE_DIR : cache_dir();
$csv = @fopen($csvDir . '/enquiries.csv', 'a');
if ($csv) {
    $safe = fn($s) => preg_match('/^[=+\-@]/', $s) ? "'" . $s : $s; // block spreadsheet formula injection
    fputcsv($csv, array_map($safe, [gmdate('c'), $name, $email, $company, $need, $details]));
    fclose($csv);
}

$subject = "Portfolio enquiry: $need — $name";
$body = "New enquiry via Pixie\n\n"
      . "Name:    $name\nEmail:   $email\nCompany: $company\nNeed:    $need\n\nDetails:\n$details\n\n"
      . '— Sent ' . gmdate('D, d M Y H:i') . " UTC\n";

$to = (string) cfg('ENQUIRY_TO');
$sent = false;
$error = '';

$mailerPath = __DIR__ . '/lib/PHPMailer/src/';
if (is_file($mailerPath . 'PHPMailer.php') && cfg('SMTP_HOST')) {
    require_once $mailerPath . 'Exception.php';
    require_once $mailerPath . 'PHPMailer.php';
    require_once $mailerPath . 'SMTP.php';
    try {
        $m = new PHPMailer\PHPMailer\PHPMailer(true);
        $m->isSMTP();
        $m->Host = (string) cfg('SMTP_HOST');
        $m->Port = (int) cfg('SMTP_PORT');
        $m->SMTPAuth = true;
        $m->SMTPSecure = (string) cfg('SMTP_SECURE');
        $m->Username = (string) cfg('SMTP_USER');
        $m->Password = (string) cfg('SMTP_PASS');
        $m->CharSet = 'UTF-8';
        $m->setFrom((string) (cfg('MAIL_FROM') ?: cfg('SMTP_USER')), (string) cfg('MAIL_FROM_NAME'));
        $m->addAddress($to);
        $m->addReplyTo($email, $name);
        $m->Subject = $subject;
        $m->Body = $body;
        $m->send();
        $sent = true;
    } catch (Throwable $e) {
        $error = 'smtp';
        error_log('Enquiry SMTP failed: ' . $e->getMessage());
    }
} else {
    // Fallback: PHP mail() from the Hostinger domain mailbox.
    $from = (string) (cfg('MAIL_FROM') ?: cfg('SMTP_USER'));
    $headers = [
        'Content-Type: text/plain; charset=UTF-8',
        'Reply-To: ' . $email,
    ];
    if ($from !== '') $headers[] = 'From: ' . cfg('MAIL_FROM_NAME') . ' <' . $from . '>';
    $sent = @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, implode("\r\n", $headers));
}

if (!$sent) {
    // The CSV backup still has it, so the owner won't lose it.
    json_out(['ok' => false, 'error' => "The mail server didn't accept it just now, but your enquiry was saved. You can also email directly."], 502);
    exit;
}
json_out(['ok' => true]);

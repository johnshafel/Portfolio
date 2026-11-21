<?php
/**
 * Copy to /home/<user>/portfolio-private/config.php  (OUTSIDE public_html).
 * Never commit the real file.
 */
return [
    // Where enquiries are delivered
    'ENQUIRY_TO'      => 'avulashafel@gmail.com',

    // Long random string — used for /api/health.php?key=… and ?refresh=1&key=…
    'ADMIN_KEY'       => 'change-me-to-a-long-random-string',

    // Hostinger mailbox on your domain (hPanel → Emails). Hostinger SMTP: smtp.hostinger.com, 465/ssl
    'SMTP_HOST'       => 'smtp.hostinger.com',
    'SMTP_PORT'       => 465,
    'SMTP_SECURE'     => 'ssl',
    'SMTP_USER'       => 'hello@your-domain.com',
    'SMTP_PASS'       => 'mailbox-password',
    'MAIL_FROM'       => 'hello@your-domain.com',
    'MAIL_FROM_NAME'  => 'Portfolio · Spixi',

    'RATE_LIMIT_HOUR' => 5,

    // ── Spixi's AI fallback (api/chat.php) ─────────────────────────────────────
    // Leave the key empty to keep Spixi fully scripted (FAQ + glossary + portfolio content only).
    // Also run `composer require anthropic-ai/sdk` inside portfolio-private/ (see docs/DEPLOYMENT.md).
    'ANTHROPIC_API_KEY' => '',
    // Model: claude-opus-5-5 (default, most capable) · claude-haiku-5-5 (much cheaper, fine for short Q&A)
    'LLM_MODEL'       => 'claude-opus-5-5',
    'LLM_EFFORT'      => 'low',     // low is right for short chat answers
    'LLM_MAX_TOKENS'  => 4000,      // per answer, includes the model's thinking
    'LLM_RATE_HOUR'   => 20,        // AI answers per visitor per hour
    'LLM_DAILY_CAP'   => 300,       // AI answers per day for the whole site (cost guard)
];

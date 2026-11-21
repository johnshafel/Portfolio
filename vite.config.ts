import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * DEV ONLY: answer /api/content.php from ./content (if present) or ./content.example
 * using a Node mirror of the PHP scanner, serve /content/* files, and mock /api/enquiry.php.
 * Set PHP_DEV_URL=http://localhost:8080 to proxy to a real `php -S` server instead.
 */
function devContent(): Plugin {
  const root = fs.existsSync(path.resolve('content')) ? path.resolve('content') : path.resolve('content.example');
  return {
    name: 'dev-content',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = decodeURIComponent((req.url || '').split('?')[0]);
        if (url === '/api/content.php') {
          const { scanContent } = await import(/* @vite-ignore */ pathToFileURL(path.resolve('scripts/dev-content.mjs')).href + '?t=' + Date.now());
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(scanContent(root)));
          return;
        }
        if (url === '/api/chat.php') {
          // AI fallback is PHP-only; in dev Spixi behaves as if it's switched off (scripted replies).
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'ai_off' }));
          return;
        }
        if (url === '/api/enquiry.php' && req.method === 'POST') {
          let body = '';
          req.on('data', (c) => (body += c));
          req.on('end', () => {
            console.log('[dev] enquiry received (not emailed in dev):', body);
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true }));
          });
          return;
        }
        if (url.startsWith('/content/')) {
          const file = path.resolve(root, '.' + url.slice('/content'.length));
          if (file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile()) {
            const types: Record<string, string> = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf', mp4: 'video/mp4', webm: 'video/webm' };
            res.setHeader('Content-Type', types[path.extname(file).slice(1).toLowerCase()] ?? 'application/octet-stream');
            fs.createReadStream(file).pipe(res);
            return;
          }
        }
        next();
      });
    },
  };
}

const php = process.env.PHP_DEV_URL;

export default defineConfig({
  plugins: [react(), tailwindcss(), ...(php ? [] : [devContent()])],
  server: php ? { proxy: { '/api': php, '/content': php } } : undefined,
  build: { target: 'es2020', cssMinify: true },
});

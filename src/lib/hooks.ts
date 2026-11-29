import { useCallback, useEffect, useState } from 'react';
import type { Content, Route } from '../types';

/* ───── content ───── */
type ContentState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: Content };

export function useContent(): [ContentState, () => void] {
  const [state, setState] = useState<ContentState>({ status: 'loading' });
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    fetch('/api/content.php', { headers: { Accept: 'application/json' } })
      .then(async (r) => {
        const text = await r.text();
        if (!r.ok) {
          throw new Error(
            r.status === 404
              ? 'api/content.php was not found on the server. Check that the "api" folder sits directly inside public_html'
              : `the server answered ${r.status}. Open /api/ping.php to check PHP`,
          );
        }
        try {
          return JSON.parse(text) as Content;
        } catch {
          throw new Error(
            /^\s*</.test(text)
              ? 'api/content.php sent back a web page instead of data. Check that the "api" folder is inside public_html and PHP 8.1+ is on (open /api/ping.php)'
              : 'api/content.php sent back something that isn\'t valid data',
          );
        }
      })
      .then((data) => alive && setState({ status: 'ready', data }))
      .catch((e: Error) => alive && setState({ status: 'error', message: e.message }));
    return () => {
      alive = false;
    };
  }, [nonce]);
  return [state, () => setNonce((n) => n + 1)];
}

/* ───── breakpoints ───── */
export type Breakpoint = 'desktop' | 'tablet' | 'phone';
const bp = (): Breakpoint => (window.innerWidth >= 1100 ? 'desktop' : window.innerWidth >= 760 ? 'tablet' : 'phone');

export function useBreakpoint(): Breakpoint {
  const [b, setB] = useState<Breakpoint>(bp);
  useEffect(() => {
    const on = () => setB(bp());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return b;
}

export function useReducedMotion(): boolean {
  const q = '(prefers-reduced-motion: reduce)';
  const [r, setR] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setR(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return r;
}

/* ───── hash router: #/  #/company/:id[/:project]  #/ai  #/hobbies ───── */
export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  if (parts[0] === 'company' && parts[1]) return { view: 'company', companyId: parts[1], projectId: parts[2] };
  if (parts[0] === 'ai') return { view: 'ai' };
  if (parts[0] === 'hobbies') return { view: 'hobbies' };
  return { view: 'overview' };
}

export function routeToHash(r: Route): string {
  switch (r.view) {
    case 'company':
      return `#/company/${encodeURIComponent(r.companyId)}${r.projectId ? '/' + encodeURIComponent(r.projectId) : ''}`;
    case 'ai':
      return '#/ai';
    case 'hobbies':
      return '#/hobbies';
    default:
      return '#/';
  }
}

export function useHashRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const navigate = useCallback((r: Route) => {
    const h = routeToHash(r);
    if (window.location.hash !== h) window.location.hash = h;
    else setRoute(r);
    document.getElementById('main')?.scrollTo?.({ top: 0 });
    window.scrollTo({ top: 0 });
  }, []);
  return [route, navigate];
}

/* ───── helpers ───── */
export function formatDate(d: string): string {
  if (!d || d === 'Present') return d;
  const m = d.match(/^(\d{4})(?:-(\d{1,2}))?$/);
  if (!m) return d;
  if (!m[2]) return m[1];
  return new Date(Date.UTC(+m[1], +m[2] - 1, 1)).toLocaleDateString('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?';

/** Darken a hex colour so white text on it meets WCAG AA (≈4.5:1). */
export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  let [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const lum = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  for (let i = 0; i < 12; i++) {
    const L = 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b);
    if (1.05 / (L + 0.05) >= 4.6) break;
    [r, g, b] = [r * 0.88, g * 0.88, b * 0.88].map(Math.round) as [number, number, number];
  }
  return `rgb(${r},${g},${b})`;
}

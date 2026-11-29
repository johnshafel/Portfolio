import { useMemo, useRef, useState } from 'react';
import type { Content, Route } from '../types';
import { Icon } from './ui';

type Result = { key: string; label: string; sub: string; route: Route };

export function Toolbar({ content, route, onNavigate }: { content: Content; route: Route; onNavigate: (r: Route) => void }) {
  const crumbs = useMemo(() => {
    const c: { label: string; route?: Route }[] = [{ label: 'Portfolio', route: { view: 'overview' } }];
    if (route.view === 'company') {
      const co = content.companies.find((x) => x.id === route.companyId);
      if (co) {
        c.push({ label: co.name, route: route.projectId ? { view: 'company', companyId: co.id } : undefined });
        const p = co.projects.find((x) => x.id === route.projectId);
        if (p) c.push({ label: p.name });
      }
    } else if (route.view === 'ai') c.push({ label: 'AI tools' });
    else if (route.view === 'hobbies') c.push({ label: 'Hobbies' });
    return c;
  }, [content, route]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[18px] bg-white py-2.5 pl-5 pr-3 ring-1 ring-ring">
      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted [&_[aria-current=page]]:font-bold">
          {crumbs.map((c, i) => (
            <li key={i} className="flex min-w-0 items-center gap-1.5">
              {i > 0 && <span aria-hidden="true">/</span>}
              {c.route && i < crumbs.length - 1 ? (
                <button type="button" className="rounded px-0.5 hover:text-ink hover:underline" onClick={() => onNavigate(c.route!)}>
                  {c.label}
                </button>
              ) : (
                <span className={i === crumbs.length - 1 ? 'truncate font-medium text-ink' : ''} aria-current={i === crumbs.length - 1 ? 'page' : undefined}>
                  {c.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <div className="flex flex-wrap items-center gap-2">
      <Search content={content} onNavigate={onNavigate} />
      {content.profile.cvUrl && (
        <a
          href={content.profile.cvUrl}
          download={content.profile.resumeFileName}
          className="inline-flex min-h-11 items-center rounded-xl bg-ink px-4 text-sm font-semibold text-white hover:bg-black"
        >
          Download Resume
        </a>
      )}
      </div>
    </div>
  );
}

function Search({ content, onNavigate }: { content: Content; onNavigate: (r: Route) => void }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const results = useMemo<Result[]>(() => {
    const t = q.trim().toLowerCase();
    if (t.length < 2) return [];
    const out: Result[] = [];
    for (const c of content.companies) {
      if (c.name.toLowerCase().includes(t)) out.push({ key: `c-${c.id}`, label: c.name, sub: 'Company', route: { view: 'company', companyId: c.id } });
      for (const p of c.projects) {
        const skill = p.skillsUsed.find((s) => s.toLowerCase().includes(t));
        if (p.name.toLowerCase().includes(t) || p.oneLiner.toLowerCase().includes(t) || skill)
          out.push({ key: `p-${c.id}-${p.id}`, label: p.name, sub: skill ? `${c.name} · uses ${skill}` : c.name, route: { view: 'company', companyId: c.id, projectId: p.id } });
      }
    }
    for (const tool of content.aiTools)
      if (tool.name.toLowerCase().includes(t) || tool.category.toLowerCase().includes(t)) out.push({ key: `t-${tool.id}`, label: tool.name, sub: 'AI tool', route: { view: 'ai' } });
    return out.slice(0, 8);
  }, [q, content]);

  const pick = (r: Result) => {
    onNavigate(r.route);
    setQ('');
    setOpen(false);
  };

  return (
    <div
      ref={boxRef}
      className="relative w-full sm:w-60"
      onBlur={(e) => {
        if (!boxRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <label htmlFor="site-search" className="sr-only">
        Search projects and skills
      </label>
      <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        id="site-search"
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && results[0]) pick(results[0]);
          if (e.key === 'Escape') setOpen(false);
        }}
        placeholder="Search projects, skills…"
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls="search-results"
        aria-autocomplete="list"
        className="min-h-11 w-full rounded-xl bg-page pl-10 pr-3.5 text-base text-ink outline-none placeholder:text-muted focus:ring-2 focus:ring-accent sm:text-sm"
      />
      {open && q.trim().length >= 2 && (
        <ul id="search-results" role="listbox" className="absolute right-0 z-20 mt-1.5 w-full min-w-64 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-ring">
          {results.length === 0 && <li className="px-3 py-2.5 text-sm text-muted">No matches</li>}
          {results.map((r) => (
            <li key={r.key} role="option" aria-selected="false">
              <button type="button" onClick={() => pick(r)} className="block min-h-11 w-full px-3 py-2 text-left hover:bg-tint">
                <span className="block text-sm font-medium">{r.label}</span>
                <span className="block text-xs text-muted">{r.sub}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

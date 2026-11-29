import { useEffect, useState } from 'react';
import type { Company, Project, Route } from '../../types';
import { formatDate } from '../../lib/hooks';
import { Chip, CompanyBadge, Icon, PixieButton } from '../ui';

type Props = {
  company: Company;
  projectId?: string;
  onNavigate: (r: Route) => void;
  onAskAbout: (p: Project) => void;
};

export function CompanyView({ company, projectId, onNavigate, onAskAbout }: Props) {
  const project = company.projects.find((p) => p.id === projectId);
  const dates = [formatDate(company.start), formatDate(company.end)].filter(Boolean).join(' – ');
  return (
    <section aria-labelledby="co-title" className="fade-in flex flex-col gap-4">
      <div className="panel flex flex-wrap items-center gap-5 px-7 py-6">
        <CompanyBadge company={company} size={64} rounded={16} />
        <div className="min-w-0 flex-[1_1_260px]">
          <h1 id="co-title" className="font-pixel text-[32px] font-bold leading-[1.1]">
            {company.name}
          </h1>
          <p className="mt-1 text-muted">{[company.role, dates, company.location].filter(Boolean).join(' · ')}</p>
          {company.about?.split(/\n\s*\n/).map((para, i) => (
            <p key={i} className="mt-2">
              {para}
            </p>
          ))}
        </div>
        {company.skills.length > 0 && (
          <div className="flex-[1_1_220px]">
            <p className="mb-2 text-xs font-bold uppercase tracking-[.06em] text-muted">Skills used here</p>
            <ul className="flex flex-wrap gap-1.5">
              {company.skills.map((s) => (
                <li key={s}>
                  <Chip>{s}</Chip>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {project ? (
        <ProjectDetail key={project.id} company={company} project={project} onBack={() => onNavigate({ view: 'company', companyId: company.id })} onAskAbout={onAskAbout} />
      ) : (
        <>
          {company.responsibilities.length > 0 && (
            <div className="panel px-7 py-6">
              <h2 className="mb-3 font-pixel text-xl font-bold">Roles &amp; responsibilities</h2>
              <ul className="grid gap-x-6 gap-y-2.5 md:grid-cols-2">
                {company.responsibilities.map((r) => (
                  <li key={r} className="flex gap-3">
                    <span aria-hidden="true" className="mt-[7px] h-2 w-2 shrink-0 bg-accent" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <h2 className="mt-1 font-pixel text-xl font-bold">Projects</h2>
          {company.projects.length === 0 && <p className="card p-5 text-muted">Projects coming soon.</p>}
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4" aria-label={`${company.name} projects`}>
            {company.projects.map((p) => (
              <li key={p.id}>
                <ProjectCard project={p} onOpen={() => onNavigate({ view: 'company', companyId: company.id, projectId: p.id })} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/**
 * Project card — Apple-style: content first, one clear hierarchy, quiet chrome.
 * Inset rounded cover · type tag on the image · year + title + one-liner · up to 3 skills · footer CTA.
 * All cards in a row share the same height (flex column, footer pinned to the bottom).
 */
function ProjectCard({ project: p, onOpen }: { project: Project; onOpen: () => void }) {
  const skills = p.skillsUsed.slice(0, 3);
  const more = p.skillsUsed.length - skills.length;
  const shots = p.screenshots.length;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex h-full w-full flex-col rounded-[22px] bg-white p-3 text-left shadow-[0_0_0_1px_rgba(27,26,46,0.06),0_1px_2px_rgba(27,26,46,0.04),0_10px_28px_-16px_rgba(27,26,46,0.22)] transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_0_0_1px_rgba(27,26,46,0.08),0_2px_4px_rgba(27,26,46,0.05),0_18px_40px_-18px_rgba(27,26,46,0.32)]"
    >
      <span className="relative block aspect-[16/10] overflow-hidden rounded-[14px] bg-[#F5F5F7]">
        {!p.cover && (
          <span className="absolute inset-0 flex items-center justify-center px-6 text-center text-xs font-medium text-muted">Visuals coming soon</span>
        )}
        {p.cover && (
          <img
            src={p.cover.thumb}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        )}
        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-sm backdrop-blur">
          {p.type}
        </span>
        {p.video && (
          <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            <Icon name="play" className="h-3 w-3" /> Video
          </span>
        )}
      </span>

      <span className="flex flex-1 flex-col px-2 pb-1 pt-4">
        <span className="text-xs font-medium text-muted">
          {p.year}
          {p.draft && ' · auto-generated'}
        </span>
        <span className="mt-1 line-clamp-2 text-[17px] font-semibold leading-snug tracking-[-0.01em] text-ink">{p.name}</span>
        {p.oneLiner && <span className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{p.oneLiner}</span>}
        {skills.length > 0 && (
          <span className="mt-3 flex flex-wrap gap-1.5">
            {skills.map((s) => (
              <span key={s} className="rounded-full bg-[#F5F5F7] px-2.5 py-1 text-xs font-medium text-ink">
                {s}
              </span>
            ))}
            {more > 0 && <span className="rounded-full px-1.5 py-1 text-xs font-medium text-muted">+{more}</span>}
          </span>
        )}
      </span>

      <span className="mx-2 mt-4 flex items-center justify-between border-t border-[#EDEBE5] pb-1 pt-3 text-sm">
        <span className="text-muted">
          {shots > 0 ? `${shots} screenshot${shots === 1 ? '' : 's'}` : 'Details'}
          {(p.videos?.length ?? (p.video ? 1 : 0)) > 1 ? ` · ${p.videos!.length} videos` : p.video ? ' · video' : ''}
        </span>
        <span className="flex items-center gap-1 font-semibold text-accent-ink">
          View project
          <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </span>
      </span>
    </button>
  );
}

function ProjectDetail({ company, project: p, onBack, onAskAbout }: { company: Company; project: Project; onBack: () => void; onAskAbout: (p: Project) => void }) {
  const cards = [
    ['The problem', p.problem],
    ['What I built', p.built],
    ['The result', p.result],
  ].filter(([, v]) => v);
  const liveLink = p.links[0];
  const otherLinks = p.links.slice(1);
  return (
    <article aria-labelledby="pj-title" className="panel px-6 pb-[26px] pt-[22px]">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <button type="button" onClick={onBack} className="min-h-11 rounded-xl bg-page px-3.5 text-sm font-semibold text-ink hover:bg-[#ECEAE3]">
          ← All {company.name} projects
        </button>
        <PixieButton onClick={() => onAskAbout(p)}>Ask Spixi about this</PixieButton>
      </div>

      <p className="text-xs font-bold uppercase tracking-[.05em] text-accent-ink">
        {p.type}
        {p.year ? ` · ${p.year}` : ''}
        {p.draft && ' · auto-generated draft'}
      </p>
      <h2 id="pj-title" className="mb-1.5 mt-0.5 font-pixel text-[30px] font-bold leading-[1.1]">
        {p.name}
      </h2>
      {p.oneLiner && <p className="mb-[18px] text-muted">{p.oneLiner}</p>}

      <MediaViewer project={p} />

      {cards.length > 0 && (
        <div className="mt-[18px] grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
          {cards.map(([title, body]) => (
            <div key={title} className="rounded-[14px] bg-[#F7F6F2] p-4">
              <h3 className="mb-1 text-xs font-bold uppercase tracking-[.06em] text-accent-ink">{title}</h3>
              <p className="whitespace-pre-line text-muted">{body}</p>
            </div>
          ))}
        </div>
      )}
      {p.incomplete && <p className="mt-[18px] rounded-[14px] bg-[#F7F6F2] p-4 text-sm text-muted">More details about this project are on the way.</p>}

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        {p.skillsUsed.map((s) => (
          <Chip key={s}>{s}</Chip>
        ))}
        <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-1">
          {p.docs.map((d) => (
            <a key={d.href} href={d.href} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1.5 font-bold">
              <Icon name="doc" className="h-4 w-4" /> {d.label}
              <span className="sr-only">(PDF, opens in new tab)</span>
            </a>
          ))}
          {otherLinks.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-bold">
              {l.label} →
            </a>
          ))}
          {liveLink && (
            <a href={liveLink.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-bold">
              {liveLink.label} →
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function MediaViewer({ project: p }: { project: Project }) {
  const shots = p.screenshots.length ? p.screenshots : p.cover ? [p.cover] : [];
  const videos = p.videos?.length ? p.videos : p.video ? [p.video] : [];
  // tab: screenshot index (number) or video index ('v0', 'v1'…)
  const [tab, setTab] = useState<number | string>(shots.length ? 0 : 'v0');
  useEffect(() => setTab(shots.length ? 0 : 'v0'), [p.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!shots.length && !videos.length) return null;
  const visible = shots.slice(0, 4);
  const current = typeof tab === 'number' ? shots[tab] : null;
  const activeVideo = typeof tab === 'string' ? videos[Number(tab.slice(1))] : undefined;
  const thumbCols = Math.min(Math.max(visible.length + videos.length, 5), 6);
  const host = (() => {
    try {
      return p.links[0] ? new URL(p.links[0].href).host : '';
    } catch {
      return '';
    }
  })();

  return (
    <section aria-label="Screenshots and video">
      {activeVideo ? (
        <div className="overflow-hidden rounded-2xl bg-ink">
          <div className="aspect-video" key={activeVideo.src}>
            {activeVideo.kind === 'embed' ? (
              <iframe
                src={activeVideo.src}
                title={`${p.name}: ${activeVideo.title || 'video'}`}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : (
              <video src={activeVideo.src} poster={activeVideo.poster ?? undefined} controls preload="metadata" className="h-full w-full">
                <track kind="captions" />
              </video>
            )}
          </div>
        </div>
      ) : current ? (
        <div className="overflow-hidden rounded-2xl ring-1 ring-ring">
          <div className="flex items-center gap-1.5 bg-[#EEEBE3] px-3.5 py-2.5">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#E8603C]" />
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#E2B04A]" />
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#1F9D74]" />
            {host && <span className="ml-2.5 truncate text-xs text-muted">{host}</span>}
          </div>
          <a href={current.src} target="_blank" rel="noopener" aria-label="Open full-size screenshot" className="block aspect-video bg-[#E2DFF5]">
            <img src={current.src} alt={`${p.name} — screenshot ${(tab as number) + 1}`} className="h-full w-full object-contain" decoding="async" />
          </a>
        </div>
      ) : null}

      <div className="mt-2.5 grid gap-2" style={{ gridTemplateColumns: `repeat(${thumbCols}, minmax(0, 1fr))` }}>
        {visible.map((s, i) => (
          <button
            key={s.src}
            type="button"
            aria-pressed={tab === i}
            aria-label={`Show screenshot ${i + 1}`}
            onClick={() => setTab(i)}
            className="aspect-[16/10] min-h-11 overflow-hidden rounded-[10px] border-[2.5px] bg-[#E2DFF5]"
            style={{ borderColor: tab === i ? 'var(--accent)' : 'transparent' }}
          >
            <img src={s.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
          </button>
        ))}
        {videos.map((v, i) => {
          const id = `v${i}`;
          const label = v.title || (videos.length > 1 ? `Video ${i + 1}` : 'Video');
          return (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              aria-label={`Play ${label}`}
              title={label}
              onClick={() => setTab(id)}
              className="flex aspect-[16/10] min-h-11 items-center justify-center gap-1 overflow-hidden rounded-[10px] border-[2.5px] bg-ink px-1 text-xs font-bold text-white"
              style={{ borderColor: tab === id ? 'var(--accent)' : 'transparent' }}
            >
              <Icon name="play" className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}{v.duration && videos.length === 1 ? ` ${v.duration}` : ''}</span>
            </button>
          );
        })}
      </div>
      {shots.length > 4 && (
        <details className="mt-3 text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold text-accent-ink">{shots.length - 4} more screenshots</summary>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {shots.slice(4).map((s, i) => (
              <button key={s.src} type="button" onClick={() => setTab(i + 4)} className="aspect-video overflow-hidden rounded-lg ring-1 ring-ring" aria-label={`Show screenshot ${i + 5}`}>
                <img src={s.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}

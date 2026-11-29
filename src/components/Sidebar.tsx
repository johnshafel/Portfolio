import type { ReactNode } from 'react';
import type { Content, Route } from '../types';
import { initials, readableOn } from '../lib/hooks';
import { Icon } from './ui';

type Props = {
  content: Content;
  route: Route;
  onNavigate: (r: Route) => void;
  onEnquiry: () => void;
  className?: string;
  /** phone menu: no toolbar, so offer the CV here */
  showCv?: boolean;
};

export function Sidebar({ content, route, onNavigate, onEnquiry, className = '', showCv = false }: Props) {
  const { profile, companies } = content;
  return (
    <aside aria-label="Sidebar" className={`on-dark flex flex-col gap-5 bg-ink px-3.5 py-5 text-[#E9E7F5] ${className}`}>
      <div className="flex items-center gap-3 px-1.5">
        {profile.avatar ? (
          <img src={profile.avatar.thumb} alt="" className="h-11 w-11 rounded-xl object-cover" />
        ) : (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent font-pixel text-lg font-bold text-white" aria-hidden="true">
            {initials(profile.name || 'P')}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-bold">{profile.name || 'Portfolio'}</p>
          <p className="line-clamp-2 text-[13px] leading-snug text-[#A6A3C2]">{profile.role}</p>
        </div>
      </div>

      <nav aria-label="Portfolio" className="-mx-1 flex flex-1 flex-col gap-1 overflow-y-auto px-1">
        <NavItem active={route.view === 'overview'} onClick={() => onNavigate({ view: 'overview' })} icon={<Icon name="grid" className="h-[18px] w-[18px]" />}>
          Overview
        </NavItem>

        <Label>Work Experience</Label>
        {companies.map((c) => {
          const active = route.view === 'company' && route.companyId === c.id;
          const openProject = route.view === 'company' ? route.projectId : undefined;
          return (
            <div key={c.id} className="flex flex-col gap-1">
            <NavItem
              active={active && !openProject}
              onClick={() => onNavigate({ view: 'company', companyId: c.id })}
              icon={
                c.logo ? (
                  <img src={c.logo.thumb} alt="" className="h-6 w-6 rounded-md bg-white object-contain" />
                ) : (
                  <span aria-hidden="true" className="grid h-6 w-6 place-items-center rounded-md font-pixel text-xs font-bold text-white" style={{ background: readableOn(c.color) }}>
                    {c.initial}
                  </span>
                )
              }
            >
              <span className="min-w-0 flex-1 truncate">{c.name}</span>
            </NavItem>
            {active && c.projects.length > 0 && (
              <div className="mb-1 ml-[22px] border-l border-white/15 pl-2.5">
                <p className="px-2 pb-0.5 pt-1.5 text-[11px] font-bold uppercase tracking-[.08em] text-[#A6A3C2]">Projects</p>
                <ul>
                  {c.projects.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => onNavigate({ view: 'company', companyId: c.id, projectId: p.id })}
                        aria-current={openProject === p.id ? 'page' : undefined}
                        className={`flex min-h-11 w-full items-center rounded-lg px-2 text-left text-[13px] leading-snug transition-colors ${
                          openProject === p.id ? 'bg-white font-semibold text-ink' : 'text-[#CFCCE3] hover:bg-white/[.08]'
                        }`}
                      >
                        {p.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            </div>
          );
        })}
        {companies.length === 0 && <p className="px-3 py-2 text-sm text-[#A6A3C2]">No companies yet</p>}

        <Label>Personal</Label>
        <NavItem active={route.view === 'ai'} onClick={() => onNavigate({ view: 'ai' })} icon={<Icon name="wrench" className="h-[18px] w-[18px]" />}>
          AI tools
        </NavItem>
        <NavItem active={route.view === 'hobbies'} onClick={() => onNavigate({ view: 'hobbies' })} icon={<Icon name="gamepad" className="h-[18px] w-[18px]" />}>
          Hobbies
        </NavItem>
        <NavItem active={false} onClick={onEnquiry} icon={<Icon name="mail" className="h-[18px] w-[18px]" />}>
          Send an enquiry
        </NavItem>
        {showCv && profile.cvUrl && (
          <a href={profile.cvUrl} download={profile.resumeFileName} className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold hover:bg-white/[.08]">
            <Icon name="download" className="h-[18px] w-[18px]" /> Download Resume
          </a>
        )}
      </nav>

      {profile.availability && (
        <div className="rounded-2xl bg-[#26243D] p-3.5">
          <p className="mb-1 flex items-center gap-2 text-sm font-bold">
            <span className="inline-block h-2 w-2 bg-mint shadow-[0_0_0_3px_rgba(91,227,163,.25)]" aria-hidden="true" /> Available
          </p>
          <p className="text-[13px] leading-snug text-[#A6A3C2]">{profile.availability}</p>
        </div>
      )}
    </aside>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <p className="mx-3 mb-1 mt-3.5 font-pixel text-xs font-bold uppercase tracking-[.08em] text-[#A6A3C2]">{children}</p>;
}

function NavItem({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: ReactNode; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-11 w-full shrink-0 items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold transition-colors ${
        active ? 'bg-white text-ink' : 'text-[#E9E7F5] hover:bg-white/[.08]'
      }`}
    >
      <span className="grid w-6 shrink-0 place-items-center">{icon}</span>
      {children}
    </button>
  );
}

import type { ReactNode } from 'react';
import type { Content, Route } from '../../types';
import { readableOn } from '../../lib/hooks';
import { Icon } from '../ui';

// Icon tile colours (bg, fg) — fg passes AA on bg
const TINT = {
  violet: ['#F0EEFC', '#4B3FB0'],
  peach: ['#FCE3D7', '#B4472A'],
  mint: ['#D8F5E7', '#146B4E'],
  sand: ['#FBF0CF', '#6B5212'],
  blue: ['#E1ECFE', '#1D4ED8'],
  rose: ['#FADCE9', '#9D174D'],
} as const;
type Tint = keyof typeof TINT;

export function OverviewView({ content, onAskPixie }: { content: Content; onNavigate?: (r: Route) => void; onAskPixie: () => void }) {
  const { profile, stats } = content;
  const aboutParas = profile.about.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const linkedIn = profile.socials.find((s) => /linkedin/i.test(s.label) || /linkedin\.com/i.test(s.href));

  return (
    <section aria-labelledby="ov-title" className="fade-in flex flex-col gap-4">
      {/* Intro */}
      <div className="panel p-6 sm:p-8">
        <p className="mb-1.5 font-pixel text-[13px] font-bold uppercase tracking-[.08em] text-accent-ink">Overview</p>
        <h1 id="ov-title" className="font-pixel text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.05]">
          Hi, I'm {profile.name || '[NAME]'}.
        </h1>
        {profile.tagline && <p className="mt-3 max-w-[70ch] text-[17px] font-medium leading-relaxed text-ink">{profile.tagline}</p>}
        {aboutParas.map((p, i) => (
          <p key={i} className="mt-3 max-w-[70ch] leading-relaxed text-muted">
            {p}
          </p>
        ))}
        <div className="mt-5 flex flex-wrap gap-2.5">
          {profile.cvUrl && (
            <a
              href={profile.cvUrl}
              download={profile.resumeFileName}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold !text-white hover:bg-black"
            >
              <Icon name="download" className="h-4 w-4" /> Download Resume
            </a>
          )}
          <button
            type="button"
            onClick={onAskPixie}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-tint px-4 text-sm font-semibold text-accent-deep hover:bg-[#E4E0FA]"
          >
            <span className="inline-block h-2.5 w-2.5 bg-accent" aria-hidden="true" /> Ask Spixi
          </button>
          {linkedIn && (
            <a
              href={linkedIn.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold !text-ink ring-1 ring-ring hover:bg-page"
            >
              <Icon name="link" className="h-4 w-4" /> LinkedIn
            </a>
          )}
        </div>
      </div>

      {/* Stats */}
      <div aria-label="Stats" role="group" className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        <div className="rounded-[18px] p-[18px] text-white" style={{ background: readableOn(profile.accent) }}>
          <p className="text-[13px] text-[#EEEBFF]">Work experience</p>
          <p className="mt-1 font-pixel text-[34px] font-bold leading-tight tabular-nums">
            {stats.companies} <span className="font-sans text-sm font-semibold">{stats.companies === 1 ? 'company' : 'companies'}</span>
          </p>
        </div>
        <div className="rounded-[18px] bg-ink p-[18px] text-white">
          <p className="text-[13px] text-[#C9C6E0]">Years of experience</p>
          <p className="mt-1 font-pixel text-[34px] font-bold leading-tight tabular-nums">{stats.yearsExperience}+</p>
        </div>
      </div>

      {/* Facts: Current role · Focus · Based in · Education (two per row when there's room) */}
      <div className="grid gap-3 md:grid-cols-2">
        {profile.currentRole && <Fact icon="role" tint="violet" label="Current role" value={profile.currentRole} />}
        {profile.focus && <Fact icon="target" tint="mint" label="Focus" value={profile.focus} />}
        {profile.basedIn && <Fact icon="pin" tint="peach" label="Based in" value={profile.basedIn} />}
        {profile.education && <Fact icon="book" tint="sand" label="Education" value={profile.education} />}
        {profile.extra.map((x) => (
          <Fact key={x.label} icon="star" tint="blue" label={x.label} value={x.value} />
        ))}
      </div>

      {/* Certifications */}
      {profile.certifications.length > 0 && (
        <Block icon="star" tint="blue" title="Certifications">
          <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {profile.certifications.map((c) => (
              <li key={c.name} className="flex items-start gap-3">
                <span aria-hidden="true" className="mt-[7px] h-2 w-2 shrink-0 bg-accent" />
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug">{c.name}</span>
                  <span className="block text-sm text-muted">{[c.issuer, c.date].filter(Boolean).join(' · ')}</span>
                </span>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {/* Skills */}
      {profile.skillGroups.length > 0 && (
        <Block icon="grid" tint="rose" title="Skills">
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
            {profile.skillGroups.map((g) => (
              <div key={g.name}>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-[.06em] text-muted">{g.name}</h3>
                <ul className="flex flex-wrap gap-1.5">
                  {g.items.map((s) => (
                    <li key={s} className="rounded-lg bg-tint px-2.5 py-[5px] text-[13px] font-semibold text-accent-deep">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Block>
      )}
    </section>
  );
}

function IconTile({ icon, tint }: { icon: Parameters<typeof Icon>[0]['name']; tint: Tint }) {
  const [bg, fg] = TINT[tint];
  return (
    <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: bg, color: fg }}>
      <Icon name={icon} className="h-[18px] w-[18px]" />
    </span>
  );
}

function Fact({ icon, tint, label, value }: { icon: Parameters<typeof Icon>[0]['name']; tint: Tint; label: string; value: string }) {
  return (
    <div className="card flex items-start gap-3.5 p-5">
      <IconTile icon={icon} tint={tint} />
      <div className="min-w-0">
        <p className="text-[13px] text-muted">{label}</p>
        <p className="mt-0.5 font-semibold leading-snug">{value}</p>
      </div>
    </div>
  );
}

function Block({ icon, tint, title, children }: { icon: Parameters<typeof Icon>[0]['name']; tint: Tint; title: string; children: ReactNode }) {
  return (
    <div className="card p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3.5">
        <IconTile icon={icon} tint={tint} />
        <h2 className="font-pixel text-xl font-bold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

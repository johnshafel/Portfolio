import type { Content, Route } from '../../types';
import { readableOn } from '../../lib/hooks';
import { Icon } from '../ui';

// Per-card icon tints from the design (bg, fg) — fg passes AA on bg
const TINTS: [string, string][] = [
  ['#F0EEFC', '#4B3FB0'],
  ['#FCE3D7', '#B4472A'],
  ['#D8F5E7', '#146B4E'],
  ['#FBF0CF', '#6B5212'],
];

export function OverviewView({ content, onAskPixie }: { content: Content; onNavigate?: (r: Route) => void; onAskPixie: () => void }) {
  const { profile, stats } = content;
  const details = [
    { icon: 'role' as const, label: 'Current role', value: profile.currentRole },
    { icon: 'pin' as const, label: 'Based in', value: profile.basedIn },
    { icon: 'target' as const, label: 'Focus', value: profile.focus },
    { icon: 'book' as const, label: 'Education', value: profile.education },
    ...profile.extra.map((x) => ({ icon: 'star' as const, label: x.label, value: x.value })),
  ].filter((d) => d.value);

  return (
    <section aria-labelledby="ov-title" className="fade-in flex flex-col gap-4">
      <div className="panel p-6 sm:p-7">
        <p className="mb-1.5 font-pixel text-[13px] font-bold uppercase tracking-[.08em] text-accent-ink">Overview</p>
        <h1 id="ov-title" className="mb-2 font-pixel text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.05]">
          Hi, I'm {profile.name || '[NAME]'}.
        </h1>
        <p className="max-w-[620px] text-base text-muted">
          {profile.tagline} Open a role under Work Experience to see what I do and what I've built, or{' '}
          <button type="button" onClick={onAskPixie} className="font-semibold text-accent-ink underline decoration-2 underline-offset-2 hover:text-accent-deep">
            ask Spixi
          </button>
          .
        </p>
      </div>

      <div aria-label="Stats" role="group" className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        <div className="rounded-[18px] p-[18px] text-white" style={{ background: readableOn(profile.accent) }}>
          <p className="text-[13px] text-[#EEEBFF]">Work experience</p>
          <p className="mt-1 font-pixel text-[34px] font-bold leading-tight tabular-nums">
            {stats.companies} <span className="font-sans text-sm font-semibold">{stats.companies === 1 ? 'company' : 'companies'}</span>
          </p>
        </div>
        <div className="rounded-[18px] bg-ink p-[18px] text-white">
          <p className="text-[13px] text-[#C9C6E0]">Years of experience</p>
          <p className="mt-1 font-pixel text-[34px] font-bold leading-tight tabular-nums">{stats.yearsExperience}</p>
        </div>
      </div>

      {details.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
          {details.map((d, i) => {
            const [bg, fg] = TINTS[i % TINTS.length]!;
            return (
              <div key={d.label} className="card flex items-start gap-3 p-[18px]">
                <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px]" style={{ background: bg, color: fg }}>
                  <Icon name={d.icon} className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] text-muted">{d.label}</p>
                  <p className="mt-0.5 font-bold leading-snug">{d.value}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

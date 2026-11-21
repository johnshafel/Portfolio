import type { ReactNode } from 'react';
import type { Company } from '../types';
import { readableOn } from '../lib/hooks';

export function Chip({ children, tone = 'tint' }: { children: ReactNode; tone?: 'tint' | 'plain' }) {
  return (
    <span
      className={`inline-flex items-center rounded-lg px-2.5 py-[5px] text-[13px] font-semibold ${
        tone === 'tint' ? 'bg-tint text-accent-deep' : 'bg-page text-ink ring-1 ring-ring'
      }`}
    >
      {children}
    </span>
  );
}

export function CompanyBadge({ company, size = 32, rounded = 8 }: { company: Company; size?: number; rounded?: number }) {
  if (company.logo) {
    return <img src={company.logo.thumb} alt="" width={size} height={size} className="shrink-0 bg-white object-contain" style={{ width: size, height: size, borderRadius: rounded }} />;
  }
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center font-pixel font-bold text-white"
      style={{ width: size, height: size, background: readableOn(company.color), fontSize: size * 0.44, borderRadius: rounded }}
    >
      {company.initial}
    </span>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="font-pixel text-lg text-ink">{children}</h2>
      {action}
    </div>
  );
}

export function PixieButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white hover:brightness-95"
    >
      <span className="inline-block h-2.5 w-2.5 bg-mint" aria-hidden="true" />
      {children}
    </button>
  );
}

/** Tiny inline icons (stroke = currentColor) */
export function Icon({ name, className = 'h-5 w-5' }: { name: 'role' | 'pin' | 'target' | 'cap' | 'star' | 'search' | 'download' | 'menu' | 'doc' | 'link' | 'play' | 'home' | 'spark' | 'tree' | 'mail' | 'grid' | 'wrench' | 'gamepad' | 'shuffle' | 'send' | 'book'; className?: string }) {
  const p: Record<string, ReactNode> = {
    role: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>,
    pin: <><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z" /><circle cx="12" cy="10" r="2.5" /></>,
    target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="1" /></>,
    cap: <><path d="m2 9 10-5 10 5-10 5L2 9Z" /><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" /></>,
    star: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
    download: <><path d="M12 4v11" /><path d="m7 10 5 5 5-5" /><path d="M5 20h14" /></>,
    menu: <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>,
    doc: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /></>,
    link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
    play: <path d="M8 5v14l11-7z" />,
    home: <><path d="m3 11 9-7 9 7" /><path d="M5 10v10h14V10" /></>,
    spark: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />,
    tree: <><path d="M12 21v-8" /><path d="M12 13 6 7M12 13l6-6M12 9V3" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 7l9 6 9-6" /></>,
    grid: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
    wrench: <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" />,
    gamepad: <><path d="M6 9h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 0 1 2 14v-1a4 4 0 0 1 4-4z" /><path d="M7 11.5v3M5.5 13h3" /></>,
    shuffle: <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />,
    send: <path d="M4 12l16-8-6 16-2-7z" />,
    book: <><path d="M4 19.5V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-1.5z" /><path d="M9 7h6" /></>,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {p[name]}
    </svg>
  );
}

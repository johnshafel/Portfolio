import { useEffect, useRef, useState } from 'react';
import type { HobbyBranch, HobbyItem } from '../../types';
import { PixieSprite } from '../../pixie/PixieSprite';
import { readableOn } from '../../lib/hooks';
import { Icon } from '../ui';

/**
 * Hobbies: header card · tree map · brief card for the selected hobby.
 * Wide (desktop/tablet): Spixi at the TOP, the tree grows downward into branches and leaves.
 * Narrow (phone): vertical indented tree, Spixi at the top.
 */

type Sel = { branch: string | null; item: string | null };

// Geometry in a 1000 × 620 viewBox (top-down tree)
const LEAF_DX = [-75, 0, 75];
const LEAF_Y = [508, 548, 508];
const CAT_Y = 370;
const SPARKS: [string, number, string, number][] = [
  ['12%', 8, '#5BE3A3', 0],
  ['32%', 6, '#F2C14E', 1.5],
  ['68%', 8, '#E84A8C', 3],
  ['88%', 6, '#8F82FF', 4.2],
];
const GRID_BG = {
  backgroundColor: '#1B1A2E',
  backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
  backgroundSize: '16px 16px',
};
const tint = (c: string) => `color-mix(in srgb, ${c} 18%, #ffffff)`;
const pct = (x: number, y: number) => ({ left: `${x / 10}%`, top: `${(y / 620) * 100}%` });

export function HobbyPlayground({ branches, compact }: { branches: HobbyBranch[]; compact: boolean }) {
  const [sel, setSel] = useState<Sel>({ branch: null, item: null });
  const [bubble, setBubble] = useState("Hi! I'm Spixi. Tap a branch — or hit Shuffle and I'll pick something.");
  const [talking, setTalking] = useState(false);
  const talkT = useRef<number>();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e!.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const speak = (text: string) => {
    setBubble(text);
    setTalking(true);
    window.clearTimeout(talkT.current);
    talkT.current = window.setTimeout(() => setTalking(false), 1200);
  };
  const pickBranch = (b: HobbyBranch) => {
    setSel({ branch: b.id, item: null });
    speak(`These are my ${lowerFirst(b.label)} — tap one to hear more.`);
  };
  const pickItem = (b: HobbyBranch, it: HobbyItem) => {
    setSel({ branch: b.id, item: it.id });
    speak(`${b.label}: ${it.name}${it.note ? ` — ${it.note}` : ''}`);
  };
  const shuffle = () => {
    const all = branches.flatMap((b) => b.items.slice(0, 3).map((it) => ({ b, it })));
    if (!all.length) return;
    let pick = all[Math.floor(Math.random() * all.length)]!;
    if (all.length > 1) while (pick.it.id === sel.item && pick.b.id === sel.branch) pick = all[Math.floor(Math.random() * all.length)]!;
    setSel({ branch: pick.b.id, item: pick.it.id });
    speak(`Shuffle! Right now I'm into ${pick.it.name} (${pick.b.label}).`);
  };

  const vertical = compact || width < 680;
  const branch = branches.find((b) => b.id === sel.branch) ?? null;
  const item = branch?.items.find((i) => i.id === sel.item) ?? null;
  const tree = { branches, sel, bubble, talking, onBranch: pickBranch, onItem: pickItem };

  return (
    <section aria-labelledby="hb-title" className="fade-in flex flex-col gap-4">
      <div className="panel flex flex-wrap items-center justify-between gap-3.5 px-6 py-[22px]">
        <div className="min-w-0">
          <h1 id="hb-title" className="font-pixel text-[32px] font-bold leading-[1.1]">
            Hobbies
          </h1>
          <p className="mt-1 text-muted">What I do when I'm not building dashboards. Tap a hobby to read about it.</p>
        </div>
        <button
          type="button"
          onClick={shuffle}
          className="flex min-h-12 items-center gap-2 rounded-xl bg-ink px-[18px] text-sm font-bold text-white shadow-[4px_4px_0_var(--accent)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_var(--accent)]"
        >
          <Icon name="shuffle" className="h-[18px] w-[18px]" /> Shuffle with Spixi
        </button>
      </div>

      <div ref={wrapRef}>
        {branches.length === 0 ? (
          <p className="card p-5 text-muted">Hobbies coming soon.</p>
        ) : vertical ? (
          <VerticalTree {...tree} />
        ) : (
          <WideTree {...tree} width={width} />
        )}
      </div>

      <div aria-live="polite">{branch && <Brief branch={branch} item={item} onItem={(it) => pickItem(branch, it)} />}</div>
    </section>
  );
}

/* ───── Brief card: the selected hobby (or, with only a branch selected, its items) ───── */
function Brief({ branch, item, onItem }: { branch: HobbyBranch; item: HobbyItem | null; onItem: (it: HobbyItem) => void }) {
  const ink = readableOn(branch.color);
  const chip = (it: HobbyItem) => (
    <button key={it.id} type="button" onClick={() => onItem(it)} className="min-h-11 rounded-full border-[1.5px] px-4 text-sm font-semibold text-ink hover:bg-page" style={{ borderColor: branch.color }}>
      {it.name}
    </button>
  );
  if (!item) {
    return (
      <div className="fade-in panel px-6 py-5">
        <p className="text-xs font-bold uppercase tracking-[.06em]" style={{ color: ink }}>
          {branch.label}
        </p>
        <h2 className="mt-1 font-pixel text-[22px] font-bold">Pick one to read more</h2>
        <div className="mt-3 flex flex-wrap gap-2">{branch.items.map(chip)}</div>
      </div>
    );
  }
  const others = branch.items.filter((i) => i.id !== item.id);
  const m = item.media;
  return (
    <article key={item.id} className="fade-in panel grid overflow-hidden md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="aspect-[16/10] md:aspect-auto md:min-h-[240px]" style={{ background: tint(branch.color) }}>
        {m?.kind === 'image' && <img src={m.src} alt="" className="h-full w-full object-cover" />}
        {m?.kind === 'video' && <video src={m.src} poster={m.thumb ?? undefined} muted loop playsInline autoPlay controls className="h-full w-full object-cover" />}
        {!m && (
          <div className="grid h-full place-items-center font-pixel text-6xl font-bold" style={{ color: ink }} aria-hidden="true">
            {item.name.replace(/[^\p{L}\p{N}]/gu, '')[0] ?? '?'}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2 p-6">
        <p className="text-xs font-bold uppercase tracking-[.06em]" style={{ color: ink }}>
          {branch.label}
        </p>
        <h2 className="font-pixel text-[26px] font-bold leading-tight">{item.name}</h2>
        {item.note && <p className="text-[17px] leading-relaxed">{item.note}</p>}
        {item.brief && <p className="whitespace-pre-line leading-relaxed text-muted">{item.brief}</p>}
        {!item.note && !item.brief && <p className="text-muted">More about this one soon.</p>}
        {others.length > 0 && (
          <div className="mt-auto pt-3">
            <p className="mb-2 text-xs font-semibold text-muted">More {lowerFirst(branch.label)}</p>
            <div className="flex flex-wrap gap-2">{others.map(chip)}</div>
          </div>
        )}
      </div>
    </article>
  );
}

type TreeProps = {
  branches: HobbyBranch[];
  sel: Sel;
  bubble: string;
  talking: boolean;
  onBranch: (b: HobbyBranch) => void;
  onItem: (b: HobbyBranch, it: HobbyItem) => void;
};

function WideTree({ branches, sel, bubble, talking, onBranch, onItem, width }: TreeProps & { width: number }) {
  const shown = branches.slice(0, 6);
  const xs = shown.length === 1 ? [500] : shown.map((_, i) => 150 + (i * 700) / (shown.length - 1));
  const cell = Math.max(4, Math.min(7, Math.floor(width / 140)));
  // Trunk starts just under Spixi's shadow (sprite is 18 cells tall + shadow), converted to viewBox units
  const spriteBottomPx = 18 + cell * 18 + cell * 2;
  const trunkStart = Math.min(280, Math.round((spriteBottomPx / (width * 0.62)) * 620) + 4);

  return (
    <div className="relative w-full overflow-hidden rounded-[22px]" style={{ aspectRatio: '1000 / 620', ...GRID_BG }}>
      {SPARKS.map(([left, size, color, delay]) => (
        <span key={left} aria-hidden="true" className="float-px absolute bottom-0" style={{ left, width: size, height: size, background: color, animationDuration: '6s', animationDelay: `${delay}s` }} />
      ))}

      <svg viewBox="0 0 1000 620" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d={`M500 ${trunkStart} L500 285`} className="grow" stroke="#F4EFE6" strokeWidth="5" strokeLinecap="round" fill="none" style={{ animationDelay: '0s' }} />
        {shown.map((b, ci) => {
          const X = xs[ci]!;
          return (
            <g key={b.id}>
              <path d={`M500 285 C500 330 ${X} 315 ${X} ${CAT_Y - 18}`} className="grow" stroke={b.color} strokeWidth="4" strokeLinecap="round" fill="none" style={{ animationDelay: `${0.4 + ci * 0.15}s` }} />
              {b.items.slice(0, 3).map((it, j) => (
                <path
                  key={it.id}
                  d={`M${X} ${CAT_Y + 18} Q${X} 450 ${X + LEAF_DX[j]!} ${LEAF_Y[j]! - 16}`}
                  className="grow"
                  stroke={b.color}
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                  style={{ animationDelay: `${0.9 + (ci * 3 + j) * 0.08}s` }}
                />
              ))}
            </g>
          );
        })}
      </svg>

      {shown.map((b, ci) => {
        const X = xs[ci]!;
        const bOn = sel.branch === b.id;
        return (
          <div key={b.id}>
            <button
              type="button"
              onClick={() => onBranch(b)}
              aria-pressed={bOn}
              className="pop absolute z-10 min-h-11 whitespace-nowrap rounded-xl border-[3px] px-4 font-pixel text-[15px] font-bold text-white shadow-[4px_4px_0_rgba(0,0,0,0.4)]"
              style={{ ...pct(X, CAT_Y), background: readableOn(b.color), borderColor: bOn ? '#FFFFFF' : readableOn(b.color), animationDelay: `${0.55 + ci * 0.15}s` }}
            >
              {b.label}
            </button>
            {b.items.slice(0, 3).map((it, j) => {
              const on = bOn && sel.item === it.id;
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => onItem(b, it)}
                  aria-pressed={on}
                  aria-label={`${b.label}: ${it.name}`}
                  title={it.name}
                  className="pop absolute z-10 flex min-h-11 items-center justify-center rounded-[10px] border-2 px-1.5 py-1 text-center font-semibold leading-tight text-white"
                  style={{
                    ...pct(X + LEAF_DX[j]!, LEAF_Y[j]!),
                    width: '7.2%',
                    minWidth: 44,
                    fontSize: width > 900 ? 12 : 10.5,
                    borderColor: b.color,
                    background: on ? readableOn(b.color) : '#1B1A2E',
                    animationDelay: `${1.3 + (ci * 3 + j) * 0.08}s`,
                  }}
                >
                  <span className="line-clamp-2 break-words">{it.name}</span>
                </button>
              );
            })}
          </div>
        );
      })}

      {/* Spixi at the top: the root of the tree */}
      <div className="absolute left-1/2 top-[18px] z-10 -translate-x-1/2">
        <PixieSprite cell={cell} talking={talking} />
      </div>
      <p
        aria-live="polite"
        className="absolute top-[6%] z-10 max-w-[28%] rounded-[2px_12px_12px_12px] bg-white px-3 py-2.5 text-[13px] font-semibold leading-[1.35] text-ink shadow-[4px_4px_0_rgba(0,0,0,0.35)]"
        style={{ left: `calc(50% + ${cell * 9 + 12}px)` }}
      >
        {bubble}
      </p>
    </div>
  );
}

function VerticalTree({ branches, sel, bubble, talking, onBranch, onItem }: TreeProps) {
  return (
    <div className="rounded-[22px] px-4 py-5 text-white" style={GRID_BG}>
      <div className="mb-[18px] flex items-end gap-3">
        <div className="shrink-0">
          <PixieSprite cell={5} talking={talking} />
        </div>
        <p aria-live="polite" className="mb-5 rounded-[12px_12px_12px_2px] bg-white px-3 py-2.5 text-[13px] font-semibold leading-[1.35] text-ink">
          {bubble}
        </p>
      </div>
      {branches.map((b, bi) => {
        const bOn = sel.branch === b.id;
        return (
          <div key={b.id} className="pop-row ml-3.5 border-l-[3px] pb-3.5 pl-4" style={{ borderColor: b.color, animationDelay: `${bi * 0.12}s` }}>
            <button
              type="button"
              onClick={() => onBranch(b)}
              aria-pressed={bOn}
              className="-ml-[30px] min-h-11 rounded-xl border-[3px] px-3.5 font-pixel text-[15px] font-bold text-white"
              style={{ background: readableOn(b.color), borderColor: bOn ? '#FFFFFF' : readableOn(b.color) }}
            >
              {b.label}
            </button>
            <ul className="mt-2 flex flex-col gap-1.5">
              {b.items.slice(0, 3).map((it) => {
                const on = bOn && sel.item === it.id;
                return (
                  <li key={it.id} className="flex items-center gap-2">
                    <span aria-hidden="true" className="h-[3px] w-3.5 shrink-0" style={{ background: b.color }} />
                    <button
                      type="button"
                      onClick={() => onItem(b, it)}
                      aria-pressed={on}
                      aria-label={`${b.label}: ${it.name}`}
                      className="min-h-11 rounded-[10px] border-2 px-3 text-left text-[13px] font-semibold text-white"
                      style={{ borderColor: b.color, background: on ? readableOn(b.color) : '#1B1A2E' }}
                    >
                      {it.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0]!.toLowerCase() + s.slice(1) : s);

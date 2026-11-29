import { useEffect, useRef, useState } from 'react';
import type { ChatEngine, Enquiry } from './engine';
import { PixieSprite } from './PixieSprite';
import { Icon } from '../components/ui';

type Props = {
  engine: ChatEngine;
  cell: number;
  /** height of the pixel-grid header band (design: 230 desktop · 210 drawer · 180 phone) */
  headH?: number;
  onClose?: () => void;
  autoFocus?: boolean;
  className?: string;
};

const PLACEHOLDERS: Record<string, string> = {
  name: 'Your name…',
  email: 'you@company.com',
  company: 'Company name…',
  need: 'What you need…',
  details: 'Timeline, budget, links…',
};

export function PixieChat({ engine, cell, headH = 230, onClose, autoFocus, className = '' }: Props) {
  const [text, setText] = useState('');
  // Suggestions tray: open by default; tapping the answers tucks it away, and it stays as the visitor left it
  const [chipsOpen, setChipsOpen] = useState(true);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [engine.messages.length, engine.typing]);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    engine.send(text);
    setText('');
  };

  return (
    <section aria-label="Spixi, the portfolio assistant" className={`flex h-full min-h-0 flex-col overflow-hidden bg-white ${className}`}>
      {/* Header band: name + status on top, Spixi centred at the bottom */}
      <header
        className="on-dark relative flex shrink-0 items-end justify-center pb-[18px]"
        style={{
          height: headH,
          backgroundColor: '#1B1A2E',
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '12px 12px',
        }}
      >
        <div className="absolute left-4 right-3 top-3 flex items-center justify-between gap-2 text-[#E9E7F5]">
          <h2 className="flex items-center gap-2 font-pixel text-lg font-bold">
            Spixi
            <span className="rounded-md bg-[#F2C14E] px-1.5 py-0.5 font-sans text-[10px] font-bold uppercase tracking-wider text-ink">Beta</span>
          </h2>
          <div className="flex items-center gap-2.5">
            <p className="flex items-center gap-1.5 text-xs text-[#C9C6E0]" aria-live="polite">
              <span className="inline-block h-2 w-2 bg-mint" aria-hidden="true" />
              {engine.typing ? 'typing…' : 'Online'}
            </p>
            {onClose && (
              <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-xl bg-[#26243D] text-white hover:bg-[#33304F]" aria-label="Close chat">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            )}
          </div>
        </div>
        <PixieSprite cell={cell} talking={engine.talking || engine.typing} />
      </header>

      {/* Messages */}
      <div
        ref={listRef}
        onClick={() => setChipsOpen(false)}
        className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto bg-[#FAF9F6] p-4"
        aria-live="polite"
        aria-relevant="additions"
      >
        <p role="note" className="flex gap-2 rounded-xl bg-[#FFF6DB] px-3 py-2.5 text-[12.5px] leading-snug text-[#5C4A0E] ring-1 ring-[#F2E2A8]">
          <span aria-hidden="true" className="mt-[3px] h-2 w-2 shrink-0 bg-[#C99A1E]" />
          <span>
            <strong className="font-semibold">Experimental assistant.</strong> Spixi is still learning and is updated regularly, so answers may sometimes be
            incomplete or inaccurate. Please check the resume or send an enquiry for anything important.
          </span>
        </p>
        {engine.messages.map((m) =>
          m.kind === 'summary' ? (
            <SummaryCard key={m.id} data={JSON.parse(m.text) as Enquiry} />
          ) : (
            <div key={m.id} className={`msg-in flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
              <p
                className={`max-w-[85%] whitespace-pre-line px-[13px] py-2.5 text-sm ${
                  m.from === 'user'
                    ? 'rounded-[14px_4px_14px_14px] bg-accent text-white'
                    : `rounded-[4px_14px_14px_14px] bg-white text-ink ring-1 ${m.kind === 'error' ? 'ring-red-300' : 'ring-ring'}`
                }`}
              >
                <span className="sr-only">{m.from === 'user' ? 'You: ' : 'Spixi: '}</span>
                {m.text}
              </p>
            </div>
          ),
        )}
        {engine.typing && (
          <div className="typing flex w-max gap-1 rounded-[4px_14px_14px_14px] bg-white px-3.5 py-3 ring-1 ring-ring" aria-label="Spixi is typing">
            <span className="h-1.5 w-1.5 bg-muted" />
            <span className="h-1.5 w-1.5 bg-muted" />
            <span className="h-1.5 w-1.5 bg-muted" />
          </div>
        )}
      </div>

      {/* Quick replies: a collapsible tray so suggestions never crowd out the answer */}
      {engine.chips.length > 0 && (
        <div className="shrink-0 border-t border-ring bg-white">
          <button
            type="button"
            onClick={() => setChipsOpen((o) => !o)}
            aria-expanded={chipsOpen}
            aria-controls="spixi-suggestions"
            className="flex min-h-11 w-full items-center justify-between gap-2 px-3.5 text-left text-xs font-semibold text-muted hover:text-ink"
          >
            <span className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
              Suggestions
              <span className="rounded-full bg-tint px-1.5 py-px text-[11px] font-bold text-accent-deep">{engine.chips.length}</span>
            </span>
            <span className="flex items-center gap-1">
              {chipsOpen ? 'Hide' : 'Show'}
              <svg viewBox="0 0 24 24" className={`h-4 w-4 transition-transform ${chipsOpen ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </span>
          </button>
          {chipsOpen && (
            <div id="spixi-suggestions" className="flex flex-wrap gap-x-1.5 px-3 pb-1.5">
              {engine.chips.map((c) => (
                // 44px tall tap area around a compact pill
                <button
                  key={c}
                  type="button"
                  disabled={engine.step === 'sending'}
                  onClick={() => engine.send(c)}
                  className="group -my-0.5 flex min-h-11 max-w-full items-center disabled:opacity-50"
                >
                  <span className="truncate rounded-full border border-ink/70 bg-white px-2.5 py-1 text-xs font-semibold text-ink group-hover:bg-page">{c}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Input */}
      <form onSubmit={submit} noValidate className="flex shrink-0 gap-2 px-3.5 pb-3.5 pt-3">
        <label htmlFor="pixie-input" className="sr-only">
          Message Spixi
        </label>
        <input
          id="pixie-input"
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={PLACEHOLDERS[engine.step] ?? 'Ask Spixi anything…'}
          type="text"
          inputMode={engine.step === 'email' ? 'email' : 'text'}
          autoComplete={engine.step === 'email' ? 'email' : engine.step === 'name' ? 'name' : 'off'}
          maxLength={2000}
          className="min-h-[46px] min-w-0 flex-1 rounded-xl border-[1.5px] border-[#D9D5CA] bg-white px-3.5 text-base text-ink outline-none placeholder:text-muted focus:border-accent"
        />
        <button type="submit" className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-xl bg-accent text-white hover:brightness-95" aria-label="Send">
          <Icon name="send" className="h-[18px] w-[18px]" />
        </button>
      </form>
    </section>
  );
}

function SummaryCard({ data }: { data: Enquiry }) {
  const rows: [string, string][] = [
    ['Name', data.name],
    ['Email', data.email],
    ['Company', data.company],
    ['Needs', data.need],
    ['Details', data.details || '—'],
  ];
  return (
    <div className="msg-in w-[90%] rounded-[14px] bg-white p-3.5 text-[13px] shadow-[0_0_0_2px_#1B1A2E,4px_4px_0_#1B1A2E]">
      <p className="mb-2 font-pixel text-[15px] font-bold">Enquiry summary</p>
      {rows.map(([k, v]) => (
        <p key={k} className="break-words">
          <strong>{k}:</strong> {v || '—'}
        </p>
      ))}
    </div>
  );
}

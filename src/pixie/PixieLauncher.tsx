import { useEffect, useRef, type ReactNode } from 'react';
import { PixieSprite } from './PixieSprite';

export function PixieLauncher({ onOpen, unread }: { onOpen: () => void; unread: boolean }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="pixie-bob fixed right-4 z-30 flex min-h-16 items-center gap-2.5 rounded-[18px] bg-ink py-2 pl-2.5 pr-[18px] text-white shadow-[4px_4px_0_var(--accent),0_12px_28px_-10px_rgba(0,0,0,0.5)]"
      style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      aria-label={unread ? 'Chat with Spixi (new message)' : 'Chat with Spixi'}
    >
      <PixieSprite cell={3} idle={false} />
      <span className="font-pixel text-[15px] font-bold">Ask Spixi</span>
      {unread && <span className="absolute -right-1 -top-1 h-3.5 w-3.5 border-2 border-ink bg-mint" aria-hidden="true" />}
    </button>
  );
}

/** Tablet: right-side drawer (420px) with dim backdrop. Phone: full-screen sheet. */
export function ChatOverlay({ mode, open, onClose, children }: { mode: 'drawer' | 'sheet'; open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const prevFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    prevFocus.current = document.activeElement as HTMLElement;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('button, input, a[href], [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0]!, last = f[f.length - 1]!;
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    if (mode === 'sheet') document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prevFocus.current?.focus?.();
    };
  }, [open, onClose, mode]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="Spixi chat">
      {mode === 'drawer' && <div className="fade-in absolute inset-0 bg-ink/45" onClick={onClose} aria-hidden="true" />}
      <div
        ref={ref}
        className={
          mode === 'drawer'
            ? 'drawer-in absolute inset-y-0 right-0 flex w-[420px] max-w-full flex-col shadow-2xl'
            : 'sheet-in absolute inset-0 flex flex-col'
        }
        style={mode === 'sheet' ? { height: '100dvh' } : undefined}
      >
        {children}
      </div>
    </div>
  );
}

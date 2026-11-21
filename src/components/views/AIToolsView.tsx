import { useMemo, useState } from 'react';
import type { AITool } from '../../types';
import { PixieButton } from '../ui';

// Icon-tile colours from the design; all pass AA with white text
const TILE = ['#6C5CE7', '#4B3FB0', '#B4472A', '#146B4E', '#2C5BD4', '#C93274', '#352B85', '#1F7A52'];

export function AIToolsView({ tools, onAskPixie }: { tools: AITool[]; onAskPixie: () => void }) {
  const cats = useMemo(() => ['All', ...new Set(tools.map((t) => t.category))], [tools]);
  const [cat, setCat] = useState('All');
  const shown = cat === 'All' ? tools : tools.filter((t) => t.category === cat);

  return (
    <section aria-labelledby="ai-title" className="fade-in flex flex-col gap-4">
      <div className="panel flex flex-wrap items-center justify-between gap-3.5 px-7 py-6">
        <div className="min-w-0">
          <h1 id="ai-title" className="mb-1.5 font-pixel text-[32px] font-bold leading-[1.1]">
            AI tools
          </h1>
          <p className="text-muted">How I use AI alongside BI work — from everyday tasks to building assistants like Spixi.</p>
        </div>
        <PixieButton onClick={onAskPixie}>Ask Spixi which tool fits</PixieButton>
      </div>

      {cats.length > 2 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cat === c}
              onClick={() => setCat(c)}
              className={`min-h-11 rounded-full border-[1.5px] border-ink px-3.5 text-[13px] font-semibold ${cat === c ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-page'}`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {tools.length === 0 && <p className="card p-5 text-muted">Tools coming soon.</p>}
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
        {shown.map((t) => {
          const i = tools.indexOf(t);
          return (
            <li key={t.id} className="card flex flex-col gap-2.5 p-[18px]">
              <div className="flex items-center gap-3">
                {t.icon ? (
                  <img src={t.icon.thumb} alt="" className="h-10 w-10 rounded-[10px] object-contain" />
                ) : (
                  <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] font-pixel text-base font-bold text-white" style={{ background: TILE[i % TILE.length] }}>
                    {t.name[0]}
                  </span>
                )}
                <div className="min-w-0">
                  <h2 className="font-pixel text-lg font-bold leading-tight">{t.name}</h2>
                  <p className="text-xs font-bold uppercase tracking-[.05em] text-muted">{t.category}</p>
                </div>
              </div>
              {t.howIUse && <p className="text-muted">{t.howIUse}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

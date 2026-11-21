import { useCallback, useEffect, useRef, useState } from 'react';
import type { Content, Route } from './types';
import { useBreakpoint, useContent, useHashRoute } from './lib/hooks';
import { useChatEngine } from './pixie/engine';
import { PixieChat } from './pixie/PixieChat';
import { ChatOverlay, PixieLauncher } from './pixie/PixieLauncher';
import { Sidebar } from './components/Sidebar';
import { Toolbar } from './components/Toolbar';
import { Icon } from './components/ui';
import { OverviewView } from './components/views/OverviewView';
import { CompanyView } from './components/views/CompanyView';
import { AIToolsView } from './components/views/AIToolsView';
import { HobbyPlayground } from './components/views/HobbyPlayground';
import { PixieSprite } from './pixie/PixieSprite';

export default function App() {
  const [state, reload] = useContent();

  if (state.status === 'loading') return <LoadingSkeleton />;
  if (state.status === 'error')
    return (
      <main className="grid min-h-dvh place-items-center p-6">
        <div className="panel max-w-md p-6 text-center">
          <PixieSprite cell={6} />
          <h1 className="mt-4 font-pixel text-2xl">Spixi tripped over a cable</h1>
          <p className="mt-2 text-muted">The portfolio content couldn't load ({state.message}).</p>
          <button type="button" onClick={reload} className="mt-4 min-h-11 rounded-xl bg-ink px-5 font-semibold text-white">
            Try again
          </button>
        </div>
      </main>
    );
  return <Dashboard content={state.data} />;
}

function Dashboard({ content }: { content: Content }) {
  const bp = useBreakpoint();
  const [route, navigate] = useHashRoute();
  const [chatOpen, setChatOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [unread, setUnread] = useState(false);
  const closeTimer = useRef<number>();

  // accent colour from profile.md (Spixi's hoodie follows it)
  useEffect(() => {
    document.documentElement.style.setProperty('--accent', content.profile.accent);
    document.title = content.profile.name ? `${content.profile.name} — Portfolio` : 'Portfolio';
  }, [content.profile.accent, content.profile.name]);

  // On phone, when Spixi navigates, close the sheet after ~1.6s so the page is visible.
  const onPixieNavigate = useCallback(() => {
    if (window.innerWidth < 760) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = window.setTimeout(() => setChatOpen(false), 1600);
    }
  }, []);

  const engine = useChatEngine({ content, navigate, onNavigate: onPixieNavigate });

  // unread dot when a bot message arrives while the chat is hidden
  const railVisible = bp === 'desktop';
  useEffect(() => {
    if (engine.lastBotAt && !chatOpen && !railVisible && engine.messages.length > 1) setUnread(true);
  }, [engine.lastBotAt]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (chatOpen || railVisible) setUnread(false);
  }, [chatOpen, railVisible]);

  const openChat = () => {
    window.clearTimeout(closeTimer.current);
    if (!railVisible) setChatOpen(true);
    else document.getElementById('pixie-input')?.focus();
  };
  const go = (r: Route) => {
    navigate(r);
    setNavOpen(false);
  };
  const startEnquiry = () => {
    setNavOpen(false);
    openChat();
    engine.startEnquiry();
  };

  const view = (() => {
    switch (route.view) {
      case 'company': {
        const c = content.companies.find((x) => x.id === route.companyId);
        if (!c) return <NotFound onHome={() => go({ view: 'overview' })} />;
        return (
          <CompanyView
            company={c}
            projectId={route.projectId}
            onNavigate={go}
            onAskAbout={(p) => {
              openChat();
              engine.askAbout(p);
            }}
          />
        );
      }
      case 'ai':
        return (
          <AIToolsView
            tools={content.aiTools}
            onAskPixie={() => {
              openChat();
              engine.send('Which tool fits my project?');
            }}
          />
        );
      case 'hobbies':
        return <HobbyPlayground branches={content.hobbies} compact={bp === 'phone'} />;
      default:
        return <OverviewView content={content} onNavigate={go} onAskPixie={openChat} />;
    }
  })();

  const sidebar = (cls: string, withCv = false) => <Sidebar content={content} route={route} onNavigate={go} onEnquiry={startEnquiry} className={cls} showCv={withCv} />;

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>

      {bp === 'phone' && (
        <header className="on-dark sticky top-0 z-30 px-3 pt-3">
          <div className="flex items-center gap-3 rounded-2xl bg-ink px-3 py-2.5 text-[#E9E7F5]">
            <button
              type="button"
              onClick={() => setNavOpen((o) => !o)}
              aria-expanded={navOpen}
              aria-controls="phone-nav"
              aria-label={navOpen ? 'Close menu' : 'Open menu'}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#26243D] text-white"
            >
              {navOpen ? <span aria-hidden="true">✕</span> : <Icon name="menu" />}
            </button>
            <p className="min-w-0 flex-1 truncate font-pixel text-[17px] font-bold">{content.profile.name || 'Portfolio'}</p>
            <p className="max-w-[40%] truncate text-[13px] text-[#C9C6E0]">{crumbLabel(content, route)}</p>
          </div>
          {navOpen && (
            <div id="phone-nav" className="fade-in mt-3 max-h-[calc(100dvh-88px)] overflow-y-auto rounded-[22px] shadow-2xl">
              {sidebar('rounded-[22px]', true)}
            </div>
          )}
        </header>
      )}

      <div
        className="grid gap-3 p-3 sm:gap-4 sm:p-4"
        style={{
          gridTemplateColumns: bp === 'desktop' ? 'clamp(220px, 18vw, 260px) minmax(0,1fr) clamp(320px, 26vw, 360px)' : bp === 'tablet' ? '220px minmax(0,1fr)' : 'minmax(0,1fr)',
        }}
      >
        {bp !== 'phone' && sidebar('sticky top-4 h-[calc(100dvh-2rem)] rounded-[22px]')}

        <main id="main" tabIndex={-1} className="flex min-w-0 flex-col gap-4 pb-28 lg:pb-4">
          {bp !== 'phone' && <Toolbar content={content} route={route} onNavigate={go} />}
          {view}
        </main>

        {bp === 'desktop' && (
          <aside className="sticky top-4 h-[calc(100dvh-2rem)] overflow-hidden rounded-[22px] bg-white ring-1 ring-ring">
            <PixieChat engine={engine} cell={9} headH={230} />
          </aside>
        )}
      </div>

      {bp !== 'desktop' && !chatOpen && <PixieLauncher onOpen={openChat} unread={unread} />}
      {bp !== 'desktop' && (
        <ChatOverlay mode={bp === 'tablet' ? 'drawer' : 'sheet'} open={chatOpen} onClose={() => setChatOpen(false)}>
          <PixieChat engine={engine} cell={bp === 'tablet' ? 8 : 7} headH={bp === 'tablet' ? 210 : 180} onClose={() => setChatOpen(false)} autoFocus={bp === 'tablet'} />
        </ChatOverlay>
      )}
    </div>
  );
}

function crumbLabel(content: Content, route: Route): string {
  if (route.view === 'company') {
    const c = content.companies.find((x) => x.id === route.companyId);
    const p = c?.projects.find((x) => x.id === route.projectId);
    return p?.name ?? c?.name ?? 'Overview';
  }
  return route.view === 'ai' ? 'AI tools' : route.view === 'hobbies' ? 'Hobbies' : 'Overview';
}

function NotFound({ onHome }: { onHome: () => void }) {
  return (
    <div className="panel p-6">
      <h1 className="font-pixel text-2xl">Nothing here</h1>
      <p className="mt-1 text-muted">That page may have been moved or renamed.</p>
      <button type="button" onClick={onHome} className="mt-4 min-h-11 rounded-xl bg-ink px-4 font-semibold text-white">
        Back to overview
      </button>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="grid min-h-dvh md:grid-cols-[220px_1fr]" aria-busy="true" aria-label="Loading portfolio">
      <div className="hidden bg-ink md:block" />
      <div className="space-y-4 p-6">
        {[120, 90, 200].map((h, i) => (
          <div key={i} className="panel animate-pulse" style={{ height: h }} />
        ))}
      </div>
    </div>
  );
}

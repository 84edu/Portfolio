import { useEffect, useState } from 'react';
import {
  Compass,
  ExternalLink,
  FileSearch,
  PieChart,
  Shield,
  Sparkles,
  Wand2,
} from 'lucide-react';
import ComingSoonToolView from './components/ComingSoonToolView.jsx';
import HrToolView from './components/HrToolView.jsx';
import { TOOLS } from './data/toolsConfig.js';

const ICON_MAP = {
  FileSearch,
  Sparkles,
  PieChart,
  Wand2,
  Compass,
};

function resolveToolIdFromHash() {
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  const matched = TOOLS.find((tool) => tool.id === rawHash);
  return matched ? matched.id : 'hr';
}

export default function App() {
  const [activeToolId, setActiveToolId] = useState(() => resolveToolIdFromHash());

  // Hash-synced navigation ensures reloads and deep links never 404 on Apache / webgo Shared Hosting.
  useEffect(() => {
    const handleHashChange = () => {
      setActiveToolId(resolveToolIdFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleSelectTool = (toolId) => {
    setActiveToolId(toolId);
    window.location.hash = toolId;
  };

  const activeTool = TOOLS.find((tool) => tool.id === activeToolId) || TOOLS[0];

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Subtle Top Gradient Backdrop */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-gradient-to-b from-indigo-950/35 via-slate-950/60 to-transparent" />

      {/* Top Navigation & Branding */}
      <header className="relative border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-bold shadow-md shadow-indigo-950">
              AI
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                  AI Portfolio Hub
                </h1>
                <span className="hidden sm:inline-block rounded-full bg-indigo-500/15 border border-indigo-400/30 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
                  FastAPI · Gemini · React
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Praxisnahe KI-Workflows &amp; Full-Stack-Architektur – sofort ohne Login testbar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-300">
              <Shield className="h-3.5 w-3.5 text-emerald-400" />
              Stateless &amp; DSGVO-First
            </span>
            <a
              href="https://mohandeszadeh.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors"
            >
              mohandeszadeh.com
              <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            </a>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-8">
        {/* 5 Mini-Application Switcher */}
        <nav aria-label="Showcase-Anwendungen" className="mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {TOOLS.map((tool) => {
              const IconComponent = ICON_MAP[tool.iconName] || FileSearch;
              const isSelected = tool.id === activeTool.id;

              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => handleSelectTool(tool.id)}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`group text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-indigo-500/70 bg-indigo-950/40 shadow-md shadow-indigo-950/40'
                      : 'border-slate-800/90 bg-slate-900/45 hover:border-slate-700 hover:bg-slate-900/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                        isSelected
                          ? 'bg-indigo-500/20 border-indigo-400/40 text-indigo-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 group-hover:text-slate-200'
                      }`}
                    >
                      <IconComponent className="h-4 w-4" />
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        tool.isLive
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700/80'
                      }`}
                    >
                      {tool.isLive ? 'LIVE' : 'BALD'}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-slate-500">{tool.number}</div>
                  <div
                    className={`text-sm font-semibold mt-0.5 ${
                      isSelected ? 'text-white' : 'text-slate-200'
                    }`}
                  >
                    {tool.shortTitle}
                  </div>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Active Tool View */}
        {activeTool.id === 'hr' ? (
          <HrToolView tool={activeTool} />
        ) : (
          <ComingSoonToolView tool={activeTool} onBackToLiveTool={() => handleSelectTool('hr')} />
        )}
      </main>

      {/* Architecture Footer */}
      <footer className="relative border-t border-slate-900 bg-slate-950/90">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Split-Hosting Architektur: Static React/Vite SPA (webgo{' '}
            <code className="text-slate-400">/projekte</code>) + Stateless FastAPI Container (Google
            Cloud Run)
          </div>
          <div>Keine Cookies · Keine Datenbank · Keine Speicherung deiner Eingaben</div>
        </div>
      </footer>
    </div>
  );
}

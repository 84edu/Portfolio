import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Compass,
  FileSearch,
  PieChart,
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

function findToolIdFromHash() {
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  const matched = TOOLS.find((tool) => tool.id === rawHash);
  return matched ? matched.id : null;
}

export default function App() {
  const [activeToolId, setActiveToolId] = useState(() => findToolIdFromHash() || 'hr');
  const toolsSectionRef = useRef(null);
  const demosSectionRef = useRef(null);

  // Sync only when URL hash matches a specific tool id; ignore section anchors (#tools, #demos).
  useEffect(() => {
    const handleHashChange = () => {
      const matchedId = findToolIdFromHash();
      if (matchedId) {
        setActiveToolId(matchedId);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const scrollToTools = () => {
    if (toolsSectionRef.current) {
      toolsSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToDemos = () => {
    if (demosSectionRef.current) {
      demosSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectTool = (toolId) => {
    setActiveToolId(toolId);
    window.history.replaceState(null, '', `#${toolId}`);
    setTimeout(scrollToDemos, 40);
  };

  const activeTool = TOOLS.find((tool) => tool.id === activeToolId) || TOOLS[0];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Shared SVG gradient definition matching mohandeszadeh.com icon strokes */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <linearGradient id="cd-icon-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
        </defs>
      </svg>

      {/* Header matching mohandeszadeh.com (height 80px/100px, #faf9f6/#f8fafc, 26px nav gap, 1080px container) */}
      <header className="sticky top-0 z-30 bg-[#faf9f6]/95 backdrop-blur-sm shadow-[0_1px_0_rgba(0,0,0,0.1)]">
        <div className="cd-container h-[80px] md:h-[100px] flex items-center justify-between gap-4">
          <div className="flex items-center select-none">
            <img
              src="./Logo.svg"
              alt="B. Mohandeszadeh – Product Builder"
              className="h-[46px] md:h-[60px] w-auto block"
            />
          </div>

          <nav aria-label="Hauptnavigation" className="flex items-center gap-[20px] sm:gap-[26px]">
            <a href="#tools" className="cd-header-link">
              Tools
            </a>
            <a href="#demos" className="cd-header-link hidden sm:inline-block">
              Live-Demo
            </a>
            <a
              href="https://mohandeszadeh.com"
              target="_blank"
              rel="noopener noreferrer"
              className="cd-header-link"
            >
              Hauptwebsite
            </a>
            <a
              href="https://mohandeszadeh.com/#kontakt"
              target="_blank"
              rel="noopener noreferrer"
              className="cd-header-link"
            >
              Kontakt
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1 bg-white">
        {/* Hero Section - 30px module gutter & spacing rhythm from mohandeszadeh.com */}
        <section className="bg-white pt-[64px] pb-[56px] md:pt-[96px] md:pb-[56px] border-b border-[#e2e8f0]">
          <div className="cd-container text-center">
            <div className="cd-section-badge !mb-[30px]">INTERAKTIVES KI-PORTFOLIO</div>

            <h1 className="cd-h1 max-w-[780px] mx-auto pb-[10px]">
              KI-Workflows &amp; Full-Stack-Tools direkt im Browser testen
            </h1>

            <p className="cd-body max-w-[760px] mx-auto mt-[20px]">
              Ohne Anmeldung und 100 % DSGVO-konform: Wähle unten eines der fünf Praxis-Tools aus,
              lade mit einem Klick ein fertiges Beispiel oder teste live mit eigenen Eingaben auf
              Basis von Python (FastAPI), Google Gemini und React.
            </p>

            <div className="mt-[30px] flex justify-center">
              <a
                href="#tools"
                onClick={(e) => {
                  e.preventDefault();
                  window.history.replaceState(null, '', '#tools');
                  scrollToTools();
                }}
                className="cd-btn-cta"
              >
                Jetzt Tool auswählen und ausprobieren
                <ArrowDown className="h-5 w-5" />
              </a>
            </div>
          </div>
        </section>

        {/* Section 1: Tools Overview (#tools) - exact 56px section padding & 60px heading-to-grid gutter */}
        <section id="tools" ref={toolsSectionRef} className="cd-section bg-white scroll-mt-[90px]">
          <div className="cd-container">
            <div className="text-center mb-[60px]">
              <div className="cd-section-badge">ÜBERSICHT DER 5 ANWENDUNGEN</div>
              <h2 className="cd-h2 mt-[18px] pb-[10px]">Tools auswählen</h2>
              <p className="cd-body max-w-[760px] mx-auto mt-[20px]">
                Klicke auf ein Tool, um es direkt darunter im Bereich „Live-Demo“ zu öffnen. Das
                HR-Tool ist bereits live geschaltet – die weiteren vier folgen schrittweise.
              </p>
            </div>

            {/* 2-Column Bordered Card Grid matching mohandeszadeh.com (#skills 2x2 grid with ~48-60px gutter) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-[32px] lg:gap-[56px]">
              {TOOLS.map((tool) => {
                const IconComponent = ICON_MAP[tool.iconName] || FileSearch;
                const isSelected = tool.id === activeTool.id;

                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => handleSelectTool(tool.id)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`cd-card text-left flex flex-col justify-between cursor-pointer ${
                      isSelected ? 'cd-card-active' : ''
                    }`}
                  >
                    <div>
                      {/* 1. Icon (64x64 transparent container with brand gradient stroke, 30px bottom gap) */}
                      <div className="mb-[30px] h-[56px] w-[56px] flex items-center justify-start">
                        <IconComponent
                          className="h-[52px] w-[52px]"
                          strokeWidth={1.5}
                          stroke="url(#cd-icon-gradient)"
                        />
                      </div>

                      {/* 2. H4 Heading (18px, #0F172A, 700, 10px bottom padding) */}
                      <h4 className="cd-h4 pb-[10px]">
                        {tool.number}. {tool.cardHeading}
                      </h4>

                      {/* 3. Body Text (17px, #64748B) */}
                      <p className="cd-body">{tool.cardText}</p>
                    </div>

                    {/* 4. Rectangular Badges (#eff2ff, 1px solid #e2e8f0, #4f46e5, 12px, 3px radius) */}
                    <div className="flex flex-wrap gap-[6px] mt-[26px]">
                      {tool.badges.map((badge) => (
                        <span key={badge} className="cd-badge">
                          {badge}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 2: Live-Demo Workspace (#demos) */}
        <section
          id="demos"
          ref={demosSectionRef}
          className="cd-section pb-[80px] bg-white border-t border-[#e2e8f0] scroll-mt-[90px]"
        >
          <div className="cd-container">
            <div className="text-center mb-[60px]">
              <div className="cd-section-badge">
                {activeTool.isLive ? 'LIVE-DEMO · DIREKT TESTEN' : 'LIVE-DEMO · VORSCHAU'}
              </div>
              <h2 className="cd-h2 mt-[18px] pb-[10px]">{activeTool.title}</h2>
              <p className="cd-body max-w-[760px] mx-auto mt-[20px]">{activeTool.subtitle}</p>
            </div>

            {activeTool.id === 'hr' ? (
              <HrToolView tool={activeTool} />
            ) : (
              <ComingSoonToolView
                tool={activeTool}
                onBackToLiveTool={() => handleSelectTool('hr')}
              />
            )}
          </div>
        </section>
      </main>

      {/* Footer - all links open in a new tab */}
      <footer className="border-t border-[#e2e8f0] bg-[#f8fafc]">
        <div className="cd-container py-[48px]">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <img
                src="./Logo.svg"
                alt="B. Mohandeszadeh – Product Builder"
                className="h-[46px] w-auto block select-none"
              />
              <p className="text-sm text-[#64748b] mt-3 max-w-md">
                100 % Stateless &amp; DSGVO-konform: Keine Datenbank, keine Cookies und keinerlei
                serverseitige Speicherung deiner Eingaben.
              </p>
            </div>

            <nav
              aria-label="Rechtliches und Kontakt"
              className="flex flex-wrap items-center gap-[26px]"
            >
              <a
                href="https://mohandeszadeh.com"
                target="_blank"
                rel="noopener noreferrer"
                className="cd-header-link"
              >
                Hauptwebsite
              </a>
              <a
                href="https://mohandeszadeh.com/#kontakt"
                target="_blank"
                rel="noopener noreferrer"
                className="cd-header-link"
              >
                Kontakt
              </a>
              <a
                href="https://mohandeszadeh.com/impressum"
                target="_blank"
                rel="noopener noreferrer"
                className="cd-header-link"
              >
                Impressum
              </a>
              <a
                href="https://mohandeszadeh.com/datenschutz"
                target="_blank"
                rel="noopener noreferrer"
                className="cd-header-link"
              >
                Datenschutz
              </a>
            </nav>
          </div>

          <div className="mt-8 pt-6 border-t border-[#e2e8f0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#64748b]">
            <span>© {new Date().getFullYear()} Behrooz Mohandeszadeh</span>
            <span>
              Split-Hosting: Static React/Vite SPA (webgo /projekte) + FastAPI Container (Google
              Cloud Run)
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

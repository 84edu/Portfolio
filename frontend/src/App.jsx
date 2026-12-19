import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Compass,
  FileSearch,
  PieChart,
  Sparkles,
  Wand2,
} from 'lucide-react';
import BackToTopButton from './components/BackToTopButton.jsx';
import ComingSoonToolView from './components/ComingSoonToolView.jsx';
import ContentToolView from './components/ContentToolView.jsx';
import CostsToolView from './components/CostsToolView.jsx';
import ExcusesToolView from './components/ExcusesToolView.jsx';
import HrToolView from './components/HrToolView.jsx';
import StoryToolView from './components/StoryToolView.jsx';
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

  const renderActiveWorkspace = () => {
    if (activeTool.id === 'hr') {
      return <HrToolView tool={activeTool} />;
    }
    if (activeTool.id === 'content') {
      return <ContentToolView tool={activeTool} />;
    }
    if (activeTool.id === 'costs') {
      return <CostsToolView tool={activeTool} />;
    }
    if (activeTool.id === 'excuses') {
      return <ExcusesToolView tool={activeTool} />;
    }
    if (activeTool.id === 'story') {
      return <StoryToolView tool={activeTool} />;
    }
    return (
      <ComingSoonToolView
        tool={activeTool}
        onBackToLiveTool={() => handleSelectTool('hr')}
      />
    );
  };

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

      {/* Header matching mohandeszadeh.com with special CTA styling on Kontakt (no hover effect) */}
      <header className="sticky top-0 z-30 bg-[#faf9f6]/95 backdrop-blur-sm shadow-[0_1px_0_rgba(0,0,0,0.1)]">
        <div className="cd-container h-[80px] md:h-[100px] flex items-center justify-between gap-4">
          <div className="flex items-center select-none">
            <img
              src="./Logo.svg"
              alt="B. Mohandeszadeh – Product Builder"
              className="h-[46px] md:h-[60px] w-auto block"
            />
          </div>

          <nav aria-label="Hauptnavigation" className="flex items-center gap-[18px] sm:gap-[26px]">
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
              className="cd-btn-header-cta"
            >
              Kontakt
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1 bg-white">
        {/* Hero Section */}
        <section className="bg-white pt-[64px] md:pt-[110px]">
          <div className="cd-container text-center">
            <div className="cd-section-badge !mb-[30px]">INTERAKTIVE KI-TOOLS</div>

            <h1 className="cd-h1 max-w-[780px] mx-auto pb-[10px]">
              KI-Workflows &amp; Full-Stack-Tools direkt im Browser testen
            </h1>

            <p className="cd-body max-w-[760px] mx-auto mt-[20px]">
              Ohne Anmeldung und 100 % DSGVO-konform: Wähle unten eines der Praxis-Tools aus, lade
              mit einem Klick ein fertiges Beispiel oder teste live mit eigenen Eingaben auf Basis
              von Python (FastAPI), Google Gemini und React.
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

        {/* Section 1: Tools Overview (#tools) - exact 150px distance from Hero */}
        <section
          id="tools"
          ref={toolsSectionRef}
          className="cd-section-gap bg-white scroll-mt-[80px]"
        >
          <div className="cd-container">
            <div className="text-center mb-[60px]">
              <div className="cd-section-badge">ÜBERSICHT DER ANWENDUNGEN</div>
              <h2 className="cd-h2 mt-[18px] pb-[10px]">Tool auswählen</h2>
              <p className="cd-body max-w-[760px] mx-auto mt-[20px]">
                Klicke auf ein Tool, um es direkt darunter im Bereich „Live-Demo“ zu öffnen.
              </p>
            </div>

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
                      {/* 1. Icon */}
                      <div className="mb-[30px] h-[56px] w-[56px] flex items-center justify-start">
                        <IconComponent
                          className="h-[52px] w-[52px]"
                          strokeWidth={1.5}
                          stroke="url(#cd-icon-gradient)"
                        />
                      </div>

                      {/* 2. H4 Heading */}
                      <h4 className="cd-h4 pb-[10px]">
                        {tool.number}. {tool.cardHeading}
                      </h4>

                      {/* 3. Body Text */}
                      <p className="cd-body">{tool.cardText}</p>
                      {tool.cardDisclaimer && (
                        <p className="mt-3 text-xs text-[#64748b] italic">
                          {tool.cardDisclaimer}
                        </p>
                      )}
                    </div>

                    {/* 4. Badges */}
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

        {/* Section 2: Live-Demo Workspace (#demos) - exact 150px distance from Tools */}
        <section
          id="demos"
          ref={demosSectionRef}
          className="cd-section-gap pb-[96px] md:pb-[150px] bg-white scroll-mt-[80px]"
        >
          <div className="cd-container">
            <div className="text-center mb-[60px]">
              <div className="cd-section-badge">
                {activeTool.isLive ? 'LIVE-DEMO · DIREKT TESTEN' : 'LIVE-DEMO · VORSCHAU'}
              </div>
              <h2 className="cd-h2 mt-[18px] pb-[10px]">{activeTool.title}</h2>
              <p className="cd-body max-w-[760px] mx-auto mt-[20px]">{activeTool.subtitle}</p>
            </div>

            {renderActiveWorkspace()}
          </div>
        </section>
      </main>

      {/* Footer - clean user-facing copy, all links open in a new tab */}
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

          {/* Comprehensive Legal & AI Showcase Disclaimer */}
          <div className="mt-8 pt-6 border-t border-[#e2e8f0] text-xs text-[#64748b] leading-relaxed space-y-1.5">
            <div className="font-bold text-[#0f172a]">
              Rechtlicher Hinweis &amp; Haftungsausschluss (KI-Demonstrationen)
            </div>
            <p>
              Sämtliche Anwendungen auf <span className="font-medium text-[#0f172a]">tools.mohandeszadeh.com</span> sind
              kostenlose, unverbindliche Technologie-Demonstrationen (Showcases). Alle Analysen,
              Textentwürfe, Berechnungen und Spielszenarien werden automatisiert mithilfe
              Künstlicher Intelligenz generiert und können unvollständig, ungenau oder fehlerhaft
              sein. Die Ergebnisse stellen ausdrücklich keine Rechtsberatung (insbesondere nicht
              nach dem RDG oder AGG), keine Finanz-, Steuer-, Versicherungs- oder
              Unternehmensberatung dar und ersetzen keine fachkundige Prüfung im Einzelfall. Eine
              Gewähr oder Haftung für Richtigkeit, Vollständigkeit, Aktualität oder Eignung der
              generierten Inhalte ist – soweit gesetzlich zulässig – ausgeschlossen; jede Nutzung
              und Weiterverwendung erfolgt auf eigene Verantwortung. Bitte gib keine vertraulichen
              Geschäftsgeheimnisse oder sensiblen personenbezogenen Daten in die Formulare ein.
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-[#e2e8f0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#64748b]">
            <span>© {new Date().getFullYear()} Behrooz Mohandeszadeh</span>
            <span>Python · FastAPI · Google Gemini · React</span>
          </div>
        </div>
      </footer>
      {/* Floating Scroll-Progress Back to Top Control */}
      <BackToTopButton />
    </div>
  );
}

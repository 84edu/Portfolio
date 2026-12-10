// Metadata for all 5 portfolio showcase mini-applications.

export const TOOLS = [
  {
    id: 'hr',
    number: '01',
    shortTitle: 'HR-Stellen-Check',
    title: 'Stellenanzeigen- & Bias-Auditor',
    subtitle:
      'Deckt hohle Buzzwords, unklare Anforderungen und AGG-/Bias-Risiken in Stellenprofilen auf – inklusive konkreter Umformulierung.',
    endpoint: 'POST /api/hr/check',
    isLive: true,
    sliceLabel: 'Live · Slice 1',
    iconName: 'FileSearch',
    underTheHood: {
      stack: [
        'Frontend: React 19 + Vite + Tailwind CSS v4 (statisches Bundle auf webgo /projekte, Hash-State-Navigation ohne Apache-Rewrite-Zwang)',
        'Backend: FastAPI + Pydantic v2 + httpx Async-Pool als schlanker Docker-Container (~256 MB RAM Zielprofil für Google Cloud Run)',
        'Modell-Anbindung: Konfigurierbares Gemini Flash / Flash-Lite Modell über GEMINI_MODEL mit striktem JSON-Response-Modus',
      ],
      promptStrategy:
        'Der Eingabetext wird strikt als passiver Datenblock innerhalb von <job_posting>-Tags isoliert (Prompt-Injection-Schutz). Eine deterministische DACH-/AGG-Taxonomie klassifiziert Fundstellen in vier Kategorien (buzzword, ambiguity, bias_risk, wishful_thinking) und erzwingt konkrete Alternativformulierungen.',
      schemaPreview: `{
  "clarity_score": 0..100,
  "summary": "Kurzfazit in Deutsch",
  "score_breakdown": { "specificity": 0..100, "inclusivity": 0..100, "structure": 0..100 },
  "findings": [{ "category": "buzzword | ambiguity | bias_risk | wishful_thinking", "severity": "low | medium | high", "quote": "...", "explanation": "...", "suggestion": "..." }],
  "actionable_tips": ["..."],
  "rewritten_excerpt": "Optimierte Neufassung"
}`,
      guardrails: [
        'DSGVO & Stateless: Keine Datenbank, kein Server-Logging von Prompts oder Stellentexten; Zustand lebt nur im Browser (sessionStorage).',
        'Kosten- & Token-Schutz: MAX_INPUT_CHARS Eingabelimit, hartes maxOutputTokens-Limit und strikter HTTP-Timeout pro LLM-Call.',
        'Abuse-Prevention: In-Memory Sliding-Window Rate-Limiting mit ephemer gehashten IPs sowie Origin- & Client-Header-Prüfung gegen direkten Endpunkt-Zugriff.',
      ],
    },
  },
  {
    id: 'content',
    number: '02',
    shortTitle: 'Content-Workflow',
    title: 'Strukturierter SEO- & GEO-Content-Workflow',
    subtitle:
      'Mehrstufiger Entwurfs-Generator, der aus Stichpunkten eine validierte Gliederung, saubere Formatierung sowie SEO- und Generative-Engine-Optimierung erstellt.',
    endpoint: 'POST /api/content/generate',
    isLive: false,
    sliceLabel: 'Geplant · Slice 2',
    iconName: 'Sparkles',
    previewFeatures: [
      'Mehrstufige Pipeline: Outline -> Strukturierter Entwurf -> SEO- & KI-Suchmaschinen-Check (GEO)',
      'Sofort-Beispiel ohne API-Call sowie strikte Pydantic-Ausgabevalidierung',
      'Vorbereiteter API-Vertrag und Security-Guardrails bereits im Backend registriert',
    ],
  },
  {
    id: 'costs',
    number: '03',
    shortTitle: 'Kosten-Spiegel',
    title: 'Haushalts- & Abo-Kosten-Spiegel',
    subtitle:
      'Kategorisiert monatliche Fixkosten und Abos, berechnet präzise Gesamtsummen deterministisch nach und zeigt realistische Einsparpotenziale.',
    endpoint: 'POST /api/costs/analyze',
    isLive: false,
    sliceLabel: 'Geplant · Slice 3',
    iconName: 'PieChart',
    previewFeatures: [
      'Hybride Architektur: LLM extrahiert & kategorisiert Positionen, Python berechnet Summen deterministisch (kein Rechen-Halluzinieren)',
      '100 % flüchtig im Arbeitsspeicher – keinerlei Speicherung sensibler Finanzdaten',
      'Übersichtliche Kategorien-Aufschlüsselung mit konkreten Wechsel- & Kündigungsimpulsen',
    ],
  },
  {
    id: 'excuses',
    number: '04',
    shortTitle: 'Ausreden-Labor',
    title: 'Absurder Entscheidungs- & Ausreden-Generator',
    subtitle:
      'Regel- und KI-gestützter Generator für charmant-absurde Alltagsausreden und Entscheidungsdilemmata mit einstellbarem Absurditätsgrad.',
    endpoint: 'POST /api/excuses/generate',
    isLive: false,
    sliceLabel: 'Geplant · Slice 4',
    iconName: 'Wand2',
    previewFeatures: [
      'Kombinierte Regel-Constraints + kreative LLM-Synthese mit Glaubwürdigkeits-Index',
      'Strikte Input-Kapselung und enge Output-Token-Grenzen für minimale Latenz',
      'Unterhaltsamer Showcase für kontrolliertes Temperature- & Persona-Steering',
    ],
  },
  {
    id: 'story',
    number: '05',
    shortTitle: 'Rätsel-Story',
    title: 'Interaktives Detektiv- & Was-wäre-wenn-Spiel',
    subtitle:
      'Kompaktes Multi-Turn-Krimiszenario mit striktem Runden-Deckel: In maximal 4 bis 5 Zügen führst du die Ermittlung zu einem definitiven Finale.',
    endpoint: 'POST /api/story/turn',
    isLive: false,
    sliceLabel: 'Geplant · Slice 5',
    iconName: 'Compass',
    previewFeatures: [
      'Stateless Multi-Turn-Architektur: Spielstand liegt ausschließlich im Browser (sessionStorage)',
      'Serverseitig erzwungener Turn-Cap (1..5 Züge) verhindert endlose Konversationskosten',
      'Dynamische Spannungsbogen-Steuerung mit garantiertem Abschluss in Runde 5',
    ],
  },
];

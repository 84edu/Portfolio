// Metadata for all 5 portfolio showcase mini-applications aligned with mohandeszadeh.com Corporate Design.

export const TOOLS = [
  {
    id: 'hr',
    number: '01',
    shortTitle: 'HR-Stellen-Check',
    cardHeading: 'Stellenanzeigen- & Bias-Check',
    cardText:
      'Prüft Stellentexte auf leere Floskeln, unklare Anforderungen und AGG-/Bias-Risiken und schlägt sofort bessere Formulierungen vor.',
    badges: ['Live testbar', 'FastAPI', 'Gemini 3.1', 'Pydantic v2'],
    title: 'Stellenanzeigen- & Bias-Check',
    subtitle:
      'Lass eine Stellenanzeige automatisch auf Buzzwords, Unklarheiten und AGG-Risiken prüfen – inklusive konkreter Textverbesserungen.',
    endpoint: 'POST /api/hr/check',
    isLive: true,
    iconName: 'FileSearch',
    underTheHood: {
      stack: [
        'Frontend: Statisches React 19 + Vite Bundle auf webgo (/projekte) mit lokal eingebundener Inter-Schrift und Hash-Navigation',
        'Backend: Schlanker FastAPI-Container auf Google Cloud Run (~256 MB RAM, 1 Worker, httpx Async-Connection-Pool)',
        'Sprachmodell: Konfigurierbares Gemini Flash-Lite Modell (GEMINI_MODEL) im strikten JSON-Ausgabemodus',
      ],
      promptStrategy:
        'Der Stellentext wird als reiner Datenblock innerhalb von <job_posting>-Tags gekapselt (Schutz vor Prompt-Injection). Eine feste DACH-/AGG-Kategorisierung bewertet Buzzwords, Unklarheiten, Bias-Risiken sowie überladene Wunschlisten und liefert direkt einsetzbare Alternativformulierungen.',
      schemaPreview: `{
  "clarity_score": 0..100,
  "summary": "Kurzfazit auf Deutsch",
  "score_breakdown": { "specificity": 0..100, "inclusivity": 0..100, "structure": 0..100 },
  "findings": [{ "category": "buzzword | ambiguity | bias_risk | wishful_thinking", "severity": "low | medium | high", "quote": "...", "explanation": "...", "suggestion": "..." }],
  "actionable_tips": ["..."],
  "rewritten_excerpt": "Optimierte Neufassung"
}`,
      guardrails: [
        'DSGVO & Stateless: Keine Datenbank, keine Cookies und kein Server-Logging deiner Eingaben; der Zustand liegt nur temporär im Browser (sessionStorage).',
        'Kosten- & Längenlimits: Strikte Begrenzung über MAX_INPUT_CHARS, hartes maxOutputTokens-Limit und Request-Timeout pro KI-Aufruf.',
        'Missbrauchsschutz: Gehashtes IP-Rate-Limiting im Arbeitsspeicher sowie Origin- und Client-Header-Prüfung gegen direkte API-Aufrufe.',
      ],
    },
  },
  {
    id: 'content',
    number: '02',
    shortTitle: 'Content-Workflow',
    cardHeading: 'SEO- & GEO-Content-Workflow',
    cardText:
      'Erstellt aus einem Thema oder kurzen Stichpunkten eine strukturierte Gliederung samt Entwurf für Suchmaschinen und KI-Antwortsysteme.',
    badges: ['In Kürze (Slice 2)', 'Multi-Step LLM', 'SEO & GEO'],
    title: 'Strukturierter SEO- & GEO-Content-Workflow',
    subtitle:
      'Mehrstufiger Entwurfs-Generator für klar gegliederte Fachbeiträge – optimiert für klassische Suchmaschinen und KI-Suchsysteme.',
    endpoint: 'POST /api/content/generate',
    isLive: false,
    iconName: 'Sparkles',
    previewFeatures: [
      'Mehrstufige Pipeline: Gliederung -> Formatierter Entwurf -> SEO- & KI-Suchmaschinen-Check (GEO)',
      'Lokales Sofort-Beispiel ohne Wartezeit sowie strikte Pydantic-Ausgabevalidierung',
      'Endpunkt und Security-Guardrails sind im FastAPI-Backend bereits vorbereitet',
    ],
  },
  {
    id: 'costs',
    number: '03',
    shortTitle: 'Kosten-Spiegel',
    cardHeading: 'Haushalts- & Abo-Kosten-Spiegel',
    cardText:
      'Ordnet monatliche Fixkosten und Abonnements übersichtlich in Kategorien, berechnet Gesamtsummen exakt nach und zeigt Sparpotenziale.',
    badges: ['In Kürze (Slice 3)', 'Hybrid KI + Python', 'Zero-Storage'],
    title: 'Haushalts- & Abo-Kosten-Spiegel',
    subtitle:
      'Kategorisiert laufende Ausgaben, rechnet Summen deterministisch in Python nach und hebt realistische Einsparpotenziale hervor.',
    endpoint: 'POST /api/costs/analyze',
    isLive: false,
    iconName: 'PieChart',
    previewFeatures: [
      'Hybride Logik: Das Sprachmodell strukturiert Positionen, Python berechnet alle Summen exakt ohne Rechenfehler',
      '100 % flüchtige Verarbeitung im Arbeitsspeicher – keinerlei Speicherung von Finanzdaten',
      'Klare Aufschlüsselung nach Fixkosten-Kategorien mit konkreten Optimierungsimpulsen',
    ],
  },
  {
    id: 'excuses',
    number: '04',
    shortTitle: 'Ausreden-Generator',
    cardHeading: 'Entscheidungs- & Ausreden-Generator',
    cardText:
      'Kombiniert feste Regelvorgaben mit kreativer KI-Formulierung für humorvolle Alltagsausreden und charmante Entscheidungshilfen.',
    badges: ['In Kürze (Slice 4)', 'Regel + LLM', 'Prompt-Steering'],
    title: 'Absurder Entscheidungs- & Ausreden-Generator',
    subtitle:
      'Unterhaltsamer Regel- und KI-Generator für originelle Alltagsausreden mit steuerbarem Absurditätsgrad.',
    endpoint: 'POST /api/excuses/generate',
    isLive: false,
    iconName: 'Wand2',
    previewFeatures: [
      'Verbindung aus deterministischen Regel-Constraints und kontrollierter LLM-Kreativität',
      'Enge Eingabe- und Token-Grenzen für schnelle Antworten bei minimalen Kosten',
      'Praxisbeispiel für sauberes Persona- und Temperature-Steering',
    ],
  },
  {
    id: 'story',
    number: '05',
    shortTitle: 'Rätsel-Spiel',
    cardHeading: 'Mini-Story- & Detektiv-Spiel',
    cardText:
      'Interaktives Krimi-Szenario, in dem deine Entscheidungen den Fall in maximal 4 bis 5 Spielzügen zu einem klaren Finale führen.',
    badges: ['In Kürze (Slice 5)', 'Max. 5 Züge', 'Stateless State'],
    title: 'Interaktives Mini-Story- & Rätsel-Spiel',
    subtitle:
      'Kompaktes Detektiv-Szenario mit festem Rundendeckel: In maximal 5 Zügen löst du den Fall direkt im Browser.',
    endpoint: 'POST /api/story/turn',
    isLive: false,
    iconName: 'Compass',
    previewFeatures: [
      'Stateless Multi-Turn-Design: Der gesamte Spielstand bleibt ausschließlich im Browser (sessionStorage)',
      'Serverseitig erzwungenes Rundenlimit (1..5 Züge) verhindert endlose Konversationsschleifen',
      'Gezielter Spannungsbogen mit garantiertem Abschluss in der letzten Runde',
    ],
  },
];

// Metadata for all 5 portfolio showcase mini-applications (clean architecture copy, no internal server details).

export const TOOLS = [
  {
    id: 'hr',
    number: '01',
    shortTitle: 'HR-Stellen-Check',
    cardHeading: 'Stellenanzeigen- & Bias-Check',
    cardText:
      'Prüft Stellentexte auf leere Floskeln, unklare Anforderungen und AGG-/Bias-Risiken und schlägt sofort bessere Formulierungen vor.',
    badges: ['Live testbar', 'FastAPI', 'Google Gemini', 'Pydantic v2'],
    cardDisclaimer:
      'Unverbindliche KI-Demo – stellt keine Rechtsberatung (insb. nicht nach dem AGG) dar.',
    inputDisclaimer:
      'Rechtlicher & Datenschutz-Hinweis: Bitte gib keine vertraulichen Unternehmensdaten oder personenbezogenen Daten echter Bewerber:innen ein. Dieses Tool dient ausschließlich zu Demonstrationszwecken und stellt keine Rechtsberatung (insb. nach dem AGG oder Arbeitsrecht) dar.',
    resultDisclaimer:
      'Haftungsausschluss (Keine Rechtsberatung): Diese KI-generierte Auswertung und alle Formulierungsvorschläge dienen ausschließlich der technischen Demonstration. Sie stellen keine Rechtsberatung (insb. keine Prüfung auf AGG-Rechtssicherheit) dar, erfolgen ohne Gewähr auf Richtigkeit oder Vollständigkeit und ersetzen keine juristische Prüfung.',
    title: 'Stellenanzeigen- & Bias-Check',
    subtitle:
      'Lass eine Stellenanzeige automatisch auf Buzzwords, Unklarheiten und AGG-Risiken prüfen – inklusive konkreter Textverbesserungen.',
    endpoint: 'POST /api/hr/check',
    isLive: true,
    iconName: 'FileSearch',
    underTheHood: {
      stack: [
        'Frontend: React 19, Vite und Tailwind CSS mit lokal eingebundener Typografie',
        'Backend: Zustandslose Python-REST-API auf Basis von FastAPI, Pydantic v2 und asynchronem HTTP-Client',
        'Sprachmodell: Strukturiert angebundenes Google Gemini Flash-Lite Modell im strikten JSON-Ausgabemodus',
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
        'Kosten- & Längenlimits: Strikte Begrenzung der Eingabelänge, festes Output-Token-Limit und harter Request-Timeout pro KI-Aufruf.',
        'Missbrauchsschutz: In-Memory IP-Rate-Limiting sowie Origin- und Client-Header-Prüfung gegen direkte API-Aufrufe.',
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
    badges: ['Live testbar', 'Multi-Stage Workflow', 'SEO & GEO', 'Python Quality-Gate'],
    cardDisclaimer:
      'Unverbindliche KI-Entwurfsdemo – Inhalte vor Veröffentlichung eigenverantwortlich prüfen.',
    inputDisclaimer:
      'Hinweis: Bitte gib keine vertraulichen Geschäftsgeheimnisse oder personenbezogenen Daten Dritter ein. Alle erzeugten Texte dienen als unverbindliche Entwurfs-Demonstration ohne Gewähr.',
    resultDisclaimer:
      'Haftungsausschluss (KI-Entwurf ohne Gewähr): Dieser Textentwurf sowie alle SEO- und GEO-Angaben wurden automatisiert durch KI generiert. Für sachliche Richtigkeit, Vollständigkeit sowie Marken-, Wettbewerbs- oder Urheberrechtsfreiheit wird keine Gewähr übernommen – bitte prüfe alle Inhalte vor einer Veröffentlichung eigenverantwortlich.',
    title: 'Strukturierter SEO- & GEO-Content-Workflow',
    subtitle:
      'Mehrstufiger Entwurfs-Generator: Erzeugt aus Thema und Stichpunkten eine Gliederung, einen ausgearbeiteten Entwurf sowie SEO-Metadaten und zitierfähige GEO-Antwortblöcke.',
    endpoint: 'POST /api/content/generate',
    isLive: true,
    iconName: 'Sparkles',
    underTheHood: {
      stack: [
        'Mehrstufige Architektur: Strukturierte KI-Synthese kombiniert mit einer deterministischen Python-Validierungsstufe (Quality-Gate)',
        'Backend: FastAPI + Pydantic v2 Schema-Validierung mit strikter Trennung von Gliederung, Entwurf, SEO-Metadaten und GEO-Snippets',
        'Frontend: React 19 mit 1-Klick-Markdown-Export, Zeichenkorridor-Anzeige und flüchtiger sessionStorage-Verwaltung',
      ],
      promptStrategy:
        'Thema und Stichpunkte werden getrennt in <topic>- und <key_points>-Tags isoliert. Nach der strukturierten JSON-Generierung prüft eine deterministische Python-Stufe Wortanzahl, Lesezeit, Abschnittsstruktur sowie die Einhaltung der SEO-Zeichenkorridore (Meta-Title <= 60 Zeichen, Meta-Description <= 155 Zeichen).',
      schemaPreview: `{
  "title": "Beitragstitel",
  "outline": [{ "heading": "...", "key_takeaway": "..." }],
  "draft_sections": [{ "heading": "...", "body": "..." }],
  "seo": { "meta_title": "...", "meta_description": "...", "primary_keyword": "...", "secondary_keywords": ["..."] },
  "geo": { "direct_answer_snippet": "...", "key_facts": ["..."], "faq_pairs": [{ "question": "...", "answer": "..." }] },
  "quality_gate": { "word_count": 0, "reading_time_minutes": 1, "meta_title_length": 0, "meta_description_length": 0, "checks_passed": ["..."] }
}`,
      guardrails: [
        'DSGVO & Stateless: Keine Speicherung von Themen, Entwürfen oder Geschäftsnotizen auf dem Server.',
        'Deterministische Nachprüfung: Zeichenlängen, Wortanzahl und Struktur-Checks werden verlässlich in Python berechnet statt vom Sprachmodell geschätzt.',
        'Kosten- & Missbrauchsschutz: Strikte Eingabelimits, Token-Obergrenzen, Timeout-Steuerung und IP-Rate-Limiting.',
      ],
    },
  },
  {
    id: 'costs',
    number: '03',
    shortTitle: 'Kosten-Spiegel',
    cardHeading: 'Haushalts- & Abo-Kosten-Spiegel',
    cardText:
      'Ordnet monatliche Fixkosten und Abonnements übersichtlich in Kategorien, berechnet Gesamtsummen exakt nach und zeigt Sparpotenziale.',
    badges: ['Live testbar', 'Hybrid KI + Python', 'Abo-Spiegel', 'Zero-Storage'],
    cardDisclaimer:
      'Unverbindliche KI-Orientierungsdemo – keine Finanz-, Steuer- oder Vertragsberatung.',
    inputDisclaimer:
      'Hinweis: Bitte gib keine Kontonummern, Vertragsnummern oder sensiblen Identitätsdaten ein. Dieses Tool ist eine unverbindliche Technologie-Demonstration und stellt keine Finanz-, Steuer-, Versicherungs- oder Rechtsberatung dar.',
    resultDisclaimer:
      'Haftungsausschluss (Keine Finanz- oder Vertragsberatung): Alle Kategorisierungen und Einspar-Impulse sind unverbindliche, KI-gestützte Orientierungswerte zu Demonstrationszwecken ohne Gewähr. Prüfe Kündigungsfristen, Tarifbedingungen und Versicherungsschutz vor Entscheidungen stets direkt in deinen Vertragsunterlagen.',
    title: 'Haushalts- & Abo-Kosten-Spiegel',
    subtitle:
      'Gib laufende Ausgaben und Abos frei ein: Das Sprachmodell strukturiert die Posten, während Python alle Monats-, Jahres- und Kategorie-Summen centgenau berechnet.',
    endpoint: 'POST /api/costs/analyze',
    isLive: true,
    iconName: 'PieChart',
    underTheHood: {
      stack: [
        'Hybride Architektur: Semantische KI-Extraktion kombiniert mit einer deterministischen Python-Finanzlogik (keine Rechenfehler durch das Sprachmodell)',
        'Backend: FastAPI + Pydantic v2 mit Constrained-JSON-Decoding (responseJsonSchema) für verlässliche Kategorien und Zahlungsintervalle',
        'Frontend: React 19 mit interaktivem Abo-/Sparpotenzial-Filter, KPI-Übersicht und lokaler sessionStorage-Verwaltung',
      ],
      promptStrategy:
        'Die unstrukturierte Ausgabenliste wird isoliert in <expenses>-Tags übergeben. Das Sprachmodell extrahiert ausschließlich Einzelbeträge, Intervalle (monatlich, quartalsweise, jährlich), Kategorien und Spartipps – sämtliche Umrechnungen, Prozentanteile, Fixkosten-Quoten und Gesamtsummen berechnet anschließend Python exakt nach.',
      schemaPreview: `{
  "summary": "Kurzfazit auf Deutsch",
  "totals": { "total_monthly": 0.0, "total_yearly": 0.0, "subscriptions_monthly": 0.0, "subscription_count": 0, "potential_yearly_savings": 0.0, "income_ratio_percent": null },
  "category_breakdown": [{ "category": "...", "label": "...", "monthly_total": 0.0, "share_percent": 0.0 }],
  "items": [{ "name": "...", "billing_cycle": "monthly | quarterly | yearly", "monthly_amount": 0.0, "is_subscription": true, "optimization_flag": "ok | review | high_potential", "saving_tip": "..." }],
  "top_recommendations": ["..."]
}`,
      guardrails: [
        'DSGVO & Finanz-Privatsphäre: 100 % flüchtige Verarbeitung ohne Datenbank, ohne Cookies und ohne Server-Logging sensibler Haushaltszahlen.',
        'Mathematische Verlässlichkeit: Einspar-Schätzungen werden pro Posten gegen die reale Monatsbelastung gedeckelt (Clamping) und centgenau aggregiert.',
        'Kosten- & Missbrauchsschutz: Strikte Eingabelimits, Token-Obergrenzen, harter Request-Timeout und IP-Rate-Limiting.',
      ],
    },
  },
  {
    id: 'excuses',
    number: '04',
    shortTitle: 'Ausreden-Generator',
    cardHeading: 'Entscheidungs- & Ausreden-Generator',
    cardText:
      'Kombiniert feste Regelvorgaben mit kreativer KI-Formulierung für humorvolle Alltagsausreden und charmante Entscheidungshilfen.',
    badges: ['Live testbar', 'Regel-Engine + LLM', 'Temperature-Steering', 'Pydantic v2'],
    cardDisclaimer:
      'Humorvolle KI-Unterhaltungsdemo – keine ernsthafte Handlungs- oder Rechtsberatung.',
    inputDisclaimer:
      'Hinweis: Bitte keine Klarnamen oder vertraulichen Daten Dritter eingeben. Dieses Tool dient ausschließlich der unterhaltsamen Demonstration von Regel- und Prompt-Steering.',
    resultDisclaimer:
      'Hinweis (Unterhaltungs- & Tech-Demo): Die generierten Ausreden und Entscheidungen sind humorvolle, teils satirisch überspitzte KI-Texte zu Demonstrationszwecken ohne Gewähr – keine ernsthafte Handlungs- oder Rechtsberatung. Jede Verwendung im Alltag erfolgt auf eigene Verantwortung.',
    title: 'Entscheidungs- & Ausreden-Generator',
    subtitle:
      'Wähle zwischen kreativer Ausrede und charmanter Entscheidungshilfe: Eine Python-Regel-Engine steuert Absurditätsgrad, Tonfall und LLM-Temperature dynamisch von seriös (0.25) bis filmreif (0.95).',
    endpoint: 'POST /api/excuses/generate',
    isLive: true,
    iconName: 'Wand2',
    underTheHood: {
      stack: [
        'Regel- & Parameter-Steering: Deterministisches Python-Regelwerk übersetzt den gewählten Absurditätsgrad (1–5) in exakte Prompt-Constraints und dynamische LLM-Temperatures (0.25 bis 0.95)',
        'Backend: FastAPI + Pydantic v2 mit nativem Constrained-JSON-Decoding (responseJsonSchema) und kalibrierter Glaubwürdigkeits-Spanne',
        'Frontend: React 19 mit Dual-Modus (Ausrede vs. Entscheidung), 1-Klick-Schnellideen, Kopierfunktionen und sessionStorage-Persistenz',
      ],
      promptStrategy:
        'Die Alltagssituation wird isoliert in <situation>-Tags übergeben. Sicherheitsregeln schließen schädliche, medizinische oder unrechtmäßige Ausreden strikt aus; zusätzlich liefert das Modell neben der humorvollen Hauptantwort immer einen Rückfragen-Konter sowie eine bodenständige, real nutzbare Notfall-Alternative.',
      schemaPreview: `{
  "headline": "Pointierte Überschrift / Urteil",
  "primary_text": "Versandfertige Nachricht oder Begründung",
  "backup_followup": { "critical_question": "...", "smooth_reply": "..." },
  "safer_alternative": "Seriöse, alltagssichere Alternative",
  "rule_engine": { "mode": "excuse | decision", "absurdity_level": 1..5, "applied_temperature": 0.25..0.95, "credibility_score": 0..100, "applied_constraints": ["..."] }
}`,
      guardrails: [
        'DSGVO & Stateless: Keine Datenbank, keine Cookies und keinerlei serverseitige Speicherung deiner Eingaben.',
        'Inhaltliche Leitplanken: Harmloser, arbeitsplatztauglicher Humor ohne riskante oder unlautere Ratschläge.',
        'Kosten- & Missbrauchsschutz: Strikte Zeichenbegrenzung (max. 1.000 Zeichen), enges Output-Token-Limit (900 Tokens), Request-Timeout und IP-Rate-Limiting.',
      ],
    },
  },
  {
    id: 'story',
    number: '05',
    shortTitle: 'Rätsel-Spiel',
    cardHeading: 'Mini-Story- & Detektiv-Spiel',
    cardText:
      'Interaktives Krimi-Szenario, in dem deine Entscheidungen den Fall in maximal 4 bis 5 Spielzügen zu einem klaren Finale führen.',
    badges: ['Live testbar', 'Max. 5 Züge', 'Stateless State-Machine', 'Pydantic v2'],
    cardDisclaimer:
      'Rein fiktives KI-Textspiel zu Demonstrationszwecken ohne Realitätsbezug.',
    inputDisclaimer:
      'Hinweis: Bitte gib bei eigenen Szenarien oder Spielzügen keine echten Personendaten ein. Alle generierten Figuren, Orte und Handlungen sind rein fiktiv.',
    resultDisclaimer:
      'Hinweis (Fiktive KI-Simulation): Alle dargestellten Szenen, Figuren, Unternehmen und Vorfälle werden dynamisch durch KI als fiktives Spielszenario zu Demonstrationszwecken erzeugt. Etwaige Ähnlichkeiten mit realen Personen oder Unternehmen sind rein zufällig; alle Ausgaben erfolgen ohne Gewähr.',
    title: 'Interaktives Mini-Story- & Detektiv-Spiel',
    subtitle:
      'Spiele einen kompakten Tech-Krimi oder ein Krisen-Szenario: Deine Entscheidungen steuern den Verlauf über exakt fünf dramaturgisch geführte Runden bis zur definitiven Auflösung.',
    endpoint: 'POST /api/story/turn',
    isLive: true,
    iconName: 'Compass',
    underTheHood: {
      stack: [
        'Stateless Multi-Turn State-Machine: Der gesamte Spielverlauf und die Indizien-Akte leben ausschließlich im Browser (sessionStorage) – das Backend benötigt keinerlei Session-Datenbank',
        'Dramaturgie-Steuerung in Python: Jeder Zug (1 bis 5) injiziert eine feste Spannungsbogen-Phase (Auftakt -> Widerspruch -> Wendepunkt -> Showdown -> Definitives Finale)',
        'Backend: FastAPI + Pydantic v2 mit strikter Invarianten-Prüfung (turn == len(history) + 1) und Constrained-JSON-Decoding',
      ],
      promptStrategy:
        'Anstatt den gesamten bisherigen Volltext in jeder Runde erneut an das Sprachmodell zu senden, komprimiert jede Runde ihr Ergebnis in ein kurzes history_summary-Digest. Das hält Latenz und Token-Verbrauch über alle 5 Züge konstant niedrig und erzwingt in Runde 5 garantiert ein abgeschlossenes Finale ohne offene Cliffhanger.',
      schemaPreview: `{
  "turn": 1..5,
  "max_turns": 5,
  "remaining_turns": 0..4,
  "phase_label": "Zug X / 5 · ...",
  "scene_title": "...",
  "narrative": "Szenentext in Du-Perspektive",
  "discovered_clue": "Neues Indiz",
  "history_summary": "Kompaktes Runden-Digest",
  "choices": ["Option 1", "Option 2", "Option 3"],
  "is_ending": false,
  "ending_verdict": "Auflösung in Runde 5"
}`,
      guardrails: [
        'DSGVO & Stateless: Keinerlei Speicherung von Spielständen oder freien Texteingaben auf dem Server.',
        'Harter Kosten- & Rundendeckel: Pydantic und Python blockieren jeden Aufruf oberhalb von Zug 5 sowie manipulierte Verlaufslisten.',
        'Missbrauchsschutz: Strikte Zeichenlimits, festes Output-Token-Limit (max. 1.000 Tokens), Request-Timeout und IP-Rate-Limiting.',
      ],
    },
  },
];

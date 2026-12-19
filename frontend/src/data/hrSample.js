// Pre-computed local German sample for instant zero-cost preview ("Beispiel laden").

export const HR_SAMPLE_ROLE_FOCUS = 'tech';

export const HR_SAMPLE_INPUT = `Senior Rockstar Full-Stack & AI Ninja (m/w/d) – ab sofort!

Wir sind ein junges, dynamisches Start-up im Herzen von Berlin und suchen einen extrem belastbaren High-Performer, der mit 120 % Hands-on-Mentalität unsere digitale Zukunft revolutioniert.

Deine Aufgaben:
- Du verantwortest eigentlich alles rund um Frontend, Backend, Cloud-Infrastruktur, KI-Modelle und technischen Kundensupport.
- Du bist flexibel, auch abends oder am Wochenende für spontane Releases erreichbar zu sein.
- In unseren flachen Hierarchien bringst du eigene Ideen aktiv ein.

Dein Profil:
- Mindestens 6 Jahre Erfahrung mit React, Angular, Vue, Python, Go, Kubernetes, Terraform sowie eigenen LLM-Fine-Tunings.
- Du bist Digital Native, frisch von der Uni oder mit einigen Jahren Agenturerfahrung, und passt perfekt zu unserem jungen Teamgeist.
- Deutsch als Muttersprache sowie verhandlungssicheres Englisch.

Was wir bieten:
- Obstkorb, Tischkicker, pünktliche Gehaltszahlung und ein familiäres Umfeld.`;

export const HR_SAMPLE_RESULT = {
  clarity_score: 34,
  summary:
    'Deine Anzeige kombiniert starke Buzzword-Dichte mit zwei kritischen AGG-Risiken (Alters- und Herkunftsbezug) sowie einem überladenen Anforderungsprofil aus vier verschiedenen IT-Rollen. Mit klaren Aufgabenbeschreibungen und einer Trennung von Pflicht- und Wunsch-Skills steigerst du die Bewerbungsqualität deutlich.',
  score_breakdown: {
    specificity: 38,
    inclusivity: 24,
    structure: 41,
  },
  findings: [
    {
      category: 'bias_risk',
      severity: 'high',
      quote: 'junges, dynamisches Start-up ... passt perfekt zu unserem jungen Teamgeist',
      explanation:
        'Wiederholte Betonung eines „jungen Teams“ wirkt als mittelbare Altersdiskriminierung (§ 1 & § 7 AGG) und schreckt erfahrene Senior-Fachkräfte ab.',
      suggestion:
        'eingespieltes, interdisziplinäres Produktteam mit kurzen Entscheidungswegen und offener Feedbackkultur',
    },
    {
      category: 'bias_risk',
      severity: 'high',
      quote: 'Deutsch als Muttersprache',
      explanation:
        '„Muttersprache“ knüpft unzulässig an die Herkunft an und ist ein klassisches AGG-Abmahnrisiko. Entscheidend ist das tatsächliche Sprachniveau im Arbeitsalltag.',
      suggestion:
        'Sehr gute Deutschkenntnisse (mind. C1-Niveau) und sichere Englischkenntnisse für die technische Dokumentation',
    },
    {
      category: 'wishful_thinking',
      severity: 'high',
      quote: 'React, Angular, Vue, Python, Go, Kubernetes, Terraform sowie eigenen LLM-Fine-Tunings',
      explanation:
        'Hier verschmelzen Frontend-, Backend-, DevOps- und ML-Engineering zu einer kaum erfüllbaren Wunschliste – besonders im Widerspruch zu „frisch von der Uni“ + „6 Jahre Erfahrung“.',
      suggestion:
        'Fokus auf unseren Kern-Stack (React, Python/FastAPI) sowie Grundverständnis für Cloud-Deployments; Erfahrung mit LLM-APIs ist ein Pluspunkt',
    },
    {
      category: 'ambiguity',
      severity: 'medium',
      quote: 'auch abends oder am Wochenende für spontane Releases erreichbar zu sein',
      explanation:
        'Unbegrenzte Erreichbarkeit ohne klaren Ausgleich signalisiert fehlende Release-Prozesse und schreckt qualifizierte Engineers unmittelbar ab.',
      suggestion:
        'Automatisierte Deployments während der Kernarbeitszeit; planbare Rufbereitschaft (max. 1x pro Monat) wird transparent vergütet oder in Freizeit ausgeglichen',
    },
    {
      category: 'buzzword',
      severity: 'medium',
      quote: 'Senior Rockstar Full-Stack & AI Ninja ... 120 % Hands-on-Mentalität',
      explanation:
        'Titel wie „Rockstar“ oder „Ninja“ erschweren die Auffindbarkeit in Jobbörsen und wirken unpräzise bezüglich der tatsächlichen Verantwortungsebene.',
      suggestion:
        'Senior Full-Stack Software Engineer – Schwerpunkt KI-Integrationen (m/w/d)',
    },
  ],
  actionable_tips: [
    'Ersetze Fantasie-Titel („Rockstar / Ninja“) durch standardisierte Rollenbezeichnungen, nach denen Kandidat:innen tatsächlich suchen.',
    'Streiche alle Hinweise auf Alter („junges Team“, „Digital Native“) und Herkunft („Muttersprache“), um typische AGG-Risiken zu reduzieren.',
    'Teile die Technik-Liste in maximal 4 echte Must-haves und 2–3 optionale Nice-to-haves auf.',
    'Nenne konkrete Engineering-Benefits (z. B. Weiterbildungsbudget, Remote-Anteil, Gehaltsband) statt Selbstverständlichkeiten wie pünktlicher Gehaltszahlung.',
  ],
  rewritten_excerpt:
    'Senior Full-Stack Software Engineer – KI-Anwendungen (m/w/d)\n\nIn unserem interdisziplinären Produktteam entwickelst du webbasierte Fachanwendungen mit React und Python (FastAPI) weiter und bindest moderne Sprachmodelle produktionsreif über strukturierte Schnittstellen an. Du gestaltest saubere Deployment-Pipelines in der Cloud mit, sodass Releases zuverlässig während der regulären Arbeitszeit stattfinden. Du passt gut zu uns, wenn du fundierte Praxis in einem modernen Web-Stack (z. B. React & Python), Freude an pragmatischer Architektur und sehr gute Deutschkenntnisse (C1) sowie gutes Englisch mitbringst.',
};

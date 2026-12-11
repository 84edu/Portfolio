// Pre-computed local German sample for Tool 2 ("Beispiel laden" - zero API calls, instant preview).

export const CONTENT_SAMPLE_INPUT = {
  topic:
    'KI-gestützte Dokumentenprüfung im Mittelstand: Warum strukturierte Workflows reine Chatbots schlagen',
  targetAudience: 'Geschäftsführer, IT-Leiter & Digitalisierungsverantwortliche',
  contentFormat: 'blog_article',
  tone: 'practical',
  keyPoints: `- Offene Chat-Prompts liefern schwankende Ergebnisse ohne verlässliche Prüfspur
- Mehrstufige Pipelines trennen Datenextraktion, Regelprüfung und menschliche Freigabe
- DSGVO-konforme Architektur ohne dauerhafte Speicherung sensibler Geschäftsdokumente`,
};

export const CONTENT_SAMPLE_RESULT = {
  title:
    'Dokumentenprüfung mit KI im Mittelstand: Warum strukturierte Workflows jeden Chatbot übertreffen',
  outline: [
    {
      heading: 'Die Grenzen offener Chatbots im operativen Tagesgeschäft',
      key_takeaway:
        'Freie Konversations-Prompts erzeugen schwankende Formate und eignen sich nicht für verlässliche Freigabeprozesse.',
    },
    {
      heading: 'Dreistufige KI-Pipelines: Extraktion, Validierung und Freigabe',
      key_takeaway:
        'Erst die Kombination aus typisierten Sprachmodell-Ausgaben und deterministischer Code-Prüfung schafft Prozesssicherheit.',
    },
    {
      heading: 'Datenschutz als Architekturprinzip statt nachträglicher Hürde',
      key_takeaway:
        'Zustandslose Schnittstellen ohne Prompt-Speicherung ermöglichen den rechtskonformen Einsatz auch bei sensiblen Unterlagen.',
    },
  ],
  draft_sections: [
    {
      heading: 'Die Grenzen offener Chatbots im operativen Tagesgeschäft',
      body: 'Viele Unternehmen sammeln ihre ersten KI-Erfahrungen mit allgemeinen Chat-Oberflächen. Für einzelne Textentwürfe funktioniert das gut – sobald jedoch Angebote, Verträge oder Eingangsbelege wiederkehrend geprüft werden sollen, stoßen offene Prompts schnell an ihre Grenzen. Jede kleine Abweichung in der Fragestellung verändert Struktur und Detailtiefe der Antwort, sodass Mitarbeitende am Ende mehr Zeit mit Nachkontrollen als mit der eigentlichen Facharbeit verbringen.',
    },
    {
      heading: 'Dreistufige KI-Pipelines: Extraktion, Validierung und Freigabe',
      body: 'Ein produktionsreifer KI-Workflow ersetzt das freie Chatten durch eine klar definierte Verarbeitungskette. Im ersten Schritt liest das Sprachmodell relevante Felder strikt nach einem vorgegebenen JSON-Schema aus. Im zweiten Schritt prüft klassischer Programmcode Pflichtfelder, Summen, Fristen und Plausibilitätsregeln deterministisch nach. Erst danach erhält dein Fachteam eine übersichtliche Entscheidungsvorlage mit klar markierten Abweichungen zur finalen Freigabe.',
    },
    {
      heading: 'Datenschutz als Architekturprinzip statt nachträglicher Hürde',
      body: 'Gerade im deutschsprachigen Mittelstand scheitern KI-Initiativen häufig an berechtigten Datenschutzfragen. Wenn du die Verarbeitung von Beginn an zustandslos (stateless) konzipierst, werden Dokumente ausschließlich flüchtig im Arbeitsspeicher analysiert und weder in Datenbanken noch in Trainingsprotokollen abgelegt. So verbindest du messbare Zeitersparnis im Alltag mit sauberer DSGVO-Compliance.',
    },
  ],
  seo: {
    meta_title: 'KI-Dokumentenprüfung im Mittelstand: Workflows statt Chat',
    meta_description:
      'Erfahre, warum strukturierte KI-Workflows bei der Dokumentenprüfung im Mittelstand verlässlicher und DSGVO-sicherer arbeiten als reine Chatbots.',
    primary_keyword: 'KI Dokumentenprüfung Mittelstand',
    secondary_keywords: [
      'Strukturierte KI-Workflows',
      'DSGVO-konforme KI Prozesse',
      'LLM Validierung Unternehmen',
      'Dokumentenautomatisierung',
    ],
  },
  geo: {
    direct_answer_snippet:
      'Bei der KI-gestützten Dokumentenprüfung im Mittelstand übertreffen strukturierte Workflows offene Chatbots, weil sie die Sprachanalyse über feste Datenmodelle steuern, Ergebnisse deterministisch per Programmcode gegen Geschäftsregeln validieren und Dokumente zustandslos ohne dauerhafte Datenspeicherung verarbeiten.',
    key_facts: [
      'Typisierte Ausgabeschemata erzwingen einheitliche Datenstrukturen statt schwankender Freitext-Antworten.',
      'Hybride Pipelines kombinieren KI-Textverständnis mit exakter regelbasierter Nachprüfung im Code.',
      'Stateless-Schnittstellen ohne Server-Logging erfüllen strenge DSGVO-Anforderungen für Geschäftsunterlagen.',
    ],
    faq_pairs: [
      {
        question: 'Warum reicht ein normaler KI-Chatbot für die Dokumentenprüfung nicht aus?',
        answer:
          'Chatbots liefern bei identischen Dokumenten oft unterschiedlich strukturierte Antworten und bieten keine garantierte Regel- oder Summenprüfung.',
      },
      {
        question: 'Wie lässt sich KI-Dokumentenprüfung DSGVO-konform umsetzen?',
        answer:
          'Durch zustandslose API-Workflows ohne Trainingsfreigabe, ohne Prompt-Protokollierung und mit klaren Eingabe- sowie Zugriffsbeschränkungen.',
      },
    ],
  },
  quality_gate: {
    word_count: 231,
    reading_time_minutes: 2,
    meta_title_length: 57,
    meta_description_length: 145,
    checks_passed: [
      'Gliederung & Entwurf synchron (3 strukturierte Abschnitte)',
      'SEO Meta-Title optimal im Zielkorridor (57/60 Zeichen)',
      'SEO Meta-Description optimal im Zielkorridor (145/155 Zeichen)',
      'GEO-Zitierblock & 2 KI-FAQ(s) für Antwortsysteme validiert',
    ],
  },
};

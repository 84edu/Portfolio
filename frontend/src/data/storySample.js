// Pre-computed local German mystery session for Tool 5 ("Beispiel laden" - zero API calls on first click, immediately playable into Turn 3..5!).

export const STORY_PRESETS = {
  detective: {
    genre: 'detective',
    label: 'Tech-Krimi: Der Mitternachts-Commit',
    premise:
      'Um 02:14 Uhr wurde kurz vor dem Produkt-Launch eines Berliner KI-Startups der geheime Signaturschlüssel vom Tresor-Server kopiert. Drei Personen waren noch im Bürogebäude.',
    openingAction: 'Ich sichere zuerst den Serverraum und prüfe die Zugangsprotokolle der Nacht.',
  },
  what_if: {
    genre: 'what_if',
    label: 'Krisenstab: Blackout im Europa-Knoten',
    premise:
      'Ein rätselhafter Frequenzabfall legt das zentrale europäische Cloud-Rechenzentrum lahm – als Einsatzleitung bleiben dir fünf Entscheidungen, um einen Datenverlust abzuwenden.',
    openingAction: 'Ich isoliere den betroffenen Sektor und fordere den Echtzeit-Status der Notstromsysteme an.',
  },
};

export const STORY_SAMPLE_STATE = {
  genre: 'detective',
  premise: STORY_PRESETS.detective.premise,
  history: [
    {
      turn: 1,
      action: 'Ich sichere zuerst den Serverraum und prüfe die Zugangsprotokolle der Nacht.',
      outcome_summary:
        'Das Tür-Log zeigt um 02:11 Uhr Gast-Transponder #09, obwohl laut Empfang kein Besucher mehr im Haus war.',
    },
  ],
  timeline: [
    {
      turn: 1,
      phase_label: 'Zug 1 / 5 · Auftakt & Spurenlage',
      player_action:
        'Ich sichere zuerst den Serverraum und prüfe die Zugangsprotokolle der Nacht.',
      scene_title: 'Kühler Nebel im dritten Stock',
      narrative:
        'Regen prasselt gegen die Glasfassade des Berliner Büros, als du um kurz nach drei Uhr morgens den abgeriegelten Serverraum betrittst. Auf dem Hauptterminal leuchtet noch ein abgebrochener SCP-Transfer. Ein Blick ins elektronische Türschloss zeigt Überraschendes: Um 02:11 Uhr wurde die Tür nicht mit einer Mitarbeiterkarte, sondern mit Gast-Transponder #09 geöffnet.',
      discovered_clue:
        'Türprotokoll 02:11 Uhr: Zutritt zum Serverraum erfolgte über Gast-Transponder #09.',
    },
    {
      turn: 2,
      phase_label: 'Zug 2 / 5 · Spurensuche & Widerspruch',
      player_action:
        'Ich gleiche am Empfang ab, wer Gast-Transponder #09 zuletzt ausgegeben oder nicht zurückgebucht hat.',
      scene_title: 'Das manipulierte Ausgabebuch',
      narrative:
        'Am verwaisten Empfangstresen öffnest du das digitale Besuchersystem. Offiziell wurde Gast-Transponder #09 gestern um 18:30 Uhr als „zurückgegeben“ markiert – allerdings manuell über den Admin-Account von Release-Lead Mara. Gleichzeitig entdeckst du in der Kaffeeküche nebenan zwei noch lauwarme Espressotassen und einen hastig zerrissenen Notizzettel mit einer internen IP-Adresse.',
      discovered_clue:
        'Gast-Transponder #09 wurde um 18:30 Uhr manuell über Maras Admin-Zugang ausgebucht – in der Küche stehen jedoch zwei frische Tassen.',
    },
  ],
  currentTurnData: {
    turn: 2,
    max_turns: 5,
    remaining_turns: 3,
    phase_label: 'Zug 2 / 5 · Spurensuche & Widerspruch',
    scene_title: 'Das manipulierte Ausgabebuch',
    narrative:
      'Am verwaisten Empfangstresen öffnest du das digitale Besuchersystem. Offiziell wurde Gast-Transponder #09 gestern um 18:30 Uhr als „zurückgegeben“ markiert – allerdings manuell über den Admin-Account von Release-Lead Mara. Gleichzeitig entdeckst du in der Kaffeeküche nebenan zwei noch lauwarme Espressotassen und einen hastig zerrissenen Notizzettel mit einer internen IP-Adresse.',
    discovered_clue:
      'Gast-Transponder #09 wurde um 18:30 Uhr manuell über Maras Admin-Zugang ausgebucht – in der Küche stehen jedoch zwei frische Tassen.',
    history_summary:
      'Transponder #09 wurde über Maras Admin-Konto ausgebucht; in der Küche fanden sich zwei warme Tassen und eine interne IP-Notiz.',
    choices: [
      'Release-Lead Mara direkt mit der manuellen Transponder-Buchung konfrontieren',
      'Die interne IP-Adresse vom zerrissenen Notizzettel im Netzwerk-Log nachverfolgen',
      'Die Kameraaufzeichnung vor der Kaffeeküche zwischen 02:00 und 02:20 Uhr prüfen',
    ],
    is_ending: false,
    ending_verdict: '',
  },
};

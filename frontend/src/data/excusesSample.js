// Pre-computed local German samples for Tool 4 ("Beispiel laden" - zero API calls, instant preview).

export const EXCUSES_SAMPLES = {
  excuse: {
    input: {
      mode: 'excuse',
      audience: 'boss_team',
      absurdityLevel: 4,
      situation:
        'Ich bin 20 Minuten zu spät im Montags-Standup, weil ich meinen ersten Kaffee noch im Halbschlaf verschüttet habe.',
    },
    result: {
      headline: 'Geiselnahme des Heim-Routers durch ein übereifriges Smart-Home-Update',
      primary_text:
        'Guten Morgen zusammen! Ich stoße in exakt fünf Minuten zum Standup dazu – mein Router hat gerade mitten im Verbindungsaufbau beschlossen, ein unaufschiebbares Sicherheits-Update mit meiner smarten Steckdose auszuhandeln und dabei kurzzeitig das komplette WLAN als Geisel genommen. Bin gleich über den Hotspot drin!',
      backup_followup: {
        critical_question:
          'Warum ziehst du die smarte Steckdose nicht einfach kurz aus der Wand?',
        smooth_reply:
          'Genau das habe ich versucht – leider hängt der Router an exakt derselben Steckdose und besteht nach dem Neustart auf einer feierlichen Zwei-Minuten-Blinkzeremonie.',
      },
      safer_alternative:
        'Guten Morgen zusammen, meine Internetverbindung musste gerade kurz neu gestartet werden – ich wähle mich in wenigen Minuten ins Standup ein. Startet gern schon ohne mich!',
      rule_engine: {
        mode: 'excuse',
        absurdity_level: 4,
        level_label: 'Stufe 4 · Herrlich absurd',
        applied_temperature: 0.82,
        credibility_score: 29,
        risk_label: 'Hoher Unterhaltungswert – gesunde Skepsis garantiert',
        applied_constraints: [
          'Regel: Trocken vorgetragene Absurdität aus Technik, Tierwelt oder Bürokratie (Temperature 0.82)',
          'Tonfall-Regel: Kollegial-professionell (Slack / Teams / Standup)',
          'Modus-Regel: Versandfertige Ausrede + Konter auf Rückfragen + seriöse Notfall-Variante',
        ],
      },
    },
  },
  decision: {
    input: {
      mode: 'decision',
      audience: 'friends_family',
      absurdityLevel: 4,
      situation:
        'Soll ich heute Abend bei Regen noch joggen gehen oder lieber Pizza bestellen und ein neues Side-Project starten?',
    },
    result: {
      headline: 'Eindeutiges Urteil: Pizza bestellen & das Side-Project initialisieren!',
      primary_text:
        'Nach strenger Auswertung der aerodynamischen Regen-Koeffizienten wäre Joggen heute Abend reine Energieverschwendung: Nasse Laufschuhe trocknen statistisch gesehen exakt 38 Stunden, während eine warme Pizza die neuronale Architektur-Kreativität um mindestens 73 % steigert. Außerdem zählt hektisches Tippen in der IDE ab 120 Anschlägen pro Minute offiziell als leichtes Intervalltraining.',
      backup_followup: {
        critical_question:
          'Aber sage ich mir nicht schon seit Dienstag, dass ich morgen wirklich laufen gehe?',
        smooth_reply:
          'Korrekt – und Konsistenz ist schließlich eine Kerntugend guter Softwarearchitektur. Morgen bei Tageslicht ist die Sturzgefahr auf nassem Asphalt ohnehin deutlich geringer.',
      },
      safer_alternative:
        'Mach einen fairen Kompromiss: 20 Minuten flotter Spaziergang an der frischen Luft für den freien Kopf – und danach entspannt Pizza und eine fokussierte Stunde am Side-Project.',
      rule_engine: {
        mode: 'decision',
        absurdity_level: 4,
        level_label: 'Stufe 4 · Herrlich absurd',
        applied_temperature: 0.82,
        credibility_score: 24,
        risk_label: 'Hoher Unterhaltungswert – gesunde Skepsis garantiert',
        applied_constraints: [
          'Regel: Trocken vorgetragene Absurdität aus Technik, Tierwelt oder Bürokratie (Temperature 0.82)',
          'Tonfall-Regel: Locker & herzlich (WhatsApp / Freundeskreis)',
          'Modus-Regel: Klare Festlegung (kein „Kommt drauf an“) + pseudo-logische Begründung + pragmatischer Rat',
        ],
      },
    },
  },
};

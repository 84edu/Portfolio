import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  FileSearch,
  Loader2,
  Play,
  RotateCcw,
  Send,
  Zap,
} from 'lucide-react';
import { STORY_PRESETS, STORY_SAMPLE_STATE } from '../data/storySample.js';
import { postJson } from '../services/api.js';
import ToolDisclaimerNote from './ToolDisclaimerNote.jsx';
import UnderTheHoodPanel from './UnderTheHoodPanel.jsx';

const STORAGE_KEY = 'portfolio_hub_story_state_v1';
const MAX_TURNS = 5;
const COLD_START_THRESHOLD_MS = 3000;

function loadInitialSessionState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function StoryToolView({ tool }) {
  const saved = loadInitialSessionState();

  const [genre, setGenre] = useState(() => saved?.genre ?? 'detective');
  const [premise, setPremise] = useState(
    () => saved?.premise ?? STORY_PRESETS.detective.premise
  );
  const [history, setHistory] = useState(() => saved?.history ?? []);
  const [timeline, setTimeline] = useState(() => saved?.timeline ?? []);
  const [currentTurnData, setCurrentTurnData] = useState(() => saved?.currentTurnData ?? null);
  const [resultSource, setResultSource] = useState(() => saved?.resultSource ?? null);
  const [customAction, setCustomAction] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [isSlowRequest, setIsSlowRequest] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const abortControllerRef = useRef(null);
  const coldStartTimerRef = useRef(null);
  const boardRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          genre,
          premise,
          history,
          timeline,
          currentTurnData,
          resultSource,
        })
      );
    } catch {
      // Ignore private browsing quota errors.
    }
  }, [genre, premise, history, timeline, currentTurnData, resultSource]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);
    };
  }, []);

  const scrollToBoard = () => {
    setTimeout(() => {
      if (boardRef.current) {
        boardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const handleSelectGenre = (nextGenre) => {
    setGenre(nextGenre);
    const preset = STORY_PRESETS[nextGenre];
    if (preset && !currentTurnData) {
      setPremise(preset.premise);
    }
  };

  // Instant zero-cost local sample state (loads Turn 2 investigation ready to continue into Turn 3..5!).
  const handleLoadExample = () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);

    setIsLoading(false);
    setIsSlowRequest(false);
    setErrorMessage('');
    setCustomAction('');
    setGenre(STORY_SAMPLE_STATE.genre);
    setPremise(STORY_SAMPLE_STATE.premise);
    setHistory(STORY_SAMPLE_STATE.history);
    setTimeline(STORY_SAMPLE_STATE.timeline);
    setCurrentTurnData(STORY_SAMPLE_STATE.currentTurnData);
    setResultSource('sample');
    scrollToBoard();
  };

  const handleReset = () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);

    setIsLoading(false);
    setIsSlowRequest(false);
    setErrorMessage('');
    setCustomAction('');
    setHistory([]);
    setTimeline([]);
    setCurrentTurnData(null);
    setResultSource(null);
    setPremise(STORY_PRESETS[genre]?.premise || STORY_PRESETS.detective.premise);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  };

  const executeTurn = async ({ targetTurn, actionText, priorHistory }) => {
    const trimmedPremise = premise.trim();
    const trimmedAction = actionText.trim();

    if (trimmedPremise.length < 10) {
      setErrorMessage('Bitte gib eine Ausgangslage mit mindestens 10 Zeichen an.');
      return;
    }
    if (trimmedAction.length < 2) {
      setErrorMessage('Bitte wähle eine Option oder gib deinen nächsten Spielzug ein.');
      return;
    }

    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrorMessage('');
    setIsLoading(true);
    setIsSlowRequest(false);

    coldStartTimerRef.current = setTimeout(() => {
      setIsSlowRequest(true);
    }, COLD_START_THRESHOLD_MS);

    try {
      const data = await postJson(
        '/api/story/turn',
        {
          genre,
          premise: trimmedPremise,
          turn: targetTurn,
          player_action: trimmedAction,
          history: priorHistory,
        },
        { signal: controller.signal }
      );

      setCurrentTurnData(data);
      setHistory(priorHistory);
      setTimeline((prev) => {
        const base = targetTurn === 1 ? [] : prev;
        return [
          ...base,
          {
            turn: data.turn,
            phase_label: data.phase_label,
            player_action: trimmedAction,
            scene_title: data.scene_title,
            narrative: data.narrative,
            discovered_clue: data.discovered_clue,
          },
        ];
      });
      setCustomAction('');
      setResultSource('live');
      scrollToBoard();
    } catch (err) {
      if (err?.code !== 'ABORTED') {
        setErrorMessage(
          err?.message ||
            'Beim Ausführen des Spielzugs ist ein Fehler aufgetreten. Bitte versuche es erneut.'
        );
      }
    } finally {
      if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);
      setIsLoading(false);
      setIsSlowRequest(false);
    }
  };

  const handleStartNewGame = (event) => {
    event.preventDefault();
    const openingMove =
      STORY_PRESETS[genre]?.openingAction || 'Ich verschaffe mir vor Ort einen ersten Überblick.';
    setTimeline([]);
    executeTurn({
      targetTurn: 1,
      actionText: openingMove,
      priorHistory: [],
    });
  };

  const handleChooseOption = (choiceText) => {
    if (!currentTurnData || currentTurnData.is_ending || isLoading) return;
    const nextTurn = currentTurnData.turn + 1;
    if (nextTurn > MAX_TURNS) return;

    const latestTimelineEntry = timeline[timeline.length - 1];
    const lastAction =
      latestTimelineEntry?.player_action || 'Vorherige Untersuchung durchgeführt.';

    const updatedHistory = [
      ...history,
      {
        turn: currentTurnData.turn,
        action: lastAction,
        outcome_summary: currentTurnData.history_summary,
      },
    ];

    executeTurn({
      targetTurn: nextTurn,
      actionText: choiceText,
      priorHistory: updatedHistory,
    });
  };

  const handleCustomActionSubmit = (event) => {
    event.preventDefault();
    if (!customAction.trim()) return;
    handleChooseOption(customAction.trim());
  };

  const activeTurnNumber = currentTurnData?.turn ?? 0;
  const collectedClues = timeline
    .map((entry) => ({ turn: entry.turn, clue: entry.discovered_clue }))
    .filter((item) => item.clue);

  return (
    <div>
      {/* Quick-Start Banner when no active game is running */}
      {!currentTurnData && (
        <div className="mb-6 rounded-[12px] border border-[#e0e7ff] bg-[#eef2ff] p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-[#4f46e5] uppercase tracking-wide">
              Direkt mitten in den Krimi einsteigen
            </div>
            <p className="text-[16px] text-[#0f172a] font-medium mt-1">
              „Beispiel sofort laden“ öffnet ohne Wartezeit Zug 2 von 5 des Berliner Tech-Krimis –
              von dort aus kannst du direkt live bis zum Finale weiterspielen!
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadExample}
            className="cd-btn-cta shrink-0"
          >
            <Zap className="h-4 w-4" />
            Beispiel sofort laden
          </button>
        </div>
      )}

      {/* Setup Card (shown before game starts) */}
      {!currentTurnData && (
        <div className="cd-card">
          <form onSubmit={handleStartNewGame} className="space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h3 className="cd-h3">Szenario wählen &amp; Ermittlung starten</h3>
                <p className="text-sm text-[#64748b] mt-1">
                  Jedes Abenteuer ist strikt auf maximal 5 Spielzüge ausgelegt und endet garantiert
                  mit einer klaren Auflösung.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {Object.values(STORY_PRESETS).map((preset) => {
                  const active = genre === preset.genre;
                  return (
                    <button
                      key={preset.genre}
                      type="button"
                      onClick={() => handleSelectGenre(preset.genre)}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                        active
                          ? 'bg-[#eef2ff] border-[#4f46e5] text-[#4f46e5]'
                          : 'bg-white border-[#e2e8f0] text-[#64748b]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="story-premise"
                className="block text-sm font-semibold text-[#0f172a] mb-1.5"
              >
                Ausgangslage (anpassbar, max. 350 Zeichen)
              </label>
              <textarea
                id="story-premise"
                rows={3}
                maxLength={350}
                value={premise}
                onChange={(e) => setPremise(e.target.value)}
                className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-4 py-3 text-[16px] text-[#0f172a] focus:bg-white focus:border-[#4f46e5] focus:outline-none leading-relaxed resize-y"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
              <div className="text-xs text-[#64748b]">
                Stateless Spielstand im Browser · Maximal 5 Züge bis zum Finale
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={handleLoadExample} className="cd-btn-soft">
                  <Zap className="h-4 w-4" />
                  Beispiel laden
                </button>

                <button
                  type="submit"
                  disabled={isLoading || premise.trim().length < 10}
                  className="cd-btn-cta"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Zug 1 wird aufgebaut...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Neues Spiel starten (Zug 1 / 5)
                    </>
                  )}
                </button>
              </div>
            </div>

            <ToolDisclaimerNote text={tool.inputDisclaimer} variant="input" />
          </form>

          {isLoading && isSlowRequest && (
            <div
              role="status"
              className="mt-5 rounded-xl border border-[#e0e7ff] bg-[#eef2ff] px-4 py-3.5 text-sm text-[#0f172a] flex items-start gap-3"
            >
              <Loader2 className="h-5 w-5 animate-spin text-[#4f46e5] shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold text-[#4f46e5]">
                  KI-Service startet aus dem Ruhezustand:
                </strong>{' '}
                Der erste Live-Aufruf nach einer Pause dauert wenige Sekunden länger – die nächsten
                Spielzüge folgen sofort.
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-900 flex items-start gap-3"
            >
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div>{errorMessage}</div>
            </div>
          )}
        </div>
      )}

      {/* Active Game Board */}
      {currentTurnData && (
        <div ref={boardRef} className="space-y-6 scroll-mt-24">
          <ToolDisclaimerNote text={tool.resultDisclaimer} variant="result" />

          {/* Top Progress Bar & Reset Controls */}
          <div className="rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-2.5 text-sm font-semibold text-[#0f172a]">
                {resultSource === 'sample' ? (
                  <>
                    <Zap className="h-4 w-4 text-[#4f46e5]" />
                    <span>
                      Sofort-Beispiel geladen (Zug 2 / 5) – wähle unten eine Aktion, um live
                      weiterzuspielen!
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>{currentTurnData.phase_label}</span>
                  </>
                )}
              </div>

              {/* 5-Turn Stepper */}
              <div className="grid grid-cols-5 gap-2 max-w-xl">
                {[1, 2, 3, 4, 5].map((step) => {
                  const completed = step <= activeTurnNumber;
                  const isCurrent = step === activeTurnNumber;
                  return (
                    <div key={step} className="space-y-1">
                      <div
                        className={`h-2 rounded-full ${
                          completed
                            ? 'bg-gradient-to-r from-[#4f46e5] to-[#0284c7]'
                            : 'bg-[#e2e8f0]'
                        }`}
                      />
                      <div
                        className={`text-[11px] font-semibold ${
                          isCurrent ? 'text-[#4f46e5]' : 'text-[#64748b]'
                        }`}
                      >
                        {step === 5 ? '5 · Finale' : `Zug ${step}`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button type="button" onClick={handleLoadExample} className="cd-btn-soft !py-2 !px-3.5">
                <Zap className="h-4 w-4" />
                Beispiel neu laden
              </button>
              <button type="button" onClick={handleReset} className="cd-btn-outline !py-2 !px-3.5">
                <RotateCcw className="h-4 w-4" />
                Neues Spiel
              </button>
            </div>
          </div>

          {/* Cold-Start & Error Notices during turns */}
          {isLoading && isSlowRequest && (
            <div
              role="status"
              className="rounded-xl border border-[#e0e7ff] bg-[#eef2ff] px-4 py-3.5 text-sm text-[#0f172a] flex items-start gap-3"
            >
              <Loader2 className="h-5 w-5 animate-spin text-[#4f46e5] shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold text-[#4f46e5]">
                  KI-Service startet aus dem Ruhezustand:
                </strong>{' '}
                Der erste Live-Spielzug dauert wenige Sekunden länger – die nächsten Runden folgen
                direkt.
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-900 flex items-start gap-3"
            >
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div>{errorMessage}</div>
            </div>
          )}

          {/* 2-Column Main Scene & Clue Dossier */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Current Scene & Player Choices */}
            <div className="lg:col-span-8 space-y-6">
              <div className="cd-card">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <span className="cd-badge font-semibold">{currentTurnData.phase_label}</span>
                  <span className="text-xs font-semibold text-[#64748b]">
                    {currentTurnData.is_ending
                      ? 'Fall abgeschlossen (5 / 5 Züge)'
                      : `Noch ${currentTurnData.remaining_turns} ${
                          currentTurnData.remaining_turns === 1 ? 'Zug' : 'Züge'
                        } bis zur Auflösung`}
                  </span>
                </div>

                <h3 className="cd-h3 mb-3">{currentTurnData.scene_title}</h3>
                <p className="cd-body whitespace-pre-line mb-5">{currentTurnData.narrative}</p>

                {/* Newly Discovered Clue */}
                <div className="rounded-xl border border-[#e0e7ff] bg-[#eef2ff]/70 p-4 mb-6">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#4f46e5] mb-1">
                    Neue Erkenntnis in dieser Runde
                  </div>
                  <p className="text-[15px] font-medium text-[#0f172a]">
                    {currentTurnData.discovered_clue}
                  </p>
                </div>

                {/* Either Next-Turn Choices (Turns 1-4) OR Definitive Finale Trophy (Turn 5) */}
                {!currentTurnData.is_ending ? (
                  <div className="space-y-4 border-t border-[#e2e8f0] pt-5">
                    <div className="text-sm font-bold text-[#0f172a]">
                      Wie entscheidest du dich für Zug {currentTurnData.turn + 1} von 5?
                    </div>

                    <div className="space-y-2.5">
                      {currentTurnData.choices?.map((choice, idx) => (
                        <button
                          key={`${choice}-${idx}`}
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleChooseOption(choice)}
                          className="w-full text-left rounded-xl border border-[#cbd5e1] bg-[#f8fafc] hover:border-[#4f46e5] hover:bg-[#eef2ff]/50 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-3.5 text-[15px] font-semibold text-[#0f172a] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                        >
                          <span>
                            <span className="text-[#4f46e5] font-bold mr-2">
                              Option {idx + 1}:
                            </span>
                            {choice}
                          </span>
                          {isLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin text-[#4f46e5] shrink-0" />
                          ) : (
                            <Compass className="h-4 w-4 text-[#4f46e5] shrink-0" />
                          )}
                        </button>
                      ))}
                    </div>

                    {/* Optional Free-Text Move */}
                    <form
                      onSubmit={handleCustomActionSubmit}
                      className="pt-2 flex flex-col sm:flex-row gap-2.5"
                    >
                      <input
                        type="text"
                        maxLength={350}
                        disabled={isLoading}
                        value={customAction}
                        onChange={(e) => setCustomAction(e.target.value)}
                        placeholder="Oder eigenen Spielzug eingeben (z. B. Server-Backup isolieren)..."
                        className="flex-1 rounded-xl border border-[#cbd5e1] bg-white px-4 py-2.5 text-[15px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#4f46e5] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={isLoading || customAction.trim().length < 2}
                        className="cd-btn-cta !py-2.5 !px-4 !text-[15px] shrink-0"
                      >
                        <Send className="h-4 w-4" />
                        Eigener Zug
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <Award className="h-7 w-7 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                          Definitives Finale (Zug 5 von 5 erreicht)
                        </div>
                        <p className="text-[16px] font-bold text-emerald-950 mt-1">
                          {currentTurnData.ending_verdict}
                        </p>
                      </div>
                    </div>

                    <div className="pt-1">
                      <button type="button" onClick={handleReset} className="cd-btn-cta">
                        <RotateCcw className="h-4 w-4" />
                        Neues Szenario starten
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Previous Turns Chronicle */}
              {timeline.length > 1 && (
                <div className="cd-card">
                  <div className="flex items-center gap-3 mb-4">
                    <BookOpen
                      className="h-[34px] w-[34px]"
                      strokeWidth={1.5}
                      stroke="url(#cd-icon-gradient)"
                    />
                    <h4 className="cd-h4">Bisherige Zug-Chronik</h4>
                  </div>

                  <div className="space-y-4">
                    {timeline.slice(0, -1).map((entry) => (
                      <div
                        key={`chronicle-${entry.turn}`}
                        className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-bold text-[#4f46e5]">
                            {entry.phase_label}
                          </span>
                          <span className="text-xs font-semibold text-[#0f172a]">
                            {entry.scene_title}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748b] italic mb-2">
                          Dein Zug: „{entry.player_action}“
                        </p>
                        <p className="text-sm text-[#64748b] leading-relaxed">{entry.narrative}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Investigation Clue Dossier (Corporate Design Balken) */}
            <div className="lg:col-span-4">
              <div className="cd-card flex flex-col justify-between">
                <div>
                  {/* 1. Icon */}
                  <div className="mb-[24px] h-[48px] w-[48px] flex items-center justify-start">
                    <FileSearch
                      className="h-[44px] w-[44px]"
                      strokeWidth={1.5}
                      stroke="url(#cd-icon-gradient)"
                    />
                  </div>

                  {/* 2. H4 */}
                  <h4 className="cd-h4 mb-3">
                    Ermittlungs- &amp; Fakten-Akte ({collectedClues.length})
                  </h4>

                  {/* 3. Body */}
                  <p className="text-sm text-[#64748b] mb-4">
                    Ausgangslage: {premise}
                  </p>

                  <ul className="space-y-3 mb-6">
                    {collectedClues.map((item) => (
                      <li
                        key={`clue-${item.turn}`}
                        className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5 text-sm text-[#0f172a]"
                      >
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-[#4f46e5] mb-0.5">
                          Indiz aus Zug {item.turn}
                        </span>
                        <span>{item.clue}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 4. Badges */}
                <div className="flex flex-wrap gap-2">
                  <span className="cd-badge">Stateless State-Machine</span>
                  <span className="cd-badge">Harter 5-Züge-Deckel</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Under the Hood Section */}
      <UnderTheHoodPanel details={tool.underTheHood} endpoint={tool.endpoint} />
    </div>
  );
}

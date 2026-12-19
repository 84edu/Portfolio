import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Gauge,
  Loader2,
  MessageCircleQuestion,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wand2,
  Zap,
} from 'lucide-react';
import { EXCUSES_SAMPLES } from '../data/excusesSample.js';
import { postJson } from '../services/api.js';
import ToolDisclaimerNote from './ToolDisclaimerNote.jsx';
import UnderTheHoodPanel from './UnderTheHoodPanel.jsx';

const STORAGE_KEY = 'portfolio_hub_excuses_state_v1';
const MAX_CHARS = 1000;
const MIN_CHARS = 6;
const COLD_START_THRESHOLD_MS = 3000;

const MODE_OPTIONS = [
  { value: 'excuse', label: 'Kreative Ausrede' },
  { value: 'decision', label: 'Entscheidungshilfe' },
];

const AUDIENCE_OPTIONS = [
  { value: 'boss_team', label: 'Chef & Team' },
  { value: 'friends_family', label: 'Freunde & Familie' },
  { value: 'client_official', label: 'Kunde & Offiziell' },
];

const ABSURDITY_LEVELS = [
  { level: 1, short: '1 · Seriös', temp: '0.25' },
  { level: 2, short: '2 · Charmant', temp: '0.45' },
  { level: 3, short: '3 · Kreativ', temp: '0.65' },
  { level: 4, short: '4 · Absurd', temp: '0.82' },
  { level: 5, short: '5 · Filmreif', temp: '0.95' },
];

const QUICK_PROMPTS = {
  excuse: [
    'Ich komme 20 Minuten zu spät zum Montags-Standup.',
    'Ich habe vergessen, auf eine Nachricht von letzter Woche zu antworten.',
    'Ich muss das verabredete Abendessen heute kurzfristig auf morgen verschieben.',
  ],
  decision: [
    'Soll ich heute Abend noch Sport machen oder Pizza bestellen?',
    'Jetzt noch ein neues Refactoring starten oder pünktlich Feierabend machen?',
    'Am Wochenende ans Meer fahren oder endlich die Steuererklärung erledigen?',
  ],
};

function loadInitialSessionState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function ExcusesToolView({ tool }) {
  const saved = loadInitialSessionState();

  const [mode, setMode] = useState(() => saved?.mode ?? 'excuse');
  const [audience, setAudience] = useState(() => saved?.audience ?? 'boss_team');
  const [absurdityLevel, setAbsurdityLevel] = useState(() => saved?.absurdityLevel ?? 4);
  const [situation, setSituation] = useState(() => saved?.situation ?? '');

  const [result, setResult] = useState(() => saved?.result ?? null);
  const [resultSource, setResultSource] = useState(() => saved?.resultSource ?? null);

  const [isLoading, setIsLoading] = useState(false);
  const [isSlowRequest, setIsSlowRequest] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const abortControllerRef = useRef(null);
  const coldStartTimerRef = useRef(null);
  const resultsRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ mode, audience, absurdityLevel, situation, result, resultSource })
      );
    } catch {
      // Ignore private browsing storage restrictions.
    }
  }, [mode, audience, absurdityLevel, situation, result, resultSource]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);
    };
  }, []);

  const scrollToResults = () => {
    setTimeout(() => {
      if (resultsRef.current) {
        resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  // Instant zero-cost local example preview matching the active mode (no LLM call).
  const handleLoadExample = (targetMode = mode) => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);

    const sampleBundle = EXCUSES_SAMPLES[targetMode] || EXCUSES_SAMPLES.excuse;

    setIsLoading(false);
    setIsSlowRequest(false);
    setErrorMessage('');
    setMode(sampleBundle.input.mode);
    setAudience(sampleBundle.input.audience);
    setAbsurdityLevel(sampleBundle.input.absurdityLevel);
    setSituation(sampleBundle.input.situation);
    setResult(sampleBundle.result);
    setResultSource('sample');
    scrollToResults();
  };

  const handleReset = () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);

    setIsLoading(false);
    setIsSlowRequest(false);
    setErrorMessage('');
    setSituation('');
    setAbsurdityLevel(4);
    setResult(null);
    setResultSource(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  };

  const handleCopyText = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // Clipboard unavailable.
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = situation.trim();

    if (trimmed.length < MIN_CHARS) {
      setErrorMessage(
        `Bitte beschreibe deine Situation oder Entscheidungsfrage mit mindestens ${MIN_CHARS} Zeichen.`
      );
      return;
    }
    if (trimmed.length > MAX_CHARS) {
      setErrorMessage(
        `Deine Eingabe überschreitet mit ${trimmed.length} Zeichen das Limit von ${MAX_CHARS} Zeichen.`
      );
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
        '/api/excuses/generate',
        {
          mode,
          situation: trimmed,
          audience,
          absurdity_level: absurdityLevel,
        },
        { signal: controller.signal }
      );
      setResult(data);
      setResultSource('live');
      scrollToResults();
    } catch (err) {
      if (err?.code !== 'ABORTED') {
        setErrorMessage(
          err?.message ||
            'Bei der Generierung ist ein Fehler aufgetreten. Bitte versuche es erneut.'
        );
      }
    } finally {
      if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);
      setIsLoading(false);
      setIsSlowRequest(false);
    }
  };

  const charCount = situation.length;
  const isOverLimit = charCount > MAX_CHARS;
  const selectedLevelObj =
    ABSURDITY_LEVELS.find((item) => item.level === absurdityLevel) || ABSURDITY_LEVELS[3];

  return (
    <div>
      {/* Quick-Start Onboarding Banner when empty */}
      {!situation && !result && (
        <div className="mb-6 rounded-[12px] border border-[#e0e7ff] bg-[#eef2ff] p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-[#4f46e5] uppercase tracking-wide">
              Schnellstart mit 1 Klick
            </div>
            <p className="text-[16px] text-[#0f172a] font-medium mt-1">
              Sieh dir sofort ein fertiges Beispiel inklusive Rückfragen-Konter, seriöser
              Backup-Variante und Regel-Engine-Parametern an.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleLoadExample(mode)}
            className="cd-btn-cta shrink-0"
          >
            <Zap className="h-4 w-4" />
            Beispiel sofort laden
          </button>
        </div>
      )}

      {/* Input Card */}
      <div className="cd-card">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Top Controls: Mode & Audience */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0f172a] mr-1">
                Modus:
              </span>
              {MODE_OPTIONS.map((opt) => {
                const active = mode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setMode(opt.value)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                      active
                        ? 'bg-[#eef2ff] border-[#4f46e5] text-[#4f46e5]'
                        : 'bg-white border-[#e2e8f0] text-[#64748b]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#64748b] mr-1">
                Kontext:
              </span>
              {AUDIENCE_OPTIONS.map((opt) => {
                const active = audience === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAudience(opt.value)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                      active
                        ? 'bg-[#eef2ff] border-[#4f46e5] text-[#4f46e5]'
                        : 'bg-white border-[#e2e8f0] text-[#64748b]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5-Stage Absurdity & Temperature Steering Bar */}
          <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-sm font-bold text-[#0f172a]">
                Absurditäts-Grad &amp; Temperature-Steering wählen
              </span>
              <span className="cd-badge font-mono">
                LLM Temperature: {selectedLevelObj.temp}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {ABSURDITY_LEVELS.map((item) => {
                const active = absurdityLevel === item.level;
                return (
                  <button
                    key={item.level}
                    type="button"
                    onClick={() => setAbsurdityLevel(item.level)}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold border text-center cursor-pointer ${
                      active
                        ? 'bg-[#eef2ff] border-[#4f46e5] text-[#4f46e5]'
                        : 'bg-white border-[#e2e8f0] text-[#64748b]'
                    }`}
                  >
                    {item.short}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Situation Input + 1-Click Prompt Chips */}
          <div>
            <label
              htmlFor="excuses-situation"
              className="block text-sm font-semibold text-[#0f172a] mb-1.5"
            >
              {mode === 'excuse'
                ? 'Wofür brauchst du eine Ausrede?'
                : 'Welche Alltagsentscheidung steht an?'}
            </label>
            <textarea
              id="excuses-situation"
              rows={3}
              maxLength={MAX_CHARS}
              value={situation}
              onChange={(e) => setSituation(e.target.value)}
              placeholder={
                mode === 'excuse'
                  ? 'z. B. Ich bin 20 Minuten zu spät im Montags-Standup...'
                  : 'z. B. Soll ich heute Abend noch joggen gehen oder lieber Pizza bestellen?'
              }
              className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-4 py-3 text-[16px] text-[#0f172a] placeholder:text-[#94a3b8] focus:bg-white focus:border-[#4f46e5] focus:outline-none leading-relaxed resize-y"
            />

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#64748b]">Schnell-Ideen:</span>
              {QUICK_PROMPTS[mode].map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  onClick={() => setSituation(promptText)}
                  className="rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1 text-xs text-[#0f172a] cursor-pointer"
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748b]">
              <span className={isOverLimit ? 'text-rose-600 font-bold' : 'font-medium'}>
                {charCount.toLocaleString('de-DE')} / {MAX_CHARS.toLocaleString('de-DE')} Zeichen
              </span>
              <span>•</span>
              <span>DSGVO-konform: Keine Speicherung deiner Eingabe</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleLoadExample(mode)}
                className="cd-btn-soft"
              >
                <Zap className="h-4 w-4" />
                Beispiel laden
              </button>

              {(situation || result) && (
                <button type="button" onClick={handleReset} className="cd-btn-outline">
                  <RotateCcw className="h-4 w-4" />
                  Zurücksetzen
                </button>
              )}

              <button
                type="submit"
                disabled={isLoading || isOverLimit || situation.trim().length < MIN_CHARS}
                className="cd-btn-cta"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Regel-Engine kombiniert...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {mode === 'excuse' ? 'Ausrede generieren' : 'Entscheidung treffen'}
                  </>
                )}
              </button>
            </div>
          </div>

          <ToolDisclaimerNote text={tool.inputDisclaimer} variant="input" />
        </form>

        {/* Cold-Start Transparency Notice (>3 seconds) */}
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
              Der erste Live-Aufruf nach einer Pause dauert wenige Sekunden länger – alle folgenden
              Anfragen antworten sofort.
            </div>
          </div>
        )}

        {/* Error Alert */}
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

      {/* Results Dashboard */}
      {result && (
        <div ref={resultsRef} className="mt-10 space-y-6 scroll-mt-24">
          <ToolDisclaimerNote text={tool.resultDisclaimer} variant="result" />

          {/* Result Origin Indicator */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-5 py-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0f172a]">
              {resultSource === 'sample' ? (
                <>
                  <Zap className="h-4 w-4 text-[#4f46e5]" />
                  <span>
                    Sofort-Vorschau: Vorberechnetes Beispiel (0 API-Kosten · 0 ms Wartezeit)
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>
                    Live generiert mit Python Regel-Steering &amp; Google Gemini
                  </span>
                </>
              )}
            </div>
            {resultSource === 'sample' && (
              <span className="text-xs text-[#64748b]">
                Tipp: Verändere oben den Absurditäts-Grad (1–5) und klicke auf den
                Generieren-Button!
              </span>
            )}
          </div>

          {/* Primary Output + Rule Engine Telemetry */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 cd-card flex flex-col justify-between">
              <div>
                {/* 1. Icon + Copy Action */}
                <div className="mb-[24px] flex items-center justify-between gap-3">
                  <Wand2
                    className="h-[44px] w-[44px]"
                    strokeWidth={1.5}
                    stroke="url(#cd-icon-gradient)"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopyText(result.primary_text, 'primary-text')}
                    className="cd-btn-outline !py-2 !px-3.5 !text-xs"
                  >
                    {copiedId === 'primary-text' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Kopiert
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Text kopieren
                      </>
                    )}
                  </button>
                </div>

                {/* 2. H4 */}
                <h4 className="cd-h4 mb-3">{result.headline}</h4>

                {/* 3. Body */}
                <div className="rounded-xl border border-[#e0e7ff] bg-[#eef2ff]/60 p-4 sm:p-5 mb-6">
                  <p className="cd-body !text-[#0f172a] whitespace-pre-line">
                    {result.primary_text}
                  </p>
                </div>
              </div>

              {/* 4. Badges */}
              <div className="flex flex-wrap gap-2">
                <span className="cd-badge">{result.rule_engine?.level_label}</span>
                <span className="cd-badge">
                  Temperature {result.rule_engine?.applied_temperature}
                </span>
              </div>
            </div>

            {/* Rule Engine & Credibility Card */}
            <div className="lg:col-span-5 cd-card flex flex-col justify-between">
              <div>
                {/* 1. Icon */}
                <div className="mb-[24px] h-[48px] w-[48px] flex items-center justify-start">
                  <Gauge
                    className="h-[44px] w-[44px]"
                    strokeWidth={1.5}
                    stroke="url(#cd-icon-gradient)"
                  />
                </div>

                {/* 2. H4 */}
                <h4 className="cd-h4 mb-3">Regel-Engine &amp; Glaubwürdigkeits-Check</h4>

                {/* 3. Body */}
                <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 mb-4">
                  <div className="flex items-baseline justify-between mb-1.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
                      Glaubwürdigkeits-Index
                    </span>
                    <span className="text-xl font-bold text-[#4f46e5]">
                      {result.rule_engine?.credibility_score ?? 50} %
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#e2e8f0] overflow-hidden mb-2">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#4f46e5] to-[#0284c7]"
                      style={{
                        width: `${Math.max(5, Math.min(100, result.rule_engine?.credibility_score ?? 50))}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs font-semibold text-[#0f172a]">
                    {result.rule_engine?.risk_label}
                  </p>
                </div>

                <ul className="space-y-2 mb-6">
                  {result.rule_engine?.applied_constraints?.map((constraint) => (
                    <li
                      key={constraint}
                      className="flex items-start gap-2 text-sm text-[#64748b] leading-relaxed"
                    >
                      <span className="text-[#4f46e5] font-bold">•</span>
                      <span>{constraint}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 4. Badges */}
              <div className="flex flex-wrap gap-2">
                <span className="cd-badge">Deterministisches Parameter-Steering</span>
              </div>
            </div>
          </div>

          {/* Follow-Up Counter & Safer Grounded Fallback */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="cd-card flex flex-col justify-between">
              <div>
                {/* 1. Icon */}
                <div className="mb-[24px] flex items-center justify-between gap-3">
                  <MessageCircleQuestion
                    className="h-[44px] w-[44px]"
                    strokeWidth={1.5}
                    stroke="url(#cd-icon-gradient)"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(result.backup_followup?.smooth_reply || '', 'followup-reply')
                    }
                    className="cd-btn-outline !py-2 !px-3.5 !text-xs"
                  >
                    {copiedId === 'followup-reply' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Kopiert
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Konter kopieren
                      </>
                    )}
                  </button>
                </div>

                {/* 2. H4 */}
                <h4 className="cd-h4 mb-3">Falls jemand kritisch nachfragt</h4>

                {/* 3. Body */}
                <blockquote className="rounded-lg bg-[#f8fafc] border-l-4 border-[#4f46e5] px-3.5 py-2.5 text-[15px] text-[#0f172a] italic mb-3">
                  „{result.backup_followup?.critical_question}“
                </blockquote>
                <p className="cd-body mb-6">{result.backup_followup?.smooth_reply}</p>
              </div>

              {/* 4. Badges */}
              <div className="flex flex-wrap gap-2">
                <span className="cd-badge">Souveräner Rückfragen-Konter</span>
              </div>
            </div>

            <div className="cd-card flex flex-col justify-between">
              <div>
                {/* 1. Icon */}
                <div className="mb-[24px] flex items-center justify-between gap-3">
                  <ShieldCheck
                    className="h-[44px] w-[44px]"
                    strokeWidth={1.5}
                    stroke="url(#cd-icon-gradient)"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopyText(result.safer_alternative, 'safe-alt')}
                    className="cd-btn-outline !py-2 !px-3.5 !text-xs"
                  >
                    {copiedId === 'safe-alt' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Kopiert
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Alternative kopieren
                      </>
                    )}
                  </button>
                </div>

                {/* 2. H4 */}
                <h4 className="cd-h4 mb-3">Seriöse Notfall-Variante (100 % sicher)</h4>

                {/* 3. Body */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 mb-6">
                  <p className="text-[16px] text-emerald-950 leading-relaxed">
                    {result.safer_alternative}
                  </p>
                </div>
              </div>

              {/* 4. Badges */}
              <div className="flex flex-wrap gap-2">
                <span className="cd-badge">Diplomatisch &amp; realistisch</span>
                <span className="cd-badge">Direkt versendbar</span>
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

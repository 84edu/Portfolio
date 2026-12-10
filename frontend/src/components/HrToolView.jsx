import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { HR_SAMPLE_INPUT, HR_SAMPLE_RESULT, HR_SAMPLE_ROLE_FOCUS } from '../data/hrSample.js';
import { postJson } from '../services/api.js';
import UnderTheHoodPanel from './UnderTheHoodPanel.jsx';

const STORAGE_KEY = 'portfolio_hub_hr_state_v1';
const MAX_CHARS = 4000;
const MIN_CHARS = 30;
const COLD_START_THRESHOLD_MS = 3000;

const ROLE_OPTIONS = [
  { value: 'general', label: 'Allgemein / Fachbereich' },
  { value: 'tech', label: 'Tech, IT & Engineering' },
  { value: 'leadership', label: 'Führung & Management' },
];

const CATEGORY_STYLES = {
  bias_risk: {
    label: 'Bias- / AGG-Risiko',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  buzzword: {
    label: 'Buzzword / Floskel',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  ambiguity: {
    label: 'Unklare Formulierung',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  wishful_thinking: {
    label: 'Anforderungs-Inflation',
    badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  },
};

const SEVERITY_STYLES = {
  high: { label: 'Hoch', dot: 'bg-rose-400', text: 'text-rose-300' },
  medium: { label: 'Mittel', dot: 'bg-amber-400', text: 'text-amber-300' },
  low: { label: 'Hinweis', dot: 'bg-emerald-400', text: 'text-emerald-300' },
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

function getScoreTone(score) {
  if (score >= 75) {
    return {
      ring: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
      bar: 'bg-emerald-500',
      verdict: 'Klar & einladend',
    };
  }
  if (score >= 50) {
    return {
      ring: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
      bar: 'bg-amber-500',
      verdict: 'Ausbaufähig',
    };
  }
  return {
    ring: 'text-rose-300 border-rose-500/40 bg-rose-500/10',
    bar: 'bg-rose-500',
    verdict: 'Überarbeitungsbedarf',
  };
}

export default function HrToolView({ tool }) {
  const saved = loadInitialSessionState();

  const [jobText, setJobText] = useState(() => saved?.jobText ?? '');
  const [roleFocus, setRoleFocus] = useState(() => saved?.roleFocus ?? 'tech');
  const [result, setResult] = useState(() => saved?.result ?? null);
  const [resultSource, setResultSource] = useState(() => saved?.resultSource ?? null);

  const [isLoading, setIsLoading] = useState(false);
  const [isSlowRequest, setIsSlowRequest] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const abortControllerRef = useRef(null);
  const coldStartTimerRef = useRef(null);

  // Sync active inputs and results strictly into browser sessionStorage (zero server persistence).
  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ jobText, roleFocus, result, resultSource })
      );
    } catch {
      // Ignore storage quota errors in restricted private browsing modes.
    }
  }, [jobText, roleFocus, result, resultSource]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);
    };
  }, []);

  // Populate realistic German sample input AND render pre-computed sample output locally (zero LLM call).
  const handleLoadExample = () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);

    setIsLoading(false);
    setIsSlowRequest(false);
    setErrorMessage('');
    setJobText(HR_SAMPLE_INPUT);
    setRoleFocus(HR_SAMPLE_ROLE_FOCUS);
    setResult(HR_SAMPLE_RESULT);
    setResultSource('sample');
  };

  const handleReset = () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);

    setIsLoading(false);
    setIsSlowRequest(false);
    setErrorMessage('');
    setJobText('');
    setRoleFocus('tech');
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
      // Clipboard API unavailable.
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = jobText.trim();

    if (trimmed.length < MIN_CHARS) {
      setErrorMessage(
        `Bitte gib mindestens ${MIN_CHARS} Zeichen einer Stellenanzeige oder Anforderungsliste ein.`
      );
      return;
    }
    if (trimmed.length > MAX_CHARS) {
      setErrorMessage(
        `Dein Text ist mit ${trimmed.length} Zeichen etwas zu lang (maximal ${MAX_CHARS} Zeichen erlaubt).`
      );
      return;
    }

    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrorMessage('');
    setIsLoading(true);
    setIsSlowRequest(false);

    // Trigger friendly Cloud Run cold-start transparency message if request exceeds 3 seconds.
    coldStartTimerRef.current = setTimeout(() => {
      setIsSlowRequest(true);
    }, COLD_START_THRESHOLD_MS);

    try {
      const data = await postJson(
        '/api/hr/check',
        { job_text: trimmed, role_focus: roleFocus },
        { signal: controller.signal }
      );
      setResult(data);
      setResultSource('live');
    } catch (err) {
      if (err?.code !== 'ABORTED') {
        setErrorMessage(
          err?.message || 'Bei der Analyse ist ein Fehler aufgetreten. Bitte versuche es erneut.'
        );
      }
    } finally {
      if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);
      setIsLoading(false);
      setIsSlowRequest(false);
    }
  };

  const charCount = jobText.length;
  const isOverLimit = charCount > MAX_CHARS;
  const scoreTone = result ? getScoreTone(result.clarity_score) : null;

  return (
    <div>
      {/* Tool Header & Quick Demo Callout */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {tool.sliceLabel}
              </span>
              <span className="rounded-md bg-slate-950 border border-slate-800 px-2.5 py-0.5 font-mono text-xs text-slate-400">
                {tool.endpoint}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">{tool.title}</h2>
            <p className="mt-1 text-sm text-slate-300 max-w-3xl">{tool.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleLoadExample}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 px-4 py-2.5 text-sm font-medium text-amber-200 transition-colors cursor-pointer"
            >
              <Zap className="h-4 w-4 text-amber-300" />
              Beispiel laden
            </button>
            {(jobText || result) && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2.5 text-sm text-slate-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Zurücksetzen
              </button>
            )}
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <label htmlFor="hr-job-text" className="text-sm font-medium text-slate-200">
              Stellenanzeige oder Anforderungsprofil einfügen
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-400 mr-1">Rollen-Fokus:</span>
              {ROLE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRoleFocus(option.value)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer border ${
                    roleFocus === option.value
                      ? 'bg-indigo-600/25 border-indigo-400/50 text-indigo-200'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <textarea
              id="hr-job-text"
              rows={9}
              value={jobText}
              onChange={(e) => setJobText(e.target.value)}
              placeholder="Füge hier deinen Stellentext oder die Bullet-Points aus dem Anforderungsprofil ein – oder klicke oben rechts auf „Beispiel laden“ für eine sofortige Vorschau ohne Wartezeit..."
              className="w-full rounded-xl border border-slate-700/90 bg-slate-950/90 px-4 py-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 leading-relaxed resize-y"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3 text-xs">
              <span className={isOverLimit ? 'text-rose-400 font-semibold' : 'text-slate-400'}>
                {charCount.toLocaleString('de-DE')} / {MAX_CHARS.toLocaleString('de-DE')} Zeichen
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-slate-400">
                DSGVO-konform: keine Speicherung auf dem Server
              </span>
            </div>

            <button
              type="submit"
              disabled={isLoading || isOverLimit || jobText.trim().length < MIN_CHARS}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/50 transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  KI-Analyse läuft...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Live mit KI prüfen
                </>
              )}
            </button>
          </div>
        </form>

        {/* Cold-Start Transparency Notice (>3 seconds) */}
        {isLoading && isSlowRequest && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-4 py-3 text-xs sm:text-sm text-indigo-200 flex items-start gap-3"
          >
            <Loader2 className="h-4 w-4 animate-spin text-indigo-300 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Cloud-Run Cold-Start aktiv:</span> Der
              FastAPI-Container wacht gerade aus dem stromsparenden Ruhezustand (Scale-to-Zero) auf.
              Der erste Live-Aufruf dauert dadurch ein paar Sekunden länger – danach antwortet die
              API deutlich schneller.
            </div>
          </div>
        )}

        {/* Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200 flex items-start gap-3"
          >
            <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
            <div>{errorMessage}</div>
          </div>
        )}
      </div>

      {/* Results Dashboard */}
      {result && (
        <div className="mt-6 space-y-6">
          {/* Source Indicator Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              {resultSource === 'sample' ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-3 py-1 text-xs font-medium text-amber-200">
                  <Zap className="h-3.5 w-3.5 text-amber-300" />
                  Sofort-Vorschau (vorberechnetes Beispiel · 0 API-Calls / 0 ms Cold-Start)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-medium text-emerald-200">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                  Live-Analyse via FastAPI &amp; Gemini
                </span>
              )}
            </div>
            {resultSource === 'sample' && (
              <span className="text-xs text-slate-400">
                Tipp: Passe den Text oben beliebig an und klicke auf „Live mit KI prüfen“.
              </span>
            )}
          </div>

          {/* Score Overview + Sub-Scores */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 flex items-center gap-5">
              <div
                className={`flex h-22 w-22 shrink-0 flex-col items-center justify-center rounded-2xl border-2 ${scoreTone.ring}`}
              >
                <span className="text-2xl font-extrabold">{result.clarity_score}</span>
                <span className="text-[11px] opacity-80">/ 100</span>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                  Klarheits- &amp; Inklusivitäts-Index
                </div>
                <div className="text-lg font-bold text-white mt-0.5">{scoreTone.verdict}</div>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{result.summary}</p>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 flex flex-col justify-center space-y-3.5">
              {[
                {
                  label: 'Konkretheit von Aufgaben & Erwartungen',
                  value: result.score_breakdown?.specificity ?? 0,
                },
                {
                  label: 'AGG-Konformität & Bias-Freiheit',
                  value: result.score_breakdown?.inclusivity ?? 0,
                },
                {
                  label: 'Struktur (Must-have vs. Nice-to-have)',
                  value: result.score_breakdown?.structure ?? 0,
                },
              ].map((metric) => {
                const tone = getScoreTone(metric.value);
                return (
                  <div key={metric.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300 font-medium">{metric.label}</span>
                      <span className="font-mono text-slate-200 font-semibold">
                        {metric.value}/100
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                        style={{ width: `${metric.value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Findings List */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="text-base font-bold text-white">
                Erkannte Schwachstellen &amp; Formulierungsvorschläge ({result.findings?.length ?? 0})
              </h3>
            </div>

            {result.findings?.length ? (
              <div className="grid gap-4 md:grid-cols-2">
                {result.findings.map((finding, idx) => {
                  const cat = CATEGORY_STYLES[finding.category] || CATEGORY_STYLES.ambiguity;
                  const sev = SEVERITY_STYLES[finding.severity] || SEVERITY_STYLES.medium;
                  const copyKey = `finding-${idx}`;

                  return (
                    <div
                      key={`${finding.quote}-${idx}`}
                      className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`rounded-md border px-2.5 py-0.5 text-xs font-medium ${cat.badge}`}
                          >
                            {cat.label}
                          </span>
                          <span className={`inline-flex items-center gap-1.5 text-xs ${sev.text}`}>
                            <span className={`h-2 w-2 rounded-full ${sev.dot}`} />
                            Priorität: {sev.label}
                          </span>
                        </div>

                        <blockquote className="rounded-lg bg-slate-900 border-l-2 border-slate-600 px-3 py-2 text-xs text-slate-300 italic">
                          „{finding.quote}“
                        </blockquote>

                        <p className="text-xs text-slate-300 leading-relaxed">
                          {finding.explanation}
                        </p>
                      </div>

                      <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                            Bessere Formulierung
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(finding.suggestion, copyKey)}
                            className="inline-flex items-center gap-1 text-[11px] text-emerald-300 hover:text-emerald-200 cursor-pointer"
                          >
                            {copiedId === copyKey ? (
                              <>
                                <Check className="h-3 w-3" />
                                Kopiert
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Kopieren
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-xs text-emerald-100 leading-relaxed">
                          {finding.suggestion}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-emerald-300">
                Keine kritischen Buzzwords oder Bias-Risiken gefunden – deine Anzeige liest sich bereits
                sehr klar!
              </p>
            )}
          </div>

          {/* Rewritten Excerpt & Actionable Tips */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-indigo-300" />
                  <h3 className="text-base font-bold text-white">
                    Optimierter Textbaustein (Vorher → Nachher)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyText(result.rewritten_excerpt, 'rewrite')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/30 px-2.5 py-1 text-xs font-medium text-indigo-200 transition-colors cursor-pointer"
                >
                  {copiedId === 'rewrite' ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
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
              <p className="whitespace-pre-line text-sm text-slate-200 leading-relaxed">
                {result.rewritten_excerpt}
              </p>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
              <h3 className="text-base font-bold text-white mb-3">
                Quick-Wins für deine Ausschreibung
              </h3>
              <ul className="space-y-2.5">
                {result.actionable_tips?.map((tip) => (
                  <li key={tip} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-300">
                    <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                      ✓
                    </span>
                    <span className="leading-relaxed">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Under the Hood Architecture Panel */}
      <UnderTheHoodPanel details={tool.underTheHood} endpoint={tool.endpoint} />
    </div>
  );
}

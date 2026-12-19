import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Lightbulb,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import { HR_SAMPLE_INPUT, HR_SAMPLE_RESULT, HR_SAMPLE_ROLE_FOCUS } from '../data/hrSample.js';
import { postJson } from '../services/api.js';
import ToolDisclaimerNote from './ToolDisclaimerNote.jsx';
import UnderTheHoodPanel from './UnderTheHoodPanel.jsx';

const STORAGE_KEY = 'portfolio_hub_hr_state_v1';
const MAX_CHARS = 4000;
const MIN_CHARS = 30;
const COLD_START_THRESHOLD_MS = 3000;

const ROLE_OPTIONS = [
  { value: 'general', label: 'Allgemein' },
  { value: 'tech', label: 'Tech & IT' },
  { value: 'leadership', label: 'Führung & Management' },
];

const CATEGORY_LABELS = {
  bias_risk: 'Bias- / AGG-Risiko',
  buzzword: 'Buzzword / Floskel',
  ambiguity: 'Unklare Formulierung',
  wishful_thinking: 'Überladene Anforderung',
};

const SEVERITY_LABELS = {
  high: 'Priorität: Hoch',
  medium: 'Priorität: Mittel',
  low: 'Priorität: Hinweis',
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

function getScoreMeta(score) {
  if (score >= 75) {
    return {
      barColor: 'bg-emerald-600',
      badgeBg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      verdict: 'Sehr klar & einladend formuliert',
    };
  }
  if (score >= 50) {
    return {
      barColor: 'bg-amber-500',
      badgeBg: 'bg-amber-50 border-amber-200 text-amber-800',
      verdict: 'Solide Basis mit Optimierungspotenzial',
    };
  }
  return {
    barColor: 'bg-rose-600',
    badgeBg: 'bg-rose-50 border-rose-200 text-rose-800',
    verdict: 'Deutlicher Überarbeitungsbedarf',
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
  const resultsRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ jobText, roleFocus, result, resultSource })
      );
    } catch {
      // Ignore sessionStorage restrictions in private modes.
    }
  }, [jobText, roleFocus, result, resultSource]);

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

  // Instant zero-cost local example preview (0 API calls, 0 ms cold-start wait).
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
    scrollToResults();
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
      // Clipboard unavailable.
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
        `Dein Text überschreitet mit ${trimmed.length} Zeichen das Limit von ${MAX_CHARS} Zeichen.`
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
        '/api/hr/check',
        { job_text: trimmed, role_focus: roleFocus },
        { signal: controller.signal }
      );
      setResult(data);
      setResultSource('live');
      scrollToResults();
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
  const scoreMeta = result ? getScoreMeta(result.clarity_score) : null;

  return (
    <div>
      {/* Clear Quick-Start Onboarding Banner when empty */}
      {!jobText && !result && (
        <div className="mb-6 rounded-[12px] border border-[#e0e7ff] bg-[#eef2ff] p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-[#4f46e5] uppercase tracking-wide">
              Schnellstart ohne eigenen Text
            </div>
            <p className="text-[16px] text-[#0f172a] font-medium mt-1">
              Du hast gerade keine Stellenanzeige griffbereit? Lade mit einem Klick ein realistisches
              Praxis-Beispiel inklusive fertiger Auswertung.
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

      {/* Main Input Card in Corporate Design */}
      <div className="cd-card">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h3 className="cd-h3">Stellentext zur Prüfung eingeben</h3>
              <p className="text-sm text-[#64748b] mt-1">
                Füge eine komplette Stellenanzeige oder das Anforderungsprofil ein (30 bis 4.000
                Zeichen).
              </p>
            </div>

            {/* Role Lens Selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748b] mr-1">
                Bereich:
              </span>
              {ROLE_OPTIONS.map((option) => {
                const active = roleFocus === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setRoleFocus(option.value)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                      active
                        ? 'bg-[#eef2ff] border-[#4f46e5] text-[#4f46e5]'
                        : 'bg-white border-[#e2e8f0] text-[#64748b]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="hr-job-text" className="sr-only">
              Stellenanzeige oder Anforderungsprofil
            </label>
            <textarea
              id="hr-job-text"
              rows={9}
              value={jobText}
              onChange={(e) => setJobText(e.target.value)}
              placeholder="Beispiel: Wir suchen ab sofort einen belastbaren Full-Stack Developer (m/w/d) für unser junges, dynamisches Team ..."
              className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-4 py-3.5 text-[16px] text-[#0f172a] placeholder:text-[#94a3b8] focus:bg-white focus:border-[#4f46e5] focus:outline-none leading-relaxed resize-y"
            />
          </div>

          {/* Action Bar */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748b]">
              <span className={isOverLimit ? 'text-rose-600 font-bold' : 'font-medium'}>
                {charCount.toLocaleString('de-DE')} / {MAX_CHARS.toLocaleString('de-DE')} Zeichen
              </span>
              <span>•</span>
              <span>DSGVO-konform: Deine Eingabe wird nicht gespeichert</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={handleLoadExample} className="cd-btn-soft">
                <Zap className="h-4 w-4" />
                Beispiel laden
              </button>

              {(jobText || result) && (
                <button type="button" onClick={handleReset} className="cd-btn-outline">
                  <RotateCcw className="h-4 w-4" />
                  Zurücksetzen
                </button>
              )}

              <button
                type="submit"
                disabled={isLoading || isOverLimit || jobText.trim().length < MIN_CHARS}
                className="cd-btn-cta"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    KI-Analyse läuft...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Stellenanzeige mit KI prüfen
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Tool-specific Input & Legal Disclaimer inside the Tool Card */}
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

      {/* Analysis Results Dashboard */}
      {result && (
        <div ref={resultsRef} className="mt-10 space-y-6 scroll-mt-24">
          {/* Mandatory Legal Disclaimer right above Results */}
          <ToolDisclaimerNote text={tool.resultDisclaimer} variant="result" />

          {/* Result Origin Indicator */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-5 py-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0f172a]">
              {resultSource === 'sample' ? (
                <>
                  <Zap className="h-4 w-4 text-[#4f46e5]" />
                  <span>
                    Sofort-Vorschau: Vorberechnetes Praxis-Beispiel (0 API-Kosten · 0 ms Wartezeit)
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Live-Auswertung durch FastAPI &amp; Google Gemini abgeschlossen</span>
                </>
              )}
            </div>
            {resultSource === 'sample' && (
              <span className="text-xs text-[#64748b]">
                Du kannst den Text oben beliebig abändern und auf „Stellenanzeige mit KI prüfen“
                klicken.
              </span>
            )}
          </div>

          {/* Score Summary Card */}
          <div className="cd-card grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 flex flex-col sm:flex-row sm:items-center gap-6">
              <div
                className={`flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-2xl border-2 ${scoreMeta.badgeBg}`}
              >
                <span className="text-3xl font-bold">{result.clarity_score}</span>
                <span className="text-xs font-semibold">/ 100</span>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#4f46e5]">
                  Gesamtbewertung
                </div>
                <h3 className="cd-h3 mt-1">{scoreMeta.verdict}</h3>
                <p className="cd-body mt-2">{result.summary}</p>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4 border-t lg:border-t-0 lg:border-l border-[#e2e8f0] pt-6 lg:pt-0 lg:pl-8">
              {[
                {
                  label: 'Konkretheit von Aufgaben & Tech-Stack',
                  value: result.score_breakdown?.specificity ?? 0,
                },
                {
                  label: 'Inklusivität & Bias-Sensibilität',
                  value: result.score_breakdown?.inclusivity ?? 0,
                },
                {
                  label: 'Struktur (Must-have vs. Nice-to-have)',
                  value: result.score_breakdown?.structure ?? 0,
                },
              ].map((metric) => {
                const m = getScoreMeta(metric.value);
                return (
                  <div key={metric.label}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-semibold text-[#0f172a]">{metric.label}</span>
                      <span className="font-bold text-[#0f172a]">{metric.value} / 100</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#f1f5f9] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${m.barColor}`}
                        style={{ width: `${metric.value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detailed Findings in Corporate Design Balken Format (Icon -> H4 -> Body -> Badges) */}
          <div>
            <h3 className="cd-h3 mb-5">
              Gefundene Textstellen &amp; Verbesserungsvorschläge ({result.findings?.length ?? 0})
            </h3>

            {result.findings?.length ? (
              <div className="grid gap-6 md:grid-cols-2">
                {result.findings.map((finding, idx) => {
                  const categoryLabel =
                    CATEGORY_LABELS[finding.category] || 'Formulierungshinweis';
                  const severityLabel = SEVERITY_LABELS[finding.severity] || 'Priorität: Mittel';
                  const copyKey = `finding-${idx}`;

                  return (
                    <div
                      key={`${finding.quote}-${idx}`}
                      className="cd-card flex flex-col justify-between"
                    >
                      <div>
                        {/* 1. Icon */}
                        <div className="mb-[24px] h-[48px] w-[48px] flex items-center justify-start">
                          <ShieldAlert
                            className="h-[44px] w-[44px]"
                            strokeWidth={1.5}
                            stroke="url(#cd-icon-gradient)"
                          />
                        </div>

                        {/* 2. H4 Heading */}
                        <h4 className="cd-h4 mb-2">{categoryLabel}</h4>

                        {/* 3. Body Text (Quote + Explanation + Replacement) */}
                        <blockquote className="rounded-lg bg-[#f8fafc] border-l-4 border-[#4f46e5] px-3.5 py-2.5 text-[15px] text-[#0f172a] italic mb-3">
                          „{finding.quote}“
                        </blockquote>

                        <p className="cd-body mb-4">{finding.explanation}</p>

                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 mb-5">
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                              Bessere Formulierung
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(finding.suggestion, copyKey)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 cursor-pointer"
                            >
                              {copiedId === copyKey ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  Kopiert
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Kopieren
                                </>
                              )}
                            </button>
                          </div>
                          <p className="text-[15px] text-emerald-950 font-medium leading-relaxed">
                            {finding.suggestion}
                          </p>
                        </div>
                      </div>

                      {/* 4. Badges */}
                      <div className="flex flex-wrap gap-2">
                        <span className="cd-badge">{categoryLabel}</span>
                        <span className="cd-badge">{severityLabel}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="cd-card">
                <p className="cd-body text-emerald-800">
                  Keine kritischen Buzzwords oder Bias-Risiken erkannt – deine Ausschreibung ist
                  bereits sehr präzise und inklusiv formuliert!
                </p>
              </div>
            )}
          </div>

          {/* Rewritten Excerpt & Quick Wins (both as Corporate Design Balken) */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 cd-card flex flex-col justify-between">
              <div>
                {/* 1. Icon */}
                <div className="mb-[24px] flex items-center justify-between gap-3">
                  <FileText
                    className="h-[44px] w-[44px]"
                    strokeWidth={1.5}
                    stroke="url(#cd-icon-gradient)"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopyText(result.rewritten_excerpt, 'rewrite')}
                    className="cd-btn-outline !py-2 !px-3.5 !text-xs"
                  >
                    {copiedId === 'rewrite' ? (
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
                <h4 className="cd-h4 mb-3">Optimierter Textvorschlag (Vorher → Nachher)</h4>

                {/* 3. Body Text */}
                <p className="cd-body whitespace-pre-line mb-6">{result.rewritten_excerpt}</p>
              </div>

              {/* 4. Badges */}
              <div className="flex flex-wrap gap-2">
                <span className="cd-badge">Direkt übernehmbar</span>
                <span className="cd-badge">Bias-reduziert &amp; inklusiv</span>
                <span className="cd-badge">Klare Rollenbeschreibung</span>
              </div>
            </div>

            <div className="lg:col-span-5 cd-card flex flex-col justify-between">
              <div>
                {/* 1. Icon */}
                <div className="mb-[24px] h-[48px] w-[48px] flex items-center justify-start">
                  <Lightbulb
                    className="h-[44px] w-[44px]"
                    strokeWidth={1.5}
                    stroke="url(#cd-icon-gradient)"
                  />
                </div>

                {/* 2. H4 */}
                <h4 className="cd-h4 mb-3">Quick-Wins für deine Ausschreibung</h4>

                {/* 3. Body Text */}
                <ul className="space-y-3 mb-6">
                  {result.actionable_tips?.map((tip) => (
                    <li key={tip} className="flex items-start gap-2.5 cd-body">
                      <span className="mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#eef2ff] text-[#4f46e5] text-xs font-bold">
                        ✓
                      </span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 4. Badges */}
              <div className="flex flex-wrap gap-2">
                <span className="cd-badge">Recruiting-Praxis</span>
                <span className="cd-badge">Höhere Bewerbungsqualität</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Under the Hood Architecture Section */}
      <UnderTheHoodPanel details={tool.underTheHood} endpoint={tool.endpoint} />
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  ListChecks,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import { CONTENT_SAMPLE_INPUT, CONTENT_SAMPLE_RESULT } from '../data/contentSample.js';
import { postJson } from '../services/api.js';
import ToolDisclaimerNote from './ToolDisclaimerNote.jsx';
import UnderTheHoodPanel from './UnderTheHoodPanel.jsx';

const STORAGE_KEY = 'portfolio_hub_content_state_v1';
const MAX_TOTAL_CHARS = 4000;
const MIN_TOPIC_CHARS = 5;
const COLD_START_THRESHOLD_MS = 3000;

const FORMAT_OPTIONS = [
  { value: 'blog_article', label: 'Fachartikel / Blog' },
  { value: 'linkedin_post', label: 'LinkedIn-Beitrag' },
  { value: 'landing_page', label: 'Landingpage-Konzept' },
];

const TONE_OPTIONS = [
  { value: 'practical', label: 'Praxisnah' },
  { value: 'professional', label: 'Sachlich-Professionell' },
  { value: 'executive', label: 'Management-Summary' },
];

function loadInitialSessionState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function buildMarkdownExport(result) {
  if (!result) return '';
  const sections = (result.draft_sections || [])
    .map((sec) => `## ${sec.heading}\n\n${sec.body}`)
    .join('\n\n');
  const faqs = (result.geo?.faq_pairs || [])
    .map((item) => `**${item.question}**\n${item.answer}`)
    .join('\n\n');

  return `# ${result.title}\n\n> **Kurzfassung (GEO-Snippet):** ${result.geo?.direct_answer_snippet || ''}\n\n${sections}${
    faqs ? `\n\n## Häufige Fragen (FAQ)\n\n${faqs}` : ''
  }\n\n---\n**SEO Meta-Title:** ${result.seo?.meta_title || ''}\n**SEO Meta-Description:** ${result.seo?.meta_description || ''}\n** Fokus-Keyword:** ${result.seo?.primary_keyword || ''}`;
}

export default function ContentToolView({ tool }) {
  const saved = loadInitialSessionState();

  const [topic, setTopic] = useState(() => saved?.topic ?? '');
  const [targetAudience, setTargetAudience] = useState(
    () => saved?.targetAudience ?? 'Entscheider & Fachkräfte'
  );
  const [contentFormat, setContentFormat] = useState(() => saved?.contentFormat ?? 'blog_article');
  const [tone, setTone] = useState(() => saved?.tone ?? 'practical');
  const [keyPoints, setKeyPoints] = useState(() => saved?.keyPoints ?? '');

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
        JSON.stringify({
          topic,
          targetAudience,
          contentFormat,
          tone,
          keyPoints,
          result,
          resultSource,
        })
      );
    } catch {
      // Ignore storage quota restrictions.
    }
  }, [topic, targetAudience, contentFormat, tone, keyPoints, result, resultSource]);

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

  // Instant zero-cost local example preview (no LLM call).
  const handleLoadExample = () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);

    setIsLoading(false);
    setIsSlowRequest(false);
    setErrorMessage('');
    setTopic(CONTENT_SAMPLE_INPUT.topic);
    setTargetAudience(CONTENT_SAMPLE_INPUT.targetAudience);
    setContentFormat(CONTENT_SAMPLE_INPUT.contentFormat);
    setTone(CONTENT_SAMPLE_INPUT.tone);
    setKeyPoints(CONTENT_SAMPLE_INPUT.keyPoints);
    setResult(CONTENT_SAMPLE_RESULT);
    setResultSource('sample');
    scrollToResults();
  };

  const handleReset = () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);

    setIsLoading(false);
    setIsSlowRequest(false);
    setErrorMessage('');
    setTopic('');
    setTargetAudience('Entscheider & Fachkräfte');
    setContentFormat('blog_article');
    setTone('practical');
    setKeyPoints('');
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

  const totalChars = topic.length + targetAudience.length + keyPoints.length;
  const isOverLimit = totalChars > MAX_TOTAL_CHARS;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedTopic = topic.trim();

    if (trimmedTopic.length < MIN_TOPIC_CHARS) {
      setErrorMessage(
        `Bitte gib ein Thema mit mindestens ${MIN_TOPIC_CHARS} Zeichen ein.`
      );
      return;
    }
    if (isOverLimit) {
      setErrorMessage(
        `Deine Eingabe überschreitet mit ${totalChars} Zeichen das Limit von ${MAX_TOTAL_CHARS} Zeichen.`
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
        '/api/content/generate',
        {
          topic: trimmedTopic,
          target_audience: targetAudience.trim() || 'Entscheider & Fachkräfte',
          content_format: contentFormat,
          tone,
          key_points: keyPoints.trim(),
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
            'Beim Erstellen des Content-Entwurfs ist ein Fehler aufgetreten. Bitte versuche es erneut.'
        );
      }
    } finally {
      if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);
      setIsLoading(false);
      setIsSlowRequest(false);
    }
  };

  return (
    <div>
      {/* Quick-Start Onboarding Banner when empty */}
      {!topic && !result && (
        <div className="mb-6 rounded-[12px] border border-[#e0e7ff] bg-[#eef2ff] p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-[#4f46e5] uppercase tracking-wide">
              Schnellstart mit fertigem Briefing
            </div>
            <p className="text-[16px] text-[#0f172a] font-medium mt-1">
              Teste den kompletten Workflow mit einem Klick: „Beispiel sofort laden“ zeigt dir
              sofort Gliederung, Entwurf, SEO-Metadaten und GEO-Snippets ohne Wartezeit.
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

      {/* Input Briefing Card */}
      <div className="cd-card">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h3 className="cd-h3">Thema &amp; Rahmenbedingungen festlegen</h3>
              <p className="text-sm text-[#64748b] mt-1">
                Gib ein Thema vor und ergänze optional Stichpunkte – der Workflow erstellt daraus
                Gliederung, Text, SEO-Daten und KI-Zitierblöcke.
              </p>
            </div>

            {/* Format Selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748b] mr-1">
                Format:
              </span>
              {FORMAT_OPTIONS.map((opt) => {
                const active = contentFormat === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setContentFormat(opt.value)}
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

          <div className="grid gap-4 md:grid-cols-12">
            <div className="md:col-span-7">
              <label
                htmlFor="content-topic"
                className="block text-sm font-semibold text-[#0f172a] mb-1.5"
              >
                Thema oder Arbeitstitel *
              </label>
              <input
                id="content-topic"
                type="text"
                maxLength={300}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="z. B. Warum strukturierte KI-Workflows im Mittelstand schneller ROI liefern"
                className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-4 py-3 text-[16px] text-[#0f172a] placeholder:text-[#94a3b8] focus:bg-white focus:border-[#4f46e5] focus:outline-none"
              />
            </div>

            <div className="md:col-span-5">
              <label
                htmlFor="content-audience"
                className="block text-sm font-semibold text-[#0f172a] mb-1.5"
              >
                Zielgruppe
              </label>
              <input
                id="content-audience"
                type="text"
                maxLength={160}
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="z. B. CTOs, Projektleiter & Entscheider"
                className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-4 py-3 text-[16px] text-[#0f172a] placeholder:text-[#94a3b8] focus:bg-white focus:border-[#4f46e5] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="content-keypoints"
                className="text-sm font-semibold text-[#0f172a]"
              >
                Stichpunkte, Fakten oder Kernaussagen (optional)
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#64748b] mr-1">
                  Tonalität:
                </span>
                {TONE_OPTIONS.map((opt) => {
                  const active = tone === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTone(opt.value)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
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

            <textarea
              id="content-keypoints"
              rows={5}
              value={keyPoints}
              onChange={(e) => setKeyPoints(e.target.value)}
              placeholder="- Wichtiges Argument 1&#10;- Praxisbeispiel oder Kennzahl&#10;- Gewünschte Kernaussage am Ende"
              className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-4 py-3 text-[16px] text-[#0f172a] placeholder:text-[#94a3b8] focus:bg-white focus:border-[#4f46e5] focus:outline-none leading-relaxed resize-y"
            />
          </div>

          {/* Action Bar */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748b]">
              <span className={isOverLimit ? 'text-rose-600 font-bold' : 'font-medium'}>
                {totalChars.toLocaleString('de-DE')} / {MAX_TOTAL_CHARS.toLocaleString('de-DE')}{' '}
                Zeichen
              </span>
              <span>•</span>
              <span>DSGVO-konform: Keine Speicherung deines Briefings</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={handleLoadExample} className="cd-btn-soft">
                <Zap className="h-4 w-4" />
                Beispiel laden
              </button>

              {(topic || keyPoints || result) && (
                <button type="button" onClick={handleReset} className="cd-btn-outline">
                  <RotateCcw className="h-4 w-4" />
                  Zurücksetzen
                </button>
              )}

              <button
                type="submit"
                disabled={isLoading || isOverLimit || topic.trim().length < MIN_TOPIC_CHARS}
                className="cd-btn-cta"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Workflow läuft...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Content-Entwurf generieren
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

      {/* Multi-Stage Output Dashboard */}
      {result && (
        <div ref={resultsRef} className="mt-10 space-y-6 scroll-mt-24">
          <ToolDisclaimerNote text={tool.resultDisclaimer} variant="result" />

          {/* Source Banner */}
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
                  <span>
                    Mehrstufiger Live-Entwurf inklusive Python Quality-Gate abgeschlossen
                  </span>
                </>
              )}
            </div>
            {resultSource === 'sample' && (
              <span className="text-xs text-[#64748b]">
                Tipp: Gib oben dein eigenes Thema ein und klicke auf „Content-Entwurf generieren“.
              </span>
            )}
          </div>

          {/* Stage 1 & Quality Gate: Outline + Deterministic Validation */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 cd-card flex flex-col justify-between">
              <div>
                {/* 1. Icon */}
                <div className="mb-[24px] h-[48px] w-[48px] flex items-center justify-start">
                  <ListChecks
                    className="h-[44px] w-[44px]"
                    strokeWidth={1.5}
                    stroke="url(#cd-icon-gradient)"
                  />
                </div>

                {/* 2. H4 */}
                <h4 className="cd-h4 mb-3">Stufe 1: Validierte Beitrags-Gliederung</h4>

                {/* 3. Body Text */}
                <ol className="space-y-3.5 mb-6">
                  {result.outline?.map((item, index) => (
                    <li
                      key={`${item.heading}-${index}`}
                      className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4"
                    >
                      <div className="text-[15px] font-bold text-[#0f172a]">
                        {index + 1}. {item.heading}
                      </div>
                      <p className="text-sm text-[#64748b] mt-1">{item.key_takeaway}</p>
                    </li>
                  ))}
                </ol>
              </div>

              {/* 4. Badges */}
              <div className="flex flex-wrap gap-2">
                <span className="cd-badge">{result.outline?.length ?? 0} Abschnitte</span>
                <span className="cd-badge">Strukturierter Leitfaden</span>
              </div>
            </div>

            <div className="lg:col-span-5 cd-card flex flex-col justify-between">
              <div>
                {/* 1. Icon */}
                <div className="mb-[24px] h-[48px] w-[48px] flex items-center justify-start">
                  <CheckCircle2
                    className="h-[44px] w-[44px]"
                    strokeWidth={1.5}
                    stroke="url(#cd-icon-gradient)"
                  />
                </div>

                {/* 2. H4 */}
                <h4 className="cd-h4 mb-3">Python Quality-Gate &amp; Kennzahlen</h4>

                {/* 3. Body */}
                <div className="grid grid-cols-2 gap-3 mb-5">
                  <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
                    <div className="text-xs font-semibold text-[#64748b]">Umfang</div>
                    <div className="text-xl font-bold text-[#0f172a] mt-0.5">
                      {result.quality_gate?.word_count ?? 0} Wörter
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
                    <div className="text-xs font-semibold text-[#64748b]">Lesezeit</div>
                    <div className="text-xl font-bold text-[#0f172a] mt-0.5">
                      ca. {result.quality_gate?.reading_time_minutes ?? 1} Min.
                    </div>
                  </div>
                </div>

                <ul className="space-y-2.5 mb-6">
                  {result.quality_gate?.checks_passed?.map((checkItem) => (
                    <li key={checkItem} className="flex items-start gap-2.5 text-sm text-[#64748b]">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#eef2ff] text-[#4f46e5] text-xs font-bold">
                        ✓
                      </span>
                      <span>{checkItem}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 4. Badges */}
              <div className="flex flex-wrap gap-2">
                <span className="cd-badge">Deterministisch geprüft</span>
                <span className="cd-badge">Pydantic v2</span>
              </div>
            </div>
          </div>

          {/* Stage 2: Full Formatted Content Draft */}
          <div className="cd-card">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3.5">
                <FileText
                  className="h-[42px] w-[42px] shrink-0"
                  strokeWidth={1.5}
                  stroke="url(#cd-icon-gradient)"
                />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#4f46e5]">
                    Stufe 2 · Ausgearbeiteter Entwurf
                  </div>
                  <h3 className="cd-h3 mt-0.5">{result.title}</h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCopyText(buildMarkdownExport(result), 'markdown-full')}
                className="cd-btn-outline !py-2 !px-3.5 !text-xs"
              >
                {copiedId === 'markdown-full' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Markdown kopiert
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Kompletten Entwurf (Markdown) kopieren
                  </>
                )}
              </button>
            </div>

            <div className="space-y-6 border-t border-[#e2e8f0] pt-6">
              {result.draft_sections?.map((section, idx) => (
                <article key={`${section.heading}-${idx}`}>
                  <h4 className="cd-h4 mb-2">{section.heading}</h4>
                  <p className="cd-body whitespace-pre-line">{section.body}</p>
                </article>
              ))}
            </div>
          </div>

          {/* Stage 3: SEO & GEO (Generative Engine Optimization) */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* SEO Card */}
            <div className="lg:col-span-5 cd-card flex flex-col justify-between">
              <div>
                {/* 1. Icon */}
                <div className="mb-[24px] h-[48px] w-[48px] flex items-center justify-start">
                  <Search
                    className="h-[44px] w-[44px]"
                    strokeWidth={1.5}
                    stroke="url(#cd-icon-gradient)"
                  />
                </div>

                {/* 2. H4 */}
                <h4 className="cd-h4 mb-4">Stufe 3a: SEO-Metadaten</h4>

                {/* 3. Body */}
                <div className="space-y-4 mb-6">
                  <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0f172a]">
                        Meta-Title ({result.quality_gate?.meta_title_length ?? result.seo?.meta_title?.length ?? 0}/60)
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyText(result.seo?.meta_title || '', 'seo-title')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4f46e5] cursor-pointer"
                      >
                        {copiedId === 'seo-title' ? (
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
                    <p className="text-[15px] font-semibold text-[#0f172a]">
                      {result.seo?.meta_title}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0f172a]">
                        Meta-Description (
                        {result.quality_gate?.meta_description_length ??
                          result.seo?.meta_description?.length ??
                          0}
                        /155)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(result.seo?.meta_description || '', 'seo-desc')
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4f46e5] cursor-pointer"
                      >
                        {copiedId === 'seo-desc' ? (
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
                    <p className="text-[15px] text-[#64748b] leading-relaxed">
                      {result.seo?.meta_description}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4. Keyword Badges */}
              <div>
                <div className="text-xs font-semibold text-[#64748b] mb-2">
                  Fokus- &amp; Neben-Keywords:
                </div>
                <div className="flex flex-wrap gap-2">
                  {result.seo?.primary_keyword && (
                    <span className="cd-badge !font-bold">★ {result.seo.primary_keyword}</span>
                  )}
                  {result.seo?.secondary_keywords?.map((kw) => (
                    <span key={kw} className="cd-badge">
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* GEO Card */}
            <div className="lg:col-span-7 cd-card flex flex-col justify-between">
              <div>
                {/* 1. Icon */}
                <div className="mb-[24px] flex items-center justify-between gap-3">
                  <Bot
                    className="h-[44px] w-[44px]"
                    strokeWidth={1.5}
                    stroke="url(#cd-icon-gradient)"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(result.geo?.direct_answer_snippet || '', 'geo-snippet')
                    }
                    className="cd-btn-outline !py-2 !px-3.5 !text-xs"
                  >
                    {copiedId === 'geo-snippet' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Snippet kopiert
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        GEO-Snippet kopieren
                      </>
                    )}
                  </button>
                </div>

                {/* 2. H4 */}
                <h4 className="cd-h4 mb-3">
                  Stufe 3b: GEO – Optimierung für KI-Antwortsysteme
                </h4>

                {/* 3. Body */}
                <div className="rounded-xl border border-[#e0e7ff] bg-[#eef2ff]/65 p-4 mb-5">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#4f46e5] mb-1">
                    Zitierfähige Direktantwort (für ChatGPT, Perplexity &amp; AI Overviews)
                  </div>
                  <p className="text-[15px] text-[#0f172a] font-medium leading-relaxed">
                    {result.geo?.direct_answer_snippet}
                  </p>
                </div>

                {result.geo?.key_facts?.length > 0 && (
                  <div className="mb-5">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#0f172a] mb-2">
                      Strukturierte Kernaussagen
                    </div>
                    <ul className="space-y-2">
                      {result.geo.key_facts.map((fact) => (
                        <li key={fact} className="flex items-start gap-2 text-[15px] text-[#64748b]">
                          <span className="text-[#4f46e5] font-bold">•</span>
                          <span>{fact}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.geo?.faq_pairs?.length > 0 && (
                  <div className="space-y-3 mb-6">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#0f172a]">
                      Antwortbereite FAQ-Paare
                    </div>
                    {result.geo.faq_pairs.map((faq, i) => (
                      <div
                        key={`${faq.question}-${i}`}
                        className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5"
                      >
                        <div className="text-sm font-bold text-[#0f172a]">{faq.question}</div>
                        <p className="text-sm text-[#64748b] mt-1">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Badges */}
              <div className="flex flex-wrap gap-2">
                <span className="cd-badge">Generative Engine Optimization</span>
                <span className="cd-badge">Zitierfähiges Antwort-Schema</span>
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

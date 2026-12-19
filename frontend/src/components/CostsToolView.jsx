import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  PieChart,
  Receipt,
  RotateCcw,
  Sparkles,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { COSTS_SAMPLE_INPUT, COSTS_SAMPLE_RESULT } from '../data/costsSample.js';
import { postJson } from '../services/api.js';
import ToolDisclaimerNote from './ToolDisclaimerNote.jsx';
import UnderTheHoodPanel from './UnderTheHoodPanel.jsx';

const STORAGE_KEY = 'portfolio_hub_costs_state_v1';
const MAX_CHARS = 4000;
const MIN_CHARS = 8;
const COLD_START_THRESHOLD_MS = 3000;

const CYCLE_LABELS = {
  monthly: 'Monatlich',
  quarterly: 'Quartalsweise (÷ 3)',
  yearly: 'Jährlich (÷ 12)',
};

const FLAG_STYLES = {
  high_potential: {
    label: 'Hohes Sparpotenzial',
    pill: 'bg-amber-50 border-amber-200 text-amber-800',
  },
  review: {
    label: 'Tarifvergleich lohnt',
    pill: 'bg-[#eef2ff] border-[#e0e7ff] text-[#4f46e5]',
  },
  ok: {
    label: 'Im grünen Bereich',
    pill: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  },
};

const FILTER_OPTIONS = [
  { value: 'all', label: 'Alle Positionen' },
  { value: 'subscriptions', label: 'Nur Abos & Verträge' },
  { value: 'savings', label: 'Mit Sparpotenzial' },
];

function formatEur(value) {
  const num = Number(value ?? 0);
  return num.toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function loadInitialSessionState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function CostsToolView({ tool }) {
  const saved = loadInitialSessionState();

  const [rawExpenses, setRawExpenses] = useState(() => saved?.rawExpenses ?? '');
  const [monthlyNetIncome, setMonthlyNetIncome] = useState(() => saved?.monthlyNetIncome ?? '');
  const [result, setResult] = useState(() => saved?.result ?? null);
  const [resultSource, setResultSource] = useState(() => saved?.resultSource ?? null);
  const [activeFilter, setActiveFilter] = useState('all');

  const [isLoading, setIsLoading] = useState(false);
  const [isSlowRequest, setIsSlowRequest] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const abortControllerRef = useRef(null);
  const coldStartTimerRef = useRef(null);
  const resultsRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ rawExpenses, monthlyNetIncome, result, resultSource })
      );
    } catch {
      // Ignore private browsing storage restrictions.
    }
  }, [rawExpenses, monthlyNetIncome, result, resultSource]);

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
    setActiveFilter('all');
    setRawExpenses(COSTS_SAMPLE_INPUT.rawExpenses);
    setMonthlyNetIncome(COSTS_SAMPLE_INPUT.monthlyNetIncome);
    setResult(COSTS_SAMPLE_RESULT);
    setResultSource('sample');
    scrollToResults();
  };

  const handleReset = () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);

    setIsLoading(false);
    setIsSlowRequest(false);
    setErrorMessage('');
    setActiveFilter('all');
    setRawExpenses('');
    setMonthlyNetIncome('');
    setResult(null);
    setResultSource(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  };

  const parseOptionalIncome = () => {
    const cleaned = String(monthlyNetIncome || '')
      .trim()
      .replace(/\./g, '')
      .replace(',', '.');
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed) || parsed <= 0) return NaN;
    return parsed;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = rawExpenses.trim();

    if (trimmed.length < MIN_CHARS) {
      setErrorMessage(
        'Bitte gib mindestens eine Ausgabe mit Betrag ein (z. B. „Warmmiete 980 €, Netflix 13,99 €“).'
      );
      return;
    }
    if (trimmed.length > MAX_CHARS) {
      setErrorMessage(
        `Deine Liste überschreitet mit ${trimmed.length} Zeichen das Limit von ${MAX_CHARS} Zeichen.`
      );
      return;
    }

    const parsedIncome = parseOptionalIncome();
    if (Number.isNaN(parsedIncome)) {
      setErrorMessage(
        'Bitte gib beim optionalen Nettoeinkommen eine gültige positive Zahl ein (z. B. 3200) oder lass das Feld leer.'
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
      const payload = { raw_expenses: trimmed };
      if (parsedIncome !== null) {
        payload.monthly_net_income = parsedIncome;
      }

      const data = await postJson('/api/costs/analyze', payload, {
        signal: controller.signal,
      });
      setActiveFilter('all');
      setResult(data);
      setResultSource('live');
      scrollToResults();
    } catch (err) {
      if (err?.code !== 'ABORTED') {
        setErrorMessage(
          err?.message ||
            'Bei der Kostenanalyse ist ein Fehler aufgetreten. Bitte versuche es erneut.'
        );
      }
    } finally {
      if (coldStartTimerRef.current) clearTimeout(coldStartTimerRef.current);
      setIsLoading(false);
      setIsSlowRequest(false);
    }
  };

  const charCount = rawExpenses.length;
  const isOverLimit = charCount > MAX_CHARS;

  const filteredItems = (result?.items || []).filter((item) => {
    if (activeFilter === 'subscriptions') return item.is_subscription;
    if (activeFilter === 'savings') {
      return item.optimization_flag !== 'ok' || item.estimated_monthly_saving > 0;
    }
    return true;
  });

  return (
    <div>
      {/* Quick-Start Onboarding Banner when empty */}
      {!rawExpenses && !result && (
        <div className="mb-6 rounded-[12px] border border-[#e0e7ff] bg-[#eef2ff] p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-[#4f46e5] uppercase tracking-wide">
              Schnellstart mit Beispiel-Haushalt
            </div>
            <p className="text-[16px] text-[#0f172a] font-medium mt-1">
              Lade mit einem Klick 14 realistische Monats-, Quartals- und Jahresausgaben und sieh
              sofort die exakte Aufschlüsselung samt Sparpotenzial.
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

      {/* Input Form Card */}
      <div className="cd-card">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div>
              <h3 className="cd-h3">Fixkosten &amp; Abonnements frei eingeben</h3>
              <p className="text-sm text-[#64748b] mt-1">
                Schreibe deine Posten einfach untereinander – monatliche, vierteljährliche und
                jährliche Beträge werden automatisch erkannt und exakt in Python umgerechnet.
              </p>
            </div>

            <div className="w-full lg:w-72 shrink-0">
              <label
                htmlFor="costs-net-income"
                className="block text-xs font-bold uppercase tracking-wider text-[#0f172a] mb-1.5"
              >
                Monatl. Netto-Einkommen (€, optional)
              </label>
              <input
                id="costs-net-income"
                type="text"
                inputMode="decimal"
                maxLength={12}
                value={monthlyNetIncome}
                onChange={(e) => setMonthlyNetIncome(e.target.value)}
                placeholder="z. B. 3200 (für Fixkosten-Quote)"
                className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-3.5 py-2.5 text-[15px] text-[#0f172a] placeholder:text-[#94a3b8] focus:bg-white focus:border-[#4f46e5] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="costs-raw-input" className="sr-only">
              Laufende Ausgaben und Abonnements
            </label>
            <textarea
              id="costs-raw-input"
              rows={8}
              value={rawExpenses}
              onChange={(e) => setRawExpenses(e.target.value)}
              placeholder={
                'Beispiel:\nWarmmiete 980 € mtl.\nStrom 85 €\nNetflix 13,99 € / Monat\nKfz-Versicherung 660 € jährlich\nRundfunkbeitrag 55,08 € pro Quartal'
              }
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
              <span>100 % DSGVO-konform: Keine Speicherung deiner Finanzdaten</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={handleLoadExample} className="cd-btn-soft">
                <Zap className="h-4 w-4" />
                Beispiel laden
              </button>

              {(rawExpenses || monthlyNetIncome || result) && (
                <button type="button" onClick={handleReset} className="cd-btn-outline">
                  <RotateCcw className="h-4 w-4" />
                  Zurücksetzen
                </button>
              )}

              <button
                type="submit"
                disabled={isLoading || isOverLimit || rawExpenses.trim().length < MIN_CHARS}
                className="cd-btn-cta"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Kosten werden analysiert...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Kosten &amp; Sparpotenzial berechnen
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

          {/* Source Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-5 py-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0f172a]">
              {resultSource === 'sample' ? (
                <>
                  <Zap className="h-4 w-4 text-[#4f46e5]" />
                  <span>
                    Sofort-Vorschau: Vorberechneter Beispiel-Haushalt (0 API-Kosten · 0 ms
                    Wartezeit)
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>
                    Hybride Live-Analyse (KI-Kategorisierung + exakte Python-Summenberechnung)
                  </span>
                </>
              )}
            </div>
            {resultSource === 'sample' && (
              <span className="text-xs text-[#64748b]">
                Tipp: Trag oben deine eigenen Posten ein und klicke auf „Kosten &amp; Sparpotenzial
                berechnen“.
              </span>
            )}
          </div>

          {/* 4 KPI Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[12px] border border-[#e2e8f0] bg-white p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
                Fixkosten pro Monat
              </div>
              <div className="text-2xl font-bold text-[#0f172a] mt-1.5">
                {formatEur(result.totals?.total_monthly)} €
              </div>
              <div className="text-xs text-[#64748b] mt-1">
                {formatEur(result.totals?.total_yearly)} € pro Jahr
              </div>
            </div>

            <div className="rounded-[12px] border border-[#e2e8f0] bg-white p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
                Davon Abos &amp; Verträge
              </div>
              <div className="text-2xl font-bold text-[#0f172a] mt-1.5">
                {formatEur(result.totals?.subscriptions_monthly)} €
              </div>
              <div className="text-xs text-[#64748b] mt-1">
                {result.totals?.subscription_count ?? 0} Verträge ·{' '}
                {formatEur(result.totals?.subscriptions_yearly)} € / Jahr
              </div>
            </div>

            <div className="rounded-[12px] border border-emerald-200 bg-emerald-50/60 p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Mögliches Sparpotenzial
              </div>
              <div className="text-2xl font-bold text-emerald-900 mt-1.5">
                {formatEur(result.totals?.potential_yearly_savings)} € / Jahr
              </div>
              <div className="text-xs text-emerald-800 mt-1">
                ca. {formatEur(result.totals?.potential_monthly_savings)} € pro Monat einsparbar
              </div>
            </div>

            <div className="rounded-[12px] border border-[#e2e8f0] bg-white p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
                {result.totals?.income_ratio_percent != null
                  ? 'Fixkosten-Quote'
                  : 'Erfasste Positionen'}
              </div>
              <div className="text-2xl font-bold text-[#4f46e5] mt-1.5">
                {result.totals?.income_ratio_percent != null
                  ? `${result.totals.income_ratio_percent.toLocaleString('de-DE')} %`
                  : `${result.items?.length ?? 0} Posten`}
              </div>
              <div className="text-xs text-[#64748b] mt-1">
                {result.totals?.income_ratio_percent != null
                  ? 'Richtwert für gesunde Fixkosten: ca. 50 %'
                  : 'Auf Monats- & Jahreswerte normiert'}
              </div>
            </div>
          </div>

          {/* Category Breakdown & Top Savings Recommendations (Corporate Design Balken) */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 cd-card flex flex-col justify-between">
              <div>
                {/* 1. Icon */}
                <div className="mb-[24px] h-[48px] w-[48px] flex items-center justify-start">
                  <PieChart
                    className="h-[44px] w-[44px]"
                    strokeWidth={1.5}
                    stroke="url(#cd-icon-gradient)"
                  />
                </div>

                {/* 2. H4 */}
                <h4 className="cd-h4 mb-3">Kostenverteilung nach Kategorien</h4>

                {/* 3. Body */}
                <p className="cd-body mb-5">{result.summary}</p>

                <div className="space-y-4 mb-6">
                  {result.category_breakdown?.map((cat) => (
                    <div key={cat.category}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm mb-1.5">
                        <span className="font-bold text-[#0f172a]">
                          {cat.label}{' '}
                          <span className="text-xs font-normal text-[#64748b]">
                            ({cat.item_count} {cat.item_count === 1 ? 'Posten' : 'Posten'})
                          </span>
                        </span>
                        <span className="font-semibold text-[#0f172a]">
                          {formatEur(cat.monthly_total)} € / Monat{' '}
                          <span className="text-xs text-[#4f46e5] font-bold">
                            ({cat.share_percent.toLocaleString('de-DE')} %)
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#f1f5f9] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#4f46e5] to-[#0284c7]"
                          style={{ width: `${Math.max(3, Math.min(100, cat.share_percent))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4. Badges */}
              <div className="flex flex-wrap gap-2">
                <span className="cd-badge">Exakt in Python summiert</span>
                <span className="cd-badge">Alle Zahlungsintervalle normiert</span>
              </div>
            </div>

            <div className="lg:col-span-5 cd-card flex flex-col justify-between">
              <div>
                {/* 1. Icon */}
                <div className="mb-[24px] h-[48px] w-[48px] flex items-center justify-start">
                  <TrendingDown
                    className="h-[44px] w-[44px]"
                    strokeWidth={1.5}
                    stroke="url(#cd-icon-gradient)"
                  />
                </div>

                {/* 2. H4 */}
                <h4 className="cd-h4 mb-3">Wichtigste Einspar-Impulse</h4>

                {/* 3. Body */}
                <ul className="space-y-3.5 mb-6">
                  {result.top_recommendations?.map((tip) => (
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
                <span className="cd-badge">Sofort umsetzbare Hebel</span>
                <span className="cd-badge">Vertrags- &amp; Abo-Check</span>
              </div>
            </div>
          </div>

          {/* Normalized Expense & Subscription Mirror List */}
          <div className="cd-card">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
              <div className="flex items-center gap-3.5">
                <Receipt
                  className="h-[42px] w-[42px] shrink-0"
                  strokeWidth={1.5}
                  stroke="url(#cd-icon-gradient)"
                />
                <div>
                  <h3 className="cd-h3">
                    Einzelposten- &amp; Abo-Spiegel ({filteredItems.length})
                  </h3>
                  <p className="text-sm text-[#64748b]">
                    Alle Beträge absteigend nach effektiver Monatsbelastung sortiert
                  </p>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-2">
                {FILTER_OPTIONS.map((opt) => {
                  const active = activeFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setActiveFilter(opt.value)}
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

            {filteredItems.length > 0 ? (
              <div className="space-y-3.5">
                {filteredItems.map((item, idx) => {
                  const flagStyle = FLAG_STYLES[item.optimization_flag] || FLAG_STYLES.ok;
                  const cycleLabel = CYCLE_LABELS[item.billing_cycle] || 'Monatlich';

                  return (
                    <div
                      key={`${item.name}-${idx}`}
                      className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                    >
                      <div className="space-y-1.5 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[16px] font-bold text-[#0f172a]">{item.name}</span>
                          <span className="cd-badge">{cycleLabel}</span>
                          {item.is_subscription && (
                            <span className="cd-badge">Abo / Vertrag</span>
                          )}
                          <span
                            className={`rounded-[3px] border px-2 py-0.5 text-xs font-semibold ${flagStyle.pill}`}
                          >
                            {flagStyle.label}
                          </span>
                        </div>
                        <p className="text-sm text-[#64748b] leading-relaxed">{item.saving_tip}</p>
                      </div>

                      <div className="flex sm:items-center justify-between lg:justify-end gap-6 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#e2e8f0] shrink-0">
                        {item.estimated_monthly_saving > 0 && (
                          <div className="text-left lg:text-right">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                              Sparhebel
                            </div>
                            <div className="text-sm font-bold text-emerald-800">
                              −{formatEur(item.estimated_monthly_saving)} € / Monat
                            </div>
                          </div>
                        )}

                        <div className="text-right">
                          <div className="text-lg font-bold text-[#0f172a]">
                            {formatEur(item.monthly_amount)} €{' '}
                            <span className="text-xs font-normal text-[#64748b]">/ Monat</span>
                          </div>
                          <div className="text-xs text-[#64748b]">
                            {formatEur(item.yearly_amount)} € / Jahr
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="cd-body text-center py-6">
                Für diesen Filter liegen aktuell keine Positionen vor.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Mandatory Under the Hood Section */}
      <UnderTheHoodPanel details={tool.underTheHood} endpoint={tool.endpoint} />
    </div>
  );
}

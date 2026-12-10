import { useState } from 'react';
import { ChevronDown, ChevronUp, Code2, Cpu, Lock, ShieldCheck } from 'lucide-react';

export default function UnderTheHoodPanel({ details, endpoint }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!details) return null;

  return (
    <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden transition-colors">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-800/50 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
            <Code2 className="h-4 w-4" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-100">
                Under the Hood – Architektur, Prompt-Design &amp; Guardrails
              </h3>
              <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-indigo-300 border border-slate-700">
                {endpoint}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Technischer Blick hinter die Kulissen für Recruiter, Tech-Leads &amp; CTOs
            </p>
          </div>
        </div>
        <span className="text-slate-400">
          {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-slate-800 px-5 py-5 grid gap-5 md:grid-cols-2 text-sm">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-indigo-300 font-medium">
              <Cpu className="h-4 w-4" />
              <span>Tech-Stack &amp; Split-Hosting</span>
            </div>
            <ul className="space-y-2 text-slate-300 text-xs leading-relaxed">
              {details.stack.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-indigo-400 select-none">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2 flex items-center gap-2 text-emerald-300 font-medium">
              <ShieldCheck className="h-4 w-4" />
              <span>Prompt- &amp; Validierungs-Strategie</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{details.promptStrategy}</p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-amber-300 font-medium">
              <Lock className="h-4 w-4" />
              <span>Kosten-, Security- &amp; DSGVO-Guardrails</span>
            </div>
            <ul className="space-y-2 text-slate-300 text-xs leading-relaxed">
              {details.guardrails.map((rule) => (
                <li key={rule} className="flex gap-2">
                  <span className="text-amber-400 select-none">•</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>

            <div className="pt-1">
              <div className="text-xs font-medium text-slate-400 mb-1.5">
                Validiertes Pydantic-Output-Schema (JSON):
              </div>
              <pre className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 font-mono text-[11px] text-slate-300 overflow-x-auto leading-relaxed">
                {details.schemaPreview}
              </pre>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

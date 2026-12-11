import { useState } from 'react';
import { ChevronDown, ChevronUp, Code2, Cpu, Lock, ShieldCheck } from 'lucide-react';

export default function UnderTheHoodPanel({ details, endpoint }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!details) return null;

  return (
    <div className="mt-10 rounded-[12px] border border-[#e2e8f0] bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left bg-[#f8fafc] cursor-pointer"
      >
        <div className="flex items-center gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eef2ff] border border-[#e0e7ff] text-[#4f46e5]">
            <Code2 className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="cd-h4">
                Under the Hood – Technische Architektur &amp; Guardrails
              </h3>
              <span className="cd-badge font-mono">{endpoint}</span>
            </div>
            <p className="text-sm text-[#64748b] mt-0.5">
              Einblick für Tech-Leads, CTOs &amp; Recruiter: Stack, Prompt-Isolierung, Schema &amp;
              Kostenschutz
            </p>
          </div>
        </div>
        <span className="text-[#0f172a] shrink-0">
          {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-[#e2e8f0] p-[30px] grid gap-8 md:grid-cols-2 bg-white">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#0f172a] font-bold text-base">
              <Cpu className="h-5 w-5 text-[#4f46e5]" />
              <span>Tech-Stack &amp; Systemarchitektur</span>
            </div>
            <ul className="space-y-2.5 text-[15px] text-[#64748b] leading-relaxed">
              {details.stack.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span className="text-[#4f46e5] font-bold select-none">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="pt-3 flex items-center gap-2 text-[#0f172a] font-bold text-base">
              <ShieldCheck className="h-5 w-5 text-[#4f46e5]" />
              <span>Prompt- &amp; Validierungs-Strategie</span>
            </div>
            <p className="text-[15px] text-[#64748b] leading-relaxed">{details.promptStrategy}</p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#0f172a] font-bold text-base">
              <Lock className="h-5 w-5 text-[#4f46e5]" />
              <span>Kosten-, Security- &amp; DSGVO-Guardrails</span>
            </div>
            <ul className="space-y-2.5 text-[15px] text-[#64748b] leading-relaxed">
              {details.guardrails.map((rule) => (
                <li key={rule} className="flex gap-2.5">
                  <span className="text-[#4f46e5] font-bold select-none">•</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0f172a] mb-2">
                Validiertes Pydantic-Output-Schema (JSON)
              </div>
              <pre className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-4 font-mono text-xs text-[#0f172a] overflow-x-auto leading-relaxed">
                {details.schemaPreview}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

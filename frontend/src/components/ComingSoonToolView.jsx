import { ArrowLeft, CheckCircle2, Clock3 } from 'lucide-react';

export default function ComingSoonToolView({ tool, onBackToLiveTool }) {
  return (
    <div className="cd-card max-w-4xl mx-auto">
      {/* 1. Icon */}
      <div className="mb-[30px] h-[56px] w-[56px] flex items-center justify-start">
        <Clock3 className="h-[52px] w-[52px]" strokeWidth={1.5} stroke="url(#cd-icon-gradient)" />
      </div>

      {/* 2. H4 Heading */}
      <h4 className="cd-h4 mb-3">
        {tool.title} – befindet sich im nächsten Ausbauschritt
      </h4>

      {/* 3. Body Text */}
      <p className="cd-body mb-6">{tool.subtitle}</p>

      <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-5 mb-6">
        <div className="text-xs font-bold uppercase tracking-wider text-[#0f172a] mb-3">
          Geplante Architektur-Merkmale für dieses Tool
        </div>
        <ul className="space-y-2.5">
          {tool.previewFeatures?.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5 text-[16px] text-[#64748b]">
              <CheckCircle2 className="h-5 w-5 text-[#4f46e5] shrink-0 mt-0.5" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 4. Badges + Back CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#e2e8f0]">
        <div className="flex flex-wrap gap-2 pt-3">
          <span className="cd-badge font-mono">{tool.endpoint}</span>
          {tool.badges?.map((badge) => (
            <span key={badge} className="cd-badge">
              {badge}
            </span>
          ))}
        </div>

        <div className="pt-3">
          <button type="button" onClick={onBackToLiveTool} className="cd-btn-cta">
            <ArrowLeft className="h-4 w-4" />
            Zur aktiven Live-Demo (HR-Tool)
          </button>
        </div>
      </div>
    </div>
  );
}

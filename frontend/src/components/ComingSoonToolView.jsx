import { ArrowLeft, CheckCircle2, Clock3, Terminal } from 'lucide-react';

export default function ComingSoonToolView({ tool, onBackToLiveTool }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 px-3 py-1 text-xs font-medium text-amber-300">
          <Clock3 className="h-3.5 w-3.5" />
          {tool.sliceLabel}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 border border-slate-800 px-3 py-1 font-mono text-xs text-slate-300">
          <Terminal className="h-3.5 w-3.5 text-indigo-400" />
          {tool.endpoint}
        </span>
      </div>

      <h2 className="text-xl sm:text-2xl font-bold text-white">{tool.title}</h2>
      <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
        {tool.subtitle}
      </p>

      <div className="mt-6 rounded-xl border border-slate-800/90 bg-slate-950/60 p-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
          Geplante Architektur-Merkmale in diesem Vertical Slice
        </h3>
        <ul className="space-y-2.5">
          {tool.previewFeatures?.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5 text-sm text-slate-200">
              <CheckCircle2 className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-800/80">
        <p className="text-xs text-slate-400">
          Der Endpunkt <code className="text-indigo-300">{tool.endpoint}</code> ist im FastAPI-Backend
          bereits inklusive Rate-Limiting &amp; Schema-Validierung als Stub hinterlegt.
        </p>
        <button
          type="button"
          onClick={onBackToLiveTool}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-medium text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Zum aktiven HR-Stellen-Check
        </button>
      </div>
    </div>
  );
}

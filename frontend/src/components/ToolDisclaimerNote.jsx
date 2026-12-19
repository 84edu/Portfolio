import { Info } from 'lucide-react';

/**
 * Subtle, Corporate-Design-aligned legal & AI disclaimer box.
 * variant="input" renders inside the tool's input card;
 * variant="result" renders prominently right above the generated output.
 */
export default function ToolDisclaimerNote({ text, variant = 'input' }) {
  if (!text) return null;

  const isResult = variant === 'result';

  return (
    <div
      role="note"
      className={`rounded-xl border px-4 py-3 text-xs leading-relaxed flex items-start gap-2.5 ${
        isResult
          ? 'border-[#cbd5e1] bg-[#f8fafc] text-[#475569]'
          : 'border-[#e2e8f0] bg-[#f8fafc] text-[#64748b]'
      }`}
    >
      <Info className="h-4 w-4 text-[#4f46e5] shrink-0 mt-0.5" />
      <span>{text}</span>
    </div>
  );
}

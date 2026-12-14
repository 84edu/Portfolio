import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

const RING_SIZE = 44;
const STROKE_WIDTH = 2.75;
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function BackToTopButton() {
  const [isVisible, setIsVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = null;

    const updateScrollState = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const scrollableHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;

      setIsVisible(scrollTop > 260);
      if (scrollableHeight > 0) {
        const pct = Math.min(100, Math.max(0, Math.round((scrollTop / scrollableHeight) * 100)));
        setProgress(pct);
      } else {
        setProgress(0);
      }
      rafId = null;
    };

    const handleScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScrollState);
      }
    };

    updateScrollState();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const dashOffset = CIRCUMFERENCE - (progress / 100) * CIRCUMFERENCE;

  return (
    <button
      type="button"
      onClick={handleScrollToTop}
      aria-label="Nach oben scrollen"
      className={`group fixed right-5 sm:right-7 bottom-6 sm:bottom-8 z-40 flex items-center rounded-full bg-white/95 backdrop-blur-md border border-[#e2e8f0] p-1.5 shadow-[0_10px_28px_-6px_rgba(15,23,42,0.18)] cursor-pointer transition-all duration-300 ${
        isVisible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-4 pointer-events-none'
      }`}
    >
      {/* Expandable Slide-Out Label on Hover / Focus */}
      <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 ease-out group-hover:max-w-[140px] group-hover:pl-3.5 group-hover:pr-2.5 group-hover:opacity-100 group-focus-visible:max-w-[140px] group-focus-visible:pl-3.5 group-focus-visible:pr-2.5 group-focus-visible:opacity-100 text-left">
        <span className="block text-xs font-bold text-[#0f172a] leading-tight">Nach oben</span>
        <span className="block text-[11px] font-semibold text-[#4f46e5] leading-tight">
          {progress} % gelesen
        </span>
      </span>

      {/* Circular Brand-Gradient Scroll-Progress Medallion */}
      <span className="relative flex h-[44px] w-[44px] shrink-0 items-center justify-center">
        <svg
          width={RING_SIZE}
          height={RING_SIZE}
          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="btt-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4f46e5" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            fill="#f8fafc"
            stroke="#e2e8f0"
            strokeWidth={STROKE_WIDTH}
          />
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="url(#btt-ring-gradient)"
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-150 ease-out"
          />
        </svg>

        <ArrowUp
          className="absolute h-4 w-4 text-[#0f172a] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:text-[#4f46e5]"
          strokeWidth={2.4}
        />
      </span>
    </button>
  );
}

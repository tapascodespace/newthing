'use client';

import { useHowItWorksModal } from '@/stores/how-it-works';
import { useEffect } from 'react';

const slides = [
  {
    headline: 'Trade any outcome, before it happens',
    subtext:
      'Earnings beats. Final scores. Clinical trial results. Whatever the outcome, you can take a position on where it lands — before the world finds out.',
    bullets: [
      'No shares. No tokens. Just pure exposure to the outcome.',
      'Works for revenue, EPS, goal difference, trial readouts, and more.',
    ],
    nextLabel: 'Next: How do contracts work?',
    illustration: (
      <div className="flex items-center justify-center gap-8 h-full">
        <div className="flex flex-col items-center gap-2">
          <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
          </svg>
          <span className="text-xs text-[#8b949e]">Metrics</span>
        </div>
        <div className="w-16 h-px bg-[#f59e0b] relative">
          <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-white font-bold">$</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2" />
          </svg>
          <span className="text-xs text-[#8b949e]">Sports</span>
        </div>
        <div className="w-16 h-px bg-[#f59e0b] relative">
          <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-white font-bold">$</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
          </svg>
          <span className="text-xs text-[#8b949e]">Biotech</span>
        </div>
      </div>
    ),
  },
  {
    headline: 'Every contract has a floor and a ceiling',
    subtext:
      'Each market has a MIN and MAX value. The contract price always sits between them. You can never lose more than your collateral — no margin calls, no liquidations.',
    bullets: [
      'Your maximum loss is known and locked upfront.',
      'No surprises. No forced liquidations.',
    ],
    nextLabel: 'Next: How do I make money?',
    illustration: (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="flex items-center w-full max-w-[300px]">
          <div className="flex flex-col items-center">
            <span className="text-xs text-[#ef4444] font-bold mb-1">MIN</span>
            <div className="w-3 h-3 rounded-full bg-[#ef4444]" />
          </div>
          <div className="flex-1 h-1 bg-gradient-to-r from-[#ef4444] via-[#f59e0b] to-[#22c55e] mx-2 relative">
            <div className="absolute top-1/2 left-[60%] -translate-y-1/2 -translate-x-1/2">
              <div className="w-4 h-4 rounded-full bg-[#f59e0b] border-2 border-white" />
              <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs text-white font-bold whitespace-nowrap">Price</span>
            </div>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-xs text-[#22c55e] font-bold mb-1">MAX</span>
            <div className="w-3 h-3 rounded-full bg-[#22c55e]" />
          </div>
        </div>
        <p className="text-xs text-[#8b949e] text-center mt-2">Price is always bounded between MIN and MAX</p>
      </div>
    ),
  },
  {
    headline: 'Long if you think higher. Short if you think lower.',
    subtext:
      "Think Nvidia's revenue beats expectations? Go long. Think it misses? Go short. You're trading against other users — prices are set by supply and demand.",
    bullets: [
      'Every long position has an offsetting short.',
      'The price reflects what the market collectively expects.',
    ],
    nextLabel: 'Next: When does it settle?',
    illustration: (
      <div className="flex items-center justify-center h-full gap-8">
        <div className="flex flex-col items-center gap-2">
          <div className="w-16 h-16 rounded-full bg-[#22c55e]/20 flex items-center justify-center text-3xl">
            <svg className="w-10 h-10 text-[#22c55e]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.306a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.281m5.94 2.28l-2.28 5.941" />
            </svg>
          </div>
          <span className="text-sm font-medium text-[#22c55e]">Long (Bull)</span>
        </div>
        <div className="text-2xl text-[#8b949e]">vs</div>
        <div className="flex flex-col items-center gap-2">
          <div className="w-16 h-16 rounded-full bg-[#ef4444]/20 flex items-center justify-center text-3xl">
            <svg className="w-10 h-10 text-[#ef4444]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6L9 12.75l4.286-4.286a11.948 11.948 0 014.306 6.43l.776 2.898m0 0l3.182-5.511m-3.182 5.51l-5.511-3.181" />
            </svg>
          </div>
          <span className="text-sm font-medium text-[#ef4444]">Short (Bear)</span>
        </div>
      </div>
    ),
  },
  {
    headline: 'Settles when the result is official',
    subtext:
      'Earnings filed. Final whistle blown. Trial data published. When the real-world outcome is confirmed, we use the official figure to calculate final payouts. Until then, trade in and out freely.',
    bullets: [
      'Settlement uses verifiable, public sources (filings, official results, press releases).',
      'You can exit your position anytime before settlement.',
    ],
    nextLabel: 'Next: How do payouts work?',
    illustration: (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="text-4xl">🏁</div>
        <div className="flex gap-6">
          <div className="flex flex-col items-center gap-1">
            <div className="w-10 h-10 rounded-lg bg-[#111111] flex items-center justify-center text-lg">📊</div>
            <span className="text-[10px] text-[#8b949e]">Earnings</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-10 h-10 rounded-lg bg-[#111111] flex items-center justify-center text-lg">⚽</div>
            <span className="text-[10px] text-[#8b949e]">Scores</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-10 h-10 rounded-lg bg-[#111111] flex items-center justify-center text-lg">🧬</div>
            <span className="text-[10px] text-[#8b949e]">Trials</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    headline: 'Your profit is linear. Your risk is capped.',
    subtext:
      'The closer the final value lands to your predicted direction, the more you earn — up to your max profit. Neither side can gain more than the full MIN-to-MAX range.',
    bullets: [
      'Longs gain as the metric rises toward MAX.',
      'Shorts gain as the metric falls toward MIN.',
    ],
    nextLabel: null, // Last slide
    illustration: (
      <div className="flex flex-col items-center justify-center h-full">
        <svg viewBox="0 0 300 180" className="w-full max-w-[280px]">
          {/* Axes */}
          <line x1="40" y1="150" x2="280" y2="150" stroke="#f59e0b" strokeWidth="1" />
          <line x1="40" y1="20" x2="40" y2="150" stroke="#f59e0b" strokeWidth="1" />
          {/* Labels */}
          <text x="40" y="168" fill="#8b949e" fontSize="10" textAnchor="middle">MIN</text>
          <text x="280" y="168" fill="#8b949e" fontSize="10" textAnchor="middle">MAX</text>
          <text x="15" y="85" fill="#8b949e" fontSize="10" textAnchor="middle">P&L</text>
          <text x="260" y="35" fill="#22c55e" fontSize="9">Cap</text>
          {/* Zero line */}
          <line x1="40" y1="85" x2="280" y2="85" stroke="#f59e0b" strokeWidth="0.5" strokeDasharray="4" />
          {/* Long line (green, goes up) */}
          <line x1="40" y1="150" x2="280" y2="20" stroke="#22c55e" strokeWidth="2" />
          {/* Short line (red, goes down) */}
          <line x1="40" y1="20" x2="280" y2="150" stroke="#ef4444" strokeWidth="2" />
          {/* Legend */}
          <circle cx="100" cy="12" r="4" fill="#22c55e" />
          <text x="110" y="16" fill="#22c55e" fontSize="10">Long</text>
          <circle cx="160" cy="12" r="4" fill="#ef4444" />
          <text x="170" y="16" fill="#ef4444" fontSize="10">Short</text>
        </svg>
      </div>
    ),
  },
];

export default function HowItWorksModal() {
  const { isOpen, slideIndex, close, setSlide, nextSlide } = useHowItWorksModal();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    if (isOpen) window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, close]);

  if (!isOpen) return null;

  const slide = slides[slideIndex];
  const isLast = slideIndex === slides.length - 1;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={close}
    >
      <div
        className="relative w-[440px] max-h-[560px] bg-[#0a0a0a] rounded-2xl border border-[#1a1a1a] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={close}
          className="absolute top-4 right-4 text-[#8b949e] hover:text-white transition-colors z-10"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Content */}
        <div className="flex-1 p-6 flex flex-col">
          {/* Headline */}
          <h2 className="text-2xl font-bold text-white mb-2">{slide.headline}</h2>
          <p className="text-sm text-[#8b949e] mb-4">{slide.subtext}</p>

          {/* Illustration */}
          <div className="flex-1 min-h-[180px] bg-[#000000] rounded-xl mb-4">
            {slide.illustration}
          </div>

          {/* Bullets */}
          <div className="space-y-2 mb-4">
            {slide.bullets.map((bullet, i) => (
              <div key={i} className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-[#22c55e] mt-1.5 shrink-0" />
                <span className="text-sm text-[#e6edf3]">{bullet}</span>
              </div>
            ))}
          </div>

          {/* Navigation button(s) */}
          {isLast ? (
            <div className="flex gap-3">
              <button className="flex-1 py-3 rounded-xl border border-[#1a1a1a] text-white font-semibold text-sm hover:bg-[#111111] transition-colors">
                Learn More
              </button>
              <button
                onClick={close}
                className="flex-1 py-3 rounded-xl bg-white text-black font-semibold text-sm hover:bg-gray-200 transition-colors"
              >
                Start Trading
              </button>
            </div>
          ) : (
            <button
              onClick={nextSlide}
              className="w-full py-3 rounded-xl bg-white text-black font-semibold text-sm hover:bg-gray-200 transition-colors"
            >
              {slide.nextLabel}
            </button>
          )}
        </div>

        {/* Progress dots */}
        <div className="flex justify-center gap-2 pb-4">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setSlide(i)}
              className={`w-2 h-2 rounded-full transition-colors ${
                i === slideIndex ? 'bg-white' : 'bg-[#f59e0b]'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

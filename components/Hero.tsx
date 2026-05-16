
import React from 'react';

interface HeroProps {
  isAdmin?: boolean;
  onEdit?: () => void;
  data: {
    name: string;
    title: string;
    heroHeadline: string;
    heroSubtext?: string;
    heroFontSize?: number;
    availabilityStatus: string;
    resumeUrl: string;
  }
}

/**
 * Auto-calculate a font size (in vw) based on the longest line length.
 * Longer lines → smaller font. Shorter lines → bigger font.
 * Range: 4vw (very long) → 9vw (very short)
 */
const autoFontSizeVw = (lines: string[]): number => {
  const longest = Math.max(...lines.map(l => l.length), 1);
  // Map character count to vw: 10 chars → 9vw, 40+ chars → 4vw
  const vw = Math.max(4, Math.min(9, 9 - ((longest - 10) / 30) * 5));
  return Math.round(vw * 10) / 10;
};

const Hero: React.FC<HeroProps> = ({ isAdmin, onEdit, data }) => {
  const rawLines = data.heroHeadline
    ? data.heroHeadline.split(/\n|\//).map(l => l.trim()).filter(Boolean)
    : ['Turning Data', 'Into Decisions', 'With Clarity'];

  const lines = rawLines.slice(0, 3);

  // Use manual override if set, otherwise auto-calculate
  const fontSizeVw = data.heroFontSize ?? autoFontSizeVw(lines);
  const fontSize = `clamp(1.5rem, ${fontSizeVw}vw, 8rem)`;

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 100;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
    }
  };

  return (
    <section className="relative min-h-[85vh] flex flex-col items-center justify-center pt-24 pb-20 px-6 overflow-x-hidden">
      {/* Background Decor */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl aspect-square bg-blue-600/5 rounded-full blur-[100px] pointer-events-none opacity-40"></div>

      {/* Admin edit button */}
      {isAdmin && onEdit && (
        <button
          onClick={onEdit}
          className="absolute top-28 right-6 z-20 flex items-center gap-2 px-4 py-2 glass border border-blue-500/30 text-blue-400 hover:text-white hover:bg-blue-600/20 rounded-full text-[9px] font-black uppercase tracking-widest transition-all shadow-xl"
          title="Edit Hero Text"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          Edit Hero
        </button>
      )}

      <div className="relative z-10 text-center w-full max-w-[100vw] mx-auto flex flex-col items-center px-4">

        {/* Availability Badge */}
        <div className="inline-flex items-center gap-2 px-5 py-2.5 mb-10 glass rounded-full border border-white/10 shadow-xl backdrop-blur-2xl animate-in slide-in-from-top duration-700">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-500"></span>
          </span>
          <span className="label-luxury text-blue-400 text-[8px] tracking-[0.4em] font-bold">{data.availabilityStatus}</span>
        </div>

        {/* Headline */}
        <h1 className="w-full flex flex-col mb-10 font-heading font-bold tracking-tighter text-white select-none gap-0">
          {lines.map((line, i) => (
            <span
              key={i}
              style={{ fontSize, lineHeight: 1.1 }}
              className={`pb-2 ${i === 1 ? 'text-gradient' : ''} transition-all duration-500 break-words`}
            >
              {line}
            </span>
          ))}
        </h1>

        <div className="max-w-xl space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
          <p className="text-sm md:text-lg text-gray-400 leading-relaxed font-light tracking-tight px-4 md:px-0 opacity-80">
            {data.heroSubtext ? (
              data.heroSubtext
            ) : (
              <>
                I am <span className="text-white font-medium">{data.name}</span>. {data.title}.
                I translate <span className="text-white font-medium italic underline decoration-blue-500/40 underline-offset-[8px] decoration-1">raw data</span> into dashboards, reporting systems, and practical business decisions.
              </>
            )}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full pt-4">
            <button
              onClick={() => scrollToSection('projects')}
              className="w-full sm:w-auto px-12 py-7 bg-white text-black text-[10px] font-black uppercase tracking-[0.4em] rounded-full hover:bg-blue-600 hover:text-white transition-all duration-300 shadow-xl active:scale-95"
            >
              View Analysis
            </button>
            <button
              onClick={() => scrollToSection('contact')}
              className="w-full sm:w-auto px-12 py-7 glass text-gray-400 text-[10px] font-black uppercase tracking-[0.4em] rounded-full hover:text-white transition-all border border-white/10 hover:border-white/20 active:scale-95"
            >
              Contact
            </button>
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-row items-center gap-4 opacity-20 hidden md:flex group cursor-pointer" onClick={() => scrollToSection('about')}>
        <div className="h-[1px] w-12 bg-gradient-to-r from-blue-500 via-white/50 to-transparent group-hover:w-16 transition-all duration-500"></div>
        <span className="text-[7px] font-black uppercase tracking-[0.5em] text-blue-400">Scroll Profile</span>
      </div>
    </section>
  );
};

export default Hero;

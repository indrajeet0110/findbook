import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * BrandLogo Component
 * Renders the official FindBooks logo image alongside the stylized FINDBOOKS text.
 * 
 * @param {string} size - 'xs' | 'sm' | 'md' | 'lg' | 'xl'
 * @param {string} theme - 'dark' (on light bg) | 'light' (on dark bg)
 * @param {boolean} showText - whether to show "FINDBOOKS" text (default true)
 * @param {string} badgeText - optional badge like "ADMIN", "FLEET"
 * @param {string} className - extra container classes
 * @param {string} to - route to navigate on click (defaults to '/')
 */
export default function BrandLogo({
  size = 'md',
  theme = 'dark',
  showText = true,
  badgeText = null,
  className = '',
  to = '/'
}) {
  const navigate = useNavigate();

  // Responsive image dimensions
  const imageSizes = {
    xs: 'w-6 h-6 sm:w-7 sm:h-7',
    sm: 'w-7 h-7 sm:w-8 sm:h-8',
    md: 'w-7.5 h-7.5 sm:w-9 sm:h-9 md:w-10 md:h-10',
    lg: 'w-10 h-10 sm:w-12 sm:h-12',
    xl: 'w-12 h-12 sm:w-16 sm:h-16'
  };

  // Typography dimensions
  const textSizes = {
    xs: 'text-xs font-black',
    sm: 'text-sm sm:text-base font-black',
    md: 'text-[15px] sm:text-lg md:text-xl font-black',
    lg: 'text-xl sm:text-2xl font-black',
    xl: 'text-2xl sm:text-3xl font-black'
  };

  const isLight = theme === 'light';

  return (
    <div
      onClick={() => to && navigate(to)}
      className={`inline-flex items-center gap-2 sm:gap-2.5 cursor-pointer select-none group transition-all duration-200 ${className}`}
      title="FindBooks — Buy, Resell, Discover"
    >
      {/* Logo Image */}
      <div className="shrink-0 flex items-center justify-center">
        <img
          src="/findbooks-logo.png"
          alt="FindBooks Logo"
          className={`${imageSizes[size] || imageSizes.md} object-contain rounded-xl shadow-xs transition-transform duration-200 group-hover:scale-105`}
          loading="eager"
        />
      </div>

      {/* Brand Text: FINDBOOKS */}
      {showText && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span
              className={`tracking-tight ${textSizes[size] || textSizes.md} ${
                isLight ? 'text-white' : 'text-[#0B393E]'
              }`}
            >
              FIND<span className="text-[#F39800]">BOOKS</span>
            </span>

            {badgeText && (
              <span
                className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded tracking-wider shrink-0 ${
                  badgeText === 'ADMIN'
                    ? 'bg-[#F39800]/20 text-[#F39800] border border-[#F39800]/40'
                    : badgeText === 'FLEET'
                    ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                    : 'bg-slate-200 text-slate-800'
                }`}
              >
                {badgeText}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}



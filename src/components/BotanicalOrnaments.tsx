import React, { useState } from 'react';

interface ImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  hideFallbackText?: boolean;
  imgDataProps?: Record<string, string | number>;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  priority = false,
  hideFallbackText = false,
  imgDataProps,
}: ImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#262626] via-[#1A1A1A] to-[#2F271E] text-[#F0ECE4] p-6 text-center ${className}`}
      >
        {!hideFallbackText && (
          <>
            <BotanicalLeafIcon className="w-7 h-7 text-[#C59D5F] mb-2" />
            <span className="font-display text-sm tracking-wide">{alt}</span>
          </>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      fetchPriority={priority ? 'high' : undefined}
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
      {...imgDataProps}
    />
  );
}

export function BotanicalLeafIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M16 4C11.5 9.2 9.5 14.5 11.2 20.5C12.3 24.1 14.4 26.8 16 28C17.6 26.8 19.7 24.1 20.8 20.5C22.5 14.5 20.5 9.2 16 4Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 8V28M16 14L12.5 11.5M16 18.5L19.8 15.8M16 22.5L12.8 20.2"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BotanicalDivider({
  tone = 'dark',
  className = '',
}: {
  tone?: 'dark' | 'light';
  className?: string;
}) {
  const lineColor = tone === 'light' ? 'bg-white/30' : 'bg-[#D8D3CA]';
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className={`h-px w-10 ${lineColor}`} />
      <svg viewBox="0 0 36 18" fill="none" className="w-8 h-4 text-[#C59D5F] shrink-0">
        <path
          d="M18 3C16.2 6.8 16.2 11.2 18 15C19.8 11.2 19.8 6.8 18 3Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M18 13C14.5 12.8 11.5 11 9.5 8C12.8 7.8 15.6 9.5 18 13Z"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path
          d="M18 13C21.5 12.8 24.5 11 26.5 8C23.2 7.8 20.4 9.5 18 13Z"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <circle cx="5.5" cy="9" r="1.1" fill="currentColor" />
        <circle cx="30.5" cy="9" r="1.1" fill="currentColor" />
      </svg>
      <span className={`h-px w-10 ${lineColor}`} />
    </div>
  );
}

interface HeadingLockupProps {
  script: string;
  title: string;
  tone?: 'dark' | 'light';
  isVisible?: boolean;
  align?: 'center' | 'left';
}

export function HeadingLockup({
  script,
  title,
  tone = 'dark',
  align = 'center',
}: HeadingLockupProps) {
  const titleColor = tone === 'light' ? 'text-white' : 'text-[#262626]';
  const alignClass = align === 'center' ? 'text-center items-center' : 'text-center lg:text-center items-center';

  return (
    <div className={`flex flex-col ${alignClass}`}>
      <span
        className="font-script text-[2.35rem] sm:text-[2.8rem] leading-none text-[#C59D5F] select-none"
      >
        {script}
      </span>
      <h2
        className={`font-display font-bold uppercase tracking-[0.14em] text-[1.95rem] sm:text-[2.4rem] leading-[1.08] -mt-2 ${titleColor}`}
      >
        {title}
      </h2>
      <div className="mt-4">
        <BotanicalDivider tone={tone} />
      </div>
    </div>
  );
}

export function HeroBottomNotch({ onScrollDown }: { onScrollDown: () => void }) {
  return (
    <div className="anim-notch-enter absolute bottom-0 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
      <div className="relative flex items-end justify-center w-[152px] h-[54px]">
        <svg
          viewBox="0 0 152 54"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full drop-shadow-[0_-4px_12px_rgba(0,0,0,0.12)]"
        >
          <path
            d="M0 54C28 54 42 42 54 24C62 11 68 4 76 4C84 4 90 11 98 24C110 42 124 54 152 54H0Z"
            fill="#FFFFFF"
          />
        </svg>
        <button
          type="button"
          onClick={onScrollDown}
          aria-label="Scroll down to Discover Our Story"
          className="relative z-10 flex items-center justify-center w-11 h-11 mb-0.5 text-[#262626] hover:text-[#C59D5F] transition-[color,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] active:translate-y-0.5 rounded-full"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="w-5 h-5 anim-chevron-idle"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export function FooterTopNotch({ onScrollTop }: { onScrollTop: () => void }) {
  return (
    <div className="absolute -top-[42px] left-1/2 -translate-x-1/2 z-20">
      <div className="relative flex items-center justify-center w-[136px] h-[44px]">
        <svg
          viewBox="0 0 136 44"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full"
        >
          <path
            d="M0 44C24 44 36 34 48 18C56 7 62 2 68 2C74 2 80 7 88 18C100 34 112 44 136 44H0Z"
            fill="#1A1A1A"
          />
        </svg>
        <button
          type="button"
          onClick={onScrollTop}
          aria-label="Back to Top"
          className="relative z-10 flex flex-col items-center justify-center w-11 h-11 pt-1 text-white hover:text-[#C59D5F] transition-[color,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] active:-translate-y-0.5 rounded-full"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="w-4 h-4"
          >
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </button>
      </div>
    </div>
  );
}

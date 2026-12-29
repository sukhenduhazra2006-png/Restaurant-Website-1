import React, { useEffect, useRef, useState } from 'react';
import { ROSA_IMAGES, TESTIMONIALS, type LocalizedStrings } from '../data/rosaContent';
import { useSectionScrollMotion } from '../utils/useSectionScrollMotion';
import { BotanicalDivider, HeadingLockup, ResilientImage } from './BotanicalOrnaments';

function useElementReveal<T extends HTMLElement>(threshold = 0.12) {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold, rootMargin: '80px 0px 80px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible };
}

function CharacterFadeParagraph({
  text,
  className = '',
  stepMs = 6,
}: {
  text: string;
  className?: string;
  stepMs?: number;
}) {
  const { ref, visible } = useElementReveal<HTMLParagraphElement>(0.15);
  const tokens = text.match(/\S+|\s+/g) ?? [];
  let runningIndex = 0;

  return (
    <p ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {tokens.map((token, tokenIdx) => {
          if (/^\s+$/.test(token)) {
            runningIndex += token.length;
            return <React.Fragment key={`ws-${tokenIdx}`}>{token}</React.Fragment>;
          }

          const chars = Array.from(token);
          const startOffset = runningIndex;
          runningIndex += chars.length;

          return (
            <span key={`word-${tokenIdx}`} className="inline-block whitespace-nowrap">
              {chars.map((char, charIdx) => {
                const delayMs = (startOffset + charIdx) * stepMs;
                return (
                  <span
                    key={`c-${startOffset + charIdx}`}
                    style={{
                      opacity: visible ? 1 : 0,
                      transitionDelay: visible ? `${delayMs}ms` : '0ms',
                    }}
                    className="char-fade-unit transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  >
                    {char}
                  </span>
                );
              })}
            </span>
          );
        })}
      </span>
    </p>
  );
}

const STORY_PAIR_MOTION = [
  { frameOx: -4, frameVx: 0, frameVy: 6, imgVx: 0, imgVy: 5, scaleRange: 0.015, fadeStagger: 0 },
  { frameOx: 4, frameVx: 0, frameVy: -6, imgVx: 0, imgVy: -5, scaleRange: 0.015, fadeStagger: 0.07 },
] as const;

export function StorySection({
  copy,
  onLearnMore,
}: {
  copy: LocalizedStrings;
  onLearnMore: () => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const textBlock = useElementReveal<HTMLDivElement>(0.15);
  const mediaBlock = useElementReveal<HTMLDivElement>(0.12);

  useSectionScrollMotion(sectionRef);

  return (
    <section
      ref={sectionRef}
      id="story"
      data-band-dark="false"
      className="relative overflow-x-clip bg-white py-[72px] lg:py-[112px] px-6 md:px-10"
    >
      <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-10 md:gap-8 lg:gap-12">
        {/* Left Column — 45% (5 cols) */}
        <div ref={textBlock.ref} className="lg:col-span-5 text-center px-1 sm:px-4">
          <HeadingLockup
            script={copy.storyScript}
            title={copy.storyTitle}
            tone="dark"
          />
          <CharacterFadeParagraph
            text="Born from a love for slow craft, seasonal Bengal harvests, and unhurried dining along Park Street, rosa brings together wood-fired cooking, natural sourdough fermentation, and single-origin coffee roasting under one warm roof."
            className="mt-6 text-[15px] leading-[1.85] text-[#555555] max-w-[44ch] mx-auto"
          />
          <div
            style={{ transitionDelay: textBlock.visible ? '300ms' : '0ms' }}
            className={`mt-7 transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              textBlock.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <button
              type="button"
              onClick={onLearnMore}
              className="rosa-underline-link min-h-[44px] inline-flex items-center text-[12px] font-semibold uppercase tracking-[0.18em] text-[#9F7839] hover:text-[#785723] transition-colors"
            >
              {copy.storyCta}
            </button>
          </div>
        </div>

        {/* Right Column — 55% (7 cols) Photo Pair with Minimal Editorial Framing */}
        <div
          ref={mediaBlock.ref}
          className="lg:col-span-7 group/gallery relative grid grid-cols-2 gap-3 sm:gap-4 p-4 sm:p-5 lg:p-6"
        >
          {/* Solid offset architectural slab (bottom-left behind photos) */}
          <span
            aria-hidden="true"
            data-visible={mediaBlock.visible ? 'true' : 'false'}
            data-scroll-vx="-4"
            data-scroll-vy="6"
            className="rosa-offset-slab rosa-scroll-motion pointer-events-none absolute top-[14%] bottom-0 left-0 right-[18%] z-0 bg-[#612B27]"
          />
          {/* Thin architectural wireframe plane (top-right behind photos) */}
          <span
            aria-hidden="true"
            data-visible={mediaBlock.visible ? 'true' : 'false'}
            data-scroll-vx="4"
            data-scroll-vy="-6"
            className="rosa-offset-wire rosa-scroll-motion pointer-events-none absolute top-0 right-0 left-[18%] bottom-[30%] z-0 border-[1.5px] border-[#612B27]/85"
          />

          {ROSA_IMAGES.storyPair.map((photo, index) => {
            const motion = STORY_PAIR_MOTION[index] ?? STORY_PAIR_MOTION[0];
            return (
              <div
                key={photo.src}
                data-scroll-ox={motion.frameOx}
                data-scroll-vx={motion.frameVx}
                data-scroll-vy={motion.frameVy}
                style={{ transitionDelay: mediaBlock.visible ? `${index * 60}ms` : '0ms' }}
                className={`reveal-photo rosa-scroll-motion rosa-editorial-photo ${
                  mediaBlock.visible ? 'is-visible' : ''
                } relative z-10 overflow-hidden aspect-[3/4] bg-[#1A1A1A]`}
              >
                <ResilientImage
                  src={photo.src}
                  alt={photo.alt}
                  className="rosa-photo-img rosa-scroll-motion-img w-full h-full"
                  imgDataProps={{
                    'data-scroll-vx': motion.imgVx,
                    'data-scroll-vy': motion.imgVy,
                    'data-scroll-scale': 1.04,
                    'data-scroll-scale-range': motion.scaleRange,
                    'data-scroll-fade': 'true',
                    'data-scroll-fade-stagger': motion.fadeStagger,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const CULINARY_PAIR_MOTION = [
  { frameOx: -4, frameVx: 0, frameVy: -6, imgVx: 0, imgVy: 5, scaleRange: 0.015, fadeStagger: 0 },
  { frameOx: 4, frameVx: 0, frameVy: 6, imgVx: 0, imgVy: -5, scaleRange: 0.015, fadeStagger: 0.07 },
] as const;

export function CulinarySection({
  copy,
  onOpenReservation,
  latestReservation,
}: {
  copy: LocalizedStrings;
  onOpenReservation: () => void;
  latestReservation: string | null;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const textBlock = useElementReveal<HTMLDivElement>(0.15);
  const mediaBlock = useElementReveal<HTMLDivElement>(0.12);

  useSectionScrollMotion(sectionRef);

  return (
    <section
      ref={sectionRef}
      id="reservations"
      data-band-dark="false"
      className="relative overflow-x-clip bg-white py-[72px] lg:py-[112px] px-6 md:px-10"
    >
      <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-10 md:gap-8 lg:gap-12">
        {/* Left Column — 45% (5 cols) */}
        <div ref={textBlock.ref} className="lg:col-span-5 text-center px-1 sm:px-4">
          <HeadingLockup
            script={copy.culinaryScript}
            title={copy.culinaryTitle}
            tone="dark"
          />
          <CharacterFadeParagraph
            text="We promise an intimate and relaxed dining experience that offers something different to local and foreign patrons, ensuring you enjoy a memorable food journey every time."
            className="mt-6 text-[15px] leading-[1.85] text-[#555555] max-w-[44ch] mx-auto"
          />
          <div
            style={{ transitionDelay: textBlock.visible ? '300ms' : '0ms' }}
            className={`mt-7 flex flex-col items-center gap-3 transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              textBlock.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <button
              type="button"
              onClick={onOpenReservation}
              className="rosa-underline-link min-h-[44px] inline-flex items-center text-[12px] font-semibold uppercase tracking-[0.18em] text-[#9F7839] hover:text-[#785723] transition-colors"
            >
              {copy.culinaryCta}
            </button>
            {latestReservation && (
              <p className="text-[12px] text-[#262626] bg-white/85 border border-[#C59D5F]/35 px-3.5 py-2 max-w-sm">
                {latestReservation}
              </p>
            )}
          </div>
        </div>

        {/* Right Column — 55% (7 cols) Photo Pair with Minimal Editorial Framing */}
        <div
          ref={mediaBlock.ref}
          className="lg:col-span-7 group/gallery relative grid grid-cols-2 gap-3 sm:gap-4 p-4 sm:p-5 lg:p-6"
        >
          <span
            aria-hidden="true"
            data-visible={mediaBlock.visible ? 'true' : 'false'}
            data-scroll-vx="-4"
            data-scroll-vy="-6"
            className="rosa-offset-slab rosa-scroll-motion pointer-events-none absolute top-[14%] bottom-0 left-0 right-[18%] z-0 bg-[#612B27]"
          />
          <span
            aria-hidden="true"
            data-visible={mediaBlock.visible ? 'true' : 'false'}
            data-scroll-vx="4"
            data-scroll-vy="6"
            className="rosa-offset-wire rosa-scroll-motion pointer-events-none absolute top-0 right-0 left-[18%] bottom-[30%] z-0 border-[1.5px] border-[#612B27]/85"
          />

          {ROSA_IMAGES.culinaryPair.map((photo, index) => {
            const motion = CULINARY_PAIR_MOTION[index] ?? CULINARY_PAIR_MOTION[0];
            return (
              <div
                key={photo.src}
                data-scroll-ox={motion.frameOx}
                data-scroll-vx={motion.frameVx}
                data-scroll-vy={motion.frameVy}
                style={{ transitionDelay: mediaBlock.visible ? `${index * 60}ms` : '0ms' }}
                className={`reveal-photo rosa-scroll-motion rosa-editorial-photo ${
                  mediaBlock.visible ? 'is-visible' : ''
                } relative z-10 overflow-hidden aspect-[3/4] bg-[#1A1A1A]`}
              >
                <ResilientImage
                  src={photo.src}
                  alt={photo.alt}
                  className="rosa-photo-img rosa-scroll-motion-img w-full h-full"
                  imgDataProps={{
                    'data-scroll-vx': motion.imgVx,
                    'data-scroll-vy': motion.imgVy,
                    'data-scroll-scale': 1.04,
                    'data-scroll-scale-range': motion.scaleRange,
                    'data-scroll-fade': 'true',
                    'data-scroll-fade-stagger': motion.fadeStagger,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const MENU_QUAD_MOTION = [
  { frameOx: -4, frameOy: -4, frameVy: -4, imgVx: 0, imgVy: -4, scaleRange: 0.015, fadeStagger: 0 },
  { frameOx: 4, frameOy: -4, frameVy: 4, imgVx: 0, imgVy: -4, scaleRange: 0.015, fadeStagger: 0.04 },
  { frameOx: -4, frameOy: 4, frameVy: -4, imgVx: 0, imgVy: 4, scaleRange: 0.015, fadeStagger: 0.08 },
  { frameOx: 4, frameOy: 4, frameVy: 4, imgVx: 0, imgVy: 4, scaleRange: 0.015, fadeStagger: 0.12 },
] as const;

export function MenuSection({
  copy,
  onOpenFullMenu,
}: {
  copy: LocalizedStrings;
  onOpenFullMenu: () => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const mediaBlock = useElementReveal<HTMLDivElement>(0.12);
  const textBlock = useElementReveal<HTMLDivElement>(0.15);

  useSectionScrollMotion(sectionRef);

  return (
    <section
      ref={sectionRef}
      id="menu"
      data-band-dark="false"
      className="relative overflow-x-clip bg-white py-[72px] lg:py-[80px] px-6 md:px-10"
    >
      <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-10 md:gap-8 lg:gap-12">
        {/* Left Column — 55% (7 cols) 2x2 Menu Grid with Minimal Editorial Framing */}
        <div
          ref={mediaBlock.ref}
          className="lg:col-span-7 group/gallery relative grid grid-cols-2 gap-3 sm:gap-4 p-4 sm:p-5 lg:p-6"
        >
          <span
            aria-hidden="true"
            data-visible={mediaBlock.visible ? 'true' : 'false'}
            data-scroll-vx="-4"
            data-scroll-vy="6"
            className="rosa-offset-slab rosa-scroll-motion pointer-events-none absolute top-[14%] bottom-0 left-0 right-[18%] z-0 bg-[#612B27]"
          />
          <span
            aria-hidden="true"
            data-visible={mediaBlock.visible ? 'true' : 'false'}
            data-scroll-vx="4"
            data-scroll-vy="-6"
            className="rosa-offset-wire rosa-scroll-motion pointer-events-none absolute top-0 right-0 left-[18%] bottom-[30%] z-0 border-[1.5px] border-[#612B27]/85"
          />

          {ROSA_IMAGES.menuGrid.map((dish, index) => {
            const motion = MENU_QUAD_MOTION[index] ?? MENU_QUAD_MOTION[0];
            return (
              <button
                key={dish.id}
                type="button"
                onClick={onOpenFullMenu}
                data-scroll-ox={motion.frameOx}
                data-scroll-oy={motion.frameOy}
                data-scroll-vy={motion.frameVy}
                style={{ transitionDelay: mediaBlock.visible ? `${index * 50}ms` : '0ms' }}
                aria-label={`View ${dish.title} in Full Menu`}
                className={`reveal-photo rosa-scroll-motion rosa-editorial-photo ${
                  mediaBlock.visible ? 'is-visible' : ''
                } group relative z-10 overflow-hidden aspect-square bg-[#1A1A1A] text-left`}
              >
                <ResilientImage
                  src={dish.src}
                  alt={dish.alt}
                  className="rosa-photo-img rosa-scroll-motion-img w-full h-full"
                  imgDataProps={{
                    'data-scroll-vx': motion.imgVx,
                    'data-scroll-vy': motion.imgVy,
                    'data-scroll-scale': 1.04,
                    'data-scroll-scale-range': motion.scaleRange,
                    'data-scroll-fade': 'true',
                    'data-scroll-fade-stagger': motion.fadeStagger,
                  }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100 transition-opacity duration-300"
                />
                <span className="absolute inset-x-0 bottom-0 p-3 sm:p-4 translate-y-0 opacity-100 md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-visible:translate-y-0 md:group-focus-visible:opacity-100 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                  <span className="block font-display font-semibold text-white text-[12px] sm:text-[15px] leading-snug">
                    {dish.title}
                  </span>
                  <span className="block text-[10px] sm:text-[12px] text-[#F0ECE4]/90 mt-0.5 hidden sm:block">
                    {dish.subtitle}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Column — 45% (5 cols) */}
        <div ref={textBlock.ref} className="lg:col-span-5 text-center px-1 sm:px-4">
          <HeadingLockup
            script={copy.menuScript}
            title={copy.menuTitle}
            tone="dark"
          />
          <CharacterFadeParagraph
            text="For those with pure food indulgence in mind, come next door and sate your desires with our ever-changing internationally and seasonally inspired small plates. We love food — lots of different food — just like you."
            className="mt-6 text-[15px] leading-[1.85] text-[#555555] max-w-[44ch] mx-auto"
          />
          <div
            style={{ transitionDelay: textBlock.visible ? '300ms' : '0ms' }}
            className={`mt-7 transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              textBlock.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <button
              type="button"
              onClick={onOpenFullMenu}
              className="rosa-underline-link min-h-[44px] inline-flex items-center text-[12px] font-semibold uppercase tracking-[0.18em] text-[#9F7839] hover:text-[#785723] transition-colors"
            >
              {copy.menuCta}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function TestimonialCard({
  item,
}: {
  item: (typeof TESTIMONIALS)[number];
}) {
  return (
    <article
      className="relative overflow-hidden bg-white border border-[#E2DBD0] w-[84%] sm:w-[72%] shrink-0 snap-center md:w-auto md:shrink touch-manipulation p-7 sm:p-8 flex flex-col justify-between"
    >
      <blockquote className="relative z-10 text-[15px] leading-[1.8] text-[#555555] italic font-display">
        &ldquo;{item.quote}&rdquo;
      </blockquote>
      <footer className="relative z-10 mt-6 pt-4 border-t border-[#F1EDE4] text-[12px] tracking-[0.06em] text-[#262626]">
        <span className="font-semibold">{item.author}</span>
        <span aria-hidden="true" className="mx-2 text-[#C59D5F]">
          ·
        </span>
        <span className="text-[#555555]">{item.role}</span>
      </footer>
    </article>
  );
}

export function TestimonialsSection() {
  const trackBlock = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const handleTrackScroll = () => {
    const track = trackBlock.current;
    if (!track) return;
    const cards = Array.from(track.querySelectorAll<HTMLElement>('article'));
    if (cards.length === 0) return;

    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIndex = 0;
    let closestDistance = Infinity;

    cards.forEach((card, idx) => {
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const distance = Math.abs(cardCenter - trackCenter);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = idx;
      }
    });

    setActiveSlide(closestIndex);
  };

  const scrollToSlide = (index: number) => {
    const track = trackBlock.current;
    if (!track) return;
    const cards = track.querySelectorAll<HTMLElement>('article');
    const target = cards[index];
    if (target) {
      const left = target.offsetLeft - (track.clientWidth - target.offsetWidth) / 2;
      track.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
      setActiveSlide(index);
    }
  };

  return (
    <section
      id="testimonials"
      data-band-dark="false"
      className="relative overflow-x-clip bg-[#EFEAE0] py-[72px] lg:py-[96px] px-6 md:px-10 border-t border-[#DFD8CA]"
    >
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center mb-12">
          <HeadingLockup
            script="Words from"
            title="OUR GUESTS"
            tone="dark"
          />
        </div>

        <div
          ref={trackBlock}
          onScroll={handleTrackScroll}
          className="flex md:grid md:grid-cols-3 gap-4 md:gap-6 lg:gap-8 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-pl-6 pb-3 md:pb-0 -mx-6 px-6 md:mx-0 md:px-0 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TESTIMONIALS.map((item) => (
            <TestimonialCard key={item.id} item={item} />
          ))}
        </div>

        {/* Mobile swipe progress indicators */}
        <div
          className="mt-5 flex md:hidden items-center justify-center gap-2.5"
          aria-label="Testimonial slide controls"
        >
          {TESTIMONIALS.map((item, index) => {
            const isActive = activeSlide === index;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSlide(index)}
                aria-label={`View testimonial ${index + 1} from ${item.author}`}
                aria-current={isActive ? 'true' : undefined}
                className="flex items-center justify-center min-w-[28px] min-h-[28px]"
              >
                <span
                  className={`block h-[2.5px] transition-[width,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive ? 'w-6 bg-[#C59D5F]' : 'w-2.5 bg-[#C59D5F]/35'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Images } from 'lucide-react';

export interface GallerySlide {
  id: string;
  src: string;
  alt: string;
}

export function GalleryCarousel({
  items,
  eyebrow,
  title,
  viewAllLabel,
  galleryPath,
}: {
  items: GallerySlide[];
  eyebrow: string;
  title: string;
  viewAllLabel: string;
  galleryPath: string;
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = items.length;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % count);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;

  const prevSlide = () => setActive((prev) => (prev - 1 + count) % count);
  const nextSlide = () => setActive((prev) => (prev + 1) % count);

  const getOffset = (idx: number) => {
    let diff = idx - active;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  return (
    <section className="container overflow-hidden py-16 sm:py-20">
      {/* Centered Header + Right "View all" link */}
      <div className="relative mb-10 flex flex-col items-center text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-goldAccent-700">
          {eyebrow}
        </p>
        <h2 className="mt-1.5 inline-flex items-center justify-center gap-3 font-serif text-3xl font-bold text-emeraldHeritage-800 sm:text-4xl">
          <Images className="h-7 w-7 text-goldAccent-600 sm:h-8 sm:w-8" />
          <span>{title}</span>
        </h2>

        <Link
          to={galleryPath}
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-ink-muted transition-colors hover:text-emeraldHeritage-800 md:absolute md:right-0 md:top-1/2 md:mt-0 md:-translate-y-1/2"
        >
          <span>{viewAllLabel}</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      {/* 3D Coverflow Stage */}
      <div
        className="relative mx-auto max-w-5xl select-none"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="relative flex h-[240px] items-center justify-center sm:h-[340px] md:h-[400px]">
          {items.map((item, idx) => {
            const offset = getOffset(idx);
            const isCenter = offset === 0;
            const isPrev = offset === -1;
            const isNext = offset === 1;
            const isVisible = isCenter || isPrev || isNext;

            let transformStyle = 'translateX(0) scale(0.65)';
            if (isCenter) {
              transformStyle = 'perspective(1100px) translateX(0%) scale(1) rotateY(0deg)';
            } else if (isPrev) {
              transformStyle =
                'perspective(1100px) translateX(-58%) scale(0.82) rotateY(18deg)';
            } else if (isNext) {
              transformStyle =
                'perspective(1100px) translateX(58%) scale(0.82) rotateY(-18deg)';
            }

            return (
              <div
                key={item.id}
                style={{ transform: transformStyle }}
                onClick={() => {
                  if (isPrev) prevSlide();
                  else if (isNext) nextSlide();
                }}
                className={`absolute w-[74%] max-w-[580px] overflow-hidden rounded-2xl border transition-all duration-500 ease-out sm:w-[64%] ${
                  isCenter
                    ? 'z-20 cursor-pointer border-goldAccent-400/50 shadow-2xl opacity-100'
                    : isVisible
                    ? 'z-10 cursor-pointer border-sand-300/80 shadow-heritage opacity-85 hover:opacity-100'
                    : 'pointer-events-none z-0 opacity-0'
                }`}
              >
                {isCenter ? (
                  <Link to={galleryPath} className="block aspect-[16/10] w-full">
                    <img
                      src={item.src}
                      alt={item.alt}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </Link>
                ) : (
                  <div className="aspect-[16/10] w-full">
                    <img
                      src={item.src}
                      alt={item.alt}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>
            );
          })}

          {count > 1 && (
            <>
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous slide"
                className="absolute left-1 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-sand-300 bg-white/90 text-emeraldHeritage-800 shadow-card backdrop-blur-sm transition hover:border-goldAccent-400 hover:bg-white sm:left-3"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next slide"
                className="absolute right-1 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-sand-300 bg-white/90 text-emeraldHeritage-800 shadow-card backdrop-blur-sm transition hover:border-goldAccent-400 hover:bg-white sm:right-3"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {/* Dot indicators */}
        {count > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            {items.map((item, idx) => {
              const isCurrent = idx === active;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActive(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    isCurrent
                      ? 'w-7 bg-emeraldHeritage-800'
                      : 'w-2.5 bg-sand-300 hover:bg-goldAccent-400'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

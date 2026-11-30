import { useEffect, useState, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Microscope, Pause, Pill, Play, Syringe } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HOME_RESEARCH_SLIDES } from '../../lib/constants';
import { useUiText } from '../../hooks/useUiText';
import { ResearchArea } from '../../types';
import ImageWithFallback from '../ImageWithFallback';
import { Tr } from '../Tr';

const rotationInterval = 6000;
const icons = { [ResearchArea.Vaccines]: Syringe, [ResearchArea.Pharmaceutical]: Pill, [ResearchArea.Diagnostics]: Microscope };

export function ResearchShowcase() {
  const text = useUiText();
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [focusedPlayback, setFocusedPlayback] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const current = HOME_RESEARCH_SLIDES[index];
  const canRotate = !reducedMotion && !paused && !hovering && (!focusWithin || focusedPlayback) && pageVisible;

  useEffect(() => {
    const update = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  useEffect(() => {
    if (!canRotate) return;
    const timeout = window.setTimeout(() => setIndex(value => (value + 1) % HOME_RESEARCH_SLIDES.length), rotationInterval);
    return () => window.clearTimeout(timeout);
  }, [canRotate, index]);

  const showSlide = (next: number) => {
    setIndex((next + HOME_RESEARCH_SLIDES.length) % HOME_RESEARCH_SLIDES.length);
    setPaused(true);
    setFocusedPlayback(false);
  };

  const handleControlKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); showSlide(index + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); showSlide(index - 1); }
    if (event.key === 'Home') { event.preventDefault(); showSlide(0); }
    if (event.key === 'End') { event.preventDefault(); showSlide(HOME_RESEARCH_SLIDES.length - 1); }
  };

  return <section aria-label={text('Research focus areas')} aria-roledescription="carousel" className="relative isolate flex min-h-[640px] flex-col overflow-hidden bg-ug-navy text-white sm:min-h-[620px] lg:min-h-[680px]"
    onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}
    onFocusCapture={() => { setFocusWithin(true); setFocusedPlayback(false); }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocusWithin(false); }}>
    <div className="pointer-events-none absolute inset-0 lg:left-[28%] lg:[mask-image:linear-gradient(90deg,transparent,black_18%)]" aria-hidden="true">
      {HOME_RESEARCH_SLIDES.map((slide, slideIndex) => <motion.div key={slide.id} initial={false} animate={{ opacity: slideIndex === index ? 1 : 0, scale: reducedMotion ? 1 : slideIndex === index ? 1.035 : 1 }} transition={{ duration: reducedMotion ? 0 : 0.9, ease: 'easeInOut' }} className="absolute inset-0">
        <ImageWithFallback src={slide.image} width={slide.width} height={slide.height} alt="" loading="eager" fetchPriority={slideIndex === 0 ? 'high' : 'low'} style={{ objectPosition: slide.imagePosition }} className="h-full w-full object-cover" />
      </motion.div>)}
    </div>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101438] via-[#101438]/85 to-[#101438]/20 lg:bg-gradient-to-r lg:from-[#101438] lg:via-[#101438]/85 lg:to-[#101438]/10" />

    <div className="relative mx-auto flex w-full max-w-7xl flex-1 items-end px-4 pb-8 pt-40 sm:px-6 sm:pb-10 sm:pt-20 lg:items-center lg:px-8 lg:py-20">
      <div className="w-full max-w-2xl">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-white/85">University of Ghana <span aria-hidden="true">·</span> IAST</p>
        <div aria-live={canRotate ? 'off' : 'polite'} aria-atomic="true">
          <motion.div key={current.id} initial={reducedMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.45 }}>
            <h1 className="min-h-[1.15em] break-words text-[clamp(2rem,5.5vw,4.5rem)] font-bold leading-[1.05] tracking-tight text-white"><Tr text={current.title} /></h1>
            <p className="mt-4 min-h-14 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg"><Tr text={current.description} /></p>
          </motion.div>
        </div>
        <Link to={`/projects?track=${encodeURIComponent(current.area)}`} className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-ug-teal px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-ug-navy sm:w-auto"><Tr text="Explore The Pipeline" /><ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
    </div>

    <div className="relative border-t border-white/15 bg-[#101438]/85">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:gap-6 lg:px-8">
        <div role="group" aria-label={text('Choose a research focus')} className="grid min-w-0 flex-1 grid-cols-3 gap-2 sm:gap-3">
          {HOME_RESEARCH_SLIDES.map((slide, slideIndex) => {
            const Icon = icons[slide.area];
            return <button type="button" key={slide.id} aria-pressed={index === slideIndex} onClick={() => showSlide(slideIndex)} onKeyDown={handleControlKey} className={`flex min-h-14 min-w-0 items-center justify-center gap-2 rounded-xl border px-2 py-2 text-center text-xs font-semibold text-white transition-colors sm:px-3 sm:text-sm ${index === slideIndex ? 'border-white/70 bg-white/15' : 'border-white/15 bg-white/5 hover:bg-white/10'}`}><Icon size={18} aria-hidden="true" className="hidden shrink-0 sm:block" /><span className="sm:hidden"><Tr text={slide.shortTitle} /></span><span className="hidden sm:inline"><Tr text={slide.title} /></span></button>;
          })}
        </div>
        <div className="flex shrink-0 items-center justify-between gap-3 lg:justify-end">
          <span aria-hidden="true" className="whitespace-nowrap text-xs font-medium tracking-wider text-white/80">{String(index + 1).padStart(2, '0')} / {String(HOME_RESEARCH_SLIDES.length).padStart(2, '0')}</span>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => showSlide(index - 1)} onKeyDown={handleControlKey} aria-label={text('Previous slide')} className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/25 text-white hover:bg-white/10"><ArrowLeft size={19} aria-hidden="true" /></button>
            <button type="button" onClick={() => showSlide(index + 1)} onKeyDown={handleControlKey} aria-label={text('Next slide')} className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/25 text-white hover:bg-white/10"><ArrowRight size={19} aria-hidden="true" /></button>
            <button type="button" disabled={Boolean(reducedMotion)} aria-pressed={paused || Boolean(reducedMotion)} aria-label={text(reducedMotion ? 'Motion reduced' : paused ? 'Resume slideshow' : 'Pause slideshow')} title={text(reducedMotion ? 'Motion reduced' : paused ? 'Resume slideshow' : 'Pause slideshow')} onClick={() => { if (paused) setFocusedPlayback(true); setPaused(!paused); }} className="ml-1 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-white/25 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-70">{paused || reducedMotion ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}<span className="sr-only sm:not-sr-only">{text(reducedMotion ? 'Motion reduced' : paused ? 'Resume slideshow' : 'Pause slideshow')}</span></button>
          </div>
        </div>
      </div>
    </div>
  </section>;
}

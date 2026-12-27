/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDownRight, ArrowRight, ArrowUp, Instagram } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { PortfolioCard3D } from './components/PortfolioCard3D';
import { ServiceCard3D } from './components/ServiceCard3D';
import { LightboxModal } from './components/LightboxModal';
import { InstagramSection } from './components/InstagramSection';
import { ContactSection } from './components/ContactSection';
import { ViewportGate } from './components/ViewportGate';
import { DEFAULT_STUDIO_DATA } from './data/defaultStudio';
import { cleanInstagramUrl } from './lib/storage';
import type {
  PortfolioCategory,
  PortfolioProject,
  StudioService,
} from './types/studio';

// Lazy-load Three.js 3D scenes for faster initial load
const HeroScene = lazy(() =>
  import('./components/three/HeroScene').then((m) => ({ default: m.HeroScene }))
);
const EditingSuiteScene = lazy(() =>
  import('./components/three/EditingSuiteScene').then((m) => ({
    default: m.EditingSuiteScene,
  }))
);

gsap.registerPlugin(ScrollTrigger);

const SECTION_IDS = ['home', 'about', 'services', 'portfolio', 'contact'];

export default function App() {
  const studio = DEFAULT_STUDIO_DATA;
  const [activeSection, setActiveSection] = useState('home');
  const [lightboxProject, setLightboxProject] = useState<PortfolioProject | null>(null);
  const [preselectedService, setPreselectedService] = useState<{
    category: PortfolioCategory;
    nonce: number;
  } | null>(null);
  const [introPhase, setIntroPhase] = useState<'shown' | 'fading' | 'done'>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'done'
      : 'shown'
  );

  const pageRef = useRef<HTMLDivElement>(null);
  const scrollBarRef = useRef<HTMLDivElement>(null);

  // Brief non-blocking editorial curtain reveal with smooth fade-out
  useEffect(() => {
    if (introPhase === 'done') return;
    const fadeTimer = window.setTimeout(() => setIntroPhase('fading'), 220);
    const doneTimer = window.setTimeout(() => setIntroPhase('done'), 560);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  // Quietly prefetch below-the-fold EditingSuiteScene JS chunk once Hero has launched
  useEffect(() => {
    const t = window.setTimeout(() => {
      import('./components/three/EditingSuiteScene').catch(() => {
        // Prefetch is optional; ViewportGate will retry on scroll.
      });
    }, 900);
    return () => window.clearTimeout(t);
  }, []);

  // Compositor-only top scroll progress hairline + bottom-of-page scroll-spy fallback
  useEffect(() => {
    let rafId: number | null = null;
    const update = () => {
      rafId = null;
      const max = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const ratio = Math.min(Math.max(window.scrollY / max, 0), 1);
      if (scrollBarRef.current) {
        scrollBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      if (ratio >= 0.97) {
        setActiveSection((prev) => (prev === 'contact' ? prev : 'contact'));
      }
    };
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  // Scroll-spy for active navigation underline
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-32% 0px -48% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  // GSAP ScrollTrigger reveals (compositor-only transform + opacity)
  useEffect(() => {
    if (!pageRef.current) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const revealEls = gsap.utils.toArray<HTMLElement>('.reveal-up');
      revealEls.forEach((el) => {
        gsap.fromTo(
          el,
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.72,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              once: true,
            },
          }
        );
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  // Keep ScrollTrigger measurements accurate after lazy scenes mount
  useEffect(() => {
    const id = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);
    return () => window.clearTimeout(id);
  }, [studio.projects.length]);

  const handleNavigate = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveSection(sectionId);
    }
  };

  const handleServiceEnquire = (service: StudioService) => {
    setPreselectedService((prev) => ({
      category: service.category,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    handleNavigate('contact');
  };

  const handleCategoryEnquire = (category: PortfolioCategory) => {
    setPreselectedService((prev) => ({
      category,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    handleNavigate('contact');
  };

  const portfolioProjects = useMemo(
    () =>
      [...studio.projects].sort(
        (a, b) => Number(b.featured) - Number(a.featured)
      ),
    [studio.projects]
  );

  const igProfileUrl = cleanInstagramUrl(studio.settings.instagramUrl);

  const marqueeItems = [
    'Photo Editing',
    'Video Editing',
    'Cinematic Reels',
    'Color Grading',
    'Birthday Edits',
    'Anniversary Films',
    'YouTube Editing',
    'Sound Design',
  ];

  return (
    <div ref={pageRef} className="min-h-screen bg-[#050505] text-[#F5F5F5] relative">
      {/* Subtle champagne scroll progress hairline (compositor-only transform via ref) */}
      <div
        ref={scrollBarRef}
        className="pointer-events-none fixed top-0 inset-x-0 h-[1.5px] z-50 origin-left bg-[#C5A46D]"
        style={{ transform: 'scaleX(0)' }}
        aria-hidden="true"
      />

      {/* Short, elegant non-blocking loading transition with smooth fade-out */}
      {introPhase !== 'done' && (
        <div
          className={`kv-curtain fixed inset-0 z-50 bg-[#050505] flex flex-col items-center justify-center pointer-events-none ${
            introPhase === 'fading' ? 'opacity-0 invisible' : 'opacity-100 visible'
          }`}
          aria-hidden="true"
        >
          <span className="font-display-serif text-2xl sm:text-3xl font-semibold tracking-[0.28em] uppercase text-[#F5F5F5]">
            {studio.settings.brandName}
          </span>
          <div className="mt-5 w-44 h-[1px] bg-[#C5A46D] curtain-line-anim" />
        </div>
      )}

      {/* 3-Zone Navigation Bar */}
      <Navbar
        brandName={studio.settings.brandName}
        activeSection={activeSection}
        onNavigate={handleNavigate}
      />

      <main>
        {/* 1. IMMERSIVE 3D HERO */}
        <section
          id="home"
          aria-label="Kuntal Visuals Hero"
          className="relative min-h-[100svh] w-full flex items-center overflow-hidden bg-[#050505]"
        >
          {/* Full-bleed WebGL 3D Aperture & Prism Sculpture */}
          <div className="absolute inset-0 z-0">
            <Suspense
              fallback={
                <div
                  className="w-full h-full bg-[#050505]"
                  style={{
                    background:
                      'radial-gradient(circle at 68% 48%, rgba(197,164,109,0.16) 0%, rgba(5,5,5,1) 62%)',
                  }}
                />
              }
            >
              <HeroScene />
            </Suspense>
          </div>

          {/* Measured left-side gradient scrim for WCAG AA contrast without hiding the 3D sculpture */}
          <div
            className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#050505]/92 via-[#050505]/52 to-transparent md:via-[#050505]/36"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 z-10 bg-gradient-to-t from-[#050505] to-transparent"
            aria-hidden="true"
          />

          <div className="relative z-20 max-w-7xl mx-auto w-full px-5 sm:px-8 pt-28 pb-20 md:py-24">
            <div className="max-w-xl lg:max-w-2xl">
              <p className="text-xs tracking-[0.26em] uppercase text-[#C5A46D] mb-6">
                {studio.settings.tagline}
              </p>

              <h1 className="font-display-serif font-semibold text-[#F5F5F5] leading-[0.98] tracking-[-0.01em] text-[clamp(3rem,6.8vw,5.6rem)] text-balance">
                We Create.
                <br />
                <span className="italic font-medium text-[#D7BE91]">
                  You Remember.
                </span>
              </h1>

              <p className="mt-7 text-base sm:text-lg leading-relaxed text-[#F5F5F5]/80 max-w-lg">
                Transforming ordinary moments into extraordinary visual experiences.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => handleNavigate('portfolio')}
                  className="inline-flex items-center gap-2.5 px-7 py-4 text-xs font-semibold tracking-[0.16em] uppercase bg-[#C5A46D] hover:bg-[#D7BE91] text-[#050505] rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Explore Our Work
                  <ArrowDownRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleNavigate('contact')}
                  className="inline-flex items-center gap-2.5 px-7 py-4 text-xs font-semibold tracking-[0.16em] uppercase bg-[#101010]/90 hover:bg-[#1B1B1B] border border-white/25 hover:border-[#C5A46D] text-[#F5F5F5] rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Start a Project
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Clickable scroll indicator */}
          <button
            type="button"
            onClick={() => handleNavigate('about')}
            className="hidden sm:inline-flex items-center gap-3 absolute bottom-8 right-8 z-20 text-[11px] tracking-[0.2em] uppercase text-[#A3A3A8] hover:text-[#C5A46D] transition-colors cursor-pointer group"
          >
            <span>Scroll to Explore</span>
            <span className="w-10 h-[1px] bg-[#C5A46D]/60 group-hover:w-14 group-hover:bg-[#C5A46D] transition-all duration-200" />
          </button>
        </section>

        {/* Subtle Editorial Marquee Divider */}
        <div
          className="border-y border-white/10 bg-[#0A0A0C] overflow-hidden py-4"
          aria-hidden="true"
        >
          <div className="marquee-track">
            {[...marqueeItems, ...marqueeItems, ...marqueeItems, ...marqueeItems].map(
              (item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="inline-flex items-center gap-6 px-6 text-xs tracking-[0.22em] uppercase text-[#A3A3A8] whitespace-nowrap"
                >
                  <span>{item}</span>
                  <span className="w-1 h-1 rounded-full bg-[#C5A46D]/70" />
                </span>
              )
            )}
          </div>
        </div>

        {/* 2. ABOUT + INTERACTIVE 3D EDITING & COLOR GRADING SUITE */}
        <section
          id="about"
          aria-labelledby="about-heading"
          className="py-24 sm:py-32 px-5 sm:px-8 bg-[#050505]"
        >
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-end mb-14 reveal-up">
              <div className="lg:col-span-7">
                <p className="text-xs tracking-[0.22em] uppercase text-[#C5A46D]">
                  About the Editor
                </p>
                <h2
                  id="about-heading"
                  className="font-display-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#F5F5F5] mt-4 leading-[1.06] text-balance"
                >
                  Precision behind every cut, transition, and color grade.
                </h2>
              </div>
              <div className="lg:col-span-5">
                <p className="text-sm sm:text-base text-[#A3A3A8] leading-relaxed">
                  Kuntal Visuals is a dedicated photo and video editing studio focused on post-production craft. From your raw photographs and footage, every timeline is sculpted with intentional pacing, balanced color harmony, and crisp sound finishing.
                </p>
              </div>
            </div>

            {/* Interactive 3D Composite Color Grading & Editing Console (lazy-mounted on scroll) */}
            <div className="reveal-up">
              <ViewportGate
                rootMargin="900px 0px"
                fallback={
                  <div className="w-full h-[460px] md:h-[580px] rounded-2xl border border-white/10 bg-[#0A0A0C] flex items-center justify-center text-xs tracking-[0.18em] uppercase text-[#A3A3A8]">
                    Interactive 3D Editing Suite
                  </div>
                }
              >
                <Suspense
                  fallback={
                    <div className="w-full h-[460px] md:h-[580px] rounded-2xl border border-white/10 bg-[#0A0A0C] flex items-center justify-center text-xs tracking-[0.18em] uppercase text-[#A3A3A8]">
                      Loading 3D Editing Suite...
                    </div>
                  }
                >
                  <EditingSuiteScene />
                </Suspense>
              </ViewportGate>
            </div>

            {/* Three quiet craft pillars directly beneath the editing suite */}
            <div className="mt-14 pt-10 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-10 reveal-up">
              <div>
                <p className="font-tabular text-xs text-[#C5A46D]">01</p>
                <h3 className="font-display-serif text-2xl font-semibold text-[#F5F5F5] mt-2">
                  Color Grading &amp; Retouching
                </h3>
                <p className="text-sm text-[#A3A3A8] leading-relaxed mt-2.5">
                  Refined contrast, natural skin tones, tonal sculpting, and cohesive filmic palettes crafted individually for every frame.
                </p>
              </div>
              <div>
                <p className="font-tabular text-xs text-[#C5A46D]">02</p>
                <h3 className="font-display-serif text-2xl font-semibold text-[#F5F5F5] mt-2">
                  Timeline Rhythm &amp; Pacing
                </h3>
                <p className="text-sm text-[#A3A3A8] leading-relaxed mt-2.5">
                  Clean edit architecture that aligns visual cuts, speed ramps, and audio cues with effortless emotional flow.
                </p>
              </div>
              <div>
                <p className="font-tabular text-xs text-[#C5A46D]">03</p>
                <h3 className="font-display-serif text-2xl font-semibold text-[#F5F5F5] mt-2">
                  Seamless Motion Finishing
                </h3>
                <p className="text-sm text-[#A3A3A8] leading-relaxed mt-2.5">
                  Polished transitions, clean title typography, and crisp audio mastering — delivered ready for social, YouTube, or keepsakes.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. SERVICES SECTION */}
        <section
          id="services"
          aria-labelledby="services-heading"
          className="py-24 sm:py-32 px-5 sm:px-8 border-t border-white/10 bg-[#080809]"
        >
          <div className="max-w-7xl mx-auto">
            <div className="max-w-2xl mb-14 reveal-up">
              <p className="text-xs tracking-[0.22em] uppercase text-[#C5A46D]">
                Capabilities
              </p>
              <h2
                id="services-heading"
                className="font-display-serif text-4xl sm:text-5xl font-semibold text-[#F5F5F5] mt-4 leading-[1.08] text-balance"
              >
                Tailored post-production for stills, reels, and film.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 reveal-up">
              {studio.services.map((service, idx) => (
                <ServiceCard3D
                  key={service.id}
                  service={service}
                  index={idx}
                  onEnquire={handleServiceEnquire}
                />
              ))}

              {/* Sixth quiet editorial commission card to balance 3x2 grid cleanly */}
              <div className="rounded-xl border border-dashed border-[#C5A46D]/35 bg-[#101010]/60 p-7 sm:p-8 flex flex-col justify-between">
                <div>
                  <p className="text-xs tracking-[0.18em] uppercase text-[#C5A46D]">
                    Custom Brief
                  </p>
                  <h3 className="font-display-serif text-2xl sm:text-[26px] font-semibold text-[#F5F5F5] mt-5 leading-snug">
                    Have a unique visual project in mind?
                  </h3>
                  <p className="text-sm leading-relaxed text-[#A3A3A8] mt-3">
                    Share your concept and footage requirements for a bespoke editing scope and timeline.
                  </p>
                </div>
                <div className="mt-8 pt-5 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => handleNavigate('contact')}
                    className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#F5F5F5] hover:text-[#C5A46D] transition-colors cursor-pointer"
                  >
                    Discuss Your Vision
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. INTERACTIVE 3D PORTFOLIO */}
        <section
          id="portfolio"
          aria-labelledby="portfolio-heading"
          className="py-24 sm:py-32 px-5 sm:px-8 border-t border-white/10 bg-[#050505]"
        >
          <div className="max-w-7xl mx-auto">
            <div className="max-w-xl mb-10 reveal-up">
              <p className="text-xs tracking-[0.22em] uppercase text-[#C5A46D]">
                Selected Work
              </p>
              <h2
                id="portfolio-heading"
                className="font-display-serif text-4xl sm:text-5xl font-semibold text-[#F5F5F5] mt-4 leading-[1.08]"
              >
                Portfolio
              </h2>
              <p className="text-sm sm:text-base text-[#A3A3A8] mt-3">
                Curated visual storytelling — one focused frame per project. Select any piece to inspect it full screen.
              </p>
            </div>

            {/* Portfolio Cards Grid (One Image Per Project) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 reveal-up">
              {portfolioProjects.map((project, idx) => (
                <PortfolioCard3D
                  key={project.id}
                  project={project}
                  index={idx}
                  featuredLayout={
                    portfolioProjects.length === 1 || (idx === 0 && project.featured)
                  }
                  onSelect={setLightboxProject}
                />
              ))}
            </div>
          </div>
        </section>

        {/* 5. INSTAGRAM SHOWCASE */}
        <InstagramSection
          instagramUrl={studio.settings.instagramUrl}
          highlights={studio.settings.instagramHighlights}
        />

        {/* 6. CONTACT EXPERIENCE */}
        <ContactSection
          services={studio.services}
          settings={studio.settings}
          preselectedService={preselectedService}
        />
      </main>

      {/* Minimal Editorial Footer */}
      <footer className="border-t border-white/10 bg-[#050505] py-10 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display-serif text-lg font-semibold tracking-[0.2em] uppercase text-[#F5F5F5]">
              {studio.settings.brandName}
            </p>
            <p className="text-xs text-[#A3A3A8] mt-1">
              {studio.settings.tagline} · © {new Date().getFullYear()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs tracking-[0.12em] uppercase text-[#A3A3A8]">
            <a
              href={igProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[#C5A46D] transition-colors"
            >
              <Instagram className="w-3.5 h-3.5" />
              Instagram
            </a>
            <button
              type="button"
              onClick={() => handleNavigate('portfolio')}
              className="hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Portfolio
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('contact')}
              className="hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="inline-flex items-center gap-1 hover:text-[#F5F5F5] transition-colors cursor-pointer"
              aria-label="Back to top"
            >
              Top
              <ArrowUp className="w-3 h-3" />
            </button>
          </div>
        </div>
      </footer>

      {/* Fullscreen Lightbox Viewer */}
      <LightboxModal
        project={lightboxProject}
        onClose={() => setLightboxProject(null)}
        onEnquire={handleCategoryEnquire}
      />
    </div>
  );
}

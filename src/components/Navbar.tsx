import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'contact', label: 'Contact' },
];

interface NavbarProps {
  brandName: string;
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

export function Navbar({ brandName, activeSection, onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [mobileOpen]);

  const handleNavClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
          scrolled
            ? 'bg-[#050505]/95 border-b border-white/10'
            : 'bg-[#050505]/65 border-b border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 md:h-20 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('home');
            }}
            className="font-display-serif text-lg sm:text-xl font-semibold tracking-[0.2em] uppercase text-[#F5F5F5] whitespace-nowrap shrink-0 hover:text-[#C5A46D] transition-colors"
          >
            {brandName}
          </a>

          {/* Zone 2: 5 concise single-line text links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 lg:gap-8"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.id);
                  }}
                  onMouseMove={(e) => {
                    if (
                      window.matchMedia('(hover: none), (prefers-reduced-motion: reduce)').matches
                    ) {
                      return;
                    }
                    const rect = e.currentTarget.getBoundingClientRect();
                    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
                    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
                    e.currentTarget.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translate3d(0, 0, 0)';
                  }}
                  className={`relative py-2 text-xs font-medium tracking-[0.16em] uppercase whitespace-nowrap shrink-0 transition-all duration-150 ${
                    isActive
                      ? 'text-[#C5A46D]'
                      : 'text-[#F5F5F5]/75 hover:text-[#F5F5F5]'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C5A46D] transition-transform duration-200 origin-center ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              className="hidden md:inline-flex items-center justify-center px-5 py-2.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#050505] bg-[#C5A46D] hover:bg-[#D7BE91] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start a Project
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-sm text-[#F5F5F5] border border-white/15 hover:border-[#C5A46D]/60 transition-colors cursor-pointer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-[#050505] flex flex-col justify-between p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div className="flex items-center justify-between h-12 border-b border-white/10 pb-4">
            <span className="font-display-serif text-lg font-semibold tracking-[0.2em] uppercase text-[#F5F5F5]">
              {brandName}
            </span>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center w-11 h-11 rounded-sm text-[#F5F5F5] border border-white/15 cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-2 my-auto py-8">
            {NAV_ITEMS.map((item, idx) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.id);
                  }}
                  className={`flex items-center justify-between py-4 border-b border-white/10 font-display-serif text-3xl tracking-wide transition-colors ${
                    isActive ? 'text-[#C5A46D]' : 'text-[#F5F5F5]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="font-tabular text-xs text-[#A3A3A8]">
                    0{idx + 1}
                  </span>
                </a>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => handleNavClick('contact')}
            className="w-full py-4 text-xs font-semibold tracking-[0.18em] uppercase text-[#050505] bg-[#C5A46D] rounded-sm cursor-pointer"
          >
            Start a Project
          </button>
        </div>
      )}
    </>
  );
}

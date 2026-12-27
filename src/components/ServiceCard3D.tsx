import { useEffect, useRef, type MouseEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import type { StudioService } from '../types/studio';

interface ServiceCard3DProps {
  service: StudioService;
  index: number;
  onEnquire: (service: StudioService) => void;
}

function ServiceSculptureIcon({ iconKey }: { iconKey: StudioService['iconKey'] }) {
  switch (iconKey) {
    case 'aperture':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="kv-gold-a" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E6D2AE" />
              <stop offset="55%" stopColor="#C5A46D" />
              <stop offset="100%" stopColor="#6D5836" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="24" stroke="url(#kv-gold-a)" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="16" stroke="#F5F5F5" strokeOpacity="0.28" strokeWidth="1" />
          <polygon
            points="32,14 46,24 41,42 23,42 18,24"
            stroke="url(#kv-gold-a)"
            strokeWidth="1.4"
            fill="#C5A46D"
            fillOpacity="0.08"
          />
          <circle cx="32" cy="32" r="4.5" fill="url(#kv-gold-a)" />
        </svg>
      );
    case 'timeline':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="kv-gold-b" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E6D2AE" />
              <stop offset="55%" stopColor="#C5A46D" />
              <stop offset="100%" stopColor="#6D5836" />
            </linearGradient>
          </defs>
          <rect x="8" y="14" width="48" height="10" rx="2" fill="#C5A46D" fillOpacity="0.1" stroke="url(#kv-gold-b)" strokeWidth="1.4" />
          <rect x="14" y="28" width="38" height="8" rx="2" stroke="#F5F5F5" strokeOpacity="0.4" strokeWidth="1.2" />
          <rect x="8" y="40" width="28" height="8" rx="2" fill="#C5A46D" fillOpacity="0.16" stroke="url(#kv-gold-b)" strokeWidth="1.4" />
          <line x1="32" y1="8" x2="32" y2="56" stroke="#C5A46D" strokeWidth="1.5" />
          <circle cx="32" cy="8" r="2.5" fill="#C5A46D" />
        </svg>
      );
    case 'reel':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="kv-gold-c" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E6D2AE" />
              <stop offset="55%" stopColor="#C5A46D" />
              <stop offset="100%" stopColor="#6D5836" />
            </linearGradient>
          </defs>
          <rect x="18" y="8" width="28" height="48" rx="4" stroke="url(#kv-gold-c)" strokeWidth="1.5" fill="#C5A46D" fillOpacity="0.06" />
          <rect x="12" y="15" width="40" height="34" rx="2" stroke="#F5F5F5" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="3 3" />
          <polygon points="28,24 41,32 28,40" fill="url(#kv-gold-c)" />
        </svg>
      );
    case 'celebration':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="kv-gold-d" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E6D2AE" />
              <stop offset="55%" stopColor="#C5A46D" />
              <stop offset="100%" stopColor="#6D5836" />
            </linearGradient>
          </defs>
          <polygon points="32,8 52,32 32,56 12,32" stroke="url(#kv-gold-d)" strokeWidth="1.5" fill="#C5A46D" fillOpacity="0.07" />
          <polygon points="32,17 44,32 32,47 20,32" stroke="#F5F5F5" strokeOpacity="0.35" strokeWidth="1.1" />
          <circle cx="32" cy="32" r="4" fill="url(#kv-gold-d)" />
        </svg>
      );
    case 'broadcast':
    default:
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="kv-gold-e" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E6D2AE" />
              <stop offset="55%" stopColor="#C5A46D" />
              <stop offset="100%" stopColor="#6D5836" />
            </linearGradient>
          </defs>
          <rect x="8" y="14" width="48" height="36" rx="4" stroke="url(#kv-gold-e)" strokeWidth="1.5" fill="#C5A46D" fillOpacity="0.06" />
          <path d="M16 14V10H48V14" stroke="#F5F5F5" strokeOpacity="0.3" strokeWidth="1.2" />
          <polygon points="27,24 42,32 27,40" stroke="url(#kv-gold-e)" strokeWidth="1.5" fill="#C5A46D" fillOpacity="0.22" />
          <line x1="16" y1="44" x2="48" y2="44" stroke="#F5F5F5" strokeOpacity="0.25" strokeWidth="1.2" />
        </svg>
      );
  }
}

export function ServiceCard3D({ service, index, onEnquire }: ServiceCard3DProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number | null>(null);
  const latestRef = useRef({ rx: 0, ry: 0, gx: 50, gy: 50 });

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(hover: none), (prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    latestRef.current = {
      rx: (0.5 - py) * 9,
      ry: (px - 0.5) * 9,
      gx: px * 100,
      gy: py * 100,
    };

    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const { rx, ry, gx, gy } = latestRef.current;
      if (surfaceRef.current) {
        surfaceRef.current.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        surfaceRef.current.style.borderColor = 'rgba(197,164,109,0.6)';
        surfaceRef.current.style.boxShadow = '0 20px 50px rgba(0,0,0,0.6)';
      }
      if (sheenRef.current) {
        sheenRef.current.style.opacity = '1';
        sheenRef.current.style.background = `radial-gradient(380px circle at ${gx.toFixed(1)}% ${gy.toFixed(1)}%, rgba(197,164,109,0.12), transparent 55%)`;
      }
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (surfaceRef.current) {
      surfaceRef.current.style.transform = 'rotateX(0deg) rotateY(0deg)';
      surfaceRef.current.style.borderColor = '';
      surfaceRef.current.style.boxShadow = '';
    }
    if (sheenRef.current) {
      sheenRef.current.style.opacity = '0';
    }
  };

  return (
    <div className="card-3d-stage h-full">
      <div
        ref={surfaceRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="card-3d-surface relative h-full flex flex-col justify-between p-7 sm:p-8 rounded-xl bg-[#101010] border border-white/10 hover:border-[#C5A46D]/40 overflow-hidden"
      >
        <span
          ref={sheenRef}
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <div className="flex items-start justify-between gap-4">
            <ServiceSculptureIcon iconKey={service.iconKey} />
            <span className="font-tabular text-xs text-[#A3A3A8]">
              {String(index + 1).padStart(2, '0')}
            </span>
          </div>

          <h3 className="font-display-serif text-2xl sm:text-[26px] font-semibold text-[#F5F5F5] mt-7 leading-snug">
            {service.title}
          </h3>

          <p className="text-sm leading-relaxed text-[#A3A3A8] mt-3">
            {service.description}
          </p>
        </div>

        <div className="relative z-10 mt-8 pt-5 border-t border-white/10">
          <button
            type="button"
            onClick={() => onEnquire(service)}
            className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#C5A46D] hover:text-[#F5F5F5] transition-colors cursor-pointer whitespace-nowrap"
          >
            Enquire Now
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState, type MouseEvent } from 'react';
import { ArrowUpRight, Image as ImageIcon } from 'lucide-react';
import type { PortfolioProject } from '../types/studio';

interface PortfolioCard3DProps {
  project: PortfolioProject;
  index: number;
  featuredLayout?: boolean;
  onSelect: (project: PortfolioProject) => void;
}

export function PortfolioCard3D({
  project,
  index,
  featuredLayout = false,
  onSelect,
}: PortfolioCard3DProps) {
  const [imgError, setImgError] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (window.matchMedia('(hover: none), (prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    const ry = (px - 0.5) * 10;
    const rx = (0.5 - py) * 10;
    setTilt({
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div className={`card-3d-stage ${featuredLayout ? 'lg:col-span-2' : ''}`}>
      <button
        type="button"
        onClick={() => onSelect(project)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`card-3d-surface group relative w-full text-left rounded-xl overflow-hidden bg-[#101010] border cursor-pointer focus-visible:ring-2 focus-visible:ring-[#C5A46D] ${
          tilt.active
            ? 'border-[#C5A46D]/60 shadow-[0_24px_60px_rgba(0,0,0,0.65)]'
            : 'border-white/10 hover:border-[#C5A46D]/45'
        } ${
          featuredLayout
            ? 'grid grid-cols-1 lg:grid-cols-12 items-stretch'
            : 'flex flex-col'
        }`}
        style={{
          transform: tilt.active
            ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
            : 'rotateX(0deg) rotateY(0deg)',
        }}
        aria-label={`Inspect project: ${project.title}`}
      >
        {/* Subtle mouse-tracking light sheen */}
        <span
          className="pointer-events-none absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          style={{
            background: `radial-gradient(520px circle at ${tilt.gx}% ${tilt.gy}%, rgba(197,164,109,0.14), transparent 55%)`,
          }}
          aria-hidden="true"
        />

        {/* Single project image container — EXACTLY ONE image per project */}
        <div
          className={`relative overflow-hidden bg-[#0A0A0A] ${
            featuredLayout
              ? 'lg:col-span-7 aspect-[4/3] lg:aspect-auto lg:min-h-[460px]'
              : 'aspect-[4/3] w-full'
          }`}
        >
          {!imgError ? (
            <img
              src={project.imageUrl}
              alt={project.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              style={{
                transform: tilt.active
                  ? `scale(1.04) translate3d(${(-tilt.ry * 0.6).toFixed(1)}px, ${(tilt.rx * 0.6).toFixed(1)}px, 0)`
                  : undefined,
              }}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#1B1B1B] via-[#101010] to-[#050505]">
              <div className="w-14 h-14 rounded-full border border-[#C5A46D]/35 flex items-center justify-center mb-4">
                <ImageIcon className="w-6 h-6 text-[#C5A46D]" />
              </div>
              <p className="font-display-serif text-xl text-[#F5F5F5]">
                {project.title}
              </p>
              <p className="text-xs text-[#A3A3A8] mt-1.5 max-w-[240px]">
                External preview unavailable in this browser. Click to inspect details.
              </p>
            </div>
          )}

          {/* Subtle vignette scrim */}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505]/70 via-transparent to-transparent"
            aria-hidden="true"
          />
        </div>

        {/* Clean unboxed editorial metadata */}
        <div
          className={`relative z-20 flex flex-col justify-between p-6 sm:p-8 ${
            featuredLayout ? 'lg:col-span-5 lg:p-10' : ''
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-4 text-xs text-[#A3A3A8]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[#C5A46D] truncate">{project.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-tabular">{project.year}</span>
              </div>
              <span className="font-tabular text-[#F5F5F5]/45 shrink-0">
                {String(index + 1).padStart(2, '0')}
              </span>
            </div>

            <h3
              className={`font-display-serif font-semibold text-[#F5F5F5] mt-4 leading-tight ${
                featuredLayout ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-[28px]'
              }`}
            >
              {project.title}
            </h3>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[#A3A3A8] mt-3 max-w-prose">
              {project.description}
            </p>
          </div>

          <div className="mt-8 pt-5 border-t border-white/10 flex items-center justify-between text-xs font-medium tracking-[0.14em] uppercase text-[#F5F5F5] group-hover:text-[#C5A46D] transition-colors">
            <span>View Full Frame</span>
            <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </div>
      </button>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { ArrowRight, Image as ImageIcon, Maximize2, Minimize2, X } from 'lucide-react';
import type { PortfolioProject } from '../types/studio';

interface LightboxModalProps {
  project: PortfolioProject | null;
  onClose: () => void;
  onEnquire: (serviceCategory: PortfolioProject['category']) => void;
}

export function LightboxModal({ project, onClose, onEnquire }: LightboxModalProps) {
  const [imgError, setImgError] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setImgError(false);
    setZoomed(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050505]/96 flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      onClick={onClose}
    >
      <div className="fixed top-5 right-5 z-20 flex items-center gap-2">
        {!imgError && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setZoomed((z) => !z);
            }}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#141416] border border-white/20 text-[#F5F5F5] hover:border-[#C5A46D] hover:text-[#C5A46D] transition-colors cursor-pointer"
            aria-label={zoomed ? 'Fit image to screen' : 'Zoom image'}
            title={zoomed ? 'Fit to screen' : 'Zoom in'}
          >
            {zoomed ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#141416] border border-white/20 text-[#F5F5F5] hover:border-[#C5A46D] hover:text-[#C5A46D] transition-colors cursor-pointer"
          aria-label="Close image preview"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div
        className="relative max-w-6xl w-full max-h-[90vh] grid grid-cols-1 lg:grid-cols-12 bg-[#101010] border border-white/12 rounded-xl overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`lg:col-span-8 bg-[#050505] flex items-center justify-center max-h-[58vh] lg:max-h-[86vh] ${
            zoomed ? 'overflow-auto cursor-zoom-out' : 'overflow-hidden cursor-zoom-in'
          }`}
          onClick={() => {
            if (!imgError) setZoomed((z) => !z);
          }}
        >
          {!imgError ? (
            <img
              src={project.imageUrl}
              alt={project.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className={`transition-transform duration-300 ease-out ${
                zoomed
                  ? 'max-w-none w-[155%] h-auto'
                  : 'w-full h-full max-h-[58vh] lg:max-h-[86vh] object-contain'
              }`}
            />
          ) : (
            <div className="w-full h-[320px] lg:h-[520px] flex flex-col items-center justify-center p-8 text-center">
              <ImageIcon className="w-10 h-10 text-[#C5A46D] mb-3" />
              <p className="font-display-serif text-2xl text-[#F5F5F5]">
                {project.title}
              </p>
              <p className="text-xs text-[#A3A3A8] mt-2">
                Unable to load the external preview image right now.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 p-6 sm:p-8 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-white/10">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#A3A3A8]">
              <span className="text-[#C5A46D]">{project.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-tabular">{project.year}</span>
            </div>

            <h2 className="font-display-serif text-3xl sm:text-4xl font-semibold text-[#F5F5F5] mt-4 leading-tight">
              {project.title}
            </h2>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[#A3A3A8] mt-4">
              {project.description}
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                const cat = project.category;
                onClose();
                onEnquire(cat);
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-xs font-semibold tracking-[0.14em] uppercase bg-[#C5A46D] hover:bg-[#D7BE91] text-[#050505] rounded-sm transition-colors cursor-pointer"
            >
              Enquire About Similar Work
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 text-xs tracking-[0.12em] uppercase text-[#A3A3A8] hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Close Preview (Esc)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

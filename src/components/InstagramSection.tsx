import { ArrowUpRight, Instagram } from 'lucide-react';
import { cleanInstagramUrl, extractInstagramHandle } from '../lib/storage';
import type { InstagramHighlight } from '../types/studio';

interface InstagramSectionProps {
  instagramUrl: string;
  highlights: InstagramHighlight[];
}

export function InstagramSection({ instagramUrl, highlights }: InstagramSectionProps) {
  const cleanUrl = cleanInstagramUrl(instagramUrl);
  const handle = extractInstagramHandle(cleanUrl);

  return (
    <section
      aria-labelledby="instagram-heading"
      className="relative py-24 sm:py-28 px-5 sm:px-8 border-t border-white/10 bg-[#080809]"
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 reveal-up">
            <p className="text-xs tracking-[0.22em] uppercase text-[#C5A46D]">
              Official Instagram
            </p>
            <h2
              id="instagram-heading"
              className="font-display-serif text-4xl sm:text-5xl font-semibold text-[#F5F5F5] mt-4 leading-[1.08] text-balance"
            >
              Follow the latest frames and behind-the-scenes cuts.
            </h2>
            <p className="text-sm sm:text-base text-[#A3A3A8] leading-relaxed mt-5 max-w-lg">
              Connect directly on Instagram for new edits, cinematic reels, and direct creative enquiries. No third-party scraping or hidden tracking.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href={cleanUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-xs font-semibold tracking-[0.15em] uppercase bg-[#C5A46D] hover:bg-[#D7BE91] text-[#050505] rounded-sm transition-colors whitespace-nowrap"
              >
                <Instagram className="w-4 h-4" />
                Follow {handle}
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 reveal-up">
            <div className="rounded-xl border border-white/12 bg-[#101010] p-7 sm:p-10">
              <div className="flex items-center justify-between gap-4 pb-6 border-b border-white/10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full border border-[#C5A46D]/60 bg-[#050505] flex items-center justify-center shrink-0">
                    <span className="font-display-serif text-xl font-semibold text-[#C5A46D]">
                      K
                    </span>
                  </div>
                  <div>
                    <p className="font-display-serif text-xl font-semibold text-[#F5F5F5]">
                      Kuntal Visuals
                    </p>
                    <p className="text-xs text-[#A3A3A8]">{handle}</p>
                  </div>
                </div>
                <a
                  href={cleanUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs tracking-[0.12em] uppercase text-[#C5A46D] hover:text-[#F5F5F5] transition-colors whitespace-nowrap"
                >
                  Open Profile
                </a>
              </div>

              {highlights.length > 0 ? (
                <ul className="divide-y divide-white/10 mt-2">
                  {highlights.map((item, idx) => (
                    <li key={item.id}>
                      <a
                        href={cleanInstagramUrl(item.postUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group py-4 flex items-center justify-between gap-4 text-sm text-[#F5F5F5] hover:text-[#C5A46D] transition-colors"
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span className="font-tabular text-xs text-[#A3A3A8]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="truncate">{item.title}</span>
                        </span>
                        <ArrowUpRight className="w-4 h-4 shrink-0 text-[#A3A3A8] group-hover:text-[#C5A46D] transition-colors" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="pt-7">
                  <p className="text-sm text-[#A3A3A8] leading-relaxed">
                    Direct profile destination:
                  </p>
                  <p className="font-tabular text-xs sm:text-sm text-[#F5F5F5] mt-2 break-all">
                    {cleanUrl}
                  </p>
                  <p className="text-xs text-[#A3A3A8]/80 mt-5">
                    Visit the profile above to browse recent edits, reels, and studio updates.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

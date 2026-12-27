import type { StudioData } from '../types/studio';
import { resolveContactPhone } from '../lib/storage';

export const INITIAL_PORTFOLIO_IMAGE =
  'https://i.ibb.co/B2665MHV/IMG-20261227-WA0064.jpg';

export const OFFICIAL_INSTAGRAM_URL =
  'https://www.instagram.com/kuntal.visuals/';

export const DEFAULT_STUDIO_DATA: StudioData = {
  projects: [
    {
      id: 'kv-project-001',
      title: 'Editorial Color Grade & Retouch',
      category: 'Photo Editing',
      description:
        'Precision tonal balancing, highlight recovery, and clean retouching finished with a cohesive, film-inspired color grade.',
      imageUrl: INITIAL_PORTFOLIO_IMAGE,
      year: '2026',
      featured: true,
    },
  ],
  services: [
    {
      id: 'srv-photo',
      title: 'Photo Editing',
      category: 'Photo Editing',
      description:
        'Editorial retouching, cinematic color grading, and tonal sculpting tailored for portraits, brands, and signature prints.',
      iconKey: 'aperture',
    },
    {
      id: 'srv-video',
      title: 'Video Editing',
      category: 'Video Editing',
      description:
        'Narrative-driven pacing, seamless transitions, audio refinement, and theatrical color finishing for every story.',
      iconKey: 'timeline',
    },
    {
      id: 'srv-reels',
      title: 'Reels & Cinematic Editing',
      category: 'Cinematic Reels',
      description:
        'High-impact vertical cuts engineered with rhythmic sound design, fluid speed ramps, and signature visual mood.',
      iconKey: 'reel',
    },
    {
      id: 'srv-events',
      title: 'Birthday & Anniversary Videos',
      category: 'Birthday Videos',
      description:
        'Heartfelt milestone films woven from cherished memories, expressive music beds, and elegant title design.',
      iconKey: 'celebration',
    },
    {
      id: 'srv-youtube',
      title: 'YouTube Video Editing',
      category: 'YouTube Editing',
      description:
        'Long-form storytelling with crisp visual rhythm, clean motion graphics, and viewer-first retention pacing.',
      iconKey: 'broadcast',
    },
  ],
  settings: {
    brandName: 'KUNTAL VISUALS',
    tagline: 'Your Vision, Our Creativity.',
    instagramUrl: OFFICIAL_INSTAGRAM_URL,
    whatsappNumber: resolveContactPhone(),
    contactEmail: '',
    location: 'Available Worldwide',
    instagramHighlights: [],
  },
};

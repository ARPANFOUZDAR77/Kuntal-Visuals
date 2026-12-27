export type PortfolioCategory =
  | 'Photo Editing'
  | 'Video Editing'
  | 'Cinematic Reels'
  | 'Birthday Videos'
  | 'Anniversary Videos'
  | 'YouTube Editing';

export const PORTFOLIO_CATEGORIES: PortfolioCategory[] = [
  'Photo Editing',
  'Video Editing',
  'Cinematic Reels',
  'Birthday Videos',
  'Anniversary Videos',
  'YouTube Editing',
];

export interface PortfolioProject {
  id: string;
  title: string;
  category: PortfolioCategory;
  description: string;
  imageUrl: string;
  year: string;
  featured: boolean;
}

export interface StudioService {
  id: string;
  title: string;
  category: PortfolioCategory;
  description: string;
  iconKey: 'aperture' | 'timeline' | 'reel' | 'celebration' | 'broadcast';
}

export interface InstagramHighlight {
  id: string;
  title: string;
  postUrl: string;
}

export interface StudioSettings {
  brandName: string;
  tagline: string;
  instagramUrl: string;
  whatsappNumber: string;
  contactEmail: string;
  location: string;
  instagramHighlights: InstagramHighlight[];
}

export interface StudioData {
  projects: PortfolioProject[];
  services: StudioService[];
  settings: StudioSettings;
}

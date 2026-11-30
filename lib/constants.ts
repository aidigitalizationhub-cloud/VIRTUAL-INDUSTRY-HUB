import { ResearchArea } from '../types';

/** Keep the topic, supplied image, focal point, and pipeline destination together. */
export const HOME_RESEARCH_SLIDES = [
  {
    id: 'vaccines',
    title: 'Vaccine Innovation',
    shortTitle: 'Vaccine Innovation',
    description: 'Pioneering next-generation vaccines for a healthier Africa.',
    image: '/images/home/vaccine-innovation.jpg',
    width: 640, height: 640,
    imagePosition: '50% 45%',
    area: ResearchArea.Vaccines,
  },
  {
    id: 'pharmaceuticals',
    title: 'Pharmaceuticals',
    shortTitle: 'Pharma',
    description: 'Harnessing local biodiversity for global medicine.',
    image: '/images/home/pharmaceuticals.jpg',
    width: 1024, height: 768,
    imagePosition: '65% 45%',
    area: ResearchArea.Pharmaceutical,
  },
  {
    id: 'diagnostics',
    title: 'Diagnostics',
    shortTitle: 'Diagnostics',
    description: 'Precision tools for rapid and accurate disease detection.',
    image: '/images/home/diagnostics.jpg',
    width: 1200, height: 1200,
    imagePosition: '50% 45%',
    area: ResearchArea.Diagnostics,
  },
] as const;

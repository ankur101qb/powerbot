import { BadgeDefinition, LabItemDefinition, ScholarRank } from '../types/game';

export interface RankTierInfo {
  rank: ScholarRank;
  minPoints: number;
  nextPoints: number | null;
  badgeEmoji: string;
  color: string;
  perkDescription: string;
}

export const SCHOLAR_RANKS: RankTierInfo[] = [
  {
    rank: 'Beginner',
    minPoints: 0,
    nextPoints: 250,
    badgeEmoji: 'I',
    color: 'text-stone-700 border-stone-200 bg-stone-100',
    perkDescription: 'Building a steady habit across clues and subjects.',
  },
  {
    rank: 'Reader',
    minPoints: 250,
    nextPoints: 750,
    badgeEmoji: 'II',
    color: 'text-[#2F5D50] border-[#2F5D50]/20 bg-[#EEF4F1]',
    perkDescription: 'Recognizing patterns and key details earlier in each question.',
  },
  {
    rank: 'Scholar',
    minPoints: 750,
    nextPoints: 1800,
    badgeEmoji: 'III',
    color: 'text-amber-800 border-amber-200 bg-amber-50',
    perkDescription: 'Confident across both Quick Clues and full Pyramidal tossups.',
  },
  {
    rank: 'Polymath',
    minPoints: 1800,
    nextPoints: null,
    badgeEmoji: 'IV',
    color: 'text-stone-900 border-stone-300 bg-stone-100',
    perkDescription: 'Broad mastery spanning history, geography, fine arts, literature, and science.',
  },
];

export function getRankForPoints(totalPoints: number): RankTierInfo {
  for (let i = SCHOLAR_RANKS.length - 1; i >= 0; i--) {
    if (totalPoints >= SCHOLAR_RANKS[i].minPoints) {
      return SCHOLAR_RANKS[i];
    }
  }
  return SCHOLAR_RANKS[0];
}

export const LAB_ITEMS: LabItemDefinition[] = [
  {
    id: 'compound-microscope',
    name: 'Brass Compass',
    category: 'geography',
    costPoints: 0,
    emoji: '🧭',
    description: 'A pocket magnetic compass used by navigators across oceans and trade routes.',
    funFact: 'Navigators first used magnetic compasses in Song Dynasty China over 900 years ago.',
    position: { x: 18, y: 65 },
  },
  {
    id: 'glowing-terrarium',
    name: 'Antique World Atlas',
    category: 'geography',
    costPoints: 80,
    emoji: '🗺️',
    description: 'A hand-drawn volume of continents, mountain ranges, and historic sea passages.',
    funFact: 'The oldest surviving terrestrial globe, the Erdapfel ("Earth Apple"), was crafted in 1492.',
    position: { x: 35, y: 62 },
  },
  {
    id: 'tesla-coil',
    name: 'Painter’s Palette',
    category: 'arts',
    costPoints: 150,
    emoji: '🎨',
    description: 'A wooden studio palette for mixing pigments from Renaissance frescoes to Impressionist landscapes.',
    funFact: 'Ultramarine blue pigment was once made by grinding precious lapis lazuli stone and cost more than gold.',
    position: { x: 78, y: 58 },
  },
  {
    id: 'axolotl-tank',
    name: 'Rosetta Stone Replica',
    category: 'history',
    costPoints: 240,
    emoji: '🪨',
    description: 'Inscribed in three scripts—Hieroglyphics, Demotic, and Ancient Greek—unlocking ancient Egyptian writing.',
    funFact: 'Jean-François Champollion deciphered Egyptian hieroglyphs in 1822 by comparing royal names on the stone.',
    position: { x: 52, y: 72 },
  },
  {
    id: 'mars-rover',
    name: 'Classical Violin',
    category: 'arts',
    costPoints: 350,
    emoji: '🎻',
    description: 'A spruce-and-maple string instrument at the heart of chamber ensembles and symphony orchestras.',
    funFact: 'Crafted in Cremona, Italy in the 1700s, Antonio Stradivari’s violins remain prized for their warm tone.',
    position: { x: 24, y: 34 },
  },
  {
    id: 'dna-sequencer',
    name: 'Gutenberg Printing Press',
    category: 'literature',
    costPoints: 500,
    emoji: '📜',
    description: 'Movable metal type press that sparked a revolution in books, maps, poetry, and shared learning.',
    funFact: 'Built around 1440 in Mainz, Germany, it made books widely available across Europe for the first time.',
    position: { x: 64, y: 32 },
  },
  {
    id: 'europa-submersible',
    name: 'Observatory Telescope',
    category: 'science',
    costPoints: 700,
    emoji: '🔭',
    description: 'A brass refracting telescope for charting planets, moons, and distant star clusters.',
    funFact: 'When you look at the Andromeda Galaxy through a telescope, the light you see left 2.5 million years ago.',
    position: { x: 82, y: 28 },
  },
  {
    id: 'jwst-array',
    name: 'Scholar’s Laurel Wreath',
    category: 'trophy',
    costPoints: 1000,
    emoji: '🏛️',
    description: 'A timeless emblem awarded in antiquity to poets, historians, and thinkers across every discipline.',
    funFact: 'In ancient Greece, winners at the Pythian Games in Delphi received wreaths woven from bay laurel leaves.',
    position: { x: 45, y: 20 },
  },
];

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    id: 'lead-in-legend',
    name: 'Early Reader',
    description: 'Answer 3 questions correctly on the earliest Gold clue in Pyramidal mode.',
    icon: 'I',
    color: 'from-amber-200 to-amber-300',
    requirementText: '3 Gold-tier answers',
  },
  {
    id: 'category-streak-5',
    name: 'Topic Focus',
    description: 'Answer 5 consecutive questions correctly in any single category.',
    icon: 'II',
    color: 'from-emerald-200 to-teal-300',
    requirementText: '5-streak in one category',
  },
  {
    id: 'hot-streak-10',
    name: 'Steady Ten',
    description: 'Answer 10 questions in a row correctly across any subject or mode.',
    icon: 'III',
    color: 'from-stone-200 to-stone-300',
    requirementText: '10 correct in a row',
  },
  {
    id: 'comeback-kid',
    name: 'Resilient Learner',
    description: 'Follow two missed questions with a correct answer.',
    icon: 'IV',
    color: 'from-sky-200 to-slate-300',
    requirementText: 'Bounce back after 2 misses',
  },
  {
    id: 'speed-cap-champion',
    name: 'Sharp Start',
    description: 'Reach 5 correct answers within the first 8 questions in Race to 5.',
    icon: 'V',
    color: 'from-amber-100 to-stone-200',
    requirementText: 'Finish Race to 5 in ≤ 8 questions',
  },
];

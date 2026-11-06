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
    rank: 'Rookie Explorer',
    minPoints: 0,
    nextPoints: 250,
    badgeEmoji: '🧭',
    color: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
    perkDescription: 'Welcome to Explorer Basecamp! Buzz in on clues to earn points and unlock your first treasures.',
  },
  {
    rank: 'Clue Detective',
    minPoints: 250,
    nextPoints: 750,
    badgeEmoji: '🔎',
    color: 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10',
    perkDescription: 'You are spotting clues fast across subjects! Rare artifacts and world wonders await.',
  },
  {
    rank: 'Quiz Master',
    minPoints: 750,
    nextPoints: 1800,
    badgeEmoji: '🦉',
    color: 'text-purple-400 border-purple-500/40 bg-purple-500/10',
    perkDescription: 'Master of both Quick Clues and Pyramidal Tossups!',
  },
  {
    rank: 'Grand Champion',
    minPoints: 1800,
    nextPoints: null,
    badgeEmoji: '👑',
    color: 'text-amber-300 border-amber-400/50 bg-amber-400/15',
    perkDescription: 'Top of the podium! Ready to shine in any Bee tournament.',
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
    name: 'Explorer’s Brass Compass',
    category: 'geography',
    costPoints: 0,
    emoji: '🧭',
    description: 'A classic magnetic pocket compass used by explorers across continents and oceans.',
    funFact: 'Navigators first used magnetic compasses in Song Dynasty China over 900 years ago!',
    position: { x: 18, y: 65 },
  },
  {
    id: 'glowing-terrarium',
    name: 'Illuminated World Globe',
    category: 'geography',
    costPoints: 80,
    emoji: '🌍',
    description: 'A spinning relief globe showing mountain ranges, ocean trenches, and ancient trade routes.',
    funFact: 'The oldest surviving globe in the world, the Erdapfel ("Earth Apple"), was made in 1492!',
    position: { x: 35, y: 62 },
  },
  {
    id: 'tesla-coil',
    name: 'Optical Discovery Microscope',
    category: 'science',
    costPoints: 150,
    emoji: '🔬',
    description: 'Magnifies tiny plant cells, mineral crystals, and pond life up to 1,000 times.',
    funFact: 'Antonie van Leeuwenhoek was the first person to see single-celled organisms using handmade lenses!',
    position: { x: 78, y: 58 },
  },
  {
    id: 'axolotl-tank',
    name: 'Rosetta Stone Replica',
    category: 'history',
    costPoints: 240,
    emoji: '🪨',
    description: 'Carved in three scripts—Hieroglyphics, Demotic, and Ancient Greek—unlocking the secrets of Egypt.',
    funFact: 'Jean-François Champollion cracked the code of Egyptian hieroglyphs in 1822 by comparing royal names!',
    position: { x: 52, y: 72 },
  },
  {
    id: 'mars-rover',
    name: 'Planetary Explorer Rover',
    category: 'science',
    costPoints: 350,
    emoji: '🛞',
    description: 'Six-wheeled robotic scout built to climb craters and analyze rocks on distant worlds.',
    funFact: 'NASA’s Perseverance rover carried Ingenuity—the first aircraft to fly in another planet’s sky!',
    position: { x: 24, y: 34 },
  },
  {
    id: 'dna-sequencer',
    name: 'Gutenberg Printing Press',
    category: 'history',
    costPoints: 500,
    emoji: '📜',
    description: 'Movable metal type press that sparked a worldwide revolution in books, maps, and learning.',
    funFact: 'Built around 1440 in Mainz, Germany, it allowed books to be printed in days instead of months by hand!',
    position: { x: 64, y: 32 },
  },
  {
    id: 'europa-submersible',
    name: 'Starlight Observatory Telescope',
    category: 'science',
    costPoints: 700,
    emoji: '🔭',
    description: 'Tracks Jupiter’s moons, Saturn’s icy rings, and bright comets across the night sky.',
    funFact: 'When you look at the Andromeda Galaxy through a telescope, the light you see left 2.5 million years ago!',
    position: { x: 82, y: 28 },
  },
  {
    id: 'jwst-array',
    name: 'Grand Championship Cup',
    category: 'trophy',
    costPoints: 1000,
    emoji: '🏆',
    description: 'The ultimate golden trophy of the Explorer Basecamp for mastering clues across every subject.',
    funFact: 'Earned only by the most dedicated Quiz Masters who practice across multiple subjects!',
    position: { x: 45, y: 20 },
  },
];

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    id: 'lead-in-legend',
    name: 'Lead-in Legend',
    description: 'Get 3 correct buzzes in the Gold Tier (earliest clue of a pyramidal tossup).',
    icon: '⚡',
    color: 'from-amber-400 to-yellow-600',
    requirementText: '3 Gold Tier buzzes',
  },
  {
    id: 'category-streak-5',
    name: 'Subject Specialist',
    description: 'Answer 5 consecutive questions correctly in any single category.',
    icon: '🎯',
    color: 'from-emerald-400 to-teal-600',
    requirementText: '5-streak in any category',
  },
  {
    id: 'hot-streak-10',
    name: 'Unstoppable 10-Streak',
    description: 'Answer 10 questions in a row correctly across any subject or mode.',
    icon: '🔥',
    color: 'from-orange-400 to-rose-600',
    requirementText: '10 correct in a row',
  },
  {
    id: 'comeback-kid',
    name: 'Comeback Kid',
    description: 'Bounce back with a correct buzz right after two missed questions.',
    icon: '🌟',
    color: 'from-cyan-400 to-blue-600',
    requirementText: 'Correct buzz after 2 misses',
  },
  {
    id: 'speed-cap-champion',
    name: 'Speed Cap Champion',
    description: 'Reach 5 points within the first 8 questions in a Race to 5 round.',
    icon: '🚀',
    color: 'from-fuchsia-400 to-pink-600',
    requirementText: 'Cap out in ≤ 8 questions',
  },
];

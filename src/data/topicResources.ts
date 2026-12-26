import { TossupQuestion } from '../types/game';

export interface StudyResourceLink {
  title: string;
  source: string;
  url: string;
  kind: 'article' | 'video';
}

export interface TopicResourceGroup {
  subjectId: string;
  category: string;
  overview: string;
  resources: StudyResourceLink[];
}

export const TOPIC_STUDY_RESOURCES: TopicResourceGroup[] = [
  // ======================== HISTORY ========================
  {
    subjectId: 'history',
    category: 'Ancient History',
    overview:
      'Early river valley civilizations, Egypt, Mesopotamia, Greece, Rome, and the Silk Road.',
    resources: [
      {
        title: 'Ancient Civilizations Overview',
        source: 'Britannica Kids',
        url: 'https://kids.britannica.com/students/article/ancient-civilization/272856',
        kind: 'article',
      },
      {
        title: 'Ancient World History Units',
        source: 'Khan Academy',
        url: 'https://www.khanacademy.org/humanities/world-history/world-history-beginnings',
        kind: 'article',
      },
      {
        title: 'Crash Course World History: Ancient Civilizations',
        source: 'YouTube · CrashCourse',
        url: 'https://www.youtube.com/results?search_query=Crash+Course+World+History+ancient+civilizations',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'history',
    category: 'World History',
    overview:
      'Middle Ages, Renaissance, Age of Exploration, Industrial Revolution, and modern global history.',
    resources: [
      {
        title: 'World History Timeline & Articles',
        source: 'Khan Academy',
        url: 'https://www.khanacademy.org/humanities/world-history',
        kind: 'article',
      },
      {
        title: 'World History Encyclopedia',
        source: 'World History Encyclopedia',
        url: 'https://www.worldhistory.org/',
        kind: 'article',
      },
      {
        title: 'Crash Course World History Playlist',
        source: 'YouTube · CrashCourse',
        url: 'https://www.youtube.com/results?search_query=Crash+Course+World+History',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'history',
    category: 'U.S. History & Civics',
    overview:
      'Founding documents, Constitutional branches, Civil War, Reconstruction, and American milestones.',
    resources: [
      {
        title: 'US History & Government',
        source: 'Khan Academy',
        url: 'https://www.khanacademy.org/humanities/us-history',
        kind: 'article',
      },
      {
        title: 'National Archives: America’s Founding Documents',
        source: 'National Archives',
        url: 'https://www.archives.gov/founding-docs',
        kind: 'article',
      },
      {
        title: 'TED-Ed: How Is Power Divided in the U.S. Government?',
        source: 'YouTube · TED-Ed',
        url: 'https://www.youtube.com/results?search_query=TED-Ed+US+history+constitution+government',
        kind: 'video',
      },
    ],
  },

  // ======================== GEOGRAPHY ========================
  {
    subjectId: 'geography',
    category: 'World Geography',
    overview:
      'Continents, major rivers, straits, oceans, regions, and global political boundaries.',
    resources: [
      {
        title: 'Geography Resource Library',
        source: 'National Geographic Education',
        url: 'https://education.nationalgeographic.org/resource/geography/',
        kind: 'article',
      },
      {
        title: 'World Countries & Maps',
        source: 'National Geographic Kids',
        url: 'https://kids.nationalgeographic.com/geography/countries',
        kind: 'article',
      },
      {
        title: 'Geography Now: Country & Region Profiles',
        source: 'YouTube · Geography Now',
        url: 'https://www.youtube.com/results?search_query=Geography+Now+world+geography',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'geography',
    category: 'Physical Geography',
    overview:
      'Mountain ranges, tectonic landforms, climate zones, deserts, deltas, and ocean currents.',
    resources: [
      {
        title: 'Landforms & Physical Geography',
        source: 'National Geographic Education',
        url: 'https://education.nationalgeographic.org/resource/landform/',
        kind: 'article',
      },
      {
        title: 'Crash Course Geography: Physical Systems',
        source: 'YouTube · CrashCourse',
        url: 'https://www.youtube.com/results?search_query=Crash+Course+Geography+physical+geography',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'geography',
    category: 'Capitals & Landmarks',
    overview:
      'World capitals, UNESCO World Heritage sites, iconic monuments, and historical cities.',
    resources: [
      {
        title: 'UNESCO World Heritage List',
        source: 'UNESCO',
        url: 'https://whc.unesco.org/en/list/',
        kind: 'article',
      },
      {
        title: 'World Capitals & Famous Landmarks Explained',
        source: 'YouTube · Educational',
        url: 'https://www.youtube.com/results?search_query=famous+world+landmarks+capitals+history+explained',
        kind: 'video',
      },
    ],
  },

  // ======================== FINE ARTS ========================
  {
    subjectId: 'fine-arts',
    category: 'Visual Arts',
    overview:
      'Renaissance masters, Impressionism, Modern art movements, sculpture, and world painting traditions.',
    resources: [
      {
        title: 'Smarthistory: Art History Guides',
        source: 'Smarthistory',
        url: 'https://smarthistory.org/',
        kind: 'article',
      },
      {
        title: 'Art History Overview',
        source: 'Khan Academy',
        url: 'https://www.khanacademy.org/humanities/art-history',
        kind: 'article',
      },
      {
        title: 'Smarthistory & TED-Ed Art Explainers',
        source: 'YouTube · Smarthistory',
        url: 'https://www.youtube.com/results?search_query=Smarthistory+famous+paintings+explained',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'fine-arts',
    category: 'Architecture',
    overview:
      'Classical orders, Gothic cathedrals, Islamic domes, modern skyscrapers, and landmark architects.',
    resources: [
      {
        title: 'History of Architecture',
        source: 'Britannica',
        url: 'https://www.britannica.com/topic/architecture',
        kind: 'article',
      },
      {
        title: 'Famous Architecture Styles Explained',
        source: 'YouTube · TED-Ed',
        url: 'https://www.youtube.com/results?search_query=TED-Ed+architecture+styles+explained',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'fine-arts',
    category: 'Classical Music',
    overview:
      'Baroque, Classical, and Romantic composers, symphonies, operas, and orchestral instruments.',
    resources: [
      {
        title: 'Classics for Kids: Composers & Instruments',
        source: 'Classics for Kids',
        url: 'https://www.classicsforkids.com/composers/',
        kind: 'article',
      },
      {
        title: 'Classical Music & Composers Explained',
        source: 'YouTube · TED-Ed',
        url: 'https://www.youtube.com/results?search_query=TED-Ed+classical+music+composers+explained',
        kind: 'video',
      },
    ],
  },

  // ======================== LITERATURE ========================
  {
    subjectId: 'literature',
    category: 'World Literature',
    overview:
      'Epics, classic world novels, folktales, and landmark literary traditions across cultures.',
    resources: [
      {
        title: 'World Literature Overview',
        source: 'Britannica',
        url: 'https://www.britannica.com/art/literature',
        kind: 'article',
      },
      {
        title: 'Crash Course Literature',
        source: 'YouTube · CrashCourse',
        url: 'https://www.youtube.com/results?search_query=Crash+Course+Literature',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'literature',
    category: 'Authors & Poetry',
    overview:
      'Major poets, novelists, playwrights, poetic forms, and literary devices.',
    resources: [
      {
        title: 'Poetry Foundation: Poems & Poets',
        source: 'Poetry Foundation',
        url: 'https://www.poetryfoundation.org/learn',
        kind: 'article',
      },
      {
        title: 'TED-Ed: Literature & Poetry Lessons',
        source: 'YouTube · TED-Ed',
        url: 'https://www.youtube.com/results?search_query=TED-Ed+famous+authors+poetry+explained',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'literature',
    category: 'Classic Stories',
    overview:
      'Enduring children’s & young-adult classics, fables, plays, and iconic characters.',
    resources: [
      {
        title: 'Classic Stories & Literary Characters',
        source: 'Britannica Kids',
        url: 'https://kids.britannica.com/students/article/literature/275498',
        kind: 'article',
      },
      {
        title: 'Classic Novels Explained',
        source: 'YouTube · TED-Ed',
        url: 'https://www.youtube.com/results?search_query=TED-Ed+classic+books+literature+explained',
        kind: 'video',
      },
    ],
  },

  // ======================== SCIENCE & MATH ========================
  {
    subjectId: 'science-math',
    category: 'Life Science',
    overview:
      'Cells, photosynthesis, genetics, ecosystems, human body systems, and classification.',
    resources: [
      {
        title: 'Middle School Biology',
        source: 'Khan Academy',
        url: 'https://www.khanacademy.org/science/ms-biology',
        kind: 'article',
      },
      {
        title: 'Amoeba Sisters & SciShow Biology Videos',
        source: 'YouTube · Amoeba Sisters',
        url: 'https://www.youtube.com/results?search_query=Amoeba+Sisters+cells+photosynthesis+biology',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'science-math',
    category: 'Earth & Space',
    overview:
      'Plate tectonics, rock cycle, weather & atmosphere, solar system, stars, and space exploration.',
    resources: [
      {
        title: 'NASA Space Place: Earth & Space',
        source: 'NASA',
        url: 'https://spaceplace.nasa.gov/',
        kind: 'article',
      },
      {
        title: 'Earth & Space Science',
        source: 'Khan Academy',
        url: 'https://www.khanacademy.org/science/middle-school-earth-and-space-science',
        kind: 'article',
      },
      {
        title: 'Crash Course Kids: Earth & Space',
        source: 'YouTube · Crash Course Kids',
        url: 'https://www.youtube.com/results?search_query=Crash+Course+Kids+Earth+and+Space',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'science-math',
    category: 'Physical Science',
    overview:
      'Matter, atoms, periodic table, forces & motion, energy, electricity, waves, and optics.',
    resources: [
      {
        title: 'Middle School Physics & Chemistry',
        source: 'Khan Academy',
        url: 'https://www.khanacademy.org/science/ms-physics',
        kind: 'article',
      },
      {
        title: 'Crash Course Kids: Physical Science',
        source: 'YouTube · Crash Course Kids',
        url: 'https://www.youtube.com/results?search_query=Crash+Course+Kids+physical+science+matter+forces',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'science-math',
    category: 'Mathematics',
    overview:
      'Number theory, primes, geometry, sequences, probability, and famous mathematical discoveries.',
    resources: [
      {
        title: 'Math Foundations & Geometry',
        source: 'Khan Academy',
        url: 'https://www.khanacademy.org/math',
        kind: 'article',
      },
      {
        title: 'Numberphile & TED-Ed Math Stories',
        source: 'YouTube · TED-Ed',
        url: 'https://www.youtube.com/results?search_query=TED-Ed+math+riddles+famous+theorems',
        kind: 'video',
      },
    ],
  },

  // ======================== RMPSS & CURRENT EVENTS ========================
  {
    subjectId: 'rmpss-current',
    category: 'Mythology & Religion',
    overview:
      'Greek, Roman, Norse, Egyptian, and world mythologies alongside major world religions.',
    resources: [
      {
        title: 'Mythology & World Religions',
        source: 'Britannica Kids',
        url: 'https://kids.britannica.com/students/article/mythology/276007',
        kind: 'article',
      },
      {
        title: 'TED-Ed: World Mythology Series',
        source: 'YouTube · TED-Ed',
        url: 'https://www.youtube.com/results?search_query=TED-Ed+mythology+Greek+Norse+Egyptian',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'rmpss-current',
    category: 'Philosophy',
    overview:
      'Classical thinkers, ethics, logic, Eastern and Western philosophical traditions.',
    resources: [
      {
        title: 'Philosophy Introduction',
        source: 'Britannica Kids',
        url: 'https://kids.britannica.com/students/article/philosophy/276400',
        kind: 'article',
      },
      {
        title: 'Crash Course Philosophy',
        source: 'YouTube · CrashCourse',
        url: 'https://www.youtube.com/results?search_query=Crash+Course+Philosophy',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'rmpss-current',
    category: 'Social Science',
    overview:
      'Economics, civics, psychology, sociology, and how societies and institutions work.',
    resources: [
      {
        title: 'Economics & Social Science Basics',
        source: 'Khan Academy',
        url: 'https://www.khanacademy.org/economics-finance-domain',
        kind: 'article',
      },
      {
        title: 'Crash Course Economics & Sociology',
        source: 'YouTube · CrashCourse',
        url: 'https://www.youtube.com/results?search_query=Crash+Course+Economics+basics',
        kind: 'video',
      },
    ],
  },
  {
    subjectId: 'rmpss-current',
    category: 'Current Events',
    overview:
      'Global headlines, space & science breakthroughs, international organizations, and world leaders.',
    resources: [
      {
        title: 'Student News & World Headlines',
        source: 'DOGOnews',
        url: 'https://www.dogonews.com/',
        kind: 'article',
      },
      {
        title: 'BBC Newsround',
        source: 'BBC',
        url: 'https://www.bbc.co.uk/newsround',
        kind: 'article',
      },
    ],
  },
];

export function getTopicResources(
  subjectId: string,
  category: string
): TopicResourceGroup | undefined {
  const exact = TOPIC_STUDY_RESOURCES.find(
    (g) =>
      g.subjectId === subjectId &&
      g.category.toLowerCase() === category.toLowerCase()
  );
  if (exact) return exact;
  return TOPIC_STUDY_RESOURCES.find((g) => g.subjectId === subjectId);
}

export function getQuestionArticleLink(
  question: TossupQuestion
): StudyResourceLink {
  if (question.explainer?.articleUrl?.trim()) {
    return {
      title: question.explainer.articleTitle?.trim() || `Read: ${question.answer}`,
      source: 'Coach article',
      url: question.explainer.articleUrl.trim(),
      kind: 'article',
    };
  }
  const wikiTitle = encodeURIComponent(question.answer.trim().replace(/\s+/g, '_'));
  return {
    title: `Read about ${question.answer}`,
    source: 'Wikipedia',
    url: `https://en.wikipedia.org/wiki/Special:Search?search=${wikiTitle}`,
    kind: 'article',
  };
}

export function getQuestionVideoLink(
  question: TossupQuestion
): StudyResourceLink {
  if (question.explainer?.videoUrl?.trim()) {
    return {
      title: question.explainer.videoTitle?.trim() || `Watch: ${question.answer}`,
      source: question.explainer.videoChannel?.trim() || 'Coach video',
      url: question.explainer.videoUrl.trim(),
      kind: 'video',
    };
  }
  const query =
    question.explainer?.videoSearchQuery?.trim() ||
    `${question.answer} ${question.category} explained`;
  return {
    title: question.explainer?.videoTitle?.trim() || `Video: ${question.answer}`,
    source: question.explainer?.videoChannel?.trim() || 'YouTube',
    url: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
    kind: 'video',
  };
}

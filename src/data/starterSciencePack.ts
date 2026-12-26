import { SubjectPack, TossupQuestion } from '../types/game';

export const LEGACY_SUBJECT_IDS = new Set([
  'science-bee',
  'history-geo-bee',
  'fine-arts-lit',
]);

export function normalizeLegacySubjectId(
  subjectId: string,
  category?: string
): string {
  if (subjectId === 'science-bee') return 'science-math';
  if (subjectId === 'history-geo-bee') {
    const cat = (category || '').toLowerCase();
    if (cat.includes('geo')) return 'geography';
    return 'history';
  }
  if (subjectId === 'fine-arts-lit') {
    const cat = (category || '').toLowerCase();
    if (cat.includes('myth')) return 'rmpss-current';
    if (cat.includes('lit')) return 'literature';
    return 'fine-arts';
  }
  return subjectId;
}

export const DEFAULT_SUBJECT_PACKS: SubjectPack[] = [
  {
    id: 'history',
    name: 'History',
    shortName: 'History',
    description: 'Ancient civilizations, world history, and U.S. history & civics.',
    icon: '',
    accentColor: 'amber',
    categories: ['Ancient History', 'World History', 'U.S. History & Civics'],
  },
  {
    id: 'geography',
    name: 'Geography',
    shortName: 'Geography',
    description: 'World geography, physical landforms, capitals, and landmarks.',
    icon: '',
    accentColor: 'stone',
    categories: ['World Geography', 'Physical Geography', 'Capitals & Landmarks'],
  },
  {
    id: 'fine-arts',
    name: 'Fine Arts',
    shortName: 'Fine Arts',
    description: 'Visual arts, world architecture, and classical music.',
    icon: '',
    accentColor: 'stone',
    categories: ['Visual Arts', 'Architecture', 'Classical Music'],
  },
  {
    id: 'literature',
    name: 'Literature',
    shortName: 'Literature',
    description: 'World literature, classic stories, authors, and poetry.',
    icon: '',
    accentColor: 'stone',
    categories: ['World Literature', 'Authors & Poetry', 'Classic Stories'],
  },
  {
    id: 'science-math',
    name: 'Science & Math',
    shortName: 'Science & Math',
    description: 'Life science, earth and space, physical science, and mathematics.',
    icon: '',
    accentColor: 'emerald',
    categories: ['Life Science', 'Earth & Space', 'Physical Science', 'Mathematics'],
  },
  {
    id: 'rmpss-current',
    name: 'RMPSS & Current Events',
    shortName: 'RMPSS',
    description: 'Religion, mythology, philosophy, social science, and current events.',
    icon: '',
    accentColor: 'stone',
    categories: ['Mythology & Religion', 'Philosophy', 'Social Science', 'Current Events'],
  },
];

export const STARTER_QUESTIONS: TossupQuestion[] = [
  // ==========================================
  // LIFE SCIENCE (11 Tossups)
  // ==========================================
  {
    id: 'sci-life-1',
    subjectId: 'science-math',
    category: 'Life Science',
    question:
      'Stomata on the underside of leaves open to let raw materials enter for this cellular process, which takes place inside thylakoid membranes. [GOLD] This process occurs inside green organelles called chloroplasts and uses the pigment chlorophyll to trap sunlight. [SILVER] It converts water and carbon dioxide into glucose sugar while releasing oxygen gas as a byproduct. [BRONZE] For 10 points, name this process that plants use to make their own food using light.',
    answer: 'photosynthesis',
    acceptable: ['photosynthesizing', 'photo synthesis', 'light reaction'],
    coreDefinition: 'process that plants use to make their own food using light',
    triggerTrivia: [
      'occurs inside green organelles called chloroplasts',
      'converts water and carbon dioxide into glucose sugar',
    ],
    explainer: {
      summary:
        'Photosynthesis ("putting together with light") is how plants act like solar-powered kitchens! Chlorophyll inside chloroplasts captures sunlight to combine water (from roots) and carbon dioxide (from air through tiny pores called stomata) into glucose sugar and oxygen.',
      funFact: 'More than half of Earth’s oxygen comes from photosynthesis performed by microscopic ocean algae and phytoplankton!',
      diagramType: 'photosynthesis',
      videoTitle: 'Photosynthesis: How Plants Make Food!',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids how plants make food photosynthesis',
    },
  },
  {
    id: 'sci-life-2',
    subjectId: 'science-math',
    category: 'Life Science',
    question:
      'According to Lynn Margulis’s endosymbiotic theory, these double-membraned organelles were once free-living bacteria that even keep their own small ring of DNA. [GOLD] Muscle cells and heart cells are packed with thousands of these folded structures because those tissues need huge amounts of energy. [SILVER] They break down glucose sugar during cellular respiration to create an energy molecule called ATP. [BRONZE] For 10 points, name this bean-shaped organelle famously nicknamed the "powerhouse of the cell."',
    answer: 'mitochondrion',
    acceptable: ['mitochondria', 'mitocondria', 'mitochondrions', 'the mitochondria'],
    coreDefinition: 'bean-shaped organelle famously nicknamed the "powerhouse of the cell."',
    triggerTrivia: [
      'keep their own small ring of DNA',
      'break down glucose sugar during cellular respiration to create an energy molecule called ATP',
    ],
    explainer: {
      summary:
        'Mitochondria (singular: mitochondrion) are the power plants inside both plant and animal cells. Their inner membrane is folded into wavy ridges called cristae, giving them extra surface area to turn food into ATP energy.',
      funFact: 'You inherit 100% of your mitochondrial DNA directly from your mother!',
      diagramType: 'cell',
      videoTitle: 'Mitochondria & Cellular Respiration',
      videoChannel: 'Amoeba Sisters',
      videoSearchQuery: 'Amoeba Sisters cellular respiration mitochondria',
    },
  },
  {
    id: 'sci-life-3',
    subjectId: 'science-math',
    category: 'Life Science',
    question:
      'Rosalind Franklin captured a famous X-ray photograph labeled "Photo 51" that helped James Watson and Francis Crick model this molecule in 1953. [GOLD] Its chemical rungs are made of four nitrogen bases—adenine, thymine, cytosine, and guanine—held together by sugar-phosphate backbones. [SILVER] Packaged tightly into chromosomes inside the cell nucleus, it twisted into a shape called a double helix. [BRONZE] For 10 points, name this genetic molecule that stores the hereditary blueprint for all living things.',
    answer: 'deoxyribonucleic acid',
    acceptable: ['dna', 'd.n.a.', 'deoxyribonucleic', 'deoxyribo nucleic acid'],
    coreDefinition: 'genetic molecule that stores the hereditary blueprint for all living things',
    triggerTrivia: [
      'Rosalind Franklin captured a famous X-ray photograph labeled "Photo 51"',
      'four nitrogen bases—adenine, thymine, cytosine, and guanine',
      'twisted into a shape called a double helix',
    ],
    explainer: {
      summary:
        'DNA (Deoxyribonucleic Acid) is the instruction manual inside every cell. Its twisted ladder ("double helix") pairs Adenine (A) with Thymine (T), and Cytosine (C) with Guanine (G) to spell out genes!',
      funFact: 'Humans share about 99.9% of our DNA with every other human—and about 60% of our core genes with a banana!',
      diagramType: 'dna',
      videoTitle: 'The Structure of DNA',
      videoChannel: 'Amoeba Sisters',
      videoSearchQuery: 'Amoeba Sisters DNA structure chromosomes',
    },
  },
  {
    id: 'sci-life-4',
    subjectId: 'science-math',
    category: 'Life Science',
    question:
      'Grasshoppers and dragonflies undergo the "incomplete" form of this biological process, hatching as nymphs that molt without forming a pupa. [GOLD] In amphibians, thyroid hormones trigger this transformation so herbivorous tadpoles grow lungs, absorb their tails, and hop onto land. [SILVER] Monarch butterflies experience its "complete" four-stage version: egg, caterpillar larva, chrysalis pupa, and winged adult. [BRONZE] For 10 points, name this dramatic physical transformation in an animal’s life cycle.',
    answer: 'metamorphosis',
    acceptable: ['complete metamorphosis', 'incomplete metamorphosis', 'metamorphoses'],
    coreDefinition: 'dramatic physical transformation in an animal’s life cycle',
    triggerTrivia: [
      'tadpoles grow lungs, absorb their tails, and hop onto land',
      'four-stage version: egg, caterpillar larva, chrysalis pupa, and winged adult',
    ],
    explainer: {
      summary:
        'Metamorphosis means "change of shape." Complete metamorphosis has 4 stages (Egg -> Larva -> Pupa -> Adult, like butterflies and beetles), while incomplete metamorphosis has 3 stages (Egg -> Nymph -> Adult, like grasshoppers).',
      funFact: 'Inside its chrysalis, a caterpillar actually dissolves most of its body into a nutrient soup before rebuilding itself around special cell clusters called imaginal discs!',
      diagramType: 'general',
      videoTitle: 'How Does a Caterpillar Become a Butterfly?',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids caterpillar butterfly metamorphosis',
    },
  },
  {
    id: 'sci-life-5',
    subjectId: 'science-math',
    category: 'Life Science',
    question:
      'Unlike green plants, organisms in this eukaryotic kingdom build their cell walls out of a tough carbohydrate called chitin—the same material found in insect exoskeletons. [GOLD] Most of their body hides underground as a tangled web of white threads called hyphae that weave together into a mycelium. [SILVER] Alexander Fleming discovered the antibiotic penicillin from a blue-green mold belonging to this kingdom, which also includes baker’s yeast. [BRONZE] For 10 points, name this kingdom of decomposers that includes mushrooms and toadstools.',
    answer: 'fungi',
    acceptable: ['fungus', 'kingdom fungi', 'funguses'],
    coreDefinition: 'kingdom of decomposers that includes mushrooms and toadstools',
    triggerTrivia: [
      'build their cell walls out of a tough carbohydrate called chitin',
      'tangled web of white threads called hyphae that weave together into a mycelium',
    ],
    explainer: {
      summary:
        'Fungi are NOT plants! They cannot photosynthesize; instead, they are decomposers that absorb nutrients from their surroundings using underground networks called mycelium.',
      funFact: 'The largest living organism on Earth is a Honey Fungus in Oregon whose underground mycelium covers over 2,300 acres!',
      diagramType: 'cell',
      videoTitle: 'Fungi: Why Mushrooms Are Awesome!',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids fungi mushrooms',
    },
  },
  {
    id: 'sci-life-6',
    subjectId: 'science-math',
    category: 'Life Science',
    question:
      'In vascular plants, this tissue works alongside phloem, which carries sugary sap downward from the leaves. [GOLD] Made of hollow, tube-like dead cells strengthened by lignin, its walls form continuous pipes that form the rings we count in tree trunks. [SILVER] Driven by transpiration pull and capillary action, it moves liquid in only one direction: straight up from the roots to the leaves. [BRONZE] For 10 points, name this plant vascular tissue Starting with the letter X that transports water and minerals.',
    answer: 'xylem',
    acceptable: ['xylem tissue', 'xylem vessels'],
    coreDefinition: 'plant vascular tissue Starting with the letter X that transports water and minerals',
    triggerTrivia: [
      'works alongside phloem, which carries sugary sap downward',
      'moves liquid in only one direction: straight up from the roots to the leaves',
    ],
    explainer: {
      summary:
        'Vascular plants have two highway tubes: Xylem ("ZAI-lem") zips water and minerals UP from the roots, while Phloem ("FLO-em") flows sugary food around the plant!',
      funFact: 'Easy memory trick: "Xylem goes UP to the sky, Phloem flows food down low!"',
      diagramType: 'photosynthesis',
      videoTitle: 'Plant Structure: Xylem and Phloem',
      videoChannel: 'Amoeba Sisters',
      videoSearchQuery: 'Amoeba Sisters plant structure xylem phloem',
    },
  },
  {
    id: 'sci-life-7',
    subjectId: 'science-math',
    category: 'Life Science',
    question:
      'While studying aboard the HMS Beagle in the 1830s, this British naturalist noticed that mockingbirds and giant tortoises differed from island to island in the Galápagos. [GOLD] He observed how thirteen species of finches had evolved different beak shapes specialized for cracking seeds, probing cacti, or catching insects. [SILVER] In 1859, he published his findings in the landmark book On the Origin of Species. [BRONZE] For 10 points, name this scientist who proposed the theory of evolution by natural selection.',
    answer: 'Charles Darwin',
    acceptable: ['darwin', 'charles robert darwin'],
    coreDefinition: 'scientist who proposed the theory of evolution by natural selection',
    triggerTrivia: [
      'studying aboard the HMS Beagle',
      'thirteen species of finches had evolved different beak shapes',
      'published his findings in the landmark book On the Origin of Species',
    ],
    explainer: {
      summary:
        'Charles Darwin realized that animals with helpful traits (like a beak shape suited to local seeds) are more likely to survive and pass those traits to their offspring—a process he called Natural Selection.',
      funFact: 'Darwin waited more than 20 years after his voyage on the HMS Beagle before publishing his book, carefully gathering evidence from barnacles and pigeons!',
      diagramType: 'general',
      videoTitle: 'Natural Selection and Darwin’s Finches',
      videoChannel: 'Amoeba Sisters',
      videoSearchQuery: 'Amoeba Sisters natural selection Charles Darwin',
    },
  },
  {
    id: 'sci-life-8',
    subjectId: 'science-math',
    category: 'Life Science',
    question:
      'Freshwater fish must constantly pee out diluted water because of this passive transport process, while pouring salt on a garden slug causes water to rush out of its skin. [GOLD] Unlike active transport, this process does not require any ATP energy from the cell. [SILVER] It specifically describes water molecules diffusing across a selectively permeable membrane from an area of low solute concentration to high solute concentration. [BRONZE] For 10 points, name this diffusion of water across a cell membrane.',
    answer: 'osmosis',
    acceptable: ['osmotic diffusion', 'osmotic pressure'],
    coreDefinition: 'diffusion of water across a cell membrane',
    triggerTrivia: [
      'does not require any ATP energy from the cell',
      'water molecules diffusing across a selectively permeable membrane',
    ],
    explainer: {
      summary:
        'Osmosis is a special kind of diffusion just for WATER! Water molecules move through a semi-permeable cell membrane toward the saltier/more concentrated side to balance things out.',
      funFact: 'Osmosis is why your fingers get wrinkly and pruney in the bathtub, and why crisp celery goes limp if it loses water!',
      diagramType: 'cell',
      videoTitle: 'Osmosis and Water Potential',
      videoChannel: 'Amoeba Sisters',
      videoSearchQuery: 'Amoeba Sisters osmosis',
    },
  },
  {
    id: 'sci-life-9',
    subjectId: 'science-math',
    category: 'Life Science',
    question:
      'Animals in this vertebrate class include worm-like burrowing caecilians as well as newts and hellbenders. [GOLD] Because their moist skin lacks scales and is permeable, many species absorb oxygen directly through their skin in a process called cutaneous respiration. [SILVER] Their name comes from the Greek for "both kinds of life" because they lay jelly-coated eggs in water before moving onto land as adults. [BRONZE] For 10 points, name this class of cold-blooded vertebrates that includes frogs, toads, and salamanders.',
    answer: 'amphibians',
    acceptable: ['amphibian', 'amphibia', 'class amphibia'],
    coreDefinition: 'class of cold-blooded vertebrates that includes frogs, toads, and salamanders',
    triggerTrivia: [
      'absorb oxygen directly through their skin in a process called cutaneous respiration',
      'Greek for "both kinds of life" because they lay jelly-coated eggs in water',
    ],
    explainer: {
      summary:
        'Amphibians live a double life! Most start out in fresh water breathing with gills (like tadpoles) and later develop lungs and legs to live on land, while keeping thin, moist skin.',
      funFact: 'A group of frogs is called an "army," while a group of toads is called a "knot"!',
      diagramType: 'general',
      videoTitle: 'Frogs and Amphibians!',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids amphibians frogs',
    },
  },
  {
    id: 'sci-life-10',
    subjectId: 'science-math',
    category: 'Life Science',
    question:
      'In deep-sea hydrothermal vents where sunlight never reaches, bacteria perform chemosynthesis to fill this ecological role at the very bottom of the trophic pyramid. [GOLD] Because only about 10 percent of energy transfers up to the next level in a food chain, ecosystems need massive numbers of these organisms to support herbivores. [SILVER] Also known as autotrophs, they convert inorganic energy from the sun or chemicals into organic food for consumers. [BRONZE] For 10 points, name these organisms, such as grass, trees, and algae, that sit at the base of a food web.',
    answer: 'producers',
    acceptable: ['producer', 'primary producers', 'primary producer', 'autotrophs', 'autotroph'],
    coreDefinition: 'organisms, such as grass, trees, and algae, that sit at the base of a food web',
    triggerTrivia: [
      'only about 10 percent of energy transfers up to the next level in a food chain',
      'Also known as autotrophs, they convert inorganic energy from the sun',
    ],
    explainer: {
      summary:
        'Producers (autotrophs) make their own food from sunlight or chemicals, forming the foundation of every food web. Primary consumers (herbivores) eat producers, and secondary consumers eat herbivores!',
      funFact: 'Because of the "10% Rule," 1,000 kilograms of grass can support about 100 kg of zebras, which supports only 10 kg of lions!',
      diagramType: 'photosynthesis',
      videoTitle: 'Fabulous Food Chains',
      videoChannel: 'Crash Course Kids',
      videoSearchQuery: 'Crash Course Kids food chains producers consumers',
    },
  },
  {
    id: 'sci-life-11',
    subjectId: 'science-math',
    category: 'Life Science',
    question:
      'In flowering angiosperms, this process must happen before fertilization can occur inside the ovary to create a fruit and seeds. [GOLD] Wind carries lightweight grains for grasses and pine trees, while colorful petals and sweet nectar attract hummingbirds, bats, and bees to assist. [SILVER] During this step, sticky yellow grains travel from the male anther of a stamen to the female stigma of a pistil. [BRONZE] For 10 points, name this process in which insects like honeybees transfer pollen between flowers.',
    answer: 'pollination',
    acceptable: ['pollinating', 'cross pollination', 'self pollination'],
    coreDefinition: 'process in which insects like honeybees transfer pollen between flowers',
    triggerTrivia: [
      'sticky yellow grains travel from the male anther of a stamen to the female stigma of a pistil',
    ],
    explainer: {
      summary:
        'Pollination happens when pollen moves from the male part of a flower (the stamen’s anther) to the sticky female part (the pistil’s stigma), allowing the flower to grow seeds and fruit!',
      funFact: 'About 1 out of every 3 bites of food we eat—including apples, almonds, blueberries, and chocolate—depends on animal pollinators!',
      diagramType: 'general',
      videoTitle: 'Like Fruit? Thank a Bee! Pollination Explained',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids pollination bees flowers',
    },
  },

  // ==========================================
  // EARTH & SPACE SCIENCE (11 Tossups)
  // ==========================================
  {
    id: 'sci-earth-1',
    subjectId: 'science-math',
    category: 'Earth & Space',
    question:
      'The deepest point on Earth, the Mariana Trench, was carved by this tectonic process along the Pacific "Ring of Fire." [GOLD] Because oceanic crust is made of dense basalt while continental crust is made of lighter granite, the heavier oceanic plate loses when the two collide. [SILVER] At a convergent boundary, the denser tectonic plate bends downward and sinks into the hot mantle, melting into magma that fuels volcanic arcs like the Andes and Cascades. [BRONZE] For 10 points, name this geological process in which one tectonic plate slides underneath another.',
    answer: 'subduction zone',
    acceptable: ['subduction', 'subducting', 'plate subduction', 'subduction boundary'],
    coreDefinition: 'geological process in which one tectonic plate slides underneath another',
    triggerTrivia: [
      'Mariana Trench, was carved by this tectonic process along the Pacific "Ring of Fire."',
      'denser tectonic plate bends downward and sinks into the hot mantle',
    ],
    explainer: {
      summary:
        'At a convergent boundary, when a heavy oceanic plate crashes into a lighter continental plate, the dense oceanic plate dives underneath into the mantle. This diving area is a Subduction Zone!',
      funFact: 'Subduction zones recycle Earth’s ocean floor so effectively that almost no oceanic crust on Earth is older than 200 million years!',
      diagramType: 'tectonics',
      videoTitle: 'Plate Tectonics and Subduction Zones',
      videoChannel: 'Crash Course Kids',
      videoSearchQuery: 'SciShow Kids plate tectonics subduction volcanoes',
    },
  },
  {
    id: 'sci-earth-2',
    subjectId: 'science-math',
    category: 'Earth & Space',
    question:
      'Many rocks in this category display "foliation," where mineral crystals flatten into striped bands like the layers in gneiss and schist. [GOLD] Without actually melting completely into liquid magma, existing rocks transform deep underground when squeezed by colliding mountain ranges. [SILVER] For example, soft shale turns into slate, sandstone turns into quartzite, and limestone recrystallizes into white marble used for statues. [BRONZE] For 10 points, name this third major rock type—alongside igneous and sedimentary—formed by intense heat and pressure.',
    answer: 'metamorphic rock',
    acceptable: ['metamorphic', 'metamorphic rocks', 'metamorfic', 'metamorfic rock'],
    coreDefinition: 'third major rock type—alongside igneous and sedimentary—formed by intense heat and pressure',
    triggerTrivia: [
      'display "foliation," where mineral crystals flatten into striped bands',
      'shale turns into slate, sandstone turns into quartzite, and limestone recrystallizes into white marble',
    ],
    explainer: {
      summary:
        'Metamorphic rocks are "changed rocks"! When igneous or sedimentary rocks get buried deep underground and baked by extreme heat and squished by tectonic pressure (without melting!), their crystals rearrange into tough new rocks like marble and slate.',
      funFact: 'The Taj Mahal and Michelangelo’s famous statue of David are both carved out of marble—a metamorphic rock that used to be ancient ocean limestone!',
      diagramType: 'rock-cycle',
      videoTitle: 'Be a Rock Detective! Igneous, Sedimentary, and Metamorphic',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids rock detective metamorphic igneous sedimentary',
    },
  },
  {
    id: 'sci-earth-3',
    subjectId: 'science-math',
    category: 'Earth & Space',
    question:
      'In 1610, Galileo pointed his homemade telescope at this planet and discovered four large moons—Io, Europa, Ganymede, and Callisto—proving not everything orbited Earth. [GOLD] Even though it spins faster than any other planet in the Solar System—completing a day in just 10 hours—it is made mostly of hydrogen and helium gas with no solid surface. [SILVER] Its colorful cloud bands feature a giant anticyclonic storm wider than Earth called the Great Red Spot. [BRONZE] For 10 points, name this fifth planet from the Sun and the largest planet in our Solar System.',
    answer: 'Jupiter',
    acceptable: ['planet jupiter', 'jovian planet'],
    coreDefinition: 'fifth planet from the Sun and the largest planet in our Solar System',
    triggerTrivia: [
      'four large moons—Io, Europa, Ganymede, and Callisto',
      'completing a day in just 10 hours',
      'giant anticyclonic storm wider than Earth called the Great Red Spot',
    ],
    explainer: {
      summary:
        'Jupiter is the king of the gas giants! It is more than twice as massive as all the other planets in our Solar System combined, and its Great Red Spot is a raging storm that has lasted for over 300 years.',
      funFact: 'Jupiter’s moon Ganymede is so big that it is actually larger than the planet Mercury!',
      diagramType: 'solar-system',
      videoTitle: 'Jupiter: The Biggest Planet!',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids Jupiter biggest planet Great Red Spot',
    },
  },
  {
    id: 'sci-earth-4',
    subjectId: 'science-math',
    category: 'Earth & Space',
    question:
      'Commercial airliners and weather balloons often cruise in the lower part of this atmospheric layer because it sits just above the turbulent weather of the troposphere. [GOLD] Unlike the troposphere below it, temperature in this layer actually gets warmer as you go higher in altitude. [SILVER] That warming happens because this layer contains a protective shield of triatomic oxygen—O3—that absorbs harmful ultraviolet radiation from the Sun. [BRONZE] For 10 points, name this second layer of Earth’s atmosphere that houses the ozone layer.',
    answer: 'stratosphere',
    acceptable: ['the stratosphere', 'stratospheric layer'],
    coreDefinition: 'second layer of Earth’s atmosphere that houses the ozone layer',
    triggerTrivia: [
      'temperature in this layer actually gets warmer as you go higher',
      'protective shield of triatomic oxygen—O3—that absorbs harmful ultraviolet radiation',
    ],
    explainer: {
      summary:
        'Earth’s atmosphere stacks up in 5 main layers (Troposphere, Stratosphere, Mesosphere, Thermosphere, Exosphere). The Stratosphere is layer #2 and holds the Ozone Layer, which acts like sunscreen for our planet!',
      funFact: 'Remember the layers from bottom to top with: "The Smart Mouse Took Everything" (Troposphere, Stratosphere, Mesosphere, Thermosphere, Exosphere)!',
      diagramType: 'general',
      videoTitle: 'Layers of the Atmosphere',
      videoChannel: 'Crash Course Kids',
      videoSearchQuery: 'SciShow Kids layers of the atmosphere ozone',
    },
  },
  {
    id: 'sci-earth-5',
    subjectId: 'science-math',
    category: 'Earth & Space',
    question:
      'When plants release water vapor from tiny pores in their leaves, the process is called transpiration, which teams up with this step of the hydrologic cycle. [GOLD] Once invisible water vapor rises into the cool sky, it cools down and clings to microscopic specks of dust or pollen called cloud condensation nuclei. [SILVER] This phase change is the exact opposite of evaporation, turning water vapor gas back into liquid droplets on a cold glass of lemonade or inside cumulus clouds. [BRONZE] For 10 points, name this stage of the water cycle that forms clouds and morning dew.',
    answer: 'condensation',
    acceptable: ['condensing', 'cloud condensation'],
    coreDefinition: 'stage of the water cycle that forms clouds and morning dew',
    triggerTrivia: [
      'exact opposite of evaporation, turning water vapor gas back into liquid droplets',
      'clings to microscopic specks of dust or pollen',
    ],
    explainer: {
      summary:
        'The Water Cycle runs on four big steps: Evaporation (liquid to gas), Transpiration (water vapor from plants), Condensation (gas cooling into liquid cloud droplets), and Precipitation (rain, snow, sleet, or hail falling down)!',
      funFact: 'An average fluffy white cumulus cloud weighs over 1 million pounds (500 tons)—about as much as 100 elephants floating in the sky!',
      diagramType: 'water-cycle',
      videoTitle: 'Where Does Water Come From? The Water Cycle',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids water cycle evaporation condensation precipitation',
    },
  },
  {
    id: 'sci-earth-6',
    subjectId: 'science-math',
    category: 'Earth & Space',
    question:
      'In 1912, this German meteorologist noticed that fossilized ferns called Glossopteris and freshwater reptiles called Mesosaurus were found on both sides of the Atlantic Ocean. [GOLD] He also pointed out that the Appalachian Mountains in North America matched rock layers in Scotland, and that South America’s coastline fit neatly against Africa like a jigsaw puzzle. [SILVER] Although other scientists initially rejected his idea because he didn’t know about mantle convection, he proposed the theory of "continental drift." [BRONZE] For 10 points, name this scientist who named the ancient supercontinent Pangaea.',
    answer: 'Alfred Wegener',
    acceptable: ['wegener', 'alfred lothar wegener', 'pangaea'],
    coreDefinition: 'scientist who named the ancient supercontinent Pangaea',
    triggerTrivia: [
      'fossilized ferns called Glossopteris and freshwater reptiles called Mesosaurus',
      'South America’s coastline fit neatly against Africa like a jigsaw puzzle',
      'proposed the theory of "continental drift."',
    ],
    explainer: {
      summary:
        'Alfred Wegener pieced together fossil, rock, and coastline clues to show that 250 million years ago, all of Earth’s continents were joined together in a single supercontinent called Pangaea ("All Earth").',
      funFact: 'Continents drift at about the same speed that your fingernails grow—roughly 2 to 5 centimeters per year!',
      diagramType: 'tectonics',
      videoTitle: 'Pangaea and Continental Drift',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids Pangaea continental drift Alfred Wegener',
    },
  },
  {
    id: 'sci-earth-7',
    subjectId: 'science-math',
    category: 'Earth & Space',
    question:
      'Olympus Mons on Mars and Mauna Loa in Hawaii are massive examples of this broad, gently sloping type of geological structure. [GOLD] Unlike explosive composite stratovolcanoes like Mount St. Helens, these formations are built by low-viscosity basaltic lava that flows easily like warm syrup. [SILVER] They often form over stationary mantle plumes called hotspots rather than at plate boundaries. [BRONZE] For 10 points, name this type of volcano named for its wide, rounded shape resembling a warrior’s piece of armor.',
    answer: 'shield volcano',
    acceptable: ['shield volcanoes', 'shield', 'volcano'],
    coreDefinition: 'type of volcano named for its wide, rounded shape resembling a warrior’s piece of armor',
    triggerTrivia: [
      'Olympus Mons on Mars and Mauna Loa in Hawaii',
      'built by low-viscosity basaltic lava that flows easily',
      'form over stationary mantle plumes called hotspots',
    ],
    explainer: {
      summary:
        'There are 3 main volcano shapes: Shield Volcanoes (wide and gentle with runny basaltic lava, like Hawaii), Composite/Stratovolcanoes (tall, steep, and explosive, like Mt. Fuji), and Cinder Cones (small, steep hills of volcanic ash).',
      funFact: 'Measured from its base on the ocean floor, Hawaii’s Mauna Loa shield volcano is actually taller than Mount Everest!',
      diagramType: 'tectonics',
      videoTitle: 'All About Volcanoes!',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids volcanoes shield composite',
    },
  },
  {
    id: 'sci-earth-8',
    subjectId: 'science-math',
    category: 'Earth & Space',
    question:
      'The Cassini spacecraft dropped the Huygens probe onto this planet’s largest moon, Titan, which has lakes of liquid methane and a thick nitrogen atmosphere. [GOLD] Another of its moons, Enceladus, shoots icy geysers into space from an underground ocean, and this planet has such low density that it would float in a giant bathtub of water. [SILVER] Galileo thought this gas giant had "ears" when he first glimpsed its dazzling system of icy rings, which are divided by the Cassini Division. [BRONZE] For 10 points, name this sixth planet from the Sun, famous for its spectacular rings.',
    answer: 'Saturn',
    acceptable: ['planet saturn'],
    coreDefinition: 'sixth planet from the Sun, famous for its spectacular rings',
    triggerTrivia: [
      'largest moon, Titan, which has lakes of liquid methane',
      'such low density that it would float in a giant bathtub of water',
      'dazzling system of icy rings',
    ],
    explainer: {
      summary:
        'Saturn is the second-largest planet in our Solar System. Its famous rings stretch nearly 282,000 km across, yet they are super thin—often only about 10 meters (30 feet) thick—and made of billions of chunks of water ice and rock!',
      funFact: 'Saturn recently took the crown for the most moons in the Solar System, with over 140 confirmed moons!',
      diagramType: 'solar-system',
      videoTitle: 'Saturn and Its Amazing Rings!',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids Saturn rings moons',
    },
  },
  {
    id: 'sci-earth-9',
    subjectId: 'science-math',
    category: 'Earth & Space',
    question:
      'Long-period examples of these celestial objects originate in the distant Oort Cloud, while short-period ones like Halley’s come from the Kuiper Belt beyond Neptune. [GOLD] Astronomer Fred Whipple famously described them as "dirty snowballs" because their solid nucleus is a frozen mixture of water ice, dry ice, dust, and rocky pebbles. [SILVER] When their stretched-out elliptical orbit brings them close to the Sun, solar wind pushes their vaporizing coma into glowing dust and ion tails that always point away from the Sun. [BRONZE] For 10 points, name these icy solar system travelers with bright tails.',
    answer: 'comets',
    acceptable: ['comet', 'a comet', 'halley comet'],
    coreDefinition: 'icy solar system travelers with bright tails',
    triggerTrivia: [
      'originate in the distant Oort Cloud, while short-period ones like Halley’s come from the Kuiper Belt',
      'described them as "dirty snowballs"',
      'tails that always point away from the Sun',
    ],
    explainer: {
      summary:
        'Asteroids are rocky (mostly between Mars and Jupiter), while Comets are icy "dirty snowballs" from the outer Solar System! When a comet nears the Sun, its ice sublimates into gas, creating a glowing fuzzy head (coma) and twin tails.',
      funFact: 'A comet’s tail doesn’t trail behind the direction it travels—the Sun’s solar wind blows the tail so it ALWAYS points away from the Sun!',
      diagramType: 'solar-system',
      videoTitle: 'Comets, Asteroids, and Meteors!',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids comets asteroids meteors',
    },
  },
  {
    id: 'sci-earth-10',
    subjectId: 'science-math',
    category: 'Earth & Space',
    question:
      'By the Law of Superposition, the oldest layers of this rock type lie at the bottom of canyons like the Grand Canyon, while younger strata rest on top. [GOLD] Weathering and erosion break down mountains into sand, mud, and pebbles that rivers carry into lakes and oceans. [SILVER] Over millions of years, compaction and cementation glue those layers together into sandstone, shale, and limestone, preserving almost all of Earth’s dinosaur fossils. [BRONZE] For 10 points, name this rock type formed from layers of compressed sediment.',
    answer: 'sedimentary rock',
    acceptable: ['sedimentary', 'sedimentary rocks'],
    coreDefinition: 'rock type formed from layers of compressed sediment',
    triggerTrivia: [
      'Law of Superposition, the oldest layers of this rock type lie at the bottom',
      'compaction and cementation glue those layers together',
      'preserving almost all of Earth’s dinosaur fossils',
    ],
    explainer: {
      summary:
        'Sedimentary rocks form gently at Earth’s surface as layers of sand, mud, shells, and pebbles pile up and cement together. Because they form without fiery magma or crushing metamorphic heat, they are the #1 home for fossils!',
      funFact: 'Chalk and coal are both organic sedimentary rocks—chalk is made of microscopic ancient sea shells, and coal is made of ancient swamp plants!',
      diagramType: 'rock-cycle',
      videoTitle: 'How Do Fossils Form in Sedimentary Rock?',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids fossils sedimentary rock',
    },
  },
  {
    id: 'sci-earth-11',
    subjectId: 'science-math',
    category: 'Earth & Space',
    question:
      'Twice each month, during the new moon and full moon phases, the Sun, Earth, and Moon line up in a straight line to create extra-high "spring" versions of these ocean events. [GOLD] During first-quarter and third-quarter moons, the Sun and Moon pull at a 90-degree right angle, creating weaker "neap" versions. [SILVER] In coastal bays like the Bay of Fundy, boats sit on dry mud and then float 50 feet higher six hours later as sea levels rise and fall twice a day. [BRONZE] For 10 points, name this daily rise and fall of Earth’s oceans caused mainly by the Moon’s gravity.',
    answer: 'tides',
    acceptable: ['ocean tides', 'tide', 'high and low tides', 'spring and neap tides'],
    coreDefinition: 'daily rise and fall of Earth’s oceans caused mainly by the Moon’s gravity',
    triggerTrivia: [
      'new moon and full moon phases, the Sun, Earth, and Moon line up in a straight line to create extra-high "spring" versions',
      'Bay of Fundy',
    ],
    explainer: {
      summary:
        'The Moon’s gravity pulls on Earth’s oceans, creating a bulge of water on the side facing the Moon (and on the exact opposite side!). As Earth rotates through these two bulges each day, coasts experience two high tides and two low tides.',
      funFact: 'Spring tides have nothing to do with the season of Spring—they happen every Full Moon and New Moon when the ocean "springs" forth!',
      diagramType: 'solar-system',
      videoTitle: 'How Does the Moon Cause Tides?',
      videoChannel: 'Crash Course Kids',
      videoSearchQuery: 'SciShow Kids ocean tides moon gravity',
    },
  },

  // ==========================================
  // PHYSICAL SCIENCE (10 Tossups)
  // ==========================================
  {
    id: 'sci-phys-1',
    subjectId: 'science-math',
    category: 'Physical Science',
    question:
      'While studying light during the plague lockdown of 1665, this English physicist used two glass prisms to prove that white sunlight is actually a mixture of every color in the rainbow. [GOLD] He built the first practical reflecting telescope using curved mirrors and co-invented calculus. [SILVER] According to a famous story, watching an apple fall from a tree inspired his law of universal gravitation, and he formulated three laws of motion including inertia and F equals m a. [BRONZE] For 10 points, name this scientist whose last name is the SI unit of force.',
    answer: 'Isaac Newton',
    acceptable: ['newton', 'sir isaac newton'],
    coreDefinition: 'scientist whose last name is the SI unit of force',
    triggerTrivia: [
      'used two glass prisms to prove that white sunlight is actually a mixture of every color',
      'watching an apple fall from a tree inspired his law of universal gravitation',
      'three laws of motion including inertia and F equals m a',
    ],
    explainer: {
      summary:
        'Sir Isaac Newton discovered Universal Gravitation and the 3 Laws of Motion: (1) Inertia—objects keep doing what they’re doing unless acted on by an unbalanced force; (2) Force = mass × acceleration; (3) Every action has an equal and opposite reaction!',
      funFact: 'Because of Newton’s work, scientists measure force in "Newtons" (N)—it takes about 1 Newton of force to hold up a medium-sized apple!',
      diagramType: 'general',
      videoTitle: 'Newton’s Laws of Motion!',
      videoChannel: 'Crash Course Kids',
      videoSearchQuery: 'SciShow Kids Isaac Newton gravity laws of motion',
    },
  },
  {
    id: 'sci-phys-2',
    subjectId: 'science-math',
    category: 'Physical Science',
    question:
      'French astronomer Pierre Janssen first spotted this element in 1868 as a bright yellow spectral line in sunlight during a solar eclipse, before it was ever found on Earth. [GOLD] Named after the Greek Titan of the Sun, it sits at atomic number 2 at the top right corner of the periodic table as the lightest of the noble gases. [SILVER] Because its outer electron shell is completely full, it will not catch fire like hydrogen, making it safe for blimps and weather balloons. [BRONZE] For 10 points, name this lighter-than-air gas that makes party balloons float and makes your voice sound squeaky.',
    answer: 'helium',
    acceptable: ['he', 'element helium', 'helium gas'],
    coreDefinition: 'lighter-than-air gas that makes party balloons float',
    triggerTrivia: [
      'Named after the Greek Titan of the Sun, it sits at atomic number 2',
      'lightest of the noble gases',
    ],
    explainer: {
      summary:
        'Helium (symbol: He, atomic number 2) has 2 protons, 2 neutrons, and 2 electrons. It is a "Noble Gas," meaning it doesn’t react with other elements, and it is formed inside the Sun when hydrogen atoms fuse together!',
      funFact: 'Helium is the ONLY element in the universe that will never freeze into a solid at normal air pressure, even near absolute zero!',
      diagramType: 'atom',
      videoTitle: 'Why Does Helium Make Balloons Float?',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids helium balloons float',
    },
  },
  {
    id: 'sci-phys-3',
    subjectId: 'science-math',
    category: 'Physical Science',
    question:
      'On a snowy winter day with bright sunshine and sub-freezing temperatures, snowbanks can slowly shrink and vanish through this phase change without ever making a puddle. [GOLD] Its reverse process—where water vapor gas turns directly into frosty ice crystals on a windowpane—is called deposition. [SILVER] You can watch this phase change in action using "dry ice," which is frozen solid carbon dioxide at negative 109 degrees Fahrenheit that billows into spooky fog. [BRONZE] For 10 points, name this phase change in which a solid turns directly into a gas without becoming a liquid.',
    answer: 'sublimation',
    acceptable: ['sublimating', 'sublimate'],
    coreDefinition: 'phase change in which a solid turns directly into a gas without becoming a liquid',
    triggerTrivia: [
      'reverse process—where water vapor gas turns directly into frosty ice crystals on a windowpane—is called deposition',
      '"dry ice," which is frozen solid carbon dioxide',
    ],
    explainer: {
      summary:
        'Usually matter goes Solid -> Liquid -> Gas. But during Sublimation, particles gain enough energy to skip the liquid phase completely and jump straight from Solid to Gas!',
      funFact: 'Astronaut ice cream and freeze-dried strawberries are made using sublimation in a vacuum chamber!',
      diagramType: 'atom',
      videoTitle: 'States of Matter & Dry Ice Sublimation',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids states of matter solid liquid gas',
    },
  },
  {
    id: 'sci-phys-4',
    subjectId: 'science-math',
    category: 'Physical Science',
    question:
      'In 1820, Danish physicist Hans Christian Ørsted discovered the link behind this device when he noticed that switching on a battery wire made a nearby compass needle twitch. [GOLD] Wrapping insulated copper wire into a tightly coiled solenoid and slipping an iron nail inside multiplies the strength of its invisible field by hundreds of times. [SILVER] Scrapyard cranes, MRI machines, and high-speed maglev trains use these devices because their magnetic pull can be turned on and off with a switch. [BRONZE] For 10 points, name this type of temporary magnet powered by an electric current.',
    answer: 'electromagnet',
    acceptable: ['electromagnets', 'electro magnet', 'electromagnetism'],
    coreDefinition: 'type of temporary magnet powered by an electric current',
    triggerTrivia: [
      'Hans Christian Ørsted discovered the link behind this device when he noticed that switching on a battery wire made a nearby compass needle twitch',
      'coiled solenoid and slipping an iron nail inside',
    ],
    explainer: {
      summary:
        'Whenever electric current flows through a wire, it creates a magnetic field! Coiling that wire around an iron core creates a powerful Electromagnet that you can switch on and off or make stronger by adding more coils or battery voltage.',
      funFact: 'Junkyard electromagnets can lift an entire 4,000-pound car into the air and drop it neatly by simply flipping a switch!',
      diagramType: 'circuit',
      videoTitle: 'How to Make an Electromagnet!',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids how to make an electromagnet',
    },
  },
  {
    id: 'sci-phys-5',
    subjectId: 'science-math',
    category: 'Physical Science',
    question:
      'Mirages on a hot highway and the twinkling of stars in the night sky are both optical illusions caused by this wave behavior in air of different temperatures. [GOLD] This phenomenon occurs because light travels at about 300,000 kilometers per second in air, but slows down when it enters a denser transparent medium like water or glass. [SILVER] Eyeglass lenses, magnifying glasses, and camera lenses use this bending of light to focus images, and it makes a straight drinking straw look broken inside a glass of water. [BRONZE] For 10 points, name this bending of light as it passes from one material into another.',
    answer: 'refraction',
    acceptable: ['refracting', 'light refraction', 'refraction of light'],
    coreDefinition: 'bending of light as it passes from one material into another',
    triggerTrivia: [
      'light travels at about 300,000 kilometers per second in air, but slows down when it enters a denser transparent medium',
      'makes a straight drinking straw look broken inside a glass of water',
    ],
    explainer: {
      summary:
        'Reflection is when light bounces off a mirror; Refraction is when light BENDS because it changes speed passing from one transparent material (like air) into another (like water or a glass lens)!',
      funFact: 'Rainbows happen when millions of raindrops both refract (bend) and reflect sunlight in the sky!',
      diagramType: 'general',
      videoTitle: 'How Light Bends: Refraction Experiments!',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids refraction light bending straw water',
    },
  },
  {
    id: 'sci-phys-6',
    subjectId: 'science-math',
    category: 'Physical Science',
    question:
      'Unlike light waves, which are transverse electromagnetic waves that can travel through the empty vacuum of outer space, these waves are mechanical longitudinal waves. [GOLD] They travel four times faster through liquid ocean water than through air, and even faster through solid steel rails, by squeezing and stretching molecules in compressions and rarefactions. [SILVER] Their amplitude determines how loud they are in decibels, while their frequency in Hertz determines whether their pitch is a high whistle or a low bass drum. [BRONZE] For 10 points, name these vibrations that travel through the air to our eardrums so we can hear.',
    answer: 'sound waves',
    acceptable: ['sound', 'acoustic waves', 'sound wave'],
    coreDefinition: 'vibrations that travel through the air to our eardrums so we can hear',
    triggerTrivia: [
      'mechanical longitudinal waves',
      'squeezing and stretching molecules in compressions and rarefactions',
      'amplitude determines how loud they are in decibels, while their frequency in Hertz determines whether their pitch is a high whistle',
    ],
    explainer: {
      summary:
        'Sound is a mechanical wave caused by vibrations! Because sound needs molecules to bump into each other (compressions), sound cannot travel in the vacuum of space—and it travels fastest through solids where molecules are packed tightly together.',
      funFact: 'When a jet flies faster than the speed of sound (about 767 mph or Mach 1), it creates a thunderous shockwave called a sonic boom!',
      diagramType: 'general',
      videoTitle: 'What Is Sound?',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids what is sound waves vibrations',
    },
  },
  {
    id: 'sci-phys-7',
    subjectId: 'science-math',
    category: 'Physical Science',
    question:
      'Red cabbage juice and litmus paper act as chemical indicators to test where a liquid falls on the 0-to-14 pH scale, where pure water sits right in the middle at 7. [GOLD] Substances at the high end of the scale, from 8 to 14, feel slippery like soap, taste bitter, and are called bases or alkalis, such as baking soda and bleach. [SILVER] Substances at the low end of the scale, from 0 to 6, donate hydrogen ions, turn blue litmus paper red, and fizz with carbon dioxide bubbles when mixed with baking soda. [BRONZE] For 10 points, name these sour-tasting chemical substances found in lemon juice, vinegar, and stomach fluid.',
    answer: 'acids',
    acceptable: ['acid', 'acidic', 'an acid'],
    coreDefinition: 'sour-tasting chemical substances found in lemon juice, vinegar, and stomach fluid',
    triggerTrivia: [
      '0-to-14 pH scale, where pure water sits right in the middle at 7',
      'turn blue litmus paper red, and fizz with carbon dioxide bubbles when mixed with baking soda',
    ],
    explainer: {
      summary:
        'The pH scale measures from 0 to 14: Acids (pH 0–6.9, like lemon citric acid and vinegar acetic acid) are sour, Neutral (pH 7, pure water) is in the middle, and Bases (pH 7.1–14, like baking soda and soap) are bitter and slippery!',
      funFact: 'Memory trick for litmus paper: "Blue to Red = Acid; Red to Blue = Base (B for Blue, B for Base)!"',
      diagramType: 'atom',
      videoTitle: 'Acids and Bases: Make a Cabbage Juice Indicator!',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids red cabbage indicator acids bases',
    },
  },
  {
    id: 'sci-phys-8',
    subjectId: 'science-math',
    category: 'Physical Science',
    question:
      'Born Maria Skłodowska in Warsaw, Poland, this scientist coined the word "radioactivity" and drove mobile X-ray vans called "Little Curies" during World War I. [GOLD] Working in a leaky shed in Paris, she processed tons of pitchblende ore to isolate two brand-new elements on the periodic table: polonium and radium. [SILVER] She became the first woman ever to win a Nobel Prize, and remains the only person in history to win Nobel Prizes in two different sciences—Physics and Chemistry. [BRONZE] For 10 points, name this pioneering physicist and chemist.',
    answer: 'Marie Curie',
    acceptable: ['curie', 'madame curie', 'marie sklodowska curie'],
    coreDefinition: 'only person in history to win Nobel Prizes in two different sciences—Physics and Chemistry',
    triggerTrivia: [
      'coined the word "radioactivity"',
      'isolate two brand-new elements on the periodic table: polonium and radium',
    ],
    explainer: {
      summary:
        'Marie Curie discovered that uranium and thorium give off invisible rays of energy from inside their atomic nuclei ("radioactivity"), and she discovered two new elements: Polonium (named for her homeland Poland) and Radium!',
      funFact: 'Marie Curie’s daughter, Irène Joliot-Curie, also grew up to win the Nobel Prize in Chemistry in 1935!',
      diagramType: 'atom',
      videoTitle: 'Marie Curie: Great Minds in Science',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Marie Curie radioactivity',
    },
  },
  {
    id: 'sci-phys-9',
    subjectId: 'science-math',
    category: 'Physical Science',
    question:
      'Legend says the ancient Greek mathematician Archimedes used a compound system of these simple machines to pull a fully loaded three-masted warship across dry land using just one hand. [GOLD] While a single "fixed" one at the top of a flagpole only changes the direction of your pull, a "movable" or "block and tackle" system multiplies your mechanical advantage by the number of supporting rope segments. [SILVER] Elevators, theatre curtains, rock climbers, and construction cranes all rely on this device, which pairs a flexible rope or cable with a grooved wheel. [BRONZE] For 10 points, name this simple machine used to hoist heavy loads up in the air.',
    answer: 'pulley',
    acceptable: ['pulleys', 'block and tackle', 'a pulley'],
    coreDefinition: 'simple machine used to hoist heavy loads up in the air',
    triggerTrivia: [
      'multiplies your mechanical advantage by the number of supporting rope segments',
      'pairs a flexible rope or cable with a grooved wheel',
    ],
    explainer: {
      summary:
        'The 6 classic Simple Machines are the Lever, Pulley, Wheel & Axle, Inclined Plane, Wedge, and Screw. A Pulley uses a grooved wheel and rope to change the direction of force or multiply your lifting strength!',
      funFact: 'If a block-and-tackle pulley system has 4 rope segments holding up a 100-pound crate, you only have to pull with 25 pounds of force!',
      diagramType: 'general',
      videoTitle: 'Simple Machines: Pulleys to the Rescue!',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids simple machines pulleys levers',
    },
  },
  {
    id: 'sci-phys-10',
    subjectId: 'science-math',
    category: 'Physical Science',
    question:
      'Materials with the opposite property—such as rubber, glass, dry wood, and plastic—are wrapped around power cords as insulators to keep you from getting shocked. [GOLD] At the atomic level, materials in this group have loosely held outer "valence" electrons that can hop freely from atom to atom like a sea of charge. [SILVER] Silver is the best metallic example at room temperature, though copper is used inside household electrical wiring and aluminum is used for high-voltage power lines. [BRONZE] For 10 points, name this class of materials that allow electricity or heat to flow through them easily.',
    answer: 'conductors',
    acceptable: ['conductor', 'electrical conductor', 'electrical conductors', 'thermal conductors'],
    coreDefinition: 'class of materials that allow electricity or heat to flow through them easily',
    triggerTrivia: [
      'loosely held outer "valence" electrons that can hop freely from atom to atom',
      'Silver is the best metallic example at room temperature, though copper is used inside household electrical wiring',
    ],
    explainer: {
      summary:
        'Conductors (like metals: silver, copper, gold, aluminum, and salt water) let electric current and thermal heat zoom right through them. Insulators (like rubber, plastic, glass, and air) block electricity and keep heat trapped!',
      funFact: 'Pure distilled water is actually a terrible conductor of electricity—it’s the dissolved minerals and salt ions in tap water or ocean water that conduct electricity!',
      diagramType: 'circuit',
      videoTitle: 'Conductors and Insulators: Power of Circuits!',
      videoChannel: 'SciShow Kids',
      videoSearchQuery: 'SciShow Kids conductors insulators circuits electricity',
    },
  },

  // ==========================================
  // GEOGRAPHY & HISTORY STARTERS
  // ==========================================
  {
    id: 'hist-geo-1',
    subjectId: 'geography',
    category: 'World Geography',
    question:
      'Over 20 percent of the world’s liquid fresh surface water is held in Lake Baikal in Russia and in this chain of five interconnected glacial lakes in North America. [GOLD] Connected to the Atlantic Ocean by the Saint Lawrence Seaway, four of these five lakes form a water border between the United States and Canada, while Lake Michigan lies entirely inside the U.S. [SILVER] Waterfall water from Lake Erie plunges over Niagara Falls into Lake Ontario, and traders remember all five names using the word HOMES. [BRONZE] For 10 points, name this group of five massive freshwater lakes—Huron, Ontario, Michigan, Erie, and Superior.',
    answer: 'Great Lakes',
    acceptable: ['the great lakes', 'homes lakes'],
    coreDefinition: 'group of five massive freshwater lakes—Huron, Ontario, Michigan, Erie, and Superior',
    triggerTrivia: [
      'Lake Michigan lies entirely inside the U.S.',
      'remember all five names using the word HOMES',
    ],
    explainer: {
      summary:
        'The five Great Lakes—Huron, Ontario, Michigan, Erie, and Superior (HOMES)—were carved out by retreating Ice Age glaciers about 10,000 years ago. Lake Superior is the largest and deepest of the five.',
      funFact: 'There is enough water in Lake Superior alone to cover all of North and South America in 1 foot of water.',
      diagramType: 'water-cycle',
      videoTitle: 'Exploring the Five Great Lakes (HOMES)',
      videoChannel: 'Nat Geo Kids',
      videoSearchQuery: 'Great Lakes HOMES geography for kids',
    },
  },
  {
    id: 'hist-geo-2',
    subjectId: 'history',
    category: 'Ancient History',
    question:
      'In 1799, soldiers near the Nile Delta town of Rashid uncovered the Rosetta Stone, which allowed Jean-François Champollion to finally decode the hieroglyphics of this civilization. [GOLD] Ruled by pharaohs across the Old, Middle, and New Kingdoms, farmers here depended on the yearly summer flooding of the world’s longest north-flowing river to leave dark silt called "Kemet." [SILVER] Its builders constructed the Great Sphinx and the Great Pyramid of Khufu at Giza. [BRONZE] For 10 points, name this ancient African civilization along the Nile River.',
    answer: 'Ancient Egypt',
    acceptable: ['egypt', 'egyptians', 'egyptian civilization'],
    coreDefinition: 'ancient African civilization along the Nile River',
    triggerTrivia: [
      'Rosetta Stone, which allowed Jean-François Champollion to finally decode the hieroglyphics',
      'Great Sphinx and the Great Pyramid of Khufu at Giza',
    ],
    explainer: {
      summary:
        'Ancient Egypt flourished for over 3,000 years along the Nile River in northeastern Africa, inventing papyrus paper, solar calendars, monumental stone pyramids, and hieroglyphic writing.',
      funFact: 'The Great Pyramid of Giza was the tallest human-made structure on Earth for over 3,800 years.',
      diagramType: 'general',
      videoTitle: 'Ancient Egypt and the Pyramids of Giza',
      videoChannel: 'Nat Geo Kids',
      videoSearchQuery: 'Nat Geo Kids Ancient Egypt pyramids Nile',
    },
  },
  {
    id: 'hist-geo-3',
    subjectId: 'geography',
    category: 'World Geography',
    question:
      'Rising high in the Peruvian Andes, the Apurímac and Marañón headwaters merge to form this massive waterway, which has no bridges crossing its entire main trunk. [GOLD] Home to pink river dolphins, giant otters, and piranhas, its drainage basin covers forty percent of its continent and supports the world’s largest tropical rainforest. [SILVER] It pours more water into the Atlantic Ocean than the next seven largest rivers on Earth combined. [BRONZE] For 10 points, name this mighty South American river that flows mostly through Brazil.',
    answer: 'Amazon River',
    acceptable: ['amazon', 'the amazon', 'rio amazonas'],
    coreDefinition: 'mighty South American river that flows mostly through Brazil',
    triggerTrivia: [
      'Home to pink river dolphins, giant otters, and piranhas',
      'pours more water into the Atlantic Ocean than the next seven largest rivers on Earth combined',
    ],
    explainer: {
      summary:
        'The Amazon River in South America is the largest river in the world by water volume. It feeds the Amazon Rainforest, home to roughly one in ten known species on Earth.',
      funFact: 'Where the Amazon empties into the Atlantic Ocean, the river’s mouth spans over 200 miles wide.',
      diagramType: 'water-cycle',
      videoTitle: 'The Amazon River & Rainforest',
      videoChannel: 'Nat Geo Kids',
      videoSearchQuery: 'Amazon rainforest river geography for kids',
    },
  },
  {
    id: 'hist-geo-4',
    subjectId: 'history',
    category: 'U.S. History & Civics',
    question:
      'Known as the "Father of the Constitution," James Madison drafted the first ten amendments to this document, which were ratified in 1791 as the Bill of Rights. [GOLD] Written during a hot summer in Philadelphia in 1787 to replace the weak Articles of Confederation, it divides power among the Legislative, Executive, and Judicial branches for checks and balances. [SILVER] Its famous Preamble begins with the words "We the People of the United States, in Order to form a more perfect Union." [BRONZE] For 10 points, name this supreme law of the United States.',
    answer: 'United States Constitution',
    acceptable: ['constitution', 'the constitution', 'us constitution', 'u.s. constitution'],
    coreDefinition: 'supreme law of the United States',
    triggerTrivia: [
      'first ten amendments to this document, which were ratified in 1791 as the Bill of Rights',
      'divides power among the Legislative, Executive, and Judicial branches',
      'begins with the words "We the People of the United States"',
    ],
    explainer: {
      summary:
        'Written in 1787 in Philadelphia, the U.S. Constitution sets up three branches of government and protects individual rights through the Bill of Rights.',
      funFact: 'At 81 years old, Benjamin Franklin was the oldest delegate to sign the U.S. Constitution.',
      diagramType: 'general',
      videoTitle: 'The U.S. Constitution & Three Branches',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'US Constitution three branches of government for kids',
    },
  },
  {
    id: 'hist-world-5',
    subjectId: 'history',
    category: 'World History',
    question:
      'Emperor Qin Shi Huang ordered the connection of earlier northern earthen ramparts to guard against nomadic steppe invasions, and later dynasties added beacon towers for smoke signals. [GOLD] Rebuilt largely in brick and cut stone during the Ming Dynasty, it winds across mountain ridges and the edge of the Gobi Desert for over 13,000 miles. [SILVER] Sticky rice mortar mixed with slaked lime helped bind many of its Ming-era bricks together. [BRONZE] For 10 points, name this ancient fortification stretching across northern China.',
    answer: 'Great Wall of China',
    acceptable: ['great wall', 'the great wall', 'the great wall of china'],
    coreDefinition: 'ancient fortification stretching across northern China',
    triggerTrivia: [
      'Emperor Qin Shi Huang ordered the connection of earlier northern earthen ramparts',
      'Rebuilt largely in brick and cut stone during the Ming Dynasty',
    ],
    explainer: {
      summary:
        'Built and rebuilt across several Chinese dynasties over two millennia, the Great Wall protected northern borders and Silk Road trade routes.',
      funFact: 'Rather than one continuous line, the Great Wall is a network of walls, trenches, and watchtowers built across different centuries.',
      diagramType: 'general',
      videoTitle: 'History of the Great Wall of China',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'Great Wall of China history for kids',
    },
  },
  {
    id: 'hist-world-6',
    subjectId: 'history',
    category: 'World History',
    question:
      'Caravans carrying porcelain, spices, paper, and glassware traveled through oasis cities like Samarkand, Kashgar, and Bukhara along this network. [GOLD] Named in 1877 by German geographer Ferdinand von Richthofen, it also carried ideas, mathematics, and religions such as Buddhism between East Asia and the Mediterranean. [SILVER] Venetian merchant Marco Polo wrote an influential travelogue after journeying along it to the court of Kublai Khan. [BRONZE] For 10 points, name this ancient network of trade routes linking China with Europe, named for a prized woven fabric.',
    answer: 'Silk Road',
    acceptable: ['the silk road', 'silk route', 'silk routes'],
    coreDefinition: 'ancient network of trade routes linking China with Europe, named for a prized woven fabric',
    triggerTrivia: [
      'oasis cities like Samarkand, Kashgar, and Bukhara',
      'Marco Polo wrote an influential travelogue after journeying along it',
    ],
    explainer: {
      summary:
        'The Silk Road connected China, Central Asia, India, Persia, and the Mediterranean from the Han Dynasty onward, driving cultural and commercial exchange.',
      funFact: 'Paper-making, compasses, and printing techniques all traveled westward along the Silk Road.',
      diagramType: 'general',
      videoTitle: 'The Silk Road Explained',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'Silk Road ancient trade route for kids',
    },
  },
  {
    id: 'geo-phys-3',
    subjectId: 'geography',
    category: 'Physical Geography',
    question:
      'First measured as Peak XV during the Great Trigonometrical Survey of India in 1856, it is called Sagarmatha in Nepali and Chomolungma in Tibetan. [GOLD] Its summit lies in the Mahalangur Himal sub-range along the border between Nepal and the Tibet Autonomous Region. [SILVER] In 1953, Edmund Hillary and Tenzing Norgay became the first confirmed climbers to reach its 29,032-foot peak. [BRONZE] For 10 points, name this tallest mountain on Earth above sea level, located in the Himalayas.',
    answer: 'Mount Everest',
    acceptable: ['everest', 'mt everest', 'mt. everest', 'chomolungma', 'sagarmatha'],
    coreDefinition: 'tallest mountain on Earth above sea level, located in the Himalayas',
    triggerTrivia: [
      'called Sagarmatha in Nepali and Chomolungma in Tibetan',
      'Edmund Hillary and Tenzing Norgay became the first confirmed climbers',
    ],
    explainer: {
      summary:
        'Mount Everest rises in the Himalayas where the Indian tectonic plate collides with the Eurasian plate, pushing the range slightly higher each year.',
      funFact: 'Marine fossils have been found near the summit of Everest because the rock was once an ancient seabed.',
      diagramType: 'general',
      videoTitle: 'Mount Everest and the Himalayas',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'Mount Everest geography for kids',
    },
  },
  {
    id: 'geo-cap-4',
    subjectId: 'geography',
    category: 'Capitals & Landmarks',
    question:
      'Divided into 23 special wards on the western shore of an eponymous bay, this metropolis was originally a fishing village called Edo before becoming the shogun’s seat in 1603. [GOLD] Its landmarks include the Senso-ji temple in Asakusa, the Shibuya pedestrian scramble, and a 2,080-foot broadcasting tower called Skytree. [SILVER] Situated on the island of Honshu near Mount Fuji, its name literally means "Eastern Capital." [BRONZE] For 10 points, name this capital city of Japan.',
    answer: 'Tokyo',
    acceptable: ['tokyo japan', 'edo'],
    coreDefinition: 'capital city of Japan',
    triggerTrivia: [
      'originally a fishing village called Edo',
      'Situated on the island of Honshu near Mount Fuji',
    ],
    explainer: {
      summary:
        'Tokyo is the capital of Japan and the world’s most populous metropolitan area, blending historic shrines with modern rail networks and architecture.',
      funFact: 'When Emperor Meiji moved the imperial court from Kyoto to Edo in 1868, the city was renamed Tokyo, meaning "Eastern Capital."',
      diagramType: 'general',
      videoTitle: 'Geography of Tokyo and Japan',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'Tokyo Japan geography for kids',
    },
  },
  // ==========================================
  // FINE ARTS (4 Tossups)
  // ==========================================
  {
    id: 'arts-vis-1',
    subjectId: 'fine-arts',
    category: 'Visual Arts',
    question:
      'Painted on a poplar wood panel using a smoky blending technique called sfumato, this portrait was stolen from its Paris museum in 1911 by Vincenzo Peruggia before being recovered two years later. [GOLD] Its subject is believed to be Lisa Gherardini, the wife of a Florentine silk merchant, seated in front of a winding imaginary mountain landscape. [SILVER] Millions of visitors view it behind bulletproof glass in the Louvre Museum every year. [BRONZE] For 10 points, name this world-famous portrait with an enigmatic smile painted by Leonardo da Vinci.',
    answer: 'Mona Lisa',
    acceptable: ['the mona lisa', 'la gioconda', 'la joconde'],
    coreDefinition: 'portrait with an enigmatic smile painted by Leonardo da Vinci',
    triggerTrivia: [
      'smoky blending technique called sfumato',
      'behind bulletproof glass in the Louvre Museum',
    ],
    explainer: {
      summary:
        'Leonardo da Vinci painted the Mona Lisa in Florence during the Italian Renaissance, around 1503–1519. Its soft, shadow-blended brushwork (sfumato) gives the subject her lifelike expression.',
      funFact: 'Before it was stolen in 1911 and made headlines worldwide, the Mona Lisa was admired by art historians but was not yet the most famous painting on Earth.',
      diagramType: 'general',
      videoTitle: 'The Story Behind the Mona Lisa',
      videoChannel: 'Art History for Kids',
      videoSearchQuery: 'Mona Lisa Leonardo da Vinci explained for kids',
    },
  },
  {
    id: 'arts-vis-2',
    subjectId: 'fine-arts',
    category: 'Visual Arts',
    question:
      'Completed in June 1889 from an east-facing asylum window in Saint-Rémy-de-Provence, this oil-on-canvas work features a dark cypress tree rising in the foreground on the left. [GOLD] Thick, expressive brushstrokes form eleven glowing celestial orbs and a bright crescent moon above an idealized village steeple. [SILVER] Now displayed at the Museum of Modern Art in New York, it exemplifies Dutch Post-Impressionism. [BRONZE] For 10 points, name this swirling night-sky painting by Vincent van Gogh.',
    answer: 'The Starry Night',
    acceptable: ['starry night'],
    coreDefinition: 'swirling night-sky painting by Vincent van Gogh',
    triggerTrivia: [
      'dark cypress tree rising in the foreground on the left',
      'Museum of Modern Art in New York',
    ],
    explainer: {
      summary:
        'Vincent van Gogh painted The Starry Night in 1889 in southern France using thick, swirling impasto strokes of cobalt blue and luminous yellow.',
      funFact: 'The tiny village spire in the painting was inspired by Van Gogh’s memories of his childhood homeland in the Netherlands.',
      diagramType: 'general',
      videoTitle: 'Vincent van Gogh and The Starry Night',
      videoChannel: 'Art History for Kids',
      videoSearchQuery: 'Starry Night Vincent van Gogh for kids',
    },
  },
  {
    id: 'arts-mus-1',
    subjectId: 'fine-arts',
    category: 'Classical Music',
    question:
      'Born in Bonn in 1770, this composer wrote the "Moonlight Sonata" and dedicated his third symphony, the "Eroica," before rededicating it after Napoleon crowned himself emperor. [GOLD] His fifth symphony opens with a famous four-note "short-short-short-long" motif often described as fate knocking at the door. [SILVER] Despite losing nearly all of his hearing later in life, he premiered his Ninth Symphony featuring the choral "Ode to Joy." [BRONZE] For 10 points, name this towering German composer who bridged the Classical and Romantic eras.',
    answer: 'Ludwig van Beethoven',
    acceptable: ['beethoven', 'ludwig beethoven'],
    coreDefinition: 'German composer who bridged the Classical and Romantic eras',
    triggerTrivia: [
      'four-note "short-short-short-long" motif',
      'Ninth Symphony featuring the choral "Ode to Joy"',
    ],
    explainer: {
      summary:
        'Ludwig van Beethoven revolutionized Western music with nine symphonies, piano sonatas, and string quartets. Even after becoming deaf, he composed many of his greatest works by hearing the music in his mind.',
      funFact: 'At the 1824 premiere of his Ninth Symphony, a singer gently turned Beethoven around so he could see the audience applauding.',
      diagramType: 'general',
      videoTitle: 'Meet Ludwig van Beethoven',
      videoChannel: 'Classics for Kids',
      videoSearchQuery: 'Ludwig van Beethoven biography for kids',
    },
  },
  {
    id: 'arts-vis-3',
    subjectId: 'fine-arts',
    category: 'Architecture',
    question:
      'Designed under chief architect Ustad Ahmad Lahauri, this symmetrical complex stands on the southern bank of the Yamuna River and is flanked by a red sandstone mosque and guest house. [GOLD] Four slightly outward-leaning minarets frame its central onion-shaped dome, which is inlaid with semi-precious stones in floral calligraphy patterns. [SILVER] Mughal emperor Shah Jahan commissioned it in 1632 as a mausoleum for his beloved wife, Mumtaz Mahal. [BRONZE] For 10 points, name this iconic white marble monument in Agra, India.',
    answer: 'Taj Mahal',
    acceptable: ['the taj mahal'],
    coreDefinition: 'iconic white marble monument in Agra, India',
    triggerTrivia: [
      'southern bank of the Yamuna River',
      'Mughal emperor Shah Jahan commissioned it in 1632',
    ],
    explainer: {
      summary:
        'Built in the 17th century during the Mughal Empire, the Taj Mahal blends Persian, Islamic, and Indian architectural styles in gleaming white Makrana marble.',
      funFact: 'The four corner minarets lean slightly outward on purpose so that in an earthquake they would fall away from the main tomb.',
      diagramType: 'general',
      videoTitle: 'Architecture of the Taj Mahal',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'Taj Mahal history architecture for kids',
    },
  },
  // ==========================================
  // LITERATURE (4 Tossups)
  // ==========================================
  {
    id: 'arts-lit-2',
    subjectId: 'literature',
    category: 'Authors & Poetry',
    question:
      'Born in Stratford-upon-Avon in 1564, this writer co-owned the Lord Chamberlain’s Men theater troupe and staged many plays at the open-air Globe Theatre in London. [GOLD] He wrote 154 sonnets along with comedies such as A Midsummer Night’s Dream and histories about English kings. [SILVER] His tragedies include Macbeth, Hamlet, and the story of two star-crossed lovers from Verona. [BRONZE] For 10 points, name this famous English playwright known as the "Bard of Avon," who wrote Romeo and Juliet.',
    answer: 'William Shakespeare',
    acceptable: ['shakespeare', 'bard of avon'],
    coreDefinition: 'English playwright known as the "Bard of Avon," who wrote Romeo and Juliet',
    triggerTrivia: [
      'open-air Globe Theatre in London',
      'tragedies include Macbeth, Hamlet',
    ],
    explainer: {
      summary:
        'William Shakespeare wrote 39 plays and 154 sonnets in Elizabethan and Jacobean England, shaping modern English with hundreds of lasting phrases and stories.',
      funFact: 'Everyday phrases like "break the ice," "wild-goose chase," and "heart of gold" first appeared in print in Shakespeare’s works.',
      diagramType: 'general',
      videoTitle: 'Who Was William Shakespeare?',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'William Shakespeare biography for kids',
    },
  },
  {
    id: 'lit-world-2',
    subjectId: 'literature',
    category: 'World Literature',
    question:
      'Opening with an invocation to the Muse to sing of a "man of twists and turns," this ancient Greek epic begins with Telemachus searching for news of his missing father. [GOLD] Along his ten-year journey home to Ithaca, the hero blinds the Cyclops Polyphemus, resists the song of the Sirens, and sails between Scylla and Charybdis. [SILVER] At home, his clever wife Penelope delays eager suitors by weaving and unraveling a burial shroud. [BRONZE] For 10 points, name this epic poem attributed to Homer that follows Odysseus after the Trojan War.',
    answer: 'The Odyssey',
    acceptable: ['odyssey'],
    coreDefinition: 'epic poem attributed to Homer that follows Odysseus after the Trojan War',
    triggerTrivia: [
      'blinds the Cyclops Polyphemus, resists the song of the Sirens',
      'wife Penelope delays eager suitors',
    ],
    explainer: {
      summary:
        'Composed in ancient Greece around the 8th century BCE, The Odyssey is the companion epic to The Iliad and gave English the word "odyssey" for a long, eventful journey.',
      funFact: 'Odysseus told the Cyclops his name was "Nobody," so when Polyphemus shouted that "Nobody" had hurt him, the other giants didn’t come to help.',
      diagramType: 'general',
      videoTitle: 'Homer and The Odyssey',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'The Odyssey Homer summary for kids',
    },
  },
  {
    id: 'lit-classic-3',
    subjectId: 'literature',
    category: 'Classic Stories',
    question:
      'In this 1952 children’s novel illustrated by Garth Williams, Fern Arable convinces her father to spare the runt of a litter and raises him on Zuckerman’s farm. [GOLD] A rat named Templeton retrieves clippings from the county dump so a clever barn resident can weave words like "Terrific," "Radiant," and "Humble" into her silk web. [SILVER] Those miraculous messages save a gentle pig named Wilbur from becoming winter bacon. [BRONZE] For 10 points, name this beloved novel by E. B. White named for Wilbur’s loyal spider friend.',
    answer: 'Charlotte’s Web',
    acceptable: ["charlotte's web", 'charlottes web'],
    coreDefinition: 'beloved novel by E. B. White named for Wilbur’s loyal spider friend',
    triggerTrivia: [
      'weave words like "Terrific," "Radiant," and "Humble" into her silk web',
      'save a gentle pig named Wilbur',
    ],
    explainer: {
      summary:
        'E. B. White’s Charlotte’s Web tells the story of friendship and devotion between Wilbur the pig and Charlotte A. Cavatica, a barn spider.',
      funFact: 'E. B. White was inspired to write the book after watching a real barn spider spin an egg sac on his farm in Maine.',
      diagramType: 'general',
      videoTitle: 'About E. B. White and Charlotte’s Web',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'Charlottes Web EB White book overview',
    },
  },
  {
    id: 'lit-authors-4',
    subjectId: 'literature',
    category: 'Authors & Poetry',
    question:
      'Composed of three unrhymed lines totaling seventeen syllables, this poetic form grew out of the opening stanza, or hokku, of linked collaborative verses called renga. [GOLD] Seventeenth-century master Matsuo Basho elevated it with vivid images of nature, such as an old pond and the sound of a leaping frog. [SILVER] Traditional examples include a seasonal reference word called a kigo and follow a strict 5-7-5 syllable rhythm. [BRONZE] For 10 points, name this short form of Japanese poetry.',
    answer: 'Haiku',
    acceptable: ['a haiku', 'haikus'],
    coreDefinition: 'short form of Japanese poetry',
    triggerTrivia: [
      'Matsuo Basho elevated it with vivid images of nature',
      'follow a strict 5-7-5 syllable rhythm',
    ],
    explainer: {
      summary:
        'A haiku is a concise Japanese poetic form that captures a single moment in nature or daily life in three lines of 5, 7, and 5 syllables.',
      funFact: 'Matsuo Basho’s most famous haiku—about a frog jumping into an old pond—has been translated into English more than a hundred different ways.',
      diagramType: 'general',
      videoTitle: 'What Is a Haiku?',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'What is a haiku poem for kids',
    },
  },
  // ==========================================
  // SCIENCE & MATH — MATHEMATICS ADDITIONS (3 Tossups)
  // ==========================================
  {
    id: 'math-1',
    subjectId: 'science-math',
    category: 'Mathematics',
    question:
      'Known to ancient Babylonians and approximated by Archimedes using 96-sided polygons, this irrational and transcendental constant cannot be written as an exact fraction of two integers. [GOLD] Every March 14, enthusiasts celebrate it because its decimal digits begin with 3.14159. [SILVER] Multiplying this number by the diameter of any circle gives its circumference, and multiplying it by the radius squared gives its area. [BRONZE] For 10 points, name this mathematical constant represented by the sixteenth letter of the Greek alphabet.',
    answer: 'Pi',
    acceptable: ['π', '3.14'],
    coreDefinition: 'mathematical constant represented by the sixteenth letter of the Greek alphabet',
    triggerTrivia: [
      'decimal digits begin with 3.14159',
      'Multiplying this number by the diameter of any circle gives its circumference',
    ],
    explainer: {
      summary:
        'Pi (π) is the ratio of any circle’s circumference to its diameter—always approximately 3.14159, no matter how large or small the circle is.',
      funFact: 'Computers have calculated pi to more than 100 trillion decimal places, and the digits never repeat in a pattern.',
      diagramType: 'general',
      videoTitle: 'What Is Pi?',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'What is pi math explained for kids',
    },
  },
  {
    id: 'math-2',
    subjectId: 'science-math',
    category: 'Mathematics',
    question:
      'Two is the only even member of this infinite set of whole numbers, a fact proved in ancient Greece by Euclid alongside his proof that the set never ends. [GOLD] The Sieve of Eratosthenes finds members of this set by crossing out multiples of 2, 3, 5, and 7 on a number grid. [SILVER] Every whole number greater than 1 can be factored uniquely into a product of these building-block numbers, which begin 2, 3, 5, 7, 11, 13. [BRONZE] For 10 points, name these whole numbers greater than 1 that have exactly two factors: 1 and themselves.',
    answer: 'Prime numbers',
    acceptable: ['prime', 'primes', 'prime number'],
    coreDefinition: 'whole numbers greater than 1 that have exactly two factors: 1 and themselves',
    triggerTrivia: [
      'Two is the only even member of this infinite set',
      'Sieve of Eratosthenes finds members of this set',
    ],
    explainer: {
      summary:
        'Prime numbers are the atoms of arithmetic: numbers like 2, 3, 5, 7, and 11 that cannot be divided evenly by any whole number other than 1 and themselves.',
      funFact: 'Modern internet encryption relies on the difficulty of factoring giant numbers made by multiplying two enormous primes together.',
      diagramType: 'general',
      videoTitle: 'Prime Numbers and the Sieve of Eratosthenes',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'Prime numbers explained for kids',
    },
  },
  {
    id: 'math-3',
    subjectId: 'science-math',
    category: 'Mathematics',
    question:
      'Introduced to European readers in the 1202 book Liber Abaci through a puzzle about growing rabbit populations, this sequence’s consecutive ratios approach the Golden Ratio, about 1.618. [GOLD] Its numbers appear in the spiral counts of sunflower seeds, pinecones, and pineapple scales. [SILVER] Starting with 0 and 1, each new term is found by adding the two numbers right before it: 0, 1, 1, 2, 3, 5, 8, 13, 21. [BRONZE] For 10 points, name this famous number sequence named for an Italian mathematician from Pisa.',
    answer: 'Fibonacci sequence',
    acceptable: ['fibonacci', 'fibonacci numbers', 'the fibonacci sequence'],
    coreDefinition: 'famous number sequence named for an Italian mathematician from Pisa',
    triggerTrivia: [
      'consecutive ratios approach the Golden Ratio',
      '0, 1, 1, 2, 3, 5, 8, 13, 21',
    ],
    explainer: {
      summary:
        'In the Fibonacci sequence, each number equals the sum of the previous two numbers. It was known in ancient Indian mathematics centuries before Leonardo of Pisa (Fibonacci) popularized it in Europe.',
      funFact: 'Count the petals on many flowers—lilies have 3, buttercups have 5, daisies often have 21 or 34—all Fibonacci numbers.',
      diagramType: 'general',
      videoTitle: 'The Fibonacci Sequence in Nature',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'Fibonacci sequence nature math for kids',
    },
  },
  // ==========================================
  // RMPSS & CURRENT EVENTS (4 Tossups)
  // ==========================================
  {
    id: 'arts-lit-1',
    subjectId: 'rmpss-current',
    category: 'Mythology & Religion',
    question:
      'In Homer’s Iliad, the messenger Iris and the blacksmith Hephaestus dwell on this peak, whose gates of cloud are guarded by the Hours. [GOLD] Located in northern Greece near the Aegean Sea, its highest summit is Mytikas, rising nearly 9,600 feet above sea level. [SILVER] In ancient stories, Zeus ruled from a golden throne here alongside Hera, Athena, Apollo, and Poseidon. [BRONZE] For 10 points, name this tallest mountain in Greece, celebrated in mythology as the home of the twelve major gods.',
    answer: 'Mount Olympus',
    acceptable: ['olympus', 'mt olympus', 'mt. olympus'],
    coreDefinition: 'tallest mountain in Greece, celebrated in mythology as the home of the twelve major gods',
    triggerTrivia: [
      'highest summit is Mytikas',
      'Zeus ruled from a golden throne here alongside Hera, Athena, Apollo, and Poseidon',
    ],
    explainer: {
      summary:
        'Mount Olympus is both a real mountain range in northern Greece and the mythical home of the twelve Olympian gods in ancient Greek mythology.',
      funFact: 'The Olympic Games were named after Olympia in southern Greece, where athletes honored Zeus, ruler of Mount Olympus.',
      diagramType: 'general',
      videoTitle: 'Mount Olympus & Greek Mythology',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'Greek mythology Mount Olympus for kids',
    },
  },
  {
    id: 'rmpss-phil-2',
    subjectId: 'rmpss-current',
    category: 'Philosophy',
    question:
      'Leaving behind no written books of his own, this Athenian thinker is known largely through the dialogues of his student Plato and the writings of Xenophon. [GOLD] He taught by asking probing questions to uncover contradictions in everyday assumptions—a technique still called by his name in classrooms today. [SILVER] Put on trial in 399 BCE in Athens, he accepted a cup of poison hemlock rather than flee the city. [BRONZE] For 10 points, name this foundational ancient Greek philosopher who taught Plato, who in turn taught Aristotle.',
    answer: 'Socrates',
    acceptable: ['socrates of athens'],
    coreDefinition: 'foundational ancient Greek philosopher who taught Plato, who in turn taught Aristotle',
    triggerTrivia: [
      'asking probing questions to uncover contradictions',
      'accepted a cup of poison hemlock',
    ],
    explainer: {
      summary:
        'Socrates (c. 470–399 BCE) helped establish Western philosophy by encouraging careful questioning and self-examination through the Socratic method.',
      funFact: 'One of his most famous ideas is that wisdom begins by admitting what you do not yet know.',
      diagramType: 'general',
      videoTitle: 'Who Was Socrates?',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'Socrates ancient Greek philosophy for kids',
    },
  },
  {
    id: 'rmpss-soc-3',
    subjectId: 'rmpss-current',
    category: 'Social Science',
    question:
      'Economists often illustrate this core principle using two intersecting curves on a graph, where the point they cross marks the market equilibrium price. [GOLD] When a popular winter coat becomes scarce during a blizzard, prices typically rise, while a surplus of extra apples after a bumper harvest tends to push prices down. [SILVER] Adam Smith famously explored how buyers and sellers balance these two forces without central direction. [BRONZE] For 10 points, name this fundamental pair of economic forces comparing how much of a good is available with how much people want to buy.',
    answer: 'Supply and demand',
    acceptable: ['demand and supply', 'law of supply and demand'],
    coreDefinition: 'pair of economic forces comparing how much of a good is available with how much people want to buy',
    triggerTrivia: [
      'point they cross marks the market equilibrium price',
      'Adam Smith famously explored how buyers and sellers balance these two forces',
    ],
    explainer: {
      summary:
        'Supply is how much of a product or service is available, while demand is how strongly buyers want it. Together, they help determine market prices.',
      funFact: 'Even collectible trading cards follow supply and demand: rare cards with small supply and high collector demand sell for far more than common ones.',
      diagramType: 'general',
      videoTitle: 'Supply and Demand Explained',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'Supply and demand economics for kids',
    },
  },
  {
    id: 'rmpss-curr-4',
    subjectId: 'rmpss-current',
    category: 'Current Events',
    question:
      'Founded in San Francisco in October 1945 to replace the League of Nations, its headquarters sits along the East River in New York City, while its International Court of Justice meets in The Hague. [GOLD] Its Security Council includes five permanent members—the United States, the United Kingdom, France, Russia, and China—alongside ten rotating members. [SILVER] Its agencies include UNICEF for children’s welfare and UNESCO for world heritage and education. [BRONZE] For 10 points, name this global organization of 193 member countries dedicated to international cooperation and peace.',
    answer: 'United Nations',
    acceptable: ['the united nations', 'un', 'u.n.'],
    coreDefinition: 'global organization of 193 member countries dedicated to international cooperation and peace',
    triggerTrivia: [
      'headquarters sits along the East River in New York City',
      'agencies include UNICEF for children’s welfare and UNESCO',
    ],
    explainer: {
      summary:
        'The United Nations brings nearly every nation on Earth together to coordinate diplomacy, humanitarian relief, global health, and heritage protection.',
      funFact: 'The UN has six official languages: Arabic, Chinese, English, French, Russian, and Spanish.',
      diagramType: 'general',
      videoTitle: 'What Is the United Nations?',
      videoChannel: 'Educational Video',
      videoSearchQuery: 'United Nations explained for kids',
    },
  },
];

// Starspell batch 3 authoring (ss-0041..ss-0060), extension pack ext-20261222-4.
// Easy: saturn, jupiter, sunspot, telescope, rings, astronaut. Medium: spectrum, infrared, ellipse,
// nucleus, fusion, density, cluster, binary, vacuum. Hard: lepton, redshift, baryon, opacity, positron.
// All words are in the frozen guesses-v1 list and none repeats an earlier Starspell word.
import type { SsDraft } from '../../../../../../scripts/research/build-batch.ts';

export default [
  {
    id: 'ss-0041', d: 'easy', t: 'planetary', label: 'Saturn', word: 'saturn',
    ex: 'Saturn is the sixth planet from the Sun and the second largest. Its rings are the most spectacular and complex in the solar system, and it has dozens of moons.',
    f: 'A day on Saturn, one full spin, lasts only about 10.7 hours.',
    why: 'Easy: a famous planet name, six letters.',
    notes: 'Position, size, rings, moons and rotation from NASA Saturn facts.',
    ev: [
      { s: 'nasa-saturn-facts', sec: 'Saturn Facts', claims: ['Saturn is the sixth planet and second largest; none of the other ringed planets\' rings are as spectacular or complex; it has dozens of moons; it rotates once in about 10.7 hours.'], q: ['Saturn is the sixth planet from the Sun, and the second-largest planet in our solar system', 'none are as spectacular or as complex as Saturn\'s', 'hours (the time it takes for Saturn to rotate or spin around once)'] },
    ],
  },
  {
    id: 'ss-0042', d: 'easy', t: 'planetary', label: 'Jupiter', word: 'jupiter',
    ex: 'Jupiter is the largest planet in the solar system, a giant ball of mostly hydrogen and helium. Its famous stripes and swirls are bands of clouds.',
    f: 'Jupiter\'s stripes are cold, windy clouds of ammonia and water floating in an atmosphere of hydrogen and helium.',
    why: 'Easy: a famous planet name, seven letters.',
    notes: 'Size and cloud makeup from NASA Jupiter facts.',
    ev: [
      { s: 'nasa-jupiter-facts', sec: 'Jupiter Facts', claims: ['Jupiter is the largest planet; its stripes and swirls are cold, windy clouds of ammonia and water in a hydrogen and helium atmosphere.'], q: ['It\'s the largest planet in our solar system', 'Jupiter\'s signature stripes and swirls are actually cold, windy clouds of ammonia and water'] },
    ],
  },
  {
    id: 'ss-0043', d: 'easy', t: 'solar', label: 'Sunspot', word: 'sunspot',
    ex: 'A sunspot is a darker patch on the Sun\'s surface where magnetic fields loop up and hold back some of the heat, making the area cooler than its surroundings.',
    f: 'The number of sunspots rises and falls in a cycle roughly a decade long.',
    why: 'Easy: a compound word with an obvious meaning, seven letters.',
    notes: 'Definition from the NASA glossary (sunspots); the cycle from OpenStax 15.2. fof-0030 covers sunspot temperature as a true/false statement and et-0072 covers Schwabe\'s discovery; this fact states the cycle length only.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: sunspots', claims: ['Sunspots are cooler, darker regions on the Sun where the magnetic field loops up out of the surface.'], q: ['Cooler (and thus darker) regions on the Sun where the magnetic field loops up out of the solar surface'] },
      { s: 'ox-15-2', sec: 'Astronomy 2e 15.2: The Solar Cycle', claims: ['The number of sunspots varies systematically in cycles about a decade long.'], q: ['He found that the number of sunspots varied systematically, in cycles about a decade long'] },
    ],
  },
  {
    id: 'ss-0044', d: 'easy', t: 'observation', label: 'Telescope', word: 'telescope',
    ex: 'A telescope collects and focuses light with lenses or curved mirrors, letting us see faint and distant objects. Astronomers build telescopes for every kind of light, from radio to gamma rays.',
    f: 'For radio waves, a telescope can take the form of a large dish.',
    why: 'Easy: a familiar instrument, nine letters.',
    notes: 'Definition and forms for other wavelengths from the NASA glossary (telescope).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: telescope', claims: ['A telescope collects and focuses light using lenses and mirrors; astronomical telescopes work across the spectrum and may be a large dish for radio or a particle detector for gamma rays.'], q: ['by which rays of light are collected and focused', 'Astronomical telescopes collect light emitted by celestial objects across the electromagnetic spectrum', 'telescopes may take the form of a large dish (radio)'] },
    ],
  },
  {
    id: 'ss-0045', d: 'easy', t: 'planetary', label: 'Rings', word: 'rings',
    ex: 'Planetary rings are disks of countless pieces of dust, ice and small moonlets circling a planet. All four giant planets have them, though Saturn\'s are by far the brightest.',
    f: 'Ring systems are a common feature around giant planets.',
    why: 'Easy: a simple word, five letters.',
    notes: 'Definition and commonness from the NASA glossary (planetary ring); Saturn\'s ring makeup from OpenStax 12.5. All four giants having rings is from OpenStax 12.5 and general background.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: planetary ring', claims: ['A planetary ring is a disk of solid material such as dust and moonlets, a common component of satellite systems around giant planets.'], q: ['composed of solid material such as dust and moonlets, and is a common component of satellite systems around giant planets'] },
    ],
  },
  {
    id: 'ss-0046', d: 'easy', t: 'exploration', label: 'Astronaut', word: 'astronaut',
    ex: 'An astronaut is a person trained to travel into space. In July 1969, Apollo 11 astronauts Neil Armstrong and Buzz Aldrin became the first people to walk on the Moon.',
    f: 'Buzz Aldrin flew on Gemini XII before becoming the lunar module pilot for Apollo 11.',
    why: 'Easy: a familiar job title, nine letters.',
    notes: 'Apollo 11 crew and Aldrin\'s career from NASA Apollo 11.',
    ev: [
      { s: 'nasa-apollo11', sec: 'Apollo 11', claims: ['Neil Armstrong was the first human to set foot on the Moon; Buzz Aldrin went to space on Gemini XII before becoming Apollo 11\'s lunar module pilot.'], q: ['First human to set foot on the Moon', 'went to space on Gemini XII before becoming the lunar module pilot for Apollo 11'] },
    ],
  },
  {
    id: 'ss-0047', d: 'medium', t: 'observation', label: 'Spectrum', word: 'spectrum',
    ex: 'A spectrum spreads light out by wavelength, like a rainbow. Astronomers record spectra with instruments called spectrographs to learn what stars and galaxies are made of.',
    f: 'The full electromagnetic spectrum runs from radio waves to gamma rays.',
    why: 'Medium: a science word, eight letters.',
    notes: 'Both meanings and instrument names from the NASA glossary (spectrum).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: spectrum', claims: ['A spectrum is light spread by wavelength, captured by a spectrometer or spectrograph; it also means the whole range of electromagnetic radiation from radio to gamma rays.'], q: ['An image or plot showing the distribution of components of light according to wavelength', 'The entire range of wavelengths of electromagnetic radiation in all forms, from radio to gamma rays'] },
    ],
  },
  {
    id: 'ss-0048', d: 'medium', t: 'observation', label: 'Infrared', word: 'infrared',
    ex: 'Infrared light has longer wavelengths than red light, so our eyes cannot see it. The James Webb Space Telescope is built mainly to observe the universe in infrared.',
    f: 'Webb\'s near-infrared instruments also detect orange and red visible light.',
    why: 'Medium: a familiar but technical word, eight letters.',
    notes: 'Near-infrared definition and Webb instruments from the NASA glossary (near-infrared light).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: near-infrared light', claims: ['Near-infrared light has slightly longer wavelengths than visible light; Webb\'s near-infrared instruments detect 0.6 to 5 microns, including orange and red visible light.'], q: ['Near-infrared light has slightly longer wavelengths and slightly lower frequencies and energies than visible light', 'which includes orange and red visible light as well as the full range of near-infrared light'] },
    ],
  },
  {
    id: 'ss-0049', d: 'medium', t: 'gravity', label: 'Ellipse', word: 'ellipse',
    ex: 'An ellipse is a stretched circle, the shape of planetary orbits. It has two focus points, and for any point on the curve the distances to the two foci add up to the same total.',
    f: 'Johannes Kepler showed that every planet\'s orbit is an ellipse, not a perfect circle.',
    why: 'Medium: a geometry word, seven letters.',
    notes: 'Definition and planetary orbits from the NASA glossary (ellipse). et-0055 asks how Kepler made the discovery; the circle fact there is not repeated.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: ellipse', claims: ['An ellipse surrounds two focal points so the sum of distances is constant; a circle is an ellipse with both foci in the same spot; planetary orbits are ellipses.'], q: ['such that the sum of the distances from both of these points is constant', 'The orbits of the planets are non-circular ellipses, a fact first recognized by German astronomer Johannes Kepler'] },
    ],
  },
  {
    id: 'ss-0050', d: 'medium', t: 'stellar_physics', label: 'Nucleus', word: 'nucleus',
    ex: 'In an atom, the nucleus is the tiny, positively charged core of protons and neutrons that holds nearly all the atom\'s mass. Astronomers also use the word for a comet\'s solid body and a galaxy\'s bright center.',
    f: 'A comet\'s solid icy body is called its nucleus.',
    why: 'Medium: a word with several astronomy meanings, seven letters.',
    notes: 'All three meanings from the NASA glossary (nucleus).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: nucleus', claims: ['A nucleus is the positively charged core of an atom, of protons and usually neutrons, holding nearly all its mass; also the bright center of an active galaxy and the solid body of a comet.'], q: ['The positively charged core of an atom, composed of protons and (usually) neutrons, that makes up nearly all of its mass', 'The solid body of a comet'] },
    ],
  },
  {
    id: 'ss-0051', d: 'medium', t: 'stellar_physics', label: 'Fusion', word: 'fusion',
    ex: 'Fusion is the process in which atomic nuclei collide so fast that they stick together, releasing a large amount of energy. It powers the Sun and other stars.',
    f: 'The energy from fusion holds a star up against its own gravity and makes it glow.',
    why: 'Medium: a familiar science word, six letters.',
    notes: 'Definition and role in stars from the NASA glossary (fusion).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: fusion', claims: ['Fusion is atomic nuclei colliding fast enough to stick together and emit energy; in most stars hydrogen fuses into helium; the energy supports the star against collapse and makes it glow.'], q: ['The process in which atomic nuclei collide so fast that they stick together and emit a large amount of energy', 'supports the star\'s enormous mass from collapsing in on itself and causes the star to glow'] },
    ],
  },
  {
    id: 'ss-0052', d: 'medium', t: 'planetary', label: 'Density', word: 'density',
    ex: 'Density is how much mass is packed into a given volume. Comparing planets\' densities tells scientists whether they are mostly rock and metal or mostly gas and ice.',
    f: 'Lead is 11 times denser than water.',
    why: 'Medium: a science word, seven letters.',
    notes: 'Definition and the water and lead example from the NASA glossary (density). Use in planetary science is general background.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: density', claims: ['Density is the ratio of mass to volume; water is one gram per milliliter and lead is 11 times denser.'], q: ['The ratio of an object\'s mass to its volume', 'The density of lead is 11 times greater'] },
    ],
  },
  {
    id: 'ss-0053', d: 'medium', t: 'stellar_physics', label: 'Cluster', word: 'cluster',
    ex: 'A star cluster is a group of stars, from dozens to millions, that formed at about the same time and place. Open clusters are loose groups; globular clusters are tightly packed balls of very old stars.',
    f: 'Loose open clusters usually drift apart over hundreds of millions of years, while globular clusters stay together for billions.',
    why: 'Medium: a common word with a specific astronomy meaning, seven letters.',
    notes: 'Definition and the two cluster types from the NASA glossary (star cluster).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: star cluster', claims: ['A star cluster is dozens to millions of stars formed at about the same time and place; open clusters disperse over hundreds of millions of years, while globular clusters remain intact for billions.'], q: ['A collection of stars, ranging in number from dozens to millions, that formed at roughly the same time and place', 'typically disperse over hundreds of millions of years', 'remain intact for billions of years'] },
    ],
  },
  {
    id: 'ss-0054', d: 'medium', t: 'stellar_physics', label: 'Binary', word: 'binary',
    ex: 'A binary star is a pair of stars held together by gravity, each orbiting their shared center of mass. Many stars in our galaxy live in such pairs.',
    f: 'Neutron stars, like ordinary stars, can live alone or in binary systems with a companion.',
    why: 'Medium: a familiar word with an astronomy meaning, six letters.',
    notes: 'Definition from the NASA glossary (binary star); neutron star binaries from NASA Imagine the Universe (Neutron Stars). "Many stars" is general background.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: binary star', claims: ['A binary star is two stars gravitationally bound, orbiting their common center of mass.'], q: ['Two stars that are gravitationally bound together and orbit their common center of mass'] },
      { s: 'imagine-neutron-stars', sec: 'Neutron Stars', claims: ['Neutron stars can be found by themselves or in binary systems with a companion.'], q: ['they can be found by themselves or in binary systems with a companion'] },
    ],
  },
  {
    id: 'ss-0055', d: 'medium', t: 'cosmology', label: 'Vacuum', word: 'vacuum',
    ex: 'A vacuum is a space with no matter in it. Space comes close, but no vacuum is perfect: even the emptiest regions hold a few stray atoms and other particles.',
    f: 'Even in the most remote parts of the universe, there is roughly one atom or ion per cubic centimeter.',
    why: 'Medium: a familiar word with a subtle scientific meaning, six letters.',
    notes: 'Definition and atom density from the NASA glossary (vacuum). fof-0033 covers interstellar emptiness compared with lab vacuums; this fact is the atom-per-cubic-centimeter figure.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: vacuum', claims: ['A vacuum is ideally a space with no matter, but none is perfectly empty; even the most remote parts of the universe have roughly one atom or ion per cubic centimeter.'], q: ['Ideally, a space in which all matter is absent, but in reality, no vacuum is perfectly free of matter', 'there\'s roughly one atom or ion per cubic centimeter'] },
    ],
  },
  {
    id: 'ss-0056', d: 'hard', t: 'cosmology', label: 'Lepton', word: 'lepton',
    ex: 'A lepton is one of the basic building blocks of matter. There are six kinds of leptons, including the electron and the neutrino.',
    f: 'Protons and neutrons are not elementary particles: each is built from smaller particles called quarks.',
    why: 'Hard: a particle physics term, six letters.',
    notes: 'Leptons, quarks and composite particles from the NASA glossary (elementary particle); neutrino types from OpenStax 16.2.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: elementary particle', claims: ['Elementary fermions include six leptons, including electrons and neutrinos, and six quarks; protons and neutrons are built from two or more quarks.'], q: ['six leptons — including electrons and neutrinos — and six quarks', 'such as the protons and neutrons in atomic nuclei, are built from two or more quarks'] },
      { s: 'ox-16-2', sec: 'Astronomy 2e 16.2: Mass, Energy, and the Theory of Relativity', claims: ['There are three different types of neutrinos, and neutrinos have a tiny mass; electrons are at least 500,000 times more massive.'], q: ['We now know that there are three different types of neutrinos'] },
    ],
  },
  {
    id: 'ss-0057', d: 'hard', t: 'cosmology', label: 'Redshift', word: 'redshift',
    ex: 'Redshift is the stretching of light toward longer, redder wavelengths. It can come from an object moving away, from light climbing out of strong gravity, or from space itself expanding.',
    f: 'Light escaping a massive object such as a white dwarf is redshifted by gravity.',
    why: 'Hard: a key technical term with three distinct causes, eight letters.',
    notes: 'Three forms of redshift from the NASA glossary (redshift); Doppler redshift of receding stars from OpenStax 17.4. fof-0077 covers expansion stretching light; this fact is gravitational redshift.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: redshift', claims: ['Redshift is a shift to longer wavelengths, with three forms: Doppler, gravitational (light escaping massive objects like the Sun or a white dwarf) and cosmological (stretching of space).'], q: ['The apparent shift toward longer wavelengths of light or spectral lines emitted by an object', 'gravitational redshift, seen as light escapes massive objects, such as the Sun or a white dwarf'] },
      { s: 'ox-17-4', sec: 'Astronomy 2e 17.4: Using Spectra to Measure Stellar Radius, Composition, and Motion', claims: ['Spectral lines of a star moving away are shifted toward the red end of the spectrum.'], q: ['shifted toward the red end of the spectrum if the star is moving away from us'] },
    ],
  },
  {
    id: 'ss-0058', d: 'hard', t: 'cosmology', label: 'Baryon', word: 'baryon',
    ex: 'A baryon is a particle made of three quarks. Protons and neutrons are baryons, so "baryonic matter" means the ordinary matter that makes up stars, planets and people.',
    f: 'Mesons, cousins of baryons, are built from only two quarks and are unstable.',
    why: 'Hard: a specialist physics word, six letters.',
    notes: 'Definition and meson comparison from the NASA glossary (baryon); ordinary matter share from NASA Dark Matter. "Baryonic matter" as ordinary matter is general background.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: baryon', claims: ['Baryons are hadrons of three quarks, including protons and neutrons; mesons are unstable particles of only two quarks.'], q: ['A class of hadrons built from three quarks that includes protons and neutrons', 'The other class, called mesons, are unstable particles built from only two quarks'] },
      { s: 'nasa-dark-matter', sec: 'Dark Matter', claims: ['Ordinary matter makes up only about 5% of the universe, while dark matter makes up about 27%.'], q: ['scientists estimate that ordinary matter makes up only about 5% of the universe'] },
    ],
  },
  {
    id: 'ss-0059', d: 'hard', t: 'stellar_physics', label: 'Opacity', word: 'opacity',
    ex: 'Opacity measures how well a material blocks light. Inside stars, opacity controls how easily energy can flow outward as radiation.',
    f: 'A material\'s opacity depends on its makeup, its temperature and its density.',
    why: 'Hard: an uncommon technical word, seven letters.',
    notes: 'Definition and dependencies from the NASA glossary (opacity); energy flow through stellar interiors from OpenStax 16.3.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: opacity', claims: ['Opacity is the property of matter that prevents light passing through; it depends on chemical composition, temperature and density.'], q: ['A property of matter that prevents light from passing through it', 'depends on its chemical composition (some elements absorb light more easily than others), its temperature, and its density'] },
      { s: 'ox-16-3', sec: 'Astronomy 2e 16.3: The Solar Interior: Theory', claims: ['Gases in stellar interiors are very opaque, so a photon travels only a tiny distance before being absorbed, making radiation an inefficient way to move energy.'], q: ['gases in stellar interiors are very opaque'] },
    ],
  },
  {
    id: 'ss-0060', d: 'hard', t: 'cosmology', label: 'Positron', word: 'positron',
    ex: 'A positron is the antimatter twin of the electron: it has the same mass but a positive electric charge instead of a negative one.',
    f: 'When a positron meets an electron, the two annihilate and turn into gamma-ray light.',
    why: 'Hard: an antimatter term, eight letters.',
    notes: 'Definition from the NASA glossary (positron) and OpenStax 16.2; electron-positron annihilation into two gamma-ray photons from the glossary (annihilation).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: positron', claims: ['A positron has the same mass and spin as an electron but positive charge; it is the electron\'s antimatter counterpart.'], q: ['An elementary particle with the same mass and spin as an electron but opposite electrical charge (positive)', 'An electron and a positron annihilate to produce two gamma-ray photons'] },
      { s: 'ox-16-2', sec: 'Astronomy 2e 16.2: Mass, Energy, and the Theory of Relativity', claims: ['The positron is the antielectron, with the electron\'s mass but positive charge; when a particle meets its antiparticle they annihilate.'], q: ['The antielectron is the positron , which has the same mass as the electron but is positively charged'] },
    ],
  },
] satisfies SsDraft[];

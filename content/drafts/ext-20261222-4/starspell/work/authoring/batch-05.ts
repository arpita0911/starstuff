// Starspell batch 5 authoring (ss-0081..ss-0100), extension pack ext-20261222-4.
// Easy: solar, dwarf, astronomy, dust, giant, spiral. Medium: frequency, electron, weight, bulge,
// hydrogen, gamma, molecule, wave, transient. Hard: starburst, accretion, aphelion, gluon, sidereal.
// All words are in the frozen guesses-v1 list and none repeats an earlier Starspell word.
import type { SsDraft } from '../../../../../../scripts/research/build-batch.ts';

export default [
  {
    id: 'ss-0081', d: 'easy', t: 'solar', label: 'Solar', word: 'solar',
    ex: '"Solar" means having to do with the Sun. The solar wind, for example, is a constant outflow of charged particles streaming from the Sun in all directions.',
    f: 'Near Earth, the solar wind typically moves at about 895,000 miles per hour.',
    why: 'Easy: a familiar adjective, five letters.',
    notes: 'Solar wind description and speed from the NASA glossary (solar wind).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: solar wind', claims: ['The solar wind is a constant outflow of charged particles and magnetic fields from the Sun in all directions, typically about 895,000 mph near Earth.'], q: ['The solar wind is a constant outflow of charged particles', 'It typically moves at about 895,000 mph'] },
    ],
  },
  {
    id: 'ss-0082', d: 'easy', t: 'planetary', label: 'Dwarf', word: 'dwarf',
    ex: 'A dwarf planet orbits the Sun and is massive enough to be round, but it has not cleared its orbit of similar-sized objects. The word "dwarf" is also used for small, ordinary stars like red dwarfs.',
    f: 'The recognized dwarf planets include Ceres, Pluto, Eris, Makemake and Haumea.',
    why: 'Easy: a familiar word, five letters.',
    notes: 'Definition and list from the NASA glossary (dwarf planet); dwarf stars from the glossary (dwarf star). fof-0050 covers why Pluto was reclassified; this fact is the list.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: dwarf planet', claims: ['A dwarf planet orbits the Sun, is round, but has not cleared its orbital path; dwarf planets include Ceres, Pluto, Eris, Makemake and Haumea.'], q: ['has enough mass to have a spherical or nearly spherical shape', 'Dwarf planets include Ceres, Pluto, Eris, Makemake, and Haumea'] },
    ],
  },
  {
    id: 'ss-0083', d: 'easy', t: 'observation', label: 'Astronomy', word: 'astronomy',
    ex: 'Astronomy is the science of everything beyond Earth\'s atmosphere: the positions, motions, makeup and life stories of planets, stars, galaxies and the universe itself.',
    f: 'Astrophysics is the branch of astronomy that studies the physical nature of stars, galaxies and gas clouds, such as their temperatures and chemical makeup.',
    why: 'Easy: the name of the science itself, nine letters.',
    notes: 'Definitions of astronomy and astrophysics from the NASA glossary.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: astronomy; astrophysics', claims: ['Astronomy is the scientific study of matter in outer space, including positions, motion, composition and evolution of celestial bodies; astrophysics is the branch concerned with the physical nature of stars, galaxies and interstellar clouds.'], q: ['The scientific study of matter in outer space', 'The branch of astronomy concerned with the physical nature of stars, galaxies, interstellar clouds'] },
    ],
  },
  {
    id: 'ss-0084', d: 'easy', t: 'planetary', label: 'Dust', word: 'dust',
    ex: 'Cosmic dust is made of tiny solid particles drifting through space, many smaller than a grain of sand. Much of it comes from comets and asteroids, and some from dying stars and supernovae.',
    f: 'Cosmic dust is the largest source of material from space that reaches Earth today.',
    why: 'Easy: an everyday word, four letters.',
    notes: 'Size, sources and infall from the NASA glossary (cosmic dust).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: cosmic dust', claims: ['Cosmic dust particles range from a few molecules to 0.1 mm; much comes from comets and asteroids, some from aging stars and supernovae; they are the largest source of extraterrestrial material arriving on Earth.'], q: ['Much of the dust in our solar system originates from comets, asteroids, and planets', 'Such particles are the largest source of extraterrestrial material arriving on present-day Earth'] },
    ],
  },
  {
    id: 'ss-0085', d: 'easy', t: 'stellar_physics', label: 'Giant', word: 'giant',
    ex: 'A giant star is an aging star that has puffed up after using the hydrogen fuel in its core. Giants are larger and brighter than ordinary stars of the same temperature.',
    f: 'A giant star swells because exhausting its core hydrogen makes its outer layers puff up.',
    why: 'Easy: a familiar word, five letters.',
    notes: 'Definition and cause from the NASA glossary (giant star). fof-0049 covers the Sun\'s future; this fact describes giants in general.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: giant star', claims: ['A giant star is an evolved star, brighter and larger than main sequence stars of the same temperature, having exhausted core hydrogen, which puffs up its outer layers.'], q: ['Giant stars are brighter and have a larger radius than main sequence stars of the same temperature', 'which puffs up their outer layers'] },
    ],
  },
  {
    id: 'ss-0086', d: 'easy', t: 'galaxies', label: 'Spiral', word: 'spiral',
    ex: 'A spiral galaxy is a flat, spinning disk of stars, gas and dust with arms winding out from a central bulge. Our Milky Way is a spiral galaxy.',
    f: 'The arms of a spiral galaxy are rich in young, hot stars.',
    why: 'Easy: a familiar shape word, six letters.',
    notes: 'Structure and young stars in arms from the NASA glossary (spiral galaxy). The Milky Way as a spiral is general background.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: spiral galaxy', claims: ['A spiral galaxy has a central bulge of older stars and a flattened disk with a spiral pattern of young, hot stars.'], q: ['A typical spiral galaxy has a spherical central bulge of older stars', 'a spiral pattern of young, hot stars'] },
    ],
  },
  {
    id: 'ss-0087', d: 'medium', t: 'observation', label: 'Frequency', word: 'frequency',
    ex: 'A wave\'s frequency is how many wave cycles pass a point each second. For light, higher frequency means shorter wavelength and more energy.',
    f: 'Frequency is measured in hertz; one hertz is one cycle per second.',
    why: 'Medium: a physics word, nine letters.',
    notes: 'Definition and hertz from the NASA glossary (frequency). The energy link is from the glossary (photon), used in ss-0027\'s fact, so it is mentioned only in the explanation here.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: frequency', claims: ['Frequency describes how many cycles pass a point in a given time, often measured in hertz, where 1 Hz is one cycle per second.'], q: ['how many wave patterns or cycles pass by a fixed point in a given period of time', 'a wave with a frequency of 1 hertz completes 1 cycle each second'] },
    ],
  },
  {
    id: 'ss-0088', d: 'medium', t: 'stellar_physics', label: 'Electron', word: 'electron',
    ex: 'An electron is a tiny particle with a negative electric charge, found in the outer parts of atoms. Electrons jumping between energy levels create the bright and dark lines in spectra.',
    f: 'An electron has only about 0.0005 times the mass of a proton.',
    why: 'Medium: a familiar physics word, eight letters.',
    notes: 'Definition and mass ratio from the NASA glossary (electron). Spectral lines from electron transitions are general background (OpenStax 5.5).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: electron', claims: ['An electron is a negatively charged particle in the outer layers of atoms with 0.0005 the mass of the proton.'], q: ['A negatively charged particle commonly found in the outer layers of atoms', 'The electron has only 0.0005 the mass of the proton'] },
    ],
  },
  {
    id: 'ss-0089', d: 'medium', t: 'gravity', label: 'Weight', word: 'weight',
    ex: 'Weight is the pull of gravity on an object. Your mass stays the same everywhere, but your weight would change on the Moon or another planet.',
    f: 'Unlike mass, weight changes depending on where you are.',
    why: 'Medium: an everyday word with a precise science meaning, six letters.',
    notes: 'Definition and dependence on location from the NASA glossary (weight). et-0033 uses lunar weight as a calculation; this fact is the definition only.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: weight', claims: ['Weight is the force on an object due to gravity, and it changes with location.'], q: ['The force acting on an object due to gravity', 'Weight changes due to location'] },
    ],
  },
  {
    id: 'ss-0090', d: 'medium', t: 'galaxies', label: 'Bulge', word: 'bulge',
    ex: 'A galaxy\'s bulge is the thick, crowded concentration of stars at the center of a spiral galaxy, rising above and below the thin disk.',
    f: 'Some spiral galaxies are seen edge-on from Earth, which hides their spiral arms from view.',
    why: 'Medium: a familiar word with a galaxy meaning, five letters.',
    notes: 'Bulge, disk and edge-on viewing from NASA Galaxy Types; older stars in the bulge from the NASA glossary (spiral galaxy).',
    ev: [
      { s: 'nasa-galaxy-types', sec: 'Galaxy Types: Spiral', claims: ['Spiral galaxies have a pancake-like disk of stars and a central bulge; some spiral arms cannot be seen from Earth because we view the galaxy edge on.'], q: ['a pancake-like disk of stars and a central bulge or tight concentration of stars', 'some cannot be seen from Earth because we view the galaxy from the side, edge on'] },
    ],
  },
  {
    id: 'ss-0091', d: 'medium', t: 'cosmology', label: 'Hydrogen', word: 'hydrogen',
    ex: 'Hydrogen is the lightest and simplest element: one proton and one electron. It formed in the early universe and is the main fuel of stars.',
    f: 'Hydrogen makes up about 75% of the normal matter in the universe.',
    why: 'Medium: a familiar element name, eight letters.',
    notes: 'Structure, origin and abundance from the NASA glossary (hydrogen); stellar fusion from the glossary (fusion).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: hydrogen', claims: ['Hydrogen is the lightest atom, formed in the early universe; it is the most abundant element, about 75% of normal matter; an atom is one proton and one electron.'], q: ['Hydrogen formed in the early universe and is its most abundant element, making up about 75% of its normal matter', 'A hydrogen atom consists of just one proton and one electron'] },
    ],
  },
  {
    id: 'ss-0092', d: 'medium', t: 'compact_objects', label: 'Gamma', word: 'gamma',
    ex: 'Gamma rays are the highest-energy, shortest-wavelength form of light. They come from extreme events such as neutron star mergers and the collapse of massive stars into black holes.',
    f: 'Gamma rays can pass through materials that block X-rays.',
    why: 'Medium: a Greek letter used for a kind of light, five letters.',
    notes: 'Description, sources and penetration from the NASA glossary (gamma rays). et-0080 covers gamma-ray bursts with a different fact.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: gamma rays', claims: ['Gamma rays are the highest-energy, shortest-wavelength light; they penetrate materials opaque to X-rays and are produced by neutron star mergers and black hole formation.'], q: ['The highest-energy, shortest-wavelength light', 'They can penetrate materials opaque to X-rays', 'neutron star mergers, and the formation of black holes in collapsing stars'] },
    ],
  },
  {
    id: 'ss-0093', d: 'medium', t: 'astrobiology', label: 'Molecule', word: 'molecule',
    ex: 'A molecule is two or more atoms bound together, like water\'s two hydrogen atoms joined to one oxygen atom. Astronomers detect molecules in planetary atmospheres and in the clouds between stars.',
    f: 'A molecule is the smallest unit of a compound that can take part in that compound\'s typical chemical reactions.',
    why: 'Medium: a science word, eight letters.',
    notes: 'Definition and water example from the NASA glossary (molecule). Molecules in space from the glossary (ammonia, methane), used in other records.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: molecule', claims: ['A molecule is two or more atoms bound together, such as water; it is the smallest unit of a compound that can take part in its characteristic reactions.'], q: ['Two or more atoms bound together', 'water (H 2 O) has two hydrogen atoms bound to one oxygen atom', 'the smallest fundamental unit of a chemical compound'] },
    ],
  },
  {
    id: 'ss-0094', d: 'medium', t: 'observation', label: 'Wave', word: 'wave',
    ex: 'A wave is a vibration that carries energy from one place to another. Sound waves are vibrations in air, while light waves are vibrations in electric and magnetic fields and can cross empty space.',
    f: 'Light waves are vibrations in electromagnetic fields, so unlike sound they need no air to travel.',
    why: 'Medium: an everyday word with a physics meaning, four letters.',
    notes: 'Definition and examples from the NASA glossary (wave). "No air needed" follows from the definition and photons traveling in a vacuum (glossary, photon).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: wave', claims: ['A wave is a vibration transferring energy; sound waves are vibrations in air and light waves are vibrations in electromagnetic fields.'], q: ['A vibration in some media that transfers energy from one place to another', 'Light waves are vibrations in electromagnetic fields'] },
    ],
  },
  {
    id: 'ss-0095', d: 'medium', t: 'observation', label: 'Transient', word: 'transient',
    ex: 'In astronomy, a transient is something that appears in the sky and then fades away quickly, such as a supernova or a gamma-ray burst. Survey telescopes scan the sky to catch them.',
    f: 'A gamma-ray burst is a classic example of a transient.',
    why: 'Medium: a familiar word used in a specialist way, nine letters.',
    notes: 'Definition and example from the NASA glossary (transient). Survey telescopes are general background.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: transient', claims: ['A transient is a source that appears and then quickly disappears, such as a gamma-ray burst.'], q: ['A source that appears and then quickly disappears, such as a gamma-ray burst'] },
    ],
  },
  {
    id: 'ss-0096', d: 'hard', t: 'galaxies', label: 'Starburst', word: 'starburst',
    ex: 'A starburst galaxy is forming new stars far faster than ordinary galaxies, often after a close encounter or merger with another galaxy.',
    f: 'The Milky Way makes about three Sun-like stars a year, while a starburst galaxy can make 100 or more.',
    why: 'Hard: a compound technical term, nine letters.',
    notes: 'Definition, rates and triggers from the NASA glossary (starburst galaxy); M82 as a starburst example from Hubble Messier 82.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: starburst galaxy', claims: ['A starburst galaxy forms stars at an exceptionally high rate; the Milky Way forms about three Sun-like stars a year, starbursts 100 or more; starbursts may be triggered by encounters or mergers.'], q: ['The Milky Way galaxy forms stars at a rate of about three Sun-like stars per year, while starburst galaxies can form 100 or more Sun-like stars a year', 'may be triggered by a close encounter or merger with another galaxy'] },
      { s: 'hubble-m82', sec: 'Messier 82', claims: ['Red in the Hubble image of M82 represents hydrogen and infrared light indicating starburst activity.'], q: ['indicating starburst activity'] },
    ],
  },
  {
    id: 'ss-0097', d: 'hard', t: 'compact_objects', label: 'Accretion', word: 'accretion',
    ex: 'Accretion is growth by gradually gathering more matter through gravity. Young stars, planets and black holes all grow this way, often from a swirling disk of gas and dust.',
    f: 'The supermassive black hole at the center of the Milky Way is surrounded by a swirling accretion disk of hot gas.',
    why: 'Hard: a technical process word, nine letters.',
    notes: 'Definition from the NASA glossary (accretion; accretion disk); the Milky Way\'s central disk from NASA Black Holes.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: accretion', claims: ['Accretion is growth by gradual accumulation of matter by gravity; young stars, planets and black holes grow this way.'], q: ['Growth by the gradual accumulation of additional matter', 'Young stars, planets, and black holes grow in this way'] },
      { s: 'nasa-black-holes', sec: 'Black Holes', claims: ['The supermassive black hole at the Milky Way\'s center, Sagittarius A*, is surrounded by a swirling accretion disk of hot gas.'], q: ['It’s surrounded by a swirling accretion disk of hot gas'] },
    ],
  },
  {
    id: 'ss-0098', d: 'hard', t: 'gravity', label: 'Aphelion', word: 'aphelion',
    ex: 'Aphelion is the point in an orbit around the Sun that is farthest from the Sun. Its opposite, the closest point, is perihelion. A planet moves slowest at aphelion and fastest at perihelion.',
    f: 'From 1979 to 1999, Pluto was near perihelion and actually closer to the Sun than Neptune.',
    why: 'Hard: a technical orbital term, eight letters.',
    notes: 'Aphelion and speed changes from the NASA glossary (apoapsis; angular momentum); Pluto\'s perihelion from NASA Pluto facts.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: apoapsis; angular momentum', claims: ['The apoapsis is the farthest point of an orbit, called aphelion for a body orbiting the Sun; a planet moves faster at perihelion and slower at aphelion.'], q: ['The farthest point in the path of an orbiting body', 'aphelion, for a body orbiting the Sun', 'faster at perihelion, slower at aphelion'] },
      { s: 'nasa-pluto-facts', sec: 'Pluto: Orbit', claims: ['From 1979 to 1999 Pluto was near perihelion and closer to the Sun than Neptune.'], q: ['From 1979 to 1999, Pluto was near perihelion', 'Pluto was actually closer to the Sun than Neptune'] },
    ],
  },
  {
    id: 'ss-0099', d: 'hard', t: 'cosmology', label: 'Gluon', word: 'gluon',
    ex: 'A gluon is the force-carrying particle of the strong force, which glues quarks together inside protons and neutrons and binds atomic nuclei.',
    f: 'The strong nuclear force acts only over distances about the size of an atomic nucleus.',
    why: 'Hard: a particle physics term, five letters.',
    notes: 'Gluon as the strong-force carrier from the NASA glossary (elementary particle); strong force range from OpenStax 16.2.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: elementary particle', claims: ['Force carriers include the gluon, for the strong force, which binds atomic nuclei together.'], q: ['the gluon (the strong force, which binds atomic nuclei together)'] },
      { s: 'ox-16-2', sec: 'Astronomy 2e 16.2: Mass, Energy, and the Theory of Relativity', claims: ['Particles in the nucleus are held together by the strong nuclear force, a short-range force acting over distances about the size of the nucleus.'], q: ['held together by a very powerful force called the strong nuclear force', 'only capable of acting over distances about the size of the atomic nucleus'] },
    ],
  },
  {
    id: 'ss-0100', d: 'hard', t: 'observation', label: 'Sidereal', word: 'sidereal',
    ex: '"Sidereal" means measured relative to the distant stars. A sidereal day is how long a planet takes to spin once compared with the stars, slightly different from a day measured by the Sun.',
    f: 'The Moon\'s sidereal month, one orbit measured against the stars, is about 27.3 days, shorter than its cycle of phases.',
    why: 'Hard: an uncommon technical word, eight letters.',
    notes: 'Sidereal day and Mars example from OpenStax 10.1; solar versus sidereal day from OpenStax 4.3; sidereal month from OpenStax 4.5.',
    ev: [
      { s: 'ox-4-5', sec: 'Astronomy 2e 4.5: Phases and Motions of the Moon', claims: ['The Moon\'s sidereal period, its revolution measured relative to the stars, is 27.3217 days.'], q: ['the sidereal month is 27.3217 days to be exact'] },
      { s: 'ox-10-1', sec: 'Astronomy 2e 10.1: The Nearest Planets: An Overview', claims: ['Mars\'s sidereal day is 24 hours 37 minutes 23 seconds, a little longer than Earth\'s rotation period.'], q: ['its sidereal day is 24 hours 37 minutes 23 seconds'] },
    ],
  },
] satisfies SsDraft[];

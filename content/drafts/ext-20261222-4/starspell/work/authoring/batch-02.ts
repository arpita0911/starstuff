// Starspell batch 2 authoring (ss-0021..ss-0040), extension pack ext-20261222-4.
// Easy: earth, pluto, crater, meteor, aurora, planet. Medium: photon, plasma, neutron, helium,
// methane, ecliptic, protostar, parsec, meteorite. Hard: magnetar, kilonova, blazar, trojan, centaur.
// All words are in the frozen guesses-v1 list and none repeats an earlier Starspell word.
import type { SsDraft } from '../../../../../../scripts/research/build-batch.ts';

export default [
  {
    id: 'ss-0021', d: 'easy', t: 'planetary', label: 'Earth', word: 'earth',
    ex: 'Earth, our home planet, is the third planet from the Sun and the only place known to host life. It is the only planet in the solar system with liquid water on its surface.',
    f: 'Earth is the only planet in the solar system whose English name does not come from Greek or Roman mythology.',
    why: 'Easy: the most familiar planet name, five letters.',
    notes: 'Position, life, surface water and naming from NASA Earth facts.',
    ev: [
      { s: 'nasa-earth-facts', sec: 'Earth: Facts', claims: ['Earth is the third planet from the Sun, the only known inhabited place, the only planet with liquid surface water, and the only planet whose English name does not come from Greek or Roman mythology.'], q: ['the only planet in our solar system with liquid water on the surface', 'Earth is the only planet in the solar system whose English name does not come from Greek or Roman mythology'] },
    ],
  },
  {
    id: 'ss-0022', d: 'easy', t: 'planetary', label: 'Pluto', word: 'pluto',
    ex: 'Pluto is a dwarf planet in the Kuiper Belt beyond Neptune. NASA\'s New Horizons revealed mountains, plains, craters and glaciers on this small, icy world.',
    f: 'Pluto is only about 1,400 miles wide, about half the width of the United States.',
    why: 'Easy: a famous name, five letters.',
    notes: 'Surface features, New Horizons and size from NASA Pluto facts. fof-0074 covers Pluto\'s size relative to the Moon; this fact uses the US comparison.',
    ev: [
      { s: 'nasa-pluto-facts', sec: 'Pluto: Facts', claims: ['Pluto has mountains, valleys, plains, craters and glaciers; it is only about 1,400 miles wide, about half the width of the United States.'], q: ['Pluto is a complex and mysterious world with mountains, valleys, plains, craters, and glaciers', 'Pluto is only about 1,400 miles wide', 'only about half the width of the United States'] },
    ],
  },
  {
    id: 'ss-0023', d: 'easy', t: 'planetary', label: 'Crater', word: 'crater',
    ex: 'A crater is a bowl-shaped pit blasted out when a fast-moving object slams into a planet or moon. The impact\'s energy causes an explosion that digs out a roughly circular hole.',
    f: 'An impact crater is generally 10 to 15 times wider than the object that made it.',
    why: 'Easy: a common space word, six letters.',
    notes: 'Explosion process and size ratio from OpenStax 9.3.',
    ev: [
      { s: 'ox-9-3', sec: 'Astronomy 2e 9.3: Impact Craters', claims: ['High-speed impacts produce violent explosions that excavate material symmetrically; crater size is generally 10 to 15 times the diameter of the projectile.'], q: ['the energy of impact produces a violent explosion that excavates a large volume of material', 'generally it is 10 to 15 times the diameter of the projectile'] },
    ],
  },
  {
    id: 'ss-0024', d: 'easy', t: 'planetary', label: 'Meteor', word: 'meteor',
    ex: 'A meteor is the streak of light made when a small piece of space rock or dust burns up in Earth\'s atmosphere. People often call meteors "shooting stars."',
    f: 'A meteor glows because friction and air pressure heat the incoming rock until it vaporizes.',
    why: 'Easy: a familiar word, six letters.',
    notes: 'Meteors, shooting stars and heating from NASA Meteors and Meteorites. The daily-infall figure is cm-0086\'s fact and is not repeated.',
    ev: [
      { s: 'nasa-meteors', sec: 'Meteors and Meteorites', claims: ['Meteors are streaks often called shooting stars; friction and air pressure heat a meteoroid until it vaporizes.'], q: ['Those streaks are meteors, though they are often called "shooting stars.', 'friction and air pressure heat up the meteoroid until it vaporizes'] },
    ],
  },
  {
    id: 'ss-0025', d: 'easy', t: 'solar', label: 'Aurora', word: 'aurora',
    ex: 'An aurora is a shimmering display of light in the sky near the poles. It happens when particles disturbed by solar activity follow magnetic field lines into the upper atmosphere and make atoms glow.',
    f: 'Auroras appear around two vast ovals in Earth\'s upper atmosphere, one near each pole.',
    why: 'Easy: a well-known natural light show, six letters.',
    notes: 'Cause and the two ovals from the NASA glossary (aurora).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: aurora', claims: ['An aurora is a natural light display in high-latitude regions occurring around two vast ovals; disturbed electrons and protons follow magnetic field lines into the atmosphere and excite atoms that emit light.'], q: ['The phenomenon occurs around two vast ovals in the upper atmosphere', 'they can follow magnetic field lines into the atmosphere, exciting atoms and molecules that respond by emitting light'] },
    ],
  },
  {
    id: 'ss-0026', d: 'easy', t: 'planetary', label: 'Planet', word: 'planet',
    ex: 'A planet is a large body that orbits a star and shines only by reflected light. In our solar system the inner planets are rocky, while the outer ones are mostly gas.',
    f: 'Planets orbiting stars other than the Sun are called exoplanets.',
    why: 'Easy: a basic astronomy word, six letters.',
    notes: 'Definition, reflected light, inner and outer planets, and exoplanets from the NASA glossary (planet).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: planet', claims: ['A planet orbits a star and shines only by reflected light; the inner planets are rocky and the outer ones gaseous; planets beyond the solar system are called exoplanets.'], q: ['planets are relatively large and shine only by reflected light', 'Planets beyond our solar system are also called exoplanets'] },
    ],
  },
  {
    id: 'ss-0027', d: 'medium', t: 'observation', label: 'Photon', word: 'photon',
    ex: 'A photon is the smallest possible packet of light. Photons have no mass and no electric charge, and in a vacuum they always travel at the speed of light.',
    f: 'A photon\'s energy depends on its frequency, so higher-frequency light carries more energy per photon.',
    why: 'Medium: a physics term most enthusiasts know, six letters.',
    notes: 'Definition and properties from the NASA glossary (photon).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: photon', claims: ['A photon is the smallest amount of light; it has zero rest mass and no charge, travels at light speed in a vacuum, and carries energy proportional to its frequency.'], q: ['An elementary particle representing the smallest amount (a quantum) of light', 'always travel in a vacuum at the speed of light', 'carry energy equal to their radiation frequency multiplied by Planck\'s constant'] },
    ],
  },
  {
    id: 'ss-0028', d: 'medium', t: 'stellar_physics', label: 'Plasma', word: 'plasma',
    ex: 'Plasma is gas so energized that its atoms have lost electrons, leaving charged particles. Often called the fourth state of matter, it makes up the Sun and most stars.',
    f: 'Plasma is the most abundant form of ordinary matter in the universe.',
    why: 'Medium: a familiar word with a less familiar scientific meaning, six letters.',
    notes: 'Definition, fourth state, stars, and abundance from the NASA glossary (plasma).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: plasma', claims: ['Plasma, often regarded as the fourth state of matter, is the universe\'s most abundant form of ordinary matter, making up the Sun and most stars; it is an ionized gas of ions and free electrons.'], q: ['Often regarded as the fourth state of matter', 'it is the universe\'s most abundant form of ordinary matter and makes up the Sun and most stars', 'It is an ionized gas'] },
    ],
  },
  {
    id: 'ss-0029', d: 'medium', t: 'stellar_physics', label: 'Neutron', word: 'neutron',
    ex: 'A neutron is a particle with no electric charge, found in the nuclei of almost all atoms. When a massive star\'s core collapses, it can be crushed into a neutron star made largely of neutrons.',
    f: 'Hydrogen is the only kind of atom whose ordinary nucleus has no neutrons.',
    why: 'Medium: a science word, seven letters.',
    notes: 'Neutron definition and hydrogen exception from the NASA glossary (neutron). Neutron stars from the same glossary.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: neutron', claims: ['A neutron is an electrically neutral particle slightly more massive than a proton, found in the nuclei of all atoms other than hydrogen.'], q: ['An electrically neutral particle slightly more massive than a proton, commonly found in the nuclei of all atoms other than hydrogen'] },
    ],
  },
  {
    id: 'ss-0030', d: 'medium', t: 'cosmology', label: 'Helium', word: 'helium',
    ex: 'Helium is the second-lightest element and the second most common in the universe. Much of it formed in the early universe, and stars keep making more by fusing hydrogen.',
    f: 'Helium makes up about 24% of the total mass of the elements in the universe.',
    why: 'Medium: a familiar element, six letters.',
    notes: 'Rank, origin and 24% share from the NASA glossary (helium).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: helium', claims: ['Helium is the second-lightest and second-most abundant element, formed in the early universe and now in stars by hydrogen fusion; it is about 24% of the total mass of elements.'], q: ['The second-lightest element, symbol He, and second-most abundant element in the observable universe', 'responsible for about 24% of the total mass of elements', 'helium forms as a result of the hydrogen fusion process occurring in stars'] },
    ],
  },
  {
    id: 'ss-0031', d: 'medium', t: 'planetary', label: 'Methane', word: 'methane',
    ex: 'Methane is a molecule of one carbon atom and four hydrogen atoms. It is common across the solar system, from the atmospheres of Uranus and Neptune to Saturn\'s moon Titan.',
    f: 'On Titan, methane falls as rain and pools into lakes on the surface.',
    why: 'Medium: a chemistry word with many planetary roles, seven letters.',
    notes: 'Composition, Uranus and Neptune, and Titan\'s methane rain from the NASA glossary (methane).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: methane', claims: ['Methane is one carbon and four hydrogen atoms, common in the solar system, found in Uranus and Neptune\'s atmospheres; on Titan methane rain pools into lakes.'], q: ['A chemical compound consisting of one atom of carbon and four of hydrogen', 'The atmospheres of Uranus and Neptune have 2% and 1.5% methane', 'methane rain even pools into lakes on its surface'] },
    ],
  },
  {
    id: 'ss-0032', d: 'medium', t: 'observation', label: 'Ecliptic', word: 'ecliptic',
    ex: 'The ecliptic is the Sun\'s yearly path across the sky, which also marks the plane of Earth\'s orbit. The planets and the Moon always appear near this line.',
    f: 'The ecliptic gets its name because eclipses can happen only when the Moon is close to this path.',
    why: 'Medium: a sky-watching term, eight letters.',
    notes: 'Definition and name origin from the NASA glossary (ecliptic). Planets near the ecliptic is general background.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: ecliptic', claims: ['The ecliptic is the Sun\'s apparent yearly path and the plane of Earth\'s orbit, named because eclipses occur only when the Moon is near it.'], q: ['representing the Sun\'s apparent path during a year', 'eclipses of the Sun or Moon can occur only when the Moon is close to this path', 'It is also the plane of Earth\'s orbit around the Sun'] },
    ],
  },
  {
    id: 'ss-0033', d: 'medium', t: 'stellar_physics', label: 'Protostar', word: 'protostar',
    ex: 'A protostar is a baby star: a clump of gas and dust that is still collapsing and has not yet started steady fusion in its core.',
    f: 'As a protostar collapses, it spins faster and flattens the surrounding material into a disk.',
    why: 'Medium: a compound word with a guessable meaning, nine letters.',
    notes: 'Definition from the NASA glossary (protostar); spin-up and disk from OpenStax 14.4. et-0039 asks about spin-up as a question; this is the word record.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: protostar', claims: ['A protostar is interstellar gas and dust collapsing to form a star.'], q: ['A mass of interstellar gas and dust in the process of collapsing to form a star'] },
      { s: 'ox-14-4', sec: 'Astronomy 2e 14.4: Comparison with Other Planetary Systems', claims: ['A collapsing protostar spins up and its surrounding material flattens into a disk.'], q: ['results in a spin-up of the collapsing protostar'] },
    ],
  },
  {
    id: 'ss-0034', d: 'medium', t: 'observation', label: 'Parsec', word: 'parsec',
    ex: 'A parsec is a unit astronomers use for distances to stars and galaxies. It is the distance at which a star would show a parallax shift of one arcsecond, about 3.26 light-years.',
    f: 'A megaparsec, used for distances between galaxies, equals one million parsecs.',
    why: 'Medium: a distance unit many space fans meet (often misused as a unit of time), six letters.',
    notes: 'Definition, light-year equivalent and megaparsec from the NASA glossary (parsec); parallax background from OpenStax 19.2.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: parsec', claims: ['A parsec is the distance at which an object has a parallax of 1 arcsecond, equal to 3.262 light-years; a megaparsec is 1 million parsecs.'], q: ['A unit equal to the distance needed for an object to have a parallax of 1 arcsecond, equal to 3.262 light-years', 'A megaparsec (Mpc) equals 1 million parsecs'] },
    ],
  },

  {
    id: 'ss-0035', d: 'medium', t: 'planetary', label: 'Meteorite', word: 'meteorite',
    ex: 'A meteorite is a space rock that survives its fiery trip through Earth\'s atmosphere and lands on the ground. A large one can strike hard enough to leave a crater.',
    f: 'Some meteoroids were blasted into space when an asteroid or comet struck the Moon or a planet.',
    why: 'Medium: a word easily confused with meteor and meteoroid, nine letters.',
    notes: 'Definition, crater-making and meteoroid origins from NASA Meteors and Meteorites.',
    ev: [
      { s: 'nasa-meteors', sec: 'Meteors and Meteorites: Meteorites', claims: ['If a meteoroid survives its trip through the atmosphere and hits the ground, it is a meteorite, and it can strike hard enough to leave a crater; some meteoroids were blasted off the Moon or planets.'], q: ['some were blasted into space when an asteroid or comet hit the Moon or a planet', 'If a meteoroid survives its trip through Earth\'s atmosphere and hits the ground, it’s called a meteorite', 'It can strike the surface hard enough to leave a crater'] },
    ],
  },
  {
    id: 'ss-0036', d: 'hard', t: 'compact_objects', label: 'Magnetar', word: 'magnetar',
    ex: 'A magnetar is a neutron star with an extraordinarily powerful magnetic field, far stronger than an ordinary pulsar\'s.',
    f: 'A magnetar\'s magnetic field is 100 to 1,000 times stronger than that of a typical pulsar.',
    why: 'Hard: a specialist word, eight letters.',
    notes: 'Definition and field strength from the NASA glossary (magnetar); neutron star context from NASA Imagine the Universe (Neutron Stars).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: magnetar', claims: ['A magnetar is a neutron star with a magnetic field 100 to 1,000 times stronger than a typical pulsar\'s.'], q: ['A type of neutron star possessing an unusually intense magnetic field between 100 and 1,000 times stronger than that of a typical pulsar'] },
      { s: 'imagine-neutron-stars', sec: 'Neutron Stars', claims: ['Neutron stars are found throughout the galaxy where stars are found.'], q: ['they are found scattered throughout the galaxy in the same places where we find stars'] },
    ],
  },
  {
    id: 'ss-0037', d: 'hard', t: 'compact_objects', label: 'Kilonova', word: 'kilonova',
    ex: 'A kilonova is the flash of light after two neutron stars, or a neutron star and a black hole, merge. The glowing debris is heated by newly made radioactive elements.',
    f: 'Kilonovae forge elements heavier than iron, including gold and platinum.',
    why: 'Hard: a recent, technical term, eight letters.',
    notes: 'Definition, heating and heavy-element production from the NASA glossary (kilonova); neutron star background from NASA Imagine the Universe.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: kilonova', claims: ['A kilonova follows the merger of two neutron stars or a neutron star and a black hole; debris is heated by decay of radioactive elements heavier than iron, including platinum and gold.'], q: ['A transient astronomical event following the merger of two compact objects', 'heating supplied by the decay of radioactive elements heavier than iron', 'including platinum and gold'] },
      { s: 'imagine-neutron-stars', sec: 'Neutron Stars', claims: ['Neutron stars can occur alone or in binary systems with a companion.'], q: ['they can be found by themselves or in binary systems with a companion'] },
    ],
  },
  {
    id: 'ss-0038', d: 'hard', t: 'galaxies', label: 'Blazar', word: 'blazar',
    ex: 'A blazar is the brilliant core of a distant galaxy whose supermassive black hole fires a jet almost straight toward Earth. Looking down the jet makes it appear extremely bright and changeable.',
    f: 'Blazars vary so dramatically in all kinds of light that astronomers study them with several telescopes at once.',
    why: 'Hard: a specialist word, six letters.',
    notes: 'Definition, jet geometry and variability from the NASA glossary (blazar); jet brightening by motion toward us from NASA Black Hole Anatomy.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: blazar', claims: ['A blazar is an active galactic nucleus whose jet points almost directly at us; blazars vary dramatically in all forms of light, requiring simultaneous multiwavelength observations.'], q: ['Blazars vary dramatically in all forms of light, so studying them requires simultaneous multiwavelength observations', 'we are looking almost directly down the barrel of one jet'] },
      { s: 'nasa-bh-anatomy', sec: 'Black Hole Anatomy: Doppler Beaming', claims: ['Doppler beaming makes a jet pointed toward us considerably brighter.'], q: ['This process makes the near jet considerably brighter'] },
    ],
  },
  {
    id: 'ss-0039', d: 'hard', t: 'planetary', label: 'Trojan', word: 'trojan',
    ex: 'Trojan asteroids share Jupiter\'s orbit around the Sun, clustering in two groups that lead and follow the giant planet.',
    f: 'Trojan asteroids gather in two swarms, one leading Jupiter around the Sun and one trailing behind it.',
    why: 'Hard: a familiar word with a specialist astronomy meaning, six letters.',
    notes: 'Definition and separation from the main belt from the NASA glossary (trojan asteroid); stable L4 and L5 points, where such leading and trailing groups collect, from NASA "What Is a Lagrange Point?" (described there for Earth; the same geometry applies to Jupiter).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: trojan asteroid', claims: ['Trojan asteroids orbit at Jupiter\'s distance, leading and following Jupiter; they are not part of the main asteroid belt.'], q: ['These asteroids orbit at the same distance from the Sun as Jupiter, both leading and following Jupiter\'s orbit', 'These are not part of the main asteroid belt'] },
      { s: 'nasa-lagrange', sec: 'What is a Lagrange Point?', claims: ['Of the five Lagrange points, L4 and L5 are stable, forming the apexes of equilateral triangles with the two large masses; L4 leads and L5 follows the orbit.'], q: ['The stable Lagrange points - labeled L4 and L5 - form the apex of two equilateral triangles'] },
    ],
  },
  {
    id: 'ss-0040', d: 'hard', t: 'planetary', label: 'Centaur', word: 'centaur',
    ex: 'A centaur is a small icy body orbiting the Sun between Jupiter and Neptune, crossing the path of at least one giant planet. Many were probably knocked inward from the Kuiper Belt.',
    f: 'Some centaurs may be pieces of broken-up comets or debris blasted off icy moons.',
    why: 'Hard: a mythological word with a specialist meaning, seven letters.',
    notes: 'Definition and origins from the NASA glossary (centaur); Kuiper Belt background from NASA Kuiper Belt.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: centaur', claims: ['A centaur orbits between Jupiter and Neptune and crosses a giant planet\'s orbit; most are thought to come from the Kuiper Belt, some from broken comets or impacts on icy moons.'], q: ['A small solar system body orbiting the Sun between Jupiter and Neptune that crosses the orbit of at least one giant planet', 'Centaurs are widely thought to have been ejected from the Kuiper Belt'] },
      { s: 'nasa-kuiper', sec: 'Kuiper Belt', claims: ['The Kuiper Belt is a doughnut-shaped region of icy objects beyond Neptune\'s orbit.'], q: ['The Kuiper Belt is a doughnut-shaped region of icy objects beyond the orbit of Neptune'] },
    ],
  },
] satisfies SsDraft[];

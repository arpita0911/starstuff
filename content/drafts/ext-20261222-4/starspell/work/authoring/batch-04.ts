// Starspell batch 4 authoring (ss-0061..ss-0080), extension pack ext-20261222-4.
// Easy: mercury, neptune, universe, flare, season, lunar. Medium: halo, cosmology, basalt, ammonia,
// volcano, kelvin, radiation, zenith, proton. Hard: zodiacal, limb, resonance, blueshift, meson.
// All words are in the frozen guesses-v1 list and none repeats an earlier Starspell word.
import type { SsDraft } from '../../../../../../scripts/research/build-batch.ts';

export default [
  {
    id: 'ss-0061', d: 'easy', t: 'planetary', label: 'Mercury', word: 'mercury',
    ex: 'Mercury is the smallest planet and the closest to the Sun. It is also the fastest, racing around the Sun once every 88 Earth days.',
    f: 'If Earth were the size of a nickel, Mercury would be about as big as a blueberry.',
    why: 'Easy: a planet name, seven letters.',
    notes: 'Size, position, speed and the size comparison from NASA Mercury facts.',
    ev: [
      { s: 'nasa-mercury-facts', sec: 'Mercury Facts', claims: ['Mercury is the smallest planet and nearest the Sun, the fastest planet orbiting every 88 Earth days; if Earth were a nickel, Mercury would be about a blueberry.'], q: ['Mercury is the smallest planet in our solar system and nearest to the Sun', 'zipping around the Sun every 88 Earth days', 'Mercury would be about as big as a blueberry'] },
    ],
  },
  {
    id: 'ss-0062', d: 'easy', t: 'planetary', label: 'Neptune', word: 'neptune',
    ex: 'Neptune is a dark, cold ice giant whipped by supersonic winds, more than 30 times farther from the Sun than Earth. Voyager 2 is the only spacecraft to have flown past it.',
    f: 'Neptune was the first planet found by mathematical prediction rather than by scanning the sky.',
    why: 'Easy: a planet name, seven letters.',
    notes: 'Description, Voyager 2 flyby and discovery by prediction from NASA Neptune facts. fof-0045 uses the orbit and sunlight facts, which are not repeated.',
    ev: [
      { s: 'nasa-neptune-facts', sec: 'Neptune Facts', claims: ['Neptune is a dark, cold ice giant with supersonic winds more than 30 times as far from the Sun as Earth; Voyager 2 flew by in 1989; it was the first planet located through mathematical prediction.'], q: ['Dark, cold, and whipped by supersonic winds, ice giant Neptune is more than 30 times as far from the Sun as Earth', 'the first planet located through mathematical predictions rather than through regular observations of the sky'] },
    ],
  },
  {
    id: 'ss-0063', d: 'easy', t: 'cosmology', label: 'Universe', word: 'universe',
    ex: 'The universe is everything that exists: all of space and time, and all the matter and energy within them.',
    f: 'Ordinary matter, the stuff of stars, planets and people, makes up only about 5% of the universe.',
    why: 'Easy: a familiar word, eight letters.',
    notes: 'Definition from the NASA glossary (universe); the 5% figure from NASA Dark Matter. ss-0058 uses this figure only in its evidence, not as its fact.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: universe', claims: ['The universe is everything that exists, including all of time and space and all matter and energy.'], q: ['Everything that exists, including the totality of time and space and all of the matter and energy in it'] },
      { s: 'nasa-dark-matter', sec: 'Dark Matter', claims: ['Ordinary matter makes up only about 5% of the universe.'], q: ['scientists estimate that ordinary matter makes up only about 5% of the universe'] },
    ],
  },
  {
    id: 'ss-0064', d: 'easy', t: 'solar', label: 'Flare', word: 'flare',
    ex: 'A solar flare is a sudden, intense burst of radiation from the Sun\'s atmosphere, usually near sunspots. Flares build up in seconds to minutes and can last for hours.',
    f: 'Particles from a solar flare can reach Earth minutes, hours or days later and disturb radio communications.',
    why: 'Easy: a short, familiar word, five letters.',
    notes: 'Definition, timing, sunspot link and effects from the NASA glossary (solar flare).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: solar flare', claims: ['A solar flare is a sudden, intense increase in radiation from the Sun\'s atmosphere, typically associated with sunspots, developing in seconds to minutes and lasting up to hours; particles can arrive at Earth later and disturb radio.'], q: ['A sudden, intense increase in electromagnetic radiation from the atmosphere of our Sun', 'Flares develop in seconds to minutes and may last up to several hours', 'Particle fluxes can arrive at Earth minutes, hours, or days after the flare'] },
    ],
  },
  {
    id: 'ss-0065', d: 'easy', t: 'planetary', label: 'Season', word: 'season',
    ex: 'A season is a regular change in a planet\'s weather caused by the tilt of its axis as it orbits the Sun. Earth has four seasons each year.',
    f: 'Saturn\'s seasons each last about seven Earth years.',
    why: 'Easy: an everyday word, six letters.',
    notes: 'Definition and season lengths from the NASA glossary (season). et-0021 asks why seasons happen; this fact is about Saturn\'s season length.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: season', claims: ['A season is a periodic weather change caused by axis tilt and orbit; Earth has four; Mars\'s last about seven months, Jupiter\'s three Earth years and Saturn\'s about seven.'], q: ['A periodic change in weather conditions on a planet caused by the tilt of its rotational axis', 'Saturn\'s last about seven Earth years'] },
    ],
  },
  {
    id: 'ss-0066', d: 'easy', t: 'observation', label: 'Lunar', word: 'lunar',
    ex: '"Lunar" means having to do with the Moon. During a lunar eclipse, Earth\'s shadow falls on the full Moon and can turn it a striking red.',
    f: 'Lunar eclipses can happen only at full moon.',
    why: 'Easy: a familiar adjective, five letters.',
    notes: 'Lunar eclipse timing and color from NASA Eclipses.',
    ev: [
      { s: 'nasa-eclipses', sec: 'Eclipses: Lunar Eclipses', claims: ['Lunar eclipses occur at full moon, when Earth\'s shadow falls on the Moon, sometimes turning it red.'], q: ['Lunar eclipses occur at the full moon phase', 'sometimes turning the lunar surface a striking red'] },
    ],
  },
  {
    id: 'ss-0067', d: 'medium', t: 'galaxies', label: 'Halo', word: 'halo',
    ex: 'A galaxy\'s halo is a vast, roughly round region surrounding its bright disk. It holds a thin scattering of old stars, globular clusters, hot gas and dark matter.',
    f: 'Most disk galaxies, and some elliptical galaxies, are surrounded by a halo of stars.',
    why: 'Medium: a familiar word with an astronomy meaning, four letters.',
    notes: 'Definition and contents from the NASA glossary (galactic halo).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: galactic halo', claims: ['A galactic halo is a roughly spherical component including old stars, globular clusters, hot ionized gas and dark matter; stellar halos surround most disk galaxies and some ellipticals.'], q: ['An extended, roughly spherical galaxy component', 'Stellar halos surround most disk galaxies and some elliptical galaxies'] },
    ],
  },
  {
    id: 'ss-0068', d: 'medium', t: 'cosmology', label: 'Cosmology', word: 'cosmology',
    ex: 'Cosmology is the study of the universe as a whole: how it began, how it has changed, and how it is structured.',
    f: 'The cosmological principle holds that, on the largest scales, the universe looks the same everywhere and in every direction.',
    why: 'Medium: a science field name, nine letters.',
    notes: 'Definition and cosmological principle from the NASA glossary.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: cosmology; cosmological principle', claims: ['Cosmology concerns the origin, development and structure of the universe; the cosmological principle states matter is distributed the same everywhere on large scales and the universe looks the same in all directions.'], q: ['The branch of astrophysics concerned with the origin, development, and structure of the universe', 'the universe looks the same in all directions'] },
    ],
  },
  {
    id: 'ss-0069', d: 'medium', t: 'planetary', label: 'Basalt', word: 'basalt',
    ex: 'Basalt is a dark volcanic rock rich in iron and magnesium. It forms when lava cools, and it covers large areas of several rocky worlds.',
    f: 'More than 90% of all volcanic rock on Earth is basalt, and it is also common on the Moon, Mercury, Venus and Mars.',
    why: 'Medium: a geology word, six letters.',
    notes: 'Definition and abundance from the NASA glossary (basalt).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: basalt', claims: ['Basalt is a dark volcanic rock of iron- and magnesium-rich silicates; more than 90% of volcanic rock on Earth is basalt, and it is common on the Moon, Mercury, Venus and Mars.'], q: ['A volcanic rock, dark grey to black in color, made of iron- and magnesium-rich silicate minerals', 'More than 90% of all volcanic rock on Earth is basalt'] },
    ],
  },
  {
    id: 'ss-0070', d: 'medium', t: 'astrobiology', label: 'Ammonia', word: 'ammonia',
    ex: 'Ammonia is a molecule of one nitrogen atom and three hydrogen atoms. In space it shows up as gas in planetary atmospheres and as ice on dust grains, comets and planets.',
    f: 'Ammonia was the first molecule with more than two atoms found in interstellar space, in 1968.',
    why: 'Medium: a chemistry word, seven letters.',
    notes: 'Composition, forms and 1968 discovery from the NASA glossary (ammonia).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: ammonia', claims: ['Ammonia is one nitrogen and three hydrogen atoms, found as gas or ice; it was the first multiatomic molecule found in interstellar space, in 1968.'], q: ['A molecule composed of one atom of nitrogen and three of hydrogen', 'Ammonia was the first multiatomic molecule found in interstellar space (1968)'] },
    ],
  },
  {
    id: 'ss-0071', d: 'medium', t: 'planetary', label: 'Volcano', word: 'volcano',
    ex: 'A volcano is an opening where molten rock from inside a planet or moon reaches the surface. Volcanoes are found across the solar system, including on Mars, Venus and Jupiter\'s moon Io.',
    f: 'Molten rock is called magma underground and lava once it reaches the surface and cools.',
    why: 'Medium: a familiar word, seven letters.',
    notes: 'Volcanism, magma and lava, and locations from the NASA glossary (volcanism). et-0047 covers Io\'s heat source with a different fact.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: volcanism', claims: ['Volcanism is the release of magma from a planet\'s or moon\'s interior; magma cools to become lava; volcanoes exist on Mars, Venus and Io.'], q: ['The release of molten material, known as magma, from the interior to the surface', 'Magma cools to become lava', 'Volcanoes have been identified throughout the solar system, including Mars, Venus, and Jupiter\'s moon Io'] },
    ],
  },
  {
    id: 'ss-0072', d: 'medium', t: 'observation', label: 'Kelvin', word: 'kelvin',
    ex: 'The kelvin is the scientific unit of temperature. The Kelvin scale starts at absolute zero, the coldest possible temperature, and each step equals one degree Celsius.',
    f: 'Water freezes at 273 kelvins and boils at 373 kelvins.',
    why: 'Medium: a unit name, six letters.',
    notes: 'Definition, absolute zero, step size and water points from the NASA glossary (Kelvin temperature scale).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: Kelvin temperature scale', claims: ['The Kelvin scale measures from absolute zero, with 1 K equal in size to 1 °C; water freezes at 273 K and boils at 373 K; it is named for Lord Kelvin.'], q: ['Water freezes at 273 kelvins', 'the Kelvin scale measures from absolute zero, the coldest possible temperature', 'The boiling point of water is 373 K'] },
    ],
  },
  {
    id: 'ss-0073', d: 'medium', t: 'observation', label: 'Radiation', word: 'radiation',
    ex: 'In astronomy, radiation is energy moving through space, either as light of any kind or as fast-moving particles such as electrons and protons.',
    f: 'Streams of fast-moving particles, such as electrons and protons, also count as radiation.',
    why: 'Medium: a common science word, nine letters.',
    notes: 'Definition and particle radiation from the NASA glossary (radiation).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: radiation', claims: ['Radiation is energy moving through space as electromagnetic waves (light) or moving subatomic particles such as electrons or protons.'], q: ['Energy moving through space in the form of electromagnetic waves (light) or as moving subatomic particles (such as electrons or protons)'] },
    ],
  },
  {
    id: 'ss-0074', d: 'medium', t: 'observation', label: 'Zenith', word: 'zenith',
    ex: 'The zenith is the point in the sky directly overhead. Sky-watchers describe a star\'s height by its angle above the horizon, from 0 degrees at the horizon to 90 degrees at the zenith.',
    f: 'Sky-watchers give a star\'s compass direction, called its azimuth, measured from due north toward the east.',
    why: 'Medium: a sky term, six letters.',
    notes: 'Altitude, zenith and azimuth from the NASA glossary (horizontal coordinate system).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: horizontal coordinate system', claims: ['Altitude ranges from 0° at the horizon to 90° at the zenith; azimuth is measured east from north.'], q: ['Altitude ranges from 0° at the horizon to 90° at the zenith', 'Azimuth ranges from 0° (due north), to 90° (due east)'] },
    ],
  },
  {
    id: 'ss-0075', d: 'medium', t: 'stellar_physics', label: 'Proton', word: 'proton',
    ex: 'A proton is a positively charged particle found in the nucleus of every atom. The number of protons decides which chemical element an atom is.',
    f: 'An element\'s number of protons is called its atomic number.',
    why: 'Medium: a physics word, six letters.',
    notes: 'Definition and atomic number from the NASA glossary (proton).',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: proton', claims: ['A proton is a positively charged particle in all atomic nuclei; each element has a characteristic number of protons, its atomic number.'], q: ['A particle with a positive charge found in the nuclei of all atoms', 'which is known as its atomic number'] },
    ],
  },
  {
    id: 'ss-0076', d: 'hard', t: 'planetary', label: 'Zodiacal', word: 'zodiacal',
    ex: 'Zodiacal light is a faint, triangular glow seen near the horizon before dawn or after dusk. It is sunlight scattered by dust particles in the inner solar system.',
    f: 'Most of the dust that makes zodiacal light is thought to come from Jupiter-family comets.',
    why: 'Hard: an uncommon sky term, eight letters.',
    notes: 'Description, cause and source of the dust from the NASA glossary (zodiacal light); scattering of sunlight by small particles from OpenStax 20.3.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: zodiacal light', claims: ['Zodiacal light is a faint triangular glow before sunrise or after sunset caused by sunlight scattered off inner solar system dust, mostly ejected by Jupiter-family comets.'], q: ['A faint, elongated, triangular glow seen extending from the horizon before sunrise or after sunset', 'most of which is thought to have been ejected by Jupiter-family comets'] },
      { s: 'ox-20-3', sec: 'Astronomy 2e 20.3: Cosmic Dust', claims: ['Sunlight scatters off small particles such as air molecules.'], q: ['As sunlight comes in, it scatters from the molecules of air'] },
    ],
  },
  {
    id: 'ss-0077', d: 'hard', t: 'observation', label: 'Limb', word: 'limb',
    ex: 'An object\'s limb is the edge of its disk as seen in the sky. Eruptions from the Sun, for instance, are often easiest to watch when they burst off its limb.',
    f: 'In May 2013, the Sun hurled a huge cloud of material, a coronal mass ejection, from its eastern limb.',
    why: 'Hard: an everyday word with a specialist meaning, four letters.',
    notes: 'Definition from the NASA glossary (limb); the May 2013 limb eruption from NASA Auroras (space weather section). Ease of viewing eruptions at the limb is general background.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: limb', claims: ['The limb is the edge of the apparent disk of a celestial body.'], q: ['The edge of the apparent disk of a celestial body'] },
      { s: 'nasa-auroras', sec: 'Auroras: Space Weather', claims: ['On May 1, 2013, the Sun emitted a huge amount of material from its eastern limb (left edge) as a coronal mass ejection.'], q: ['On May 1, 2013, the Sun emitted a huge amount of solar material from its eastern limb (left edge)'] },
    ],
  },
  {
    id: 'ss-0078', d: 'hard', t: 'gravity', label: 'Resonance', word: 'resonance',
    ex: 'An orbital resonance is a whole-number rhythm between two orbits. Pluto, for example, goes around the Sun twice for every three orbits of Neptune.',
    f: 'Jupiter\'s moons Io, Europa and Ganymede share a 4:2:1 resonance: Io orbits four times for every two orbits of Europa and one of Ganymede.',
    why: 'Hard: a technical orbital term, nine letters.',
    notes: 'Definition, Pluto-Neptune and Galilean moon resonances from the NASA glossary (resonance); the timed pulls on Io from NASA Io.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: resonance', claims: ['Resonance relates orbital periods by a whole-number fraction; Pluto has a 2:3 resonance with Neptune; Io, Europa and Ganymede share a 4:2:1 resonance.'], q: ['the orbital period of one body is related to that of another by a whole-number fraction', 'Pluto has a 2:3 mean motion resonance with Neptune', 'share a triple resonance of 4:2:1'] },
      { s: 'nasa-io', sec: 'Io: Facts', claims: ['Io receives precisely timed pulls from Europa and Ganymede.'], q: ['precisely timed pulls from two neighboring moons'] },
    ],
  },
  {
    id: 'ss-0079', d: 'hard', t: 'observation', label: 'Blueshift', word: 'blueshift',
    ex: 'Blueshift is the squeezing of light toward shorter, bluer wavelengths when its source moves toward us. It is the opposite of redshift.',
    f: 'The faster a star moves toward or away from us, the bigger the shift in its spectral lines.',
    why: 'Hard: a technical term, nine letters.',
    notes: 'Definition from the NASA glossary (blueshift); line shifts and their size from OpenStax 17.4.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: blueshift', claims: ['Blueshift is a shift toward shorter, bluer wavelengths caused by motion toward the observer.'], q: ['An apparent shift toward shorter (bluer) wavelengths of an object\'s spectral lines or emitted light caused by its motion toward an observer'] },
      { s: 'ox-17-4', sec: 'Astronomy 2e 17.4: Using Spectra to Measure Stellar Radius, Composition, and Motion', claims: ['Lines shift toward the blue end if the star moves toward us; the greater the shift, the faster it moves.'], q: ['toward the blue (violet) end if it is moving toward us', 'The greater the shift, the faster the star is moving'] },
    ],
  },
  {
    id: 'ss-0080', d: 'hard', t: 'cosmology', label: 'Meson', word: 'meson',
    ex: 'A meson is a short-lived particle made of a quark and an antiquark. Mesons were first found in showers of particles made when cosmic rays strike the atmosphere.',
    f: 'Every known type of meson decays in less than one ten-millionth of a second.',
    why: 'Hard: a specialist particle term, five letters.',
    notes: 'Definition, lifetime and discovery from the NASA glossary (meson); cosmic rays from OpenStax 20.4.',
    ev: [
      { s: 'nasa-glossary', sec: 'Glossary: meson', claims: ['A meson is an unstable hadron of a quark and antiquark; all decay in less than one ten-millionth of a second; the first, charged pions, were found through cosmic ray interactions in 1947.'], q: ['composed of a quark and an antiquark', 'all decay in less than one ten-millionth', 'were found through cosmic ray interactions in 1947'] },
      { s: 'ox-20-4', sec: 'Astronomy 2e 20.4: Cosmic Rays', claims: ['Cosmic rays include positrons and atomic nuclei whose abundances mirror those in stars and interstellar gas.'], q: ['The abundances of various atomic nuclei in cosmic rays mirror the abundances in stars and interstellar gas'] },
    ],
  },
] satisfies SsDraft[];

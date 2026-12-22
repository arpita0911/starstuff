// Starspell batch 1 authoring (ss-0001..ss-0020).
// Lengths: 4 x4 (moon, star, mars, nova), 5 x3 (comet, orbit, venus), 6 x6 (rocket, galaxy,
// nebula, corona, pulsar, quasar), 7 x3 (gravity, eclipse, equinox), 8 x3 (asteroid, solstice,
// parallax), 9 x1 (supernova). All words are in the SCOWL-derived guesses-v1 list.
import type { SsDraft } from '../../../../../../scripts/research/build-batch.ts';

export default [
  {
    id: 'ss-0001', d: 'easy', t: 'planetary', label: 'Moon', word: 'moon',
    ex: 'Earth\'s Moon is the only world beyond Earth that people have visited. Its surface gravity is only one-sixth of Earth\'s, which is why astronauts seemed to bounce as they walked.',
    f: 'Apollo astronauts brought back 382 kilograms (842 pounds) of lunar rock and soil, which scientists are still studying.',
    why: 'Easy: one of the most familiar space words, four letters.',
    notes: 'All claims from NASA Moon facts. Fact differs from cm-0024 (drift), fof-0014 (far side) and et-0006 (hammer and feather).',
    ev: [
      { s: 'nasa-moon-facts', sec: 'Earth\'s Moon: Facts', claims: ['The Moon is the only celestial body beyond Earth visited by humans; its surface gravity is one-sixth of Earth\'s; Apollo astronauts brought back 382 kg of lunar rocks and soil.'], q: ['the only celestial body beyond Earth – so far – visited by human beings', 'the gravity on the surface of the Moon is one-sixth of Earth\'s', 'a total of 842 pounds (382 kilograms) of lunar rocks and soil'] },
    ],
  },
  {
    id: 'ss-0002', d: 'easy', t: 'stellar_physics', label: 'Star', word: 'star',
    ex: 'A star is a giant ball of hot gas that shines because of nuclear fusion in its core. Fusion releases energy that heats the star and stops it from collapsing under its own gravity.',
    f: 'Stars are born in cold molecular clouds that can hold up to 10 million times the Sun\'s mass and span hundreds of light-years.',
    why: 'Easy: the most basic astronomy word, four letters.',
    notes: 'Fusion role and birth in molecular clouds from NASA Stars.',
    ev: [
      { s: 'nasa-stars', sec: 'Stars: Birth and Life', claims: ['Nuclear fusion releases energy that heats a star and prevents it from collapsing; stars form in molecular clouds of 1,000 to 10 million solar masses spanning up to hundreds of light-years.'], q: ['Nuclear fusion releases energy, which heats the star and prevents it from further collapsing', 'Stars form in large clouds of gas and dust called molecular clouds', '1,000 to 10 million times the mass of the Sun'] },
    ],
  },
  {
    id: 'ss-0003', d: 'easy', t: 'planetary', label: 'Mars', word: 'mars',
    ex: 'Mars, the fourth planet from the Sun, is a cold desert world with seasons, polar ice caps, extinct volcanoes and canyons. Its weather can stir up dust that reshapes the landscape over time.',
    f: 'Winds on Mars can raise dust storms that cover much of the planet, and the dust can take months to settle.',
    why: 'Easy: a familiar planet name, four letters.',
    notes: 'Features and dust storms from NASA Mars facts. Fact differs from cm-0004 (Olympus Mons), nts-0003 (opposition photo), fof-0006/0011 (year, moons) and et-0003 (rust).',
    ev: [
      { s: 'nasa-mars-facts', sec: 'Mars: Facts, Introduction and Atmosphere', claims: ['Mars has seasons, polar ice caps, extinct volcanoes, canyons and weather; winds can create dust storms covering much of the planet, and the dust can take months to settle.'], q: ['seasons, polar ice caps, extinct volcanoes, canyons, and weather', 'dust storms that cover much of the planet', 'it can be months before all of the dust settles'] },
    ],
  },
  {
    id: 'ss-0004', d: 'easy', t: 'planetary', label: 'Comet', word: 'comet',
    ex: 'Comets are cosmic snowballs of frozen gas, rock and dust. When one nears the Sun it heats up, releasing gas and dust that form a glowing head and a long tail.',
    f: 'There are likely billions of comets orbiting the Sun in the Kuiper Belt and the even more distant Oort Cloud.',
    why: 'Easy: a familiar sky object, five letters.',
    notes: 'All claims from NASA Comets. Fact differs from cm-0082 (head size) and fof-0010 (tail direction).',
    ev: [
      { s: 'nasa-comets', sec: 'Comets: Overview', claims: ['Comets are cosmic snowballs of frozen gases, rock and dust that heat up near the Sun and form a glowing head and tail; billions likely orbit the Sun in the Kuiper Belt and the Oort Cloud.'], q: ['cosmic snowballs of frozen gases, rock, and dust', 'There are likely billions of comets orbiting our Sun in the Kuiper Belt and even more distant Oort Cloud'] },
    ],
  },
  {
    id: 'ss-0005', d: 'easy', t: 'gravity', label: 'Orbit', word: 'orbit',
    ex: 'An orbit is the curved path one object follows around another under gravity. Planets travel on slightly stretched ellipses around the Sun, and their speed changes as their distance from it changes.',
    f: 'Kepler found that a line from the Sun to a planet sweeps out equal areas in equal times, so a planet moves fastest when it is closest to the Sun.',
    why: 'Easy: a familiar word in any space context, five letters.',
    notes: 'Ellipse shape and the equal-areas law from OpenStax 3.1. Faster-when-closer is a direct consequence of equal areas. Fact differs from cm-0085 (Mars ellipse).',
    ev: [
      { s: 'ox-3-1', sec: 'Astronomy 2e 3.1: The Laws of Planetary Motion', claims: ['A planet\'s orbital speed varies so that a line between the Sun and the planet sweeps out equal areas in equal intervals of time; planetary orbits are ellipses.'], q: ['varies in such a way that in equal intervals of time (t), a line between the Sun and a planet sweeps out equal areas', 'equal areas in space in equal intervals of time'] },
    ],
  },
  {
    id: 'ss-0006', d: 'easy', t: 'exploration', label: 'Rocket', word: 'rocket',
    ex: 'A rocket pushes hot exhaust gas out of its back, and by Newton\'s third law the exhaust pushes the rocket forward with an equal force. That is how rockets can travel through space.',
    f: 'A rocket does not need air to push against; it actually works best in a vacuum.',
    why: 'Easy: a familiar exploration word, six letters.',
    notes: 'Third-law principle and best performance in a vacuum from OpenStax 3.2.',
    ev: [
      { s: 'ox-3-2', sec: 'Astronomy 2e 3.2: Newton’s Great Synthesis', claims: ['The force that discharges exhaust from the rear of a rocket is matched by a force pushing the rocket forward; exhaust need not push against air, and a rocket operates best in a vacuum.'], q: ['the force that discharges the exhaust gases from the rear of the rocket is accompanied by the force that pushes the rocket forward', 'a rocket actually operates best in a vacuum'] },
    ],
  },
  {
    id: 'ss-0007', d: 'medium', t: 'planetary', label: 'Venus', word: 'venus',
    ex: 'Venus is the second planet from the Sun and Earth\'s closest planetary neighbor. It is similar to Earth in size, but its thick atmosphere, crushing pressure and acid clouds make it a hostile world.',
    f: 'After the Sun and the Moon, Venus is the third brightest object in our sky.',
    why: 'Medium: a familiar planet, but its five letters give fewer early hints.',
    notes: 'All claims from NASA Venus facts. Fact differs from cm-0041 (243-day day).',
    ev: [
      { s: 'nasa-venus-facts', sec: 'Venus: Facts', claims: ['Venus is the second planet from the Sun and Earth\'s closest planetary neighbor, similar in size and structure to Earth, with crushing pressure and corrosive acid clouds; it is the third brightest object in the sky after the Sun and Moon.'], q: ['Venus is the third brightest object in the sky after the Sun and Moon', 'crushing atmospheric pressure and clouds of corrosive acid', 'similar in structure and size to Earth'] },
    ],
  },
  {
    id: 'ss-0008', d: 'medium', t: 'stellar_physics', label: 'Nova', word: 'nova',
    ex: 'A nova happens in a pair of stars when gas from a companion piles up on a white dwarf and suddenly ignites. To early skywatchers it looked like a new star had appeared, which is how the event got its name.',
    f: 'A nova outburst can make a star system appear up to 100,000 times brighter than before.',
    why: 'Medium: a short word, but a less everyday term than moon or star.',
    notes: 'Binary origin and the "new star" name from OpenStax 23.5; brightening up to 100,000 times from the NASA glossary. Fact differs from cm-0069 (repeat novae).',
    ev: [
      { s: 'ox-23-5', sec: 'Astronomy 2e 23.5: The Evolution of Binary Star Systems', claims: ['To observers before telescopes, a new star seemed to suddenly appear, and they called it a nova; every nova occurs in a binary star system.'], q: ['it seemed that a new star suddenly appeared, and they called it a nova', 'each occurring in a binary star system'] },
      { s: 'nasa-glossary', sec: 'Universe glossary: cataclysmic variable', claims: ['Gas accumulating on a white dwarf can begin fusion, producing a nova outburst that increases the system\'s brightness by up to 100,000 times.'], q: ['producing a nova outburst that suddenly increases the system\'s apparent brightness by up to 100,000 times'] },
    ],
  },
  {
    id: 'ss-0009', d: 'medium', t: 'galaxies', label: 'Galaxy', word: 'galaxy',
    ex: 'A galaxy is a huge system of stars, planets, gas and dust held together by gravity. The largest hold trillions of stars and stretch more than a million light-years, while the smallest have just a few thousand stars.',
    f: 'Most galaxies are between 10 billion and 13.6 billion years old, and some are almost as old as the universe itself.',
    why: 'Medium: a familiar word with an unusual letter pattern (y ending, one vowel repeated).',
    notes: 'All claims from NASA Galaxies (Galaxy Basics).',
    ev: [
      { s: 'nasa-galaxies', sec: 'Galaxies: Galaxy Basics', claims: ['Galaxies consist of stars, planets, gas and dust bound by gravity; the largest hold trillions of stars and exceed a million light-years, the smallest a few thousand stars; most are 10 to 13.6 billion years old.'], q: ['Galaxies consist of stars, planets, and vast clouds of gas and dust, all bound together by gravity', 'The largest contain trillions of stars', 'Most galaxies are between 10 billion and 13.6 billion years old'] },
    ],
  },
  {
    id: 'ss-0010', d: 'medium', t: 'stellar_physics', label: 'Nebula', word: 'nebula',
    ex: 'A nebula is a cloud of gas and dust in space. Some are nurseries where new stars form, and others are glowing shells of gas blown off by dying stars, called planetary nebulae.',
    f: 'The Helix Nebula, a planetary nebula in the constellation Aquarius, lies about 650 light-years away.',
    why: 'Medium: a familiar astronomy word, six letters with three vowels.',
    notes: 'Stellar nurseries and planetary nebulae from NASA Stars. Fact differs from cm-0061 (Carina) and cm-0033 (core of a planetary nebula).',
    ev: [
      { s: 'nasa-stars', sec: 'Stars: Birth and Death', claims: ['Molecular clouds full of stellar clusters are stellar nurseries; a dying star\'s outer layers blow away to form a planetary nebula; the Helix nebula lies 650 light-years away in Aquarius.'], q: ['are called stellar nurseries', 'creating an expanding cloud of dust and gas called a planetary nebula', 'The Helix nebula, imaged here, lies 650 light-years away in the constellation Aquarius'] },
    ],
  },
  {
    id: 'ss-0011', d: 'medium', t: 'solar', label: 'Corona', word: 'corona',
    ex: 'The corona is the Sun\'s huge outer atmosphere, named after the Latin word for crown. Flares and giant eruptions called coronal mass ejections happen there, and it shows up as a pale glow during a total solar eclipse.',
    f: 'Strangely, the corona gets hotter the farther it is from the Sun\'s surface, reaching about 2 million °C, while the surface is only about 5,500 °C.',
    why: 'Medium: a known word with a specific solar meaning.',
    notes: 'Corona (crown), flares and CMEs, temperatures from NASA Sun facts. Visibility during totality from OpenStax 4.7.',
    ev: [
      { s: 'nasa-sun-facts', sec: 'Our Sun: Facts, Structure and Atmosphere', claims: ['Above the Sun\'s surface are the chromosphere and the huge corona (crown), where flares and coronal mass ejections occur; the corona gets hotter farther from the surface, reaching 2 million °C, while the photosphere is about 5,500 °C.'], q: ['the huge corona (crown)', 'gets hotter the farther it stretches from the surface', 'The corona reaches up to 3.5 million °F (2 million °C)', 'a relatively cool 10,000 °F (5,500 °C)'] },
      { s: 'ox-4-7', sec: 'Astronomy 2e 4.7: Eclipses of the Sun and Moon', claims: ['When the Sun\'s disk is hidden in a total eclipse, the corona, the Sun\'s outer atmosphere, flashes into view; it is ordinarily too feeble to see.'], q: ['the Sun’s remarkable corona flashes into view', 'It is ordinarily not visible'] },
    ],
  },
  {
    id: 'ss-0012', d: 'medium', t: 'gravity', label: 'Gravity', word: 'gravity',
    ex: 'Gravity is the attraction between everything that has mass. It holds the planets in orbit around the Sun and holds galaxies together, and Newton described it as a force between masses.',
    f: 'Einstein explained gravity in a different way: massive objects warp spacetime, and other objects follow that curved spacetime.',
    why: 'Medium: familiar word, seven letters.',
    notes: 'Newton vs. Einstein views from OpenStax 24.2; holding the solar system together from NASA Sun facts. Fact differs from cm-0023 (gravity weakens but never vanishes).',
    ev: [
      { s: 'ox-24-2', sec: 'Astronomy 2e 24.2: Spacetime and Gravity', claims: ['Einstein described gravity as the warping of spacetime by massive objects; Newton\'s gravitational force and Einstein\'s warped spacetime are different explanations for the same observed accelerations.'], q: ['Einstein’s view of gravity as the warping of spacetime in the presence of massive objects', 'Newton’s concept of the gravitational force between two massive objects'] },
      { s: 'nasa-sun-facts', sec: 'Our Sun: Facts', claims: ['The Sun\'s gravity holds the solar system together.'], q: ['its gravity holds the solar system together'] },
    ],
  },
  {
    id: 'ss-0013', d: 'medium', t: 'solar', label: 'Eclipse', word: 'eclipse',
    ex: 'An eclipse happens when one body moves into the shadow of another. In a solar eclipse the Moon\'s shadow falls on Earth and covers the Sun; in a lunar eclipse the Moon passes into Earth\'s shadow and darkens.',
    f: 'The Sun is about 400 times wider than the Moon but also about 400 times farther away, so both look almost the same size in our sky.',
    why: 'Medium: familiar word with a tricky spelling (c, l and silent e).',
    notes: 'Solar and lunar eclipse definitions and the 400x coincidence from OpenStax 4.7. Fact differs from et-0010 (7-minute limit) and nts-0006 (Baily\'s beads).',
    ev: [
      { s: 'ox-4-7', sec: 'Astronomy 2e 4.7: Eclipses of the Sun and Moon', claims: ['When the Moon\'s shadow strikes Earth people see a solar eclipse; when the Moon passes into Earth\'s shadow it darkens in a lunar eclipse; the Sun is about 400 times larger than the Moon and about 400 times farther away, so both appear about the same size.'], q: ['they witness a solar eclipse', 'see the Moon darken in what is called a lunar eclipse', 'the Sun is about 400 times larger in diameter than the Moon, it is also about 400 times farther away'] },
    ],
  },
  {
    id: 'ss-0014', d: 'medium', t: 'planetary', label: 'Asteroid', word: 'asteroid',
    ex: 'Asteroids are rocky, airless leftovers from the formation of the solar system about 4.6 billion years ago. Most circle the Sun between Mars and Jupiter.',
    f: 'Asteroids range from Vesta, about 530 kilometers across, down to bodies less than 10 meters wide.',
    why: 'Medium: familiar word, eight letters.',
    notes: 'All claims from NASA Asteroids. Fact differs from cm-0083 (belt mass) and fof-0005 (location, used only in the explanation here).',
    ev: [
      { s: 'nasa-asteroids', sec: 'Asteroids: Introduction', claims: ['Asteroids are rocky, airless remnants from the solar system\'s formation about 4.6 billion years ago, mostly in the main belt; they range from Vesta, about 530 km across, to bodies under 10 m.'], q: ['rocky, airless remnants', 'about 4.6 billion years ago', 'from Vesta – the largest at about 329 miles (530 kilometers) in diameter', 'less than 33 feet (10 meters) across'] },
    ],
  },
  {
    id: 'ss-0015', d: 'medium', t: 'observation', label: 'Solstice', word: 'solstice',
    ex: 'A solstice is when the Sun reaches its farthest point north or south in our sky. Around June 21, the Sun shines most directly on the Northern Hemisphere, giving its longest day and the start of summer.',
    f: 'At the June solstice, every place within 23 degrees of the North Pole gets sunshine for a full 24 hours.',
    why: 'Medium: a known calendar-astronomy word, eight letters.',
    notes: 'All claims from OpenStax 4.2 (The Seasons). Distinct from fof-0001, which concerns the cause of seasons.',
    ev: [
      { s: 'ox-4-2', sec: 'Astronomy 2e 4.2: The Seasons', claims: ['On or about June 21, the summer solstice, the Sun shines most directly on the Northern Hemisphere and is as far north as it gets; all places within 23 degrees of the pole have 24 hours of sunshine.'], q: ['call the summer solstice or sometimes the first day of summer', 'the Sun shines down most directly upon the Northern Hemisphere', 'all places within 23° of the pole have sunshine for 24 hours'] },
    ],
  },
  {
    id: 'ss-0016', d: 'hard', t: 'compact_objects', label: 'Pulsar', word: 'pulsar',
    ex: 'A pulsar is a rapidly spinning neutron star, the collapsed core left after a massive star explodes. Beams of light from its magnetic poles sweep past Earth as it turns, so we see regular pulses.',
    f: 'A pulsar\'s pulses repeat at very regular intervals that range from milliseconds to seconds.',
    why: 'Hard: a specialist but well-known word with an uncommon letter combination.',
    notes: 'Definition and pulse intervals from Imagine the Universe Neutron Stars; origin in supernovae from OpenStax 23.4; NASA glossary confirms the rotating-beam picture. Fact differs from cm-0034 (Bell 1967).',
    ev: [
      { s: 'imagine-neutron-stars', sec: 'Neutron Stars', claims: ['Pulsars are rotating neutron stars with pulses at very regular intervals from milliseconds to seconds; strong magnetic fields funnel particles out along the magnetic poles to produce powerful beams.'], q: ['Pulsars are rotating neutron stars observed to have pulses of radiation at very regular intervals that typically range from milliseconds to seconds'] },
      { s: 'ox-23-4', sec: 'Astronomy 2e 23.4: Pulsars and the Discovery of Neutron Stars', claims: ['After a type II supernova fades, a neutron star or a black hole is left behind; pulsars and neutron stars are linked to supernovae.'], q: ['After a type II supernova explosion fades away, all that is left behind is either a neutron star'] },
      { s: 'nasa-glossary', sec: 'Universe glossary: pulsar', claims: ['A pulsar is a rapidly rotating neutron star whose pulses come from features rotating in and out of our line of sight.'], q: ['A rapidly rotating neutron star that generates regular pulses of light'] },
    ],
  },
  {
    id: 'ss-0017', d: 'hard', t: 'galaxies', label: 'Quasar', word: 'quasar',
    ex: 'A quasar is the brilliant core of a distant galaxy, powered by matter falling toward a supermassive black hole. Even from vast distances, a quasar can outshine its entire host galaxy.',
    f: 'Many quasar host galaxies turn out to be colliding with another galaxy, which can feed fresh material to the central black hole.',
    why: 'Hard: a familiar enthusiast word, but q and a rare letter pattern make it tough to guess.',
    notes: 'Distance and brightness compared with host and the collisions from OpenStax 27.1; black hole accretion powering AGN including quasars from NASA glossary. The feeding link is a plain-language gloss of OpenStax\'s "important clue." Fact differs from cm-0067 (name origin).',
    ev: [
      { s: 'ox-27-1', sec: 'Astronomy 2e 27.1: Quasars', claims: ['Quasars are far away and must produce enormous energy to be much brighter than their galaxies; many quasar host galaxies are colliding with a second galaxy.'], q: ['quasars are indeed far away', 'much brighter than their galaxy', 'many quasar host galaxies are found to be involved in a collision with a second galaxy'] },
      { s: 'nasa-glossary', sec: 'Universe glossary: active galactic nucleus', claims: ['Supermassive black holes at the centers of active galaxies produce energy as matter from accretion disks falls in; quasars are active galactic nuclei.'], q: ['supermassive black holes at the centers of AGN produce the additional energy as matter stored in vast accretion disks falls into them', 'Seyfert galaxies, radio galaxies, quasars, and blazars are all AGN'] },
    ],
  },
  {
    id: 'ss-0018', d: 'hard', t: 'observation', label: 'Equinox', word: 'equinox',
    ex: 'At an equinox, around March 21 and September 21, the Sun sits on the celestial equator and favors neither hemisphere. Almost every place on Earth then gets roughly 12 hours of daylight and 12 hours of night.',
    f: 'At the North Pole, the Sun rises at the March equinox and does not set until the September equinox, giving six months of daylight.',
    why: 'Hard: known term, but the q and x make it difficult to reach in six guesses.',
    notes: 'Equinox dates, 12/12 hours and polar daylight from OpenStax 4.2; NASA glossary uses the vernal equinox as the zero point of right ascension, confirming the term.',
    ev: [
      { s: 'ox-4-2', sec: 'Astronomy 2e 4.2: The Seasons', claims: ['At the equinoxes the Sun is on the celestial equator and every place gets roughly 12 hours of sunshine and 12 of night; at the North Pole the Sun rises at the vernal equinox and sets at the autumnal equinox, giving 6 months of sunshine.'], q: ['receives roughly 12 hours of sunshine and 12 hours of night', 'vernal (spring) and autumnal (fall) equinoxes', 'the Sun rises when it reaches the vernal equinox and sets when it reaches the autumnal equinox'] },
      { s: 'nasa-glossary', sec: 'Universe glossary: right ascension', claims: ['Right ascension is measured eastward along the celestial equator from the vernal equinox.'], q: ['measured eastward along the celestial equator from the vernal equinox'] },
    ],
  },
  {
    id: 'ss-0019', d: 'hard', t: 'observation', label: 'Parallax', word: 'parallax',
    ex: 'Parallax is the apparent shift of a nearby object against a distant background when you change your viewing position. As Earth orbits the Sun, nearby stars shift slightly, and measuring that tiny angle gives their distance.',
    f: 'The parsec, a common astronomy distance unit of about 3.26 light-years, gets its name from "parallax of one arcsecond."',
    why: 'Hard: a known measurement term with a double l and an x ending.',
    notes: 'Definition and triangulation from OpenStax 19.2; Earth-orbit parallax and parsec definition from NASA glossary; parsec naming from OpenStax 19.2.',
    ev: [
      { s: 'ox-19-2', sec: 'Astronomy 2e 19.2: Surveying the Stars', claims: ['The apparent change in direction of a remote object due to a change in the observer\'s vantage point is called parallax; the parsec is derived from the distance at which a parallax is one arcsecond.'], q: ['This apparent change in direction of the remote object due to a change in vantage point of the observer is called parallax', 'derived from “the distance at which we have a par allax of one arc sec ond.”'] },
      { s: 'nasa-glossary', sec: 'Universe glossary: parallax, parsec', claims: ['Astronomically, parallax is half the angle a star appears to move as Earth orbits from one side of the Sun to the other; a parsec equals 3.262 light-years.'], q: ['it is half the angle a star appears to move as Earth orbits from one side of the Sun to the other', 'equal to 3.262 light-years'] },
    ],
  },
  {
    id: 'ss-0020', d: 'hard', t: 'stellar_physics', label: 'Supernova', word: 'supernova',
    ex: 'A supernova is the explosion of a star. These blasts heat the gas between the stars, spread heavy elements through the Galaxy and can leave behind a neutron star or a black hole.',
    f: 'In February 1987, astronomer Ian Shelton spotted a supernova in the Large Magellanic Cloud, one of the Milky Way\'s nearest neighbor galaxies.',
    why: 'Hard: nine letters, the maximum length, though the word is well known.',
    notes: 'Definition and roles from Imagine the Universe Supernovae; remnant from OpenStax 23.4; SN 1987A discovery from OpenStax 23.3. Fact differs from cm-0003 (rate in the Milky Way).',
    ev: [
      { s: 'imagine-supernovae', sec: 'Supernovae', claims: ['A supernova is the explosion of a star; supernovae heat the interstellar medium, distribute heavy elements throughout the Galaxy and accelerate cosmic rays.'], q: ['is the explosion of a star', 'distribute heavy elements throughout the Galaxy'] },
      { s: 'ox-23-3', sec: 'Astronomy 2e 23.3: Supernova Observations', claims: ['On February 24, 1987, Canadian astronomer Ian Shelton found a bright new spot in a photograph of the Large Magellanic Cloud: Supernova 1987A.'], q: ['Before dawn on February 24, Ian Shelton', 'survey of the Large Magellanic Cloud', 'one of the Milky Way’s nearest neighbors in space'] },
      { s: 'ox-23-4', sec: 'Astronomy 2e 23.4: Pulsars and the Discovery of Neutron Stars', claims: ['After a type II supernova fades, either a neutron star or a black hole is left behind.'], q: ['either a neutron star or something even more strange, a black hol'] },
    ],
  },
] satisfies SsDraft[];

// Name That Space batch 4 authoring (nts-0061..nts-0080), extension pack ext-20261222-1.
// Images: originals retrieved per ../image-research.json and viewed on contact sheets after download.
// Rejected: a two-panel Venus, a Mercury close-up, a near-black Orion constellation photo, a tiny Triton,
// an M64 view with a "New Image" banner, a Trifid view with a "New Image" banner, and two GSFC files
// (Westerlund 2, Veil) that turned out to be 3D-visualization frames.
// Difficulty: Easy 61-66; Medium 67-75; Hard 76-80.
// Correct option balance: a = 61,67,71,74,78; b = 62,65,68,75,79; c = 63,66,70,72,80; d = 64,69,73,76,77.
import type { NtsDraft } from '../../../../../../scripts/research/build-batch.ts';

const NASA_LICENSE = 'NASA media usage guidelines (generally not subject to U.S. copyright)';
const NASA_LICENSE_URL = 'https://www.nasa.gov/nasa-brand-center/images-and-media/';
const CCBY_LICENSE = 'CC BY 4.0 (ESA partner credit) with NASA media usage guidelines';
const CCBY_URL = 'https://creativecommons.org/licenses/by/4.0/';
const LIB = 'https://images.nasa.gov/details';
const MESSIER = 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog';
const WEBB = 'https://science.nasa.gov/asset/webb';

export default [
  {
    id: 'nts-0061', d: 'easy', t: 'planetary', label: 'Venus',
    prompt: 'Radar let the Magellan spacecraft map this rocky planet\'s surface straight through its thick, permanent clouds. Which planet is it?',
    opts: ['Venus', 'Mars', 'Mercury', 'Io'], ans: 'a',
    rat: {
      a: 'Correct: Venus hides under a complete cloud cover, so Magellan used radar to map its volcanic plains.',
      b: 'Mars has a thin atmosphere, so cameras can see its surface directly without radar.',
      c: 'Mercury has almost no atmosphere and no clouds to see through.',
      d: 'Io is a moon of Jupiter, not a planet, and it has no thick cloud layer.',
    },
    img: {
      alt: 'A computer-made globe of a rocky world in golden-orange tones, its surface covered with swirling bright lava flows and dark patches. The colors are simulated.',
      revealedAlt: 'Venus as a computer-simulated globe built from Magellan radar maps, centered at 180 degrees east longitude, in simulated orange colors.',
      credit: 'NASA/JPL', sourcePage: `${LIB}/PIA00104`, license: NASA_LICENSE, licenseUrl: NASA_LICENSE_URL,
    },
    ex: 'Venus is wrapped in thick clouds, so ordinary cameras cannot see its surface. Magellan bounced radar off the ground and turned the echoes into this globe; the orange coloring is added, not real.',
    f: 'Venus\'s thick atmosphere traps heat in a runaway greenhouse effect, making it the hottest planet in the solar system, even hotter than Mercury.',
    why: 'Easy: "permanent clouds" plus a radar map point to Venus; the other choices have little or no atmosphere.',
    notes: 'Image record PIA00104 (Magellan radar global view; NASA/JPL). The image is a computer-simulated globe from radar data with simulated color, disclosed in alt text. Hottest-planet fact from NASA Venus facts. Credit neutral.',
    ev: [
      { s: 'img-nts-0061', sec: 'PIA00104: Venus - Computer Simulated Global View', claims: ['The image is a global view of the surface of Venus from NASA\'s Magellan spacecraft.'], q: ['Magellan spacecraft is of the surface of Venus'] },
      { s: 'nasa-venus-facts', sec: 'Venus Facts: Introduction', claims: ['Venus\'s thick atmosphere traps heat in a runaway greenhouse effect, making it the hottest planet.'], q: ['Its thick atmosphere traps heat in a runaway greenhouse effect'] },
    ],
  },
  {
    id: 'nts-0062', d: 'easy', t: 'planetary', label: 'Mercury',
    prompt: 'The first spacecraft ever to orbit this planet colored its map to show the different rocks on the surface. Which world is this, the smallest planet and the one nearest the Sun?',
    opts: ['The Moon', 'Mercury', 'Mars', 'Ceres'], ans: 'b',
    rat: {
      a: 'The Moon is heavily cratered too, but it is a moon of Earth, not the planet nearest the Sun.',
      b: 'Correct: MESSENGER orbited Mercury and mapped its rocks in enhanced color.',
      c: 'Mars is the fourth planet from the Sun and much farther out than Mercury.',
      d: 'Ceres is a dwarf planet in the asteroid belt, far from the Sun.',
    },
    img: {
      alt: 'A cratered globe in false color, with patches of deep blue, tan and light blue marking different surface materials.',
      revealedAlt: 'Mercury in enhanced false color from MESSENGER, with the colors exaggerating differences in surface rocks; the tan circle upper right of center is the Caloris basin.',
      credit: 'NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington', sourcePage: `${LIB}/GSFC_20171208_Archive_e001545`, license: NASA_LICENSE, licenseUrl: NASA_LICENSE_URL,
    },
    ex: 'These colors are not what your eyes would see. Scientists stretched them to bring out differences in Mercury\'s rocks, such as old volcanic plains and fresh crater material.',
    f: 'Mercury is only slightly larger than Earth\'s Moon.',
    why: 'Easy: the prompt says outright that this is the smallest planet and the one nearest the Sun; the Moon is the look-alike.',
    notes: 'Image record GSFC_20171208_Archive_e001545 (MESSENGER; false color disclosed in alt). Smallest planet nearest the Sun and size compared to the Moon from NASA Mercury facts. The credit names institutions, not the planet.',
    ev: [
      { s: 'img-nts-0062', sec: 'False Color View of Mercury', claims: ['The colors are enhanced and are not what Mercury would look like to the eye; MESSENGER was the first spacecraft to orbit Mercury.'], q: ['These colors are not what Mercury would look like to the human eye', 'The MESSENGER spacecraft is the first ever to orbit the planet Mercury'] },
      { s: 'nasa-mercury-facts', sec: 'Mercury Facts: Introduction', claims: ['Mercury is the smallest planet, nearest the Sun, and only slightly larger than the Moon.'], q: ['Mercury is the smallest planet in our solar system and nearest to the Sun', 'only slightly larger than Earth'] },
    ],
  },
  {
    id: 'nts-0063', d: 'easy', t: 'planetary', label: 'Titan',
    prompt: 'Cassini caught this hazy orange moon passing in front of its giant ringed planet. It is the only moon with a thick atmosphere. Which moon is it?',
    opts: ['Europa', 'Io', 'Titan', 'Enceladus'], ans: 'c',
    rat: {
      a: 'Europa orbits Jupiter and has a bright, cracked icy surface with almost no atmosphere.',
      b: 'Io orbits Jupiter and is yellow with volcanoes, not wrapped in orange haze.',
      c: 'Correct: Titan, Saturn\'s largest moon, is hidden under a thick orange haze.',
      d: 'Enceladus also orbits Saturn, but it is small, brilliant white and has almost no atmosphere.',
    },
    img: {
      alt: 'A fuzzy orange-tan moon in front of a pale yellow planet, with thin rings crossing the scene edge-on.',
      revealedAlt: 'Titan passing in front of Saturn and its edge-on rings, in a true color view from Cassini.',
      credit: 'NASA/JPL-Caltech/Space Science Institute', sourcePage: `${LIB}/PIA14909`, license: NASA_LICENSE, licenseUrl: NASA_LICENSE_URL,
    },
    ex: 'Titan is Saturn\'s largest moon. Its nitrogen-rich atmosphere is thicker than Earth\'s, and a smoggy haze hides the surface from ordinary cameras.',
    f: 'Titan is the only place besides Earth known to have liquid on its surface: lakes and seas of methane and ethane.',
    why: 'Easy: a thick orange haze in front of a ringed planet means Titan; Enceladus is the other Saturn moon on the list.',
    notes: 'Image record PIA14909 (Cassini true color). Thick atmosphere and surface liquids from NASA Titan overview. Credit neutral. Distinct from the Saturn record in initial-v1 (nts-0001).',
    ev: [
      { s: 'img-nts-0063', sec: 'PIA14909: Titan Up Front', claims: ['Titan passes in front of Saturn and its rings in this true color Cassini image.'], q: ['passes in front of the planet and its rings in this true color snapshot'] },
      { s: 'nasa-titan', sec: 'Titan overview', claims: ['Titan is the only moon with a thick atmosphere and the only place besides Earth known to have surface liquids.'], q: ['It is the only moon with a thick atmosphere', 'Titan is the only place besides Earth known to have liquids on its surface'] },
    ],
  },
  {
    id: 'nts-0064', d: 'easy', t: 'planetary', label: 'Europa',
    prompt: 'A spacecraft photographed this icy moon of Jupiter, which is criss-crossed by reddish-brown cracks. Scientists think a salty ocean lies under its shell. Which moon is it?',
    opts: ['Callisto', 'Ganymede', 'Io', 'Europa'], ans: 'd',
    rat: {
      a: 'Callisto is dark and covered in craters, not smooth ice laced with long cracks.',
      b: 'Ganymede has patches of dark and grooved bright terrain rather than long reddish cracks.',
      c: 'Io is yellow and orange with active volcanoes, not icy.',
      d: 'Correct: Europa\'s smooth icy shell is crossed by long reddish fractures.',
    },
    img: {
      alt: 'Half of a pale, icy moon against black space, its smooth surface crossed by many long reddish-brown lines and cracks.',
      revealedAlt: 'Europa in reprocessed color from Galileo images taken in the late 1990s, showing its fractured icy surface.',
      credit: 'NASA/JPL-Caltech/SETI Institute', sourcePage: `${LIB}/PIA19048`, license: NASA_LICENSE, licenseUrl: NASA_LICENSE_URL,
    },
    ex: 'Europa\'s cracks form as its ice shell is flexed by tides from Jupiter. The shell is thought to cover a deep ocean of salty water.',
    f: 'Europa\'s hidden ocean makes it one of the best places to look for conditions where life could exist beyond Earth.',
    why: 'Easy: a Jupiter moon of smooth ice crossed by cracks is Europa; the other Galilean moons look quite different.',
    notes: 'Image record PIA19048 (Galileo, reprocessed color). Ocean fact from NASA Europa overview. Credit neutral. The Europa image is in a different style from the Io record (nts-0013).',
    ev: [
      { s: 'img-nts-0064', sec: 'PIA19048: Europa Stunning Surface', claims: ['The image shows the surface of Jupiter\'s icy moon Europa in reprocessed color from Galileo.'], q: ['surface of Jupiter icy moon Europa'] },
      { s: 'nasa-europa', sec: 'Europa overview', claims: ['Europa likely has a saltwater ocean that may be one of the best places to look for environments suitable for life.'], q: ['has a saltwater ocean that may be one of the best places to look for environments where life could exist beyond Earth'] },
    ],
  },
  {
    id: 'nts-0065', d: 'easy', t: 'planetary', label: 'Sunset on Mars',
    prompt: 'A rover took this picture of the Sun going down behind distant hills. The glow around the Sun is blue, not orange. Where was the picture taken?',
    opts: ['Sunset on the Moon', 'Sunset on Mars', 'Sunset on Earth', 'Sunset on Titan'], ans: 'b',
    rat: {
      a: 'The Moon has no air to scatter light, so its sky stays black even at sunset.',
      b: 'Correct: fine dust in the Martian air lets blue light through near the Sun, giving Mars blue sunsets.',
      c: 'Earth\'s sunsets glow orange and red near the Sun, not blue.',
      d: 'Titan\'s thick haze would hide the Sun\'s disk; no rover has visited it.',
    },
    img: {
      alt: 'A dim, dusty gray sky over a dark ridge, with a small bright Sun near the horizon surrounded by a pale blue glow.',
      revealedAlt: 'Sunset in Gale Crater on Mars, photographed in color by the Curiosity rover\'s Mastcam on April 15, 2015.',
      credit: 'NASA/JPL-Caltech/MSSS/Texas A&M Univ.', sourcePage: `${LIB}/PIA19400`, license: NASA_LICENSE, licenseUrl: NASA_LICENSE_URL,
    },
    ex: 'Mars is dusty, and the dust particles are just the right size to let blue light pass through more easily toward the Sun\'s direction. So Martian sunsets look bluish, the reverse of Earth\'s.',
    f: 'This was the first sunset Curiosity observed in color.',
    why: 'Easy: a rover photo plus a blue sunset glow points to Mars; Earth\'s sunsets are the familiar orange contrast.',
    notes: 'Image record PIA19400 (Curiosity Mastcam, color calibrated). Blue-sunset explanation and first color sunset from the image description. Credit lists institutions, not the location. Not a duplicate of the Mars globe in initial-v1 (nts-0003).',
    ev: [
      { s: 'img-nts-0065', sec: 'PIA19400: Sunset in Mars Gale Crater', claims: ['Curiosity observed its first color sunset; fine dust lets blue light penetrate more efficiently near the Sun.'], q: ['This was the first sunset observed in color by Curiosity', 'permit blue light to penetrate the atmosphere more efficiently than longer-wavelength colors'] },
    ],
  },
  {
    id: 'nts-0066', d: 'easy', t: 'galaxies', label: 'Face-on spiral galaxy',
    prompt: 'Hubble looked straight down on this galaxy and saw graceful arms dotted with pink glowing patches. What kind of galaxy is it?',
    opts: ['Elliptical galaxy', 'Irregular galaxy', 'Face-on spiral galaxy', 'Edge-on spiral galaxy'], ans: 'c',
    rat: {
      a: 'An elliptical galaxy is a smooth, featureless oval without spiral arms.',
      b: 'An irregular galaxy has no clear shape, not neat winding arms.',
      c: 'Correct: we see the full spiral pattern because the disk faces us.',
      d: 'An edge-on spiral appears as a thin line with a dark dust lane, not as a full pinwheel.',
    },
    img: {
      alt: 'A pinwheel of blue-white arms winding out from a bright yellowish center, with many small pink-red glowing knots along the arms.',
      revealedAlt: 'The face-on spiral galaxy Messier 74, about 32 million light-years away in Pisces, imaged by Hubble.',
      credit: 'ESA/Hubble & NASA, R. Chandar', sourcePage: `${MESSIER}/messier-74/`, license: CCBY_LICENSE, licenseUrl: CCBY_URL,
    },
    ex: 'This is Messier 74, a spiral galaxy turned face-on toward us. The pink knots are clouds of hydrogen gas lit up by hot young stars, so they mark where new stars are being born.',
    f: 'Astronomers call these glowing pink clouds "H II regions"; they show where star formation has happened recently.',
    why: 'Easy: the full pinwheel view gives away a spiral seen face-on; the edge-on option tests the orientation.',
    notes: 'Image from the NASA Hubble Messier 74 page (credit ESA/Hubble & NASA, R. Chandar; CC BY 4.0). Facts from the same page. Credit neutral. Distinct from the Whirlpool (nts-0009) and barred spiral (nts-0016) records.',
    ev: [
      { s: 'hubble-m74', sec: 'Messier 74', claims: ['M74 is a face-on spiral galaxy imaged by Hubble; its glowing hydrogen clouds (H II regions) mark recent star formation.'], q: ['Hubble captured this face-on spiral galaxy at visible and infrared wavelengths', 'astronomers refer to as H II regions', 'mark the location of recent star formation'] },
    ],
  },
  {
    id: 'nts-0067', d: 'medium', t: 'planetary', label: 'Charon',
    prompt: 'New Horizons photographed this gray moon with a reddish polar cap. It is half the size of the dwarf planet it orbits, and the two always show each other the same face. Which moon is it?',
    opts: ['Charon', 'Triton', 'Phobos', 'Callisto'], ans: 'a',
    rat: {
      a: 'Correct: Charon is Pluto\'s largest moon, and the pair are tidally locked to each other.',
      b: 'Triton orbits Neptune and was seen by Voyager 2, not New Horizons.',
      c: 'Phobos is a tiny, lumpy moon of Mars, not a round gray world.',
      d: 'Callisto orbits Jupiter and is far smaller than Jupiter, nowhere near half its size.',
    },
    img: {
      alt: 'A round gray moon with a dark reddish patch at the top, a band of cliffs and canyons across the middle, and smoother plains below.',
      revealedAlt: 'Charon in enhanced color from New Horizons just before closest approach on July 14, 2015.',
      credit: 'NASA/Johns Hopkins University Applied Physics Laboratory/Southwest Research Institute', sourcePage: `${LIB}/PIA19968`, license: NASA_LICENSE, licenseUrl: NASA_LICENSE_URL,
    },
    ex: 'Charon is so large compared with Pluto that the two are sometimes called a double dwarf planet. The same sides of Charon and Pluto always face each other.',
    f: 'Relative to its parent body, Charon is the largest known moon in the solar system.',
    why: 'Medium: you need to link New Horizons and "half the size" to Pluto\'s moon Charon rather than other icy moons.',
    notes: 'Image record PIA19968 (New Horizons enhanced color; disclosed in revealedAlt). Size ratio and mutual tidal locking from NASA Charon overview. Credit neutral. The Pluto record (nts-0014) shows Pluto itself.',
    ev: [
      { s: 'img-nts-0067', sec: 'PIA19968: Charon in Enhanced Color', claims: ['New Horizons captured an enhanced color view of Charon just before closest approach.'], q: ['high-resolution enhanced color view of Charon'] },
      { s: 'nasa-charon', sec: 'Charon overview', claims: ['Charon is half the size of Pluto, the largest satellite relative to its parent, and the pair are mutually tidally locked.'], q: ['Charon is the largest known satellite relative to its parent body', 'mutual tidal locking'] },
    ],
  },
  {
    id: 'nts-0068', d: 'medium', t: 'planetary', label: 'Ganymede',
    prompt: 'Juno flew past this moon of Jupiter and saw a mix of dark, cratered regions and lighter grooved ground. It is the largest moon in the solar system. Which moon is it?',
    opts: ['Callisto', 'Ganymede', 'Europa', 'Titan'], ans: 'b',
    rat: {
      a: 'Callisto is darker and evenly covered in craters, without the bright grooved bands.',
      b: 'Correct: Ganymede is the largest moon and has a patchwork of dark and grooved bright terrain.',
      c: 'Europa is smaller, with smooth ice crossed by reddish cracks.',
      d: 'Titan is Saturn\'s largest moon and is hidden under orange haze.',
    },
    img: {
      alt: 'A gray, partly lit moon showing dark patches separated by lighter, grooved bands, with a bright rayed crater near the bottom.',
      revealedAlt: 'Ganymede photographed by JunoCam during Juno\'s June 7, 2021, flyby.',
      credit: 'NASA/JPL-Caltech/SwRI/MSSS', sourcePage: `${LIB}/PIA24681`, license: NASA_LICENSE, licenseUrl: NASA_LICENSE_URL,
    },
    ex: 'Ganymede is bigger than the planet Mercury. Its surface mixes old, dark, cratered regions with younger lighter areas full of grooves and ridges.',
    f: 'Ganymede is the only moon known to have its own magnetic field, which gives it auroras.',
    why: 'Medium: Callisto looks similar in gray tones; the grooved bright terrain and "largest moon" clue settle it.',
    notes: 'Image record PIA24681 (JunoCam, 2021). Largest moon and magnetic field from NASA Ganymede overview. Credit neutral.',
    ev: [
      { s: 'img-nts-0068', sec: 'PIA24681: Juno\'s Ganymede Close-up', claims: ['JunoCam imaged Ganymede during the June 7, 2021 flyby.'], q: ['This image of the Jovian moon Ganymede was obtained by the JunoCam imager'] },
      { s: 'nasa-ganymede', sec: 'Ganymede overview', claims: ['Ganymede is the largest moon in the solar system and the only moon with its own magnetic field.'], q: ['The largest moon in the solar system', 'the only moon to have its own magnetic field'] },
    ],
  },
  {
    id: 'nts-0069', d: 'medium', t: 'planetary', label: 'Triton',
    prompt: 'Voyager 2 mapped this frozen moon, with a pinkish polar cap and wrinkled terrain. It orbits backward around its planet and may be a captured Kuiper Belt object. Which moon is it?',
    opts: ['Charon', 'Miranda', 'Europa', 'Triton'], ans: 'd',
    rat: {
      a: 'Charon orbits Pluto and was seen by New Horizons, not Voyager 2.',
      b: 'Miranda is a small moon of Uranus with patchwork canyons, and it orbits in the usual direction.',
      c: 'Europa orbits Jupiter in the usual direction and is crossed by long reddish cracks.',
      d: 'Correct: Triton orbits Neptune backward, which suggests it was captured.',
    },
    img: {
      alt: 'A large, egg-shaped section of a moon\'s globe: a pale pinkish cap at the bottom with dark streaks, and bluish-green wrinkled terrain above it.',
      revealedAlt: 'A global color mosaic of Triton made from Voyager 2 images in 1989, showing its pinkish south polar cap.',
      credit: 'NASA/JPL/USGS', sourcePage: `${LIB}/PIA00317`, license: NASA_LICENSE, licenseUrl: NASA_LICENSE_URL,
    },
    ex: 'Triton is Neptune\'s largest moon. It is the only large moon that orbits opposite to its planet\'s spin, which is why scientists think Neptune captured it from the Kuiper Belt.',
    f: 'Triton is so cold that most of its nitrogen has frozen onto the surface; it is the only moon known to have a surface made mainly of nitrogen ice.',
    why: 'Medium: the backward orbit and Kuiper Belt clue point to Triton rather than other icy moons.',
    notes: 'Image record PIA00317 (Voyager 2 mosaic; the egg shape comes from the map projection of the lit hemisphere). Retrograde orbit and capture from NASA Triton overview; nitrogen ice from the image description. Credit neutral.',
    ev: [
      { s: 'img-nts-0069', sec: 'PIA00317: Global Color Mosaic of Triton', claims: ['The mosaic of Triton was made from Voyager 2 images in 1989; its surface is mainly nitrogen ice.'], q: ['Global color mosaic of Triton, taken in 1989 by Voyager 2', 'the only satellite in the Solar System known to have a surface made mainly of nitrogen ice'] },
      { s: 'nasa-triton', sec: 'Triton overview', claims: ['Triton is the only large moon with a retrograde orbit and is thought to be a captured Kuiper Belt object.'], q: ['the only large moon in our solar system that orbits in the opposite direction', 'Scientists think Triton is a Kuiper Belt Object captured by Neptune'] },
    ],
  },
  {
    id: 'nts-0070', d: 'medium', t: 'galaxies', label: 'Cigar Galaxy',
    prompt: 'This narrow galaxy is making stars about ten times faster than the Milky Way, and red plumes of hydrogen burst from its middle. What is its nickname?',
    opts: ['Sombrero Galaxy', 'Whirlpool Galaxy', 'Cigar Galaxy', 'Andromeda Galaxy'], ans: 'c',
    rat: {
      a: 'The Sombrero has a bright bulge and a neat dust ring, not red plumes from its center.',
      b: 'The Whirlpool is a face-on spiral with clear winding arms.',
      c: 'Correct: M82, the Cigar Galaxy, is a starburst galaxy blasting gas from its core.',
      d: 'Andromeda is a large, calm spiral, not a starburst with red outflows.',
    },
    img: {
      alt: 'A long, narrow blue-white galaxy seen at an angle, with dark dust in the middle and fiery red filaments streaming above and below it.',
      revealedAlt: 'The starburst galaxy Messier 82, the Cigar Galaxy, in a Hubble mosaic; red marks hydrogen gas driven out by intense star formation.',
      credit: 'NASA, ESA and the Hubble Heritage Team (STScI/AURA); Acknowledgment: J. Gallagher (University of Wisconsin), M. Mountain (STScI) and P. Puxley (National Science Foundation)', sourcePage: `${MESSIER}/messier-82/`, license: CCBY_LICENSE, licenseUrl: CCBY_URL,
    },
    ex: 'M82 is a starburst galaxy. Gravity from a neighbor stirred up its gas and triggered a burst of star formation. Exploding stars and strong winds push the red hydrogen gas out of its center.',
    f: 'M82 forms stars about ten times faster than our whole Milky Way.',
    why: 'Medium: you need to match a cigar-shaped starburst with red outflows to the right nickname.',
    notes: 'Image from the NASA Hubble Messier 82 page (NASA, ESA and Hubble Heritage Team; CC BY). Star formation rate and starburst from the same pages. Credit does not name the galaxy. Sombrero and Whirlpool already appear in initial-v1 records as answers, so they serve as familiar distractors.',
    ev: [
      { s: 'hubble-m82', sec: 'Messier 82', claims: ['M82 forms stars 10 times faster than the Milky Way; red marks hydrogen indicating starburst activity.'], q: ['is forming stars 10 times faster than our entire Milky Way', 'indicating starburst activity'] },
      { s: 'hubble-m82b', sec: 'Messier 82', claims: ['M82 is known as the Cigar galaxy.'], q: ['M82 or the Cigar galaxy, shines brightly at infrared wavelengths'] },
    ],
  },
  {
    id: 'nts-0071', d: 'medium', t: 'galaxies', label: 'Black Eye Galaxy',
    prompt: 'A dark band of dust sweeps across the bright center of this spiral galaxy, giving it a nickname that suggests a bruise. What is it called?',
    opts: ['Black Eye Galaxy', 'Cartwheel Galaxy', 'Pinwheel Galaxy', 'Sunflower Galaxy'], ans: 'a',
    rat: {
      a: 'Correct: M64, the Black Eye Galaxy, has a striking band of dark dust over its core.',
      b: 'The Cartwheel is a ring-shaped galaxy left by a collision.',
      c: 'The Pinwheel is a large face-on spiral with open arms, not a dusty "eye".',
      d: 'The Sunflower Galaxy has many short, patchy arms rather than one dark band.',
    },
    img: {
      alt: 'A tilted spiral galaxy with a smooth bluish-white glow, a bright yellow core and a thick, dark brown lane of dust curving across one side of the center.',
      revealedAlt: 'Messier 64, the Black Eye Galaxy, imaged by Hubble; its dark dust band partly hides the bright core.',
      credit: 'NASA, CSA, ESA, F. Belfiore (European Southern Observatory – Germany), J. Lee (Space Telescope Science Institute), A. Leroy (The Ohio State University), and D. Thilker (The Johns Hopkins University); Processing: Gladys Kober (NASA/Catholic University of America)', sourcePage: `${MESSIER}/messier-64/`, license: CCBY_LICENSE, licenseUrl: CCBY_URL,
    },
    ex: 'M64 is a spiral galaxy about 17 million light-years away. A thick band of dust in front of its core gives it a "black eye" look.',
    f: 'M64 has an odd internal motion: gas in its outer regions turns in the opposite direction to the gas and stars in its inner regions.',
    why: 'Medium: the dark band over a bright core is the clue, and you need to know the nickname it earned.',
    notes: 'Image from the NASA Hubble Messier 64 page, an unlabeled file (the banner version was rejected). CC BY because of the ESA/CSA credit. Facts from the same page. Credit names people and institutions only. Cartwheel (nts-0052) is a distractor only.',
    ev: [
      { s: 'hubble-m64', sec: 'Messier 64', claims: ['M64, the Black Eye Galaxy, has a band of dark dust that partly hides its bright core and shows unusual internal motion.'], q: ['Easily identified by the spectacular band of dark dust that partially obscures its bright core', 'is rotating in the opposite direction from the gas and stars in its inner regions'] },
    ],
  },
  {
    id: 'nts-0072', d: 'medium', t: 'stellar_physics', label: 'Veil Nebula',
    prompt: 'These glowing ribbons in Cygnus are a small part of the expanding remains of a star about 20 times the Sun\'s mass that exploded thousands of years ago. Which nebula is it?',
    opts: ['Orion Nebula', 'Crab Nebula', 'Veil Nebula', 'Ring Nebula'], ans: 'c',
    rat: {
      a: 'The Orion Nebula is a star-forming cloud, not the remains of an explosion.',
      b: 'The Crab is a supernova remnant too, but it lies in Taurus and has a pulsar at its center.',
      c: 'Correct: the Veil Nebula is a huge, ribbon-like supernova remnant in Cygnus.',
      d: 'The Ring Nebula is a gentle shell blown off by a dying Sun-like star.',
    },
    img: {
      alt: 'A diagonal stream of tangled, glowing filaments in blue, pink, yellow and red across a dark, star-filled background.',
      revealedAlt: 'A small section of the Veil Nebula, the western part known as Caldwell 34, imaged by Hubble.',
      credit: 'NASA, ESA, and the Hubble Heritage Team', sourcePage: 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-caldwell-catalog/caldwell-34/', license: CCBY_LICENSE, licenseUrl: CCBY_URL,
    },
    ex: 'The Veil Nebula is what remains of a massive star that blew up. Its shock waves are still sweeping through space and lighting up thin threads of gas.',
    f: 'The Veil Nebula is also called the Cygnus Loop because of its arc-shaped strands, and it lies about 2,000 light-years away.',
    why: 'Medium: the Crab is the tempting supernova remnant; Cygnus and the ribbon-like strands point to the Veil.',
    notes: 'Image from the NASA Hubble Caldwell 34 page (NASA, ESA, Hubble Heritage Team; CC BY). It replaced a GSFC file that turned out to be a 3D-visualization frame. Facts from the same page. Credit neutral. Cas A (nts-0030) and the Crab (nts-0007) are different remnants.',
    ev: [
      { s: 'hubble-c34', sec: 'Caldwell 34', claims: ['Caldwell 34 is the western part of the Veil Nebula, the remains of a star about 20 times the Sun\'s mass that exploded several thousand years ago, about 2,000 light-years away in Cygnus, also called the Cygnus Loop.'], q: ['Caldwell 34 is the western part of the Veil Nebula', 'once 20 times as massive as the Sun', 'It is often referred to as the Cygnus Loop because of its arced shapes'] },
    ],
  },
  {
    id: 'nts-0073', d: 'medium', t: 'galaxies', label: 'Large Magellanic Cloud',
    prompt: 'Spitzer pieced together this infrared view of a small satellite galaxy of the Milky Way, best seen from the Southern Hemisphere. Which galaxy is it?',
    opts: ['Andromeda Galaxy', 'Triangulum Galaxy', 'Sombrero Galaxy', 'Large Magellanic Cloud'], ans: 'd',
    rat: {
      a: 'Andromeda is a large spiral galaxy and not a satellite of the Milky Way.',
      b: 'Triangulum is a separate spiral galaxy in our Local Group, not a Milky Way satellite.',
      c: 'The Sombrero lies about 30 million light-years away and is not a satellite.',
      d: 'Correct: the Large Magellanic Cloud is a nearby satellite galaxy of the Milky Way.',
    },
    img: {
      alt: 'An irregular cloud of pink and red glowing patches with a bluish bar of stars across its middle, set against a dark field dotted with stars.',
      revealedAlt: 'The Large Magellanic Cloud in an infrared mosaic from the Spitzer Space Telescope; blue shows stars and red shows dust.',
      credit: 'NASA/JPL-Caltech/STScI', sourcePage: `${LIB}/PIA07136`, license: NASA_LICENSE, licenseUrl: NASA_LICENSE_URL,
    },
    ex: 'The Large Magellanic Cloud is a small, irregular galaxy that orbits the Milky Way. In infrared, its glowing dust and central bar of older stars stand out.',
    f: 'This Spitzer mosaic is built from more than 100,000 separate image tiles and revealed nearly one million objects for the first time.',
    why: 'Medium: you need to know which nearby galaxy is a satellite of ours; the other choices are independent galaxies.',
    notes: 'Image record PIA07136 (Spitzer infrared mosaic). Satellite galaxy and mosaic facts from the image description. Credit neutral. Andromeda (nts-0043) and Triangulum (nts-0029) appear here only as distractors.',
    ev: [
      { s: 'img-nts-0073', sec: 'PIA07136: Our Chaotic Neighbor', claims: ['Spitzer shows the Large Magellanic Cloud, a satellite galaxy of the Milky Way, in a mosaic of more than 100,000 tiles that revealed nearly one million objects.'], q: ['shows the Large Magellanic Cloud, a satellite galaxy to our own Milky Way galaxy', 'a mosaic of more than 100,000 individual tiles', 'Nearly one million objects are revealed for the first time'] },
    ],
  },
  {
    id: 'nts-0074', d: 'medium', t: 'stellar_physics', label: 'Planetary nebula',
    prompt: 'Webb imaged this glowing blue shell framed by orange gas. A dying star near the middle has ejected layer after layer of gas and dust. What kind of object is it?',
    opts: ['Planetary nebula', 'Spiral galaxy', 'Star-forming region', 'Supernova remnant'], ans: 'a',
    rat: {
      a: 'Correct: this is the Southern Ring Nebula, gas shed by a dying star.',
      b: 'A galaxy is made of billions of stars, not a single shell of gas around one star.',
      c: 'Star-forming clouds are dusty nurseries, not shells pushed out by an old star.',
      d: 'A supernova remnant comes from a violent explosion, which leaves tangled filaments, not neat layered shells.',
    },
    img: {
      alt: 'An oval blue shell of gas with a bright star near its center, surrounded by layers of orange, wispy material, against a dark sky with many tiny galaxies and stars.',
      revealedAlt: 'The Southern Ring Nebula, a planetary nebula, in a near-infrared image from Webb\'s NIRCam.',
      credit: 'NASA, ESA, CSA, STScI', sourcePage: `${WEBB}/southern-ring-nebula-nircam-image/`, license: CCBY_LICENSE, licenseUrl: CCBY_URL,
    },
    ex: 'Planetary nebulae form when Sun-like stars run out of fuel and push their outer layers into space. They have nothing to do with planets; the name comes from their round look in early telescopes.',
    f: 'The star that made this nebula is not the bright one in the middle. A fainter companion beside it ejected at least eight layers of gas and dust over thousands of years.',
    why: 'Medium: the Ring (nts-0008) and Helix (nts-0028) are known examples, but this one needs you to recognize the type from its layered shell.',
    notes: 'Image from the NASA Webb Southern Ring Nebula asset page (NASA, ESA, CSA, STScI; CC BY). Facts from the same page. Credit neutral. The answer is the object type, so the label avoids clashing with the named Ring Nebula record.',
    ev: [
      { s: 'webb-southern-ring', sec: 'Southern Ring Nebula (NIRCam Image)', claims: ['A second, fainter star is the nebula\'s source and has ejected at least eight layers of gas and dust; the object is a planetary nebula.'], q: ['A second star, barely visible at lower left', 'It has ejected at least eight layers of gas and dust over thousands of years', 'planetary nebula'] },
    ],
  },
  {
    id: 'nts-0075', d: 'medium', t: 'stellar_physics', label: 'Rho Ophiuchi cloud complex',
    prompt: 'Webb looked into the closest star-forming region to Earth and saw jets from young stars carving glowing caves in the gas. Which region is it?',
    opts: ['Orion Nebula', 'Rho Ophiuchi cloud complex', 'Carina Nebula', 'Lagoon Nebula'], ans: 'b',
    rat: {
      a: 'The Orion Nebula is the nearest large, massive star factory, but it is not the closest star-forming region.',
      b: 'Correct: Rho Ophiuchi is the closest star-forming region to Earth.',
      c: 'The Carina Nebula is a giant star-forming region much farther away.',
      d: 'The Lagoon Nebula is a bright nebula in Sagittarius, thousands of light-years away.',
    },
    img: {
      alt: 'Bright stars with six-pointed spikes above billowing cream and brown clouds; reddish streaks and arcs cut through the gas.',
      revealedAlt: 'The Rho Ophiuchi cloud complex imaged by Webb\'s NIRCam; red streaks are jets from newborn stars hitting the surrounding gas.',
      credit: 'NASA, ESA, CSA, STScI, Klaus Pontoppidan (STScI); Image Processing: Alyssa Pagan (STScI)', sourcePage: `${WEBB}/rho-ophiuchi-nircam-image/`, license: CCBY_LICENSE, licenseUrl: CCBY_URL,
    },
    ex: 'Rho Ophiuchi is a small, quiet stellar nursery close to us. In Webb\'s image, jets from young stars slam into the surrounding gas and light it up.',
    f: 'This image was released to mark one year of Webb\'s science operations.',
    why: 'Medium: Orion is the famous nursery, but the "closest star-forming region" clue points to Rho Ophiuchi.',
    notes: 'Image from the NASA Webb Rho Ophiuchi asset page (CC BY). Closest star-forming region and jets from the same page; the anniversary fact is from the same page. Credit names people only. Orion (nts-0026), Carina (nts-0011) and Lagoon (nts-0031) are distractors only.',
    ev: [
      { s: 'webb-rho-oph', sec: 'Rho Ophiuchi (NIRCam Image)', claims: ['Rho Ophiuchi is the closest star-forming region to Earth, with jets from young stars; the image marked Webb\'s first year of science.'], q: ['the closest star-forming region to Earth', 'Jets bursting from young', 'Webb Celebrates First Year of Science'] },
    ],
  },
  {
    id: 'nts-0076', d: 'hard', t: 'galaxies', label: 'Center of the Milky Way',
    prompt: 'Three space telescopes combined infrared and X-ray light to see through thick dust toward the busy heart of our own galaxy. What region is shown?',
    opts: ['Andromeda Galaxy core', 'Orion Nebula', 'Large Magellanic Cloud', 'Center of the Milky Way'], ans: 'd',
    rat: {
      a: 'Andromeda is a separate galaxy; this image looks toward the middle of our own.',
      b: 'The Orion Nebula is one star-forming cloud, far from the galaxy\'s center.',
      c: 'The Large Magellanic Cloud is a separate satellite galaxy.',
      d: 'Correct: this is the crowded central region of the Milky Way.',
    },
    img: {
      alt: 'A wide, crowded band of stars and glowing gas in purple, blue, yellow and red, with a bright white patch right of center and arcs of glowing material.',
      revealedAlt: 'The Milky Way\'s central region in a composite of Spitzer infrared, Hubble near-infrared and Chandra X-ray data; the galactic center lies in the bright white area right of and below the middle.',
      credit: 'NASA/JPL-Caltech/ESA/CXC/STScI', sourcePage: `${LIB}/PIA12348`, license: CCBY_LICENSE, licenseUrl: CCBY_URL,
    },
    ex: 'Visible light cannot reach us from our galaxy\'s center because dust blocks it. Infrared and X-rays get through, revealing crowded stars, hot gas and the activity near the core.',
    f: 'The whole image spans only about half a degree of sky, roughly the width of the full Moon.',
    why: 'Hard: the image could pass for many nebulae; you need to connect "infrared and X-rays through dust" with the galaxy\'s center.',
    notes: 'Image record PIA12348 (Great Observatories composite: Spitzer, Hubble, Chandra). CC BY because ESA appears in the credit. Facts from the image description; dust blocking visible light from OpenStax 25.4. Credit names observatories, not the target. Different from the Milky Way band record (nts-0042).',
    ev: [
      { s: 'img-nts-0076', sec: 'PIA12348: Great Observatories Unique Views of the Milky Way', claims: ['Infrared and X-ray observations see through the dust to the activity near the galactic core; the image spans about the width of the full Moon.'], q: ['observations using infrared light and X-ray light see through the obscuring dust', 'about the same angular width as the full moon'] },
      { s: 'ox-25-4', sec: 'OpenStax Astronomy 2e 25.4: The Mysterious Center of the Galaxy', claims: ['Interstellar dust absorbs visible light, so we cannot see into the center of the Galaxy in visible light.'], q: ['we cannot even see into the center of the Galaxy in visible light because of absorption by the interstellar dust'] },
    ],
  },
  {
    id: 'nts-0077', d: 'hard', t: 'stellar_physics', label: 'Planet-forming disk',
    prompt: 'Hubble saw a dark lane between two glowing lobes, with a thin jet shooting straight out. The young star is hidden in the middle. What is the dark lane?',
    opts: ['Black hole shadow', 'Ring of a dying star', 'Galaxy dust lane', 'Planet-forming disk'], ans: 'd',
    rat: {
      a: 'A black hole\'s shadow is a round dark spot in a ring of light, not a flat lane around a young star.',
      b: 'A dying star\'s shell is roughly round and lacks a thin jet from a hidden newborn star.',
      c: 'A galaxy\'s dust lane spans billions of stars, not a single young star.',
      d: 'Correct: HH 30 is a flat disk of gas and dust seen edge-on, where planets may form.',
    },
    img: {
      alt: 'A small, pixelated image: a horizontal dark gap between two glowing white-orange layers, with a vertical green jet rising and falling from the center.',
      revealedAlt: 'Herbig-Haro 30 in a Hubble image: an edge-on disk around a young star, with jets from its poles shown in green.',
      credit: 'NASA/Hubble/STScI', sourcePage: `${LIB}/PIA17835`, license: NASA_LICENSE, licenseUrl: NASA_LICENSE_URL,
    },
    ex: 'Young stars are surrounded by flat disks of gas and dust where planets can form. Seen edge-on, the disk blocks the star\'s light and looks like a dark lane, while jets shoot out along the star\'s poles.',
    f: 'HH 30 is considered the prototype example of an edge-on protoplanetary disk.',
    why: 'Hard: the dark lane can be mistaken for a galaxy dust lane; the hidden young star and jet are the clues.',
    notes: 'Image record PIA17835 (Hubble, HH 30). The low pixel count reflects the source and is disclosed in alt. Facts from the image description and the ESA Webb HH 30 article. Credit neutral. nts-0040 asked about the jets; this record asks about the disk, with a different object and label.',
    ev: [
      { s: 'img-nts-0077', sec: 'PIA17835: Dark Disks Around Young Stars', claims: ['The Hubble image shows HH 30, the prototype of a gas-rich disk around a young star.'], q: ['the prototype of a gas-rich young stellar object disk around a star'] },
      { s: 'esa-hh30', sec: 'Webb investigates a dusty and dynamic disc', claims: ['HH 30 is an edge-on protoplanetary disc surrounded by jets; the source star is hidden behind the disc.'], q: ['This target is an edge-on protoplanetary disc that is surrounded by jets and a disc wind', 'hidden behind an edge-on protoplanetary disc that the star is illuminating'] },
    ],
  },
  {
    id: 'nts-0078', d: 'hard', t: 'stellar_physics', label: 'Wolf-Rayet star',
    prompt: 'Webb found a brilliant, massive star wrapped in a clumpy cloud of gas and dust it has thrown off, a brief stage that only some stars reach before going supernova. What kind of star is it?',
    opts: ['Wolf-Rayet star', 'Red dwarf', 'White dwarf', 'Brown dwarf'], ans: 'a',
    rat: {
      a: 'Correct: WR 124 is a Wolf-Rayet star shedding its outer layers before a likely supernova.',
      b: 'Red dwarfs are small, cool and long-lived, with no cloud of ejected gas.',
      c: 'A white dwarf is the faint leftover core of a Sun-like star, not a brilliant massive star.',
      d: 'A brown dwarf is too small to fuse hydrogen and could not make such a nebula.',
    },
    img: {
      alt: 'A very bright star with long six-pointed spikes at the center of a pink, clumpy cloud of gas and dust, surrounded by many blue-white stars.',
      revealedAlt: 'The Wolf-Rayet star WR 124 and its surrounding nebula in a Webb near- and mid-infrared composite.',
      credit: 'NASA, ESA, CSA, STScI, Webb ERO Production Team', sourcePage: `${WEBB}/wr-124-nircam-and-miri-composite-image/`, license: CCBY_LICENSE, licenseUrl: CCBY_URL,
    },
    ex: 'Wolf-Rayet stars are massive stars near the end of their lives. They blow off their outer layers in strong winds, building clumpy clouds of gas and dust around them.',
    f: 'WR 124 lies about 15,000 light-years away in the constellation Sagitta.',
    why: 'Hard: you need to know the name of the brief, mass-shedding stage of very massive stars.',
    notes: 'Image from the NASA Webb WR 124 asset page (CC BY). Brief Wolf-Rayet phase before supernova, ejected nebula and distance from the Webb asset page and news release. Credit names the team only.',
    ev: [
      { s: 'webb-wr124', sec: 'WR 124 (NIRCam and MIRI Composite Image)', claims: ['The nebula of gas and dust was ejected by the aging massive star.'], q: ['the nebula of gas and dust that has been ejected from the aging massive star'] },
      { s: 'webb-wr124-news', sec: 'NASA\'s Webb Telescope Captures Rarely Seen Prelude to Supernova', claims: ['Only some massive stars go through a brief Wolf-Rayet phase before going supernova; WR 124 is 15,000 light-years away in Sagitta.'], q: ['only some of them go through a brief Wolf-Rayet phase before going supernova', 'The star is 15,000 light-years away in the constellation Sagitta'] },
    ],
  },
  {
    id: 'nts-0079', d: 'hard', t: 'planetary', label: 'Miranda',
    prompt: 'Voyager 2 saw this small icy moon of Uranus, which looks as if it were stitched together from mismatched patches, with canyons far deeper than the Grand Canyon. Which moon is it?',
    opts: ['Mimas', 'Miranda', 'Callisto', 'Phobos'], ans: 'b',
    rat: {
      a: 'Mimas is a Saturn moon known for one giant crater, not patchwork terrain.',
      b: 'Correct: Miranda\'s jumbled terrain and huge cliffs make it one of the strangest moons.',
      c: 'Callisto orbits Jupiter and is evenly covered with craters.',
      d: 'Phobos is a tiny potato-shaped moon of Mars.',
    },
    img: {
      alt: 'A gray, round icy moon with smoother cratered areas next to strange grooved and ridged patches, including a bright, layered region near the middle.',
      revealedAlt: 'Miranda, a moon of Uranus, photographed by Voyager 2 on January 24, 1986.',
      credit: 'NASA/JPL-Caltech', sourcePage: `${LIB}/PIA18185`, license: NASA_LICENSE, licenseUrl: NASA_LICENSE_URL,
    },
    ex: 'Miranda has patches of grooved ridges and valleys sitting next to old cratered ground, separated by sharp borders. Scientists still debate how such a mixed-up surface formed.',
    f: 'Miranda\'s giant fault canyons are up to 12 times as deep as the Grand Canyon.',
    why: 'Hard: the "patchwork" description and Uranus clue are needed to pick out a small, rarely shown moon.',
    notes: 'Image record PIA18185 (Voyager 2, 1986). Patchwork terrain and canyon depth from NASA Miranda overview. Credit neutral. Mimas (nts-0047) is a distractor only.',
    ev: [
      { s: 'img-nts-0079', sec: 'PIA18185: Miranda Icy Face', claims: ['Voyager 2 imaged Uranus\'s icy moon Miranda on January 24, 1986.'], q: ['icy moon Miranda is seen in this image from Voyager 2'] },
      { s: 'nasa-miranda', sec: 'Miranda overview', claims: ['Miranda looks pieced together from mismatched parts; its fault canyons are up to 12 times as deep as the Grand Canyon.'], q: ['looks like it was pieced together from parts', 'giant fault canyons are as much as 12 times as deep as the Grand Canyon'] },
    ],
  },
  {
    id: 'nts-0080', d: 'hard', t: 'planetary', label: 'Ceres',
    prompt: 'Dawn found bright spots of salt inside a crater on this dwarf planet, the largest object in the asteroid belt. Which world is it?',
    opts: ['Vesta', 'Pluto', 'Ceres', 'Bennu'], ans: 'c',
    rat: {
      a: 'Vesta was also visited by Dawn, but it is a large asteroid, not a dwarf planet, and lacks these bright salt patches.',
      b: 'Pluto is a dwarf planet far beyond Neptune, not in the asteroid belt.',
      c: 'Correct: Ceres is the only dwarf planet in the inner solar system, and its Occator crater holds bright salt deposits.',
      d: 'Bennu is a small near-Earth asteroid, far smaller than a dwarf planet.',
    },
    img: {
      alt: 'A gray, heavily cratered surface showing one large crater with brilliant white spots clustered near its center.',
      revealedAlt: 'Occator crater on the dwarf planet Ceres, with its bright spots, imaged by NASA\'s Dawn spacecraft in 2015.',
      credit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA', sourcePage: `${LIB}/PIA19889`, license: NASA_LICENSE, licenseUrl: NASA_LICENSE_URL,
    },
    ex: 'Ceres is the largest object in the asteroid belt. Its bright crater spots are salty deposits that stand out against the darker surface.',
    f: 'Ceres\' salts are not table salt; they are minerals such as magnesium sulfate.',
    why: 'Hard: Vesta was visited by the same spacecraft; the dwarf planet and salt clues point to Ceres.',
    notes: 'Image record PIA19889 (Dawn, Occator crater). Bright spots from the image description; largest asteroid-belt object and salt deposits from NASA Ceres pages. The credit lists institutions only. Vesta (nts-0048) and Bennu (nts-0046) are distractors only.',
    ev: [
      { s: 'img-nts-0080', sec: 'PIA19889: Dawn Takes a Closer Look at Occator', claims: ['Dawn imaged Occator crater on Ceres, with its bright spots.'], q: ['shows Occator crater on Ceres, home to a collection of intriguing bright spots'] },
      { s: 'nasa-ceres', sec: 'Ceres overview', claims: ['Ceres is the largest object in the asteroid belt.'], q: ['Dwarf planet Ceres is the largest object in the asteroid belt between Mars and Jupiter'] },
      { s: 'nasa-ceres-facts', sec: 'Ceres: Facts', claims: ['Ceres\' crust has large salt deposits made of minerals such as magnesium sulfate.'], q: ['crust is rocky and dusty with large salt deposits', 'made of different minerals like magnesium sulfate'] },
    ],
  },
] satisfies NtsDraft[];

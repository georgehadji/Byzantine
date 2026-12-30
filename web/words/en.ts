// Everything the app says in English. Musical terms keep their Greek names, as English books on this music write them.
import type { Words } from './el.ts';

const signed = (moria: number) => `${moria > 0 ? '+' : '−'}${Math.abs(moria)}`;

export const en: Words = {
  page: {
    app: 'Byzantine Music', close: 'Close',
    chart: 'Chart', openSound: 'Voice and practice', openSettings: 'Settings',
    drill: 'Exercise', correct: 'Check and correct', neumes: 'Neumes',
    toStart: 'From the start', seek: 'Place in the melody', repeat: 'Repeat: ',
    back: 'Back', on: 'Forward', onePhrase: ' one phrase', listenAndAnswer: 'Listen and answer: ', answer: 'Answer',
    choose: 'Choose', modeOrPractice: 'Mode or practice', photo: 'Read a score from a photo',
    fromHere: 'Repeat from here', toHere: 'Repeat up to here',
    drone: 'Ison to sing over', droneHelp: 'Tap a note to hold it, and again to stop. Its pitch is set in “Voice and practice”.',
    voiceOrInstrument: 'Voice or instrument', speed: 'Speed', pitch: 'Pitch',
    ison: 'Ison', isonHelp: 'The drone held under the melody',
    apichima: 'Apichima before the hymn', noApichima: 'None', smallApichima: 'Short', largeApichima: 'Long',
    apichimaHelp: 'It gives the mode before the melody begins, when you play from the start. Where a mode has only one of the two, that one is heard.',
    practice: 'Practice', names: 'Note names (parallagi)', namesHelp: 'Ni, Pa, Vou under the neumes in place of the words',
    countIn: 'Count-in', countInHelp: 'Four taps before the melody starts',
    beat: 'Tap on every beat', beatHelp: 'A light tap along with the melody',
    ramp: 'From slow to full speed', rampHelp: 'The phrase repeats at 60% of the speed first, then a little faster each time',
    listenIn: 'Listen to my voice', listenInHelp: 'In “Answer” it shows whether you reached each note. It hears better with headphones. The sound is not kept and never leaves the phone.',
    listenRefused: 'The microphone was not allowed. You can allow it in the phone’s settings, under the app’s permissions.',
    settings: 'Settings', look: 'Appearance', theme: 'Colours', themePhone: 'As the phone', themeLight: 'Light', themeDark: 'Dark',
    size: 'Size of the neumes', sizeHelp: 'Two fingers on the neumes change it too',
    theory: 'Music theory', theoryHelp: 'Intervals and attractions follow the Patriarchal Music Committee of 1881-83',
    attractions: 'Attractions (elxeis)', attractionsHelp: 'Notes that lean a little towards the note beside them',
    attractionSigns: 'Signs of the attractions', attractionSignsHelp: 'A sharp or flat on every note that is attracted. The app adds them; the book does not print them. The small strokes across them count: none 2 moria, one 4, two 6, three 8.',
    qualities: 'Signs of quality', qualitiesHelp: 'Vareia, psifiston, omalon and the like: where the voice grows heavier or waves',
    version: 'Version', autoUpdate: 'Check automatically', autoUpdateHelp: 'Once a day it asks GitHub whether there is a newer version. It sends nothing of yours.',
    about: 'About the app', privacy: 'Your photos and scores stay on the phone.',
    fonts: 'The neumes are drawn with the EZ fonts of St. Anthony’s Greek Orthodox Monastery, Arizona.',
    leaveReading: '‹ Back', fromPhoto: 'From a photo', fromPhotoHelp: 'For printed scores. It reads the neumes, not the words.',
    title: 'Title', mode: 'Mode', style: 'Style of melody', nextDoubt: 'Show the next one to check', addPage: 'Add a page',
    remove: 'Delete', listen: 'Listen to it', fix: 'Correction', before: 'Previous', next: 'Next', printed: 'The printed neume',
    addAfter: 'Add after', erase: 'Remove', done: 'Done',
  },

  notes: { ni: 'Ni', pa: 'Pa', vou: 'Vou', ga: 'Ga', di: 'Di', ke: 'Ke', zo: 'Zo' },
  lowNote: (note) => `low ${note}`,
  keys: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'],
  modes: ['1st', '2nd', '3rd', '4th', 'Pl. 1st', 'Pl. 2nd', 'Grave', 'Pl. 4th'],
  modeNames: ['First Mode', 'Second Mode', 'Third Mode', 'Fourth Mode', 'Plagal First', 'Plagal Second', 'Grave Mode', 'Plagal Fourth'],
  practiceMode: 'Practice', practiceShelf: 'Practice: scales and chroai',
  styles: { sticheraric: 'sticheraric', heirmologic: 'heirmologic', papadic: 'papadic' },

  player: {
    tapOrHold: 'Tap or hold a neume', numbersAreMoria: 'The numbers are moria', redIsMoved: 'Red: moved by attraction', noneMoved: 'Without attractions',
    timeOf: (now, all) => `${now} of ${all}`,
    moved: (moria) => `, attraction ${signed(moria)} moria`,
    stretch: 'Section', phrase: 'Phrase', apichima: 'Apichima', play: 'Play', pause: 'Pause', yours: 'You: ', noSound: 'The sound could not be made.',
    sung: (off) => (Math.abs(off) <= 1 ? ', right' : `, ${Math.abs(off)} moria too ${off > 0 ? 'high' : 'low'}`),
    reached: (right, all) => `You reached ${right} of the ${all} notes`,
    common: 'Most used', rare: 'Less common',
  },

  library: {
    correct: (title) => `Correct: ${title}`, about: (title) => `About: ${title}`,
    fromPhoto: 'from a photo', drone: 'One held note, for you to sing over',
    scales: 'Scales', chroai: 'Chroai', phrases: 'One phrase in each mode', apichimata: 'Apichimata',
    hymn: (mode, style, tempo) => `${mode}, ${style}, ${tempo} beats a minute.`,
    source: 'Where it was read', page: 'p.', doubts: 'Uncertain readings', noDoubts: 'Nothing on the printed page was left uncertain.',
    unheard: 'No chanter has listened to it yet.',
  },

  formulas: {
    title: (from, to) => `From ${from} to ${to}`,
    group: (style) => `Frequent formulas: ${style}`,
    what: (mode, style) => `A formula (thesis) for ${style} melodies. ${mode}.`,
    counted: (times, scores) => `Found ${times} times, in ${scores} of the monastery’s scores from Vespers, Orthros and the Menaion.`,
    syllables: 'The syllable with an accent shows where the stress of the words falls.',
    source: 'Byzantine Music Formulae, St. Anthony’s Greek Orthodox Monastery, Arizona, 2010.',
  },

  updates: {
    version: (name) => `Version ${name}`, check: 'Check for a new version', checking: 'Looking for a new version…',
    newest: 'You have the newest version.', failed: 'No connection. Try again later.',
    found: (name, size) => `Version ${name} is available (${size} MB). Your scores and settings stay.`,
    get: 'Download and install', loading: (percent) => `Downloading… ${percent}%`,
    ready: 'Downloaded. Android asks whether to install it.', install: 'Install', waiting: 'A new version is available',
  },

  neumes: {
    whole: {
      'kentimata-oligon': 'Kentimata and oligon', 'apostrophos-syndesmos': 'Joined apostrophoi', 'synecheia-elafron': 'Continuous elafron',
      'synecheia-elafron-kentimata': 'Continuous elafron and kentimata', 'elafron-apostrophos': 'Elafron and apostrophos', stavros: 'Stavros',
    },
    parts: {
      ison: 'ison', oligon: 'oligon', petasti: 'petasti', kentimata: 'kentimata', apostrophos: 'apostrophos', elafron: 'elafron',
      chamili: 'chamili', yporroi: 'yporroi', kentima: 'kentima', ypsili: 'ypsili', above: 'above', right: 'on the right', left: 'on the left',
    },
    signs: {
      klasma: 'klasma', apli: 'apli', dipli: 'dipli', tripli: 'tripli', gorgon: 'gorgon', 'gorgon-dot-left': 'gorgon dotted on the left',
      'gorgon-dot-right': 'gorgon dotted on the right', digorgon: 'digorgon', 'digorgon-dot-left': 'digorgon dotted on the left',
      'digorgon-dot-above': 'digorgon dotted above', 'digorgon-dot-right': 'digorgon dotted on the right', trigorgon: 'trigorgon', argon: 'argon',
      vareia: 'vareia', psifiston: 'psifiston', antikenoma: 'antikenoma', omalon: 'omalon', eteron: 'eteron', diesis2: 'sharp', diesis4: 'sharp of 4 moria',
      yfesi2: 'flat', yfesi4: 'flat of 4 moria', 'yfesi-geniki': 'general flat', 'ph-ni2': 'fthora of the upper Ni',
      'ph-soft-di': 'soft chromatic fthora (Di)', 'ph-soft-pa': 'soft chromatic fthora (Ke)', 'ph-hard-di': 'hard chromatic fthora (Di)',
      'ph-hard-pa': 'hard chromatic fthora (Pa)', 'ph-enharmonic': 'enharmonic fthora', zygos: 'zygos', kliton: 'kliton', spathi: 'spathi',
    },
    martyria: (note) => `Martyria of ${note}`,
    phthora: (note) => `fthora of ${note}`,
    rest: (count) => `Rest of ${count} ${count === 1 ? 'beat' : 'beats'}`,
    with: ' with ',
  },

  explain: {
    arrived: (note) => `Confirms that the melody has reached ${note}`,
    scale: (name) => `Scale: ${name}`,
    silent: 'The voice is silent',
    move: (steps) => (!steps ? 'same note' : `${Math.abs(steps)} ${Math.abs(steps) === 1 ? 'step' : 'steps'} ${steps > 0 ? 'up' : 'down'}`),
    beats: (n, text) => (n < 1 ? `${text} of a beat` : n === 1 ? `${text} beat` : `${text} beats`), decimal: '.',
    attraction: (note, moria, where) =>
      `Attraction on ${note}, ${signed(moria)} moria: the note beside it draws it${where ? ` (Music Committee 1881-83, ${where})` : ''}`,
    accidental: (note, moria) => `${moria > 0 ? 'Sharp' : 'Flat'} on ${note}, ${signed(moria)} moria`,
    chroa: (name) => `${name}: changes the intervals around the note`,
    phthora: (scale) => `Fthora: from here the melody follows the ${scale} scale`,
    qualities: {
      vareia: 'Vareia: the note is sung with weight',
      psifiston: 'Psifiston: stronger, and dying away over the next notes',
      antikenoma: 'Antikenoma: stronger, and joined to the next note if it goes down',
      omalon: 'Omalon: the voice waves up to near the note above',
      eteron: 'Eteron: the voice waves softly and joins the next note',
      'yfesi-geniki': 'General flat: not heard yet',
    },
  },

  reading: {
    line: 'A printed line, and under it what was read', putBack: 'Put the line back', leaveOut: 'Leave the line out',
    toCheck: (doubts, misfits) => `To check: ${[
      doubts && `${doubts} uncertain ${doubts === 1 ? 'neume' : 'neumes'}`,
      misfits && `${misfits} ${misfits === 1 ? 'martyria that does not fit' : 'martyriai that do not fit'}`,
    ].filter(Boolean).join(', ')}. Tap a neume to correct it.`,
    allWell: 'All the neumes were read and the melody agrees with the martyriai. Tap a neume if you want to change it.',
    noRoom: 'The score did not fit in the phone’s storage and will be lost when the app closes.',
    reaches: (note) => `The melody reaches ${note}`,
    misfit: (note) => `But the neumes lead to ${note}: something before it was misread`,
    cut: 'It does not fit with its neighbours and is heard in a simpler form', loose: 'Near it is a sign that found no place',
    opening: 'Opening the photo…', notPicture: 'This file does not open as a picture. Try a JPEG or PNG photo.',
    looking: 'Looking for the lines…', atLine: (line, all) => `Reading line ${line} of ${all}…`,
    nothing: 'No neumes were found. The score must be printed, entirely inside the photo, straight and in good light.',
    broke: 'Reading stopped because of an error. Try again.', newTitle: (number) => `Score ${number}`,
    unplayable: 'The melody cannot be played as it was read. Correct the marked neumes first.',
    remove: 'Delete', removeSure: 'Tap again to delete',
  },
};

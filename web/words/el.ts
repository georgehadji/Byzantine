// Everything the app says in Greek. The other languages have the same shape.
import type { Kind, Origin } from '../../src/formulas.ts';
import type { Genre } from '../../src/neumes.ts';
import type { NoteName, Style } from '../../src/notes.ts';
import { COUNT, RAMP_FROM } from '../../src/turns.ts';

const beats = (n: number, text: string) => (n < 1 ? `${text} του χρόνου` : n === 1 ? `${text} χρόνος` : `${text} χρόνοι`);
const signed = (moria: number) => `${moria > 0 ? '+' : '−'}${Math.abs(moria)}`;

export const el = {
  /** The texts of index.html, by their `data-t`. */
  page: {
    app: 'Τεριρέμ', close: 'Κλείσιμο',
    chart: 'Γράφημα', openSound: 'Φωνή και εξάσκηση', openSettings: 'Ρυθμίσεις',
    drill: 'Άσκηση', correct: 'Έλεγχος και διόρθωση', neumes: 'Νεύματα',
    toStart: 'Από την αρχή', explain: 'Εξήγησε αυτό το νεύμα', signBefore: 'Προηγούμενο νεύμα', signAfter: 'Επόμενο νεύμα', playHere: 'Παίξε από εδώ', seek: 'Θέση στο μέλος', repeat: 'Επανάληψη: ',
    back: 'Πίσω', on: 'Μπροστά', onePhrase: ' μία φράση', listenAndAnswer: 'Άκουσε και απάντησε: ', answer: 'Απάντηση',
    choose: 'Διάλεξε μέλος', search: 'Αναζήτηση με τίτλο, μελοποιό ή ήχο', formulas: 'Θέσεις', clearSearch: 'Καθάρισε την αναζήτηση', modeOrPractice: 'Ήχος, εξάσκηση ή τα δικά σας', photo: 'Διάβασε παρτιτούρα από φωτογραφία',
    fromHere: 'Επανάληψη από εδώ', toHere: 'Επανάληψη ως εδώ',
    drone: 'Ισοκράτημα', droneHelp: 'Πατήστε έναν φθόγγο για να κρατηθεί, και ξανά για να σταματήσει. Το ύψος αλλάζει στο «Φωνή και εξάσκηση».',
    voiceOrInstrument: 'Φωνή ή όργανο', speed: 'Ταχύτητα', pitch: 'Ύψος',
    ison: 'Ίσον', isonHelp: 'Ο φθόγγος που κρατιέται κάτω από τη μελωδία',
    apichima: 'Απήχημα πριν από τον ύμνο', noApichima: 'Χωρίς', smallApichima: 'Μικρό', largeApichima: 'Μεγάλο',
    apichimaHelp: 'Δίνει τον ήχο πριν αρχίσει η μελωδία, όταν ακούγεται από την αρχή. Όπου ένας ήχος έχει μόνο το ένα, ακούγεται αυτό.',
    practice: 'Εξάσκηση', names: 'Παραλλαγή', namesHelp: 'Νη, Πα, Βου κάτω από τα νεύματα, στη θέση των λόγων',
    countIn: 'Μέτρημα πριν την αρχή', countInHelp: `${COUNT} χτύποι πριν ξεκινήσει η μελωδία`,
    beat: 'Χτύπος σε κάθε χρόνο', beatHelp: 'Ένας ελαφρύς χτύπος μαζί με τη μελωδία',
    ramp: 'Από αργά στο κανονικό', rampHelp: `Η φράση επαναλαμβάνεται πρώτα στο ${Math.round(RAMP_FROM * 100)}% της ταχύτητας και κάθε φορά λίγο πιο γρήγορα`,
    listenIn: 'Άκου τη φωνή μου', listenInHelp: 'Στην «Απάντηση» δείχνει αν φτάσατε κάθε φθόγγο. Με ακουστικά ακούει καλύτερα. Ο ήχος δεν κρατιέται και δεν φεύγει από το κινητό.',
    listenRefused: 'Το μικρόφωνο δεν δόθηκε. Μπορείτε να το επιτρέψετε στις ρυθμίσεις του κινητού, στις άδειες της εφαρμογής.',
    settings: 'Ρυθμίσεις', look: 'Εμφάνιση', theme: 'Χρώματα', themePhone: 'Του κινητού', themeLight: 'Φωτεινά', themeDark: 'Σκούρα',
    size: 'Μέγεθος νευμάτων', sizeHelp: 'Αλλάζει και με δύο δάχτυλα πάνω στα νεύματα',
    theory: 'Μουσική θεωρία',
    attractions: 'Έλξεις', attractionsHelp: 'Φθόγγοι που ανεβαίνουν ή κατεβαίνουν λίγο προς τον γειτονικό τους',
    attractionSigns: 'Σημάδια των έλξεων', attractionSignsHelp: 'Μια δίεση ή ύφεση σε κάθε φθόγγο που έλκεται. Τις βάζει η εφαρμογή, δεν είναι τυπωμένες στο βιβλίο. Οι μικρές γραμμές πάνω τους μετρούν: καμία 2 μόρια, μία 4, δύο 6, τρεις 8.',
    qualities: 'Ποιότητες', qualitiesHelp: 'Βαρεία, ψηφιστόν, ομαλόν και τα όμοια: πού βαραίνει ή κυματίζει η φωνή',
    version: 'Έκδοση', autoUpdate: 'Αυτόματος έλεγχος', autoUpdateHelp: 'Μία φορά την ημέρα ρωτά το GitHub αν υπάρχει νεότερη έκδοση. Δεν στέλνει τίποτε δικό σας.',
    about: 'Για την εφαρμογή', madeBy: 'Δημιουργία:', privacy: 'Οι φωτογραφίες και οι παρτιτούρες σας μένουν στο κινητό.',
    voicesMade: 'Οι φωνές και τα όργανα φτιάχνονται από την εφαρμογή με υπολογισμό. Δεν παίζονται ηχογραφήσεις.',
    fonts: 'Τα νεύματα σχεδιάζονται με τις γραμματοσειρές EZ της Ιεράς Μονής Αγίου Αντωνίου Αριζόνας. Τα λόγια είναι στοιχειοθετημένα με την GFS Didot της Εταιρείας Ελληνικών Τυπογραφικών Στοιχείων, και τα κουμπιά με τη Noto Sans.',
    leaveReading: 'Πίσω', fromPhoto: 'Από φωτογραφία', fromPhotoHelp: 'Για τυπωμένες παρτιτούρες. Η εφαρμογή διαβάζει τα νεύματα, όχι τα λόγια. Μπορεί να κάνει λάθη, γι’ αυτό ελέγξτε όσα σημειώνει.',
    title: 'Τίτλος', mode: 'Ήχος', style: 'Είδος μέλους', nextDoubt: 'Δείξε το επόμενο για έλεγχο', addPage: 'Πρόσθεσε σελίδα',
    remove: 'Διαγραφή', listen: 'Άκουσέ το', fix: 'Διόρθωση', before: 'Προηγούμενο', next: 'Επόμενο', printed: 'Το τυπωμένο νεύμα',
    addAfter: 'Νέο μετά', erase: 'Σβήσε το', done: 'Έτοιμο',
  },

  notes: { ni: 'Νη', pa: 'Πα', vou: 'Βου', ga: 'Γα', di: 'Δι', ke: 'Κε', zo: 'Ζω' } as Record<NoteName, string>,
  lowNote: (note: string) => `κάτω ${note}`,
  /** The keys of a piano from Do. */
  keys: ['Ντο', 'Ντο♯', 'Ρε', 'Μι♭', 'Μι', 'Φα', 'Φα♯', 'Σολ', 'Λα♭', 'Λα', 'Σι♭', 'Σι'],
  modes: ['Α΄', 'Β΄', 'Γ΄', 'Δ΄', 'πλ. Α΄', 'πλ. Β΄', 'Βαρύς', 'πλ. Δ΄'],
  /** Only for the search. */
  modesInFull: ['Πρώτος', 'Δεύτερος', 'Τρίτος', 'Τέταρτος', 'Πλάγιος του πρώτου', 'Πλάγιος του δευτέρου', 'Βαρύς', 'Πλάγιος του τετάρτου'],
  modeNames: ['Ήχος Α΄', 'Ήχος Β΄', 'Ήχος Γ΄', 'Ήχος Δ΄', 'Ήχος πλ. Α΄', 'Ήχος πλ. Β΄', 'Ήχος Βαρύς', 'Ήχος πλ. Δ΄'],
  practiceMode: 'Εξάσκηση', practiceShelf: 'Κλίμακες και χρόες', ownShelf: 'Αγαπημένα και πρόσφατα',
  styles: { sticheraric: 'στιχηραρικό', heirmologic: 'ειρμολογικό', papadic: 'παπαδικό' } as Record<Style, string>,

  player: {
    tapOne: 'Πατήστε ένα νεύμα', numbersAreMoria: 'Αριθμοί: μόρια', hollowIsMoved: 'Κούφιο: με έλξη', noneMoved: 'Χωρίς έλξεις',
    chartOf: (low: string, high: string) => `Γράφημα του μέλους, από ${low} έως ${high}. Η θέση στο μέλος αλλάζει με τη γραμμή του χρόνου.`,
    timeOf: (now: string, all: string) => `${now} από ${all}`,
    moved: (moria: number) => `, έλξη ${signed(moria)} μόρια`,
    stretch: 'Τμήμα', phrase: 'Φράση', apichima: 'Απήχημα', play: 'Αναπαραγωγή', pause: 'Παύση', yours: 'Εσείς: ', noSound: 'Δεν ακούστηκε. Δοκιμάστε ξανά.',
    /** How far the singer is from the note, in μόρια. */
    sung: (off: number) => (Math.abs(off) <= 1 ? ', σωστά' : `, ${Math.abs(off)} μόρια ${off > 0 ? 'ψηλά' : 'χαμηλά'}`),
    reached: (right: number, all: number) => `Φτάσατε ${right} από τους ${all} φθόγγους`,
    common: 'Τα συχνότερα', rare: 'Σπανιότερα',
  },

  library: {
    found: (count: number) => (count === 1 ? 'Ένα μέλος' : `${count} μέλη`), nothing: 'Δεν βρέθηκε τίποτε. Δοκιμάστε λιγότερα γράμματα, ή μόνο τον μελοποιό ή τον ήχο.',
    favourites: 'Αγαπημένα', noFavourites: 'Πατήστε το αστέρι δίπλα σε ένα μέλος για να μείνει εδώ.', recent: 'Τα τελευταία που ανοίξατε', favourite: (title: string) => `Αγαπημένο: ${title}`,
    correct: (title: string) => `Διόρθωση: ${title}`, about: (title: string) => `Πληροφορίες: ${title}`,
    fromPhoto: 'από φωτογραφία', drone: 'Ένας φθόγγος που κρατιέται, για να ψάλλετε επάνω του',
    photos: 'Από φωτογραφίες σας',
    genres: {
      psalms: 'Κεκραγάρια και ψαλμοί του εσπερινού', stichera: 'Στιχηρά, δογματικά, δοξαστικά και εωθινά', troparia: 'Απολυτίκια, θεοτοκία και καθίσματα',
      katavasies: 'Καταβασίες', doxologies: 'Δοξολογίες', liturgy: 'Θεία Λειτουργία',
    } as Record<Genre, string>,
    scales: 'Κλίμακες', chroai: 'Χρόες', phrases: 'Μία φράση σε κάθε ήχο', apichimata: 'Απηχήματα',
    hymn: (mode: string, style: string, tempo: number) => `${mode}, ${style}, ${tempo} χρόνοι το λεπτό.`,
    source: 'Από πού διαβάστηκε', page: 'σ.', doubts: 'Αμφίβολα σημεία', noDoubts: 'Κανένα σημείο της τυπωμένης σελίδας δεν έμεινε αμφίβολο.',
    unheard: 'Δεν το έχει ακούσει ακόμη ψάλτης.',
  },

  formulas: {
    all: (count: number) => `${count} φράσεις, κατά ήχο και μέλος`,
    found: (count: number) => `${count} θέσεις, οι συχνότερες πρώτες`,
    endingOn: (note: string) => `Καταλήγουν σε ${note}`,
    times: (count: number) => (count === 1 ? '1 φορά' : count ? `${count} φορές` : 'από τον κατάλογο'),
    one: (kind: string) => `θέση, ${kind.toLowerCase()}`,
    kinds: {
      syntomon: 'Σύντομο', heirmologic: 'Ειρμολογικό', 'slow-heirmologic': 'Αργό ειρμολογικό', sticheraric: 'Στιχηραρικό', papadic: 'Παπαδικό',
    } as Record<Kind, string>,
    fromTo: (from: string, to: string) => `Από ${from} σε ${to}`,
    what: (mode: string, kind: string) => `Θέση. ${mode}. Μέλος: ${kind.toLowerCase()}.`,
    counted: (times: number, pieces: number) => (!times ? 'Είναι από τον κατάλογο. Δεν βρέθηκε στα μέλη που μετρήθηκαν.' :
      `Βρέθηκε ${times === 1 ? 'μία φορά' : `${times} φορές`}, ${pieces === 1 ? 'μέσα σε ένα μέλος' : `σε ${pieces} μέλη`} από όσα μετρήθηκαν.`),
    syllables: 'Η συλλαβή με τόνο δείχνει πού πέφτει ο τόνος των λόγων.',
    withPhthora: 'Με φθορά ή χρόα',
    leads: 'Έχει φθορά ή χρόα, που αλλάζει την κλίμακα.',
    from: {
      lists: 'Byzantine Music Formulae, Ιερά Μονή Αγίου Αντωνίου, Αριζόνα, 2010. Μετρήθηκε στις παρτιτούρες της Μονής και στα βιβλία Μέγας Εσπερινός και Θεία Λειτουργία του Δ. Παπαδόπουλου, Κιλκίς 2020.',
      books: 'Βρέθηκε από την εφαρμογή στα μέλη των βιβλίων Μέγας Εσπερινός και Θεία Λειτουργία του Δ. Παπαδόπουλου, Κιλκίς 2020. Δεν είναι από έτοιμο κατάλογο θέσεων.',
      both: 'Byzantine Music Formulae, Ιερά Μονή Αγίου Αντωνίου, Αριζόνα, ή βρέθηκε από την εφαρμογή στα βιβλία Μέγας Εσπερινός και Θεία Λειτουργία του Δ. Παπαδόπουλου, Κιλκίς 2020. Μετρήθηκε στα παλιά μέλη που ονομάζουν οι παπαδικοί κατάλογοι, στις παρτιτούρες της Μονής και στα βιβλία.',
    } as Record<Origin, string>,
  },

  updates: {
    version: (name: string) => `Έκδοση ${name}`, check: 'Έλεγχος για νέα έκδοση', checking: 'Ψάχνω για νέα έκδοση…',
    newest: 'Έχετε την τελευταία έκδοση.', failed: 'Δεν βρέθηκε σύνδεση. Δοκιμάστε ξανά αργότερα.',
    found: (name: string, size: string) => `Υπάρχει η έκδοση ${name} (${size} MB). Οι παρτιτούρες και οι ρυθμίσεις σας μένουν.`,
    get: 'Λήψη και εγκατάσταση', loading: (percent: number) => `Κατεβαίνει… ${percent}%`,
    ready: 'Κατέβηκε. Το Android ρωτά αν θα εγκατασταθεί.', install: 'Εγκατάσταση', waiting: 'Υπάρχει νέα έκδοση',
  },

  neumes: {
    whole: {
      'kentimata-oligon': 'Κεντήματα και ολίγον', 'apostrophos-syndesmos': 'Σύνδεσμος αποστρόφων', 'synecheia-elafron': 'Συνεχές ελαφρόν',
      'synecheia-elafron-kentimata': 'Συνεχές ελαφρόν και κεντήματα', 'elafron-apostrophos': 'Ελαφρόν και απόστροφος', stavros: 'Σταυρός',
    } as Record<string, string>,
    parts: {
      ison: 'ίσον', oligon: 'ολίγον', petasti: 'πεταστή', kentimata: 'κεντήματα', apostrophos: 'απόστροφος', elafron: 'ελαφρόν',
      chamili: 'χαμηλή', yporroi: 'υπορροή', kentima: 'κέντημα', ypsili: 'υψηλή', above: 'επάνω', right: 'δεξιά', left: 'αριστερά',
    } as Record<string, string>,
    signs: {
      klasma: 'κλάσμα', apli: 'απλή', dipli: 'διπλή', tripli: 'τριπλή', gorgon: 'γοργόν', 'gorgon-dot-left': 'γοργόν παρεστιγμένο αριστερά',
      'gorgon-dot-right': 'γοργόν παρεστιγμένο δεξιά', digorgon: 'δίγοργον', 'digorgon-dot-left': 'δίγοργον παρεστιγμένο αριστερά',
      'digorgon-dot-above': 'δίγοργον παρεστιγμένο επάνω', 'digorgon-dot-right': 'δίγοργον παρεστιγμένο δεξιά', trigorgon: 'τρίγοργον', argon: 'αργόν',
      vareia: 'βαρεία', psifiston: 'ψηφιστόν', antikenoma: 'αντικένωμα', omalon: 'ομαλόν', eteron: 'έτερον',
      'yfesi-geniki': 'γενική ύφεση', 'ph-ni2': 'φθορά του άνω Νη',
      'ph-soft-di': 'φθορά μαλακού χρωματικού (Δι)', 'ph-soft-pa': 'φθορά μαλακού χρωματικού (Κε)', 'ph-hard-di': 'φθορά σκληρού χρωματικού (Δι)',
      'ph-hard-pa': 'φθορά σκληρού χρωματικού (Πα)', 'ph-enharmonic': 'εναρμόνια φθορά', 'drone-melody': 'ισοκράτημα μαζί με το μέλος',
    } as Record<string, string>,
    martyria: (note: string) => `Μαρτυρία του ${note}`,
    phthora: (note: string) => `φθορά του ${note}`,
    accidental: (moria: number) => `${moria > 0 ? 'δίεση' : 'ύφεση'}${Math.abs(moria) > 2 ? ` ${Math.abs(moria)} μορίων` : ''}`,
    drone: (note: string) => `ισοκράτημα στον ${note}`,
    rest: (count: number) => `Παύση ${count} ${count === 1 ? 'χρόνου' : 'χρόνων'}`,
    with: ' με ',
  },

  explain: {
    arrived: (note: string) => `Βεβαιώνει ότι η μελωδία έφτασε στον ${note}`,
    scale: (name: string) => `Κλίμακα: ${name}`,
    silent: 'Η φωνή σωπαίνει',
    move: (steps: number) => (!steps ? 'ίδια φωνή' : `${Math.abs(steps)} ${Math.abs(steps) === 1 ? 'φωνή' : 'φωνές'} ${steps > 0 ? 'πάνω' : 'κάτω'}`),
    beats, decimal: ',',
    attraction: (note: string, moria: number, where?: string) =>
      `Έλξη στον ${note}, ${signed(moria)} μόρια: τον τραβά ο γειτονικός φθόγγος${where ? ` (${where})` : ''}`,
    accidental: (note: string, moria: number) => `${moria > 0 ? 'Δίεση' : 'Ύφεση'} στον ${note}, ${signed(moria)} μόρια`,
    chroa: (name: string) => `${name}: αλλάζει τα διαστήματα γύρω από τον φθόγγο`,
    phthora: (scale: string) => `Φθορά: από εδώ η μελωδία ακολουθεί την κλίμακα «${scale}»`,
    /** What each sign of quality does in this app; see `qualities` in src/theories/. */
    qualities: {
      vareia: 'Βαρεία: ο φθόγγος τραγουδιέται με βάρος',
      psifiston: 'Ψηφιστόν: πιο δυνατά, και σβήνει στους επόμενους',
      antikenoma: 'Αντικένωμα: πιο δυνατά, και δένει με τον επόμενο που κατεβαίνει',
      omalon: 'Ομαλόν: η φωνή κυματίζει ως κοντά στον επάνω φθόγγο',
      eteron: 'Έτερον: η φωνή κυματίζει μαλακά και δένει με τον επόμενο',
      'yfesi-geniki': 'Γενική ύφεση: δεν ακούγεται ακόμη',
    } as Record<string, string>,
  },

  reading: {
    line: (number: number, neumes: number) => `Γραμμή ${number}, ${neumes} νεύματα: το τυπωμένο και από κάτω όσα διαβάστηκαν. Ανοίγει τη διόρθωση`, putBack: 'Βάλε ξανά τη γραμμή', leaveOut: 'Βγάλε τη γραμμή',
    toCheck: (doubts: number, misfits: number) => `Για έλεγχο: ${[
      doubts && `${doubts} ${doubts === 1 ? 'αβέβαιο νεύμα' : 'αβέβαια νεύματα'}`,
      misfits && `${misfits} ${misfits === 1 ? 'μαρτυρία που δεν βγαίνει' : 'μαρτυρίες που δεν βγαίνουν'}`,
    ].filter(Boolean).join(', ')}. Πατήστε ένα νεύμα για να το διορθώσετε.`,
    allWell: 'Όλα τα νεύματα διαβάστηκαν και η μελωδία συμφωνεί με τις μαρτυρίες. Πατήστε ένα νεύμα αν θέλετε να το αλλάξετε.',
    noRoom: 'Η παρτιτούρα δεν χώρεσε στη μνήμη του κινητού και θα χαθεί όταν κλείσει η εφαρμογή.',
    reaches: (note: string) => `Η μελωδία φτάνει στον ${note}`,
    misfit: (note: string) => `Τα νεύματα όμως οδηγούν στον ${note}: κάτι πριν από αυτήν διαβάστηκε λάθος`,
    cut: 'Δεν ταιριάζει με τα διπλανά του και ακούγεται απλούστερο', loose: 'Κοντά του υπάρχει και σημάδι που δεν μπήκε κάπου',
    opening: 'Ανοίγω τη φωτογραφία…', notPicture: 'Αυτό το αρχείο δεν ανοίγει ως εικόνα. Δοκιμάστε μια φωτογραφία JPEG ή PNG.',
    looking: 'Ψάχνω τις γραμμές…', atLine: (line: number, all: number) => `Διαβάζω τη γραμμή ${line} από ${all}…`,
    nothing: 'Δεν βρέθηκαν νεύματα. Η παρτιτούρα πρέπει να είναι τυπωμένη, ολόκληρη μέσα στη φωτογραφία, ίσια και με καλό φως.',
    broke: 'Η ανάγνωση σταμάτησε από ένα σφάλμα. Δοκιμάστε ξανά.', newTitle: (number: number) => `Παρτιτούρα ${number}`,
    unplayable: 'Η μελωδία δεν μπορεί να παιχτεί όπως διαβάστηκε. Διορθώστε πρώτα τα σημειωμένα νεύματα.',
    remove: 'Διαγραφή', removeSure: 'Πατήστε ξανά για διαγραφή',
  },
};
export type Words = typeof el;

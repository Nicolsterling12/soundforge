// MusicallyPerfection Data, Instruments, Music Theory, Presets, Lessons & Help Content

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function noteToFreq(noteStr) {
  const match = String(noteStr).match(/^([A-G]#?)(-?\d)$/);
  if (!match) return 261.63;
  const [, name, octStr] = match;
  const oct = parseInt(octStr, 10);
  const semitone = NOTE_NAMES.indexOf(name);
  const midi = (oct + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const SCALES = {
  major: { label: 'Major', intervals: [0, 2, 4, 5, 7, 9, 11] },
  minor: { label: 'Natural Minor', intervals: [0, 2, 3, 5, 7, 8, 10] },
  pentatonic_minor: { label: 'Pentatonic Minor', intervals: [0, 3, 5, 7, 10] },
  pentatonic_major: { label: 'Pentatonic Major', intervals: [0, 2, 4, 7, 9] },
  blues: { label: 'Blues', intervals: [0, 3, 5, 6, 7, 10] },
};

const KEY_SIGNATURES = {
  C_minor: { root: 'C', scale: 'minor', label: 'C Minor', chords: 'Cm – Ab – Eb – Bb' },
  C_major: { root: 'C', scale: 'major', label: 'C Major', chords: 'C – G – Am – F' },
  A_minor: { root: 'A', scale: 'minor', label: 'A Minor', chords: 'Am – F – C – G' },
  G_major: { root: 'G', scale: 'major', label: 'G Major', chords: 'G – D – Em – C' },
  F_minor: { root: 'F', scale: 'minor', label: 'F Minor', chords: 'Fm – Db – Ab – Eb' },
  D_minor: { root: 'D', scale: 'minor', label: 'D Minor', chords: 'Dm – Bb – F – C' },
  E_minor: { root: 'E', scale: 'minor', label: 'E Minor', chords: 'Em – C – G – D' },
};

function getScaleNoteNames(root, scaleKey) {
  const rootIdx = NOTE_NAMES.indexOf(root);
  const intervals = SCALES[scaleKey]?.intervals || SCALES.minor.intervals;
  return intervals.map((semi) => NOTE_NAMES[(rootIdx + semi) % 12]);
}

function getDiatonicChords(root, scaleKey) {
  const rootIdx = NOTE_NAMES.indexOf(root);
  const isMinor = scaleKey === 'minor' || scaleKey === 'pentatonic_minor' || scaleKey === 'blues';
  const baseIntervals = isMinor ? SCALES.minor.intervals : SCALES.major.intervals;
  const qualities = isMinor
    ? ['m', 'dim', '', 'm', 'm', '', '']
    : ['', 'm', 'm', '', '', 'm', 'dim'];
  const romans = isMinor
    ? ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']
    : ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];

  return baseIntervals.map((step, deg) => {
    const chordRootIdx = (rootIdx + step) % 12;
    const thirdStep = baseIntervals[(deg + 2) % 7] + (deg + 2 >= 7 ? 12 : 0);
    const fifthStep = baseIntervals[(deg + 4) % 7] + (deg + 4 >= 7 ? 12 : 0);
    const rootMidi = 60 + step; // around C4
    const thirdMidi = 60 + thirdStep;
    const fifthMidi = 60 + fifthStep;
    return {
      roman: romans[deg],
      name: NOTE_NAMES[chordRootIdx] + qualities[deg],
      notes: [midiToNote(rootMidi), midiToNote(thirdMidi), midiToNote(fifthMidi)],
    };
  });
}

function midiToNote(midi) {
  const name = NOTE_NAMES[midi % 12];
  const oct = Math.floor(midi / 12) - 1;
  return `${name}${oct}`;
}

const INSTRUMENTS = [
  // Drums & Percussion (6)
  {
    id: 'kick', name: 'Kick Drum', category: 'drums', catLabel: 'Drums', color: '#f59e0b',
    defaultVol: 0.95, pitched: false, padKey: '1', freqRange: [1, 18], freqLabel: '40–120 Hz (Sub / Punch)',
    role: 'Anchors the heartbeat and low-end groove of your track. Sidechain bass slightly to let it cut through.'
  },
  {
    id: 'snare', name: 'Snare Drum', category: 'drums', catLabel: 'Drums', color: '#f97316',
    defaultVol: 0.85, pitched: false, padKey: '2', freqRange: [18, 65], freqLabel: '180 Hz–5 kHz (Snap & Body)',
    role: 'Drives the backbeat (usually on beats 2 and 4). Defines how energetic or laid-back the song feels.'
  },
  {
    id: 'clap', name: 'Hand Clap', category: 'drums', catLabel: 'Drums', color: '#fb7185',
    defaultVol: 0.72, pitched: false, padKey: '3', freqRange: [30, 72], freqLabel: '800 Hz–6 kHz (Crack)',
    role: 'Adds human width and excitement to snares or replaces them in House, Pop, and Trap beats.'
  },
  {
    id: 'hihat', name: 'Hi-Hat (Closed)', category: 'drums', catLabel: 'Drums', color: '#facc15',
    defaultVol: 0.58, pitched: false, padKey: '4', freqRange: [68, 98], freqLabel: '6–14 kHz (Crisp Air)',
    role: 'Provides rhythmic momentum and subdivision—eighth notes for chill, fast triplet rolls for Trap.'
  },
  {
    id: 'openhat', name: 'Hi-Hat (Open)', category: 'drums', catLabel: 'Drums', color: '#fde047',
    defaultVol: 0.45, pitched: false, padKey: '5', freqRange: [60, 98], freqLabel: '4–15 kHz (Sizzle)',
    role: 'Creates lift on off-beats and transitions. Great right before a beat drop or chorus.'
  },
  {
    id: 'perc', name: 'Rim / Conga', category: 'drums', catLabel: 'Perc', color: '#fb923c',
    defaultVol: 0.65, pitched: true, defaultNote: 'G3', padKey: '6', freqRange: [24, 58], freqLabel: '220 Hz–2.5 kHz (Woody)',
    role: 'Brings syncopated bounce to Afrobeats, Reggaeton, and Lo-Fi rhythms.'
  },

  // Bass (2)
  {
    id: 'sub808', name: '808 Sub Bass', category: 'bass', catLabel: 'Bass', color: '#ef4444',
    defaultVol: 0.85, pitched: true, defaultNote: 'C2', padKey: '7', freqRange: [2, 22], freqLabel: '35–180 Hz (Deep Sub)',
    role: 'Carries both rhythm and harmony in Hip-Hop, Trap, and R&B. Keep notes sparse so it breathes.'
  },
  {
    id: 'synthbass', name: 'Synth Bass', category: 'bass', catLabel: 'Bass', color: '#ec4899',
    defaultVol: 0.72, pitched: true, defaultNote: 'C2', padKey: '8', freqRange: [6, 36], freqLabel: '60–700 Hz (Warm Bite)',
    role: 'Punchy, melodic bassline ideal for House, Synthwave, Funk, and Pop grooves.'
  },

  // Keys & Strings (4)
  {
    id: 'epiano', name: 'Electric Piano', category: 'keys', catLabel: 'Keys', color: '#8b5cf6',
    defaultVol: 0.62, pitched: true, defaultNote: 'C4', freqRange: [28, 70], freqLabel: '250 Hz–4 kHz (Mellow)',
    role: 'Warm Rhodes-style chords that fill the midrange without harshness. Essential for Lo-Fi and R&B.'
  },
  {
    id: 'piano', name: 'Grand Keys', category: 'keys', catLabel: 'Keys', color: '#a78bfa',
    defaultVol: 0.60, pitched: true, defaultNote: 'G4', freqRange: [22, 78], freqLabel: '180 Hz–6 kHz (Balanced)',
    role: 'Classic harmonic foundation for melodies, emotional intros, and Pop/Ballad chord progressions.'
  },
  {
    id: 'guitar', name: 'Pluck Guitar', category: 'keys', catLabel: 'Strings', color: '#06b6d4',
    defaultVol: 0.60, pitched: true, defaultNote: 'E4', freqRange: [26, 75], freqLabel: '220 Hz–5 kHz (Sparkle)',
    role: 'Crisp plucked counter-melodies and arpeggios. Adds groove in Afrobeats, Indie, and Tropical Pop.'
  },
  {
    id: 'pad', name: 'Warm Pad', category: 'keys', catLabel: 'Synth', color: '#3b82f6',
    defaultVol: 0.48, pitched: true, defaultNote: 'C3', freqRange: [20, 62], freqLabel: '200 Hz–3 kHz (Atmosphere)',
    role: 'Lush sustained chords that glue instruments together and paint the emotional mood.'
  },

  // Leads & World (2)
  {
    id: 'lead', name: 'Synth Lead', category: 'leads', catLabel: 'Lead', color: '#10b981',
    defaultVol: 0.50, pitched: true, defaultNote: 'C5', padKey: '', freqRange: [44, 88], freqLabel: '600 Hz–8 kHz (Hook)',
    role: 'Plays the catchy melodic hook that listeners hum after the song ends.'
  },
  {
    id: 'marimba', name: 'Marimba / Bell', category: 'leads', catLabel: 'World', color: '#14b8a6',
    defaultVol: 0.58, pitched: true, defaultNote: 'G4', freqRange: [38, 84], freqLabel: '450 Hz–7 kHz (Playful)',
    role: 'Woody tuned mallet accents that add organic texture and memorable top-line motifs.'
  },
];

const MELODIC_NOTE_OPTIONS = [
  'C2', 'D2', 'D#2', 'E2', 'F2', 'G2', 'G#2', 'A2', 'A#2', 'B2',
  'C3', 'D3', 'D#3', 'E3', 'F3', 'G3', 'G#3', 'A3', 'A#3', 'B3',
  'C4', 'D4', 'D#4', 'E4', 'F4', 'G4', 'G#4', 'A4', 'A#4', 'B4',
  'C5', 'D5', 'D#5', 'E5', 'G5'
];

function createEmptyGrid() {
  const grid = {};
  INSTRUMENTS.forEach((inst) => {
    grid[inst.id] = new Array(32).fill(false);
  });
  return grid;
}

function fillSteps(indices16, bar2Indices) {
  const arr = new Array(32).fill(false);
  indices16.forEach((i) => { if (i >= 0 && i < 16) arr[i] = true; });
  const b2 = bar2Indices || indices16;
  b2.forEach((i) => { if (i >= 0 && i < 16) arr[16 + i] = true; });
  return arr;
}

const BEAT_PRESETS = {
  afrobeats: {
    name: 'Afrobeats Bounce', bpm: 108, swing: 16, key: 'C_minor',
    notes: { perc: 'G3', sub808: 'C2', synthbass: 'G2', epiano: 'D#4', guitar: 'G4', pad: 'C3', marimba: 'C5' },
    grid: {
      kick: fillSteps([0, 6, 8, 14], [0, 6, 10, 14]),
      snare: fillSteps([3, 11], [3, 11, 14]),
      clap: fillSteps([4, 12]),
      hihat: fillSteps([0, 2, 4, 6, 8, 10, 12, 14], [0, 2, 4, 6, 8, 10, 12, 14, 15]),
      openhat: fillSteps([7, 15]),
      perc: fillSteps([2, 5, 10, 13], [2, 6, 9, 13, 15]),
      sub808: fillSteps([0, 10], [0, 6, 12]),
      epiano: fillSteps([0, 8]),
      guitar: fillSteps([0, 3, 6, 10, 12], [0, 3, 6, 9, 12, 14]),
      marimba: fillSteps([2, 7, 14], [2, 7, 11, 14]),
      pad: fillSteps([0]),
    }
  },
  lofi: {
    name: 'Lo-Fi Chill', bpm: 84, swing: 26, key: 'D_minor',
    notes: { perc: 'A3', sub808: 'D2', epiano: 'F4', piano: 'A4', guitar: 'D4', pad: 'D3', marimba: 'C5' },
    grid: {
      kick: fillSteps([0, 7, 10], [0, 7, 10, 15]),
      snare: fillSteps([4, 12]),
      hihat: fillSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      openhat: fillSteps([14]),
      perc: fillSteps([6, 15], [3, 14]),
      sub808: fillSteps([0, 10], [0, 8]),
      epiano: fillSteps([0, 8], [0, 6, 12]),
      piano: fillSteps([2, 11], [2, 9, 14]),
      pad: fillSteps([0]),
    }
  },
  trap: {
    name: 'Trap / Hip-Hop', bpm: 140, swing: 6, key: 'F_minor',
    notes: { perc: 'C4', sub808: 'F2', piano: 'C4', lead: 'G#4', pad: 'F3' },
    grid: {
      kick: fillSteps([0, 7, 10], [0, 3, 10, 14]),
      snare: fillSteps([8]),
      clap: fillSteps([8], [8, 15]),
      hihat: fillSteps([0, 2, 4, 6, 8, 10, 12, 13, 14, 15], [0, 1, 2, 4, 6, 8, 10, 11, 12, 14, 15]),
      openhat: fillSteps([4, 12]),
      sub808: fillSteps([0, 7, 10], [0, 6, 10]),
      piano: fillSteps([0, 3, 6, 12], [0, 3, 6, 9, 12]),
      lead: fillSteps([2, 10], [2, 8, 14]),
      pad: fillSteps([0]),
    }
  },
  boombap: {
    name: 'Boom Bap Classic', bpm: 92, swing: 22, key: 'A_minor',
    notes: { perc: 'E3', sub808: 'A2', epiano: 'C4', piano: 'E4', pad: 'A3' },
    grid: {
      kick: fillSteps([0, 3, 8, 10], [0, 7, 8, 10, 14]),
      snare: fillSteps([4, 12]),
      clap: fillSteps([12]),
      hihat: fillSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      openhat: fillSteps([10]),
      sub808: fillSteps([0, 8, 10], [0, 6, 12]),
      epiano: fillSteps([0, 6, 12], [0, 6, 10]),
      piano: fillSteps([4, 14]),
    }
  },
  house: {
    name: 'House / Dance', bpm: 124, swing: 10, key: 'C_minor',
    notes: { synthbass: 'C2', epiano: 'G3', lead: 'D#5', pad: 'C3', perc: 'G3' },
    grid: {
      kick: fillSteps([0, 4, 8, 12]),
      clap: fillSteps([4, 12]),
      hihat: fillSteps([2, 6, 10, 14]),
      openhat: fillSteps([2, 6, 10, 14]),
      perc: fillSteps([3, 7, 11, 15], [3, 6, 11, 14]),
      synthbass: fillSteps([0, 3, 6, 8, 11, 14]),
      epiano: fillSteps([0, 3, 6, 10, 12]),
      pad: fillSteps([0, 8]),
      lead: fillSteps([0, 6, 12], [0, 6, 10, 14]),
    }
  },
  synthwave: {
    name: 'Retro Synthwave', bpm: 112, swing: 0, key: 'E_minor',
    notes: { synthbass: 'E2', pad: 'E3', lead: 'B4', guitar: 'G4' },
    grid: {
      kick: fillSteps([0, 4, 8, 12]),
      snare: fillSteps([4, 12]),
      hihat: fillSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      openhat: fillSteps([14]),
      synthbass: fillSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      pad: fillSteps([0]),
      guitar: fillSteps([0, 3, 6, 8, 11, 14]),
      lead: fillSteps([0, 4, 10, 12], [0, 6, 8, 14]),
    }
  },
  reggaeton: {
    name: 'Reggaeton Dembow', bpm: 96, swing: 8, key: 'G_major',
    notes: { perc: 'D4', sub808: 'G2', guitar: 'B3', marimba: 'D5' },
    grid: {
      kick: fillSteps([0, 4, 8, 12]),
      snare: fillSteps([3, 6, 11, 14]),
      hihat: fillSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      perc: fillSteps([3, 6, 11, 14]),
      sub808: fillSteps([0, 6, 8, 14]),
      guitar: fillSteps([0, 3, 8, 11]),
      marimba: fillSteps([2, 6, 10, 14], [2, 5, 10, 13]),
    }
  },
  empty: {
    name: 'Empty Canvas', bpm: 100, swing: 0, key: 'C_minor', notes: {}, grid: {}
  }
};

// ==================== TEACH ME DATA ====================
const RHYTHM_LESSONS = [
  {
    id: 'house', name: 'Four-on-the-Floor', genre: 'House / Pop / Disco', bpm: 124,
    desc: 'Kick hits every single beat (1, 5, 9, 13). Claps lock on 2 & 4 while open hats lift the off-beats.',
    kick: [0, 4, 8, 12], snare: [4, 12], hihat: [2, 6, 10, 14]
  },
  {
    id: 'boombap', name: 'Boom Bap Swing', genre: '90s Hip-Hop', bpm: 92,
    desc: 'Head-nodding kick syncopation around a solid backbeat snare. Swing adds human pocket.',
    kick: [0, 3, 8, 10], snare: [4, 12], hihat: [0, 2, 4, 6, 8, 10, 12, 14]
  },
  {
    id: 'reggaeton', name: 'Dembow Groove', genre: 'Reggaeton / Latin Pop', bpm: 96,
    desc: 'The unmistakable "boom-ch-boom-chick" created by snare hits on the dotted off-beats (3, 6, 11, 14).',
    kick: [0, 4, 8, 12], snare: [3, 6, 11, 14], hihat: [0, 2, 4, 6, 8, 10, 12, 14]
  },
  {
    id: 'trap', name: 'Half-Time Trap', genre: 'Trap / Modern Rap', bpm: 140,
    desc: 'Snare drops once per bar on beat 3 (step 9) making fast BPM feel heavy, while hats sizzle rapidly.',
    kick: [0, 7, 10], snare: [8], hihat: [0, 2, 4, 6, 8, 10, 12, 13, 14, 15]
  },
  {
    id: 'afrobeats', name: 'Afrobeats Pulse', genre: 'Afrobeats / Dancehall', bpm: 108,
    desc: 'Syncopated kicks and off-beat snares invite movement—leave space so guitars and marimba shine.',
    kick: [0, 6, 8, 14], snare: [3, 11], hihat: [0, 2, 4, 6, 8, 10, 12, 14]
  }
];

const SONGWRITING_LESSONS = [
  {
    tag: 'Structure', tagClass: 'tag-cyan', title: 'The Classic Hit Blueprint',
    points: [
      'Intro (4–8 bars): Set mood & key without giving away the hook.',
      'Verse 1: Paint the story, scene, and specific sensory details.',
      'Chorus (Hook): Shortest, catchiest lines summarizing the main emotion.',
      'Verse 2: Raise the stakes or move the story forward.',
      'Bridge: Flip the melody, rhythm, or perspective before the final Chorus!'
    ]
  },
  {
    tag: 'Rhyme Schemes', tagClass: 'tag-violet', title: 'AABB vs ABAB vs Slant Rhymes',
    points: [
      'AABB (Couplets): Punchy and energetic—great for Rap and anthems.',
      'ABAB (Alternating): Smooth storytelling flow for Pop, Indie, and Country.',
      'ABCB: Only lines 2 & 4 rhyme—sounds conversational and modern.',
      'Slant rhymes (home/alone, time/mind) feel way fresher than forced rhymes!'
    ]
  },
  {
    tag: 'Hooks & Flow', tagClass: 'tag-amber', title: 'Writing Sticky Choruses',
    points: [
      'Repeat your song title on the strongest downbeat of the Chorus.',
      'Use open vowel sounds (ah, oh, ay, ee) on high held notes.',
      'Keep syllable counts symmetrical between paired lines for effortless flow.',
      'Contrast verse rhythm (chatty, busy) with chorus rhythm (spacious, bold).'
    ]
  },
  {
    tag: 'Chords', tagClass: 'tag-emerald', title: '4 Chord Progressions That Always Work',
    points: [
      'I – V – vi – IV (C–G–Am–F): Uplifting Pop anthem magic.',
      'vi – IV – I – V (Am–F–C–G): Emotional yet hopeful.',
      'i – VI – III – VII (Cm–Ab–Eb–Bb): Cinematic, moody, Trap & EDM.',
      'ii – V – I (Dm7–G7–Cmaj7): Smooth Lo-Fi, Jazz, and R&B resolve.'
    ]
  }
];

const QUIZ_QUESTIONS = [
  {
    q: 'Listen to this triad. Does it sound Major (bright/happy) or Minor (moody/sad)?',
    sound: { type: 'chord', notes: ['C4', 'E4', 'G4'] },
    options: ['Major Chord (Bright)', 'Minor Chord (Moody)', 'Diminished (Tense)', 'Drum Roll'],
    answer: 0,
    explain: 'C–E–G is a C Major triad! The 4 semitones between C and E give it that bright, uplifting feel.'
  },
  {
    q: 'Listen closely to this second chord. Which mood/type is it?',
    sound: { type: 'chord', notes: ['A3', 'C4', 'E4'] },
    options: ['Major Chord (Bright)', 'Minor Chord (Emotional)', 'Single Bass Note', 'White Noise'],
    answer: 1,
    explain: 'A–C–E is A Minor. Lowering the middle note (3rd) by just one semitone completely changes the emotion!'
  },
  {
    q: 'In a typical 4/4 Pop, Rock, or Hip-Hop beat, which beats does the Snare drum usually emphasize?',
    sound: { type: 'beat', pattern: 'boombap' },
    options: ['Beats 1 and 3', 'Beats 2 and 4 (Backbeat)', 'Every single 16th note', 'Only the last beat'],
    answer: 1,
    explain: 'Beats 2 and 4 are called the "backbeat"—they create the classic head-nod feel across modern music.'
  },
  {
    q: 'Which two elements share the lowest frequencies and need space so they don’t clash?',
    sound: { type: 'inst', id: 'sub808' },
    options: ['Hi-Hat and Marimba', 'Kick Drum and 808 / Bass', 'Clap and Synth Lead', 'Guitar and Open Hat'],
    answer: 1,
    explain: 'Kick and Bass both live between ~40–120 Hz. Placing them thoughtfully or balancing volumes keeps your mix punchy.'
  },
  {
    q: 'What does increasing the "Swing" slider in the Beat Maker do?',
    sound: null,
    options: [
      'Changes the song key to Minor',
      'Delays every off-beat 16th note slightly for a looser, groovy pocket',
      'Adds distortion to the master volume',
      'Doubles the length of the song'
    ],
    answer: 1,
    explain: 'Swing shifts alternating steps slightly behind the rigid grid, giving Lo-Fi, Hip-Hop, and House beats human bounce!'
  }
];

// ==================== HELP ME DATA ====================
const SONG_DOCTOR_ITEMS = [
  {
    id: 'crowded', symptom: '😵 My beat sounds too crowded',
    title: 'Declutter Your Arrangement (Rule of 3)',
    tips: [
      'Mute tracks until only 3–4 core elements remain (e.g., Kick+Snare, Bass, Chords, one Lead).',
      'Notice if your Electric Piano, Grand Keys, and Guitar are all hitting on the exact same steps—alternate them instead!',
      'Lower the volume of background elements (Pads, Hats) so the main melody stays in front.'
    ],
    actionLabel: 'Go to Beat Maker', actionTab: 'beatmaker'
  },
  {
    id: 'stiff', symptom: '🤖 My beat feels robotic or stiff',
    title: 'Add Human Groove & Pocket',
    tips: [
      'Slide Swing up to 15%–28% for instant bounce.',
      'Add subtle Reverb (20–35%) and Delay (15%) so drums sit in a real room.',
      'Use 32-Step Loop mode and add a tiny hi-hat roll or extra kick only in Bar 2.'
    ],
    actionLabel: 'Apply 22% Swing Now', actionFn: 'boostSwing'
  },
  {
    id: 'clash', symptom: '💥 Kick & bass sound muddy together',
    title: 'Clean Up the Low End',
    tips: [
      'Try putting 808 Sub Bass slightly AFTER the kick hits, or on alternate steps.',
      'Turn the Reverb slider down if the low end feels boomy.',
      'Drop Synth Bass or 808 volume by 15% so the Kick transient snaps clearly.'
    ],
    actionLabel: 'Filter Bass & Drums', actionFn: 'showLowEnd'
  },
  {
    id: 'robotic_lyrics', symptom: '📝 My lyrics feel generic or flat',
    title: 'Make Lyrics Vivid & Personal',
    tips: [
      'Swap abstract words ("sad", "love") for physical imagery ("rain on my windshield", "cold coffee at 2am").',
      'Use the ↻ Swap Line button on only the weakest line instead of regenerating the whole song.',
      'Read your lyrics out loud while hitting "Play My Beat" to catch clunky syllables.'
    ],
    actionLabel: 'Open Lyrics Studio', actionTab: 'lyrics'
  },
  {
    id: 'block', symptom: '🧱 I have writer’s block',
    title: 'Break Blank-Page Freeze',
    tips: [
      'Use the Random Challenge Generator right above on this tab.',
      'Start with a beat preset like Lo-Fi Chill or Afrobeats and click Randomize once.',
      'Open the Rhyme Finder, type one random noun (like "mirror" or "spark"), and build one couplet.'
    ],
    actionLabel: 'Spin a Challenge', actionFn: 'newChallenge'
  },
  {
    id: 'no_sound', symptom: '🔇 I can’t hear any audio!',
    title: 'Quick Audio Troubleshooting',
    tips: [
      'Browsers block sound until you click a button—click "Test Audio Engine" at top right.',
      'Check that your device isn’t muted, headphones are connected, and Master Volume is above 0%.',
      'Make sure no single track has Solo ("S") left turned on accidentally, which silences all other rows.'
    ],
    actionLabel: 'Run Audio Test', actionFn: 'testAudio'
  }
];

const SHORTCUTS_DATA = [
  { key: 'Space', action: 'Play / Pause the Beat Maker from any tab' },
  { key: '1 – 8', action: 'Trigger live drum & bass pads in Beat Maker' },
  { key: 'A – L', action: 'Play white piano keys on Live Instrument Keyboard' },
  { key: 'W, E, T, Y, U', action: 'Play sharp/flat black piano keys' },
  { key: 'R', action: 'Randomize current beat pattern (when not typing)' },
  { key: 'M', action: 'Toggle Mute/Unmute on Master Output quickly' },
];

const FAQ_DATA = [
  {
    q: 'Are all 14 instruments real sounds? Do I need internet?',
    a: 'Every instrument is synthesized live in your browser using the Web Audio API (no downloads or external audio files needed). It works instantly even offline!'
  },
  {
    q: 'How do I export my beat as an audio file?',
    a: 'Click "Export WAV" in the top right of Beat Maker. MusicallyPerfection renders your full loop offline (including Swing, Reverb, Delay, and Mutes) and downloads a crisp .wav file ready for editing or sharing.'
  },
  {
    q: 'Where are my saved beats and songs stored?',
    a: 'They are saved privately right inside your browser using localStorage, so they stay available next time you open MusicallyPerfection on this device.'
  },
  {
    q: 'How do I sing or rap lyrics in time with my beat?',
    a: 'Build or pick a beat in Beat Maker, switch to the Lyrics tab, and click "▶ Play My Beat". You can even tweak your tempo anytime from the top bar transport.'
  },
  {
    q: 'How do I pick notes that sound good together?',
    a: 'Choose a Key/Scale in Beat Maker (like C Minor or G Major) and keep "Highlight Current Key" checked on the Live Keyboard. Every highlighted purple or gold key will harmonize automatically!'
  },
  {
    q: 'Can I make longer 2-bar loops?',
    a: 'Yes! Toggle "32-Step Loop" above the sequencer grid and switch between Bar 1 (1–16) and Bar 2 (17–32) to add fills, drum variations, and turnaround notes.'
  }
];

const CHALLENGE_POOLS = {
  genres: ['Afrobeats', 'Lo-Fi Chill', 'Trap', 'Boom Bap', 'House', 'Synthwave', 'Reggaeton'],
  presetMap: {
    'Afrobeats': 'afrobeats', 'Lo-Fi Chill': 'lofi', 'Trap': 'trap', 'Boom Bap': 'boombap',
    'House': 'house', 'Synthwave': 'synthwave', 'Reggaeton': 'reggaeton'
  },
  lyricGenreMap: {
    'Afrobeats': 'pop', 'Lo-Fi Chill': 'lofi', 'Trap': 'hiphop', 'Boom Bap': 'hiphop',
    'House': 'edm', 'Synthwave': 'pop', 'Reggaeton': 'pop'
  },
  moods: ['Uplifting', 'Melancholic', 'Energetic', 'Romantic', 'Chill', 'Confident'],
  twists: [
    'Spotlight the Marimba / Bell as your main hook',
    'Build the verse using ONLY 4 instruments before bringing in the full band',
    'Crank Swing to 28% for an irresistible human bounce',
    'Write a chorus with no more than 6 words per line',
    'Create a totally different drum fill inside Bar 2 (steps 17–32)',
    'Layer Pluck Guitar and Electric Piano on alternating steps'
  ],
  topics: [
    'Driving past neon signs at 2 AM',
    'Leaving your comfort zone behind',
    'A promise made under summer rain',
    'Turning setbacks into fuel',
    'Golden hour on a rooftop with friends',
    'Letters you never actually sent'
  ]
};

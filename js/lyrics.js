// MusicallyPerfection Lyrics Generator, Rhyme Finder & Syllable Counter

const RHYME_FAMILIES = {
  light: ['light', 'night', 'bright', 'sight', 'flight', 'tonight', 'heights', 'right', 'tight', 'kite'],
  fire: ['fire', 'higher', 'desire', 'wire', 'tire', 'choir', 'inspire', 'lighter'],
  heart: ['heart', 'start', 'part', 'apart', 'art', 'spark', 'dark', 'chart'],
  time: ['time', 'line', 'shine', 'mine', 'climb', 'rhyme', 'sign', 'fine', 'sublime'],
  dream: ['dream', 'beam', 'stream', 'team', 'scene', 'seen', 'gleam', 'queen', 'mean'],
  road: ['road', 'gold', 'bold', 'hold', 'cold', 'told', 'soul', 'glow', 'slow', 'go'],
  rain: ['rain', 'name', 'flame', 'lane', 'pain', 'chain', 'stay', 'game', 'fame'],
  sky: ['sky', 'high', 'fly', 'by', 'try', 'why', 'cry', 'eyes', 'sunrise', 'ride'],
  away: ['away', 'stay', 'day', 'play', 'say', 'sway', 'gray', 'fade', 'way', 'today'],
  feel: ['feel', 'real', 'wheel', 'heal', 'steel', 'deal', 'kneel', 'reveal'],
  home: ['home', 'alone', 'phone', 'stone', 'tone', 'zone', 'throne', 'known', 'roam'],
  sound: ['sound', 'ground', 'found', 'around', 'crown', 'town', 'down', 'bound'],
  love: ['love', 'above', 'dove', 'trust', 'rush', 'touch', 'enough', 'us'],
  beat: ['beat', 'street', 'heat', 'feet', 'sweet', 'repeat', 'meet', 'complete'],
  wave: ['wave', 'save', 'brave', 'gave', 'fade', 'made', 'stay', 'shade', 'blade']
};

const MOOD_CHORDS = {
  uplifting: 'C – G – Am – F (Bright & Hopeful)',
  melancholic: 'Am – F – C – G (Emotional Minor)',
  energetic: 'Em – C – G – D (High-Energy Anthem)',
  romantic: 'Fmaj7 – Em7 – Dm7 – Cmaj7 (Warm & Tender)',
  chill: 'Dm9 – G13 – Cmaj9 – A7 (Smooth Lo-Fi)',
  confident: 'Cm – Ab – Eb – Bb (Bold & Cinematic)',
};

const GENRE_TITLES = {
  pop: ['Neon Echoes', 'Golden Horizon', 'Electric Heartbeat', 'Midnight Avenue', 'Afterglow'],
  hiphop: ['Concrete Crown', 'No Days Off', 'City Lights & Ambition', 'Paper & Dreams', 'Out the Static'],
  rnb: ['Velvet Rain', '2AM Frequencies', 'Closer Than Close', 'Slow Motion', 'Amber Glow'],
  lofi: ['Rain on Windowpanes', 'Cassette Memories', 'Paper Lanterns', 'Sunday Coffee', 'Half Asleep'],
  rock: ['Break the Silence', 'Wildfire Road', 'Echoes in the Dark', 'Static & Thunder', 'Runaway Youth'],
  country: ['Backroad Sunset', 'Dust & Diamonds', 'Porchlight Promises', 'Wildflower Miles', 'Small Town Sky'],
  edm: ['Turn It Up', 'Gravity Drops', 'Lost in the Strobe', 'Chasing Sunrise', 'Pulse of the Night']
};

// Rhyming line bank keyed by rhyme family for natural rhythmic output
const LINE_BANK = {
  light: [
    'We’re painting shadows underneath the silver light',
    'I hear the city calling softly through the night',
    'Every spark we chased is burning twice as bright',
    'Keep my compass locked until the morning sight',
    'Spread our tired wings and let us take our flight',
    'Nobody can stop the vibe we feel tonight',
    'We climbed up from the basement straight into the heights',
    'Even when it’s heavy somehow feels so right'
  ],
  fire: [
    'Every quiet wish is catching like a fire',
    'Turn the speakers up and lift the ceiling higher',
    'Heartbeat racing fast, fueled by pure desire',
    'Walking on the edge like acrobats on wire',
    'Keep my eyes awake, I never seem to tire',
    'Voices blend together like a midnight choir'
  ],
  heart: [
    'I wrote your favorite melody inside my heart',
    'Every ending only whispers of a start',
    'Even miles away you’re never far apart',
    'We turn the little scars into a work of art',
    'One single note can wake a hidden spark',
    'Dancing past the echoes left out in the dark'
  ],
  time: [
    'I’m folding up the moments just to freeze the time',
    'Crossing every border, erasing every line',
    'Waiting for the second when the stars align',
    'Everything I built is finally truly mine',
    'Take another breath and watch the mountain climb',
    'Pouring every feeling out into this rhyme'
  ],
  dream: [
    'We built a little kingdom out of just a dream',
    'Chasing down reflections on a laser beam',
    'Let the worries float away along the stream',
    'Nothing hits harder when you trust your team',
    'Polaroid nostalgia from a summer scene',
    'Moving through the skyline with a quiet gleam'
  ],
  road: [
    'Windows rolled down on an open desert road',
    'Turning every heavy memory to gold',
    'Step into the moment, keep your spirit bold',
    'Got a thousand stories that were never told',
    'Let the stereo warm up the midnight cold',
    'Riding with the rhythm till we’re feeling whole'
  ],
  rain: [
    'Watching neon colors melting in the rain',
    'Even in the thunder I still hear your name',
    'Every little whisper fans a steady flame',
    'Switching up the tempo in the passing lane',
    'We learned how to turn the lessons out of pain',
    'Staying true to self before we chase the fame'
  ],
  sky: [
    'Hands up to the rooftop reaching for the sky',
    'Energy is rising and we’re feeling high',
    'Leave the doubt behind and watch the hours fly',
    'Moments like tonight should never say goodbye',
    'Got a hundred reasons not to wonder why',
    'Golden fire glowing in the morning sunrise'
  ],
  away: [
    'Leave the heavy static half a world away',
    'Promise me you’ll listen for the words I say',
    'Spin the record back and let the music play',
    'We don’t have to rush the fading of the day',
    'Coloring the clouds before they turn to gray',
    'Every winding road is gonna lead the way'
  ],
  feel: [
    'Drop the bassline low so everybody feel',
    'Nothing hits closer when the vibe is real',
    'Both hands steady resting on the steering wheel',
    'Every chorus sung becomes a chance to heal',
    'Built my confidence from patience made of steel',
    'Waiting for the magic only nights reveal'
  ],
  home: [
    'Follow the rhythm till it guides us back home',
    'Even in the crowd I’m never truly alone',
    'Leave a voice memo on the corner of my phone',
    'Found my solid footing on a stepping stone',
    'Dialing in the static till I hit my zone',
    'Building up a sound that everybody knows'
  ],
  sound: [
    'Feel the whole floor shaking from the stereo sound',
    'Feet barely touching on the concrete ground',
    'Lost in the groove until my peace is found',
    'Spinning all the worries till they turn around',
    'Echoes bouncing softly right across the town',
    'Started from the bottom now we hold the crown'
  ],
  beat: [
    'Let your shoulders loosen to the steady beat',
    'Footsteps drumming echoes down the quiet street',
    'Turning up the summer with a gentle heat',
    'Got the whole room jumping right up off their feet',
    'Every little harmony is sounding sweet',
    'Spin the vinyl back and put it on repeat'
  ],
  wave: [
    'Floating like a daydream on a midnight wave',
    'Holding on to memories we want to save',
    'Running toward the future feeling wild and brave',
    'Everything we earned is what the hustle gave',
    'Dancing in the glow before the shadows fade',
    'Proud of every mile and every song we made'
  ]
};

const GENRE_INTROS = {
  pop: ['(Yeah, turn it up, feel that glow)', '(Oh-oh, oh-oh, lights go low)'],
  hiphop: ['(Yeah, check the mic, keep it locked in)', '(Uh—let the 808 breathe, look)'],
  rnb: ['(Ooh, softly now, late night vibe)', '(Yeah, just sit back and breathe it in)'],
  lofi: ['(Soft rain tapping on the tape deck...)', '(Humming low while the coffee cools...)'],
  rock: ['(One, two, three—let it roar!)', '(Feedback ringing down the hallway)'],
  country: ['(Six strings humming on the tailgate)', '(Sunset fading past the pine trees)'],
  edm: ['(Hands up—feel the frequency rise)', '(3... 2... 1... drop it!)']
};

const MOOD_HOOK_PREFIX = {
  uplifting: 'We’re rising up on',
  melancholic: 'I’m holding on to',
  energetic: 'Turn the volume up for',
  romantic: 'Every heartbeat leads to',
  chill: 'Drifting slow beneath',
  confident: 'We own the night with'
};

function countSyllables(text) {
  if (!text) return 0;
  const words = text.toLowerCase().replace(/[^a-z\s]/g, '').trim().split(/\s+/).filter(Boolean);
  let total = 0;
  words.forEach((word) => {
    if (word.length <= 3) {
      total += 1;
      return;
    }
    const clean = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    const groups = clean.match(/[aeiouy]{1,2}/g);
    total += groups ? groups.length : 1;
  });
  return total;
}

function pickRandom(arr, exclude = null) {
  const pool = exclude ? arr.filter((x) => x !== exclude) : arr;
  return pool[Math.floor(Math.random() * pool.length)] || arr[0];
}

function pickFamilyKeys(count) {
  const keys = Object.keys(LINE_BANK);
  const chosen = [];
  while (chosen.length < count) {
    const k = pickRandom(keys);
    if (!chosen.includes(k)) chosen.push(k);
  }
  return chosen;
}

function customizeTopicLine(line, topic) {
  if (!topic || topic.trim().length < 3) return line;
  const clean = topic.trim().replace(/[.!?]+$/, '');
  if (Math.random() < 0.35) {
    return line;
  }
  return line;
}

function generateSectionLines(type, scheme, topic, genre, mood) {
  const [famA, famB] = pickFamilyKeys(2);
  const topicText = (topic || 'midnight dreams').trim().replace(/[.!?]+$/, '');

  if (type === 'intro') {
    const introTag = pickRandom(GENRE_INTROS[genre] || GENRE_INTROS.pop);
    return [
      { text: introTag, family: famA },
      { text: `${MOOD_HOOK_PREFIX[mood] || 'Chasing down'} ${topicText.toLowerCase()}`, family: famB }
    ];
  }

  if (type === 'outro') {
    return [
      { text: `Still carrying ${topicText.toLowerCase()} into the fade`, family: 'wave' },
      { text: pickRandom(LINE_BANK[famA]), family: famA }
    ];
  }

  if (type === 'chorus') {
    const hookLead = `${MOOD_HOOK_PREFIX[mood] || 'We are'} ${topicText.toLowerCase()}`;
    const line1 = { text: hookLead, family: famA };
    const line2 = { text: pickRandom(LINE_BANK[famB]), family: famB };
    const line3 = { text: pickRandom(LINE_BANK[famA]), family: famA };
    const line4 = { text: pickRandom(LINE_BANK[scheme === 'AABB' ? famA : famB], line2.text), family: scheme === 'AABB' ? famA : famB };

    if (scheme === 'AABB') {
      return [
        { text: pickRandom(LINE_BANK[famA]), family: famA },
        { text: pickRandom(LINE_BANK[famA]), family: famA },
        line1,
        { text: pickRandom(LINE_BANK[famB]), family: famB },
      ];
    }
    return [line1, line2, line3, line4];
  }

  // Verse / Bridge (4 lines following scheme)
  const used = new Set();
  const pickUnique = (fam) => {
    const bank = LINE_BANK[fam] || LINE_BANK.light;
    const avail = bank.filter((l) => !used.has(l));
    const chosen = pickRandom(avail.length ? avail : bank);
    used.add(chosen);
    return { text: customizeTopicLine(chosen, topicText), family: fam };
  };

  if (scheme === 'AABB') {
    return [pickUnique(famA), pickUnique(famA), pickUnique(famB), pickUnique(famB)];
  }
  if (scheme === 'ABCB') {
    const [famC] = pickFamilyKeys(1);
    return [pickUnique(famC), pickUnique(famA), pickUnique(famB), pickUnique(famA)];
  }
  // ABAB default
  return [pickUnique(famA), pickUnique(famB), pickUnique(famA), pickUnique(famB)];
}

function generateSong({ topic, genre, mood, structure, rhymeScheme }) {
  const titlePool = GENRE_TITLES[genre] || GENRE_TITLES.pop;
  const title = topic && topic.trim().split(/\s+/).length <= 4
    ? topic.trim().replace(/\b\w/g, (c) => c.toUpperCase())
    : pickRandom(titlePool);

  let sectionPlan = [];
  if (structure === 'hook_verse') {
    sectionPlan = [
      { label: 'Verse 1', type: 'verse' },
      { label: 'Chorus', type: 'chorus' }
    ];
  } else if (structure === 'rap') {
    sectionPlan = [
      { label: 'Intro', type: 'intro' },
      { label: 'Verse 1 (Bars 1–8)', type: 'verse' },
      { label: 'Verse 1 (Bars 9–16)', type: 'verse' },
      { label: 'Hook', type: 'chorus' },
      { label: 'Outro', type: 'outro' }
    ];
  } else if (structure === 'ballad') {
    sectionPlan = [
      { label: 'Verse 1', type: 'verse' },
      { label: 'Chorus', type: 'chorus' },
      { label: 'Bridge', type: 'bridge' },
      { label: 'Chorus', type: 'chorus' }
    ];
  } else {
    sectionPlan = [
      { label: 'Intro', type: 'intro' },
      { label: 'Verse 1', type: 'verse' },
      { label: 'Chorus', type: 'chorus' },
      { label: 'Verse 2', type: 'verse' },
      { label: 'Bridge', type: 'bridge' },
      { label: 'Chorus', type: 'chorus' },
      { label: 'Outro', type: 'outro' }
    ];
  }

  let savedChorus = null;
  const sections = sectionPlan.map((sec) => {
    let lines;
    if (sec.type === 'chorus' && savedChorus) {
      lines = savedChorus.map((l) => ({ ...l }));
    } else {
      lines = generateSectionLines(sec.type, rhymeScheme, topic, genre, mood);
      if (sec.type === 'chorus') savedChorus = lines.map((l) => ({ ...l }));
    }
    return { label: sec.label, type: sec.type, lines };
  });

  return {
    title,
    topic,
    genre,
    mood,
    structure,
    rhymeScheme,
    chords: MOOD_CHORDS[mood] || MOOD_CHORDS.uplifting,
    sections,
    createdAt: Date.now()
  };
}

function swapSingleLine(family, currentText) {
  const bank = LINE_BANK[family] || LINE_BANK.light;
  return pickRandom(bank, currentText);
}

function findRhymes(word) {
  const clean = (word || '').toLowerCase().replace(/[^a-z]/g, '').trim();
  if (!clean) return { perfect: [], slant: [] };

  let perfect = [];
  let slant = [];

  for (const [, words] of Object.entries(RHYME_FAMILIES)) {
    if (words.includes(clean)) {
      perfect = words.filter((w) => w !== clean);
      break;
    }
  }

  // Phonetic ending fallback
  const suffix3 = clean.slice(-3);
  const suffix2 = clean.slice(-2);
  const allWords = Object.values(RHYME_FAMILIES).flat();
  const uniqueAll = [...new Set(allWords)].filter((w) => w !== clean);

  if (perfect.length === 0) {
    perfect = uniqueAll.filter((w) => w.endsWith(suffix3)).slice(0, 10);
  }
  slant = uniqueAll
    .filter((w) => !perfect.includes(w) && (w.endsWith(suffix2) || (clean.length > 2 && w.includes(clean.slice(-2, -1)))))
    .slice(0, 8);

  if (perfect.length === 0 && slant.length === 0) {
    slant = ['light', 'night', 'time', 'road', 'heart', 'dream', 'sky', 'sound'];
  }

  return { perfect, slant };
}

window.lyricsEngine = {
  generateSong,
  swapSingleLine,
  findRhymes,
  countSyllables,
  MOOD_CHORDS
};

// MusicallyPerfection Chord & Instrument Practice Side Drawer

(function () {
  const CHORD_TYPES = {
    major: { label: 'Major', suffix: '', intervals: [0, 4, 7], formula: '1 – 3 – 5', tip: 'Bright, stable, and uplifting. Core building block of Pop, Rock, and Country.' },
    minor: { label: 'Minor', suffix: 'm', intervals: [0, 3, 7], formula: '1 – ♭3 – 5', tip: 'Moody, emotional, and reflective. One semitone lower on the 3rd transforms the feel!' },
    dom7: { label: '7th', suffix: '7', intervals: [0, 4, 7, 10], formula: '1 – 3 – 5 – ♭7', tip: 'Bluesy, soulful tension that strongly pulls toward the next chord.' },
    maj7: { label: 'Maj7', suffix: 'maj7', intervals: [0, 4, 7, 11], formula: '1 – 3 – 5 – 7', tip: 'Dreamy, lush, and warm. Essential for Lo-Fi, R&B, and Jazz vibes.' },
    min7: { label: 'm7', suffix: 'm7', intervals: [0, 3, 7, 10], formula: '1 – ♭3 – 5 – ♭7', tip: 'Smooth and mellow minor color—great for Neo-Soul, Lo-Fi, and chill grooves.' },
    sus4: { label: 'Sus4', suffix: 'sus4', intervals: [0, 5, 7], formula: '1 – 4 – 5', tip: 'Open, floating anticipation that feels great resolving back to Major.' },
    power: { label: 'Power (5)', suffix: '5', intervals: [0, 7, 12], formula: '1 – 5 – 8', tip: 'Heavy, punchy Rock & Punk shape with no 3rd—works in Major or Minor!' },
  };

  // Standard guitar open tuning MIDI notes: E2(40), A2(45), D3(50), G3(55), B3(59), E4(64)
  const GUITAR_OPEN_MIDI = [40, 45, 50, 55, 59, 64];
  const GUITAR_STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];

  // Standard 4-string bass tuning MIDI notes: E1(28), A1(33), D2(38), G2(43)
  const BASS_OPEN_MIDI = [28, 33, 38, 43];
  const BASS_STRING_NAMES = ['G', 'D', 'A', 'E']; // top-to-bottom visually

  // Hand-verified popular open guitar chord voicings (low E to high e)
  const OPEN_GUITAR_VOICINGS = {
    C_major: [-1, 3, 2, 0, 1, 0],
    D_major: [-1, -1, 0, 2, 3, 2],
    D_minor: [-1, -1, 0, 2, 3, 1],
    D_dom7: [-1, -1, 0, 2, 1, 2],
    D_min7: [-1, -1, 0, 2, 1, 1],
    E_major: [0, 2, 2, 1, 0, 0],
    E_minor: [0, 2, 2, 0, 0, 0],
    E_dom7: [0, 2, 0, 1, 0, 0],
    E_min7: [0, 2, 0, 0, 0, 0],
    F_major: [1, 3, 3, 2, 1, 1],
    G_major: [3, 2, 0, 0, 0, 3],
    G_dom7: [3, 2, 0, 0, 0, 1],
    A_major: [-1, 0, 2, 2, 2, 0],
    A_minor: [-1, 0, 2, 2, 1, 0],
    A_dom7: [-1, 0, 2, 0, 2, 0],
    A_min7: [-1, 0, 2, 0, 1, 0],
    A_sus4: [-1, 0, 2, 2, 3, 0],
    B_major: [-1, 2, 4, 4, 4, 2],
    B_minor: [-1, 2, 4, 4, 3, 2],
    C_maj7: [-1, 3, 2, 0, 0, 0],
    C_dom7: [-1, 3, 2, 3, 1, 0],
    D_sus4: [-1, -1, 0, 2, 3, 3],
    E_sus4: [0, 2, 2, 2, 0, 0],
    G_sus4: [3, 3, 0, 0, 1, 3],
    F_maj7: [-1, -1, 3, 2, 1, 0],
  };

  // Movable E-shape / A-shape barre generator for any chord not in OPEN_GUITAR_VOICINGS
  function getGuitarVoicing(root, quality) {
    const key = `${root}_${quality}`;
    if (OPEN_GUITAR_VOICINGS[key]) return OPEN_GUITAR_VOICINGS[key];

    const rootIdx = NOTE_NAMES.indexOf(root);
    if (quality === 'power') {
      const f = (rootIdx - 4 + 12) % 12; // E string root
      if (f <= 7) return [f, f + 2, f + 2, -1, -1, -1];
      const fa = (rootIdx - 9 + 12) % 12; // A string root
      return [-1, fa, fa + 2, fa + 2, -1, -1];
    }

    // E-shape barre (root on 6th string E=4)
    const eFret = (rootIdx - 4 + 12) % 12;
    const shapes = {
      major: [0, 2, 2, 1, 0, 0],
      minor: [0, 2, 2, 0, 0, 0],
      dom7: [0, 2, 0, 1, 0, 0],
      maj7: [0, 2, 1, 1, 0, 0],
      min7: [0, 2, 0, 0, 0, 0],
      sus4: [0, 2, 2, 2, 0, 0],
    };
    const shape = shapes[quality] || shapes.major;
    const base = eFret === 0 ? 0 : eFret;
    return shape.map((offset) => base + offset);
  }

  const PROGRESSIONS = {
    pop: [
      { root: 'C', quality: 'major' },
      { root: 'G', quality: 'major' },
      { root: 'A', quality: 'minor' },
      { root: 'F', quality: 'major' },
    ],
    emotional: [
      { root: 'A', quality: 'minor' },
      { root: 'F', quality: 'major' },
      { root: 'C', quality: 'major' },
      { root: 'G', quality: 'major' },
    ],
    lofi: [
      { root: 'D', quality: 'min7' },
      { root: 'G', quality: 'dom7' },
      { root: 'C', quality: 'maj7' },
      { root: 'A', quality: 'min7' },
    ],
    rock: [
      { root: 'E', quality: 'major' },
      { root: 'A', quality: 'major' },
      { root: 'B', quality: 'major' },
      { root: 'E', quality: 'major' },
    ],
    blues: [
      { root: 'A', quality: 'dom7' },
      { root: 'D', quality: 'dom7' },
      { root: 'A', quality: 'dom7' },
      { root: 'E', quality: 'dom7' },
    ],
  };

  const BACKING_GROOVES = {
    pop: { kick: [0, 4, 8, 12], snare: [4, 12], hihat: [0, 2, 4, 6, 8, 10, 12, 14] },
    lofi: { kick: [0, 7, 10], snare: [4, 12], hihat: [0, 2, 4, 6, 8, 10, 12, 14] },
    rock: { kick: [0, 3, 8, 10], snare: [4, 12], hihat: [0, 2, 4, 6, 8, 10, 12, 14] },
    trap: { kick: [0, 7, 10], snare: [8], hihat: [0, 2, 4, 6, 8, 10, 12, 13, 14, 15] },
    reggaeton: { kick: [0, 4, 8, 12], snare: [3, 6, 11, 14], hihat: [0, 2, 4, 6, 8, 10, 12, 14] },
  };

  const pState = {
    open: false,
    instrument: 'guitar',
    root: 'C',
    quality: 'major',
    inversion: 0,
    bassVoice: 'synthbass',
    pianoVoice: 'epiano',
    progKey: 'pop',
    progPlaying: false,
    progStep: -1,
    progTimer: null,
    drumsPlaying: false,
    drumStyle: 'pop',
    drumBpm: 96,
    drumStep: -1,
    drumTimer: null,
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function getChordMidiNotes(root, quality, baseOctave = 4, inversion = 0) {
    const rootIdx = NOTE_NAMES.indexOf(root);
    const rootMidi = (baseOctave + 1) * 12 + rootIdx;
    const intervals = CHORD_TYPES[quality]?.intervals || CHORD_TYPES.major.intervals;
    const midis = intervals.map((i) => rootMidi + i);
    for (let inv = 0; inv < inversion; inv++) {
      if (midis.length > 0) midis.push(midis.shift() + 12);
    }
    return midis;
  }

  function getChordNoteNames(root, quality) {
    const rootIdx = NOTE_NAMES.indexOf(root);
    const intervals = CHORD_TYPES[quality]?.intervals || CHORD_TYPES.major.intervals;
    return [...new Set(intervals.map((i) => NOTE_NAMES[(rootIdx + i) % 12]))];
  }

  function formatChordName(root, quality) {
    return `${root}${CHORD_TYPES[quality]?.suffix || ''}`;
  }

  // Open / Close Drawer
  function toggleDrawer(force) {
    const next = typeof force === 'boolean' ? force : !pState.open;
    pState.open = next;
    const drawer = $('#practiceDrawer');
    const tab = $('#practiceSideTab');
    const backdrop = $('#practiceBackdrop');
    drawer.classList.toggle('open', next);
    drawer.setAttribute('aria-hidden', String(!next));
    tab.setAttribute('aria-expanded', String(next));
    tab.classList.toggle('active', next);
    backdrop.classList.toggle('hidden', !next);
  }

  // Render Root Note Picker & Quality Pills
  function renderChordSelectors() {
    const rootGrid = $('#practiceRootGrid');
    rootGrid.innerHTML = '';
    NOTE_NAMES.forEach((n) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'p-chip' + (pState.root === n ? ' active' : '');
      btn.textContent = n;
      btn.addEventListener('click', () => {
        pState.root = n;
        renderPracticeView();
        auditionCurrentChord();
      });
      rootGrid.appendChild(btn);
    });

    const qualGrid = $('#practiceQualityGrid');
    qualGrid.innerHTML = '';
    Object.entries(CHORD_TYPES).forEach(([key, info]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'p-chip' + (pState.quality === key ? ' active' : '');
      btn.textContent = info.label;
      btn.addEventListener('click', () => {
        pState.quality = key;
        pState.inversion = 0;
        renderPracticeView();
        auditionCurrentChord();
      });
      qualGrid.appendChild(btn);
    });
  }

  function auditionCurrentChord() {
    if (pState.instrument === 'guitar') playGuitarStrum('down');
    else if (pState.instrument === 'bass') playBassArpeggio();
    else if (pState.instrument === 'piano') playPianoChord();
  }

  // ==================== AUDIO HELPERS ====================
  function playGuitarStrum(direction = 'down', spread = 0.038) {
    const ctx = window.soundEngine.ensureContext();
    const frets = getGuitarVoicing(pState.root, pState.quality);
    const notes = [];
    frets.forEach((f, stringIdx) => {
      if (f >= 0) notes.push(midiToNote(GUITAR_OPEN_MIDI[stringIdx] + f));
    });
    const order = direction === 'up' ? [...notes].reverse() : notes;
    const now = ctx.currentTime + 0.015;
    order.forEach((n, i) => {
      window.soundEngine.trigger('guitar', now + i * spread, { note: n, volume: 0.62 });
    });
  }

  function playBassNote(noteStr) {
    window.soundEngine.trigger(pState.bassVoice, null, { note: noteStr, volume: 0.85 });
  }

  function playBassArpeggio() {
    const ctx = window.soundEngine.ensureContext();
    const midis = getChordMidiNotes(pState.root, pState.quality, 2, 0);
    const notes = midis.map((m) => midiToNote(m));
    const now = ctx.currentTime + 0.015;
    notes.forEach((n, i) => {
      window.soundEngine.trigger(pState.bassVoice, now + i * 0.22, { note: n, volume: 0.82 });
    });
  }

  function playBassWalking() {
    const ctx = window.soundEngine.ensureContext();
    const rootMidi = (2 + 1) * 12 + NOTE_NAMES.indexOf(pState.root);
    const intervals = CHORD_TYPES[pState.quality].intervals;
    const third = intervals[1] || 4;
    const fifth = intervals[2] || 7;
    const walk = [rootMidi, rootMidi + third, rootMidi + fifth, rootMidi + fifth - 1];
    const now = ctx.currentTime + 0.015;
    walk.forEach((m, i) => {
      window.soundEngine.trigger(pState.bassVoice, now + i * 0.24, { note: midiToNote(m), volume: 0.82 });
    });
  }

  function playPianoChord() {
    const midis = getChordMidiNotes(pState.root, pState.quality, 4, pState.inversion);
    const notes = midis.map((m) => midiToNote(m));
    window.soundEngine.playChord(notes, pState.pianoVoice, 0.65);
  }

  // ==================== VISUAL RENDERERS ====================
  function renderGuitarView(card, actions) {
    const frets = getGuitarVoicing(pState.root, pState.quality);
    const activeFrets = frets.filter((f) => f > 0);
    const minFret = activeFrets.length ? Math.min(...activeFrets) : 1;
    const maxFret = activeFrets.length ? Math.max(...activeFrets) : 4;
    const startFret = maxFret <= 4 ? 1 : minFret;
    const numFrets = 5;

    const width = 340;
    const height = 220;
    const left = 52;
    const top = 36;
    const strGap = (width - left - 26) / 5;
    const fretGap = (height - top - 28) / numFrets;

    let svg = `<svg viewBox="0 0 ${width} ${height}" class="fret-svg" aria-label="Guitar chord diagram for ${formatChordName(pState.root, pState.quality)}">`;
    // Nut or starting fret label
    if (startFret === 1) {
      svg += `<line x1="${left}" y1="${top}" x2="${left + strGap * 5}" y2="${top}" stroke="#39ff14" stroke-width="5" stroke-linecap="round"/>`;
    } else {
      svg += `<text x="${left - 14}" y="${top + fretGap * 0.65}" fill="#39ff14" font-size="13" font-weight="bold" text-anchor="end">${startFret}fr</text>`;
    }

    // Fret lines
    for (let f = 0; f <= numFrets; f++) {
      const y = top + f * fretGap;
      svg += `<line x1="${left}" y1="${y}" x2="${left + strGap * 5}" y2="${y}" stroke="#463288" stroke-width="1.5"/>`;
    }

    // String lines + labels + dots
    frets.forEach((fret, i) => {
      const x = left + i * strGap;
      const thick = 2.4 - i * 0.25;
      svg += `<line x1="${x}" y1="${top}" x2="${x}" y2="${top + fretGap * numFrets}" stroke="#7dd3fc" stroke-opacity="0.7" stroke-width="${thick}"/>`;
      svg += `<text x="${x}" y="${height - 8}" fill="#b3c4e8" font-size="12" text-anchor="middle">${GUITAR_STRING_NAMES[i]}</text>`;

      if (fret === -1) {
        svg += `<text x="${x}" y="${top - 12}" fill="#d946ef" font-size="14" font-weight="bold" text-anchor="middle">×</text>`;
      } else if (fret === 0) {
        svg += `<circle cx="${x}" cy="${top - 14}" r="6" fill="none" stroke="#39ff14" stroke-width="2"/>`;
      } else {
        const rel = fret - startFret + 0.5;
        const y = top + rel * fretGap;
        const noteStr = midiToNote(GUITAR_OPEN_MIDI[i] + fret);
        const noteBase = noteStr.replace(/\d/, '');
        const isRoot = noteBase === pState.root;
        const dotColor = isRoot ? '#39ff14' : '#bf5af2';
        const txtColor = isRoot ? '#070512' : '#ffffff';
        svg += `<g class="fret-dot-btn" data-note="${noteStr}" style="cursor:pointer;">
          <circle cx="${x}" cy="${y}" r="11" fill="${dotColor}" stroke="#67e8f9" stroke-width="1.5"/>
          <text x="${x}" y="${y + 4}" fill="${txtColor}" font-size="9.5" font-weight="bold" text-anchor="middle">${noteBase}</text>
        </g>`;
      }
    });
    svg += '</svg>';

    card.innerHTML = `
      <div class="practice-card-caption">
        <span>Guitar Voicing (click any dot to pluck)</span>
        <span class="badge-muted">${startFret === 1 ? 'Open Position' : `Fret ${startFret}`}</span>
      </div>
      ${svg}
    `;

    card.querySelectorAll('.fret-dot-btn').forEach((dot) => {
      dot.addEventListener('click', () => {
        window.soundEngine.trigger('guitar', null, { note: dot.dataset.note, volume: 0.72 });
      });
    });

    actions.innerHTML = `
      <button class="btn btn-primary btn-sm" id="pStrumDownBtn">⬇ Strum Down</button>
      <button class="btn btn-secondary btn-sm" id="pStrumUpBtn">⬆ Strum Up</button>
      <button class="btn btn-secondary btn-sm" id="pArpBtn">♫ Arpeggiate</button>
    `;
    $('#pStrumDownBtn').addEventListener('click', () => playGuitarStrum('down', 0.036));
    $('#pStrumUpBtn').addEventListener('click', () => playGuitarStrum('up', 0.036));
    $('#pArpBtn').addEventListener('click', () => playGuitarStrum('down', 0.17));
  }

  function renderBassView(card, actions) {
    const chordNotes = getChordNoteNames(pState.root, pState.quality);
    const width = 370;
    const height = 165;
    const left = 36;
    const top = 26;
    const numFrets = 7;
    const fretGap = (width - left - 16) / numFrets;
    const strGap = (height - top - 30) / 3;

    let svg = `<svg viewBox="0 0 ${width} ${height}" class="fret-svg" aria-label="Bass fretboard chord tones">`;
    // Fret lines + numbers
    for (let f = 0; f <= numFrets; f++) {
      const x = left + f * fretGap;
      svg += `<line x1="${x}" y1="${top}" x2="${x}" y2="${top + strGap * 3}" stroke="${f === 0 ? '#39ff14' : '#463288'}" stroke-width="${f === 0 ? 4 : 1.5}"/>`;
      if (f > 0) {
        svg += `<text x="${x - fretGap / 2}" y="${height - 8}" fill="#7f8fc0" font-size="11" text-anchor="middle">${f}</text>`;
      }
    }

    // 4 strings top-to-bottom: G, D, A, E
    const openMidisDesc = [43, 38, 33, 28];
    openMidisDesc.forEach((openMidi, sIdx) => {
      const y = top + sIdx * strGap;
      const thick = 1.6 + sIdx * 0.55;
      svg += `<line x1="${left}" y1="${y}" x2="${width - 16}" y2="${y}" stroke="#67e8f9" stroke-opacity="0.7" stroke-width="${thick}"/>`;
      svg += `<text x="16" y="${y + 4}" fill="#b3c4e8" font-size="12" font-weight="bold" text-anchor="middle">${BASS_STRING_NAMES[sIdx]}</text>`;

      for (let f = 0; f <= numFrets; f++) {
        const midi = openMidi + f;
        const noteStr = midiToNote(midi);
        const noteBase = noteStr.replace(/\d/, '');
        const degIdx = chordNotes.indexOf(noteBase);
        if (degIdx === -1) continue;

        const cx = f === 0 ? left - 2 : left + (f - 0.5) * fretGap;
        const dotColor = degIdx === 0 ? '#39ff14' : degIdx === 1 ? '#67e8f9' : '#bf5af2';
        const txtColor = degIdx === 2 ? '#fff' : '#070512';
        svg += `<g class="fret-dot-btn" data-note="${noteStr}" style="cursor:pointer;">
          <circle cx="${cx}" cy="${y}" r="10.5" fill="${dotColor}" stroke="#070512" stroke-width="1.2"/>
          <text x="${cx}" y="${y + 3.8}" fill="${txtColor}" font-size="9" font-weight="bold" text-anchor="middle">${noteBase}</text>
        </g>`;
      }
    });
    svg += '</svg>';

    card.innerHTML = `
      <div class="practice-card-caption">
        <span>4-String Bass Neck <small>(Green = Root, Blue = 3rd, Purple = 5th/7th)</small></span>
        <select id="pBassVoiceSel" class="input-select input-sm">
          <option value="synthbass" ${pState.bassVoice === 'synthbass' ? 'selected' : ''}>Synth Bass</option>
          <option value="sub808" ${pState.bassVoice === 'sub808' ? 'selected' : ''}>808 Sub</option>
        </select>
      </div>
      ${svg}
    `;

    $('#pBassVoiceSel').addEventListener('change', (e) => { pState.bassVoice = e.target.value; });
    card.querySelectorAll('.fret-dot-btn').forEach((dot) => {
      dot.addEventListener('click', () => playBassNote(dot.dataset.note));
    });

    actions.innerHTML = `
      <button class="btn btn-primary btn-sm" id="pBassRootBtn">● Play Root</button>
      <button class="btn btn-secondary btn-sm" id="pBassArpBtn">♫ Arpeggio</button>
      <button class="btn btn-secondary btn-sm" id="pBassWalkBtn">🚶 Walking Bass</button>
    `;
    $('#pBassRootBtn').addEventListener('click', () => playBassNote(`${pState.root}2`));
    $('#pBassArpBtn').addEventListener('click', playBassArpeggio);
    $('#pBassWalkBtn').addEventListener('click', playBassWalking);
  }

  function renderPianoView(card, actions) {
    const midis = getChordMidiNotes(pState.root, pState.quality, 4, pState.inversion);
    const chordNoteStrings = midis.map((m) => midiToNote(m));
    const chordBases = getChordNoteNames(pState.root, pState.quality);

    const miniLayout = [
      { note: 'C4', sharp: false }, { note: 'C#4', sharp: true, pos: 1 },
      { note: 'D4', sharp: false }, { note: 'D#4', sharp: true, pos: 2 },
      { note: 'E4', sharp: false }, { note: 'F4', sharp: false },
      { note: 'F#4', sharp: true, pos: 4 }, { note: 'G4', sharp: false },
      { note: 'G#4', sharp: true, pos: 5 }, { note: 'A4', sharp: false },
      { note: 'A#4', sharp: true, pos: 6 }, { note: 'B4', sharp: false },
      { note: 'C5', sharp: false }, { note: 'C#5', sharp: true, pos: 8 },
      { note: 'D5', sharp: false }, { note: 'D#5', sharp: true, pos: 9 },
      { note: 'E5', sharp: false }, { note: 'F5', sharp: false },
      { note: 'F#5', sharp: true, pos: 11 }, { note: 'G5', sharp: false },
    ];
    const whites = miniLayout.filter((k) => !k.sharp);
    const whitePct = 100 / whites.length;

    card.innerHTML = `
      <div class="practice-card-caption">
        <span>Mini Chord Piano</span>
        <select id="pPianoVoiceSel" class="input-select input-sm">
          <option value="epiano" ${pState.pianoVoice === 'epiano' ? 'selected' : ''}>Electric Piano</option>
          <option value="piano" ${pState.pianoVoice === 'piano' ? 'selected' : ''}>Grand Keys</option>
        </select>
      </div>
      <div id="pMiniPiano" class="piano-keyboard piano-practice"></div>
    `;

    const kb = $('#pMiniPiano');
    miniLayout.forEach((item) => {
      const btn = document.createElement('button');
      const noteBase = item.note.replace(/\d/, '');
      btn.type = 'button';
      btn.className = `piano-key ${item.sharp ? 'black' : 'white'}`;
      if (chordNoteStrings.includes(item.note) || (chordBases.includes(noteBase) && item.note.endsWith('4'))) {
        btn.classList.add(noteBase === pState.root ? 'is-root' : 'in-scale');
      }
      if (item.sharp) btn.style.left = `calc(${item.pos * whitePct}% - 2.3%)`;
      btn.textContent = noteBase;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        window.soundEngine.trigger(pState.pianoVoice, null, { note: item.note, volume: 0.72 });
      });
      kb.appendChild(btn);
    });

    $('#pPianoVoiceSel').addEventListener('change', (e) => { pState.pianoVoice = e.target.value; });

    actions.innerHTML = `
      <button class="btn btn-primary btn-sm" id="pPianoPlayBtn">▶ Play Chord</button>
      <button class="btn btn-secondary btn-sm ${pState.inversion === 0 ? 'active' : ''}" data-inv="0">Root Pos</button>
      <button class="btn btn-secondary btn-sm ${pState.inversion === 1 ? 'active' : ''}" data-inv="1">1st Inv</button>
      <button class="btn btn-secondary btn-sm ${pState.inversion === 2 ? 'active' : ''}" data-inv="2">2nd Inv</button>
    `;
    $('#pPianoPlayBtn').addEventListener('click', playPianoChord);
    actions.querySelectorAll('[data-inv]').forEach((b) => {
      b.addEventListener('click', () => {
        pState.inversion = Number(b.dataset.inv);
        renderPracticeView();
        playPianoChord();
      });
    });
  }

  function renderDrumsView(card, actions) {
    const kit = INSTRUMENTS.slice(0, 6);
    card.innerHTML = `
      <div class="practice-card-caption">
        <span>Tap pads to practice grooves &amp; fills</span>
        <span class="badge-muted">6-Piece Kit</span>
      </div>
      <div class="practice-drum-grid">
        ${kit.map((inst) => `
          <button type="button" class="drum-pad" data-pdrum="${inst.id}" style="--pad-color:${inst.color}">
            <span class="pad-key">${inst.catLabel}</span>
            <span>${inst.name}</span>
          </button>
        `).join('')}
      </div>
    `;
    card.querySelectorAll('[data-pdrum]').forEach((pad) => {
      pad.addEventListener('pointerdown', () => {
        window.soundEngine.trigger(pad.dataset.pdrum, null, { volume: 0.85, note: 'G3' });
        pad.classList.add('hit');
        setTimeout(() => pad.classList.remove('hit'), 120);
      });
    });

    actions.innerHTML = `
      <button class="btn btn-primary btn-sm" id="pFillBtn">⚡ Play 4-Beat Drum Fill</button>
    `;
    $('#pFillBtn').addEventListener('click', () => {
      const ctx = window.soundEngine.ensureContext();
      const now = ctx.currentTime + 0.02;
      const hits = [
        ['snare', 0], ['snare', 0.14], ['perc', 0.28], ['snare', 0.42],
        ['kick', 0.56], ['clap', 0.56], ['openhat', 0.72]
      ];
      hits.forEach(([id, off]) => window.soundEngine.trigger(id, now + off, { volume: 0.8, note: 'A3' }));
    });
  }

  function renderProgressionChords() {
    const list = PROGRESSIONS[pState.progKey] || PROGRESSIONS.pop;
    const container = $('#practiceProgChords');
    container.innerHTML = '';
    list.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'prog-chord-pill' + (pState.progStep === idx ? ' active' : '');
      btn.textContent = formatChordName(ch.root, ch.quality);
      btn.addEventListener('click', () => {
        pState.root = ch.root;
        pState.quality = ch.quality;
        renderPracticeView();
        auditionCurrentChord();
      });
      container.appendChild(btn);
    });
  }

  function renderPracticeView() {
    const isDrums = pState.instrument === 'drums';
    $('#practiceChordControls').classList.toggle('hidden', isDrums);

    const chordNotes = getChordNoteNames(pState.root, pState.quality);
    const info = CHORD_TYPES[pState.quality];
    $('#practiceChordBadge').textContent = `${formatChordName(pState.root, pState.quality)} • ${chordNotes.join(' – ')}`;
    $('#practiceChordTip').textContent = `Formula: ${info.formula} — ${info.tip}`;

    renderChordSelectors();

    const card = $('#practiceVisualCard');
    const actions = $('#practiceActionsRow');
    if (pState.instrument === 'guitar') renderGuitarView(card, actions);
    else if (pState.instrument === 'bass') renderBassView(card, actions);
    else if (pState.instrument === 'piano') renderPianoView(card, actions);
    else renderDrumsView(card, actions);

    renderProgressionChords();
  }

  // Backing Drum Loop
  function toggleBackingDrums() {
    if (pState.drumsPlaying) {
      pState.drumsPlaying = false;
      clearInterval(pState.drumTimer);
      pState.drumTimer = null;
      pState.drumStep = -1;
      $('#practiceDrumToggleBtn').textContent = '▶ Start Drums';
      return;
    }

    window.soundEngine.ensureContext();
    pState.drumsPlaying = true;
    pState.drumStep = -1;
    $('#practiceDrumToggleBtn').textContent = '⏸ Stop Drums';
    const stepMs = () => ((60 / pState.drumBpm) / 4) * 1000;

    const tick = () => {
      if (!pState.drumsPlaying) return;
      pState.drumStep = (pState.drumStep + 1) % 16;
      const g = BACKING_GROOVES[pState.drumStyle] || BACKING_GROOVES.pop;
      if (g.kick.includes(pState.drumStep)) window.soundEngine.trigger('kick', null, { volume: 0.85 });
      if (g.snare.includes(pState.drumStep)) window.soundEngine.trigger('snare', null, { volume: 0.72 });
      if (g.hihat.includes(pState.drumStep)) window.soundEngine.trigger('hihat', null, { volume: 0.4 });
      pState.drumTimer = setTimeout(tick, stepMs());
    };
    tick();
  }

  // Chord Progression Auto-Loop
  function toggleProgressionLoop() {
    if (pState.progPlaying) {
      pState.progPlaying = false;
      clearTimeout(pState.progTimer);
      pState.progStep = -1;
      $('#practiceProgPlayBtn').textContent = '▶ Loop Progression';
      renderProgressionChords();
      return;
    }

    window.soundEngine.ensureContext();
    pState.progPlaying = true;
    pState.progStep = -1;
    $('#practiceProgPlayBtn').textContent = '⏸ Stop Loop';

    const playNext = () => {
      if (!pState.progPlaying) return;
      const list = PROGRESSIONS[pState.progKey] || PROGRESSIONS.pop;
      pState.progStep = (pState.progStep + 1) % list.length;
      const ch = list[pState.progStep];
      pState.root = ch.root;
      pState.quality = ch.quality;
      renderPracticeView();
      if (pState.instrument === 'drums') {
        window.soundEngine.playChord(getChordMidiNotes(ch.root, ch.quality, 4, 0).map(midiToNote), 'epiano', 0.55);
      } else {
        auditionCurrentChord();
      }
      const barMs = (60 / pState.drumBpm) * 4 * 1000;
      pState.progTimer = setTimeout(playNext, barMs);
    };
    playNext();
  }

  function initPracticeDrawer() {
    $('#practiceSideTab').addEventListener('click', () => toggleDrawer());
    $('#closePracticeBtn').addEventListener('click', () => toggleDrawer(false));
    $('#practiceBackdrop').addEventListener('click', () => toggleDrawer(false));

    $$('.practice-inst-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('.practice-inst-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        pState.instrument = btn.dataset.pinst;
        renderPracticeView();
      });
    });

    $('#practiceProgSelect').addEventListener('change', (e) => {
      pState.progKey = e.target.value;
      pState.progStep = -1;
      renderProgressionChords();
    });
    $('#practiceProgPlayBtn').addEventListener('click', toggleProgressionLoop);

    $('#practiceDrumToggleBtn').addEventListener('click', toggleBackingDrums);
    $('#practiceDrumStyle').addEventListener('change', (e) => { pState.drumStyle = e.target.value; });
    $('#practiceDrumBpm').addEventListener('input', (e) => {
      pState.drumBpm = Number(e.target.value);
      $('#practiceDrumBpmVal').textContent = String(pState.drumBpm);
    });

    renderPracticeView();
  }

  document.addEventListener('DOMContentLoaded', initPracticeDrawer);
})();

// MusicallyPerfection Studio Main Controller

const STORAGE_KEYS = {
  beats: 'soundforge_saved_beats_v1',
  songs: 'soundforge_saved_songs_v1',
  progress: 'soundforge_teach_progress_v1',
  users: 'musicallyperfection_users_v1',
  session: 'musicallyperfection_session_v1',
};

const state = {
  activeTab: 'beatmaker',
  isPlaying: false,
  bpm: 108,
  swing: 16,
  key: 'C_minor',
  reverb: 25,
  delay: 15,
  masterVol: 80,
  twoBar: false,
  activeBar: 0,
  currentStep: -1,
  instrumentFilter: 'all',
  grid: createEmptyGrid(),
  volumes: {},
  mutes: {},
  solos: {},
  notes: {},
  liveInstrument: 'epiano',
  chordMode: false,
  highlightScale: true,
  currentSong: null,
  teachRoot: 'C',
  teachScale: 'minor',
  quizIndex: 0,
  quizScore: 0,
  quizStreak: 0,
  quizAnswered: false,
  currentChallenge: null,
  tapTimes: [],
  timerId: null,
  nextStepTime: 0,
};

// Initialize defaults for all 14 instruments
INSTRUMENTS.forEach((inst) => {
  state.volumes[inst.id] = inst.defaultVol;
  state.mutes[inst.id] = false;
  state.solos[inst.id] = false;
  state.notes[inst.id] = inst.defaultNote || 'C4';
});

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function toast(msg) {
  const container = $('#toastContainer');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s';
    setTimeout(() => el.remove(), 260);
  }, 2400);
}

// ==================== TABS ====================
function switchTab(tabId) {
  state.activeTab = tabId;
  $$('.tab-btn').forEach((btn) => {
    const active = btn.dataset.tab === tabId;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  $$('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${tabId}`);
  });
  if (tabId === 'account') renderAccountUI();
}

// ==================== SEQUENCER & TRANSPORT ====================
function loadPreset(presetKey, announce = true) {
  const p = BEAT_PRESETS[presetKey] || BEAT_PRESETS.empty;
  state.grid = createEmptyGrid();
  Object.keys(p.grid || {}).forEach((instId) => {
    if (state.grid[instId]) state.grid[instId] = [...p.grid[instId]];
  });
  state.bpm = p.bpm || 100;
  state.swing = p.swing || 0;
  state.key = p.key || 'C_minor';
  INSTRUMENTS.forEach((inst) => {
    state.notes[inst.id] = (p.notes && p.notes[inst.id]) || inst.defaultNote || 'C4';
    state.mutes[inst.id] = false;
    state.solos[inst.id] = false;
  });

  syncControlsUI();
  renderSequencer();
  renderLivePiano();
  if (announce) toast(`Loaded preset: ${p.name}`);
}

function syncControlsUI() {
  $('#bpmSlider').value = state.bpm;
  $('#bpmValue').textContent = state.bpm;
  $('#globalBpmDisplay').textContent = state.bpm;
  $('#tempoMatchBadge').textContent = `Match BPM: ${state.bpm}`;
  $('#swingSlider').value = state.swing;
  $('#swingValue').textContent = `${state.swing}%`;
  $('#keySelect').value = state.key;
  $('#reverbSlider').value = state.reverb;
  $('#reverbValue').textContent = `${state.reverb}%`;
  $('#delaySlider').value = state.delay;
  $('#delayValue').textContent = `${state.delay}%`;
  $('#masterVolSlider').value = state.masterVol;
  $('#masterVolValue').textContent = `${state.masterVol}%`;
  window.soundEngine.syncDelayToBpm(state.bpm);
}

function renderStepHeader() {
  const el = $('#stepNumbers');
  const offset = state.activeBar * 16;
  el.innerHTML = '';
  for (let i = 0; i < 16; i++) {
    const num = document.createElement('div');
    num.className = 'step-num' + (i % 4 === 0 ? ' beat-start' : '');
    num.dataset.step = String(offset + i);
    num.textContent = String(offset + i + 1);
    el.appendChild(num);
  }
}

function renderSequencer() {
  renderStepHeader();
  const container = $('#sequencerTracks');
  container.innerHTML = '';
  const offset = state.activeBar * 16;

  const visible = INSTRUMENTS.filter(
    (inst) => state.instrumentFilter === 'all' || inst.category === state.instrumentFilter
  );

  visible.forEach((inst) => {
    const row = document.createElement('div');
    row.className = 'track-row' + (state.mutes[inst.id] ? ' muted' : '');
    row.dataset.inst = inst.id;

    // Track left meta
    const meta = document.createElement('div');
    meta.className = 'track-meta';

    const padBtn = document.createElement('button');
    padBtn.className = 'track-pad-btn';
    padBtn.title = `Click to audition ${inst.name}`;
    padBtn.innerHTML = `
      <span class="track-dot" style="background:${inst.color}"></span>
      <span class="track-label-wrap">
        <span class="track-name">${inst.name}</span>
        <span class="track-cat">${inst.catLabel}</span>
      </span>
    `;
    padBtn.addEventListener('click', () => {
      window.soundEngine.trigger(inst.id, null, {
        volume: state.volumes[inst.id],
        note: state.notes[inst.id],
      });
      updateAudioStatus();
    });

    meta.appendChild(padBtn);

    if (inst.pitched) {
      const noteSel = document.createElement('select');
      noteSel.className = 'track-note-select';
      noteSel.title = `Note pitch for ${inst.name}`;
      MELODIC_NOTE_OPTIONS.forEach((n) => {
        const opt = document.createElement('option');
        opt.value = n;
        opt.textContent = n;
        if (state.notes[inst.id] === n) opt.selected = true;
        noteSel.appendChild(opt);
      });
      noteSel.addEventListener('change', (e) => {
        state.notes[inst.id] = e.target.value;
        window.soundEngine.trigger(inst.id, null, {
          volume: state.volumes[inst.id],
          note: state.notes[inst.id],
        });
      });
      meta.appendChild(noteSel);
    }

    const vol = document.createElement('input');
    vol.type = 'range';
    vol.className = 'track-vol';
    vol.min = '0';
    vol.max = '100';
    vol.value = String(Math.round(state.volumes[inst.id] * 100));
    vol.title = `Volume: ${vol.value}%`;
    vol.addEventListener('input', (e) => {
      state.volumes[inst.id] = Number(e.target.value) / 100;
      vol.title = `Volume: ${e.target.value}%`;
    });
    meta.appendChild(vol);

    const miniBtns = document.createElement('div');
    miniBtns.className = 'track-mini-btns';
    const muteBtn = document.createElement('button');
    muteBtn.className = 'mini-toggle' + (state.mutes[inst.id] ? ' mute-active' : '');
    muteBtn.textContent = 'M';
    muteBtn.title = 'Mute track';
    muteBtn.addEventListener('click', () => {
      state.mutes[inst.id] = !state.mutes[inst.id];
      renderSequencer();
    });

    const soloBtn = document.createElement('button');
    soloBtn.className = 'mini-toggle' + (state.solos[inst.id] ? ' solo-active' : '');
    soloBtn.textContent = 'S';
    soloBtn.title = 'Solo track';
    soloBtn.addEventListener('click', () => {
      state.solos[inst.id] = !state.solos[inst.id];
      renderSequencer();
    });

    miniBtns.append(muteBtn, soloBtn);
    meta.appendChild(miniBtns);

    // Steps 16
    const stepsGrid = document.createElement('div');
    stepsGrid.className = 'steps-grid';
    for (let i = 0; i < 16; i++) {
      const globalStep = offset + i;
      const cell = document.createElement('button');
      cell.className = 'step-cell';
      if (Math.floor(i / 4) % 2 === 1) cell.classList.add('alt-group');
      if (state.grid[inst.id][globalStep]) cell.classList.add('active');
      cell.style.setProperty('--step-color', inst.color);
      cell.dataset.step = String(globalStep);
      cell.setAttribute('aria-label', `${inst.name} step ${globalStep + 1}`);
      cell.addEventListener('click', () => {
        const nextVal = !state.grid[inst.id][globalStep];
        state.grid[inst.id][globalStep] = nextVal;
        cell.classList.toggle('active', nextVal);
        if (nextVal && !state.isPlaying) {
          window.soundEngine.trigger(inst.id, null, {
            volume: state.volumes[inst.id],
            note: state.notes[inst.id],
          });
          updateAudioStatus();
        }
      });
      stepsGrid.appendChild(cell);
    }

    row.append(meta, stepsGrid);
    container.appendChild(row);
  });
}

function updatePlayheadUI(step) {
  $$('.step-num.current').forEach((el) => el.classList.remove('current'));
  $$('.step-cell.playhead').forEach((el) => el.classList.remove('playhead'));
  if (step < 0) return;

  const numEl = $(`.step-num[data-step="${step}"]`);
  if (numEl) numEl.classList.add('current');
  $$(`.step-cell[data-step="${step}"]`).forEach((el) => el.classList.add('playhead'));
}

function schedulerStep() {
  const ctx = window.soundEngine.ensureContext();
  const totalSteps = state.twoBar ? 32 : 16;
  const stepDur = (60 / state.bpm) / 4;

  while (state.nextStepTime < ctx.currentTime + 0.12) {
    const stepToPlay = (state.currentStep + 1) % totalSteps;
    const swingOffset = stepToPlay % 2 === 1 ? (state.swing / 100) * stepDur * 0.65 : 0;
    const triggerTime = state.nextStepTime + swingOffset;

    const anySolo = Object.values(state.solos).some(Boolean);
    INSTRUMENTS.forEach((inst) => {
      if (!state.grid[inst.id][stepToPlay]) return;
      if (anySolo ? !state.solos[inst.id] : state.mutes[inst.id]) return;
      window.soundEngine.trigger(inst.id, triggerTime, {
        volume: state.volumes[inst.id],
        note: state.notes[inst.id],
      });
    });

    const displayStep = stepToPlay;
    const delayMs = Math.max(0, (triggerTime - ctx.currentTime) * 1000);
    setTimeout(() => {
      if (state.isPlaying) {
        updatePlayheadUI(displayStep);
      }
    }, delayMs);

    state.currentStep = stepToPlay;
    state.nextStepTime += stepDur;
  }
}

function togglePlay() {
  if (state.isPlaying) {
    state.isPlaying = false;
    clearInterval(state.timerId);
    state.timerId = null;
    updatePlayButtons();
  } else {
    const ctx = window.soundEngine.ensureContext();
    updateAudioStatus();
    state.isPlaying = true;
    state.nextStepTime = ctx.currentTime + 0.04;
    state.timerId = setInterval(schedulerStep, 25);
    updatePlayButtons();
  }
}

function stopBeat() {
  state.isPlaying = false;
  clearInterval(state.timerId);
  state.timerId = null;
  state.currentStep = -1;
  updatePlayheadUI(-1);
  updatePlayButtons();
}

function updatePlayButtons() {
  const globalBtn = $('#globalPlayBtn');
  globalBtn.classList.toggle('playing', state.isPlaying);
  $('#globalPlayIcon').textContent = state.isPlaying ? '⏸' : '▶';
  const lyricsBtn = $('#toggleBeatWithLyricsBtn');
  if (lyricsBtn) lyricsBtn.textContent = state.isPlaying ? '⏸ Pause Beat' : '▶ Play My Beat';
}

function randomizeBeat() {
  const keyInfo = KEY_SIGNATURES[state.key] || KEY_SIGNATURES.C_minor;
  const scaleNotes = getScaleNoteNames(keyInfo.root, keyInfo.scale);
  state.grid = createEmptyGrid();

  const kick = [0];
  if (Math.random() < 0.7) kick.push(8);
  [3, 6, 7, 10, 14].forEach((s) => { if (Math.random() < 0.42) kick.push(s); });
  state.grid.kick = fillSteps(kick);

  state.grid.snare = fillSteps(Math.random() < 0.3 ? [8] : [4, 12]);
  if (Math.random() < 0.65) state.grid.clap = fillSteps([4, 12]);

  const hats = [];
  for (let i = 0; i < 16; i += 2) hats.push(i);
  [5, 11, 13, 15].forEach((s) => { if (Math.random() < 0.4) hats.push(s); });
  state.grid.hihat = fillSteps(hats);
  state.grid.openhat = fillSteps([Math.random() < 0.5 ? 14 : 6]);

  const percSteps = [];
  for (let i = 0; i < 16; i++) if (Math.random() < 0.22) percSteps.push(i);
  state.grid.perc = fillSteps(percSteps);

  const bassSteps = kick.filter(() => Math.random() < 0.75);
  state.grid.sub808 = fillSteps(bassSteps.length ? bassSteps : [0, 8]);
  state.notes.sub808 = `${keyInfo.root}2`;

  if (Math.random() < 0.5) {
    state.grid.epiano = fillSteps([0, 8]);
    state.notes.epiano = `${scaleNotes[0]}4`;
  } else {
    state.grid.piano = fillSteps([0, 6, 12]);
    state.notes.piano = `${scaleNotes[2] || scaleNotes[0]}4`;
  }

  const melodyChoices = ['guitar', 'marimba', 'lead'];
  const leadInst = melodyChoices[Math.floor(Math.random() * melodyChoices.length)];
  const melSteps = [0, 3, 6, 9, 12, 14].filter(() => Math.random() < 0.55);
  state.grid[leadInst] = fillSteps(melSteps.length ? melSteps : [2, 10]);
  state.notes[leadInst] = `${scaleNotes[Math.floor(Math.random() * scaleNotes.length)]}4`;
  state.grid.pad = fillSteps([0]);
  state.notes.pad = `${keyInfo.root}3`;

  renderSequencer();
  toast('🎲 Generated a fresh groove in ' + keyInfo.label);
}

// ==================== PIANO KEYBOARD BUILDER ====================
const PIANO_LAYOUT = [
  { note: 'C4', sharp: false, key: 'a' },
  { note: 'C#4', sharp: true, key: 'w', pos: 1 },
  { note: 'D4', sharp: false, key: 's' },
  { note: 'D#4', sharp: true, key: 'e', pos: 2 },
  { note: 'E4', sharp: false, key: 'd' },
  { note: 'F4', sharp: false, key: 'f' },
  { note: 'F#4', sharp: true, key: 't', pos: 4 },
  { note: 'G4', sharp: false, key: 'g' },
  { note: 'G#4', sharp: true, key: 'y', pos: 5 },
  { note: 'A4', sharp: false, key: 'h' },
  { note: 'A#4', sharp: true, key: 'u', pos: 6 },
  { note: 'B4', sharp: false, key: 'j' },
  { note: 'C5', sharp: false, key: 'k' },
  { note: 'C#5', sharp: true, key: 'o', pos: 8 },
  { note: 'D5', sharp: false, key: 'l' },
  { note: 'D#5', sharp: true, key: 'p', pos: 9 },
  { note: 'E5', sharp: false, key: ';' },
];

function buildPiano(container, { root, scale, highlight = true, showShortcuts = false, onNote }) {
  container.innerHTML = '';
  const scaleNotes = highlight ? getScaleNoteNames(root, scale) : [];
  const whites = PIANO_LAYOUT.filter((k) => !k.sharp);
  const whitePct = 100 / whites.length;

  PIANO_LAYOUT.forEach((item) => {
    const btn = document.createElement('button');
    const noteBase = item.note.replace(/\d/, '');
    btn.className = `piano-key ${item.sharp ? 'black' : 'white'}`;
    btn.dataset.note = item.note;

    if (highlight && scaleNotes.includes(noteBase)) {
      btn.classList.add('in-scale');
      if (noteBase === root) btn.classList.add('is-root');
    }
    if (item.sharp) {
      btn.style.left = `calc(${item.pos * whitePct}% - 1.9%)`;
    }
    btn.innerHTML = `${showShortcuts && item.key ? `<span class="key-shortcut">${item.key.toUpperCase()}</span>` : ''}<span>${noteBase}</span>`;

    const trigger = () => {
      btn.classList.add('pressed');
      onNote(item.note);
      setTimeout(() => btn.classList.remove('pressed'), 180);
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      trigger();
    });
    container.appendChild(btn);
  });
}

function playLiveNote(noteStr) {
  updateAudioStatus();
  if (state.chordMode) {
    const keyInfo = KEY_SIGNATURES[state.key] || KEY_SIGNATURES.C_minor;
    const isMinor = keyInfo.scale === 'minor';
    const rootMidi = NOTE_NAMES.indexOf(noteStr.replace(/\d/, '')) + (parseInt(noteStr.slice(-1), 10) + 1) * 12;
    const triad = [noteStr, midiToNote(rootMidi + (isMinor ? 3 : 4)), midiToNote(rootMidi + 7)];
    window.soundEngine.playChord(triad, state.liveInstrument, 0.58);
  } else {
    window.soundEngine.trigger(state.liveInstrument, null, { note: noteStr, volume: 0.72 });
  }
}

function renderLivePiano() {
  const keyInfo = KEY_SIGNATURES[state.key] || KEY_SIGNATURES.C_minor;
  buildPiano($('#livePiano'), {
    root: keyInfo.root,
    scale: keyInfo.scale,
    highlight: state.highlightScale,
    showShortcuts: true,
    onNote: playLiveNote,
  });
}

function renderDrumPads() {
  const grid = $('#drumPadsGrid');
  grid.innerHTML = '';
  INSTRUMENTS.slice(0, 8).forEach((inst) => {
    const pad = document.createElement('button');
    pad.className = 'drum-pad';
    pad.dataset.padInst = inst.id;
    pad.style.setProperty('--pad-color', inst.color);
    pad.innerHTML = `
      <span class="pad-key">[${inst.padKey}]</span>
      <span>${inst.name}</span>
    `;
    pad.addEventListener('pointerdown', () => triggerDrumPad(inst.id));
    grid.appendChild(pad);
  });
}

function triggerDrumPad(instId) {
  const inst = INSTRUMENTS.find((i) => i.id === instId);
  if (!inst) return;
  window.soundEngine.trigger(inst.id, null, {
    volume: state.volumes[inst.id],
    note: state.notes[inst.id],
  });
  updateAudioStatus();
  const el = $(`.drum-pad[data-pad-inst="${instId}"]`);
  if (el) {
    el.classList.add('hit');
    setTimeout(() => el.classList.remove('hit'), 120);
  }
}

// ==================== VISUALIZER ====================
function startVisualizer() {
  const canvas = $('#miniVisualizer');
  const ctx = canvas.getContext('2d');
  const data = new Uint8Array(64);

  function draw() {
    requestAnimationFrame(draw);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const analyser = window.soundEngine.analyser;
    if (!analyser) {
      ctx.fillStyle = '#252c3f';
      for (let i = 0; i < 12; i++) ctx.fillRect(i * 7 + 3, canvas.height - 4, 4, 2);
      return;
    }

    analyser.getByteFrequencyData(data);
    const bars = 12;
    const palette = ['#39ff14', '#00ff9c', '#67e8f9', '#7dd3fc', '#bf5af2', '#a855f7'];
    for (let i = 0; i < bars; i++) {
      const v = data[i * 2] / 255;
      const h = Math.max(2, Math.round(v * (canvas.height - 4)));
      ctx.fillStyle = palette[i % palette.length];
      ctx.fillRect(i * 7 + 3, canvas.height - h - 2, 4, h);
    }
  }
  draw();
}

// ==================== SAVE / LOAD BEATS ====================
function getSavedBeats() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.beats) || '[]'); }
  catch { return []; }
}

function saveCurrentBeat() {
  const name = prompt('Name your beat:', `${BEAT_PRESETS[$('#presetSelect').value]?.name || 'My Beat'} #${getSavedBeats().length + 1}`);
  if (!name) return;
  const beats = getSavedBeats();
  beats.unshift({
    id: Date.now(),
    name: name.trim(),
    bpm: state.bpm,
    swing: state.swing,
    key: state.key,
    twoBar: state.twoBar,
    grid: state.grid,
    notes: state.notes,
    volumes: state.volumes,
    createdAt: new Date().toLocaleString(),
  });
  localStorage.setItem(STORAGE_KEYS.beats, JSON.stringify(beats.slice(0, 20)));
  toast(`💾 Saved beat "${name.trim()}"`);
}

function openSavedBeatsModal() {
  const list = $('#savedBeatsList');
  const beats = getSavedBeats();
  list.innerHTML = '';

  if (beats.length === 0) {
    list.innerHTML = '<p class="hint-text">No saved beats yet. Click "Save Beat" to store your grooves here.</p>';
  } else {
    beats.forEach((b) => {
      const item = document.createElement('div');
      item.className = 'saved-item';
      item.innerHTML = `
        <div>
          <strong>${b.name}</strong>
          <small>${b.bpm} BPM • ${KEY_SIGNATURES[b.key]?.label || b.key} • ${b.createdAt}</small>
        </div>
        <div class="inline-row">
          <button class="btn btn-xs btn-primary">Load</button>
          <button class="btn btn-xs">✕</button>
        </div>
      `;
      const [loadBtn, delBtn] = item.querySelectorAll('button');
      loadBtn.addEventListener('click', () => {
        state.bpm = b.bpm;
        state.swing = b.swing;
        state.key = b.key;
        state.twoBar = !!b.twoBar;
        state.grid = b.grid;
        state.notes = { ...state.notes, ...b.notes };
        state.volumes = { ...state.volumes, ...b.volumes };
        $('#twoBarToggle').checked = state.twoBar;
        syncControlsUI();
        renderSequencer();
        renderLivePiano();
        $('#savedBeatsModal').classList.add('hidden');
        toast(`Loaded "${b.name}"`);
      });
      delBtn.addEventListener('click', () => {
        const next = getSavedBeats().filter((x) => x.id !== b.id);
        localStorage.setItem(STORAGE_KEYS.beats, JSON.stringify(next));
        openSavedBeatsModal();
      });
      list.appendChild(item);
    });
  }
  $('#savedBeatsModal').classList.remove('hidden');
}

// ==================== LYRICS STUDIO ====================
function generateAndRenderLyrics(silent = false) {
  const song = window.lyricsEngine.generateSong({
    topic: $('#lyricTopic').value,
    genre: $('#lyricGenre').value,
    mood: $('#lyricMood').value,
    structure: $('#lyricStructure').value,
    rhymeScheme: $('#lyricRhyme').value,
  });
  state.currentSong = song;
  renderLyrics();
  if (!silent) toast('✨ Generated new lyrics!');
}

function renderLyrics() {
  const song = state.currentSong;
  if (!song) return;
  $('#songTitleInput').value = song.title;
  $('#suggestedChordsBadge').textContent = `Chords: ${song.chords}`;

  const container = $('#lyricsSectionsContainer');
  container.innerHTML = '';

  song.sections.forEach((sec, secIdx) => {
    const card = document.createElement('div');
    card.className = `lyric-section-card type-${sec.type}`;

    const head = document.createElement('div');
    head.className = 'section-head';
    head.innerHTML = `<span class="section-title">[${sec.label}]</span>`;
    const swapSecBtn = document.createElement('button');
    swapSecBtn.className = 'btn btn-xs';
    swapSecBtn.textContent = '↻ New Lines';
    swapSecBtn.addEventListener('click', () => {
      sec.lines = sec.lines.map((l) => ({
        ...l,
        text: window.lyricsEngine.swapSingleLine(l.family, l.text),
      }));
      renderLyrics();
    });
    head.appendChild(swapSecBtn);
    card.appendChild(head);

    sec.lines.forEach((line, lineIdx) => {
      const row = document.createElement('div');
      row.className = 'lyric-line-row';

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'lyric-line-input';
      input.value = line.text;

      const syl = document.createElement('span');
      syl.className = 'syllable-badge';
      syl.title = 'Syllable count';
      syl.textContent = `${window.lyricsEngine.countSyllables(line.text)}s`;

      input.addEventListener('input', (e) => {
        state.currentSong.sections[secIdx].lines[lineIdx].text = e.target.value;
        syl.textContent = `${window.lyricsEngine.countSyllables(e.target.value)}s`;
        updateLyricsWordCount();
      });

      const swapBtn = document.createElement('button');
      swapBtn.className = 'line-swap-btn';
      swapBtn.title = 'Swap this line (keeps rhyme family!)';
      swapBtn.textContent = '↻';
      swapBtn.addEventListener('click', () => {
        const nextLine = window.lyricsEngine.swapSingleLine(line.family, line.text);
        state.currentSong.sections[secIdx].lines[lineIdx].text = nextLine;
        input.value = nextLine;
        syl.textContent = `${window.lyricsEngine.countSyllables(nextLine)}s`;
        updateLyricsWordCount();
      });

      row.append(input, syl, swapBtn);
      card.appendChild(row);
    });

    container.appendChild(card);
  });

  updateLyricsWordCount();
}

function updateLyricsWordCount() {
  if (!state.currentSong) return;
  const words = state.currentSong.sections
    .flatMap((s) => s.lines.map((l) => l.text))
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  $('#wordCountBadge').textContent = `${words} words`;
}

function getLyricsPlainText() {
  if (!state.currentSong) return '';
  const title = $('#songTitleInput').value.trim() || 'Untitled Song';
  const lines = [`${title}`, `Chords: ${state.currentSong.chords}`, ''];
  state.currentSong.sections.forEach((sec) => {
    lines.push(`[${sec.label}]`);
    sec.lines.forEach((l) => lines.push(l.text));
    lines.push('');
  });
  return lines.join('\n');
}

function runRhymeFinder(word) {
  const query = word || $('#rhymeInput').value;
  $('#rhymeInput').value = query;
  const { perfect, slant } = window.lyricsEngine.findRhymes(query);
  const el = $('#rhymeResults');
  el.innerHTML = '';

  perfect.forEach((w) => {
    const chip = document.createElement('span');
    chip.className = 'rhyme-chip';
    chip.textContent = w;
    el.appendChild(chip);
  });
  slant.forEach((w) => {
    const chip = document.createElement('span');
    chip.className = 'rhyme-chip slant';
    chip.title = 'Slant / near rhyme';
    chip.textContent = w;
    el.appendChild(chip);
  });
}

function getSavedSongs() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.songs) || '[]'); }
  catch { return []; }
}

function renderSavedSongs() {
  const list = $('#savedSongsList');
  const songs = getSavedSongs();
  $('#savedSongsCount').textContent = String(songs.length);
  list.innerHTML = '';
  if (!songs.length) {
    list.innerHTML = '<p class="hint-text">No saved songs yet.</p>';
    return;
  }
  songs.forEach((s) => {
    const item = document.createElement('div');
    item.className = 'saved-item';
    item.innerHTML = `
      <div>
        <strong>${s.title}</strong>
        <small>${s.genre} • ${s.mood}</small>
      </div>
      <div class="inline-row">
        <button class="btn btn-xs btn-secondary">Open</button>
        <button class="btn btn-xs">✕</button>
      </div>
    `;
    const [openBtn, delBtn] = item.querySelectorAll('button');
    openBtn.addEventListener('click', () => {
      state.currentSong = s;
      renderLyrics();
      toast(`Opened "${s.title}"`);
    });
    delBtn.addEventListener('click', () => {
      const next = getSavedSongs().filter((x) => x.createdAt !== s.createdAt);
      localStorage.setItem(STORAGE_KEYS.songs, JSON.stringify(next));
      renderSavedSongs();
    });
    list.appendChild(item);
  });
}

// ==================== TEACH ME TAB ====================
function renderTeachScaleExplorer() {
  const root = state.teachRoot;
  const scale = state.teachScale;
  const noteNames = getScaleNoteNames(root, scale);

  const notesRow = $('#teachScaleNotes');
  notesRow.innerHTML = '';
  noteNames.forEach((n, idx) => {
    const pill = document.createElement('span');
    pill.className = 'note-pill' + (idx === 0 ? ' root' : '');
    pill.textContent = idx === 0 ? `${n} (Root)` : n;
    notesRow.appendChild(pill);
  });

  buildPiano($('#teachPiano'), {
    root,
    scale,
    highlight: true,
    showShortcuts: false,
    onNote: (n) => {
      window.soundEngine.trigger('epiano', null, { note: n, volume: 0.72 });
      updateAudioStatus();
    },
  });

  const chordsRow = $('#teachChordsRow');
  chordsRow.innerHTML = '';
  const chords = getDiatonicChords(root, scale);
  chords.forEach((ch) => {
    const btn = document.createElement('button');
    btn.className = 'chord-btn';
    btn.innerHTML = `${ch.name}<small>${ch.roman} • ${ch.notes.map((x) => x.replace(/\d/, '')).join('-')}</small>`;
    btn.addEventListener('click', () => {
      window.soundEngine.playChord(ch.notes, 'epiano', 0.65);
      updateAudioStatus();
    });
    chordsRow.appendChild(btn);
  });
}

function renderRhythmLessons() {
  const grid = $('#rhythmLessonsGrid');
  grid.innerHTML = '';

  RHYTHM_LESSONS.forEach((lesson) => {
    const card = document.createElement('div');
    card.className = 'lesson-card';
    const makeRow = (label, steps, color) => {
      const dots = Array.from({ length: 16 }, (_, i) =>
        `<span class="mini-dot ${steps.includes(i) ? 'on' : ''}" style="--dot-color:${color}"></span>`
      ).join('');
      return `<div class="mini-seq-row"><span class="mini-seq-label">${label}</span>${dots}</div>`;
    };

    card.innerHTML = `
      <h4>${lesson.name} <span class="badge-muted">${lesson.bpm} BPM</span></h4>
      <p class="hint-text">${lesson.desc}</p>
      <div>
        ${makeRow('KICK', lesson.kick, '#39ff14')}
        ${makeRow('SNARE', lesson.snare, '#bf5af2')}
        ${makeRow('HAT', lesson.hihat, '#67e8f9')}
      </div>
      <div class="inline-row">
        <button class="btn btn-xs btn-secondary hear-btn">▶ Hear Groove</button>
        <button class="btn btn-xs btn-primary load-btn">Send to Beat Maker →</button>
      </div>
    `;

    card.querySelector('.hear-btn').addEventListener('click', () => {
      playMiniPattern(lesson);
    });
    card.querySelector('.load-btn').addEventListener('click', () => {
      $('#presetSelect').value = lesson.id;
      loadPreset(lesson.id);
      switchTab('beatmaker');
    });
    grid.appendChild(card);
  });
}

function playMiniPattern(lesson) {
  const ctx = window.soundEngine.ensureContext();
  updateAudioStatus();
  const stepDur = (60 / lesson.bpm) / 4;
  const now = ctx.currentTime + 0.03;
  for (let i = 0; i < 16; i++) {
    const t = now + i * stepDur;
    if (lesson.kick.includes(i)) window.soundEngine.trigger('kick', t, { volume: 0.9 });
    if (lesson.snare.includes(i)) window.soundEngine.trigger('snare', t, { volume: 0.8 });
    if (lesson.hihat.includes(i)) window.soundEngine.trigger('hihat', t, { volume: 0.48 });
  }
}

function renderSongwritingLessons() {
  const grid = $('#songwritingLessonsGrid');
  grid.innerHTML = '';
  SONGWRITING_LESSONS.forEach((l) => {
    const card = document.createElement('div');
    card.className = 'lesson-card';
    card.innerHTML = `
      <span class="module-tag ${l.tagClass}">${l.tag}</span>
      <h4>${l.title}</h4>
      <ul style="padding-left:16px; display:flex; flex-direction:column; gap:6px; font-size:12.5px; color:var(--text-muted);">
        ${l.points.map((p) => `<li>${p}</li>`).join('')}
      </ul>
    `;
    grid.appendChild(card);
  });
}

function renderInstrumentGuide() {
  const grid = $('#instrumentGuideGrid');
  grid.innerHTML = '';
  INSTRUMENTS.forEach((inst) => {
    const card = document.createElement('div');
    card.className = 'lesson-card';
    card.innerHTML = `
      <h4>
        <span><span class="track-dot" style="display:inline-block;margin-right:6px;background:${inst.color}"></span>${inst.name}</span>
        <span class="badge-muted">${inst.catLabel}</span>
      </h4>
      <p class="hint-text">${inst.role}</p>
      <div style="font-size:11px; color:var(--text-muted); font-family:var(--mono);">${inst.freqLabel}</div>
      <div class="inst-freq-bar">
        <span class="inst-freq-fill" style="left:${inst.freqRange[0]}%; width:${inst.freqRange[1] - inst.freqRange[0]}%; background:${inst.color}"></span>
      </div>
      <button class="btn btn-xs btn-secondary">🔊 Listen</button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      window.soundEngine.trigger(inst.id, null, { note: inst.defaultNote || 'C4', volume: 0.78 });
      updateAudioStatus();
    });
    grid.appendChild(card);
  });
}

function renderQuiz() {
  const box = $('#quizContainer');
  const q = QUIZ_QUESTIONS[state.quizIndex];
  box.innerHTML = `
    <div class="quiz-header">
      <span class="badge-accent">Question ${state.quizIndex + 1} / ${QUIZ_QUESTIONS.length}</span>
      <span class="badge-muted">Score: ${state.quizScore} • Streak: ${state.quizStreak}🔥</span>
    </div>
    <p class="quiz-question">${q.q}</p>
    ${q.sound ? '<button id="quizListenBtn" class="btn btn-secondary btn-sm">🔊 Play Sound Clip</button>' : ''}
    <div class="quiz-options">
      ${q.options.map((opt, idx) => `<button class="quiz-opt" data-idx="${idx}">${opt}</button>`).join('')}
    </div>
    <div id="quizFeedback" class="quiz-feedback hidden"></div>
    <div class="inline-row" style="margin-top:10px;">
      <button id="quizNextBtn" class="btn btn-primary btn-sm hidden">Next Question →</button>
    </div>
  `;

  if (q.sound) {
    $('#quizListenBtn').addEventListener('click', () => {
      if (q.sound.type === 'chord') {
        window.soundEngine.playChord(q.sound.notes, 'epiano', 0.65);
      } else if (q.sound.type === 'beat') {
        playMiniPattern(RHYTHM_LESSONS.find((l) => l.id === q.sound.pattern));
      } else if (q.sound.type === 'inst') {
        window.soundEngine.trigger(q.sound.id, null, { note: 'C2', volume: 0.85 });
      }
      updateAudioStatus();
    });
  }

  $$('.quiz-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.quizAnswered) return;
      state.quizAnswered = true;
      const chosen = Number(btn.dataset.idx);
      const isRight = chosen === q.answer;
      if (isRight) {
        state.quizScore++;
        state.quizStreak++;
        btn.classList.add('correct');
      } else {
        state.quizStreak = 0;
        btn.classList.add('wrong');
        $(`.quiz-opt[data-idx="${q.answer}"]`).classList.add('correct');
      }
      $$('.quiz-opt').forEach((b) => { b.disabled = true; });
      const fb = $('#quizFeedback');
      fb.classList.remove('hidden');
      fb.innerHTML = `<strong>${isRight ? '✅ Spot on!' : '💡 Not quite:'}</strong> ${q.explain}`;
      $('#quizNextBtn').classList.remove('hidden');
    });
  });

  $('#quizNextBtn').addEventListener('click', () => {
    state.quizAnswered = false;
    state.quizIndex = (state.quizIndex + 1) % QUIZ_QUESTIONS.length;
    if (state.quizIndex === 0) {
      toast(`🎉 Round complete! Score: ${state.quizScore}`);
      state.quizScore = 0;
    }
    renderQuiz();
  });
}

function updateTeachProgress() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.progress) || '{}');
  const checkboxes = $$('input[data-lesson-id]');
  let done = 0;
  checkboxes.forEach((cb) => {
    cb.checked = !!saved[cb.dataset.lessonId];
    if (cb.checked) done++;
  });
  const total = checkboxes.length;
  $('#teachProgressText').textContent = `${done} / ${total} Completed`;
  $('#teachProgressFill').style.width = `${Math.round((done / total) * 100)}%`;
}

// ==================== HELP ME TAB ====================
function renderDoctor() {
  const grid = $('#doctorSymptomsGrid');
  grid.innerHTML = '';
  SONG_DOCTOR_ITEMS.forEach((item) => {
    const btn = document.createElement('button');
    btn.className = 'doctor-btn';
    btn.textContent = item.symptom;
    btn.dataset.searchText = `${item.symptom} ${item.title} ${item.tips.join(' ')}`.toLowerCase();
    btn.addEventListener('click', () => {
      $$('.doctor-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const box = $('#doctorSolutionBox');
      box.classList.remove('hidden');
      box.innerHTML = `
        <h4>${item.title}</h4>
        <ul>${item.tips.map((t) => `<li>${t}</li>`).join('')}</ul>
        <button id="doctorActionBtn" class="btn btn-primary btn-sm">${item.actionLabel}</button>
      `;
      $('#doctorActionBtn').addEventListener('click', () => {
        if (item.actionTab) switchTab(item.actionTab);
        else if (item.actionFn === 'boostSwing') {
          state.swing = 22;
          syncControlsUI();
          switchTab('beatmaker');
          toast('Swing set to 22% for instant bounce!');
        } else if (item.actionFn === 'showLowEnd') {
          state.instrumentFilter = 'bass';
          $$('#instrumentFilters .pill').forEach((p) => p.classList.toggle('active', p.dataset.filter === 'bass'));
          renderSequencer();
          switchTab('beatmaker');
        } else if (item.actionFn === 'newChallenge') {
          generateChallenge();
        } else if (item.actionFn === 'testAudio') {
          runAudioTest();
        }
      });
    });
    grid.appendChild(btn);
  });
}

function renderShortcuts() {
  $('#shortcutsBody').innerHTML = SHORTCUTS_DATA.map(
    (s) => `<tr><td><span class="kbd">${s.key}</span></td><td>${s.action}</td></tr>`
  ).join('');
}

function renderFAQs() {
  const list = $('#faqAccordion');
  list.innerHTML = '';
  FAQ_DATA.forEach((f, idx) => {
    const item = document.createElement('div');
    item.className = 'faq-item' + (idx === 0 ? ' open' : '');
    item.dataset.searchText = `${f.q} ${f.a}`.toLowerCase();
    item.innerHTML = `
      <button class="faq-question"><span>${f.q}</span><span>▾</span></button>
      <div class="faq-answer">${f.a}</div>
    `;
    item.querySelector('.faq-question').addEventListener('click', () => {
      item.classList.toggle('open');
    });
    list.appendChild(item);
  });
}

function generateChallenge() {
  const genre = CHALLENGE_POOLS.genres[Math.floor(Math.random() * CHALLENGE_POOLS.genres.length)];
  const mood = CHALLENGE_POOLS.moods[Math.floor(Math.random() * CHALLENGE_POOLS.moods.length)];
  const topic = CHALLENGE_POOLS.topics[Math.floor(Math.random() * CHALLENGE_POOLS.topics.length)];
  const twist = CHALLENGE_POOLS.twists[Math.floor(Math.random() * CHALLENGE_POOLS.twists.length)];
  state.currentChallenge = { genre, mood, topic, twist };

  $('#challengeOutput').innerHTML = `
    <div><strong>Genre:</strong> ${genre} &nbsp;•&nbsp; <strong>Mood:</strong> ${mood}</div>
    <div><strong>Theme:</strong> “${topic}”</div>
    <div style="color:#fde68a;"><strong>Twist:</strong> ${twist}</div>
  `;
}

function updateAudioStatus() {
  const ctx = window.soundEngine.ctx;
  const pill = $('#audioStatusPill');
  if (!ctx) {
    pill.textContent = 'Audio Ready on First Click';
  } else if (ctx.state === 'running') {
    pill.textContent = `Audio Active (${ctx.sampleRate / 1000} kHz)`;
  } else {
    pill.textContent = 'Audio Suspended — Click Test';
  }
}

function runAudioTest() {
  window.soundEngine.playTestChime();
  updateAudioStatus();
  toast('🔊 Audio engine working! You should hear a chime.');
}

// ==================== WIRE EVENTS & INIT ====================
function bindEvents() {
  // Tabs
  $$('.tab-btn').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
  $$('[data-jump-tab]').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.jumpTab)));

  // Global Transport
  $('#globalPlayBtn').addEventListener('click', togglePlay);
  $('#globalStopBtn').addEventListener('click', stopBeat);
  $('#toggleBeatWithLyricsBtn').addEventListener('click', togglePlay);

  // Beat Controls
  $('#presetSelect').addEventListener('change', (e) => loadPreset(e.target.value));
  $('#bpmSlider').addEventListener('input', (e) => {
    state.bpm = Number(e.target.value);
    syncControlsUI();
  });
  $('#tapTempoBtn').addEventListener('click', () => {
    const now = performance.now();
    state.tapTimes = state.tapTimes.filter((t) => now - t < 2500);
    state.tapTimes.push(now);
    if (state.tapTimes.length >= 2) {
      const diffs = state.tapTimes.slice(1).map((t, i) => t - state.tapTimes[i]);
      const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      state.bpm = Math.max(60, Math.min(200, Math.round(60000 / avg)));
      syncControlsUI();
    }
  });
  $('#swingSlider').addEventListener('input', (e) => {
    state.swing = Number(e.target.value);
    $('#swingValue').textContent = `${state.swing}%`;
  });
  $('#keySelect').addEventListener('change', (e) => {
    state.key = e.target.value;
    renderLivePiano();
    toast(`Key changed to ${KEY_SIGNATURES[state.key].label}`);
  });
  $('#reverbSlider').addEventListener('input', (e) => {
    state.reverb = Number(e.target.value);
    $('#reverbValue').textContent = `${state.reverb}%`;
    window.soundEngine.setReverb(state.reverb / 100);
  });
  $('#delaySlider').addEventListener('input', (e) => {
    state.delay = Number(e.target.value);
    $('#delayValue').textContent = `${state.delay}%`;
    window.soundEngine.setDelay(state.delay / 100);
  });
  $('#masterVolSlider').addEventListener('input', (e) => {
    state.masterVol = Number(e.target.value);
    $('#masterVolValue').textContent = `${state.masterVol}%`;
    window.soundEngine.setMasterVolume(state.masterVol / 100);
  });

  // Filters & Bars
  $$('#instrumentFilters .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      $$('#instrumentFilters .pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.instrumentFilter = pill.dataset.filter;
      renderSequencer();
    });
  });

  $$('#barSwitcher [data-bar]').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('#barSwitcher [data-bar]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeBar = Number(btn.dataset.bar);
      renderSequencer();
    });
  });
  $('#twoBarToggle').addEventListener('change', (e) => {
    state.twoBar = e.target.checked;
    toast(state.twoBar ? '32-Step Loop enabled (Bar 1 + Bar 2)' : '16-Step Loop enabled');
  });

  $('#randomizeBeatBtn').addEventListener('click', randomizeBeat);
  $('#clearBeatBtn').addEventListener('click', () => {
    state.grid = createEmptyGrid();
    renderSequencer();
    toast('Sequencer cleared.');
  });

  // Save/Load/Export
  $('#saveProjectBtn').addEventListener('click', saveCurrentBeat);
  $('#loadProjectBtn').addEventListener('click', openSavedBeatsModal);
  $('#closeModalBtn').addEventListener('click', () => $('#savedBeatsModal').classList.add('hidden'));
  $('#savedBeatsModal').addEventListener('click', (e) => {
    if (e.target.id === 'savedBeatsModal') $('#savedBeatsModal').classList.add('hidden');
  });

  $('#exportWavBtn').addEventListener('click', async () => {
    toast('⏳ Rendering WAV audio...');
    try {
      const blob = await window.soundEngine.exportWav({
        grid: state.grid,
        volumes: state.volumes,
        mutes: state.mutes,
        solos: state.solos,
        notes: state.notes,
        bpm: state.bpm,
        swing: state.swing,
        twoBar: state.twoBar,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `musicallyperfection-beat-${state.bpm}bpm.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('✅ Downloaded WAV beat!');
    } catch (err) {
      console.error(err);
      toast('Could not export WAV in this browser.');
    }
  });

  // Live Keyboard Deck
  const liveSelect = $('#liveInstrumentSelect');
  INSTRUMENTS.filter((i) => i.pitched).forEach((i) => {
    const opt = document.createElement('option');
    opt.value = i.id;
    opt.textContent = i.name;
    if (i.id === state.liveInstrument) opt.selected = true;
    liveSelect.appendChild(opt);
  });
  liveSelect.addEventListener('change', (e) => { state.liveInstrument = e.target.value; });
  $('#chordModeToggle').addEventListener('change', (e) => { state.chordMode = e.target.checked; });
  $('#highlightScaleToggle').addEventListener('change', (e) => {
    state.highlightScale = e.target.checked;
    renderLivePiano();
  });
  $('#toggleDeckBtn').addEventListener('click', (e) => {
    const body = $('#liveDeckBody');
    const hidden = body.classList.toggle('hidden');
    e.target.textContent = hidden ? 'Expand' : 'Collapse';
  });

  // Lyrics events
  $('#generateLyricsBtn').addEventListener('click', () => generateAndRenderLyrics(false));
  $$('#topicChips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      $('#lyricTopic').value = chip.dataset.topic;
      generateAndRenderLyrics(false);
    });
  });
  $('#findRhymeBtn').addEventListener('click', () => runRhymeFinder());
  $('#rhymeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') runRhymeFinder(); });
  $$('#rhymeQuickWords .chip').forEach((chip) => {
    chip.addEventListener('click', () => runRhymeFinder(chip.dataset.rhyme));
  });
  $('#copyLyricsBtn').addEventListener('click', () => {
    navigator.clipboard?.writeText(getLyricsPlainText());
    toast('📋 Lyrics copied to clipboard!');
  });
  $('#downloadLyricsBtn').addEventListener('click', () => {
    const blob = new Blob([getLyricsPlainText()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${($('#songTitleInput').value || 'lyrics').toLowerCase().replace(/\s+/g, '-')}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('⬇ Downloaded lyrics .txt!');
  });
  $('#saveLyricsBtn').addEventListener('click', () => {
    if (!state.currentSong) return;
    state.currentSong.title = $('#songTitleInput').value.trim() || 'Untitled';
    const songs = getSavedSongs();
    songs.unshift({ ...state.currentSong, createdAt: Date.now() });
    localStorage.setItem(STORAGE_KEYS.songs, JSON.stringify(songs.slice(0, 20)));
    renderSavedSongs();
    toast(`💾 Saved "${state.currentSong.title}"`);
  });

  // Teach Me events
  $$('#teachFilters .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      $$('#teachFilters .pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      const filter = pill.dataset.teachFilter;
      $$('.teach-module').forEach((mod) => {
        mod.classList.toggle('hidden', filter !== 'all' && mod.dataset.teachCat !== filter);
      });
    });
  });

  $('#teachRootSelect').addEventListener('change', (e) => {
    state.teachRoot = e.target.value;
    renderTeachScaleExplorer();
  });
  $('#teachScaleSelect').addEventListener('change', (e) => {
    state.teachScale = e.target.value;
    renderTeachScaleExplorer();
  });
  $('#playScaleBtn').addEventListener('click', () => {
    const ctx = window.soundEngine.ensureContext();
    updateAudioStatus();
    const notes = getScaleNoteNames(state.teachRoot, state.teachScale).map((n) => `${n}4`);
    notes.push(`${state.teachRoot}5`);
    const now = ctx.currentTime + 0.03;
    notes.forEach((n, i) => window.soundEngine.trigger('epiano', now + i * 0.22, { note: n, volume: 0.68 }));
  });
  $('#playProgressionBtn').addEventListener('click', () => {
    const ctx = window.soundEngine.ensureContext();
    updateAudioStatus();
    const chords = getDiatonicChords(state.teachRoot, state.teachScale);
    const order = [0, 4, 5, 3]; // I - V - vi - IV
    const now = ctx.currentTime + 0.05;
    order.forEach((deg, idx) => {
      const ch = chords[deg] || chords[0];
      ch.notes.forEach((n) => window.soundEngine.trigger('epiano', now + idx * 0.85, { note: n, volume: 0.5 }));
    });
  });

  $$('input[data-lesson-id]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.progress) || '{}');
      saved[cb.dataset.lessonId] = cb.checked;
      localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(saved));
      updateTeachProgress();
    });
  });

  // Help Me events
  $('#testAudioBtn').addEventListener('click', runAudioTest);
  $('#newChallengeBtn').addEventListener('click', generateChallenge);
  $('#applyChallengeBtn').addEventListener('click', () => {
    if (!state.currentChallenge) return;
    const ch = state.currentChallenge;
    const presetKey = CHALLENGE_POOLS.presetMap[ch.genre] || 'afrobeats';
    $('#presetSelect').value = presetKey;
    loadPreset(presetKey, false);
    $('#lyricTopic').value = ch.topic;
    $('#lyricGenre').value = CHALLENGE_POOLS.lyricGenreMap[ch.genre] || 'pop';
    $('#lyricMood').value = ch.mood.toLowerCase();
    generateAndRenderLyrics(true);
    switchTab('beatmaker');
    toast(`⚡ Applied "${ch.genre}" challenge to Beat Maker & Lyrics!`);
  });
  $('#helpExportTipBtn').addEventListener('click', () => {
    switchTab('beatmaker');
    toast('Click "⬇ Export WAV" at the top right to download your track!');
  });
  $('#helpSearchInput').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase().trim();
    $$('.doctor-btn, .faq-item').forEach((el) => {
      const hay = el.dataset.searchText || el.textContent.toLowerCase();
      el.classList.toggle('hidden', q && !hay.includes(q));
    });
  });

  // Global Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
    if (typing) return;

    if (e.code === 'Space') {
      e.preventDefault();
      togglePlay();
      return;
    }

    const k = e.key.toLowerCase();
    if (k === 'r' && state.activeTab === 'beatmaker') {
      randomizeBeat();
      return;
    }
    if (k === 'm') {
      window.soundEngine.setMuted(!window.soundEngine.muted);
      toast(window.soundEngine.muted ? '🔇 Master Muted' : '🔊 Master Unmuted');
      return;
    }

    // 1-8 drum pads
    const padInst = INSTRUMENTS.find((i) => i.padKey === k);
    if (padInst) {
      triggerDrumPad(padInst.id);
      return;
    }

    // Live keyboard piano mapping
    const pianoKey = PIANO_LAYOUT.find((p) => p.key === k);
    if (pianoKey && state.activeTab === 'beatmaker') {
      playLiveNote(pianoKey.note);
      const el = $(`#livePiano .piano-key[data-note="${pianoKey.note}"]`);
      if (el) {
        el.classList.add('pressed');
        setTimeout(() => el.classList.remove('pressed'), 160);
      }
    }
  });
}

function getUsers() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.users) || '[]'); }
  catch { return []; }
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
}

function getCurrentUser() {
  const email = localStorage.getItem(STORAGE_KEYS.session);
  if (!email) return null;
  return getUsers().find((u) => u.email === email) || null;
}

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (window.crypto && window.crypto.subtle) {
    const enc = new TextEncoder().encode(input);
    const buf = await window.crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback hash for non-secure contexts
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function makeSalt() {
  if (window.crypto && window.crypto.getRandomValues) {
    const arr = new Uint8Array(12);
    window.crypto.getRandomValues(arr);
    return Array.from(arr).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function setAuthMode(mode) {
  const isSignIn = mode === 'signin';
  $('#authModeSignIn').classList.toggle('active', isSignIn);
  $('#authModeSignUp').classList.toggle('active', !isSignIn);
  $('#signInForm').classList.toggle('hidden', !isSignIn);
  $('#signUpForm').classList.toggle('hidden', isSignIn);
  $('#signInError').classList.add('hidden');
  $('#signUpError').classList.add('hidden');
}

function showAuthError(elId, msg) {
  const el = $(`#${elId}`);
  el.textContent = msg;
  el.classList.remove('hidden');
}

function updatePasswordStrength(pw) {
  const fill = $('#pwStrengthFill');
  const label = $('#pwStrengthLabel');
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw)) score++;

  if (!pw) {
    fill.style.width = '0%';
    label.textContent = 'Use 6+ characters with numbers or symbols for stronger security.';
  } else if (score <= 1) {
    fill.style.width = '30%';
    fill.style.background = '#d946ef';
    label.textContent = 'Weak — try adding numbers or extra length.';
  } else if (score <= 2) {
    fill.style.width = '65%';
    fill.style.background = '#67e8f9';
    label.textContent = 'Good password!';
  } else {
    fill.style.width = '100%';
    fill.style.background = '#39ff14';
    label.textContent = 'Strong password!';
  }
}

function renderAccountUI() {
  const user = getCurrentUser();
  const tabBtn = $('.tab-btn-account');
  const tabLabel = $('#accountTabLabel');
  const tabIcon = $('#accountTabIcon');
  const authWrap = $('#authCardWrap');
  const dashboard = $('#accountDashboard');

  if (!user) {
    tabBtn.classList.remove('signed-in');
    tabIcon.textContent = '🔐';
    tabLabel.textContent = 'Sign In / Sign Up';
    authWrap.classList.remove('hidden');
    dashboard.classList.add('hidden');
    return;
  }

  const firstName = user.name.trim().split(/\s+/)[0];
  tabBtn.classList.add('signed-in');
  tabIcon.textContent = '👤';
  tabLabel.textContent = firstName;

  authWrap.classList.add('hidden');
  dashboard.classList.remove('hidden');

  const initials = user.name
    .trim()
    .split(/\s+/)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'MP';

  $('#profileAvatar').textContent = initials;
  $('#profileName').textContent = user.name;
  $('#profileRoleBadge').textContent = user.role || 'Producer';
  $('#profileEmail').textContent = user.email;
  $('#profileJoined').textContent = `Member since ${user.joined || 'today'}`;
  $('#editProfileName').value = user.name;
  $('#editProfileRole').value = user.role || 'Producer';

  const savedBeats = getSavedBeats().length;
  const savedSongs = getSavedSongs().length;
  const prog = JSON.parse(localStorage.getItem(STORAGE_KEYS.progress) || '{}');
  const doneCount = Object.values(prog).filter(Boolean).length;
  $('#statSavedBeats').textContent = String(savedBeats);
  $('#statSavedSongs').textContent = String(savedSongs);
  $('#statLessonsDone').textContent = `${doneCount} / 5`;

  const nextBillEl = $('#profileNextBilling');
  if (nextBillEl) nextBillEl.textContent = getNextThirdOfMonth();
}

function getNextThirdOfMonth() {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth();
  if (now.getDate() >= 3) {
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }
  const nextDate = new Date(year, month, 3);
  return nextDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
}

function bindAccountEvents() {
  $('#authModeSignIn').addEventListener('click', () => setAuthMode('signin'));
  $('#authModeSignUp').addEventListener('click', () => setAuthMode('signup'));
  $('#jumpToSignUpBtn').addEventListener('click', () => setAuthMode('signup'));
  $('#jumpToSignInBtn').addEventListener('click', () => setAuthMode('signin'));

  $$('.toggle-pw-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = $(`#${btn.dataset.target}`);
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.textContent = isHidden ? 'Hide' : 'Show';
    });
  });

  $('#signUpPassword').addEventListener('input', (e) => {
    updatePasswordStrength(e.target.value);
  });

  $('#signUpForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#signUpName').value.trim();
    const email = $('#signUpEmail').value.trim().toLowerCase();
    const pw = $('#signUpPassword').value;
    const confirm = $('#signUpConfirm').value;

    if (name.length < 2) return showAuthError('signUpError', 'Please enter your name (at least 2 characters).');
    if (!email.includes('@')) return showAuthError('signUpError', 'Please enter a valid email address.');
    if (pw.length < 6) return showAuthError('signUpError', 'Password must be at least 6 characters long.');
    if (pw !== confirm) return showAuthError('signUpError', 'Passwords do not match. Please double-check.');

    const users = getUsers();
    if (users.some((u) => u.email === email)) {
      return showAuthError('signUpError', 'An account with this email already exists. Try signing in instead!');
    }

    const salt = makeSalt();
    const passwordHash = await hashPassword(pw, salt);
    users.push({
      name,
      email,
      salt,
      passwordHash,
      role: 'Producer',
      plan: 'Monthly Studio ($10.00/mo)',
      billingDay: 3,
      joined: new Date().toLocaleDateString(),
    });
    saveUsers(users);
    localStorage.setItem(STORAGE_KEYS.session, email);
    $('#signUpForm').reset();
    updatePasswordStrength('');
    renderAccountUI();
    toast(`🎉 Welcome to MusicallyPerfection, ${name}! Plan: $10.00/mo (3rd of each month).`);
  });

  $('#signInForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#signInEmail').value.trim().toLowerCase();
    const pw = $('#signInPassword').value;
    const user = getUsers().find((u) => u.email === email);
    if (!user) return showAuthError('signInError', 'No account found for that email. Try Sign Up first!');

    const checkHash = await hashPassword(pw, user.salt);
    if (checkHash !== user.passwordHash) {
      return showAuthError('signInError', 'Incorrect password. Please try again.');
    }

    localStorage.setItem(STORAGE_KEYS.session, email);
    $('#signInForm').reset();
    renderAccountUI();
    toast(`👋 Welcome back, ${user.name}!`);
  });

  $('#signOutBtn').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEYS.session);
    setAuthMode('signin');
    renderAccountUI();
    toast('Signed out of your account.');
  });

  $('#updateProfileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = localStorage.getItem(STORAGE_KEYS.session);
    if (!email) return;
    const users = getUsers();
    const idx = users.findIndex((u) => u.email === email);
    if (idx === -1) return;
    users[idx].name = $('#editProfileName').value.trim() || users[idx].name;
    users[idx].role = $('#editProfileRole').value;
    saveUsers(users);
    renderAccountUI();
    toast('✅ Profile updated!');
  });
}

function init() {
  bindEvents();
  bindAccountEvents();
  loadPreset('afrobeats', false);
  renderDrumPads();
  renderLivePiano();
  startVisualizer();

  // Lyrics initial state
  generateAndRenderLyrics(true);
  runRhymeFinder('night');
  renderSavedSongs();

  // Teach Me initial state
  renderTeachScaleExplorer();
  renderRhythmLessons();
  renderSongwritingLessons();
  renderInstrumentGuide();
  renderQuiz();
  updateTeachProgress();

  // Help Me initial state
  renderDoctor();
  renderShortcuts();
  renderFAQs();
  generateChallenge();
  updateAudioStatus();

  // Account initial state
  renderAccountUI();
}

document.addEventListener('DOMContentLoaded', init);

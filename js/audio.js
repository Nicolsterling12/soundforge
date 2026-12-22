// MusicallyPerfection Web Audio API Synthesizer & Offline WAV Export Engine

class MusicallyPerfectionAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.delayGain = null;
    this.analyser = null;
    this.noiseBuffer = null;

    this.masterVolume = 0.8;
    this.reverbAmount = 0.25;
    this.delayAmount = 0.15;
    this.muted = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.buildGraph(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  buildGraph(ctx, target) {
    const dest = target || ctx.destination;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.12;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.muted ? 0 : this.masterVolume;

    // Reverb send (algorithmic impulse response)
    const reverbNode = ctx.createConvolver();
    reverbNode.buffer = this.createReverbImpulse(ctx, 2.1, 2.4);
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = this.reverbAmount * 0.65;

    // Delay send
    const delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = 0.28;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.34;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 2600;
    const delayGain = ctx.createGain();
    delayGain.gain.value = this.delayAmount * 0.55;

    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(delayGain);
    delayGain.connect(compressor);

    reverbNode.connect(reverbGain);
    reverbGain.connect(compressor);

    compressor.connect(masterGain);

    const bus = {
      ctx,
      dry: compressor,
      reverb: reverbNode,
      delay: delayNode,
      noiseBuffer: this.createNoiseBuffer(ctx),
    };

    if (!target) {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      masterGain.connect(analyser);
      analyser.connect(dest);

      this.masterGain = masterGain;
      this.compressor = compressor;
      this.reverbNode = reverbNode;
      this.reverbGain = reverbGain;
      this.delayNode = delayNode;
      this.delayFeedback = delayFeedback;
      this.delayGain = delayGain;
      this.analyser = analyser;
      this.noiseBuffer = bus.noiseBuffer;
      this.mainBus = bus;
    } else {
      masterGain.connect(dest);
    }

    return bus;
  }

  createNoiseBuffer(ctx) {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  createReverbImpulse(ctx, duration, decay) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const channel = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        channel[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }

  setMasterVolume(val) {
    this.masterVolume = val;
    if (this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(val, this.ctx.currentTime, 0.02);
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.masterVolume, this.ctx.currentTime, 0.02);
    }
  }

  setReverb(val) {
    this.reverbAmount = val;
    if (this.reverbGain) {
      this.reverbGain.gain.setTargetAtTime(val * 0.65, this.ctx.currentTime, 0.03);
    }
  }

  setDelay(val) {
    this.delayAmount = val;
    if (this.delayGain) {
      this.delayGain.gain.setTargetAtTime(val * 0.55, this.ctx.currentTime, 0.03);
    }
  }

  syncDelayToBpm(bpm) {
    if (this.delayNode && this.ctx) {
      const dottedEighth = (60 / bpm) * 0.75;
      this.delayNode.delayTime.setTargetAtTime(Math.min(0.95, dottedEighth), this.ctx.currentTime, 0.05);
    }
  }

  // Trigger an instrument on either the live bus or an offline rendering bus
  trigger(instId, time, options = {}, busOverride = null) {
    const bus = busOverride || (this.ensureContext(), this.mainBus);
    const ctx = bus.ctx;
    const t = time != null ? time : ctx.currentTime;
    const vol = options.volume != null ? options.volume : 0.75;
    const note = options.note || 'C4';
    const freq = noteToFreq(note);

    switch (instId) {
      case 'kick': this.playKick(bus, t, vol); break;
      case 'snare': this.playSnare(bus, t, vol); break;
      case 'clap': this.playClap(bus, t, vol); break;
      case 'hihat': this.playHiHat(bus, t, vol, 0.055); break;
      case 'openhat': this.playHiHat(bus, t, vol, 0.34); break;
      case 'perc': this.playPerc(bus, t, vol, freq); break;
      case 'sub808': this.play808(bus, t, vol, freq); break;
      case 'synthbass': this.playSynthBass(bus, t, vol, freq); break;
      case 'epiano': this.playEPiano(bus, t, vol, freq); break;
      case 'piano': this.playPiano(bus, t, vol, freq); break;
      case 'guitar': this.playGuitar(bus, t, vol, freq); break;
      case 'pad': this.playPad(bus, t, vol, freq); break;
      case 'lead': this.playLead(bus, t, vol, freq); break;
      case 'marimba': this.playMarimba(bus, t, vol, freq); break;
      default: this.playEPiano(bus, t, vol, freq); break;
    }
  }

  connectSend(node, bus, revAmt = 0, delAmt = 0) {
    node.connect(bus.dry);
    if (revAmt > 0) {
      const rg = bus.ctx.createGain();
      rg.gain.value = revAmt;
      node.connect(rg);
      rg.connect(bus.reverb);
    }
    if (delAmt > 0) {
      const dg = bus.ctx.createGain();
      dg.gain.value = delAmt;
      node.connect(dg);
      dg.connect(bus.delay);
    }
  }

  playKick(bus, t, vol) {
    const ctx = bus.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.09);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.32);

    gain.gain.setValueAtTime(vol * 1.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

    // subtle punch click
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(280, t);
    click.frequency.exponentialRampToValueAtTime(60, t + 0.02);
    clickGain.gain.setValueAtTime(vol * 0.45, t);
    clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);

    osc.connect(gain);
    click.connect(clickGain);
    gain.connect(bus.dry);
    clickGain.connect(bus.dry);

    osc.start(t);
    osc.stop(t + 0.38);
    click.start(t);
    click.stop(t + 0.03);
  }

  playSnare(bus, t, vol) {
    const ctx = bus.ctx;
    // Noise burst
    const noise = ctx.createBufferSource();
    noise.buffer = bus.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 0.8;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(vol * 0.8, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    noise.connect(filter);
    filter.connect(nGain);
    this.connectSend(nGain, bus, 0.22, 0.06);
    noise.start(t);
    noise.stop(t + 0.19);

    // Tone body
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(115, t + 0.08);
    oGain.gain.setValueAtTime(vol * 0.55, t);
    oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(oGain);
    oGain.connect(bus.dry);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  playClap(bus, t, vol) {
    const ctx = bus.ctx;
    const bursts = [0, 0.011, 0.022];
    bursts.forEach((offset, i) => {
      const noise = ctx.createBufferSource();
      noise.buffer = bus.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1350;
      filter.Q.value = 1.6;
      const gain = ctx.createGain();
      const dur = i === 2 ? 0.18 : 0.03;
      gain.gain.setValueAtTime(vol * 0.65, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + dur);
      noise.connect(filter);
      filter.connect(gain);
      this.connectSend(gain, bus, 0.35, 0.12);
      noise.start(t + offset);
      noise.stop(t + offset + dur + 0.02);
    });
  }

  playHiHat(bus, t, vol, decay) {
    const ctx = bus.ctx;
    const noise = ctx.createBufferSource();
    noise.buffer = bus.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = decay > 0.15 ? 6200 : 7800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol * 0.45, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + decay);
    noise.connect(hp);
    hp.connect(gain);
    this.connectSend(gain, bus, decay > 0.15 ? 0.25 : 0.08, 0.05);
    noise.start(t);
    noise.stop(t + decay + 0.02);
  }

  playPerc(bus, t, vol, freq) {
    const ctx = bus.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = Math.max(160, Math.min(540, freq));
    osc.frequency.setValueAtTime(base * 1.45, t);
    osc.frequency.exponentialRampToValueAtTime(base, t + 0.045);
    gain.gain.setValueAtTime(vol * 0.65, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    this.connectSend(gain, bus, 0.28, 0.25);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  play808(bus, t, vol, freq) {
    const ctx = bus.ctx;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sine';
    sub.type = 'triangle';
    const f = Math.min(110, Math.max(36, freq));
    osc.frequency.setValueAtTime(f * 1.6, t);
    osc.frequency.exponentialRampToValueAtTime(f, t + 0.055);
    sub.frequency.setValueAtTime(f, t);

    filter.type = 'lowpass';
    filter.frequency.value = 260;

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol * 0.9, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.68);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.22;

    osc.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(bus.dry);

    osc.start(t);
    sub.start(t);
    osc.stop(t + 0.7);
    sub.stop(t + 0.7);
  }

  playSynthBass(bus, t, vol, freq) {
    const ctx = bus.ctx;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const f = Math.min(165, Math.max(41, freq));
    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(f, t);
    osc2.frequency.setValueAtTime(f * 0.5, t);

    filter.type = 'lowpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(1100, t);
    filter.frequency.exponentialRampToValueAtTime(180, t + 0.22);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol * 0.42, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    this.connectSend(gain, bus, 0.08, 0.08);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.32);
    osc2.stop(t + 0.32);
  }

  playEPiano(bus, t, vol, freq) {
    const ctx = bus.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const g2 = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.value = freq;
    osc2.frequency.value = freq * 2;
    g2.gain.setValueAtTime(0.24, t);
    g2.gain.exponentialRampToValueAtTime(0.01, t + 0.35);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol * 0.45, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    this.connectSend(gain, bus, 0.45, 0.2);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.95);
    osc2.stop(t + 0.95);
  }

  playPiano(bus, t, vol, freq) {
    const ctx = bus.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5000, freq * 8), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(500, freq * 2.2), t + 0.6);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol * 0.35, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);

    [1, 2, 3].forEach((h, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = freq * h;
      const hg = ctx.createGain();
      hg.gain.value = idx === 0 ? 0.8 : idx === 1 ? 0.25 : 0.09;
      osc.connect(hg);
      hg.connect(filter);
      osc.start(t);
      osc.stop(t + 0.9);
    });

    filter.connect(gain);
    this.connectSend(gain, bus, 0.42, 0.16);
  }

  playGuitar(bus, t, vol, freq) {
    const ctx = bus.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.5;
    filter.frequency.setValueAtTime(3200, t);
    filter.frequency.exponentialRampToValueAtTime(380, t + 0.26);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol * 0.38, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.46);

    osc.connect(filter);
    filter.connect(gain);
    this.connectSend(gain, bus, 0.32, 0.32);
    osc.start(t);
    osc.stop(t + 0.5);
  }

  playPad(bus, t, vol, freq) {
    const ctx = bus.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 980;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol * 0.18, t + 0.28);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.85);

    const ratios = [1, 1.498, 2]; // lush root + fifth + octave
    ratios.forEach((r, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 1 ? 'triangle' : 'sawtooth';
      osc.frequency.value = freq * r;
      osc.detune.value = (i - 1) * 7;
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + 1.9);
    });

    filter.connect(gain);
    this.connectSend(gain, bus, 0.65, 0.25);
  }

  playLead(bus, t, vol, freq) {
    const ctx = bus.ctx;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc.type = 'square';
    osc2.type = 'sawtooth';
    osc.frequency.value = freq;
    osc2.frequency.value = freq * 1.005;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, t);
    filter.frequency.exponentialRampToValueAtTime(1100, t + 0.25);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol * 0.24, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    this.connectSend(gain, bus, 0.45, 0.38);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.46);
    osc2.stop(t + 0.46);
  }

  playMarimba(bus, t, vol, freq) {
    const ctx = bus.ctx;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const og = ctx.createGain();
    osc.type = 'sine';
    overtone.type = 'sine';
    osc.frequency.value = freq;
    overtone.frequency.value = freq * 3.98;
    og.gain.setValueAtTime(0.18, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol * 0.52, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

    osc.connect(gain);
    overtone.connect(og);
    og.connect(gain);
    this.connectSend(gain, bus, 0.35, 0.28);

    osc.start(t);
    overtone.start(t);
    osc.stop(t + 0.35);
    overtone.stop(t + 0.12);
  }

  playChord(notes, instId = 'epiano', vol = 0.55) {
    this.ensureContext();
    const now = this.ctx.currentTime;
    notes.forEach((n, idx) => {
      this.trigger(instId, now + idx * 0.028, { note: n, volume: vol * 0.72 });
    });
  }

  playTestChime() {
    this.ensureContext();
    const now = this.ctx.currentTime;
    ['C4', 'E4', 'G4', 'C5'].forEach((n, i) => {
      this.trigger('epiano', now + i * 0.11, { note: n, volume: 0.55 });
    });
  }

  // Offline render current beat pattern to downloadable WAV Blob
  async exportWav({ grid, volumes, mutes, solos, notes, bpm, swing, twoBar }) {
    const sampleRate = 44100;
    const totalSteps = twoBar ? 32 : 16;
    const stepDur = (60 / bpm) / 4;
    const tailSec = 1.6;
    const duration = totalSteps * stepDur + tailSec;
    const offCtx = new OfflineAudioContext(2, Math.ceil(sampleRate * duration), sampleRate);
    const bus = this.buildGraph(offCtx, offCtx.destination);

    const anySolo = Object.values(solos).some(Boolean);
    for (let step = 0; step < totalSteps; step++) {
      const swingOffset = step % 2 === 1 ? (swing / 100) * stepDur * 0.65 : 0;
      const t = step * stepDur + swingOffset;
      INSTRUMENTS.forEach((inst) => {
        if (!grid[inst.id] || !grid[inst.id][step]) return;
        if (anySolo ? !solos[inst.id] : mutes[inst.id]) return;
        this.trigger(inst.id, t, {
          volume: volumes[inst.id] ?? inst.defaultVol,
          note: notes[inst.id] || inst.defaultNote || 'C4',
        }, bus);
      });
    }

    const rendered = await offCtx.startRendering();
    return this.audioBufferToWav(rendered);
  }

  audioBufferToWav(buffer) {
    const numCh = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const length = buffer.length * numCh * 2 + 44;
    const out = new ArrayBuffer(length);
    const view = new DataView(out);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };

    writeStr(0, 'RIFF');
    view.setUint32(4, length - 8, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numCh, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numCh * 2, true);
    view.setUint16(32, numCh * 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, length - 44, true);

    const channels = [];
    for (let i = 0; i < numCh; i++) channels.push(buffer.getChannelData(i));
    let offset = 44;
    for (let i = 0; i < buffer.length; i++) {
      for (let ch = 0; ch < numCh; ch++) {
        let s = Math.max(-1, Math.min(1, channels[ch][i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        offset += 2;
      }
    }
    return new Blob([view], { type: 'audio/wav' });
  }
}

window.soundEngine = new MusicallyPerfectionAudio();

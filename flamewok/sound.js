// All audio is synthesized locally. Call unlock from a user gesture.
(() => {
  'use strict';
  let ctx, hiss, timer, nextBeat, step = 0, fireUntil = 0;
  let sound = true, music = false;
  const fx = new Set(), band = new Set();
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);

  function unlock() {
    if (document.hidden) return;
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        const limit = ctx.createDynamicsCompressor();
        limit.threshold.value = -13;
        limit.ratio.value = 6;
        limit.knee.value = 6;
        limit.attack.value = .002;
        limit.release.value = .12;
        const master = ctx.createGain();
        master.gain.value = .72;
        limit.connect(master).connect(ctx.destination);
        for (const bus of [fx, band]) {
          bus.gain = ctx.createGain();
          bus.gain.gain.value = bus === fx ? .74 : .33;
          bus.gain.connect(limit);
        }
        hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      startMusic();
    } catch { /* Keep playing on devices with unavailable audio. */ }
  }

  function mute(bus) {
    for (const source of bus) source.stop();
    bus.clear();
  }

  function voice(bus, src, out, time, volume, duration, attack) {
    if (bus.size >= (bus === fx ? 32 : 12)) {
      // Prefer the latest input during a flurry of taps.
      const oldest = bus.values().next().value;
      oldest.stop();
      bus.delete(oldest);
    }
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(volume, time + attack);
    env.gain.exponentialRampToValueAtTime(.0001, time + duration);
    out.connect(env).connect(bus.gain);
    bus.add(src);
    src.onended = () => bus.delete(src);
    src.start(time);
    src.stop(time + duration + .005);
  }

  function tone(time, freq, vol, dur, type = 'sine', end = freq, bus = fx) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    if (freq !== end) osc.frequency.exponentialRampToValueAtTime(end, time + dur * .6);
    voice(bus, osc, osc, time, vol, dur, .004);
  }

  function air(time, freq, end, vol, dur, attack = .005, bus = fx) {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    src.buffer = hiss;
    filter.type = 'bandpass';
    filter.Q.value = .8;
    filter.frequency.setValueAtTime(freq, time);
    filter.frequency.exponentialRampToValueAtTime(end, time + dur);
    src.connect(filter);
    voice(bus, src, filter, time, vol, dur, attack);
  }

  function bell(t, midi, vol, dur = .4) {
    const f = hz(midi);
    tone(t, f, vol, dur);
    tone(t, f * 2.71, vol * .24, dur * .5);
  }

  function play(name, index = 0) {
    if (!ctx || document.hidden) return;
    if (!Number.isFinite(index)) index = 0;
    const t = ctx.currentTime + .005;
    if (name === 'toss' || name === 'blaze') fireUntil = t + 6;
    if (name === 'burn' || name === 'serve') fireUntil = t;
    if (!sound) return;
    const arpeggio = (notes, interval, vol = .16) =>
      notes.forEach((n, i) => bell(t + i * interval, n, vol, .52));
    switch (name) {
      case 'tap':
        tone(t, 620, .15, .07, 'triangle', 355);
        break;
      case 'select':
        tone(t, 370, .15, .08, 'triangle', 650);
        bell(t + .025, 74 + Math.min(3, Math.max(0, index)) * 2, .095, .2);
        break;
      case 'deselect': tone(t, 540, .14, .125, 'triangle', 255); break;
      case 'open': arpeggio([69, 76], .045, .105); break;
      case 'back': arpeggio([71, 66], .045, .09); break;
      case 'toss':
      case 'blaze': {
        const big = name === 'blaze';
        // Wok rim, rushing gas, frying oil, then individual droplets.
        bell(t, 70, .1, .2);
        tone(t, 210, .2, .22, 'triangle', 77);
        air(t, big ? 130 : 270, 1260, big ? 1.2 : .83, big ? .93 : .65, .11);
        air(t + .11, 5500, 3200, .22, .77, .065);
        for (let i = 0; i < 6; i++)
          air(t + .18 + i * .05 + Math.random() * .035, 4500, 1100, .12, .038);
        if (big) {
          tone(t + .1, 118, .22, .62, 'triangle', 47);
          arpeggio([74, 78, 83], .07, .09);
        }
        break;
      }
      case 'burn':
        air(t, 4200, 245, .4, .89, .04);
        tone(t, 242, .23, .7, 'triangle', 68);
        tone(t + .08, 186, .14, .55, 'triangle', 60);
        break;
      case 'shield':
        air(t, 1800, 5500, .16, .42, .055);
        arpeggio([66, 73, 78, 85], .048);
        break;
      case 'chain': {
        const i = Math.min(11, Math.max(0, Math.floor(index)));
        bell(t, [62, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90][i], .17, .32);
        tone(t, 320, .1, .06, 'triangle', 150);
        break;
      }
      case 'serve':
        tone(t, 155, .24, .17, 'triangle', 78);
        arpeggio([69, 74, 78], .055);
        break;
      case 'coins': arpeggio([83, 90, 95], .076, .105); break;
      case 'buy': arpeggio([78, 85], .055, .135); break;
      case 'place':
        tone(t, 192, .19, .15, 'triangle', 83);
        bell(t + .014, 69, .14, .2);
        break;
      case 'reroll':
        for (let i = 0; i < 4; i++) air(t + i * .045, 950, 4500, .35, .105);
        break;
      case 'win': arpeggio([62, 66, 69, 74, 81], .08); break;
      case 'lose': arpeggio([62, 59, 54, 47], .16, .13); break;
      case 'grand':
        arpeggio([62, 69, 74, 78, 76, 81, 86], .115);
        [50, 57, 66, 74].forEach(n => tone(t + .69, hz(n), .11, 1, 'triangle'));
        air(t + .7, 7400, 2100, .13, .96);
        break;
    }
  }

  // Eight-bar pentatonic melody with a muted bass and a woodblock counterbeat.
  const tune = [
    [74, 0, 78, 81, 0, 78, 76, 0], [71, 0, 74, 0, 0, 69, 71, 0],
    [74, 76, 0, 78, 0, 76, 74, 0], [69, 0, 0, 71, 76, 0, 0, 0],
    [78, 0, 81, 83, 0, 81, 78, 0], [76, 0, 74, 0, 71, 0, 0, 69],
    [71, 0, 74, 0, 78, 76, 0, 74], [76, 0, 69, 0, 0, 0, 0, 0]
  ];
  function schedule() {
    const now = ctx.currentTime;
    if (nextBeat < now) nextBeat = now + .015;
    while (nextBeat < now + .14) {
      const bar = step >> 3, beat = step % 8, hot = nextBeat < fireUntil;
      const t = nextBeat + (beat % 2) * .026;
      const root = [38, 35, 31, 33][bar % 4], note = tune[bar][beat];
      if (note) {
        const f = hz(note);
        tone(t, f * 1.017, .14, .49, 'triangle', f, band);
        tone(t, f * 2, .048, .135, 'sine', f * 2, band);
      }
      if (beat === 0 || beat === 4) {
        const bass = hz(root + (beat ? 7 : 0));
        tone(t, bass, .31, .73, 'triangle', bass, band);
        tone(t, 164, .25, .18, 'sine', 57, band);
      }
      if (beat % 4 === 2 || (hot && beat === 7))
        tone(t, 714, .1, .085, 'triangle', 490, band);
      if (beat === 3 || (hot && beat % 2))
        air(t, 4400, 3000, .095, .14, .01, band);
      step = (step + 1) % 64;
      nextBeat += 30 / 102;
    }
  }
  function startMusic() {
    if (!ctx || !music || timer || document.hidden) return;
    nextBeat = ctx.currentTime + .03;
    schedule();
    timer = setInterval(schedule, 70);
  }
  function stopMusic() {
    clearInterval(timer);
    timer = null;
    mute(band);
  }
  function set(s, m) {
    sound = !!s;
    music = !!m;
    if (!sound) mute(fx);
    if (music) startMusic();
    else stopMusic();
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      stopMusic();
      mute(fx);
      ctx.suspend().catch(() => {});
    } else unlock();
  });
  window.SFX = { unlock, set, play };
})();

const modes = ["lofi", "rain"];

function makeLoop(context, mode) {
  const rate = 22050;
  const seconds = mode === "rain" ? 8 : 9.6;
  const buffer = context.createBuffer(1, Math.round(rate * seconds), rate);
  const samples = buffer.getChannelData(0);
  let seed = 371, rain = 0, body = 0;
  const chords = [[57, 64, 67, 72], [53, 60, 64, 69], [55, 62, 65, 71], [52, 59, 62, 67]];
  const frequency = note => 440 * 2 ** ((note - 69) / 12);
  const tones = chords.map(chord => chord.map(frequency));
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    rain += (noise - rain) * .18;
    body += (rain - body) * .012;
    const fade = Math.min(1, t * 15, (seconds - t) * 15);
    if (mode === "rain") {
      samples[i] = (rain * .81 + body * .95) * (.83 + .13 * Math.sin(t * Math.PI * .5)) * fade;
    } else {
      const bar = Math.min(3, Math.floor(t / 2.4)), step = t % .3, beat = t % .6;
      const note = tones[bar][Math.floor(t / .3) % 4];
      const phase = 2 * Math.PI * note * step;
      const pluck = Math.min(1, step * 90) * Math.exp(-step * 9) * (Math.sin(phase) + .20 * Math.sin(phase * 2));
      const bass = Math.sin(Math.PI * tones[bar][0] * beat) * Math.min(1, beat * 70) * Math.exp(-beat * 7);
      samples[i] = (.36 * pluck + .16 * bass + .07 * rain) * fade;
    }
  }
  return buffer;
}

export function createDeskAudio() {
  let context, analyser, track;
  const loops = new Map();
  const open = () => {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return null;
      context ??= new Audio();
      if (context.state === "suspended") context.resume().catch(() => {});
      return context;
    } catch { return null; }
  };
  return {
    unlock: open,
    play(mode) {
      if (track) { track.stop(); track.disconnect(); track = null; }
      if (!modes.includes(mode)) return null;
      const audio = open();
      if (!audio) return now => Array.from({ length: 8 }, (_, i) => .28 + .23 * Math.sin(now / 210 + i * .9));
      if (!analyser) {
        analyser = audio.createAnalyser();
        analyser.fftSize = 512;
        const volume = audio.createGain();
        volume.gain.value = .15;
        analyser.connect(volume).connect(audio.destination);
      }
      if (!loops.has(mode)) loops.set(mode, makeLoop(audio, mode));
      track = audio.createBufferSource();
      track.buffer = loops.get(mode);
      track.loop = true;
      track.connect(analyser);
      track.start();
      const bins = new Uint8Array(analyser.frequencyBinCount);
      const bands = [1, 2, 3, 4, 6, 8, 12, 18];
      return () => {
        analyser.getByteFrequencyData(bins);
        return bands.map(index => bins[index] / 255);
      };
    },
    chime() {
      if (!context || context.state !== "running") return;
      for (const [pitch, delay] of [[659.25, 0], [830.61, .125], [987.77, .25]]) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = context.currentTime + delay;
        oscillator.frequency.value = pitch;
        gain.gain.setValueAtTime(.001, start);
        gain.gain.exponentialRampToValueAtTime(.065, start + .024);
        gain.gain.exponentialRampToValueAtTime(.001, start + .26);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + .28);
      }
    }
  };
}

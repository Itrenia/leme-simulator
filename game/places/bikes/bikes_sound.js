// What a bicycle sounds like: tyres, chain, freewheel, brakes and the bell. All synthesised. Starts with the first ride (a key or a finger has been down by then) and sleeps in between.
export function bikeSound(volume) {
  let ac = null,
    out = null,
    L = null;
  const buf = (len, f) => {
    const b = ac.createBuffer(1, Math.round(ac.sampleRate * len), ac.sampleRate),
      d = b.getChannelData(0);
    f(d, ac.sampleRate);
    return b;
  };
  const loop = (b, type, freq, q) => {
    const s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = b;
    s.loop = true;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.value = 0;
    s.connect(f).connect(g).connect(out);
    s.start();
    return { s, f, g };
  };
  function wake() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume();
      return true;
    }
    try {
      ac = new (window.AudioContext ?? window.webkitAudioContext)();
      out = ac.createGain();
      out.connect(ac.destination);
      const noise = buf(2, (d) => {
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      });
      const clicks = buf(0.5, (d, r) => {
          for (let k = 0; k < 12; k++) {
            const o = Math.floor((k / 12) * d.length),
              a = 0.7 + 0.3 * (k % 3 === 0);
            for (let i = 0; i < r * 0.006; i++)
              d[o + i] +=
                a * Math.exp(-i / (r * 0.0009)) * Math.sin(i * 0.62) + a * 0.4 * Math.exp(-i / (r * 0.0004)) * (Math.random() * 2 - 1);
          }
        }),
        chain = buf(1, (d, r) => {
          let y = 0;
          for (let i = 0; i < d.length; i++) {
            const t = i / r,
              tooth = Math.max(0, Math.sin(t * 2 * Math.PI * 22)) ** 6;
            y += (Math.random() * 2 - 1 - y) * 0.5;
            d[i] = y * (0.25 + 0.75 * tooth);
          }
        });
      L = {
        tyre: loop(noise, 'lowpass', 300, 0.4),
        hiss: loop(noise, 'bandpass', 1900, 0.5),
        chain: loop(chain, 'bandpass', 2600, 0.9),
        free: loop(clicks, 'bandpass', 3300, 0.7),
        skid: loop(noise, 'bandpass', 760, 1.8),
        pad: loop(noise, 'bandpass', 2300, 9),
        wind: loop(noise, 'bandpass', 520, 0.6),
      };
      return true;
    } catch {
      ac = null;
      return false;
    }
  }
  const to = (p, v, k = 0.06) => p.setTargetAtTime(v, ac.currentTime, k),
    vol = () => volume();
  const ping = (t, f, g, len) => {
    const o = ac.createOscillator(),
      a = ac.createGain();
    o.frequency.value = f;
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(g, t + 0.002);
    a.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(a).connect(out);
    o.start(t);
    o.stop(t + len + 0.05);
  };
  return {
    wake,
    /** Every frame. v m/s, cadence turns per second (0 = the legs rest), brake 0..1, skid 0..1, soft = on grass, air. */
    set({ v = 0, cadence = 0, brake = 0, skid = 0, soft = false, air = false }) {
      if (!ac || !L) return;
      to(out.gain, vol());
      const k = air ? 0 : Math.min(1, v / 9);
      to(L.tyre.g.gain, k * (soft ? 0.5 : 0.34));
      to(L.tyre.f.frequency, 180 + k * (soft ? 260 : 520));
      to(L.hiss.g.gain, soft ? k * 0.12 : k * k * 0.09);
      to(L.wind.g.gain, Math.max(0, v - 4) ** 1.5 * 0.006);
      to(L.chain.g.gain, cadence > 0.05 ? 0.035 + 0.045 * Math.min(1, cadence) : 0);
      L.chain.s.playbackRate.value = Math.max(0.3, cadence * 0.9);
      const f = cadence < 0.05 && v > 0.25 ? 1 : 0;
      to(L.free.g.gain, f * (0.1 + 0.1 * Math.min(1, v / 4)), 0.03);
      L.free.s.playbackRate.value = Math.max(0.15, v * 0.42);
      to(L.skid.g.gain, air ? 0 : skid * 0.34 * Math.min(1, v / 3), 0.02);
      to(L.skid.f.frequency, 620 + v * 45);
      to(L.pad.g.gain, brake * (1 - skid) * k * 0.16);
    },
    quiet() {
      if (ac && L) {
        for (const n of Object.values(L)) to(n.g.gain, 0, 0.05);
      }
    },
    sleep() {
      ac?.state === 'running' && ac.suspend();
    },
    bell(far = 0) {
      if (!wake() || !L) return;
      const t = ac.currentTime + 0.01,
        g = (0.2 * (vol() || 0)) / (1 + far * 0.35) / Math.max(0.05, out.gain.value || 0.5);
      for (const d of [0, 0.09, 0.3, 0.39])
        for (const [f, a, l] of [
          [2093, 1, 0.75],
          [3322, 0.5, 0.5],
          [5230, 0.32, 0.28],
          [2118, 0.55, 0.7],
        ])
          ping(t + d, f * (d % 0.3 > 0.05 ? 1.004 : 1), g * a * (d < 0.2 ? 1 : 0.8), l);
    },
    crash() {
      if (!wake() || !L) return;
      const t = ac.currentTime;
      to(out.gain, vol(), 0.01);
      for (const [d, f, a, l] of [
        [0, 610, 0.2, 0.3],
        [0.02, 1240, 0.12, 0.45],
        [0.11, 880, 0.12, 0.3],
        [0.24, 1720, 0.08, 0.4],
        [0.33, 540, 0.12, 0.25],
      ])
        ping(t + d, f, a, l);
      const s = ac.createBufferSource(),
        g = ac.createGain();
      s.buffer = L.tyre.s.buffer;
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      s.connect(g).connect(out);
      s.start(t, 0.3, 0.4);
    },
  };
}

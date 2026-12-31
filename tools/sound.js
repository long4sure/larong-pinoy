/* tools/sound.js - the game's own sound for recorded clips.
 *
 * The recorder steps the game by hand, so nothing plays while it works. Instead the game's
 * mixer is connected to an offline recording whose clock follows those steps: every note
 * lands on the frame that caused it. Afterwards the browser mixes it down in one go.
 * Recorded voice callouts (voices/) are separate files and are not captured. */
'use strict';
const RATE = 48000;

/** Call when the clip starts. */
const start = (page, seconds) => page.evaluate((seconds, rate) => {
  const app = window.__arcade, ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate), update = app._update;
  let steps = 0;
  Object.defineProperty(ctx, 'state', { value: 'running' });
  Object.defineProperty(ctx, 'currentTime', { get: () => steps / 60 });
  app._update = function (dt) { update.call(this, dt); steps++; };
  app.audio.attach(ctx);
  window.__sound = ctx;
}, seconds, RATE);

/** Mixes the clip, brings it to a normal video loudness and encodes AAC.
 *  Returns { rate, channels, config, packets, wav }; without AAC support only `wav`. */
async function finish(page) {
  const r = await page.evaluate(async (rate) => {
    const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
    const mix = await OfflineAudioContext.prototype.startRendering.call(window.__sound), ch = [mix.getChannelData(0), mix.getChannelData(1)], n = mix.length;
    // Loudness = the busy parts of the clip, so quiet gaps do not count
    const win = rate / 10, rms = [];
    for (let i = 0; i + win <= n; i += win) { let e = 0; for (let j = i; j < i + win; j++) e += ch[0][j] * ch[0][j]; rms.push(Math.sqrt(e / win)); }
    rms.sort((a, b) => a - b);
    const busy = rms[Math.floor(rms.length * 0.9)] || 0, gain = busy > 0 ? Math.min(8, 0.16 / busy) : 1;
    let peak = 0;
    for (const d of ch) for (let i = 0; i < n; i++) { // gentle limiter: straight up to 0.7, then bends and never passes 0.95
      const x = d[i] * gain, a = Math.abs(x);
      d[i] = a <= 0.7 ? x : Math.sign(x) * (0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25));
      peak = Math.max(peak, Math.abs(d[i]));
    }
    const pcm = new Int16Array(n * 2);
    for (let i = 0; i < n; i++) { pcm[i * 2] = ch[0][i] * 32767; pcm[i * 2 + 1] = ch[1][i] * 32767; }
    const out = { busy, gain, peak, pcm: b64(new Uint8Array(pcm.buffer)), config: null, packets: [], error: null };

    const cfg = { codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: 2, bitrate: 192000, aac: { format: 'aac' } };
    const ok = typeof AudioEncoder !== 'undefined' && await AudioEncoder.isConfigSupported(cfg).catch(() => null);
    if (!ok || !ok.supported) return out;
    const enc = new AudioEncoder({
      error: (e) => { out.error = String(e); },
      output: (chunk, meta) => {
        const d = meta && meta.decoderConfig && meta.decoderConfig.description;
        if (d && !out.config) out.config = b64(new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d));
        const u8 = new Uint8Array(chunk.byteLength); chunk.copyTo(u8); out.packets.push(b64(u8));
      },
    });
    enc.configure(cfg);
    for (let i = 0; i < n && !out.error; i += rate) {
      const len = Math.min(rate, n - i), data = new Float32Array(len * 2);
      data.set(ch[0].subarray(i, i + len), 0); data.set(ch[1].subarray(i, i + len), len);
      const a = new AudioData({ format: 'f32-planar', sampleRate: rate, numberOfChannels: 2, numberOfFrames: len, timestamp: Math.round((i * 1e6) / rate), data });
      enc.encode(a); a.close();
    }
    if (!out.error) await enc.flush();
    return out;
  }, RATE);
  if (r.error) throw new Error('Sound encoder failed: ' + r.error);
  const buf = (s) => Buffer.from(s, 'base64');
  return { rate: RATE, channels: 2, busy: r.busy, gain: r.gain, peak: r.peak, wav: wav(buf(r.pcm)), config: r.config && buf(r.config), packets: r.packets.map(buf) };
}

function wav(pcm) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 4, 28);
  h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
module.exports = { start, finish };

/* tools/record.js - records a bot-played demo in headless Edge/Chrome.
 *
 *   node record.js                            60s vertical 1080x1920 MP4
 *   node record.js --size 1920x1080 --start 0
 *   node record.js --silent                   no sound, to add your own music
 *   node record.js --trailer trailer-config   the whole trailer in tools/trailer/, with your voice files
 *   node record.js --frames                   JPEG sequence instead of MP4 (sound as a WAV)
 *
 * Offline rendering: the game is stepped exactly 1/fps per captured frame, so the
 * video is perfectly smooth however slow this machine is. The sound is made the same way, see sound.js. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, options, launch, openGame, openTrailer } = require('./browser');
const { writeMp4 } = require('./mp4');
const sound = require('./sound');
const voice = require('./trailer/voice');

const opt = options({
  game: 'survivor-arena',
  seconds: 60,       // length of the clip
  start: 137,        // in-game second to start at (137 = boss fight, then past 3:00)
  fps: 30,
  size: '1080x1920',
  seed: 'sim3',
  mbps: 12,
  silent: false,     // leave the game's sound out
  frames: false,     // force the image-sequence fallback
  trailer: '',       // a config in tools/trailer (without .js) to record instead of a game
  out: '',           // file name without extension, inside /demo
});

if (opt.trailer && !process.argv.includes('--start')) opt.start = 0;

(async () => {
  const [width, height] = opt.size.split('x').map(Number);
  if (!width || !height || width % 2 || height % 2) throw new Error('--size must be WIDTHxHEIGHT with even numbers');
  if (60 % opt.fps) throw new Error('--fps must divide 60 (30 or 60)');
  const demo = path.join(ROOT, 'demo');
  fs.mkdirSync(demo, { recursive: true });

  const browser = await launch();
  try {
    const page = opt.trailer ? await openTrailer(browser, { config: opt.trailer, width, height }) : await openGame(browser, { game: opt.game, width, height, params: { bot: '1', seed: opt.seed } });
    if (opt.trailer) {
      const show = await voice.add(page); // the recordings first: a long one makes its beat longer
      if (!process.argv.includes('--seconds')) opt.seconds = show.seconds - opt.start;
      opt.out = opt.out || show.out;
    }
    const total = Math.round(opt.seconds * opt.fps), stepsPerFrame = 60 / opt.fps, base = path.join(demo, opt.out || opt.game + '-demo');
    const reached = await page.evaluate((start) => {
      const app = window.__arcade, play = app.scenes.stack[0];
      while (play.t < start && !play.dead) app.step(1, false);
      return { dead: play.dead, t: play.t };
    }, opt.start);
    if (reached.dead) throw new Error(`The bot died at ${reached.t.toFixed(0)}s, before --start ${opt.start}. Try another --seed.`);

    const codec = opt.frames ? null : await page.evaluate(async (width, height, fps, bitrate) => {
      if (typeof VideoEncoder === 'undefined') return null;
      for (const codec of ['avc1.640033', 'avc1.640028', 'avc1.4d0033', 'avc1.42e033']) {
        const cfg = { codec, width, height, framerate: fps, bitrate, avc: { format: 'avc' }, latencyMode: 'quality' };
        const ok = await VideoEncoder.isConfigSupported(cfg).catch(() => null);
        if (ok && ok.supported) { window.__cfg = cfg; return codec; }
      }
      return null;
    }, width, height, opt.fps, opt.mbps * 1e6);

    console.log(`Recording ${opt.seconds}s of ${opt.trailer || opt.game} at ${width}x${height} ${opt.fps}fps${opt.trailer ? '' : `, seed "${opt.seed}"`}, from ${opt.start}s (${codec ? 'MP4, ' + codec : 'JPEG frames'})`);
    if (!opt.silent) await sound.start(page, opt.seconds);
    const progress = (n) => { if (n % (opt.fps * 10) === 0) console.log(`  ${n}/${total} frames`); };
    let output, track = null;
    /** Call after the last frame. Returns the sound for the MP4; without an encoder it is saved as a WAV instead. */
    const listen = async (asFile) => {
      if (opt.silent) return null;
      track = await sound.finish(page);
      if (!asFile && track.config) return track;
      fs.writeFileSync(base + '.wav', track.wav);
      if (!asFile) console.log('This browser cannot encode AAC, so the MP4 is silent. Sound saved: ' + base + '.wav');
      return null;
    };

    if (codec) {
      await page.evaluate(() => {
        const rec = (window.__rec = { chunks: [], error: null, avcC: null });
        const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
        rec.enc = new VideoEncoder({
          error: (e) => { rec.error = String(e); },
          output: (chunk, meta) => {
            const d = meta && meta.decoderConfig && meta.decoderConfig.description;
            if (d && !rec.avcC) rec.avcC = b64(new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d));
            const u8 = new Uint8Array(chunk.byteLength);
            chunk.copyTo(u8);
            rec.chunks.push({ key: chunk.type === 'key', ts: chunk.timestamp, data: b64(u8) });
          },
        });
        rec.enc.configure(window.__cfg);
      });
      const frames = [];
      let avcC = null, lastTs = -1;
      const collect = (r) => {
        if (r.error) throw new Error('Encoder failed: ' + r.error);
        if (r.avcC) avcC = Buffer.from(r.avcC, 'base64');
        for (const c of r.chunks) {
          if (c.ts <= lastTs) throw new Error('Encoder reordered frames; use --frames instead.');
          lastTs = c.ts;
          frames.push({ key: c.key, data: Buffer.from(c.data, 'base64') });
        }
      };
      for (let n = 0; n < total; n += 15) {
        collect(await page.evaluate(async (from, to, steps, fps) => {
          const app = window.__arcade, rec = window.__rec;
          for (let i = from; i < to && !rec.error; i++) {
            app.step(steps);
            const f = new VideoFrame(app.canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
            rec.enc.encode(f, { keyFrame: i % (fps * 2) === 0 });
            f.close();
            while (rec.enc.encodeQueueSize > 4 && !rec.error) await new Promise((r) => setTimeout(r, 1));
          }
          return { error: rec.error, avcC: rec.avcC, chunks: rec.chunks.splice(0) };
        }, n, Math.min(n + 15, total), stepsPerFrame, opt.fps));
        progress(n + 15);
      }
      collect(await page.evaluate(async () => {
        const rec = window.__rec;
        if (!rec.error) await rec.enc.flush();
        return { error: rec.error, avcC: rec.avcC, chunks: rec.chunks.splice(0) };
      }));
      if (frames.length !== total || !avcC) throw new Error(`Encoder returned ${frames.length}/${total} frames; use --frames instead.`);
      output = base + '.mp4';
      fs.writeFileSync(output, writeMp4({ width, height, fps: opt.fps, avcC, frames, sound: await listen(false) }));
    } else {
      output = base + '-frames';
      fs.mkdirSync(output, { recursive: true });
      for (let n = 0; n < total; n++) {
        const jpg = await page.evaluate((steps) => { window.__arcade.step(steps); return window.__arcade.canvas.toDataURL('image/jpeg', 0.93).split(',')[1]; }, stepsPerFrame);
        fs.writeFileSync(path.join(output, `frame-${String(n + 1).padStart(5, '0')}.jpg`), Buffer.from(jpg, 'base64'));
        progress(n + 1);
      }
      await listen(true);
      console.log('To turn the frames into an MP4, install ffmpeg and run:');
      console.log(`  ffmpeg -framerate ${opt.fps} -start_number 1 -i "${path.join(output, 'frame-%05d.jpg')}"${opt.silent ? '' : ` -i "${base}.wav" -c:a aac`} -frames:v ${total} -c:v libx264 -crf 18 -pix_fmt yuv420p "${base}.mp4"`);
    }

    const end = await page.evaluate(() => { const p = window.__arcade.scenes.stack[0]; return { t: p.t, dead: p.dead, status: p.status ? p.status() : `wave ${p.waveNo}, level ${p.level}` }; });
    const size = codec ? ` (${(fs.statSync(output).size / 1e6).toFixed(1)} MB)` : '';
    console.log(opt.trailer ? `Trailer ends at ${end.t.toFixed(1)}s: ${end.status}` : `Clip ends at ${end.t.toFixed(1)}s in-game: ${end.status}, ${end.dead ? 'bot died' : 'bot alive'}`);
    console.log(track ? `Sound: raised x${track.gain.toFixed(1)} to normal video loudness, peak ${track.peak.toFixed(2)}` : 'Sound: none (--silent)');
    console.log(`Browser console problems: ${page.problems.length}`);
    page.problems.forEach((p) => console.log('  ' + p));
    console.log('Saved: ' + output + size);
  } finally { await browser.close(); }
})().catch((e) => { console.error('Recorder failed: ' + e.message); process.exit(1); });

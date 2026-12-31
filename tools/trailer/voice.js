/* tools/trailer/voice.js - finds the voice recordings for a trailer and hands them to the page being recorded.
 * A beat uses its `audioFile` if the config names one, otherwise <voiceFolder>/<beat id>.wav (or .mp3, .m4a, .ogg)
 * if that file exists, otherwise nothing. Runs in Node, for record.js. */
'use strict';
const fs = require('fs');
const path = require('path');
const TYPES = ['wav', 'mp3', 'm4a', 'ogg'];

/** Returns { seconds, out }: the trailer's length with the recordings in place, and its file name. */
async function add(page) {
  const slots = await page.evaluate(() => window.__trailer.voiceSlots());
  let count = 0;
  for (const s of slots) {
    const guess = s.folder ? TYPES.map((e) => `${s.folder}/${s.id}.${e}`) : [];
    const file = (s.audioFile ? [s.audioFile] : guess).find((f) => fs.existsSync(path.join(__dirname, f)));
    if (!file) { console.log(`  voice ${s.id.padEnd(18)} ${s.audioFile ? 'NOT FOUND: tools/trailer/' + s.audioFile : 'none yet'}`); continue; }
    const data = fs.readFileSync(path.join(__dirname, file)).toString('base64');
    await page.evaluate(() => { window.__voice = []; });
    for (let i = 0; i < data.length; i += 4e6) await page.evaluate((part) => { window.__voice.push(Uint8Array.from(atob(part), (c) => c.charCodeAt(0))); }, data.slice(i, i + 4e6)); // 4e6 is a whole number of base64 groups
    const r = await page.evaluate(async (id) => {
      try {
        const seconds = await window.__trailer.setVoice(id, await new Blob(window.__voice).arrayBuffer());
        return { seconds, beat: window.__trailer.voiceSlots().find((s) => s.id === id).seconds };
      } catch (e) { return { error: e.message }; }
    }, s.id);
    if (r.error) throw new Error(`${file} is not a sound this browser can read (${r.error}). Save it as WAV, MP3 or M4A.`);
    console.log(`  voice ${s.id.padEnd(18)} ${file}, ${r.seconds.toFixed(1)}s${r.beat > s.seconds ? `, so this beat is now ${r.beat}s instead of ${s.seconds}s` : ''}`);
    count++;
  }
  console.log(`Voice: ${count} of ${slots.length} beats`);
  return page.evaluate(() => ({ seconds: window.__trailer.total, out: window.__trailer.config.out }));
}
module.exports = { add };

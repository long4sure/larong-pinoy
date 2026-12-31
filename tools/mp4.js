/* tools/mp4.js - minimal MP4 writer: one H.264 video track and, if given, one AAC sound track.
 * Exists so the recorder needs no ffmpeg. The browser does the encoding
 * (WebCodecs); this only wraps the encoded frames in a standard MP4 file. */
'use strict';
const u16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const zero = (n) => Buffer.alloc(n);
const box = (type, ...parts) => {
  const body = Buffer.concat(parts);
  return Buffer.concat([u32(body.length + 8), Buffer.from(type, 'latin1'), body]);
};
const full = (type, flags, ...parts) => box(type, u32(flags), ...parts); // version 0
const MATRIX = Buffer.concat([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));

/** Everything about one track that does not depend on its type. samples: [Buffer]; per = samples in each chunk. */
function track({ id, scale, delta, samples, per, handler, name, header, entry, extra = [], size = [0, 0], volume = 0 }, movie) {
  const chunks = [], runs = [];
  for (let i = 0, c = 0; i < samples.length; c++) { const n = Math.min(per(c), samples.length - i); chunks.push(samples.slice(i, i + n)); if (!runs.length || runs[runs.length - 1][1] !== n) runs.push([c + 1, n]); i += n; }
  const own = samples.length * delta, duration = Math.min(movie.duration, Math.round((own / scale) * movie.scale));
  const make = (offsets) => {
    const stbl = box('stbl',
      full('stsd', 0, u32(1), entry),
      full('stts', 0, u32(1), u32(samples.length), u32(delta)), ...extra,
      full('stsc', 0, u32(runs.length), ...runs.flatMap(([first, n]) => [u32(first), u32(n), u32(1)])),
      full('stsz', 0, u32(0), u32(samples.length), ...samples.map((s) => u32(s.length))),
      full('stco', 0, u32(chunks.length), ...offsets.map(u32)));
    const minf = box('minf', header, box('dinf', full('dref', 0, u32(1), full('url ', 1))), stbl);
    const mdia = box('mdia',
      full('mdhd', 0, zero(8), u32(scale), u32(own), u16(0x55c4), u16(0)),
      full('hdlr', 0, zero(4), Buffer.from(handler), zero(12), Buffer.from(name + '\0')),
      minf);
    return box('trak', full('tkhd', 3, zero(8), u32(id), zero(4), u32(duration), zero(12), u16(volume), zero(2), MATRIX, u32(size[0] * 65536), u32(size[1] * 65536)), mdia);
  };
  return { chunks, make };
}

/** The AAC settings, wrapped the way MP4 wants them. */
function esds(config, bitrate) {
  const tag = (t, ...parts) => { const b = Buffer.concat(parts); return Buffer.concat([Buffer.from([t, b.length]), b]); };
  return full('esds', 0, tag(3, u16(2), zero(1), tag(4, Buffer.from([0x40, 0x15, 0, 0, 0]), u32(bitrate), u32(bitrate), tag(5, config)), tag(6, Buffer.from([2]))));
}

/** frames: [{data: Buffer, key: bool}] in display order; avcC: decoder config record.
 *  sound (optional): { rate, channels, config, packets: [Buffer] }, AAC with 1024 samples in a packet. */
function writeMp4({ width, height, fps, avcC, frames, sound }) {
  const movie = { scale: fps * 1000, duration: frames.length * 1000 };
  const ftyp = box('ftyp', Buffer.from('isom'), u32(512), Buffer.from('isomiso2avc1mp41'));
  const keys = frames.flatMap((f, i) => (f.key ? [i + 1] : []));
  const tracks = [track({
    id: 1, scale: movie.scale, delta: 1000, samples: frames.map((f) => f.data), per: () => fps, handler: 'vide', name: 'VideoHandler', size: [width, height],
    header: full('vmhd', 1, zero(8)), extra: [full('stss', 0, u32(keys.length), ...keys.map(u32))],
    entry: box('avc1', zero(6), u16(1), zero(16), u16(width), u16(height), u32(0x480000), u32(0x480000), zero(4), u16(1), zero(32), u16(24), u16(0xffff), box('avcC', avcC)),
  }, movie)];
  if (sound) {
    const at = (second) => Math.round((second * sound.rate) / 1024), bitrate = Math.round((sound.packets.reduce((a, p) => a + p.length, 0) * 8 * sound.rate) / (sound.packets.length * 1024));
    tracks.push(track({
      id: 2, scale: sound.rate, delta: 1024, samples: sound.packets, per: (c) => at(c + 1) - at(c), handler: 'soun', name: 'SoundHandler', volume: 0x100,
      header: full('smhd', 0, zero(4)),
      entry: box('mp4a', zero(6), u16(1), zero(8), u16(sound.channels), u16(16), zero(4), u32(sound.rate * 65536), esds(sound.config, bitrate)),
    }, movie));
  }

  // One second of picture, one second of sound, and so on, so players never have to jump about.
  const order = [];
  for (let c = 0; tracks.some((t) => c < t.chunks.length); c++) tracks.forEach((t, k) => { if (c < t.chunks.length) order.push([k, c]); });
  const mvhd = full('mvhd', 0, zero(8), u32(movie.scale), u32(movie.duration), u32(0x10000), u16(0x100), zero(10), MATRIX, zero(24), u32(tracks.length + 1));
  const moov = (start) => {
    const offsets = tracks.map(() => []);
    for (const [k, c] of order) { offsets[k][c] = start; for (const s of tracks[k].chunks[c]) start += s.length; }
    return box('moov', mvhd, ...tracks.map((t, k) => t.make(offsets[k])));
  };
  // moov goes first so players and uploads can start straight away.
  const start = ftyp.length + moov(0).length + 8;
  return Buffer.concat([ftyp, moov(start), box('mdat', ...order.flatMap(([k, c]) => tracks[k].chunks[c]))]);
}
module.exports = { writeMp4 };

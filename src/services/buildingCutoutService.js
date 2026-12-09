// Building cut-outs for the Cover Studio (owner 2026-12-09). A real building,
// redrawn in the style picked for AI backdrops, then cut out of its background
// so it sits on the cover as its own piece.
//
// Two pictures go to Nano Banana Pro (edit): image 1 is a real photograph of
// the building (its reference in src/data/buildings.js), the authority on the
// architecture ("so we dont veer away from the actual look of the correct
// architecture of the buildings"); image 2 is the style's own sample, used
// only for the look. The result is then run through WaveSpeed's background
// remover, which gives a transparent PNG. Cost: one Nano Banana Pro picture at
// 2k ($0.14) plus the remover ($0.004).
//
// This file only makes pictures; storing them and the list of cut-outs is in
// src/routes/studio.js.

const axios = require('axios');
const StyleCatalogService = require('./styleCatalogService');

const API = 'https://api.wavespeed.ai/api/v3';
const EDIT = `${API}/google/nano-banana-pro/edit`;
const REMOVER = `${API}/wavespeed-ai/image-background-remover`;
const PRICE = 0.144; // dollars per cut-out: the picture and the cut

let catalog = null;
const styles = () => {
  if (!catalog) catalog = new StyleCatalogService();
  return catalog;
};

// clauses about the style's setting rather than its rendering
const SETTING = /\b(cubes?|shards?|orbs?|spheres?|coins?|tokens?|floating|scattered|elements|particles?|debris|fragments?|background|backdrop|void|canvas|frame|edges?|corners?|composition|negative space|depth of field|bokeh|environment|floor|ground|wall|horizon|surroundings|positioned|reaching into|around the|scattered|copy space|centered|centred)\b/i;

const isDark = (h) => {
  const m = /^#?([0-9a-f]{6})/i.exec(String(h).replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i, '#$1$1$2$2$3$3'));
  if (!m) return true;
  const n = parseInt(m[1], 16);
  const lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return lum < 0.3;
};

const hex = (v) => (typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v.trim()) ? v.trim() : '');

// Free text the person adds ("seen at night", "from the river"): plain, short.
function cleanNote(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
}

// The style as words, plus the address of its sample picture.
function styleBrief(styleId, colors) {
  const cat = styles();
  const style = cat.styles[styleId];
  if (!style) return null;
  const sample = `${cat.baseUrl}/api/style-catalog/image/${style.id}?v=3`;
  if (style.backdrop) {
    // a black backdrop style: two accents on black, light and texture from the style
    const d = style.defaultColors || {};
    const a1 = hex(colors && colors.elementColor) || d.elementColor || '#ffffff';
    const a2 = hex(colors && colors.accentLightColor) || d.accentLightColor || a1;
    const fill = (t) => t.replace(/\{\{A1\}\}/g, a1).replace(/\{\{A2\}\}/g, a2);
    return {
      name: style.name,
      sample,
      black: true,
      look: style.backdrop.look,
      technique: fill(style.backdrop.scene),
      colour: `The only colours are ${a1} and ${a2}, used as the style uses them; everything else is black and near-black. These hex codes are colour instructions only; never render them as visible text.`,
    };
  }
  const overrides = colors && (colors.bgColor || colors.elementColor || colors.accentLightColor) ? colors : null;
  const { scene, look } = cat._sceneOf(style, overrides);
  const colourText = cat.buildColorDirectives(overrides);
  // only how things are drawn: the style's background, framing and layout
  // would fight the plain background a cut-out needs
  const technique = scene
    .split(/,\s+/)
    .filter((c) => !SETTING.test(c))
    .join(', ');
  const base = hex(colors && colors.bgColor) || (style.defaultColors && style.defaultColors.bgColor) || '';
  return {
    name: style.name,
    sample,
    black: !base || isDark(base),
    // "... and floating glass cubes": the style's props are left out
    look: (look || style.name).replace(/,?\s*(?:and|with|plus)\s+(?:\w+\s+){0,3}?(?:floating|scattered|orbiting|flying|falling)\b[^,.;]*/gi, '').trim() || style.name,
    technique,
    colour: colourText ? `${colourText}. These hex codes are colour instructions only; never render them as visible text.` : '',
  };
}

// at most about 700 characters, cut at a clause, no closing full stop
function shorten(text) {
  let t = String(text || '').trim();
  if (t.length > 700) {
    const cut = t.slice(0, 700);
    const at = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(', '));
    t = at > 300 ? cut.slice(0, at) : cut;
  }
  return t.replace(/[.,;:\s]+$/, '');
}

function cutoutPrompt(building, brief, note) {
  const extra = cleanNote(note);
  const ground = brief.black ? 'pure black (#000000)' : 'neutral mid grey (#808080)';
  return [
    `Image 1 is a PHOTOGRAPH of the real ${building.name} in ${building.place}. It is the authority on the architecture: reproduce exactly this building with its true proportions, number of storeys, columns, windows, domes, towers, roofline, ornament and overall silhouette, seen from the same angle as in the photograph. Do not invent, add, remove, simplify or rearrange any architectural element. Ignore everything around the building in the photograph: sky, trees, street, people, vehicles, fences and other buildings.`,
    'Image 2 is a STYLE SAMPLE only. Take from it only the look: the rendering technique, material, lighting, colour treatment and texture. Do not copy its subject, its composition or its background, and never copy any logo, coin, symbol, letter or number from it.',
    `STYLE: draw the building in the visual language of the style sample, which is ${brief.look.replace(/[.\s]+$/, '')}.${brief.technique ? ` How the style is drawn in its own sample (apply the same technique, material, light and texture to the building itself; the building keeps its own architecture and does not turn into this subject): ${shorten(brief.technique)}.` : ''}`,
    brief.colour ? `COLOUR: ${brief.colour}` : '',
    extra ? `DIRECTION FROM THE PERSON MAKING THE COVER (it never changes the architecture or the plain background): ${extra}` : '',
    'ONLY THE BUILDING: the picture contains the building and nothing else. None of the style sample\'s own objects or props: no floating cubes, blocks, shards, crystals, spheres, orbs, coins, tokens, rings, ribbons, sparks, particles or abstract shapes anywhere, not around the building, not in front of it, not behind it, even though the style sample has them. Use the style only for how the building itself is drawn.',
    `ISOLATED FOR A CUT-OUT: the building alone, whole and centred with a small even margin on every side, nothing cropped, on a completely plain, flat, uniform ${ground} background. No sky, clouds, ground, street, plaza, lawn, steps leading away, trees, people, vehicles, neighbouring buildings, cast shadows on the ground, reflections, or glow, haze, sparks or particles spilling onto the background. The outer silhouette of the building is crisp and clearly separated from the background so it can be cut out cleanly.`,
    'SHARP: the whole building is in crisp, sharp focus from end to end, nearest and farthest parts alike: no depth-of-field blur, no out-of-focus or soft areas, no motion blur, no bloom softening its outline, even if the style sample uses blur.',
    'NO TEXT: no legible text, letters, numbers, signs or logos anywhere; an inscription on the building becomes an indistinct carved band. Flags, if the building has them, are plain.',
    'QUALITY: refined, institutional editorial artwork for a financial news cover. Never cartoonish, toy-like, plasticky or clip-art, and never a generic or made-up building.',
  ].filter(Boolean).join(' ');
}

// Edge clean-up (owner 2026-12-09: "make sure the cutouts are sharp and dont
// have sloppy cuts where the background bleeds at the edge"). The remover's
// soft edge keeps some of the generation's background in its colour, which
// shows as a dark rim on a lighter cover. Every partly see-through edge pixel
// takes the colour of the nearest fully solid pixel of the building and keeps
// its own transparency, so the edge stays smooth but carries no background.
// Pixels that are almost solid (250 and up) become fully solid.
// data: RGBA (straight alpha), changed in place.
function cleanEdges(data, W, H, { solidFrom = 250, reach = 6 } = {}) {
  const n = W * H;
  for (let i = 0; i < n; i++) if (data[i * 4 + 3] >= solidFrom) data[i * 4 + 3] = 255;
  // nearest solid pixel, found by growing outward one ring at a time
  const src = new Int32Array(n).fill(-1);
  let front = [];
  for (let i = 0; i < n; i++) if (data[i * 4 + 3] === 255) src[i] = i;
  for (let i = 0; i < n; i++) {
    if (src[i] !== -1) continue;
    if (data[i * 4 + 3] === 0) continue;
    const x = i % W, y = (i / W) | 0;
    if ((x > 0 && src[i - 1] !== -1 && data[(i - 1) * 4 + 3] === 255) || (x < W - 1 && data[(i + 1) * 4 + 3] === 255) || (y > 0 && data[(i - W) * 4 + 3] === 255) || (y < H - 1 && data[(i + W) * 4 + 3] === 255)) front.push(i);
  }
  for (let step = 0; step < reach && front.length; step++) {
    const next = [];
    for (const i of front) {
      if (src[i] !== -1) continue;
      const x = i % W, y = (i / W) | 0;
      let best = -1, bd = 1e9;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
        if (j < 0 || src[j] === -1) continue;
        const s = src[j], sx = s % W, sy = (s / W) | 0, d = (sx - x) ** 2 + (sy - y) ** 2;
        if (d < bd) { bd = d; best = s; }
      }
      if (best === -1) continue;
      src[i] = best;
      data[i * 4] = data[best * 4]; data[i * 4 + 1] = data[best * 4 + 1]; data[i * 4 + 2] = data[best * 4 + 2];
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && src[j] === -1 && data[j * 4 + 3] > 0) next.push(j);
    }
    front = next;
  }
  return data;
}

function key() {
  const k = process.env.WAVESPEED_API_KEY;
  if (!k) throw new Error('The image service is not set up on the server.');
  return k;
}

async function submit(url, body) {
  const r = await axios.post(url, body, { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key()}` }, timeout: 60000 });
  const d = (r.data && (r.data.data || r.data)) || {};
  if (!d.id) throw new Error('The image service did not accept the request.');
  return d.id;
}

// -> the first output address; waits up to `seconds`
async function outcome(id, seconds) {
  for (let i = 0; i < seconds / 2; i += 1) {
    await new Promise((r) => setTimeout(r, 2000));
    let d;
    try {
      const r = await axios.get(`${API}/predictions/${id}/result`, { headers: { Authorization: `Bearer ${key()}` }, timeout: 15000 });
      d = r.data && r.data.data;
    } catch (e) {
      continue; // a slow poll is not a failure
    }
    if (d && d.status === 'completed' && d.outputs && d.outputs[0]) return d.outputs[0];
    if (d && d.status === 'failed') throw new Error(d.error ? `The image service failed: ${String(d.error).slice(0, 160)}` : 'The image service failed.');
  }
  throw new Error('The image service took too long.');
}

async function bytes(url) {
  const r = await axios.get(url, { responseType: 'arraybuffer', timeout: 60000 });
  return Buffer.from(r.data);
}

// Keep only the building (owner 2026-12-09: "the buildings can be stand alone
// and not have other large elements coming out of them like the blocks from
// the neon generation"). The prompt already forbids the style's props; this is
// the safety net after the cut. On a small copy of the mask, every shape is
// grown a little (so the separate dots of a particle style, a flag and its
// pole, stay one piece) and the pieces are counted: everything not joined to
// the largest one, the building, is removed. A prop overlapping the building
// cannot be told apart this way and stays. -> how many pixels were removed.
function keepMainShape(data, W, H) {
  const k = Math.min(1, 600 / Math.max(W, H));
  const w = Math.max(1, Math.round(W * k));
  const h = Math.max(1, Math.round(H * k));
  const on = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(H - 1, Math.floor(y / k));
    for (let x = 0; x < w; x++) {
      // solid somewhere in this small cell
      const sx = Math.min(W - 1, Math.floor(x / k));
      const ex = Math.min(W, Math.ceil((x + 1) / k));
      const ey = Math.min(H, Math.ceil((y + 1) / k));
      let hit = 0;
      for (let yy = sy; yy < ey && !hit; yy++) for (let xx = sx; xx < ex; xx++) if (data[(yy * W + xx) * 4 + 3] > 40) { hit = 1; break; }
      on[y * w + x] = hit;
    }
  }
  // grow by about 1% of the longer side
  const r = Math.max(2, Math.round(Math.max(w, h) * 0.01));
  const grow = (src) => {
    const a = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = 0;
      for (let d = -r; d <= r && !v; d++) { const xx = x + d; if (xx >= 0 && xx < w && src[y * w + xx]) v = 1; }
      a[y * w + x] = v;
    }
    const b = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = 0;
      for (let d = -r; d <= r && !v; d++) { const yy = y + d; if (yy >= 0 && yy < h && a[yy * w + x]) v = 1; }
      b[y * w + x] = v;
    }
    return b;
  };
  const big = grow(on);
  const label = new Int32Array(w * h);
  let best = 0;
  let bestSize = 0;
  let next = 0;
  const stack = [];
  for (let i = 0; i < w * h; i++) {
    if (!big[i] || label[i]) continue;
    next += 1;
    let size = 0;
    label[i] = next;
    stack.push(i);
    while (stack.length) {
      const j = stack.pop();
      if (on[j]) size += 1;
      const x = j % w;
      const y = (j / w) | 0;
      if (x > 0 && big[j - 1] && !label[j - 1]) { label[j - 1] = next; stack.push(j - 1); }
      if (x < w - 1 && big[j + 1] && !label[j + 1]) { label[j + 1] = next; stack.push(j + 1); }
      if (y > 0 && big[j - w] && !label[j - w]) { label[j - w] = next; stack.push(j - w); }
      if (y < h - 1 && big[j + w] && !label[j + w]) { label[j + w] = next; stack.push(j + w); }
    }
    if (size > bestSize) { bestSize = size; best = next; }
  }
  if (next <= 1) return 0;
  let removed = 0;
  for (let y = 0; y < H; y++) {
    const ly = Math.min(h - 1, Math.floor(y * k));
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4 + 3;
      if (!data[i]) continue;
      if (label[ly * w + Math.min(w - 1, Math.floor(x * k))] !== best) { data[i] = 0; removed += 1; }
    }
  }
  return removed;
}

// The remover's PNG -> trimmed, edges cleaned. Also used to clean cut-outs
// stored before the clean-up existed.
async function finishCutout(raw) {
  const sharp = require('sharp');
  // only the building, then trim the empty border, then clean the edges
  const full = await sharp(raw).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  keepMainShape(full.data, full.info.width, full.info.height);
  const alone = await sharp(full.data, { raw: { width: full.info.width, height: full.info.height, channels: 4 } }).png().toBuffer();
  const trimmed = await sharp(alone).trim({ threshold: 1 }).png().toBuffer().catch(() => alone);
  const { data, info } = await sharp(trimmed).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  cleanEdges(data, info.width, info.height);
  const cutout = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
  return { cutout, width: info.width, height: info.height, data, info };
}

/**
 * Make one cut-out. -> { cutout (PNG, trimmed), original (PNG as generated),
 * width, height, prompt, style }
 * step(label, progress) reports progress.
 */
async function makeCutout({ building, refUrl, styleId, colors, note, step = () => {} }) {
  const brief = styleBrief(styleId, colors);
  if (!brief) throw new Error('That style is not available.');
  const prompt = cutoutPrompt(building, brief, note);
  step('Drawing the building', 15);
  const genId = await submit(EDIT, {
    enable_base64_output: false,
    enable_sync_mode: false,
    images: [refUrl, brief.sample],
    prompt,
    resolution: '2k',
    aspect_ratio: building.aspect || '16:9',
    output_format: 'png',
  });
  const drawn = await outcome(genId, 240);
  step('Cutting it out', 70);
  const cutId = await submit(REMOVER, { image: drawn, enable_base64_output: false, enable_sync_mode: false });
  const cutUrl = await outcome(cutId, 240);
  step('Storing it', 90);
  const sharp = require('sharp');
  const [original, raw] = await Promise.all([bytes(drawn), bytes(cutUrl)]);
  const { cutout: trimmed, width, height, data, info } = await finishCutout(raw);
  let solid = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) solid += 1;
  if (solid < info.width * info.height * 0.05 || info.width < 64 || info.height < 64) {
    throw new Error('The cut-out came back nearly empty. Try again, or try another style.');
  }
  return { cutout: trimmed, original, width, height, prompt, style: brief.name, genId, cutId };
}

module.exports = { makeCutout, finishCutout, cleanEdges, keepMainShape, styleBrief, cutoutPrompt, PRICE };
